/* Small dependency-free charts. Every chart has hover/focus tips and a table view. */
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const tip = t => `tabindex="0" role="img" aria-label="${esc(t)}" data-tip="${esc(t)}"`;

function dataTable(heads, rows) {
  return `<details class="dt"><summary>View as table</summary><table><thead><tr>${heads.map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead>
  <tbody>${rows.map(r => `<tr>${r.map(c => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></details>`;
}
function columnChart(rows, unit) {           // rows: [{label, value}]
  const max = Math.max(1, ...rows.map(r => r.value));
  const step = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000].find(s => max / s <= 4) || Math.ceil(max / 4);
  const top = Math.ceil(max / step) * step, ticks = [];
  for (let t = 0; t <= top; t += step) ticks.push(t);
  return `<div class="cols"><div class="plot">${ticks.map(t => `<i class="grid" style="bottom:${t / top * 100}%"><b>${t.toLocaleString()}</b></i>`).join('')}
  ${rows.map((r, i) => `<div class="slot" ${tip(`Week of ${r.label}: ${r.value} ${unit}`)}><span class="col" style="height:${r.value / top * 100}%">${i === rows.length - 1 ? `<em>${r.value}</em>` : ''}</span></div>`).join('')}</div>
  <div class="xlab">${rows.map(r => `<span>${esc(r.label)}</span>`).join('')}</div></div>` + dataTable(['Week of', 'Completed'], rows.map(r => [r.label, r.value]));
}
function barChart(rows) {                    // rows: [{region, pct, seen, total}]
  return `<div class="bars">${rows.map(r => `<div class="bar-row" ${tip(`${r.region}: ${r.seen} of ${r.total} visited (${r.pct}%)`)}>
  <span class="bar-name">${esc(r.region)}</span><span class="bar-track"><span class="bar" style="width:${r.pct}%"></span></span><span class="bar-val">${r.pct}%</span></div>`).join('')}</div>`
  + dataTable([cfg('region'), 'Visited', 'Total', '%'], rows.map(r => [r.region, r.seen, r.total, r.pct]));
}
const STATUS_ICON = { 'Working': '✓', 'Minor issues': '!', 'Needs repair': '▲', 'Inactive': '✕', 'Completed': '✓', 'Planned': '○', 'Overdue': '!', 'Cancelled': '–', 'Low': '!', 'OK': '✓', 'Late': '!', 'Missing': '✕', 'On time': '✓', 'Pending': '○' };
const STATUS_TONE = { 'Working': 'good', 'Minor issues': 'warn', 'Needs repair': 'serious', 'Inactive': 'crit', 'Completed': 'good', 'Planned': 'info', 'Overdue': 'crit', 'Cancelled': 'mute', 'Low': 'crit', 'OK': 'good', 'Late': 'warn', 'Missing': 'crit', 'On time': 'good', 'Pending': 'mute' };
const pill = s => `<span class="pill"><i class="${STATUS_TONE[s] || 'mute'}">${STATUS_ICON[s] || '•'}</i>${esc(s)}</span>`;
function splitBar(rows) {                    // rows: [{label, value}]
  const total = rows.reduce((a, r) => a + r.value, 0) || 1;
  return `<div class="split">${rows.filter(r => r.value).map(r => `<span class="${STATUS_TONE[r.label]}" style="flex:${r.value}" ${tip(`${r.label}: ${r.value} (${pct(r.value, total)}%)`)}>${r.value / total > .09 ? pct(r.value, total) + '%' : ''}</span>`).join('')}</div>
  <div class="legend">${rows.map(r => pill(r.label)).join('')}</div>` + dataTable(['Status', 'Count'], rows.map(r => [r.label, r.value]));
}
