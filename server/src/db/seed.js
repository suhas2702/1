import bcrypt from 'bcryptjs';
import { pool } from './pool.js';

try {
  const hash = await bcrypt.hash('SweetyDemo2026!', 12);
  const { rows } = await pool.query(`INSERT INTO users(name,email,password_hash) VALUES('Sweety Demo','demo@sweety.app',$1) ON CONFLICT(email) DO UPDATE SET name=EXCLUDED.name RETURNING id`, [hash]);
  const userId = rows[0].id;
  await pool.query('DELETE FROM readings WHERE user_id=$1', [userId]);
  const today = new Date().toISOString().slice(0,10);
  const samples = [['Morning (fasting)', 102], ['After breakfast', 138], ['After lunch', 126], ['After dinner', 119]];
  for (const [slot, value] of samples) await pool.query('INSERT INTO readings(user_id,reading_date,slot,value) VALUES($1,$2,$3,$4)', [userId, today, slot, value]);
  console.log('Demo account ready: demo@sweety.app / SweetyDemo2026!');
} finally { await pool.end(); }
