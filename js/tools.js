// Interactive pieces for Excelerator, the UAT Journey Tracker, GRE Practice Centre, Tota and the video pipeline.
// Data: js/tools-data.js. Project tabs themselves are handled in main.js.
(() => {
'use strict';
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const T = window.TOOLS || {};
const safe = f => { try { f(); } catch (err) { console.error(err); } };
const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// A small tab group: one selected button, arrow keys move between them.
function group(sel, onPick) {
  const g = $(sel); if (!g) return null;
  const bs = [...g.querySelectorAll('button')];
  const pick = (b, focus) => {
    bs.forEach(x => { const on = x === b; x.setAttribute('aria-selected', String(on)); x.tabIndex = on ? 0 : -1; });
    if (focus) b.focus();
    onPick(b);
  };
  bs.forEach(b => b.addEventListener('click', () => pick(b)));
  g.addEventListener('keydown', e => {
    const i = bs.indexOf(document.activeElement); if (i < 0) return;
    const k = e.key; let n = null;
    if (k === 'ArrowRight' || k === 'ArrowDown') n = (i + 1) % bs.length;
    else if (k === 'ArrowLeft' || k === 'ArrowUp') n = (i - 1 + bs.length) % bs.length;
    else if (k === 'Home') n = 0; else if (k === 'End') n = bs.length - 1;
    if (n === null) return;
    e.preventDefault(); pick(bs[n], true);
  });
  const cur = bs.find(b => b.getAttribute('aria-selected') === 'true') || bs[0];
  bs.forEach(b => { b.tabIndex = b === cur ? 0 : -1; });
  onPick(cur);
  return pick;
}

/* ================= Video pipeline: how it's made / what you get ================= */
safe(() => group('#vidView', b => {
  const get = b.dataset.v === 'get';
  $('#vidGet').hidden = !get;
  $('#vidSteps').hidden = get;
  $('#vidView').closest('.yt-card').classList.toggle('get', get);
}));

/* ================= Tota: interview / IELTS ================= */
safe(() => group('#totaTabs', b => {
  const ie = b.dataset.m === 'ie';
  $('#totaIe').hidden = !ie;
  $('#totaIv').hidden = ie;
}));

/* ================= GRE: how the test adapts ================= */
const GRE = [
  'Section 2 comes in easier, so the test stays matched to where you are.',
  'Section 2 comes in at medium difficulty.',
  'Section 2 comes in harder, as it would on test day after a strong start.'
];
safe(() => group('#greTabs', b => {
  const g = +b.dataset.g;
  $$('#greNext span').forEach(s => s.classList.toggle('on', +s.dataset.g === g));
  $('#greRead').innerHTML = '<strong>' + ['Easier', 'Medium', 'Harder'][g] + ' second section</strong>' + GRE[g] + ' The score is estimated on the 130 to 170 scale, with percentiles.';
}));

/* ================= Excelerator: trace a number, try a number ================= */
safe(() => {
  const C = T.cafe, box = $('#xlMap'); if (!C || !box) return;
  const money = n => n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  let price = C.price, open = 'sales';
  const now = () => {
    const d = C.coffeeUnits * (price - C.price);
    const sales = C.sales + d, profit = C.profit + d;
    return {
      profit, sales, costs: C.costs, kept: profit / sales,
      salesParts: C.salesParts.map(([k, v]) => [k, k === 'Coffee' ? v + d : v]),
      costParts: C.costParts
    };
  };
  const base = { profit: C.profit, sales: C.sales, costs: C.costs, kept: C.kept, salesParts: C.salesParts, costParts: C.costParts };
  let focus = null, playing = false;
  const cell = (cls, lab, val, was, extra = '') =>
    `<div class="xb ${cls}${was !== null ? ' moved' : ''}"${extra}><span class="xl-l">${lab}</span><b>${val}</b>${was !== null ? `<small>was ${was}</small>` : ''}</div>`;
  function draw() {
    const n = now(), moved = Math.abs(price - C.price) > 1e-9;
    const w = (a, b, f = money) => moved && Math.abs(a - b) > 0.004 ? f(b) : null;
    const kept = x => x.toFixed(2);
    const parts = open === 'sales' ? n.salesParts : n.costParts, bparts = open === 'sales' ? base.salesParts : base.costParts;
    box.innerHTML =
      `<p class="xl-h">What it moves</p><p class="xl-h">Result</p><p class="xl-h">What it is made of</p><p class="xl-h">One step further back</p>` +
      `<div class="xl-col xl-moves">${cell('mv', 'Kept from each 1.00 of sales', kept(n.kept), moved && kept(n.kept) !== kept(base.kept) ? kept(base.kept) : null)}</div>` +
      `<div class="xl-col xl-res">${cell('res', 'Profit for the year', money(n.profit), w(n.profit, base.profit) && money(base.profit))}<p class="xl-eq">Sales for the year minus Costs for the year</p></div>` +
      `<div class="xl-col xl-made">` +
        `<button type="button" class="xb part${open === 'sales' ? ' sel' : ''}${moved ? ' moved' : ''}" data-p="sales" aria-pressed="${open === 'sales'}"><span class="xl-l">Sales for the year</span><b>${money(n.sales)}</b>${moved ? `<small>was ${money(base.sales)}</small>` : ''}</button>` +
        `<button type="button" class="xb part${open === 'costs' ? ' sel' : ''}" data-p="costs" aria-pressed="${open === 'costs'}"><span class="xl-l">− Costs for the year</span><b>${money(n.costs)}</b></button></div>` +
      `<div class="xl-col xl-back">${parts.map(([k, v], i) =>
        cell('kid', k, money(v), Math.abs(v - bparts[i][1]) > 0.004 ? money(bparts[i][1]) : null)).join('')}</div>` +
      `<svg class="xl-lines" aria-hidden="true"></svg>`;
    box.querySelectorAll('.part').forEach(b => b.addEventListener('click', () => { stop(); open = b.dataset.p; draw(); say(); }));
    if (focus) {
      const key = n => n.classList.contains('res') ? 'res' : n.classList.contains('mv') ? 'moves' : n.classList.contains('kid') ? 'kid' : n.dataset.p;
      box.querySelectorAll('.xb').forEach(n => n.classList.toggle('dim', !focus.includes(key(n))));
      box.classList.add('focusing');
    } else box.classList.remove('focusing');
    lines();
  }
  // connectors between the columns, drawn from the boxes' real positions
  function lines() {
    const svg = box.querySelector('.xl-lines'); if (!svg) return;
    const r0 = box.getBoundingClientRect();
    svg.setAttribute('width', r0.width); svg.setAttribute('height', r0.height);
    const pos = n => { const r = n.getBoundingClientRect(); return { l: r.left - r0.left, r: r.right - r0.left, y: r.top - r0.top + r.height / 2, t: r.top - r0.top }; };
    const res = box.querySelector('.xb.res'), mv = box.querySelector('.xl-moves .xb'), parts = [...box.querySelectorAll('.part')], kids = [...box.querySelectorAll('.kid')], sel = box.querySelector('.part.sel');
    if (!res || !mv) return;
    const a = pos(res), m = pos(mv);
    if (m.r > a.l) { svg.innerHTML = ''; return; } // stacked layout: no connectors
    const link = (p, q, on) => {
      const x1 = p.r, x2 = q.l, mid = (x1 + x2) / 2;
      return `<path class="${on ? 'on' : ''}" d="M${x1},${p.y} C${mid},${p.y} ${mid},${q.y} ${x2},${q.y}"/>`;
    };
    let d = link(m, a, false);
    parts.forEach(p => { d += link(a, pos(p), p === sel); });
    if (sel) kids.forEach(k => { d += link(pos(sel), pos(k), true); });
    svg.innerHTML = d;
  }
  function say() {
    const n = now(), moved = Math.abs(price - C.price) > 1e-9, up = n.profit - C.profit;
    const r = $('#xlRead');
    if (!moved) r.innerHTML = `<strong>${money(C.profit)}</strong>Profit for the year. Press Sales or Costs to see what each is made of.`;
    else r.innerHTML = `<strong>${money(n.profit)}</strong>Profit for the year, ${up > 0 ? 'up' : 'down'} ${money(Math.abs(up))} from ${money(C.profit)} with coffee at ${price.toFixed(2)}.`;
  }
  // "Trace profit to its parts": the same walk a reader takes in the app, one step at a time
  const TRACE = [
    [['res'], null, 'Profit for the year is the answer this workbook is built to give.'],
    [['res', 'sales', 'costs'], null, 'Excelerator reads its formula as plain words: sales for the year minus costs for the year.'],
    [['sales', 'kid'], 'sales', 'One step back, sales is the menu: coffee, tea, cake and sandwiches, each worked out from prices and customers.'],
    [['costs', 'kid'], 'costs', 'Costs are ingredients, wages, running costs and the interest on the loan.'],
    [['moves', 'res'], 'costs', 'And in the other direction, profit sets how much of every sale the café keeps.']
  ];
  const play = $('#xlPlay'), sleep = ms => new Promise(r => setTimeout(r, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : ms));
  let run = 0;
  function stop() { if (!playing) return; playing = false; run++; focus = null; play.removeAttribute('aria-disabled'); }
  play && play.addEventListener('click', async () => {
    if (playing) return;
    playing = true; const me = ++run; play.setAttribute('aria-disabled', 'true');
    for (const [f, o, t] of TRACE) {
      if (me !== run) return;
      focus = f; if (o) open = o; draw();
      $('#xlRead').innerHTML = `<strong>${money(now().profit)}</strong>${t}`;
      await sleep(2600);
    }
    if (me !== run) return;
    playing = false; focus = null; open = 'sales'; draw(); say(); play.removeAttribute('aria-disabled');
  });
  const sl = $('#xlSlider');
  sl.addEventListener('input', () => {
    stop();
    price = +sl.value;
    $('#xlPrice').textContent = price.toFixed(2);
    sl.setAttribute('aria-valuetext', price.toFixed(2));
    draw(); say();
  });
  draw(); say();
  let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(lines, 120); }, { passive: true });
  // the panel may be hidden at load: redraw the connectors when it opens
  new MutationObserver(() => { if (!$('#excelerator').hidden) requestAnimationFrame(lines); }).observe($('#excelerator'), { attributes: true, attributeFilter: ['hidden'] });
  document.fonts && document.fonts.ready.then(lines);
});

/* ================= UAT: the journey at a glance ================= */
safe(() => {
  const U = T.uat, roles = $('#uatRoles'), grid = $('#uatGrid'); if (!U || !roles || !grid) return;
  const RES = { p: 'Passed', q: 'Partly works', f: 'Failed', n: 'Not built', '': 'Not tested yet' };
  roles.innerHTML = U.map((j, i) => `<button role="tab" aria-selected="${j.role === 'Approver'}" data-j="${i}">${esc(j.role)}</button>`).join('');
  let J = null;
  function show(ji) {
    J = U[ji];
    const ns = J.stages.length;
    $('#uatRead').innerHTML = `<strong>${esc(J.role)}</strong>${esc(J.title.charAt(0).toUpperCase() + J.title.slice(1))}`;
    let h = `<div class="ug-scroll"><div class="ug" style="--ns:${ns}"><span class="ug-c"></span>`;
    J.stages.forEach((st, k) => { h += `<span class="ug-st" title="${esc(st)}">${k + 1}</span>`; });
    J.sl.forEach(([name, add], r) => {
      h += `<span class="ug-name${add ? ' add' : ''}" title="${esc(name)}">${esc(name)}</span>`;
      for (let k = 0; k < ns; k++) {
        const st = J.steps.filter(s => s[0] === k && s[1].includes(r));
        if (!st.length) { h += '<span class="ug-e"></span>'; continue; }
        const np = st.filter(s => s[3] === 'p').length, nf = st.filter(s => s[3] && s[3] !== 'p').length;
        const P = np / st.length * 100, F = (np + nf) / st.length * 100;
        h += `<button type="button" class="ug-d" style="--p:${P.toFixed(1)}%;--f:${F.toFixed(1)}%" data-r="${r}" data-k="${k}" aria-label="${esc(name)}, stage ${k + 1} ${esc(J.stages[k])}: ${st.length} step${st.length > 1 ? 's' : ''}, ${np} passed, ${nf} need work, ${st.length - np - nf} not tested">${st.length}</button>`;
      }
    });
    h += '</div></div>';
    h += '<p class="uat-legend"><span><i class="u-p"></i>Passed</span><span><i class="u-f"></i>Needs work</span><span><i class="u-o"></i>Not tested yet</span></p>';
    h += `<ol class="ug-key">${J.stages.map((s, k) => `<li><b>${k + 1}</b>${esc(s)}</li>`).join('')}</ol>`;
    h += '<div class="ug-steps" id="uatSteps" aria-live="polite"></div>';
    grid.innerHTML = h;
    grid.querySelectorAll('.ug-d').forEach(b => b.addEventListener('click', () => { walkStop(); pickDot(b); }));
    const first = grid.querySelector('.ug-d');
    if (first) pickDot(first, true);
  }
  function pickDot(b, quiet) {
    grid.querySelectorAll('.ug-d.sel').forEach(x => x.classList.remove('sel'));
    b.classList.add('sel');
    const r = +b.dataset.r, k = +b.dataset.k;
    const st = J.steps.filter(s => s[0] === k && s[1].includes(r));
    $('#uatSteps').innerHTML = `<p class="ug-h"><b>${esc(J.sl[r][0])}</b> · Stage ${k + 1}, ${esc(J.stages[k])}</p><ul>` +
      st.map(s => `<li class="r-${s[3] || 'o'}"><span class="ug-r">${RES[s[3]]}</span>${esc(s[2])}</li>`).join('') + '</ul>';
  }
  // "Walk one storyline": follow the longest main storyline stage by stage, as a tester would
  const wbtn = $('#uatPlay'); let walking = 0;
  function walkStop() { walking++; grid.querySelectorAll('.ug-name.walk').forEach(n => n.classList.remove('walk')); wbtn && wbtn.removeAttribute('aria-disabled'); }
  wbtn && wbtn.addEventListener('click', async () => {
    if (wbtn.getAttribute('aria-disabled') === 'true') return;
    const me = ++walking; wbtn.setAttribute('aria-disabled', 'true');
    let best = 0, bestN = -1;
    J.sl.forEach(([, add], r) => { if (add) return; const n = new Set(J.steps.filter(s => s[1].includes(r)).map(s => s[0])).size; if (n > bestN) { bestN = n; best = r; } });
    const names = [...grid.querySelectorAll('.ug-name')]; names[best] && names[best].classList.add('walk');
    const dots = [...grid.querySelectorAll(`.ug-d[data-r="${best}"]`)];
    const wait = ms => new Promise(r => setTimeout(r, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : ms));
    for (const d of dots) { if (me !== walking) return; pickDot(d); await wait(1800); }
    if (me === walking) { names[best] && names[best].classList.remove('walk'); wbtn.removeAttribute('aria-disabled'); }
  });
  group('#uatRoles', b => { walkStop(); show(+b.dataset.j); });
});
})();
