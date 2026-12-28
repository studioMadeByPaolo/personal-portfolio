// Serein — concept di Made by Paolo. Vanilla ES module, nessuna dipendenza.
import { TAGS, DURATIONS, TREATMENTS, PERIODS, STR } from './data.js';
import { createCaustics } from './caustics.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const root = document.documentElement;
const mq = q => window.matchMedia(q);
const reduced = mq('(prefers-reduced-motion: reduce)');
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/* ———————————————————— lingua ———————————————————— */
let lang = 'it';
const L = o => (o && (o[lang] ?? o.it)) ?? '';
const langListeners = [];

function applyLang(next, persist) {
  lang = next === 'en' ? 'en' : 'it';
  root.lang = lang;
  $$('[data-en]').forEach(el => {
    if (el.dataset.it === undefined) el.dataset.it = el.textContent;
    el.textContent = lang === 'en' ? el.dataset.en : el.dataset.it;
  });
  for (const attr of ['aria-label', 'alt', 'content']) {
    const key = 'en' + attr.replace(/(^|-)(\w)/g, (_, __, c) => c.toUpperCase());
    $$(`[data-en-${attr}]`).forEach(el => {
      const store = 'it' + key.slice(2);
      if (el.dataset[store] === undefined) el.dataset[store] = el.getAttribute(attr) || '';
      el.setAttribute(attr, lang === 'en' ? el.dataset[key] : el.dataset[store]);
    });
  }
  $$('.lang button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.lang === lang)));
  langListeners.forEach(fn => fn());
  // una sola scelta di lingua per tutto madebypaolo.it: chiave localStorage "lang"
  if (persist) { try { localStorage.setItem('lang', lang); } catch (e) { /* privato */ } }
}
$$('.lang button').forEach(b => b.addEventListener('click', () => applyLang(b.dataset.lang, true)));

const euro = n => (lang === 'en' ? `€${n}` : `${n} €`);
const range = (a, b) => (lang === 'en' ? `€${a} – €${b}` : `${a} – ${b} €`);
const mins = m => (m >= 120 && m % 60 === 0 ? (lang === 'en' ? `${m / 60} hours` : `${m / 60} ore`) : `${m} ${L(STR.min)}`);

/* ———————————————————— movimento e acqua ———————————————————— */
const stage = $('#stage');
const water = $('.water');
const motionBtn = $('#motionBtn');
const motionLabel = $('#motionLabel');
let motionOff = reduced.matches;
let caustics = null;
let causticsTried = false;
let stageVisible = true;

const lowPower = () =>
  mq('(max-width: 899px)').matches || mq('(pointer: coarse)').matches ||
  (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 2) ||
  (navigator.deviceMemory && navigator.deviceMemory <= 2);

function ensureCaustics() {
  if (causticsTried) return caustics;
  causticsTried = true;
  const canvas = $('#caustics');
  caustics = createCaustics(canvas);
  if (!caustics) { root.classList.add('no-webgl'); return null; }
  canvas.addEventListener('caustics:lost', () => { water.classList.remove('is-live'); caustics = null; });
  return caustics;
}

function syncWater() {
  const wantLive = !motionOff && !lowPower() && stageVisible && !document.hidden;
  if (wantLive) {
    const c = ensureCaustics();
    if (c) { c.start(); water.classList.add('is-live'); }
  } else if (caustics) {
    caustics.stop(); // l'ultimo fotogramma resta visibile: acqua ferma, non sparita
    if (lowPower()) water.classList.remove('is-live');
  }
}

function syncMotion() {
  root.classList.toggle('motion-off', motionOff);
  motionBtn.setAttribute('aria-pressed', String(motionOff));
  motionLabel.textContent = L(motionOff ? STR.pauseOff : STR.pauseOn);
  syncWater();
}
motionBtn.addEventListener('click', () => { motionOff = !motionOff; syncMotion(); });
langListeners.push(() => { motionLabel.textContent = L(motionOff ? STR.pauseOff : STR.pauseOn); });

if ('IntersectionObserver' in window) {
  new IntersectionObserver(es => { stageVisible = es[0].isIntersecting; syncWater(); }, { threshold: 0.02 }).observe(stage);
}
document.addEventListener('visibilitychange', syncWater);
let rz = 0;
window.addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { if (caustics) caustics.resize(); syncWater(); }, 180); });

// l'acqua parte dopo il primo rendering, così non pesa sull'LCP
root.classList.toggle('motion-off', motionOff);
const idle = window.requestIdleCallback || (fn => setTimeout(fn, 300));
window.addEventListener('load', () => idle(() => syncMotion()), { once: true });
if (document.readyState === 'complete') idle(() => syncMotion());

// leggera parallasse delle lastre satinate
if (mq('(hover: hover) and (pointer: fine)').matches) {
  const panes = $('.panes');
  let px = 0, target = 0, ticking = false;
  const step = () => {
    px += (target - px) * 0.06;
    panes.style.setProperty('--px', px.toFixed(3));
    if (Math.abs(target - px) > 0.002) requestAnimationFrame(step); else ticking = false;
  };
  $('.hero').addEventListener('pointermove', e => {
    if (motionOff) return;
    target = (e.clientX / window.innerWidth - 0.5) * 2;
    if (!ticking) { ticking = true; requestAnimationFrame(step); }
  }, { passive: true });
}

/* ———————————————————— menu ———————————————————— */
const nav = $('#nav');
const menuBtn = $('#menuBtn');
const setMenu = open => { nav.classList.toggle('is-open', open); menuBtn.setAttribute('aria-expanded', String(open)); };
menuBtn.addEventListener('click', () => setMenu(menuBtn.getAttribute('aria-expanded') !== 'true'));
nav.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && menuBtn.getAttribute('aria-expanded') === 'true') { setMenu(false); menuBtn.focus(); } });

/* ———————————————————— 02 selettore dei trattamenti ———————————————————— */
const exp = {
  id: TREATMENTS[0].id,
  opt: 0,
  dur: 'all',
  tags: new Set(),
  list: $('#expList'), frame: $('#expFrame'), detail: $('#expDetail'),
  count: $('#expCount'), empty: $('#expEmpty')
};
const byId = id => TREATMENTS.find(t => t.id === id);
const durRange = () => DURATIONS.find(d => d.id === exp.dur).range;
const optIn = (o, r) => o.min >= r[0] && o.min <= r[1];
const matches = t => t.options.some(o => optIn(o, durRange())) && [...exp.tags].every(g => t.tags.includes(g));

function buildExplorer() {
  $('#durFilter').innerHTML = DURATIONS.map(d =>
    `<label><input type="radio" name="dur" value="${d.id}"${d.id === exp.dur ? ' checked' : ''}><span>${esc(L(d))}</span></label>`).join('');
  $('#tagFilter').innerHTML = TAGS.map(g =>
    `<label><input type="checkbox" name="tag" value="${g.id}"${exp.tags.has(g.id) ? ' checked' : ''}><span>${esc(L(g))}</span></label>`).join('');

  const legend = $('legend', exp.list);
  exp.list.innerHTML = '';
  exp.list.append(legend);
  exp.list.insertAdjacentHTML('beforeend', TREATMENTS.map(t => {
    const a = t.options[0], b = t.options[t.options.length - 1];
    return `<label class="t-row" data-id="${t.id}"><input type="radio" name="t" value="${t.id}"${t.id === exp.id ? ' checked' : ''}>` +
      `<span class="t-row__dot" aria-hidden="true"></span><span class="t-row__name">${esc(L(t.name))}</span>` +
      `<span class="t-row__meta">${a.min} – ${b.min} ${L(STR.min)}<b>${range(a.price, b.price)}</b></span></label>`;
  }).join(''));

  if (!exp.frame.children.length) {
    exp.frame.innerHTML = TREATMENTS.map((t, i) =>
      `<img ${i === 0 ? `src="${t.img}"` : `data-src="${t.img}"`} data-id="${t.id}" width="1000" height="1250" alt="" decoding="async"${i === 0 ? ' class="is-on"' : ''} loading="lazy">`).join('');
  }
  $('#expReset').textContent = L(STR.reset);
  $('#expEmptyText').textContent = L(STR.empty);
  applyFilters(false);
  renderDetail(false);
}

function loadFrameImages() {
  $$('img[data-src]', exp.frame).forEach(img => { img.loading = 'eager'; img.src = img.dataset.src; img.removeAttribute('data-src'); });
}

function applyFilters(announce = true) {
  const ok = TREATMENTS.filter(matches);
  $$('.t-row', exp.list).forEach(row => {
    const on = ok.some(t => t.id === row.dataset.id);
    row.classList.toggle('is-out', !on);
    $('input', row).disabled = !on;
  });
  exp.count.textContent = L(STR.count)(ok.length, TREATMENTS.length);
  exp.empty.hidden = ok.length > 0;
  exp.detail.style.visibility = ok.length ? '' : 'hidden';
  exp.frame.style.opacity = ok.length ? '' : '.35';
  if (ok.length && !ok.some(t => t.id === exp.id)) selectTreatment(ok[0].id, { viaFilter: true });
  else if (ok.length && announce) alignOption(true);
}

// se è attivo un filtro di durata, proponi la durata che lo rispetta
function alignOption(rerender) {
  const t = byId(exp.id), r = durRange();
  const i = t.options.findIndex(o => optIn(o, r));
  if (exp.dur !== 'all' && i >= 0 && i !== exp.opt) { exp.opt = i; if (rerender) renderDetail(false); }
}

function selectTreatment(id, { viaFilter = false } = {}) {
  if (!byId(id)) return;
  const changed = id !== exp.id;
  exp.id = id;
  exp.opt = 0;
  alignOption(false);
  const input = $(`.t-row input[value="${id}"]`, exp.list);
  if (input && !input.checked) input.checked = true;
  $$('img', exp.frame).forEach(img => {
    const on = img.dataset.id === id;
    if (on && img.dataset.src) { img.src = img.dataset.src; img.removeAttribute('data-src'); }
    img.classList.toggle('is-on', on);
  });
  renderDetail(changed);
  if (viaFilter && input && mq('(max-width: 760px)').matches) input.closest('.t-row').scrollIntoView({ block: 'nearest', inline: 'start', behavior: motionOff ? 'auto' : 'smooth' });
}

let swapTimer = 0;
function renderDetail(animate) {
  const t = byId(exp.id);
  const fill = () => {
    $('#dKind').textContent = L(t.kind);
    $('#dName').textContent = L(t.name);
    $('#dDesc').textContent = L(t.desc);
    $('#dOptsLegend').textContent = L(STR.durations);
    $('#dOpts').innerHTML = t.options.map((o, i) =>
      `<label class="opt"><input type="radio" name="opt" value="${i}"${i === exp.opt ? ' checked' : ''}><span class="opt__d">${mins(o.min)}</span><span class="opt__p">${euro(o.price)}</span></label>`).join('');
    $('#dIncL').textContent = L(STR.includes);
    $('#dInc').textContent = L(t.includes);
    $('#dForL').textContent = L(STR.goodFor);
    $('#dFor').textContent = t.tags.map(g => L(TAGS.find(x => x.id === g))).join(' · ');
    $('#dBook').textContent = L(STR.bookThis);
    exp.detail.classList.remove('is-swap');
  };
  clearTimeout(swapTimer);
  if (animate && !reduced.matches) { exp.detail.classList.add('is-swap'); swapTimer = setTimeout(fill, 260); }
  else fill();
}

exp.list.addEventListener('change', e => { if (e.target.name === 't') selectTreatment(e.target.value); });
$('#filters').addEventListener('change', e => {
  if (e.target.name === 'dur') exp.dur = e.target.value;
  if (e.target.name === 'tag') e.target.checked ? exp.tags.add(e.target.value) : exp.tags.delete(e.target.value);
  applyFilters();
});
$('#filters').addEventListener('submit', e => e.preventDefault());
$('#expReset').addEventListener('click', () => {
  exp.dur = 'all'; exp.tags.clear();
  buildExplorer();
  $('#durFilter input').focus();
});
$('#dOpts').addEventListener('change', e => { if (e.target.name === 'opt') exp.opt = +e.target.value; });
$('#dBook').addEventListener('click', () => { book.t = exp.id; book.opt = exp.opt; showStep(1, false); renderBooking(); });

if ('IntersectionObserver' in window) {
  const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { loadFrameImages(); io.disconnect(); } }, { rootMargin: '500px' });
  io.observe($('#trattamenti'));
} else loadFrameImages();

/* ———————————————————— 05 prenotazione dimostrativa ———————————————————— */
const flow = $('#flow');
const done = $('#done');
const book = { t: TREATMENTS[0].id, opt: 0, day: null, period: 'any', slot: null, step: 1 };

const dayList = (() => {
  const out = [];
  const d = new Date(); d.setHours(12, 0, 0, 0);
  while (out.length < 12) {
    if (d.getDay() !== 1) out.push(new Date(d)); // lunedì chiuso
    d.setDate(d.getDate() + 1);
  }
  return out;
})();
const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const fmt = (d, o) => new Intl.DateTimeFormat(lang === 'en' ? 'en-GB' : 'it-IT', o).format(d);
const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
const slotFree = (day, time) => hash(day + time) % 10 > 2;

function renderBooking() {
  const t = byId(book.t);
  if (book.opt >= t.options.length) book.opt = 0;
  $('#bTreatment').innerHTML = TREATMENTS.map(x => `<option value="${x.id}"${x.id === book.t ? ' selected' : ''}>${esc(L(x.name))}</option>`).join('');
  $('#bDurations').innerHTML = t.options.map((o, i) =>
    `<label class="pick"><input type="radio" name="bdur" value="${i}"${i === book.opt ? ' checked' : ''}><span><small>${euro(o.price)}</small><b>${mins(o.min)}</b></span></label>`).join('');
  $('#bDays').innerHTML = dayList.map((d, i) =>
    `<label class="pick"><input type="radio" name="bday" value="${iso(d)}"${iso(d) === book.day ? ' checked' : ''} aria-label="${esc(fmt(d, { weekday: 'long', day: 'numeric', month: 'long' }))}"><span><small>${i === 0 ? L(STR.today) : esc(fmt(d, { weekday: 'short' }).replace('.', ''))}</small><b>${d.getDate()}</b></span></label>`).join('');
  $('#bPeriods').innerHTML = PERIODS.map(p =>
    `<label><input type="radio" name="bperiod" value="${p.id}"${p.id === book.period ? ' checked' : ''}><span>${esc(L(p))}</span></label>`).join('');
  renderSlots();
  renderSummary();
  markSteps();
}

function renderSlots() {
  const box = $('#bSlots');
  if (!book.day) { box.innerHTML = `<p class="slots__hint">${L(STR.noSlots)}</p>`; return; }
  const times = book.period === 'any' ? PERIODS.flatMap(p => p.times || []) : PERIODS.find(p => p.id === book.period).times;
  if (book.slot && (!times.includes(book.slot) || !slotFree(book.day, book.slot))) book.slot = null;
  box.innerHTML = times.map(time => {
    const free = slotFree(book.day, time);
    return `<label class="pick"><input type="radio" name="bslot" value="${time}"${free ? '' : ` disabled aria-label="${time}, ${L(STR.taken)}"`}${time === book.slot ? ' checked' : ''}><span>${time}</span></label>`;
  }).join('');
}

function whenText() {
  if (!book.day) return null;
  const d = dayList.find(x => iso(x) === book.day);
  const day = fmt(d, { weekday: 'long', day: 'numeric', month: 'long' });
  return book.slot ? `${day}, ${L(STR.at)} ${book.slot}` : day;
}
function renderSummary() {
  const t = byId(book.t), o = t.options[book.opt];
  $('#sumT').textContent = L(t.name);
  $('#sumD').textContent = mins(o.min);
  $('#sumW').textContent = whenText() || L(STR.sumEmpty);
  $('#sumP').textContent = euro(o.price);
}

const steps = $$('.step', flow);
function markSteps() {
  $$('#flowSteps li').forEach((li, i) => {
    li.classList.toggle('is-on', i + 1 === book.step);
    li.classList.toggle('is-done', i + 1 < book.step);
  });
}
function showStep(n, focus = true) {
  book.step = n;
  steps.forEach(s => s.classList.toggle('is-current', +s.dataset.step === n));
  markSteps();
  $('#flowStatus').textContent = L(STR.step)(n, steps.length);
  if (focus) {
    const legend = $('legend', steps[n - 1]);
    legend.focus({ preventScroll: true });
    const top = flow.getBoundingClientRect().top;
    if (top < 70 || top > window.innerHeight * 0.6) window.scrollTo({ top: window.scrollY + top - 96, behavior: motionOff ? 'auto' : 'smooth' });
  }
}
function setError(el, msg) { el.textContent = msg || ''; el.hidden = !msg; }

flow.addEventListener('change', e => {
  const { name, value } = e.target;
  if (name === 'treatment') { book.t = value; book.opt = 0; renderBooking(); $('#bTreatment').focus(); return; }
  if (name === 'bdur') book.opt = +value;
  if (name === 'bday') { book.day = value; renderSlots(); setError($('#err2'), ''); }
  if (name === 'bperiod') { book.period = value; renderSlots(); }
  if (name === 'bslot') { book.slot = value; setError($('#err2'), ''); }
  renderSummary();
});
flow.addEventListener('click', e => {
  if (e.target.closest('[data-prev]')) return showStep(book.step - 1);
  if (e.target.closest('[data-next]')) {
    if (book.step === 2 && !(book.day && book.slot)) return setError($('#err2'), L(STR.errDay));
    showStep(book.step + 1);
  }
});
flow.addEventListener('submit', e => {
  e.preventDefault();
  if (book.step < 3) { const b = $('[data-next]', steps[book.step - 1]); if (b) b.click(); return; }
  const name = $('#bName'), contact = $('#bContact');
  const badName = !name.value.trim(), badContact = !contact.value.trim();
  name.setAttribute('aria-invalid', String(badName));
  contact.setAttribute('aria-invalid', String(badContact));
  if (badName || badContact) {
    setError($('#err3'), [badName && L(STR.errName), badContact && L(STR.errContact)].filter(Boolean).join(' '));
    (badName ? name : contact).focus();
    return;
  }
  setError($('#err3'), '');
  renderDone();
  flow.hidden = true;
  done.hidden = false;
  done.focus({ preventScroll: true });
  const top = done.getBoundingClientRect().top;
  if (top < 70) window.scrollTo({ top: window.scrollY + top - 110, behavior: motionOff ? 'auto' : 'smooth' });
});

function renderDone() {
  const t = byId(book.t), o = t.options[book.opt];
  const fd = new FormData(flow);
  const extras = [L(STR.pressure[fd.get('pressure') || 'media'])];
  if (fd.get('silence')) extras.push(L(STR.silence));
  $('#doneTitle').textContent = L(STR.doneTitle)($('#bName').value.trim());
  $('#doneSum').textContent = `${L(t.name)}, ${mins(o.min)} · ${whenText()} · ${euro(o.price)} · ${extras.join(', ')}.`;
}
$('#doneReset').addEventListener('click', () => {
  flow.reset();
  Object.assign(book, { opt: 0, day: null, period: 'any', slot: null });
  $$('[aria-invalid]', flow).forEach(el => el.removeAttribute('aria-invalid'));
  done.hidden = true;
  flow.hidden = false;
  renderBooking();
  showStep(1);
});

/* ———————————————————— comparsa dei blocchi principali ———————————————————— */
const revealEls = $$('.sec-head, .arrival__lead, .arrival__media, .room__fig, .people__fig, .booking__flow');
if ('IntersectionObserver' in window && !reduced.matches) {
  revealEls.forEach(el => el.classList.add('reveal'));
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
  revealEls.forEach(el => io.observe(el));
}

/* ———————————————————— voce di menu attiva ———————————————————— */
if ('IntersectionObserver' in window) {
  const links = $$('.nav a');
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    links.forEach(a => a.getAttribute('href') === '#' + e.target.id ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
  }), { rootMargin: '-45% 0px -50% 0px' });
  $$('main section[id]').forEach(s => io.observe(s));
}

/* ———————————————————— segnaposto del concept: si fa da parte invece di coprire un comando o una riga di testo ———————————————————— */
const askMarker = (() => {
  const mark = $('.concept');
  const CTRL = 'a[href],button,input,select,textarea,summary,[role="button"],[tabindex="0"]';
  const range = document.createRange();
  const near = (r, m, pad) => r.width >= 2 && r.right >= m.left - pad && r.left <= m.right + pad && r.bottom >= m.top - pad && r.top <= m.bottom + pad;
  // le righe del testo proprio dell'elemento, così un blocco largo con una riga corta non conta
  const textNear = (el, m) => [...el.childNodes].some(n => {
    if (n.nodeType !== 3 || !n.nodeValue.trim()) return false;
    range.selectNodeContents(n);
    return [...range.getClientRects()].some(r => near(r, m, 4));
  });
  let queued = false;
  const check = () => {
    queued = false;
    // sotto i 900px il segnaposto non è fisso: sta in cima alla pagina e scorre via
    if (getComputedStyle(mark).position !== 'fixed') { mark.classList.remove('is-away'); return; }
    const m = mark.getBoundingClientRect();
    mark.classList.toggle('is-away', $$('body *').some(el => {
      if (el === mark || mark.contains(el) || !near(el.getBoundingClientRect(), m, 8)) return false;
      if (!el.matches(CTRL) && !textNear(el, m)) return false;
      return !el.checkVisibility || el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true });
    }));
  };
  const ask = () => { if (!queued) { queued = true; requestAnimationFrame(check); } };
  const askTwice = () => { ask(); setTimeout(ask, 450); }; // di nuovo quando filtri, passi e menu si sono assestati
  addEventListener('scroll', ask, { passive: true });
  addEventListener('resize', ask);
  document.addEventListener('click', askTwice);
  document.addEventListener('change', askTwice);
  document.addEventListener('keyup', askTwice);
  return ask;
})();

/* ———————————————————— avvio ———————————————————— */
langListeners.push(buildExplorer, renderBooking, () => { if (!done.hidden) renderDone(); $('#flowStatus').textContent = ''; }, askMarker);
// lingua iniziale: ?lang= → scelta salvata → lingua del browser → italiano
const urlLang = new URLSearchParams(location.search).get('lang');
let first = urlLang === 'it' || urlLang === 'en' ? urlLang : null;
const fromUrl = !!first;
if (!first) { try { const s = localStorage.getItem('lang'); if (s === 'it' || s === 'en') first = s; } catch (e) { /* privato */ } }
if (!first) first = (navigator.language || '').toLowerCase().startsWith('en') ? 'en' : 'it';
if (first === 'en' || fromUrl) applyLang(first, fromUrl); else { buildExplorer(); renderBooking(); }
showStep(1, false);
$('#flowStatus').textContent = '';
askMarker();
