/* Atelier Meridian — page behaviour: language, anatomy stepper, configurator,
   mock enquiry, and the scroll choreography that drives the 3D watch. */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const root = document.documentElement;
root.classList.add('js');

const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const DEG = Math.PI / 180;

let hasGL = false;
/* Until the watch is up, lay the page out as if it will be: a browser with WebGL 2 nearly always
   gets it, and the pinned anatomy section keeps the photographs below it far enough away not to
   be fetched on arrival. */
let glPending = 'WebGL2RenderingContext' in window;
let compact = true;
function layoutMode() {
  compact = !(hasGL || glPending) || reduced || innerWidth <= 900 || innerHeight < 560;
  root.classList.toggle('scrolly', !compact);
}
layoutMode();

/* ---------- language ---------- */
let lang = 'it';
const T = {
  it: { title: document.title, desc: $('meta[name=description]').content, langLabel: 'Switch to English', cfg: 'Meridiano 38' },
  en: { title: 'Atelier Meridian — Artisan watchmaking · Concept by Made by Paolo', desc: 'Atelier Meridian is a website concept for an imaginary watchmaking workshop: an original mechanical watch, modelled in 3D, to take apart piece by piece like a museum exhibit. A demo project by Made by Paolo, not a real business.', langLabel: 'Passa all’italiano', cfg: 'Meridiano 38' },
};
function setLang(l, persist = true) {
  lang = l; root.lang = l;
  $$('[data-en]').forEach(el => { if (el.dataset.it == null) el.dataset.it = el.textContent; el.textContent = l === 'en' ? el.dataset.en : el.dataset.it; });
  $$('[data-en-html]').forEach(el => { if (el.dataset.itHtml == null) el.dataset.itHtml = el.innerHTML; el.innerHTML = l === 'en' ? el.dataset.enHtml : el.dataset.itHtml; });
  $$('[data-en-alt]').forEach(el => { if (el.dataset.itAlt == null) el.dataset.itAlt = el.alt; el.alt = l === 'en' ? el.dataset.enAlt : el.dataset.itAlt; });
  $$('[data-en-label]').forEach(el => { if (el.dataset.itLabel == null) el.dataset.itLabel = el.getAttribute('aria-label'); el.setAttribute('aria-label', l === 'en' ? el.dataset.enLabel : el.dataset.itLabel); });
  document.title = T[l].title; $('meta[name=description]').content = T[l].desc;
  const b = $('#lang'); b.setAttribute('aria-label', T[l].langLabel);
  b.children[0].classList.toggle('on', l === 'it'); b.children[2].classList.toggle('on', l === 'en');
  if (persist) { try { localStorage.setItem('lang', l); } catch (e) {} }
  updateConfigName(); buildTagText();
}
$('#lang').addEventListener('click', () => setLang(lang === 'it' ? 'en' : 'it'));

/* ---------- top bar ---------- */
const bar = $('#bar'), essay = $('.essay');
const navLinks = $$('.nav a'), navTargets = navLinks.map(a => $(a.getAttribute('href')));
function updateBar() {
  bar.classList.toggle('solid', scrollY > 30);
  const r = essay.getBoundingClientRect();
  bar.classList.toggle('light', r.top < 40 && r.bottom > 40);
  let cur = -1; navTargets.forEach((t, i) => { if (t.getBoundingClientRect().top < innerHeight * .5) cur = i; });
  navLinks.forEach((a, i) => i === cur ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
}

/* ---------- anatomy ---------- */
const anatomy = $('.anatomy'), partEls = $$('#parts li'), NP = partEls.length - 1; // 8
const isBack = partEls.map(li => li.hasAttribute('data-back'));
const tagsBox = $('#tags'), tExplode = $('#t-explode'), tBack = $('#t-back'), countEl = $('#count');
let step = 0;                       // 0 = whole watch, 1..8 = parts
const manual = { explode: null, back: null, at: 0 };
const tagEls = [];
for (let i = 1; i <= NP; i++) {
  const b = document.createElement('button'); b.type = 'button'; b.className = 'tag'; b.tabIndex = -1;
  b.innerHTML = '<span></span>'; b.addEventListener('click', () => goStep(i)); tagsBox.appendChild(b); tagEls.push(b);
}
function buildTagText() { tagEls.forEach((b, i) => { const h = partEls[i + 1].querySelector('h3'); b.firstChild.innerHTML = `<b>${h.children[0].textContent}</b><i>${h.children[1].textContent}</i>`; }); tagW = null; }
function showStep(s) {
  if (s === step && partEls[s].classList.contains('is-active')) return;
  step = s;
  partEls.forEach((li, i) => li.classList.toggle('is-active', i === s));
  tagEls.forEach((b, i) => b.classList.toggle('is-active', i + 1 === s));
  countEl.textContent = `${String(s).padStart(2, '0')} / ${String(NP).padStart(2, '0')}`;
}
/* scroll script for the pinned section (progress 0..1) */
const SEG = { exA: .07, exB: .22, frontA: .22, frontB: .55, backA: .60, backB: .86, inA: .88, inB: .98 };
function scrollState(p) {
  let s = 0;
  if (p >= SEG.frontA && p < SEG.frontB) s = 1 + Math.min(4, Math.floor((p - SEG.frontA) / (SEG.frontB - SEG.frontA) * 5));
  else if (p >= SEG.frontB && p < SEG.backA) s = p < (SEG.frontB + SEG.backA) / 2 ? 5 : 6;
  else if (p >= SEG.backA && p < SEG.inA) s = 6 + Math.min(2, Math.floor((p - SEG.backA) / (SEG.backB - SEG.backA) * 3));
  return { explode: smooth(SEG.exA, SEG.exB, p) * (1 - smooth(SEG.inA, SEG.inB, p)), back: p >= (SEG.frontB + SEG.backA) / 2 && p < SEG.inA + .03, step: s };
}
function stepToProgress(s) {
  if (s <= 0) return 0;
  if (s <= 5) return SEG.frontA + (s - .5) / 5 * (SEG.frontB - SEG.frontA);
  return SEG.backA + (s - 5.5) / 3 * (SEG.backB - SEG.backA);
}
function anatProgress() { const r = anatomy.getBoundingClientRect(); return clamp(-r.top / Math.max(1, r.height - innerHeight)); }
function goStep(s) {
  s = (s + NP + 1) % (NP + 1);
  manual.explode = manual.back = null;
  if (compact) { showStep(s); wake(1200); return; }
  const top = anatomy.getBoundingClientRect().top + scrollY, span = anatomy.offsetHeight - innerHeight;
  scrollTo({ top: top + stepToProgress(s) * span + 2, behavior: reduced ? 'auto' : 'smooth' });
}
$('#prev').addEventListener('click', () => goStep(step - 1));
$('#next').addEventListener('click', () => goStep(step + 1));
function anatTargets() {
  let e, b;
  if (compact) { e = step > 0 ? 1 : 0; b = isBack[step]; }
  else {
    if ((manual.explode != null || manual.back != null) && Math.abs(scrollY - manual.at) > 140) manual.explode = manual.back = null;
    const s = scrollState(anatProgress()); e = s.explode; b = s.back;
    showStep(manual.explode === false ? 0 : s.step);
  }
  if (manual.explode != null) e = manual.explode ? 1 : 0;
  if (manual.back != null) b = manual.back;
  tExplode.setAttribute('aria-pressed', String(e > .5)); tBack.setAttribute('aria-pressed', String(!!b));
  return { e, b: b ? 1 : 0 };
}
tExplode.addEventListener('click', () => {
  const on = tExplode.getAttribute('aria-pressed') === 'true';
  if (compact) { manual.back = null; showStep(on ? 0 : 1); } else { manual.explode = !on; manual.at = scrollY; }
  wake(1500);
});
tBack.addEventListener('click', () => { manual.back = tBack.getAttribute('aria-pressed') !== 'true'; manual.at = scrollY; wake(1500); });
$('#parts').addEventListener('keydown', e => { if (e.key === 'ArrowRight') goStep(step + 1); if (e.key === 'ArrowLeft') goStep(step - 1); });

/* ---------- configurator ---------- */
const config = $('#config'), cfg = { dial: 'notte', strap: 'blu' };
function labelOf(name, val) { return $(`input[name=${name}][value=${val}]`, config).parentElement.lastElementChild.textContent; }
function updateConfigName() { $('#config-name').textContent = `Meridiano 38 · ${labelOf('dial', cfg.dial)} · ${labelOf('strap', cfg.strap)}`; }
config.addEventListener('change', e => {
  if (e.target.name === 'dial') { cfg.dial = e.target.value; watch && watch.applyDial(cfg.dial); }
  if (e.target.name === 'strap') { cfg.strap = e.target.value; watch && watch.applyStrap(cfg.strap); }
  updateConfigName(); spin = 1; wake(1400);
  const fb = $('#fin-fallback'); if (!hasGL) fb.src = `img/v-${cfg.dial}-${cfg.strap}.webp?v=2`;
});
$('#config-cta').addEventListener('click', () => { $('#f-model').value = 'config'; const m = $('#f-msg'); if (!m.value || m.dataset.auto) { m.value = $('#config-name').textContent; m.dataset.auto = '1'; } });
$$('[data-model]').forEach(a => a.addEventListener('click', () => { $('#f-model').value = a.dataset.model; }));

/* ---------- mock enquiry ---------- */
const form = $('#enq'), done = $('#enq-done');
form.addEventListener('submit', e => {
  e.preventDefault();
  const name = $('#f-name'), mail = $('#f-mail');
  const bad = [[name, $('#e-name'), !name.value.trim()], [mail, $('#e-mail'), !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(mail.value.trim())]];
  let first = null;
  bad.forEach(([el, err, isBad]) => { el.setAttribute('aria-invalid', String(isBad)); err.hidden = !isBad; if (isBad) el.setAttribute('aria-describedby', err.id); else el.removeAttribute('aria-describedby'); if (isBad && !first) first = el; });
  if (first) { first.focus(); return; }
  const sel = $('#f-model');
  $('#done-model').textContent = sel.value === 'config' ? $('#config-name').textContent : sel.value;
  form.hidden = true; done.hidden = false; done.focus();
});
$('#enq-again').addEventListener('click', () => { form.reset(); delete $('#f-msg').dataset.auto; done.hidden = true; form.hidden = false; $('#f-name').focus(); });

/* ---------- essay reveals ---------- */
if ('IntersectionObserver' in window) {
  const els = $$('.essay-grid > *, .case, .essay-cols p');
  els.forEach(el => el.classList.add('reveal'));
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px', threshold: .08 });
  els.forEach(el => io.observe(el));
  const pair = $('.ph-fade');
  if (pair && !reduced) {
    let t; new IntersectionObserver(es => es.forEach(e => { clearTimeout(t); if (e.isIntersecting) t = setTimeout(() => pair.classList.add('is-macro'), 1100); else pair.classList.remove('is-macro'); }), { threshold: .7 }).observe(pair);
  }
  if (pair) { const fp = $('.fade-pair', pair); fp.addEventListener('click', () => pair.classList.toggle('is-macro')); }
}

/* ---------- 3D choreography ---------- */
let watch = null, activeUntil = 0, spin = 0;
function wake(ms = 500) { activeUntil = Math.max(activeUntil, performance.now() + ms); }
const canvas = $('#gl');
const stages = { hero: $('[data-stage=hero]'), anatomy: $('[data-stage=anatomy]'), finishes: $('[data-stage=finishes]') };
const cur = { e: 0, b: 0, px: 0, py: 0, dragY: 0, dragX: 0, spin: 0 };
const ptr = { x: 0, y: 0 }, drag = { on: false, x: 0, y: 0, ty: 0, tx: 0 };

function poseHero(r) {
  return { x: r.left + r.width / 2, y: r.top + r.height / 2, ppu: Math.min(r.width, r.height) * .585 / 4.1, rx: .13, ry: compact ? -.2 : -.34, e: 0, gap: 1.3, tilt: 1 };
}
function poseAnat(r) {
  const { e, b } = cur;
  if (!compact) {
    const gap = 1.3;
    const ppuA = Math.min(r.width, r.height) * .6 / 4.3;
    const ppuE = Math.min(r.width * .9 / (7 * gap * .906 + 4.2 * .43 + .9), (r.height - 150) / 4.3);
    const ryF = lerp(-.5, -65 * DEG, e), ryB = lerp(-Math.PI + .26, -115 * DEG, e);
    return { x: r.left + r.width / 2, y: r.top + r.height / 2, ppu: lerp(ppuA, ppuE, e), rx: .13, ry: lerp(ryF, ryB, b), e, gap, tilt: 1 - .7 * e, liftY: .2, liftX: 0 };
  }
  const gap = 1.02;
  const ppuA = Math.min(r.width, r.height) * .6 / 4.3;
  const ppuE = Math.min((r.height - 16) / (7 * gap * .906 + 4.2 * .43 + .5), (r.width - 96) / 4.2);
  const rx = lerp(.16, lerp(-65 * DEG, -115 * DEG, b), e);
  const ry = lerp(lerp(-.3, -Math.PI + .3, b), 0, e);
  return { x: r.left + r.width / 2 - 16 * e, y: r.top + r.height / 2, ppu: lerp(ppuA, ppuE, e), rx, ry, e, gap, tilt: 0, liftY: 0, liftX: .22 };
}
function poseFin(r) {
  const ppu = Math.min(r.width, r.height) * .6 / 4.6;
  return { x: r.left + r.width / 2 - ppu * .5, y: r.top + r.height / 2 + ppu * .15, ppu, rx: .34 + cur.dragX, ry: .62 + cur.dragY + cur.spin, e: 0, gap: 1.3, tilt: .5 };
}
function blend(a, b, t) { const o = {}; for (const k in a) o[k] = lerp(a[k], b[k] ?? a[k], t); o.liftY = b.liftY ?? a.liftY; o.liftX = b.liftX ?? a.liftX; return o; }

const LEAVE = .15, LAND = .6;   // stacked layout: stage centres, as a share of the screen height, where the watch sets off and lands
let last = performance.now(), lastSec = -1, wasVisible = true;
function loop(now) {
  requestAnimationFrame(loop);
  const dt = Math.min(.1, (now - last) / 1000); last = now;
  if (!watch || document.hidden) return;
  const vh = innerHeight;
  const rH = stages.hero.getBoundingClientRect(), rA = stages.anatomy.getBoundingClientRect(), rF = stages.finishes.getBoundingClientRect();
  const visible = rF.bottom > -80 && rH.top < vh + 80;
  if (visible !== wasVisible) { canvas.style.visibility = visible ? 'visible' : 'hidden'; wasVisible = visible; wake(300); }
  if (!visible) { tagsBox.classList.remove('on'); return; }

  /* damped state */
  const k = reduced ? 1 : 1 - Math.exp(-dt * 5.2), kf = reduced ? 1 : 1 - Math.exp(-dt * 3.4);
  const tg = anatTargets();
  const d0 = Math.abs(tg.e - cur.e) + Math.abs(tg.b - cur.b) + Math.abs(ptr.x - cur.px) + Math.abs(ptr.y - cur.py) + Math.abs(drag.ty - cur.dragY) + Math.abs(drag.tx - cur.dragX) + spin;
  cur.e += (tg.e - cur.e) * k; cur.b += (tg.b - cur.b) * kf;
  cur.px += (ptr.x - cur.px) * k; cur.py += (ptr.y - cur.py) * k;
  cur.dragY += (drag.ty - cur.dragY) * k; cur.dragX += (drag.tx - cur.dragX) * k;
  /* a single turn of the watch when the variant changes */
  if (spin > 0) { spin = Math.max(0, spin - dt * .85); const u = 1 - spin; cur.spin = reduced ? 0 : Math.PI * 2 * (u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2); if (spin === 0) cur.spin = 0; }
  if (d0 > .0015) wake(160);

  /* seconds: one small tick per second */
  const D = FIXED || new Date(), ms = D.getMilliseconds(), sec = D.getSeconds();
  if (sec !== lastSec) { lastSec = sec; if (!reduced) wake(260); }
  if (now > activeUntil) return;
  const f = ms / 1000, kick = reduced ? 0 : (f < .2 ? (1 - Math.pow(1 - f / .2, 3)) + Math.sin(f / .2 * Math.PI) * .12 - 1 : 0);
  watch.setTime(D.getHours(), D.getMinutes(), sec + kick);

  /* which stage owns the watch */
  const cy = r => r.top + r.height / 2;
  const P = [poseHero(rH), poseAnat(rA), poseFin(rF)], C = [cy(rH), cy(rA), cy(rF)];
  let i = 0, t = clamp((vh / 2 - C[0]) / Math.max(1, C[1] - C[0]));
  if (t >= 1) {
    i = 1;
    /* Stacked layout: the anatomy text sits under its stage, so reading it scrolls the stage well above the middle of the
       screen. The watch stays in that stage until it has almost left, and lands when the next stage is in place;
       setting off at the half-way line would drag the exploded stack across the stepper and the description. */
    t = compact ? clamp((LEAVE * vh - C[1]) / Math.max(1, C[2] - C[1] - (LAND - LEAVE) * vh)) : clamp((vh / 2 - C[1]) / Math.max(1, C[2] - C[1]));
  }
  const te = smooth(.12, .88, t);
  const p = blend(P[i], P[i + 1], te);
  const wA = i === 0 ? te : 1 - te;                         // weight of the anatomy stage
  if (drag.ty !== 0 && !drag.on && (i === 0 || te < .3)) { drag.ty = 0; drag.tx = 0; }
  p.rx += cur.py * .07 * p.tilt; p.ry += cur.px * .11 * p.tilt;
  /* the movement runs while it can be seen: exploded, or the back turned to the visitor */
  const running = !reduced && watch.state.rear && (p.e > .05 || Math.cos(p.ry) < .15);
  if (running) wake(120);
  /* case-back side: the closed strap would pass in front of the back, so it thins to a ghost */
  watch.frame({ x: p.x, y: p.y, ppu: p.ppu, rx: p.rx, ry: p.ry, explode: p.e, gap: p.gap, active: step - 1, liftY: p.liftY, liftX: p.liftX, dt, beat: running ? now / 1000 : null, strap: 1 - .88 * cur.b * wA });

  /* labels */
  const on = wA > .93 && cur.e > .86;
  tagsBox.classList.toggle('on', on); tagsBox.classList.toggle('solo', compact);
  if (on || tagsBox.dataset.live) {
    tagsBox.dataset.live = on ? '1' : '';
    if (!tagW) { tagsBox.classList.remove('tight'); tagW = tagEls.map(el => el.firstChild.offsetWidth); }
    const spots = tagEls.map((el, n) => { const down = !compact && n % 2 === 0; return { down, q: watch.project(PARTS[n], compact ? 'side' : down ? 'bottom' : 'top') }; });
    /* names that would run into their neighbour in the same row: only the part being read keeps its name */
    const tight = !compact && spots.some((s, n) => n > 1 && Math.abs(s.q.x - spots[n - 2].q.x) < (tagW[n] + tagW[n - 2]) / 2 + 6);
    tagsBox.classList.toggle('tight', tight);
    /* the lugs stand taller than the parts next to the case: a label that would sit on them gets a longer leader */
    const iCase = PARTS.indexOf('case'), cc = watch.project('case', 'center');
    const lugTop = watch.project('case', 'top').y - LUG_RISE * p.ppu, lugBot = watch.project('case', 'bottom').y + LUG_RISE * p.ppu;
    tagEls.forEach((el, n) => {
      const { down, q } = spots[n];
      el.classList.toggle('down', down); el.classList.toggle('side', compact);
      el.style.transform = `translate(${q.x.toFixed(1)}px,${q.y.toFixed(1)}px)`;
      const half = (tight && n !== step - 1 ? TAG_NUM_W : tagW[n]) / 2;
      const onLug = !compact && n !== iCase && Math.abs(q.x - cc.x) < LUG_HALF * p.ppu + half + 6;
      if (onLug) el.style.setProperty('--lead', Math.max(TAG_LEAD, (down ? lugBot - q.y : q.y - lugTop) - 2).toFixed(0) + 'px'); else el.style.removeProperty('--lead');
    });
  }
}
let PARTS = [];
/* label geometry: the leader's default length and a number-only label's width (css .tag), then how far the lugs rise above
   the case ring and reach either side of its centre in the exploded view, in model units */
const TAG_LEAD = 38, TAG_NUM_W = 40, LUG_RISE = .6, LUG_HALF = 1;
let tagW = null;                    // full label widths, measured again after a language or size change
const STUDIO = /[?&]studio\b/.test(location.search);
/* ?t=10:08:37 freezes the hands, used to render the stills */
const FIXED = (() => { const m = /[?&]t=(\d+):(\d+):?(\d+)?/.exec(location.search); if (!m) return null; const d = new Date(); d.setHours(+m[1], +m[2], +(m[3] || 0), 0); return d; })();

function sizeCanvas() { tagW = null; if (!watch) return; watch.resize(canvas.clientWidth, canvas.clientHeight); wake(400); }

/* The movement and the case back cannot be seen on arrival: their file is fetched at the
   visitor's first move, long before the scroll reaches the anatomy. */
const MOVES = ['scroll', 'wheel', 'pointerdown', 'touchstart', 'keydown'];
function wantRear() {
  MOVES.forEach(n => removeEventListener(n, wantRear));
  if (watch) watch.loadRear().then(() => wake(600));
}

async function start() {
  const asked = { ...cfg };
  let made;
  try {
    /* asked for here, before anything is downloaded: without WebGL 2 the library is never fetched */
    const gl = canvas.getContext('webgl2', { alpha: true, antialias: true, depth: true, stencil: false, premultipliedAlpha: true });
    if (!gl) throw new Error('no webgl2');
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); watch = null; fallback(); });
    const mod = await import('./watch.js?v=3');
    PARTS = mod.PARTS;
    made = await mod.createWatch(canvas, gl, { dpr: innerWidth < 900 ? 1.75 : 2, dial: asked.dial, strap: asked.strap, small: innerWidth < 900 });
    if (gl.isContextLost()) throw new Error('context lost');
  } catch (err) { console.warn('[meridian] WebGL unavailable, using static stills.', err && err.message); fallback(); return; }
  watch = made; hasGL = true; glPending = false;
  if (cfg.dial !== asked.dial) watch.applyDial(cfg.dial);
  if (cfg.strap !== asked.strap) watch.applyStrap(cfg.strap);
  layoutMode(); sizeCanvas();
  if (STUDIO || scrollY > 4) wantRear(); else MOVES.forEach(n => addEventListener(n, wantRear, { passive: true }));
  $('#drag-hint').hidden = false;
  root.classList.add('gl-ready');
  if (document.fonts && document.fonts.load) {
    Promise.all([document.fonts.load('500 40px "Cormorant Garamond"'), document.fonts.load('400 20px "IBM Plex Mono"')]).then(() => { tagW = null; watch && watch.redrawText(); wake(600); }).catch(() => {});
  }
  if (STUDIO) window.__meridian = { watch, wake }; // only for regenerating stills
  wake(1500);
}
function fallback() {
  hasGL = false; glPending = false; root.classList.add('no-webgl'); root.classList.remove('gl-ready'); layoutMode();
  $$('.fallback-img').forEach(img => { img.src = img.dataset.fallback; img.hidden = false; });
  if (!$('.stage-hero img')) { const im = new Image(); im.src = 'img/still-hero.webp?v=2'; im.alt = ''; im.className = 'fallback-img'; stages.hero.appendChild(im); }
  $('#fin-fallback').src = `img/v-${cfg.dial}-${cfg.strap}.webp?v=2`;
}

/* events */
let lastW = innerWidth, lastH = innerHeight;
addEventListener('resize', () => {
  const big = Math.abs(innerHeight - lastH) > 120 || innerWidth !== lastW;
  if (!big) return; lastW = innerWidth; lastH = innerHeight;
  layoutMode(); sizeCanvas();
});
addEventListener('scroll', () => { updateBar(); wake(400); }, { passive: true });
if (matchMedia('(hover:hover) and (pointer:fine)').matches && !reduced) {
  addEventListener('pointermove', e => { ptr.x = (e.clientX / innerWidth) * 2 - 1; ptr.y = (e.clientY / innerHeight) * 2 - 1; wake(300); }, { passive: true });
}
const sf = stages.finishes;
sf.addEventListener('pointerdown', e => { if (!watch) return; drag.on = true; drag.x = e.clientX; drag.y = e.clientY; sf.classList.add('dragging'); try { sf.setPointerCapture(e.pointerId); } catch (_) {} });
sf.addEventListener('pointermove', e => { if (!drag.on) return; drag.ty = clamp(drag.ty + (e.clientX - drag.x) * .008, -2.6, 2.6); drag.tx = clamp(drag.tx + (e.clientY - drag.y) * .004, -.5, .5); drag.x = e.clientX; drag.y = e.clientY; wake(600); });
['pointerup', 'pointercancel', 'lostpointercapture'].forEach(n => sf.addEventListener(n, () => { drag.on = false; sf.classList.remove('dragging'); }));
sf.tabIndex = 0; sf.setAttribute('role', 'group'); sf.setAttribute('aria-label', 'Orologio configurato. Frecce sinistra e destra per ruotarlo.');
sf.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') { drag.ty = clamp(drag.ty - .35, -2.6, 2.6); wake(800); } if (e.key === 'ArrowRight') { drag.ty = clamp(drag.ty + .35, -2.6, 2.6); wake(800); } });

const clockEl = $('#clock'); const tickClock = () => { clockEl.textContent = (FIXED || new Date()).toTimeString().slice(0, 8); }; tickClock(); setInterval(tickClock, 1000);

/* concept marker: step aside whenever it would sit on a control or on a line of text */
{
  const pill = $('.concept');
  const CONTROLS = 'a[href], button, input, select, textarea, summary, [role="button"], [tabindex="0"]';
  const range = document.createRange();
  let queued = false, later = 0;
  const check = () => {
    queued = false;
    const p = pill.getBoundingClientRect();
    /* 9px: the marker's tap area reaches that far past its box */
    const touches = r => r.width >= 2 && r.right >= p.left - 9 && r.left <= p.right + 9 && r.bottom >= p.top - 9 && r.top <= p.bottom + 9;
    const inked = n => { range.selectNodeContents(n); return Array.from(range.getClientRects()).some(touches); };
    let hit = false;
    for (const el of document.body.querySelectorAll('*')) {
      if (pill.contains(el) || !touches(el.getBoundingClientRect())) continue;
      const own = el.matches(CONTROLS) || Array.from(el.childNodes).some(n => n.nodeType === 3 && n.nodeValue.trim() && inked(n));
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

/* boot */
$('#stepper').hidden = false; $('#anat-ctrl').hidden = false;
buildTagText(); showStep(0); updateConfigName(); updateBar();
/* shared with the portfolio: ?lang= (saved) → localStorage 'lang' → browser language → it */
{
  const asked = new URLSearchParams(location.search).get('lang');
  let saved = null; try { saved = localStorage.getItem('lang'); } catch (e) {}
  if (asked === 'it' || asked === 'en') setLang(asked);
  else setLang(saved === 'it' || saved === 'en' ? saved : (/^en/i.test(navigator.language || '') ? 'en' : 'it'), false);
}
/* let the text paint first, then build the watch */
requestAnimationFrame(() => setTimeout(start, 30));
requestAnimationFrame(loop);
