/* Fictional sample data, generated relative to today so the demo never looks stale. */
function pad(n) { return String(n).padStart(2, '0'); }
function iso(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
function addDays(n, from) { const d = from ? new Date(from + 'T12:00:00') : new Date(); d.setDate(d.getDate() + n); return iso(d); }

function demoData() {
  let s = 42;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const pick = a => a[Math.floor(rnd() * a.length)];
  const regions = ['North', 'South', 'East', 'West', 'Central'];
  const members = ['Asha', 'Bilal', 'Carmen', 'Dev', 'Elena', 'Farid', 'Grace', 'Hiro'].map((n, i) => ({
    id: 'm' + (i + 1), name: n + ' (sample)', role: i === 0 ? 'Lead' : 'Field officer', region: regions[i % 5], phone: '', active: 'Yes' }));
  const kinds = ['Centre', 'Workshop', 'Hub', 'Station'], names = ['Maple', 'River', 'Hill', 'Lake', 'Garden', 'Bridge', 'Cedar', 'Valley', 'Harbor', 'Meadow', 'Orchard', 'Summit'];
  const sites = [], visits = [], reports = [], inventory = [];
  for (let i = 0; i < 48; i++) {
    const region = regions[i % 5], local = members.filter(m => m.region === region), r = rnd();
    sites.push({ id: 's' + (i + 1), code: 'ST-' + pad(i + 1), name: names[i % 12] + ' ' + kinds[Math.floor(i / 12)], region,
      memberId: pick(local).id, status: r < .62 ? 'Working' : r < .82 ? 'Minor issues' : r < .93 ? 'Needs repair' : 'Inactive', contact: '', notes: '' });
  }
  const purposes = ['Routine check', 'Training', 'Audit', 'Repair follow-up'];
  const findings = ['All in order.', 'Two items need replacing.', 'Staff trained, records updated.', 'Issue logged, follow-up planned.'];
  for (let i = 0; i < 150; i++) {
    const site = pick(sites), off = Math.floor(rnd() * 68) - 56, date = addDays(off);
    const done = off < 0 ? rnd() < .91 : off === 0 && rnd() < .4;
    visits.push({ id: 'v' + (i + 1), date, siteId: site.id, memberId: site.memberId, purpose: pick(purposes),
      status: done ? 'Completed' : off < -5 && rnd() < .3 ? 'Cancelled' : 'Planned', findings: done ? pick(findings) : '' });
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
  const items = [['Toolkit', 1], ['Safety gloves', 10], ['Batteries', 20], ['Printed forms', 25]];
  sites.forEach(site => items.forEach(([item, min]) => {
    if (rnd() < .55) inventory.push({ id: 'i' + inventory.length, siteId: site.id, item, qty: Math.floor(min * (.6 + rnd() * 2.2)), min, updated: addDays(-Math.floor(rnd() * 30)) });
  }));
  return { settings: {}, sites, members, visits, reports, inventory,
    resources: [{ id: 'x1', title: 'Site visit checklist', category: 'Checklist', link: '', notes: 'Add a link to your own checklist here.' },
      { id: 'x2', title: 'How to write a daily report', category: 'Guide', link: '', notes: 'Morning: where and why. Evening: done, not done, issues.' }] };
}
