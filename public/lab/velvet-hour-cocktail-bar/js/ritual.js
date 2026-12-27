// Velvet Hour — "Il rituale": one glass, built in sequence. No fluid simulation:
// a lathe-turned liquid revealed by a clipping plane, a wobbling surface disc, and highlights.
import {
  THREE, woodTexture, glowTexture, shadowTexture, glassMaterial, lathe, cutProfile, radiusAt,
  roundedBox, peelGeometry, makeEnvironment, ease, rng,
} from './kit.js';

const GLASSES = {
  coupe: {
    outer: [[0.038, 0], [0.036, 0.004], [0.008, 0.009], [0.005, 0.02], [0.005, 0.085], [0.01, 0.094], [0.03, 0.104], [0.048, 0.122], [0.054, 0.142]],
    inner: [[0, 0.097], [0.012, 0.098], [0.03, 0.107], [0.046, 0.124], [0.052, 0.142]], fill: 0.132,
  },
  rocks: {
    outer: [[0, 0], [0.04, 0], [0.042, 0.004], [0.0445, 0.09]],
    inner: [[0, 0.014], [0.037, 0.014], [0.0395, 0.02], [0.042, 0.09]], fill: 0.05,
  },
  highball: {
    outer: [[0, 0], [0.031, 0], [0.033, 0.004], [0.0345, 0.155]],
    inner: [[0, 0.011], [0.0295, 0.011], [0.031, 0.016], [0.0325, 0.155]], fill: 0.128,
  },
  nora: {
    outer: [[0.034, 0], [0.032, 0.004], [0.007, 0.008], [0.0045, 0.02], [0.0045, 0.09], [0.012, 0.1], [0.03, 0.115], [0.0365, 0.14], [0.034, 0.166]],
    inner: [[0, 0.103], [0.012, 0.104], [0.028, 0.117], [0.0345, 0.14], [0.0322, 0.166]], fill: 0.15,
  },
};

export const DRINKS = {
  velluto:     { glass: 'coupe',    color: 0x8a1026, glow: 0xff3040, steps: ['pour', 'peel', 'cherry'],    peel: 0xe0701a },
  ottone:      { glass: 'rocks',    color: 0xb8640f, glow: 0xff9a30, steps: ['pour', 'cube', 'peel'],      peel: 0xe9c53c },
  mezzanotte:  { glass: 'highball', color: 0xcf9d2e, glow: 0xffd070, steps: ['spear', 'pour', 'rosemary'], bubbles: true, opacity: 0.55 },
  senzafretta: { glass: 'nora',     color: 0xc9603a, glow: 0xff8a60, steps: ['pour', 'peel', 'drops'],     peel: 0xf2a25a },
};

export function createRitual(canvas, { maxDpr = 1.75, onStep = () => {}, preserve = false } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: preserve });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.localClippingEnabled = true;

  const BG = 0x150d15;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(BG);
  scene.fog = new THREE.Fog(BG, 0.55, 1.5);
  scene.environment = makeEnvironment(renderer);
  scene.environmentIntensity = 0.7;
  const camera = new THREE.PerspectiveCamera(32, 1, 0.02, 6);

  // ---------- stage
  const wood = woodTexture(23); wood.repeat.set(1.5, 1.5);
  const counter = new THREE.Mesh(new THREE.PlaneGeometry(3, 3), new THREE.MeshStandardMaterial({ color: 0x6e5c52, map: wood, roughness: 0.55, envMapIntensity: 0.4 }));
  counter.rotation.x = -Math.PI / 2; scene.add(counter);
  const glowT = glowTexture(), shadowT = shadowTexture();
  const back = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowT, color: 0xff7a30, transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  back.position.set(0, 0.14, -0.5); back.scale.set(1.1, 1.1, 1); scene.add(back);
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.2), new THREE.MeshBasicMaterial({ map: shadowT, transparent: true, depthWrite: false, opacity: 0.75 }));
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.001; shadow.renderOrder = 1; scene.add(shadow);
  const caustic = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.22), new THREE.MeshBasicMaterial({ map: glowT, transparent: true, depthWrite: false, opacity: 0, blending: THREE.AdditiveBlending }));
  caustic.rotation.x = -Math.PI / 2; caustic.position.set(0.07, 0.002, 0.05); caustic.renderOrder = 2; scene.add(caustic);

  const key = new THREE.SpotLight(0xffc890, 9, 3, 0.5, 0.9, 1.6); key.position.set(-0.55, 0.8, 0.5); key.target.position.set(0, 0.06, 0); scene.add(key, key.target);
  const rim = new THREE.PointLight(0xffe2c0, 1.4, 2, 1.6); rim.position.set(0.4, 0.3, -0.45); scene.add(rim);
  const under = new THREE.PointLight(0xff8040, 0.5, 1, 1.6); under.position.set(0, 0.05, 0.35); scene.add(under);
  scene.add(new THREE.HemisphereLight(0x402030, 0x100808, 0.6));

  // ---------- shared materials / geometry
  const mGlassBack = glassMaterial({ color: 0x15130f, opacity: 0.08, rim: 0.7, envMapIntensity: 1.8, side: THREE.BackSide });
  const mGlassFront = glassMaterial({ color: 0x15130f, opacity: 0.1, rim: 1.0, envMapIntensity: 2.4, side: THREE.FrontSide });
  const mIce = glassMaterial({ color: 0x2c3234, opacity: 0.24, rim: 0.9, roughness: 0.08, envMapIntensity: 2.0, side: THREE.FrontSide });
  const mIceCore = new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.08, roughness: 0.6, depthWrite: false });
  const mBrass = new THREE.MeshStandardMaterial({ color: 0xc49a55, metalness: 1, roughness: 0.25, envMapIntensity: 1.5 });
  const R = rng(404);

  const tweens = new Set();
  let token = 0;
  const tween = (dur, fn, e = ease.inOut, tk = token) => new Promise((res) => {
    if (dur <= 0) { fn(1); res(); return; }
    const tw = { t: 0, dur, fn, e, tk, res }; tweens.add(tw);
  });
  const wait = (d, tk = token) => tween(d, () => {}, (x) => x, tk);

  const built = {};
  function build(id) {
    if (built[id]) return built[id];
    const d = DRINKS[id], G = GLASSES[d.glass];
    const g = new THREE.Group(); g.visible = false; scene.add(g);
    const stem = d.glass === 'coupe' || d.glass === 'nora';
    if (stem && !G.smooth) { G.inner = smooth(G.inner, 26); G.outer = G.outer.slice(0, 5).concat(smooth(G.outer.slice(4), 26).slice(1)); G.smooth = true; }
    const outerGeo = lathe(G.outer, 64);
    const innerGeo = lathe(G.inner, 64);
    const b1 = new THREE.Mesh(outerGeo, mGlassBack); b1.renderOrder = 2;
    const b2 = new THREE.Mesh(innerGeo, mGlassBack); b2.renderOrder = 2;
    const f1 = new THREE.Mesh(outerGeo, mGlassFront); f1.renderOrder = 7;
    g.add(b1, b2, f1);
    // rim highlight ring
    const top = G.outer[G.outer.length - 1];
    const lip = new THREE.Mesh(new THREE.TorusGeometry(top[0], 0.0009, 8, 96), mGlassFront); lip.rotation.x = Math.PI / 2; lip.position.y = top[1]; lip.renderOrder = 7; g.add(lip);

    const plane = new THREE.Plane(new THREE.Vector3(0, -1, 0), 0);
    const col = new THREE.Color(d.color);
    const mLiq = new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.3, roughness: 0.1, transparent: true, opacity: d.opacity || 0.88, depthWrite: false, clippingPlanes: [plane], envMapIntensity: 1.2 });
    const maxFill = G.fill + 0.016;
    const liquid = new THREE.Mesh(lathe(cutProfile(G.inner, maxFill, 0.975), 64), mLiq); liquid.renderOrder = 3; g.add(liquid);
    const mSurf = new THREE.MeshStandardMaterial({ color: col.clone().multiplyScalar(0.8), emissive: col, emissiveIntensity: 0.34, roughness: 0.14, transparent: true, opacity: 0.9, depthWrite: false, envMapIntensity: 0.55 });
    const surf = new THREE.Mesh(new THREE.CircleGeometry(1, 64), mSurf); surf.rotation.x = -Math.PI / 2; surf.renderOrder = 4;
    const surfPivot = new THREE.Group(); surfPivot.add(surf); g.add(surfPivot);
    const stream = new THREE.Mesh(new THREE.CylinderGeometry(0.0022, 0.0034, 1, 10), new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.6, roughness: 0.05, transparent: true, opacity: 0 }));
    stream.renderOrder = 5; g.add(stream);

    const o = { id, d, G, g, plane, liquid, surf, surfPivot, stream, level: 0, base: G.inner[0][1], wob: 0, extras: {} };
    const rimY = top[1], rimR = G.inner[G.inner.length - 1][0];

    if (d.steps.includes('cube') || d.steps.includes('spear')) {
      const spear = d.steps.includes('spear');
      const geo = spear ? roundedBox(0.036, 0.128, 0.036, 0.004) : roundedBox(0.05, 0.05, 0.05, 0.006);
      const ice = new THREE.Group();
      const m = new THREE.Mesh(geo, mIce); m.renderOrder = 6;
      const c = new THREE.Mesh(geo, mIceCore); c.scale.setScalar(0.8); c.renderOrder = 5;
      ice.add(c, m); g.add(ice);
      o.extras.ice = { obj: ice, rest: spear ? o.base + 0.066 : o.base + 0.03, rot: spear ? [0.03, 0.5, -0.04] : [0.14, 0.6, 0.1], rise: spear ? 0 : 0.014 };
    }
    if (d.steps.includes('peel')) {
      const geo = peelGeometry({ turns: 1.5, radius: 0.0105, length: 0.062, width: 0.012 });
      const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: d.peel, roughness: 0.48, side: THREE.DoubleSide, emissive: d.peel, emissiveIntensity: 0.12 }));
      m.position.set(rimR * 0.82, rimY + 0.006, 0.004); m.rotation.set(0.25, 0.5, 1.2);
      g.add(m); o.extras.peel = { obj: m, count: geo.index.count };
    }
    if (d.steps.includes('cherry')) {
      const c = new THREE.Group();
      const pick = new THREE.Mesh(new THREE.CylinderGeometry(0.0009, 0.0009, rimR * 2 + 0.03, 8), mBrass); pick.rotation.z = Math.PI / 2;
      const knob = new THREE.Mesh(new THREE.SphereGeometry(0.003, 12, 10), mBrass); knob.position.x = rimR + 0.015;
      const ch = new THREE.Mesh(new THREE.SphereGeometry(0.0105, 28, 20), new THREE.MeshStandardMaterial({ color: 0x3a0410, roughness: 0.12, envMapIntensity: 1.8, emissive: 0x200008, emissiveIntensity: 0.4 }));
      ch.position.x = -0.006;
      c.add(pick, knob, ch); c.position.set(0, rimY + 0.0015, -0.012); c.rotation.y = 0.35;
      g.add(c); o.extras.cherry = { obj: c, y: c.position.y };
    }
    if (d.steps.includes('rosemary')) {
      const s = new THREE.Group();
      const mR = new THREE.MeshStandardMaterial({ color: 0x3f6a2a, roughness: 0.6, emissive: 0x16300c, emissiveIntensity: 0.5 });
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.0011, 0.0016, 0.13, 6), new THREE.MeshStandardMaterial({ color: 0x4a3a22, roughness: 0.8 })); stem.position.y = 0.065; s.add(stem);
      const needle = new THREE.ConeGeometry(0.0013, 0.016, 5); needle.translate(0, 0.008, 0);
      const n = 54, inst = new THREE.InstancedMesh(needle, mR, n), dm = new THREE.Object3D();
      for (let i = 0; i < n; i++) {
        const t = i / n, a = i * 2.4;
        dm.position.set(0, 0.03 + t * 0.1, 0); dm.rotation.set(0, a, 0); dm.rotateZ(0.75 - t * 0.35); dm.scale.setScalar(0.8 + R() * 0.5 - t * 0.25); dm.updateMatrix(); inst.setMatrixAt(i, dm.matrix);
      }
      s.add(inst); s.position.set(-0.014, 0.05, -0.006); s.rotation.set(0.1, 0, 0.2); s.userData.k = 1.35;
      g.add(s); o.extras.rosemary = { obj: s };
    }
    if (d.steps.includes('drops')) {
      const dr = new THREE.Group();
      const mD = new THREE.MeshStandardMaterial({ color: 0x8a9a2c, emissive: 0x3a4a0c, emissiveIntensity: 0.6, roughness: 0.1 });
      [[-0.008, 0.004], [0.007, 0.009], [0.002, -0.009]].forEach(([x, z]) => { const m = new THREE.Mesh(new THREE.CircleGeometry(0.0034, 20), mD); m.rotation.x = -Math.PI / 2; m.position.set(x, 0, z); m.renderOrder = 5; dr.add(m); });
      g.add(dr); o.extras.drops = { obj: dr };
    }
    if (d.bubbles) {
      const n = 46, inst = new THREE.InstancedMesh(new THREE.SphereGeometry(0.0011, 6, 5), new THREE.MeshBasicMaterial({ color: 0xfff2d0, transparent: true, opacity: 0.75 }), n);
      inst.renderOrder = 5; inst.frustumCulled = false; g.add(inst);
      o.extras.bubbles = { obj: inst, seeds: Array.from({ length: n }, () => [R() * 6.28, 0.005 + R() * 0.022, R(), 0.25 + R() * 0.35]) };
    }
    built[id] = o;
    return o;
  }

  function setLevel(o, y) {
    o.level = y;
    o.plane.constant = y;
    const vis = y > o.base + 0.0015;
    o.liquid.visible = vis; o.surfPivot.visible = vis;
    o.surfPivot.position.y = y;
    const r = radiusAt(o.G.inner, y) * 0.972;
    o.surf.scale.set(r, r, 1);
    if (o.extras.drops) o.extras.drops.obj.position.y = y + 0.0006;
  }
  function reset(o) {
    setLevel(o, o.base); o.wob = 0; o.stream.material.opacity = 0;
    const x = o.extras;
    if (x.ice) x.ice.obj.visible = false;
    if (x.peel) { x.peel.obj.visible = false; x.peel.obj.geometry.setDrawRange(0, 0); }
    if (x.cherry) x.cherry.obj.visible = false;
    if (x.rosemary) x.rosemary.obj.visible = false;
    if (x.drops) x.drops.obj.children.forEach((m) => m.scale.setScalar(0.0001));
    if (x.bubbles) x.bubbles.obj.visible = false;
  }

  const STEP = {
    async pour(o, tk, fast) {
      const from = o.level, to = o.G.fill + (o.extras.ice && o.extras.ice.obj.visible ? o.extras.ice.rise : 0);
      if (!fast) { o.stream.material.opacity = 0; tween(0.25, (t) => { o.stream.material.opacity = t * 0.9; }, ease.out, tk); }
      await tween(fast ? 0 : 1.5, (t) => {
        setLevel(o, from + (to - from) * t);
        o.wob = 0.05 * Math.sin(Math.PI * Math.min(1, t * 1.2));
        const h = 0.36 - o.level; o.stream.scale.set(1, h, 1); o.stream.position.set(0.004, o.level + h / 2, 0);
      }, ease.inOut, tk);
      if (o.extras.bubbles) o.extras.bubbles.obj.visible = true;
      if (!fast) { o.wob = 0.06; await tween(0.3, (t) => { o.stream.material.opacity = 0.9 * (1 - t); }, ease.out, tk); }
      o.stream.material.opacity = 0;
    },
    async ice(o, tk, fast) {
      const x = o.extras.ice; x.obj.visible = true; x.obj.rotation.set(...x.rot);
      const lv = o.level;
      await tween(fast ? 0 : 0.75, (t) => {
        const e = ease.bounce(t);
        x.obj.position.set(0.002, 0.3 + (x.rest - 0.3) * e, 0);
        x.obj.rotation.y = x.rot[1] + (1 - t) * 1.2;
        if (lv > o.base + 0.002) setLevel(o, lv + x.rise * Math.min(1, t * 2.4));
      }, (t) => t, tk);
      o.wob = fast ? 0 : 0.09;
    },
    async peel(o, tk, fast) {
      const x = o.extras.peel; x.obj.visible = true;
      const r0 = x.obj.rotation.x;
      await tween(fast ? 0 : 0.9, (t) => { x.obj.geometry.setDrawRange(0, Math.floor((x.count * t) / 6) * 6); x.obj.rotation.x = r0 + (1 - t) * 1.6; }, ease.out, tk);
      x.obj.rotation.x = r0;
    },
    async cherry(o, tk, fast) {
      const x = o.extras.cherry; x.obj.visible = true;
      await tween(fast ? 0 : 0.7, (t) => { x.obj.position.y = x.y + (1 - ease.bounce(t)) * 0.09; x.obj.rotation.y = 0.35 + (1 - t) * 0.8; }, (t) => t, tk);
    },
    async rosemary(o, tk, fast) {
      const x = o.extras.rosemary; x.obj.visible = true;
      await tween(fast ? 0 : 0.8, (t) => { const s = Math.max(0.0001, ease.outBack(t)) * x.obj.userData.k; x.obj.scale.set(s, s, s); x.obj.rotation.z = 0.2 + (1 - t) * 0.5; }, (t) => t, tk);
      o.wob = fast ? 0 : 0.04;
    },
    async drops(o, tk, fast) {
      const x = o.extras.drops;
      for (const m of x.obj.children) {
        await tween(fast ? 0 : 0.28, (t) => m.scale.setScalar(Math.max(0.0001, ease.outBack(t))), (t) => t, tk);
        if (!fast) { o.wob = Math.max(o.wob, 0.025); await wait(0.12, tk); }
      }
    },
  };
  STEP.cube = STEP.ice; STEP.spear = STEP.ice;

  let current = null;
  const state = { t: 0, px: 0, cpx: 0, py: 0, cpy: 0, moving: true, dirty: true };

  async function run(o, tk, fast) {
    reset(o);
    onStep(o.id, -1);
    for (let i = 0; i < o.d.steps.length; i++) {
      if (tk !== token) return;
      onStep(o.id, i);
      await STEP[o.d.steps[i]](o, tk, fast);
      if (tk !== token) return;
      if (!fast) await wait(0.28, tk);
    }
    if (tk === token) onStep(o.id, o.d.steps.length);
  }

  async function select(id, { instant = false } = {}) {
    const tk = ++token;
    tweens.forEach((tw) => { if (tw.tk !== tk) { tweens.delete(tw); tw.res(); } });
    const next = build(id), prev = current;
    current = next;
    Object.values(built).forEach((o) => { if (o !== next && o !== prev) o.g.visible = false; });
    const gc = new THREE.Color(next.d.glow);
    const c0 = back.material.color.clone(), k0 = caustic.material.opacity;
    caustic.material.color.copy(gc);
    reset(next); next.g.visible = true;
    state.dirty = true;
    if (instant) {
      if (prev && prev !== next) prev.g.visible = false;
      next.g.position.x = 0; back.material.color.copy(gc).lerp(new THREE.Color(0xff7a30), 0.5); caustic.material.opacity = 0.22;
      await run(next, tk, true);
      return;
    }
    if (prev && prev !== next) {
      next.g.position.x = 0.5;
      await tween(0.55, (t) => {
        prev.g.position.x = -0.5 * t; next.g.position.x = 0.5 * (1 - t);
        back.material.color.copy(c0).lerp(gc.clone().lerp(new THREE.Color(0xff7a30), 0.5), t);
        caustic.material.opacity = k0 * (1 - t);
      }, ease.inOut, tk);
      if (tk !== token) return;
      prev.g.visible = false; prev.g.position.x = 0;
    } else { next.g.position.x = 0; back.material.color.copy(gc).lerp(new THREE.Color(0xff7a30), 0.5); }
    tween(1.6, (t) => { caustic.material.opacity = 0.22 * t; }, ease.out, tk);
    await run(next, tk, false);
  }

  const dm = new THREE.Object3D();
  function frame(dt) {
    dt = Math.min(dt, 0.05);
    state.t += dt;
    tweens.forEach((tw) => {
      tw.t += dt; const k = Math.min(1, tw.t / tw.dur);
      if (tw.tk === token) tw.fn(tw.e(k));
      if (k >= 1 || tw.tk !== token) { tweens.delete(tw); tw.res(); }
    });
    state.cpx += (state.px - state.cpx) * (1 - Math.exp(-dt * 3));
    state.cpy += (state.py - state.cpy) * (1 - Math.exp(-dt * 3));
    const drift = state.moving ? Math.sin(state.t * 0.25) * 0.22 : 0;
    const a = drift + state.cpx * 0.5;
    const asp = camera.aspect;
    const dist = asp < 0.7 ? 0.6 : 0.5;
    camera.position.set(Math.sin(a) * dist, 0.185 - state.cpy * 0.04, Math.cos(a) * dist);
    camera.lookAt(0, 0.1, 0);
    if (current) {
      const o = current;
      o.wob *= Math.exp(-dt * 1.6);
      o.surfPivot.rotation.x = Math.sin(state.t * 9) * o.wob;
      o.surfPivot.rotation.z = Math.cos(state.t * 7.3) * o.wob * 0.8;
      const bub = o.extras.bubbles;
      if (bub && bub.obj.visible) {
        const span = Math.max(0.001, o.level - o.base - 0.004);
        bub.seeds.forEach((s, i) => {
          const k = (s[2] + state.t * s[3] * (state.moving ? 1 : 0)) % 1;
          dm.position.set(Math.cos(s[0] + k * 2) * s[1], o.base + 0.002 + k * span, Math.sin(s[0] + k * 2) * s[1]);
          dm.scale.setScalar(0.6 + k * 0.9); dm.updateMatrix(); bub.obj.setMatrixAt(i, dm.matrix);
        });
        bub.obj.instanceMatrix.needsUpdate = true;
      }
      shadow.position.x = o.g.position.x;
    }
    renderer.render(scene, camera);
    state.dirty = false;
  }

  function resize() {
    const w = canvas.clientWidth || 1, h = canvas.clientHeight || 1;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
    state.dirty = true;
  }
  resize();

  return {
    renderer, state, frame, resize, select,
    replay() { if (current) return select(current.id); },
    busy() { return tweens.size > 0 || (current && current.wob > 0.002) || state.dirty; },
    setPointer(x, y) { state.px = x; state.py = y; },
    setMoving(v) { state.moving = v; },
    dispose() { renderer.dispose(); },
  };
}

function smooth(profile, n) {
  const c = new THREE.SplineCurve(profile.map((p) => new THREE.Vector2(p[0], p[1])));
  return c.getPoints(n).map((v, i, arr) => [i === 0 ? profile[0][0] : Math.max(0, v.x), i ? Math.max(v.y, arr[i - 1].y) : v.y]);
}
