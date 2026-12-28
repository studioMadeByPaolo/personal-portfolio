// Forma Studio — page behaviour. The 3D scene (./scene.js, three.js, the model) is fetched after
// first paint and never blocks the page; everything here keeps working without it (static stills
// take over).
import { CATALOGUE, DEFAULTS, getCanvases } from './textures.js?v=2';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const params = new URLSearchParams(location.search);

/* ---------- language ---------- */
let lang = 'it';
const T = (it, en) => (lang === 'en' ? en : it);
const metaDesc = $('meta[name="description"]');
const META = {
  it: { title: document.title, desc: metaDesc.content },
  en: { title: 'Forma Studio — Architecture and interiors studio concept · Made by Paolo', desc: 'Forma Studio is a design concept for an imaginary architecture studio: a 3D pavilion to walk through by scrolling, changing materials and time of day. A demo project by Made by Paolo; the studio does not exist.' },
};
function setLang(l, persist = true) {
  lang = l;
  document.documentElement.lang = l;
  document.title = META[l].title;
  metaDesc.content = META[l].desc;
  for (const el of $$('[data-en]')) {
    if (el.dataset.it === undefined) el.dataset.it = el.innerHTML;
    el.innerHTML = l === 'en' ? el.dataset.en : el.dataset.it;
  }
  for (const a of ['aria-label', 'alt', 'placeholder']) {
    const key = 'en' + a.replace(/(^|-)(\w)/g, (_, __, c) => c.toUpperCase());
    for (const el of $$(`[data-en-${a}]`)) {
      const store = 'it' + key.slice(2);
      if (el.dataset[store] === undefined) el.dataset[store] = el.getAttribute(a) || '';
      el.setAttribute(a, l === 'en' ? el.dataset[key] : el.dataset[store]);
    }
  }
  const [it, en] = $$('#lang span');
  it.classList.toggle('on', l === 'it'); en.classList.toggle('on', l === 'en');
  if (persist) { try { localStorage.setItem('lang', l); } catch (e) { /* private mode */ } }
  refreshHud(); refreshState();
}
$('#lang').addEventListener('click', () => setLang(lang === 'it' ? 'en' : 'it'));

/* ---------- header ---------- */
const burger = $('#burger'), nav = $('#nav');
function menu(open) {
  nav.classList.toggle('open', open);
  burger.setAttribute('aria-expanded', String(open));
}
burger.addEventListener('click', () => menu(burger.getAttribute('aria-expanded') !== 'true'));
nav.addEventListener('click', (e) => { if (e.target.closest('a')) menu(false); });
addEventListener('keydown', (e) => { if (e.key === 'Escape') menu(false); });

/* ---------- experience ---------- */
const xp = $('#xp'), stage = $('#stage'), canvas = $('#scene'), stills = $('#stills');
const steps = $$('[data-station]');
const overlayMQ = matchMedia('(min-width: 1024px), (orientation: landscape) and (min-width: 640px) and (max-height: 560px)');
const PRESETS = [[8.5, 'mattino'], [12.5, 'mezzogiorno'], [16, 'pomeriggio'], [19.9, 'sera']];
const state = { ...DEFAULTS, hour: 16, view: 'wall', bp: false };
let scene = null, isStatic = false, progress = 0;

const smooth = (t, a, b) => { const x = Math.max(0, Math.min(1, (t - a) / (b - a))); return x * x * (3 - 2 * x); };
function computeProgress() {
  const vh = innerHeight;
  const top0 = overlayMQ.matches ? 0 : stage.getBoundingClientRect().bottom;
  const avail = Math.max(120, vh - top0);
  const ref = top0 + avail / 2;
  const anchors = steps.map((s) => { const r = s.getBoundingClientRect(); return r.top + Math.min(r.height, avail) / 2; });
  if (ref <= anchors[0]) return 0;
  for (let i = 0; i < anchors.length - 1; i++) {
    if (ref < anchors[i + 1]) {
      const f = (ref - anchors[i]) / (anchors[i + 1] - anchors[i]);
      return reduced ? i + Math.round(f) : i + smooth(f, 0.2, 0.86);
    }
  }
  return anchors.length - 1;
}

const fmtHour = (h) => `${String(Math.floor(h)).padStart(2, '0')}:${String(Math.round((h % 1) * 60)).padStart(2, '0')}`;
const VIEWS = [
  ['V/01', 'Assonometria sud-est', 'South-east axonometric'],
  ['V/02', 'Soglia · la corte', 'Threshold · the court'],
  ['V/03', 'Interno I · soggiorno', 'Interior I · living room'],
  ['V/04', 'Interno II · camino', 'Interior II · fireplace'],
];
function refreshHud() {
  let i = Math.round(progress);
  if (state.view === 'axon') i = 0; else if (state.view === 'living') i = 2;
  const v = VIEWS[i];
  $('#hud-n').textContent = v[0];
  $('#hud-name').textContent = T(v[1], v[2]);
  const studio = i === 0 && state.view !== 'axon';
  $('#hud-time').textContent = studio ? T('Luce di studio', 'Studio light') : T('Ore ', '') + fmtHour(state.hour);
  $$('#hud-rail i').forEach((el, k) => el.classList.toggle('on', k <= Math.round(progress)));
}

/* static stills (no WebGL, save-data, ?static) */
function stillSrc(i) {
  if (i === 1) return 'img/stills/s1.webp?v=2';
  if (i === 2) return 'img/stills/s2.webp?v=2';
  const preset = PRESETS.reduce((a, b) => (Math.abs(b[0] - state.hour) < Math.abs(a[0] - state.hour) ? b : a));
  return `img/stills/s3-${state.floor}-${state.wall}-${preset[1]}.webp?v=2`;
}
let stillShown = '';
function refreshStill() {
  if (!isStatic) return;
  const i = Math.round(progress);
  const src = i === 0 ? '' : stillSrc(i);
  if (src === stillShown) return;
  stillShown = src;
  const old = $$('img', stills);
  if (!src) { old.forEach((o) => { o.classList.remove('on'); setTimeout(() => o.remove(), 700); }); return; }
  const img = new Image();
  img.alt = ''; img.decoding = 'async';
  img.onload = () => {
    if (stillShown !== src) return;
    stills.appendChild(img);
    requestAnimationFrame(() => requestAnimationFrame(() => img.classList.add('on')));
    setTimeout(() => old.forEach((o) => o.remove()), 700);
  };
  img.src = src;
}

let ticking = false;
function onScroll() {
  if (ticking) return;
  ticking = true;
  requestAnimationFrame(() => {
    ticking = false;
    const p = computeProgress();
    if (state.view !== 'wall' && p < 2.5) setView('wall', false); // leaving the study hands the camera back to the scroll
    progress = p;
    if (scene) scene.setProgress(p);
    refreshHud(); refreshStill();
  });
}
addEventListener('scroll', onScroll, { passive: true });
addEventListener('resize', onScroll);

const idle = window.requestIdleCallback ? (fn) => requestIdleCallback(fn, { timeout: 1500 }) : (fn) => setTimeout(fn, 60);

/* ---------- study controls ---------- */
const hourInput = $('#hour'), hourOut = $('#hour-out'), bpInput = $('#bp'), resetBtn = $('#reset'), stateLine = $('#state');
const name = (group, id) => { const o = CATALOGUE[group].options.find((x) => x.id === id); return T(o.it, o.en); };
function refreshState() {
  if (!stateLine) return;
  const dirty = state.floor !== DEFAULTS.floor || state.wall !== DEFAULTS.wall || state.joinery !== DEFAULTS.joinery || Math.abs(state.hour - 16) > 0.05 || state.bp || state.view !== 'wall';
  resetBtn.disabled = !dirty;
  stateLine.textContent = `${name('floor', state.floor)} · ${name('wall', state.wall)} · ${name('joinery', state.joinery)} · ${T('ore', 'at')} ${fmtHour(state.hour)}`;
  hourOut.textContent = fmtHour(state.hour);
  hourInput.setAttribute('aria-valuetext', fmtHour(state.hour));
  for (const b of $$('[data-hour]')) b.setAttribute('aria-pressed', String(Math.abs(+b.dataset.hour - state.hour) < 0.06));
  for (const b of $$('[data-view]')) b.setAttribute('aria-pressed', String(b.dataset.view === state.view));
}
function setMaterial(group, id) {
  state[group] = id;
  const input = $(`input[name="${group}"][value="${id}"]`);
  if (input) input.checked = true;
  if (scene) scene.setMaterial(group, id);
  refreshState(); refreshStill();
}
function setHour(h, animate) {
  state.hour = h;
  hourInput.value = h;
  if (scene) scene.setHour(h, animate);
  refreshState(); refreshHud(); refreshStill();
}
function setView(v, user = true) {
  state.view = v;
  if (scene) scene.setView(v === 'wall' ? null : v);
  refreshState(); if (user) refreshHud();
}
for (const group of Object.keys(DEFAULTS)) {
  for (const input of $$(`input[name="${group}"]`)) input.addEventListener('change', () => setMaterial(group, input.value));
}
hourInput.addEventListener('input', () => setHour(+hourInput.value, false));
for (const b of $$('[data-hour]')) b.addEventListener('click', () => setHour(+b.dataset.hour, true));
for (const b of $$('[data-view]')) b.addEventListener('click', () => setView(b.dataset.view));
bpInput.addEventListener('change', () => { state.bp = bpInput.checked; if (scene) scene.setBlueprint(state.bp); refreshState(); });
resetBtn.addEventListener('click', () => {
  for (const g of Object.keys(DEFAULTS)) setMaterial(g, DEFAULTS[g]);
  setHour(16, true); setView('wall');
  bpInput.checked = false; state.bp = false; if (scene) scene.setBlueprint(false);
  refreshState();
  stateLine.textContent = T('Ripristinato: ', 'Reset: ') + stateLine.textContent;
});
$('#controls').addEventListener('submit', (e) => e.preventDefault());

// Swatches are painted from the very canvases that texture the 3D model. Each one is a few
// milliseconds of canvas work, so they are painted one per idle slice instead of all at once.
function paintSwatches() {
  const jobs = $$('.mat').flatMap((fs) => $$('input', fs).map((input) => [fs.dataset.group, input]));
  const next = () => {
    const job = jobs.shift();
    if (!job) return;
    const [group, input] = job;
    const cv = input.parentElement.querySelector('canvas');
    const src = getCanvases(group, input.value).color;
    const s = src.width * 0.62;
    cv.getContext('2d').drawImage(src, 0, 0, s, s * cv.height / cv.width, 0, 0, cv.width, cv.height);
    idle(next);
  };
  idle(next);
}

/* ---------- boot the scene ---------- */
function hasWebGL() {
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (e) { return false; }
}
function goStatic() {
  isStatic = true; scene = null;
  stage.classList.add('static'); stage.classList.remove('live'); xp.classList.add('is-static');
  for (const el of $$('fieldset[data-group="joinery"] input, .view button, #bp, #hour')) el.disabled = true;
  if (!PRESETS.some((p) => Math.abs(p[0] - state.hour) < 0.06)) setHour(16, false);
  refreshStill();
}
/**
 * Fetches the gzip copy when the browser can inflate it natively, the plain .glb otherwise.
 * The CDN is not known to compress model/gltf-binary, so the build ships its own gzip.
 */
async function fetchModel(url) {
  if ('DecompressionStream' in window) {
    try {
      const res = await fetch(url + '.gz');
      if (res.ok) {
        const bytes = await res.arrayBuffer();
        const head = new Uint8Array(bytes, 0, 2);
        // a server that adds Content-Encoding to .gz files has already inflated it
        if (head[0] !== 0x1f || head[1] !== 0x8b) return bytes;
        return await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
      }
    } catch (e) { /* fall through to the plain file */ }
  }
  const res = await fetch(url);
  if (!res.ok) throw new Error(`model: HTTP ${res.status}`);
  return res.arrayBuffer();
}

async function boot() {
  const lowMem = navigator.deviceMemory && navigator.deviceMemory <= 2;
  const saveData = navigator.connection && navigator.connection.saveData;
  if (params.has('static') || lowMem || saveData || !hasWebGL()) { goStatic(); return; }
  try {
    // code and model in parallel; neither is on the critical path of the page
    const [mod, model] = await Promise.all([import('./scene.js?v=3'), fetchModel('models/pavilion.glb')]);
    const coarse = matchMedia('(pointer: coarse)').matches || innerWidth < 900;
    const box = () => { const r = stage.getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height)]; };
    const [width, height] = box();
    scene = await mod.createScene({
      canvas, model, width, height, labelLayer: $('#labels'), reduced, lowPower: coarse, offset: overlayMQ.matches,
      onFirstFrame() { stage.classList.add('live'); },
    });
    scene.onLost = goStatic;
    new ResizeObserver(() => scene && scene.resize(...box())).observe(stage);
    overlayMQ.addEventListener('change', () => { scene && scene.setOffset(overlayMQ.matches); onScroll(); });
    // no frames while the experience is off screen or the tab is in the background
    let onScreen = true;
    const wake = () => scene && scene.setActive(onScreen && !document.hidden);
    new IntersectionObserver((es) => { onScreen = es[0].isIntersecting; wake(); }, { rootMargin: '100px' }).observe(xp);
    document.addEventListener('visibilitychange', wake);
    progress = computeProgress();
    scene.setProgress(progress); scene.snap();
    for (const g of Object.keys(DEFAULTS)) if (state[g] !== DEFAULTS[g]) scene.setMaterial(g, state[g]);
    if (state.hour !== 16) scene.setHour(state.hour, false);
    if (state.bp) scene.setBlueprint(true);
    window.__forma = { scene, state };
  } catch (err) {
    console.warn('Forma: 3D non disponibile, passo alle viste statiche.', err);
    goStatic();
  }
}

/* concept marker: while the 3D stage is on screen it waits in a top corner (see css), off the cards and the study controls */
if ('IntersectionObserver' in window) {
  let inXp = true;
  const place = () => document.body.classList.toggle('marker-up', inXp);
  new IntersectionObserver((es) => { inXp = es[0].isIntersecting; place(); }, { rootMargin: '-45% 0px -45% 0px' }).observe(xp);
}

/* ---------- reveals ---------- */
if ('IntersectionObserver' in window) {
  const io = new IntersectionObserver((es) => {
    for (const e of es) if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
  }, { rootMargin: '0px 0px -12% 0px', threshold: 0.12 });
  $$('.reveal, .rise').forEach((el) => io.observe(el));
  const here = new IntersectionObserver((es) => {
    for (const e of es) if (e.isIntersecting) {
      const id = e.target.id === 'xp' ? null : e.target.id;
      $$('.nav a').forEach((a) => a.classList.toggle('here', id ? a.getAttribute('href') === '#' + id : false));
    }
  }, { rootMargin: '-45% 0px -50% 0px' });
  $$('#xp, #progetti, #metodo, #contatti').forEach((el) => here.observe(el));
} else $$('.reveal, .rise').forEach((el) => el.classList.add('in'));

// tactile: images lean a few pixels toward the pointer
if (!reduced && matchMedia('(hover: hover) and (pointer: fine)').matches) {
  for (const f of $$('.reveal')) {
    f.addEventListener('pointermove', (e) => {
      const r = f.getBoundingClientRect();
      f.style.setProperty('--mx', (((e.clientX - r.left) / r.width - 0.5) * -14).toFixed(1) + 'px');
      f.style.setProperty('--my', (((e.clientY - r.top) / r.height - 0.5) * -14).toFixed(1) + 'px');
    });
    f.addEventListener('pointerleave', () => { f.style.setProperty('--mx', '0px'); f.style.setProperty('--my', '0px'); });
  }
}

/* ---------- inquiry (local mock) ---------- */
const form = $('#inquiry'), done = $('#done'), areaOut = $('#area-out');
$('#f-area').addEventListener('input', (e) => { areaOut.textContent = e.target.value + ' m²'; });
function check(input, errId, ok) {
  const err = $(errId);
  input.setAttribute('aria-invalid', String(!ok));
  if (ok) { input.removeAttribute('aria-describedby'); err.hidden = true; } else { input.setAttribute('aria-describedby', errId.slice(1)); err.hidden = false; }
  return ok;
}
form.addEventListener('submit', (e) => {
  e.preventDefault();
  const n = $('#f-name'), m = $('#f-mail'), msg = $('#f-msg');
  const a = check(n, '#e-name', n.value.trim().length > 1);
  const b = check(m, '#e-mail', /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(m.value.trim()));
  const c = check(msg, '#e-msg', msg.value.trim().length > 9);
  if (!(a && b && c)) { (a ? (b ? msg : m) : n).focus(); return; }
  const kind = $('input[name="kind"]:checked').nextElementSibling.textContent;
  const place = $('#f-place').value.trim();
  const sum = $('#done-sum');
  sum.textContent = T(
    `${n.value.trim()}, avremmo ricevuto la tua richiesta per «${kind}»${place ? ' a ' + place : ''}, circa ${$('#f-area').value} m². Ti avremmo risposto a ${m.value.trim()}.`,
    `${n.value.trim()}, we would have received your inquiry for “${kind}”${place ? ' in ' + place : ''}, about ${$('#f-area').value} m². We would have replied to ${m.value.trim()}.`);
  form.hidden = true; done.hidden = false; done.focus();
});
$('#again').addEventListener('click', () => {
  form.reset(); areaOut.textContent = '120 m²';
  for (const el of $$('[aria-invalid]', form)) el.removeAttribute('aria-invalid');
  for (const el of $$('.err', form)) el.hidden = true;
  done.hidden = true; form.hidden = false; $('#f-name').focus();
});

/* concept marker: step aside whenever it would sit on a control or on a line of text */
{
  const pill = $('.concept');
  const CONTROLS = 'a[href], button, input, select, textarea, summary, [role="button"], [tabindex="0"]';
  const range = document.createRange();
  let queued = false, later = 0;
  const check = () => {
    queued = false;
    const p = pill.getBoundingClientRect();
    // 9px: the marker's tap area reaches that far past its box
    const touches = (r) => r.width >= 2 && r.right >= p.left - 9 && r.left <= p.right + 9 && r.bottom >= p.top - 9 && r.top <= p.bottom + 9;
    const inked = (n) => { range.selectNodeContents(n); return Array.from(range.getClientRects()).some(touches); };
    let hit = false;
    for (const el of document.body.querySelectorAll('*')) {
      if (pill.contains(el) || !touches(el.getBoundingClientRect())) continue;
      const own = el.matches(CONTROLS) || Array.from(el.childNodes).some((n) => n.nodeType === 3 && n.nodeValue.trim() && inked(n));
      if (!own) continue;
      if (el.checkVisibility && !el.checkVisibility({ visibilityProperty: true, opacityProperty: true })) continue;
      hit = true; break;
    }
    pill.classList.toggle('is-aside', hit);
  };
  const queue = () => {
    if (!queued) { queued = true; requestAnimationFrame(check); }
    clearTimeout(later); later = setTimeout(check, 180);
  };
  addEventListener('scroll', queue, { passive: true });
  // text that slides in on reveal reaches its place after the scroll has stopped: look again then
  addEventListener('transitionend', queue);
  addEventListener('animationend', queue);
  addEventListener('resize', queue);
  addEventListener('click', queue);
  addEventListener('submit', queue);
  addEventListener('load', queue);
  queue();
}

/* ---------- go ---------- */
/* shared with the portfolio: ?lang= (saved) → localStorage 'lang' → browser language → it */
const asked = params.get('lang');
let saved = null;
try { saved = localStorage.getItem('lang'); } catch (e) { /* ignore */ }
if (asked === 'it' || asked === 'en') setLang(asked);
else setLang(saved === 'it' || saved === 'en' ? saved : (/^en/i.test(navigator.language || '') ? 'en' : 'it'), false);
progress = computeProgress();
idle(() => { boot(); paintSwatches(); });
