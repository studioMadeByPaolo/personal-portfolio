/* Materia — the plated dish.
   One authored three.js scene: a stoneware plate and five food components per season,
   built from simple organic meshes and procedural canvas textures (no external assets). */
import * as THREE from './vendor/three.module.min.js';

/* ---------- small maths ---------- */
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };
const sstep = (a, b, x) => smooth((x - a) / (b - a));

function rng(a) {
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeNoise(seed, n = 64) {
  const r = rng(seed);
  const g = new Float32Array(n * n);
  for (let i = 0; i < g.length; i++) g[i] = r();
  const v = (x, y) => {
    x = ((x % n) + n) % n; y = ((y % n) + n) % n;
    const xi = x | 0, yi = y | 0, xf = x - xi, yf = y - yi;
    const x1 = (xi + 1) % n, y1 = (yi + 1) % n;
    const sx = xf * xf * (3 - 2 * xf), sy = yf * yf * (3 - 2 * yf);
    const a = g[yi * n + xi], b = g[yi * n + x1], c = g[y1 * n + xi], d = g[y1 * n + x1];
    return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
  };
  return (x, y, oct = 4) => {
    let s = 0, amp = 0.5, f = 1, norm = 0;
    for (let o = 0; o < oct; o++) { s += amp * v(x * f, y * f); norm += amp; amp *= 0.5; f *= 2; }
    return s / norm;
  };
}

const hex = (h) => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; }; // linear
const mix3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const toSRGB = (v) => Math.round(255 * clamp(v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055));

/* fn(u, v, out) writes linear rgb (0..1) + alpha (0..1) into out */
function canvasFrom(w, h, fn, linearData = false) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(w, h), d = img.data, o = [0, 0, 0, 1];
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) {
    o[3] = 1; fn(x / w, y / h, o);
    if (linearData) { d[i] = o[0] * 255; d[i + 1] = o[1] * 255; d[i + 2] = o[2] * 255; }
    else { d[i] = toSRGB(o[0]); d[i + 1] = toSRGB(o[1]); d[i + 2] = toSRGB(o[2]); }
    d[i + 3] = o[3] * 255;
  }
  ctx.putImageData(img, 0, 0);
  return c;
}
function texFrom(canvas, srgb = true) {
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  return t;
}

function planarUV(geo, scale = 0.5) {
  const p = geo.attributes.position, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) { uv[i * 2] = p.getX(i) * scale + 0.5; uv[i * 2 + 1] = p.getZ(i) * scale + 0.5; }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
}

/* ---------- textures ---------- */
function ceramicTextures(base, speck, seed) {
  const n = makeNoise(seed), r = rng(seed + 7);
  const b = hex(base), s = hex(speck);
  const small = canvasFrom(384, 384, (u, v, o) => {
    const cloud = n(u * 7, v * 7, 4), fine = n(u * 90 + 3, v * 90, 2);
    const c = mix3(b, s, 0.07 * (cloud - 0.5) + 0.05 * (fine - 0.5) + 0.02);
    o[0] = c[0]; o[1] = c[1]; o[2] = c[2];
  });
  const color = document.createElement('canvas'); color.width = color.height = 1024;
  const ctx = color.getContext('2d');
  ctx.imageSmoothingQuality = 'high'; ctx.drawImage(small, 0, 0, 1024, 1024);
  for (let i = 0; i < 2600; i++) { // iron specks
    const x = r() * 1024, y = r() * 1024, rad = 0.4 + r() * r() * 1.9;
    ctx.fillStyle = `rgba(${toSRGB(s[0])},${toSRGB(s[1])},${toSRGB(s[2])},${0.25 + r() * 0.6})`;
    ctx.beginPath(); ctx.arc(x, y, rad, 0, 7); ctx.fill();
  }
  const rough = canvasFrom(256, 256, (u, v, o) => {
    const x = 0.7 + 0.22 * (n(u * 12 + 20, v * 12, 4) - 0.5) + 0.14 * (n(u * 80, v * 80, 2) - 0.5);
    o[0] = o[1] = o[2] = clamp(x);
  }, true);
  const map = texFrom(color), rm = texFrom(rough, false);
  return { map, roughnessMap: rm, bumpMap: rm };
}

function searTexture({ light, dark, side, seed, edge = 0.84 }) {
  const n = makeNoise(seed);
  const L = hex(light), D = hex(dark), S = hex(side);
  return texFrom(canvasFrom(512, 512, (u, v, o) => {
    const dx = u - 0.5, dy = v - 0.5, r = Math.hypot(dx, dy) * 2, ang = Math.atan2(dy, dx);
    const blot = n(u * 7, v * 7, 4), fine = n(u * 34 + 9, v * 34, 3), pore = n(u * 90, v * 90, 2);
    let top = mix3(L, D, sstep(0.36, 0.68, blot * 0.72 + fine * 0.28));
    top = mix3(top, D, 0.35 * sstep(0.62, 0.8, pore));
    top = mix3(top, L, 0.5 * sstep(0.55, 0.9, r) * (1 - blot)); // paler toward the edge
    const fib = 0.86 + 0.2 * n(ang * 9 + 40, 1.5, 3) + 0.08 * n(ang * 40, 7, 2) - 0.1;
    const sd = [S[0] * fib, S[1] * fib, S[2] * fib];
    const t = sstep(edge - 0.1, edge + 0.04, r + (blot - 0.5) * 0.16);
    const c = mix3(top, sd, t);
    o[0] = c[0]; o[1] = c[1]; o[2] = c[2];
  }));
}

function swirlTexture(base, streak, seed, amount = 0.5) {
  const n = makeNoise(seed);
  const B = hex(base), S = hex(streak);
  return texFrom(canvasFrom(512, 512, (u, v, o) => {
    const wx = n(u * 3, v * 3, 3) * 2.2, wy = n(u * 3 + 11, v * 3 + 5, 3) * 2.2;
    const f = n(u * 4 + wx, v * 4 + wy, 4);
    const band = Math.pow(Math.abs(Math.sin(f * 9)), 3);
    const c = mix3(B, S, amount * band * sstep(0.3, 0.7, n(u * 2 + 30, v * 2, 2)) + 0.06 * (f - 0.5));
    o[0] = c[0]; o[1] = c[1]; o[2] = c[2];
  }));
}

function grainBump(seed, freq = 40) {
  const n = makeNoise(seed);
  return texFrom(canvasFrom(256, 256, (u, v, o) => {
    o[0] = o[1] = o[2] = n(u * freq, v * freq, 3);
  }, true), false);
}

function laceTexture({ pale, toast, seed, holes = 300, minR = 5, maxR = 24 }) {
  const n = makeNoise(seed), r = rng(seed + 3);
  const P = hex(pale), T = hex(toast);
  const S = 512;
  const c = canvasFrom(S, S, (u, v, o) => {
    const rad = Math.hypot(u - 0.5, v - 0.5) * 2;
    const t = clamp(sstep(0.45, 1.0, rad) * 0.75 + (n(u * 9, v * 9, 4) - 0.45) * 0.9);
    const col = mix3(P, T, t);
    const g = 0.92 + 0.16 * n(u * 80, v * 80, 2);
    o[0] = col[0] * g; o[1] = col[1] * g; o[2] = col[2] * g;
  });
  const ctx = c.getContext('2d');
  // irregular outline
  const mask = document.createElement('canvas'); mask.width = mask.height = S;
  const m = mask.getContext('2d');
  m.beginPath();
  for (let i = 0; i <= 120; i++) {
    const a = (i / 120) * Math.PI * 2;
    const rr = S * 0.5 * (0.86 + 0.13 * n(Math.cos(a) * 2 + 8, Math.sin(a) * 2 + 8, 3));
    const x = S / 2 + Math.cos(a) * rr, y = S / 2 + Math.sin(a) * rr;
    i ? m.lineTo(x, y) : m.moveTo(x, y);
  }
  m.closePath(); m.fill();
  // lace holes (dart throwing, non-overlapping)
  const pts = [];
  m.globalCompositeOperation = 'destination-out';
  for (let i = 0, tries = 0; i < holes && tries < 9000; tries++) {
    const x = r() * S, y = r() * S, rad = minR + Math.pow(r(), 2.2) * (maxR - minR);
    let ok = true;
    for (const p of pts) { if (Math.hypot(p[0] - x, p[1] - y) < p[2] + rad + 3.5) { ok = false; break; } }
    if (!ok) continue;
    pts.push([x, y, rad]); i++;
    m.beginPath(); m.ellipse(x, y, rad, rad * (0.75 + r() * 0.25), r() * 3, 0, 7); m.fill();
  }
  ctx.globalCompositeOperation = 'destination-in';
  ctx.drawImage(mask, 0, 0);
  const t = texFrom(c);
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  return t;
}

/* ---------- geometry builders ---------- */
function plateGeometry(seed) {
  const n = makeNoise(seed);
  const top = new THREE.SplineCurve([
    [0, 0.014], [0.35, 0.014], [0.66, 0.016], [0.75, 0.03], [0.82, 0.056], [0.9, 0.074], [0.975, 0.084],
  ].map((p) => new THREE.Vector2(p[0], p[1]))).getPoints(40);
  const lip = [[0.995, 0.082], [1.004, 0.074], [1.0, 0.064], [0.97, 0.052], [0.8, 0.026], [0.6, 0.004], [0.52, -0.004], [0.5, -0.012], [0.46, -0.012], [0.44, 0], [0, 0]]
    .map((p) => new THREE.Vector2(p[0], p[1]));
  const geo = new THREE.LatheGeometry([...top, ...lip], 128);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), rad = Math.hypot(x, z);
    if (rad < 1e-4) continue;
    const a = Math.atan2(z, x);
    const w = (n(Math.cos(a) * 1.6 + 9, Math.sin(a) * 1.6 + 9, 3) - 0.5);
    const k = 1 + 0.03 * w * rad;              // hand-thrown, not machine round
    const lift = 0.02 * w * rad * rad;          // the rim undulates a little
    p.setXYZ(i, x * k, y + lift, z * k);
  }
  planarUV(geo);
  return geo;
}

function poolGeometry({ r = 0.36, h = 0.02, wobble = 0.12, seed = 1, lobes = 1.3 }) {
  const n = makeNoise(seed);
  const rings = 16, seg = 96, pos = [], idx = [];
  pos.push(0, h, 0);
  for (let j = 1; j <= rings; j++) {
    const t = j / rings;
    for (let i = 0; i < seg; i++) {
      const a = (i / seg) * Math.PI * 2;
      const R = r * (1 + wobble * 2 * (n(Math.cos(a) * lobes + 5, Math.sin(a) * lobes + 5, 3) - 0.5));
      const y = h * Math.pow(Math.max(0, 1 - Math.pow(t, 4)), 0.55);
      pos.push(Math.cos(a) * R * t, y, Math.sin(a) * R * t);
    }
  }
  for (let i = 0; i < seg; i++) idx.push(0, 1 + ((i + 1) % seg), 1 + i);
  for (let j = 0; j < rings - 1; j++) for (let i = 0; i < seg; i++) {
    const a = 1 + j * seg + i, b = 1 + j * seg + ((i + 1) % seg), c = a + seg, d = b + seg;
    idx.push(a, b, c, b, d, c);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(idx);
  planarUV(geo, 0.5 / (r * 1.2));
  geo.computeVertexNormals();
  return geo;
}

function medallionGeometry({ r = 0.105, h = 0.085, bevel = 0.022, seed = 1, rough = 0.035 }) {
  const n = makeNoise(seed);
  const pts = [new THREE.Vector2(0, 0), new THREE.Vector2(r - bevel, 0)];
  for (let i = 1; i <= 5; i++) { const a = -Math.PI / 2 + (i / 5) * (Math.PI / 2); pts.push(new THREE.Vector2(r - bevel + Math.cos(a) * bevel, bevel + Math.sin(a) * bevel)); }
  for (let i = 0; i <= 5; i++) { const a = (i / 5) * (Math.PI / 2); pts.push(new THREE.Vector2(r - bevel + Math.cos(a) * bevel, h - bevel + Math.sin(a) * bevel)); }
  pts.push(new THREE.Vector2((r - bevel) * 0.5, h + 0.002), new THREE.Vector2(0, h + 0.003));
  const geo = new THREE.LatheGeometry(pts, 56);
  const p = geo.attributes.position;
  planarUV(geo, 0.5 / r);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), rad = Math.hypot(x, z);
    if (rad < 1e-4) { p.setY(i, y + (y > h * 0.5 ? rough * 0.1 : 0)); continue; }
    const a = Math.atan2(z, x);
    const k = 1 + rough * 2 * (n(Math.cos(a) * 1.4 + 4, Math.sin(a) * 1.4 + y * 9, 3) - 0.5);
    const top = y > h * 0.8 ? rough * 0.22 * (n(x * 30 + 7, z * 30, 2) - 0.5) : 0;
    p.setXYZ(i, x * k, y + top, z * k);
  }
  return geo;
}

function quenelleGeometry(seed) {
  const n = makeNoise(seed);
  const geo = new THREE.SphereGeometry(1, 40, 24);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const taper = 1 - 0.5 * Math.pow(Math.abs(x), 2.4);
    const b = 1 + 0.05 * (n(x * 3 + 5, y * 3 + z * 3, 3) - 0.5);
    y *= taper * b; z *= taper * b;
    if (y > 0) y *= 1.1; else y *= 0.62;       // a soft ridge on top, flatter underneath
    z *= 1 - 0.25 * Math.max(0, y);              // three-sided spooned form
    p.setXYZ(i, x * 0.15, y * 0.074 + 0.045, z * 0.078);
  }
  geo.computeVertexNormals();
  return geo;
}

function leafGeometry({ len = 0.12, wid = 0.05, bend = 0.35, cup = 0.5, shape = 'oval', twist = 0 }) {
  const sl = 12, sw = 6, pos = [], col = [], idx = [];
  const prof = shape === 'round' ? (t) => Math.pow(Math.sin(Math.PI * clamp(t * 0.94 + 0.06)), 0.45)
    : shape === 'lance' ? (t) => Math.pow(Math.sin(Math.PI * Math.pow(t, 0.75)), 0.9)
      : (t) => Math.pow(Math.sin(Math.PI * Math.pow(t, 0.62)), 0.7);
  for (let i = 0; i <= sl; i++) {
    const t = i / sl, w = wid * prof(t) + 0.0015;
    for (let j = 0; j <= sw; j++) {
      const s = (j / sw) * 2 - 1;
      const tw = twist * t;
      const x0 = s * w, y0 = cup * s * s * w + 0.006 * Math.sin(t * 14 + s * 3) * Math.abs(s);
      const x = x0 * Math.cos(tw) - y0 * Math.sin(tw), y = x0 * Math.sin(tw) + y0 * Math.cos(tw);
      pos.push(x, y + bend * len * t * t, (t - 0.1) * len);
      const rib = 1 - Math.pow(Math.abs(s), 0.6);
      const shade = 0.78 + 0.34 * rib * (0.4 + 0.6 * (1 - t)) + 0.08 * Math.sin(s * 9);
      col.push(shade, shade, shade);
    }
  }
  for (let i = 0; i < sl; i++) for (let j = 0; j < sw; j++) {
    const a = i * (sw + 1) + j, b = a + 1, c = a + sw + 1, d = c + 1;
    idx.push(a, c, b, b, c, d);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

function tuileGeometry({ r = 0.2, bend = 1.6, seed = 1 }) {
  const n = makeNoise(seed);
  const rings = 14, seg = 64, pos = [], uv = [], idx = [];
  pos.push(0, 0, 0); uv.push(0.5, 0.5);
  for (let j = 1; j <= rings; j++) for (let i = 0; i < seg; i++) {
    const t = j / rings, a = (i / seg) * Math.PI * 2;
    const x = Math.cos(a) * r * t, z = Math.sin(a) * r * t;
    const y = bend * x * x + 0.012 * (n(x * 14 + 3, z * 14 + 3, 3) - 0.5) + 0.25 * bend * z * z * (x > 0 ? 1 : 0.3);
    pos.push(x, y, z); uv.push(0.5 + Math.cos(a) * t * 0.5, 0.5 + Math.sin(a) * t * 0.5);
  }
  for (let i = 0; i < seg; i++) idx.push(0, 1 + ((i + 1) % seg), 1 + i);
  for (let j = 0; j < rings - 1; j++) for (let i = 0; i < seg; i++) {
    const a = 1 + j * seg + i, b = 1 + j * seg + ((i + 1) % seg), c = a + seg, d = b + seg;
    idx.push(a, b, c, b, d, c);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

/* ---------- component helpers ---------- */
const shadowed = (m, cast = true, receive = true) => { m.castShadow = cast; m.receiveShadow = receive; return m; };

function instanced(geo, mat, items) {
  const mesh = new THREE.InstancedMesh(geo, mat, items.length);
  const o = new THREE.Object3D();
  items.forEach((it, i) => {
    o.position.set(it.x, it.y, it.z);
    o.rotation.set(it.rx || 0, it.ry || 0, it.rz || 0);
    const s = it.s || 1;
    o.scale.set(s * (it.sx || 1), s * (it.sy || 1), s * (it.sz || 1));
    o.updateMatrix(); mesh.setMatrixAt(i, o.matrix);
  });
  mesh.instanceMatrix.needsUpdate = true;
  return shadowed(mesh);
}

function sauce({ color, streak, seed, r, h, x = 0, z = 0, wobble, roughness = 0.16, amount = 0.45, lobes }) {
  const mat = new THREE.MeshPhysicalMaterial({
    map: swirlTexture(color, streak, seed, amount), roughness, clearcoat: 0.5, clearcoatRoughness: 0.15,
    bumpMap: grainBump(seed + 2, 5), bumpScale: 0.6,
  });
  const m = shadowed(new THREE.Mesh(poolGeometry({ r, h, seed, wobble, lobes }), mat), false, true);
  m.position.set(x, 0, z);
  return m;
}

function medallions({ items, tex, r, h, seed, roughness = 0.42, clearcoat = 0.5 }) {
  const g = new THREE.Group();
  const mat = new THREE.MeshPhysicalMaterial({ map: tex, roughness, clearcoat, clearcoatRoughness: 0.3, bumpMap: grainBump(seed + 5, 26), bumpScale: 1.4 });
  items.forEach((it, i) => {
    const m = shadowed(new THREE.Mesh(medallionGeometry({ r: r * (it.s || 1), h: h * (it.hs || 1), seed: seed + i * 13 }), mat));
    m.position.set(it.x, it.y || 0.006, it.z); m.rotation.y = it.ry || i * 2.1;
    m.rotation.z = it.tilt || 0;
    g.add(m);
  });
  return g;
}

function scatter(count, seed, fn) {
  const r = rng(seed), out = [];
  for (let i = 0; i < count; i++) out.push(fn(r, i));
  return out;
}

function leaves({ items, color, shape, len, wid, bend, cup, roughness = 0.55, twist = 0 }) {
  const g = new THREE.Group();
  const mat = new THREE.MeshPhysicalMaterial({ color, vertexColors: true, roughness, side: THREE.DoubleSide, sheen: 0.4, sheenRoughness: 0.5, clearcoat: 0.25, clearcoatRoughness: 0.4 });
  const cache = new Map();
  items.forEach((it) => {
    const key = `${it.shape || shape}|${it.s || 1}|${it.bend ?? bend}`;
    if (!cache.has(key)) cache.set(key, leafGeometry({ len: len * (it.s || 1), wid: wid * (it.s || 1), bend: it.bend ?? bend, cup, shape: it.shape || shape, twist }));
    const m = shadowed(new THREE.Mesh(cache.get(key), mat));
    m.position.set(it.x, it.y, it.z);
    m.rotation.set(it.rx || 0, it.ry || 0, it.rz || 0, 'YXZ');
    g.add(m);
  });
  return g;
}

function tuile({ tex, r, bend, seed, pos, rot, roughness = 0.82 }) {
  const mat = new THREE.MeshStandardMaterial({ map: tex, alphaTest: 0.5, side: THREE.DoubleSide, roughness, bumpMap: grainBump(seed, 60), bumpScale: 2 });
  const m = shadowed(new THREE.Mesh(tuileGeometry({ r, bend, seed }), mat));
  m.position.set(...pos); m.rotation.set(rot[0], rot[1], rot[2], 'YXZ');
  return m;
}

function threads(seed, count, area, color = '#9c1c0a') {
  const g = new THREE.Group(), r = rng(seed);
  const mat = new THREE.MeshPhysicalMaterial({ color, roughness: 0.45, clearcoat: 0.6 });
  for (let i = 0; i < count; i++) {
    const a = r() * 7, d = Math.sqrt(r()) * area.r, x = area.x + Math.cos(a) * d, z = area.z + Math.sin(a) * d;
    const dir = r() * 7, L = 0.05 + r() * 0.035;
    const pts = [0, 0.33, 0.66, 1].map((t) => new THREE.Vector3(
      x + Math.cos(dir) * L * (t - 0.5) + Math.sin(dir) * 0.012 * Math.sin(t * 4 + i),
      area.y + 0.004 + 0.004 * Math.sin(t * 3.1),
      z + Math.sin(dir) * L * (t - 0.5) - Math.cos(dir) * 0.012 * Math.sin(t * 4 + i)));
    const m = shadowed(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 10, 0.0026, 5), mat), true, false);
    g.add(m);
  }
  return g;
}

/* ---------- the three seasonal plates ----------
   Each returns { plateStyle, parts:[Group x5] } — parts are ordered from the base of the dish upward
   and match the order of the ingredient list in the HTML. */
const SPHERE = new THREE.SphereGeometry(1, 24, 16);

const SEASONS = {
  inverno() {
    const sear = searTexture({ light: '#cf9038', dark: '#55260a', side: '#efe2c8', seed: 11 });
    const p1 = new THREE.Group();
    p1.add(sauce({ color: '#d9920c', streak: '#f2bd3c', seed: 21, r: 0.37, h: 0.02, x: -0.08, z: 0.05, wobble: 0.13 }));
    p1.add(threads(5, 9, { x: -0.2, z: 0.2, y: 0.02, r: 0.12 }));
    const p2 = medallions({ tex: sear, r: 0.108, h: 0.088, seed: 31, items: [
      { x: -0.27, z: -0.03, s: 0.94 }, { x: -0.03, z: 0.085, s: 1.06, hs: 1.08 }, { x: 0.205, z: -0.045, s: 0.9, hs: 0.92 }] });
    const pearlMat = new THREE.MeshPhysicalMaterial({ color: '#2f3a12', roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.03, sheen: 0.5, sheenColor: new THREE.Color('#9aa44a') });
    const p3 = new THREE.Group();
    p3.add(instanced(SPHERE, pearlMat, scatter(30, 41, (r, i) => {
      const t = i / 29, a = lerp(0.55, 2.5, t) + (r() - 0.5) * 0.16, d = 0.25 + (r() - 0.5) * 0.085;
      const s = 0.017 + r() * 0.011;
      return { x: -0.08 + Math.cos(a) * d * 1.05, z: 0.02 + Math.sin(a) * d * 0.95, y: 0.02 + s * 0.8, s };
    }).concat([{ x: 0.36, z: 0.2, y: 0.036, s: 0.02 }, { x: 0.42, z: 0.1, y: 0.032, s: 0.015 }, { x: -0.45, z: -0.16, y: 0.032, s: 0.017 }])));
    const p4 = leaves({ color: '#7d9440', shape: 'round', len: 0.085, wid: 0.04, bend: 0.5, cup: 0.5, items: [
      { x: -0.27, y: 0.098, z: -0.04, ry: 0.6, rx: -0.2 }, { x: -0.04, y: 0.112, z: 0.09, ry: 2.6, rx: -0.25, s: 1.15 },
      { x: 0.2, y: 0.093, z: -0.05, ry: 4.4, rx: -0.15, s: 0.9 }, { x: 0.1, y: 0.03, z: 0.27, ry: 1.2, s: 0.8, rx: 0.1 },
      { x: -0.36, y: 0.03, z: 0.2, ry: 3.6, s: 0.75 }, { x: 0.33, y: 0.028, z: 0.1, ry: 5.3, s: 0.7 }, { x: -0.1, y: 0.028, z: -0.2, ry: 2.0, s: 0.72 }] });
    const p5 = tuile({ tex: laceTexture({ pale: '#f4ecdc', toast: '#d8b680', seed: 51 }), r: 0.24, bend: 1.5, seed: 52, pos: [0.02, 0.2, -0.09], rot: [1.0, 0.3, 0.1] });
    return { plate: { base: '#232623', speck: '#8d8c80', seed: 3, roughness: 0.9, clearcoat: 0.22 }, parts: [p1, p2, p3, p4, p5] };
  },

  primavera() {
    const p1 = new THREE.Group();
    p1.add(sauce({ color: '#7f9a3a', streak: '#dfe6b8', seed: 61, r: 0.4, h: 0.018, x: 0.02, z: 0.02, wobble: 0.1, amount: 0.75, roughness: 0.2 }));
    const ricotta = new THREE.MeshPhysicalMaterial({ color: '#f7f1e4', roughness: 0.6, sheen: 0.7, sheenRoughness: 0.6, clearcoat: 0.15, clearcoatRoughness: 0.6, bumpMap: grainBump(71, 30), bumpScale: 2.2 });
    const p2 = new THREE.Group();
    [[-0.2, -0.06, 0.5, 1], [0.06, 0.12, -0.5, 1.08], [0.24, -0.12, 1.2, 0.9]].forEach(([x, z, ry, s], i) => {
      const m = shadowed(new THREE.Mesh(quenelleGeometry(72 + i), ricotta));
      m.position.set(x, 0.012, z); m.rotation.y = ry; m.scale.setScalar(s); p2.add(m);
    });
    const peaMat = new THREE.MeshPhysicalMaterial({ color: '#86a83a', roughness: 0.34, clearcoat: 0.5, clearcoatRoughness: 0.35, sheen: 0.6, sheenColor: new THREE.Color('#d6e58a') });
    const p3 = new THREE.Group();
    p3.add(instanced(SPHERE, peaMat, scatter(26, 81, (r, i) => {
      const a = r() * Math.PI * 2, d = 0.1 + Math.sqrt(r()) * 0.27, s = 0.026 + r() * 0.008;
      return { x: 0.02 + Math.cos(a) * d, z: 0.02 + Math.sin(a) * d, y: 0.018 + s * 0.82, s, sy: 0.93 };
    }).filter((p) => ![[-0.2, -0.06], [0.06, 0.12], [0.24, -0.12]].some(([x, z]) => Math.hypot((p.x - x) / 1.5, p.z - z) < 0.105))));
    const p4 = new THREE.Group();
    p4.add(leaves({ color: '#5f8a3a', shape: 'oval', len: 0.1, wid: 0.036, bend: 0.45, cup: 0.6, items: [
      { x: -0.2, y: 0.092, z: -0.06, ry: 0.9, rx: -0.25 }, { x: 0.06, y: 0.098, z: 0.12, ry: 3.3, rx: -0.2, s: 1.1 },
      { x: 0.24, y: 0.086, z: -0.12, ry: 5.0, rx: -0.2, s: 0.85 }, { x: -0.06, y: 0.032, z: 0.3, ry: 2.2, s: 0.8 }, { x: 0.34, y: 0.03, z: 0.14, ry: 4.1, s: 0.7 }] }));
    p4.add(leaves({ color: '#e2a12c', shape: 'round', len: 0.04, wid: 0.02, bend: 0.7, cup: 0.9, roughness: 0.5, items: scatter(9, 91, (r) => {
      const a = r() * 7, d = 0.12 + r() * 0.3;
      return { x: 0.02 + Math.cos(a) * d, z: 0.02 + Math.sin(a) * d, y: 0.036 + r() * 0.012, ry: r() * 7, rx: (r() - 0.5) * 0.5, s: 0.8 + r() * 0.5 };
    }) }));
    const p5 = tuile({ tex: laceTexture({ pale: '#e3b872', toast: '#8a5320', seed: 95, holes: 220, maxR: 30 }), r: 0.23, bend: 1.3, seed: 96, pos: [-0.02, 0.19, -0.08], rot: [0.95, -0.4, -0.1] });
    return { plate: { base: '#ebe4d2', speck: '#6f6a58', seed: 8, roughness: 0.8, clearcoat: 0.35 }, parts: [p1, p2, p3, p4, p5] };
  },

  autunno() {
    const roast = searTexture({ light: '#e58a1f', dark: '#5a2408', side: '#e07d18', seed: 111, edge: 0.9 });
    const p1 = new THREE.Group();
    p1.add(sauce({ color: '#b9651c', streak: '#e9b060', seed: 121, r: 0.38, h: 0.019, x: -0.02, z: 0.04, wobble: 0.14, amount: 0.6 }));
    const p2 = medallions({ tex: roast, r: 0.098, h: 0.12, seed: 131, roughness: 0.5, clearcoat: 0.35, items: [
      { x: -0.23, z: 0.0, s: 1.02, hs: 0.8 }, { x: 0.02, z: 0.1, s: 0.95, hs: 1.12 }, { x: 0.23, z: -0.07, s: 1.06, hs: 0.62 }] });
    const nutMat = new THREE.MeshPhysicalMaterial({ color: '#c79a62', roughness: 0.7, bumpMap: grainBump(141, 6), bumpScale: 0.8, sheen: 0.3 });
    const p3 = new THREE.Group();
    p3.add(instanced(SPHERE, nutMat, scatter(13, 142, (r) => {
      const a = r() * Math.PI * 2, d = 0.2 + r() * 0.24, s = 0.032 + r() * 0.008;
      return { x: Math.cos(a) * d, z: 0.03 + Math.sin(a) * d, y: 0.02 + s * 0.6, s, sy: 0.62, rx: (r() - 0.5) * 0.5, rz: (r() - 0.5) * 0.5 };
    }).filter((p) => ![[-0.23, 0], [0.02, 0.1], [0.23, -0.07]].some(([x, z]) => Math.hypot(p.x - x, p.z - z) < 0.14))));
    const crumb = new THREE.MeshStandardMaterial({ color: '#8a5a2c', roughness: 0.9, flatShading: true });
    p3.add(instanced(new THREE.IcosahedronGeometry(1, 0), crumb, scatter(70, 143, (r) => {
      const a = lerp(3.4, 5.6, r()), d = 0.3 + (r() - 0.5) * 0.16, s = 0.005 + r() * 0.008;
      return { x: Math.cos(a) * d, z: 0.03 + Math.sin(a) * d, y: 0.02 + s, s, sy: 0.7 + r() * 0.5, rx: r() * 6, ry: r() * 6 };
    })));
    const p4 = leaves({ color: '#6c7d52', shape: 'lance', len: 0.15, wid: 0.036, bend: 0.3, cup: 0.8, roughness: 0.42, twist: 0.5, items: [
      { x: -0.25, y: 0.107, z: -0.05, ry: 0.7, rx: -0.2 }, { x: 0.04, y: 0.146, z: 0.04, ry: 2.5, rx: -0.3, s: 1.1 },
      { x: 0.2, y: 0.085, z: -0.12, ry: 4.6, rx: -0.15, s: 0.9 }, { x: -0.12, y: 0.034, z: 0.26, ry: 1.6, s: 0.8, rx: 0.05 }] });
    const p5 = tuile({ tex: laceTexture({ pale: '#7a5230', toast: '#2e1c10', seed: 151, holes: 260 }), r: 0.235, bend: 1.4, seed: 152, pos: [0.02, 0.22, -0.1], rot: [1.05, 0.2, 0.1], roughness: 0.7 });
    return { plate: { base: '#3f4630', speck: '#1c1f15', seed: 15, roughness: 0.6, clearcoat: 0.45 }, parts: [p1, p2, p3, p4, p5] };
  },
};

const FOOD_SCALE = 1.42;
const LIFTS = [0.26, 0.6, 1.08, 1.4, 1.64];    // exploded height of each part above the plate
const SPINS = [0.5, -0.35, 0.6, -0.5, 0.3];     // small counter-rotations while lifted

/* ---------- scene ---------- */
export function createPlate({ canvas, labels = [], reducedMotion = false, onFirstFrame, bleed = () => 0 }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(24, 1, 0.5, 40);

  // studio environment: one large soft window behind-left, a low fill, a thin strip for glaze highlights
  {
    const env = new THREE.Scene();
    const box = (w, h, d, x, y, z, c, i) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i) }));
      m.position.set(x, y, z); env.add(m);
    };
    env.add(new THREE.Mesh(new THREE.SphereGeometry(30, 16, 12), new THREE.MeshBasicMaterial({ color: new THREE.Color('#bdb6a6').multiplyScalar(0.55), side: THREE.BackSide })));
    box(16, 8, 0.2, -5, 13.5, -8, '#fff6e6', 8);
    box(0.2, 5, 9, 11, 4, 1, '#f1ead8', 2.2);
    box(0.2, 6, 5, -11, 3, 4, '#fff8ec', 3);
    box(30, 0.2, 30, 0, -3, 0, '#e9e2d2', 0.9);
    const pm = new THREE.PMREMGenerator(renderer);
    scene.environment = pm.fromScene(env, 0.035).texture;
    scene.environmentIntensity = 0.82;
    pm.dispose();
  }

  const key = new THREE.DirectionalLight('#fff1dc', 2.5);
  key.position.set(-2.6, 3.4, -1.7);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.radius = 5; key.shadow.bias = -0.0006; key.shadow.normalBias = 0.012;
  Object.assign(key.shadow.camera, { left: -1.5, right: 1.5, top: 2.4, bottom: -1.4, near: 0.5, far: 9 });
  scene.add(key, key.target);
  const rim = new THREE.DirectionalLight('#e8efff', 0.5);
  rim.position.set(2.5, 1.4, 2.6);
  scene.add(rim);

  // soft contact shadow on the seamless backdrop
  {
    const c = document.createElement('canvas'); c.width = c.height = 256;
    const g = c.getContext('2d');
    const gr = g.createRadialGradient(128, 128, 30, 128, 128, 128);
    gr.addColorStop(0, 'rgba(34,32,24,0.62)'); gr.addColorStop(0.45, 'rgba(34,32,24,0.34)');
    gr.addColorStop(0.75, 'rgba(34,32,24,0.09)'); gr.addColorStop(1, 'rgba(34,32,24,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(3.3, 2.9), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, toneMapped: false }));
    m.rotation.x = -Math.PI / 2; m.position.set(0.2, -0.013, 0.14); m.renderOrder = -1;
    scene.add(m);
  }

  const turn = new THREE.Group();
  scene.add(turn);

  const built = {};
  let current = null;
  function build(id) {
    if (built[id]) return built[id];
    const spec = SEASONS[id]();
    const root = new THREE.Group();
    const ps = spec.plate;
    const plate = shadowed(new THREE.Mesh(plateGeometry(ps.seed), new THREE.MeshPhysicalMaterial({
      ...ceramicTextures(ps.base, ps.speck, ps.seed), roughness: ps.roughness, clearcoat: ps.clearcoat, clearcoatRoughness: 0.42, bumpScale: 0.5, side: THREE.DoubleSide,
    })), true, true);
    root.add(plate);
    const food = new THREE.Group(); food.scale.setScalar(FOOD_SCALE);
    spec.parts.forEach((p) => food.add(p));
    root.add(food);
    root.visible = false;
    turn.add(root);
    return (built[id] = { root, parts: spec.parts });
  }

  /* state */
  const st = { explode: 0, target: 0, forced: null, scrollRot: 0, idle: 0, drag: 0, dragV: 0, active: -1, hero: 1, heroT: 1, paused: reducedMotion, visible: true, dirty: true };
  let W = 1, H = 1, raf = 0, last = 0, first = true;

  function setSeason(id) {
    if (!SEASONS[id]) return;
    const b = build(id);
    if (current) current.root.visible = false;
    current = b; b.root.visible = true; st.dirty = true;
  }

  function resize() {
    const r = canvas.getBoundingClientRect();
    const w = Math.max(1, Math.round(r.width)), h = Math.max(1, Math.round(r.height));
    if (w === W && h === H) return;
    W = w; H = h;
    const dpr = Math.min(window.devicePixelRatio || 1, w < 700 ? 1.75 : 2);
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
    st.dirty = true;
  }

  const v = new THREE.Vector3();
  function frame(e) {
    const aspect = W / H, tan = Math.tan((camera.fov * Math.PI) / 360);
    const b = bleed() * st.hero * (1 - e);       // desktop hero: plate grows and slides off the right edge
    const elev = lerp(0.68, 0.33, e);
    const heroD = 1.17 / (tan * Math.min(aspect, 1));
    const stackV = (1.9 * Math.cos(0.33) + 2.1 * Math.sin(0.33)) / 2 * 1.13;
    const explD = Math.max(stackV / tan, (W < 560 ? 1.34 : 1.78) / (tan * aspect));
    const d = lerp(heroD / (1 + b * 0.9), explD, e);
    const ty = lerp(0.03, 0.86, e), tx = -b * 0.62;
    camera.position.set(tx, ty + Math.sin(elev) * d, Math.cos(elev) * d);
    camera.lookAt(tx, ty, 0);
  }

  function render() {
    if (!current) return;
    const e = st.explode;
    frame(e);
    turn.rotation.y = -0.5 + st.idle + st.scrollRot + st.drag;
    current.parts.forEach((p, i) => {
      const k = smooth(clamp(e * 1.35 - i * 0.07));
      const extra = st.active === i ? 0.05 * e : 0;
      p.position.y = (k * LIFTS[i] + extra) / FOOD_SCALE;
      p.rotation.y = k * SPINS[i];
    });
    renderer.render(scene, camera);
    // labels follow the lifted parts, alternating sides
    labels.forEach((el, i) => {
      const side = i % 2 ? -1 : 1;
      v.set(side * (i ? 0.64 : 1.0), LIFTS[i] * smooth(clamp(e * 1.35 - i * 0.07)) + 0.05, 0).project(camera);
      const x = (v.x * 0.5 + 0.5) * W, y = (-v.y * 0.5 + 0.5) * H;
      el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
      el.style.opacity = sstep(0.55, 0.95, e).toFixed(3);
      el.classList.toggle('is-active', st.active === i);
    });
    if (first) { first = false; onFirstFrame && onFirstFrame(); }
  }

  function tick(t) {
    raf = requestAnimationFrame(tick);
    const dt = Math.min(0.05, (t - last) / 1000 || 0.016); last = t;
    const target = st.forced != null ? st.forced : st.target;
    const k = reducedMotion ? 1 : 1 - Math.exp(-dt * 4.2);
    const de = (target - st.explode) * k, dh = (st.heroT - st.hero) * k;
    if (Math.abs(de) > 1e-4) { st.explode += de; st.dirty = true; } else if (st.explode !== target) { st.explode = target; st.dirty = true; }
    if (Math.abs(dh) > 1e-4) { st.hero += dh; st.dirty = true; }
    if (!st.paused) { st.idle += dt * 0.045; st.dirty = true; }
    if (Math.abs(st.dragV) > 1e-4 && !dragging) { st.drag += st.dragV; st.dragV *= 0.92; st.dirty = true; }
    if (st.dirty) { st.dirty = false; render(); }
  }
  function start() { if (!raf && st.visible) { last = performance.now(); raf = requestAnimationFrame(tick); } }
  function stop() { cancelAnimationFrame(raf); raf = 0; }

  /* drag to turn the plate (horizontal only, vertical scroll stays native) */
  let dragging = false, px = 0;
  canvas.addEventListener('pointerdown', (ev) => { if (ev.pointerType === 'mouse' && ev.button !== 0) return; dragging = true; px = ev.clientX; st.dragV = 0; });
  window.addEventListener('pointermove', (ev) => {
    if (!dragging) return;
    const dx = (ev.clientX - px) / Math.max(200, W); px = ev.clientX;
    st.dragV = dx * 2.6; st.drag += st.dragV; st.dirty = true;
  });
  const end = () => { dragging = false; if (reducedMotion) st.dragV = 0; };
  window.addEventListener('pointerup', end); window.addEventListener('pointercancel', end);

  canvas.addEventListener('webglcontextlost', (ev) => { ev.preventDefault(); stop(); canvas.dispatchEvent(new CustomEvent('materia:lost', { bubbles: true })); });

  return {
    setSeason, resize, start, stop,
    setExplode(t) { st.target = clamp(t); },
    force(vv) { st.forced = vv; },
    setScrollRotation(r) { if (r !== st.scrollRot) { st.scrollRot = r; st.dirty = true; } },
    setHero(h) { st.heroT = clamp(h); },
    setActive(i) { if (i !== st.active) { st.active = i; st.dirty = true; } },
    setPaused(p) { st.paused = p; },
    setVisible(vis) { st.visible = vis; vis ? start() : stop(); },
    invalidate() { st.dirty = true; },
    /* synchronous still for posters: returns a data URL of the current season */
    snapshot({ explode = 0, hero = 0, idle = 0, type = 'image/png' } = {}) {
      const keep = { ...st };
      Object.assign(st, { explode, hero, idle, scrollRot: 0, drag: 0, active: -1 });
      render();
      const url = canvas.toDataURL(type, 0.92);
      Object.assign(st, keep); st.dirty = true;
      return url;
    },
  };
}

export function webglAvailable() {
  try {
    const c = document.createElement('canvas');
    return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')));
  } catch (e) { return false; }
}
