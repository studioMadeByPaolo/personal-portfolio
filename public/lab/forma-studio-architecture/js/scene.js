// Forma Studio — Padiglione Corte. One scene, one lifetime, drawn only when something changes.
// The building is models/pavilion.glb (modelled in Sculta, see docs/lab/sculta/). This file gives
// it materials, light and a camera; nothing here blocks the page for long: the work is cut into
// short tasks and the shaders are compiled off the main thread before the first frame.
import * as THREE from '../vendor/three.forma.min.js?v=2';
import { DEFAULTS, getCanvases, extras } from './textures.js?v=2';
import { parseModel } from './glb.js?v=2';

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

// Lets input and paint in between two pieces of setup work.
const breathe = () => (globalThis.scheduler && scheduler.yield ? scheduler.yield() : new Promise((r) => setTimeout(r, 0)));
const mark = (name) => performance.mark('forma:' + name); // shows up in a DevTools performance trace

// WebGL calls are queued and executed in the browser's GPU process. Compiling and linking the
// shaders is slow there, but it only freezes the page if we ask for a result before it is done,
// which is what three.js does the first time it uses a program. A fence placed after the compile
// calls lets us wait, without blocking, until the GPU process has worked through them.
async function gpuCaughtUp(gl) {
  if (!gl.fenceSync) return;
  const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
  gl.flush();
  for (let tries = 0; tries < 600; tries++) {
    await new Promise((r) => setTimeout(r, 16));
    if (gl.isContextLost() || gl.clientWaitSync(sync, 0, 0) !== gl.TIMEOUT_EXPIRED) break;
  }
  gl.deleteSync(sync);
}

// GLB material name -> finish. `tile` is the size in metres of one texture repeat.
const COLOURS = {
  roof: { color: 0xe6e1d5, roughness: 0.9 },
  gravel: { color: 0xcbc5b8, roughness: 1 },
  steel: { color: 0x2b2c2a, roughness: 0.42, metalness: 0.55 },
  charcoal: { color: 0x3a3b37, roughness: 0.55 },
  dark: { color: 0x141413, roughness: 0.9 },
  leather: { color: 0x9c5b45, roughness: 0.62 },
  ceramic: { color: 0xefe9dc, roughness: 0.32 },
  terracotta: { color: 0xb06a4f, roughness: 0.8 },
  water: { color: 0x46544f, roughness: 0.05 },
  leaves: { color: 0x858c70, roughness: 1 },
  trunk: { color: 0x5e4c3d, roughness: 1 },
  lamp: { color: 0xf3ead8, roughness: 0.6, emissive: 0xffc890, emissiveIntensity: 0 },
  ember: { color: 0x1a1512, roughness: 1, emissive: 0xff7a2e, emissiveIntensity: 0 },
  glass: { color: 0xc9d6d4, roughness: 0.04, transparent: true, opacity: 0.14, depthWrite: false },
};
const NO_SHADOW = new Set(['glass', 'water', 'court', 'floor', 'rug', 'lamp', 'ember']);

/**
 * Builds the scene in short tasks and resolves once the first frame is on screen.
 * @param {{ canvas: HTMLCanvasElement, model: ArrayBuffer, width: number, height: number, labelLayer?: HTMLElement,
 *           reduced?: boolean, lowPower?: boolean, offset?: boolean, onFirstFrame?: () => void }} options
 */
export async function createScene({ canvas, model, width, height, labelLayer, reduced = false, lowPower = false, offset = true, onFirstFrame }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  // drawing-buffer budget: a retina desktop would otherwise shade 4x the pixels for no visible gain
  const DPR_CAP = lowPower ? 1.5 : 1.75, PIXEL_BUDGET = lowPower ? 1.6e6 : 3.2e6;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.VSMShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.debug.checkShaderErrors = false; // saves a blocking log query per program; flip to debug a shader
  const maxAniso = Math.min(lowPower ? 4 : 8, renderer.capabilities.getMaxAnisotropy());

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
  // Every textured finish carries a bump map, a flat one when it has no relief, so that they all
  // share one shader program instead of compiling a variant each.
  const flatBump = document.createElement('canvas'); flatBump.width = flatBump.height = 2;
  { const c = flatBump.getContext('2d'); c.fillStyle = '#808080'; c.fillRect(0, 0, 2, 2); }
  const textured = (color, tile, roughness, bump, extra) => std({
    map: tex(color, tile), bumpMap: tex(bump || flatBump, tile, false), bumpScale: bump ? 0.6 : 0, roughness, ...extra,
  });

  const matCache = new Map();
  function libMat(group, id) {
    const key = group + ':' + id;
    if (!matCache.has(key)) {
      const { color, bump, opt } = getCanvases(group, id);
      matCache.set(key, textured(color, opt.tile, opt.rough, bump));
    }
    return matCache.get(key);
  }

  const current = { ...DEFAULTS };
  const M = {};
  for (const [name, o] of Object.entries(COLOURS)) M[name] = std(o);
  M.glass.envMapIntensity = 1.6;
  // one canvas per task: painting them all at once was a visible hitch on a throttled phone
  for (const [name, make] of [
    ['plinth', () => textured(extras.plinth(), [3.2, 3.2], 0.9)],
    ['court', () => textured(extras.plinth(), [3.2, 3.2], 1, null, { color: 0xd5d0c4 })],
    ['plaster', () => textured(extras.plaster(), [3, 3], 0.95)],
    ['board', () => { const gw = extras.gardenWall(); return textured(gw[0], [2.4, 1.2], 0.9, gw[1]); }],
    ['boucle', () => textured(extras.boucle(), [0.5, 0.5], 1)],
    ['rug', () => textured(extras.rug(), [0.6, 0.6], 1)],
    ['art', () => { const m = textured(extras.artwork(), [1, 1], 0.9); m.map.wrapS = m.map.wrapT = THREE.ClampToEdgeWrapping; return m; }],
    ['stone', () => libMat('floor', 'travertino')],
    ['floor', () => libMat('floor', current.floor)],
    ['wall', () => libMat('wall', current.wall)],
    ['joinery', () => libMat('joinery', current.joinery)],
  ]) { M[name] = make(); await breathe(); }
  mark('textures');

  /* ---------- the model ---------- */
  const world = new THREE.Group();
  const roof = new THREE.Group();
  scene.add(world); world.add(roof);
  const targets = { floor: [], wall: [], joinery: [] }; // meshes that follow each selector
  const lineMat = new THREE.LineBasicMaterial({ color: 0x252624, transparent: true, opacity: 0.6, depthWrite: false });
  let bodyLines, roofLines;

  // Faceted parts arrive welded and without normals; this unwelds them and writes the face normal.
  // Textured parts also get UVs in metres, projected along the dominant axis of the normal.
  function geometry(part, wantUv, grainUp) {
    let { position, normal } = part;
    const index = part.index;
    const g = new THREE.BufferGeometry();
    if (!normal) {
      const n = index.length, P = new Float32Array(n * 3), N = new Float32Array(n * 3);
      for (let t = 0; t < n; t += 3) {
        const a = index[t] * 3, b = index[t + 1] * 3, c = index[t + 2] * 3;
        const ux = position[b] - position[a], uy = position[b + 1] - position[a + 1], uz = position[b + 2] - position[a + 2];
        const vx = position[c] - position[a], vy = position[c + 1] - position[a + 1], vz = position[c + 2] - position[a + 2];
        let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
        const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
        for (let k = 0; k < 3; k++) {
          const s = index[t + k] * 3, d = (t + k) * 3;
          P[d] = position[s]; P[d + 1] = position[s + 1]; P[d + 2] = position[s + 2];
          N[d] = nx; N[d + 1] = ny; N[d + 2] = nz;
        }
      }
      position = P; normal = N;
    } else g.setIndex(new THREE.BufferAttribute(index, 1));
    g.setAttribute('position', new THREE.BufferAttribute(position, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(normal, 3));
    if (wantUv) {
      const uv = new Float32Array(position.length / 3 * 2);
      for (let i = 0, j = 0; i < position.length; i += 3, j += 2) {
        const ax = Math.abs(normal[i]), ay = Math.abs(normal[i + 1]), az = Math.abs(normal[i + 2]);
        let u, v;
        if (ay >= ax && ay >= az) { u = position[i]; v = position[i + 2]; }
        else if (ax >= az) { u = position[i + 2]; v = position[i + 1]; }
        else { u = position[i]; v = position[i + 1]; }
        if (grainUp && !(ay >= ax && ay >= az)) { const s = u; u = v; v = s; } // doors and slats: grain runs up
        uv[j] = u; uv[j + 1] = v;
      }
      g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    }
    return g;
  }

  for (const part of parseModel(model)) {
    const parent = part.root === 'roof' ? roof : world;
    if (part.lines) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(part.position, 3));
      g.setIndex(new THREE.BufferAttribute(part.index, 1));
      const lines = new THREE.LineSegments(g, lineMat);
      parent.add(lines);
      if (parent === roof) roofLines = lines; else bodyLines = lines;
      continue;
    }
    const material = M[part.material];
    if (!material) throw new Error('model: no finish for material "' + part.material + '"');
    const mesh = new THREE.Mesh(geometry(part, !!material.map, part.material === 'joinery' && parent === world), material);
    mesh.castShadow = !NO_SHADOW.has(part.material);
    // A variance shadow map also draws every receiver into the map, so glass that "receives"
    // would block the sun and leave the rooms without a patch of light on the floor.
    mesh.receiveShadow = part.material !== 'glass';
    parent.add(mesh);
    if (targets[part.material]) targets[part.material].push(mesh);
  }
  mark('model');
  await breathe();

  /* ---------- site ---------- */
  const GROUND = -0.45;
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(500, 500), new THREE.ShadowMaterial({ color: 0x252624, opacity: 0.26 }));
  ground.rotation.x = -Math.PI / 2; ground.position.y = GROUND; ground.receiveShadow = true;
  scene.add(ground);

  // the painting leaning on the console (its frame is in the model)
  {
    const art = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 1.27), M.art);
    art.position.set(1.4, 1.17, -3.108); art.rotation.x = -0.07; art.receiveShadow = true;
    world.add(art);
  }

  // soft contact shadows under the furniture, on top of the sun shadow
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
    blob(2.15, -0.35, 1.9, 3.5); blob(0.3, -0.35, 1.5, 2.3); blob(-0.7, -2.2, 1.4, 1.4, 0.045); blob(-0.25, -2.9, 0.8, 0.8, 0.045);
    blob(5.75, -0.7, 2.6, 3.4, 0.045); blob(-4.8, 0.7, 3.2, 1.8, 0.045); blob(2.9, -2.8, 6.4, 1.1, 0.045);
    blob(-2.05, -1.25, 1.2, 4.8, 0.045); blob(-4.75, -2.7, 4.6, 1.3, 0.045);
  }

  /* ---------- environment: image-based light from a sky painted in a shader, no HDR file ---------- */
  {
    const envScene = new THREE.Scene();
    envScene.add(new THREE.Mesh(new THREE.SphereGeometry(10, 24, 12), new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false,
      vertexShader: 'varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      // overcast-bright sky, warm ground bounce, a broad soft key towards the south-west
      fragmentShader: 'varying vec3 vDir; void main(){ vec3 d = normalize(vDir); vec3 sky = mix(vec3(1.0,0.98,0.94), vec3(0.72,0.80,0.93), pow(clamp(d.y,0.0,1.0),0.55)); vec3 c = mix(vec3(0.42,0.38,0.33), sky, smoothstep(-0.08,0.06,d.y)); c += vec3(1.0,0.93,0.82) * 2.5 * pow(max(dot(d, normalize(vec3(-0.45,0.6,0.66))),0.0), 12.0); gl_FragColor = vec4(c,1.0); }',
    })));
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(envScene, 0, 0.1, 100, { size: 128 }).texture;
    pmrem.dispose();
    mark('environment');
    await breathe();
  }

  /* ---------- lights ---------- */
  const sun = new THREE.DirectionalLight(0xffffff, 3);
  sun.castShadow = true;
  // Variance shadow map: one filtered lookup per pixel and a soft edge, where the old PCF-soft
  // map at 4096 px was the single most expensive thing in the frame. It is blurred anyway, so
  // 1024 px (4 cm per texel) is enough. Re-rendered only when the sun or the roof move.
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -20, right: 20, top: 20, bottom: -20, near: 20, far: 100 });
  sun.shadow.bias = -0.0002; sun.shadow.radius = 2.5; sun.shadow.blurSamples = 8;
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

  /* ---------- drawing lines (the edges themselves come with the model) ---------- */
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
      // stacked layout (no offset): a little further back, so the court wall and the front tree clear the stage edge and the caption
      const dist = Math.max((off ? 14.6 : 16.9) / ((1 - 2 * off) * tv * a), (off ? 10.4 : 12.2) / tv);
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
    cur: null, lift: 3.2, clay: 1, dirty: true, shadowDirty: true, active: true, ready: false, first: false,
  };
  const tweens = new Set();
  function tween(dur, fn, done) {
    if (reduced || dur <= 0) { fn(1); done && done(); invalidate(); return; }
    const tw = { t0: 0, dur, fn, done }; // the clock starts on the tween's first frame
    tweens.add(tw); invalidate();
  }
  function invalidate() { st.dirty = true; schedule(); }

  function desired() {
    if (st.override === 'axon') return { ...poseAt(0), lift: 3.2, clay: 0 };
    if (st.override === 'living') return { ...poseAt(2), lift: 0, clay: 0 };
    if (st.override === 'wall') return { ...poseAt(3), lift: 0, clay: 0 };
    const t = st.t;
    return { ...poseAt(t), lift: 3.2 * (1 - smooth(t, 0.04, 0.62)), clay: 1 - smooth(t, 0.2, 0.8) };
  }

  const HEMI_SHARE = 0.7, ENV_STUDIO = 0.26;
  const tmpC = new THREE.Color(), bpColour = new THREE.Color(0xa55e45);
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
    // the sky dome in scene.environment carries part of the fill the hemisphere light used to give
    hemi.intensity = lerp(STUDIO.hemiI, d.hemiI, w) * HEMI_SHARE;
    scene.environmentIntensity = lerp(ENV_STUDIO, 0.12 + 0.07 * d.sunI, w);
    skyU.top.value.fromArray(lerp3(STUDIO.top, d.top, w));
    skyU.hor.value.fromArray(lerp3(STUDIO.hor, d.hor, w));
    skyU.gnd.value.fromArray(lerp3(STUDIO.gnd, d.gnd, w));
    const lamp = d.lamp * w;
    pendantLight.intensity = lamp * 9; floorLampLight.intensity = lamp * 7; fireLight.intensity = lamp * 2.2;
    M.lamp.emissiveIntensity = lamp * 2.2; M.ember.emissiveIntensity = lamp * 3;
    ground.material.opacity = lerp(0.2, 0.3, w) * (1 - lamp * 0.6);
    // expose for the interior once the camera is under the roof, as a photographer would
    const inside = st.cur ? (1 - smooth(st.cur.pos.z, 3.2, 7)) * (1 - smooth(st.cur.pos.y, 2.6, 6)) * (1 - smooth(st.cur.lift, 0.1, 1.2)) : 0;
    renderer.toneMappingExposure = lerp(1.0, lerp(1.12, 1.8, inside) * (1 - lamp * 0.12), w);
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

  // The loop only runs while something is changing: an idle or hidden page schedules no frames.
  let raf = 0, last = 0;
  function schedule() { if (!raf && st.active && st.ready) raf = requestAnimationFrame(frame); }
  function frame(now) {
    raf = 0;
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016; last = now;
    for (const tw of tweens) {
      if (!tw.t0) tw.t0 = now;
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
    if (!st.dirty) { last = 0; return; }
    st.dirty = false;
    if (moving || tweens.size) schedule(); else last = 0;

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
    tmpC.setHex(0x252624).lerp(bpColour, st.bp);
    lineMat.color.copy(tmpC);
    bodyLines.visible = roofLines.visible = lineOp > 0.01;
    const nb = bodyLines.geometry.index.count, nr = roofLines.geometry.index.count;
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
    if (st.first) { st.first = false; mark('first-frame'); onFirstFrame && onFirstFrame(); }
  }
  function resize(w, h) {
    if (!w || !h) return;
    size.w = w; size.h = h;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, DPR_CAP, Math.sqrt(PIXEL_BUDGET / (w * h))));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    invalidate();
  }

  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); st.active = false; api.onLost && api.onLost(); });

  const api = {
    resize,
    setProgress(t) { if (Math.abs(t - st.t) > 1e-4) { st.t = t; invalidate(); } },
    setView(name) { st.override = name; invalidate(); },
    setOffset(on) { offsetOn = on; invalidate(); },
    setActive(on) { st.active = on; if (on) invalidate(); else if (raf) { cancelAnimationFrame(raf); raf = 0; last = 0; } },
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
    _info: renderer.info,
  };

  // Compile every program now, then wait for the GPU process before the first frame: the page
  // stays responsive and the poster stays up meanwhile.
  resize(width, height);
  applyLight();
  if (renderer.extensions.has('KHR_parallel_shader_compile')) await renderer.compileAsync(scene, camera);
  else renderer.compile(scene, camera);
  const gl = renderer.getContext();
  await gpuCaughtUp(gl);
  mark('compiled');
  // Warm-up frame, drawn while the canvas is still transparent over the poster: first use of every
  // program, texture uploads and the first shadow map all happen here, and again we wait for the
  // GPU process instead of making the page wait for it.
  st.ready = true;
  frame(performance.now());
  await gpuCaughtUp(gl);
  mark('warm');
  st.first = true;
  if (!reduced) tween(1900, (k) => { st.assemble = k; }); // opening: the drawing assembles itself
  invalidate();
  return api;
}
