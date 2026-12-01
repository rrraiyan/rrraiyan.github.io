(() => {
'use strict';
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const NS = 'http://www.w3.org/2000/svg';
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const D = window.DATA;
const MON = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

function el(tag, attrs = {}, parent) {
  const e = document.createElementNS(NS, tag);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  if (parent) parent.appendChild(e);
  return e;
}
const mlabel = s => MON[+s.slice(5, 7) - 1] + ' ' + s.slice(0, 4);
const fmtK = n => n >= 1e6 ? (n / 1e6).toFixed(n % 1e6 ? 1 : 0).replace('.0', '') + 'M' : n >= 1e3 ? Math.round(n / 1e3) + 'k' : String(Math.round(n));
const fmtM = n => '$' + Math.round(n / 1e6) + 'M';
function nice(v) {
  const p = 10 ** Math.floor(Math.log10(v)), r = v / p;
  return [1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].find(s => s >= r) * p;
}
function tween(ms, fn, done) {
  if (reduce) { fn(1); done && done(); return; }
  const t0 = performance.now();
  requestAnimationFrame(function f(t) {
    const k = Math.min(1, (t - t0) / ms), e = 1 - Math.pow(1 - k, 3);
    fn(e);
    k < 1 ? requestAnimationFrame(f) : done && done();
  });
}
const sleep = ms => new Promise(r => setTimeout(r, reduce ? 0 : ms));
function once(node, fn, threshold = 0.4) {
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { io.disconnect(); fn(); }
  }), { threshold });
  io.observe(node);
}
function drawIn(path, ms, delay = 0) {
  if (reduce) return;
  const L = path.getTotalLength();
  path.style.strokeDasharray = L;
  path.style.strokeDashoffset = L;
  path.animate([{ strokeDashoffset: L }, { strokeDashoffset: 0 }],
    { duration: ms, delay, easing: 'cubic-bezier(.45,.05,.25,1)', fill: 'forwards' });
}

/* ================= Time-series chart (phones) ================= */
function timeChart(box, opt) {
  const { hist, fc, animate, onHover } = opt;
  box.innerHTML = '';
  const W = box.clientWidth, H = box.clientHeight;
  if (!W) return;
  const narrow = W < 520;
  const m = { l: narrow ? 38 : 46, r: 10, t: 22, b: 26 };
  const pts = hist.map(d => ({ d: d[0], v: d[1] }))
    .concat(fc.map(d => ({ d: d[0], v: d[1], lo: d[2], hi: d[3], f: true })));
  const n = pts.length, hn = hist.length;
  const raw = Math.max(...pts.map(p => p.hi || p.v));
  const stepPow = 10 ** Math.floor(Math.log10(raw / 4));
  const tick = [1, 2, 2.5, 5, 10].find(s => s * stepPow * 4 >= raw / 1.25 && s * stepPow >= raw / 5) * stepPow;
  const nt = Math.ceil(raw / tick), ymax = nt * tick;
  const x = i => m.l + i / (n - 1) * (W - m.l - m.r);
  const y = v => H - m.b - v / ymax * (H - m.t - m.b);
  const svg = el('svg', { class: 'c', viewBox: `0 0 ${W} ${H}`, 'aria-hidden': 'true' }, box);

  const g = el('g', { class: 'grid' }, svg), ax = el('g', { class: 'ax' }, svg);
  for (let k = 0; k <= nt; k++) {
    const v = tick * k, yy = y(v);
    el('line', { x1: m.l, x2: W - m.r, y1: yy, y2: yy }, g);
    el('text', { x: m.l - 8, y: yy + 4, 'text-anchor': 'end' }, ax).textContent = fmtK(v);
  }
  let last = -1e9;
  pts.forEach((p, i) => {
    if (!p.d.endsWith('-01')) return;
    const xx = x(i);
    if (xx - last < (narrow ? 44 : 56) || xx > W - 16) return;
    last = xx;
    el('text', { x: xx, y: H - 6, 'text-anchor': 'middle' }, ax).textContent = p.d.slice(0, 4);
  });

  // forecast divider
  const xf = (x(hn - 1) + x(hn)) / 2;
  el('line', { x1: xf, x2: xf, y1: m.t - 10, y2: H - m.b, style: 'stroke:var(--muted);stroke-dasharray:3 4' }, svg);
  const roomRight = W - m.r - xf > 72;
  el('text', { x: roomRight ? xf + 6 : xf - 6, y: m.t - 8, class: 'ax', 'text-anchor': roomRight ? 'start' : 'end' }, svg)
    .textContent = roomRight ? 'forecast →' : 'forecast ↘';

  // band
  let bd = `M${x(hn - 1)},${y(pts[hn - 1].v)}`;
  for (let i = hn; i < n; i++) bd += `L${x(i)},${y(pts[i].hi)}`;
  for (let i = n - 1; i >= hn; i--) bd += `L${x(i)},${y(pts[i].lo)}`;
  const band = el('path', { d: bd + 'Z', style: 'fill:var(--c-acc);opacity:.16' }, svg);

  const line = (a, b) => pts.slice(a, b).map((p, j) => (j ? 'L' : 'M') + x(a + j).toFixed(1) + ',' + y(p.v).toFixed(1)).join('');
  const ph = el('path', { d: line(0, hn), style: 'fill:none;stroke:var(--ink);stroke-width:2;stroke-linejoin:round' }, svg);
  const pf = el('path', { 'data-role': 'forecast', d: line(hn - 1, n), style: 'fill:none;stroke:var(--c-acc);stroke-width:2.2;stroke-linejoin:round' }, svg);

  if (opt.pulse) {
    const lp = pts[n - 1];
    el('circle', { cx: x(n - 1), cy: y(lp.v), r: 5, class: 'pulse', style: 'fill:var(--c-acc)' }, svg);
    el('circle', { cx: x(n - 1), cy: y(lp.v), r: 4, style: 'fill:var(--c-acc);stroke:var(--ground);stroke-width:2' }, svg);
  }
  if (animate) {
    // whole draw-in finishes inside about 1s, so a jump to #phones shows the end state almost at once
    drawIn(ph, 650);
    drawIn(pf, 350, 600);
    if (!reduce) band.animate([{ opacity: 0 }, { opacity: .16 }], { duration: 350, delay: 650, fill: 'backwards' });
  }

  // hover layer
  const cross = el('line', { y1: m.t, y2: H - m.b, style: 'stroke:var(--ink);stroke-width:1;opacity:0' }, svg);
  const dot = el('circle', { r: 5, style: 'fill:var(--ink);stroke:var(--card);stroke-width:2;opacity:0' }, svg);
  const tip = document.createElement('div');
  tip.className = 'tip';
  box.appendChild(tip);
  const hit = el('rect', { x: m.l, y: 0, width: W - m.l - m.r, height: H, style: 'fill:transparent;cursor:crosshair' }, svg);
  function show(i) {
    const p = pts[i], xx = x(i), yy = y(p.v);
    cross.setAttribute('x1', xx); cross.setAttribute('x2', xx);
    dot.setAttribute('cx', xx); dot.setAttribute('cy', yy);
    dot.style.fill = p.f ? 'var(--c-acc)' : 'var(--ink)';
    cross.style.opacity = .35; dot.style.opacity = 1; tip.style.opacity = 1;
    tip.innerHTML = p.f
      ? `${mlabel(p.d)} · forecast <b>${fmtK(p.v)}</b><br><span style="opacity:.75">band ${fmtK(p.lo)} to ${fmtK(p.hi)}</span>`
      : `${mlabel(p.d)} · <b>${fmtK(p.v)}</b> units`;
    tip.style.left = Math.max(70, Math.min(W - 70, xx)) + 'px';
    tip.style.top = Math.max(yy, 52) + 'px';
    onHover && onHover(p);
  }
  function hide() { cross.style.opacity = 0; dot.style.opacity = 0; tip.style.opacity = 0; onHover && onHover(null); }
  hit.addEventListener('pointermove', e => {
    const r = svg.getBoundingClientRect();
    const i = Math.round((e.clientX - r.left - m.l) / (W - m.l - m.r) * (n - 1));
    show(Math.max(0, Math.min(n - 1, i)));
  });
  hit.addEventListener('pointerleave', hide);
}

/* ---- phones ---- */
let brand = 'Apple';
const phoneBox = $('#phoneChart'), phoneRead = $('#phoneReadout');
function phoneSummary() {
  const h = D.phones.hist[brand], f = D.phones.fc[brand];
  const next = f.reduce((s, d) => s + d[1], 0);
  const prev = h.slice(-12).reduce((s, d) => s + d[1], 0);
  const ch = (next / prev - 1) * 100;
  const peak = f.reduce((a, d) => d[1] > a[1] ? d : a);
  const chs = Math.abs(ch) < 1 ? `${ch >= 0 ? '+' : '−'}${Math.abs(ch).toFixed(1)}%` : `${ch >= 0 ? '+' : '−'}${Math.abs(ch).toFixed(0)}%`;
  phoneRead.innerHTML = `<strong>${fmtK(next)} ${brand} phones in 12 months</strong>`
    + `Forecast for Dec 2025 to Nov 2026 · ${chs} vs the year before · peak: ${mlabel(peak[0])}`;
}
function drawPhones(animate) {
  const start = D.phones.hist[brand].findIndex(d => d[0] === '2022-01');
  timeChart(phoneBox, { hist: D.phones.hist[brand].slice(start), fc: D.phones.fc[brand], animate });
  phoneSummary();
}
$$('#phoneTabs button').forEach(b => b.addEventListener('click', () => {
  $$('#phoneTabs button').forEach(x => x.setAttribute('aria-selected', x === b));
  brand = b.dataset.b;
  drawPhones(true);
}));

/* ================= 01 Valuation: Model map ================= */
const MODEL = {
  cols: ['Drivers', 'Operating build', 'Statements (per unit and combined)', 'Valuation', 'Decision metrics', 'Stress and controls'],
  nodes: [
    { id: 'sched', col: 0, label: 'Course schedule', desc: 'Sets which courses run and how often across the five years.' },
    { id: 'pricing', col: 0, label: 'Market-benchmarked pricing', desc: 'Prices each course against what the market charges for similar training.' },
    { id: 'seats', col: 0, label: 'Seats and batches', desc: 'How many students fit in a batch and how many batches run.' },
    { id: 'capex', col: 0, label: 'Equipment (capex)', desc: 'The upfront equipment each unit needs before it opens.' },
    { id: 'studio', col: 0, label: 'Studio bookings', desc: 'Hire shifts, podcast and reel editing, staffing and equipment.' },
    { id: 'running', col: 0, label: 'Running costs', desc: 'The day-to-day costs of operating the centre and the studio.' },
    { id: 'rent', col: 0, label: 'Rent and staff', desc: 'Space and people, the largest fixed costs.' },
    { id: 'unit', col: 1, label: 'Per-batch unit economics', desc: 'What a single batch earns and costs, the building block of the model.' },
    { id: 'revenue', col: 1, label: 'Revenue by unit', desc: 'Batch economics scaled up into revenue for the centre and the studio.' },
    { id: 'cost', col: 1, label: 'Cost build', desc: "Running costs, rent and staff gathered into each unit's cost base." },
    { id: 'dep', col: 1, label: 'Depreciation', desc: 'Spreads the equipment cost over its useful life.' },
    { id: 'is', col: 2, label: 'Income statement', desc: 'Profit for each unit and for both combined, year by year.' },
    { id: 'bs', col: 2, label: 'Balance sheet', desc: 'Assets, liabilities and equity for each year.' },
    { id: 'cf', col: 2, label: 'Cash flow statement', desc: 'The cash each unit generates or uses, which the valuation runs on.' },
    { id: 'tax', col: 2, label: 'Tax with loss carry-forward', desc: 'Lets early losses reduce tax in later profitable years.' },
    { id: 'wacc', col: 3, label: 'Discount rate', desc: '20%, set by management' },
    { id: 'dcf', col: 3, label: 'Discounted cash flow', desc: "Discounts each year's cash flow to what it is worth today." },
    { id: 'npv', col: 4, label: 'NPV', desc: 'The value the investment adds today after paying for its capital.' },
    { id: 'irr', col: 4, label: 'IRR and MIRR', desc: "The project's rate of return, measured two ways." },
    { id: 'payback', col: 4, label: 'Payback and discounted payback', desc: 'How long until the investment is earned back, before and after discounting.' },
    { id: 'pi', col: 4, label: 'Profitability index', desc: 'How much present value each unit of investment returns.' },
    { id: 'breakeven', col: 4, label: 'Break-even', desc: 'The level of sales at which revenue covers costs.' },
    { id: 'runway', col: 4, label: 'Cash runway', desc: 'Cash needed for launch plus 18 months of running costs' },
    { id: 'sens', col: 5, label: 'Sensitivity grids', desc: 'Two-way grids that show which inputs move the answer most.' },
    { id: 'scen', col: 5, label: 'Scenarios', desc: 'Alternative cases run through the whole model.' },
    { id: 'stress', col: 5, label: 'Internal-revenue stress case', desc: "Removes revenue from the company's own internal use to test the plan without it." },
    { id: 'checks', col: 5, label: 'Integrity checks', desc: 'Confirm the statements tie and the balance sheet balances.' }
  ],
  links: [
    ['sched', 'unit'], ['pricing', 'unit'], ['seats', 'unit'], ['unit', 'revenue'], ['studio', 'revenue'], ['studio', 'cost'], ['running', 'cost'], ['rent', 'cost'], ['capex', 'dep'], ['capex', 'cf'],
    ['revenue', 'is'], ['cost', 'is'], ['dep', 'is'], ['is', 'tax'], ['tax', 'cf'], ['is', 'cf'], ['is', 'bs'], ['cf', 'bs'],
    ['cf', 'dcf'], ['wacc', 'dcf'], ['dcf', 'npv'], ['dcf', 'irr'], ['dcf', 'payback'], ['dcf', 'pi'], ['revenue', 'breakeven'], ['cost', 'breakeven'], ['cf', 'runway'],
    ['npv', 'sens'], ['npv', 'scen'], ['revenue', 'stress'], ['stress', 'npv'], ['bs', 'checks'], ['cf', 'checks']
  ],
  path: ['seats', 'unit', 'revenue', 'is', 'cf', 'dcf', 'npv'],
  narr: ['Start with one batch of students.', 'Price the seats and work out what that batch earns and costs.', 'Scale the batches up into a year of revenue.',
    'Turn revenue and costs into profit.', 'Turn profit into cash.', "Discount each year's cash back to today.", 'Add it up into the number the decision rests on.']
};
const MAP_DEFAULT = 'Hover or tab to any part of the model to see what it does and what it connects to.';
const MAP_TAP = 'Tap any part of the model to see what it does and what it connects to.';
const mapDefault = () => matchMedia('(max-width: 759px)').matches ? MAP_TAP : MAP_DEFAULT;
const mapBox = $('#modelMap'), mapRead = $('#mapReadout'), mapBtn = $('#mapPlay');
const NODE = {}, UP = {}, DOWN = {}, NODE_EL = {};
MODEL.nodes.forEach(n => { NODE[n.id] = n; UP[n.id] = []; DOWN[n.id] = []; });
MODEL.links.forEach(([a, b]) => { DOWN[a].push(b); UP[b].push(a); });
function reach(id, adj) {
  const seen = new Set(), q = [id];
  while (q.length) adj[q.pop()].forEach(y => { if (!seen.has(y)) { seen.add(y); q.push(y); } });
  return seen;
}
const mapCompact = () => matchMedia('(max-width: 759px), (pointer: coarse)').matches;
let mapSvg, mapLinks = [], mapSel = null, mapTok = 0;

function buildModelMap() {
  mapBox.innerHTML = '';
  mapSvg = el('svg', { class: 'map-links', 'aria-hidden': 'true' }, mapBox);
  const cols = document.createElement('div');
  cols.className = 'map-cols';
  mapBox.appendChild(cols);
  MODEL.cols.forEach((title, c) => {
    const col = document.createElement('div'), h = document.createElement('p'), list = document.createElement('div');
    col.className = 'map-col'; col.setAttribute('role', 'group'); col.setAttribute('aria-labelledby', 'mapCol' + c);
    h.className = 'map-ct'; h.id = 'mapCol' + c; h.textContent = title;
    list.className = 'map-nodes';
    MODEL.nodes.filter(n => n.col === c).forEach(n => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'node'; b.dataset.node = n.id; b.textContent = n.label;
      list.appendChild(b); NODE_EL[n.id] = b;
    });
    col.append(h, list); cols.appendChild(col);
  });
  // at rest only forward links between adjacent columns show; the rest ('far') appear inside a highlighted chain
  mapLinks = MODEL.links.map(([a, b]) => ({ a, b, p: el('path', { class: NODE[b].col - NODE[a].col === 1 ? 'link' : 'link far', 'data-from': a, 'data-to': b }, mapSvg) }));
  mapLayout();
}
function mapLayout() {
  document.documentElement.style.setProperty('--navh', $('#nav').offsetHeight + 'px');
  if (!mapSel && !mapBox.classList.contains('playing') && (mapRead.textContent === MAP_DEFAULT || mapRead.textContent === MAP_TAP)) mapRead.textContent = mapDefault();
  const box = mapBox.getBoundingClientRect();
  if (!box.width || !mapSvg.getBoundingClientRect().width) return; // stacked layout: no links
  mapSvg.setAttribute('viewBox', `0 0 ${box.width} ${box.height}`);
  mapLinks.forEach(({ a, b, p }) => {
    const A = NODE_EL[a].getBoundingClientRect(), B = NODE_EL[b].getBoundingClientRect(), ca = NODE[a].col, cb = NODE[b].col;
    let sx, tx, ds, dt;
    if (cb > ca) { sx = A.right; tx = B.left; ds = 1; dt = -1; }          // forward: right edge to left edge
    else if (cb === ca) { sx = A.right; tx = B.right; ds = 1; dt = 1; }   // same column: bracket in the gutter
    else { sx = A.left; tx = B.right; ds = -1; dt = 1; }                  // back-link
    sx -= box.left; tx -= box.left;
    const sy = A.top + A.height / 2 - box.top, ty = B.top + B.height / 2 - box.top;
    const k = cb === ca ? 22 : Math.max(26, Math.abs(tx - sx) * 0.5);
    p.setAttribute('d', `M${sx},${sy}C${sx + ds * k},${sy} ${tx + dt * k},${ty} ${tx},${ty}`);
  });
}
function mapClear() {
  mapBox.classList.remove('playing');
  $$('#modelMap .node').forEach(n => n.classList.remove('sel', 'rel', 'dim', 'lit'));
  mapLinks.forEach(l => l.p.classList.remove('hl', 'dim', 'lit'));
}
function mapFocus(id) {
  mapTok++; mapClear(); mapSel = id || null;
  if (!id) { mapRead.textContent = mapDefault(); return; }
  const up = reach(id, UP), down = reach(id, DOWN);
  up.add(id); down.add(id);
  Object.keys(NODE_EL).forEach(k => {
    const on = up.has(k) || down.has(k);
    NODE_EL[k].classList.add(k === id ? 'sel' : on ? 'rel' : 'dim');
  });
  mapLinks.forEach(l => l.p.classList.add(up.has(l.b) || down.has(l.a) ? 'hl' : 'dim'));
  mapRead.textContent = NODE[id].label + ': ' + NODE[id].desc;
}
async function mapPlay() {
  const tok = ++mapTok, P = MODEL.path;
  mapClear(); mapSel = null;
  mapBox.classList.add('playing');
  const light = i => {
    NODE_EL[P[i]].classList.add('lit');
    if (i) mapLinks.filter(l => l.a === P[i - 1] && l.b === P[i]).forEach(l => l.p.classList.add('lit'));
    mapRead.textContent = `Step ${i + 1} of ${P.length} · ${NODE[P[i]].label}: ${MODEL.narr[i]}`;
  };
  if (reduce) { P.forEach((_, i) => light(i)); return; }
  for (let i = 0; i < P.length; i++) {
    if (tok !== mapTok) return;
    light(i);
    await sleep(900);
  }
}
const nodeOf = t => t.closest && t.closest('[data-node]');
mapBox.addEventListener('mouseover', e => { const n = nodeOf(e.target); if (n && !mapCompact() && mapSel !== n.dataset.node) mapFocus(n.dataset.node); });
mapBox.addEventListener('focusin', e => { const n = nodeOf(e.target); if (n && !mapCompact() && mapSel !== n.dataset.node) mapFocus(n.dataset.node); });
mapBox.addEventListener('mouseleave', () => { if (mapSel && !mapCompact()) mapFocus(null); });
mapBox.addEventListener('focusout', e => { if (mapSel && !mapCompact() && !mapBox.contains(e.relatedTarget)) mapFocus(null); });
mapBox.addEventListener('click', e => {
  if (!mapCompact()) return;
  const n = nodeOf(e.target);
  mapFocus(n && n.dataset.node !== mapSel ? n.dataset.node : null);
});
mapBtn.addEventListener('click', mapPlay);
buildModelMap();
mapRead.textContent = mapDefault();
document.documentElement.style.setProperty('--navh', $('#nav').offsetHeight + 'px');
new ResizeObserver(mapLayout).observe(mapBox);
if (document.fonts) document.fonts.ready.then(mapLayout);

/* ================= Adobe: Prophet vs N-HiTS ================= */
const A = D.adobe, adobeBox = $('#adobeChart'), slider = $('#adobeSlider'), adobeRead = $('#adobeReadout');
let adobeSel = 0, adobeSet = null, adobeTouched = false;
function adobeText(i) {
  const h = A.horizons[i], nh = A.nhits[i], pr = A.prophet[i];
  const win = nh < pr ? 'N-HiTS' : 'Prophet', lo = Math.min(nh, pr), hi = Math.max(nh, pr);
  const pct = Math.round((hi - lo) / hi * 100);
  const head = pct < 5 ? `${h} days ahead: nearly a tie` : `${h} days ahead: ${win} wins`;
  adobeRead.innerHTML = `<strong>${head}</strong>N-HiTS $${nh.toFixed(2)} vs Prophet $${pr.toFixed(2)} · ${win} is ${pct}% more accurate`;
}
function drawAdobe(animate) {
  adobeBox.innerHTML = '';
  const W = adobeBox.clientWidth, H = adobeBox.clientHeight;
  if (!W) return;
  const narrow = W < 520, n = 6;
  const m = { l: 40, r: narrow ? 70 : 108, t: 26, b: 28 };
  const ymax = 60;
  const x = i => m.l + (i + .5) / n * (W - m.l - m.r), step = (W - m.l - m.r) / n;
  const y = v => H - m.b - v / ymax * (H - m.t - m.b);
  const svg = el('svg', { class: 'c', viewBox: `0 0 ${W} ${H}`, role: 'img',
    'aria-label': 'Line chart of forecast error by horizon. N-HiTS has lower error up to 60 days; Prophet has lower error from 90 to 250 days.' }, adobeBox);
  const g = el('g', { class: 'grid' }, svg), ax = el('g', { class: 'ax' }, svg);
  const hl = el('rect', { y: m.t - 8, height: H - m.t - m.b + 8, width: step * .78, rx: 8, style: 'fill:var(--main-tint);transition:x .45s cubic-bezier(.2,.7,.2,1)' }, svg);
  for (let v = 0; v <= ymax; v += 15) {
    el('line', { x1: m.l, x2: W - m.r + 8, y1: y(v), y2: y(v) }, g);
    el('text', { x: m.l - 8, y: y(v) + 4, 'text-anchor': 'end' }, ax).textContent = '$' + v;
  }
  A.horizons.forEach((h, i) => { el('text', { x: x(i), y: H - 6, 'text-anchor': 'middle' }, ax).textContent = h + 'd'; });
  // crossover marker between 60d and 90d
  const xc = (x(2) + x(3)) / 2;
  el('line', { x1: xc, x2: xc, y1: m.t - 6, y2: H - m.b, style: 'stroke:var(--c-ref);stroke-width:1.5;stroke-dasharray:2 4' }, svg);
  el('text', { x: xc, y: m.t - 12, 'text-anchor': 'middle', class: 'lbl m' }, svg).textContent = 'winner flips';

  const series = [
    ['naive', narrow ? 'Naive' : 'Naive baseline', 'var(--c-ref)', '5 5'],
    ['prophet', 'Prophet', 'var(--c-acc)', ''],
    ['nhits', 'N-HiTS', 'var(--c-main)', ''],
  ];
  const dots = {};
  series.forEach(([k, name, col, dash], si) => {
    const d = A[k].map((v, i) => (i ? 'L' : 'M') + x(i) + ',' + y(v)).join('');
    const p = el('path', { d, style: `fill:none;stroke:${col};stroke-width:2;stroke-dasharray:${dash || 'none'}` }, svg);
    if (animate && !dash) drawIn(p, 700, si * 100);
    dots[k] = A[k].map((v, i) => el('circle', { cx: x(i), cy: y(v), r: 4,
      style: `fill:${col};stroke:var(--card);stroke-width:2;transition:r .3s` }, svg));
    el('text', { x: x(n - 1) + 12, y: y(A[k][n - 1]) + 4, class: 'lbl' + (dash ? ' m' : '') }, svg).textContent = name;
  });
  // click targets per column
  A.horizons.forEach((h, i) => {
    const r = el('rect', { x: x(i) - step / 2, y: 0, width: step, height: H, style: 'fill:transparent;cursor:pointer' }, svg);
    r.addEventListener('click', () => { adobeTouched = true; selAdobe(i); });
  });
  adobeSet = i => {
    hl.setAttribute('x', x(i) - step * .39);
    ['prophet', 'nhits', 'naive'].forEach(k => dots[k].forEach((c, j) => c.setAttribute('r', j === i ? (k === 'naive' ? 4.5 : 6.5) : 4)));
  };
  adobeSet(adobeSel);
}
function selAdobe(i, quiet) { adobeSel = i; slider.value = i; adobeSet && adobeSet(i); if (!quiet) adobeText(i); }
slider.addEventListener('input', () => { adobeTouched = true; selAdobe(+slider.value); });
adobeText(0);
async function adobeSweep() {
  for (let i = 1; i <= 5 && !adobeTouched; i++) { await sleep(900); if (!adobeTouched) selAdobe(i, true); }
  await sleep(900);
  if (!adobeTouched) selAdobe(0);
}

/* ================= Avatar post-mortem ================= */
const AV = D.avatar, avBox = $('#avChart');
const AVS = AV.scenarios.find(sc => sc.theaters === 3800);   // the size the film opened at
// k scales every value from 0 to 1: buildAv(1) is the end state, buildAv(k < 1) a frame of the grow-in
function buildAv(k = 1) {
  avBox.innerHTML = '';
  const W = avBox.clientWidth, H = avBox.clientHeight;
  if (!W) return;
  const narrow = W < 520;
  const m = { l: 46, r: 8, t: 58, b: 46 }, ymax = 200e6;
  const bw = (W - m.l - m.r) / 4, w = bw * (narrow ? .62 : .5);
  const cx = i => m.l + bw * (i + .5);
  const y = v => H - m.b - v / ymax * (H - m.t - m.b);
  const svg = el('svg', { class: 'c', viewBox: `0 0 ${W} ${H}`, role: 'img',
    'aria-label': 'Bar chart of first-week U.S. gross. Raw model $103M, correction +$79M, my forecast $182M, actual $153.8M. The raw model was 33% under the actual and the forecast 18% over.' }, avBox);
  const g = el('g', { class: 'grid' }, svg), ax = el('g', { class: 'ax' }, svg);
  for (let v = 0; v <= ymax; v += 50e6) {
    el('line', { x1: m.l, x2: W - m.r, y1: y(v), y2: y(v) }, g);
    el('text', { x: m.l - 8, y: y(v) + 4, 'text-anchor': 'end' }, ax).textContent = v ? fmtM(v) : '0';
  }
  const base = AVS.base * k, fin = AVS.final * k, act = AV.actual * k;
  const pct = v => { const d = Math.round((v / AV.actual - 1) * 100); return (d < 0 ? '−' : '+') + Math.abs(d) + '%'; };
  const bar = (i, a, b, attrs) => el('rect', Object.assign({ 'data-bar': i, x: cx(i) - w / 2, width: w, rx: 3,
    y: y(Math.max(a, b)), height: Math.max(0, Math.abs(y(a) - y(b))) }, attrs), svg);
  bar(0, 0, base, { style: 'fill:var(--c-main)' });
  bar(1, base, fin, { style: 'fill:none;stroke:var(--ink-2);stroke-width:1.5;stroke-dasharray:4 3' });   // floating outline: the correction
  bar(2, 0, fin, { style: 'fill:var(--c-acc)' });                                                       // the result
  bar(3, 0, act, { style: 'fill:var(--ink)' });
  [[0, base, 1], [1, fin, 2]].forEach(([a, v, b]) => el('line', { x1: cx(a) + w / 2, x2: cx(b) - w / 2, y1: y(v), y2: y(v), style: 'stroke:var(--muted);stroke-dasharray:3 3' }, svg));
  // dashed line at the actual
  el('line', { 'data-role': 'actual-line', x1: m.l, x2: W - m.r, y1: y(act), y2: y(act), style: 'stroke:var(--ink);stroke-width:1.5;stroke-dasharray:6 4' }, svg);
  // category labels, two lines so they fit a narrow column
  [['Raw', 'model'], ['Correction'], ['My', 'forecast'], ['Actual', 'first week']].forEach((ln, i) => {
    const t = el('text', { x: cx(i), 'text-anchor': 'middle', class: 'lbl m' }, svg);
    ln.forEach((word, j) => el('tspan', { x: cx(i), y: H - 26 + j * 15 }, t).textContent = word);
  });
  // value labels; the eye lands on the forecast and the actual (larger, bolder)
  const val = (i, top, text, big, delta) => {
    const t = el('text', { x: cx(i), y: y(top) - 8, 'text-anchor': 'middle', class: 'lbl' + (big ? ' big' : '') }, svg);
    t.textContent = text;
    if (delta) {
      const d = el('text', { x: cx(i), 'text-anchor': 'middle', class: 'lbl m dl' }, svg);
      const lines = [narrow ? delta.split(' ')[0] : delta];   // narrow: just the percent (the aria-label and note carry the rest)
      lines.forEach((l, j) => el('tspan', { x: cx(i), y: y(top) - (big ? 28 : 26) - (lines.length - 1 - j) * 14 }, d).textContent = l);
    }
  };
  val(0, base, fmtM(AVS.base), false, pct(AVS.base) + ' vs actual');
  val(1, fin, '+' + fmtM(AVS.final - AVS.base), false);
  val(2, fin, fmtM(AVS.final), true, pct(AVS.final) + ' vs actual');
  val(3, act, '$' + (AV.actual / 1e6).toFixed(1) + 'M', true);
}
// grow-in is an enhancement only: the end state is already drawn on load
function growAv() {
  if (reduce) return;
  tween(800, e => buildAv(e), () => buildAv(1));
}

/* ================= Tender pipeline ================= */
// Rests on its end state (100 dots fetched, 4 ranked in Digest: each dot is about 10 notices). The button replays the run.
const pipe = $('#pipe'), dotsBox = $('#pipeDots'), stages = $$('#pipe .stage'), pipeBtn = $('#pipeRun'), pipeNote = $('#pipeNote');
const PIPE_NOTE = pipeNote.textContent, FETCHED = 100, KEPT = 4;   // each dot is about 10 notices: 100 fetched, 4 kept
let piping = false;
function sbox(i) {
  const r = stages[i].getBoundingClientRect(), p = pipe.getBoundingClientRect();
  return { x: r.left - p.left, y: r.top - p.top, w: r.width, h: r.height };
}
// Fetch: the 100 dots in a tidy field; narrow stages get a finer grid
function fetchAt(b, j) {
  const narrow = b.w < 90, pitch = narrow ? 8 : 10, cols = Math.max(3, Math.floor((b.w - 16) / pitch));
  return [b.x + (b.w - cols * pitch) / 2 + (j % cols) * pitch, b.y + 12 + Math.floor(j / cols) * pitch, narrow ? .7 : 1];
}
// Filter, Score, Digest: the 4 kept dots as rows
const rowAt = (b, k) => [b.x + 12, b.y + 14 + k * 22];
const barW = (b, k, kind) => Math.max(14, (b.w - 12 - 16 - 10) * (kind === 'sc' ? [.95, .8, .62, .45] : [.9, .7, .85, .6])[k]);
function mk(cls, x, y, s = 1, o = 1) {
  const d = document.createElement('i');
  d.className = cls; d.style.transform = `translate(${x}px,${y}px) scale(${s})`; d.style.opacity = o; d._x = x; d._y = y;
  dotsBox.appendChild(d); return d;
}
function mkBar(kind, b, k, o = 1) {
  const [x, y] = rowAt(b, k), d = document.createElement('b');
  d.className = kind; d.style.width = barW(b, k, kind) + 'px'; d.style.transform = `translate(${x + 16}px,${y + 3}px)`; d.style.opacity = o;
  dotsBox.appendChild(d); return d;
}
function mv(d, x, y, o = {}) {
  const to = `translate(${x}px,${y}px) scale(${o.s ?? 1})`;
  const a = d.animate([{ transform: d.style.transform, opacity: d.style.opacity || 1 }, { transform: to, opacity: o.o ?? 1 }],
    { duration: reduce ? 1 : (o.dur || 750), delay: reduce ? 0 : (o.delay || 0), easing: 'cubic-bezier(.2,.7,.2,1)', fill: 'forwards' });
  d.style.transform = to; d.style.opacity = o.o ?? 1; d._x = x; d._y = y;
  return a.finished;
}
// End state, a funnel left to right: 100 muted dots (~1,000 notices), 4 kept (~40), the same 4 scored, 4 ranked in the digest
function pipeEndState() {
  dotsBox.innerHTML = '';
  stages.forEach((s, i) => s.classList.toggle('on', i === 3));
  const b0 = sbox(0), b1 = sbox(1), b2 = sbox(2), b3 = sbox(3);
  for (let j = 0; j < FETCHED; j++) { const [x, y, s] = fetchAt(b0, j); mk('', x, y, s); }
  for (let k = 0; k < KEPT; k++) {
    mk('m', ...rowAt(b1, k)); mk('m', ...rowAt(b2, k)); mkBar('sc', b2, k);
    mk('keep', ...rowAt(b3, k)); mkBar('ml', b3, k);
  }
  pipeNote.textContent = PIPE_NOTE;
}
async function runPipe() {
  if (piping) return;
  piping = true; pipeBtn.setAttribute('aria-disabled', 'true');
  dotsBox.innerHTML = ''; stages.forEach(s => s.classList.remove('on'));
  const b0 = sbox(0), b1 = sbox(1), b2 = sbox(2), b3 = sbox(3);
  const field = [];
  for (let j = 0; j < FETCHED; j++) { const [x, y, s] = fetchAt(b0, j); const d = mk('', x, y, 0); d._s = s; field.push(d); }
  stages[0].classList.add('on');
  pipeNote.textContent = 'Fetching about 1,000 new notices from several portals…';
  await Promise.all(field.map((d, j) => mv(d, d._x, d._y, { s: d._s, delay: j * 9, dur: 400 })));
  await sleep(400);
  stages[0].classList.remove('on'); stages[1].classList.add('on');
  pipeNote.textContent = 'Filtering by keywords, in English and Bangla…';
  const pick = new Set(); while (pick.size < KEPT) pick.add(Math.floor(Math.random() * FETCHED));
  const f1 = [...pick].map(j => mk('m', field[j]._x, field[j]._y));
  await Promise.all(f1.map((d, k) => mv(d, ...rowAt(b1, k), { delay: k * 120 })));
  pipeNote.textContent = 'About 1,000 → about 40 left.';
  await sleep(500);
  stages[1].classList.remove('on'); stages[2].classList.add('on');
  pipeNote.textContent = 'An AI model scores each remaining notice from 0 to 10 against the company\'s services.';
  const f2 = f1.map(d => mk('m', d._x, d._y));
  await Promise.all(f2.map((d, k) => mv(d, ...rowAt(b2, k), { delay: k * 120 })));
  const sc = [0, 1, 2, 3].map(k => mkBar('sc', b2, k, 0));
  await sleep(50); sc.forEach(d => { d.style.opacity = 1; });
  await sleep(700);
  stages[2].classList.remove('on'); stages[3].classList.add('on');
  const f3 = f2.map(d => mk('keep', d._x, d._y));
  await Promise.all(f3.map((d, k) => mv(d, ...rowAt(b3, k), { delay: k * 120 })));
  const ml = [0, 1, 2, 3].map(k => mkBar('ml', b3, k, 0));
  await sleep(50); ml.forEach(d => { d.style.opacity = 1; });
  pipeNote.textContent = PIPE_NOTE;
  pipeBtn.removeAttribute('aria-disabled'); piping = false;
}
pipeBtn.addEventListener('click', runPipe);

/* ================= TripMate agent replay ================= */
// Rests with every tool called and the reply shown. The button replays the run.
const agentBtn = $('#agentRun'), tools = $$('#agentTools li'), plan = $('#agentPlan'), agentNote = $('#agentNote');
const AGENT_NOTE = agentNote.textContent;
let agentRunning = false;
function agentEndState() {
  tools.forEach(l => { l.className = 'on done'; });
  plan.classList.toggle('on', true);
  agentNote.textContent = AGENT_NOTE;
}
async function runAgent() {
  if (agentRunning) return;
  agentRunning = true; agentBtn.setAttribute('aria-disabled', 'true');
  tools.forEach(l => { l.className = ''; });
  plan.classList.toggle('on', false);
  agentNote.textContent = 'Reading the request…';
  await sleep(600);
  agentNote.textContent = 'Calling tools…';
  for (let i = 0; i < tools.length; i++) {
    tools[i].className = 'on busy';
    await sleep(420);
    tools[i].className = 'on done';
  }
  agentNote.textContent = 'Writing the plan from the results.';
  await sleep(500);
  plan.classList.toggle('on', true);
  agentNote.textContent = AGENT_NOTE;
  agentBtn.removeAttribute('aria-disabled'); agentRunning = false;
}
agentBtn.addEventListener('click', runAgent);

/* ================= Video pipeline stepper ================= */
// Rests on step 1. Auto-advances once through, only while in view; any click stops it. Never under reduced motion.
const vSteps = $$('#vidSteps li'), vDetail = $('#vidDetail'), vList = $('#vidSteps');
let vCur = 0, vTimer = null, vStopped = false;
vSteps.forEach((li, i) => {
  const b = li.querySelector('button');
  b.dataset.n = i + 1;
  b.setAttribute('aria-label', `Step ${i + 1}: ${li.querySelector('b').textContent}`);
  b.addEventListener('click', () => { vStopped = true; clearInterval(vTimer); vDetail.setAttribute('aria-live', 'polite'); stepSet(i); });
});
function stepSet(i) {
  vCur = i;
  vSteps.forEach((li, j) => {
    li.classList.toggle('done', j < i); li.classList.toggle('cur', j === i);
    if (j === i) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current');
  });
  vList.style.setProperty('--prog', (i / (vSteps.length - 1) * 100) + '%');
  vDetail.innerHTML = `<b>${vSteps[i].querySelector('b').textContent}.</b>${vSteps[i].querySelector('p').textContent}`;
}
vDetail.setAttribute('aria-live', 'off');
stepSet(0);
function stepPlay() {
  if (reduce || vStopped || vTimer) return;
  vTimer = setInterval(() => {
    if (vCur >= vSteps.length - 1) { clearInterval(vTimer); vTimer = null; return; }
    stepSet(vCur + 1);
  }, 1700);
}
function stepPause() { clearInterval(vTimer); vTimer = null; }

/* ================= Research phases ================= */
const PH = [
  'Default is treated as a technical matter. The circulars talk about classification, overdue periods and provisioning: how long a loan has gone unpaid, and how much a bank must set aside for it.',
  'Rule after rule gives borrowers more room. We argue that this decade of forbearance normalized delayed loss recognition and weakened repayment discipline: problems were pushed forward instead of recognized.',
  'The language turns moral. With the Bank Company (Amendment) Act 2023, the focus shifts to the <q>willful defaulter</q>: a borrower who could pay but won\'t. The question is no longer only how late a loan is, but what the borrower intended. We recommend independent viability assessment and risk-based supervision instead.'
];
const phText = $('#phaseText'), phFill = $('#phaseFill');
function phSet(i) {
  $$('#phases button').forEach(b => b.setAttribute('aria-selected', +b.dataset.p === i));
  phFill.style.width = ((i + 1) / 3 * 100) + '%';
  phText.animate && !reduce && phText.animate([{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 400 });
  phText.innerHTML = PH[i];
}
$$('#phases button').forEach(b => b.addEventListener('click', () => phSet(+b.dataset.p)));
phSet(0);

/* ================= Internship report ================= */
const IR = { said: 42, did: 20, n: 44 };
const dotsBox44 = $('#dots44'), gapNum = $('#gapNum');
for (let i = 0; i < IR.n; i++) dotsBox44.appendChild(document.createElement('i'));
const dot44 = [...dotsBox44.children];
function irShow(k) {
  $$('#irGap .chip').forEach(c => c.setAttribute('aria-pressed', c.dataset.k === k));
  const v = IR[k];
  dot44.forEach((d, i) => { d.className = i < v ? 'on ' + k : ''; d.style.transitionDelay = reduce ? '0s' : (i * 12) + 'ms'; });
  gapNum.innerHTML = k === 'said'
    ? `<strong>${v} of ${IR.n}</strong> rated checking AI output essential`
    : `<strong>${v} of ${IR.n}</strong> had used AI output without reviewing it in the past month`;
}
$$('#irGap .chip').forEach(c => c.addEventListener('click', () => { irAuto = false; irShow(c.dataset.k); }));
irShow('said');
let irAuto = true;
once(dotsBox44, async () => { await sleep(1400); if (irAuto) irShow('did'); }, 0.6);

const DOM = [
  ['D1', 'Understanding how AI works and its limits', ['How AI produces outputs', 'What a tool can and cannot reliably do, including in Bangla', 'AI inside everyday software']],
  ['D2', 'Choosing which tasks to use AI for', ['Tasks AI can support', 'Whether to use AI at all', 'Dividing work between AI and people', 'Choosing and judging a tool', 'Setting up a simple automation or agent, and limiting what it may do without approval']],
  ['D3', 'Giving instructions and working with AI', ['Instructing AI using only permitted inputs', 'Refining results and knowing when to stop', "Keeping one's own reasoning and voice", 'Using AI in shared work with consent']],
  ['D4', 'Checking AI outputs for errors and bias', ['Checking against trusted sources', 'Judging fitness for purpose', 'Spotting biased or unfair content']],
  ['D5', 'Protecting data and privacy', ['Deciding what may be entered', 'Handling personal data lawfully, including transfer abroad', 'Using approved tools and recognizing unsafe services']],
  ['D6', 'Staying responsible for AI-assisted work', ['Taking full responsibility; never submitting unchecked work', 'Keeping decisions about people under human judgment', 'Matching checks to the stakes and escalating']],
  ['D7', 'Ethical, fair and lawful use', ['Following organizational AI rules and law, including approval', 'Respecting copyright and disclosing AI use', 'Recognizing and reporting misuse', 'Weighing the fairness of a particular use', "Describing AI's wider social and environmental effects"]],
  ['DX', 'Keeping skills current and helping colleagues', ["Keeping one's own competence current", 'Helping colleagues use AI well']],
];
const domList = $('#domains'), domDetail = $('#domDetail');
DOM.forEach((d, i) => {
  const li = document.createElement('li');
  li.innerHTML = `<button type="button" aria-pressed="false"><span>${d[0]}</span>${d[1]}<em>${d[2].length}</em></button>`;
  li.querySelector('button').addEventListener('click', () => domSel(i));
  domList.appendChild(li);
});
function domSel(i) {
  $$('#domains button').forEach((b, j) => b.setAttribute('aria-pressed', j === i));
  domDetail.innerHTML = `<b>${DOM[i][0]} · ${DOM[i][1]}</b><ul>${DOM[i][2].map(c => `<li>${c}</li>`).join('')}</ul>`;
}
domSel(3);
$$('#irTabs button').forEach(b => b.addEventListener('click', () => {
  $$('#irTabs button').forEach(x => x.setAttribute('aria-selected', x === b));
  $('#irGap').hidden = b.dataset.v !== 'gap';
  $('#irFw').hidden = b.dataset.v !== 'fw';
}));

/* ================= Methods matrix ================= */
const MATRIX = {
  cols: [
    { name: 'Survey', line: 'Structured surveys of bankers, traders and other practitioners.' },
    { name: 'Interviews', line: 'Interviews with practitioners to test what the desk research found.' },
    { name: 'Secondary data', line: 'Bank asset-quality data, regulatory reports and macroeconomic data.' },
    { name: 'Statistical analysis', line: 'Correlation, regression and a quasi difference-in-differences comparison.' },
    { name: 'Thematic analysis', line: 'Coding survey and interview answers into recurring themes.' },
    { name: 'Scenario analysis', line: 'Best and worst cases projected forward.' }
  ],
  rows: [
    { name: 'Trade finance operations', summary: 'Where letter-of-credit processing breaks down, from documents and fraud to compliance, currency and technology, and what would fix it.', cells: ['Survey', 'Interviews', 'Secondary data', 'Thematic analysis'] },
    { name: 'Credit risk and bank governance', summary: 'Why bad loans pile up unevenly across banks: shocks explain the timing, governance explains who is hit.', cells: ['Survey', 'Secondary data', 'Statistical analysis'] },
    { name: 'Trade policy after LDC graduation', summary: 'What losing least-developed-country trade preferences means for exports, bank liquidity and credit, with best and worst cases.', cells: ['Secondary data', 'Scenario analysis'] },
    { name: 'Trade-based money laundering risk', summary: 'How over- and under-invoicing and phantom shipments move money, and what regulators and banks can do.', cells: ['Survey', 'Interviews', 'Secondary data', 'Thematic analysis'] }
  ]
};
function h(tag, attrs, parent) {
  const e = document.createElement(tag);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  if (parent) parent.appendChild(e);
  return e;
}
function buildMatrix() {
  const box = $('#mx'), read = $('#mxRead');
  const DEF = 'Hover or tab to a research area or a method.';
  const cells = []; // [row][col]
  const tbl = h('table', { class: 'mx' }, box);
  const head = h('tr', {}, h('thead', {}, tbl));
  h('td', {}, head).innerHTML = '<span class="sr">Research area</span>';
  const ths = MATRIX.cols.map((c, ci) => {
    const th = h('th', { scope: 'col' }, head);
    const b = h('button', { type: 'button', class: 'mx-col' }, th); b.textContent = c.name;
    b.addEventListener('mouseenter', () => showCol(ci)); b.addEventListener('focus', () => showCol(ci)); b.addEventListener('click', () => showCol(ci));
    return th;
  });
  const body = h('tbody', {}, tbl);
  const trs = MATRIX.rows.map((r, ri) => {
    const tr = h('tr', {}, body);
    const th = h('th', { scope: 'row' }, tr);
    const b = h('button', { type: 'button', class: 'mx-row' }, th); b.textContent = r.name;
    b.addEventListener('mouseenter', () => showRow(ri)); b.addEventListener('focus', () => showRow(ri)); b.addEventListener('click', () => showRow(ri));
    cells[ri] = MATRIX.cols.map(c => {
      const on = r.cells.includes(c.name);
      const td = h('td', { class: on ? 'on' : '' }, tr);
      h('span', { class: 'sr' }, td).textContent = on ? 'Used' : 'Not used';
      return td;
    });
    return tr;
  });
  function clear() {
    trs.forEach(t => t.classList.remove('row-on'));
    ths.forEach(t => t.classList.remove('col-on'));
    cells.flat().forEach(c => c.classList.remove('col-on'));
  }
  function showRow(ri) { clear(); trs[ri].classList.add('row-on'); read.textContent = MATRIX.rows[ri].summary; }
  function showCol(ci) { clear(); ths[ci].classList.add('col-on'); cells.forEach(r => r[ci].classList.add('col-on')); read.textContent = MATRIX.cols[ci].line; }
  function reset() { clear(); read.textContent = DEF; }
  box.addEventListener('mouseleave', () => { if (!box.contains(document.activeElement) || !document.activeElement.matches(':focus-visible')) reset(); });
  box.addEventListener('focusout', e => { if (!box.contains(e.relatedTarget)) reset(); });
  reset();
}
buildMatrix();

/* ================= Gantt ================= */
const G = [
  { role: 'Intern, Public and Private Sector Partnerships', org: 'BuildNation Limited', orgDesc: 'a Dhaka training and consultancy company', s: '2026-08', e: '2026-11',
    scope: 'Partnerships, investment analysis and digital projects, reporting to the partnerships lead.',
    groups: [
      { label: 'Investment analysis', items: ['Built the five-year valuation of a new training centre and recording studio, valuing each unit separately and together, to help management decide on the investment.'] },
      { label: 'Partnerships and funding', items: ['Researched grant, partnership and tender opportunities across public, private and international organizations, presented a shortlist to senior management, and registered the company on national and international procurement platforms.'] },
      { label: 'Automation', items: ['Built an AI agent that screens those platforms every day and sends staff a ranked digest of relevant tenders.'] },
      { label: 'Digital products', items: ["Designed the company website's interface and directed its build with the external vendor on design and content. Mapped user journeys for a new learning platform and built the acceptance-testing tracker used to hold vendors to the agreed scope."] },
      { label: 'Programs', items: ['Helped plan and coordinate AI upskilling programs for corporate clients, and designed the e-brochures for the company\'s flagship programs, Rethinking Leadership in the Age of Disruption and the AI Proficiency Accelerator (AIPA).'] }],
    chips: ['Investment appraisal', 'Partnerships', 'Vendor management', 'Process automation', 'User acceptance testing'] },
  { role: 'AI Trainer', org: 'Talent Technologies and Solutions', s: '2026-05', e: '2026-08',
    scope: 'Quality assurance on training data for AI language systems.',
    groups: [{ label: '', items: ['Reviewed AI training data against strict quality guidelines, found and resolved discrepancies, and made consistent calls on ambiguous cases so the data was fit for model training.'] }],
    chips: ['Data quality assurance', 'AI training data', 'Attention to detail'] },
  { role: 'Research Assistant', org: 'Freelance financial and economic research', s: '2024-12', e: '2026-08',
    scope: 'Four papers on banking, credit risk, trade finance and trade policy, accepted or under review at peer-reviewed journals.',
    groups: [
      { label: 'Desk research', items: ['Analyzed bank asset-quality data, financial statements, regulatory reports and trade data with regression, difference-in-differences, cross-country comparison and scenarios.'] },
      { label: 'Primary research', items: ['Designed and ran surveys and interviews with bankers, traders and practitioners.'] },
      { label: 'Synthesis and writing', items: ['Synthesized the findings, wrote the policy recommendations, and took each paper to a peer-review-ready draft.'] }],
    chips: ['Financial analysis', 'Credit risk', 'Survey design', 'Mixed-methods research'] },
];
const gBox = $('#gantt'), gDet = $('#ganttDetail');
const mi = s => +s.slice(0, 4) * 12 + (+s.slice(5, 7) - 1);
const A0 = mi('2024-06'), A1 = mi('2026-12');
const pos = s => Math.max(0, (mi(s) - A0) / (A1 - A0) * 100);
const span = (s, e) => {
  const f = s => MON[+s.slice(5, 7) - 1] + ' ' + s.slice(0, 4);
  return f(s) + ' to ' + f(e);
};
function buildGantt() {
  let h = '<div class="g-axis"><span class="g-lab"></span><div class="g-track">';
  ['2024-07', '2025-01', '2025-07', '2026-01', '2026-07'].forEach(t => {
    h += `<span style="left:${pos(t)}%">${t.endsWith('01') ? t.slice(0, 4) : (t === '2024-07' ? 'Jul 2024' : 'Jul')}</span>`;
  });
  h += '</div></div>';
  G.forEach((r, i) => {
    const l = pos(r.s), w = pos(r.e) - l;
    h += `<button class="g-row" type="button" data-i="${i}" aria-controls="ganttDetail" aria-current="false">
      <span class="g-lab"><b>${r.role}</b><small>${r.org}</small></span>
      <span class="g-track"><span class="g-bar" style="left:${l}%;width:${w}%">${mi(r.s) < A0 ? '<em>← since 2022</em>' : ''}</span></span>
    </button>`;
  });
  gBox.innerHTML = h;
  $$('.g-row').forEach(b => b.addEventListener('click', () => gSel(+b.dataset.i)));
}
function gSel(i) {
  $$('.g-row').forEach(b => b.setAttribute('aria-current', +b.dataset.i === i ? 'true' : 'false'));
  const r = G[i];
  gDet.innerHTML = `<h3 class="gd-role">${r.role}</h3>
    <p class="gd-org"><b>${r.org}</b>${r.orgDesc ? ', ' + r.orgDesc : ''}</p>
    <p class="gd-when">${span(r.s, r.e)}</p>
    ${r.scope ? `<p class="gd-scope">${r.scope}</p>` : ''}
    <div class="gd-groups">${r.groups.map(g => `<div class="gd-g${g.label ? '' : ' plain'}">${g.label ? `<p class="gd-k">${g.label}</p>` : ''}<div>${g.items.map(t => `<p>${t}</p>`).join('')}</div></div>`).join('')}</div>
    ${r.chips.length ? `<p class="gd-k">Skills</p><ul class="chips">${r.chips.map(c => `<li>${c}</li>`).join('')}</ul>` : ''}`;
}
buildGantt(); gSel(0);
if (!reduce && gBox.getBoundingClientRect().top >= innerHeight) {
  gBox.classList.add('pre');   // bars rest full; they only grow in when the timeline starts below the fold
  once(gBox, () => gBox.classList.add('in'), 0.3);
}

/* ================= Count-up ================= */
$$('[data-count]').forEach(n => {
  const end = +n.dataset.count;
  if (reduce) return;
  // the real number stays in the HTML until the count-up starts on screen
  once(n, () => tween(1200, e => { n.textContent = Math.round(end * e).toLocaleString('en-US'); }), 0.6);
});

/* ================= Reveal, nav, progress ================= */
// Content is visible by default. Only elements below the fold at load get .pre (hidden)
// and fade in on scroll; anything in or above the viewport (incl. after a hash jump) stays visible.
const rio = new IntersectionObserver(es => es.forEach(e => {
  if (e.isIntersecting || e.boundingClientRect.top < 0) { e.target.classList.add('in'); rio.unobserve(e.target); }
}), { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
if (!reduce) $$('.rv').forEach(n => {
  if (n.getBoundingClientRect().top < innerHeight) return;
  n.classList.add('pre');
  rio.observe(n);
});

const nav = $('#nav'), bar = $('#progress');
const links = $$('.nav nav a');
function onScroll() {
  const s = scrollY, max = document.documentElement.scrollHeight - innerHeight;
  bar.style.width = (max > 0 ? s / max * 100 : 0) + '%';
  nav.classList.toggle('scrolled', s > 8);
}
addEventListener('scroll', onScroll, { passive: true }); onScroll();
const sio = new IntersectionObserver(es => es.forEach(e => {
  if (e.isIntersecting) links.forEach(a => {
    const on = a.getAttribute('href') === '#' + e.target.id;
    a.classList.toggle('on', on);
    if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
  });
}), { rootMargin: '-45% 0px -50% 0px' });
['finance', 'forecasting', 'agentic', 'research', 'experience', 'contact'].forEach(id => sio.observe(document.getElementById(id)));

// Menu panel under 1100px: same links, Escape or a link click closes it
const menuBtn = $('#menuBtn'), navLinks = $('#navLinks');
function menuSet(open, focusBtn) {
  navLinks.classList.toggle('open', open);
  menuBtn.setAttribute('aria-expanded', String(open));
  if (!open && focusBtn) menuBtn.focus();
}
menuBtn.addEventListener('click', () => menuSet(!navLinks.classList.contains('open')));
navLinks.addEventListener('click', e => { if (e.target.closest('a')) menuSet(false); });
addEventListener('keydown', e => { if (e.key === 'Escape' && navLinks.classList.contains('open')) menuSet(false, true); });
addEventListener('click', e => { if (navLinks.classList.contains('open') && !e.target.closest('#nav')) menuSet(false); });
matchMedia('(min-width:1100px)').addEventListener('change', e => { if (e.matches) menuSet(false); });

/* ================= Theme ================= */
$('#theme').addEventListener('click', () => {
  const root = document.documentElement;
  const dark = root.dataset.theme ? root.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
  root.dataset.theme = dark ? 'light' : 'dark';
  try { localStorage.setItem('theme', root.dataset.theme); } catch (e) {}
});

/* ================= Copy email ================= */
(() => {
  const btn = $('#copyMail'), addr = $('#mailAddr'), msg = $('#copyMsg');
  if (!btn || !addr) return;
  let t;
  btn.addEventListener('click', async () => {
    const text = addr.textContent.trim();
    try {
      if (!navigator.clipboard) throw 0;
      await navigator.clipboard.writeText(text);
      btn.textContent = 'Copied';
      msg.textContent = 'Email address copied';
      clearTimeout(t);
      t = setTimeout(() => { btn.textContent = 'Copy'; msg.textContent = ''; }, 2000);
    } catch (e) {
      const r = document.createRange(); r.selectNodeContents(addr);
      const s = getSelection(); s.removeAllRanges(); s.addRange(r);
      msg.textContent = 'Address selected. Press Ctrl+C to copy.';
    }
  });
})();

/* ================= Boot ================= */
/* ================= Area tabs ================= */
// One project per area is open at a time. A chart is drawn when its panel opens, so a panel that was hidden at load
// (zero width) never keeps a blank or mis-sized chart. Closed panels are skipped by drawAll and redrawn on open.
const played = {}, landing = () => performance.now() < 2500;
const isOpen = id => { const n = document.getElementById(id); return !!n && !n.hidden && n.getClientRects().length > 0; };
const CHART = {
  phones: a => drawPhones(a),
  avatar: a => a ? growAv() : buildAv(1),
  adobe: a => drawAdobe(a),
  tenders: () => { if (!piping) pipeEndState(); }
};
function drawChart(id, animate) { const f = CHART[id]; if (f && isOpen(id)) f(animate); }
function drawAll() { Object.keys(CHART).forEach(id => drawChart(id, false)); }
// first time a panel opens: animate (unless landing on a #hash or reduced motion); every later time: end state at once
function chartOpened(id) {
  const first = !played[id];
  played[id] = true;
  drawChart(id, first && !reduce && !landing());
  if (id === 'adobe' && first) adobeSweep();
}
const accordion = () => matchMedia('(max-width: 699px)').matches;
function openProject(id, opts = {}) {
  const panel = document.getElementById(id);
  if (!panel || panel.getAttribute('role') !== 'tabpanel') return false;
  const wrap = panel.closest('.ptabs-wrap'), was = !panel.hidden;
  wrap.querySelectorAll('.ptab').forEach(t => {
    const on = t.getAttribute('aria-controls') === id;
    t.setAttribute('aria-selected', String(on));
    t.tabIndex = on ? 0 : -1;
  });
  wrap.querySelectorAll(':scope > [role="tabpanel"]').forEach(p => { p.hidden = p.id !== id; });
  stepPause();
  if (!was) chartOpened(id);
  if (opts.scroll) {
    const t = accordion() ? document.getElementById('tab-' + id) : wrap;
    scrollTo({ top: t.getBoundingClientRect().top + scrollY - $('#nav').offsetHeight - (accordion() ? 12 : 20), behavior: opts.instant ? 'instant' : 'auto' });
  }
  return true;
}
$$('.ptabs-wrap').forEach(wrap => {
  const tabs = [...wrap.querySelectorAll('.ptab')];
  tabs.forEach(t => t.addEventListener('click', () => {
    openProject(t.getAttribute('aria-controls'));
    // accordion: keep the clicked header in view when the panel above it collapses
    if (accordion()) scrollTo({ top: t.getBoundingClientRect().top + scrollY - $('#nav').offsetHeight - 12, behavior: 'auto' });
  }));
  // arrows move focus, Enter or Space (a button's own click) opens
  wrap.querySelector('.ptablist').addEventListener('keydown', e => {
    const i = tabs.indexOf(document.activeElement);
    if (i < 0) return;
    const next = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 };
    if (accordion()) { next.ArrowDown = i + 1; next.ArrowUp = i - 1; }
    if (!(e.key in next)) return;
    e.preventDefault();
    const n = tabs[(next[e.key] + tabs.length) % tabs.length];
    tabs.forEach(t => { t.tabIndex = t === n ? 0 : -1; });
    n.focus();
  });
});
function applyHash(opts) {
  const id = decodeURIComponent(location.hash.slice(1));
  return id ? openProject(id, opts) : false;
}
addEventListener('hashchange', () => applyHash({ scroll: true }));
addEventListener('click', e => {
  const a = e.target.closest && e.target.closest('a[href^="#"]');
  if (!a || a.getAttribute('href').length < 2) return;
  const id = a.getAttribute('href').slice(1), n = document.getElementById(id);
  if (n && n.getAttribute('role') === 'tabpanel') {
    e.preventDefault();
    history.pushState(null, '', '#' + id);
    openProject(id, { scroll: true });
  }
});

/* ================= Boot ================= */
drawAll();
// smooth scrolling for in-page nav clicks only: a #hash jump at load must land at once, not scroll past charts
addEventListener('load', () => setTimeout(() => document.documentElement.classList.add('sm'), 0));
// a chart already in view just after load (a #hash jump, a reload) keeps its drawn end state; only charts scrolled to later draw in
once($('#phoneChart'), () => { if (!played.phones) { played.phones = true; if (!landing()) drawPhones(true); } }, 0.6);
// Group C rests on its end state at load; only the stepper plays by itself, and only while in view
agentEndState();
addEventListener('load', () => drawChart('tenders'));
new IntersectionObserver(es => es.forEach(e => e.isIntersecting ? stepPlay() : stepPause()), { threshold: 0.6 }).observe(vList);
// a project hash opens its tab before anything is measured, then lands on it (again once fonts and images settle)
if (location.hash && applyHash({ scroll: true, instant: true })) {
  addEventListener('load', () => { if (performance.now() < 4000) applyHash({ scroll: true, instant: true }); });
}

let lastW = innerWidth, rt;
addEventListener('resize', () => {
  if (innerWidth === lastW) return;
  lastW = innerWidth;
  clearTimeout(rt);
  rt = setTimeout(drawAll, 150);
});
})();
