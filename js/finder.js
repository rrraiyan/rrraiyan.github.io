// Project finder: a searchable list of every project, built from the project tabs on the page.
(() => {
'use strict';
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const dlg = $('#finder'), btn = $('#finderBtn'), input = $('#finderInput'), list = $('#finderList'), none = $('#finderNone');
if (!dlg || !btn || typeof dlg.showModal !== 'function') { if (btn) btn.hidden = true; return; }
const txt = n => (n ? n.textContent.trim().replace(/\s+/g, ' ') : '');
const firstSentence = n => { const t = txt(n); const m = t.match(/^.*?[.!?](\s|$)/); return m ? m[0].trim() : t; };
// extra words people may search for, so a search finds the project behind the name
const KEYS = {
  valuation: 'excel valuation npv irr financial model investment case',
  phones: 'forecast demand inventory stock machine learning dashboard',
  avatar: 'forecast box office film movie machine learning scraping dashboard',
  adobe: 'stock price deep learning time series prophet nhits dashboard',
  tenders: 'ai agent procurement tender automation email dashboard',
  tripmate: 'ai agent travel trip visa chat',
  video: 'ai video youtube automation content reels',
  parrot: 'ai interview ielts speaking startup venture',
  excelerator: 'excel spreadsheet workbook model map privacy',
  uat: 'testing launch tracker vendors user journeys',
  gre: 'exam test practice adaptive',
  'research-a': 'paper policy',
  'research-b': 'paper banking',
  'research-c': 'paper banking finance'
};
// one entry per project, in page order
const items = [];
$$('section.area').forEach(sec => {
  const area = txt(sec.querySelector('.kicker'));
  const tabs = sec.querySelectorAll('.ptab');
  if (tabs.length) {
    tabs.forEach(t => items.push({ id: t.getAttribute('aria-controls'), area, name: txt(t.querySelector('.pt-k')), line: txt(t.querySelector('.pt-h')), live: !!t.querySelector('.pt-live') }));
  } else {
    const a = sec.querySelector('article[id]'); if (!a) return;
    const h = a.querySelector('h3');
    items.push({ id: a.id, area, name: txt(a.querySelector('.proj-k, .pt-k')) || area, line: h ? txt(h) : firstSentence(a.querySelector('.ch-text p:not([class])')), live: !!a.querySelector('.pt-live') });
  }
});
const esc = t => t.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
let shown = [], cur = 0;
function render() {
  const q = input.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
  shown = items.filter(it => { const hay = (it.area + ' ' + it.name + ' ' + it.line + ' ' + (KEYS[it.id] || '')).toLowerCase(); return q.every(w => hay.includes(w)); });
  cur = Math.min(cur, Math.max(0, shown.length - 1));
  let h = '', last = '';
  shown.forEach((it, i) => {
    if (it.area !== last) { h += `<p class="finder-g">${esc(it.area)}</p>`; last = it.area; }
    h += `<a class="finder-it${i === cur ? ' on' : ''}" href="#${esc(it.id)}" role="option" aria-selected="${i === cur}" data-i="${i}">` +
      `<span class="finder-n">${esc(it.name)}${it.live ? '<span class="pt-live">Live</span>' : ''}</span><span class="finder-l">${esc(it.line)}</span><span class="finder-go" aria-hidden="true">→</span></a>`;
  });
  list.innerHTML = h;
  none.hidden = shown.length > 0;
}
function mark(i) {
  cur = i;
  list.querySelectorAll('.finder-it').forEach((a, j) => { const on = j === i; a.classList.toggle('on', on); a.setAttribute('aria-selected', String(on)); if (on) a.scrollIntoView({ block: 'nearest' }); });
}
function open() { input.value = ''; cur = 0; render(); dlg.showModal(); document.documentElement.classList.add('finder-open'); requestAnimationFrame(() => input.focus()); }
function close() { document.documentElement.classList.remove('finder-open'); if (dlg.open) dlg.close(); }
dlg.addEventListener('close', () => { document.documentElement.classList.remove('finder-open'); });
btn.addEventListener('click', open);
$('#finderClose').addEventListener('click', close);
dlg.addEventListener('click', e => { if (e.target === dlg) close(); });
input.addEventListener('input', () => { cur = 0; render(); });
input.addEventListener('keydown', e => {
  if (e.key === 'Escape') { e.preventDefault(); close(); }
  else if (e.key === 'ArrowDown') { e.preventDefault(); if (shown.length) mark((cur + 1) % shown.length); }
  else if (e.key === 'ArrowUp') { e.preventDefault(); if (shown.length) mark((cur - 1 + shown.length) % shown.length); }
  else if (e.key === 'Enter') { e.preventDefault(); const a = list.querySelector('.finder-it.on'); if (a) a.click(); }
});
list.addEventListener('mousemove', e => { const a = e.target.closest('.finder-it'); if (a && +a.dataset.i !== cur) mark(+a.dataset.i); });
// close first, so the page's own link handler opens the project tab and scrolls to it
list.addEventListener('click', e => { if (e.target.closest('.finder-it')) close(); }, true);
addEventListener('keydown', e => {
  const typing = /input|textarea|select/i.test(document.activeElement && document.activeElement.tagName);
  if ((e.key === '/' && !typing) || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k')) { if (!dlg.open) { e.preventDefault(); open(); } }
});
})();
