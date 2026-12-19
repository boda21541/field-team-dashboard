/* Fictional sample data, generated relative to today so the demo never looks stale. */
function pad(n) { return String(n).padStart(2, '0'); }
function iso(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
function addDays(n, from) { const d = from ? new Date(from + 'T12:00:00') : new Date(); d.setDate(d.getDate() + n); return iso(d); }

function demoData(name) {
  const T = TEMPLATES[name], track = T.settings.track === 'Yes', levels = (T.settings.statuses || CONFIG.statuses).split('|');
  let s = 42;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const pick = a => a[Math.floor(rnd() * a.length)];
  const regions = T.regions;
  const members = ['Asha', 'Bilal', 'Carmen', 'Dev', 'Elena', 'Farid', 'Grace', 'Hiro'].map((n, i) => ({
    id: 'm' + (i + 1), name: n + ' (sample)', role: i === 0 ? 'Lead' : T.role, region: regions[i % 5], phone: '', active: 'Yes' }));
  const sites = [], visits = [], reports = [], inventory = [];
  for (let i = 0; i < T.count; i++) {
    const region = regions[i % 5], local = members.filter(m => m.region === region), r = rnd();
    const row = { id: 's' + (i + 1), code: (track ? 'PR-' : 'ST-') + pad(i + 1), name: T.kinds ? T.names[i % 12] + ' ' + T.kinds[Math.floor(i / 12)] : T.names[i], region,
      memberId: pick(local).id, status: levels[r < .62 ? 0 : r < .82 ? 1 : r < .93 ? 2 : 3], contact: '', notes: '' };
    if (track) {
      const len = 180 + Math.floor(rnd() * 400), gone = Math.floor(len * (.1 + rnd() * .95)), planned = Math.min(100, gone / len * 100);
      const progress = Math.max(2, Math.min(100, Math.round(planned + (rnd() < .3 ? -12 - rnd() * 22 : rnd() * 10 - 4))));
      const [lo, hi] = T.budget, budget = Math.round((lo + rnd() * rnd() * (hi - lo)) / 100000) * 100000;
      Object.assign(row, { start: addDays(-gone), end: addDays(len - gone), progress, budget,
        spent: Math.round(budget * Math.min(1.12, Math.max(.01, progress / 100 + (rnd() < .2 ? .18 : rnd() * .12 - .08))) / 10000) * 10000,
        partner: 'Partner ' + 'ABCDEF'[i % 6] + ' (sample)', metric: Math.round(T.metric[0] + rnd() * (T.metric[1] - T.metric[0])) });
    }
    sites.push(row);
  }
  for (let i = 0; i < (track ? T.count * 5 : 150); i++) {
    const site = pick(sites), off = Math.floor(rnd() * 68) - 56, date = addDays(off);
    const done = off < 0 ? rnd() < .91 : off === 0 && rnd() < .4;
    visits.push({ id: 'v' + (i + 1), date, siteId: site.id, memberId: site.memberId, purpose: pick(T.purposes),
      status: done ? 'Completed' : off < -5 && rnd() < .3 ? 'Cancelled' : 'Planned', findings: done ? pick(T.findings) : '' });
  }
  for (let off = -34; off <= 0; off++) {
    const date = addDays(off);
    if (!CONFIG.workDays.includes(new Date(date + 'T12:00:00').getDay())) continue;
    members.forEach((m, i) => {
      if (rnd() < .05 + i * .02) return;
      const late = rnd() < .12, evening = off < 0 ? rnd() < .93 - i * .02 : false;
      reports.push({ id: 'r' + date + m.id, date, memberId: m.id, plan: pick(['Visit two sites', 'Training session', 'Stock check and one visit', 'Desk work and calls']),
        planAt: late ? '10:' + pad(Math.floor(rnd() * 50) + 5) : '09:' + pad(Math.floor(rnd() * 29)),
        update: evening ? pick(['Plan completed.', 'One visit moved to tomorrow.', 'Completed, issue reported.']) : '', updateAt: evening ? '17:' + pad(Math.floor(rnd() * 59)) : '', photo: '' });
    });
  }
  sites.forEach(site => T.items.forEach(([item, min]) => {
    if (rnd() < .55) inventory.push({ id: 'i' + inventory.length, siteId: site.id, item, qty: Math.floor(min * (.6 + rnd() * 2.2)), min, updated: addDays(-Math.floor(rnd() * 30)) });
  }));
  return { settings: { ...T.settings, sample: 'Yes' }, sites, members, visits, reports, inventory,
    resources: [{ id: 'x1', title: 'Site visit checklist', category: 'Checklist', link: '', notes: 'Add a link to your own checklist here.' },
      { id: 'x2', title: 'How to write a daily report', category: 'Guide', link: '', notes: 'Morning: where and why. Evening: done, not done, issues.' }] };
}
