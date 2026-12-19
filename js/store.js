/* Storage layer. To move to a shared database, replace load() and save() here. */
/* ?demo=construction (or csr, schools, field) opens sample data without touching your own records. */
const DEMO = Object.hasOwn(TEMPLATES, new URLSearchParams(location.search).get('demo') || '') ? new URLSearchParams(location.search).get('demo') : '';
const KEY = 'field-team-dashboard-v1' + (DEMO ? '-demo-' + DEMO : '');
const TABLES = ['sites', 'members', 'visits', 'reports', 'inventory', 'resources'];
let DB;

function cleanDB(raw) {
  if (!raw || typeof raw !== 'object') throw new Error('This is not a dashboard backup file.');
  const out = { settings: {} };
  for (const t of TABLES) {
    if (!Array.isArray(raw[t])) throw new Error('The backup has no "' + t + '" list.');
    out[t] = raw[t].filter(r => r && typeof r === 'object' && r.id != null).map(r => {
      const o = {};
      for (const k in r) o[k] = typeof r[k] === 'number' ? r[k] : String(r[k] ?? '');
      o.id = String(r.id);
      if (o.photo && !/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(o.photo)) o.photo = '';
      return o;
    });
  }
  for (const k of ['appName', 'site', 'sites', 'member', 'members', 'region', 'partner', 'metric', 'statuses', 'track', 'currency', 'planCutoff', 'coverageDays', 'theme', 'sample'])
    if (raw.settings && raw.settings[k]) out.settings[k] = String(raw.settings[k]);
  return out;
}
function load() {
  let text = null;
  try { text = localStorage.getItem(KEY); } catch (e) { /* storage blocked: run in memory */ }
  if (text) {
    try { DB = cleanDB(JSON.parse(text)); return; }
    catch (e) { try { localStorage.setItem(KEY + '-damaged', text); } catch (_) {} }
  }
  DB = demoData(DEMO || 'field');
}
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(DB)); return true; }
  catch (e) { return false; }
}
function cfg(k) { return DB.settings[k] || CONFIG[k]; }
function byId(t, id) { return DB[t].find(r => r.id === id); }
function newId() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }

/* ---------- derived figures ---------- */
const levels = () => { const l = cfg('statuses').split('|').map(x => x.trim()).filter(Boolean); return l.length === 4 ? l : CONFIG.statuses.split('|'); };
const tracking = () => cfg('track') === 'Yes';
const money = (v, short) => cfg('currency') + Number(v || 0).toLocaleString(cfg('currency') === '₹' ? 'en-IN' : 'en', short ? { notation: 'compact', maximumFractionDigits: 1 } : {});
const dayNo = d => Math.round(new Date(d + 'T12:00:00') / 864e5);
/* Schedule compares progress with the share of time used. Budget compares money spent with progress. */
function projectState(s) {
  const progress = Number(s.progress || 0), budget = Number(s.budget || 0), spent = Number(s.spent || 0), used = pct(spent, budget);
  let schedule = 'No dates';
  if (progress >= 100) schedule = 'Finished';
  else if (s.start && s.end) {
    const expected = Math.max(0, Math.min(100, (dayNo(today()) - dayNo(s.start)) / Math.max(1, dayNo(s.end) - dayNo(s.start)) * 100));
    schedule = s.end < today() ? 'Behind' : s.start > today() ? 'Not started' : progress < expected - CONFIG.scheduleGap ? 'Behind' : 'On schedule';
  }
  const money = !budget ? 'No budget' : spent > budget ? 'Over budget' : used > progress + CONFIG.budgetGap ? 'Ahead of work' : 'Within budget';
  return { s, progress, budget, spent, used, schedule, money, flag: schedule === 'Behind' || money === 'Over budget' || money === 'Ahead of work' };
}
function totals(list) {
  const budget = list.reduce((a, p) => a + p.budget, 0), spent = list.reduce((a, p) => a + p.spent, 0);
  return { n: list.length, budget, spent, used: pct(spent, budget), progress: list.length ? Math.round(list.reduce((a, p) => a + p.progress, 0) / list.length) : null,
    behind: list.filter(p => p.schedule === 'Behind').length, over: list.filter(p => p.money === 'Over budget').length };
}
function byRegion(list) {
  const map = {}; list.forEach(p => (map[p.s.region || 'Not set'] ||= []).push(p));
  return Object.entries(map).map(([region, l]) => ({ region, ...totals(l) })).sort((a, b) => b.progress - a.progress);
}
const today = () => iso(new Date());
const isOverdue = v => v.status === 'Planned' && v.date < today();
const isLow = i => Number(i.qty) < Number(i.min);
const visitState = v => isOverdue(v) ? 'Overdue' : v.status;
const pct = (a, b) => b ? Math.round(a / b * 100) : null;
const siteLabel = id => { const s = byId('sites', id); return s ? s.name : 'Unknown'; };
const memberLabel = id => { const m = byId('members', id); return m ? m.name : 'Unassigned'; };
const activeMembers = () => DB.members.filter(m => m.active !== 'No');

function workingDates(from, to) {
  const out = [];
  for (let d = from; d <= to; d = addDays(1, d)) if (CONFIG.workDays.includes(new Date(d + 'T12:00:00').getDay())) out.push(d);
  return out;
}
/* Score = 60% visits done of visits due + 40% evening updates filed of working days. */
function memberStats(m, from, to) {
  const due = DB.visits.filter(v => v.memberId === m.id && v.date >= from && v.date <= to && v.status !== 'Cancelled');
  const done = due.filter(v => v.status === 'Completed').length;
  const days = workingDates(from, to);
  const filed = new Set(DB.reports.filter(r => r.memberId === m.id && r.update && days.includes(r.date)).map(r => r.date)).size;
  const late = DB.reports.filter(r => r.memberId === m.id && r.date >= from && r.date <= to && r.planAt > cfg('planCutoff')).length;
  const visitRate = pct(done, due.length), reportRate = pct(filed, days.length);
  const score = visitRate === null ? reportRate : reportRate === null ? visitRate : Math.round(visitRate * .6 + reportRate * .4);
  return { m, due: due.length, done, filed, days: days.length, late, visitRate, reportRate, score };
}
function regionCoverage() {
  const since = addDays(-Number(cfg('coverageDays')));
  const seen = new Set(DB.visits.filter(v => v.status === 'Completed' && v.date >= since && v.date <= today()).map(v => v.siteId));
  const map = {};
  DB.sites.forEach(s => { const r = map[s.region || 'Not set'] ||= { region: s.region || 'Not set', total: 0, seen: 0 }; r.total++; if (seen.has(s.id)) r.seen++; });
  return Object.values(map).map(r => ({ ...r, pct: pct(r.seen, r.total) })).sort((a, b) => b.pct - a.pct);
}
