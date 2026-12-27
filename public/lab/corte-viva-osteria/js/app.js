// Corte Viva — concept. Small hand-written behaviours, no dependencies.
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const root = document.documentElement;
const reduceMq = matchMedia('(prefers-reduced-motion: reduce)');
const reduced = () => reduceMq.matches;

/* ------------------------------------------------------------------ i18n */
const ATTRS = { enLabel: 'aria-label', enAlt: 'alt', enPh: 'placeholder', enTitle: 'title', enContent: 'content' };
let lang = 'it';
const rerender = []; // dynamic strings re-rendered on language change

$$('[data-en]').forEach((el) => { el.dataset.it = el.innerHTML; });
for (const [key, attr] of Object.entries(ATTRS)) {
  const sel = `[data-${key.replace(/[A-Z]/g, (m) => '-' + m.toLowerCase())}]`;
  $$(sel).forEach((el) => { el.dataset[key.replace('en', 'it')] = el.getAttribute(attr) ?? ''; });
}
function setLang(next, persist = true) {
  lang = next === 'en' ? 'en' : 'it';
  root.lang = lang;
  $$('[data-en]').forEach((el) => { el.innerHTML = lang === 'en' ? el.dataset.en : el.dataset.it; });
  for (const [key, attr] of Object.entries(ATTRS)) {
    const itKey = key.replace('en', 'it');
    $$(`[data-${key.replace(/[A-Z]/g, (m) => '-' + m.toLowerCase())}]`).forEach((el) => {
      el.setAttribute(attr, lang === 'en' ? el.dataset[key] : el.dataset[itKey]);
    });
  }
  rerender.forEach((fn) => fn());
  if (persist) { try { localStorage.setItem('lang', lang); } catch { /* private mode */ } }
}
const t = (it, en) => (lang === 'en' ? en : it);
$('#lang').addEventListener('click', () => setLang(lang === 'it' ? 'en' : 'it'));

/* --------------------------------------------------------- opening hours */
// minutes from midnight; 0 = Sunday
const HOURS = {
  0: [[720, 930]],
  1: [],
  2: [[720, 870], [1140, 1350]],
  3: [[720, 870], [1140, 1350]],
  4: [[720, 870], [1140, 1350]],
  5: [[720, 870], [1140, 1350]],
  6: [[720, 900], [1140, 1380]],
};
const DAYS = {
  it: ['domenica', 'lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato'],
  en: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
};
const hm = (m) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;

function renderStatus() {
  const now = new Date();
  const day = now.getDay();
  const mins = now.getHours() * 60 + now.getMinutes();
  const today = HOURS[day];
  const current = today.find(([a, b]) => mins >= a && mins < b);
  let long, short;
  if (current) {
    long = t(`Aperto ora · fino alle ${hm(current[1])}`, `Open now · until ${hm(current[1])}`);
    short = t(`Aperto · fino alle ${hm(current[1])}`, `Open · until ${hm(current[1])}`);
  } else {
    const later = today.find(([a]) => a > mins);
    if (later) {
      long = t(`Chiuso ora · apre alle ${hm(later[0])}`, `Closed now · opens at ${hm(later[0])}`);
      short = t(`Apre alle ${hm(later[0])}`, `Opens at ${hm(later[0])}`);
    } else {
      let d = day, n = 0;
      do { d = (d + 1) % 7; n += 1; } while (!HOURS[d].length);
      const when = n === 1 ? t('domani', 'tomorrow') : DAYS[lang][d];
      long = t(`Chiuso ora · riapre ${when} alle ${hm(HOURS[d][0][0])}`, `Closed now · back ${when} at ${hm(HOURS[d][0][0])}`);
      short = t(`Riapre ${when} alle ${hm(HOURS[d][0][0])}`, `Back ${when} at ${hm(HOURS[d][0][0])}`);
    }
  }
  $$('.js-status').forEach((el) => { el.textContent = long; });
  $$('.js-status-short').forEach((el) => { el.textContent = short; });
  $$('.status, .mbar-s').forEach((el) => el.classList.toggle('is-open', !!current));

  const names = [t('Pranzo', 'Lunch'), t('Cena', 'Dinner')];
  $$('.js-today').forEach((el) => {
    el.textContent = today.length
      ? today.map(([a, b], i) => `${names[a >= 1000 ? 1 : i]} ${hm(a)}–${hm(b)}`).join(' · ')
      : t('Oggi la corte riposa. Riapriamo domani a pranzo.', 'The courtyard rests today. Back tomorrow for lunch.');
  });
  $$('.hours tr').forEach((tr) => {
    const on = Number(tr.dataset.day) === day;
    tr.classList.toggle('is-today', on);
    const th = $('th', tr);
    if (on) th.dataset.today = t('oggi', 'today'); else delete th.dataset.today;
  });
  const fmt = new Intl.DateTimeFormat(lang === 'en' ? 'en-GB' : 'it-IT', { weekday: 'long', day: 'numeric', month: 'long' });
  $$('.js-date').forEach((el) => { el.textContent = fmt.format(now); });
}
rerender.push(renderStatus);
setInterval(renderStatus, 60000);

/* ------------------------------------------------------- scroll reveals */
if ('IntersectionObserver' in window) {
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
  }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
  $$('.rv, .float').forEach((el) => io.observe(el));
} else {
  $$('.rv, .float').forEach((el) => el.classList.add('in'));
}

/* --------------------------------------------------------------- marquee */
{
  const mq = $('[data-marquee]');
  const btn = $('.mq-pause', mq);
  btn.addEventListener('click', () => {
    const paused = mq.classList.toggle('is-paused');
    btn.setAttribute('aria-pressed', String(paused));
  });
}

/* ------------------------------------------------------------------ menu */
{
  const book = $('#book');
  const tabs = $$('.tab', book);
  const pages = $$('.page', book);
  const hoverable = matchMedia('(hover: hover) and (pointer: fine)');
  let cur = 0;
  let endTurn = null;
  let timer = 0;
  const isList = () => book.classList.contains('is-list');

  const rails = pages.map((page) => {
    const rail = $('.rail', page);
    const cards = $$('.card', rail);
    const dishes = $$('.dish[data-card]', page);
    const count = $('.rail-count b', page);
    let on = -1;
    const setOn = (k) => {
      if (k === on) return;
      on = k;
      cards.forEach((c, i) => c.classList.toggle('is-on', i === k));
      dishes.forEach((d) => d.classList.toggle('is-lit', Number(d.dataset.card) === k));
      count.textContent = String(k + 1);
    };
    const left = (k) => cards[k].offsetLeft - cards[0].offsetLeft;
    const nearest = () => {
      let best = 0, dist = Infinity;
      cards.forEach((c, i) => { const d = Math.abs(left(i) - rail.scrollLeft); if (d < dist) { dist = d; best = i; } });
      return best;
    };
    const goTo = (k, instant = false) => {
      k = Math.max(0, Math.min(cards.length - 1, k));
      setOn(k);
      rail.scrollTo({ left: left(k), behavior: instant || reduced() ? 'auto' : 'smooth' });
    };
    let raf = 0, programmatic = 0;
    rail.addEventListener('scroll', () => {
      if (raf) return;
      raf = requestAnimationFrame(() => { raf = 0; if (Date.now() > programmatic) setOn(nearest()); });
    }, { passive: true });
    const go = (k, instant) => { programmatic = Date.now() + (instant ? 0 : 650); goTo(k, instant); };

    $$('.rail-btn', page).forEach((b) => b.addEventListener('click', () => go(on + Number(b.dataset.dir))));
    rail.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') { e.preventDefault(); go(on + 1); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); go(on - 1); }
    });
    $$('.dish-see', page).forEach((b) => {
      const k = Number(b.dataset.card);
      b.addEventListener('focus', () => { if (!isList()) go(k); });
      b.addEventListener('click', () => {
        if (isList()) return;
        const r = rail.getBoundingClientRect();
        const shown = Math.min(r.bottom, innerHeight) - Math.max(r.top, 70);
        if (shown < r.height * 0.6) {
          // the photo is off screen (stacked layout): bring it back, already on the right plate
          go(k, true);
          rail.scrollIntoView({ block: 'center', behavior: reduced() ? 'auto' : 'smooth' });
        } else go(k);
      });
    });
    dishes.forEach((d) => d.addEventListener('pointerenter', () => { if (hoverable.matches && !isList()) go(Number(d.dataset.card)); }));

    // drag with the mouse, like pulling a tray of plates
    let drag = null;
    rail.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      drag = { x: e.clientX, left: rail.scrollLeft, moved: false };
      rail.setPointerCapture(e.pointerId);
    });
    rail.addEventListener('pointermove', (e) => {
      if (!drag) return;
      const dx = e.clientX - drag.x;
      if (!drag.moved && Math.abs(dx) > 4) { drag.moved = true; rail.classList.add('dragging'); }
      if (drag.moved) rail.scrollLeft = drag.left - dx;
    });
    const endDrag = () => {
      if (!drag) return;
      const moved = drag.moved;
      drag = null;
      if (!moved) return;
      const k = nearest();
      const target = left(k);
      rail.classList.remove('dragging');
      rail.scrollLeft = rail.scrollLeft; // keep position while snap re-engages
      go(k);
      if (Math.abs(target - rail.scrollLeft) < 2) setOn(k);
    };
    rail.addEventListener('pointerup', endDrag);
    rail.addEventListener('pointercancel', endDrag);
    $$('img', rail).forEach((img) => { img.draggable = false; });

    setOn(0);
    return { go, setOn };
  });

  const syncInert = () => pages.forEach((p, i) => { p.inert = !isList() && i !== cur; });

  function select(i, focusTab = false) {
    i = (i + tabs.length) % tabs.length;
    tabs.forEach((tab, k) => {
      tab.setAttribute('aria-selected', String(k === i));
      tab.tabIndex = k === i ? 0 : -1;
    });
    if (focusTab) tabs[i].focus();
    if (i === cur) return;
    if (endTurn) endTurn();
    const from = pages[cur];
    const to = pages[i];
    const forward = i > cur;
    cur = i;
    rails[i].go(0, true);
    to.classList.add('is-active');
    from.classList.remove('is-active');
    syncInert();
    if (reduced() || isList()) return;
    if (forward) from.classList.add('turn-out');
    else { to.classList.add('turn-in'); from.classList.add('under'); }
    to.classList.add('rail-in');
    endTurn = () => {
      clearTimeout(timer);
      from.classList.remove('turn-out', 'under');
      to.classList.remove('turn-in');
      endTurn = null;
    };
    timer = setTimeout(endTurn, 760);
    setTimeout(() => to.classList.remove('rail-in'), 1100);
  }

  tabs.forEach((tab, i) => {
    tab.addEventListener('click', () => select(i));
    tab.addEventListener('keydown', (e) => {
      const map = { ArrowRight: cur + 1, ArrowLeft: cur - 1, Home: 0, End: tabs.length - 1 };
      if (e.key in map) { e.preventDefault(); select(map[e.key], true); }
    });
  });

  const viewBtns = $$('.view-b[data-view]');
  viewBtns.forEach((b) => b.addEventListener('click', () => {
    const list = b.dataset.view === 'lista';
    if (endTurn) endTurn();
    book.classList.toggle('is-list', list);
    viewBtns.forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    $('#hint-foto').hidden = list;
    syncInert();
  }));
  $('#stampa').addEventListener('click', () => window.print());
  syncInert();

  // the plate above the menu turns with the page scroll
  const plate = $('.js-plate');
  const section = $('#menu');
  let visible = false, raf = 0;
  const turnPlate = () => { raf = 0; plate.style.rotate = `${(scrollY * 0.05).toFixed(2)}deg`; };
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; }, { rootMargin: '200px' }).observe(section);
    addEventListener('scroll', () => { if (visible && !raf && !reduced()) raf = requestAnimationFrame(turnPlate); }, { passive: true });
  }
}

/* --------------------------------------------------------------- booking */
{
  const form = $('#form');
  const done = $('#done');
  const people = $('#people');
  const peopleOut = $('#people-out');
  const date = $('#date');
  const slots = $('#slots');
  const dayHelp = $('.js-dayhelp');
  const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const parse = (v) => { const [y, m, d] = v.split('-').map(Number); return new Date(y, m - 1, d); };
  const fmtDay = (d) => new Intl.DateTimeFormat(lang === 'en' ? 'en-GB' : 'it-IT', { weekday: 'long', day: 'numeric', month: 'long' }).format(d);
  let last = null;

  $$('.step', form).forEach((b) => b.addEventListener('click', () => {
    const n = Math.max(1, Math.min(10, Number(people.value) + Number(b.dataset.step)));
    people.value = String(n);
    peopleOut.textContent = String(n);
  }));

  const slotTimes = (day) => HOURS[day].flatMap(([a, b], i) => {
    const out = [];
    for (let m = a + (a >= 1000 ? 30 : 0); m <= b - 60; m += 30) out.push({ m, dinner: a >= 1000, first: out.length === 0, i });
    return out;
  });
  const isFull = (key) => { let h = 7; for (const c of key) h = (h * 31 + c.charCodeAt(0)) % 9973; return h % 5 === 0; };

  function renderSlots() {
    const chosen = form.elements.time ? form.elements.time.value : '';
    if (!date.value) return;
    const d = parse(date.value);
    const now = new Date();
    const sameDay = iso(now) === date.value;
    const nowM = now.getHours() * 60 + now.getMinutes();
    const list = slotTimes(d.getDay()).filter((s) => !sameDay || s.m > nowM + 30);
    dayHelp.textContent = fmtDay(d);
    if (!list.length) {
      slots.innerHTML = `<p class="slots-msg">${HOURS[d.getDay()].length
        ? t('Per oggi la cucina ha già chiuso le comande. Scegli un altro giorno.', 'The kitchen has stopped taking orders for today. Pick another day.')
        : t('Il lunedì la corte riposa. Scegli un altro giorno: da martedì a domenica ci siamo.', 'The courtyard rests on Mondays. Pick another day: we’re here Tuesday to Sunday.')}</p>`;
      return;
    }
    let html = '';
    let group = null;
    for (const s of list) {
      if (group !== s.dinner) { group = s.dinner; html += `<p class="slots-g">${s.dinner ? t('Cena', 'Dinner') : t('Pranzo', 'Lunch')}</p>`; }
      const time = hm(s.m);
      const full = isFull(date.value + time);
      html += `<label class="slot"><input type="radio" name="time" value="${time}"${full ? ' disabled' : ''}${!full && time === chosen ? ' checked' : ''}><span><b>${time}</b>${full ? `<small>${t('pieno', 'full')}</small>` : ''}</span></label>`;
    }
    slots.innerHTML = html;
  }

  // default day: today if it still has room, otherwise the next open day
  {
    const now = new Date();
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    date.min = iso(d);
    const max = new Date(d); max.setDate(max.getDate() + 60); date.max = iso(max);
    const nowM = now.getHours() * 60 + now.getMinutes();
    let guard = 0;
    while (guard++ < 8) {
      const has = slotTimes(d.getDay()).some((s) => iso(d) !== iso(now) || s.m > nowM + 30);
      if (has) break;
      d.setDate(d.getDate() + 1);
    }
    date.value = iso(d);
  }
  date.addEventListener('change', renderSlots);
  rerender.push(renderSlots);

  const setErr = (id, field, msg) => {
    const el = $(`#err-${id}`);
    el.textContent = msg || '';
    el.hidden = !msg;
    if (field) { if (msg) field.setAttribute('aria-invalid', 'true'); else field.removeAttribute('aria-invalid'); }
    return !msg;
  };
  const summary = () => {
    if (!last) return;
    const n = last.people;
    $('#done-sum').textContent = t(
      `${last.name} · tavolo per ${n} ${n === 1 ? 'persona' : 'persone'} · ${fmtDay(parse(last.date))} alle ${last.time}`,
      `${last.name} · table for ${n} · ${fmtDay(parse(last.date))} at ${last.time}`,
    );
  };
  rerender.push(summary);

  form.addEventListener('submit', (e) => {
    e.preventDefault(); // mock flow: nothing leaves the page
    const name = form.elements.name;
    const phone = form.elements.phone;
    const time = form.elements.time ? form.elements.time.value : '';
    const okTime = setErr('time', null, time ? '' : t('Scegli un orario tra quelli liberi.', 'Pick one of the available times.'));
    const okName = setErr('name', name, name.value.trim().length >= 2 ? '' : t('Scrivi un nome per il tavolo.', 'Add a name for the table.'));
    const okPhone = setErr('phone', phone, phone.value.replace(/\D/g, '').length >= 6 ? '' : t('Serve un numero per richiamarti (almeno 6 cifre).', 'We need a number to call you back (at least 6 digits).'));
    if (!okTime) { const first = $('input[name="time"]:not(:disabled)', form) || date; first.focus(); return; }
    if (!okName) { name.focus(); return; }
    if (!okPhone) { phone.focus(); return; }
    last = { name: name.value.trim(), people: Number(people.value), date: date.value, time };
    summary();
    form.hidden = true;
    done.hidden = false;
    $('#done-h').focus({ preventScroll: true });
    $('#ticket').scrollIntoView({ block: 'nearest', behavior: reduced() ? 'auto' : 'smooth' });
  });
  ['name', 'phone'].forEach((id) => form.elements[id].addEventListener('input', () => setErr(id, form.elements[id], '')));
  slots.addEventListener('change', () => setErr('time', null, ''));

  $('#again').addEventListener('click', () => {
    last = null;
    form.reset();
    people.value = '2'; peopleOut.textContent = '2';
    date.value = date.value || date.min;
    done.hidden = true;
    form.hidden = false;
    renderSlots();
    $('.step', form).focus();
  });
  form.addEventListener('reset', () => { const keep = date.value; setTimeout(() => { date.value = keep; renderSlots(); }); });

  const call = $('#call');
  call.addEventListener('click', () => {
    const note = $('#call-note');
    note.hidden = !note.hidden;
    call.setAttribute('aria-expanded', String(!note.hidden));
  });
}

/* ------------------------------------------------ mobile reservation bar */
{
  const bar = $('#mbar');
  if ('IntersectionObserver' in window) {
    const seen = new Map();
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => seen.set(e.target, e.isIntersecting));
      bar.classList.toggle('show', ![...seen.values()].some(Boolean));
    });
    [$('.hero .cta-row'), $('#prenota'), $('.foot')].forEach((el) => io.observe(el));
  }
}

/* ------------------------------------------------------------------ boot */
// The inline script in <head> has already resolved the language (?lang= → saved choice → browser
// language → Italian) and put it on <html lang>. Only a choice made in the URL is saved here;
// the toggle saves its own. The key "lang" is shared with the rest of madebypaolo.it.
const urlLang = new URLSearchParams(location.search).get('lang');
setLang(root.lang === 'en' ? 'en' : 'it', urlLang === 'it' || urlLang === 'en');
