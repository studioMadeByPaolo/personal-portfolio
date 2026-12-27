// Forma Studio — Padiglione Corte. One scene, one lifetime, drawn only when something changes.
import * as THREE from '../vendor/three.module.min.js';
import { CATALOGUE, DEFAULTS, getCanvases, extras } from './textures.js';

const hex3 = (h) => { const n = parseInt(h, 16); return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]; };
const lerp = (a, b, t) => a + (b - a) * t;
const lerp3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const smooth = (t, a = 0, b = 1) => { const x = clamp01((t - a) / (b - a)); return x * x * (3 - 2 * x); };

/* ---------- light through the day ---------- */
const DAY = [
  { h: 6.5, sunCol: 'ffb98a', sunI: 1.6, hemiSky: 'c9d2e0', hemiGnd: 'c9b49c', hemiI: 1.65, top: 'a9bbd6', hor: 'f6d6bd', gnd: 'd9cfc0' },
  { h: 9, sunCol: 'fff0dc', sunI: 2.8, hemiSky: 'dfe8f2', hemiGnd: 'd8c8b0', hemiI: 1.5, top: 'b6cde6', hor: 'f3efe6', gnd: 'e2ddd1' },
  { h: 12.5, sunCol: 'fffaf0', sunI: 3.2, hemiSky: 'e6eef6', hemiGnd: 'dccfb8', hemiI: 1.15, top: 'b0cbe8', hor: 'f5f3ec', gnd: 'e6e2d7' },
  { h: 16, sunCol: 'ffe9cc', sunI: 3.0, hemiSky: 'e2e8f0', hemiGnd: 'd9cdb8', hemiI: 1.6, top: 'b5cae2', hor: 'f6ebdc', gnd: 'e4decf' },
  { h: 18.6, sunCol: 'ffad6b', sunI: 2.4, hemiSky: 'd0d0de', hemiGnd: 'd9b08e', hemiI: 1.25, top: '9fb0cf', hor: 'f7c7a0', gnd: 'dccbb8' },
  { h: 20.3, sunCol: '93a3cc', sunI: 0.25, hemiSky: '8794bb', hemiGnd: '6d6a78', hemiI: 0.8, top: '2b3654', hor: 'c58e7c', gnd: '6f6a6e' },
].map((k) => ({ ...k, sunCol: hex3(k.sunCol), hemiSky: hex3(k.hemiSky), hemiGnd: hex3(k.hemiGnd), top: hex3(k.top), hor: hex3(k.hor), gnd: hex3(k.gnd) }));

const PAPER = hex3('f8f7f1');
const STUDIO = {
  dir: new THREE.Vector3(-0.5, 0.82, 0.62).normalize(),
  sunCol: hex3('fffaf2'), sunI: 2.3, hemiSky: hex3('ffffff'), hemiGnd: hex3('ece8e0'), hemiI: 1.45,
  top: PAPER, hor: PAPER, gnd: PAPER, lamp: 0,
};

function dayParams(h) {
  h = Math.max(DAY[0].h, Math.min(DAY[DAY.length - 1].h, h));
  let i = 0;
  while (i < DAY.length - 2 && h > DAY[i + 1].h) i++;
  const a = DAY[i], b = DAY[i + 1], t = (h - a.h) / (b.h - a.h);
  const ang = Math.PI * (h - 6) / 14.5;
  const dir = new THREE.Vector3(Math.cos(ang), 0.7 * Math.sin(ang) + 0.05, 0.85 * Math.sin(ang) + 0.1).normalize();
  return {
    dir, sunCol: lerp3(a.sunCol, b.sunCol, t), sunI: lerp(a.sunI, b.sunI, t),
    hemiSky: lerp3(a.hemiSky, b.hemiSky, t), hemiGnd: lerp3(a.hemiGnd, b.hemiGnd, t), hemiI: lerp(a.hemiI, b.hemiI, t),
    top: lerp3(a.top, b.top, t), hor: lerp3(a.hor, b.hor, t), gnd: lerp3(a.gnd, b.gnd, t),
    lamp: smooth(h, 18.3, 20),
  };
}

export function webglAvailable() {
  try {
    const c = document.createElement('canvas');
    return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')));
  } catch (e) { return false; }
}

export function createScene({ canvas, labelLayer, reduced = false, lowPower = false, offset = true, onFirstFrame }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, lowPower ? 1.5 : 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.0;
  const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(12, 1, 0.3, 700);

  /* ---------- materials ---------- */
  const uClay = { value: 1 };
  const clayable = (m) => {
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uClay = uClay;
      sh.fragmentShader = 'uniform float uClay;\n' + sh.fragmentShader.replace(
        '#include <map_fragment>',
        '#include <map_fragment>\n diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.86,0.85,0.815), uClay);');
    };
    m.customProgramCacheKey = () => 'forma-clay';
    return m;
  };
  const tex = (cv, tile, srgb = true) => {
    const t = new THREE.CanvasTexture(cv);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(1 / tile[0], 1 / tile[1]);
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = maxAniso;
    return t;
  };
  const std = (o) => clayable(new THREE.MeshStandardMaterial({ roughness: 0.85, metalness: 0, ...o }));

  const matCache = new Map();
  function libMat(group, id) {
    const key = group + ':' + id;
    if (!matCache.has(key)) {
      const { color, bump, opt } = getCanvases(group, id);
      const m = std({ map: tex(color, opt.tile), roughness: opt.rough });
      if (bump) { m.bumpMap = tex(bump, opt.tile, false); m.bumpScale = 0.6; }
      matCache.set(key, m);
    }
    return matCache.get(key);
  }

  const M = {
    plaster: std({ map: tex(extras.plaster(), [3, 3]), roughness: 0.95 }),
    plinth: std({ map: tex(extras.plinth(), [3.2, 3.2]), roughness: 0.9 }),
    roof: std({ color: 0xe6e1d5, roughness: 0.9 }),
    steel: std({ color: 0x2b2c2a, roughness: 0.45, metalness: 0.35 }),
    charcoal: std({ color: 0x3a3b37, roughness: 0.6 }),
    dark: std({ color: 0x141413, roughness: 0.9 }),
    glass: clayable(new THREE.MeshStandardMaterial({ color: 0xc9d6d4, transparent: true, opacity: 0.13, roughness: 0.05, depthWrite: false })),
    boucle: std({ map: tex(extras.boucle(), [0.5, 0.5]), roughness: 1 }),
    rug: std({ map: tex(extras.rug(), [0.6, 0.6]), roughness: 1 }),
    leather: std({ color: 0x9c5b45, roughness: 0.7 }),
    ceramic: std({ color: 0xefe9dc, roughness: 0.5 }),
    terracotta: std({ color: 0xb06a4f, roughness: 0.8 }),
    water: std({ color: 0x5d6a66, roughness: 0.2, metalness: 0.1 }),
    leaves: std({ color: 0x858c70, roughness: 1, flatShading: true }),
    trunk: std({ color: 0x5e4c3d, roughness: 1 }),
    lamp: std({ color: 0xf3ead8, roughness: 0.6, emissive: 0xffc890, emissiveIntensity: 0 }),
    ember: std({ color: 0x1a1512, roughness: 1, emissive: 0xff7a2e, emissiveIntensity: 0 }),
    art: std({ map: (() => { const t = new THREE.CanvasTexture(extras.artwork()); t.colorSpace = THREE.SRGBColorSpace; return t; })(), roughness: 0.9 }),
  };
  const gw = extras.gardenWall();
  M.gardenWall = std({ map: tex(gw[0], [2.4, 1.2]), bumpMap: tex(gw[1], [2.4, 1.2], false), bumpScale: 0.6, roughness: 0.9 });
  const travertineBlock = libMat('floor', 'travertino');

  const current = { ...DEFAULTS };
  const targets = { floor: [], wall: [], joinery: [] }; // meshes that follow each selector

  /* ---------- geometry helpers ---------- */
  function mbox(w, h, d) { // box whose UVs are in metres, so textures keep their real scale
    const g = new THREE.BoxGeometry(w, h, d);
    const uv = g.attributes.uv;
    const s = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
    for (let f = 0; f < 6; f++) for (let i = 0; i < 4; i++) {
      const k = f * 4 + i;
      uv.setXY(k, uv.getX(k) * s[f][0], uv.getY(k) * s[f][1]);
    }
    return g;
  }
  const world = new THREE.Group();
  const roof = new THREE.Group();
  scene.add(world); world.add(roof);
  const edged = []; // [mesh, isRoof]

  function add(parent, geom, mat, x, y, z, o = {}) {
    const m = new THREE.Mesh(geom, mat);
    m.position.set(x, y, z);
    if (o.ry) m.rotation.y = o.ry;
    if (o.rz) m.rotation.z = o.rz;
    if (o.rx) m.rotation.x = o.rx;
    m.castShadow = o.cast !== false;
    m.receiveShadow = o.receive !== false;
    parent.add(m);
    if (o.edge !== false) edged.push(m);
    if (o.group) targets[o.group].push(m);
    return m;
  }
  const B = (parent, w, h, d, mat, x, y, z, o) => add(parent, mbox(w, h, d), mat, x, y, z, o);

  /* ---------- site ---------- */
  const GROUND = -0.45;
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(500, 500), new THREE.ShadowMaterial({ color: 0x252624, opacity: 0.26 }));
  ground.rotation.x = -Math.PI / 2; ground.position.y = GROUND; ground.receiveShadow = true;
  scene.add(ground);

  B(world, 17, 0.45, 10.4, M.plinth, 0.3, -0.225, 0.9);                       // plinth and terrace
  B(world, 3.2, 0.225, 0.55, M.plinth, 4, -0.3375, 6.375);                   // step down to the court
  B(world, 22, 2.6, 0.35, M.gardenWall, 0.3, GROUND + 1.3, 11.4);            // court wall
  B(world, 0.35, 2.6, 6.2, M.gardenWall, -10.525, GROUND + 1.3, 8.475);
  B(world, 9, 0.05, 2, M.water, -2, GROUND + 0.05, 8.4, { cast: false, edge: false }); // pool
  for (const [w, d, x, z] of [[9.3, 0.15, -2, 7.325], [9.3, 0.15, -2, 9.475], [0.15, 2, -6.575, 8.4], [0.15, 2, 2.575, 8.4]]) {
    B(world, w, 0.14, d, M.plinth, x, GROUND + 0.07, z, { edge: false });
  }
  B(world, 2.4, 0.42, 0.5, M.plinth, 5.2, GROUND + 0.21, 9.4);               // court bench

  function tree(x, z, s, seed) {
    let a = seed;
    const r = () => { a = (a * 16807) % 2147483647; return a / 2147483647; };
    const g = new THREE.Group();
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.06 * s, 0.11 * s, 2.6 * s, 7), M.trunk);
    trunk.position.y = 1.3 * s; trunk.rotation.z = 0.06; trunk.castShadow = true;
    g.add(trunk);
    for (let i = 0; i < 11; i++) {
      const rad = (0.55 + r() * 0.55) * s;
      const leaf = new THREE.Mesh(new THREE.IcosahedronGeometry(rad, 1), M.leaves);
      const ang = r() * 6.28, d = r() * 1.25 * s;
      leaf.position.set(Math.cos(ang) * d, (2.7 + r() * 1.5) * s, Math.sin(ang) * d);
      leaf.scale.y = 0.75;
      leaf.castShadow = true; leaf.receiveShadow = true;
      g.add(leaf);
    }
    g.position.set(x, GROUND, z);
    world.add(g);
  }
  tree(8.6, 13.6, 1.3, 19);
  tree(-3.5, 14.2, 1.2, 31);

  /* ---------- shell ---------- */
  B(world, 14, 0.04, 7, libMat('floor', current.floor), 0, 0.02, 0, { cast: false, group: 'floor' });
  B(world, 14, 2.45, 0.3, M.plaster, 0, 1.225, -3.35);                        // north wall, stops short of the roof
  B(world, 14, 0.55, 0.03, M.glass, 0, 2.725, -3.35, { cast: false, edge: false }); // clerestory ribbon
  for (let x = -7 + 0.04; x <= 7; x += 3.48) B(world, 0.08, 0.55, 0.12, M.steel, x, 2.725, -3.35, { edge: false });
  B(world, 0.3, 3, 7, M.plaster, -6.85, 1.5, 0);                              // west wall
  // south façade
  B(world, 14, 0.06, 0.1, M.steel, 0, 2.97, 3.45, { edge: false });
  B(world, 14, 0.03, 0.12, M.steel, 0, 0.055, 3.45, { edge: false, cast: false });
  for (const x of [-3.2, -1.2, 0.8, 2.8, 5.2]) B(world, 0.06, 2.9, 0.1, M.steel, x, 1.5, 3.45, { edge: false });
  for (const [a, b] of [[-7, -3.2], [-3.2, -1.2], [-1.2, 0.8], [0.8, 2.8], [5.2, 6.95]]) {
    B(world, b - a, 2.9, 0.02, M.glass, (a + b) / 2, 1.5, 3.45, { cast: false, edge: false });
  }
  B(world, 2.36, 2.86, 0.02, M.glass, 1.6, 1.5, 3.52, { cast: false, edge: false }); // sliding leaf, parked open
  for (const x of [0.42, 2.78]) B(world, 0.05, 2.86, 0.05, M.steel, x, 1.5, 3.52, { edge: false });
  // east façade
  B(world, 0.02, 2.9, 6.8, M.glass, 6.96, 1.5, 0, { cast: false, edge: false });
  B(world, 0.1, 0.06, 7, M.steel, 6.95, 2.97, 0, { edge: false });
  for (const z of [-1.15, 1.15]) B(world, 0.1, 2.9, 0.06, M.steel, 6.95, 1.5, z, { edge: false });
  for (const z of [-3.45, 3.45]) B(world, 0.1, 3, 0.1, M.steel, 6.95, 1.5, z);
  // oak brise-soleil in front of the kitchen
  {
    const n = 22, g = mbox(0.05, 2.94, 0.14);
    const slats = new THREE.InstancedMesh(g, libMat('joinery', current.joinery), n);
    const mtx = new THREE.Matrix4();
    for (let i = 0; i < n; i++) { mtx.makeTranslation(-6.9 + i * 0.172, 1.5, 3.56); slats.setMatrixAt(i, mtx); }
    slats.castShadow = true; slats.receiveShadow = true;
    world.add(slats); targets.joinery.push(slats);
    slats.userData.instances = n; edged.push(slats);
  }

  /* ---------- the fireplace wall (the object of the study) ---------- */
  B(world, 0.4, 3, 4.2, libMat('wall', current.wall), -2.6, 1.5, -1.25, { group: 'wall' });
  B(world, 0.03, 0.46, 1.7, M.dark, -2.39, 1.08, -1.5, { edge: false, cast: false });
  B(world, 0.02, 0.07, 1.4, M.ember, -2.372, 0.9, -1.5, { edge: false, cast: false });
  B(world, 0.5, 0.36, 4.2, M.charcoal, -2.15, 0.22, -1.25);                   // hearth bench

  /* ---------- joinery ---------- */
  const J = () => libMat('joinery', current.joinery);
  B(world, 3.9, 2.4, 0.6, J(), -4.75, 1.24, -2.9, { group: 'joinery' });      // tall cabinets
  B(world, 2.4, 0.86, 0.9, J(), -4.8, 0.47, 0.7, { group: 'joinery' });       // island
  B(world, 2.52, 0.04, 1.0, travertineBlock, -4.8, 0.92, 0.7);
  B(world, 5.6, 0.46, 0.45, J(), 2.9, 0.27, -2.97, { group: 'joinery' });     // console
  B(world, 1.0, 0.05, 2.4, J(), 5.75, 0.745, -0.7, { group: 'joinery' });     // dining table
  for (const z of [-1.6, 0.2]) B(world, 0.8, 0.72, 0.06, J(), 5.75, 0.4, z, { group: 'joinery', edge: false });
  for (const x of [5.0, 6.5]) {
    B(world, 0.34, 0.04, 2.0, J(), x, 0.47, -0.7, { group: 'joinery' });
    for (const z of [-1.5, 0.1]) B(world, 0.3, 0.42, 0.04, M.steel, x, 0.25, z, { edge: false });
  }
  for (const x of [-5.4, -4.2]) add(world, new THREE.CylinderGeometry(0.17, 0.17, 0.62, 20), M.charcoal, x, 0.35, 1.55, { edge: false });

  /* ---------- furnishings ---------- */
  B(world, 3.9, 0.02, 2.9, M.rug, 0.75, 0.05, -0.35, { cast: false });
  { // sofa, facing the fire
    const g = new THREE.Group(); g.position.set(2.15, 0.04, -0.35); world.add(g);
    B(g, 0.85, 0.1, 2.4, M.dark, 0, 0.05, 0, { edge: false });
    B(g, 0.98, 0.24, 2.6, M.boucle, 0, 0.22, 0);
    for (const z of [-0.62, 0.62]) B(g, 0.78, 0.16, 1.2, M.boucle, -0.08, 0.42, z, { edge: false });
    B(g, 0.24, 0.52, 2.6, M.boucle, 0.37, 0.6, 0);
    for (const z of [-1.2, 1.2]) B(g, 0.98, 0.3, 0.2, M.boucle, 0, 0.49, z, { edge: false });
    B(g, 0.14, 0.36, 0.5, M.leather, 0.2, 0.68, 0.75, { edge: false, rz: -0.25 });
  }
  B(world, 0.85, 0.28, 1.6, travertineBlock, 0.3, 0.2, -0.35);                // coffee table
  B(world, 0.3, 0.03, 0.42, M.charcoal, 0.25, 0.355, -0.75, { edge: false, ry: 0.2 });
  B(world, 0.26, 0.03, 0.36, M.ceramic, 0.26, 0.385, -0.74, { edge: false, ry: -0.1 });
  add(world, new THREE.CylinderGeometry(0.17, 0.11, 0.09, 24), M.terracotta, 0.35, 0.385, 0.1, { edge: false });
  { // lounge chair
    const g = new THREE.Group(); g.position.set(-0.7, 0.04, -2.2); g.rotation.y = -0.7; world.add(g);
    B(g, 0.72, 0.1, 0.72, M.leather, 0.02, 0.36, 0, { rz: 0.1 });
    B(g, 0.1, 0.62, 0.72, M.leather, -0.36, 0.66, 0, { rz: 0.28 });
    for (const z of [-0.37, 0.37]) {
      B(g, 0.82, 0.025, 0.025, M.steel, -0.02, 0.52, z, { edge: false, rz: 0.05 });
      B(g, 0.025, 0.52, 0.025, M.steel, 0.36, 0.26, z, { edge: false });
      B(g, 0.025, 0.52, 0.025, M.steel, -0.4, 0.26, z, { edge: false });
    }
  }
  add(world, new THREE.CylinderGeometry(0.2, 0.2, 0.46, 28), M.charcoal, 0.1, 0.27, -2.75, { edge: false });
  // floor lamp behind the sofa
  add(world, new THREE.CylinderGeometry(0.012, 0.012, 1.5, 8), M.steel, 3.05, 0.79, -2.05, { edge: false });
  add(world, new THREE.CylinderGeometry(0.14, 0.14, 0.02, 20), M.steel, 3.05, 0.05, -2.05, { edge: false });
  add(world, new THREE.CylinderGeometry(0.11, 0.17, 0.24, 24, 1, true), M.lamp, 3.05, 1.58, -2.05, { edge: false, cast: false });
  // objects
  const art = add(world, new THREE.PlaneGeometry(0.95, 1.27), M.art, 1.4, 1.13, -3.12, { edge: false, rx: -0.07 });
  art.castShadow = false;
  add(world, new THREE.CylinderGeometry(0.09, 0.13, 0.42, 20), M.terracotta, 3.6, 0.71, -2.95, { edge: false });
  add(world, new THREE.SphereGeometry(0.14, 20, 14), M.ceramic, 4.0, 0.63, -2.98, { edge: false });
  B(world, 0.34, 0.07, 0.26, M.charcoal, 4.9, 0.535, -2.95, { edge: false, ry: 0.1 });
  add(world, new THREE.CylinderGeometry(0.1, 0.07, 0.5, 20), M.ceramic, -2.12, 0.65, 0.35, { edge: false });
  add(world, new THREE.SphereGeometry(0.13, 20, 14), M.terracotta, -2.12, 0.53, -3.0, { edge: false });
  add(world, new THREE.CylinderGeometry(0.2, 0.14, 0.1, 24), M.ceramic, -4.4, 0.99, 0.75, { edge: false });

  // soft contact shadows: there is no GI, so furniture is grounded with painted blobs
  {
    const cv = document.createElement('canvas'); cv.width = cv.height = 128;
    const c2 = cv.getContext('2d');
    const gr = c2.createRadialGradient(64, 64, 8, 64, 64, 64);
    gr.addColorStop(0, 'rgba(20,18,14,0.3)'); gr.addColorStop(0.55, 'rgba(20,18,14,0.12)'); gr.addColorStop(1, 'rgba(20,18,14,0)');
    c2.fillStyle = gr; c2.fillRect(0, 0, 128, 128);
    const blobMat = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, depthWrite: false, toneMapped: false });
    const blob = (x, z, w, d, y = 0.062) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), blobMat);
      m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); m.renderOrder = 2; world.add(m);
    };
    blob(2.15, -0.35, 1.9, 3.5); blob(0.3, -0.35, 1.5, 2.3); blob(-0.7, -2.2, 1.4, 1.4); blob(0.1, -2.75, 0.8, 0.8);
    blob(5.75, -0.7, 2.6, 3.4, 0.045); blob(-4.8, 0.7, 3.2, 1.8, 0.045); blob(2.9, -2.8, 6.4, 1.1, 0.045);
    blob(-2.05, -1.25, 1.2, 4.8, 0.045); blob(-4.75, -2.7, 4.6, 1.3, 0.045);
  }

  /* ---------- roof (lifts off in the axonometric) ---------- */
  B(roof, 16.6, 0.3, 9.4, M.roof, 0.2, 3.17, 0.6);
  B(roof, 16.4, 0.02, 9.2, J(), 0.2, 3.008, 0.6, { group: 'joinery', edge: false, cast: false });
  B(roof, 0.07, 0.06, 1.8, M.steel, 5.75, 1.72, -0.7, { edge: false });        // linear pendant
  B(roof, 0.05, 0.012, 1.74, M.lamp, 5.75, 1.686, -0.7, { edge: false, cast: false });
  for (const z of [-1.4, 0]) add(roof, new THREE.CylinderGeometry(0.004, 0.004, 1.26, 5), M.steel, 5.75, 2.37, z, { edge: false, cast: false });

  /* ---------- lights ---------- */
  const sun = new THREE.DirectionalLight(0xffffff, 3);
  sun.castShadow = true;
  const sm = lowPower ? 2048 : 4096;
  sun.shadow.mapSize.set(sm, sm);
  Object.assign(sun.shadow.camera, { left: -22, right: 22, top: 22, bottom: -22, near: 1, far: 140 });
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03; sun.shadow.radius = 2.5;
  sun.target.position.set(0, 0, 3);
  scene.add(sun, sun.target);
  const hemi = new THREE.HemisphereLight(0xffffff, 0xe0d8c8, 1);
  scene.add(hemi);
  const pendantLight = new THREE.PointLight(0xffd7ab, 0, 9, 1.6); pendantLight.position.set(5.75, 1.55, -0.7);
  const floorLampLight = new THREE.PointLight(0xffd7ab, 0, 8, 1.6); floorLampLight.position.set(3.05, 1.5, -2.05);
  const fireLight = new THREE.PointLight(0xff9d5c, 0, 5, 1.8); fireLight.position.set(-1.9, 0.9, -1.5);
  roof.add(pendantLight); world.add(floorLampLight, fireLight);

  /* ---------- sky dome (also the "paper" behind the axonometric) ---------- */
  const skyU = { top: { value: new THREE.Vector3() }, hor: { value: new THREE.Vector3() }, gnd: { value: new THREE.Vector3() } };
  const sky = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, uniforms: skyU,
    vertexShader: 'varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: 'uniform vec3 top; uniform vec3 hor; uniform vec3 gnd; varying vec3 vDir; void main(){ float y = normalize(vDir).y; vec3 c = mix(gnd, hor, smoothstep(-0.12, 0.0, y)); c = mix(c, top, pow(clamp(y,0.0,1.0), 0.55)); gl_FragColor = vec4(c,1.0); }',
  }));
  sky.renderOrder = -10; sky.frustumCulled = false;
  scene.add(sky);

  /* ---------- drawing lines ---------- */
  world.updateMatrixWorld(true);
  function collectEdges(list) {
    const segs = [];
    const v = new THREE.Vector3(), inst = new THREE.Matrix4(), full = new THREE.Matrix4();
    for (const m of list) {
      const eg = new THREE.EdgesGeometry(m.geometry, 25);
      const p = eg.attributes.position;
      const n = m.userData.instances || 1;
      for (let k = 0; k < n; k++) {
        full.copy(m.matrixWorld);
        if (m.isInstancedMesh) { m.getMatrixAt(k, inst); full.multiply(inst); }
        for (let i = 0; i < p.count; i += 2) {
          const a = v.fromBufferAttribute(p, i).applyMatrix4(full).toArray();
          const b = v.fromBufferAttribute(p, i + 1).applyMatrix4(full).toArray();
          segs.push([a, b]);
        }
      }
      eg.dispose();
    }
    segs.sort((s, t) => Math.min(s[0][0], s[1][0]) - Math.min(t[0][0], t[1][0]));
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(segs.flat(2), 3));
    return g;
  }
  const lineMat = new THREE.LineBasicMaterial({ color: 0x252624, transparent: true, opacity: 0.6, depthWrite: false });
  const roofMeshes = edged.filter((m) => m.parent === roof);
  const bodyLines = new THREE.LineSegments(collectEdges(edged.filter((m) => m.parent !== roof)), lineMat);
  const roofLines = new THREE.LineSegments(collectEdges(roofMeshes), lineMat);
  world.add(bodyLines); roof.add(roofLines);
  // dashed guides between walls and the lifted roof
  const guideMat = new THREE.LineDashedMaterial({ color: 0xa55e45, dashSize: 0.14, gapSize: 0.12, transparent: true, opacity: 0.9, depthWrite: false });
  const guideGeo = new THREE.BufferGeometry();
  const guidePts = [[-7, 3.5], [7, 3.5], [7, -3.5], [-7, -3.5]];
  const guides = new THREE.LineSegments(guideGeo, guideMat);
  world.add(guides);
  function updateGuides(lift) {
    const arr = [];
    for (const [x, z] of guidePts) arr.push(x, 3, z, x, 3 + lift, z);
    guideGeo.setAttribute('position', new THREE.Float32BufferAttribute(arr, 3));
    guides.computeLineDistances();
    guides.visible = lift > 0.03;
  }

  /* ---------- blueprint overlay ---------- */
  const bp = new THREE.Group(); bp.visible = false; world.add(bp);
  const bpMat = new THREE.LineBasicMaterial({ color: 0xa55e45, transparent: true, opacity: 0.95, depthTest: false, depthWrite: false });
  const bpGridMat = new THREE.LineBasicMaterial({ color: 0xa55e45, transparent: true, opacity: 0.3, depthWrite: false });
  const labels = [];
  function label(text, x, y, z, cls = '') {
    if (!labelLayer) return;
    const el = document.createElement('span');
    el.className = 'bp-label ' + cls; el.textContent = text;
    labelLayer.appendChild(el);
    labels.push({ el, p: new THREE.Vector3(x, y, z) });
  }
  let bpLines, bpGrid;
  {
    const P = [], G = [];
    const seg = (a, b, arr = P) => arr.push(...a, ...b);
    const gy = GROUND + 0.012;
    // 2 m planning grid on the ground
    for (let x = -12; x <= 12; x += 2) seg([x, gy, -7], [x, gy, 13], G);
    for (let z = -7; z <= 13; z += 2) seg([-12, gy, z], [12, gy, z], G);
    // length 14.00
    const dz = 6.9;
    seg([-7, gy, dz], [7, gy, dz]);
    for (const x of [-7, 7]) { seg([x, gy, dz - 0.35], [x, gy, dz + 0.35]); seg([x - 0.18, gy, dz + 0.18], [x + 0.18, gy, dz - 0.18]); seg([x, gy, 6.2], [x, gy, dz - 0.35], G); }
    label('14,00', 0, gy, dz, 'dim');
    // width 7.00
    const dx = 9.6;
    seg([dx, gy, -3.5], [dx, gy, 3.5]);
    for (const z of [-3.5, 3.5]) { seg([dx - 0.35, gy, z], [dx + 0.35, gy, z]); seg([dx - 0.18, gy, z + 0.18], [dx + 0.18, gy, z - 0.18]); }
    label('7,00', dx, gy, 0, 'dim');
    // clear height 3.00
    const hx = 7.9, hz = 3.5;
    seg([hx, 0, hz], [hx, 3, hz]);
    for (const y of [0, 3]) { seg([hx - 0.3, y, hz], [hx + 0.3, y, hz]); seg([7.1, y, hz], [hx - 0.3, y, hz]); }
    label('h 3,00', hx, 1.5, hz, 'dim');
    // roof overhang 1.80
    seg([-7.6, 3.02, 3.5], [-7.6, 3.02, 5.3]);
    for (const z of [3.5, 5.3]) seg([-7.85, 3.02, z], [-7.35, 3.02, z]);
    label('1,80', -7.6, 3.02, 4.4, 'dim');
    // structural axes
    for (const [x, n] of [[-7, 'A'], [-2.6, 'B'], [7, 'C']]) { seg([x, gy, -6.2], [x, gy, 6.2], G); label(n, x, gy, -6.6, 'axis'); }
    for (const [z, n] of [[-3.5, '1'], [3.5, '2']]) { seg([-11, gy, z], [9, gy, z], G); label(n, -11.5, gy, z, 'axis'); }
    // scale bar 0-1-2-5 m
    const sz = 10.2, sx = -7;
    seg([sx, gy, sz], [sx + 5, gy, sz]); seg([sx, gy, sz + 0.16], [sx + 5, gy, sz + 0.16]);
    for (const t of [0, 1, 2, 5]) { seg([sx + t, gy, sz - 0.2], [sx + t, gy, sz + 0.36]); label(t === 5 ? '5 m' : String(t), sx + t, gy, sz + 0.75, 'scale'); }
    seg([sx + 0.5, gy, sz], [sx + 0.5, gy, sz + 0.16]); seg([sx + 1.5, gy, sz], [sx + 1.5, gy, sz + 0.16]);
    // north arrow
    const nx = 10.6, nz = -5.6;
    for (let i = 0; i < 24; i++) { const a = i / 24 * 6.2832, b = (i + 1) / 24 * 6.2832; seg([nx + Math.cos(a) * 0.7, gy, nz + Math.sin(a) * 0.7], [nx + Math.cos(b) * 0.7, gy, nz + Math.sin(b) * 0.7]); }
    seg([nx, gy, nz + 0.7], [nx, gy, nz - 1.2]); seg([nx, gy, nz - 1.2], [nx - 0.25, gy, nz - 0.6]); seg([nx, gy, nz - 1.2], [nx + 0.25, gy, nz - 0.6]);
    label('N', nx, gy, nz - 1.6, 'axis');
    const g1 = new THREE.BufferGeometry(); g1.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    const g2 = new THREE.BufferGeometry(); g2.setAttribute('position', new THREE.Float32BufferAttribute(G, 3));
    bpLines = new THREE.LineSegments(g1, bpMat); bpLines.renderOrder = 20;
    bpGrid = new THREE.LineSegments(g2, bpGridMat);
    bp.add(bpGrid, bpLines);
  }

  /* ---------- camera stations ---------- */
  const AXON_DIR = new THREE.Vector3(0.5, 0.7, 0.6).normalize();
  const size = { w: 1, h: 1 };
  let offsetOn = offset;
  const wide = () => offsetOn;
  function station(i) {
    const a = size.w / size.h;
    const off = wide() ? [0.225, 0.13, 0.14, 0.16][i] : 0;
    if (i === 0) {
      const fov = 12, tv = Math.tan(THREE.MathUtils.degToRad(fov / 2));
      const dist = Math.max((off ? 14.6 : 15.6) / ((1 - 2 * off) * tv * a), 10.4 / tv);
      const tgt = new THREE.Vector3(0.2, 2.4, 2.6);
      return { pos: tgt.clone().addScaledVector(AXON_DIR, dist), tgt, fov, off };
    }
    const S = [null,
      { pos: [7.4, 1.25, 10.0], tgt: [0.4, 1.45, 0.4], fov: 44 },
      { pos: [4.5, 1.5, 2.35], tgt: [-2.6, 1.2, -1.1], fov: 54 },
      { pos: [2.5, 1.3, 2.95], tgt: [-2.6, 0.95, -1.35], fov: 48 },
    ][i];
    let fov = S.fov;
    if (a < 1.35) fov = Math.min(78, THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(fov / 2)) * Math.min(1.9, 1.35 / a))));
    return { pos: new THREE.Vector3(...S.pos), tgt: new THREE.Vector3(...S.tgt), fov, off };
  }
  function poseAt(t) {
    t = Math.max(0, Math.min(3, t));
    const i = Math.min(2, Math.floor(t)), f = t - i;
    const A = station(i), Bq = station(i + 1);
    const tgt = A.tgt.clone().lerp(Bq.tgt, f);
    let pos;
    if (i === 0) { // long descent: orbit about the target, distance on a geometric scale
      const da = A.pos.clone().sub(A.tgt), db = Bq.pos.clone().sub(Bq.tgt);
      const la = da.length(), lb = db.length();
      const dir = da.normalize().lerp(db.normalize(), f).normalize();
      pos = tgt.clone().addScaledVector(dir, la * Math.pow(lb / la, f));
    } else pos = A.pos.clone().lerp(Bq.pos, f);
    // tan-space fov interpolation keeps apparent size steadier during the dolly
    const ta = Math.tan(THREE.MathUtils.degToRad(A.fov / 2)), tb = Math.tan(THREE.MathUtils.degToRad(Bq.fov / 2));
    const fov = THREE.MathUtils.radToDeg(2 * Math.atan(i === 0 ? ta * Math.pow(tb / ta, f) : lerp(ta, tb, f)));
    return { pos, tgt, fov, off: lerp(A.off, Bq.off, f) };
  }

  /* ---------- state ---------- */
  const st = {
    t: 0, override: null, hour: 16, bp: 0, bpOn: false, assemble: reduced ? 1 : 0,
    cur: null, lift: 3.2, clay: 1, dirty: true, shadowDirty: true, active: true, first: true,
  };
  const tweens = new Set();
  function tween(dur, fn, done) {
    if (reduced || dur <= 0) { fn(1); done && done(); invalidate(); return; }
    const tw = { t0: performance.now(), dur, fn, done };
    tweens.add(tw); invalidate();
  }
  function invalidate() { st.dirty = true; }

  function desired() {
    if (st.override === 'axon') return { ...poseAt(0), lift: 3.2, clay: 0 };
    if (st.override === 'living') return { ...poseAt(2), lift: 0, clay: 0 };
    if (st.override === 'wall') return { ...poseAt(3), lift: 0, clay: 0 };
    const t = st.t;
    return { ...poseAt(t), lift: 3.2 * (1 - smooth(t, 0.04, 0.62)), clay: 1 - smooth(t, 0.2, 0.8) };
  }

  const tmpC = new THREE.Color();
  function applyLight() {
    const d = dayParams(st.hour), w = 1 - st.clay;
    const dir = STUDIO.dir.clone().lerp(d.dir, w).normalize();
    sun.position.copy(sun.target.position).addScaledVector(dir, 60);
    const sc = lerp3(STUDIO.sunCol, d.sunCol, w);
    sun.color.setRGB(sc[0], sc[1], sc[2], THREE.SRGBColorSpace);
    sun.intensity = lerp(STUDIO.sunI, d.sunI, w);
    const hs = lerp3(STUDIO.hemiSky, d.hemiSky, w), hg = lerp3(STUDIO.hemiGnd, d.hemiGnd, w);
    hemi.color.setRGB(hs[0], hs[1], hs[2], THREE.SRGBColorSpace);
    hemi.groundColor.setRGB(hg[0], hg[1], hg[2], THREE.SRGBColorSpace);
    hemi.intensity = lerp(STUDIO.hemiI, d.hemiI, w);
    skyU.top.value.fromArray(lerp3(STUDIO.top, d.top, w));
    skyU.hor.value.fromArray(lerp3(STUDIO.hor, d.hor, w));
    skyU.gnd.value.fromArray(lerp3(STUDIO.gnd, d.gnd, w));
    const lamp = d.lamp * w;
    pendantLight.intensity = lamp * 9; floorLampLight.intensity = lamp * 7; fireLight.intensity = lamp * 2.2;
    M.lamp.emissiveIntensity = lamp * 2.2; M.ember.emissiveIntensity = lamp * 3;
    ground.material.opacity = lerp(0.2, 0.3, w) * (1 - lamp * 0.6);
    // expose for the interior once the camera is under the roof, as a photographer would
    const inside = st.cur ? (1 - smooth(st.cur.pos.z, 3.2, 7)) * (1 - smooth(st.cur.pos.y, 2.6, 6)) * (1 - smooth(st.cur.lift, 0.1, 1.2)) : 0;
    renderer.toneMappingExposure = lerp(1.0, lerp(1.12, 1.95, inside) * (1 - lamp * 0.12), w);
  }

  const v3 = new THREE.Vector3();
  function placeLabels() {
    if (!labels.length) return;
    const show = st.bp > 0.5;
    for (const L of labels) {
      v3.copy(L.p).project(camera);
      const ok = show && v3.z < 1 && v3.z > -1 && Math.abs(v3.x) < 1.02 && Math.abs(v3.y) < 1.02;
      if (!ok) { L.el.style.opacity = '0'; continue; }
      L.el.style.opacity = '1';
      L.el.style.transform = `translate(${((v3.x + 1) / 2 * size.w).toFixed(1)}px,${((1 - v3.y) / 2 * size.h).toFixed(1)}px) translate(-50%,-50%)`;
    }
  }

  let last = performance.now();
  function frame(now) {
    raf = requestAnimationFrame(frame);
    if (!st.active) { last = now; return; }
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    for (const tw of tweens) {
      const k = Math.min(1, (now - tw.t0) / tw.dur);
      tw.fn(k * k * (3 - 2 * k));
      if (k >= 1) { tweens.delete(tw); tw.done && tw.done(); }
      st.dirty = true;
    }
    const d = desired();
    if (!st.cur) st.cur = { pos: d.pos.clone(), tgt: d.tgt.clone(), fov: d.fov, off: d.off, lift: d.lift, clay: d.clay };
    const c = st.cur;
    const k = (reduced || st.snap) ? 1 : 1 - Math.exp(-dt * 5.5);
    st.snap = false;
    const moving = c.pos.distanceToSquared(d.pos) > 1e-5 || c.tgt.distanceToSquared(d.tgt) > 1e-5 || Math.abs(c.fov - d.fov) > 0.01
      || Math.abs(c.lift - d.lift) > 0.002 || Math.abs(c.clay - d.clay) > 0.002 || Math.abs(c.off - d.off) > 0.0005;
    if (moving) {
      // distance is damped on a log scale so the long axonometric pull-in does not lurch
      const la = c.pos.distanceTo(c.tgt), lb = d.pos.distanceTo(d.tgt);
      if (la / lb > 3 || lb / la > 3) {
        const dirC = c.pos.clone().sub(c.tgt).normalize(), dirD = d.pos.clone().sub(d.tgt).normalize();
        c.tgt.lerp(d.tgt, k);
        c.pos.copy(c.tgt).addScaledVector(dirC.lerp(dirD, k).normalize(), la * Math.pow(lb / la, k));
      } else { c.pos.lerp(d.pos, k); c.tgt.lerp(d.tgt, k); }
      c.fov = lerp(c.fov, d.fov, k); c.off = lerp(c.off, d.off, k);
      const prevLift = c.lift, prevClay = c.clay;
      c.lift = lerp(c.lift, d.lift, k); c.clay = lerp(c.clay, d.clay, k);
      if (Math.abs(prevLift - c.lift) > 1e-4 || Math.abs(prevClay - c.clay) > 1e-4) st.shadowDirty = true;
      st.dirty = true;
    }
    if (!st.dirty) return;
    st.dirty = false;

    camera.position.copy(c.pos); camera.lookAt(c.tgt);
    camera.fov = c.fov;
    if (Math.abs(c.off) > 0.0005) camera.setViewOffset(size.w, size.h, -c.off * size.w, 0, size.w, size.h); else camera.clearViewOffset();
    camera.updateProjectionMatrix();
    sky.position.copy(camera.position);
    roof.position.y = c.lift; updateGuides(c.lift);
    st.clay = c.clay; uClay.value = c.clay;
    applyLight();
    // lines
    const lineOp = Math.max(c.clay * 0.62, st.bp * 0.85);
    lineMat.opacity = lineOp;
    tmpC.setHex(0x252624).lerp(new THREE.Color(0xa55e45), st.bp);
    lineMat.color.copy(tmpC);
    bodyLines.visible = roofLines.visible = lineOp > 0.01;
    const nb = bodyLines.geometry.attributes.position.count, nr = roofLines.geometry.attributes.position.count;
    bodyLines.geometry.setDrawRange(0, Math.floor(nb * st.assemble / 2) * 2);
    roofLines.geometry.setDrawRange(0, Math.floor(nr * st.assemble / 2) * 2);
    guideMat.opacity = Math.max(c.clay, st.bp) * 0.9;
    bp.visible = st.bp > 0.001;
    bpMat.opacity = st.bp * 0.95; bpGridMat.opacity = st.bp * 0.3;
    const nd = bpLines.geometry.attributes.position.count, ng = bpGrid.geometry.attributes.position.count;
    bpLines.geometry.setDrawRange(0, Math.floor(nd * st.bp / 2) * 2);
    bpGrid.geometry.setDrawRange(0, Math.floor(ng * st.bp / 2) * 2);

    if (st.shadowDirty) { renderer.shadowMap.needsUpdate = true; st.shadowDirty = false; }
    renderer.render(scene, camera);
    placeLabels();
    if (st.first) { st.first = false; onFirstFrame && onFirstFrame(); }
  }
  let raf = requestAnimationFrame(frame);

  function resize(w, h) {
    if (!w || !h) return;
    size.w = w; size.h = h;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    invalidate();
  }

  // opening: the drawing assembles itself
  if (!reduced) tween(1900, (k) => { st.assemble = k; });

  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); api.onLost && api.onLost(); });

  const api = {
    resize,
    setProgress(t) { if (Math.abs(t - st.t) > 1e-4) { st.t = t; invalidate(); } },
    setView(name) { st.override = name; invalidate(); },
    setOffset(on) { offsetOn = on; invalidate(); },
    setActive(on) { st.active = on; if (on) invalidate(); },
    setMaterial(group, id) {
      if (current[group] === id) return;
      current[group] = id;
      const next = libMat(group, id);
      for (const m of targets[group]) {
        // cross-dissolve: the old finish stays as a ghost and fades out
        const ghostMat = m.material.clone();
        ghostMat.onBeforeCompile = m.material.onBeforeCompile; ghostMat.customProgramCacheKey = m.material.customProgramCacheKey;
        ghostMat.transparent = true; ghostMat.depthWrite = false; ghostMat.polygonOffset = true; ghostMat.polygonOffsetFactor = -2; ghostMat.polygonOffsetUnits = -2;
        const ghost = m.clone(); ghost.material = ghostMat; ghost.castShadow = false; ghost.renderOrder = 1;
        m.parent.add(ghost);
        m.material = next;
        tween(650, (k) => { ghostMat.opacity = 1 - k; }, () => { ghost.parent.remove(ghost); ghostMat.dispose(); });
      }
      invalidate();
    },
    setHour(h, animate = true) {
      const from = st.hour;
      if (!animate) { st.hour = h; st.shadowDirty = true; invalidate(); return; }
      tween(Math.min(1400, 260 + Math.abs(h - from) * 110), (k) => { st.hour = lerp(from, h, k); st.shadowDirty = true; });
    },
    setBlueprint(on) {
      st.bpOn = on;
      const from = st.bp, to = on ? 1 : 0;
      if (on && st.clay < 0.5 && !reduced) { st.assemble = 0; tween(1100, (k) => { st.assemble = k; }); }
      tween(on ? 1000 : 350, (k) => { st.bp = lerp(from, to, k); });
    },
    snap() { st.snap = true; st.cur = null; invalidate(); },
    get hour() { return st.hour; },
    dispose() { cancelAnimationFrame(raf); renderer.dispose(); },
    onLost: null,
    _st: st,
  };
  return api;
}
