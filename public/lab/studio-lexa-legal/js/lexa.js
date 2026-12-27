/* Studio Lexa — concept. Small transition + interaction layer, no dependencies. */
(function () {
  'use strict';

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var desktop = window.matchMedia('(min-width: 1000px)');

  /* ------------------------------------------------------------------ i18n */
  var STR = {
    it: {
      menuOpen: 'Apri il menu', menuClose: 'Chiudi il menu',
      step: 'Passo {n} di 3',
      next1: 'Scegli un tema per continuare.',
      next2a: 'Scegli come vuoi essere ricontattato.',
      next2b: 'Inserisci un recapito valido per continuare.',
      eArea: 'Scegli un tema, anche «non lo so ancora».',
      eVia: 'Scegli come preferisci essere ricontattato.',
      eTel: 'Inserisci un numero di telefono, ad esempio 011 555 01 42.',
      eEmail: 'Inserisci un indirizzo email valido, ad esempio nome@esempio.it.',
      eNome: 'Scrivi nome e cognome.',
      eOk: 'Conferma di aver capito che il modulo è una dimostrazione.',
      stamp: 'Simulazione · nessun invio',
      doneH: 'Richiesta pronta, ma non inviata.',
      doneP: 'Questo è un concept: nessun dato ha lasciato il tuo browser e nessuno ti ricontatterà. In uno studio reale, a questo punto riceveresti una conferma e una chiamata entro un giorno lavorativo.',
      kArea: 'Tema', kVia: 'Ricontatto', kWhen: 'Momento', kNome: 'Nome', kMsg: 'Due righe',
      viaTel: 'Telefono', viaEmail: 'Email',
      again: 'Ricomincia', back: 'Torna alle materie'
    },
    en: {
      menuOpen: 'Open menu', menuClose: 'Close menu',
      step: 'Step {n} of 3',
      next1: 'Pick a topic to continue.',
      next2a: 'Choose how you would like us to get back to you.',
      next2b: 'Enter a valid contact detail to continue.',
      eArea: 'Pick a topic, even “not sure yet”.',
      eVia: 'Choose how you would like to be contacted.',
      eTel: 'Enter a phone number, for example 011 555 01 42.',
      eEmail: 'Enter a valid email address, for example name@example.com.',
      eNome: 'Enter your first and last name.',
      eOk: 'Please confirm you understand this form is a demonstration.',
      stamp: 'Simulation · nothing sent',
      doneH: 'Request ready, but not sent.',
      doneP: 'This is a concept: no data has left your browser and nobody will contact you. In a real practice you would now receive a confirmation and a call within one working day.',
      kArea: 'Topic', kVia: 'Contact', kWhen: 'Best time', kNome: 'Name', kMsg: 'Your note',
      viaTel: 'Phone', viaEmail: 'Email',
      again: 'Start again', back: 'Back to practice areas'
    }
  };
  var lang = 'it';
  function t(k, n) { return STR[lang][k].replace('{n}', n); }

  var ATTRS = ['aria-label', 'alt', 'placeholder', 'content'];
  var store = [];
  $$('[data-en]').forEach(function (el) { store.push({ el: el, it: el.innerHTML, en: el.getAttribute('data-en') }); });
  var attrStore = [];
  ATTRS.forEach(function (a) {
    $$('[data-en-' + a + ']').forEach(function (el) {
      attrStore.push({ el: el, attr: a, it: el.getAttribute(a), en: el.getAttribute('data-en-' + a) });
    });
  });
  var langHooks = [];

  function setLang(l, save) {
    lang = l === 'en' ? 'en' : 'it';
    document.documentElement.lang = lang;
    store.forEach(function (s) { s.el.innerHTML = s[lang]; });
    attrStore.forEach(function (s) { s.el.setAttribute(s.attr, s[lang]); });
    $$('.lang button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.lang === lang)); });
    langHooks.forEach(function (f) { f(); });
    if (save) {
      try { localStorage.setItem('lang', lang); } catch (e) { /* private mode */ }
      /* a leftover ?lang= would win over this choice on the next load */
      try {
        var u = new URL(location.href);
        if (u.searchParams.has('lang')) { u.searchParams.delete('lang'); history.replaceState(history.state, '', u.pathname + u.search + u.hash); }
      } catch (e) { /* ignore */ }
    }
  }
  $$('.lang button').forEach(function (b) { b.addEventListener('click', function () { setLang(b.dataset.lang, true); }); });

  /* ---------------------------------------------------------------- header */
  var header = $('.header');
  var menuBtn = $('.menu-btn');
  var drawer = $('#drawer');
  var inertTargets = [$('#main'), $('.footer'), $('.concept')];

  function setMenu(open) {
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.setAttribute('aria-label', t(open ? 'menuClose' : 'menuOpen'));
    drawer.classList.toggle('is-open', open);
    document.body.classList.toggle('menu-open', open);
    inertTargets.forEach(function (el) { if (el) { el.inert = open; } });
  }
  menuBtn.addEventListener('click', function () { setMenu(menuBtn.getAttribute('aria-expanded') !== 'true'); });
  drawer.addEventListener('click', function (e) { if (e.target.closest('a')) { setMenu(false); } });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && menuBtn.getAttribute('aria-expanded') === 'true') { setMenu(false); menuBtn.focus(); }
  });
  window.matchMedia('(min-width: 1100px)').addEventListener('change', function (e) { if (e.matches) { setMenu(false); } });
  langHooks.push(function () { menuBtn.setAttribute('aria-label', t(menuBtn.getAttribute('aria-expanded') === 'true' ? 'menuClose' : 'menuOpen')); });

  /* ------------------------------------------------------- scroll-linked */
  var steps = $('#steps');
  var stepEls = $$('.step', steps);
  var ticking = false;
  function onScroll() {
    ticking = false;
    header.classList.toggle('is-stuck', window.scrollY > 40);
    if (!steps) { return; }
    if (reduce.matches) {
      steps.style.setProperty('--p', 1);
      stepEls.forEach(function (s) { s.classList.add('is-on'); });
      return;
    }
    var r = steps.getBoundingClientRect();
    var vh = window.innerHeight;
    if (r.bottom < -200 || r.top > vh + 200) { return; }
    var line = vh * 0.68;
    var p = Math.max(0, Math.min(1, (line - r.top) / r.height));
    steps.style.setProperty('--p', p.toFixed(4));
    stepEls.forEach(function (s) { s.classList.toggle('is-on', s.getBoundingClientRect().top < line); });
  }
  window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  window.addEventListener('resize', onScroll);
  if (steps && !reduce.matches) { steps.style.setProperty('--p', 0); }
  onScroll();

  /* -------------------------------------------------------------- reveals */
  var revealEls = $$('.rv, .rvl, .rvp');
  if ('IntersectionObserver' in window) {
    var rio = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('is-in'); rio.unobserve(en.target); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    revealEls.forEach(function (el) { rio.observe(el); });

    var chapLinks = $$('.rail a, .nav a');
    var cio = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) { return; }
        var id = '#' + en.target.id;
        chapLinks.forEach(function (a) {
          if (a.getAttribute('href') === id) { a.setAttribute('aria-current', 'true'); } else { a.removeAttribute('aria-current'); }
        });
      });
    }, { rootMargin: '-40% 0px -55% 0px' });
    $$('[data-chapter]').forEach(function (s) { cio.observe(s); });
  } else {
    revealEls.forEach(function (el) { el.classList.add('is-in'); });
  }

  /* --------------------------------------------------- practice navigator */
  var areas = $$('.area');
  var areaBtns = areas.map(function (a) { return $('.area__btn', a); });
  var areaPanels = areas.map(function (a) { return $('.area__panel', a); });
  var current = -1;

  function showArea(i, opts) {
    opts = opts || {};
    current = i;
    areas.forEach(function (a, k) {
      var on = k === i;
      areaBtns[k].setAttribute('aria-expanded', String(on));
      areaPanels[k].hidden = !on;
      areaPanels[k].classList.remove('is-in');
    });
    if (i < 0) { return; }
    void areaPanels[i].offsetWidth;
    areaPanels[i].classList.add('is-in');
    if (opts.user) {
      try { history.replaceState(null, '', '#' + areas[i].id); } catch (e) { /* file:// */ }
      if (!desktop.matches) {
        var top = areaBtns[i].getBoundingClientRect().top;
        if (top < header.offsetHeight + 8 || top > window.innerHeight * 0.6) {
          window.scrollTo({ top: window.scrollY + top - header.offsetHeight - 8, behavior: reduce.matches ? 'auto' : 'smooth' });
        }
      }
    }
  }
  areaBtns.forEach(function (b, i) {
    b.addEventListener('click', function () {
      if (current === i && !desktop.matches) { showArea(-1); return; }
      if (current !== i) { showArea(i, { user: true }); }
    });
    b.addEventListener('keydown', function (e) {
      var n = { ArrowDown: i + 1, ArrowUp: i - 1, Home: 0, End: areaBtns.length - 1 }[e.key];
      if (n === undefined) { return; }
      e.preventDefault();
      areaBtns[(n + areaBtns.length) % areaBtns.length].focus();
    });
  });
  function areaFromHash() {
    var id = location.hash.slice(1);
    for (var i = 0; i < areas.length; i++) { if (areas[i].id === id) { return i; } }
    return -1;
  }
  function syncHash(scroll) {
    var i = areaFromHash();
    if (i < 0) { return false; }
    showArea(i);
    if (scroll) { areaBtns[i].scrollIntoView({ block: desktop.matches ? 'center' : 'start' }); }
    return true;
  }
  if (!syncHash(true)) { showArea(desktop.matches ? 0 : -1); }
  window.addEventListener('hashchange', function () { syncHash(true); });
  desktop.addEventListener('change', function (e) { if (e.matches && current < 0) { showArea(0); } });

  /* ------------------------------------------------------------ translator */
  var sw = $('#tr-switch');
  var terms = $$('#tr-text .t');
  var trCount = $('#tr-count');
  var trDelta = $('#tr-delta');
  var trTimers = [];
  function words(mode) {
    var n = 0;
    $$('#tr-text > span').forEach(function (s) {
      var src = s.classList.contains('t') ? $(mode === 'plain' ? '.plain' : '.lex', s) : s;
      n += src.textContent.trim().split(/\s+/).filter(Boolean).length;
    });
    return n;
  }
  function meter() {
    var mode = sw.dataset.mode;
    var a = words('lex');
    var b = words(mode);
    trCount.textContent = b;
    trDelta.textContent = mode === 'plain' ? '−' + Math.round((1 - b / a) * 100) + '%' : '0%';
  }
  function setMode(mode) {
    sw.dataset.mode = mode;
    $$('button', sw).forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.mode === mode)); });
    trTimers.forEach(clearTimeout); trTimers = [];
    terms.forEach(function (el, i) {
      var go = function () { el.classList.toggle('is-plain', mode === 'plain'); };
      if (reduce.matches) { go(); } else { trTimers.push(setTimeout(go, i * 85)); }
    });
    meter();
  }
  $$('button', sw).forEach(function (b) { b.addEventListener('click', function () { setMode(b.dataset.mode); }); });
  langHooks.push(meter);
  meter();

  /* ------------------------------------------------------------------- FAQ */
  $$('.faq__q').forEach(function (q, i) {
    var a = document.getElementById(q.getAttribute('aria-controls'));
    function set(open) { q.setAttribute('aria-expanded', String(open)); a.classList.toggle('is-closed', !open); }
    set(i === 0);
    q.addEventListener('click', function () { set(q.getAttribute('aria-expanded') !== 'true'); });
  });

  /* ------------------------------------------------------------------ form */
  var form = $('#inquiry');
  var done = $('#done');
  var fs2 = $('#fs-2'), fs3 = $('#fs-3');
  var end = $('#form-end'), next = $('#form-next');
  var prog = $('#prog');
  var fTel = $('#f-tel'), fEmail = $('#f-email'), fWhen = $('#f-when');
  var tel = $('#tel'), email = $('#email'), nome = $('#nome'), msg = $('#msg'), ok = $('#ok');
  var stage = 1;
  var lastData = null;
  next.setAttribute('aria-live', 'polite');

  function val(name) { var r = form.querySelector('input[name="' + name + '"]:checked'); return r ? r.value : ''; }
  function telOk() { return tel.value.replace(/\D/g, '').length >= 6 && /^[\d\s+().\/-]+$/.test(tel.value.trim()); }
  function emailOk() { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.value.trim()); }
  function contactOk() { var v = val('via'); return v === 'telefono' ? telOk() : v === 'email' ? emailOk() : false; }

  function reveal(el) {
    if (!el.hidden) { return; }
    el.hidden = false;
    el.classList.add('is-new');
  }
  function setStage(n) {
    stage = Math.max(stage, n);
    $$('i', prog).forEach(function (i, k) { i.classList.toggle('is-on', k < stage); });
    prog.setAttribute('aria-label', t('step', stage));
    if (stage >= 2) { reveal(fs2); }
    if (stage >= 3) { reveal(fs3); reveal(end); }
    hint();
  }
  function hint() {
    var txt = '';
    if (stage === 1) { txt = t('next1'); }
    else if (stage === 2) { txt = val('via') ? t('next2b') : t('next2a'); }
    next.textContent = txt;
    next.hidden = !txt;
  }
  function syncVia() {
    var v = val('via');
    fTel.hidden = v !== 'telefono';
    fWhen.hidden = v !== 'telefono';
    fEmail.hidden = v !== 'email';
  }
  function setErr(input, id, key) {
    var p = document.getElementById(id);
    if (key) { p.textContent = t(key); p.hidden = false; p.dataset.key = key; if (input) { input.setAttribute('aria-invalid', 'true'); } }
    else { p.hidden = true; p.textContent = ''; delete p.dataset.key; if (input) { input.removeAttribute('aria-invalid'); } }
  }

  // progressive disclosure: start with step 1 only
  fs2.hidden = true; fs3.hidden = true; end.hidden = true;
  syncVia();
  setStage(1);

  form.addEventListener('change', function (e) {
    if (e.target.name === 'area') { setErr(null, 'err-area'); setStage(2); }
    if (e.target.name === 'via') { setErr(null, 'err-via'); syncVia(); if (contactOk()) { setStage(3); } hint(); }
    if (e.target === ok && ok.checked) { setErr(ok, 'err-ok'); }
  });
  form.addEventListener('input', function (e) {
    if (e.target === tel) { if (telOk()) { setErr(tel, 'err-tel'); setStage(3); } }
    if (e.target === email) { if (emailOk()) { setErr(email, 'err-email'); setStage(3); } }
    if (e.target === nome && nome.value.trim().length > 1) { setErr(nome, 'err-nome'); }
    if (e.target === msg) { $('#msg-count').textContent = msg.value.length + '/280'; }
  });
  tel.addEventListener('blur', function () { if (tel.value && !telOk()) { setErr(tel, 'err-tel', 'eTel'); } });
  email.addEventListener('blur', function () { if (email.value && !emailOk()) { setErr(email, 'err-email', 'eEmail'); } });

  function chipText(name) {
    var r = form.querySelector('input[name="' + name + '"]:checked');
    return r ? r.nextElementSibling.textContent : '';
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var first = null;
    function bad(input, id, key, focusEl) { setErr(input, id, key); if (!first) { first = focusEl || input; } }
    if (!val('area')) { bad(null, 'err-area', 'eArea', form.querySelector('input[name="area"]')); }
    var via = val('via');
    if (!via) { bad(null, 'err-via', 'eVia', form.querySelector('input[name="via"]')); }
    else if (via === 'telefono' && !telOk()) { bad(tel, 'err-tel', 'eTel'); }
    else if (via === 'email' && !emailOk()) { bad(email, 'err-email', 'eEmail'); }
    if (nome.value.trim().length < 2) { bad(nome, 'err-nome', 'eNome'); }
    if (!ok.checked) { bad(ok, 'err-ok', 'eOk'); }
    if (first) { setStage(3); first.focus(); return; }
    lastData = { via: via, contact: via === 'telefono' ? tel.value.trim() : email.value.trim(), nome: nome.value.trim(), msg: msg.value.trim() };
    renderDone();
    form.hidden = true;
    done.hidden = false;
    done.focus({ preventScroll: true });
    var top = $('#form-wrap').getBoundingClientRect().top;
    if (top < header.offsetHeight) { window.scrollTo({ top: window.scrollY + top - header.offsetHeight - 16, behavior: reduce.matches ? 'auto' : 'smooth' }); }
  });

  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) { n.className = cls; } if (text != null) { n.textContent = text; } return n; }
  function renderDone() {
    if (!lastData) { return; }
    done.textContent = '';
    done.appendChild(el('p', 'done__stamp mono', t('stamp')));
    var h = el('h3', '', t('doneH')); h.id = 'done-h'; done.appendChild(h);
    done.appendChild(el('p', '', t('doneP')));
    var dl = el('dl');
    var rows = [
      [t('kArea'), chipText('area')],
      [t('kVia'), (lastData.via === 'telefono' ? t('viaTel') : t('viaEmail')) + ' · ' + lastData.contact],
      lastData.via === 'telefono' ? [t('kWhen'), $('#when').selectedOptions[0].textContent] : null,
      [t('kNome'), lastData.nome],
      lastData.msg ? [t('kMsg'), lastData.msg] : null
    ];
    rows.forEach(function (r) {
      if (!r) { return; }
      var d = el('div'); d.appendChild(el('dt', 'mono', r[0])); d.appendChild(el('dd', '', r[1])); dl.appendChild(d);
    });
    done.appendChild(dl);
    var foot = el('div', 'form__end');
    var back = el('a', 'ulink', t('back')); back.href = '#materie';
    var again = el('button', 'btn', t('again')); again.type = 'button';
    again.addEventListener('click', resetForm);
    foot.appendChild(back); foot.appendChild(again);
    done.appendChild(foot);
  }
  function resetForm() {
    form.reset();
    lastData = null;
    ['err-area', 'err-via', 'err-ok'].forEach(function (id) { setErr(null, id); });
    setErr(tel, 'err-tel'); setErr(email, 'err-email'); setErr(nome, 'err-nome'); ok.removeAttribute('aria-invalid');
    $('#msg-count').textContent = '0/280';
    stage = 1;
    fs2.hidden = true; fs3.hidden = true; end.hidden = true;
    [fs2, fs3, end].forEach(function (n) { n.classList.remove('is-new'); });
    syncVia(); setStage(1);
    done.hidden = true; form.hidden = false;
    form.querySelector('input[name="area"]').focus();
  }
  langHooks.push(function () {
    prog.setAttribute('aria-label', t('step', stage));
    hint();
    $$('.err', form).forEach(function (p) { if (p.dataset.key) { p.textContent = t(p.dataset.key); } });
    if (!done.hidden) { renderDone(); }
  });

  // "Write to us about X" → preselect the topic in the form
  $$('[data-pick]').forEach(function (a) {
    a.addEventListener('click', function () {
      if (form.hidden) { resetForm(); }
      var r = form.querySelector('input[name="area"][value="' + a.dataset.pick + '"]');
      if (r) { r.checked = true; setErr(null, 'err-area'); setStage(2); }
    });
  });

  /* ----------------------------------------------------------- start lang */
  /* shared with the rest of the site: ?lang= (saved) -> localStorage 'lang' -> browser language */
  var initial = null;
  try { initial = new URLSearchParams(location.search).get('lang'); } catch (e) { /* ignore */ }
  if (initial === 'it' || initial === 'en') { try { localStorage.setItem('lang', initial); } catch (e) { /* private mode */ } }
  else {
    initial = null;
    try { initial = localStorage.getItem('lang'); } catch (e) { /* private mode */ }
    if (initial !== 'it' && initial !== 'en') { initial = /^en/i.test(navigator.language || '') ? 'en' : 'it'; }
  }
  if (initial === 'en') { setLang('en', false); }
})();
