import { useEffect, useMemo, useState } from 'react';
import { Activity, ArrowDownRight, ArrowUpRight, CalendarDays, ChevronDown, CircleHelp, Clock3, Droplets, Heart, LogOut, Plus, Sparkles, Trash2, Pencil, X } from 'lucide-react';

const API = import.meta.env.VITE_API_URL || 'http://localhost:4000/api';
const SLOTS = ['Morning (fasting)', 'After breakfast', 'After lunch', 'After dinner'];
const todayISO = () => { const now = new Date(); return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`; };
const prettyDate = (value, options = { month: 'short', day: 'numeric', year: 'numeric' }) => new Date(`${String(value).slice(0,10)}T12:00:00`).toLocaleDateString('en-US', options);

function App() {
  const [token, setToken] = useState(localStorage.getItem('sweety-token'));
  const [user, setUser] = useState(JSON.parse(localStorage.getItem('sweety-user') || 'null'));
  const [readings, setReadings] = useState([]);
  const [selected, setSelected] = useState(todayISO());
  const [report, setReport] = useState('daily');
  const [stats, setStats] = useState(null);
  const [range, setRange] = useState(null);
  const [authMode, setAuthMode] = useState('login');
  const [authForm, setAuthForm] = useState({ name: '', email: '', password: '' });
  const [form, setForm] = useState({ date: todayISO(), slot: SLOTS[0], value: '' });
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const api = async (path, options = {}) => {
    const response = await fetch(`${API}${path}`, { ...options, headers: { 'Content-Type': 'application/json', 'X-Timezone-Offset': String(new Date().getTimezoneOffset()), ...(token ? { Authorization: `Bearer ${token}` } : {}), ...options.headers } });
    const body = response.status === 204 ? null : await response.json();
    if (!response.ok) throw new Error(body?.error || 'Something went wrong.');
    return body;
  };

  async function refresh() {
    if (!token) return;
    try {
      const [list, summary] = await Promise.all([api('/readings'), api(`/reports/${report}?selected=${selected}`)]);
      setReadings(list.readings); setStats(summary.stats); setRange(summary.range);
    } catch (e) { setError(e.message); }
  }
  useEffect(() => { refresh(); }, [token, selected, report]);

  const daily = useMemo(() => readings.filter((r) => String(r.date).slice(0,10) === selected), [readings, selected]);
  const handleAuth = async (event) => {
    event.preventDefault(); setError(''); setBusy(true);
    try {
      if (authMode === 'register') {
        await api('/auth/register', { method: 'POST', body: JSON.stringify(authForm) });
      }
      const data = await api('/auth/login', { method: 'POST', body: JSON.stringify({ email: authForm.email, password: authForm.password }) });
      localStorage.setItem('sweety-token', data.token); localStorage.setItem('sweety-user', JSON.stringify(data.user));
      setToken(data.token); setUser(data.user);
    } catch (e) { setError(e.message); }
    finally { setBusy(false); }
  };
  const submitReading = async (event) => {
    event.preventDefault(); setError(''); setBusy(true);
    try {
      await api(editing ? `/readings/${editing}` : '/readings', { method: editing ? 'PUT' : 'POST', body: JSON.stringify({ ...form, value: Number(form.value) }) });
      setForm({ date: selected, slot: SLOTS[0], value: '' }); setEditing(null); await refresh();
    } catch (e) { setError(e.message); }
    finally { setBusy(false); }
  };
  const editReading = (reading) => { setEditing(reading.id); setForm({ date: String(reading.date).slice(0,10), slot: reading.slot, value: reading.value }); setError(''); };
  const deleteReading = async (id) => { setError(''); try { await api(`/readings/${id}`, { method: 'DELETE' }); await refresh(); } catch (e) { setError(e.message); } };
  const logout = () => { localStorage.removeItem('sweety-token'); localStorage.removeItem('sweety-user'); setToken(null); setUser(null); setReadings([]); };

  if (!token) return <main className="auth-page"><div className="auth-card"><Brand /><div className="auth-copy"><span className="eyebrow">A LITTLE MORE IN TUNE</span><h1>Your health,<br /><em>in rhythm.</em></h1><p>A softer way to keep track of your blood sugar, one reading at a time.</p></div><form onSubmit={handleAuth} className="auth-form">
    {authMode === 'register' && <label>Your name<input required value={authForm.name} onChange={(e) => setAuthForm({ ...authForm, name: e.target.value })} placeholder="e.g. Sam Taylor" /></label>}
    <label>Email address<input required type="email" value={authForm.email} onChange={(e) => setAuthForm({ ...authForm, email: e.target.value })} placeholder="you@example.com" /></label>
    <label>Password<input required type="password" minLength="8" value={authForm.password} onChange={(e) => setAuthForm({ ...authForm, password: e.target.value })} placeholder="At least 8 characters" /></label>
    {error && <div className="error">{error}</div>}<button className="primary full" disabled={busy}>{busy ? 'Please wait…' : authMode === 'login' ? 'Log in to Sweety' : 'Create your account'} <span>→</span></button>
  </form><button className="text-button auth-switch" onClick={() => { setAuthMode(authMode === 'login' ? 'register' : 'login'); setError(''); }}>{authMode === 'login' ? 'New to Sweety? Create an account' : 'Already have an account? Log in'}</button><div className="auth-foot"><Heart size={13} fill="currentColor" /> Made for the everyday, by Sweety</div></div><div className="auth-side"><div className="orb orb-one"/><div className="orb orb-two"/><div className="side-quote"><Sparkles size={18}/><p>“Small steps, steady days,<br/>and a little more peace of mind.”</p><span>YOUR DAILY CHECK-IN</span></div><div className="side-footer">A gentle companion for your care journey</div></div></main>;

  return <div className="app-shell"><aside className="sidebar"><Brand /><div className="nav-label">YOUR SPACE</div><button className="nav-item active"><Activity size={17}/> Overview</button><div className="sidebar-bottom"><div className="help-card"><div className="help-icon"><CircleHelp size={17}/></div><strong>A gentle reminder</strong><p>Your readings are yours alone. Keep checking in with your care team, too.</p></div><div className="profile"><div className="avatar">{user?.name?.[0]?.toUpperCase() || 'S'}</div><div className="profile-text"><strong>{user?.name || 'Sweety user'}</strong><span>My health space</span></div><button className="icon-button" onClick={logout} title="Log out"><LogOut size={16}/></button></div></div></aside>
  <main className="main-content"><header className="topbar"><div><span className="top-date"><CalendarDays size={14}/> {prettyDate(todayISO(), { weekday: 'long', month: 'long', day: 'numeric' })}</span><h1>Good {new Date().getHours() < 12 ? 'morning' : new Date().getHours() < 18 ? 'afternoon' : 'evening'}, {user?.name?.split(' ')[0] || 'friend'} <span className="wave">✳</span></h1><p>Every little check-in is a step forward.</p></div><button className="today-pill" onClick={() => setSelected(todayISO())}><span className="live-dot"/> TODAY <ChevronDown size={14}/></button></header>
  <section className="hero-strip"><div className="hero-icon"><Droplets size={21}/></div><div><strong>You're showing up for yourself.</strong><span>That deserves a little credit.</span></div><div className="hero-decoration">✳</div></section>
  {error && <div className="error page-error"><span>{error}</span><button onClick={() => setError('')}><X size={15}/></button></div>}
  <div className="section-heading"><div><span className="eyebrow">YOUR OVERVIEW</span><h2>Your readings</h2></div><div className="date-control"><CalendarDays size={16}/><input type="date" max={todayISO()} value={selected} onChange={(e) => setSelected(e.target.value)} /></div></div>
  <section className="stats-grid"><StatCard icon={<ArrowUpRight/>} label="Highest" value={stats?.highest} tint="coral"/><StatCard icon={<ArrowDownRight/>} label="Lowest" value={stats?.lowest} tint="mint"/><StatCard icon={<Activity/>} label="Daily average" value={stats?.average} tint="lavender"/><StatCard icon={<Clock3/>} label="Readings" value={stats?.count} unit={selected === todayISO() ? 'today' : 'that day'} tint="yellow"/></section>
  <section className="content-grid"><div className="panel readings-panel"><div className="panel-heading"><div><h3>{report === 'daily' ? (selected === todayISO() ? 'Today at a glance' : 'Daily check-in') : `${report === 'mtd' ? 'Month to date' : 'Last month'} at a glance`}</h3><span>{range ? `${prettyDate(range.start)}${range.start !== range.end ? ` – ${prettyDate(range.end, { month: 'short', day: 'numeric', year: range.start.slice(0,4) !== range.end.slice(0,4) ? 'numeric' : undefined })}` : ''}` : prettyDate(selected)}</span></div><select value={report} onChange={(e) => setReport(e.target.value)}><option value="daily">Daily</option><option value="mtd">Month to date</option><option value="monthly">Previous month</option></select></div>
    {report !== 'daily' ? <div className="report-summary">{stats ? <><div className="report-number">{stats.count}<small> readings</small></div><div className="report-stats"><span>Average <b>{stats.average} <small>mg/dl</small></b></span><span>Range <b>{stats.lowest}–{stats.highest} <small>mg/dl</small></b></span></div></> : <EmptyState text="No readings in this period yet."/>}</div> : daily.length ? <div className="reading-list">{daily.map((r) => <ReadingRow key={r.id} reading={r} onEdit={editReading} onDelete={deleteReading}/>)}</div> : <EmptyState text="No readings for this day. Add your first check-in when you're ready."/>}
    {report === 'daily' && <div className="list-footer"><span><span className="mini-dot"/>{daily.length} of 4 readings logged</span><span>{Math.max(0,4-daily.length)} slots left</span></div>}</div>
  <div className="panel form-panel"><div className="panel-heading"><div><span className="eyebrow">A QUICK CHECK-IN</span><h3>{editing ? 'Edit reading' : 'Add a reading'}</h3></div><span className="form-sparkle">✳</span></div><form onSubmit={submitReading} className="reading-form"><label>Date<input required type="date" max={todayISO()} value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })}/></label><label>Time slot<select value={form.slot} onChange={(e) => setForm({ ...form, slot: e.target.value })}>{SLOTS.map((slot) => <option key={slot}>{slot}</option>)}</select></label><label>Blood glucose <span className="unit-hint">mg/dl</span><div className="value-input"><input required inputMode="numeric" type="number" min="40" max="600" step="1" placeholder="e.g. 108" value={form.value} onChange={(e) => setForm({ ...form, value: e.target.value })}/><span>mg/dl</span></div></label><p className="form-note">A healthy check-in is whatever your care team says it is. Your doctor can help you understand your numbers.</p><button className="primary full" disabled={busy}>{editing ? <Pencil size={16}/> : <Plus size={17}/>} {editing ? 'Save changes' : 'Save this reading'}</button>{editing && <button type="button" className="text-button cancel-edit" onClick={() => { setEditing(null); setForm({ date: selected, slot: SLOTS[0], value: '' }); }}>Cancel edit</button>}</form></div></section>
  <footer className="main-footer"><span><Heart size={13} fill="currentColor"/> Take it one day at a time.</span><span>For tracking only · Not medical advice</span></footer></main></div>;
}

function Brand() { return <div className="brand"><div className="brand-mark"><Droplets size={21} fill="currentColor"/></div><span>sweety<small>YOUR HEALTH COMPANION</small></span></div>; }
function StatCard({ icon, label, value, unit, tint }) { return <div className="stat-card"><div className={`stat-icon ${tint}`}>{icon}</div><span className="stat-label">{label}</span><div className="stat-value">{value ?? '—'} <small>{value != null ? unit || 'mg/dl' : ''}</small></div>{label === 'Daily average' && <span className="stat-caption">for this period</span>}</div>; }
function EmptyState({ text }) { return <div className="empty-state"><div className="empty-icon"><Droplets size={20}/></div><strong>A clear slate</strong><p>{text}</p></div>; }
function ReadingRow({ reading, onEdit, onDelete }) { const i = SLOTS.indexOf(reading.slot); return <div className="reading-row"><div className={`slot-mark mark-${i}`}><span/></div><div className="reading-info"><strong>{reading.slot}</strong><span>{prettyDate(reading.date, { hour: undefined, month: 'short', day: 'numeric' })}</span></div><div className="reading-value">{reading.value}<small> mg/dl</small></div><div className="row-actions"><button className="icon-button" onClick={() => onEdit(reading)} aria-label="Edit reading"><Pencil size={15}/></button><button className="icon-button delete" onClick={() => onDelete(reading.id)} aria-label="Delete reading"><Trash2 size={15}/></button></div></div>; }

export default App;
