/* Pulse Yard — concept dimostrativo. Nessuna chiamata di rete: tutto resta nella pagina. */
import { DAYS, TYPES, LEVELS, COACHES, AREAS, KINDS, CLASSES, byId, renderBoard, renderOptions } from './data.js';
import { EN } from './i18n.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const reduceMq = window.matchMedia('(prefers-reduced-motion: reduce)');
const reduced = () => reduceMq.matches;
const EASE = 'cubic-bezier(.2,.8,.2,1)';

/* ------------------------------------------------------------------ lingua */
// scelta condivisa con il resto del sito: ?lang= → localStorage 'lang' → lingua del browser
const LANGS = ['it', 'en'];
let lang = null;
try { const q = new URLSearchParams(location.search).get('lang'); if (LANGS.includes(q)) lang = q; } catch (e) { /* URL non leggibile */ }
if (lang) { try { localStorage.setItem('lang', lang); } catch (e) { /* storage non disponibile */ } }
else { try { const s = localStorage.getItem('lang'); if (LANGS.includes(s)) lang = s; } catch (e) { /* storage non disponibile */ } }
if (!lang) lang = /^en/i.test(navigator.language || '') ? 'en' : 'it';
document.documentElement.lang = lang;
const IT = {};
const t = (key) => (lang === 'en' ? EN[key] : IT[key]) ?? IT[key] ?? key;

function collectItalian() {
  $$('[data-i18n]').forEach((el) => { IT[el.dataset.i18n] ??= el.innerHTML; });
  $$('[data-i18n-html]').forEach((el) => { IT[el.dataset.i18nHtml] ??= el.innerHTML; });
  $$('[data-i18n-attr]').forEach((el) => {
    const [attr, key] = el.dataset.i18nAttr.split(':');
    IT[key] ??= el.getAttribute(attr);
  });
  Object.assign(IT, {
    'count.one': 'classe', 'count.many': 'classi', 'menu.close': 'Chiudi il menu',
    'err.name': 'Scrivi il tuo nome (almeno due lettere).',
    'err.email': 'Serve un indirizzo email valido, ad esempio nome@dominio.it.',
    'err.class': 'Scegli la classe che vuoi provare.',
    'dr.free': 'liberi su', 'dr.min': 'minuti', 'title': document.title,
    'desc': $('meta[name="description"]').content,
  });
}

function applyLang() {
  document.documentElement.lang = lang;
  $$('[data-i18n]').forEach((el) => { el.innerHTML = t(el.dataset.i18n); });
  $$('[data-i18n-html]').forEach((el) => { el.innerHTML = t(el.dataset.i18nHtml); });
  $$('[data-i18n-attr]').forEach((el) => {
    const [attr, key] = el.dataset.i18nAttr.split(':');
    el.setAttribute(attr, t(key));
  });
  $$('.lang button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lang === lang)));
  document.title = t('title');
  $('meta[name="description"]').content = t('desc');
}

function setLang(next) {
  if (next === lang) return;
  lang = next;
  try { localStorage.setItem('lang', lang); } catch (e) { /* ignora */ }
  // un ?lang= rimasto nell'indirizzo vincerebbe sulla scelta al prossimo caricamento: lo tolgo, filtri e hash restano
  try {
    const q = new URLSearchParams(location.search);
    if (q.has('lang')) { q.delete('lang'); const s = q.toString(); history.replaceState(history.state, '', location.pathname + (s ? `?${s}` : '') + location.hash); }
  } catch (e) { /* ignora */ }
  applyLang();
  renderSchedule();
  if (drawer.open && drawerId) fillDrawer(byId(drawerId));
  if (!bib.hidden && lastBooking) fillBib(lastBooking);
  syncBurgerLabel();
}

/* -------------------------------------------------------------------- menu */
const burger = $('.burger');
const nav = $('#nav');
function syncBurgerLabel() {
  burger.setAttribute('aria-label', t(burger.getAttribute('aria-expanded') === 'true' ? 'menu.close' : 'menu.open'));
}
function toggleMenu(open) {
  burger.setAttribute('aria-expanded', String(open));
  nav.classList.toggle('is-open', open);
  syncBurgerLabel();
}
burger.addEventListener('click', () => toggleMenu(burger.getAttribute('aria-expanded') !== 'true'));
nav.addEventListener('click', (e) => { if (e.target.closest('a')) toggleMenu(false); });
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && burger.getAttribute('aria-expanded') === 'true') { toggleMenu(false); burger.focus(); }
});
$$('.lang button').forEach((b) => b.addEventListener('click', () => setLang(b.dataset.lang)));

/* --------------------------------------------------------------- programmi */
const progs = $$('.prog');
const stageImgs = $$('.progstage img');
const stageNo = $('.progstage__no');
function activateProg(li) {
  if (li.classList.contains('is-active')) return;
  progs.forEach((p) => p.classList.toggle('is-active', p === li));
  stageImgs.forEach((im) => im.classList.toggle('is-on', im.dataset.type === li.dataset.type));
  stageNo.textContent = $('.prog__no', li).textContent;
}
progs.forEach((li) => {
  li.addEventListener('pointerenter', () => activateProg(li));
  li.addEventListener('focusin', () => activateProg(li));
  li.addEventListener('click', () => activateProg(li));
});
$$('[data-goto-type]').forEach((b) => b.addEventListener('click', () => {
  state.type = b.dataset.gotoType; state.level = 'all'; state.day = 'all';
  applyFilters(false); syncUrl();
  $('#orario').scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth', block: 'start' });
  const chip = $(`.chip[data-f="type"][data-v="${state.type}"]`);
  chip.focus({ preventScroll: true });
  revealChip(chip);
}));

/* ------------------------------------------------------------------ orario */
const board = $('#board');
const countEl = $('#count');
const resetBtn = $('#reset');
const noresult = $('#noresult');
const select = $('#t-class');
const state = { type: 'all', level: 'all', day: 'all' };
const VALID = { type: ['all', ...Object.keys(TYPES)], level: ['all', 'base', 'inter', 'avanz'], day: ['all', ...DAYS.map((d) => d.id)] };
const PARAM = { type: 'disciplina', level: 'livello', day: 'giorno' };
const todayId = (() => { const g = new Date().getDay(); return g === 0 ? null : DAYS[g - 1].id; })();

function readUrl() {
  const q = new URLSearchParams(location.search);
  let any = false;
  for (const k of Object.keys(PARAM)) {
    const v = q.get(PARAM[k]);
    if (v && VALID[k].includes(v)) { state[k] = v; any = true; }
  }
  return any;
}
function syncUrl() {
  const q = new URLSearchParams(location.search);
  for (const k of Object.keys(PARAM)) { if (state[k] === 'all') q.delete(PARAM[k]); else q.set(PARAM[k], state[k]); }
  const s = q.toString();
  history.replaceState(history.state, '', location.pathname + (s ? `?${s}` : '') + location.hash);
}

const matches = (c) =>
  (state.type === 'all' || c.type === state.type) &&
  (state.level === 'all' || c.level === state.level || c.level === 'all') &&
  (state.day === 'all' || c.day === state.day);

function renderSchedule() {
  board.innerHTML = renderBoard(lang);
  const keep = select.value;
  select.innerHTML = renderOptions(lang);
  select.value = keep;
  if (todayId) {
    const d = $(`.day[data-day="${todayId}"]`, board);
    d.classList.add('is-today');
    $('.day__today', d).hidden = false;
  }
  applyFilters(false);
}

function applyFilters(animate) {
  const slots = $$('.slot', board);
  const doAnim = animate && !reduced() && typeof board.animate === 'function';
  const first = new Map();
  if (doAnim) slots.forEach((s) => { if (!s.hidden) { const r = s.getBoundingClientRect(); if (r.width) first.set(s, r); } });

  board.dataset.day = state.day;
  let total = 0;
  $$('.day', board).forEach((day) => {
    const dayOn = state.day === 'all' || day.dataset.day === state.day;
    day.hidden = !dayOn;
    let n = 0;
    $$('.slot', day).forEach((s) => {
      const on = dayOn && matches(byId(s.dataset.id));
      s.hidden = !on;
      if (on) n += 1;
    });
    $('.day__count', day).textContent = String(n).padStart(2, '0');
    $('.day__empty', day).hidden = n > 0;
    total += n;
  });

  const none = total === 0;
  board.hidden = none;
  noresult.hidden = !none;
  countEl.innerHTML = `<b>${total}</b> <span>${t(total === 1 ? 'count.one' : 'count.many')}</span>`;
  resetBtn.hidden = state.type === 'all' && state.level === 'all' && state.day === 'all';
  $$('.chip').forEach((c) => c.setAttribute('aria-pressed', String(state[c.dataset.f] === c.dataset.v)));

  if (!doAnim) return;
  const vh = window.innerHeight;
  let entering = 0;
  slots.forEach((s) => {
    if (s.hidden) return;
    const last = s.getBoundingClientRect();
    if (last.bottom < -200 || last.top > vh + 200) return;
    const f = first.get(s);
    if (f) {
      const dx = f.left - last.left; const dy = f.top - last.top;
      if (Math.abs(dx) > 1 || Math.abs(dy) > 1) {
        s.animate([{ transform: `translate(${dx}px,${dy}px)` }, { transform: 'none' }], { duration: 420, easing: EASE });
      }
    } else {
      s.animate([{ opacity: 0, transform: 'translateY(14px) skewX(-8deg)' }, { opacity: 1, transform: 'none' }],
        { duration: 340, easing: EASE, delay: Math.min(entering * 22, 260), fill: 'backwards' });
      entering += 1;
    }
  });
}

function revealChip(chip) {
  const row = chip.closest('.chips');
  if (!row || row.scrollWidth <= row.clientWidth) return;
  const target = chip.offsetLeft - (row.clientWidth - chip.offsetWidth) / 2;
  row.scrollTo({ left: Math.max(0, target), behavior: reduced() ? 'auto' : 'smooth' });
}

$('#filters').addEventListener('click', (e) => {
  const chip = e.target.closest('.chip');
  if (!chip) return;
  const { f, v } = chip.dataset;
  // ripremere un filtro attivo lo riporta a "tutti"
  state[f] = state[f] === v ? 'all' : v;
  applyFilters(true); syncUrl(); revealChip(chip);
});
function resetFilters(focusBack) {
  state.type = 'all'; state.level = 'all'; state.day = 'all';
  applyFilters(true); syncUrl();
  if (focusBack) $('.chip[data-f="type"][data-v="all"]').focus({ preventScroll: true });
}
resetBtn.addEventListener('click', () => resetFilters(true));
$('#reset2').addEventListener('click', () => resetFilters(true));

/* ------------------------------------------------------------------ drawer */
const drawer = $('#drawer');
let drawerId = null;
let opener = null;
const dayOf = (c) => DAYS.find((d) => d.id === c.day);

function fillDrawer(c) {
  const k = KINDS[c.kind];
  $('#dr-ico').setAttribute('href', `#i-${c.type}`);
  $('#dr-type').textContent = TYPES[c.type][lang];
  $('#dr-day').textContent = dayOf(c)[lang];
  $('#dr-start').textContent = c.time;
  $('#dr-end').textContent = c.end;
  $('#dr-name').textContent = k[lang].name;
  $('#dr-desc').textContent = k[lang].desc;
  $('#dr-dur').textContent = `${c.min} ${t('dr.min')}`;
  $('#dr-level').textContent = LEVELS[c.level][lang];
  $('#dr-coach').textContent = COACHES[c.coach];
  $('#dr-area').textContent = AREAS[c.area][lang];
  $('#dr-bring').textContent = k[lang].bring;
  $('#dr-spots').textContent = `${c.free} ${t('dr.free')} ${c.cap}`;
  $('#dr-meter').style.width = `${Math.round(((c.cap - c.free) / c.cap) * 100)}%`;
}

function openDrawer(id, push) {
  const c = byId(id);
  if (!c) return;
  drawerId = id;
  fillDrawer(c);
  drawer.classList.remove('is-closing');
  if (!drawer.open) drawer.showModal();
  $('.drawer__panel', drawer).scrollTop = 0;
  $('#dr-name').focus({ preventScroll: true });
  if (push) history.pushState({ pyDrawer: id }, '', `${location.pathname}${location.search}#classe-${id}`);
}

function closeDrawer(mode = 'back') {
  if (!drawer.open) return;
  const finish = () => {
    drawer.classList.remove('is-closing');
    drawer.close();
    drawerId = null;
    if (opener && document.contains(opener)) opener.focus({ preventScroll: true });
    else if (opener) { const again = $(`.slot[data-id="${opener.dataset.slotId}"] .slot__btn`); if (again) again.focus({ preventScroll: true }); }
    opener = null;
  };
  if (mode === 'back' && history.state && history.state.pyDrawer) history.back();
  else if (mode !== 'pop' && location.hash.startsWith('#classe-')) history.replaceState(null, '', location.pathname + location.search);
  if (reduced()) { finish(); return; }
  drawer.classList.add('is-closing');
  setTimeout(finish, 190);
}

board.addEventListener('click', (e) => {
  const btn = e.target.closest('.slot__btn');
  if (!btn) return;
  const id = btn.closest('.slot').dataset.id;
  opener = btn; opener.dataset.slotId = id;
  openDrawer(id, true);
});
$('#dr-close').addEventListener('click', () => closeDrawer());
drawer.addEventListener('cancel', (e) => { e.preventDefault(); closeDrawer(); });
drawer.addEventListener('click', (e) => { if (e.target === drawer) closeDrawer(); });
window.addEventListener('popstate', () => {
  const m = location.hash.match(/^#classe-([a-z]{3}-\d{4})$/);
  if (m && byId(m[1])) openDrawer(m[1], false);
  else closeDrawer('pop');
});
$('#dr-book').addEventListener('click', () => {
  const id = drawerId;
  opener = null;
  closeDrawer('replace');
  setTimeout(() => {
    if (!bib.hidden) showForm();
    select.value = id;
    clearError(select);
    $('#prova').scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth', block: 'start' });
    $('#t-name').focus({ preventScroll: true });
  }, reduced() ? 0 : 210);
});

/* ---------------------------------------------------------- prova (mock) */
const form = $('#trialForm');
const bib = $('#bib');
let lastBooking = null;
const rules = {
  name: (v) => v.trim().length >= 2 || 'err.name',
  email: (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) || 'err.email',
  class: (v) => !!byId(v) || 'err.class',
};
function errEl(input) { return $(`#${input.id}-e`); }
function clearError(input) { input.removeAttribute('aria-invalid'); const e = errEl(input); e.hidden = true; e.textContent = ''; delete e.dataset.key; }
function validate(input) {
  const res = rules[input.name](input.value);
  if (res === true) { clearError(input); return true; }
  input.setAttribute('aria-invalid', 'true');
  const e = errEl(input); e.textContent = t(res); e.dataset.key = res; e.hidden = false;
  return false;
}
const inputs = [$('#t-name'), $('#t-email'), select];
inputs.forEach((i) => {
  i.addEventListener('blur', () => { if (i.value || i.getAttribute('aria-invalid')) validate(i); });
  i.addEventListener('input', () => { if (i.getAttribute('aria-invalid')) validate(i); });
  i.addEventListener('change', () => { if (i.getAttribute('aria-invalid')) validate(i); });
});

function fillBib(b) {
  const c = byId(b.classId);
  const k = KINDS[c.kind];
  $('#bibNum').textContent = b.num;
  $('#bibName').textContent = b.name;
  $('#bibClass').textContent = `${k[lang].name} · ${TYPES[c.type][lang]}`;
  $('#bibWhen').textContent = `${dayOf(c)[lang]}, ${c.time}–${c.end}`;
  $('#bibWhere').textContent = AREAS[c.area][lang];
}
function showForm() { bib.hidden = true; form.hidden = false; }

form.addEventListener('submit', (e) => {
  e.preventDefault(); // demo: nessun invio, nessun salvataggio
  const bad = inputs.filter((i) => !validate(i));
  if (bad.length) { bad[0].focus(); return; }
  const name = $('#t-name').value.trim();
  const idx = CLASSES.findIndex((c) => c.id === select.value);
  lastBooking = { name: name.charAt(0).toUpperCase() + name.slice(1), classId: select.value, num: String(((name.length * 7 + idx * 3) % 88) + 8).padStart(3, '0') };
  fillBib(lastBooking);
  form.hidden = true; bib.hidden = false;
  bib.focus({ preventScroll: true });
  const r = bib.getBoundingClientRect();
  if (r.top < 80 || r.top > window.innerHeight * 0.6) $('#prova').scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth', block: 'start' });
});
$('#bibReset').addEventListener('click', () => {
  form.reset(); inputs.forEach(clearError); lastBooking = null;
  showForm(); $('#t-name').focus({ preventScroll: true });
});

/* ------------------------------------------------- pista legata allo scroll */
const lapRun = $('.lap__run');
const lapNum = $('#lapNum');
const laps = $$('[data-lap]');
const navLinks = { 2: '#programmi', 3: '#orario', 4: '#coach', 5: '#abbonamenti' };
const tracks = $$('[data-track]').map((el) => {
  const run = $('.track__run', el);
  return { el, run, dot: $('.track__dot', el), len: run.getTotalLength(), flip: el.classList.contains('track--flip') };
});
let ticking = false;
let currentLap = 0;
const clamp01 = (n) => Math.min(1, Math.max(0, n));

function onScroll() {
  ticking = false;
  const vh = window.innerHeight;
  const max = document.documentElement.scrollHeight - vh;
  const p = max > 0 ? clamp01(window.scrollY / max) : 0;
  lapRun.style.strokeDashoffset = String(1 - Math.max(p, 0.06));

  let lap = 1;
  for (const s of laps) { if (s.getBoundingClientRect().top <= vh * 0.5) lap = Number(s.dataset.lap); }
  if (lap !== currentLap) {
    currentLap = lap;
    lapNum.textContent = String(lap).padStart(2, '0');
    $$('.nav > a').forEach((a) => {
      if (a.getAttribute('href') === navLinks[lap]) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
    });
  }

  if (reduced()) return;
  for (const tr of tracks) {
    const r = tr.el.getBoundingClientRect();
    if (r.bottom < -40 || r.top > vh + 40) continue;
    const tp = clamp01((vh * 0.98 - r.top) / (vh * 0.8));
    tr.run.style.strokeDashoffset = String(1 - tp);
    const pt = tr.run.getPointAtLength(tp * tr.len);
    const x = (tr.flip ? 1 - pt.x / 1440 : pt.x / 1440) * r.width;
    const y = (pt.y / 200) * r.height;
    tr.dot.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
    tr.dot.style.opacity = tp > 0.02 && tp < 0.985 ? '1' : '0';
  }
}
function requestTick() { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }
function staticTracks() { tracks.forEach((tr) => { tr.run.style.strokeDashoffset = '0'; tr.dot.style.opacity = '0'; }); }
window.addEventListener('scroll', requestTick, { passive: true });
window.addEventListener('resize', requestTick, { passive: true });
reduceMq.addEventListener?.('change', () => { if (reduced()) staticTracks(); requestTick(); });

/* ------------------------------------------------------------- rivelazioni */
function setupReveals() {
  if (reduced() || !('IntersectionObserver' in window)) return;
  const groups = [['.sec__head > *', 0.07], ['.prog', 0.06], ['.coach', 0.09], ['.plan', 0.07], ['.filters > *', 0.05]];
  const els = [];
  groups.forEach(([sel, step]) => {
    const seen = new Map();
    $$(sel).forEach((el) => {
      const i = seen.get(el.parentElement) || 0; seen.set(el.parentElement, i + 1);
      el.classList.add('rv'); el.style.setProperty('--d', `${(i * step).toFixed(2)}s`); els.push(el);
    });
  });
  $$('.trial, .board, .foot__grid').forEach((el) => { el.classList.add('rv'); els.push(el); });
  $$('.coach__fig').forEach((el) => { el.classList.add('rv-img'); els.push(el); });
  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (!en.isIntersecting) return;
      en.target.classList.add('in'); io.unobserve(en.target);
      // dopo l'ingresso l'elemento torna "normale": niente transform residui né ritardi
      setTimeout(() => { if (en.target.classList.contains('rv')) { en.target.classList.remove('rv', 'in'); en.target.style.removeProperty('--d'); } }, 1600);
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });
  els.forEach((el) => io.observe(el));
}

/* -------------------------------------------------------------------- avvio */
collectItalian();
const hadParams = readUrl();
// su telefono si parte da un solo giorno (oggi, o lunedì se è domenica): lista corta invece di 39 righe
if (!hadParams && window.matchMedia('(max-width: 767px)').matches) state.day = todayId || 'lun';
if (lang === 'en') applyLang();
renderSchedule();
syncBurgerLabel();
if (state.day !== 'all') { const c = $(`.chip[data-f="day"][data-v="${state.day}"]`); const row = c.closest('.chips'); row.scrollLeft = Math.max(0, c.offsetLeft - 60); }
if (reduced()) staticTracks();
setupReveals();
onScroll();
const boot = location.hash.match(/^#classe-([a-z]{3}-\d{4})$/);
if (boot && byId(boot[1])) openDrawer(boot[1], false);
