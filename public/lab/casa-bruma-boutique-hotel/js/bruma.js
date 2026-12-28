/* Casa Bruma — concept di design fittizio · Made by Paolo
   Vanilla ES module: no dependencies, no network calls. */

const root = document.documentElement;
const $ = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => [...c.querySelectorAll(s)];
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const setRM = () => root.classList.toggle('rm', reduced.matches);
setRM();

/* ───────── language ───────── */
const T = {
  it: {
    need: 'Scegli una data di arrivo e una di partenza.',
    past: 'La data di arrivo è già passata.',
    order: 'La partenza deve essere successiva all’arrivo.',
    long: 'Per soggiorni oltre le 21 notti scrivici: qui il limite è 21.',
    far: 'Accettiamo richieste fino a 18 mesi da oggi.',
    ok: (n, g) => `Date valide: ${n} ${n === 1 ? 'notte' : 'notti'}, ${g} ${g === 1 ? 'ospite' : 'ospiti'}. È una demo: non consultiamo alcuna disponibilità reale.`,
    go: 'Continua con la richiesta',
    name: 'Scrivi il tuo nome.',
    mail: 'Inserisci un indirizzo email valido.',
    sum: { stay: 'Soggiorno', nights: 'Notti', guests: 'Ospiti', room: 'Stanza', name: 'Nome', mail: 'Email', est: 'Stima indicativa' },
    any: 'Qualsiasi',
    est: (n, p, t) => `${n} × € ${p} = € ${t} (prezzi di fantasia)`,
    estFrom: (n, t) => `da € ${t} per ${n} ${n === 1 ? 'notte' : 'notti'} (prezzi di fantasia)`,
    menu: ['Menu', 'Chiudi'],
  },
  en: {
    need: 'Choose an arrival and a departure date.',
    past: 'The arrival date is already in the past.',
    order: 'Departure must be after arrival.',
    long: 'For stays over 21 nights, write to us: the limit here is 21.',
    far: 'We take requests up to 18 months ahead.',
    ok: (n, g) => `Valid dates: ${n} ${n === 1 ? 'night' : 'nights'}, ${g} ${g === 1 ? 'guest' : 'guests'}. This is a demo: no real availability is checked.`,
    go: 'Continue to the request',
    name: 'Please enter your name.',
    mail: 'Please enter a valid email address.',
    sum: { stay: 'Stay', nights: 'Nights', guests: 'Guests', room: 'Room', name: 'Name', mail: 'Email', est: 'Rough estimate' },
    any: 'Any room',
    est: (n, p, t) => `${n} × € ${p} = € ${t} (invented prices)`,
    estFrom: (n, t) => `from € ${t} for ${n} ${n === 1 ? 'night' : 'nights'} (invented prices)`,
    menu: ['Menu', 'Close'],
  },
};
let lang = 'it';
const rerender = [];
function setLang(l, persist) {
  lang = l;
  root.lang = l;
  $$('[data-en]').forEach(el => {
    if (el._it === undefined) el._it = el.innerHTML;
    el.innerHTML = l === 'en' ? el.dataset.en : el._it;
  });
  $$('[data-en-attr]').forEach(el => {
    const i = el.dataset.enAttr.indexOf(':');
    const name = el.dataset.enAttr.slice(0, i), val = el.dataset.enAttr.slice(i + 1);
    if (el._itAttr === undefined) el._itAttr = el.getAttribute(name);
    el.setAttribute(name, l === 'en' ? val : el._itAttr);
  });
  $$('.lang button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.lang === l)));
  rerender.forEach(fn => fn());
  // one language choice for the whole of madebypaolo.it: localStorage key "lang"
  if (persist) { try { localStorage.setItem('lang', l); } catch { /* private mode */ } }
}
$$('.lang button').forEach(b => b.addEventListener('click', () => setLang(b.dataset.lang, true)));

/* ───────── header ───────── */
const top = $('.top'), hero = $('.hero'), nav = $('#nav'), menuBtn = $('.menu-btn');
function closeMenu() { nav.classList.remove('open'); menuBtn.setAttribute('aria-expanded', 'false'); }
menuBtn.addEventListener('click', () => {
  const open = nav.classList.toggle('open');
  menuBtn.setAttribute('aria-expanded', String(open));
});
nav.addEventListener('click', e => { if (e.target.closest('a')) closeMenu(); });
const navLinks = $$('.nav a');
const secIO = new IntersectionObserver(es => es.forEach(e => {
  if (!e.isIntersecting) return;
  navLinks.forEach(a => a.getAttribute('href') === '#' + e.target.id ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
}), { rootMargin: '-45% 0px -50% 0px' });
['arrivo', 'stanze', 'giornata', 'dintorni', 'soggiorno'].forEach(id => secIO.observe(document.getElementById(id)));

/* ───────── hero: window → room ───────── */
const stage = $('.stage'), world = $('.world'), copy = $('.hero-copy'), side = $('.hero-side'), arrival = $('.arrival');
const VC = { x: 0.4625, y: 0.415 };           // centre of the window glass inside the interior photograph
let geo = null, p = 0, manual = 0, manualTarget = 0, mx = 0, my = 0, tx = 0, ty = 0, raf = 0, heroOn = true;

function measure() {
  const vw = stage.clientWidth, vh = stage.clientHeight;
  const w0 = { x: world.offsetLeft, y: world.offsetTop, w: world.offsetWidth, h: world.offsetHeight };
  let fw, fh, fx, fy;
  if (vw / vh < 0.9) {                       // portrait: a band of room, text underneath
    fw = vw * 1.95; fh = fw / 1.5; fx = -0.205 * fw; fy = vh * 0.36 - fh * 0.5;
  } else {                                   // landscape: the room fills the screen
    fw = Math.max(vw, vh * 1.5) * 1.02; fh = fw / 1.5; fx = (vw - fw) * 0.5; fy = (vh - fh) * 0.3;
  }
  stage.classList.toggle('portrait', vw / vh < 0.9);
  geo = { w0, s1: fw / w0.w, c0: { x: w0.x + VC.x * w0.w, y: w0.y + VC.y * w0.h }, c1: { x: fx + VC.x * fw, y: fy + VC.y * fh } };
}
function heroProgress() {
  const r = hero.getBoundingClientRect();
  const span = hero.offsetHeight - stage.clientHeight;
  heroOn = r.bottom > 0 && r.top < innerHeight;
  return span > 0 ? clamp(-r.top / span) : 0;
}
function render() {
  raf = 0;
  const still = root.classList.contains('rm');
  p = still ? 0 : heroProgress();
  manual += (manualTarget - manual) * (still ? 1 : 0.06);
  mx += (tx - mx) * 0.07; my += (ty - my) * 0.07;
  const e = smooth(0.12, 0.88, p);
  const s = Math.exp(Math.log(geo.s1) * e);
  const cx = geo.c0.x + (geo.c1.x - geo.c0.x) * e, cy = geo.c0.y + (geo.c1.y - geo.c0.y) * e;
  world.style.transform = `translate3d(${(cx - geo.w0.x - VC.x * geo.w0.w * s).toFixed(2)}px,${(cy - geo.w0.y - VC.y * geo.w0.h * s).toFixed(2)}px,0) scale(${s.toFixed(5)})`;
  const c = 1 - smooth(0.01, 0.12, p);
  const st = stage.style;
  st.setProperty('--o', (1 - (stage.classList.contains('portrait') ? smooth(0.05, 0.27, p) : smooth(0.12, 0.44, p))).toFixed(4));
  st.setProperty('--eve', Math.max(smooth(0.2, 0.64, p), manual).toFixed(4));
  st.setProperty('--in', smooth(0.03, 0.17, p).toFixed(4));
  st.setProperty('--copy', c.toFixed(4));
  st.setProperty('--z', e.toFixed(4));
  st.setProperty('--mx', (mx * (1 - e)).toFixed(4));
  st.setProperty('--my', (my * (1 - e)).toFixed(4));
  arrival.style.setProperty('--arr', smooth(0.76, 0.92, p).toFixed(4));
  const hide = c < 0.02 ? 'hidden' : '';
  copy.style.visibility = hide; side.style.visibility = hide;
  if (Math.abs(manualTarget - manual) > 0.002 || Math.abs(tx - mx) > 0.002 || Math.abs(ty - my) > 0.002) ask();
}
const ask = () => { if (!raf) raf = requestAnimationFrame(render); };

measure(); render();
addEventListener('scroll', () => {
  top.classList.toggle('solid', scrollY > hero.offsetHeight - 90);
  if (heroOn || hero.getBoundingClientRect().bottom > 0) ask();
}, { passive: true });
top.classList.toggle('solid', scrollY > hero.offsetHeight - 90);
let rz = 0;
addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { measure(); ask(); }, 120); });
reduced.addEventListener('change', () => { setRM(); requestAnimationFrame(() => { measure(); ask(); }); });
if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
  stage.addEventListener('pointermove', ev => {
    if (root.classList.contains('rm')) return;
    tx = ev.clientX / innerWidth * 2 - 1; ty = ev.clientY / innerHeight * 2 - 1; ask();
  });
  stage.addEventListener('pointerleave', () => { tx = 0; ty = 0; ask(); });
}
// morning / evening on the landscape
$$('.hero .daynight button').forEach(b => b.addEventListener('click', () => {
  manualTarget = +b.dataset.time;
  $$('.hero .daynight button').forEach(o => o.setAttribute('aria-pressed', String(o === b)));
  ask();
}));
// foreground pines: same photograph, masked, so the mist can drift behind them
{
  const m = $('.v-m'), fg = $('.v-fg');
  const on = () => { fg.style.backgroundImage = `url("${m.currentSrc || m.src}")`; fg.classList.add('on'); };
  if (m && fg) { if (m.complete && m.naturalWidth) on(); else m.addEventListener('load', on, { once: true }); }
  addEventListener('load', () => { measure(); ask(); });
}

/* ───────── dates ───────── */
const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const today = new Date(); today.setHours(0, 0, 0, 0);
const plus = n => { const d = new Date(today); d.setDate(d.getDate() + n); return d; };
const parse = v => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v); return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null; };
function checkDates(a, b) {
  const d1 = parse(a), d2 = parse(b);
  if (!d1 || !d2) return { err: 'need' };
  if (d1 < today) return { err: 'past' };
  const nights = Math.round((d2 - d1) / 864e5);
  if (nights < 1) return { err: 'order' };
  if (nights > 21) return { err: 'long' };
  if (d1 > plus(548)) return { err: 'far' };
  return { nights, d1, d2 };
}
const fmtDate = d => new Intl.DateTimeFormat(lang === 'en' ? 'en-GB' : 'it-IT', { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' }).format(d);
const aIn = $('#a-in'), aOut = $('#a-out'), aG = $('#a-g'), bIn = $('#b-in'), bOut = $('#b-out'), bG = $('#b-g'), bRoom = $('#b-room');
[aIn, bIn].forEach(i => { i.min = iso(today); i.value = iso(plus(16)); });
[aOut, bOut].forEach(i => { i.min = iso(plus(1)); i.value = iso(plus(19)); });
const link = (a, b) => a.addEventListener('change', () => { b.value = a.value; });
link(aIn, bIn); link(aOut, bOut); link(aG, bG); link(bIn, aIn); link(bOut, aOut); link(bG, aG);

// hero availability (local check only)
const msg = $('#avail-msg');
let availState = null;
function paintAvail() {
  if (!availState) return;
  msg.className = 'avail-msg ' + (availState.err ? 'bad' : 'ok');
  if (availState.err) { msg.textContent = T[lang][availState.err]; return; }
  msg.textContent = T[lang].ok(availState.nights, +aG.value) + ' ';
  const a = document.createElement('a');
  a.href = '#richiesta'; a.textContent = T[lang].go + ' →';
  msg.append(a);
}
rerender.push(paintAvail);
$('#avail').addEventListener('submit', ev => {
  ev.preventDefault();
  availState = checkDates(aIn.value, aOut.value);
  aIn.setAttribute('aria-invalid', String(['need', 'past', 'far'].includes(availState.err)));
  aOut.setAttribute('aria-invalid', String(['need', 'order', 'long'].includes(availState.err)));
  if (!availState.err) { bIn.value = aIn.value; bOut.value = aOut.value; bG.value = aG.value; }
  paintAvail();
});

/* ───────── tabs (rooms, routes) ───────── */
function tabs(list, onSelect) {
  const items = $$('[role="tab"]', list);
  const select = (t, focus) => {
    items.forEach(o => {
      const on = o === t;
      o.setAttribute('aria-selected', String(on));
      o.tabIndex = on ? 0 : -1;
      const panel = document.getElementById(o.getAttribute('aria-controls'));
      panel.hidden = !on;
      if (on) { panel.classList.remove('enter'); void panel.offsetWidth; panel.classList.add('enter'); }
    });
    if (focus) t.focus();
    onSelect && onSelect(t);
  };
  items.forEach((t, i) => {
    t.addEventListener('click', () => select(t));
    t.addEventListener('keydown', ev => {
      const k = ev.key; let n = null;
      if (k === 'ArrowRight' || k === 'ArrowDown') n = items[(i + 1) % items.length];
      else if (k === 'ArrowLeft' || k === 'ArrowUp') n = items[(i - 1 + items.length) % items.length];
      else if (k === 'Home') n = items[0];
      else if (k === 'End') n = items[items.length - 1];
      if (n) { ev.preventDefault(); select(n, true); }
    });
  });
  return { select, items };
}
const rooms = $('.rooms');
const roomTabs = tabs($('.tabs'), closeSpots);

// morning / evening in the rooms
$$('.rooms-time button').forEach(b => b.addEventListener('click', () => {
  rooms.dataset.time = b.dataset.time;
  $$('.rooms-time button').forEach(o => o.setAttribute('aria-pressed', String(o === b)));
}));

// photo hotspots
const spotBtns = $$('.spots button');
function closeSpots(except) { spotBtns.forEach(b => { if (b !== except) b.setAttribute('aria-expanded', 'false'); }); }
$$('.spots li').forEach(li => {
  if (parseFloat(li.style.getPropertyValue('--x')) > 55) li.classList.add('flip');
  if (parseFloat(li.style.getPropertyValue('--y')) > 55) li.classList.add('up');
});
spotBtns.forEach(b => b.addEventListener('click', ev => {
  ev.stopPropagation();
  const open = b.getAttribute('aria-expanded') === 'true';
  closeSpots(b);
  b.setAttribute('aria-expanded', String(!open));
}));
document.addEventListener('click', ev => { if (!ev.target.closest('.note')) closeSpots(); });
document.addEventListener('keydown', ev => {
  if (ev.key !== 'Escape') return;
  const open = spotBtns.find(b => b.getAttribute('aria-expanded') === 'true');
  if (open) { open.setAttribute('aria-expanded', 'false'); open.focus(); }
  if (nav.classList.contains('open')) { closeMenu(); menuBtn.focus(); }
});
// "ask for this room" pre-selects it in the request form
$$('[data-pick]').forEach(a => a.addEventListener('click', () => { bRoom.value = a.dataset.pick; }));

// routes
const map = $('.map');
tabs($('.route-tabs'), t => {
  map.dataset.route = t.dataset.route;
  map.classList.remove('draw'); void map.offsetWidth; map.classList.add('draw');
});

/* ───────── reveals ───────── */
const io = new IntersectionObserver(es => es.forEach(e => {
  if (!e.isIntersecting) return;
  e.target.classList.add(e.target === map ? 'draw' : 'in');
  io.unobserve(e.target);
}), { threshold: 0.18 });
$$('.reveal').forEach(el => io.observe(el));
io.observe(map);

/* ───────── booking request (local mock) ───────── */
const book = $('#book'), done = $('#book-done'), sum = $('#done-sum');
const fName = $('#b-name'), fMail = $('#b-mail');
const errs = { dates: $('#b-dates-err'), name: $('#b-name-err'), mail: $('#b-mail-err') };
let bookState = null, bookErr = {};
function paintErrors() {
  errs.dates.textContent = bookErr.dates ? T[lang][bookErr.dates] : '';
  errs.name.textContent = bookErr.name ? T[lang].name : '';
  errs.mail.textContent = bookErr.mail ? T[lang].mail : '';
}
function paintSummary() {
  if (!bookState) return;
  const t = T[lang], s = bookState;
  const room = s.room || t.any;
  const price = s.room ? +$(`.room[data-room="${s.room}"]`).dataset.price : 220;
  const est = s.room ? t.est(s.nights, price, (s.nights * price).toLocaleString(lang === 'en' ? 'en-GB' : 'it-IT')) : t.estFrom(s.nights, (s.nights * price).toLocaleString(lang === 'en' ? 'en-GB' : 'it-IT'));
  const rows = [[t.sum.stay, `${fmtDate(s.d1)} → ${fmtDate(s.d2)}`], [t.sum.nights, s.nights], [t.sum.guests, s.guests], [t.sum.room, room], [t.sum.name, s.name], [t.sum.mail, s.mail], [t.sum.est, est]];
  sum.replaceChildren(...rows.map(([k, v]) => {
    const d = document.createElement('div'), dt = document.createElement('dt'), dd = document.createElement('dd');
    dt.textContent = k; dd.textContent = v; d.append(dt, dd); return d;
  }));
}
rerender.push(paintErrors, paintSummary);
book.addEventListener('submit', ev => {
  ev.preventDefault();
  const d = checkDates(bIn.value, bOut.value);
  const name = fName.value.trim(), mail = fMail.value.trim();
  bookErr = { dates: d.err, name: name.length < 2, mail: !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(mail) };
  bIn.setAttribute('aria-invalid', String(['need', 'past', 'far'].includes(d.err)));
  bOut.setAttribute('aria-invalid', String(['need', 'order', 'long'].includes(d.err)));
  fName.setAttribute('aria-invalid', String(bookErr.name));
  fMail.setAttribute('aria-invalid', String(bookErr.mail));
  paintErrors();
  if (bookErr.dates || bookErr.name || bookErr.mail) {
    (bookErr.dates ? (bIn.getAttribute('aria-invalid') === 'true' ? bIn : bOut) : bookErr.name ? fName : fMail).focus();
    return;
  }
  // Nothing leaves the page: the "request" only exists in this variable.
  bookState = { ...d, guests: +bG.value, room: bRoom.value, name, mail };
  paintSummary();
  book.hidden = true; done.hidden = false; done.focus({ preventScroll: true });
  done.scrollIntoView({ block: 'nearest', behavior: reduced.matches ? 'auto' : 'smooth' });
});
$('#book-edit').addEventListener('click', () => { done.hidden = true; book.hidden = false; bIn.focus(); });

/* ───────── concept badge: step aside rather than sit on top of a control or a line of text ───────── */
{
  const mark = $('.concept');
  const CTRL = 'a[href],button,input,select,textarea,summary,[role="button"],[tabindex="0"]';
  const range = document.createRange();
  const near = (r, m, pad) => r.width >= 2 && r.right >= m.left - pad && r.left <= m.right + pad && r.bottom >= m.top - pad && r.top <= m.bottom + pad;
  // line boxes of the element's own text, so a wide block with a short line does not count
  const textNear = (el, m) => [...el.childNodes].some(n => {
    if (n.nodeType !== 3 || !n.nodeValue.trim()) return false;
    range.selectNodeContents(n);
    return [...range.getClientRects()].some(r => near(r, m, 4));
  });
  let queued = false;
  const check = () => {
    queued = false;
    const m = mark.getBoundingClientRect();
    const hit = $$('body *').some(el => {
      if (el === mark || mark.contains(el) || !near(el.getBoundingClientRect(), m, 8)) return false;
      if (!el.matches(CTRL) && !textNear(el, m)) return false;
      return !el.checkVisibility || el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true });
    });
    mark.classList.toggle('away', hit);
  };
  const ask = () => { if (!queued) { queued = true; requestAnimationFrame(check); } };
  const askTwice = () => { ask(); setTimeout(ask, 450); }; // again once tabs, menu or form have settled
  addEventListener('scroll', ask, { passive: true });
  addEventListener('resize', ask);
  document.addEventListener('click', askTwice);
  document.addEventListener('keyup', askTwice);
  rerender.push(ask);
  check();
}

/* ───────── initial language: ?lang= → saved choice → browser language → Italian ───────── */
{
  const q = new URLSearchParams(location.search).get('lang');
  let l = q === 'it' || q === 'en' ? q : null;
  const fromUrl = !!l;
  if (!l) { try { const s = localStorage.getItem('lang'); if (s === 'it' || s === 'en') l = s; } catch { /* ignore */ } }
  if (!l) l = (navigator.language || '').toLowerCase().startsWith('en') ? 'en' : 'it';
  if (l !== 'it' || fromUrl) setLang(l, fromUrl);
}
