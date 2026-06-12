import { useEffect, useMemo, useRef, useState } from 'react';
import {
  APP_URL,
  ATTENDANCE_MANAGERS,
  PAYROLL_MANAGERS,
  ROLES,
  clientRiskTypes,
  discoveryQuestions,
  handoverChecklist,
  kickoffChecklist,
  latePaymentProtocol,
  licenseRules,
  projectWorkflow,
  revisionRules,
  services,
  sopLibrary
} from './data/seedData.js';
import {
  addAudit,
  copyToClipboard,
  createId,
  downloadJson,
  readJsonFile
} from './lib/storage.js';
import { supabase, supabaseConfigured } from './lib/supabase.js';
import { fetchAllData, importCloud, pushCollections, seedCloud, subscribeToChanges } from './lib/cloud.js';

const navItems = [
  { id: 'dashboard', label: 'CEO Command', icon: '⌘', scope: 'dashboard' },
  { id: 'projects', label: 'Project Workflow', icon: '◆', scope: 'projects' },
  { id: 'tasks', label: 'Work Board', icon: '✓', scope: 'tasks' },
  { id: 'attendance', label: 'Attendance', icon: '🕒', scope: 'attendance' },
  { id: 'calendar', label: 'Kalender', icon: '📅', scope: 'dashboard' },
  { id: 'crm', label: 'CRM Discovery', icon: '🤝', scope: 'crm' },
  { id: 'contracts', label: 'Contracts', icon: '📄', scope: 'contracts' },
  { id: 'qa', label: 'QA Lab', icon: '🧪', scope: 'qa' },
  { id: 'finance', label: 'Finance', icon: '💸', scope: 'finance' },
  { id: 'payroll', label: 'Slip Gaji', icon: '🧾', scope: 'payroll' },
  { id: 'approvals', label: 'CEO Approvals', icon: '⚖', scope: 'dashboard' },
  { id: 'clientRisk', label: 'Client Risk', icon: '🚨', scope: 'clientRisk' },
  { id: 'marketing', label: 'Marketing', icon: '📣', scope: 'marketing' },
  { id: 'team', label: 'Team & Wellbeing', icon: '👥', scope: 'team' },
  { id: 'security', label: 'Access & Security', icon: '🔐', scope: 'security' },
  { id: 'reports', label: 'Reports', icon: '📝', scope: 'reports' },
  { id: 'sop', label: 'SOP Center', icon: '📚', scope: 'sop' },
  { id: 'settings', label: 'Settings', icon: '⚙', scope: 'settings' }
];

const taskStatuses = ['Backlog', 'Todo', 'In Progress', 'In Review', 'Done'];
const attendanceStatuses = ['Hadir', 'Remote', 'Izin', 'Sakit', 'Cuti', 'Alpha'];
const incomeCategories = ['Client Payment', 'DP 30%', 'Termin 40%', 'Pelunasan 30%', 'Opening Balance', 'Other Income'];
const expenseCategories = ['Operations', 'Hosting/Domain/Tools', 'Gaji/Fee Tim', 'Marketing', 'Transport', 'Other Expense'];
const earningCategories = ['Fee Project', 'Bonus', 'Lembur', 'Lainnya'];
const deductionCategories = ['Kasbon', 'Denda Keterlambatan', 'Potongan Lain'];
const slipStatuses = ['Draft', 'Issued', 'Paid'];
const priorities = ['Low', 'Medium', 'High', 'Critical'];
const projectStatuses = ['Discovery', 'Planning', 'Research', 'In Development', 'Review', 'Done', 'Paused'];
const healthOptions = ['On Track', 'Watch', 'Blocked'];
const leadStages = ['New', 'Contacted', 'Qualified', 'Discovery', 'Proposal', 'Negotiation', 'Won', 'Lost'];
const temperatures = ['Cold', 'Warm', 'Hot'];
const invoiceStatuses = ['Draft', 'Sent', 'Paid', 'Overdue', 'Cancelled'];
const bugStatuses = ['Open', 'In Progress', 'Ready to Retest', 'Closed'];
const testStatuses = ['Not Run', 'Passed', 'Failed', 'Blocked'];
const approvalStatuses = ['Pending CEO', 'Approved', 'Rejected', 'Need Revision'];
const marketingStatuses = ['Idea', 'Draft', 'Scheduled', 'Published', 'Archived'];
const warningLevels = ['Teguran 1', 'Teguran 2', 'Teguran 3', 'Teguran 4', 'Teguran 5', 'Teguran 6'];

function today() { return new Date().toISOString().slice(0, 10); }
function rupiah(value) { return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(Number(value || 0)); }
function percent(value) { return `${Math.round(Number(value || 0))}%`; }
function cn(...classes) { return classes.filter(Boolean).join(' '); }
function daysLate(date) {
  if (!date) return 0;
  const a = new Date(today());
  const b = new Date(date);
  return Math.floor((a - b) / (1000 * 60 * 60 * 24));
}
function toneOf(value) {
  const v = String(value || '').toLowerCase();
  if (['done', 'closed', 'passed', 'won', 'paid', 'active', 'approved', 'on track', 'internal', 'lunas', 'dp paid', 'published', 'hadir', 'remote'].includes(v)) return 'success';
  if (['critical', 'high', 'blocked', 'open', 'failed', 'lost', 'overdue', 'rejected', 'merah', 'toxic', 'cancelled', 'alpha'].includes(v)) return 'danger';
  if (['watch', 'warning', 'pending ceo', 'need revision', 'in progress', 'review', 'in review', 'ready to retest', 'proposal', 'negotiation', 'draft', 'sent', 'scheduled', 'oranye', 'kuning', 'izin', 'sakit', 'cuti', 'issued'].includes(v)) return 'warning';
  return 'neutral';
}
function serviceName(id) { return services.find((item) => item.id === id)?.name || id || 'Unknown'; }

function canAccess(user, scope) {
  if (!user) return false;
  const allowed = ROLES[user.role] || [];
  return allowed.includes('all') || allowed.includes(scope) || scope === 'settings';
}

function buildNotifications(data, user) {
  const list = [];
  const t = today();
  const overdue = data.tasks.filter((x) => x.status !== 'Done' && x.dueDate && x.dueDate < t);
  if (overdue.length) list.push({ id: 'n-overdue', icon: '⏰', tone: 'danger', text: `${overdue.length} task lewat deadline`, target: 'tasks', scope: 'tasks' });
  const myTasks = data.tasks.filter((x) => x.assignee === user?.name && x.status !== 'Done');
  if (myTasks.length) list.push({ id: 'n-mytasks', icon: '✓', tone: 'warning', text: `${myTasks.length} task aktif buat kamu`, target: 'tasks', scope: 'tasks' });
  const pendingApproval = data.approvals.filter((a) => a.status === 'Pending CEO');
  if (pendingApproval.length) list.push({ id: 'n-approval', icon: '⚖', tone: 'warning', text: `${pendingApproval.length} approval menunggu CEO`, target: 'approvals', scope: 'dashboard' });
  const openBugs = data.bugs.filter((b) => b.status !== 'Closed');
  if (openBugs.length) list.push({ id: 'n-bugs', icon: '🐞', tone: 'warning', text: `${openBugs.length} bug belum closed`, target: 'qa', scope: 'qa' });
  const unpaid = data.invoices.filter((i) => i.status !== 'Paid' && i.status !== 'Cancelled');
  if (unpaid.length) list.push({ id: 'n-invoice', icon: '💸', tone: 'warning', text: `${unpaid.length} invoice belum lunas`, target: 'finance', scope: 'finance' });
  const myDraftSlip = (data.paySlips || []).filter((s) => s.member === user?.name && s.status !== 'Paid');
  if (myDraftSlip.length) list.push({ id: 'n-slip', icon: '🧾', tone: 'neutral', text: `${myDraftSlip.length} slip gaji kamu siap dilihat`, target: 'payroll', scope: 'payroll' });
  const notAbsentToday = !(data.attendance || []).some((a) => a.date === t && a.member === user?.name);
  if (notAbsentToday && user?.role !== 'Guest') list.push({ id: 'n-absen', icon: '🕒', tone: 'neutral', text: 'Kamu belum absen hari ini', target: 'attendance', scope: 'attendance' });
  return list.filter((n) => canAccess(user, n.scope));
}

function useInstallPrompt() {
  const [deferred, setDeferred] = useState(null);
  const [installed, setInstalled] = useState(false);
  useEffect(() => {
    const onPrompt = (e) => { e.preventDefault(); setDeferred(e); };
    const onInstalled = () => { setInstalled(true); setDeferred(null); };
    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);
    if (window.matchMedia('(display-mode: standalone)').matches) setInstalled(true);
    return () => { window.removeEventListener('beforeinstallprompt', onPrompt); window.removeEventListener('appinstalled', onInstalled); };
  }, []);
  async function promptInstall() { if (!deferred) return; deferred.prompt(); await deferred.userChoice; setDeferred(null); }
  return { canInstall: Boolean(deferred), installed, promptInstall };
}


function Pill({ children, tone }) {
  const styles = {
    success: 'border-emerald-400/30 bg-emerald-400/10 text-emerald-200',
    warning: 'border-amber-400/30 bg-amber-400/10 text-amber-200',
    danger: 'border-rose-400/30 bg-rose-500/10 text-rose-100',
    neutral: 'border-slate-500/30 bg-slate-500/10 text-slate-200'
  };
  return <span className={cn('inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-black', styles[tone || toneOf(children)])}>{children}</span>;
}
function Card({ children, className = '' }) { return <section className={cn('rounded-3xl border border-white/10 bg-white/[0.045] p-5 shadow-panel backdrop-blur', className)}>{children}</section>; }
function MiniCard({ label, value, hint, tone }) {
  return <Card><p className="text-xs font-black uppercase tracking-[0.2em] text-slate-500">{label}</p><div className="mt-3 flex items-end justify-between gap-3"><h3 className="text-3xl font-black text-white">{value}</h3>{tone && <Pill tone={tone}>{hint}</Pill>}</div>{!tone && hint && <p className="mt-3 text-sm text-slate-400">{hint}</p>}</Card>;
}
function SectionHeader({ eyebrow, title, description, action }) {
  return <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between"><div>{eyebrow && <p className="text-xs font-black uppercase tracking-[0.25em] text-nexa-teal">{eyebrow}</p>}<h2 className="mt-1 text-2xl font-black text-white md:text-4xl">{title}</h2>{description && <p className="mt-2 max-w-5xl text-sm leading-6 text-slate-300">{description}</p>}</div>{action}</div>;
}
function Button({ children, variant = 'primary', className = '', ...props }) {
  const styles = {
    primary: 'bg-nexa-teal text-navy-950 hover:bg-nexa-mint',
    secondary: 'border border-white/10 bg-white/[0.06] text-white hover:bg-white/[0.10]',
    danger: 'border border-rose-400/30 bg-rose-500/10 text-rose-100 hover:bg-rose-500/20',
    ghost: 'text-slate-300 hover:bg-white/[0.08]'
  };
  return <button {...props} className={cn('rounded-2xl px-4 py-2.5 text-sm font-black transition disabled:cursor-not-allowed disabled:opacity-50', styles[variant], className)}>{children}</button>;
}
function Input({ label, ...props }) { return <label className="block"><span className="mb-1 block text-xs font-black uppercase tracking-wide text-slate-400">{label}</span><input {...props} className="w-full rounded-2xl border border-white/10 bg-navy-950/70 px-3 py-2.5 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-nexa-teal/70 focus:ring-2 focus:ring-nexa-teal/20" /></label>; }
function Select({ label, children, ...props }) { return <label className="block"><span className="mb-1 block text-xs font-black uppercase tracking-wide text-slate-400">{label}</span><select {...props} className="w-full rounded-2xl border border-white/10 bg-navy-950/70 px-3 py-2.5 text-sm text-white outline-none transition focus:border-nexa-teal/70 focus:ring-2 focus:ring-nexa-teal/20">{children}</select></label>; }
function TextArea({ label, ...props }) { return <label className="block"><span className="mb-1 block text-xs font-black uppercase tracking-wide text-slate-400">{label}</span><textarea {...props} className="min-h-24 w-full rounded-2xl border border-white/10 bg-navy-950/70 px-3 py-2.5 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-nexa-teal/70 focus:ring-2 focus:ring-nexa-teal/20" /></label>; }
function EmptyState({ text }) { return <div className="rounded-3xl border border-dashed border-white/10 p-8 text-center text-sm text-slate-400">{text || 'Belum ada data. Jangan berharap dashboard hidup dari niat baik semesta.'}</div>; }
function Table({ columns, rows, renderRow }) {
  return <div className="overflow-x-auto rounded-3xl border border-white/10"><table className="min-w-full divide-y divide-white/10 text-sm"><thead className="bg-white/[0.04]"><tr>{columns.map((col) => <th key={col} className="px-4 py-3 text-left text-xs font-black uppercase tracking-wider text-slate-400">{col}</th>)}</tr></thead><tbody className="divide-y divide-white/10">{rows.map(renderRow)}</tbody></table></div>;
}
function Progress({ value }) { return <div className="h-2 w-full overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-nexa-teal" style={{ width: `${Math.min(100, Math.max(0, Number(value || 0)))}%` }} /></div>; }

function Login() {
  const [mode, setMode] = useState('signin'); // 'signin' | 'forgot'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setBusy(true); setError(''); setInfo('');
    const { error: authError } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    if (authError) setError(authError.message === 'Invalid login credentials' ? 'Email atau password salah. Akun dibuat oleh admin di Supabase Auth.' : authError.message);
    setBusy(false);
  }

  async function sendReset(event) {
    event.preventDefault();
    setBusy(true); setError(''); setInfo('');
    const { error: resetError } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: window.location.origin });
    if (resetError) setError(resetError.message);
    else setInfo('Link reset password sudah dikirim. Cek email (termasuk folder Spam/Promosi), lalu buka link itu di device ini untuk membuat password baru.');
    setBusy(false);
  }

  return <main className="min-h-screen overflow-hidden bg-[radial-gradient(circle_at_top_left,_rgba(25,211,197,0.22),_transparent_35%),linear-gradient(135deg,_#06111f_0%,_#0a172a_52%,_#102540_100%)] text-white"><div className="mx-auto grid min-h-screen w-full max-w-7xl items-center gap-10 px-5 py-10 lg:grid-cols-[1.15fr_0.85fr]"><div><div className="mb-6 inline-flex items-center gap-2 rounded-full border border-nexa-teal/25 bg-nexa-teal/10 px-4 py-2 text-sm font-semibold text-nexa-mint"><span className="h-2 w-2 rounded-full bg-nexa-teal shadow-[0_0_20px_#19d3c5]" /> v3.4 · Supabase Cloud</div><h1 className="max-w-4xl text-5xl font-black leading-tight md:text-7xl">NEXA <span className="text-nexa-teal">Ops</span> Center</h1><p className="mt-5 max-w-2xl text-lg leading-8 text-slate-300">Internal operating system NEXA dengan database Postgres beneran. Project, CRM, QA, finance, attendance, approval, risk, report, semuanya tersinkronisasi realtime antar device. WhatsApp group resmi pensiun dari jabatan ERP. 🫡</p><div className="mt-8 grid gap-3 sm:grid-cols-2">{['Supabase Auth: login email + password asli', 'Database Postgres + Row Level Security', 'Realtime sync antar device & anggota tim', 'Audit log 250 aktivitas terakhir'].map((item) => <div key={item} className="rounded-2xl border border-white/10 bg-white/[0.05] p-4 text-sm text-slate-200"><span className="mr-2 text-nexa-teal">✓</span>{item}</div>)}</div></div><Card className="mx-auto w-full max-w-md">{mode === 'signin' ? <><div className="mb-6"><p className="text-sm font-bold text-nexa-teal">Secure Login</p><h2 className="mt-1 text-2xl font-black">Masuk ke command center</h2><p className="mt-2 text-sm leading-6 text-slate-400">Login pakai akun Supabase yang dibuatkan admin. Role kamu otomatis terdeteksi dari email yang terdaftar di Team Directory.</p></div><form onSubmit={submit} className="space-y-4"><Input label="Email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="nama@nexatechlabs.my.id" required /><Input label="Password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />{error && <p className="rounded-2xl border border-rose-400/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-100">{error}</p>}<Button className="w-full" type="submit" disabled={busy}>{busy ? 'Memeriksa…' : 'Enter Ops Center'}</Button></form><button type="button" onClick={() => { setMode('forgot'); setError(''); setInfo(''); }} className="mt-4 text-sm font-bold text-nexa-teal underline-offset-4 hover:underline">Lupa password?</button></> : <><div className="mb-6"><p className="text-sm font-bold text-nexa-teal">Reset Password</p><h2 className="mt-1 text-2xl font-black">Kirim link reset</h2><p className="mt-2 text-sm leading-6 text-slate-400">Masukkan email yang dipakai untuk login. Kami kirim link untuk membuat password baru.</p></div><form onSubmit={sendReset} className="space-y-4"><Input label="Email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="nama@nexatechlabs.my.id" required />{error && <p className="rounded-2xl border border-rose-400/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-100">{error}</p>}{info && <p className="rounded-2xl border border-emerald-400/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-100">{info}</p>}<Button className="w-full" type="submit" disabled={busy}>{busy ? 'Mengirim…' : 'Kirim Link Reset'}</Button></form><button type="button" onClick={() => { setMode('signin'); setError(''); setInfo(''); }} className="mt-4 text-sm font-bold text-nexa-teal underline-offset-4 hover:underline">← Kembali ke login</button></>}<div className="mt-5 rounded-2xl border border-white/10 bg-navy-950/60 p-4 text-xs leading-6 text-slate-400">Belum punya akun? Hubungi CEO/CTO — akun dikelola lewat Supabase Dashboard → Authentication.</div></Card></div></main>;
}

function ResetPasswordScreen({ onDone }) {
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  async function submit(event) {
    event.preventDefault();
    setError('');
    if (password.length < 6) { setError('Password minimal 6 karakter.'); return; }
    if (password !== confirm) { setError('Konfirmasi password tidak cocok.'); return; }
    setBusy(true);
    const { error: updateError } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (updateError) setError(updateError.message);
    else setDone(true);
  }
  if (done) return <main className="grid min-h-screen place-items-center bg-[linear-gradient(135deg,_#06111f_0%,_#0a172a_52%,_#102540_100%)] px-5 text-white"><Card className="w-full max-w-md text-center"><div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-emerald-400/15 text-2xl">✅</div><h2 className="mt-4 text-2xl font-black">Password berhasil diubah</h2><p className="mt-2 text-sm leading-6 text-slate-400">Silakan login lagi dengan password baru kamu.</p><Button className="mt-5 w-full" onClick={onDone}>Lanjut ke Login</Button></Card></main>;
  return <main className="grid min-h-screen place-items-center bg-[linear-gradient(135deg,_#06111f_0%,_#0a172a_52%,_#102540_100%)] px-5 text-white"><Card className="w-full max-w-md"><div className="mb-6"><p className="text-sm font-bold text-nexa-teal">Reset Password</p><h2 className="mt-1 text-2xl font-black">Buat password baru</h2><p className="mt-2 text-sm leading-6 text-slate-400">Link reset valid. Masukkan password baru untuk akunmu.</p></div><form onSubmit={submit} className="space-y-4"><Input label="Password Baru" type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} required /><Input label="Konfirmasi Password" type="password" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} required />{error && <p className="rounded-2xl border border-rose-400/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-100">{error}</p>}<Button className="w-full" type="submit" disabled={busy}>{busy ? 'Menyimpan…' : 'Simpan Password Baru'}</Button></form></Card></main>;
}

function SetupScreen() {
  return <main className="grid min-h-screen place-items-center bg-[linear-gradient(135deg,_#06111f_0%,_#0a172a_52%,_#102540_100%)] px-5 text-white"><Card className="w-full max-w-2xl"><h1 className="text-3xl font-black">Supabase belum dikonfigurasi</h1><p className="mt-3 text-sm leading-7 text-slate-300">Aplikasi ini butuh environment variable sebelum jalan:</p><pre className="mt-4 rounded-2xl border border-white/10 bg-navy-950/70 p-4 text-sm leading-7 text-nexa-mint">VITE_SUPABASE_URL=https://xxxx.supabase.co{'\n'}VITE_SUPABASE_ANON_KEY=eyJhbGciOi...</pre><ol className="mt-4 list-decimal space-y-2 pl-5 text-sm leading-7 text-slate-300"><li>Buat project di supabase.com, jalankan <b className="text-white">supabase/schema.sql</b> di SQL Editor.</li><li>Buat user login di Authentication → Users.</li><li>Lokal: salin <b className="text-white">.env.example</b> jadi <b className="text-white">.env</b> lalu isi. Vercel: tambahkan dua variable di Project Settings → Environment Variables, lalu redeploy.</li></ol><p className="mt-4 text-xs text-slate-500">Detail lengkap ada di README.md.</p></Card></main>;
}

function LoadingScreen({ text }) {
  return <main className="grid min-h-screen place-items-center bg-[linear-gradient(135deg,_#06111f_0%,_#0a172a_52%,_#102540_100%)] text-white"><div className="text-center"><div className="mx-auto grid h-14 w-14 animate-pulse place-items-center rounded-2xl bg-nexa-teal text-2xl font-black text-navy-950">N</div><p className="mt-4 text-sm font-bold text-slate-300">{text || 'Memuat data dari Supabase…'}</p></div></main>;
}

function globalSearch(data, query) {
  const q = query.trim().toLowerCase();
  if (q.length < 2) return [];
  const hits = [];
  const push = (type, label, sub, target, scope) => hits.push({ type, label, sub, target, scope });
  data.projects.forEach((p) => { if (`${p.name} ${p.client}`.toLowerCase().includes(q)) push('Project', p.name, p.client, 'projects', 'projects'); });
  data.tasks.forEach((t) => { if (`${t.title} ${t.assignee} ${t.project}`.toLowerCase().includes(q)) push('Task', t.title, `${t.assignee} · ${t.status}`, 'tasks', 'tasks'); });
  data.leads.forEach((l) => { if (`${l.business} ${l.contact}`.toLowerCase().includes(q)) push('Lead', l.business, l.status, 'crm', 'crm'); });
  data.team.forEach((m) => { if (`${m.name} ${m.role} ${m.email}`.toLowerCase().includes(q)) push('Team', m.name, m.role, 'team', 'team'); });
  (data.invoices || []).forEach((i) => { if (`${i.number} ${i.client}`.toLowerCase().includes(q)) push('Invoice', i.number, `${i.client} · ${i.status}`, 'finance', 'finance'); });
  (data.paySlips || []).forEach((s) => { if (`${s.number} ${s.member}`.toLowerCase().includes(q)) push('Slip Gaji', s.number, s.member, 'payroll', 'payroll'); });
  (data.bugs || []).forEach((b) => { if (`${b.title} ${b.project}`.toLowerCase().includes(q)) push('Bug', b.title, b.status, 'qa', 'qa'); });
  return hits.slice(0, 12);
}

function Shell({ data, user, active, setActive, children, onLogout, syncState }) {
  const visibleNav = navItems.filter((item) => canAccess(user, item.scope));
  const syncLabel = { online: 'Cloud Synced', syncing: 'Syncing…', error: 'Sync Error', offline: 'Realtime Off' }[syncState] || 'Cloud';
  const syncTone = { online: 'success', syncing: 'warning', error: 'danger', offline: 'warning' }[syncState] || 'neutral';
  const notifications = buildNotifications(data, user);
  const [showNotif, setShowNotif] = useState(false);
  const [search, setSearch] = useState('');
  const { canInstall, installed, promptInstall } = useInstallPrompt();
  return <div className="min-h-screen bg-[radial-gradient(circle_at_top_right,_rgba(25,211,197,0.18),_transparent_30%),linear-gradient(180deg,_#06111f_0%,_#0a172a_50%,_#06111f_100%)] text-white"><aside className="fixed inset-y-0 left-0 z-30 hidden w-80 border-r border-white/10 bg-navy-950/80 p-5 backdrop-blur-xl xl:block"><div className="mb-8 flex items-center gap-3"><div className="grid h-11 w-11 place-items-center rounded-2xl bg-nexa-teal text-xl font-black text-navy-950">N</div><div><h1 className="font-black leading-none">NEXA Ops</h1><p className="mt-1 text-xs text-slate-400">{data.meta.appVersion}</p></div></div><nav className="space-y-2">{visibleNav.map((item) => <button key={item.id} onClick={() => setActive(item.id)} className={cn('flex w-full items-center gap-3 rounded-2xl px-4 py-3 text-left text-sm font-bold transition', active === item.id ? 'bg-nexa-teal text-navy-950' : 'text-slate-300 hover:bg-white/[0.07] hover:text-white')}><span>{item.icon}</span><span>{item.label}</span></button>)}</nav><div className="absolute bottom-5 left-5 right-5 rounded-3xl border border-white/10 bg-white/[0.04] p-4"><p className="text-xs text-slate-400">Logged in as</p><p className="mt-1 font-black">{user.name}</p><p className="text-xs text-nexa-teal">{user.role}</p><Button variant="secondary" className="mt-4 w-full" onClick={onLogout}>Logout</Button></div></aside><header className="sticky top-0 z-20 border-b border-white/10 bg-navy-950/80 backdrop-blur-xl xl:ml-80"><div className="flex items-center justify-between gap-2 px-4 py-3"><div className="min-w-0"><p className="truncate text-[10px] font-bold uppercase tracking-[0.2em] text-nexa-teal md:text-xs">{data.meta.targetUrl}</p><h2 className="truncate text-base font-black md:text-2xl">{navItems.find((item) => item.id === active)?.label || 'NEXA Ops'}</h2></div><div className="flex shrink-0 items-center gap-2"><div className="relative hidden md:block"><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Cari project, task, client…" className="w-56 rounded-2xl border border-white/10 bg-navy-950/70 px-3 py-2 text-sm text-white outline-none focus:border-nexa-teal/70 lg:w-72" />{search.trim().length >= 2 && <div className="absolute right-0 top-12 z-40 max-h-80 w-80 overflow-auto rounded-2xl border border-white/10 bg-navy-950/95 p-2 shadow-panel backdrop-blur-xl">{(() => { const results = globalSearch(data, search).filter((r) => canAccess(user, r.scope)); return results.length ? results.map((r, i) => <button key={i} onClick={() => { setActive(r.target); setSearch(''); }} className="flex w-full items-start gap-2 rounded-xl px-3 py-2 text-left hover:bg-white/[0.07]"><span className="mt-0.5 rounded-md bg-nexa-teal/15 px-1.5 py-0.5 text-[10px] font-black text-nexa-mint">{r.type}</span><span className="min-w-0"><span className="block truncate text-sm font-bold text-white">{r.label}</span><span className="block truncate text-xs text-slate-400">{r.sub}</span></span></button>) : <p className="px-3 py-4 text-center text-sm text-slate-500">Tidak ada hasil untuk "{search}"</p>; })()}</div>}</div>{canInstall && <button onClick={promptInstall} className="hidden rounded-2xl border border-nexa-teal/40 bg-nexa-teal/15 px-3 py-1.5 text-xs font-bold text-nexa-mint sm:inline-block" title="Install aplikasi">⤓ Install</button>}<div className="relative"><button onClick={() => setShowNotif((v) => !v)} className="relative rounded-2xl border border-white/15 bg-white/[0.06] px-3 py-1.5 text-sm" title="Notifikasi">🔔{notifications.length > 0 && <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-rose-500 px-1 text-[10px] font-black text-white">{notifications.length}</span>}</button>{showNotif && <div className="absolute right-0 top-12 z-40 max-h-96 w-80 overflow-auto rounded-2xl border border-white/10 bg-navy-950/95 p-2 shadow-panel backdrop-blur-xl"><div className="flex items-center justify-between px-3 py-2"><p className="text-sm font-black">Notifikasi</p><Pill>{notifications.length}</Pill></div>{notifications.length ? notifications.map((n) => <button key={n.id} onClick={() => { setActive(n.target); setShowNotif(false); }} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left hover:bg-white/[0.07]"><span className="text-lg">{n.icon}</span><span className="flex-1 text-sm text-slate-200">{n.text}</span><span className={cn('h-2 w-2 rounded-full', n.tone === 'danger' ? 'bg-rose-400' : n.tone === 'warning' ? 'bg-amber-300' : 'bg-nexa-teal')} /></button>) : <p className="px-3 py-6 text-center text-sm text-slate-500">Semua aman. Tidak ada yang mendesak. 🎉</p>}{canInstall && <button onClick={promptInstall} className="mt-2 w-full rounded-xl border border-nexa-teal/40 bg-nexa-teal/15 px-3 py-2 text-sm font-bold text-nexa-mint sm:hidden">⤓ Install aplikasi ke HP</button>}</div>}</div><span className="hidden sm:inline-flex"><Pill tone={syncTone}>{syncLabel}</Pill></span><span className={cn('inline-block h-2.5 w-2.5 rounded-full sm:hidden', syncState === 'online' ? 'bg-emerald-400' : syncState === 'syncing' ? 'animate-pulse bg-amber-300' : 'bg-rose-400')} title={syncLabel} /><Pill tone="success">{user.role}</Pill><button onClick={onLogout} className="rounded-2xl border border-white/15 bg-white/[0.06] px-3 py-1.5 text-xs font-bold text-slate-200 xl:hidden" title="Logout">⎋</button></div></div><div className="px-4 pb-2 md:hidden"><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Cari project, task, client…" className="w-full rounded-2xl border border-white/10 bg-navy-950/70 px-3 py-2 text-sm text-white outline-none focus:border-nexa-teal/70" />{search.trim().length >= 2 && <div className="mt-2 max-h-72 space-y-1 overflow-auto rounded-2xl border border-white/10 bg-navy-950/95 p-2">{(() => { const results = globalSearch(data, search).filter((r) => canAccess(user, r.scope)); return results.length ? results.map((r, i) => <button key={i} onClick={() => { setActive(r.target); setSearch(''); }} className="flex w-full items-start gap-2 rounded-xl px-3 py-2 text-left hover:bg-white/[0.07]"><span className="mt-0.5 rounded-md bg-nexa-teal/15 px-1.5 py-0.5 text-[10px] font-black text-nexa-mint">{r.type}</span><span className="min-w-0"><span className="block truncate text-sm font-bold text-white">{r.label}</span><span className="block truncate text-xs text-slate-400">{r.sub}</span></span></button>) : <p className="px-3 py-4 text-center text-sm text-slate-500">Tidak ada hasil</p>; })()}</div>}</div><nav className="flex gap-2 overflow-x-auto px-4 pb-3 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden xl:hidden">{visibleNav.map((item) => <button key={item.id} onClick={() => setActive(item.id)} className={cn('shrink-0 whitespace-nowrap rounded-full border px-4 py-2 text-xs font-bold transition', active === item.id ? 'border-nexa-teal bg-nexa-teal text-navy-950' : 'border-white/10 bg-white/[0.05] text-slate-300')}>{item.icon} {item.label}</button>)}</nav></header><main className="px-4 py-6 pb-16 xl:ml-80 xl:px-8">{children}</main></div>;
}

function AddTaskForm({ data, onAdd }) {
  const [form, setForm] = useState({ title: '', project: data.projects[0]?.name || '', assignee: data.team[0]?.name || '', status: 'Todo', priority: 'Medium', dueDate: '', division: 'Operations', notes: '' });
  function set(k, v) { setForm((f) => ({ ...f, [k]: v })); }
  function submit(e) { e.preventDefault(); if (!form.title.trim()) return; onAdd({ ...form, id: createId('task') }); setForm({ ...form, title: '', notes: '' }); }
  return <form onSubmit={submit} className="grid gap-3 lg:grid-cols-7"><Input label="Task" value={form.title} onChange={(e) => set('title', e.target.value)} placeholder="Tulis pekerjaan jelas" /><Select label="Project" value={form.project} onChange={(e) => set('project', e.target.value)}>{data.projects.map((p) => <option key={p.id}>{p.name}</option>)}</Select><Select label="Assignee" value={form.assignee} onChange={(e) => set('assignee', e.target.value)}>{data.team.map((m) => <option key={m.id}>{m.name}</option>)}</Select><Select label="Status" value={form.status} onChange={(e) => set('status', e.target.value)}>{taskStatuses.map((s) => <option key={s}>{s}</option>)}</Select><Select label="Priority" value={form.priority} onChange={(e) => set('priority', e.target.value)}>{priorities.map((p) => <option key={p}>{p}</option>)}</Select><Input label="Due" type="date" value={form.dueDate} onChange={(e) => set('dueDate', e.target.value)} /><Button className="self-end" type="submit">Add Task</Button></form>;
}

function Dashboard({ data, commit, user }) {
  const isCEO = user?.role === 'CEO';
  const [annForm, setAnnForm] = useState({ title: '', body: '' });
  function postAnnouncement(e) {
    e.preventDefault();
    if (!annForm.title.trim()) return;
    commit('announcements', (items) => [{ id: createId('ann'), date: today(), author: user.name, title: annForm.title.trim(), body: annForm.body.trim(), pinned: false }, ...items], `CEO posting pengumuman: ${annForm.title}`);
    setAnnForm({ title: '', body: '' });
  }
  const cashIn = data.transactions.filter((t) => t.type === 'Income').reduce((s, t) => s + Number(t.amount || 0), 0);
  const cashOut = [...data.transactions.filter((t) => t.type === 'Expense'), ...data.expenses].reduce((s, t) => s + Number(t.amount || 0), 0);
  const cash = cashIn - cashOut;
  const overdue = data.tasks.filter((t) => t.status !== 'Done' && t.dueDate && t.dueDate < today()).length;
  const openBugs = data.bugs.filter((b) => b.status !== 'Closed').length;
  const pendingApprovals = data.approvals.filter((a) => a.status === 'Pending CEO').length;
  const hotLeads = data.leads.filter((l) => l.temperature === 'Hot' || l.status === 'Proposal' || l.status === 'Negotiation').length;
  const clients = [...new Set([...data.projects.filter((p) => p.client && !p.client.toLowerCase().includes('internal')).map((p) => p.client), ...data.leads.map((l) => l.business)])];
  const todayAttendance = (data.attendance || []).filter((a) => a.date === today());
  const hadirToday = todayAttendance.filter((a) => ['Hadir', 'Remote'].includes(a.status)).length;
  const taskBreakdown = taskStatuses.map((s) => [s, data.tasks.filter((t) => t.status === s || (s === 'In Review' && t.status === 'Review')).length]);
  const cashTone = cash >= 5000000 ? 'success' : cash < 1000000 ? 'danger' : 'warning';
  const myRecord = todayAttendance.find((a) => a.member === user?.name);
  const myOpenTasks = data.tasks.filter((t) => t.assignee === user?.name && t.status !== 'Done').length;
  function quickCheckIn() {
    const time = new Date().toTimeString().slice(0, 5);
    commit('attendance', (items) => [{ id: createId('att'), date: today(), member: user.name, status: 'Hadir', checkIn: time, checkOut: '', markedBy: user.name, note: '' }, ...items], `${user.name} check-in via dashboard`);
  }
  const nextActions = [
    ['Kontrak/DP', data.projects.filter((p) => !['Internal', 'Signed'].includes(p.contractStatus) && p.client !== 'Internal Product').length, 'Project client tanpa kontrak signed'],
    ['QA Evidence', data.projects.filter((p) => ['Client Demo', 'Handover'].includes(p.workflow)).length, 'Pastikan test run tersedia sebelum demo'],
    ['Invoice Overdue', data.invoices.filter((i) => i.status === 'Overdue' || (i.status !== 'Paid' && i.dueDate && i.dueDate < today())).length, 'Ikuti protokol H+1 sampai H+30'],
    ['Client Risk', data.clientRisks.filter((r) => r.status !== 'Resolved').length, 'Dokumentasikan semua komunikasi']
  ];
  return <div><SectionHeader eyebrow="Executive cockpit" title="CEO Command Dashboard" description="Ringkasan operasional NEXA: uang, client, bug, approval, risiko, dan kerja tim. Kalau ini merah semua, bukan dashboard yang salah, itu realita yang mengetuk pintu." action={<Button onClick={() => commit('decisions', (items) => [{ id: createId('dec'), date: today(), title: 'Daily CEO review completed', type: 'Operations', owner: 'Fauzan', status: 'Active', notes: 'Review dashboard dan next action hari ini.' }, ...items], 'Tambah decision log dari dashboard')}>Log CEO Review</Button>} />
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4"><MiniCard label="Saldo Kas" value={rupiah(cash)} hint={cash >= 5000000 ? 'Sehat' : cash < 1000000 ? 'Kritis' : 'Waspada'} tone={cashTone} /><MiniCard label="Total Client" value={clients.length} hint={`${hotLeads} hot/closing`} tone={hotLeads ? 'warning' : 'neutral'} /><MiniCard label="Active Projects" value={data.projects.filter((p) => !['Done', 'Closed'].includes(p.status)).length} hint="Pipeline + internal" /><MiniCard label="Absensi Hari Ini" value={`${hadirToday}/${data.team.length}`} hint={hadirToday === data.team.length ? 'Full team' : `${data.team.length - todayAttendance.length} belum absen`} tone={hadirToday === data.team.length ? 'success' : 'warning'} /></div>
    <div className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-4"><MiniCard label="Overdue Tasks" value={overdue} hint={overdue ? 'Berbahaya' : 'Aman'} tone={overdue ? 'danger' : 'success'} /><MiniCard label="Open Bugs" value={openBugs} hint={openBugs ? 'Butuh QA' : 'Clean'} tone={openBugs ? 'warning' : 'success'} /><MiniCard label="Pending Approval" value={pendingApprovals} hint={pendingApprovals ? 'CEO action' : 'Clear'} tone={pendingApprovals ? 'warning' : 'success'} /><MiniCard label="Unpaid Invoice" value={rupiah(data.invoices.filter((i) => i.status !== 'Paid' && i.status !== 'Cancelled').reduce((s, i) => s + Number(i.amount || 0), 0))} hint="Tagih sesuai protokol" /></div>
    <div className="mt-6 rounded-3xl border border-white/10 bg-white/[0.04] p-5"><div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-[0.2em] text-nexa-teal">Profil Saya</p><h3 className="mt-1 text-xl font-black">Halo, {user?.name?.split(' ')[0]} 👋</h3><p className="mt-1 text-sm text-slate-400">{user?.role}{Number(user?.fee) > 0 ? ` · Fee ${user.fee}% dari pool` : ''} · {myOpenTasks} task aktif</p></div>{myRecord ? <Pill tone="success">Sudah absen: {myRecord.status}{myRecord.checkIn ? ` · in ${myRecord.checkIn}` : ''}</Pill> : <Button onClick={quickCheckIn}>✓ Check-in Hadir Sekarang</Button>}</div></div>\n    <div className="mt-6"><Card><div className="mb-4 flex items-center justify-between"><h3 className="text-xl font-black">📢 Pengumuman CEO</h3><Pill>{(data.announcements || []).length}</Pill></div>{isCEO && <form onSubmit={postAnnouncement} className="mb-4 grid gap-3 md:grid-cols-[1fr_1.6fr_auto]"><Input label="Judul" value={annForm.title} onChange={(e) => setAnnForm((f) => ({ ...f, title: e.target.value }))} placeholder="Mis: Meeting Jumat dimajukan" /><Input label="Isi" value={annForm.body} onChange={(e) => setAnnForm((f) => ({ ...f, body: e.target.value }))} placeholder="Detail pengumuman" /><Button className="self-end" type="submit">Post</Button></form>}<div className="space-y-3">{(data.announcements || []).length ? (data.announcements || []).slice(0, 5).map((a) => <div key={a.id} className="rounded-2xl border border-white/10 bg-white/[0.035] p-4"><div className="flex flex-wrap items-start justify-between gap-2"><p className="font-black">{a.pinned && '📌 '}{a.title}</p><span className="flex items-center gap-2"><span className="text-xs text-slate-400">{a.date} · {a.author}</span>{isCEO && <button className="text-rose-300" onClick={() => commit('announcements', (items) => items.filter((x) => x.id !== a.id), `Hapus pengumuman: ${a.title}`)}>✕</button>}</span></div>{a.body && <p className="mt-2 text-sm leading-6 text-slate-300">{a.body}</p>}</div>) : <EmptyState text="Belum ada pengumuman." />}</div></Card></div>
    <div className="mt-6 grid gap-5 xl:grid-cols-2"><Card><h3 className="mb-4 text-xl font-black">Task Pipeline</h3><div className="grid gap-3 sm:grid-cols-5">{taskBreakdown.map(([s, n]) => <div key={s} className="rounded-2xl border border-white/10 bg-white/[0.035] p-4 text-center"><p className="text-2xl font-black text-nexa-teal">{n}</p><p className="mt-1 text-xs font-bold text-slate-400">{s}</p></div>)}</div><div className="mt-4"><Progress value={data.tasks.length ? (taskBreakdown[4][1] / data.tasks.length) * 100 : 0} /><p className="mt-2 text-xs text-slate-400">{taskBreakdown[4][1]} dari {data.tasks.length} task selesai</p></div></Card><Card><h3 className="mb-4 text-xl font-black">Team Attendance Hari Ini</h3><div className="space-y-2">{data.team.map((m) => { const rec = todayAttendance.find((a) => a.member === m.name); return <div key={m.id} className="flex items-center justify-between rounded-2xl border border-white/10 bg-white/[0.035] p-3 text-sm"><span><b className="text-white">{m.name}</b> <span className="text-slate-400">· {m.role}</span></span><Pill>{rec ? rec.status : 'Belum absen'}</Pill></div>; })}</div></Card></div>
    <div className="mt-6 grid gap-5 xl:grid-cols-[1.2fr_0.8fr]"><Card><h3 className="mb-4 text-xl font-black">Project Health</h3><div className="space-y-4">{data.projects.map((p) => <div key={p.id} className="rounded-2xl border border-white/10 bg-white/[0.035] p-4"><div className="flex flex-wrap items-start justify-between gap-3"><div><p className="font-black">{p.name}</p><p className="mt-1 text-xs text-slate-400">{p.workflow} · {serviceName(p.serviceId)} · PM {p.pm}</p></div><div className="flex gap-2"><Pill>{p.health}</Pill><Pill>{p.dpStatus}</Pill></div></div><div className="mt-3"><Progress value={p.progress} /></div><p className="mt-2 text-xs text-slate-400">Progress {percent(p.progress)} · Deadline {p.deadline || 'belum diset'}</p></div>)}</div></Card><Card><h3 className="mb-4 text-xl font-black">Priority Radar</h3><div className="space-y-3">{nextActions.map(([label, value, hint]) => <div key={label} className="flex items-center justify-between rounded-2xl border border-white/10 bg-white/[0.035] p-4"><div><p className="font-black">{label}</p><p className="text-xs text-slate-400">{hint}</p></div><span className="text-2xl font-black text-nexa-teal">{value}</span></div>)}</div><div className="mt-5 rounded-2xl border border-nexa-teal/20 bg-nexa-teal/10 p-4 text-sm leading-6 text-slate-200">Cloud mode aktif: data tersimpan di Supabase Postgres dan tersinkronisasi realtime ke semua device. Tetap export JSON mingguan dari Settings sebagai backup.</div></Card></div>
    <div className="mt-6 grid gap-5 xl:grid-cols-2"><Card><h3 className="mb-4 text-xl font-black">Urgent Task</h3>{data.tasks.filter((t) => t.status !== 'Done').slice(0, 6).map((t) => <div key={t.id} className="mb-3 rounded-2xl border border-white/10 bg-white/[0.035] p-4"><div className="flex justify-between gap-3"><p className="font-bold">{t.title}</p><Pill>{t.priority}</Pill></div><p className="mt-1 text-xs text-slate-400">{t.project} · {t.assignee} · due {t.dueDate || 'belum diset'}</p></div>)}</Card><AuditLog data={data} compact /></div>
  </div>;
}

function Projects({ data, commit }) {
  const [selectedId, setSelectedId] = useState(data.projects[0]?.id || '');
  const selected = data.projects.find((p) => p.id === selectedId) || data.projects[0];
  function updateProject(id, patch, detail) { commit('projects', (items) => items.map((p) => p.id === id ? { ...p, ...patch } : p), detail || `Update project ${id}`); }
  function toggleChecklist(field, item) {
    const list = selected[field] || [];
    updateProject(selected.id, { [field]: list.includes(item) ? list.filter((x) => x !== item) : [...list, item] }, `Toggle checklist ${item}`);
  }
  const readiness = selected ? Math.round(((selected.kickoffDone?.length || 0) / kickoffChecklist.length) * 100) : 0;
  return <div><SectionHeader eyebrow="SOP-gated workflow" title="Project Workflow Control" description="Project client tidak boleh lompat ke development kalau kontrak, scope, harga, dan DP belum jelas. Mengejutkan, tapi bekerja profesional memang butuh gerbang, bukan nekat bertema startup." action={<Button onClick={() => commit('projects', (items) => [{ id: createId('project'), name: 'New Client Project', client: 'Client Name', serviceId: 'L4', workflow: 'Lead', status: 'Discovery', health: 'Watch', pm: 'Iqbal', owner: 'Mirza', techLead: 'Rian', value: 0, startDate: today(), deadline: '', progress: 0, contractStatus: 'Not Started', dpStatus: 'Belum DP', paymentStage: 'Lead / Discovery', scope: 'Tulis scope awal setelah discovery.', driveUrl: '', figmaUrl: '', repoUrl: '', kickoffDone: [], handoverDone: [], notes: '' }, ...items], 'Tambah project baru')}>New Project</Button>} />
    <div className="grid gap-5 xl:grid-cols-[0.95fr_1.05fr]"><Card><div className="space-y-3">{data.projects.map((p) => <button key={p.id} onClick={() => setSelectedId(p.id)} className={cn('w-full rounded-2xl border p-4 text-left transition', selected?.id === p.id ? 'border-nexa-teal bg-nexa-teal/10' : 'border-white/10 bg-white/[0.035] hover:bg-white/[0.06]')}><div className="flex flex-wrap justify-between gap-2"><p className="font-black">{p.name}</p><Pill>{p.workflow}</Pill></div><p className="mt-1 text-xs text-slate-400">{p.client} · {serviceName(p.serviceId)} · {rupiah(p.value)}</p><div className="mt-3"><Progress value={p.progress} /></div></button>)}</div></Card>{selected && <Card><div className="flex flex-wrap items-start justify-between gap-3"><div><h3 className="text-2xl font-black">{selected.name}</h3><p className="mt-1 text-sm text-slate-400">{selected.client} · PM {selected.pm} · Tech {selected.techLead}</p></div><div className="flex gap-2"><Pill>{selected.health}</Pill><Pill>{selected.contractStatus}</Pill></div></div><div className="mt-5 grid gap-3 md:grid-cols-3"><Select label="Workflow" value={selected.workflow} onChange={(e) => updateProject(selected.id, { workflow: e.target.value }, 'Update workflow project')}>{projectWorkflow.map((s) => <option key={s}>{s}</option>)}</Select><Select label="Status" value={selected.status} onChange={(e) => updateProject(selected.id, { status: e.target.value }, 'Update status project')}>{projectStatuses.map((s) => <option key={s}>{s}</option>)}</Select><Select label="Health" value={selected.health} onChange={(e) => updateProject(selected.id, { health: e.target.value }, 'Update health project')}>{healthOptions.map((s) => <option key={s}>{s}</option>)}</Select><Input label="Value" type="number" value={selected.value} onChange={(e) => updateProject(selected.id, { value: Number(e.target.value) }, 'Update project value')} /><Input label="Deadline" type="date" value={selected.deadline || ''} onChange={(e) => updateProject(selected.id, { deadline: e.target.value }, 'Update deadline')} /><Input label="Progress" type="number" min="0" max="100" value={selected.progress} onChange={(e) => updateProject(selected.id, { progress: Number(e.target.value) }, 'Update progress')} /></div><div className="mt-4 grid gap-3 md:grid-cols-3"><Input label="Drive URL" value={selected.driveUrl || ''} onChange={(e) => updateProject(selected.id, { driveUrl: e.target.value }, 'Update Drive URL')} /><Input label="Figma URL" value={selected.figmaUrl || ''} onChange={(e) => updateProject(selected.id, { figmaUrl: e.target.value }, 'Update Figma URL')} /><Input label="Repo URL" value={selected.repoUrl || ''} onChange={(e) => updateProject(selected.id, { repoUrl: e.target.value }, 'Update repo URL')} /></div><TextArea label="Scope" value={selected.scope || ''} onChange={(e) => updateProject(selected.id, { scope: e.target.value }, 'Update scope')} />
        <div className="mt-5 grid gap-5 lg:grid-cols-2"><div><div className="mb-3 flex items-center justify-between"><h4 className="font-black">Kickoff Readiness</h4><Pill tone={readiness >= 80 ? 'success' : readiness < 50 ? 'danger' : 'warning'}>{readiness}%</Pill></div><div className="space-y-2">{kickoffChecklist.map((item) => <label key={item} className="flex gap-3 rounded-2xl border border-white/10 bg-white/[0.035] p-3 text-sm"><input type="checkbox" checked={(selected.kickoffDone || []).includes(item)} onChange={() => toggleChecklist('kickoffDone', item)} /><span>{item}</span></label>)}</div></div><div><h4 className="mb-3 font-black">Handover Checklist</h4><div className="space-y-2">{handoverChecklist.map((item) => <label key={item} className="flex gap-3 rounded-2xl border border-white/10 bg-white/[0.035] p-3 text-sm"><input type="checkbox" checked={(selected.handoverDone || []).includes(item)} onChange={() => toggleChecklist('handoverDone', item)} /><span>{item}</span></label>)}</div></div></div></Card>}</div></div>;
}

function Tasks({ data, commit, user }) {
  const [filterAssignee, setFilterAssignee] = useState('All');
  const [filterProject, setFilterProject] = useState('All');
  function addTask(task) { commit('tasks', (items) => [task, ...items], `Tambah task: ${task.title}`); }
  function update(id, patch) { commit('tasks', (items) => items.map((t) => t.id === id ? { ...t, ...patch } : t), `Update task ${id}`); }
  function remove(id, title) { if (confirm(`Hapus task "${title}"?`)) commit('tasks', (items) => items.filter((t) => t.id !== id), `Hapus task: ${title}`); }
  function move(t, dir) {
    const idx = taskStatuses.indexOf(t.status);
    const next = taskStatuses[Math.min(taskStatuses.length - 1, Math.max(0, idx + dir))];
    if (next !== t.status) update(t.id, { status: next });
  }
  const filtered = data.tasks.filter((t) => (filterAssignee === 'All' || t.assignee === filterAssignee) && (filterProject === 'All' || t.project === filterProject));
  const grouped = taskStatuses.map((status) => [status, filtered.filter((t) => t.status === status || (status === 'In Review' && t.status === 'Review'))]);
  const doneCount = filtered.filter((t) => t.status === 'Done').length;
  const completion = filtered.length ? Math.round((doneCount / filtered.length) * 100) : 0;
  const overdueCount = filtered.filter((t) => t.status !== 'Done' && t.dueDate && t.dueDate < today()).length;
  return <div><SectionHeader eyebrow="Execution" title="Work Board" description="To-do list lengkap: Backlog, Todo, In Progress, In Review, Done. Task harus punya owner, priority, dan deadline. Kalau tidak, itu bukan task, itu harapan kosong dengan font tebal." action={<div className="flex gap-2"><Button variant="secondary" onClick={() => setFilterAssignee(user?.name || 'All')}>My Tasks</Button><Button variant="ghost" onClick={() => { setFilterAssignee('All'); setFilterProject('All'); }}>Reset Filter</Button></div>} />
    <div className="mb-5 grid gap-4 md:grid-cols-4"><MiniCard label="Total Task" value={filtered.length} hint={`${doneCount} selesai`} /><MiniCard label="Completion" value={percent(completion)} hint={completion >= 70 ? 'Bagus' : 'Genjot'} tone={completion >= 70 ? 'success' : 'warning'} /><MiniCard label="In Review" value={filtered.filter((t) => t.status === 'In Review' || t.status === 'Review').length} hint="Tunggu review" /><MiniCard label="Overdue" value={overdueCount} hint={overdueCount ? 'Lewat deadline' : 'Aman'} tone={overdueCount ? 'danger' : 'success'} /></div>
    <Card className="mb-5"><AddTaskForm data={data} onAdd={addTask} /><div className="mt-4 grid gap-3 md:grid-cols-2"><Select label="Filter Assignee" value={filterAssignee} onChange={(e) => setFilterAssignee(e.target.value)}><option>All</option>{data.team.map((m) => <option key={m.id}>{m.name}</option>)}</Select><Select label="Filter Project" value={filterProject} onChange={(e) => setFilterProject(e.target.value)}><option>All</option>{[...new Set(data.tasks.map((t) => t.project))].map((p) => <option key={p}>{p}</option>)}</Select></div></Card>
    <div className="grid gap-4 lg:grid-cols-2 xl:grid-cols-5">{grouped.map(([status, tasks]) => <Card key={status}><div className="mb-4 flex items-center justify-between"><h3 className="text-lg font-black">{status}</h3><Pill>{tasks.length}</Pill></div><div className="space-y-3">{tasks.length ? tasks.map((t) => { const late = t.status !== 'Done' && t.dueDate && t.dueDate < today(); return <div key={t.id} className={cn('rounded-2xl border p-4', late ? 'border-rose-400/40 bg-rose-500/[0.07]' : 'border-white/10 bg-white/[0.035]')}><div className="flex justify-between gap-3"><p className="font-bold leading-5">{t.title}</p><Pill>{t.priority}</Pill></div><p className="mt-2 text-xs text-slate-400">{t.project}</p><p className="text-xs text-slate-400">{t.assignee} · due {t.dueDate || 'belum diset'}{late ? ` · telat H+${daysLate(t.dueDate)}` : ''}</p><div className="mt-3 flex items-center gap-2"><Button variant="secondary" className="px-3 py-1.5 text-xs" onClick={() => move(t, -1)} disabled={taskStatuses.indexOf(t.status) <= 0}>←</Button><Button variant="secondary" className="px-3 py-1.5 text-xs" onClick={() => move(t, 1)} disabled={t.status === 'Done'}>→</Button><Button variant="danger" className="ml-auto px-3 py-1.5 text-xs" onClick={() => remove(t.id, t.title)}>✕</Button></div><div className="mt-2"><Select label="" value={taskStatuses.includes(t.status) ? t.status : 'In Review'} onChange={(e) => update(t.id, { status: e.target.value })}>{taskStatuses.map((s) => <option key={s}>{s}</option>)}</Select></div></div>; }) : <EmptyState text="Kosong. Mukjizat kecil." />}</div></Card>)}</div></div>;
}

function Attendance({ data, commit, user }) {
  const canManage = ATTENDANCE_MANAGERS.includes(user.role);
  const [date, setDate] = useState(today());
  const records = (data.attendance || []).filter((a) => a.date === date);
  function recordFor(name) { return records.find((a) => a.member === name); }
  function mark(member, status) {
    const existing = recordFor(member);
    const time = new Date().toTimeString().slice(0, 5);
    if (existing) {
      commit('attendance', (items) => items.map((a) => a.id === existing.id ? { ...a, status, markedBy: user.name } : a), `${user.name} update absensi ${member}: ${status}`);
    } else {
      commit('attendance', (items) => [{ id: createId('att'), date, member, status, checkIn: status === 'Hadir' || status === 'Remote' ? time : '', checkOut: '', markedBy: user.name, note: '' }, ...items], `${user.name} absen ${member}: ${status}`);
    }
  }
  function checkOut(member) {
    const existing = recordFor(member);
    if (!existing) return;
    commit('attendance', (items) => items.map((a) => a.id === existing.id ? { ...a, checkOut: new Date().toTimeString().slice(0, 5) } : a), `Check-out ${member}`);
  }
  function updateNote(id, note) { commit('attendance', (items) => items.map((a) => a.id === id ? { ...a, note } : a), 'Update catatan absensi'); }
  const monthPrefix = date.slice(0, 7);
  const monthRecap = data.team.map((m) => {
    const recs = (data.attendance || []).filter((a) => a.member === m.name && a.date.startsWith(monthPrefix));
    return { name: m.name, role: m.role, hadir: recs.filter((a) => ['Hadir', 'Remote'].includes(a.status)).length, izin: recs.filter((a) => ['Izin', 'Sakit', 'Cuti'].includes(a.status)).length, alpha: recs.filter((a) => a.status === 'Alpha').length };
  });
  const hadirToday = records.filter((a) => ['Hadir', 'Remote'].includes(a.status)).length;
  return <div><SectionHeader eyebrow="People presence" title="Attendance Center" description={canManage ? 'Kamu punya akses absen anggota lain (CEO/CTO/PM). Tandai status harian tim: Hadir, Remote, Izin, Sakit, Cuti, Alpha. Absensi tanpa catatan itu gosip, bukan data.' : 'Check-in dirimu sendiri di sini. Hanya CEO/CTO/PM yang bisa mengubah absensi anggota lain.'} action={<Input label="Tanggal" type="date" value={date} onChange={(e) => setDate(e.target.value)} />} />
    <div className="grid gap-4 md:grid-cols-4"><MiniCard label="Hadir Hari Ini" value={`${hadirToday}/${data.team.length}`} hint={hadirToday === data.team.length ? 'Full team' : 'Belum lengkap'} tone={hadirToday === data.team.length ? 'success' : 'warning'} /><MiniCard label="Izin/Sakit/Cuti" value={records.filter((a) => ['Izin', 'Sakit', 'Cuti'].includes(a.status)).length} /><MiniCard label="Alpha" value={records.filter((a) => a.status === 'Alpha').length} hint={records.some((a) => a.status === 'Alpha') ? 'Follow up' : 'Bersih'} tone={records.some((a) => a.status === 'Alpha') ? 'danger' : 'success'} /><MiniCard label="Belum Absen" value={data.team.length - records.length} /></div>
    <div className="mt-5 grid gap-5 xl:grid-cols-[1.2fr_0.8fr]"><Card><h3 className="mb-4 text-xl font-black">Absensi {date}</h3><div className="space-y-3">{data.team.map((m) => { const rec = recordFor(m.name); const editable = canManage || m.name === user.name; return <div key={m.id} className="rounded-2xl border border-white/10 bg-white/[0.035] p-4"><div className="flex flex-wrap items-center justify-between gap-3"><div><p className="font-black">{m.name}</p><p className="text-xs text-slate-400">{m.role}{rec?.markedBy ? ` · diabsen oleh ${rec.markedBy}` : ''}</p></div><div className="flex items-center gap-2"><Pill>{rec?.status || 'Belum absen'}</Pill>{rec?.checkIn && <span className="text-xs text-slate-400">in {rec.checkIn}{rec.checkOut ? ` · out ${rec.checkOut}` : ''}</span>}</div></div>{editable ? <div className="mt-3 flex flex-wrap gap-2">{attendanceStatuses.map((s) => <Button key={s} variant={rec?.status === s ? 'primary' : 'secondary'} className="px-3 py-1.5 text-xs" onClick={() => mark(m.name, s)}>{s}</Button>)}{rec && ['Hadir', 'Remote'].includes(rec.status) && !rec.checkOut && <Button variant="ghost" className="px-3 py-1.5 text-xs" onClick={() => checkOut(m.name)}>Check-out</Button>}</div> : <p className="mt-2 text-xs text-slate-500">Hanya CEO/CTO/PM yang bisa mengubah absensi anggota lain.</p>}{rec && editable && <div className="mt-3"><Input label="Catatan" value={rec.note || ''} onChange={(e) => updateNote(rec.id, e.target.value)} placeholder="Mis: izin setengah hari, ada UTS" /></div>}</div>; })}</div></Card><div className="space-y-5"><Card><h3 className="mb-4 text-xl font-black">Rekap Bulan {monthPrefix}</h3><Table columns={['Member', 'Hadir', 'Izin/Sakit/Cuti', 'Alpha']} rows={monthRecap} renderRow={(r) => <tr key={r.name}><td className="px-4 py-3"><p className="font-bold text-white">{r.name}</p><p className="text-xs text-slate-400">{r.role}</p></td><td className="px-4 py-3"><Pill tone="success">{r.hadir}</Pill></td><td className="px-4 py-3"><Pill tone="warning">{r.izin}</Pill></td><td className="px-4 py-3"><Pill tone={r.alpha ? 'danger' : 'neutral'}>{r.alpha}</Pill></td></tr>} /></Card><Card><h3 className="mb-4 text-xl font-black">Riwayat Absensi</h3><div className="max-h-[420px] space-y-3 overflow-auto">{(data.attendance || []).slice(0, 30).map((a) => <div key={a.id} className="rounded-2xl border border-white/10 bg-white/[0.035] p-4"><div className="flex justify-between gap-3"><p className="font-bold">{a.member}</p><Pill>{a.status}</Pill></div><p className="mt-1 text-xs text-slate-400">{a.date}{a.checkIn ? ` · in ${a.checkIn}` : ''}{a.checkOut ? ` · out ${a.checkOut}` : ''} · oleh {a.markedBy}</p>{a.note && <p className="mt-2 text-sm text-slate-400">{a.note}</p>}</div>)}</div></Card></div></div></div>;
}

function printSlipPDF(slip) {
  const earn = (slip.earnings || []).map((e) => `<tr><td>${e.label}<br><small>${e.category}</small></td><td class="num">${rupiah(e.amount)}</td></tr>`).join('');
  const ded = (slip.deductions || []).length ? (slip.deductions || []).map((d) => `<tr><td>${d.label}<br><small>${d.category}</small></td><td class="num">-${rupiah(d.amount)}</td></tr>`).join('') : '<tr><td colspan="2"><small>Tidak ada potongan</small></td></tr>';
  const html = `<!doctype html><html><head><meta charset="utf-8"><title>${slip.number}</title><style>
  *{font-family:-apple-system,Segoe UI,Roboto,Arial,sans-serif;box-sizing:border-box}
  body{margin:0;padding:32px;color:#0a172a}
  .head{display:flex;justify-content:space-between;align-items:flex-start;border-bottom:3px solid #0a172a;padding-bottom:16px}
  .logo{width:44px;height:44px;border-radius:12px;background:#19d3c5;color:#06111f;display:flex;align-items:center;justify-content:center;font-weight:900;font-size:24px}
  h1{margin:0;font-size:20px}.muted{color:#5b6b82;font-size:13px;margin-top:2px}
  .meta{margin-top:20px;display:grid;grid-template-columns:1fr 1fr;gap:8px;font-size:14px}
  .meta b{color:#0a172a}
  table{width:100%;border-collapse:collapse;margin-top:18px;font-size:14px}
  th{text-align:left;background:#f1f5f9;padding:8px 10px;font-size:12px;text-transform:uppercase;letter-spacing:.5px;color:#5b6b82}
  td{padding:10px;border-bottom:1px solid #e2e8f0;vertical-align:top}
  small{color:#94a3b8}.num{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}
  .total{margin-top:18px;display:flex;justify-content:space-between;align-items:center;background:#0a172a;color:#fff;padding:16px 20px;border-radius:12px}
  .total .v{font-size:22px;font-weight:900;color:#19d3c5}
  .foot{margin-top:24px;font-size:12px;color:#94a3b8;border-top:1px solid #e2e8f0;padding-top:12px}
  @media print{body{padding:0}}
  </style></head><body onload="window.print()">
  <div class="head"><div><div style="display:flex;gap:12px;align-items:center"><div class="logo">N</div><div><h1>SLIP GAJI</h1><div class="muted">NEXA Tech Labs</div></div></div></div><div style="text-align:right"><div style="font-weight:900">${slip.number}</div><div class="muted">${slip.status}</div></div></div>
  <div class="meta"><div><b>Nama:</b> ${slip.member}</div><div><b>Periode:</b> ${slip.period}</div><div><b>Role:</b> ${slip.role}</div><div><b>Project:</b> ${slip.project}</div><div><b>Pool Fee Tim (50%):</b> ${rupiah(slip.poolAmount)}</div><div><b>Persentase:</b> ${slip.percent}%</div></div>
  <table><thead><tr><th>Pemasukan</th><th class="num">Jumlah</th></tr></thead><tbody>${earn}</tbody></table>
  <table><thead><tr><th>Potongan</th><th class="num">Jumlah</th></tr></thead><tbody>${ded}</tbody></table>
  <div class="total"><span>TOTAL DITERIMA (NET)</span><span class="v">${rupiah(slipNet(slip))}</span></div>
  <div class="foot">Diterbitkan oleh ${slip.issuedBy} · ${(slip.issuedAt || '').slice(0, 10)} · Slip ini sah tanpa tanda tangan basah. ${APP_URL}</div>
  </body></html>`;
  const w = window.open('', '_blank');
  if (!w) { alert('Pop-up diblokir. Izinkan pop-up untuk download PDF slip.'); return; }
  w.document.write(html);
  w.document.close();
}

function slipNet(slip) {
  const earn = (slip.earnings || []).reduce((s, e) => s + Number(e.amount || 0), 0);
  const ded = (slip.deductions || []).reduce((s, d) => s + Number(d.amount || 0), 0);
  return earn - ded;
}
function slipText(slip) {
  const earn = (slip.earnings || []).map((e) => `+ ${e.label} (${e.category}): ${rupiah(e.amount)}`).join('\n');
  const ded = (slip.deductions || []).map((d) => `- ${d.label} (${d.category}): ${rupiah(d.amount)}`).join('\n');
  return `═══ SLIP GAJI NEXA ═══\nNo: ${slip.number}\nPeriode: ${slip.period}\nNama: ${slip.member} · ${slip.role}\nProject: ${slip.project} (${rupiah(slip.projectValue)})\nPool Fee Tim 50%: ${rupiah(slip.poolAmount)}\nPersentase Fee: ${slip.percent}%\n\nPEMASUKAN:\n${earn || '-'}\n\nPOTONGAN:\n${ded || '-'}\n\nTOTAL DITERIMA (NET): ${rupiah(slipNet(slip))}\n\nStatus: ${slip.status}\nDiterbitkan oleh: ${slip.issuedBy} · ${slip.issuedAt?.slice(0, 10) || '-'}\nNEXA Tech Labs · ${APP_URL}`;
}

function Payroll({ data, commit, user }) {
  const canManage = PAYROLL_MANAGERS.includes(user.role);
  const isCEO = user.role === 'CEO';
  const slips = (data.paySlips || []).filter((s) => canManage || s.member === user.name);
  const [selectedId, setSelectedId] = useState('');
  const selected = slips.find((s) => s.id === selectedId) || null;
  const [projectId, setProjectId] = useState(data.projects.find((p) => Number(p.value) > 0)?.id || data.projects[0]?.id || '');
  const [period, setPeriod] = useState(today().slice(0, 7));
  const [lineForm, setLineForm] = useState({ kind: 'earning', label: '', category: 'Bonus', amount: 0 });
  const project = data.projects.find((p) => p.id === projectId);
  const totalFee = data.team.reduce((s, m) => s + Number(m.fee || 0), 0);
  const totalPaidThisMonth = (data.paySlips || []).filter((s) => s.status === 'Paid' && s.period === today().slice(0, 7)).reduce((s, x) => s + slipNet(x), 0);

  function updateFee(id, fee) { commit('team', (items) => items.map((m) => m.id === id ? { ...m, fee: Number(fee) } : m), 'CEO update persentase fee'); }
  function updateSlip(id, patch, detail) { commit('paySlips', (items) => items.map((s) => s.id === id ? { ...s, ...patch } : s), detail || `Update slip ${id}`); }

  function generateSlips() {
    if (!project || Number(project.value) <= 0) { alert('Pilih project dengan nilai > 0 dulu. Slip gaji dari project gratis itu genre fiksi.'); return; }
    const pool = Math.round(Number(project.value) * 0.5);
    const seqBase = (data.paySlips || []).length;
    const newSlips = data.team.filter((m) => Number(m.fee) > 0).map((m, idx) => {
      const gross = Math.round(pool * (Number(m.fee) / 100));
      return { id: createId('slip'), number: `SLIP-${period.replace('-', '')}-${String(seqBase + idx + 1).padStart(3, '0')}`, member: m.name, role: m.role, period, project: project.name, projectValue: Number(project.value), poolAmount: pool, percent: Number(m.fee), earnings: [{ id: createId('earn'), label: `Fee project ${project.name}`, category: 'Fee Project', amount: gross }], deductions: [], status: 'Draft', issuedBy: user.name, issuedAt: new Date().toISOString(), notes: '' };
    });
    commit('paySlips', (items) => [...newSlips, ...items], `${user.name} generate ${newSlips.length} slip gaji periode ${period} (${project.name})`);
  }

  function addLine(slip) {
    if (!lineForm.label || Number(lineForm.amount) <= 0) return;
    const entry = { id: createId(lineForm.kind === 'earning' ? 'earn' : 'ded'), label: lineForm.label, category: lineForm.category, amount: Number(lineForm.amount) };
    const field = lineForm.kind === 'earning' ? 'earnings' : 'deductions';
    updateSlip(slip.id, { [field]: [...(slip[field] || []), entry] }, `Tambah ${lineForm.kind === 'earning' ? 'pemasukan' : 'potongan'} slip ${slip.member}: ${lineForm.label}`);
    setLineForm({ ...lineForm, label: '', amount: 0 });
  }
  function removeLine(slip, kind, lineId) {
    const field = kind === 'earning' ? 'earnings' : 'deductions';
    updateSlip(slip.id, { [field]: (slip[field] || []).filter((x) => x.id !== lineId) }, `Hapus item slip ${slip.member}`);
  }
  function markPaid(slip) {
    if (!confirm(`Tandai slip ${slip.member} (${rupiah(slipNet(slip))}) sebagai DIBAYAR dan catat sebagai pengeluaran kas?`)) return;
    updateSlip(slip.id, { status: 'Paid', paidAt: new Date().toISOString() }, `Slip gaji ${slip.member} dibayar oleh ${user.name}`);
    commit('transactions', (items) => [{ id: createId('trx'), date: today(), type: 'Expense', category: 'Gaji/Fee Tim', project: slip.project, description: `Pembayaran slip gaji ${slip.number} · ${slip.member} (${slip.period})`, amount: slipNet(slip), proofUrl: '' }, ...items], `Catat pengeluaran gaji ${slip.member}`);
  }

  return <div><SectionHeader eyebrow="Payroll automation" title="Slip Gaji & Fee Distribution" description={canManage ? 'Hitungan otomatis: nilai project → pool fee tim 50% → dibagi sesuai persentase. Persenan diatur CEO, slip diterbitkan Finance (Rangga). Bayar gaji tanpa slip itu bukan startup culture, itu kekacauan administratif.' : 'Slip gaji kamu muncul di sini setelah diterbitkan oleh Finance. Persentase fee diatur CEO berdasarkan kontribusi.'} action={canManage && <div className="flex flex-wrap items-end gap-2"><Select label="Project" value={projectId} onChange={(e) => setProjectId(e.target.value)}>{data.projects.map((p) => <option key={p.id} value={p.id}>{p.name} · {rupiah(p.value)}</option>)}</Select><Input label="Periode" type="month" value={period} onChange={(e) => setPeriod(e.target.value)} /><Button onClick={generateSlips}>Generate Slip Semua Anggota</Button></div>} />
    <div className="grid gap-4 md:grid-cols-4"><MiniCard label="Pool Fee Project Terpilih" value={rupiah(Number(project?.value || 0) * 0.5)} hint={project?.name || '-'} /><MiniCard label="Total Persentase Fee" value={`${totalFee}%`} hint={totalFee > 100 ? 'Lebih dari 100%!' : `Sisa ${100 - totalFee}% ke kas`} tone={totalFee > 100 ? 'danger' : 'success'} /><MiniCard label="Slip Diterbitkan" value={(data.paySlips || []).length} /><MiniCard label="Gaji Dibayar Bulan Ini" value={rupiah(totalPaidThisMonth)} /></div>
    <div className="mt-5 grid gap-5 xl:grid-cols-[0.9fr_1.1fr]">
      <div className="space-y-5">
        <Card><h3 className="mb-1 text-xl font-black">Pengaturan Persentase Fee</h3><p className="mb-4 text-xs text-slate-400">{isCEO ? 'Hanya CEO yang bisa mengubah. Persentase mencerminkan kontribusi — naik turun sesuai performa.' : 'Read-only. Persentase diatur CEO.'}</p><div className="space-y-2">{data.team.map((m) => <div key={m.id} className="flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-white/[0.035] p-3"><div><p className="text-sm font-black">{m.name}</p><p className="text-xs text-slate-400">{m.role}</p></div>{isCEO ? <div className="w-24"><Input label="" type="number" min="0" max="100" value={m.fee} onChange={(e) => updateFee(m.id, e.target.value)} /></div> : <Pill tone={Number(m.fee) <= 2 ? 'warning' : 'neutral'}>{m.fee}%</Pill>}</div>)}</div><div className="mt-4 rounded-2xl border border-nexa-teal/20 bg-nexa-teal/10 p-4 text-sm leading-6 text-slate-200">Contoh kebijakan aktif: <b className="text-white">Yusuf 2%</b> karena baru 1x posting konten. Konsisten 3 konten/minggu → persentase dinaikkan CEO. Insentif itu bekerja dua arah.</div></Card>
        <Card><h3 className="mb-4 text-xl font-black">Daftar Slip {!canManage && '(Milikmu)'}</h3><div className="max-h-[480px] space-y-3 overflow-auto">{slips.length ? slips.map((s) => <button key={s.id} onClick={() => setSelectedId(s.id)} className={cn('w-full rounded-2xl border p-4 text-left transition', selected?.id === s.id ? 'border-nexa-teal bg-nexa-teal/10' : 'border-white/10 bg-white/[0.035] hover:bg-white/[0.06]')}><div className="flex flex-wrap justify-between gap-2"><p className="font-black">{s.member}</p><Pill>{s.status}</Pill></div><p className="mt-1 text-xs text-slate-400">{s.number} · {s.period} · {s.percent}%</p><p className="mt-1 text-sm font-black text-nexa-teal">{rupiah(slipNet(s))}</p></button>) : <EmptyState text="Belum ada slip. Generate dari project yang nilainya sudah disetujui." />}</div></Card>
      </div>
      {selected ? <Card><div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-xs font-black uppercase tracking-[0.2em] text-nexa-teal">{selected.number}</p><h3 className="mt-1 text-2xl font-black">{selected.member}</h3><p className="text-sm text-slate-400">{selected.role} · Periode {selected.period}</p></div><Pill>{selected.status}</Pill></div>
        <div className="mt-4 rounded-2xl border border-white/10 bg-white/[0.035] p-4 text-sm leading-7 text-slate-300"><p><b className="text-white">Project:</b> {selected.project} · {rupiah(selected.projectValue)}</p><p><b className="text-white">Pool Fee Tim (50%):</b> {rupiah(selected.poolAmount)}</p><p><b className="text-white">Persentase:</b> {selected.percent}% → otomatis {rupiah(Math.round(selected.poolAmount * selected.percent / 100))}</p></div>
        <div className="mt-4"><h4 className="mb-2 font-black text-emerald-200">Pemasukan</h4><div className="space-y-2">{(selected.earnings || []).map((e) => <div key={e.id} className="flex items-center justify-between rounded-2xl border border-emerald-400/20 bg-emerald-400/[0.06] p-3 text-sm"><span>{e.label} <span className="text-xs text-slate-400">· {e.category}</span></span><span className="flex items-center gap-2"><b>{rupiah(e.amount)}</b>{canManage && selected.status !== 'Paid' && <button className="text-rose-300" onClick={() => removeLine(selected, 'earning', e.id)}>✕</button>}</span></div>)}</div></div>
        <div className="mt-4"><h4 className="mb-2 font-black text-rose-200">Potongan</h4><div className="space-y-2">{(selected.deductions || []).length ? (selected.deductions || []).map((d) => <div key={d.id} className="flex items-center justify-between rounded-2xl border border-rose-400/20 bg-rose-500/[0.06] p-3 text-sm"><span>{d.label} <span className="text-xs text-slate-400">· {d.category}</span></span><span className="flex items-center gap-2"><b>-{rupiah(d.amount)}</b>{canManage && selected.status !== 'Paid' && <button className="text-rose-300" onClick={() => removeLine(selected, 'deduction', d.id)}>✕</button>}</span></div>) : <p className="text-sm text-slate-500">Tidak ada potongan.</p>}</div></div>
        <div className="mt-5 flex items-center justify-between rounded-2xl border border-nexa-teal/30 bg-nexa-teal/10 p-4"><p className="font-black">TOTAL DITERIMA (NET)</p><p className="text-2xl font-black text-nexa-teal">{rupiah(slipNet(selected))}</p></div>
        {canManage && selected.status !== 'Paid' && <div className="mt-5 rounded-2xl border border-white/10 bg-white/[0.035] p-4"><h4 className="mb-3 font-black">Tambah Item</h4><div className="grid gap-3 md:grid-cols-4"><Select label="Jenis" value={lineForm.kind} onChange={(e) => setLineForm((f) => ({ ...f, kind: e.target.value, category: e.target.value === 'earning' ? 'Bonus' : 'Kasbon' }))}><option value="earning">Pemasukan</option><option value="deduction">Potongan</option></Select><Select label="Kategori" value={lineForm.category} onChange={(e) => setLineForm((f) => ({ ...f, category: e.target.value }))}>{(lineForm.kind === 'earning' ? earningCategories : deductionCategories).map((c) => <option key={c}>{c}</option>)}</Select><Input label="Keterangan" value={lineForm.label} onChange={(e) => setLineForm((f) => ({ ...f, label: e.target.value }))} placeholder="Mis: bonus lembur deploy" /><Input label="Jumlah" type="number" value={lineForm.amount} onChange={(e) => setLineForm((f) => ({ ...f, amount: e.target.value }))} /></div><Button className="mt-3" onClick={() => addLine(selected)}>Tambahkan</Button></div>}
        <div className="mt-5 flex flex-wrap gap-2">{canManage && <Select label="" value={selected.status} onChange={(e) => updateSlip(selected.id, { status: e.target.value }, `Update status slip ${selected.member}`)}>{slipStatuses.map((s) => <option key={s}>{s}</option>)}</Select>}<Button variant="secondary" onClick={() => copyToClipboard(slipText(selected))}>Copy Slip (kirim via WA)</Button><Button variant="secondary" onClick={() => printSlipPDF(selected)}>⤓ Download PDF</Button>{canManage && selected.status !== 'Paid' && <Button onClick={() => markPaid(selected)}>Tandai Dibayar + Catat Pengeluaran</Button>}</div>
        <p className="mt-3 text-xs text-slate-500">Saat ditandai dibayar, pengeluaran kategori "Gaji/Fee Tim" otomatis tercatat di Finance.</p></Card> : <Card><EmptyState text="Pilih slip di kiri untuk lihat rincian pemasukan, potongan, dan total bersih." /></Card>}
    </div></div>;
}

function Calendar({ data, setActive }) {
  const [cursor, setCursor] = useState(() => { const d = new Date(); return { y: d.getFullYear(), m: d.getMonth() }; });
  const events = [];
  data.projects.forEach((p) => { if (p.deadline) events.push({ date: p.deadline, type: 'Project', label: p.name, tone: 'warning', target: 'projects' }); });
  data.tasks.forEach((t) => { if (t.dueDate && t.status !== 'Done') events.push({ date: t.dueDate, type: 'Task', label: t.title, tone: t.dueDate < today() ? 'danger' : 'neutral', target: 'tasks' }); });
  (data.invoices || []).forEach((i) => { if (i.dueDate && i.status !== 'Paid') events.push({ date: i.dueDate, type: 'Invoice', label: `${i.number} · ${i.client}`, tone: 'warning', target: 'finance' }); });


  const first = new Date(cursor.y, cursor.m, 1);
  const startDay = first.getDay();
  const daysInMonth = new Date(cursor.y, cursor.m + 1, 0).getDate();
  const monthName = first.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' });
  const cells = [];
  for (let i = 0; i < startDay; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);
  function dateStr(d) { return `${cursor.y}-${String(cursor.m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`; }
  function shift(delta) { const m = cursor.m + delta; const y = cursor.y + Math.floor(m / 12); setCursor({ y, m: ((m % 12) + 12) % 12 }); }
  const upcoming = events.filter((e) => e.date >= today()).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 12);
  const toneClass = { danger: 'bg-rose-500/20 text-rose-200 border-rose-400/30', warning: 'bg-amber-400/15 text-amber-200 border-amber-300/30', neutral: 'bg-nexa-teal/15 text-nexa-mint border-nexa-teal/30' };

  return <div><SectionHeader eyebrow="Timeline" title="Kalender Deadline" description="Semua deadline project, jatuh tempo invoice, due date task, dan akhir kontrak dalam satu tampilan. Karena 'lupa deadline' bukan alasan, itu gejala." action={<div className="flex items-center gap-2"><Button variant="secondary" onClick={() => shift(-1)}>←</Button><span className="min-w-40 text-center font-black">{monthName}</span><Button variant="secondary" onClick={() => shift(1)}>→</Button></div>} />
    <div className="grid gap-5 xl:grid-cols-[1.4fr_0.6fr]"><Card><div className="grid grid-cols-7 gap-1 text-center text-xs font-black text-slate-400">{['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'].map((d) => <div key={d} className="py-2">{d}</div>)}</div><div className="grid grid-cols-7 gap-1">{cells.map((d, i) => { if (!d) return <div key={i} />; const ds = dateStr(d); const dayEvents = events.filter((e) => e.date === ds); const isToday = ds === today(); return <div key={i} className={cn('min-h-16 rounded-xl border p-1.5 text-left', isToday ? 'border-nexa-teal bg-nexa-teal/10' : 'border-white/10 bg-white/[0.025]')}><div className={cn('text-xs font-black', isToday ? 'text-nexa-teal' : 'text-slate-400')}>{d}</div><div className="mt-1 space-y-1">{dayEvents.slice(0, 3).map((e, j) => <button key={j} onClick={() => setActive(e.target)} className={cn('block w-full truncate rounded border px-1 py-0.5 text-left text-[10px] font-bold', toneClass[e.tone])} title={`${e.type}: ${e.label}`}>{e.label}</button>)}{dayEvents.length > 3 && <span className="text-[10px] text-slate-500">+{dayEvents.length - 3} lagi</span>}</div></div>; })}</div></Card>
      <Card><h3 className="mb-4 text-xl font-black">Mendatang</h3><div className="space-y-2">{upcoming.length ? upcoming.map((e, i) => { const late = e.date < today(); return <button key={i} onClick={() => setActive(e.target)} className="flex w-full items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.035] p-3 text-left hover:bg-white/[0.06]"><span className={cn('rounded-md border px-1.5 py-0.5 text-[10px] font-black', toneClass[e.tone])}>{e.type}</span><span className="min-w-0 flex-1"><span className="block truncate text-sm font-bold text-white">{e.label}</span><span className="block text-xs text-slate-400">{e.date}{late ? ` · telat ${daysLate(e.date)}h` : ''}</span></span></button>; }) : <EmptyState text="Tidak ada deadline mendatang." />}</div></Card></div></div>;
}

function CRM({ data, commit }) {
  const [lead, setLead] = useState({ business: '', contactName: '', whatsapp: '', email: '', source: '', status: 'New', temperature: 'Warm', serviceInterest: 'Belum dikonfirmasi', budget: 0, timeline: '', nextFollowUp: '', owner: 'Mirza', discoveryNotes: '' });
  function set(k, v) { setLead((f) => ({ ...f, [k]: v })); }
  function add(e) { e.preventDefault(); if (!lead.business) return; commit('leads', (items) => [{ ...lead, id: createId('lead'), riskLevel: 'Normal', notes: '', lastInteraction: today() }, ...items], `Tambah lead ${lead.business}`); setLead({ ...lead, business: '', contactName: '', whatsapp: '', email: '', discoveryNotes: '' }); }
  function update(id, patch) { commit('leads', (items) => items.map((l) => l.id === id ? { ...l, ...patch, lastInteraction: today() } : l), `Update lead ${id}`); }
  return <div><SectionHeader eyebrow="Lead to contract" title="CRM & Discovery" description="Lead masuk, catat. Follow-up, catat. Discovery, catat. Kalau cuma diingat di kepala Mirza, itu bukan CRM, itu permainan judi memori." /><div className="grid gap-5 xl:grid-cols-[0.9fr_1.1fr]"><Card><h3 className="mb-4 text-xl font-black">Add Lead</h3><form onSubmit={add} className="space-y-3"><Input label="Business" value={lead.business} onChange={(e) => set('business', e.target.value)} /><Input label="Contact" value={lead.contactName} onChange={(e) => set('contactName', e.target.value)} /><Input label="WhatsApp" value={lead.whatsapp} onChange={(e) => set('whatsapp', e.target.value)} /><Input label="Email" value={lead.email} onChange={(e) => set('email', e.target.value)} /><Select label="Stage" value={lead.status} onChange={(e) => set('status', e.target.value)}>{leadStages.map((s) => <option key={s}>{s}</option>)}</Select><Select label="Temperature" value={lead.temperature} onChange={(e) => set('temperature', e.target.value)}>{temperatures.map((s) => <option key={s}>{s}</option>)}</Select><Input label="Budget" type="number" value={lead.budget} onChange={(e) => set('budget', Number(e.target.value))} /><Input label="Next Follow-up" type="date" value={lead.nextFollowUp} onChange={(e) => set('nextFollowUp', e.target.value)} /><TextArea label="Discovery Notes" value={lead.discoveryNotes} onChange={(e) => set('discoveryNotes', e.target.value)} /><Button type="submit">Save Lead</Button></form></Card><div className="space-y-5"><Card><h3 className="mb-4 text-xl font-black">Discovery Questions</h3><div className="grid gap-3 md:grid-cols-2">{discoveryQuestions.map((q) => <div key={q} className="rounded-2xl border border-white/10 bg-white/[0.035] p-4 text-sm text-slate-300">{q}</div>)}</div></Card><Card><h3 className="mb-4 text-xl font-black">Lead Pipeline</h3><Table columns={['Lead', 'Stage', 'Temp', 'Budget', 'Follow-up', 'Owner']} rows={data.leads} renderRow={(l) => <tr key={l.id} className="hover:bg-white/[0.03]"><td className="px-4 py-3"><p className="font-bold text-white">{l.business}</p><p className="text-xs text-slate-400">{l.contactName || 'No contact'} · {l.whatsapp || 'No WA'}</p></td><td className="px-4 py-3"><Select label="" value={l.status} onChange={(e) => update(l.id, { status: e.target.value })}>{leadStages.map((s) => <option key={s}>{s}</option>)}</Select></td><td className="px-4 py-3"><Pill>{l.temperature}</Pill></td><td className="px-4 py-3">{rupiah(l.budget)}</td><td className="px-4 py-3">{l.nextFollowUp || '-'}</td><td className="px-4 py-3">{l.owner}</td></tr>} /></Card></div></div></div>;
}

function Contracts({ data, commit }) {
  const [client, setClient] = useState(data.leads[0]?.business || 'Client');
  const selectedLead = data.leads.find((l) => l.business === client);
  const selectedProject = data.projects.find((p) => p.client === client || p.name.includes(client));
  const service = services.find((s) => s.id === selectedProject?.serviceId) || services[3];
  const template = `TEMPLATE KONTRAK RINGKAS NEXA\n\nPihak 1: NEXA Tech Labs / Muhamad Fauzan\nPihak 2: ${client}\nLayanan: ${service?.name}\nScope: ${selectedProject?.scope || 'Tuliskan scope detail di sini.'}\nNilai Project: ${rupiah(selectedProject?.value || service?.standard || 0)}\nPembayaran: DP 30%, Termin 40%, Pelunasan 30%.\nKetentuan: Fitur di luar scope ini dikenakan biaya tambahan melalui addendum.\n\nCatatan: Template ini perlu dicek manual sebelum dikirim ke client.`;
  function addInvoice(stage, pct) {
    const base = Number(selectedProject?.value || 0);
    const amount = Math.round(base * pct);
    const seq = String(data.invoices.length + 1).padStart(3, '0');
    commit('invoices', (items) => [{ id: createId('inv'), number: `NEXA-${today().slice(0,7).replace('-', '')}-${seq}`, client, project: selectedProject?.name || '', stage, amount, dueDate: '', status: 'Draft', sentAt: '', paidAt: '', proofUrl: '', notes: '' }, ...items], `Generate invoice ${stage} untuk ${client}`);
  }
  return <div><SectionHeader eyebrow="Scope, contract, invoice" title="Contracts & Proposal Kit" description="Buat kontrak, proposal, dan invoice stage 30/40/30. Template ini bukan pengganti legal review, karena ternyata hukum tidak bisa diselesaikan pakai gradient teal." /><div className="grid gap-5 xl:grid-cols-[0.85fr_1.15fr]"><Card><Select label="Client" value={client} onChange={(e) => setClient(e.target.value)}>{[...new Set([...data.leads.map((l) => l.business), ...data.projects.map((p) => p.client)])].map((c) => <option key={c}>{c}</option>)}</Select><div className="mt-4 rounded-2xl border border-white/10 bg-white/[0.035] p-4 text-sm leading-6 text-slate-300"><p><b className="text-white">Lead:</b> {selectedLead?.status || '-'}</p><p><b className="text-white">Service:</b> {service?.name}</p><p><b className="text-white">Estimated:</b> {rupiah(service?.min)} - {rupiah(service?.complex || service?.standard)}</p><p><b className="text-white">Project value:</b> {rupiah(selectedProject?.value || 0)}</p></div><div className="mt-4 grid gap-2"><Button onClick={() => addInvoice('DP 30%', 0.3)}>Generate DP 30%</Button><Button onClick={() => addInvoice('Termin 40%', 0.4)} variant="secondary">Generate Termin 40%</Button><Button onClick={() => addInvoice('Pelunasan 30%', 0.3)} variant="secondary">Generate Pelunasan 30%</Button><Button onClick={() => copyToClipboard(template)} variant="secondary">Copy Contract Template</Button></div></Card><Card><h3 className="mb-3 text-xl font-black">Contract Template Preview</h3><pre className="max-h-[520px] overflow-auto whitespace-pre-wrap rounded-2xl border border-white/10 bg-navy-950/70 p-4 text-sm leading-6 text-slate-200">{template}</pre></Card></div><Card className="mt-5"><h3 className="mb-4 text-xl font-black">Invoices</h3><InvoiceTable data={data} commit={commit} /></Card></div>;
}

function InvoiceTable({ data, commit }) {
  function update(id, patch) { commit('invoices', (items) => items.map((i) => i.id === id ? { ...i, ...patch } : i), `Update invoice ${id}`); }
  return <Table columns={['Number', 'Client', 'Stage', 'Amount', 'Due', 'Status', 'Late']} rows={data.invoices} renderRow={(i) => <tr key={i.id}><td className="px-4 py-3 font-bold text-white">{i.number}</td><td className="px-4 py-3">{i.client}</td><td className="px-4 py-3">{i.stage}</td><td className="px-4 py-3"><Input label="" type="number" value={i.amount} onChange={(e) => update(i.id, { amount: Number(e.target.value) })} /></td><td className="px-4 py-3"><Input label="" type="date" value={i.dueDate || ''} onChange={(e) => update(i.id, { dueDate: e.target.value })} /></td><td className="px-4 py-3"><Select label="" value={i.status} onChange={(e) => update(i.id, { status: e.target.value, paidAt: e.target.value === 'Paid' ? today() : i.paidAt })}>{invoiceStatuses.map((s) => <option key={s}>{s}</option>)}</Select></td><td className="px-4 py-3"><Pill tone={i.status === 'Paid' ? 'success' : daysLate(i.dueDate) > 0 ? 'danger' : 'neutral'}>{i.status === 'Paid' ? 'Paid' : daysLate(i.dueDate) > 0 ? `H+${daysLate(i.dueDate)}` : '-'}</Pill></td></tr>} />;
}

function QALab({ data, commit }) {
  const [test, setTest] = useState({ project: data.projects[0]?.name || '', module: '', title: '', type: 'Functional', priority: 'High', status: 'Not Run', owner: 'Mirza', expected: '', evidenceUrl: '' });
  function set(k, v) { setTest((f) => ({ ...f, [k]: v })); }
  function addTest(e) { e.preventDefault(); if (!test.title) return; commit('testCases', (items) => [{ ...test, id: createId('tc'), lastRun: '' }, ...items], `Tambah test case: ${test.title}`); setTest({ ...test, title: '', module: '', expected: '' }); }
  function updateTest(id, patch) { commit('testCases', (items) => items.map((t) => t.id === id ? { ...t, ...patch, lastRun: patch.status ? today() : t.lastRun } : t), `Update test case ${id}`); }
  function updateBug(id, patch) { commit('bugs', (items) => items.map((b) => b.id === id ? { ...b, ...patch } : b), `Update bug ${id}`); }
  const passRate = data.testCases.length ? Math.round((data.testCases.filter((t) => t.status === 'Passed').length / data.testCases.length) * 100) : 0;
  return <div><SectionHeader eyebrow="Quality gate" title="QA Lab & Demo Evidence" description="Test case, bug report, demo log, evidence link. QA profesional itu bukan 'aman bang', tapi langkah, expected, actual, severity, evidence. Menyakitkan, tapi begitulah peradaban." /><div className="grid gap-5 xl:grid-cols-[0.8fr_1.2fr]"><Card><h3 className="mb-4 text-xl font-black">Add Test Case</h3><form onSubmit={addTest} className="space-y-3"><Select label="Project" value={test.project} onChange={(e) => set('project', e.target.value)}>{data.projects.map((p) => <option key={p.id}>{p.name}</option>)}</Select><Input label="Module" value={test.module} onChange={(e) => set('module', e.target.value)} /><Input label="Title" value={test.title} onChange={(e) => set('title', e.target.value)} /><Select label="Priority" value={test.priority} onChange={(e) => set('priority', e.target.value)}>{priorities.map((p) => <option key={p}>{p}</option>)}</Select><TextArea label="Expected Result" value={test.expected} onChange={(e) => set('expected', e.target.value)} /><Input label="Evidence URL" value={test.evidenceUrl} onChange={(e) => set('evidenceUrl', e.target.value)} /><Button type="submit">Add Test Case</Button></form><div className="mt-5 rounded-2xl border border-white/10 bg-white/[0.035] p-4"><p className="text-sm text-slate-400">Pass rate</p><p className="mt-2 text-4xl font-black text-nexa-teal">{passRate}%</p><Progress value={passRate} /></div></Card><div className="space-y-5"><Card><h3 className="mb-4 text-xl font-black">Test Cases</h3><Table columns={['Test', 'Project', 'Priority', 'Status', 'Evidence']} rows={data.testCases} renderRow={(t) => <tr key={t.id}><td className="px-4 py-3"><p className="font-bold text-white">{t.title}</p><p className="text-xs text-slate-400">{t.module} · {t.type}</p></td><td className="px-4 py-3">{t.project}</td><td className="px-4 py-3"><Pill>{t.priority}</Pill></td><td className="px-4 py-3"><Select label="" value={t.status} onChange={(e) => updateTest(t.id, { status: e.target.value })}>{testStatuses.map((s) => <option key={s}>{s}</option>)}</Select></td><td className="px-4 py-3">{t.evidenceUrl ? <a className="text-nexa-teal underline" href={t.evidenceUrl} target="_blank">open</a> : '-'}</td></tr>} /></Card><Card><h3 className="mb-4 text-xl font-black">Bugs</h3><Table columns={['Bug', 'Severity', 'Status', 'Assignee']} rows={data.bugs} renderRow={(b) => <tr key={b.id}><td className="px-4 py-3"><p className="font-bold text-white">{b.title}</p><p className="text-xs text-slate-400">{b.project} · {b.module}</p></td><td className="px-4 py-3"><Pill>{b.severity}</Pill></td><td className="px-4 py-3"><Select label="" value={b.status} onChange={(e) => updateBug(b.id, { status: e.target.value })}>{bugStatuses.map((s) => <option key={s}>{s}</option>)}</Select></td><td className="px-4 py-3">{b.assignee}</td></tr>} /></Card></div></div></div>;
}

function Finance({ data, commit }) {
  const incomes = data.transactions.filter((t) => t.type === 'Income').reduce((s, t) => s + Number(t.amount || 0), 0);
  const expenses = data.transactions.filter((t) => t.type === 'Expense').reduce((s, t) => s + Number(t.amount || 0), 0) + data.expenses.reduce((s, t) => s + Number(t.amount || 0), 0);
  const cash = incomes - expenses;
  const [projectId, setProjectId] = useState(data.projects.find((p) => Number(p.value) > 0)?.id || data.projects[0]?.id || '');
  const project = data.projects.find((p) => p.id === projectId) || data.projects[0];
  const pool = Number(project?.value || 0) * 0.5;
  function addTrx(type) { commit('transactions', (items) => [{ id: createId('trx'), date: today(), type, category: type === 'Income' ? 'Client Payment' : 'Operations', project: project?.name || 'Internal', description: `${type} baru`, amount: 0, proofUrl: '' }, ...items], `Tambah transaksi ${type}`); }
  function updateTrx(id, patch) { commit('transactions', (items) => items.map((t) => t.id === id ? { ...t, ...patch } : t), `Update transaksi ${id}`); }
  return <div><SectionHeader eyebrow="Cashflow reality" title="Finance, Invoice & Fee Split" description="Cashflow harus tercatat. Fee dibagi setelah project selesai, serah terima, dan client lunas. Bayangkan membagi fee dari invoice belum lunas, sangat puitis dan sangat berbahaya." action={<div className="flex gap-2"><Button onClick={() => addTrx('Income')}>Add Income</Button><Button variant="secondary" onClick={() => addTrx('Expense')}>Add Expense</Button></div>} /><div className="grid gap-4 md:grid-cols-4"><MiniCard label="Income" value={rupiah(incomes)} /><MiniCard label="Expense" value={rupiah(expenses)} /><MiniCard label="Cash" value={rupiah(cash)} hint={cash >= 5000000 ? 'Sehat' : cash < 1000000 ? 'Kritis' : 'Waspada'} tone={cash >= 5000000 ? 'success' : cash < 1000000 ? 'danger' : 'warning'} /><MiniCard label="Unpaid Invoice" value={rupiah(data.invoices.filter((i) => i.status !== 'Paid').reduce((s, i) => s + Number(i.amount || 0), 0))} /></div><div className="mt-5 grid gap-5 xl:grid-cols-[1fr_0.9fr]"><Card><h3 className="mb-4 text-xl font-black">Transactions</h3><Table columns={['Date', 'Type', 'Category', 'Description', 'Amount']} rows={data.transactions} renderRow={(t) => <tr key={t.id}><td className="px-4 py-3"><Input label="" type="date" value={t.date} onChange={(e) => updateTrx(t.id, { date: e.target.value })} /></td><td className="px-4 py-3"><Pill>{t.type}</Pill></td><td className="px-4 py-3"><Select label="" value={t.category} onChange={(e) => updateTrx(t.id, { category: e.target.value })}>{(t.type === 'Income' ? incomeCategories : expenseCategories).map((c) => <option key={c}>{c}</option>)}{!(t.type === 'Income' ? incomeCategories : expenseCategories).includes(t.category) && <option>{t.category}</option>}</Select></td><td className="px-4 py-3"><Input label="" value={t.description} onChange={(e) => updateTrx(t.id, { description: e.target.value })} /></td><td className="px-4 py-3"><Input label="" type="number" value={t.amount} onChange={(e) => updateTrx(t.id, { amount: Number(e.target.value) })} /></td></tr>} /><div className="mt-5"><h4 className="mb-3 font-black">Rekap per Kategori</h4><div className="grid gap-3 md:grid-cols-2"><div className="rounded-2xl border border-emerald-400/20 bg-emerald-400/[0.05] p-4"><p className="mb-2 text-xs font-black uppercase tracking-wide text-emerald-200">Pemasukan</p>{incomeCategories.map((c) => { const total = data.transactions.filter((t) => t.type === 'Income' && t.category === c).reduce((s, t) => s + Number(t.amount || 0), 0); return total > 0 ? <div key={c} className="flex justify-between text-sm leading-7"><span className="text-slate-300">{c}</span><b className="text-white">{rupiah(total)}</b></div> : null; })}</div><div className="rounded-2xl border border-rose-400/20 bg-rose-500/[0.05] p-4"><p className="mb-2 text-xs font-black uppercase tracking-wide text-rose-200">Pengeluaran</p>{expenseCategories.map((c) => { const total = [...data.transactions.filter((t) => t.type === 'Expense' && t.category === c), ...data.expenses.filter((x) => x.category === c)].reduce((s, t) => s + Number(t.amount || 0), 0); return total > 0 ? <div key={c} className="flex justify-between text-sm leading-7"><span className="text-slate-300">{c}</span><b className="text-white">{rupiah(total)}</b></div> : null; })}</div></div></div></Card><Card><h3 className="mb-4 text-xl font-black">Fee Split Calculator</h3><Select label="Project" value={projectId} onChange={(e) => setProjectId(e.target.value)}>{data.projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</Select><div className="mt-4 rounded-2xl border border-white/10 bg-white/[0.035] p-4"><p className="text-sm text-slate-400">Project Value</p><p className="text-3xl font-black text-white">{rupiah(project?.value)}</p><p className="mt-3 text-sm text-slate-400">Kas NEXA 50%: <b className="text-white">{rupiah(Number(project?.value || 0) * 0.5)}</b></p><p className="text-sm text-slate-400">Pool Fee Tim 50%: <b className="text-white">{rupiah(pool)}</b></p></div><div className="mt-4 space-y-2">{data.team.map((m) => <div key={m.id} className="flex justify-between rounded-2xl border border-white/10 bg-white/[0.035] p-3 text-sm"><span>{m.name} · {m.role}</span><b className="text-nexa-teal">{rupiah(pool * (m.fee / 100))}</b></div>)}</div></Card></div><Card className="mt-5"><h3 className="mb-4 text-xl font-black">Late Payment Protocol</h3><div className="grid gap-3 lg:grid-cols-3">{latePaymentProtocol.map((p) => <div key={p.day} className="rounded-2xl border border-white/10 bg-white/[0.035] p-4"><Pill>{p.day}</Pill><p className="mt-3 font-bold">{p.action}</p><p className="mt-2 text-xs text-slate-400">PIC {p.pic} · {p.level}</p></div>)}</div></Card></div>;
}

function Approvals({ data, commit }) {
  function update(id, patch) { commit('approvals', (items) => items.map((a) => a.id === id ? { ...a, ...patch } : a), `Update approval ${id}`); }
  return <div><SectionHeader eyebrow="CEO gate" title="Approval Center" description="Harga final, scope tambahan, publish konten, pengeluaran besar, dan keputusan client harus lewat approval. Karena janji sembarangan ke client itu olahraga ekstrem yang bodoh." action={<Button onClick={() => commit('approvals', (items) => [{ id: createId('approval'), type: 'General', title: 'Approval baru', requestedBy: 'Iqbal', project: '', status: 'Pending CEO', amount: 0, notes: '' }, ...items], 'Tambah approval baru')}>New Approval</Button>} /><Card><Table columns={['Request', 'Type', 'Project', 'Amount', 'Status']} rows={data.approvals} renderRow={(a) => <tr key={a.id}><td className="px-4 py-3"><p className="font-bold text-white">{a.title}</p><p className="text-xs text-slate-400">By {a.requestedBy}</p></td><td className="px-4 py-3">{a.type}</td><td className="px-4 py-3">{a.project || '-'}</td><td className="px-4 py-3">{rupiah(a.amount)}</td><td className="px-4 py-3"><Select label="" value={a.status} onChange={(e) => update(a.id, { status: e.target.value })}>{approvalStatuses.map((s) => <option key={s}>{s}</option>)}</Select></td></tr>} /></Card><Card className="mt-5"><h3 className="mb-4 text-xl font-black">Change Requests</h3><Table columns={['Request', 'Project', 'Impact Cost', 'Client Approved', 'Status']} rows={data.changeRequests} renderRow={(c) => <tr key={c.id}><td className="px-4 py-3"><p className="font-bold text-white">{c.title}</p><p className="text-xs text-slate-400">{c.notes}</p></td><td className="px-4 py-3">{c.project}</td><td className="px-4 py-3">{rupiah(c.impactCost)}</td><td className="px-4 py-3"><Pill>{c.approvedByClient}</Pill></td><td className="px-4 py-3"><Pill>{c.status}</Pill></td></tr>} /></Card></div>;
}

function ClientRisk({ data, commit }) {
  function update(id, patch) { commit('clientRisks', (items) => items.map((r) => r.id === id ? { ...r, ...patch } : r), `Update client risk ${id}`); }
  return <div><SectionHeader eyebrow="Client protection" title="Client Risk Center" description="Tidak semua client bisa diajak kerja sama sehat. Di sini risiko dicatat, dieskalasi, dan didokumentasikan. Tim tidak wajib jadi karung tinju emosional orang yang telat bayar." action={<Button onClick={() => commit('clientRisks', (items) => [{ id: createId('risk'), client: 'Client Name', type: 'A', level: 'Kuning', status: 'Monitoring', owner: 'Iqbal', evidence: '', action: 'Dokumentasikan dan eskalasi sesuai SOP.', notes: '' }, ...items], 'Tambah client risk')}>Add Risk</Button>} /><div className="grid gap-5 xl:grid-cols-[1fr_0.9fr]"><Card><h3 className="mb-4 text-xl font-black">Active Risks</h3><Table columns={['Client', 'Type', 'Level', 'Status', 'Owner']} rows={data.clientRisks} renderRow={(r) => <tr key={r.id}><td className="px-4 py-3"><p className="font-bold text-white">{r.client}</p><p className="text-xs text-slate-400">{r.action}</p></td><td className="px-4 py-3"><Select label="" value={r.type} onChange={(e) => update(r.id, { type: e.target.value, level: clientRiskTypes.find((x) => x.type === e.target.value)?.level || r.level })}>{clientRiskTypes.map((t) => <option key={t.type} value={t.type}>{t.type} · {t.label}</option>)}</Select></td><td className="px-4 py-3"><Pill>{r.level}</Pill></td><td className="px-4 py-3"><Input label="" value={r.status} onChange={(e) => update(r.id, { status: e.target.value })} /></td><td className="px-4 py-3">{r.owner}</td></tr>} /></Card><Card><h3 className="mb-4 text-xl font-black">Risk Classification</h3><div className="space-y-3">{clientRiskTypes.map((r) => <div key={r.type} className="rounded-2xl border border-white/10 bg-white/[0.035] p-4"><div className="flex justify-between"><p className="font-black">Tipe {r.type} · {r.label}</p><Pill>{r.level}</Pill></div><p className="mt-2 text-sm text-slate-400">{r.signs}</p></div>)}</div></Card></div></div>;
}

function Marketing({ data, commit }) {
  function update(id, patch) { commit('marketing', (items) => items.map((m) => m.id === id ? { ...m, ...patch } : m), `Update marketing ${id}`); }
  return <div><SectionHeader eyebrow="Content ops" title="Marketing Calendar" description="Minimal 3 konten per minggu, pillar jelas, approval jelas. Posting tanpa approval itu bukan gerak cepat, itu mencari masalah dengan filter Instagram." action={<Button onClick={() => commit('marketing', (items) => [{ id: createId('mkt'), title: 'Konten baru', pillar: 'Edukasi UMKM', channel: 'Instagram', owner: 'Yusuf', publishDate: '', status: 'Idea', approval: 'Need CEO/Mirza approval', notes: '' }, ...items], 'Tambah konten marketing')}>Add Content</Button>} /><Card><Table columns={['Content', 'Pillar', 'Channel', 'Publish', 'Status', 'Approval']} rows={data.marketing} renderRow={(m) => <tr key={m.id}><td className="px-4 py-3"><p className="font-bold text-white">{m.title}</p><p className="text-xs text-slate-400">Owner {m.owner}</p></td><td className="px-4 py-3">{m.pillar}</td><td className="px-4 py-3">{m.channel}</td><td className="px-4 py-3"><Input label="" type="date" value={m.publishDate} onChange={(e) => update(m.id, { publishDate: e.target.value })} /></td><td className="px-4 py-3"><Select label="" value={m.status} onChange={(e) => update(m.id, { status: e.target.value })}>{marketingStatuses.map((s) => <option key={s}>{s}</option>)}</Select></td><td className="px-4 py-3"><Pill>{m.approval}</Pill></td></tr>} /></Card></div>;
}

function Team({ data, commit, user }) {
  const canEditEmail = ['CEO', 'CTO'].includes(user?.role);
  const isCEO = user?.role === 'CEO';
  const roleOptions = Object.keys(ROLES).filter((r) => r !== 'Guest');
  const [newMember, setNewMember] = useState({ name: '', email: '', role: 'Project Manager', fee: 5 });
  function updateMember(id, patch, detail) { commit('team', (items) => items.map((m) => m.id === id ? { ...m, ...patch } : m), detail); }
  function addMember(e) {
    e.preventDefault();
    if (!newMember.name.trim() || !newMember.email.trim()) return;
    const username = newMember.email.split('@')[0].toLowerCase();
    commit('team', (items) => [...items, { id: createId('user'), name: newMember.name.trim(), username, role: newMember.role, division: newMember.role, level: 'Staff', fee: Number(newMember.fee) || 0, status: 'Active', phone: '', email: newMember.email.trim().toLowerCase(), focus: 'Isi fokus kerja anggota baru di sini.', weeklyDue: 'Jumat 22.00 WIB' }], `CEO tambah anggota baru: ${newMember.name} (${newMember.role})`);
    setNewMember({ name: '', email: '', role: 'Project Manager', fee: 5 });
  }
  return <div><SectionHeader eyebrow="People ops" title="Team, Wellbeing & Warning System" description="Tim boleh ambisius, tapi tetap manusia. UTS/UAS, beban kerja, izin, dan warning harus dicatat dengan adil, bukan cuma disimpan sebagai rasa kesal di dada CEO." action={<Button onClick={() => commit('weeklyReports', (items) => data.team.map((m) => ({ id: createId('wr'), member: m.name, week: today(), done: '', next: '', blocker: '', needHelp: '', submittedAt: '' })).concat(items), 'Generate weekly report slot semua anggota')}>Generate Weekly Slots</Button>} /><div className="grid gap-5 xl:grid-cols-[1fr_1fr]"><Card><div className="mb-4 flex items-center justify-between"><h3 className="text-xl font-black">Team Directory</h3><Pill>{data.team.filter((m) => m.status === 'Active').length} aktif</Pill></div>{isCEO && <form onSubmit={addMember} className="mb-4 rounded-2xl border border-nexa-teal/25 bg-nexa-teal/[0.06] p-4"><h4 className="mb-3 font-black">➕ Tambah Anggota Baru (CEO)</h4><div className="grid gap-3 md:grid-cols-2"><Input label="Nama" value={newMember.name} onChange={(e) => setNewMember((f) => ({ ...f, name: e.target.value }))} placeholder="Nama lengkap" /><Input label="Login Email" type="email" value={newMember.email} onChange={(e) => setNewMember((f) => ({ ...f, email: e.target.value }))} placeholder="nama@nexatechlabs.my.id" /><Select label="Role" value={newMember.role} onChange={(e) => setNewMember((f) => ({ ...f, role: e.target.value }))}>{roleOptions.map((r) => <option key={r}>{r}</option>)}</Select><Input label="Fee %" type="number" min="0" max="100" value={newMember.fee} onChange={(e) => setNewMember((f) => ({ ...f, fee: e.target.value }))} /></div><Button className="mt-3" type="submit">Tambah ke Tim</Button><p className="mt-2 text-xs text-slate-400">Jangan lupa: buat juga akun Supabase Auth dengan email yang sama (Authentication → Add user), karena password dikelola di Supabase, bukan di sini.</p></form>}<div className="grid gap-3">{data.team.map((m) => <div key={m.id} className="rounded-2xl border border-white/10 bg-white/[0.035] p-4"><div className="flex flex-wrap items-start justify-between gap-3"><div><p className="font-black">{m.name}</p><p className="text-xs text-nexa-teal">{m.role} · Fee {m.fee}% dari pool</p></div><div className="flex items-center gap-2"><Pill tone={m.status === 'Active' ? 'success' : 'danger'}>{m.status}</Pill>{isCEO && <Button variant={m.status === 'Active' ? 'danger' : 'secondary'} className="px-3 py-1.5 text-xs" onClick={() => updateMember(m.id, { status: m.status === 'Active' ? 'Inactive' : 'Active' }, `CEO ${m.status === 'Active' ? 'nonaktifkan' : 'aktifkan'} ${m.name}`)}>{m.status === 'Active' ? 'Nonaktifkan' : 'Aktifkan'}</Button>}</div></div><p className="mt-2 text-sm leading-6 text-slate-400">{m.focus}</p>{canEditEmail ? <div className="mt-3"><Input label="Login Email (Supabase Auth)" type="email" value={m.email || ''} onChange={(e) => updateMember(m.id, { email: e.target.value }, `Update login email ${m.name}`)} placeholder="nama@nexatechlabs.my.id" /></div> : <p className="mt-2 text-xs text-slate-500">Login email: {m.email || 'belum diset'}</p>}</div>)}</div></Card><Card><h3 className="mb-4 text-xl font-black">Wellbeing Monitor</h3><div className="space-y-3">{data.wellbeing.map((w) => <div key={w.id} className="rounded-2xl border border-white/10 bg-white/[0.035] p-4"><div className="flex justify-between"><p className="font-black">{w.member}</p><Pill>{w.status}</Pill></div><p className="mt-2 text-sm text-slate-400">Workload {w.workload} · Academic {w.academicPeriod}</p><p className="mt-1 text-sm text-slate-400">{w.note}</p></div>)}</div></Card></div><Card className="mt-5"><h3 className="mb-4 text-xl font-black">Warning Register</h3><Table columns={['Member', 'Level', 'Issued By', 'Date', 'Reason', 'Status']} rows={data.warnings} renderRow={(w) => <tr key={w.id}><td className="px-4 py-3">{w.member}</td><td className="px-4 py-3"><Pill>{w.level}</Pill></td><td className="px-4 py-3">{w.issuedBy}</td><td className="px-4 py-3">{w.date || '-'}</td><td className="px-4 py-3">{w.reason}</td><td className="px-4 py-3"><Pill>{w.status}</Pill></td></tr>} /></Card></div>;
}

function Security({ data, commit }) {
  function updateCred(id, patch) { commit('credentials', (items) => items.map((c) => c.id === id ? { ...c, ...patch } : c), `Update credential ${id}`); }
  return <div><SectionHeader eyebrow="No secrets here" title="Access, Credential & License Control" description="Aplikasi ini sengaja tidak menyimpan password/API key. Catat platform, owner, level, dan lokasi vault saja. Secret di frontend itu seperti naruh kunci rumah di keset lalu heran kemalingan." action={<Button onClick={() => commit('credentials', (items) => [{ id: createId('cred'), platform: 'New Platform', owner: 'Fauzan', accessLevel: 'Normal', storedIn: 'Drive / Vault', rotationDue: '', status: 'Need setup', notes: '' }, ...items], 'Tambah credential register')}>Add Platform</Button>} /><div className="grid gap-5 xl:grid-cols-[1fr_0.8fr]"><Card><h3 className="mb-4 text-xl font-black">Credential Register</h3><Table columns={['Platform', 'Owner', 'Level', 'Stored In', 'Rotation', 'Status']} rows={data.credentials} renderRow={(c) => <tr key={c.id}><td className="px-4 py-3"><p className="font-bold text-white">{c.platform}</p><p className="text-xs text-slate-400">{c.notes}</p></td><td className="px-4 py-3">{c.owner}</td><td className="px-4 py-3"><Pill>{c.accessLevel}</Pill></td><td className="px-4 py-3"><Input label="" value={c.storedIn} onChange={(e) => updateCred(c.id, { storedIn: e.target.value })} /></td><td className="px-4 py-3"><Input label="" type="date" value={c.rotationDue || ''} onChange={(e) => updateCred(c.id, { rotationDue: e.target.value })} /></td><td className="px-4 py-3"><Pill>{c.status}</Pill></td></tr>} /></Card><Card><h3 className="mb-4 text-xl font-black">License Rules</h3><div className="space-y-3">{licenseRules.map((l) => <div key={l.license} className="rounded-2xl border border-white/10 bg-white/[0.035] p-4"><div className="flex justify-between"><p className="font-black">{l.license}</p><Pill>{l.decision}</Pill></div><p className="mt-2 text-sm text-slate-400">{l.note}</p></div>)}</div></Card></div><Card className="mt-5"><h3 className="mb-4 text-xl font-black">Project License Register</h3><Table columns={['Project', 'Package', 'License', 'Decision', 'Checked By']} rows={data.licenses} renderRow={(l) => <tr key={l.id}><td className="px-4 py-3">{l.project}</td><td className="px-4 py-3">{l.packageName}</td><td className="px-4 py-3">{l.license}</td><td className="px-4 py-3"><Pill>{l.decision}</Pill></td><td className="px-4 py-3">{l.checkedBy}</td></tr>} /></Card></div>;
}

function Reports({ data, commit }) {
  const [member, setMember] = useState('Fauzan');
  const [report, setReport] = useState({ done: '', next: '', blocker: '', needHelp: '' });
  function submitReport(e) { e.preventDefault(); commit('weeklyReports', (items) => [{ id: createId('wr'), member, week: today(), ...report, submittedAt: new Date().toISOString() }, ...items], `Submit weekly report ${member}`); setReport({ done: '', next: '', blocker: '', needHelp: '' }); }
  return <div><SectionHeader eyebrow="Documentation muscle" title="Reports, Meeting Notes & Post-Mortem" description="Apa yang dikerjakan, apa yang macet, keputusan apa yang diambil, dan pelajaran setelah project. Tanpa dokumentasi, organisasi akan mengandalkan ingatan kolektif, teknologi purba yang sering gagal." /><div className="grid gap-5 xl:grid-cols-[0.85fr_1.15fr]"><Card><h3 className="mb-4 text-xl font-black">Submit Weekly Report</h3><form onSubmit={submitReport} className="space-y-3"><Select label="Member" value={member} onChange={(e) => setMember(e.target.value)}>{data.team.map((m) => <option key={m.id}>{m.name}</option>)}</Select><TextArea label="Done this week" value={report.done} onChange={(e) => setReport((f) => ({ ...f, done: e.target.value }))} /><TextArea label="Next week" value={report.next} onChange={(e) => setReport((f) => ({ ...f, next: e.target.value }))} /><TextArea label="Blocker" value={report.blocker} onChange={(e) => setReport((f) => ({ ...f, blocker: e.target.value }))} /><TextArea label="Need help from" value={report.needHelp} onChange={(e) => setReport((f) => ({ ...f, needHelp: e.target.value }))} /><Button type="submit">Submit Report</Button></form></Card><Card><h3 className="mb-4 text-xl font-black">Weekly Reports</h3><div className="space-y-3">{data.weeklyReports.slice(0, 8).map((r) => <div key={r.id} className="rounded-2xl border border-white/10 bg-white/[0.035] p-4"><div className="flex justify-between"><p className="font-black">{r.member}</p><Pill>{r.week || 'No week'}</Pill></div><p className="mt-2 text-sm text-slate-300"><b>Done:</b> {r.done || '-'}</p><p className="text-sm text-slate-400"><b>Next:</b> {r.next || '-'}</p><p className="text-sm text-slate-400"><b>Blocker:</b> {r.blocker || '-'}</p></div>)}</div></Card></div><div className="mt-5 grid gap-5 xl:grid-cols-2"><Card><h3 className="mb-4 text-xl font-black">Decision Log</h3>{data.decisions.slice(0, 8).map((d) => <div key={d.id} className="mb-3 rounded-2xl border border-white/10 bg-white/[0.035] p-4"><p className="font-bold">{d.title}</p><p className="text-xs text-slate-400">{d.date} · {d.owner} · {d.type}</p><p className="mt-2 text-sm text-slate-400">{d.notes}</p></div>)}</Card><Card><h3 className="mb-4 text-xl font-black">Post-Mortems</h3>{data.postMortems.map((p) => <div key={p.id} className="mb-3 rounded-2xl border border-white/10 bg-white/[0.035] p-4"><p className="font-bold">{p.project}</p><p className="text-xs text-slate-400">Rating {p.rating || '-'} · Revenue {rupiah(p.revenue)} · Expense {rupiah(p.expense)}</p><p className="mt-2 text-sm text-slate-400">{p.lessons || 'Belum ada lessons learned.'}</p></div>)}</Card></div></div>;
}

function SOPCenter() {
  return <div><SectionHeader eyebrow="Operating manual" title="SOP Center" description="Ringkasan aturan kerja NEXA yang sudah ditanam ke dashboard. Bukan pengganti PDF final, tapi cukup buat mengurangi ritual 'aturannya di mana ya?' tiap 20 menit." /><div className="grid gap-5 lg:grid-cols-2 xl:grid-cols-3">{sopLibrary.map((s) => <Card key={s.section}><p className="text-xs font-black uppercase tracking-[0.2em] text-nexa-teal">{s.owner}</p><h3 className="mt-2 text-xl font-black">{s.section}</h3><p className="mt-3 text-sm leading-6 text-slate-300">{s.rule}</p></Card>)}</div><Card className="mt-5"><h3 className="mb-4 text-xl font-black">Rate Card</h3><Table columns={['ID', 'Service', 'Min', 'Standard', 'Complex', 'ETA']} rows={services} renderRow={(s) => <tr key={s.id}><td className="px-4 py-3 font-black text-nexa-teal">{s.id}</td><td className="px-4 py-3"><p className="font-bold text-white">{s.name}</p><p className="text-xs text-slate-400">{s.desc}</p></td><td className="px-4 py-3">{rupiah(s.min)}</td><td className="px-4 py-3">{rupiah(s.standard)}</td><td className="px-4 py-3">{s.complex ? rupiah(s.complex) : 'CEO'}</td><td className="px-4 py-3">{s.eta}</td></tr>} /></Card><Card className="mt-5"><h3 className="mb-4 text-xl font-black">Revision Rules</h3><div className="grid gap-3 md:grid-cols-2">{revisionRules.map((r) => <div key={r.service} className="rounded-2xl border border-white/10 bg-white/[0.035] p-4"><p className="font-black">{r.service}</p><p className="mt-2 text-sm text-slate-400">Included revision: {r.included}x</p><p className="text-sm text-slate-400">{r.extra}</p></div>)}</div></Card></div>;
}

function ChangePassword() {
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit(event) {
    event.preventDefault();
    setError(''); setInfo('');
    if (password.length < 6) { setError('Password minimal 6 karakter.'); return; }
    if (password !== confirm) { setError('Konfirmasi password tidak cocok.'); return; }
    setBusy(true);
    const { error: updateError } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (updateError) setError(updateError.message);
    else { setInfo('Password berhasil diubah.'); setPassword(''); setConfirm(''); }
  }
  return <Card><h3 className="mb-4 text-xl font-black">Ganti Password</h3><p className="mb-4 text-sm leading-6 text-slate-400">Ganti password akunmu sendiri tanpa lewat Supabase Dashboard.</p><form onSubmit={submit} className="space-y-3"><Input label="Password Baru" type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} required /><Input label="Konfirmasi Password" type="password" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} required />{error && <p className="rounded-2xl border border-rose-400/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-100">{error}</p>}{info && <p className="rounded-2xl border border-emerald-400/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-100">{info}</p>}<Button type="submit" disabled={busy}>{busy ? 'Menyimpan…' : 'Simpan Password Baru'}</Button></form></Card>;
}

function Settings({ data, user, onImport, onReset }) {
  const [importError, setImportError] = useState('');
  const [busy, setBusy] = useState(false);
  async function importFile(file) {
    setBusy(true);
    try {
      const parsed = await readJsonFile(file);
      if (!parsed?.meta) throw new Error('Invalid NEXA backup JSON');
      await onImport(parsed, file.name);
      setImportError('');
    } catch (error) { setImportError(error.message); }
    setBusy(false);
  }
  return <div><SectionHeader eyebrow="Cloud survival kit" title="Settings, Backup & Audit Trail" description="Data utama hidup di Supabase Postgres dan tersinkronisasi realtime. Export JSON tetap disarankan sebagai backup mingguan, karena paranoia yang terjadwal itu namanya disaster recovery." action={<Button onClick={() => downloadJson(`nexa-ops-backup-${today()}.json`, data)}>Export Backup</Button>} /><div className="grid gap-5 xl:grid-cols-[0.8fr_1.2fr]"><Card><h3 className="mb-4 text-xl font-black">Backup Center</h3><div className="space-y-3"><Button className="w-full" onClick={() => downloadJson(`nexa-ops-backup-${today()}.json`, data)}>Download JSON Backup</Button><label className="block cursor-pointer rounded-2xl border border-dashed border-white/20 bg-white/[0.035] p-5 text-center text-sm text-slate-300"><input type="file" accept="application/json" className="hidden" onChange={(e) => e.target.files?.[0] && importFile(e.target.files[0])} />{busy ? 'Mengunggah ke Supabase…' : 'Click to import backup JSON (restore ke database)'}</label>{importError && <p className="rounded-2xl border border-rose-400/30 bg-rose-500/10 p-3 text-sm text-rose-100">{importError}</p>}<Button variant="danger" className="w-full" disabled={busy} onClick={() => { if (confirm('Reset SEMUA data di database Supabase ke seed v3.0? Ini menimpa data semua user.')) onReset(); }}>Reset Seed Data (Cloud)</Button></div><div className="mt-5 rounded-2xl border border-white/10 bg-white/[0.035] p-4 text-sm leading-6 text-slate-400"><p><b className="text-white">Storage:</b> {data.meta.databaseMode}</p><p><b className="text-white">Version:</b> {data.meta.appVersion}</p><p><b className="text-white">Login sebagai:</b> {user.name} · {user.role}</p><p><b className="text-white">URL target:</b> {APP_URL}</p></div></Card><div className="space-y-5"><ChangePassword /><AuditLog data={data} /></div></div></div>;
}

function AuditLog({ data, compact }) {
  return <Card><div className="mb-4 flex items-center justify-between"><h3 className="text-xl font-black">Audit Trail</h3><Pill>{data.auditLogs?.length || 0} logs</Pill></div><div className={cn('space-y-3 overflow-auto', compact ? 'max-h-[420px]' : 'max-h-[640px]')}>{(data.auditLogs || []).slice(0, compact ? 8 : 80).map((log) => <div key={log.id} className="rounded-2xl border border-white/10 bg-white/[0.035] p-4"><div className="flex flex-wrap items-start justify-between gap-2"><p className="font-bold">{log.action}</p><Pill>{log.module}</Pill></div><p className="mt-1 text-xs text-slate-400">{new Date(log.at).toLocaleString('id-ID')} · {log.actor}</p>{log.detail && <p className="mt-2 text-sm text-slate-400">{log.detail}</p>}</div>)}</div></Card>;
}

export default function App() {
  const [session, setSession] = useState(null);
  const [authReady, setAuthReady] = useState(false);
  const [recoveryMode, setRecoveryMode] = useState(false);
  const [data, setData] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [syncState, setSyncState] = useState('online');
  const [active, setActive] = useState('dashboard');
  const dataRef = useRef(null);

  // 1. Auth session lifecycle
  useEffect(() => {
    if (!supabaseConfigured) { setAuthReady(true); return; }
    supabase.auth.getSession().then(({ data: result }) => { setSession(result.session); setAuthReady(true); });
    const { data: sub } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (event === 'PASSWORD_RECOVERY') setRecoveryMode(true);
      setSession(nextSession);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  // 2. Load data from Postgres + subscribe to realtime changes (after login)
  useEffect(() => {
    if (!session || !supabaseConfigured) { setData(null); dataRef.current = null; return; }
    let cancelled = false;
    setLoadError('');
    fetchAllData()
      .then((loaded) => { if (!cancelled) { dataRef.current = loaded; setData(loaded); } })
      .catch((error) => { if (!cancelled) setLoadError(error.message); });
    const unsubscribe = subscribeToChanges(
      (name, items) => {
        if (!dataRef.current) return;
        dataRef.current = { ...dataRef.current, [name]: items };
        setData((prev) => (prev ? { ...prev, [name]: items } : prev));
      },
      (status) => {
        if (status === 'SUBSCRIBED') setSyncState('online');
        else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') setSyncState('offline');
      }
    );
    return () => { cancelled = true; unsubscribe(); };
  }, [session]);

  // 3. Profile: map auth email → team member (role-based access)
  const user = useMemo(() => {
    if (!session || !data) return null;
    const email = (session.user.email || '').toLowerCase();
    const member = data.team.find((m) => (m.email || '').toLowerCase() === email && m.status === 'Active');
    return member || { id: session.user.id, name: session.user.email, username: email, role: 'Guest', email };
  }, [session, data]);

  useEffect(() => { if (user && !canAccess(user, navItems.find((n) => n.id === active)?.scope)) setActive('dashboard'); }, [user, active]);

  function commit(collection, updater, detail) {
    const current = dataRef.current;
    if (!current) return;
    const nextItems = updater(current[collection] || [], current);
    const next = addAudit({ ...current, [collection]: nextItems }, user, collection, detail || `Update ${collection}`, 'supabase write');
    dataRef.current = next;
    setData(next);
    pushCollections({ [collection]: next[collection], auditLogs: next.auditLogs }, user?.name, setSyncState);
  }

  async function handleImport(parsed, filename) {
    await importCloud(parsed, user?.name || 'Import');
    const reloaded = await fetchAllData();
    dataRef.current = reloaded;
    setData(reloaded);
    commit('auditLogs', (items) => items, `Import backup ${filename}`);
  }

  async function handleReset() {
    try {
      await seedCloud(user?.name || 'Reset');
      const reloaded = await fetchAllData();
      dataRef.current = reloaded;
      setData(reloaded);
    } catch (error) { alert(error.message); }
  }

  async function logout() {
    await supabase.auth.signOut();
    setActive('dashboard');
  }

  if (!supabaseConfigured) return <SetupScreen />;
  if (!authReady) return <LoadingScreen text="Memeriksa sesi login…" />;
  if (recoveryMode) return <ResetPasswordScreen onDone={async () => { await supabase.auth.signOut(); setRecoveryMode(false); }} />;
  if (!session) return <Login />;
  if (loadError) return <main className="grid min-h-screen place-items-center bg-navy-950 px-5 text-white"><Card className="max-w-xl"><h2 className="text-2xl font-black text-rose-200">Gagal terhubung ke database</h2><p className="mt-3 text-sm leading-7 text-slate-300">{loadError}</p><p className="mt-2 text-xs text-slate-500">Pastikan supabase/schema.sql sudah dijalankan dan RLS policy aktif. Lalu refresh halaman.</p><div className="mt-4 flex gap-2"><Button onClick={() => window.location.reload()}>Coba Lagi</Button><Button variant="secondary" onClick={logout}>Logout</Button></div></Card></main>;
  if (!data || !user) return <LoadingScreen />;
  const scope = navItems.find((n) => n.id === active)?.scope;
  if (!canAccess(user, scope)) return <Shell data={data} user={user} active={active} setActive={setActive} onLogout={logout} syncState={syncState}><EmptyState text="Role kamu tidak punya akses ke modul ini." /></Shell>;
  const pages = {
    dashboard: <Dashboard data={data} commit={commit} user={user} />,
    projects: <Projects data={data} commit={commit} />,
    tasks: <Tasks data={data} commit={commit} user={user} />,
    attendance: <Attendance data={data} commit={commit} user={user} />,
    calendar: <Calendar data={data} setActive={setActive} />,
    crm: <CRM data={data} commit={commit} />,
    contracts: <Contracts data={data} commit={commit} />,
    qa: <QALab data={data} commit={commit} />,
    finance: <Finance data={data} commit={commit} />,
    payroll: <Payroll data={data} commit={commit} user={user} />,
    approvals: <Approvals data={data} commit={commit} />,
    clientRisk: <ClientRisk data={data} commit={commit} />,
    marketing: <Marketing data={data} commit={commit} />,
    team: <Team data={data} commit={commit} user={user} />,
    security: <Security data={data} commit={commit} />,
    reports: <Reports data={data} commit={commit} />,
    sop: <SOPCenter data={data} />,
    settings: <Settings data={data} user={user} onImport={handleImport} onReset={handleReset} />
  };
  return <Shell data={data} user={user} active={active} setActive={setActive} onLogout={logout} syncState={syncState}>{pages[active] || pages.dashboard}</Shell>;
}
