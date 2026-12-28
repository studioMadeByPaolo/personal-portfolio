// Noor Field — concept site behaviour. No dependencies.
import EN from './i18n-en.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const canVT = typeof document.startViewTransition === 'function';

/* ------------------------------------------------------------------ i18n */
const IT = {};
const I18N_ATTRS = ['alt', 'aria-label'];
$$('[data-i18n]').forEach((el) => { if (!(el.dataset.i18n in IT)) IT[el.dataset.i18n] = el.innerHTML; });
I18N_ATTRS.forEach((a) => $$(`[data-i18n-${a}]`).forEach((el) => { IT[el.getAttribute(`data-i18n-${a}`)] = el.getAttribute(a); }));
IT['meta.title'] = document.title;
IT['meta.desc'] = $('meta[name="description"]').content;
Object.assign(IT, {
  'err.name': 'Scrivi il tuo nome.',
  'err.email': 'Serve un indirizzo email valido, anche se non verrà usato.',
  'err.msg': 'Racconta il progetto in almeno dieci caratteri.',
  'slip.name': 'Nome', 'slip.email': 'Email', 'slip.kind': 'Lavoro', 'slip.when': 'Periodo', 'slip.place': 'Luogo', 'slip.msg': 'Progetto', 'slip.state': 'Stato',
  'slip.stateval': 'Non inviata · solo dimostrazione',
  'v.frame': 'Fotogramma', 'v.of': 'di',
});
let lang = 'it';
const tr = (k) => (lang === 'en' ? EN[k] : IT[k]) ?? IT[k] ?? k;

function setLang(next, persist = true) {
  lang = next === 'en' ? 'en' : 'it';
  document.documentElement.lang = lang;
  $$('[data-i18n]').forEach((el) => { const v = tr(el.dataset.i18n); if (v != null && el.innerHTML !== v) el.innerHTML = v; });
  I18N_ATTRS.forEach((a) => $$(`[data-i18n-${a}]`).forEach((el) => el.setAttribute(a, tr(el.getAttribute(`data-i18n-${a}`)))));
  document.title = tr('meta.title');
  $('meta[name="description"]').content = tr('meta.desc');
  $$('.lang button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lang === lang)));
  if (viewer.open && current) render(current, null, false);
  $$('.err:not([hidden])').forEach((e) => { e.textContent = tr(e.dataset.key); });
  if (!done.hidden) fillSlip();
  if (persist) {
    try { localStorage.setItem('lang', lang); } catch { /* private mode */ }
    // a leftover ?lang= would win over this choice on the next load: drop it, keep the hash
    try {
      const u = new URL(location.href);
      if (u.searchParams.has('lang')) { u.searchParams.delete('lang'); history.replaceState(history.state, '', u.pathname + u.search + u.hash); }
    } catch { /* file:// etc. */ }
  }
}
$$('.lang button').forEach((b) => b.addEventListener('click', () => setLang(b.dataset.lang)));

/* ------------------------------------------------------------ series tabs */
const tabs = $$('.tab');
const panels = $$('.series');
function selectSeries(id, focusTab = false) {
  tabs.forEach((t) => {
    const on = t.dataset.series === id;
    t.setAttribute('aria-selected', String(on));
    t.tabIndex = on ? 0 : -1;
    if (on && focusTab) t.focus();
  });
  panels.forEach((p) => { p.hidden = p.dataset.series !== id; });
}
tabs.forEach((t, i) => {
  t.addEventListener('click', () => selectSeries(t.dataset.series));
  t.addEventListener('keydown', (e) => {
    const map = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };
    let j = null;
    if (e.key in map) j = (i + map[e.key] + tabs.length) % tabs.length;
    if (e.key === 'Home') j = 0;
    if (e.key === 'End') j = tabs.length - 1;
    if (j === null) return;
    e.preventDefault();
    selectSeries(tabs[j].dataset.series, true);
  });
});

/* ------------------------------------------------------------------ hero */
const heroImgs = $$('.hero__img');
const heroCaps = $$('[data-hero-cap]');
const idxLinks = $$('.idx');
let heroWanted = 'ritratto-01';
function setHero(slug, link) {
  heroWanted = slug;
  const img = heroImgs.find((i) => i.dataset.hero === slug);
  if (!img) return;
  const show = () => {
    if (heroWanted !== slug) return;
    heroImgs.forEach((i) => i.classList.toggle('is-on', i === img));
    heroCaps.forEach((c) => { c.hidden = c.dataset.heroCap !== slug; });
    idxLinks.forEach((l) => l.classList.toggle('is-active', l === link));
  };
  if (img.dataset.srcset) {
    img.srcset = img.dataset.srcset;
    delete img.dataset.srcset;
  }
  if (img.complete && img.naturalWidth) show();
  else (img.decode ? img.decode().then(show, show) : img.addEventListener('load', show, { once: true }));
}
idxLinks.forEach((l) => {
  const go = () => setHero(l.dataset.hero, l);
  l.addEventListener('pointerenter', go);
  l.addEventListener('focus', go);
  l.addEventListener('click', () => selectSeries(l.dataset.series));
});

/* ------------------------------------------------------- scroll reveals */
const plates = $$('.plate');
if ('IntersectionObserver' in window) {
  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); } });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
  plates.forEach((p) => io.observe(p));
  const rolls = $('#rolls');
  const io2 = new IntersectionObserver((entries) => {
    if (entries.some((en) => en.isIntersecting)) { rolls.classList.add('is-in'); io2.disconnect(); }
  }, { threshold: 0.25 });
  io2.observe(rolls);
} else {
  plates.forEach((p) => p.classList.add('is-in'));
  $('#rolls').classList.add('is-in');
}

/* --------------------------------------------------------- contact sheet */
const neg = $('#neg-toggle');
neg.addEventListener('click', () => {
  const on = neg.getAttribute('aria-pressed') !== 'true';
  neg.setAttribute('aria-pressed', String(on));
  $('#rolls').classList.toggle('is-neg', on);
});

/* ---------------------------------------------------------------- viewer */
const viewer = $('#viewer');
const vImg = $('#v-img');
const vWrap = $('.viewer__imgwrap');
const vStrip = $('#v-strip');
const vPrev = $('#v-prev');
const vNext = $('#v-next');
const order = plates.map((p) => p.dataset.slug);
let current = null;
let stripSeries = null;
let pushed = false;
let opener = null;
let loadToken = 0;

function info(slug) {
  const f = document.getElementById(`f-${slug}`);
  const panel = f.closest('.series');
  const s = f.dataset.series;
  return {
    slug, series: s, n: +f.dataset.n, w: +f.dataset.w, h: +f.dataset.h, year: f.dataset.year, author: f.dataset.author,
    title: $('.cap__title', f).textContent, desc: $('.cap__desc', f).textContent,
    kind: $(`#tab-${s} .tab__name`).textContent, seriesTitle: $('.series__title em', panel).textContent,
    fmt: $(`[data-i18n="s.${s}.fmt"]`, panel).textContent,
  };
}
const pad2 = (n) => String(n).padStart(2, '0');

function fit() {
  if (!current || !viewer.open) return;
  const d = info(current);
  const r = vWrap.getBoundingClientRect();
  if (!r.width || !r.height) return;
  const k = Math.min(r.width / d.w, r.height / d.h);
  vImg.style.width = `${Math.floor(d.w * k)}px`;
  vImg.style.height = `${Math.floor(d.h * k)}px`;
}
if ('ResizeObserver' in window) new ResizeObserver(fit).observe(vWrap);
else addEventListener('resize', fit);

function buildStrip(series) {
  stripSeries = series;
  vStrip.textContent = '';
  order.filter((s) => s.startsWith(series)).forEach((slug) => {
    const d = info(slug);
    const b = document.createElement('button');
    b.type = 'button';
    b.dataset.slug = slug;
    const im = new Image();
    im.src = `img/${slug}-480.webp`;
    im.alt = '';
    im.width = d.w; im.height = d.h;
    im.decoding = 'async';
    b.append(im);
    b.addEventListener('click', () => show(slug));
    vStrip.append(b);
  });
}

function render(slug, quickSrc, swapImage = true) {
  current = slug;
  const d = info(slug);
  $('#v-kind').textContent = d.kind;
  $('#v-series').textContent = d.seriesTitle;
  $('#v-count').textContent = `${pad2(d.n)} / 06`;
  $('#v-no').textContent = `N. ${pad2(d.n)} — ${tr('v.frame')} ${d.n} ${tr('v.of')} 6`;
  $('#v-title').textContent = d.title;
  $('#v-desc').textContent = d.desc;
  $('#v-f-series').textContent = `${d.kind} · ${d.seriesTitle}`;
  $('#v-f-year').textContent = d.year;
  $('#v-f-fmt').textContent = d.fmt;
  $('#v-f-author').textContent = `${d.author} (Unsplash)`;
  vImg.alt = `${d.title}. ${d.desc}`;
  if (stripSeries !== d.series) buildStrip(d.series);
  $$('button', vStrip).forEach((b) => {
    const dd = info(b.dataset.slug);
    b.setAttribute('aria-label', `N. ${pad2(dd.n)}: ${dd.title}`);
    if (b.dataset.slug === slug) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current');
  });
  const i = order.indexOf(slug);
  const hadFocus = document.activeElement;
  vPrev.disabled = i === 0;
  vNext.disabled = i === order.length - 1;
  if (hadFocus === vPrev && vPrev.disabled) vNext.focus();
  if (hadFocus === vNext && vNext.disabled) vPrev.focus();
  if (!swapImage) return;
  // show something already in cache first, then upgrade to the best candidate
  const token = ++loadToken;
  const full = [480, 960, 1600].map((w) => `img/${slug}-${w}.webp ${w}w`).join(', ');
  vImg.removeAttribute('srcset');
  vImg.src = quickSrc || `img/${slug}-480.webp`;
  const upgrade = () => {
    if (token !== loadToken) return;
    vImg.sizes = `${Math.max(320, Math.round(vImg.getBoundingClientRect().width || 800))}px`;
    vImg.srcset = full;
  };
  if (vImg.complete && vImg.naturalWidth) upgrade();
  else vImg.addEventListener('load', upgrade, { once: true });
  fit();
}

function setHash(slug, mode) {
  const url = slug ? `#foto-${slug}` : `${location.pathname}${location.search}#serie`;
  try { history[mode === 'push' ? 'pushState' : 'replaceState'](slug ? { nf: slug } : null, '', url); } catch { /* file:// etc. */ }
}

function openViewer(slug, originBtn, push = true) {
  if (!order.includes(slug)) return;
  opener = originBtn || null;
  const originImg = originBtn ? $('img', originBtn) : null;
  const reveal = () => {
    current = slug;
    if (!viewer.open) viewer.showModal();
    render(slug, originImg && originImg.currentSrc);
    $('#v-close').focus({ preventScroll: true });
  };
  if (push) { setHash(slug, 'push'); pushed = true; }
  if (canVT && !reduce.matches && originImg) {
    originImg.style.viewTransitionName = 'nf-shot';
    const vt = document.startViewTransition(() => {
      originImg.style.viewTransitionName = '';
      reveal();
      vImg.style.viewTransitionName = 'nf-shot';
    });
    vt.finished.finally(() => { vImg.style.viewTransitionName = ''; });
  } else reveal();
}

function show(slug) {
  if (slug === current) return;
  render(slug);
  setHash(slug, 'replace');
  if (!reduce.matches && vWrap.animate) vWrap.animate([{ opacity: 0.15 }, { opacity: 1 }], { duration: 320, easing: 'ease-out' });
}
function step(delta) {
  const i = order.indexOf(current) + delta;
  if (i < 0 || i >= order.length) return;
  show(order[i]);
}

function landingImg() {
  // where the frame "lands" when the viewer closes: the opener if it shows the same frame, else the plate in the visible series
  const inView = (el) => { const r = el.getBoundingClientRect(); return r.width > 0 && r.bottom > 0 && r.top < innerHeight; };
  if (opener && opener.dataset.open === current && inView(opener)) return $('img', opener);
  const plate = $(`#f-${current} .plate__open`);
  if (plate && inView(plate)) return $('img', plate);
  const cell = $(`.cell__btn[data-open="${current}"]`);
  if (cell && inView(cell)) return $('img', cell);
  return null;
}

function closeVisual() {
  if (!viewer.open) return;
  const target = canVT && !reduce.matches ? landingImg() : null;
  if (target) {
    vImg.style.viewTransitionName = 'nf-shot';
    const vt = document.startViewTransition(() => {
      vImg.style.viewTransitionName = '';
      viewer.close();
      target.style.viewTransitionName = 'nf-shot';
    });
    vt.finished.finally(() => { target.style.viewTransitionName = ''; });
  } else viewer.close();
}
function requestClose() {
  if (pushed) { pushed = false; history.back(); }   // popstate does the visual close
  else { closeVisual(); setHash(null, 'replace'); }
}

document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-open]');
  if (b) openViewer(b.dataset.open, b);
});
$('#v-close').addEventListener('click', requestClose);
vPrev.addEventListener('click', () => step(-1));
vNext.addEventListener('click', () => step(1));
viewer.addEventListener('cancel', (e) => { e.preventDefault(); requestClose(); });
viewer.addEventListener('keydown', (e) => {
  if (e.altKey || e.ctrlKey || e.metaKey) return;
  if (e.key === 'ArrowRight') { e.preventDefault(); step(1); }
  else if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
  else if (e.key === 'Home') { e.preventDefault(); show(order[0]); }
  else if (e.key === 'End') { e.preventDefault(); show(order[order.length - 1]); }
});
viewer.addEventListener('close', () => {
  current = null; loadToken++;
  // the browser normally restores focus; make sure it never falls back to <body>
  const lost = !document.activeElement || document.activeElement === document.body;
  if (lost && opener && opener.isConnected && opener.offsetParent) opener.focus({ preventScroll: true });
});

// swipe
let sx = 0, sy = 0, tracking = false;
const stage = $('#v-stage');
stage.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) return; tracking = true; sx = e.clientX; sy = e.clientY; });
stage.addEventListener('pointerup', (e) => {
  if (!tracking) return; tracking = false;
  const dx = e.clientX - sx, dy = e.clientY - sy;
  if (Math.abs(dx) > 44 && Math.abs(dx) > Math.abs(dy) * 1.4) step(dx < 0 ? 1 : -1);
});
stage.addEventListener('pointercancel', () => { tracking = false; });

function syncFromLocation() {
  const m = location.hash.match(/^#foto-([a-z]+-\d\d)$/);
  if (m && order.includes(m[1])) {
    if (viewer.open) { if (m[1] !== current) render(m[1]); }
    else { selectSeries(info(m[1]).series); openViewer(m[1], null, false); }
    return true;
  }
  if (viewer.open) closeVisual();
  return false;
}
addEventListener('popstate', () => { pushed = syncFromLocation() && !!(history.state && history.state.nf); });

/* ------------------------------------------------------------------ form */
const form = $('#inquiry');
const done = $('#inquiry-done');
let sent = null;
const checks = [
  ['name', (v) => v.trim().length > 1],
  ['email', (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim())],
  ['msg', (v) => v.trim().length >= 10],
];
function validateField(name, ok) {
  const el = form.elements[name];
  const err = $(`#e-${name}`);
  const good = ok(el.value);
  el.setAttribute('aria-invalid', String(!good));
  err.hidden = good;
  err.dataset.key = `err.${name}`;
  err.textContent = good ? '' : tr(`err.${name}`);
  return good;
}
// Errors clear while typing, not on blur: a blur caused by pressing the submit button would remove an error line
// and move the button 26px up between mousedown and mouseup, so a click on its lower half was lost.
checks.forEach(([name, ok]) => form.elements[name].addEventListener('input', () => { if (form.elements[name].getAttribute('aria-invalid') === 'true') validateField(name, ok); }));
function fillSlip() {
  if (!sent) return;
  const slip = $('#done-slip');
  slip.textContent = '';
  const rows = [
    ['slip.name', sent.name], ['slip.email', sent.email], ['slip.kind', tr(`s.${sent.kind}.kind`)],
    ['slip.when', tr(`form.w${sent.when}`)], ['slip.place', sent.place], ['slip.msg', sent.msg], ['slip.state', tr('slip.stateval')],
  ];
  rows.filter(([, v]) => v).forEach(([k, v]) => {
    const row = document.createElement('div');
    const dt = document.createElement('dt'); dt.textContent = tr(k);
    const dd = document.createElement('dd'); dd.textContent = v;
    row.append(dt, dd); slip.append(row);
  });
}
form.addEventListener('submit', (e) => {
  e.preventDefault();
  const bad = checks.filter(([name, ok]) => !validateField(name, ok));
  if (bad.length) { form.elements[bad[0][0]].focus(); return; }
  const fd = new FormData(form);
  sent = Object.fromEntries([...fd.entries()].map(([k, v]) => [k, String(v).trim()]));   // stays in memory only
  fillSlip();
  form.hidden = true;
  done.hidden = false;
  $('#done-title').focus();
});
$('#inquiry-reset').addEventListener('click', () => {
  sent = null;
  form.reset();
  $$('[aria-invalid]', form).forEach((el) => el.removeAttribute('aria-invalid'));
  $$('.err', form).forEach((el) => { el.hidden = true; });
  done.hidden = true;
  form.hidden = false;
  form.elements.name.focus();
});

/* ------------------------------------------------------------------ boot */
// shared with the rest of the site: ?lang= (saved) → localStorage 'lang' → browser language
const LANGS = ['it', 'en'];
let initial = null;
try { const q = new URLSearchParams(location.search).get('lang'); if (LANGS.includes(q)) initial = q; } catch { /* ignore */ }
if (initial) { try { localStorage.setItem('lang', initial); } catch { /* private mode */ } }
else { try { const s = localStorage.getItem('lang'); if (LANGS.includes(s)) initial = s; } catch { /* ignore */ } }
if (!initial) initial = /^en/i.test(navigator.language || '') ? 'en' : 'it';
if (initial === 'en') setLang('en', false);
syncFromLocation();
