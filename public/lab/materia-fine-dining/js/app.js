/* Materia — page behaviour. Everything here is progressive enhancement:
   the document reads and the booking demo works without the 3D plate. */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };

const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
const desktop = window.matchMedia('(min-width: 1024px)');
const phone = window.matchMedia('(max-width: 559.98px)');
const store = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* private mode */ } } };

const stage = $('#stage'), canvas = $('#plate-canvas'), comp = $('#composizione');
const posterA = $('#poster-a'), posterB = $('#poster-b');
const labels = $$('#labels .lab');
const explodeBtn = $('#explode'), pauseBtn = $('#pause');
const state = { lang: 'it', season: 'inverno', plate: null, exploded: false };

/* ---------- language ---------- */
const metaDesc = $('meta[name="description"]');
const META = {
  it: { title: document.title, desc: metaDesc.content },
  en: { title: 'Materia — Fine dining restaurant concept · Made by Paolo', desc: 'Materia is a design concept for an imaginary fine dining restaurant: a tasting menu told from raw ingredient to plate, with a 3D dish that comes apart into its ingredients. A demo project by Made by Paolo; the restaurant does not exist.' },
};
function applyLang(lang, persist = true) {
  state.lang = lang;
  document.documentElement.lang = lang;
  document.title = META[lang].title;
  metaDesc.content = META[lang].desc;
  $$('[data-en]').forEach((el) => {
    if (el.dataset.it === undefined) el.dataset.it = el.innerHTML;
    el.innerHTML = lang === 'en' ? el.dataset.en : el.dataset.it;
  });
  ['aria-label', 'alt', 'label'].forEach((attr) => {
    const key = 'en' + attr.split('-').map((p) => p[0].toUpperCase() + p.slice(1)).join('');
    $$(`[data-en-${attr}]`).forEach((el) => {
      const itKey = 'it' + key.slice(2);
      if (el.dataset[itKey] === undefined) el.dataset[itKey] = el.getAttribute(attr);
      el.setAttribute(attr, lang === 'en' ? el.dataset[key] : el.dataset[itKey]);
    });
  });
  const [it, , en] = $('#lang').children;
  it.classList.toggle('on', lang === 'it'); en.classList.toggle('on', lang === 'en');
  syncSeasonText();
  syncExplodeLabel();
  if (persist) store.set('lang', lang);
}
$('#lang').addEventListener('click', () => applyLang(state.lang === 'it' ? 'en' : 'it'));

/* ---------- seasons ---------- */
const activeParts = () => $(`.parts[data-season="${state.season}"]`);
function syncSeasonText() {
  const list = activeParts(), en = state.lang === 'en';
  $('#dish-name').textContent = en ? list.dataset.dishEn : list.dataset.dish;
  $('.vert span').textContent = en ? list.dataset.vertEn : list.dataset.vert;
  $$('li', list).forEach((li, i) => { if (labels[i]) $('b', labels[i]).textContent = en ? li.dataset.shortEn : li.dataset.short; });
}
const ALT = {
  inverno: null, // already in the markup
  primavera: ['Piatto di stagione: quenelle di ricotta di pecora su vellutata di piselli, piselli crudi, menta, petali e una cialda di pane, su un piatto in gres chiaro.', 'Seasonal dish: sheep\'s ricotta quenelles on pea velouté, raw peas, mint, petals and a bread wafer, on a pale stoneware plate.'],
  autunno: ['Piatto di stagione: fondenti di zucca arrostita su crema al burro nocciola, nocciole tostate, salvia fritta e una cialda di grano saraceno, su un piatto in gres verde oliva.', 'Seasonal dish: roasted pumpkin fondants on brown butter cream, toasted hazelnuts, fried sage and a buckwheat wafer, on an olive green stoneware plate.'],
};
const POSTERS = 'v=2';   // posters are cached for a year: bump when they are re-rendered
function setPosters() {
  posterA.src = `img/plate-${state.season}.webp?${POSTERS}`;
  if (!state.plate) posterB.src = `img/plate-${state.season}-scomposto.webp?${POSTERS}`;
  const alt = ALT[state.season];
  if (alt) { posterA.dataset.itAlt = alt[0]; posterA.dataset.enAlt = alt[1]; }
  else if (posterA.dataset.itAlt0) { posterA.dataset.itAlt = posterA.dataset.itAlt0; posterA.dataset.enAlt = posterA.dataset.enAlt0; }
  posterA.alt = state.lang === 'en' ? posterA.dataset.enAlt : posterA.dataset.itAlt;
}
posterA.dataset.itAlt0 = posterA.dataset.itAlt = posterA.alt; posterA.dataset.enAlt0 = posterA.dataset.enAlt;

let swapTimer = 0;
function setSeason(id) {
  if (id === state.season) return;
  state.season = id;
  $$('.js-season').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.season === id)));
  $$('.swap > [data-season]').forEach((el) => el.classList.toggle('is-active', el.dataset.season === id));
  syncSeasonText();
  // dissolve the visual without touching layout
  stage.classList.add('is-swapping');
  clearTimeout(swapTimer);
  if (state.plate) loadModel(id);
  swapTimer = setTimeout(async () => {
    setPosters();
    try { if (state.plate) await state.plate.setSeason(id); } catch (err) { lost(); }
    if (state.season === id) requestAnimationFrame(() => requestAnimationFrame(() => stage.classList.remove('is-swapping')));
  }, reduced.matches ? 0 : 400);
  onScroll();
}
$$('.js-season').forEach((b) => {
  b.addEventListener('click', () => setSeason(b.dataset.season));
  // the other seasons' models are fetched when a visitor reaches for them, not on entry
  ['pointerenter', 'focus'].forEach((ev) => b.addEventListener(ev, () => { if (state.plate) loadModel(b.dataset.season); }));
});

/* ---------- explode toggle (works with or without WebGL) ---------- */
function syncExplodeLabel() {
  const s = $('span', explodeBtn), en = state.lang === 'en';
  const txt = state.exploded ? (en ? 'Put back together' : 'Ricomponi') : (en ? 'Take apart' : 'Scomponi');
  s.textContent = txt; s.dataset.it = state.exploded ? 'Ricomponi' : 'Scomponi'; s.dataset.en = state.exploded ? 'Put back together' : 'Take apart';
}
explodeBtn.addEventListener('click', () => {
  state.exploded = !state.exploded;
  explodeBtn.setAttribute('aria-pressed', String(state.exploded));
  syncExplodeLabel();
  if (state.plate) state.plate.force(state.exploded ? 1 : (reduced.matches ? 0 : null));
  onScroll();
});
pauseBtn.addEventListener('click', () => {
  const p = pauseBtn.getAttribute('aria-pressed') !== 'true';
  pauseBtn.setAttribute('aria-pressed', String(p));
  if (state.plate) state.plate.setPaused(p);
});

/* ---------- scroll choreography ---------- */
let ticking = false;
function onScroll() {
  ticking = false;
  const vh = window.innerHeight, y = window.scrollY;
  $('#top-bar').classList.toggle('is-scrolled', y > 24);
  document.body.classList.toggle('is-deep', y > vh * 0.6 && y + vh < document.documentElement.scrollHeight - 200);
  const r = comp.getBoundingClientRect();
  const a = smooth((0.86 * vh - r.top) / (0.5 * vh));
  const b = smooth((r.bottom - 0.92 * vh) / (0.42 * vh));
  const scrollExplode = a * b;
  const e = state.exploded ? 1 : (reduced.matches ? 0 : scrollExplode);
  // which ingredient is being read
  const line = (desktop.matches ? 0.5 : 0.8) * vh;
  let current = -1;
  if (e > 0.5 || state.exploded) {
    $$('li', activeParts()).forEach((li, i) => { const q = li.getBoundingClientRect(); if (q.top <= line && q.bottom > line) current = i; });
  }
  $$('.parts li').forEach((li) => li.classList.remove('is-current'));
  if (current >= 0) $$('li', activeParts())[current].classList.add('is-current');
  if (state.plate) {
    state.plate.setExplode(scrollExplode);
    state.plate.setHero(clamp((r.top - 0.55 * vh) / (0.45 * vh)));
    if (!reduced.matches) state.plate.setScrollRotation(clamp(y / (vh * 4), 0, 1.5) * 1.6);
    state.plate.setActive(current);
  } else {
    stage.classList.toggle('is-exploded', e > 0.5);   // static fallback: cross-fade two stills
  }
}
window.addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
window.addEventListener('resize', () => { if (state.plate) state.plate.resize(); onScroll(); });

// reading an ingredient with the keyboard or pointer highlights its part
$$('.parts li').forEach((li) => {
  const idx = () => $$('li', li.parentElement).indexOf(li);
  li.addEventListener('pointerenter', () => { if (state.plate && desktop.matches) state.plate.setActive(idx()); });
  li.addEventListener('pointerleave', onScroll);
});

/* ---------- the 3D plate, loaded after first paint ---------- */
const modelFiles = {};
function loadModel(name) {
  if (!modelFiles[name]) {
    modelFiles[name] = fetch(`models/${name}.glb`).then((res) => { if (!res.ok) throw new Error(`${name}.glb: ${res.status}`); return res.arrayBuffer(); });
    modelFiles[name].catch(() => {});   // whoever awaits it handles the failure; this only keeps an early one out of the console
  }
  return modelFiles[name];
}
function webglAvailable() {
  try {
    const c = document.createElement('canvas');
    return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')));
  } catch (e) { return false; }
}
async function bootPlate() {
  const conn = navigator.connection || {};
  if (conn.saveData || (navigator.deviceMemory && navigator.deviceMemory < 2) || !webglAvailable()) return fallback();
  try {
    loadModel('plate'); loadModel(state.season);   // download next to three.js, not after it
    const mod = await import('./plate.js?v=3');
    await new Promise((done) => setTimeout(done));   // let input in between evaluating three.js and building the scene
    const plate = mod.createPlate({
      canvas, labels, reducedMotion: reduced.matches, loadModel,
      bleed: () => (desktop.matches ? 0.16 : 0),
      headroom: () => (phone.matches ? 58 : 0),   // px at the top of the stage under the Scomponi / Pausa buttons (.stage-tools)
      onFirstFrame: () => stage.classList.add('is-live'),
    });
    plate.resize();
    const asked = state.season;
    await plate.setSeason(asked);
    if (state.exploded) plate.force(1); else if (reduced.matches) plate.force(0);
    state.plate = plate;
    window.__materia = plate;
    if (asked !== state.season) plate.setSeason(state.season).catch(lost);   // the visitor changed season while the models loaded
    stage.classList.remove('is-exploded');
    pauseBtn.hidden = reduced.matches;
    // draw only while the stage is on screen and the tab is in front
    let onScreen = true;
    const watch = () => plate.setVisible(onScreen && !document.hidden);
    new IntersectionObserver(([en]) => { onScreen = en.isIntersecting; watch(); }, { rootMargin: '80px' }).observe(stage);
    document.addEventListener('visibilitychange', watch);
    if ('ResizeObserver' in window) new ResizeObserver(() => plate.resize()).observe(canvas);
    canvas.addEventListener('materia:lost', lost);
    onScroll();
    plate.start();
  } catch (err) { fallback(); }
}
function fallback() { posterB.hidden = false; setPosters(); onScroll(); }
function lost() { if (state.plate) state.plate.stop(); state.plate = null; stage.classList.remove('is-live'); pauseBtn.hidden = true; fallback(); }

/* ---------- reveals ---------- */
if ('IntersectionObserver' in window) {
  const io = new IntersectionObserver((entries) => entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } }), { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
  $$('.line, .reveal-mask').forEach((el) => io.observe(el));
} else { $$('.line, .reveal-mask').forEach((el) => el.classList.add('in')); }

/* ---------- mobile navigation ---------- */
const burger = $('#burger'), nav = $('#nav');
function setNav(open) {
  nav.classList.toggle('is-open', open); $('#top-bar').classList.toggle('is-open', open);
  burger.setAttribute('aria-expanded', String(open));
  document.body.style.overflow = open ? 'hidden' : '';
}
burger.addEventListener('click', () => setNav(burger.getAttribute('aria-expanded') !== 'true'));
nav.addEventListener('click', (e) => { if (e.target.closest('a')) setNav(false); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && burger.getAttribute('aria-expanded') === 'true') { setNav(false); burger.focus(); } });
desktop.addEventListener('change', () => { setNav(false); if (state.plate) { state.plate.resize(); state.plate.invalidate(); } });

/* ---------- booking (local mock: nothing leaves the page) ---------- */
const form = $('#book-form'), done = $('#book-done'), msg = $('#form-msg');
const fDate = $('#f-date'), fTime = $('#f-time'), fGuests = $('#f-guests'), fPrivate = $('#f-private');
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
{ const t = new Date(); fDate.min = iso(t); const m = new Date(t); m.setMonth(m.getMonth() + 4); fDate.max = iso(m); }
const T = (it, en) => (state.lang === 'en' ? en : it);
function step(d) { fGuests.value = clamp((parseInt(fGuests.value, 10) || 2) + d, 1, 12); guestsChanged(); }
function guestsChanged() { if (parseInt(fGuests.value, 10) > 8 && !fPrivate.checked) { fPrivate.checked = true; msg.textContent = T('Oltre gli otto ospiti vi riserviamo la sala privata.', 'For more than eight guests we reserve the private room.'); } }
$('#g-minus').addEventListener('click', () => step(-1));
$('#g-plus').addEventListener('click', () => step(1));
fGuests.addEventListener('change', guestsChanged);

function validate() {
  $$('.bad', form).forEach((el) => { el.classList.remove('bad'); el.removeAttribute('aria-invalid'); });
  const fail = (el, it, en) => { el.classList.add('bad'); el.setAttribute('aria-invalid', 'true'); msg.textContent = T(it, en); el.focus(); return false; };
  if (!fDate.value) return fail(fDate, 'Scegli una data.', 'Choose a date.');
  const d = new Date(fDate.value + 'T12:00:00'), day = d.getDay();
  if (fDate.value < fDate.min) return fail(fDate, 'La data è già passata.', 'That date has passed.');
  if (day === 1 || day === 2) return fail(fDate, 'Il lunedì e il martedì siamo chiusi: scegli un altro giorno.', 'We are closed on Monday and Tuesday: choose another day.');
  if (!fTime.value) return fail(fTime, 'Scegli un orario.', 'Choose a time.');
  if (parseInt(fTime.value, 10) < 15 && day !== 6 && day !== 0) return fail(fTime, 'Il pranzo è servito solo sabato e domenica.', 'Lunch is served on Saturday and Sunday only.');
  const g = parseInt(fGuests.value, 10);
  if (!(g >= 1 && g <= 12)) return fail(fGuests, 'Indica da 1 a 12 ospiti.', 'Enter between 1 and 12 guests.');
  if (fPrivate.checked && g < 6) return fail(fGuests, 'La sala privata è per almeno sei ospiti.', 'The private room is for at least six guests.');
  if (form.menu.value === 'Percorso breve' && parseInt(fTime.value, 10) > 15) return fail(fTime, 'Il percorso breve è disponibile solo a pranzo.', 'The short menu is available at lunch only.');
  const name = $('#f-name'), email = $('#f-email');
  if (name.value.trim().length < 2) return fail(name, 'Scrivi nome e cognome.', 'Enter your name.');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim())) return fail(email, 'Controlla l\'indirizzo email.', 'Check the email address.');
  msg.textContent = '';
  return { d, g, time: fTime.value, name: name.value.trim(), menu: form.menu.value, priv: fPrivate.checked };
}
form.addEventListener('submit', (e) => {
  e.preventDefault();
  const v = validate();
  if (!v) return;
  const en = state.lang === 'en';
  const when = v.d.toLocaleDateString(en ? 'en-GB' : 'it-IT', { weekday: 'long', day: 'numeric', month: 'long' });
  const menu = en ? (v.menu === 'Percorso breve' ? 'Short menu' : 'Materia menu') : v.menu;
  const sum = $('#done-sum');
  sum.textContent = en
    ? `${v.name}, this is what your request would look like: ${when} at ${v.time}, ${v.g} ${v.g === 1 ? 'guest' : 'guests'}, ${menu}${v.priv ? ', private room' : ''}.`
    : `${v.name}, la tua richiesta sarebbe questa: ${when} alle ${v.time}, ${v.g} ${v.g === 1 ? 'ospite' : 'ospiti'}, ${menu}${v.priv ? ', sala privata' : ''}.`;
  form.hidden = true; done.hidden = false; done.focus();
});
$('#book-again').addEventListener('click', () => { form.reset(); msg.textContent = ''; done.hidden = true; form.hidden = false; fDate.focus(); });

// links to #prenota move focus into the form region (keyboard users land where they expect)
$$('a[href="#prenota"]').forEach((a) => a.addEventListener('click', () => setTimeout(() => $('#prenota').focus({ preventScroll: true }), 0)));

/* concept marker: step aside whenever it would sit on a control or on text */
{
  const pill = $('.concept');
  const CONTROLS = 'a[href], button, input, select, textarea, summary, [role="button"], [tabindex="0"]';
  const range = document.createRange();
  // 9px: the marker's tap area reaches that far past its box
  const apart = (r, p) => r.width < 2 || r.right < p.left - 9 || r.left > p.right + 9 || r.bottom < p.top - 9 || r.top > p.bottom + 9;
  const shown = (el) => !el.checkVisibility || el.checkVisibility({ visibilityProperty: true, opacityProperty: true });
  // text: every element whose box reaches the marker is measured line box by line box
  const blocks = $$('body *').filter((el) => !pill.contains(el) && !/^(SCRIPT|STYLE|NOSCRIPT)$/.test(el.tagName));
  const onText = (p) => {
    for (const el of blocks) {
      if (apart(el.getBoundingClientRect(), p)) continue;
      for (const node of el.childNodes) {
        if (node.nodeType !== 3 || !node.nodeValue.trim()) continue;
        range.selectNodeContents(node);
        for (const r of range.getClientRects()) if (!apart(r, p) && shown(el)) return true;
      }
    }
    return false;
  };
  let queued = false, later = 0, settled = 0;
  const check = () => {
    queued = false;
    const p = pill.getBoundingClientRect();
    let hit = false;
    for (const el of document.querySelectorAll(CONTROLS)) {
      if (el === pill || apart(el.getBoundingClientRect(), p) || !shown(el)) continue;
      hit = true; break;
    }
    pill.classList.toggle('is-aside', hit || onText(p));
  };
  const queue = () => {
    if (!queued) { queued = true; requestAnimationFrame(check); }
    clearTimeout(later); later = setTimeout(check, 180);
    clearTimeout(settled); settled = setTimeout(check, 1300);   // after the dish labels have faded in
  };
  addEventListener('transitionend', queue);                      // text revealed under the marker after the scroll stopped
  addEventListener('scroll', queue, { passive: true });
  // text that slides in on reveal reaches its place after the scroll has stopped: look again then
  addEventListener('transitionend', queue);
  addEventListener('animationend', queue);
  addEventListener('resize', queue);
  addEventListener('click', queue);
  addEventListener('load', queue);
  queue();
}

/* ---------- start ---------- */
/* shared with the portfolio: ?lang= (saved) → localStorage 'lang' → browser language → it */
{
  const asked = new URLSearchParams(location.search).get('lang'), saved = store.get('lang');
  if (asked === 'it' || asked === 'en') applyLang(asked);
  else applyLang(saved === 'it' || saved === 'en' ? saved : (/^en/i.test(navigator.language || '') ? 'en' : 'it'), false);
}
onScroll();
const idle = window.requestIdleCallback || ((fn) => setTimeout(fn, 200));
if (document.readyState === 'complete') idle(bootPlate); else window.addEventListener('load', () => idle(bootPlate));
