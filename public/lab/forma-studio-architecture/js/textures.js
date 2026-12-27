// Forma Studio — procedural material library.
// Every surface in the pavilion is painted here on 2D canvases (no image files),
// so the same canvases feed both the WebGL materials and the DOM swatches.

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function shade(hex, amt) {
  const [r, g, b] = hexToRgb(hex);
  const f = (v) => Math.max(0, Math.min(255, Math.round(v + amt * 255)));
  return `rgb(${f(r)},${f(g)},${f(b)})`;
}

function canvas(size) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  // every finish ends with a per-pixel grain pass: keep these canvases in CPU memory, a GPU-backed
  // one stalls on each getImageData
  c.getContext('2d', { willReadFrequently: true });
  return c;
}

// Fine per-pixel grain, the thing that stops flat fills from looking like plastic.
function grain(ctx, size, amount, r) {
  const img = ctx.getImageData(0, 0, size, size);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const n = (r() - 0.5) * amount;
    d[i] += n; d[i + 1] += n; d[i + 2] += n;
  }
  ctx.putImageData(img, 0, 0);
}

// Soft low-frequency clouds, wrapped so the tile repeats without seams.
function clouds(ctx, size, r, count, radius, light, dark, alpha) {
  for (let i = 0; i < count; i++) {
    const x = r() * size, y = r() * size, rad = radius * (0.5 + r());
    const col = r() > 0.5 ? light : dark;
    for (const ox of [-size, 0, size]) for (const oy of [-size, 0, size]) {
      if (x + ox + rad < 0 || x + ox - rad > size || y + oy + rad < 0 || y + oy - rad > size) continue;
      const g = ctx.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, rad);
      g.addColorStop(0, col.replace('A', String(alpha * (0.4 + r() * 0.6))));
      g.addColorStop(1, col.replace('A', '0'));
      ctx.fillStyle = g;
      ctx.fillRect(x + ox - rad, y + oy - rad, rad * 2, rad * 2);
    }
  }
}

function bumpBase(size) {
  const c = canvas(size);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#9a9a9a';
  ctx.fillRect(0, 0, size, size);
  return [c, ctx];
}

/* ---------- wood ---------- */
function wood(base, seed, { plankPx = 64, along = 'x', jointAlpha = 0.4, contrast = 1 } = {}) {
  const S = 512, r = rng(seed);
  const c = canvas(S), ctx = c.getContext('2d');
  const [b, bctx] = bumpBase(S);
  const rows = S / plankPx;
  for (let i = 0; i < rows; i++) {
    const y = i * plankPx;
    const offset = r() * S;
    // two or three boards per row, staggered
    let x = -offset;
    while (x < S) {
      const len = S * (0.45 + r() * 0.35);
      ctx.fillStyle = shade(base, (r() - 0.5) * 0.085 * contrast);
      ctx.fillRect(x, y, len, plankPx);
      // grain strokes
      const lines = 26;
      for (let k = 0; k < lines; k++) {
        const gy = y + r() * plankPx;
        ctx.strokeStyle = r() > 0.45 ? `rgba(40,24,10,${0.03 + r() * 0.07 * contrast})` : `rgba(255,240,215,${0.03 + r() * 0.06})`;
        ctx.lineWidth = 0.6 + r() * 1.2;
        ctx.beginPath();
        const wob = (r() - 0.5) * 5;
        ctx.moveTo(x, gy);
        ctx.bezierCurveTo(x + len * 0.3, gy + wob, x + len * 0.7, gy - wob, x + len, gy + (r() - 0.5) * 3);
        ctx.stroke();
      }
      // end joint
      ctx.fillStyle = `rgba(30,18,8,${jointAlpha})`;
      ctx.fillRect(x + len - 1, y, 1.5, plankPx);
      bctx.fillStyle = '#555';
      bctx.fillRect(x + len - 1, y, 2, plankPx);
      x += len;
    }
    ctx.fillStyle = `rgba(30,18,8,${jointAlpha})`;
    ctx.fillRect(0, y, S, 1.5);
    bctx.fillStyle = '#555';
    bctx.fillRect(0, y, S, 2);
  }
  grain(ctx, S, 10, r);
  if (along === 'y') return [rotate(c), rotate(b)];
  return [c, b];
}
function rotate(src) {
  const c = canvas(src.width), ctx = c.getContext('2d');
  ctx.translate(src.width, 0); ctx.rotate(Math.PI / 2);
  ctx.drawImage(src, 0, 0);
  return c;
}

/* ---------- travertine ---------- */
function travertine(seed) {
  const S = 512, r = rng(seed);
  const c = canvas(S), ctx = c.getContext('2d');
  const [b, bctx] = bumpBase(S);
  ctx.fillStyle = '#d8cdb8';
  ctx.fillRect(0, 0, S, S);
  // vein-cut banding
  for (let y = 0; y < S;) {
    const h = 2 + r() * 14;
    ctx.fillStyle = r() > 0.5 ? `rgba(255,248,232,${r() * 0.3})` : `rgba(150,128,98,${r() * 0.2})`;
    ctx.fillRect(0, y, S, h);
    y += h;
  }
  clouds(ctx, S, r, 30, 90, 'rgba(255,250,238,A)', 'rgba(160,138,108,A)', 0.16);
  // pits
  for (let i = 0; i < 520; i++) {
    const x = r() * S, y = r() * S, w = 1.5 + r() * 5, h = 0.6 + r() * 1.1;
    ctx.fillStyle = `rgba(110,90,66,${0.12 + r() * 0.3})`;
    ctx.beginPath(); ctx.ellipse(x, y, w, h, 0, 0, 7); ctx.fill();
    bctx.fillStyle = 'rgba(60,60,60,0.5)';
    bctx.beginPath(); bctx.ellipse(x, y, w, h, 0, 0, 7); bctx.fill();
  }
  // 2 x 2 large-format slabs
  for (const p of [0, S / 2]) {
    ctx.fillStyle = 'rgba(96,84,66,0.55)';
    ctx.fillRect(p, 0, 1.5, S); ctx.fillRect(0, p, S, 1.5);
    bctx.fillStyle = '#444';
    bctx.fillRect(p, 0, 2.5, S); bctx.fillRect(0, p, S, 2.5);
  }
  grain(ctx, S, 9, r);
  return [c, b];
}

/* ---------- handmade cotto ---------- */
function cotto(seed) {
  const S = 512, r = rng(seed), n = 4, t = S / n;
  const c = canvas(S), ctx = c.getContext('2d');
  const [b, bctx] = bumpBase(S);
  ctx.fillStyle = '#b3a493';
  ctx.fillRect(0, 0, S, S);
  bctx.fillStyle = '#4a4a4a';
  bctx.fillRect(0, 0, S, S);
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const g = 2;
    const x = i * t + g, y = j * t + g, w = t - g * 2;
    ctx.fillStyle = shade('#a8674f', (r() - 0.5) * 0.11);
    ctx.fillRect(x, y, w, w);
    ctx.save();
    ctx.beginPath(); ctx.rect(x, y, w, w); ctx.clip();
    for (let k = 0; k < 7; k++) {
      const cx = x + r() * w, cy = y + r() * w, rad = 20 + r() * 60;
      const gr = ctx.createRadialGradient(cx, cy, 0, cx, cy, rad);
      const col = r() > 0.5 ? '255,205,170' : '70,30,18';
      gr.addColorStop(0, `rgba(${col},${0.05 + r() * 0.12})`);
      gr.addColorStop(1, `rgba(${col},0)`);
      ctx.fillStyle = gr; ctx.fillRect(x, y, w, w);
    }
    ctx.restore();
    bctx.fillStyle = `rgb(${150 + r() * 20 | 0},${150 | 0},${150 | 0})`;
    bctx.fillRect(x, y, w, w);
  }
  grain(ctx, S, 16, r);
  return [c, b];
}

/* ---------- ceppo-like split stone, laid in courses ---------- */
function stone(seed) {
  const S = 512, r = rng(seed);
  const c = canvas(S), ctx = c.getContext('2d');
  const [b, bctx] = bumpBase(S);
  ctx.fillStyle = '#b3ac9e';
  ctx.fillRect(0, 0, S, S);
  const courses = [70, 46, 92, 58, 80, 46, 120];
  let y = 0;
  const joints = [];
  for (const h0 of courses) {
    const h = Math.min(h0, S - y);
    let x = -r() * 120;
    while (x < S) {
      const w = 110 + r() * 220;
      ctx.fillStyle = shade('#b6afa1', (r() - 0.5) * 0.09);
      ctx.fillRect(x, y, w, h);
      joints.push([x, y, 1.6, h]);
      x += w;
    }
    joints.push([0, y, S, 1.6]);
    y += h;
    if (y >= S) break;
  }
  // clasts: the pebbles that give ceppo its speckle
  for (let i = 0; i < 1400; i++) {
    const x = r() * S, yy = r() * S, rad = 0.6 + r() * r() * r() * 7;
    const v = r();
    ctx.fillStyle = v > 0.6 ? `rgba(232,226,212,${0.14 + r() * 0.22})` : v > 0.25 ? `rgba(70,68,62,${0.1 + r() * 0.2})` : `rgba(150,118,96,${0.12 + r() * 0.2})`;
    ctx.beginPath(); ctx.ellipse(x, yy, rad, rad * (0.5 + r() * 0.5), r() * 3, 0, 7); ctx.fill();
  }
  clouds(ctx, S, r, 18, 110, 'rgba(240,234,220,A)', 'rgba(60,58,52,A)', 0.1);
  for (const [x, yy, w, h] of joints) {
    ctx.fillStyle = 'rgba(48,46,42,0.6)'; ctx.fillRect(x, yy, w, h);
    bctx.fillStyle = '#3c3c3c'; bctx.fillRect(x, yy, w + 1.5, h + 1.5);
  }
  grain(ctx, S, 18, r);
  return [c, b];
}

/* ---------- lime plaster ---------- */
function limewash(base, seed, strength = 1) {
  const S = 512, r = rng(seed);
  const c = canvas(S), ctx = c.getContext('2d');
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, S, S);
  clouds(ctx, S, r, 70, 120, 'rgba(255,236,220,A)', 'rgba(60,24,12,A)', 0.085 * strength);
  // trowel strokes
  for (let i = 0; i < 220; i++) {
    const x = r() * S, y = r() * S, len = 30 + r() * 90, a = r() * 6.28;
    ctx.strokeStyle = r() > 0.5 ? `rgba(255,240,225,${0.015 * strength + r() * 0.03 * strength})` : `rgba(50,22,12,${0.012 * strength + r() * 0.026 * strength})`;
    ctx.lineWidth = 10 + r() * 30;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len); ctx.stroke();
  }
  grain(ctx, S, 11, r);
  return [c, null];
}

/* ---------- board-formed concrete ---------- */
function concrete(seed, { boards = true, base = '#b9b6ad' } = {}) {
  const S = 512, r = rng(seed);
  const c = canvas(S), ctx = c.getContext('2d');
  const [b, bctx] = bumpBase(S);
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, S, S);
  if (boards) {
    const bh = S / 8;
    for (let i = 0; i < 8; i++) {
      ctx.fillStyle = shade(base, (r() - 0.5) * 0.05);
      ctx.fillRect(0, i * bh, S, bh);
      for (let k = 0; k < 16; k++) {
        const gy = i * bh + r() * bh;
        ctx.strokeStyle = `rgba(60,58,52,${0.03 + r() * 0.06})`;
        ctx.lineWidth = 0.6 + r();
        ctx.beginPath(); ctx.moveTo(0, gy); ctx.bezierCurveTo(S * 0.3, gy + (r() - 0.5) * 6, S * 0.7, gy + (r() - 0.5) * 6, S, gy); ctx.stroke();
      }
      ctx.fillStyle = 'rgba(52,50,46,0.32)'; ctx.fillRect(0, i * bh, S, 1.4);
      bctx.fillStyle = '#5a5a5a'; bctx.fillRect(0, i * bh, S, 2.4);
    }
    // formwork tie holes
    for (const [x, y] of [[S * 0.25, S * 0.25], [S * 0.75, S * 0.25], [S * 0.25, S * 0.75], [S * 0.75, S * 0.75]]) {
      ctx.fillStyle = 'rgba(46,44,40,0.5)'; ctx.beginPath(); ctx.arc(x, y, 4.5, 0, 7); ctx.fill();
      bctx.fillStyle = '#333'; bctx.beginPath(); bctx.arc(x, y, 5, 0, 7); bctx.fill();
    }
  }
  clouds(ctx, S, r, 46, 130, 'rgba(244,240,230,A)', 'rgba(70,68,62,A)', 0.1);
  for (let i = 0; i < 260; i++) {
    ctx.fillStyle = `rgba(50,48,44,${0.08 + r() * 0.2})`;
    ctx.beginPath(); ctx.arc(r() * S, r() * S, 0.5 + r() * 1.6, 0, 7); ctx.fill();
  }
  grain(ctx, S, 12, r);
  return [c, boards ? b : null];
}

/* ---------- woven rug / bouclé ---------- */
function weave(base, seed) {
  const S = 256, r = rng(seed);
  const c = canvas(S), ctx = c.getContext('2d');
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, S, S);
  for (let y = 0; y < S; y += 4) for (let x = 0; x < S; x += 4) {
    ctx.fillStyle = r() > 0.5 ? `rgba(255,255,255,${r() * 0.14})` : `rgba(60,50,40,${r() * 0.13})`;
    ctx.fillRect(x, y, 4, 2);
    ctx.fillStyle = `rgba(60,50,40,${r() * 0.08})`;
    ctx.fillRect(x, y + 2, 2, 2);
  }
  grain(ctx, S, 14, r);
  return [c, null];
}

/* ---------- the painting leaning on the console ---------- */
function artwork() {
  const c = document.createElement('canvas');
  c.width = 384; c.height = 512;
  const ctx = c.getContext('2d'), r = rng(77);
  ctx.fillStyle = '#ece7da'; ctx.fillRect(0, 0, 384, 512);
  ctx.fillStyle = '#a55e45';
  ctx.beginPath(); ctx.moveTo(70, 470); ctx.lineTo(70, 250); ctx.arc(170, 250, 100, Math.PI, 0); ctx.lineTo(270, 470); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#252624';
  ctx.fillRect(230, 120, 110, 350);
  ctx.fillStyle = '#d1cec5';
  ctx.beginPath(); ctx.arc(285, 96, 44, 0, 7); ctx.fill();
  const img = ctx.getImageData(0, 0, 384, 512), d = img.data;
  for (let i = 0; i < d.length; i += 4) { const n = (r() - 0.5) * 16; d[i] += n; d[i + 1] += n; d[i + 2] += n; }
  ctx.putImageData(img, 0, 0);
  return c;
}

/**
 * Catalogue. `tile` is the real-world size in metres covered by one repeat.
 */
export const CATALOGUE = {
  floor: {
    it: 'Pavimento', en: 'Floor',
    options: [
      { id: 'rovere', it: 'Rovere a listoni', en: 'Oak planks', tile: [2.4, 1.2], rough: 0.62, make: () => wood('#b89b7c', 11, { plankPx: 64, contrast: 0.7, jointAlpha: 0.3 }) },
      { id: 'travertino', it: 'Travertino', en: 'Travertine', tile: [2.4, 2.4], rough: 0.42, make: () => travertine(23) },
      { id: 'cotto', it: 'Cotto a mano', en: 'Handmade cotto', tile: [1.2, 1.2], rough: 0.78, make: () => cotto(31) },
    ],
  },
  wall: {
    it: 'Parete del camino', en: 'Fireplace wall',
    options: [
      { id: 'pietra', it: 'Pietra a spacco', en: 'Split stone', tile: [2.2, 2.2], rough: 0.9, make: () => stone(41) },
      { id: 'calce', it: 'Calce terracotta', en: 'Terracotta limewash', tile: [2.6, 2.6], rough: 0.95, make: () => limewash('#ac654b', 53) },
      { id: 'cemento', it: 'Cemento a vista', en: 'Board-formed concrete', tile: [2.4, 1.2], rough: 0.8, make: () => concrete(67) },
    ],
  },
  joinery: {
    it: 'Falegnameria', en: 'Joinery',
    options: [
      { id: 'naturale', it: 'Rovere naturale', en: 'Natural oak', tile: [1.6, 1.6], rough: 0.6, make: () => wood('#c9b091', 71, { plankPx: 64, jointAlpha: 0.22, contrast: 0.45 }) },
      { id: 'fume', it: 'Rovere fumé', en: 'Smoked oak', tile: [1.6, 1.6], rough: 0.55, make: () => wood('#5c4635', 83, { plankPx: 64, jointAlpha: 0.4, contrast: 0.5 }) },
      { id: 'frassino', it: 'Frassino sbiancato', en: 'Bleached ash', tile: [1.6, 1.6], rough: 0.66, make: () => wood('#dccfb6', 97, { plankPx: 64, jointAlpha: 0.16, contrast: 0.45 }) },
    ],
  },
};

export const DEFAULTS = { floor: 'rovere', wall: 'pietra', joinery: 'naturale' };

const cache = new Map();
/** Returns { color: HTMLCanvasElement, bump: HTMLCanvasElement|null } */
export function getCanvases(group, id) {
  const key = group + ':' + id;
  if (!cache.has(key)) {
    const opt = CATALOGUE[group].options.find((o) => o.id === id);
    const [color, bump] = opt.make();
    cache.set(key, { color, bump, opt });
  }
  return cache.get(key);
}

export const extras = {
  plaster: () => limewash('#ece8dd', 101, 0.18)[0],
  plinth: () => concrete(113, { boards: false, base: '#c6c2b8' })[0],
  gardenWall: () => concrete(127),
  rug: () => weave('#d9d2c3', 131)[0],
  boucle: () => weave('#ebe6da', 137)[0],
  artwork,
};
