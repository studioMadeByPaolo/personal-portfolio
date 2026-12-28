/* Materia — the plated dish.
   The meshes are modelled offline (docs/lab/sculta/materia-fine-dining/) and shipped as small GLB files:
   one for the plate, one per season. This file lays the prototypes out on the plate, lights them and
   runs the exploded view. Nothing is generated per pixel at runtime. */
import * as THREE from './vendor/three.materia.min.js?v=2';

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

/* ---------- models ----------
   The GLBs use KHR_mesh_quantization and nothing else (no textures, no compression that needs a decoder),
   so this reader is all the page needs: name -> BufferGeometry. */
const ARRAY = { 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5126: Float32Array };
const UNIT = { 5120: 127, 5121: 255, 5122: 32767, 5123: 65535 };
const WIDTH = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };

function parseModels(buf) {
  const head = new DataView(buf);
  if (head.getUint32(0, true) !== 0x46546c67) throw new Error('not a GLB');
  const jsonLen = head.getUint32(12, true);
  const json = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 20, jsonLen)));
  const bin = 20 + jsonLen + 8;
  const read = (index, keep = 0) => {
    const a = json.accessors[index], view = json.bufferViews[a.bufferView], n = WIDTH[a.type], T = ARRAY[a.componentType];
    const stride = (view.byteStride || n * T.BYTES_PER_ELEMENT) / T.BYTES_PER_ELEMENT;
    const src = new T(buf.slice(bin + view.byteOffset, bin + view.byteOffset + view.byteLength));
    const width = keep || n, out = new T(a.count * width);
    for (let i = 0; i < a.count; i++) for (let k = 0; k < width; k++) out[i * width + k] = src[i * stride + k];
    return { array: out, width, normalized: !!a.normalized, unit: UNIT[a.componentType] };
  };
  const models = new Map();
  for (const node of json.nodes) {
    const prim = json.meshes[node.mesh].primitives[0], at = prim.attributes;
    const q = read(at.POSITION), s = node.scale || [1, 1, 1], t = node.translation || [0, 0, 0];
    const pos = new Float32Array(q.array.length);
    for (let i = 0; i < pos.length; i++) pos[i] = (q.array[i] / (q.normalized ? q.unit : 1)) * s[i % 3] + t[i % 3];
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const nor = read(at.NORMAL);
    geo.setAttribute('normal', new THREE.BufferAttribute(nor.array, 3, nor.normalized));
    if (at.COLOR_0 != null) { const c = read(at.COLOR_0, 3); geo.setAttribute('color', new THREE.BufferAttribute(c.array, 3, c.normalized)); }
    geo.setIndex(new THREE.BufferAttribute(read(prim.indices).array, 1));
    const uv = new Float32Array((pos.length / 3) * 2);   // planar, sheared by height so vertical sides get a streak rather than a smear
    for (let i = 0, j = 0; i < pos.length; i += 3, j += 2) { uv[j] = pos[i] + pos[i + 1] * 0.37; uv[j + 1] = pos[i + 2] + pos[i + 1] * 0.23; }
    geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    models.set(node.name, geo);
  }
  return models;
}

/* ---------- materials ----------
   One shader program draws everything: MeshStandardMaterial with vertex colours (baked into the models), a
   colour map and a bump map. The entries below only tune the surface. `grain` is how many times the shared
   noise repeats per model unit, `mottle` how strongly it darkens the colour, `bump` how deep it reads. */
const SURFACES = {
  sauce: { roughness: 0.13, grain: 1.6, mottle: 0.2, bump: 0.03 },
  seared: { roughness: 0.46, grain: 9, mottle: 0.5, bump: 1.6 },
  roast: { roughness: 0.4, grain: 7, mottle: 0.28, bump: 1.1 },
  pearl: { color: '#2a3410', roughness: 0.07, grain: 1, mottle: 0, bump: 0 },
  oil: { color: '#8a931d', roughness: 0.07, grain: 1, mottle: 0, bump: 0 },
  pea: { roughness: 0.36, grain: 0.6, mottle: 0.2, bump: 0.3 },
  thread: { roughness: 0.4, grain: 30, mottle: 0.2, bump: 0.5 },
  leaf: { roughness: 0.46, grain: 40, mottle: 0.25, bump: 0.8 },
  fried: { roughness: 0.3, grain: 40, mottle: 0.35, bump: 1.2 },
  petal: { roughness: 0.55, grain: 40, mottle: 0.15, bump: 0.4 },
  ricotta: { roughness: 0.7, grain: 16, mottle: 0.08, bump: 2.2 },
  wafer: { roughness: 0.8, grain: 12, mottle: 0.3, bump: 2.4 },
  nut: { roughness: 0.6, grain: 0.9, mottle: 0.3, bump: 0.8 },
  crumb: { color: '#7a4a22', roughness: 0.9, grain: 1, mottle: 0.4, bump: 1 },
};

/* shared value noise: a few random tiles stretched over one another by the canvas (well under a millisecond),
   instead of per-pixel noise in script */
function noiseCanvas(seed, size, octaves) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d'), r = rng(seed);
  g.fillStyle = '#808080'; g.fillRect(0, 0, size, size);
  for (const [n, alpha] of octaves) {
    const t = document.createElement('canvas'); t.width = t.height = n;
    const tg = t.getContext('2d'), img = tg.createImageData(n, n);
    for (let i = 0; i < img.data.length; i += 4) { img.data[i] = img.data[i + 1] = img.data[i + 2] = r() * 255; img.data[i + 3] = 255; }
    tg.putImageData(img, 0, 0);
    g.globalAlpha = alpha; g.drawImage(t, 0, 0, size, size);
  }
  return c;
}
function texture(canvas, repeat, srgb) {
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping;
  t.repeat.setScalar(repeat);
  return t;
}
/* white where the noise is high, darker by `amount` where it is low */
function mottleCanvas(noise, amount) {
  const c = document.createElement('canvas'); c.width = c.height = noise.width;
  const g = c.getContext('2d');
  g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
  g.globalCompositeOperation = 'multiply'; g.globalAlpha = amount; g.drawImage(noise, 0, 0);
  return c;
}

/* stoneware glaze: base colour with iron specks, drawn with canvas primitives (a few ms) */
function glazeCanvas(base, speck, seed) {
  const S = 512, c = document.createElement('canvas'); c.width = c.height = S;
  const g = c.getContext('2d'), r = rng(seed);
  g.fillStyle = base; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 26; i++) { // slow clouds in the glaze
    const x = r() * S, y = r() * S, rad = 60 + r() * 120, gr = g.createRadialGradient(x, y, 0, x, y, rad);
    gr.addColorStop(0, i % 2 ? 'rgba(255,255,255,0.045)' : 'rgba(0,0,0,0.05)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  g.fillStyle = speck;
  for (let i = 0; i < 1500; i++) {
    g.globalAlpha = 0.25 + r() * 0.6;
    g.beginPath(); g.arc(r() * S, r() * S, 0.3 + r() * r() * 1.3, 0, 7); g.fill();
  }
  return c;
}

/* ---------- layout ----------
   A season is a plate glaze plus five parts, ordered from the base of the dish upward (the order of the
   ingredient list in the HTML). A part is a list of [model, material, placements]; every entry becomes one
   InstancedMesh. Placement fields: x y z, rx ry rz (applied Y, X, Z), s, sx sy sz. */
const M = new THREE.Matrix4(), E = new THREE.Euler(0, 0, 0, 'YXZ'), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S3 = new THREE.Vector3();
function matrix(p) {
  const s = p.s || 1;
  Q.setFromEuler(E.set(p.rx || 0, p.ry || 0, p.rz || 0));
  return new THREE.Matrix4().compose(V.set(p.x || 0, p.y || 0, p.z || 0), Q, S3.set(s * (p.sx || 1), s * (p.sy || 1), s * (p.sz || 1)));
}
const scatter = (count, seed, fn) => { const r = rng(seed), out = []; for (let i = 0; i < count; i++) out.push(fn(r, i)); return out; };
const clearOf = (spots, gap, wide = 1) => (p) => !spots.some(([x, z]) => Math.hypot((p.x - x) / wide, p.z - z) < gap);
/* wood sorrel: three folded leaflets around a centre */
const sorrel = (spots) => spots.flatMap((p) => [0, 1, 2].map((k) => matrix(p).multiply(M.makeRotationY((k * Math.PI * 2) / 3 + 0.3)).multiply(matrix({ rx: -0.1, z: -0.004 }))));

const SCALLOPS = [[-0.27, -0.03], [-0.03, 0.085], [0.205, -0.045]];
const QUENELLES = [[-0.2, -0.06], [0.06, 0.12], [0.24, -0.12]];
const FONDANTS = [[-0.23, 0], [0.02, 0.1], [0.23, -0.07]];

const SEASONS = {
  inverno: {
    plate: { base: '#262a27', speck: '#8d8c80', seed: 3, roughness: 0.5 },
    parts: [
      [['sauce', 'sauce', [{ x: -0.08, z: 0.05 }]],
        ['pearl', 'oil', scatter(11, 23, (r) => { const a = r() * 7, d = 0.05 + r() * 0.22, s = 0.007 + r() * 0.012; return { x: -0.08 + Math.cos(a) * d, z: 0.05 + Math.sin(a) * d, y: 0.0185, s, sy: 0.16 }; })],
        ['thread', 'thread', scatter(9, 5, (r) => { const a = r() * 7, d = Math.sqrt(r()) * 0.12; return { x: -0.2 + Math.cos(a) * d, z: 0.2 + Math.sin(a) * d, y: 0.02, ry: r() * 7, s: 0.8 + r() * 0.5 }; })]],
      [['scallop', 'seared', [{ x: -0.27, z: -0.03, s: 0.94, ry: 0 }, { x: -0.03, z: 0.085, s: 1.06, sy: 1.08, ry: 2.1 }, { x: 0.205, z: -0.045, s: 0.9, sy: 0.92, ry: 4.2 }].map((p) => ({ y: 0.006, ...p }))]],
      [['pearl', 'pearl', scatter(30, 41, (r, i) => {
        const t = i / 29, a = lerp(0.55, 2.5, t) + (r() - 0.5) * 0.16, d = 0.25 + (r() - 0.5) * 0.085, s = 0.017 + r() * 0.011;
        return { x: -0.08 + Math.cos(a) * d * 1.05, z: 0.02 + Math.sin(a) * d * 0.95, y: 0.02 - s * 0.2, s };
      }).concat([{ x: 0.36, z: 0.2, y: 0.014, s: 0.02 }, { x: 0.42, z: 0.1, y: 0.014, s: 0.015 }, { x: -0.45, z: -0.16, y: 0.014, s: 0.017 }])]],
      [['leaflet', 'leaf', sorrel([
        { x: -0.27, y: 0.096, z: -0.04, ry: 0.6, s: 1.05 }, { x: -0.04, y: 0.113, z: 0.09, ry: 2.6, s: 1.2 }, { x: 0.2, y: 0.092, z: -0.05, ry: 4.4, s: 0.95 },
        { x: 0.1, y: 0.022, z: 0.27, ry: 1.2, s: 0.9 }, { x: -0.36, y: 0.016, z: 0.2, ry: 3.6, s: 0.85 }, { x: 0.33, y: 0.016, z: 0.1, ry: 5.3, s: 0.8 }, { x: -0.1, y: 0.022, z: -0.2, ry: 2.0, s: 0.8 }])]],
      [['wafer', 'wafer', [{ x: 0.0, y: 0.1, z: -0.13, rx: 1.05, ry: 0.4, rz: 0.1, s: 0.98 }]]],
    ],
  },
  primavera: {
    plate: { base: '#e9e2d0', speck: '#6f6a58', seed: 8, roughness: 0.42 },
    parts: [
      [['sauce', 'sauce', [{ x: 0.02, z: 0.02 }]]],
      [['quenelle', 'ricotta', [{ x: -0.2, z: -0.06, ry: 0.5 }, { x: 0.06, z: 0.12, ry: -0.5, s: 1.08 }, { x: 0.24, z: -0.12, ry: 1.2, s: 0.9 }].map((p) => ({ y: 0.012, ...p }))]],
      [['pea', 'pea', scatter(26, 81, (r) => {
        const a = r() * Math.PI * 2, d = 0.1 + Math.sqrt(r()) * 0.27, s = 0.026 + r() * 0.008;
        return { x: 0.02 + Math.cos(a) * d, z: 0.02 + Math.sin(a) * d, y: 0.018 - s * 0.16, s, ry: r() * 7, rx: (r() - 0.5) * 0.6 };
      }).filter(clearOf(QUENELLES, 0.105, 1.5))]],
      [['mint', 'leaf', [
        { x: -0.2, y: 0.125, z: -0.05, ry: 0.9, rx: 0.1, s: 1.3 }, { x: 0.06, y: 0.137, z: 0.13, ry: 3.3, rx: 0.1, s: 1.4 }, { x: 0.24, y: 0.113, z: -0.11, ry: 5.0, rx: 0.1, s: 1.15 },
        { x: -0.06, y: 0.02, z: 0.3, ry: 2.2, s: 1.0 }, { x: 0.34, y: 0.02, z: 0.14, ry: 4.1, s: 0.9 }]],
        ['petal', 'petal', scatter(9, 91, (r) => { const a = r() * 7, d = 0.12 + r() * 0.3; return { x: 0.02 + Math.cos(a) * d, z: 0.02 + Math.sin(a) * d, y: 0.019, ry: r() * 7, rx: (r() - 0.5) * 0.4, s: 0.8 + r() * 0.5 }; }).filter(clearOf(QUENELLES, 0.1, 1.5))]],
      [['wafer', 'wafer', [{ x: -0.02, y: 0.12, z: -0.07, rx: 0.6, ry: -0.4, rz: -0.1, s: 0.92 }]]],
    ],
  },
  autunno: {
    plate: { base: '#40472f', speck: '#1c1f15', seed: 15, roughness: 0.36 },
    parts: [
      [['sauce', 'sauce', [{ x: -0.02, z: 0.04 }]]],
      [['fondant', 'roast', [{ x: -0.23, z: 0, s: 1.02, sy: 0.8, ry: 0 }, { x: 0.02, z: 0.1, s: 0.95, sy: 1.12, ry: 2.1 }, { x: 0.23, z: -0.07, s: 1.06, sy: 0.62, ry: 4.2 }].map((p) => ({ y: 0.006, ...p }))]],
      [['hazelnut', 'nut', scatter(13, 142, (r) => {
        const a = r() * Math.PI * 2, d = 0.2 + r() * 0.24, s = 0.03 + r() * 0.007;
        return { x: Math.cos(a) * d, z: 0.03 + Math.sin(a) * d, y: 0.019, s, ry: r() * 7, rx: (r() - 0.5) * 0.5, rz: (r() - 0.5) * 0.5 };
      }).filter(clearOf(FONDANTS, 0.14))],
        ['crumb', 'crumb', scatter(70, 143, (r) => {
          const a = lerp(3.4, 5.6, r()), d = 0.3 + (r() - 0.5) * 0.16, s = 0.004 + r() * 0.006;
          return { x: Math.cos(a) * d, z: 0.03 + Math.sin(a) * d, y: 0.018, s, sy: 0.7 + r() * 0.5, ry: r() * 6 };
        })]],
      [['sage', 'fried', [
        { x: -0.25, y: 0.1, z: -0.04, ry: 0.7, rx: 0.12 }, { x: 0.04, y: 0.138, z: 0.06, ry: 2.5, rx: 0.15, s: 1.1 },
        { x: 0.2, y: 0.079, z: -0.1, ry: 4.6, rx: 0.1, s: 0.9 }, { x: -0.12, y: 0.02, z: 0.26, ry: 1.6, s: 0.8 }]]],
      [['wafer', 'wafer', [{ x: 0.02, y: 0.15, z: -0.08, rx: 0.66, ry: 0.2, rz: 0.1 }]]],
    ],
  },
};

const FOOD_SCALE = 1.42;
const LIFTS = [0.26, 0.6, 1.08, 1.4, 1.64];    // exploded height of each part above the plate
const SPINS = [0.5, -0.35, 0.6, -0.5, 0.3];     // small counter-rotations while lifted
const MAX_PIXEL_RATIO = 1.5;
const IDLE_FRAME = 1000 / 31;                    // the slow idle turn is drawn at half rate

/* ---------- scene ---------- */
/* `loadModel(name)` resolves to the ArrayBuffer of models/<name>.glb; the page owns the downloads so that it can
   start them alongside three.js. */
export function createPlate({ canvas, labels = [], reducedMotion = false, onFirstFrame, bleed = () => 0, headroom = () => 0, loadModel }) {
  performance.mark('materia:start');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(24, 1, 0.5, 40);

  // studio environment: one large soft window behind-left, a low fill, a thin strip for glaze highlights
  {
    const env = new THREE.Scene();
    const cube = new THREE.BoxGeometry(1, 1, 1);
    const box = (w, h, d, x, y, z, c, i) => {
      const m = new THREE.Mesh(cube, new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i) }));
      m.scale.set(w, h, d); m.position.set(x, y, z); env.add(m);
    };
    box(60, 60, 60, 0, 0, 0, '#bdb6a6', 0.55);
    env.children[0].material.side = THREE.BackSide;
    box(16, 8, 0.2, -5, 13.5, -8, '#fff6e6', 8);
    box(0.2, 5, 9, 11, 4, 1, '#f1ead8', 2.2);
    box(0.2, 6, 5, -11, 3, 4, '#fff8ec', 3);
    box(30, 0.2, 30, 0, -3, 0, '#e9e2d2', 0.9);
    const pm = new THREE.PMREMGenerator(renderer);
    scene.environment = pm.fromScene(env, 0.035, 0.1, 100, { size: 128 }).texture;
    scene.environmentIntensity = 0.82;
    pm.dispose(); cube.dispose();
  }
  performance.mark('materia:lit');

  const key = new THREE.DirectionalLight('#fff1dc', 2.5);
  key.position.set(-2.6, 3.4, -1.7);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.radius = 3; key.shadow.bias = -0.0008; key.shadow.normalBias = 0.014;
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
    m.rotation.x = -Math.PI / 2; m.position.set(0.2, -0.02, 0.14); m.renderOrder = -1;
    scene.add(m);
  }

  const turn = new THREE.Group();
  scene.add(turn);

  const noise = noiseCanvas(7, 256, [[6, 0.5], [14, 0.5], [34, 0.45], [80, 0.4], [256, 0.3]]);
  const materials = {};
  const surface = (key, { color = '#fff', roughness, grain, mottle, bump }, map) => (materials[key] ||= new THREE.MeshStandardMaterial({
    vertexColors: true, color, roughness, bumpScale: bump,
    map: map || texture(mottleCanvas(noise, mottle), grain, true), bumpMap: texture(noise, grain, false),
  }));
  const files = {};
  const file = (name) => (files[name] ||= loadModel(name).then(parseModels));
  const built = {};
  let current = null, wanted = null;

  async function build(id) {
    const spec = SEASONS[id];
    const [common, models] = await Promise.all([file('plate'), file(id)]);
    performance.mark(`materia:models:${id}`);
    const root = new THREE.Group();
    const ps = spec.plate;
    // an InstancedMesh of one, so the plate shares the food's shader program
    const plate = new THREE.InstancedMesh(common.get('plate'), surface(`plate:${id}`, { roughness: ps.roughness, grain: 1.7, bump: 0.35 }, texture(glazeCanvas(ps.base, ps.speck, ps.seed), 0.9, true)), 1);
    plate.setMatrixAt(0, M.identity());
    plate.castShadow = plate.receiveShadow = true;
    root.add(plate);
    const food = new THREE.Group(); food.scale.setScalar(FOOD_SCALE);
    const parts = spec.parts.map((entries) => {
      const part = new THREE.Group();
      for (const [model, mat, places] of entries) {
        const mesh = new THREE.InstancedMesh(models.get(model), surface(mat, SURFACES[mat]), places.length);
        places.forEach((p, i) => mesh.setMatrixAt(i, p.isMatrix4 ? p : matrix(p)));
        mesh.castShadow = model !== 'sauce'; mesh.receiveShadow = true;
        mesh.frustumCulled = false;             // instances spread well beyond the prototype's bounds
        part.add(mesh);
      }
      food.add(part);
      return part;
    });
    root.add(food);
    // link the shaders off the main thread where the driver allows it, so the first frame does not stall;
    // the dish joins the scene only afterwards, hidden until setSeason shows it
    if (renderer.extensions.has('KHR_parallel_shader_compile')) await renderer.compileAsync(root, camera, scene);
    root.visible = false;
    turn.add(root);
    performance.mark(`materia:built:${id}`);
    return { root, parts };
  }

  /* state */
  const st = { explode: 0, target: 0, forced: null, scrollRot: 0, idle: 0, drag: 0, dragV: 0, active: -1, hero: 1, heroT: 1, paused: reducedMotion, visible: true, dirty: true };
  let W = 1, H = 1, raf = 0, last = 0, drawn = 0, first = true;

  /* resolves when the season is on screen; a newer call wins */
  async function setSeason(id) {
    if (!SEASONS[id]) return;
    wanted = id;
    const b = await (built[id] ||= build(id));
    if (wanted !== id) return;
    if (current) current.root.visible = false;
    current = b; b.root.visible = true; st.dirty = true;
  }

  function resize() {
    const r = canvas.getBoundingClientRect();
    const w = Math.max(1, Math.round(r.width)), h = Math.max(1, Math.round(r.height));
    if (w === W && h === H) return;
    W = w; H = h;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO));
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
    st.dirty = true;
  }

  const v = new THREE.Vector3();
  const LABEL_EDGE = 6, LABEL_LEADER = 42;       // px: gap kept from the stage edge; a label's leader line and its gap (css .lab::before)
  function frame(e) {
    const aspect = W / H, tan = Math.tan((camera.fov * Math.PI) / 360);
    const b = bleed() * st.hero * (1 - e);       // desktop hero: plate grows and slides off the right edge
    const elev = lerp(0.68, 0.33, e);
    const heroD = 1.17 / (tan * Math.min(aspect, 1));
    const stackV = (1.9 * Math.cos(0.33) + 2.1 * Math.sin(0.33)) / 2 * 1.13;
    const free = 1 - headroom() / H;             // share of the height the lifted stack may use
    const explD = Math.max(stackV / (tan * free), (W < 560 ? 1.34 : 1.78) / (tan * aspect));
    const d = lerp(heroD / (1 + b * 0.9), explD, e);
    const ty = lerp(0.03, 0.86 + (1 - free) * explD * tan / Math.cos(0.33), e), tx = -b * 0.62;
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
    // labels follow the lifted parts, alternating sides. One that would cross the stage edge is pulled in by up to
    // its leader's length; when a name needs more room than that, the whole set shows numbers only.
    const spots = labels.map((el, i) => {
      const side = i % 2 ? -1 : 1;
      v.set(side * (i ? 0.64 : 1.0), LIFTS[i] * smooth(clamp(e * 1.35 - i * 0.07)) + 0.05, 0).project(camera);
      const x = (v.x * 0.5 + 0.5) * W, y = (-v.y * 0.5 + 0.5) * H, w = el.offsetWidth + LABEL_EDGE;
      return { x, y, pull: side > 0 ? Math.min(0, W - x - w) : Math.max(0, w - x) };
    });
    const short = spots.some((s) => Math.abs(s.pull) > LABEL_LEADER);
    if (labels[0]) labels[0].parentElement.classList.toggle('is-short', short);
    labels.forEach((el, i) => {
      const { x, y, pull } = spots[i];
      el.style.transform = `translate(${(x + (short ? 0 : pull)).toFixed(1)}px, ${y.toFixed(1)}px)`;
      el.style.opacity = sstep(0.55, 0.95, e).toFixed(3);
      el.classList.toggle('is-active', st.active === i);
    });
    if (first) { first = false; performance.mark('materia:frame'); onFirstFrame && onFirstFrame(); }
  }

  function tick(t) {
    raf = requestAnimationFrame(tick);
    const dt = Math.min(0.05, (t - last) / 1000 || 0.016); last = t;
    const target = st.forced != null ? st.forced : st.target;
    const k = reducedMotion ? 1 : 1 - Math.exp(-dt * 4.2);
    const de = (target - st.explode) * k, dh = (st.heroT - st.hero) * k;
    let moving = st.dirty;                        // anything but the idle turn is drawn at full rate
    if (Math.abs(de) > 1e-4) { st.explode += de; moving = true; } else if (st.explode !== target) { st.explode = target; moving = true; }
    if (Math.abs(dh) > 1e-4) { st.hero += dh; moving = true; }
    if (Math.abs(st.dragV) > 1e-4 && !dragging) { st.drag += st.dragV; st.dragV *= 0.92; moving = true; }
    if (!st.paused) st.idle += dt * 0.045;
    if (moving || (!st.paused && t - drawn >= IDLE_FRAME)) { st.dirty = false; drawn = t; render(); }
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
