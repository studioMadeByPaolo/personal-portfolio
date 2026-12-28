/* Oddform — page behaviour. Routing, language, kinetic type, mock flows.
   The WebGL sculpture is loaded separately and nothing here depends on it. */

const html = document.documentElement;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const fine = html.classList.contains('fine');

/* ───────── language ───────── */
const i18nNodes = $$('[data-en]');
i18nNodes.forEach((n) => { n._it = n.innerHTML; });
const HOME_TITLE = { it: document.title, en: 'Oddform — Design and creative development studio · Concept by Made by Paolo' };
const DESC = {
  it: $('meta[name="description"]').content,
  en: 'Oddform is a fictional concept by Made by Paolo: the portfolio of a design and creative development studio, with a WebGL sculpture that refolds from one project to the next. No real clients.',
};
const LABELS = {
  it: { nav: 'Principale', sw: 'Vista dei lavori', lang: 'Switch to English', lab: 'Concept di design fittizio di Made by Paolo: torna al Lab', icons: 'Pittogrammi', tide: 'Curva di marea dimostrativa su 24 ore, con due massimi e due minimi', range: 'Ora del giorno' },
  en: { nav: 'Main', sw: 'Work view', lang: 'Passa all’italiano', lab: 'Fictional design concept by Made by Paolo: back to the Lab', icons: 'Pictograms', tide: 'Demo tide curve over 24 hours, with two highs and two lows', range: 'Time of day' },
};
// resolved by the inline script in <head>: ?lang= → saved choice → browser language → Italian
let lang = html.lang === 'en' ? 'en' : 'it';
const urlLang = new URLSearchParams(location.search).get('lang');
const langHooks = [];

function setLang(next, initial) {
  lang = next;
  html.lang = lang;
  if (!initial || lang === 'en') i18nNodes.forEach((n) => { n.innerHTML = lang === 'en' ? n.dataset.en : n._it; });
  const L = LABELS[lang];
  $('.nav').setAttribute('aria-label', L.nav);
  $('.switch').setAttribute('aria-label', L.sw);
  $('#lang').setAttribute('aria-label', L.lang);
  $('#concept-top').setAttribute('aria-label', L.lab);
  $('.icons').setAttribute('aria-label', L.icons);
  $('#tide-t') && ($('#tide-t').textContent = L.tide);
  $('#q-range') && $('#q-range').setAttribute('aria-label', L.range);
  $('meta[name="description"]').content = DESC[lang];
  // one language choice for the whole of madebypaolo.it (key "lang"); saved when chosen here or in the URL
  if (!initial || urlLang === lang) { try { localStorage.setItem('lang', lang); } catch (e) { /* private mode */ } }
  langHooks.forEach((fn) => fn());
  setTitle();
}
$('#lang').addEventListener('click', () => setLang(lang === 'it' ? 'en' : 'it'));

/* ───────── kinetic headline ─────────
   Every letter sits in a slot fixed at its resting width; the glyph inside
   changes width/weight and the following slots are moved with transforms.
   The line box never changes, so the animation causes no layout shift. */
const kin = { chars: [], raf: 0, px: -1, py: -1, ready: false };
const FMAX = 0.5;
function setF(c, f) {
  c.f = f;
  c.g1.style.setProperty('--cw', Math.round(c.w + (c.aw - c.w) * f));
  c.g1.style.setProperty('--cg', Math.round(c.g + (c.ag - c.g) * f));
}
// glyph advance (em) at mix f, from three measured points
const widthAt = (c, f) => { const t = f / FMAX; return t < 0.5 ? c.m[0] + (c.m[1] - c.m[0]) * t * 2 : c.m[1] + (c.m[2] - c.m[1]) * (t - 0.5) * 2; };
function placeKin() {
  let top = null, off = 0;
  for (const c of kin.chars) {
    if (c.top !== top) { top = c.top; off = 0; }
    c.el.style.transform = off ? `translateX(${off.toFixed(4)}em)` : '';
    off += widthAt(c, c.f) - c.m[0];
  }
}
function splitKin(animate) {
  kin.chars = [];
  $$('.kin-line').forEach((line) => {
    const cs = getComputedStyle(line);
    const w = parseFloat(cs.getPropertyValue('--w')) || 100;
    const g = parseFloat(cs.getPropertyValue('--g')) || 700;
    $$('.kin-word', line).forEach((word) => {
      const text = word.textContent;
      word.textContent = '';
      for (const ch of text) {
        const el = document.createElement('span');
        el.className = 'ch';
        const g1 = document.createElement('span');
        g1.className = 'kg';
        g1.textContent = ch;
        el.appendChild(g1);
        word.appendChild(el);
        kin.chars.push({ el, g1, w, g, aw: w < 100 ? 150 : 50, ag: g < 500 ? 900 : 260, f: 0, m: [0, 0, 0] });
      }
    });
  });
  // measure three widths per glyph, then pin every slot to its resting width
  html.classList.add('kin-measuring');
  const fs = (c) => parseFloat(getComputedStyle(c.el).fontSize);
  [FMAX, FMAX / 2, 0].forEach((f, i) => {
    kin.chars.forEach((c) => setF(c, f));
    kin.chars.forEach((c) => { c.m[2 - i] = c.g1.getBoundingClientRect().width / fs(c); });
  });
  kin.chars.forEach((c) => { c.el.style.width = c.m[0].toFixed(4) + 'em'; });
  kin.chars.forEach((c) => { const r = c.el.getBoundingClientRect(); c.top = Math.round(r.top + scrollY); c.x = r.left + r.width / 2 + scrollX; c.y = r.top + r.height / 2 + scrollY; c.size = r.height; });
  if (animate && !reduced.matches) {
    kin.chars.forEach((c) => setF(c, FMAX * 0.8));
    placeKin();
    void document.body.offsetWidth;
    html.classList.remove('kin-measuring');
    requestAnimationFrame(() => requestAnimationFrame(() => {
      html.classList.add('kin-intro');
      kin.chars.forEach((c) => setF(c, 0));
      placeKin();
      setTimeout(() => { html.classList.remove('kin-intro'); kin.ready = true; }, 1150);
    }));
  } else { placeKin(); void document.body.offsetWidth; html.classList.remove('kin-measuring'); kin.ready = true; }
}
function measureKin() {
  kin.chars.forEach((c) => { const r = c.el.getBoundingClientRect(); c.top = Math.round(r.top + scrollY); c.x = r.left + r.width / 2 + scrollX; c.y = r.top + r.height / 2 + scrollY; c.size = r.height; });
}
function kinFrame() {
  kin.raf = 0;
  const px = kin.px + scrollX, py = kin.py + scrollY;
  for (const c of kin.chars) {
    let f = 0;
    if (kin.px >= 0) {
      const dx = (c.x - px) / (c.size * 0.6), dy = (c.y - py) / (c.size * 0.42);
      f = Math.round(Math.exp(-(dx * dx + dy * dy) * 0.5) * FMAX * 50) / 50;
    }
    if (f !== c.f) setF(c, f);
  }
  placeKin();
}
if (fine) {
  const hero = $('.hero');
  hero.addEventListener('pointermove', (e) => {
    if (!kin.ready || reduced.matches || e.pointerType !== 'mouse') return;
    kin.px = e.clientX; kin.py = e.clientY;
    if (!kin.raf) kin.raf = requestAnimationFrame(kinFrame);
  }, { passive: true });
  hero.addEventListener('pointerleave', () => { kin.px = -1; if (kin.ready && !kin.raf) kin.raf = requestAnimationFrame(kinFrame); });
  let rt;
  addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { if (kin.ready && kin.px < 0) { kin.ready = false; relabelKin(); splitKin(false); } }, 200); });
}
// put plain text back into the words (language switch, breakpoint change)
function relabelKin() { $$('.kin-word').forEach((w) => { w.textContent = lang === 'en' ? w.dataset.en : w._it; }); }
langHooks.push(() => { kin.ready = false; relabelKin(); splitKin(false); });

/* ───────── router ───────── */
const VIEWS = { mezzavoce: 'p-mezzavoce', attrezzeria: 'p-attrezzeria', 'quota-marea': 'p-quota-marea' };
const NAMES = { mezzavoce: 'Mezzavoce', attrezzeria: 'Attrezzeria', 'quota-marea': 'Quota Marea' };
const homeEl = $('#home');
const live = $('#live');
let lastProject = null;
let sculpture = null;

const currentView = () => {
  const p = new URLSearchParams(location.search).get('progetto');
  return VIEWS[p] ? p : null;
};
function setTitle() {
  const v = currentView();
  document.title = v ? $('#' + VIEWS[v]).dataset[lang === 'en' ? 'titleEn' : 'titleIt'] : HOME_TITLE[lang];
}
function show(view) {
  homeEl.hidden = !!view;
  for (const k in VIEWS) $('#' + VIEWS[k]).hidden = k !== view;
  if (view) html.dataset.view = view; else delete html.dataset.view;
  $('meta[name="theme-color"]').content = view === 'mezzavoce' ? '#293DFF' : view === 'quota-marea' ? '#181818' : '#F4F3EF';
  setTitle();
  if (view) lastProject = view;
  if (sculpture) sculpture.invalidate();
}
function visibleTitle(slug) {
  return $$(`#home [data-project="${slug}"]`).map((a) => $('.row-t, .card-name', a)).find((el) => el && el.offsetParent);
}
function scrollToHash(hash, smooth) {
  const el = hash && document.getElementById(hash.slice(1));
  if (!el) return false;
  el.scrollIntoView({ behavior: smooth && !reduced.matches ? 'smooth' : 'instant', block: 'start' });
  el.focus({ preventScroll: true });
  return true;
}
/* Swap views. `from` is the element whose title should travel into the new page. */
function transition(view, { y = 0, hash = '', back = false, fromTitle = null } = {}) {
  const prev = html.dataset.view || null;
  const update = () => {
    if (fromTitle) fromTitle.style.viewTransitionName = '';
    show(view);
    if (!(hash && scrollToHash(hash, false))) scrollTo({ top: y, behavior: 'instant' });
    const target = view ? $('#' + VIEWS[view] + ' .p-title') : prev && !hash ? visibleTitle(prev) : null;
    if (target) { target.style.viewTransitionName = 'ptitle'; transition.named = target; }
  };
  const done = () => {
    if (transition.named) { transition.named.style.viewTransitionName = ''; transition.named = null; }
    html.classList.remove('vt-back');
    if (view) {
      $('#' + VIEWS[view] + ' .p-title').focus({ preventScroll: true });
      live.textContent = (lang === 'en' ? 'Case study: ' : 'Caso studio: ') + NAMES[view];
    } else if (!hash) {
      const link = prev && $$(`#home [data-project="${prev}"]`).find((a) => a.offsetParent);
      if (link) link.focus({ preventScroll: true });
      live.textContent = lang === 'en' ? 'Back to the work list' : 'Di nuovo all’elenco dei lavori';
    }
  };
  if (prev === view) { update(); done(); return; }
  if (!document.startViewTransition || reduced.matches) { update(); done(); return; }
  if (!fromTitle && prev) fromTitle = $('#' + VIEWS[prev] + ' .p-title');
  if (fromTitle) fromTitle.style.viewTransitionName = 'ptitle';
  html.classList.toggle('vt-back', back);
  const vt = document.startViewTransition(update);
  vt.finished.then(done, done);
}
function navigate(view, opts = {}) {
  history.replaceState({ ...(history.state || {}), y: scrollY }, '');
  const url = location.pathname + (view ? `?progetto=${view}` : '') + (opts.hash || '');
  history.pushState({ y: 0 }, '', url);
  transition(view, opts);
}
try { history.scrollRestoration = 'manual'; } catch (e) { /* older browsers */ }

document.addEventListener('click', (e) => {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const a = e.target.closest('a');
  if (!a) return;
  if (a.dataset.project) {
    e.preventDefault();
    navigate(a.dataset.project, { fromTitle: $('.row-t, .card-name, .p-next-t', a) });
  } else if (a.dataset.nav) {
    e.preventDefault();
    const hash = '#' + a.dataset.nav;
    if (currentView()) navigate(null, { hash, back: true });
    else { history.pushState({ y: scrollY }, '', location.pathname + hash); scrollToHash(hash, true); }
  } else if (a.hasAttribute('data-home')) {
    e.preventDefault();
    if (currentView()) navigate(null, a.classList.contains('back') ? { hash: '#lavori', back: true } : { back: true });
    else { history.pushState({ y: 0 }, '', location.pathname); scrollTo({ top: 0, behavior: reduced.matches ? 'instant' : 'smooth' }); }
  }
});
addEventListener('popstate', (e) => {
  const view = currentView();
  const prev = html.dataset.view || null;
  if (view === prev) { if (!scrollToHash(location.hash, true)) scrollTo({ top: (e.state && e.state.y) || 0, behavior: 'instant' }); return; }
  transition(view, { y: (e.state && e.state.y) || 0, back: !view });
});

/* ───────── works: index / grid ───────── */
const worksBody = $('.works-body');
const worksSlot = $('#works-slot');
const STAGE = { 1: ['Anello', 'cobalt,orange,ink'], 2: ['Rotolo', 'orange,ink,paper'], 3: ['Onda', 'ink,cobalt,paper'] };
function setMode(mode, animate) {
  const apply = () => {
    worksBody.dataset.mode = mode;
    $$('.switch-b').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.viewMode === mode)));
    if (sculpture) sculpture.invalidate();
  };
  try { sessionStorage.setItem('oddform-mode', mode); } catch (e) { /* ignore */ }
  if (animate && document.startViewTransition && !reduced.matches) {
    html.classList.add('vt-soft');
    document.startViewTransition(apply).finished.finally(() => html.classList.remove('vt-soft'));
  } else apply();
}
$$('.switch-b').forEach((b) => b.addEventListener('click', () => setMode(b.dataset.viewMode, true)));
function stage(shape) {
  const s = STAGE[shape];
  if (!s) return;
  worksSlot.dataset.shape = shape;
  worksSlot.dataset.colors = s[1];
  $('#stage-name').textContent = s[0];
  if (sculpture) sculpture.invalidate();
}
$$('#works-index .row').forEach((row) => {
  row.addEventListener('pointerenter', () => stage(row.dataset.shape));
  row.addEventListener('focus', () => stage(row.dataset.shape));
});

/* cursor label on project links, fine pointers only */
if (fine) {
  const cur = $('#cursor');
  let on = false;
  addEventListener('pointermove', (e) => {
    const hit = e.target.closest && e.target.closest('.row, .card a');
    if (hit) cur.style.transform = `translate(${e.clientX + 16}px, ${e.clientY + 18}px)`;
    if (!!hit !== on) { on = !!hit; cur.classList.toggle('on', on); }
  }, { passive: true });
  addEventListener('scroll', () => { if (on) { on = false; cur.classList.remove('on'); } }, { passive: true });
}

/* ───────── Mezzavoce: dynamics → width ───────── */
const DYN = [['pp', 'pianissimo', 50, 200], ['p', 'piano', 68, 380], ['mp', 'mezzopiano', 86, 520], ['mf', 'mezzoforte', 104, 660], ['f', 'forte', 126, 790], ['ff', 'fortissimo', 150, 900]];
const dyn = $('#dyn');
function setDyn() {
  const d = DYN[+dyn.value];
  const word = $('#dyn-word');
  word.style.setProperty('--cw', d[2]);
  word.style.setProperty('--cg', d[3]);
  $('#dyn-out').textContent = `${d[0]} — ${d[1]}`;
  dyn.setAttribute('aria-valuetext', d[1]);
}
dyn.addEventListener('input', setDyn);
setDyn();

/* ───────── Quota Marea: demo tide ───────── */
const tide = $('#tide');
const NS = 'http://www.w3.org/2000/svg';
const level = (t) => 0.25 + 0.5 * Math.cos((2 * Math.PI * (t - 372)) / 745) + 0.09 * Math.cos((2 * Math.PI * (t - 330)) / 1440);
const TX = (t) => (t / 1440) * 1000;
const TY = (v) => 250 - v * 250;
let tideT = 300;
(function buildTide() {
  const el = (n, a) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); tide.appendChild(e); return e; };
  let d = '';
  const ext = [];
  for (let t = 0; t <= 1440; t += 10) {
    d += `${t ? 'L' : 'M'}${TX(t).toFixed(1)} ${TY(level(t)).toFixed(1)}`;
    if (t > 0 && t < 1440) { const a = level(t - 10), b = level(t), c = level(t + 10); if ((b > a && b >= c) || (b < a && b <= c)) ext.push(t); }
  }
  tide.setAttribute('viewBox', '0 0 1000 360');
  el('path', { d: `${d}L1000 360L0 360Z`, fill: '#293DFF', opacity: '.42' });
  for (let i = 1; i < 5; i++) el('path', { d: d, fill: 'none', stroke: '#293DFF', 'stroke-width': '1.5', transform: `translate(0 ${i * 16})`, opacity: String(0.9 - i * 0.17) });
  el('path', { d: 'M0 250H1000', stroke: '#F4F3EF', 'stroke-width': '1', 'stroke-dasharray': '2 8', opacity: '.6' });
  el('path', { d, fill: 'none', stroke: '#F4F3EF', 'stroke-width': '2.5', 'vector-effect': 'non-scaling-stroke' });
  ext.forEach((t) => el('circle', { cx: TX(t), cy: TY(level(t)), r: 7, fill: '#F76C33' }));
  el('path', { id: 'tide-line', d: 'M0 0V360', stroke: '#F76C33', 'stroke-width': '1.5', 'vector-effect': 'non-scaling-stroke' });
  el('circle', { id: 'tide-dot', r: 11, fill: '#181818', stroke: '#F4F3EF', 'stroke-width': '3' });
  const range = document.createElement('input');
  range.type = 'range'; range.id = 'q-range'; range.className = 'q-range'; range.min = 0; range.max = 1430; range.step = 10; range.value = tideT;
  tide.after(range);
  range.addEventListener('input', () => setTide(+range.value));
  const fromPointer = (e) => {
    const r = tide.getBoundingClientRect();
    setTide(Math.round((Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * 1430) / 10) * 10);
  };
  tide.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse' || e.buttons) fromPointer(e); });
  tide.addEventListener('pointerdown', fromPointer);
})();
function setTide(t) {
  tideT = t;
  const v = level(t);
  $('#tide-line').setAttribute('transform', `translate(${TX(t)} 0)`);
  const dot = $('#tide-dot'); dot.setAttribute('cx', TX(t)); dot.setAttribute('cy', TY(v));
  const s = (v < 0 ? '−' : '+') + Math.abs(v).toFixed(2);
  $('#q-val').textContent = lang === 'en' ? s : s.replace('.', ',');
  const hh = String(Math.floor(t / 60)).padStart(2, '0'), mm = String(t % 60).padStart(2, '0');
  $('#q-t').textContent = `${hh}:${mm}`;
  const up = level(t + 10) > v;
  $('#q-trend').textContent = lang === 'en' ? (up ? 'rising' : 'falling') : up ? 'in salita' : 'in discesa';
  const range = $('#q-range');
  if (+range.value !== t) range.value = t;
  range.setAttribute('aria-valuetext', `${hh}:${mm}, ${s} m`);
  $('.spread').style.setProperty('--lvl', ((v + 0.35) / 1.2).toFixed(3));
}
langHooks.push(() => setTide(tideT));

/* ───────── contact: local mock ───────── */
const form = $('#form');
const sent = $('#sent');
const checks = [
  ['#f-name', '#e-name', (v) => v.trim().length > 0],
  ['#f-mail', '#e-mail', (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim())],
  ['#f-msg', '#e-msg', (v) => v.trim().length > 0],
];
function validate(only) {
  let first = null;
  for (const [f, e, ok] of checks) {
    const field = $(f), err = $(e);
    if (only && field !== only) continue;
    const good = ok(field.value);
    err.hidden = good;
    if (good) { field.removeAttribute('aria-invalid'); field.removeAttribute('aria-describedby'); }
    else { field.setAttribute('aria-invalid', 'true'); field.setAttribute('aria-describedby', err.id); first = first || field; }
  }
  return first;
}
// Errors clear while typing, not on blur: a blur caused by pressing the submit button would remove an error line,
// move the button up between mousedown and mouseup, and the click would be lost.
checks.forEach(([f]) => $(f).addEventListener('input', (e) => { if (e.target.hasAttribute('aria-invalid')) validate(e.target); }));
form.addEventListener('submit', (e) => {
  e.preventDefault(); // nothing is ever sent anywhere
  const bad = validate();
  if (bad) { bad.focus(); return; }
  $('#sent-name').textContent = $('#f-name').value.trim();
  form.hidden = true; sent.hidden = false;
  sent.focus({ preventScroll: true });
  sent.scrollIntoView({ block: 'nearest', behavior: reduced.matches ? 'instant' : 'smooth' });
});
$('#again').addEventListener('click', () => { form.reset(); sent.hidden = true; form.hidden = false; $('#f-name').focus(); });

/* ───────── reveals ───────── */
if ('IntersectionObserver' in window && !reduced.matches) {
  const io = new IntersectionObserver((es) => es.forEach((en) => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } }), { rootMargin: '0px 0px -8% 0px' });
  $$('.reveal').forEach((n) => io.observe(n));
} else $$('.reveal').forEach((n) => n.classList.add('in'));

/* ───────── boot ───────── */
setLang(lang, true);
try { if (sessionStorage.getItem('oddform-mode') === 'grid') setMode('grid', false); } catch (e) { /* ignore */ }
show(currentView());
if (!currentView() && location.hash) scrollToHash(location.hash, false);
const bootKin = () => splitKin(!currentView());
if (document.fonts && document.fonts.ready) document.fonts.ready.then(bootKin); else bootKin();

if (html.classList.contains('gl')) {
  import('./sculpture.js').then(({ createSculpture }) => {
    sculpture = createSculpture($('#piega'), { continuous: !reduced.matches, instant: reduced.matches });
    if (!sculpture) { html.classList.remove('gl'); return; }
    window.__oddformSculpture = sculpture;
    reduced.addEventListener('change', () => sculpture.setContinuous(!reduced.matches));
  }).catch(() => html.classList.remove('gl'));
}
