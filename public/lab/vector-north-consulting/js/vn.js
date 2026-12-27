/* Vector North · concept di Made by Paolo. Nessuna dipendenza, nessuna chiamata di rete. */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  var lang = 'it';
  var langListeners = [];

  /* ---------- lingua ---------- */
  var i18nEls = $$('[data-en]');
  i18nEls.forEach(function (el) { el._it = el.innerHTML; });
  var i18nLabels = $$('[data-en-label]');
  i18nLabels.forEach(function (el) { el._it = el.getAttribute('aria-label'); });
  var i18nAlts = $$('[data-en-alt]');
  i18nAlts.forEach(function (el) { el._it = el.getAttribute('alt'); });
  var metaDesc = $('meta[name="description"]');
  var metaDescIt = metaDesc ? metaDesc.getAttribute('content') : '';

  function setLang(l, silent) {
    lang = l === 'en' ? 'en' : 'it';
    document.documentElement.lang = lang;
    i18nEls.forEach(function (el) { el.innerHTML = lang === 'en' ? el.dataset.en : el._it; });
    i18nLabels.forEach(function (el) { el.setAttribute('aria-label', lang === 'en' ? el.dataset.enLabel : el._it); });
    i18nAlts.forEach(function (el) { el.setAttribute('alt', lang === 'en' ? el.dataset.enAlt : el._it); });
    if (metaDesc) metaDesc.setAttribute('content', lang === 'en' ? metaDesc.getAttribute('data-en-content') : metaDescIt);
    $$('.lang button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.lang === lang)); });
    langListeners.forEach(function (fn) { fn(); });
    if (!silent) {
      try { localStorage.setItem('lang', lang); } catch (e) {}
      /* un ?lang= rimasto nell'indirizzo vincerebbe sulla scelta al prossimo caricamento */
      try {
        var u = new URL(location.href);
        if (u.searchParams.has('lang')) { u.searchParams.delete('lang'); history.replaceState(history.state, '', u.pathname + u.search + u.hash); }
      } catch (e) {}
    }
  }
  $$('.lang button').forEach(function (b) { b.addEventListener('click', function () { setLang(b.dataset.lang); }); });
  function T(o) { return o[lang]; }

  /* ---------- menu ---------- */
  var menuBtn = $('.menu-btn'), nav = $('#nav');
  function closeMenu() { nav.classList.remove('is-open'); menuBtn.setAttribute('aria-expanded', 'false'); }
  menuBtn.addEventListener('click', function () {
    var open = !nav.classList.contains('is-open');
    nav.classList.toggle('is-open', open);
    menuBtn.setAttribute('aria-expanded', String(open));
  });
  nav.addEventListener('click', function (e) { if (e.target.closest('a')) closeMenu(); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && nav.classList.contains('is-open')) { closeMenu(); menuBtn.focus(); }
  });

  /* ---------- hero: campo di vettori ---------- */
  (function field() {
    var cv = $('.hero__field'), hero = $('.hero'), stage = $('.diagram__stage'), diagram = $('#diagram'), btn = $('#motion-btn');
    if (!cv || !cv.getContext) return;
    var ctx = cv.getContext('2d');
    if (!ctx) return;
    var W = 0, H = 0, needles = [], trunkX = 0, hubY = 0, t0 = 0, raf = 0;
    var visible = true, paused = false, mouse = { x: -1e4, y: -1e4, on: false };
    var NORTH = -Math.PI / 2;

    function build() {
      var r = hero.getBoundingClientRect(), s = stage.getBoundingClientRect();
      W = Math.round(r.width); H = Math.round(r.height);
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      cv.width = W * dpr; cv.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      trunkX = s.left - r.left + s.width * 0.65625;
      hubY = s.top - r.top + s.height * 0.5555;
      var step = W < 700 ? 24 : W < 1300 ? 28 : 32;
      needles = [];
      var seed = 7;
      function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
      for (var y = step / 2, row = 0; y < H; y += step, row++) {
        for (var x = (row % 2 ? step : step / 2); x < W; x += step) {
          needles.push({ x: x, y: y, a: rnd() * Math.PI * 2, ph: rnd() * 6.283, sp: 0.4 + rnd() * 0.9, b: 0 });
        }
      }
    }
    function smooth(a, b, v) { var t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); }

    function draw(now) {
      var intro = reduced.matches ? 1 : Math.min(1, (now - t0) / 2800);
      intro = 1 - Math.pow(1 - intro, 3);
      ctx.clearRect(0, 0, W, H);
      ctx.lineCap = 'round';
      var span = Math.max(260, W * 0.4);
      for (var i = 0; i < needles.length; i++) {
        var n = needles[i];
        var up = (hubY - n.y) / (hubY * 0.85);
        var prox = 1 - smooth(30, span, Math.abs(n.x - trunkX));
        var order = smooth(-0.08, 0.55, up) * (0.18 + 0.82 * prox) * intro;
        if (mouse.on) {
          var dx = n.x - mouse.x, dy = n.y - mouse.y, d2 = dx * dx + dy * dy;
          if (d2 < 26000) n.b = Math.max(n.b, 1 - d2 / 26000);
        }
        if (n.b > 0.002) n.b *= 0.972; else n.b = 0;
        var o = Math.min(1, Math.max(order, n.b * 1.25));
        var chaos = n.a + Math.sin(now * 0.00045 * n.sp + n.ph) * 0.9;
        var da = Math.atan2(Math.sin(NORTH - chaos), Math.cos(NORTH - chaos));
        var ang = chaos + da * o;
        var L = 4.5 + 3 * o, cx = Math.cos(ang) * L, cy = Math.sin(ang) * L;
        var cr = Math.round(150 + (43 - 150) * o), cg = Math.round(174 + (134 - 174) * o), cb = Math.round(188 + (126 - 188) * o);
        ctx.strokeStyle = 'rgba(' + cr + ',' + cg + ',' + cb + ',' + (0.5 + 0.5 * o) + ')';
        ctx.lineWidth = 1.2 + 0.5 * o;
        ctx.beginPath(); ctx.moveTo(n.x - cx, n.y - cy); ctx.lineTo(n.x + cx, n.y + cy); ctx.stroke();
        if (o > 0.55) {
          ctx.fillStyle = ctx.strokeStyle;
          ctx.beginPath(); ctx.arc(n.x + cx, n.y + cy, 1.5, 0, 6.283); ctx.fill();
        }
      }
    }
    function loop(now) { draw(now); raf = (visible && !paused && !reduced.matches) ? requestAnimationFrame(loop) : 0; }
    function kick() { if (!raf && visible && !paused && !reduced.matches) raf = requestAnimationFrame(loop); }

    build(); t0 = performance.now();
    if (reduced.matches) draw(t0 + 5000); else kick();

    var rt;
    window.addEventListener('resize', function () {
      clearTimeout(rt);
      rt = setTimeout(function () { build(); if (!raf) draw(performance.now() + 5000); }, 120);
    });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { build(); if (!raf) draw(performance.now() + 5000); });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (en) { visible = en[0].isIntersecting; kick(); }).observe(hero);
    }
    document.addEventListener('visibilitychange', function () { if (document.hidden) { cancelAnimationFrame(raf); raf = 0; } else kick(); });
    hero.addEventListener('pointermove', function (e) {
      if (e.pointerType === 'touch') return;
      var r = hero.getBoundingClientRect(); mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top; mouse.on = true;
    });
    hero.addEventListener('pointerleave', function () { mouse.on = false; });
    reduced.addEventListener && reduced.addEventListener('change', function () { if (reduced.matches) { cancelAnimationFrame(raf); raf = 0; draw(performance.now() + 5000); } else kick(); });

    var L_PAUSE = { it: 'Metti in pausa l\'animazione', en: 'Pause animation' }, L_PLAY = { it: 'Riprendi l\'animazione', en: 'Resume animation' };
    function label() { btn.firstElementChild.textContent = T(paused ? L_PLAY : L_PAUSE); }
    btn.addEventListener('click', function () {
      paused = !paused;
      btn.setAttribute('aria-pressed', String(paused));
      diagram.classList.toggle('is-paused', paused);
      label();
      if (paused) { cancelAnimationFrame(raf); raf = 0; } else kick();
    });
    langListeners.push(label);
  })();

  /* ---------- scenari ---------- */
  (function scenari() {
    var items = $$('[data-scn]');
    function set(item, open) {
      item.classList.toggle('is-open', open);
      $('.scn__btn', item).setAttribute('aria-expanded', String(open));
    }
    items.forEach(function (item) {
      $('.scn__btn', item).addEventListener('click', function () {
        var open = !item.classList.contains('is-open');
        items.forEach(function (o) { if (o !== item) set(o, false); });
        set(item, open);
      });
    });
  })();

  /* ---------- roadmap ---------- */
  (function road() {
    var road = $('#road'), svg = $('.road__svg'), tablist = $('.road__tabs');
    var tabs = $$('.road__tab'), panels = $$('.panel');
    var base = $('.road__base'), prog = $('.road__prog'), loopP = $('.road__loop'), head = $('.road__head');
    var XS = [3, 29, 55, 81], active = 0;
    var mqV = window.matchMedia('(max-width: 760px)');
    function pt(x, W, H) { return [x / 100 * W, (70 - 0.52 * x) / 100 * H]; }
    function layout() {
      tablist.setAttribute('aria-orientation', mqV.matches ? 'vertical' : 'horizontal');
      tablist.style.setProperty('--p', active / (tabs.length - 1));
      if (mqV.matches) return;
      var W = road.clientWidth, H = road.clientHeight;
      svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
      var a = pt(0, W, H), b = pt(100, W, H), p = pt(XS[active], W, H);
      base.setAttribute('x1', a[0]); base.setAttribute('y1', a[1]); base.setAttribute('x2', b[0]); base.setAttribute('y2', b[1]);
      prog.setAttribute('x1', a[0]); prog.setAttribute('y1', a[1]); prog.setAttribute('x2', p[0]); prog.setAttribute('y2', p[1]);
      var p3 = pt(XS[3], W, H), p2 = pt(XS[2], W, H);
      var mx = (p3[0] + p2[0]) / 2, my = Math.min(p3[1], p2[1]) - Math.min(90, H * 0.34);
      loopP.setAttribute('d', 'M' + p3[0] + ' ' + (p3[1] - 16) + 'Q' + mx + ' ' + my + ' ' + (p2[0] + 4) + ' ' + (p2[1] - 16));
      var ang = Math.atan2(b[1] - a[1], b[0] - a[0]), s = 12;
      function hp(d) { return (b[0] - Math.cos(ang + d) * s) + ' ' + (b[1] - Math.sin(ang + d) * s); }
      head.setAttribute('d', 'M' + hp(0.5) + 'L' + b[0] + ' ' + b[1] + 'L' + hp(-0.5));
    }
    function select(i, focus) {
      active = i;
      tabs.forEach(function (t, k) {
        var on = k === i;
        t.setAttribute('aria-selected', String(on));
        t.tabIndex = on ? 0 : -1;
        t.classList.toggle('is-done', k < i);
        panels[k].classList.toggle('is-active', on);
      });
      road.classList.toggle('is-last', i === tabs.length - 1);
      layout();
      if (focus) tabs[i].focus();
    }
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { select(i); });
      t.addEventListener('keydown', function (e) {
        var k = e.key, n = tabs.length, j = -1;
        if (k === 'ArrowRight' || k === 'ArrowDown') j = (i + 1) % n;
        else if (k === 'ArrowLeft' || k === 'ArrowUp') j = (i - 1 + n) % n;
        else if (k === 'Home') j = 0;
        else if (k === 'End') j = n - 1;
        if (j > -1) { e.preventDefault(); select(j, true); }
      });
    });
    select(0);
    if ('ResizeObserver' in window) new ResizeObserver(layout).observe(road); else window.addEventListener('resize', layout);
  })();

  /* ---------- matrice di decisione ---------- */
  (function matrix() {
    var host = $('#mx-table'), board = $('#mx-board'), plot = $('#mx-plot'), summary = $('#mx-summary');
    if (!host) return;
    var NS = 'http://www.w3.org/2000/svg';
    var CRIT = [
      { it: 'Impatto', en: 'Impact', lv: { it: ['basso', 'medio', 'alto'], en: ['low', 'medium', 'high'] } },
      { it: 'Urgenza', en: 'Urgency', lv: { it: ['bassa', 'media', 'alta'], en: ['low', 'medium', 'high'] } },
      { it: 'Semplicità', en: 'Ease', lv: { it: ['bassa', 'media', 'alta'], en: ['low', 'medium', 'high'] } }
    ];
    var WL = { it: ['conta poco', 'conta il giusto', 'conta molto'], en: ['counts little', 'counts normally', 'counts a lot'] };
    var ITEMS = [
      { id: 'A', it: 'Preventivi standard in 48 ore', en: 'Standard quotes within 48 hours', s: { it: 'Preventivi in 48 ore', en: '48-hour quotes' }, v: [3, 3, 2] },
      { id: 'B', it: 'Nuovo gestionale di produzione', en: 'New production management system', s: { it: 'Nuovo gestionale', en: 'New system' }, v: [3, 2, 1] },
      { id: 'C', it: 'Canale contract per hotel', en: 'Contract channel for hotels', s: { it: 'Canale contract', en: 'Contract channel' }, v: [3, 1, 1] },
      { id: 'D', it: 'Riunione unica ufficio e laboratorio', en: 'One joint office and workshop meeting', s: { it: 'Riunione unica', en: 'Joint meeting' }, v: [2, 3, 3] },
      { id: 'E', it: 'Rifare lo shop online', en: 'Rebuild the online shop', s: { it: 'Shop online', en: 'Online shop' }, v: [1, 1, 2] }
    ];
    var LANES = [
      { id: 'ora', it: 'Ora', en: 'Now' }, { id: 'poi', it: 'Poi', en: 'Next' },
      { id: 'avanti', it: 'Più avanti', en: 'Later' }, { id: 'sosta', it: 'In sosta', en: 'On hold' }
    ];
    var PRESETS = { base: [2, 2, 2], urg: [1, 3, 1], imp: [3, 1, 1], easy: [1, 1, 3] };
    var state;
    function reset() { state = { w: [2, 2, 2], v: {} }; ITEMS.forEach(function (it) { state.v[it.id] = it.v.slice(); }); }
    reset();

    function lvHTML(name, labels, aria) {
      var h = '<div class="lv" role="group" aria-label="' + aria + '"><span class="lv__bars">';
      for (var k = 1; k <= 3; k++) h += '<label title="' + labels[k - 1] + '"><input type="radio" name="' + name + '" value="' + k + '"><span class="vh">' + labels[k - 1] + '</span><i></i></label>';
      return h + '</span><output></output></div>';
    }
    function renderTable() {
      var h = '<div class="wts">';
      CRIT.forEach(function (c, ci) {
        h += '<fieldset><legend><b>' + T(c) + '</b> · ' + (lang === 'en' ? 'weight' : 'peso') + '</legend>' + lvHTML('w-' + ci, WL[lang], T(c) + ', ' + (lang === 'en' ? 'weight' : 'peso')) + '</fieldset>';
      });
      h += '</div><table class="mxt"><thead><tr><th scope="col">' + (lang === 'en' ? 'Initiative' : 'Iniziativa') + '</th>';
      CRIT.forEach(function (c) { h += '<th scope="col">' + T(c) + '</th>'; });
      h += '</tr></thead><tbody>';
      ITEMS.forEach(function (it) {
        h += '<tr><th scope="row"><span><b>' + it.id + '</b>' + T(it) + '</span></th>';
        CRIT.forEach(function (c, ci) { h += '<td data-label="' + T(c) + '">' + lvHTML('v-' + it.id + '-' + ci, c.lv[lang], T(c) + ': ' + T(it)) + '</td>'; });
        h += '</tr>';
      });
      host.innerHTML = h + '</tbody></table>';
    }
    host.addEventListener('change', function (e) {
      var m = e.target.name.split('-'), val = +e.target.value;
      if (m[0] === 'w') state.w[+m[1]] = val; else state.v[m[1]][+m[2]] = val;
      update(true);
    });

    function rank() {
      var tot = (state.w[0] + state.w[1] + state.w[2]) * 3;
      var rows = ITEMS.map(function (it, i) {
        var v = state.v[it.id];
        return { it: it, i: i, v: v, score: (v[0] * state.w[0] + v[1] * state.w[1] + v[2] * state.w[2]) / tot };
      });
      rows.sort(function (a, b) { return b.score - a.score || b.v[1] - a.v[1] || b.v[0] - a.v[0] || a.i - b.i; });
      var nOra = 0, spilled = [];
      rows.forEach(function (r) {
        if (r.score >= 0.78) { if (nOra < 2) { r.lane = 'ora'; nOra++; } else { r.lane = 'poi'; spilled.push(r); } }
        else if (r.score >= 0.6) r.lane = 'poi';
        else if (r.score >= 0.5) r.lane = 'avanti';
        else r.lane = 'sosta';
      });
      return { rows: rows, spilled: spilled };
    }

    var toks = {};
    function renderBoard() {
      board.innerHTML = LANES.map(function (l) {
        return '<div class="lane" data-lane="' + l.id + '"><span class="lane__l">' + T(l) + '</span><div class="lane__t"></div></div>';
      }).join('');
      toks = {};
      ITEMS.forEach(function (it) {
        var el = document.createElement('span'); el.className = 'tok';
        el.innerHTML = '<b>' + it.id + '</b>' + T(it.s);
        toks[it.id] = el;
      });
    }
    var dots = {};
    function el(n, attrs, text) { var e = document.createElementNS(NS, n); for (var k in attrs) e.setAttribute(k, attrs[k]); if (text) e.textContent = text; return e; }
    var PX = [96, 197, 298], PY = [214, 138, 62], PR = [9, 12.5, 16];
    function renderPlot() {
      plot.innerHTML = '';
      plot.appendChild(el('path', { 'class': 'pl-grid', d: 'M146.5 14V262M247.5 14V262M44 176H350M44 100H350' }));
      plot.appendChild(el('path', { 'class': 'pl-ax', d: 'M44 10V262H354M39 16l5-7 5 7M348 257l7 5-7 5' }));
      var en = lang === 'en';
      CRIT[2].lv[lang].forEach(function (t, i) { plot.appendChild(el('text', { 'class': 'pl-t', x: PX[i], y: 280, 'text-anchor': 'middle' }, t)); });
      plot.appendChild(el('text', { 'class': 'pl-t', x: 354, y: 296, 'text-anchor': 'end' }, (en ? 'ease' : 'semplicità') + ' →'));
      plot.appendChild(el('text', { 'class': 'pl-t', x: 30, y: 262, transform: 'rotate(-90 30 262)' }, (en ? 'impact' : 'impatto') + ' →'));
      plot.appendChild(el('text', { 'class': 'pl-q', x: 346, y: 30, 'text-anchor': 'end' }, en ? 'do first' : 'da fare subito'));
      plot.appendChild(el('text', { 'class': 'pl-q', x: 52, y: 30 }, en ? 'big projects' : 'grandi progetti'));
      plot.appendChild(el('text', { 'class': 'pl-q', x: 346, y: 254, 'text-anchor': 'end' }, en ? 'fillers' : 'riempitivi'));
      dots = {};
      ITEMS.forEach(function (it) {
        var g = el('g', { 'class': 'pl-d' });
        g.appendChild(el('circle', { r: 10 }));
        g.appendChild(el('text', { y: 4 }, it.id));
        plot.appendChild(g); dots[it.id] = g;
      });
    }

    function update(animate) {
      // controlli
      $$('.lv', host).forEach(function (lv) {
        var name = $('input', lv).name, m = name.split('-');
        var val = m[0] === 'w' ? state.w[+m[1]] : state.v[m[1]][+m[2]];
        var labels = m[0] === 'w' ? WL[lang] : CRIT[+m[2]].lv[lang];
        $$('label', lv).forEach(function (lb, k) { lb.classList.toggle('on', k < val); $('input', lb).checked = (k + 1 === val); });
        $('output', lv).textContent = labels[val - 1];
      });
      $$('.mx__presets button').forEach(function (b) {
        var p = PRESETS[b.dataset.preset];
        var same = p.join() === state.w.join() && ITEMS.every(function (it) { return it.v.join() === state.v[it.id].join(); });
        b.setAttribute('aria-pressed', String(same));
      });
      var res = rank();
      // board (FLIP)
      var first = {};
      var doFlip = animate && !reduced.matches;
      if (doFlip) ITEMS.forEach(function (it) { if (toks[it.id].isConnected) first[it.id] = toks[it.id].getBoundingClientRect(); });
      res.rows.forEach(function (r) { $('.lane[data-lane="' + r.lane + '"] .lane__t', board).appendChild(toks[r.it.id]); });
      if (doFlip) ITEMS.forEach(function (it) {
        var t = toks[it.id], a = first[it.id]; if (!a) return;
        var b = t.getBoundingClientRect(), dx = a.left - b.left, dy = a.top - b.top;
        if (!dx && !dy) return;
        t.style.transition = 'none'; t.style.transform = 'translate(' + dx + 'px,' + dy + 'px)';
        t.getBoundingClientRect();
        t.style.transition = 'transform .6s cubic-bezier(.2,.7,.1,1)'; t.style.transform = '';
      });
      // plot
      var cells = {};
      res.rows.forEach(function (r) { var k = r.v[2] + '-' + r.v[0]; (cells[k] = cells[k] || []).push(r); });
      Object.keys(cells).forEach(function (k) {
        var list = cells[k].sort(function (a, b) { return a.i - b.i; }), n = list.length;
        list.forEach(function (r, j) {
          var g = dots[r.it.id], off = (j - (n - 1) / 2) * 30;
          var x = PX[r.v[2] - 1] + off, y = PY[r.v[0] - 1] + (n > 1 ? (j % 2 ? 9 : -9) : 0);
          g.style.transform = 'translate(' + x + 'px,' + y + 'px)';
          g.setAttribute('data-lane', r.lane);
          g.firstChild.setAttribute('r', PR[r.v[1] - 1]);
        });
      });
      // testo
      var en = lang === 'en';
      var txt = LANES.map(function (l) {
        var names = res.rows.filter(function (r) { return r.lane === l.id; }).map(function (r) { return r.it.id + ' · ' + T(r.it); });
        return '<b>' + T(l) + ':</b> ' + (names.length ? names.join('; ') : (en ? 'no initiative' : 'nessuna iniziativa')) + '.';
      }).join(' ');
      var top = res.rows[0];
      txt += ' ' + (en
        ? top.it.id + ' leads with ' + CRIT[0].lv.en[top.v[0] - 1] + ' impact, ' + CRIT[1].lv.en[top.v[1] - 1] + ' urgency and ' + CRIT[2].lv.en[top.v[2] - 1] + ' ease.'
        : top.it.id + ' è in testa con impatto ' + CRIT[0].lv.it[top.v[0] - 1] + ', urgenza ' + CRIT[1].lv.it[top.v[1] - 1] + ' e semplicità ' + CRIT[2].lv.it[top.v[2] - 1] + '.');
      if (res.spilled.length) {
        var sp = res.spilled.map(function (r) { return r.it.id; }).join(', ');
        txt += ' ' + (en
          ? '“Now” holds two initiatives at most: ' + sp + ' moves to “next” despite a high rating. That limit is a choice, not a calculation.'
          : '«Ora» tiene al massimo due iniziative: ' + sp + ' passa a «poi» anche con una valutazione alta. Quel limite è una scelta, non un calcolo.');
      }
      summary.innerHTML = txt;
    }
    function renderAll() { renderTable(); renderBoard(); renderPlot(); update(false); }
    renderAll();
    langListeners.push(renderAll);
    $$('.mx__presets button').forEach(function (b) {
      b.addEventListener('click', function () { reset(); state.w = PRESETS[b.dataset.preset].slice(); update(true); });
    });
    $('#mx-reset').addEventListener('click', function () { reset(); update(true); });
  })();

  /* ---------- modulo ---------- */
  (function form() {
    var f = $('#inq'), ok = $('#inq-ok'), err = $('#inq-err'), recap = $('#inq-recap');
    $$('[data-format]').forEach(function (a) {
      a.addEventListener('click', function () {
        var r = $('input[name=formato][value=' + a.dataset.format + ']', f); if (r) r.checked = true;
      });
    });
    function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var en = lang === 'en', bad = [];
      var nome = f.nome.value.trim(), email = f.email.value.trim(), msg = f.msg.value.trim();
      [[f.nome, nome.length >= 2], [f.email, /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)], [f.msg, msg.length >= 10]].forEach(function (p) {
        p[0].closest('.f').classList.toggle('is-bad', !p[1]);
        p[0].setAttribute('aria-invalid', String(!p[1]));
        if (!p[1]) bad.push(p[0]);
      });
      if (bad.length) {
        err.hidden = false;
        err.textContent = en ? 'Please check your name, a valid email and at least a couple of lines about where you are stuck.' : 'Controlla nome, un\'email valida e almeno un paio di righe su dove siete fermi.';
        bad[0].focus(); return;
      }
      err.hidden = true;
      function lab(name) { var r = $('input[name=' + name + ']:checked', f); return r.nextElementSibling.textContent; }
      var rows = [
        [en ? 'Name' : 'Nome', nome], ['Email', email],
        [en ? 'Company' : 'Azienda', f.azienda.value.trim() || '–'],
        [en ? 'Team' : 'Gruppo', f.dim.options[f.dim.selectedIndex].textContent],
        [en ? 'Format' : 'Formato', lab('formato')], [en ? 'Time of day' : 'Fascia', lab('fascia')],
        [en ? 'Message' : 'Messaggio', msg]
      ];
      recap.innerHTML = rows.map(function (r) { return '<div><dt>' + esc(r[0]) + '</dt><dd>' + esc(r[1]) + '</dd></div>'; }).join('');
      f.hidden = true; ok.hidden = false; ok.focus();
    });
    $('#inq-again').addEventListener('click', function () { ok.hidden = true; f.hidden = false; f.reset(); f.nome.focus(); });
    langListeners.push(function () { if (!ok.hidden) { ok.hidden = true; f.hidden = false; } err.hidden = true; });
  })();

  /* ---------- reveal + nav ---------- */
  (function reveal() {
    var els = $$('.sec-head, .scn, .road, .panels, .case, .mx, .fmt__col, .chi__photo, .chi__copy, .contatto__copy, .form-card, .band__in, .ledger li');
    if (!('IntersectionObserver' in window) || reduced.matches) return;
    var vh = window.innerHeight;
    els.forEach(function (el) { el.classList.add('rv'); if (el.getBoundingClientRect().top < vh) el.classList.add('in'); });
    var io = new IntersectionObserver(function (en) {
      en.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -8% 0px' });
    els.forEach(function (el) { if (!el.classList.contains('in')) io.observe(el); });

    var links = $$('.nav a');
    var secIo = new IntersectionObserver(function (en) {
      en.forEach(function (e) {
        if (e.isIntersecting) links.forEach(function (a) { a.classList.toggle('is-here', a.getAttribute('href') === '#' + e.target.id); });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    $$('main section[id]').forEach(function (s) { secIo.observe(s); });
  })();

  /* lingua iniziale */
  /* scelta condivisa con il resto del sito: ?lang= (salvato) -> localStorage 'lang' -> lingua del browser */
  var initial = null;
  try { initial = new URLSearchParams(location.search).get('lang'); } catch (e) {}
  if (initial === 'it' || initial === 'en') { try { localStorage.setItem('lang', initial); } catch (e) {} }
  else {
    initial = null;
    try { initial = localStorage.getItem('lang'); } catch (e) {}
    if (initial !== 'it' && initial !== 'en') initial = /^en/i.test(navigator.language || '') ? 'en' : 'it';
  }
  if (initial === 'en') setLang('en', true);
})();
