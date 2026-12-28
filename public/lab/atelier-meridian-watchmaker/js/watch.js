/* Atelier Meridian — the "Meridiano 38" watch.
   The parts are modelled offline (docs/lab/sculta/atelier-meridian-watchmaker/) and arrive as
   two small files: models/front.glb (everything on the dial side) and models/rear.glb (movement
   and case back, fetched when the visitor first moves). This file reads them, dresses them in
   physically based materials lit by a studio room generated in code, and drives the eight
   assembly groups along the Z axis (front = +Z). Nothing here blocks the page: shaders are
   compiled in the background before the first frame is drawn. */
import * as THREE from '../vendor/three.meridian.min.js?v=2';

const TAU = Math.PI * 2;
const DEG = Math.PI / 180;

export const PARTS = ['crystal', 'bezel', 'hands', 'dial', 'case', 'plate', 'bridges', 'back'];
/* position of each group along the axis when exploded, in "gap" units */
const SLOT = { crystal: 4, bezel: 3, hands: 2, dial: 1, case: 0, plate: -1, bridges: -2, back: -3 };
const SLOT_MID = 0.5;

export const DIALS = {
  notte:      { base: '#16242f', lo: '#0c151d', hi: '#2b4254', ink: '#e4e8e6', accent: '#caa875', sub: 'rgba(0,0,0,.22)', hands: 'gold',  index: 'gold',  sun: true,  rough: 0.42 },
  porcellana: { base: '#f3efe4', lo: '#ece7da', hi: '#fbf8f0', ink: '#1a2630', accent: '#a47d3c', sub: 'rgba(60,50,30,.07)', hands: 'blued', index: 'blued', sun: false, rough: 0.22 },
  champagne:  { base: '#cfb083', lo: '#a98a5e', hi: '#ead3aa', ink: '#2a2015', accent: '#3a2c1a', sub: 'rgba(60,40,10,.14)', hands: 'dark',  index: 'dark',  sun: true,  rough: 0.38 },
  argento:    { base: '#c3cbcc', lo: '#9aa4a6', hi: '#e9eded', ink: '#101b24', accent: '#101b24', sub: 'rgba(10,20,30,.10)', hands: 'blued', index: 'steel', sun: true,  rough: 0.36 },
};
export const STRAPS = {
  blu:    { base: '#1b2a3b', stitch: '#c9d0d1' },
  cuoio:  { base: '#8b5830', stitch: '#ead9bd' },
  pietra: { base: '#8f8b82', stitch: '#eeeae0' },
  nero:   { base: '#17191b', stitch: '#55595c' },
};

/* ---------- small helpers ---------- */
function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function cv(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

/* ---------- procedural textures ---------- */
function texFrom(canvas, { srgb = true, repeat = null } = {}) {
  const t = new THREE.CanvasTexture(canvas);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
  t.anisotropy = 8;
  return t;
}
function stripesCanvas() { /* Côtes-style bands for the bridges */
  const c = cv(512, 512), x = c.getContext('2d'), r = rng(11);
  const bands = 4, w = 512 / bands;
  for (let b = 0; b < bands; b++) {
    const g = x.createLinearGradient(b * w, 0, (b + 1) * w, 0);
    g.addColorStop(0, '#fafbfb'); g.addColorStop(.42, '#d6dbdc'); g.addColorStop(.5, '#8f989b'); g.addColorStop(.58, '#b9c0c2'); g.addColorStop(1, '#f2f4f4');
    x.fillStyle = g; x.fillRect(b * w, 0, w + 1, 512);
  }
  for (let i = 0; i < 1800; i++) { const g = 120 + r() * 120 | 0; x.strokeStyle = `rgba(${g},${g},${g},.12)`; x.lineWidth = .6; const y = r() * 512, xx = r() * 512; x.beginPath(); x.moveTo(xx, y); x.lineTo(xx + 3 + r() * 5, y + 40 + r() * 80); x.stroke(); }
  return c;
}
function perlageCanvas() {
  const c = cv(512, 512), x = c.getContext('2d');
  x.fillStyle = '#b9bfc0'; x.fillRect(0, 0, 512, 512);
  const n = 8, s = 512 / n;
  for (let j = -1; j <= n * 2; j++) for (let i = -1; i <= n; i++) {
    const cx = i * s + (j % 2 ? s / 2 : 0), cy = j * s / 2, g = x.createRadialGradient(cx - s * .12, cy - s * .12, s * .05, cx, cy, s * .62);
    g.addColorStop(0, '#f5f7f7'); g.addColorStop(.55, '#c5cbcc'); g.addColorStop(.9, '#8e9698'); g.addColorStop(1, '#a9b0b1');
    x.fillStyle = g; x.beginPath(); x.arc(cx, cy, s * .6, 0, TAU); x.fill();
  }
  return c;
}
function spacedText(x, str, cx, cy, track) {
  const ws = [...str].map(ch => x.measureText(ch).width);
  const total = ws.reduce((a, b) => a + b, 0) + track * (str.length - 1);
  let px = cx - total / 2;
  x.textAlign = 'left';
  [...str].forEach((ch, i) => { x.fillText(ch, px, cy); px += ws[i] + track; });
}
function arcText(x, str, cx, cy, r, mid, track, inward = false) {
  /* mid: centre angle (canvas radians, 0 = east, clockwise). inward: text reads along the bottom */
  const ws = [...str].map(ch => x.measureText(ch).width);
  const total = ws.reduce((a, b) => a + b, 0) + track * (str.length - 1);
  let a = mid + (inward ? 1 : -1) * (total / r) / 2;
  x.textAlign = 'center';
  [...str].forEach((ch, i) => {
    const half = (ws[i] / 2) / r;
    a += (inward ? -1 : 1) * half;
    x.save(); x.translate(cx + Math.cos(a) * r, cy + Math.sin(a) * r); x.rotate(a + (inward ? -Math.PI / 2 : Math.PI / 2)); x.fillText(ch, 0, 0); x.restore();
    a += (inward ? -1 : 1) * (half + track / r);
  });
}
const SERIF = '"Cormorant Garamond", "Cormorant", Georgia, serif';
const MONO = '"IBM Plex Mono", ui-monospace, Menlo, monospace';

function drawDial(c, d) {
  const S = c.width, R = S / 2, k = R / 1.72, x = c.getContext('2d');
  const U = u => u * k;
  x.clearRect(0, 0, S, S);
  x.save(); x.translate(R, R);
  /* base */
  if (d.sun && x.createConicGradient) {
    const g = x.createConicGradient(-Math.PI / 2, 0, 0), r = rng(5), n = 96;
    for (let i = 0; i <= n; i++) { const t = i / n, w = .5 + .5 * Math.sin(t * TAU * 4 + 1.1) * .8 + (r() - .5) * .16; g.addColorStop(t, mix(d.lo, d.hi, clamp(i === n ? .5 + .5 * Math.sin(1.1) * .8 : w))); }
    x.fillStyle = g; x.fillRect(-R, -R, S, S);
    const rr = rng(3); x.globalAlpha = .05; x.lineWidth = 1;
    for (let i = 0; i < 900; i++) { const a = rr() * TAU; x.strokeStyle = rr() > .5 ? '#fff' : '#000'; x.beginPath(); x.moveTo(Math.cos(a) * U(.05), Math.sin(a) * U(.05)); x.lineTo(Math.cos(a) * R, Math.sin(a) * R); x.stroke(); }
    x.globalAlpha = 1;
  } else { x.fillStyle = d.base; x.fillRect(-R, -R, S, S); }
  const vg = x.createRadialGradient(0, 0, R * .2, 0, 0, R);
  vg.addColorStop(0, 'rgba(255,255,255,.05)'); vg.addColorStop(.75, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.22)');
  x.fillStyle = vg; x.fillRect(-R, -R, S, S);

  /* minute track */
  x.strokeStyle = d.ink; x.fillStyle = d.ink;
  x.lineWidth = U(.006); x.beginPath(); x.arc(0, 0, U(1.61), 0, TAU); x.stroke();
  x.beginPath(); x.arc(0, 0, U(1.5), 0, TAU); x.stroke();
  for (let i = 0; i < 60; i++) {
    const a = i / 60 * TAU, five = i % 5 === 0;
    x.lineWidth = U(five ? .02 : .007);
    x.beginPath(); x.moveTo(Math.sin(a) * U(1.5), -Math.cos(a) * U(1.5)); x.lineTo(Math.sin(a) * U(1.61), -Math.cos(a) * U(1.61)); x.stroke();
  }
  /* mono numerals, five-minute scale */
  x.font = `400 ${U(.082)}px ${MONO}`; x.textBaseline = 'middle'; x.textAlign = 'center';
  for (let i = 1; i <= 12; i++) {
    if (i === 6) continue;
    const a = i / 12 * TAU, r = U(1.405);
    x.save(); x.translate(Math.sin(a) * r, -Math.cos(a) * r);
    x.rotate(i > 3 && i < 9 ? a + Math.PI : a);
    x.fillText(String(i * 5).padStart(2, '0'), 0, 0); x.restore();
  }
  /* sector ring + meridian line, the atelier's signature */
  x.strokeStyle = d.accent; x.lineWidth = U(.008);
  x.beginPath(); x.arc(0, 0, U(.93), 0, TAU); x.stroke();
  x.beginPath(); x.moveTo(0, -U(.93)); x.lineTo(0, -U(.70)); x.moveTo(0, -U(.33)); x.lineTo(0, U(.30)); x.stroke();
  x.beginPath(); x.moveTo(-U(.93), 0); x.lineTo(-U(.80), 0); x.moveTo(U(.80), 0); x.lineTo(U(.93), 0); x.stroke();
  x.fillStyle = d.accent; x.beginPath(); x.arc(0, -U(.93), U(.022), 0, TAU); x.fill();
  /* signature */
  x.fillStyle = d.ink;
  x.font = `500 ${U(.168)}px ${SERIF}`; spacedText(x, 'MERIDIAN', 0, -U(.535), U(.062));
  x.font = `400 ${U(.058)}px ${MONO}`; spacedText(x, 'ATELIER', 0, -U(.405), U(.05));
  /* small seconds */
  const sy = U(.74), sr = U(.42);
  x.save(); x.translate(0, sy);
  x.fillStyle = d.sub; x.beginPath(); x.arc(0, 0, sr, 0, TAU); x.fill();
  x.strokeStyle = d.ink; x.globalAlpha = .13; x.lineWidth = U(.004);
  for (let r = .04; r < .40; r += .022) { x.beginPath(); x.arc(0, 0, U(r), 0, TAU); x.stroke(); }
  x.globalAlpha = 1;
  for (let i = 0; i < 60; i++) {
    const a = i / 60 * TAU, five = i % 5 === 0, r0 = U(five ? .335 : .365), r1 = U(.395);
    x.lineWidth = U(five ? .012 : .005);
    x.beginPath(); x.moveTo(Math.sin(a) * r0, -Math.cos(a) * r0); x.lineTo(Math.sin(a) * r1, -Math.cos(a) * r1); x.stroke();
  }
  x.fillStyle = d.ink; x.font = `400 ${U(.062)}px ${MONO}`; x.textAlign = 'center';
  x.fillText('60', 0, -U(.265)); x.fillText('30', 0, U(.27)); x.fillText('15', U(.262), 0); x.fillText('45', -U(.262), 0);
  x.restore();
  /* foot of the dial */
  x.font = `400 ${U(.044)}px ${MONO}`; x.fillStyle = d.ink; x.globalAlpha = .8;
  arcText(x, 'MONTATO A MANO  ·  N° 001 / 038', 0, 0, U(1.665), Math.PI / 2, U(.022), true);
  x.globalAlpha = 1;
  x.restore();
}
function mix(a, b, t) { const A = new THREE.Color(a), B = new THREE.Color(b); return '#' + A.lerp(B, t).getHexString(); }

function drawBack(c) {
  const S = c.width, R = S / 2, x = c.getContext('2d'), r = rng(21);
  x.fillStyle = '#c9cfd0'; x.fillRect(0, 0, S, S);
  x.translate(R, R);
  for (let i = 0; i < 700; i++) { const rr = R * (.6 + r() * .4), a = r() * TAU, g = 150 + r() * 80 | 0; x.strokeStyle = `rgba(${g},${g},${g},.22)`; x.lineWidth = 1; x.beginPath(); x.arc(0, 0, rr, a, a + .2 + r() * .8); x.stroke(); }
  x.fillStyle = '#4a545a'; x.textBaseline = 'middle';
  x.font = `500 ${S * .029}px ${MONO}`;
  arcText(x, 'ATELIER MERIDIAN  ·  MERIDIANO 38  ·', 0, 0, R * .862, -Math.PI / 2, S * .012);
  arcText(x, 'PEZZO DA ESPOSIZIONE  ·  N° 001 / 038', 0, 0, R * .862, Math.PI / 2, S * .012, true);
}
function drawLeather(c, s) {
  const x = c.getContext('2d'), W = c.width, H = c.height, r = rng(31);
  x.fillStyle = s.base; x.fillRect(0, 0, W, H);
  for (let i = 0; i < 5200; i++) {
    const px = r() * W, py = r() * H, rad = .6 + r() * 2.2;
    x.fillStyle = r() > .5 ? `rgba(255,255,255,${.015 + r() * .04})` : `rgba(0,0,0,${.03 + r() * .09})`;
    x.beginPath(); x.ellipse(px, py, rad, rad * (.5 + r()), r() * 3, 0, TAU); x.fill();
  }
  const g = x.createLinearGradient(0, 0, W, 0);
  g.addColorStop(0, 'rgba(0,0,0,.4)'); g.addColorStop(.1, 'rgba(0,0,0,0)'); g.addColorStop(.9, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.4)');
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  x.strokeStyle = s.stitch; x.lineWidth = W * .014; x.lineCap = 'round';
  const n = 16, dh = H / n;
  for (const u of [.085, .915]) for (let i = 0; i < n; i++) {
    x.strokeStyle = 'rgba(0,0,0,.35)'; x.beginPath(); x.moveTo(u * W + 1.5, i * dh + dh * .2 + 2); x.lineTo(u * W + 1.5, i * dh + dh * .8 + 2); x.stroke();
    x.strokeStyle = s.stitch; x.beginPath(); x.moveTo(u * W, i * dh + dh * .2); x.lineTo(u * W, i * dh + dh * .8); x.stroke();
  }
}
function leatherBump() {
  const c = cv(256, 256), x = c.getContext('2d'), r = rng(41);
  x.fillStyle = '#808080'; x.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 3800; i++) { const g = r() > .5 ? 255 : 0; x.fillStyle = `rgba(${g},${g},${g},${.05 + r() * .12})`; x.beginPath(); x.ellipse(r() * 256, r() * 256, .5 + r() * 2, .5 + r() * 1.4, r() * 3, 0, TAU); x.fill(); }
  return c;
}

function brushedCanvas() { /* turned finish: fine lines that run round the case, so only v matters */
  const c = cv(4, 512), x = c.getContext('2d'), r = rng(7);
  for (let y = 0; y < 512; y++) { const g = 178 + r() * 77 | 0; x.fillStyle = `rgb(${g},${g},${g})`; x.fillRect(0, y, 4, 1); }
  return c;
}
function grainCanvas() { /* fine frosting under the dial lacquer */
  const c = cv(64, 64), x = c.getContext('2d'), r = rng(17), d = x.createImageData(64, 64);
  for (let i = 0; i < d.data.length; i += 4) { const g = 96 + r() * 64 | 0; d.data[i] = d.data[i + 1] = d.data[i + 2] = g; d.data[i + 3] = 255; }
  x.putImageData(d, 0, 0); return c;
}
function blobCanvas() { /* the soft shadow the watch leaves on the wall behind it */
  const c = cv(128, 128), x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 4, 64, 64, 64);
  g.addColorStop(0, 'rgba(0,0,0,.62)'); g.addColorStop(.45, 'rgba(0,0,0,.34)'); g.addColorStop(.8, 'rgba(0,0,0,.07)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = g; x.fillRect(0, 0, 128, 128); return c;
}

/* ---------- model files ---------- */
const UNIT = 2.05 / 19;          // scene units per millimetre: the 38 mm case is 4.1 units across
/* Reads the site's own packed GLB (see pack.mjs): flat nodes, one triangle strip each, int16
   positions, no normals, no textures. glTF is Y-up and in metres; the scene keeps the watch
   axis on Z. Returns [{ name, look, geometry, pivot }]. */
export async function loadParts(url) {
  /* the host's CDN does not compress .glb, so a gzipped copy sits next to each file; browsers
     without DecompressionStream take the plain one */
  const zipped = 'DecompressionStream' in window;
  const res = await fetch(zipped ? url + '.gz' : url);
  if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`);
  const buf = await (zipped ? new Response(res.body.pipeThrough(new DecompressionStream('gzip'))) : res).arrayBuffer(), head = new DataView(buf);
  if (head.getUint32(0, true) !== 0x46546c67 || head.getUint32(4, true) !== 2) throw new Error(`${url}: not a GLB 2 file`);
  const jsonLen = head.getUint32(12, true), bin = 20 + jsonLen + 8, K = 1000 * UNIT;
  const gltf = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 20, jsonLen)));
  return gltf.nodes.map(node => {
    const prim = gltf.meshes[node.mesh].primitives[0];
    const pa = gltf.accessors[prim.attributes.POSITION], ia = gltf.accessors[prim.indices];
    if (prim.mode !== 5 || pa.componentType !== 5122 || ia.componentType !== 5123) throw new Error(`${url}: ${node.name} is not in the packed layout`);
    const q = new Int16Array(buf, bin + gltf.bufferViews[pa.bufferView].byteOffset + pa.byteOffset, pa.count * 4);
    const strip = new Uint16Array(buf, bin + gltf.bufferViews[ia.bufferView].byteOffset + ia.byteOffset, ia.count);
    const [tx, ty, tz] = node.translation, s = node.scale[0] / 32767;
    const pv = node.extras && node.extras.pivot, pivot = pv ? [pv[0] * K, -pv[2] * K, pv[1] * K] : null, o = pivot || [0, 0, 0];
    const pos = new Float32Array(pa.count * 3);
    for (let i = 0; i < pa.count; i++) {
      pos[i * 3] = (q[i * 4] * s + tx) * K - o[0];
      pos[i * 3 + 1] = -(q[i * 4 + 2] * s + tz) * K - o[1];
      pos[i * 3 + 2] = (q[i * 4 + 1] * s + ty) * K - o[2];
    }
    const idx = [];
    for (let i = 0; i + 2 < strip.length; i++) {
      const a = strip[i], b = strip[i + 1], c = strip[i + 2];
      if (a === b || b === c || a === c) continue;           // joins between strips
      if (i % 2) idx.push(b, a, c); else idx.push(a, b, c);
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geometry.setIndex(idx);
    geometry.computeVertexNormals();                          // vertices are already split on hard edges
    const m = gltf.materials[prim.material], p = m.pbrMetallicRoughness;
    return { name: node.name, look: m.name, base: { color: p.baseColorFactor.slice(0, 3), metalness: p.metallicFactor, roughness: p.roughnessFactor }, geometry, pivot };
  });
}

/* texture coordinates are not stored in the files: each textured finish derives its own */
const STRAP = { y: [21.3, 32.4, 27.8, 0], z: [-1.4, -4.6, -32.9, -32.9], w: t => 10 - 2 * Math.min(1, t / .45) };   // as in front.sculta, mm
const bez = (p, t) => { const u = 1 - t; return p[0] * u * u * u + 3 * p[1] * t * u * u + 3 * p[2] * t * t * u + p[3] * t * t * t; };
const UV = {
  face: R => (x, y) => [x / (2 * R) + .5, y / (2 * R) + .5],
  rear: R => (x, y) => [-x / (2 * R) + .5, y / (2 * R) + .5],
  /* the engraving is on the outside of the back only: the inner face takes the plain centre of the drawing */
  back: R => (x, y, z) => z > -.5 ? [.5, .5] : [-x / (2 * R) + .5, y / (2 * R) + .5],
  turned: () => (x, y, z) => [.5, z * 1.5 + Math.hypot(x, y) * 1.5],
  strap: () => {
    const N = 96, T = []; for (let i = 0; i <= N; i++) T.push([bez(STRAP.y, i / N) * UNIT, bez(STRAP.z, i / N) * UNIT]);
    return (x, y, z) => {
      let best = 0, bd = Infinity; const ay = Math.abs(y);
      for (let i = 0; i <= N; i++) { const d = (T[i][0] - ay) ** 2 + (T[i][1] - z) ** 2; if (d < bd) { bd = d; best = i; } }
      const t = best / N;
      return [clamp(x / (2 * STRAP.w(t) * UNIT) + .5, .02, .98), t];
    };
  },
};
function addUV(geometry, fn) {
  const p = geometry.attributes.position, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) { const q = fn(p.getX(i), p.getY(i), p.getZ(i)); uv[i * 2] = q[0]; uv[i * 2 + 1] = q[1]; }
  geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
}

const nextTask = () => new Promise(r => setTimeout(r, 0));

/* Studio room: a dark box with a few soft boxes, baked once with PMREM. three compiles the
   bake's shaders when it first draws with them, which stalls the page for as long as the driver
   takes; where the browser can compile in parallel they are warmed up first. */
async function bakeStudio(renderer) {
  const env = new THREE.Scene();
  env.background = new THREE.Color(0x121b23);
  const card = (w, h, pos, col, k) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(col[0] * k, col[1] * k, col[2] * k), side: THREE.BackSide }));
    m.position.set(...pos); m.lookAt(0, 0, 0); m.rotateY(Math.PI); env.add(m);
  };
  card(70, 70, [0, 34, 0], [.5, .6, .68], .62);         // pale ceiling
  card(70, 70, [0, -34, 0], [.5, .6, .7], .06);         // dark floor
  card(14, 7, [-7, 11, 12], [1, .98, .95], 7);          // key, high front-left
  card(3, 16, [15, 2, 6], [.78, .88, 1], 3.2);          // cool strip, right
  card(10, 2.4, [3, -12, 9], [1, .82, .6], 1.6);        // warm bounce, below
  card(18, 2, [0, 9, -14], [.9, .95, 1], 5);            // rim, behind
  card(2.5, 9, [-15, -3, 2], [.85, .92, 1], 2.2);       // strip, left
  card(16, 9, [3, 5, 22], [.72, .8, .88], .85);         // broad frontal card, lifts flat faces
  const pm = new THREE.PMREMGenerator(renderer);
  if (renderer.extensions.has('KHR_parallel_shader_compile') && pm._allocateTargets) {
    /* the generator has no async entry: build its blur shader and the cards' shader against a
       target like the one it will draw into, and wait for the driver off the main thread */
    try {
      pm._setSize(256);
      const target = pm._allocateTargets(), probe = new THREE.Mesh(pm._lodPlanes[0], pm._blurMaterial), tone = renderer.toneMapping;
      env.add(probe); renderer.toneMapping = THREE.NoToneMapping; renderer.setRenderTarget(target);
      const done = renderer.compileAsync(env, new THREE.PerspectiveCamera());
      renderer.setRenderTarget(null); renderer.toneMapping = tone; env.remove(probe);
      await done; target.dispose();
    } catch (e) { renderer.setRenderTarget(null); }
  }
  await nextTask();
  const texture = pm.fromScene(env, 0.035).texture;
  pm.dispose();
  env.traverse(o => { if (o.geometry) { o.geometry.dispose(); o.material.dispose(); } });
  return texture;
}

/* ---------- the watch ---------- */
export async function createWatch(canvas, context, { dpr = 1.75, dial = 'notte', strap = 'blu', small = false } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, context, antialias: true, alpha: true });
  renderer.debug.checkShaderErrors = false;                 // reading the link log is a synchronous wait on the driver
  /* the canvas covers the viewport: keep it under about 4 million pixels however dense the screen */
  const ratio = () => Math.min(window.devicePixelRatio || 1, dpr, Math.sqrt(4e6 / Math.max(1, innerWidth * innerHeight)));
  renderer.setPixelRatio(ratio());
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.02;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  const FOV = 20, DIST = 26;
  const camera = new THREE.PerspectiveCamera(FOV, 1, 4, 60);
  camera.position.set(0, 0, DIST);

  const frontFile = loadParts('models/front.glb');          // travels while the studio is baked
  frontFile.catch(() => {});
  scene.environment = await bakeStudio(renderer);

  /* one light casts the shadows of the hands and markers on the dial; the room does the rest */
  const key = new THREE.DirectionalLight(0xfff6ea, 2.1);
  key.position.set(-5, 8, 12);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  Object.assign(key.shadow.camera, { left: -2.6, right: 2.6, top: 2.6, bottom: -2.6, near: 4, far: 40 });
  key.shadow.bias = -0.0006; key.shadow.normalBias = 0.01; key.shadow.radius = 5;
  scene.add(key, key.target);

  /* Materials. Three shader families cover the whole watch, so the driver has little to build:
     bare metal and stone (no texture), textured finishes (colour + relief), and glass. */
  const metal = (color, roughness, extra) => new THREE.MeshStandardMaterial({ color, metalness: 1, roughness, ...extra });
  const tGrain = texFrom(grainCanvas(), { srgb: false, repeat: [18, 18] });
  const finish = (map, bumpMap, bumpScale, extra) => new THREE.MeshStandardMaterial({ map, bumpMap: bumpMap || map, bumpScale, ...extra });
  const M = {
    polished: metal(0xdfe4e4, .07),
    satin: metal(0xcdd3d4, .27),
    gold: metal(0xd8b47c, .16),
    gilt: metal(0xcfa862, .27),
    blued: metal(0x1b3c9c, .22),
    dark: metal(0x4a4038, .22),
    ruby: new THREE.MeshStandardMaterial({ color: 0xa3123a, metalness: 0, roughness: .08, emissive: 0x3a0412 }),
    glass: new THREE.MeshStandardMaterial({ color: 0x000000, metalness: 0, roughness: .03, transparent: true, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, depthWrite: false, envMapIntensity: 1.35 }),
  };
  /* the glass shader adds reflections only, so a faint body of the same family keeps a crystal visible on its own */
  M.tint = new THREE.MeshStandardMaterial({ color: 0x9fb2bb, metalness: 0, roughness: .1, transparent: true, opacity: .045, depthWrite: false });
  M.chaton = M.gold;
  const variant = { gold: M.gold, blued: M.blued, dark: M.dark, steel: M.polished };
  const dialCanvas = cv(small ? 1024 : 2048, small ? 1024 : 2048), tDial = texFrom(dialCanvas);
  const tLeather = texFrom(cv(256, 512), { repeat: [1, 5] });
  const strapMat = finish(tLeather, texFrom(leatherBump(), { srgb: false, repeat: [2, 12] }), .9, { roughness: .62, metalness: 0, envMapIntensity: 1.5, transparent: true });
  const dialMat = finish(tDial, tGrain, .12, { metalness: .25, roughness: .4 });
  let backRedraw = () => {};
  /* a textured finish is made when the first part that wears it arrives: { material, uv } */
  const FINISH = {
    dial: () => ({ material: dialMat, uv: UV.face(1.72) }),
    leather: () => ({ material: strapMat, uv: UV.strap() }),
    brushed: () => ({ material: finish(texFrom(brushedCanvas(), { repeat: [1, 3] }), null, .5, { color: 0xd3d9da, metalness: 1, roughness: .34 }), uv: UV.turned() }),
    perlage: () => ({ material: finish(texFrom(perlageCanvas(), { repeat: [2.4, 2.4] }), null, .35, { color: 0xc4cacc, metalness: 1, roughness: .4 }), uv: UV.rear(1.66) }),
    cotes: () => { const t = texFrom(stripesCanvas(), { repeat: [1.5, 1.5] }); t.rotation = .5; return { material: finish(t, null, .9, { color: 0xb4babd, metalness: 1, roughness: .3 }), uv: UV.rear(1.6) }; },
    caseback: () => {
      const c = cv(1024, 1024), t = texFrom(c);
      backRedraw = () => { drawBack(c); t.needsUpdate = true; }; backRedraw();
      return { material: finish(t, null, 1.6, { metalness: 1, roughness: .3 }), uv: UV.back(1.97) };
    },
  };
  const made = {};

  const root = new THREE.Group(); scene.add(root);
  const G = {}; PARTS.forEach(n => { G[n] = new THREE.Group(); G[n].name = n; root.add(G[n]); });
  const strapG = new THREE.Group(); root.add(strapG);
  const mover = {};                                          // parts on their own pivot: hands, crown, wheels
  const worn = { hand: [], index: [] };                      // meshes whose metal follows the dial

  /* Builds the meshes of one file and returns where each belongs: [[parent, object], ...].
     Names are <group>_<part>. */
  function build(parts) {
    const placed = [];
    for (const part of parts) {
      const group = part.name.split('_')[0], home = group === 'strap' ? strapG : G[group];
      if (!home) continue;
      let material;
      if (FINISH[part.look]) { const f = made[part.look] || (made[part.look] = FINISH[part.look]()); addUV(part.geometry, f.uv); material = f.material; }
      else material = M[part.look] || M.gold;
      const mesh = new THREE.Mesh(part.geometry, material);
      if (worn[part.look]) { worn[part.look].push(mesh); mesh.castShadow = true; }
      if (part.look === 'dial') mesh.receiveShadow = true;
      if (part.look === 'glass') mesh.renderOrder = 5;
      if (group === 'crystal') { const body = new THREE.Mesh(part.geometry, M.tint); body.renderOrder = 4; placed.push([home, body]); }
      if (part.pivot) {
        if (!mover[part.name]) { mover[part.name] = new THREE.Group(); mover[part.name].position.set(...part.pivot); placed.push([home, mover[part.name]]); }
        mover[part.name].add(mesh);
      } else placed.push([home, mesh]);
    }
    return placed;
  }

  /* the wall shadow and the dashed axis of the exploded view */
  const blobMat = new THREE.MeshBasicMaterial({ map: texFrom(blobCanvas()), transparent: true, depthWrite: false, toneMapped: false });
  const blob = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), blobMat); blob.renderOrder = -1; scene.add(blob);
  const axisMat = new THREE.LineDashedMaterial({ color: 0xcaa875, dashSize: .09, gapSize: .07, transparent: true, opacity: 0, depthWrite: false });
  const axis = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, -5.5), new THREE.Vector3(0, 0, 5.6)]), axisMat);
  axis.computeLineDistances(); root.add(axis);

  /* label anchors: top, bottom and side of every group */
  const anchors = {};
  const RAD = { crystal: 1.75, bezel: 2.0, hands: 1.5, dial: 1.72, case: 2.05, plate: 1.66, bridges: 1.6, back: 1.97 };
  const ZC = { crystal: .5, bezel: .4, hands: .12, dial: .03, case: -.07, plate: -.08, bridges: -.3, back: -.5 };
  PARTS.forEach(n => {
    const mk = (x, y) => { const o = new THREE.Object3D(); o.position.set(x, y, ZC[n]); G[n].add(o); return o; };
    anchors[n] = { top: mk(0, RAD[n]), bottom: mk(0, -RAD[n]), side: mk(RAD[n], 0), center: mk(0, 0) };
  });

  /* ---------- state ---------- */
  const st = { dial, strap, explode: 0, gap: 1.3, active: -1, lift: PARTS.map(() => 0), rear: false };
  function applyDial(name) {
    const d = DIALS[name]; if (!d) return; st.dial = name;
    drawDial(dialCanvas, d); tDial.needsUpdate = true;
    dialMat.roughness = d.rough; dialMat.metalness = d.sun ? .35 : .0; dialMat.bumpScale = d.sun ? .12 : 0;
    worn.hand.forEach(m => m.material = variant[d.hands]);
    worn.index.forEach(m => m.material = variant[d.index]);
  }
  function applyStrap(name) { const s = STRAPS[name]; if (!s) return; st.strap = name; drawLeather(tLeather.image, s); tLeather.needsUpdate = true; }
  function redrawText() { applyDial(st.dial); backRedraw(); }

  function setTime(h, m, s) {
    if (!mover.hands_hour) return;
    mover.hands_minute.rotation.z = -(m + s / 60) / 60 * TAU;
    mover.hands_hour.rotation.z = -((h % 12) + m / 60) / 12 * TAU;
    mover.hands_second.rotation.z = -s / 60 * TAU;
    if (mover.plate_fourth) mover.plate_fourth.rotation.z = -s / 60 * TAU;   // the seconds hand rides on the fourth wheel
  }
  /* the escapement: six beats a second, the balance swinging about 220 degrees each way */
  function beat(t) {
    if (!mover.plate_balance) return;
    mover.plate_balance.rotation.z = Math.sin(t * TAU * 3) * 1.9;
    mover.plate_escape.rotation.z = Math.floor(t * 6) * TAU / 30;
  }

  let W = 1, H = 1;
  function resize(w, h) { W = w; H = h; renderer.setPixelRatio(ratio()); renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
  const basePPU = () => H / (2 * Math.tan(FOV * DEG / 2) * DIST);

  /* f: { x, y (screen px of watch centre), ppu (px per unit), rx, ry, rz, explode 0..1, gap, active, dt, beat (s) } */
  function frame(f) {
    const z = f.ppu / basePPU();
    camera.zoom = z;
    camera.setViewOffset(W, H, W / 2 - f.x, H / 2 - f.y, W, H);
    camera.updateProjectionMatrix();
    root.rotation.set(f.rx, f.ry, f.rz || 0, 'XYZ');
    const e = clamp(f.explode), gap = f.gap ?? st.gap;
    st.explode = e;
    PARTS.forEach((n, i) => {
      const slot = SLOT[n], delay = (4 - Math.abs(slot - SLOT_MID)) * .07;
      const le = ease(clamp((e * 1.28 - delay)));
      const tgt = (f.active === i && e > .8) ? 1 : 0;
      st.lift[i] += (tgt - st.lift[i]) * (f.dt ? 1 - Math.exp(-f.dt * 9) : 1);
      G[n].position.z = (slot - SLOT_MID) * gap * le;
      G[n].position.y = st.lift[i] * (f.liftY ?? .2);
      G[n].position.x = st.lift[i] * (f.liftX ?? 0);
    });
    if (mover.case_crown) mover.case_crown.position.x = CROWN_X + ease(clamp(e * 1.4 - .3)) * .55;
    const so = 1 - clamp(e / .3);
    strapG.visible = so > .01; strapMat.opacity = so * (f.strap ?? 1); strapG.position.z = -e * 1.2 + G.case.position.z;
    axisMat.opacity = clamp((e - .5) * 2) * .55; axis.visible = axisMat.opacity > .01;
    axis.scale.z = gap / 1.3;
    /* the shadow stays on the wall behind the watch, a little below it, and thins out as the parts separate */
    blobMat.opacity = (f.shadow ?? 1) * (1 - clamp(e * 2.5)); blob.visible = blobMat.opacity > .01;
    blob.position.set(.25, -.55, -3.9); blob.scale.set(7.4, 7.0, 1);
    if (f.beat != null) beat(f.beat);
    renderer.render(scene, camera);
  }
  const v = new THREE.Vector3();
  function project(part, where = 'top') {
    anchors[part][where].getWorldPosition(v); v.project(camera);
    return { x: (v.x * .5 + .5) * W, y: (-v.y * .5 + .5) * H };
  }
  /* off-screen still for collection cards / fallbacks */
  function snapshot(w, h, f) {
    const pw = W, ph = H;
    renderer.setPixelRatio(1); renderer.setSize(w, h, false); W = w; H = h; camera.aspect = w / h;
    frame({ x: w / 2, y: h / 2, ppu: 100, rx: 0, ry: 0, explode: 0, active: -1, ...f });
    const url = canvas.toDataURL('image/png');
    resize(pw, ph);
    return url;
  }

  /* Compiles whatever in the scene has no shader yet. With parallel compilation the driver works
     off the main thread and this only waits. Without it (Firefox) each shader family is drawn
     once on its own, into one clipped pixel, so no single task builds more than one program. */
  async function warm() {
    if (renderer.extensions.has('KHR_parallel_shader_compile')) {
      /* the shadow pass draws with a depth shader of its own, which compile() does not reach */
      const depth = new THREE.Mesh(blob.geometry, new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.BackSide }));
      const target = new THREE.WebGLRenderTarget(1, 1);
      renderer.setRenderTarget(target);
      const shadow = renderer.compileAsync(depth, camera);
      renderer.setRenderTarget(null);
      await Promise.all([shadow, renderer.compileAsync(scene, camera)]);
      target.dispose(); depth.material.dispose();
      return;
    }
    const meshes = []; scene.traverse(o => { if (o.isMesh || o.isLine) meshes.push(o); });
    const families = new Map();
    for (const m of meshes) { const k = m.material.type + (m.material.map ? 't' : '') + (m.material.transparent ? 'a' : ''); if (!families.has(k)) families.set(k, m); }
    const was = meshes.map(m => m.visible);
    renderer.setScissorTest(true); renderer.setScissor(0, 0, 1, 1);
    for (const only of families.values()) {
      meshes.forEach(m => { m.visible = m === only; });
      renderer.render(scene, camera);
      await nextTask();
    }
    meshes.forEach((m, i) => { m.visible = was[i]; });
    renderer.setScissorTest(false);
  }

  for (const [home, o] of build(await frontFile)) home.add(o);
  const CROWN_X = mover.case_crown ? mover.case_crown.position.x : 0;
  await nextTask();
  applyDial(dial);
  await nextTask();
  applyStrap(strap);
  setTime(10, 8, 37);
  await warm();
  /* textures go to the GPU one per task, not all inside the first frame */
  const seen = new Set();
  for (const m of [dialMat, strapMat, blobMat, ...Object.values(made).map(f => f.material)]) for (const t of [m.map, m.bumpMap]) {
    if (!t || seen.has(t)) continue;
    seen.add(t); renderer.initTexture(t); await nextTask();
  }

  /* the movement and the back are not in view on arrival: they are added when asked for */
  let rearJob = null;
  function loadRear() {
    return rearJob || (rearJob = (async () => {
      const parts = await loadParts('models/rear.glb');
      await nextTask();
      const placed = build(parts);
      /* they wear the shader families already built for the dial side; where the browser can
         check that off the main thread, wait for it before they join the scene */
      if (renderer.extensions.has('KHR_parallel_shader_compile')) {
        const stage = new THREE.Group(); placed.forEach(([, o]) => stage.add(o));
        await renderer.compileAsync(stage, camera, scene);
      }
      for (const [home, o] of placed) home.add(o);
      st.rear = true;
    })().catch(err => { rearJob = null; console.warn('[meridian] movement not loaded', err && err.message); }));
  }

  return { renderer, resize, frame, project, setTime, applyDial, applyStrap, redrawText, snapshot, loadRear, state: st, dispose() { renderer.dispose(); } };
}
