// Velvet Hour — the bar diorama. Authored meshes only, no external models.
import {
  THREE, rng, canvasTex, woodTexture, floorTexture, glowTexture, shadowTexture, backlightTexture,
  glassMaterial, liquidMaterial, lathe, cutProfile, makeEnvironment, peelGeometry,
} from './kit.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

// Camera viewpoints. The first three are the scroll beats; the rest are used for stills.
export const VIEWS = {
  enter:    { pos: [-0.1, 1.5, 7.4],   look: [0.05, 1.42, -1.0],  fov: 30 },
  approach: { pos: [-2.75, 1.46, 2.5], look: [0.9, 1.34, -1.6],  fov: 40 },
  settle:   { pos: [0.46, 1.31, 1.22], look: [0.0, 1.2, 0.25],   fov: 27 },
  shelf:    { pos: [-2.0, 1.78, -0.7], look: [0.5, 1.62, -2.05], fov: 28 },
  detail:   { pos: [-1.35, 1.32, 1.2], look: [-0.72, 1.15, 0.3], fov: 26 },
  wide:     { pos: [3.7, 1.62, 3.9],   look: [-0.7, 1.25, -0.7], fov: 42 },
};

const BOTTLES = [
  { name: 'bordolese', seg: 28, fill: 0.2, p: [[0, 0], [0.036, 0], [0.039, 0.008], [0.039, 0.19], [0.035, 0.215], [0.016, 0.25], [0.0135, 0.31], [0.016, 0.312], [0.016, 0.326]] },
  { name: 'quadra', seg: 4, flat: true, fill: 0.14, p: [[0, 0], [0.052, 0], [0.052, 0.17], [0.042, 0.19], [0.018, 0.2], [0.018, 0.24], [0.021, 0.241], [0.021, 0.256]] },
  { name: 'decanter', seg: 32, fill: 0.085, p: [[0, 0], [0.05, 0], [0.062, 0.02], [0.066, 0.06], [0.058, 0.1], [0.03, 0.14], [0.017, 0.17], [0.015, 0.25], [0.02, 0.262], [0.02, 0.27]] },
  { name: 'flauto', seg: 24, fill: 0.2, p: [[0, 0], [0.029, 0], [0.031, 0.006], [0.031, 0.24], [0.026, 0.27], [0.013, 0.3], [0.012, 0.36], [0.015, 0.362], [0.015, 0.376]] },
  { name: 'spalla', seg: 28, fill: 0.12, p: [[0, 0], [0.046, 0], [0.048, 0.012], [0.048, 0.16], [0.044, 0.18], [0.02, 0.2], [0.017, 0.205], [0.017, 0.25], [0.02, 0.252], [0.02, 0.266]] },
  { name: 'fiasca', seg: 28, fill: 0.1, p: [[0, 0], [0.03, 0], [0.055, 0.03], [0.06, 0.08], [0.052, 0.13], [0.028, 0.16], [0.014, 0.18], [0.013, 0.23], [0.016, 0.232], [0.016, 0.246]] },
  { name: 'ottagono', seg: 8, flat: true, fill: 0.17, p: [[0, 0], [0.04, 0], [0.04, 0.2], [0.034, 0.225], [0.016, 0.24], [0.015, 0.29], [0.018, 0.291], [0.018, 0.305]] },
];
const GLASS_TINTS = [[0.92, 0.96, 0.94], [0.92, 0.96, 0.94], [0.55, 0.7, 0.45], [0.8, 0.55, 0.3], [0.6, 0.6, 0.66], [0.95, 0.9, 0.8]];
const LIQUIDS = [[0.5, 0.19, 0.02], [0.56, 0.3, 0.03], [0.3, 0.015, 0.04], [0.16, 0.05, 0.015], [0.48, 0.32, 0.05], [0.2, 0.22, 0.02], [0.42, 0.08, 0.015], [0.58, 0.34, 0.06], [0.33, 0.13, 0.02]];
const CAPS = [[0.78, 0.58, 0.28], [0.03, 0.02, 0.03], [0.55, 0.4, 0.24], [0.35, 0.08, 0.12]];

export function createBarScene(canvas, { maxDpr = 1.75, preserve = false } = {}) {
  let dprCap = maxDpr;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: preserve });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0a0509);
  scene.fog = new THREE.FogExp2(0x140a12, 0.05);
  scene.environment = makeEnvironment(renderer);
  scene.environmentIntensity = 0.55;

  const camera = new THREE.PerspectiveCamera(35, 1, 0.08, 40);
  const R = rng(1887);

  // ---------- materials
  const woodA = woodTexture(7);
  const woodB = woodTexture(19, '#2c170e', '#120805', '#5a3520');
  const woodV = woodTexture(11, '#3c2114', '#170b06', '#77482a'); woodV.rotation = Math.PI / 2; woodV.center.set(0.5, 0.5);
  const mWalnut = new THREE.MeshStandardMaterial({ color: 0xd8c4b4, map: woodA, roughness: 0.4, metalness: 0.0, envMapIntensity: 0.75 });
  woodA.repeat.set(3, 1);
  const mWalnutDark = new THREE.MeshStandardMaterial({ map: woodB, roughness: 0.5 });
  woodB.repeat.set(3, 1);
  const mFlute = new THREE.MeshStandardMaterial({ map: woodV, roughness: 0.42 });
  const mBrass = new THREE.MeshStandardMaterial({ color: 0xc49a55, metalness: 1, roughness: 0.26, envMapIntensity: 1.5 });
  const mBrassSoft = new THREE.MeshStandardMaterial({ color: 0xb98d4c, metalness: 1, roughness: 0.42, envMapIntensity: 1.3 });
  const mSteel = new THREE.MeshStandardMaterial({ color: 0xd8d2cc, metalness: 1, roughness: 0.18, envMapIntensity: 1.6 });
  const mStone = new THREE.MeshStandardMaterial({ color: 0x120c12, roughness: 0.5, metalness: 0.1, envMapIntensity: 0.4 });
  const mWall = new THREE.MeshStandardMaterial({ color: 0x24121c, roughness: 0.94 });
  const mPanel = new THREE.MeshStandardMaterial({ color: 0x3a1422, roughness: 0.85 });
  const mVelvet = new THREE.MeshPhysicalMaterial({ color: 0x4d1126, roughness: 0.95, sheen: 1, sheenColor: new THREE.Color(0xc24a68), sheenRoughness: 0.4, side: THREE.DoubleSide });
  const mFloor = new THREE.MeshStandardMaterial({ map: floorTexture(), roughness: 0.3, metalness: 0.15, envMapIntensity: 0.9 });
  const mBlack = new THREE.MeshStandardMaterial({ color: 0x08050a, roughness: 0.8 });
  const glow = glowTexture();
  const shadowT = shadowTexture();
  const mShadow = new THREE.MeshBasicMaterial({ map: shadowT, transparent: true, depthWrite: false, opacity: 0.8, color: 0x000000 });

  const add = (geo, mat, x = 0, y = 0, z = 0, parent = scene) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); parent.add(m); return m; };
  const box = (w, h, d, mat, x, y, z, parent) => add(new THREE.BoxGeometry(w, h, d), mat, x, y, z, parent);
  const blob = (x, y, z, sx, sz = sx, o = 0.8) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mShadow.clone());
    m.material.opacity = o; m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); m.scale.set(sx, sz, 1); m.renderOrder = 1; scene.add(m); return m;
  };
  const sprites = [];
  const halo = (x, y, z, s, color, o = 1) => {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
    sp.position.set(x, y, z); sp.scale.set(s, s, 1); scene.add(sp); sp.userData.o = o; sprites.push(sp); return sp;
  };

  // ---------- room shell
  const floor = add(new THREE.PlaneGeometry(16, 14), mFloor, 0, 0, 2); floor.rotation.x = -Math.PI / 2;
  add(new THREE.PlaneGeometry(16, 4.2), mWall, 0, 2.1, -2.36);
  const wl = add(new THREE.PlaneGeometry(14, 4.2), mWall, -5.6, 2.1, 2); wl.rotation.y = Math.PI / 2;
  const wr = add(new THREE.PlaneGeometry(14, 4.2), mWall, 5.6, 2.1, 2); wr.rotation.y = -Math.PI / 2;
  const ceil = add(new THREE.PlaneGeometry(16, 14), mBlack, 0, 3.5, 2); ceil.rotation.x = Math.PI / 2;
  // wall wainscot panels either side of the back bar
  for (const sx of [-1, 1]) {
    for (let i = 0; i < 3; i++) box(0.62, 2.2, 0.04, mPanel, sx * (3.85 + i * 0.7), 1.5, -2.33);
    box(2.2, 0.05, 0.06, mBrassSoft, sx * 4.55, 0.36, -2.32);
  }

  // ---------- back bar
  const BZ = -2.04;
  box(6.7, 0.95, 0.56, mWalnutDark, 0, 0.475, -2.05);
  for (let i = 0; i < 8; i++) { // cabinet doors
    const x = -2.94 + i * 0.84;
    box(0.78, 0.74, 0.02, mWalnut, x, 0.5, -1.762);
    add(new THREE.CylinderGeometry(0.008, 0.008, 0.16, 8), mBrass, x + (i % 2 ? -0.3 : 0.3), 0.55, -1.745);
  }
  box(6.8, 0.04, 0.62, mStone, 0, 0.97, -2.03);
  box(6.8, 0.018, 0.02, mBrass, 0, 0.955, -1.715);
  const backlightMat = new THREE.MeshBasicMaterial({ map: backlightTexture(), color: new THREE.Color(1.25, 1.0, 0.8) });
  backlightMat.map.wrapS = THREE.RepeatWrapping; backlightMat.map.repeat.set(5, 1);
  const SHELF_Y = [0.99, 1.5, 2.01];
  const bays = [[-3.18, -1.16], [-1.04, 1.04], [1.16, 3.18]];
  SHELF_Y.forEach((y, i) => {
    add(new THREE.PlaneGeometry(6.5, 0.5), backlightMat, 0, y + 0.25, -2.3);
    if (i > 0) box(6.5, 0.03, 0.32, mWalnut, 0, y - 0.015, -2.14);
    // gallery rail
    const rail = add(new THREE.CylinderGeometry(0.006, 0.006, 6.5, 8), mBrass, 0, y + 0.055, -1.99); rail.rotation.z = Math.PI / 2;
  });
  for (const x of [-3.3, -1.1, 1.1, 3.3]) {
    box(0.12, 1.6, 0.36, mWalnutDark, x, 1.79, -2.14);
    box(0.02, 1.6, 0.02, mBrass, x, 1.79, -1.955);
  }
  box(6.9, 0.14, 0.44, mWalnutDark, 0, 2.62, -2.12);
  box(6.9, 0.02, 0.02, mBrass, 0, 2.545, -1.9);
  // the "hour": a luminous amber disc in the centre bay
  const discMat = new THREE.MeshBasicMaterial({ map: discTexture() });
  const disc = add(new THREE.CircleGeometry(0.36, 64), discMat, 0, 2.02, -2.27);
  const ring = add(new THREE.TorusGeometry(0.375, 0.012, 12, 80), mBrass, 0, 2.02, -2.265);
  const discHalo = halo(0, 2.02, -2.2, 2.4, 0xff7a20, 0.42);

  // ---------- bottles (instanced per silhouette)
  const slots = BOTTLES.map(() => []);
  SHELF_Y.forEach((y, row) => {
    bays.forEach(([a, b], bi) => {
      let x = a + 0.1 + R() * 0.05;
      while (x < b - 0.08) {
        const centreTop = bi === 1 && row > 0;
        const k = Math.floor(R() * BOTTLES.length);
        if (!(centreTop && R() < 0.45)) slots[k].push({ x, y, z: BZ - 0.06 + R() * 0.05, s: 0.9 + R() * 0.22, r: R() * 6.28 });
        x += 0.125 + R() * 0.07 + (centreTop ? 0.06 : 0);
      }
    });
  });
  const mBottleGlass = glassMaterial({ opacity: 0.16, roughness: 0.05, rim: 0.5, envMapIntensity: 2.2, side: THREE.DoubleSide });
  const mLiquid = liquidMaterial({ glow: 0.3 });
  const mCap = new THREE.MeshStandardMaterial({ roughness: 0.35, metalness: 0.7 });
  const dummy = new THREE.Object3D(), col = new THREE.Color();
  let bottleCount = 0;
  BOTTLES.forEach((b, k) => {
    const n = slots[k].length; if (!n) return;
    bottleCount += n;
    const gGeo = lathe(b.p, b.seg, b.flat);
    const lGeo = lathe(cutProfile(b.p, b.fill, 0.9), b.seg, b.flat); lGeo.translate(0, 0.004, 0);
    const top = b.p[b.p.length - 1];
    const cGeo = new THREE.CylinderGeometry(top[0] + 0.002, top[0] + 0.002, 0.026, 14); cGeo.translate(0, top[1] + 0.006, 0);
    const G = new THREE.InstancedMesh(gGeo, mBottleGlass, n), L = new THREE.InstancedMesh(lGeo, mLiquid, n), C = new THREE.InstancedMesh(cGeo, mCap, n);
    G.renderOrder = 3;
    slots[k].forEach((s, i) => {
      dummy.position.set(s.x, s.y, s.z); dummy.rotation.set(0, b.flat ? Math.PI / b.seg + (R() - 0.5) * 0.5 : s.r, 0); dummy.scale.setScalar(s.s); dummy.updateMatrix();
      G.setMatrixAt(i, dummy.matrix); L.setMatrixAt(i, dummy.matrix); C.setMatrixAt(i, dummy.matrix);
      const t = GLASS_TINTS[Math.floor(R() * GLASS_TINTS.length)]; G.setColorAt(i, col.setRGB(t[0] * 0.16, t[1] * 0.16, t[2] * 0.16));
      const q = LIQUIDS[Math.floor(R() * LIQUIDS.length)]; L.setColorAt(i, col.setRGB(q[0], q[1], q[2]));
      const c = CAPS[Math.floor(R() * CAPS.length)]; C.setColorAt(i, col.setRGB(c[0], c[1], c[2]));
    });
    scene.add(L, C, G);
  });
  SHELF_Y.forEach((y) => blob(0, y + 0.004, BZ - 0.02, 6.6, 0.22, 0.55));

  // ---------- front counter
  const TOP = 1.08;
  box(6.6, 1.0, 0.56, mWalnutDark, 0, 0.5, 0.34);
  const top = box(6.9, 0.06, 0.82, mWalnut, 0, TOP - 0.03, 0.36);
  box(6.92, 0.02, 0.016, mBrass, 0, TOP - 0.03, 0.772);
  box(6.9, 0.012, 0.8, mBrassSoft, 0, TOP - 0.066, 0.36);
  const fluteGeo = new THREE.CylinderGeometry(0.034, 0.034, 0.86, 12, 1, true, -Math.PI / 2, Math.PI);
  const nFl = 96, flutes = new THREE.InstancedMesh(fluteGeo, mFlute, nFl);
  for (let i = 0; i < nFl; i++) { dummy.position.set(-3.27 + i * 0.0688, 0.56, 0.625); dummy.rotation.set(0, -Math.PI / 2, 0); dummy.scale.setScalar(1); dummy.updateMatrix(); flutes.setMatrixAt(i, dummy.matrix); }
  scene.add(flutes);
  box(6.62, 0.12, 0.03, mBrassSoft, 0, 0.065, 0.64);
  const rail = add(new THREE.CylinderGeometry(0.022, 0.022, 6.5, 16), mBrass, 0, 0.21, 0.9); rail.rotation.z = Math.PI / 2;
  for (let x = -3; x <= 3.01; x += 1.5) {
    const br = add(new THREE.CylinderGeometry(0.012, 0.012, 0.26, 8), mBrass, x, 0.21, 0.77); br.rotation.x = Math.PI / 2;
    add(new THREE.CylinderGeometry(0.014, 0.014, 0.21, 8), mBrass, x, 0.105, 0.9);
  }
  blob(0, 0.004, 0.75, 7.2, 1.1, 0.7);

  // ---------- stools
  const seatGeo = lathe([[0, 0.07], [0.15, 0.07], [0.185, 0.055], [0.195, 0.03], [0.19, 0], [0, 0]], 36);
  for (const x of [-2.35, -1.15, 1.75, 2.9]) {
    const g = new THREE.Group(); g.position.set(x, 0, 1.22 + (R() - 0.5) * 0.12); scene.add(g);
    add(seatGeo, mVelvet, 0, 0.74, 0, g);
    const rim = add(new THREE.TorusGeometry(0.19, 0.008, 8, 48), mBrass, 0, 0.742, 0, g); rim.rotation.x = Math.PI / 2;
    add(new THREE.CylinderGeometry(0.022, 0.022, 0.74, 12), mBrass, 0, 0.37, 0, g);
    add(new THREE.CylinderGeometry(0.2, 0.21, 0.02, 36), mBrassSoft, 0, 0.01, 0, g);
    const fr = add(new THREE.TorusGeometry(0.15, 0.009, 8, 40), mBrass, 0, 0.3, 0, g); fr.rotation.x = Math.PI / 2;
    for (let k = 0; k < 3; k++) { const sp = add(new THREE.CylinderGeometry(0.006, 0.006, 0.15, 6), mBrass, Math.cos(k * 2.094) * 0.075, 0.3, Math.sin(k * 2.094) * 0.075, g); sp.rotation.z = Math.PI / 2; sp.rotation.y = -k * 2.094; }
    blob(x, 0.005, g.position.z, 0.75, 0.75, 0.8);
  }

  // ---------- velvet curtains framing the entrance
  const curtain = (x, w, z, flip) => {
    const g = new THREE.PlaneGeometry(w, 3.6, 220, 12), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i) / w + 0.5, v = p.getY(i) / 3.6 + 0.5;
      const pinch = 1 - 0.28 * Math.sin(Math.PI * Math.min(1, v * 1.1)) * (flip ? u : 1 - u);
      p.setZ(i, Math.sin(u * 64 + Math.sin(v * 3) * 0.9) * 0.05 + Math.sin(u * 23 + 1.3) * 0.035);
      p.setX(i, p.getX(i) * pinch + (flip ? -1 : 1) * (1 - pinch) * w * 0.35);
    }
    g.computeVertexNormals();
    return add(g, mVelvet, x, 1.8, z);
  };
  curtain(-2.25, 2.3, 4.3, false); curtain(2.1, 2.3, 4.3, true);
  const curtainLight = new THREE.PointLight(0xff7a70, 5, 5, 1.5); curtainLight.position.set(0, 2.2, 6.2); scene.add(curtainLight);
  const rod = add(new THREE.CylinderGeometry(0.02, 0.02, 12, 10), mBrass, 0, 3.42, 4.3); rod.rotation.z = Math.PI / 2;

  // ---------- pendants
  const domeGeo = lathe([[0.17, 0], [0.165, 0.02], [0.13, 0.09], [0.07, 0.15], [0.02, 0.185], [0.012, 0.2]], 40);
  const mDomeIn = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.1, 0.55, 0.2), side: THREE.BackSide });
  const mBulb = new THREE.MeshBasicMaterial({ color: new THREE.Color(6, 4.2, 2.2) });
  const pendants = [];
  for (const x of [-2.1, 0, 2.1]) {
    const y = 2.16;
    const d = add(domeGeo, mBrass, x, y, 0.36); d.material = mBrass;
    const inner = add(domeGeo, mDomeIn, x, y - 0.001, 0.36); inner.scale.setScalar(0.985);
    add(new THREE.SphereGeometry(0.03, 16, 12), mBulb, x, y + 0.05, 0.36);
    add(new THREE.CylinderGeometry(0.003, 0.003, 1.2, 6), mBlack, x, y + 0.8, 0.36);
    const h = halo(x, y - 0.02, 0.36, 0.8, 0xffa040, 0.32);
    const sp = new THREE.SpotLight(0xffb060, 11, 4.2, 0.62, 0.95, 1.8);
    sp.position.set(x, y + 0.08, 0.36); sp.target.position.set(x, 0, 0.4); scene.add(sp, sp.target);
    pendants.push({ sp, h });
    // warm pool on the counter, baked as an additive decal
    const pool = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.8), new THREE.MeshBasicMaterial({ map: glow, color: 0xff9a40, transparent: true, opacity: 0.1, blending: THREE.AdditiveBlending, depthWrite: false }));
    pool.rotation.x = -Math.PI / 2; pool.position.set(x, TOP + 0.002, 0.36); scene.add(pool);
  }

  // ---------- counter props
  const mGlass = glassMaterial({ color: 0x1c1a18, opacity: 0.14, rim: 0.95, envMapIntensity: 2.2, side: THREE.DoubleSide });
  const prop = (x, z) => { const g = new THREE.Group(); g.position.set(x, TOP, z); scene.add(g); return g; };
  // signature coupe
  const coupeOuter = [[0.038, 0], [0.036, 0.004], [0.008, 0.009], [0.005, 0.02], [0.005, 0.085], [0.01, 0.094], [0.03, 0.104], [0.048, 0.122], [0.054, 0.142]];
  const coupeInner = [[0, 0.097], [0.012, 0.098], [0.03, 0.107], [0.046, 0.124], [0.052, 0.142]];
  const sig = prop(0.03, 0.3);
  const sigLiquid = new THREE.MeshStandardMaterial({ color: 0x8a1024, roughness: 0.08, emissive: 0x5a0a14, emissiveIntensity: 0.55 });
  const sl = add(lathe(cutProfile(coupeInner, 0.133, 0.97), 40), sigLiquid, 0, 0, 0, sig);
  const sg = add(lathe(coupeOuter, 48), mGlass, 0, 0, 0, sig); sg.renderOrder = 4;
  const peel = add(peelGeometry({ turns: 1.3, radius: 0.011, length: 0.06, width: 0.012 }), new THREE.MeshStandardMaterial({ color: 0xe0701a, roughness: 0.5, side: THREE.DoubleSide, emissive: 0x4a1c00, emissiveIntensity: 0.4 }), 0.04, 0.146, 0.005, sig);
  peel.rotation.set(0.2, 0.4, 1.35);
  blob(0.03, TOP + 0.003, 0.3, 0.2, 0.2, 0.7);
  const sigHalo = halo(0.03, TOP + 0.12, 0.3, 0.42, 0xff3a30, 0.16);
  const sigSpot = new THREE.SpotLight(0xffd0a0, 10, 3, 0.2, 0.8, 1.6);
  sigSpot.position.set(0.5, 2.5, 1.0); sigSpot.target.position.set(0.03, TOP + 0.08, 0.3); scene.add(sigSpot, sigSpot.target);
  // mixing glass + spoon
  const mix = prop(-0.62, 0.26);
  add(lathe(cutProfile([[0, 0.012], [0.04, 0.012], [0.044, 0.15]], 0.07, 0.96), 32), new THREE.MeshStandardMaterial({ color: 0xc8791f, roughness: 0.1, emissive: 0x7a3a08, emissiveIntensity: 0.45 }), 0, 0, 0, mix);
  const mg = add(lathe([[0, 0], [0.042, 0], [0.044, 0.004], [0.048, 0.15], [0.05, 0.152]], 40), mGlass, 0, 0, 0, mix); mg.renderOrder = 4;
  const spoon = add(new THREE.CylinderGeometry(0.0022, 0.0022, 0.3, 6), mSteel, 0.012, 0.16, 0, mix); spoon.rotation.z = -0.2;
  blob(-0.62, TOP + 0.003, 0.26, 0.24, 0.24, 0.7);
  // jigger
  const jig = prop(-0.86, 0.44);
  add(lathe([[0, 0.05], [0.014, 0.05], [0.026, 0.1]], 28), mBrass, 0, 0, 0, jig).material = new THREE.MeshStandardMaterial({ color: 0xc49a55, metalness: 1, roughness: 0.22, side: THREE.DoubleSide });
  add(lathe([[0.02, 0], [0.012, 0.05], [0, 0.05]], 28), jig.children[0].material, 0, 0, 0, jig);
  blob(-0.86, TOP + 0.003, 0.44, 0.13, 0.13, 0.7);
  // shaker
  const sh = prop(-1.18, 0.3);
  add(lathe([[0, 0], [0.036, 0], [0.04, 0.01], [0.046, 0.16], [0.044, 0.175], [0.034, 0.2], [0.026, 0.22], [0.024, 0.24], [0.02, 0.262], [0, 0.265]], 40), mSteel, 0, 0, 0, sh);
  blob(-1.18, TOP + 0.003, 0.3, 0.24, 0.24, 0.7);
  // oranges and a knife-cut half
  const mOrange = new THREE.MeshStandardMaterial({ color: 0xd9641a, roughness: 0.55 });
  add(new THREE.SphereGeometry(0.036, 24, 18), mOrange, -0.34, TOP + 0.036, 0.52);
  add(new THREE.SphereGeometry(0.034, 24, 18), mOrange, -0.41, TOP + 0.034, 0.46);
  blob(-0.37, TOP + 0.003, 0.5, 0.2, 0.16, 0.6);
  // rocks glasses in a row
  const rocksGeo = lathe([[0, 0.012], [0.036, 0.012], [0.036, 0], [0.04, 0], [0.043, 0.085], [0.04, 0.085], [0.037, 0.014]], 32);
  for (let i = 0; i < 4; i++) { const g = add(rocksGeo, mGlass, 0.72 + i * 0.1, TOP, 0.18 + (i % 2) * 0.012); g.renderOrder = 4; }
  blob(0.87, TOP + 0.003, 0.19, 0.5, 0.16, 0.45);
  // table lamp
  const lampX = 1.62, lampZ = 0.3;
  add(new THREE.CylinderGeometry(0.05, 0.058, 0.014, 32), mBrass, lampX, TOP + 0.007, lampZ);
  add(new THREE.CylinderGeometry(0.006, 0.006, 0.2, 10), mBrass, lampX, TOP + 0.11, lampZ);
  const shadeMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.75, 0.3, 0.07), side: THREE.DoubleSide });
  add(lathe([[0.004, 0.27], [0.03, 0.265], [0.07, 0.24], [0.095, 0.2], [0.1, 0.185]], 40), shadeMat, lampX, TOP, lampZ);
  const lampHalo = halo(lampX, TOP + 0.22, lampZ, 0.8, 0xff8030, 0.4);
  const lampLight = new THREE.PointLight(0xffa050, 1.6, 2.6, 1.8); lampLight.position.set(lampX, TOP + 0.16, lampZ); scene.add(lampLight);
  blob(lampX, TOP + 0.003, lampZ, 0.2, 0.2, 0.6);

  // ---------- light: two slow pools that travel across the bottle rack
  scene.add(new THREE.HemisphereLight(0x3a2030, 0x0a0508, 0.5));
  const pools = [0, 1].map((i) => {
    const sp = new THREE.SpotLight(0xffb672, 70, 9, 0.2, 1, 1.4);
    sp.position.set(i ? 2.2 : -2.2, 3.3, 1.4); scene.add(sp, sp.target); return sp;
  });
  const graze = new THREE.PointLight(0xff9a50, 1.5, 6, 1.5); graze.position.set(-1.2, 0.5, 2.6); scene.add(graze);
  for (const sx of [-1, 1]) {
    const x = sx * 4.55;
    add(new THREE.CylinderGeometry(0.008, 0.008, 0.16, 8), mBrass, x, 1.86, -2.27).rotation.x = Math.PI / 2;
    add(new THREE.SphereGeometry(0.055, 24, 16), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.5, 0.2, 0.05) }), x, 1.9, -2.16);
    halo(x, 1.9, -2.14, 0.9, 0xff7a28, 0.22);
    const wash = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.6), new THREE.MeshBasicMaterial({ map: glow, color: 0xb04a28, transparent: true, opacity: 0.2, blending: THREE.AdditiveBlending, depthWrite: false }));
    wash.position.set(x, 1.9, -2.3); scene.add(wash);
  }
  const fillBack = new THREE.PointLight(0xff8a3a, 2.2, 3.2, 1.6); fillBack.position.set(0, 1.9, -1.2); scene.add(fillBack);

  // ---------- state
  const state = { target: 0, cur: 0, px: 0, py: 0, cpx: 0, cpy: 0, t: 0, look: 0, moving: true, view: null };
  const camPos = V3(), camLook = V3(), a = V3(), b = V3();
  const plateau = (t, s, e) => { const x = THREE.MathUtils.clamp((t - s) / (e - s), 0, 1); return x * x * x * (x * (x * 6 - 15) + 10); };

  function applyView(p) {
    const A = VIEWS.enter, B = VIEWS.approach, C = VIEWS.settle;
    const t1 = plateau(p, 0.05, 0.47), t2 = plateau(p, 0.55, 0.95);
    camPos.fromArray(A.pos).lerp(a.fromArray(B.pos), t1).lerp(b.fromArray(C.pos), t2);
    camLook.fromArray(A.look).lerp(a.fromArray(B.look), t1).lerp(b.fromArray(C.look), t2);
    // a slight arc so the move reads as a walk, not a slide
    camPos.y += Math.sin(t1 * Math.PI) * 0.03;
    const fov = A.fov + (B.fov - A.fov) * t1 + (C.fov - B.fov) * t2;
    // portrait screens: lift the bar into the upper half so the copy sits on the dark counter front
    const pf = THREE.MathUtils.clamp((1.25 - camera.aspect) / 0.75, 0, 1);
    camLook.y -= pf * (1.05 + (0.42 - 1.05) * t1 + (0.07 - 0.42) * t2);
    return fov;
  }

  function frame(dt) {
    state.t += state.moving ? dt : 0;
    state.cur += (state.target - state.cur) * (1 - Math.exp(-dt * 5.5));
    if (Math.abs(state.target - state.cur) < 0.0002) state.cur = state.target;
    state.cpx += (state.px - state.cpx) * (1 - Math.exp(-dt * 2.2));
    state.cpy += (state.py - state.cpy) * (1 - Math.exp(-dt * 2.2));
    let fov;
    if (state.view) { const v = VIEWS[state.view]; camPos.fromArray(v.pos); camLook.fromArray(v.look); fov = v.fov; }
    else fov = applyView(state.cur);
    const asp = camera.aspect;
    if (asp < 1.25) fov *= 1 + Math.min(0.75, 1.25 - asp) * 0.3;
    camera.fov = fov;
    camera.position.copy(camPos);
    camera.position.x += state.cpx * 0.05; camera.position.y += -state.cpy * 0.025;
    camera.lookAt(camLook);
    camera.updateProjectionMatrix();

    const t = state.t;
    pools[0].target.position.set(-1.5 + Math.sin(t * 0.21) * 1.5 + state.cpx * 0.5, 1.62 + Math.sin(t * 0.13 + 1) * 0.3, -2.1);
    pools[1].target.position.set(1.5 + Math.sin(t * 0.17 + 2.1) * 1.5 + state.cpx * 0.5, 1.5 + Math.cos(t * 0.11) * 0.34, -2.1);
    const L = state.look; // 0 = amber aperitivo, 1 = late, oxblood
    backlightMat.color.setRGB(1.25 - 0.3 * L, 1.0 - 0.55 * L, 0.8 - 0.5 * L);
    discMat.color.setRGB(1.25, 1.25 - 0.5 * L, 1.25 - 0.6 * L);
    mLiquid.userData.glow.value = 0.3 - 0.08 * L;
    const breathe = 1 + Math.sin(t * 0.6) * 0.03;
    pendants.forEach((p, i) => { p.sp.intensity = (11 - 4 * L) * (1 + Math.sin(t * 0.5 + i * 2) * 0.03); });
    discHalo.material.opacity = discHalo.userData.o * breathe;
    lampHalo.material.opacity = lampHalo.userData.o * (2 - breathe);
    renderer.render(scene, camera);
  }

  function resize() {
    const w = canvas.clientWidth || 1, h = canvas.clientHeight || 1;
    const dpr = Math.min(window.devicePixelRatio || 1, dprCap);
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
  }
  resize();

  return {
    renderer, scene, camera, state, bottleCount,
    frame, resize,
    setProgress(p, immediate = false) { state.target = THREE.MathUtils.clamp(p, 0, 1); if (immediate) state.cur = state.target; },
    setPointer(x, y) { state.px = x; state.py = y; },
    setMoving(v) { state.moving = v; },
    setLook(v) { state.look = v; },
    setView(name) { state.view = name; },
    setMaxDpr(v) { dprCap = v; resize(); },
    settled() { return state.cur === state.target && Math.abs(state.px - state.cpx) < 0.002; },
    dispose() { scene.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); if (scene.environment) scene.environment.dispose(); renderer.dispose(); },
  };
}

function discTexture() {
  return canvasTex(512, 512, (g, w, h) => {
    const gr = g.createRadialGradient(w * 0.42, h * 0.4, 0, w / 2, h / 2, w * 0.52);
    gr.addColorStop(0, '#ffc77a'); gr.addColorStop(0.5, '#f29a3c'); gr.addColorStop(0.85, '#d2641c'); gr.addColorStop(1, '#a8400f');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  });
}
