import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { pool } from './db/pool.js';
import { requireAuth } from './auth.js';
import { isValidDate, reportRange, validateReading } from './validation.js';

if (!process.env.JWT_SECRET) throw new Error('JWT_SECRET is required.');
const app = express();
app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:5173' }));
app.use(express.json());

app.post('/api/auth/register', async (req, res, next) => {
  try {
    const { name, email, password } = req.body;
    if (!name?.trim() || !email?.trim() || !password) return res.status(400).json({ error: 'Name, email and password are required.' });
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return res.status(400).json({ error: 'Please enter a valid email address.' });
    if (password.length < 8) return res.status(400).json({ error: 'Password must be at least 8 characters.' });
    const hash = await bcrypt.hash(password, 12);
    const { rows } = await pool.query('INSERT INTO users(name,email,password_hash) VALUES($1,$2,$3) RETURNING id,name,email', [name.trim(), email.trim().toLowerCase(), hash]);
    res.status(201).json({ user: rows[0] });
  } catch (error) {
    if (error.code === '23505') return res.status(409).json({ error: 'An account with this email already exists.' });
    next(error);
  }
});

app.post('/api/auth/login', async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const { rows } = await pool.query('SELECT id,name,email,password_hash FROM users WHERE email=$1', [String(email || '').trim().toLowerCase()]);
    if (!rows[0] || !(await bcrypt.compare(password || '', rows[0].password_hash))) return res.status(401).json({ error: 'Email or password is incorrect.' });
    const user = { id: rows[0].id, name: rows[0].name, email: rows[0].email };
    const token = jwt.sign(user, process.env.JWT_SECRET, { expiresIn: '7d' });
    res.json({ user, token });
  } catch (error) { next(error); }
});

app.get('/api/readings', requireAuth, async (req, res, next) => {
  try {
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, Number.parseInt(req.query.limit, 10) || 100));
    const { rows } = await pool.query("SELECT id,to_char(reading_date,'YYYY-MM-DD') AS date,slot,value FROM readings WHERE user_id=$1 ORDER BY reading_date DESC, CASE slot WHEN 'Morning (fasting)' THEN 1 WHEN 'After breakfast' THEN 2 WHEN 'After lunch' THEN 3 ELSE 4 END LIMIT $2 OFFSET $3", [req.user.id, limit, (page - 1) * limit]);
    res.json({ readings: rows });
  } catch (error) { next(error); }
});

app.post('/api/readings', requireAuth, async (req, res, next) => {
  const invalid = validateReading(req.body, req.get('X-Timezone-Offset'));
  if (invalid) return res.status(400).json({ error: invalid });
  try {
    const count = await pool.query('SELECT count(*)::int AS count FROM readings WHERE user_id=$1 AND reading_date=$2', [req.user.id, req.body.date]);
    if (count.rows[0].count >= 4) return res.status(400).json({ error: 'You can add only 4 readings per day.' });
    const { rows } = await pool.query("INSERT INTO readings(user_id,reading_date,slot,value) VALUES($1,$2,$3,$4) RETURNING id,to_char(reading_date,'YYYY-MM-DD') AS date,slot,value", [req.user.id, req.body.date, req.body.slot, Number(req.body.value)]);
    res.status(201).json({ reading: rows[0] });
  } catch (error) {
    if (error.code === '23505') return res.status(409).json({ error: `You already have a ${req.body.slot} reading for this date.` });
    next(error);
  }
});

app.put('/api/readings/:id', requireAuth, async (req, res, next) => {
  const invalid = validateReading(req.body, req.get('X-Timezone-Offset'));
  if (invalid) return res.status(400).json({ error: invalid });
  try {
    const { rows } = await pool.query("UPDATE readings SET reading_date=$1,slot=$2,value=$3 WHERE id=$4 AND user_id=$5 RETURNING id,to_char(reading_date,'YYYY-MM-DD') AS date,slot,value", [req.body.date, req.body.slot, Number(req.body.value), req.params.id, req.user.id]);
    if (!rows[0]) return res.status(404).json({ error: 'Reading not found.' });
    res.json({ reading: rows[0] });
  } catch (error) {
    if (error.code === '23505') return res.status(409).json({ error: `You already have a ${req.body.slot} reading for this date.` });
    next(error);
  }
});

app.delete('/api/readings/:id', requireAuth, async (req, res, next) => {
  try {
    const result = await pool.query('DELETE FROM readings WHERE id=$1 AND user_id=$2', [req.params.id, req.user.id]);
    if (!result.rowCount) return res.status(404).json({ error: 'Reading not found.' });
    res.status(204).end();
  } catch (error) { next(error); }
});

app.get('/api/reports/:type', requireAuth, async (req, res, next) => {
  const { selected } = req.query;
  const range = reportRange(req.params.type, selected);
  if (!range) return res.status(400).json({ error: 'Report type must be daily, mtd or monthly.' });
  if (!isValidDate(selected)) return res.status(400).json({ error: 'Please choose a valid report date.' });
  try {
    const { rows } = await pool.query("SELECT id,to_char(reading_date,'YYYY-MM-DD') AS date,slot,value FROM readings WHERE user_id=$1 AND reading_date BETWEEN $2 AND $3 ORDER BY reading_date, CASE slot WHEN 'Morning (fasting)' THEN 1 WHEN 'After breakfast' THEN 2 WHEN 'After lunch' THEN 3 ELSE 4 END", [req.user.id, range.start, range.end]);
    const values = rows.map((r) => Number(r.value));
    res.json({ range, readings: req.params.type === 'daily' ? rows : undefined, stats: values.length ? { highest: Math.max(...values), lowest: Math.min(...values), average: Math.round(values.reduce((a,b) => a+b, 0) / values.length * 10) / 10, count: values.length } : null });
  } catch (error) { next(error); }
});

app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));
app.use((error, _req, res, _next) => { console.error(error); res.status(500).json({ error: 'Something went wrong. Please try again.' }); });

const port = Number(process.env.PORT || 4000);
app.listen(port, () => console.log(`Sweety API listening on http://localhost:${port}`));
