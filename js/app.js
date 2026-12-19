const $ = s => document.querySelector(s);
const PAGES = { dashboard: () => 'Dashboard', stakeholder: () => 'Stakeholder report', sites: () => cfg('sites'), members: () => cfg('members'), visits: () => 'Visits', reports: () => 'Daily reports',
  inventory: () => 'Inventory', rankings: () => 'Rankings', monthly: () => 'Monthly report', resources: () => 'Resources', settings: () => 'Settings' };
const ui = { q: '', filter: '', date: null, month: null, region: '', limit: 50 };
const page = () => { const p = location.hash.slice(1); return Object.hasOwn(PAGES, p) && (p !== 'stakeholder' || tracking()) ? p : 'dashboard'; };
const opts = (list, label) => list.map(r => [r.id, label(r)]);

/* One schema per table drives its list, form, CSV export and CSV import. */
const SCHEMA = {
  sites: { one: () => cfg('site'), fields: () => [['code', 'Code'], ['name', 'Name', { req: 1 }], ['region', cfg('region'), { req: 1 }], ['memberId', cfg('member'), { select: opts(DB.members, m => m.name), ref: 'members' }],
      ['status', 'Status', { select: levels().map(s => [s, s]), req: 1 }],
      ...(cfg('partner') ? [['partner', cfg('partner')]] : []), ...(tracking() ? [['start', 'Start date', { type: 'date' }], ['end', 'Target date', { type: 'date' }], ['progress', 'Progress %', { type: 'number', max: 100 }], ['budget', 'Budget', { type: 'number' }], ['spent', 'Spent', { type: 'number' }]] : []),
      ...(cfg('metric') ? [['metric', cfg('metric'), { type: 'number' }]] : []), ['contact', 'Contact'], ['notes', 'Notes', { area: 1 }]],
    get cols() { return ['code', 'name', 'region', 'memberId', ...(tracking() ? ['progress', 'end'] : []), 'status']; }, filter: ['status', levels], sort: (a, b) => a.name.localeCompare(b.name), used: r => DB.visits.some(v => v.siteId === r.id) || DB.inventory.some(v => v.siteId === r.id) },
  members: { one: () => cfg('member'), fields: () => [['name', 'Name', { req: 1 }], ['role', 'Role'], ['region', cfg('region')], ['phone', 'Phone'], ['active', 'Active', { select: [['Yes', 'Yes'], ['No', 'No']], req: 1 }]],
    cols: ['name', 'role', 'region', 'phone', 'active'], sort: (a, b) => a.name.localeCompare(b.name), used: r => ['visits', 'reports', 'sites'].some(t => DB[t].some(v => v.memberId === r.id)) },
  visits: { one: () => 'Visit', fields: () => [['date', 'Date', { type: 'date', req: 1 }], ['siteId', cfg('site'), { select: opts(DB.sites, s => s.name), ref: 'sites', req: 1 }], ['memberId', cfg('member'), { select: opts(DB.members, m => m.name), ref: 'members', req: 1 }],
      ['purpose', 'Purpose', { req: 1 }], ['status', 'Status', { select: ['Planned', 'Completed', 'Cancelled'].map(s => [s, s]), req: 1 }], ['findings', 'Findings', { area: 1 }]],
    cols: ['date', 'siteId', 'memberId', 'purpose', 'status'], filter: ['_state', () => ['Planned', 'Overdue', 'Completed', 'Cancelled']], sort: (a, b) => b.date.localeCompare(a.date) },
  inventory: { one: () => 'Item', fields: () => [['siteId', cfg('site'), { select: opts(DB.sites, s => s.name), ref: 'sites', req: 1 }], ['item', 'Item', { req: 1 }], ['qty', 'Quantity', { type: 'number', req: 1 }], ['min', 'Minimum', { type: 'number', req: 1 }], ['updated', 'Last counted', { type: 'date' }]],
    cols: ['siteId', 'item', 'qty', 'min', 'updated', '_stock'], filter: ['_stock', () => ['Low', 'OK']], sort: (a, b) => isLow(b) - isLow(a) || siteLabel(a.siteId).localeCompare(siteLabel(b.siteId)) },
  resources: { one: () => 'Resource', fields: () => [['title', 'Title', { req: 1 }], ['category', 'Category'], ['link', 'Link', { type: 'url' }], ['notes', 'Notes', { area: 1 }]],
    cols: ['title', 'category', 'link', 'notes'], sort: (a, b) => a.title.localeCompare(b.title) },
};
function show(t, r, k) {                     // plain-text value of a cell
  if (k === 'siteId') return siteLabel(r[k]);
  if (k === 'memberId') return memberLabel(r[k]);
  if (k === '_stock') return isLow(r) ? 'Low' : 'OK';
  if (k === '_state' || (t === 'visits' && k === 'status')) return visitState(r);
  return r[k] ?? '';
}
function cell(t, r, k) {
  const v = show(t, r, k);
  if (k === 'status' || k === '_stock') return pill(v);
  if (k === 'progress') return meter(v);
  if (k === 'link') return /^https?:\/\//i.test(v) ? `<a href="${esc(v)}" target="_blank" rel="noopener noreferrer">Open</a>` : '';
  return esc(v);
}
function head(t, k) { if (k === '_stock') return 'Stock'; return SCHEMA[t].fields().find(f => f[0] === k)[1]; }

/* ---------- list pages ---------- */
function listRows(t) {
  const S = SCHEMA[t], q = ui.q.toLowerCase();
  return DB[t].filter(r => (!ui.filter || String(show(t, r, S.filter[0])) === ui.filter) && (!q || S.cols.some(k => String(show(t, r, k)).toLowerCase().includes(q)))).sort(S.sort);
}
function listBody(t) {
  const S = SCHEMA[t], rows = listRows(t);
  if (!rows.length) return `<p class="empty">${DB[t].length ? 'Nothing matches. Clear the search or filter.' : `Nothing here yet. Use "Add ${esc(S.one().toLowerCase())}" to start.`}</p>`;
  return `<p class="muted count">${rows.length.toLocaleString()} shown</p><div class="scroll"><table><thead><tr>${S.cols.map(k => `<th>${esc(head(t, k))}</th>`).join('')}<th><span class="sr">Actions</span></th></tr></thead><tbody>
  ${rows.slice(0, ui.limit).map(r => `<tr>${S.cols.map(k => `<td>${cell(t, r, k)}</td>`).join('')}<td class="act">
  ${t === 'visits' && r.status === 'Planned' ? `<button class="btn sm" data-do="complete" data-id="${esc(r.id)}">Complete</button>` : ''}${t === 'sites' ? `<button class="btn sm" data-do="history" data-id="${esc(r.id)}">History</button>` : ''}
  <button class="btn sm" data-do="edit" data-id="${esc(r.id)}">Edit</button></td></tr>`).join('')}</tbody></table></div>
  ${rows.length > ui.limit ? `<button class="btn" data-do="more">Show more</button>` : ''}`;
}
function listPage(t) {
  const S = SCHEMA[t];
  return `<div class="bar-tools"><input id="q" type="search" placeholder="Search" aria-label="Search" value="${esc(ui.q)}">
  ${S.filter ? `<select id="filter" aria-label="Filter"><option value="">All statuses</option>${S.filter[1]().map(o => `<option ${ui.filter === o ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select>` : ''}
  <span class="grow"></span><button class="btn" data-do="import">Import CSV</button><button class="btn" data-do="export">Export CSV</button><button class="btn primary" data-do="add">Add ${esc(S.one().toLowerCase())}</button></div><section class="card" id="list">${listBody(t)}</section>`;
}

/* ---------- forms ---------- */
function openDialog(html) { const d = $('#dlg'); d.innerHTML = html; if (!d.open) d.showModal(); }
function field([k, label, o = {}], v) {
  const a = `name="${k}" id="f-${k}" ${o.req ? 'required' : ''}`;
  const input = o.select ? `<select ${a}><option value="">Choose…</option>${o.select.map(([id, n]) => `<option value="${esc(id)}" ${id === v ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select>`
    : o.area ? `<textarea ${a} rows="3">${esc(v)}</textarea>` : `<input ${a} type="${o.type || 'text'}" ${o.type === 'number' ? `min="0" step="any" ${o.max ? `max="${o.max}"` : ''}` : ''} value="${esc(v)}">`;
  return `<label for="f-${k}">${esc(label)}${input}</label>`;
}
function editForm(t, rec, title) {
  const S = SCHEMA[t], r = rec || { date: today(), updated: today(), active: 'Yes', status: t === 'visits' ? 'Planned' : t === 'sites' ? levels()[0] : '' };
  openDialog(`<form id="rec"><h2 id="dlg-title">${esc(title || (rec ? 'Edit ' : 'Add ') + S.one().toLowerCase())}</h2>${S.fields().map(f => field(f, r[f[0]] ?? '')).join('')}<p class="err" id="err"></p>
  <div class="row">${rec ? '<button type="button" class="btn danger" id="del">Delete</button>' : ''}<span class="grow"></span><button type="button" class="btn" data-close>Cancel</button><button class="btn primary">Save</button></div></form>`);
  $('#rec').onsubmit = e => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.target));
    if (t === 'visits' && data.status === 'Completed' && data.date > today()) return $('#err').textContent = 'A visit in the future cannot be completed yet.';
    if (data.start && data.end && data.end < data.start) return $('#err').textContent = 'The target date must be after the start date.';
    if (data.link && !/^https?:\/\//i.test(data.link)) return $('#err').textContent = 'The link must start with http:// or https://';
    if (rec) Object.assign(rec, data); else DB[t].push({ id: newId(), ...data });
    commit('Saved');
  };
  if (rec) $('#del').onclick = () => {
    if (S.used && S.used(rec)) return $('#err').textContent = 'Other records use this one, so it cannot be deleted.' + (t === 'members' ? ' Set Active to No instead.' : ` Set its status to ${levels()[3]} instead.`);
    if (!confirm('Delete this record? This cannot be undone.')) return;
    DB[t] = DB[t].filter(x => x !== rec); commit('Deleted');
  };
}
function commit(msg) { const ok = save(); if ($('#dlg').open) $('#dlg').close(); render(); toast(ok ? msg : 'Not saved: browser storage is full or blocked. Download a backup in Settings.'); }
let toastTimer;
function toast(m) { const t = $('#toast'); t.textContent = m; t.className = 'on'; clearTimeout(toastTimer); toastTimer = setTimeout(() => t.className = '', 4500); }

/* ---------- dashboard ---------- */
function weekRows(n) {
  const d = new Date(), back = (d.getDay() + 6) % 7, out = [];
  for (let i = n - 1; i >= 0; i--) {
    const a = addDays(-back - 7 * i), b = addDays(6, a);
    out.push({ label: new Date(a + 'T12:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }), value: DB.visits.filter(v => v.status === 'Completed' && v.date >= a && v.date <= b).length });
  }
  return out;
}
const tile = (label, value, note, href) => `<a class="tile" href="#${href}"><span>${esc(label)}</span><strong>${esc(value)}</strong><small>${esc(note)}</small></a>`;
function dashboard() {
  const t = today(), over = DB.visits.filter(isOverdue), due = DB.visits.filter(v => v.date === t && v.status !== 'Cancelled');
  const cov = regionCoverage(), seen = cov.reduce((a, r) => a + r.seen, 0), team = activeMembers(), planned = team.filter(m => DB.reports.some(r => r.memberId === m.id && r.date === t && r.plan));
  const low = DB.inventory.filter(isLow), [, , l3, l4] = levels(), fixes = DB.sites.filter(s => s.status === l3 || s.status === l4);
  const ranked = over.slice().sort((a, b) => a.date.localeCompare(b.date)).slice(0, 6);
  return `${samples()}${tracking() ? trackCards() : ''}<section class="tiles">${[
    tile(cfg('sites'), DB.sites.length.toLocaleString(), `${fixes.length} ${l3.toLowerCase()} or ${l4.toLowerCase()}`, 'sites'),
    tile('Covered, last ' + cfg('coverageDays') + ' days', (pct(seen, DB.sites.length) ?? 0) + '%', `${seen} of ${DB.sites.length} visited`, 'visits'),
    tile('Visits today', due.length, `${due.filter(v => v.status === 'Completed').length} completed`, 'visits'),
    tile('Overdue visits', over.length, over.length ? 'Planned date has passed' : 'Nothing overdue', 'visits'),
    tile('Plans filed today', `${planned.length} of ${team.length}`, 'Cut-off ' + cfg('planCutoff'), 'reports'),
    tile('Low stock items', low.length, `${new Set(low.map(i => i.siteId)).size} ${cfg('sites').toLowerCase()} affected`, 'inventory')].join('')}</section>
  <div class="two"><section class="card"><h2>Visits completed per week</h2><p class="muted">Last 8 weeks, current week so far</p>${columnChart(weekRows(8), 'visits completed')}</section>
  <section class="card"><h2>Coverage by ${esc(cfg('region').toLowerCase())}</h2><p class="muted">Share of ${esc(cfg('sites').toLowerCase())} visited in the last ${esc(cfg('coverageDays'))} days</p>${barChart(cov, r => `${r.region}: ${r.seen} of ${r.total} visited (${r.pct}%)`, [cfg('region'), 'Visited', 'Total', '%'], r => [r.region, r.seen, r.total, r.pct])}</section></div>
  <div class="two"><section class="card"><h2>${esc(cfg('site'))} condition</h2><p class="muted">All ${DB.sites.length} ${esc(cfg('sites').toLowerCase())}</p>${splitBar(levels().map(s => ({ label: s, value: DB.sites.filter(x => x.status === s).length })))}</section>
  <section class="card"><h2>Oldest overdue visits</h2>${ranked.length ? `<div class="scroll"><table><thead><tr><th>Planned</th><th>${esc(cfg('site'))}</th><th>${esc(cfg('member'))}</th></tr></thead><tbody>${ranked.map(v => `<tr><td>${esc(v.date)}</td><td>${esc(siteLabel(v.siteId))}</td><td>${esc(memberLabel(v.memberId))}</td></tr>`).join('')}</tbody></table></div>` : '<p class="empty">No overdue visits.</p>'}</section></div>`;
}

/* ---------- progress, budget and the stakeholder report ---------- */
function samples() {
  return DB.settings.sample !== 'Yes' ? '' : `<section class="samples"><span class="muted">Sample data. See it set up for:</span>${Object.entries(TEMPLATES).map(([k, t]) => `<a href="?demo=${k}" ${k === (DEMO || 'field') ? 'aria-current="true"' : ''} title="${esc(t.about)}">${esc(t.label)}</a>`).join('')}</section>`;
}
const projects = () => DB.sites.map(projectState);
const worst = list => list.filter(p => p.flag).sort((a, b) => (b.schedule === 'Behind') - (a.schedule === 'Behind') || a.progress - b.progress);
function trackCards() {
  const all = projects(), t = totals(all), bad = worst(all), reg = byRegion(all);
  return `<section class="tiles four">${[
    tile('Average progress', show100(t.progress), `${t.n} ${cfg('sites').toLowerCase()}, ${reg.length} ${t.n ? 'locations' : 'yet'}`, 'stakeholder'),
    tile('Behind schedule', t.behind, t.behind ? 'Progress trails the time used' : 'None behind', 'stakeholder'),
    tile('Spent so far', money(t.spent, true), `of ${money(t.budget, true)} budget (${show100(t.used)})`, 'stakeholder'),
    tile('Over budget', t.over, t.over ? 'Spent more than approved' : 'None over', 'stakeholder')].join('')}</section>
  <div class="two"><section class="card"><h2>Progress by ${esc(cfg('region').toLowerCase())}</h2><p class="muted">Average progress of ${esc(cfg('sites').toLowerCase())} in each ${esc(cfg('region').toLowerCase())}</p>${barChart(reg.map(r => ({ ...r, pct: r.progress })), r => `${r.region}: ${r.pct}% average progress, ${r.n} in total, ${r.behind} behind`, [cfg('region'), cfg('sites'), 'Progress %', 'Behind', 'Budget used %'], r => [r.region, r.n, r.pct, r.behind, r.used ?? 'n/a'])}</section>
  <section class="card"><h2>Needs attention</h2>${bad.length ? `<div class="scroll"><table><thead><tr><th>${esc(cfg('site'))}</th><th>${esc(cfg('region'))}</th><th>Schedule</th><th>Budget</th></tr></thead><tbody>${bad.slice(0, 6).map(p => `<tr><td>${esc(p.s.name)}</td><td>${esc(p.s.region)}</td><td>${pill(p.schedule)}</td><td>${pill(p.money)}</td></tr>`).join('')}</tbody></table></div>${bad.length > 6 ? `<p class="muted"><a href="#stakeholder">See all ${bad.length}</a></p>` : ''}` : '<p class="empty">Everything is on schedule and within budget.</p>'}</section></div>`;
}
const reportList = () => projects().filter(p => !ui.region || p.s.region === ui.region).sort((a, b) => (a.s.region || '').localeCompare(b.s.region || '') || a.s.name.localeCompare(b.s.name));
function stakeholder() {
  const list = reportList(), t = totals(list), reg = byRegion(list).sort((a, b) => a.region.localeCompare(b.region)), bad = worst(list), regions = [...new Set(DB.sites.map(s => s.region))].filter(Boolean).sort();
  const people = list.reduce((a, p) => a + Number(p.s.metric || 0), 0);
  return `<div class="bar-tools"><label class="inline">${esc(cfg('region'))} <select id="region"><option value="">All</option>${regions.map(r => `<option ${r === ui.region ? 'selected' : ''}>${esc(r)}</option>`).join('')}</select></label><span class="grow"></span><button class="btn" data-do="export">Export CSV</button><button class="btn primary" data-do="print">Print or save as PDF</button></div>
  <article class="card"><h2>${esc(cfg('appName'))}: stakeholder report${ui.region ? ', ' + esc(ui.region) : ''}</h2><p class="muted">Position on ${new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
  ${!list.length ? `<p class="empty">Add ${esc(cfg('sites').toLowerCase())} to see this report.</p></article>` : `<p class="lead">${t.behind} of ${t.n} ${esc(cfg('sites').toLowerCase())} ${t.behind === 1 ? 'is' : 'are'} behind schedule and ${t.over} ${t.over === 1 ? 'is' : 'are'} over budget. Average progress is ${t.progress}%, with ${esc(money(t.spent, true))} spent of ${esc(money(t.budget, true))}${t.used === null ? '' : ` (${t.used}%)`}.${cfg('metric') ? ` ${esc(cfg('metric'))}: ${people.toLocaleString('en-IN')}.` : ''}</p>
  <h3>By ${esc(cfg('region').toLowerCase())}</h3><div class="scroll"><table><thead><tr><th>${esc(cfg('region'))}</th><th>${esc(cfg('sites'))}</th><th>Average progress</th><th>Behind</th><th>Budget</th><th>Spent</th><th>Used</th></tr></thead><tbody>${reg.map(r => `<tr><td>${esc(r.region)}</td><td>${r.n}</td><td>${r.progress}%</td><td>${r.behind}</td><td>${esc(money(r.budget, true))}</td><td>${esc(money(r.spent, true))}</td><td>${show100(r.used)}</td></tr>`).join('')}</tbody></table></div>
  <h3>Needs a decision</h3>${bad.length ? `<ul>${bad.map(p => `<li><strong>${esc(p.s.name)}</strong> (${esc(p.s.region)}): ${[p.schedule === 'Behind' ? `${p.progress}% done, due ${p.s.end}` : '', p.money === 'Over budget' ? `${money(p.spent - p.budget, true)} over budget` : p.money === 'Ahead of work' ? `${p.used}% of budget used for ${p.progress}% of the work` : ''].filter(Boolean).map(esc).join('; ')}. ${esc(cfg('member'))}: ${esc(memberLabel(p.s.memberId))}.${p.s.notes ? ' ' + esc(p.s.notes) : ''}</li>`).join('')}</ul>` : '<p>None.</p>'}
  <h3>All ${esc(cfg('sites').toLowerCase())}</h3><div class="scroll"><table><thead><tr><th>${esc(cfg('site'))}</th><th>${esc(cfg('region'))}</th>${cfg('partner') ? `<th>${esc(cfg('partner'))}</th>` : ''}<th>Progress</th><th>Target date</th><th>Schedule</th><th>Spent of budget</th><th>Budget</th></tr></thead><tbody>${list.map(p => `<tr><td>${esc(p.s.name)}</td><td>${esc(p.s.region)}</td>${cfg('partner') ? `<td>${esc(p.s.partner)}</td>` : ''}<td>${meter(p.progress)}</td><td>${esc(p.s.end)}</td><td>${pill(p.schedule)}</td><td>${p.budget ? esc(`${money(p.spent, true)} of ${money(p.budget, true)}`) : ''}</td><td>${pill(p.money)}</td></tr>`).join('')}</tbody></table></div>
  <p class="muted note">Behind: progress is more than ${CONFIG.scheduleGap} points below the share of time used, or the target date has passed. Ahead of work: spending is more than ${CONFIG.budgetGap} points above progress.</p></article>`}`;
}

/* ---------- daily reports ---------- */
function reportsPage() {
  const d = ui.date || today(), rows = activeMembers().map(m => ({ m, r: DB.reports.find(r => r.memberId === m.id && r.date === d) }));
  const planState = r => r && r.plan ? (r.planAt > cfg('planCutoff') ? 'Late' : 'On time') : d < today() ? 'Missing' : 'Pending';
  const upState = r => r && r.update ? 'Completed' : d < today() ? 'Missing' : 'Pending';
  return `<div class="bar-tools"><label class="inline">Day <input type="date" id="day" max="${today()}" value="${d}"></label><span class="grow"></span><button class="btn" data-do="export">Export CSV</button></div>
  <section class="card"><p class="muted count">${rows.filter(x => x.r && x.r.plan).length} of ${rows.length} plans in, ${rows.filter(x => x.r && x.r.update).length} of ${rows.length} evening updates in</p>
  <div class="scroll"><table><thead><tr><th>${esc(cfg('member'))}</th><th>Morning plan</th><th>Status</th><th>Evening update</th><th>Status</th><th>Photo</th><th><span class="sr">Actions</span></th></tr></thead><tbody>${rows.map(({ m, r }) => `<tr><td>${esc(m.name)}</td>
  <td>${esc(r?.plan)} ${r?.planAt ? `<small class="muted">${esc(r.planAt)}</small>` : ''}</td><td>${pill(planState(r))}</td><td>${esc(r?.update)} ${r?.updateAt ? `<small class="muted">${esc(r.updateAt)}</small>` : ''}</td><td>${pill(upState(r))}</td>
  <td>${r?.photo ? `<button class="thumb" data-do="photo" data-id="${esc(r.id)}" aria-label="View photo"><img src="${esc(r.photo)}" alt=""></button>` : ''}</td><td class="act"><button class="btn sm" data-do="report" data-id="${esc(m.id)}">${r ? 'Update' : 'Fill in'}</button></td></tr>`).join('')}</tbody></table></div></section>`;
}
function reportForm(mid) {
  const date = ui.date || today(), old = DB.reports.find(r => r.memberId === mid && r.date === date), r = old || {};
  openDialog(`<form id="rep"><h2 id="dlg-title">${esc(memberLabel(mid))}, ${esc(date)}</h2>${field(['plan', 'Morning plan', { area: 1, req: 1 }], r.plan)}${field(['update', 'Evening update', { area: 1 }], r.update)}
  <label for="f-photo">Photo (optional)<input type="file" id="f-photo" accept="image/*"></label><p class="err" id="err"></p><div class="row"><span class="grow"></span><button type="button" class="btn" data-close>Cancel</button><button class="btn primary">Save</button></div></form>`);
  $('#rep').onsubmit = async e => {
    e.preventDefault();
    const f = new FormData(e.target), file = $('#f-photo').files[0], now = date === today() ? new Date().toTimeString().slice(0, 5) : '23:59';
    let photo = r.photo || '';
    if (file) try { photo = await shrink(file); } catch (_) { return $('#err').textContent = 'That photo could not be read. Try a JPG or PNG.'; }
    const plan = f.get('plan').trim(), update = f.get('update').trim();
    const next = { plan, planAt: r.plan ? r.planAt : now, update, updateAt: update ? (r.update ? r.updateAt : now) : '', photo };
    if (old) Object.assign(old, next); else DB.reports.push({ id: newId(), date, memberId: mid, ...next });
    commit('Report saved');
  };
}
function shrink(file) {                      // keep photos small enough for browser storage
  return new Promise((res, rej) => {
    const url = URL.createObjectURL(file), img = new Image();
    img.onerror = () => { URL.revokeObjectURL(url); rej(); };
    img.onload = () => { const k = Math.min(1, 640 / Math.max(img.width, img.height)), c = document.createElement('canvas'); c.width = img.width * k; c.height = img.height * k; c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url); res(c.toDataURL('image/jpeg', .7)); };
    img.src = url;
  });
}

/* ---------- rankings and monthly report ---------- */
const show100 = v => v === null ? 'n/a' : v + '%';
function statsTable(rows, rank) {
  return `<div class="scroll"><table><thead><tr>${rank ? '<th>Rank</th>' : ''}<th>${esc(cfg('member'))}</th><th>Visits done</th><th>Visit rate</th><th>Updates filed</th><th>Update rate</th><th>Late plans</th><th>Score</th></tr></thead><tbody>
  ${rows.map(s => `<tr>${rank ? `<td>${1 + rows.filter(o => (o.score ?? -1) > (s.score ?? -1)).length}</td>` : ''}<td>${esc(s.m.name)}</td><td>${s.done} of ${s.due}</td><td>${show100(s.visitRate)}</td><td>${s.filed} of ${s.days}</td><td>${show100(s.reportRate)}</td><td>${s.late}</td><td><strong>${s.score ?? 'n/a'}</strong></td></tr>`).join('')}</tbody></table></div>`;
}
const allStats = (a, b) => activeMembers().map(m => memberStats(m, a, b)).sort((x, y) => (y.score ?? -1) - (x.score ?? -1));
function rankings() {
  return `<section class="card"><h2>Last 30 days, up to yesterday</h2><p class="muted">Score is 60% visits done out of visits due, plus 40% evening updates filed out of working days.</p>${statsTable(allStats(addDays(-30), addDays(-1)), true)}</section>`;
}
function monthRange() { const m = ui.month || today().slice(0, 7), [y, n] = m.split('-').map(Number), end = iso(new Date(y, n, 0)); return { m, from: m + '-01', to: end < today() ? end : today() }; }
function monthly() {
  const { m, from, to } = monthRange(), vis = DB.visits.filter(v => v.date >= from && v.date <= to && v.status !== 'Cancelled'), done = vis.filter(v => v.status === 'Completed');
  const name = new Date(from + 'T12:00:00').toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }), by = {};
  DB.sites.forEach(s => { const r = by[s.region || 'Not set'] ||= { sites: 0, due: 0, done: 0 }; r.sites++; });
  vis.forEach(v => { const r = by[byId('sites', v.siteId)?.region || 'Not set']; if (r) { r.due++; if (v.status === 'Completed') r.done++; } });
  return `<div class="bar-tools"><label class="inline">Month <input type="month" id="month" max="${today().slice(0, 7)}" value="${m}"></label><span class="grow"></span><button class="btn" data-do="export">Export CSV</button><button class="btn primary" data-do="print">Print or save as PDF</button></div>
  <article class="card"><h2>${esc(cfg('appName'))}: ${esc(name)}</h2><p class="muted">${from} to ${to}</p>
  <p class="lead">${done.length} of ${vis.length} visits due were completed${vis.length ? ` (${pct(done.length, vis.length)}%)` : ''}, reaching ${new Set(done.map(v => v.siteId)).size} of ${DB.sites.length} ${esc(cfg('sites').toLowerCase())}.</p>
  <h3>By ${esc(cfg('region').toLowerCase())}</h3><div class="scroll"><table><thead><tr><th>${esc(cfg('region'))}</th><th>${esc(cfg('sites'))}</th><th>Visits due</th><th>Completed</th><th>Rate</th></tr></thead><tbody>${Object.entries(by).sort().map(([k, r]) => `<tr><td>${esc(k)}</td><td>${r.sites}</td><td>${r.due}</td><td>${r.done}</td><td>${show100(pct(r.done, r.due))}</td></tr>`).join('')}</tbody></table></div>
  <h3>By ${esc(cfg('member').toLowerCase())}</h3>${statsTable(allStats(from, to))}
  <h3>Visits not completed</h3>${vis.length > done.length ? `<ul>${vis.filter(v => v.status !== 'Completed').map(v => `<li>${esc(v.date)}: ${esc(siteLabel(v.siteId))}, ${esc(v.purpose.toLowerCase())} (${esc(memberLabel(v.memberId))})</li>`).join('')}</ul>` : '<p>None.</p>'}</article>`;
}

/* ---------- settings ---------- */
function settings() {
  const f = [['appName', 'Dashboard name'], ['site', 'One place you visit'], ['sites', 'Places, plural'], ['member', 'One team member'], ['members', 'Team, menu name'], ['region', 'Area grouping'], ['statuses', 'Four status levels, best to worst, separated by |'], ['track', 'Track dates, progress and budget', { select: [['Yes', 'Yes'], ['No', 'No']], req: 1 }], ['currency', 'Currency symbol'], ['partner', 'Partner or contractor, empty hides it'], ['metric', 'Extra number to track, empty hides it'], ['planCutoff', 'Morning plan cut-off', { type: 'time', req: 1 }], ['coverageDays', 'Coverage window in days', { type: 'number', req: 1 }]];
  return `<section class="card narrow"><h2>Start from a setup</h2><p class="muted">Each one renames everything and loads sample data. Choose "Start empty" afterwards to keep the names and add your own records.</p><div class="row wrap">${Object.entries(TEMPLATES).map(([k, t]) => `<button class="btn" data-do="demo" data-id="${k}">${esc(t.label)}</button>`).join('')}</div></section>
  <section class="card narrow"><h2>Names and rules</h2><p class="muted">Rename things to fit your work, such as Clinic, Technician or District.</p><form id="set">${f.map(x => field(x, cfg(x[0]))).join('')}<button class="btn primary">Save settings</button></form></section>
  <section class="card narrow"><h2>Your data</h2><p>Records are stored only in this browser. Clearing browser data removes them, so download a backup regularly.</p><div class="row wrap"><button class="btn" data-do="backup">Download backup</button><button class="btn" data-do="restore">Restore backup</button><button class="btn danger" data-do="empty">Start empty</button></div></section>`;
}

/* ---------- files ---------- */
function download(name, text, type) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); }
const csvCell = v => { let s = String(v ?? ''); if (/^[=+\-@\t\r]/.test(s) && isNaN(s)) s = "'" + s; return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
const toCSV = rows => '\ufeff' + rows.map(r => r.map(csvCell).join(',')).join('\r\n');
function parseCSV(text) {
  const rows = [[]]; let cur = '', quoted = false; text = text.replace(/^\ufeff/, '');
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) { if (c === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else quoted = false; } else cur += c; }
    else if (c === '"') quoted = true;
    else if (c === ',') { rows.at(-1).push(cur); cur = ''; }
    else if (c === '\n') { rows.at(-1).push(cur.replace(/\r$/, '')); cur = ''; rows.push([]); }
    else cur += c;
  }
  rows.at(-1).push(cur.replace(/\r$/, ''));
  return rows.filter(r => r.some(c => c.trim()));
}
function exportCSV() {
  const p = page(); let rows;
  if (p === 'reports') rows = [['Date', cfg('member'), 'Plan', 'Plan time', 'Update', 'Update time'], ...DB.reports.filter(r => r.date === (ui.date || today())).map(r => [r.date, memberLabel(r.memberId), r.plan, r.planAt, r.update, r.updateAt])];
  else if (p === 'monthly') { const { from, to } = monthRange(); rows = [[cfg('member'), 'Visits due', 'Visits done', 'Visit rate %', 'Working days', 'Updates filed', 'Update rate %', 'Late plans', 'Score'], ...allStats(from, to).map(s => [s.m.name, s.due, s.done, s.visitRate, s.days, s.filed, s.reportRate, s.late, s.score])]; }
  else if (p === 'stakeholder') rows = [[cfg('site'), cfg('region'), cfg('partner') || 'Partner', cfg('member'), 'Progress %', 'Start date', 'Target date', 'Schedule', 'Budget', 'Spent', 'Used %', 'Budget status', cfg('metric') || 'Extra number'], ...reportList().map(q => [q.s.name, q.s.region, q.s.partner, memberLabel(q.s.memberId), q.progress, q.s.start, q.s.end, q.schedule, q.budget, q.spent, q.used, q.money, q.s.metric])];
  else { const f = SCHEMA[p].fields(); rows = [f.map(x => x[1]), ...listRows(p).map(r => f.map(([k]) => k === 'status' || !r[k] ? r[k] ?? '' : show(p, r, k)))]; }
  download(`${p}-${today()}.csv`, toCSV(rows), 'text/csv;charset=utf-8');
}
function pickFile(accept, fn) { const i = document.createElement('input'); i.type = 'file'; i.accept = accept; i.id = 'picker'; i.hidden = true; document.body.append(i); i.onchange = async () => { const f = i.files[0]; i.remove(); if (f) fn(await f.text()); }; i.oncancel = () => i.remove(); i.click(); }
function importCSV(t, text) {
  const [heads, ...rows] = parseCSV(text), f = SCHEMA[t].fields(), norm = s => String(s).trim().toLowerCase();
  const idx = f.map(x => (heads || []).findIndex(h => norm(h) === norm(x[1])));
  const gone = f.filter((x, i) => x[2]?.req && idx[i] < 0).map(x => x[1]);
  if (gone.length) return toast('Missing column: ' + gone.join(', ') + '. Export a CSV to see the format.');
  const add = [], bad = [];
  rows.forEach((row, n) => {
    const r = { id: newId() + n }; let ok = true;
    f.forEach(([k, , o = {}], i) => {
      let v = idx[i] < 0 ? '' : (row[idx[i]] || '').trim().replace(/^'(?=[=+\-@])/, '');
      if (o.select && v) { const m = o.select.find(([, n]) => norm(n) === norm(v)); if (m) v = m[0]; else ok = false; }
      if (o.req && !v) ok = false;
      if (v && o.type === 'date' && (!/^\d{4}-\d\d-\d\d$/.test(v) || isNaN(new Date(v)))) ok = false;
      if (v && o.type === 'number' && !(Number(v) >= 0 && Number(v) <= (o.max || Infinity))) ok = false;
      r[k] = v;
    });
    if (r.start && r.end && r.end < r.start) ok = false;
    ok ? add.push(r) : bad.push(n + 2);
  });
  if (!add.length) return toast('No rows could be imported. Check names and dates (YYYY-MM-DD).');
  DB[t].push(...add); commit(`${add.length} rows imported` + (bad.length ? `. Skipped lines: ${bad.slice(0, 8).join(', ')}${bad.length > 8 ? '…' : ''}` : ''));
}

/* ---------- actions ---------- */
const ACTIONS = {
  add: () => editForm(page()), edit: id => editForm(page(), byId(page(), id)),
  complete: id => { const v = byId('visits', id); editForm('visits', v, 'Complete visit'); $('#f-status').value = 'Completed'; $('#f-findings').focus(); },
  history: id => { const rows = DB.visits.filter(v => v.siteId === id).sort((a, b) => b.date.localeCompare(a.date)); openDialog(`<h2 id="dlg-title">${esc(siteLabel(id))}</h2>${rows.length ? `<div class="scroll"><table><thead><tr><th>Date</th><th>Purpose</th><th>Status</th><th>Findings</th></tr></thead><tbody>${rows.map(v => `<tr><td>${esc(v.date)}</td><td>${esc(v.purpose)}</td><td>${pill(visitState(v))}</td><td>${esc(v.findings)}</td></tr>`).join('')}</tbody></table></div>` : '<p class="empty">No visits yet.</p>'}<div class="row"><span class="grow"></span><button class="btn" data-close>Close</button></div>`); },
  more: () => { ui.limit += 100; $('#list').innerHTML = listBody(page()); },
  report: reportForm, photo: id => openDialog(`<h2 id="dlg-title">Photo</h2><img class="full" src="${esc(byId('reports', id).photo)}" alt="Photo attached to the daily report"><div class="row"><span class="grow"></span><button class="btn" data-close>Close</button></div>`),
  export: exportCSV, import: () => { const t = page(); pickFile('.csv,text/csv', x => importCSV(t, x)); }, print: () => window.print(),
  backup: () => download(`dashboard-backup-${today()}.json`, JSON.stringify(DB), 'application/json'),
  restore: () => pickFile('.json,application/json', x => { let d; try { d = cleanDB(JSON.parse(x)); } catch (e) { return toast('Not restored. ' + (e instanceof SyntaxError ? 'The file is not valid JSON.' : e.message)); } if (confirm('Replace everything here with this backup?')) { DB = d; commit('Backup restored'); } }),
  empty: () => { if (confirm('Remove all records and start empty? Download a backup first if you need them.')) { TABLES.forEach(t => DB[t] = []); delete DB.settings.sample; commit('Ready for your own data'); } },
  demo: k => { if (confirm(`Replace all records and names with the ${TEMPLATES[k].label} sample?`)) { const theme = DB.settings.theme; DB = demoData(k); if (theme) DB.settings.theme = theme; commit(TEMPLATES[k].label + ' sample loaded'); } },
};
function applyTheme() { const t = DB.settings.theme; if (t) document.documentElement.dataset.theme = t; else delete document.documentElement.dataset.theme; }
function render() {
  const p = page(); applyTheme(); document.title = `${PAGES[p]()} | ${cfg('appName')}`;
  $('#brand').textContent = cfg('appName'); $('#title').textContent = PAGES[p]();
  $('#today').textContent = new Date().toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
  $('#nav').innerHTML = Object.keys(PAGES).filter(k => k !== 'stakeholder' || tracking()).map(k => `<a href="#${k}" ${k === p ? 'aria-current="page"' : ''}>${esc(PAGES[k]())}</a>`).join('');
  $('#view').innerHTML = SCHEMA[p] ? listPage(p) : { dashboard, stakeholder, reports: reportsPage, rankings, monthly, settings }[p]();
  if (p === 'settings') $('#set').onsubmit = e => { e.preventDefault(); for (const [k, v] of new FormData(e.target)) DB.settings[k] = v.trim(); if (!(Number(DB.settings.coverageDays) >= 1)) DB.settings.coverageDays = '30'; if (DB.settings.statuses.split('|').filter(x => x.trim()).length !== 4) { delete DB.settings.statuses; return commit('Saved, but the status list needs exactly four levels, so the default is used'); } commit('Settings saved'); };
}
function menu(open) { $('#side').classList.toggle('open', open); $('#menu').setAttribute('aria-expanded', open); }
addEventListener('hashchange', () => { Object.assign(ui, { q: '', filter: '', limit: 50 }); menu(false); render(); scrollTo(0, 0); });
document.addEventListener('click', e => {
  const b = e.target.closest('[data-do]'); if (b) return ACTIONS[b.dataset.do](b.dataset.id);
  if (e.target.closest('[data-close]')) return $('#dlg').close();
  if (e.target.closest('#menu')) return menu(!$('#side').classList.contains('open'));
  if (!e.target.closest('#side')) menu(false);
  if (e.target.closest('#theme')) { const dark = DB.settings.theme ? DB.settings.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches; DB.settings.theme = dark ? 'light' : 'dark'; save(); applyTheme(); }
});
document.addEventListener('input', e => { if (e.target.id === 'q') { ui.q = e.target.value; ui.limit = 50; $('#list').innerHTML = listBody(page()); } });
document.addEventListener('change', e => {
  if (e.target.id === 'filter') { ui.filter = e.target.value; $('#list').innerHTML = listBody(page()); }
  if (e.target.id === 'day' && e.target.value) { ui.date = e.target.value; render(); }
  if (e.target.id === 'region') { ui.region = e.target.value; render(); }
  if (e.target.id === 'month' && e.target.value) { ui.month = e.target.value; render(); }
});
function tipOn(e) { const t = e.target.closest?.('[data-tip]'), box = $('#tip'); if (!t) return box.hidden = true; box.textContent = t.dataset.tip; box.hidden = false; const r = t.getBoundingClientRect(), w = box.offsetWidth; box.style.left = Math.max(8, Math.min(innerWidth - w - 8, r.left + r.width / 2 - w / 2)) + 'px'; box.style.top = Math.max(8, r.top - box.offsetHeight - 8) + 'px'; }
document.addEventListener('mouseover', tipOn); document.addEventListener('focusin', tipOn);
document.addEventListener('scroll', () => $('#tip').hidden = true, true);
load(); render();
