/* Atelier Meridian — the "Meridiano 38" watch, authored entirely in code.
   Eight assembly groups along the Z axis (front = +Z). No external model files. */
import * as THREE from '../vendor/three.module.min.js';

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

function merge(geos) {
  const P = [], N = [], U = [];
  for (const g0 of geos) {
    const g = g0.index ? g0.toNonIndexed() : g0;
    P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array);
    if (g.attributes.uv) U.push(...g.attributes.uv.array); else U.push(...new Array(g.attributes.position.count * 2).fill(0));
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  out.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  return out;
}
/* lathe around Z. crisp = every profile segment gets its own normals */
function lathe(pts, { crisp = true, segs = 160 } = {}) {
  const v = pts.map(p => new THREE.Vector2(p[0], p[1]));
  let g;
  if (crisp) { const a = []; for (let i = 0; i < v.length - 1; i++) a.push(new THREE.LatheGeometry([v[i], v[i + 1]], segs)); g = merge(a); }
  else g = new THREE.LatheGeometry(v, segs);
  g.rotateX(Math.PI / 2);
  return g;
}
function gearShape(n, ro, ri, holes = 5) {
  const s = new THREE.Shape();
  const st = TAU / n;
  for (let i = 0; i < n; i++) {
    const a = i * st;
    const p = (r, k) => [Math.cos(a + st * k) * r, Math.sin(a + st * k) * r];
    const q = [p(ri, 0), p(ro, .22), p(ro, .5), p(ri, .72)];
    q.forEach((xy, j) => (i === 0 && j === 0) ? s.moveTo(xy[0], xy[1]) : s.lineTo(xy[0], xy[1]));
  }
  s.closePath();
  if (holes) {
    const hr = ri * .26, hd = ri * .56;
    for (let k = 0; k < holes; k++) { const h = new THREE.Path(); const a = k / holes * TAU; h.absarc(Math.cos(a) * hd, Math.sin(a) * hd, hr, 0, TAU, true); s.holes.push(h); }
  }
  return s;
}

function roof(w, l, h) { /* faceted baton: two long facets meeting on a ridge */
  const A = [-w / 2, -l / 2, 0], B = [w / 2, -l / 2, 0], C = [w / 2, l / 2, 0], D = [-w / 2, l / 2, 0], R1 = [0, -l / 2 + w / 2, h], R2 = [0, l / 2 - w / 2, h];
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([A, R1, R2, A, R2, D, B, C, R2, B, R2, R1, A, B, R1, C, D, R2].flat(), 3));
  g.computeVertexNormals(); return g;
}
/* ---------- procedural textures ---------- */
function texFrom(canvas, { srgb = true, repeat = null } = {}) {
  const t = new THREE.CanvasTexture(canvas);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
  t.anisotropy = 8;
  return t;
}
function brushedCanvas() {
  const c = cv(512, 512), x = c.getContext('2d'), r = rng(7);
  x.fillStyle = '#808080'; x.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 2600; i++) {
    const y = r() * 512, l = 60 + r() * 460, x0 = r() * 512 - 100, g = 90 + r() * 90 | 0;
    x.strokeStyle = `rgba(${g},${g},${g},${.18 + r() * .3})`; x.lineWidth = .5 + r() * 1.2;
    x.beginPath(); x.moveTo(x0, y); x.lineTo(x0 + l, y); x.stroke();
  }
  return c;
}
function stripesCanvas() { /* Côtes-style bands for the bridges */
  const c = cv(512, 512), x = c.getContext('2d'), r = rng(11);
  const bands = 4, w = 512 / bands;
  for (let b = 0; b < bands; b++) {
    const g = x.createLinearGradient(b * w, 0, (b + 1) * w, 0);
    g.addColorStop(0, '#f6f8f8'); g.addColorStop(.46, '#dfe3e3'); g.addColorStop(.54, '#c2c8c9'); g.addColorStop(1, '#eef0f0');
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
  x.fillStyle = '#3c454b'; x.textBaseline = 'middle';
  x.font = `500 ${S * .036}px ${MONO}`;
  arcText(x, 'ATELIER MERIDIAN  ·  MERIDIANO 38  ·', 0, 0, R * .835, -Math.PI / 2, S * .012);
  arcText(x, 'PEZZO DA ESPOSIZIONE  ·  N° 001 / 038', 0, 0, R * .835, Math.PI / 2, S * .012, true);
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

/* ---------- the model ---------- */
export function createWatch(canvas, { dpr = 1.75, dial = 'notte', strap = 'blu' } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, dpr));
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

  /* studio environment: a dark room with a few soft boxes, baked once with PMREM */
  {
    const env = new THREE.Scene();
    const gc = cv(16, 256), gx = gc.getContext('2d'), gg = gx.createLinearGradient(0, 0, 0, 256);
    gg.addColorStop(0, '#93a6b4'); gg.addColorStop(.3, '#4a5a67'); gg.addColorStop(.52, '#1b2731'); gg.addColorStop(.75, '#0c1319'); gg.addColorStop(1, '#151b20');
    gx.fillStyle = gg; gx.fillRect(0, 0, 16, 256);
    const room = new THREE.Mesh(new THREE.SphereGeometry(40, 32, 16), new THREE.MeshBasicMaterial({ map: texFrom(gc), side: THREE.BackSide }));
    env.add(room);
    const box = (w, h, pos, col, k) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(col[0] * k, col[1] * k, col[2] * k), side: THREE.DoubleSide })); m.position.set(...pos); m.lookAt(0, 0, 0); env.add(m); };
    box(14, 7, [-7, 11, 12], [1, .98, .95], 7);        // key, high front-left
    box(3, 16, [15, 2, 6], [.78, .88, 1], 3.2);        // cool strip, right
    box(10, 2.4, [3, -12, 9], [1, .82, .6], 1.6);      // warm bounce, below
    box(18, 2, [0, 9, -14], [.9, .95, 1], 5);          // rim, behind
    box(2.5, 9, [-15, -3, 2], [.85, .92, 1], 2.2);     // strip, left
    box(16, 9, [3, 5, 22], [.72, .8, .88], .85);       // broad frontal card, lifts flat faces
    const pm = new THREE.PMREMGenerator(renderer);
    scene.environment = pm.fromScene(env, 0.035).texture;
    pm.dispose();
    env.traverse(o => { if (o.geometry) { o.geometry.dispose(); o.material.dispose(); } });
  }
  const key = new THREE.DirectionalLight(0xfff6ea, 2.1);
  key.position.set(-5, 8, 12);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  Object.assign(key.shadow.camera, { left: -2.6, right: 2.6, top: 2.6, bottom: -2.6, near: 4, far: 40 });
  key.shadow.bias = -0.0006; key.shadow.normalBias = 0.01; key.shadow.radius = 5;
  scene.add(key, key.target);
  scene.add(new THREE.HemisphereLight(0x9fb4c8, 0x0a0f14, .35));

  /* materials */
  const tBrushed = texFrom(brushedCanvas(), { srgb: false, repeat: [1, 3] });
  const M = {
    steel: new THREE.MeshStandardMaterial({ color: 0xcdd3d4, metalness: 1, roughness: .36, bumpMap: tBrushed, bumpScale: .35, roughnessMap: tBrushed, side: THREE.DoubleSide }),
    polish: new THREE.MeshStandardMaterial({ color: 0xdfe4e4, metalness: 1, roughness: .07, side: THREE.DoubleSide }),
    gold: new THREE.MeshStandardMaterial({ color: 0xd8b47c, metalness: 1, roughness: .16, side: THREE.DoubleSide }),
    lug: new THREE.MeshStandardMaterial({ color: 0xcdd3d4, metalness: 1, roughness: .3 }),
    blued: new THREE.MeshStandardMaterial({ color: 0x2a52a6, metalness: 1, roughness: .2, side: THREE.DoubleSide }),
    dark: new THREE.MeshStandardMaterial({ color: 0x4a4038, metalness: 1, roughness: .22, side: THREE.DoubleSide }),
    brass: new THREE.MeshStandardMaterial({ color: 0xc9a465, metalness: 1, roughness: .3 }),
    ruby: new THREE.MeshStandardMaterial({ color: 0xa3123a, metalness: 0, roughness: .08, emissive: 0x3a0412 }),
    screw: new THREE.MeshStandardMaterial({ color: 0x2a4f9c, metalness: 1, roughness: .16 }),
    slot: new THREE.MeshBasicMaterial({ color: 0x06090c }),
    glass: new THREE.MeshStandardMaterial({ color: 0x000000, metalness: 0, roughness: .03, transparent: true, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, depthWrite: false, envMapIntensity: 1.35 }),
  };
  const handMat = () => ({ gold: M.gold, blued: M.blued, dark: M.dark, steel: M.polish });

  const root = new THREE.Group(); scene.add(root);
  const G = {}; PARTS.forEach(n => { G[n] = new THREE.Group(); G[n].name = n; root.add(G[n]); });
  const anchors = {}; const variantMeshes = { hands: [], index: [] };

  /* 01 crystal */
  {
    const p = [[1.75, .40], [1.75, .455]]; for (let i = 1; i <= 18; i++) { const r = 1.75 * (1 - i / 18); p.push([Math.max(r, 0.0001), .455 + .15 * (1 - (r / 1.75) ** 2)]); }
    const m = new THREE.Mesh(lathe(p, { crisp: false }), M.glass); m.renderOrder = 5; G.crystal.add(m);
    const rim = new THREE.Mesh(lathe([[1.75, .40], [1.75, .455]]), new THREE.MeshStandardMaterial({ color: 0x9fb2bb, metalness: 0, roughness: .1, transparent: true, opacity: .35, side: THREE.DoubleSide })); G.crystal.add(rim);
  }
  /* 02 bezel */
  {
    const curve = [[2.0, .30], [1.997, .36], [1.975, .415], [1.93, .455], [1.86, .478], [1.79, .485]];
    G.bezel.add(new THREE.Mesh(lathe(curve, { crisp: false }), M.polish));
    G.bezel.add(new THREE.Mesh(lathe([[1.79, .485], [1.755, .47], [1.74, .30], [2.0, .30]]), M.polish));
  }
  /* 03 hands */
  const hourHand = new THREE.Group(), minHand = new THREE.Group(), secHand = new THREE.Group();
  {
    const dauphine = (w, L, tail, h) => {
      const b = [0, -tail, h], t = [0, L, h * .5], l = [-w, L * .12, 0], r = [w, L * .12, 0];
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute([...b, ...l, ...t, ...b, ...t, ...r], 3)); // tri order fixed below
      g.setIndex([0, 2, 1, 3, 5, 4]); const ng = g.toNonIndexed(); ng.computeVertexNormals(); return ng;
    };
    const hub = (r, h) => { const g = new THREE.CylinderGeometry(r, r, h, 40); g.rotateX(Math.PI / 2); return g; };
    const hm = new THREE.Mesh(dauphine(.115, .98, .16, .05), M.gold); hm.castShadow = true; hourHand.add(hm);
    const hh = new THREE.Mesh(hub(.13, .03), M.gold); hh.position.z = .012; hh.castShadow = true; hourHand.add(hh);
    hourHand.position.z = .085;
    const mm = new THREE.Mesh(dauphine(.085, 1.47, .2, .045), M.gold); mm.castShadow = true; minHand.add(mm);
    const mh = new THREE.Mesh(hub(.1, .03), M.gold); mh.position.z = .012; minHand.add(mh);
    minHand.position.z = .135;
    const cap = new THREE.Mesh(hub(.055, .04), M.polish); cap.position.z = .185;
    const sm = new THREE.Mesh(new THREE.BoxGeometry(.016, .46, .012), M.gold); sm.position.y = .13; sm.castShadow = true; secHand.add(sm);
    const sh = new THREE.Mesh(hub(.035, .03), M.gold); secHand.add(sh);
    secHand.position.set(0, -.74, .07);
    variantMeshes.hands.push(hm, hh, mm, mh, sm, sh);
    G.hands.add(hourHand, minHand, secHand, cap);
  }
  /* 04 dial */
  const dialCanvas = cv(2048, 2048); const tDial = texFrom(dialCanvas);
  const dialMat = new THREE.MeshStandardMaterial({ map: tDial, metalness: .25, roughness: .4 });
  {
    const face = new THREE.Mesh(new THREE.CircleGeometry(1.72, 160), dialMat); face.position.z = .03; face.receiveShadow = true; G.dial.add(face);
    const body = new THREE.CylinderGeometry(1.72, 1.72, .03, 128, 1, true); body.rotateX(Math.PI / 2);
    const bm = new THREE.Mesh(body, M.brass); bm.position.z = .015; G.dial.add(bm);
    const under = new THREE.Mesh(new THREE.CircleGeometry(1.72, 96), M.brass); under.rotation.y = Math.PI; G.dial.add(under);
    for (let h = 0; h < 12; h++) {
      if (h === 6) continue;
      const a = h * 30 * DEG, mk = (dx) => {
        const m = new THREE.Mesh(roof(h === 0 ? .066 : .08, .3, .045), M.gold);
        m.position.set(dx, 1.16, .031); const piv = new THREE.Group(); piv.rotation.z = -a; piv.add(m); m.castShadow = true; G.dial.add(piv); variantMeshes.index.push(m);
      };
      if (h === 0) { mk(-.05); mk(.05); } else mk(0);
    }
    const ring = new THREE.Mesh(new THREE.TorusGeometry(.42, .011, 10, 96), M.gold); ring.position.set(0, -.74, .034); G.dial.add(ring); variantMeshes.index.push(ring);
  }
  /* 05 case, lugs, crown */
  const crown = new THREE.Group();
  {
    G.case.add(new THREE.Mesh(lathe([[1.74, -.44], [1.97, -.44], [2.05, -.36], [2.05, .22], [1.99, .30], [1.74, .30], [1.74, -.44]]), M.steel));
    const s = new THREE.Shape(); s.moveTo(1.3, .28); s.lineTo(1.8, .265); s.quadraticCurveTo(2.36, .2, 2.5, -.2); s.lineTo(2.52, -.38); s.lineTo(2.4, -.44); s.lineTo(1.3, -.44); s.closePath();
    const lg = new THREE.ExtrudeGeometry(s, { depth: .24, bevelEnabled: true, bevelSize: .035, bevelThickness: .035, bevelSegments: 4, curveSegments: 24 });
    lg.applyMatrix4(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 0, 0)));
    for (const sx of [1.12, -1.12 - .24]) for (const rot of [0, Math.PI]) { const m = new THREE.Mesh(lg, M.lug); const p = new THREE.Group(); m.position.x = sx; p.rotation.z = rot; p.add(m); G.case.add(p); }
    for (const sy of [1, -1]) { const bar = new THREE.Mesh(new THREE.CylinderGeometry(.045, .045, 2.2, 16), M.polish); bar.rotation.z = Math.PI / 2; bar.position.set(0, 2.32 * sy, -.14); G.case.add(bar); }
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(.13, .13, .16, 32), M.polish); stem.rotation.z = Math.PI / 2; stem.position.x = 2.1;
    const kn = new THREE.ExtrudeGeometry(gearShape(30, .31, .285, 0), { depth: .26, bevelEnabled: true, bevelSize: .025, bevelThickness: .03, bevelSegments: 2 });
    kn.rotateY(Math.PI / 2);
    const knob = new THREE.Mesh(kn, M.polish); knob.position.x = 2.2;
    crown.add(stem, knob); G.case.add(crown);
  }
  /* strap: a closed loop, as if resting on a display cushion */
  const tLeather = texFrom(cv(256, 512), { repeat: [1, 5] });
  const tLeatherBump = texFrom(leatherBump(), { srgb: false, repeat: [2, 12] });
  const strapMat = new THREE.MeshStandardMaterial({ map: tLeather, bumpMap: tLeatherBump, bumpScale: .9, roughness: .62, metalness: 0, envMapIntensity: 1.5 });
  const strapG = new THREE.Group();
  {
    const half = (sgn) => {
      const cur = new THREE.CubicBezierCurve(new THREE.Vector2(2.3, -.14), new THREE.Vector2(3.5, -.5), new THREE.Vector2(3.0, -3.5), new THREE.Vector2(0, -3.55));
      const N = 56, Mx = 8, th = .15, grids = [];
      const grid = (fn) => { // fn(i,j) -> [x,y,z,u,v]
        const pos = [], uv = [], idx = [];
        for (let i = 0; i <= N; i++) for (let j = 0; j <= Mx; j++) { const q = fn(i / N, j / Mx); pos.push(q[0], q[1] * sgn, q[2]); uv.push(q[3], q[4]); }
        for (let i = 0; i < N; i++) for (let j = 0; j < Mx; j++) { const a = i * (Mx + 1) + j, b = a + 1, c = a + Mx + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
      };
      const frame = (t) => { const p = cur.getPoint(t), tg = cur.getTangent(t); return { p, n: new THREE.Vector2(tg.y, -tg.x) }; };
      const width = t => 2.06 - .34 * clamp(t / .45);
      const pad = (u, t) => .05 * Math.pow(1 - Math.pow(Math.abs(u * 2 - 1), 3), .6) * (1 - .4 * clamp(t * 2));
      grids.push(grid((t, u) => { const f = frame(t), o = th / 2 + pad(u, t), w = width(t); return [(u - .5) * w, f.p.x + f.n.x * o, f.p.y + f.n.y * o, u, t]; }));
      grids.push(grid((t, u) => { const f = frame(t), o = -th / 2, w = width(t); return [(u - .5) * w, f.p.x + f.n.x * o, f.p.y + f.n.y * o, u, t]; }));
      for (const side of [0, 1]) grids.push(grid((t, u) => { const f = frame(t), o = (u - .5) * th, w = width(t); return [(side - .5) * w, f.p.x + f.n.x * o, f.p.y + f.n.y * o, side ? .98 : .02, t]; }));
      const m = new THREE.Mesh(merge(grids), strapMat); return m;
    };
    strapMat.side = THREE.DoubleSide;
    strapG.add(half(1), half(-1));
    root.add(strapG);
  }
  /* 06 main plate + going train (simplified, static) */
  {
    const tPer = texFrom(perlageCanvas(), { repeat: [2.4, 2.4] });
    const plateMat = new THREE.MeshStandardMaterial({ color: 0xf0f2f2, map: tPer, metalness: 1, roughness: .36 });
    const pg = new THREE.CylinderGeometry(1.66, 1.66, .12, 128, 1, true); pg.rotateX(Math.PI / 2);
    const side = new THREE.Mesh(pg, M.steel); side.position.z = -.08; G.plate.add(side);
    const top = new THREE.Mesh(new THREE.CircleGeometry(1.66, 128), plateMat); top.position.z = -.02; G.plate.add(top);
    const bot = new THREE.Mesh(new THREE.CircleGeometry(1.66, 128), plateMat); bot.rotation.y = Math.PI; bot.position.z = -.14; G.plate.add(bot);
    const train = new THREE.Group(); train.rotation.y = Math.PI; train.position.z = -.14; G.plate.add(train);
    const wheel = (x, y, r, n, z, mat = M.brass) => {
      const g = new THREE.ExtrudeGeometry(gearShape(n, r, r * .9), { depth: .03, bevelEnabled: false, curveSegments: 10 });
      const m = new THREE.Mesh(g, mat); m.position.set(x, y, z); m.rotation.z = x * 3 + y; train.add(m);
      const ax = new THREE.Mesh(new THREE.CylinderGeometry(r * .12, r * .12, .12, 16), M.polish); ax.rotation.x = Math.PI / 2; ax.position.set(x, y, z + .03); train.add(ax);
    };
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(.74, .74, .1, 64), M.brass); barrel.rotation.x = Math.PI / 2; barrel.position.set(.3, .78, .06); train.add(barrel);
    wheel(.3, .78, .8, 72, .0);
    wheel(0, 0, .52, 56, .045);
    wheel(-.62, -.5, .4, 48, .02);
    wheel(-.1, -.98, .32, 40, .05);
    wheel(.34, -.5, .2, 15, .02, M.polish);
    /* balance */
    const bal = new THREE.Group(); bal.position.set(.82, -.78, .06);
    bal.add(new THREE.Mesh(new THREE.TorusGeometry(.42, .04, 12, 72), M.brass));
    for (const a of [0, Math.PI / 2]) { const sp = new THREE.Mesh(new THREE.BoxGeometry(.8, .05, .03), M.brass); sp.rotation.z = a + .5; bal.add(sp); }
    const pts = []; for (let i = 0; i <= 260; i++) { const t = i / 260, a = t * TAU * 5, r = .06 + t * .2; pts.push(new THREE.Vector3(Math.cos(a) * r, Math.sin(a) * r, .035)); }
    bal.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 400, .004, 5), M.blued));
    train.add(bal);
  }
  /* 07 bridges */
  {
    const tStr = texFrom(stripesCanvas(), { repeat: [.55, .55] }); tStr.rotation = .5;
    const bridgeMat = new THREE.MeshStandardMaterial({ color: 0xe3e7e7, map: tStr, metalness: 1, roughness: .26 });
    const edgeMat = M.polish;
    const grp = new THREE.Group(); grp.rotation.y = Math.PI; grp.position.z = -.26; G.bridges.add(grp);
    const R = 1.6, P = (deg, r = R) => [Math.cos(deg * DEG) * r, Math.sin(deg * DEG) * r];
    const ext = (shape) => { const g = new THREE.ExtrudeGeometry(shape, { depth: .08, bevelEnabled: true, bevelSize: .014, bevelThickness: .014, bevelSegments: 2, curveSegments: 28 }); const m = new THREE.Mesh(g, [bridgeMat, edgeMat]); grp.add(m); return m; };
    { const s = new THREE.Shape(); const a = P(8), b = P(172); s.moveTo(a[0], a[1]); s.absarc(0, 0, R, 8 * DEG, 172 * DEG, false); s.bezierCurveTo(-1.0, .05, -.45, -.5, .22, -.12); s.bezierCurveTo(.6, .1, 1.1, -.1, a[0], a[1]); ext(s); }
    { const s = new THREE.Shape(); const a = P(186); s.moveTo(a[0], a[1]); s.absarc(0, 0, R, 186 * DEG, 268 * DEG, false); s.bezierCurveTo(.1, -1.1, -.05, -.55, -.5, -.36); s.bezierCurveTo(-.9, -.2, -1.2, -.3, a[0], a[1]); ext(s); }
    { const cx = .82, cy = -.78, s = new THREE.Shape(); const a = P(-10), b = P(-34); s.moveTo(a[0], a[1]); s.lineTo(cx + .1, cy + .25); s.absarc(cx, cy, .27, 68 * DEG, 250 * DEG, false); s.lineTo(b[0], b[1]); s.absarc(0, 0, R, -34 * DEG, -10 * DEG, false); ext(s); }
    const cyl = (r, h, mat) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 28), mat); m.rotation.x = Math.PI / 2; return m; };
    const jewel = (x, y, r = .055) => { const c = cyl(r * 1.7, .012, M.gold); c.position.set(x, y, .097); const j = cyl(r, .02, M.ruby); j.position.set(x, y, .1); grp.add(c, j); };
    const screw = (x, y, rot = 0) => { const s = cyl(.062, .03, M.screw); s.position.set(x, y, .105); const sl = new THREE.Mesh(new THREE.BoxGeometry(.11, .014, .004), M.slot); sl.position.set(x, y, .1215); sl.rotation.z = rot; grp.add(s, sl); };
    jewel(0, 0, .07); jewel(-.62, -.5); jewel(-.1, -.98); jewel(.34, -.5, .045); jewel(.82, -.78, .06);
    screw(-1.3, .42, .4); screw(1.32, .5, 1.2); screw(-.55, 1.32, 2.1); screw(-1.25, -.62, .9); screw(-.45, -1.36, 1.7); screw(1.32, -.62, .2);
    /* winding wheels, visible on top of the barrel bridge */
    const top = (x, y, r, n) => { const g = new THREE.ExtrudeGeometry(gearShape(n, r, r * .9, 0), { depth: .035, bevelEnabled: false }); const m = new THREE.Mesh(g, M.polish); m.position.set(x, y, .095); grp.add(m); const s = cyl(r * .3, .02, M.screw); s.position.set(x, y, .14); grp.add(s); };
    top(.3, .78, .56, 60); top(1.02, .28, .3, 32);
  }
  /* 08 case back with window */
  {
    const backCanvas = cv(1024, 1024); const tBack = texFrom(backCanvas);
    const m = new THREE.Mesh(new THREE.RingGeometry(1.36, 1.97, 128, 1), new THREE.MeshStandardMaterial({ map: tBack, metalness: 1, roughness: .3 }));
    m.rotation.y = Math.PI; m.position.z = -.54; G.back.add(m);
    G.back.userData.redraw = () => { drawBack(backCanvas); tBack.needsUpdate = true; };
    G.back.add(new THREE.Mesh(lathe([[1.36, -.54], [1.36, -.44], [1.97, -.44], [1.97, -.54]]), M.steel));
    const win = new THREE.Mesh(new THREE.CircleGeometry(1.36, 96), M.glass); win.rotation.y = Math.PI; win.position.z = -.5; win.renderOrder = 5; G.back.add(win);
  }
  /* axis line for the exploded view */
  const axisMat = new THREE.LineDashedMaterial({ color: 0xcaa875, dashSize: .09, gapSize: .07, transparent: true, opacity: 0, depthWrite: false });
  const axis = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, -5.5), new THREE.Vector3(0, 0, 5.6)]), axisMat);
  axis.computeLineDistances(); root.add(axis);

  /* label anchors: top, bottom and side of every group */
  const RAD = { crystal: 1.75, bezel: 2.0, hands: 1.5, dial: 1.72, case: 2.05, plate: 1.66, bridges: 1.6, back: 1.97 };
  const ZC = { crystal: .5, bezel: .4, hands: .12, dial: .03, case: -.07, plate: -.08, bridges: -.3, back: -.5 };
  PARTS.forEach((n, i) => {
    const mk = (x, y) => { const o = new THREE.Object3D(); o.position.set(x, y, ZC[n]); G[n].add(o); return o; };
    anchors[n] = { top: mk(0, RAD[n]), bottom: mk(0, -RAD[n]), side: mk(RAD[n], 0), center: mk(0, 0) };
  });

  /* ---------- state ---------- */
  const st = { dial, strap, explode: 0, gap: 1.3, active: -1, lift: PARTS.map(() => 0) };
  function applyDial(name) {
    const d = DIALS[name]; if (!d) return; st.dial = name;
    drawDial(dialCanvas, d); tDial.needsUpdate = true;
    dialMat.roughness = d.rough; dialMat.metalness = d.sun ? .35 : .0;
    const hm = handMat();
    variantMeshes.hands.forEach(m => m.material = hm[d.hands]);
    variantMeshes.index.forEach(m => m.material = hm[d.index]);
  }
  function applyStrap(name) { const s = STRAPS[name]; if (!s) return; st.strap = name; drawLeather(tLeather.image, s); tLeather.needsUpdate = true; }
  applyDial(dial); applyStrap(strap); G.back.userData.redraw();
  function redrawText() { applyDial(st.dial); G.back.userData.redraw(); }

  function setTime(h, m, s) {
    minHand.rotation.z = -(m + s / 60) / 60 * TAU;
    hourHand.rotation.z = -((h % 12) + m / 60) / 12 * TAU;
    secHand.rotation.z = -s / 60 * TAU;
  }
  setTime(10, 8, 37);

  let W = 1, H = 1;
  function resize(w, h) { W = w; H = h; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
  const basePPU = () => H / (2 * Math.tan(FOV * DEG / 2) * DIST);

  /* f: { x, y (screen px of watch centre), ppu (px per unit), rx, ry, rz, explode 0..1, gap, active, dt } */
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
      G[n].position.z = (slot - SLOT_MID) * gap * le + SLOT_MID * gap * (ease(e) - le) * 0;
      G[n].position.y = st.lift[i] * (f.liftY ?? .2);
      G[n].position.x = st.lift[i] * (f.liftX ?? 0);
    });
    root.position.z = 0;
    crown.position.x = ease(clamp(e * 1.4 - .3)) * .55;
    const so = 1 - clamp(e / .3);
    strapG.visible = so > .01; strapMat.transparent = so < 1; strapMat.opacity = so; strapG.position.z = -e * 1.2 + G.case.position.z;
    axisMat.opacity = clamp((e - .5) * 2) * .55; axis.visible = axisMat.opacity > .01;
    axis.scale.z = gap / 1.3;
    renderer.render(scene, camera);
  }
  const v = new THREE.Vector3();
  function project(part, where = 'top') {
    anchors[part][where].getWorldPosition(v); v.project(camera);
    return { x: (v.x * .5 + .5) * W, y: (-v.y * .5 + .5) * H };
  }
  /* off-screen still for collection cards / fallbacks */
  function snapshot(w, h, f) {
    const pw = W, ph = H, pr = renderer.getPixelRatio();
    renderer.setPixelRatio(1); resize(w, h);
    frame({ x: w / 2, y: h / 2, ppu: 100, rx: 0, ry: 0, explode: 0, active: -1, ...f });
    const url = canvas.toDataURL('image/png');
    renderer.setPixelRatio(pr); resize(pw, ph);
    return url;
  }
  return { renderer, resize, frame, project, setTime, applyDial, applyStrap, redrawText, snapshot, state: st, dispose() { renderer.dispose(); } };
}
