// Velvet Hour — page behaviour. Text, navigation and booking are plain DOM; the 3D is an enhancement.
const doc = document.documentElement;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (v, a, b) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const params = new URLSearchParams(location.search);
const reduceMQ = matchMedia('(prefers-reduced-motion: reduce)');
const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;

/* ───────── language */
const STEP_LABELS = {
  velluto: { it: ['Versata', "Scorza d'arancia", 'Amarena'], en: ['Pour', 'Orange peel', 'Sour cherry'] },
  ottone: { it: ['Versata', 'Cubo di ghiaccio', 'Scorza di limone'], en: ['Pour', 'Ice cube', 'Lemon peel'] },
  mezzanotte: { it: ['Stecca di ghiaccio', 'Versata e bollicine', 'Rosmarino'], en: ['Ice spear', 'Pour and bubbles', 'Rosemary'] },
  senzafretta: { it: ['Versata', 'Scorza di pompelmo', 'Olio di foglia di fico'], en: ['Pour', 'Grapefruit peel', 'Fig-leaf oil'] },
};
const POSTER_ALT = {
  velluto: { it: "Ora di Velluto servito in coppa, con scorza d'arancia e amarena", en: 'Ora di Velluto in a coupe, with orange peel and a sour cherry' },
  ottone: { it: 'Ottone in tumbler basso, con un cubo di ghiaccio e scorza di limone', en: 'Ottone in a rocks glass, with one ice cube and lemon peel' },
  mezzanotte: { it: 'Mezzanotte Lunga in tumbler alto, con stecca di ghiaccio e rosmarino', en: 'Mezzanotte Lunga in a highball, with an ice spear and rosemary' },
  senzafretta: { it: 'Senza Fretta in bicchiere Nick & Nora, con scorza di pompelmo', en: 'Senza Fretta in a Nick & Nora glass, with grapefruit peel' },
};
const T = {
  it: {
    title: 'Velvet Hour — Cocktail bar · Concept di Made by Paolo',
    desc: $('meta[name="description"]').content,
    doneTitle: (n) => `Posto segnato, ${n}.`,
    doneDetail: (d, t, g, s) => `${d}, ore ${t} · ${g} ${g === '1' ? 'persona' : 'persone'} · ${s}.`,
    seat: { bancone: 'al bancone', divanetto: 'sul divanetto', finestra: 'alla finestra' },
    errDate: 'Scegli una data, da oggi in poi.', errMonday: 'Il lunedì siamo chiusi: scegli un altro giorno.', errName: 'Dicci a che nome tenere il posto.',
  },
  en: {
    title: 'Velvet Hour — Cocktail bar · A concept by Made by Paolo',
    desc: 'Velvet Hour is a fictional cocktail bar: a design concept by Made by Paolo with a 3D counter to walk through, four drinks built in front of you and a demo booking.',
    doneTitle: (n) => `Seat held, ${n}.`,
    doneDetail: (d, t, g, s) => `${d}, ${t} · ${g} ${g === '1' ? 'guest' : 'guests'} · ${s}.`,
    seat: { bancone: 'at the counter', divanetto: 'in a booth', finestra: 'by the window' },
    errDate: 'Pick a date, today or later.', errMonday: 'We are closed on Mondays: please pick another day.', errName: 'Tell us what name to hold the seat under.',
  },
};
let lang = 'it';
const ATTRS = ['aria-label', 'placeholder', 'alt'];
function setLang(next, persist = true) {
  lang = next === 'en' ? 'en' : 'it';
  doc.lang = lang;
  document.title = T[lang].title;
  $('meta[name="description"]').content = T[lang].desc;
  $$('[data-en]').forEach((el) => {
    if (el.dataset.it === undefined) el.dataset.it = el.innerHTML;
    el.innerHTML = lang === 'en' ? el.dataset.en : el.dataset.it;
  });
  ATTRS.forEach((a) => $$(`[data-en-${a}]`).forEach((el) => {
    const k = 'it' + a.replace(/-(\w)/g, (m, c) => c.toUpperCase()).replace(/^\w/, (c) => c.toUpperCase());
    if (el.dataset[k] === undefined) el.dataset[k] = el.getAttribute(a) || '';
    el.setAttribute(a, lang === 'en' ? el.getAttribute(`data-en-${a}`) : el.dataset[k]);
  }));
  $$('#lang span').forEach((s, i) => s.classList.toggle('on', (i === 1) === (lang === 'en')));
  if (persist) { try { localStorage.setItem('lang', lang); } catch (e) { /* private mode */ } }
  renderSteps(); updatePauseLabel(); updatePosterAlt();
  if (!$('#booking-done').hidden && lastBooking) showDone(lastBooking, false);
}
$('#lang').addEventListener('click', () => setLang(lang === 'it' ? 'en' : 'it'));

/* ───────── header + panel */
const top = $('#top'), panel = $('#panel');
$('#panel-menu').innerHTML = $('#menu-body').innerHTML.replace(/ id="[^"]*"/g, '').replace(/ aria-labelledby="[^"]*"/g, '');
$('#panel-open').addEventListener('click', () => { if (panel.showModal) panel.showModal(); else panel.setAttribute('open', ''); });
const closePanel = () => { if (panel.open) panel.close(); };
$('#panel-close').addEventListener('click', closePanel);
panel.addEventListener('click', (e) => { if (e.target === panel || e.target.closest('a[href^="#"]')) closePanel(); });

/* ───────── hero: scroll → three viewpoints */
const hero = $('#arrivo'), stage = $('.hero-stage'), beats = $$('.beat'), stills = $$('.still'), hudBtns = $$('.hud-beats button');
const BEAT_P = [0, 0.5, 1];
let heroP = 0, bar = null, ritual = null, moving = !reduceMQ.matches, heroVisible = true, ritualVisible = false;
const weights = (p) => [1 - smooth(p, 0.1, 0.24), smooth(p, 0.3, 0.42) * (1 - smooth(p, 0.6, 0.72)), smooth(p, 0.8, 0.93)];
const stillW = (p) => [1, smooth(p, 0.2, 0.42), smooth(p, 0.62, 0.86)];

function onScroll() {
  const r = hero.getBoundingClientRect(), span = r.height - innerHeight;
  heroP = span > 0 ? clamp(-r.top / span) : 0;
  const w = weights(heroP);
  beats.forEach((b, i) => {
    b.style.opacity = w[i].toFixed(3);
    b.style.visibility = w[i] > 0.01 ? 'visible' : 'hidden';
    b.style.transform = `translate3d(0, ${((1 - w[i]) * (i === 0 ? -18 : 22)).toFixed(1)}px, 0)`;
  });
  if (!doc.classList.contains('is-live')) { const sw = stillW(heroP); stills.forEach((s, i) => { s.style.opacity = sw[i].toFixed(3); }); }
  const cur = heroP < 0.28 ? 0 : heroP < 0.76 ? 1 : 2;
  hudBtns.forEach((b, i) => { if (i === cur) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
  const cue = $('.hud-cue'); if (cue) cue.style.opacity = heroP < 0.03 ? 1 : 0;
  if (bar) { bar.setProgress(heroP); bar.setLook(smooth(heroP, 0.55, 1) * 0.55); }
  top.classList.toggle('is-solid', r.bottom < 80);
  doc.classList.toggle('in-hero', r.bottom > innerHeight * 0.5);
  // room reveal: the photograph opens up from a letterbox
  const rw = roomWide.getBoundingClientRect();
  if (rw.top < innerHeight && rw.bottom > 0) {
    const k = clamp(1 - rw.top / innerHeight);
    roomWide.style.setProperty('--clip', (12 * (1 - smooth(k, 0.1, 0.85))).toFixed(2) + '%');
    roomWide.style.setProperty('--zoom', (1.12 - 0.12 * smooth(k, 0, 1)).toFixed(3));
  }
  wake();
}
const roomWide = $('.room-wide');
const gotoBeat = (i) => {
  const span = hero.offsetHeight - innerHeight;
  scrollTo({ top: hero.offsetTop + span * BEAT_P[i], behavior: reduceMQ.matches ? 'auto' : 'smooth' });
};
hudBtns.forEach((b) => b.addEventListener('click', () => gotoBeat(+b.dataset.goto)));
// keyboard: focusing something inside a hidden beat brings that beat on stage
beats.forEach((b, i) => b.addEventListener('focusin', () => { if (weights(heroP)[i] < 0.6) gotoBeat(i); }));
addEventListener('scroll', onScroll, { passive: true });
addEventListener('resize', () => { onScroll(); if (bar) bar.resize(); if (ritual) ritual.resize(); });

/* ───────── pause */
const pauseBtn = $('#pause');
function updatePauseLabel() {
  const s = $('span', pauseBtn); if (!s) return;
  const off = pauseBtn.getAttribute('aria-pressed') === 'true';
  s.textContent = lang === 'en' ? (off ? s.dataset.enOff : s.dataset.en) : (off ? s.dataset.itOff : (s.dataset.it || s.textContent));
}
pauseBtn.addEventListener('click', () => {
  moving = !moving;
  pauseBtn.setAttribute('aria-pressed', String(!moving));
  if (bar) bar.setMoving(moving); if (ritual) ritual.setMoving(moving);
  updatePauseLabel(); wake();
});

/* ───────── render loop (one for both canvases, asleep when nothing changes) */
let raf = 0, last = 0, ema = 16, frames = 0, dprStep = 0;
function tick(now) {
  raf = 0;
  const dt = Math.min(0.1, (now - last) / 1000 || 0.016); last = now;
  let again = false;
  if (document.hidden) return;
  if (bar && heroVisible) {
    bar.frame(dt);
    again = again || moving || !bar.settled();
    // adaptive quality: step the pixel ratio down, then hand over to the stills
    ema += (dt * 1000 - ema) * 0.08; frames++;
    if (frames > 80 && ema > 40) { frames = 0; ema = 20; dprStep++; if (dprStep === 1) { bar.setMaxDpr(1); } else if (dprStep === 2) { bar.setMaxDpr(0.75); } else { dropToStills(); } }
  }
  if (ritual && ritualVisible) { ritual.frame(dt); again = again || moving || ritual.busy(); }
  if (again) raf = requestAnimationFrame(tick);
}
function wake() { if (!raf && (bar || ritual)) { last = performance.now(); raf = requestAnimationFrame(tick); } }
document.addEventListener('visibilitychange', wake);

// the second and third stills are only fetched when the live scene is not used
let stillsLoaded = false;
function loadStills() {
  if (stillsLoaded) return; stillsLoaded = true;
  $$('.still [data-srcset]').forEach((e) => { e.srcset = e.dataset.srcset; });
  $$('.still [data-src]').forEach((e) => { e.src = e.dataset.src; });
}
function dropToStills() {
  loadStills();
  if (!bar) return;
  doc.classList.remove('is-live'); bar.dispose(); bar = null; pauseBtn.hidden = !ritual; onScroll();
}

/* ───────── decide: live scene or curated stills */
function wantLive() {
  if (params.get('mode') === 'stills') return false;
  if (params.get('mode') === 'live') return true;
  if (reduceMQ.matches) return false;
  const c = navigator.connection;
  if (c && c.saveData) return false;
  if (navigator.deviceMemory && navigator.deviceMemory <= 2) return false;
  if (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 2) return false;
  return true;
}
let kit = null, barLost = false;
// Runs after first paint and off the critical path: the poster stays up while three.js and the
// models arrive, the scene is built in slices and its shaders compile in the background.
async function startBar() {
  if (!wantLive()) { loadStills(); return; }
  try {
    kit = await import('./kit.js?v=2');
    if (!kit.webglAvailable()) { loadStills(); return; }
    const [{ createBarScene }, models] = await Promise.all([import('./scene.js?v=2'), import('./glb.js?v=2').then((g) => g.loadModels('models/bar.glb'))]);
    const canvas = $('#bar-canvas');
    const small = Math.min(innerWidth, innerHeight) < 600;
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); barLost = true; dropToStills(); });
    const made = await createBarScene(canvas, models, { maxDpr: small ? 1.25 : 1.5 });
    if (barLost) { made.dispose(); return; }
    bar = made;
    bar.resize(); bar.setMoving(moving); bar.setProgress(heroP, true); bar.setLook(smooth(heroP, 0.55, 1) * 0.55);
    bar.frame(0.016);
    requestAnimationFrame(() => { doc.classList.add('is-live'); pauseBtn.hidden = false; wake(); });
    if (finePointer) stage.addEventListener('pointermove', (e) => { if (bar) { bar.setPointer((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1); wake(); } });
    if (params.has('debug')) window.__vh = { bar, get ritual() { return ritual; }, get ema() { return ema; } };
  } catch (err) { console.warn('[Velvet Hour] 3D non disponibile, restano le immagini.', err); bar = null; doc.classList.remove('is-live'); loadStills(); }
}
new IntersectionObserver((es) => { heroVisible = es[0].isIntersecting; wake(); }).observe(hero);

/* ───────── ritual */
const drinks = $$('.drink'), stepsEl = $('#ritual-steps'), poster = $('#ritual-poster'), replayBtn = $('#replay'), ritualSec = $('#rituale');
let currentDrink = 'velluto', stepNow = 99;
function renderSteps() {
  const labels = STEP_LABELS[currentDrink][lang];
  stepsEl.innerHTML = labels.map((l, i) => `<li class="${i < stepNow ? 'is-done' : i === stepNow ? 'is-now' : ''}">${l}</li>`).join('');
}
function updatePosterAlt() { poster.alt = POSTER_ALT[currentDrink][lang]; }
function onStep(id, i) { if (id !== currentDrink) return; stepNow = i; renderSteps(); }
function selectDrink(id, user = true) {
  currentDrink = id;
  drinks.forEach((d) => { const on = d.dataset.id === id; d.classList.toggle('is-on', on); $('button', d).setAttribute('aria-expanded', String(on)); });
  poster.src = `img/ritual-${id}.webp?v=2`; updatePosterAlt();
  stepNow = 99; renderSteps();
  if (ritual) { ritual.select(id, { instant: reduceMQ.matches || !user }); wake(); }
  if (user) showStage();
}
// below 900px the glass is not sticky: a drink picked further down the list would build off screen
function showStage() {
  const r = $('.ritual-frame').getBoundingClientRect();
  const seen = Math.min(r.bottom, innerHeight) - Math.max(r.top, top.offsetHeight);
  if (seen < r.height * 0.6) $('.ritual-stage').scrollIntoView({ block: 'start', behavior: reduceMQ.matches ? 'auto' : 'smooth' });
}
drinks.forEach((d) => $('button', d).addEventListener('click', () => selectDrink(d.dataset.id)));
$$('.d-notes dd').forEach((dd) => {
  const v = +dd.dataset.v;
  dd.innerHTML = Array.from({ length: 5 }, (_, i) => `<i${i < v ? ' class="f"' : ''}></i>`).join('');
  dd.setAttribute('role', 'img'); dd.setAttribute('aria-label', `${v} / 5`);
});
replayBtn.addEventListener('click', () => { if (ritual) { ritual.replay(); wake(); } });

let ritualStarted = false;
async function startRitual() {
  if (ritualStarted || params.get('mode') === 'stills') return;
  ritualStarted = true;
  const c = navigator.connection;
  if ((c && c.saveData) || (navigator.deviceMemory && navigator.deviceMemory <= 2)) return;
  try {
    kit = kit || await import('./kit.js?v=2');
    if (!kit.webglAvailable()) return;
    const [{ createRitual }, models] = await Promise.all([import('./ritual.js?v=2'), import('./glb.js?v=2').then((g) => g.loadModels('models/ritual.glb'))]);
    const canvas = $('#ritual-canvas');
    ritual = createRitual(canvas, models, { maxDpr: 1.5, onStep });
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); ritualSec.classList.remove('ritual-live'); ritual = null; replayBtn.hidden = true; });
    ritual.setMoving(moving);
    await ritual.select(currentDrink, { instant: true });
    await ritual.compile();
    ritual.frame(0.016);
    ritualSec.classList.add('ritual-live');
    replayBtn.hidden = reduceMQ.matches; if (!reduceMQ.matches) pauseBtn.hidden = false;
    if (!reduceMQ.matches) { firstRunPending = true; maybeFirstRun(); }
    if (finePointer) $('.ritual-frame').addEventListener('pointermove', (e) => {
      const r = e.currentTarget.getBoundingClientRect();
      if (ritual) { ritual.setPointer(((e.clientX - r.left) / r.width) * 2 - 1, ((e.clientY - r.top) / r.height) * 2 - 1); wake(); }
    });
    $('.ritual-frame').addEventListener('pointerleave', () => { if (ritual) ritual.setPointer(0, 0); });
    wake();
  } catch (err) { console.warn('[Velvet Hour] rituale 3D non disponibile, restano le immagini.', err); ritual = null; }
}
let firstRunPending = false, frameInView = false;
function maybeFirstRun() { if (firstRunPending && frameInView && ritual) { firstRunPending = false; ritual.select(currentDrink); wake(); } }
new IntersectionObserver((es) => { if (es[0].isIntersecting) startRitual(); }, { rootMargin: '600px 0px' }).observe(ritualSec);
new IntersectionObserver((es) => { ritualVisible = es[0].isIntersecting; frameInView = es[0].intersectionRatio > 0.45; maybeFirstRun(); wake(); }, { threshold: [0, 0.45] }).observe($('.ritual-frame'));

/* ───────── reveals */
$$('.sec-head, .drinks, .m-group, .room-text, .room-fig, .visit-info, .visit-form').forEach((el) => el.setAttribute('data-reveal', ''));
const revealIO = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('is-in'); revealIO.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
$$('[data-reveal]').forEach((el) => revealIO.observe(el));

/* nav: mark the current section */
const navLinks = $$('.top-nav a');
const secIO = new IntersectionObserver((es) => es.forEach((e) => {
  if (e.isIntersecting) navLinks.forEach((a) => { if (a.getAttribute('href') === '#' + e.target.id) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
}), { rootMargin: '-45% 0px -50% 0px' });
$$('main > section').forEach((s) => secIO.observe(s));

/* ───────── booking (local mock: nothing leaves the page) */
const form = $('#booking'), done = $('#booking-done'), fDate = $('#f-date'), fName = $('#f-name'), fErr = $('#form-error');
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const today = new Date(); let first = new Date(today); first.setDate(first.getDate() + 1); if (first.getDay() === 1) first.setDate(first.getDate() + 1);
fDate.min = iso(today); fDate.value = iso(first);
let lastBooking = null;
function showDone(b, focus = true) {
  const d = new Date(b.date + 'T12:00:00');
  const when = new Intl.DateTimeFormat(lang === 'en' ? 'en-GB' : 'it-IT', { weekday: 'long', day: 'numeric', month: 'long' }).format(d);
  $('#done-title').textContent = T[lang].doneTitle(b.name);
  $('#done-detail').textContent = T[lang].doneDetail(when.charAt(0).toUpperCase() + when.slice(1), b.time, b.guests, T[lang].seat[b.seat]);
  form.hidden = true; done.hidden = false;
  if (focus) done.focus();
}
form.addEventListener('submit', (e) => {
  e.preventDefault();
  const fd = new FormData(form), b = Object.fromEntries(fd.entries());
  b.name = (b.name || '').trim();
  let err = '', bad = null;
  if (!b.date || b.date < iso(today)) { err = T[lang].errDate; bad = fDate; }
  else if (new Date(b.date + 'T12:00:00').getDay() === 1) { err = T[lang].errMonday; bad = fDate; }
  else if (!b.name) { err = T[lang].errName; bad = fName; }
  [fDate, fName].forEach((f) => { f.classList.toggle('is-bad', f === bad); if (f === bad) f.setAttribute('aria-invalid', 'true'); else f.removeAttribute('aria-invalid'); });
  if (err) { fErr.textContent = err; fErr.hidden = false; bad.focus(); return; }
  fErr.hidden = true;
  lastBooking = b; // kept in memory only, gone on reload
  showDone(b);
});
$('#booking-reset').addEventListener('click', () => { done.hidden = true; form.hidden = false; lastBooking = null; fName.value = ''; fName.focus(); });

/* concept marker: step aside whenever it would sit on a control, on the ritual step chips or on a line of text */
{
  const pill = $('.concept');
  const CONTROLS = 'a[href], button, input, select, textarea, summary, [role="button"], [tabindex="0"], .ritual-steps li';
  const range = document.createRange();
  let queued = false, later = 0;
  const check = () => {
    queued = false;
    const p = pill.getBoundingClientRect();
    // 8px: the marker's tap area reaches that far past its box
    const touches = (r) => r.width >= 2 && r.right >= p.left - 8 && r.left <= p.right + 8 && r.bottom >= p.top - 8 && r.top <= p.bottom + 8;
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

/* ───────── go */
/* shared with the portfolio: ?lang= (saved) → localStorage 'lang' → browser language → it */
const asked = params.get('lang');
let saved = null; try { saved = localStorage.getItem('lang'); } catch (e) { /* ignore */ }
if (asked === 'it' || asked === 'en') setLang(asked);
else setLang(saved === 'it' || saved === 'en' ? saved : (/^en/i.test(navigator.language || '') ? 'en' : 'it'), false);
onScroll();
const idle = window.requestIdleCallback || ((f) => setTimeout(f, 120));
if (document.readyState === 'complete') idle(startBar); else addEventListener('load', () => idle(startBar));
