// Velvet Hour — shared 3D kit: procedural textures, glass and liquid shaders, environment.
import * as THREE from '../vendor/three.velvet.min.js?v=2';
export { THREE };

export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function canvasTex(w, h, draw, { srgb = true, repeat = null } = {}) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
  t.anisotropy = 8;
  return t;
}

// Drawn in a 1024×512 space; `size` is the real width (the far-away woods use half).
export function woodTexture(seed = 7, base = '#4a2a18', dark = '#1e0f08', light = '#8a5630', size = 1024) {
  const r = rng(seed);
  return canvasTex(size, size / 2, (g) => {
    const w = 1024, h = 512;
    g.scale(size / w, size / w);
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    // broad figure
    for (let i = 0; i < 26; i++) {
      const y = r() * h, th = 8 + r() * 46;
      const gr = g.createLinearGradient(0, y - th, 0, y + th);
      const c = r() > 0.5 ? dark : light;
      gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.5, c); gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.globalAlpha = 0.12 + r() * 0.22; g.fillStyle = gr; g.fillRect(0, y - th, w, th * 2);
    }
    // fine grain lines, slightly wavy
    for (let i = 0; i < 520; i++) {
      const y0 = r() * h, amp = 1 + r() * 5, ph = r() * 6.28, fr = 0.004 + r() * 0.01;
      g.globalAlpha = 0.05 + r() * 0.2;
      g.strokeStyle = r() > 0.35 ? dark : light;
      g.lineWidth = 0.5 + r() * 1.3;
      g.beginPath();
      for (let x = 0; x <= w; x += 16) {
        const y = y0 + Math.sin(x * fr + ph) * amp;
        x === 0 ? g.moveTo(x, y) : g.lineTo(x, y);
      }
      g.stroke();
    }
    g.globalAlpha = 1;
  }, { repeat: [1, 1] });
}

export function floorTexture() {
  const r = rng(31);
  return canvasTex(512, 512, (g) => {
    const w = 1024, h = 1024;
    g.scale(0.5, 0.5);
    g.fillStyle = '#120b0f'; g.fillRect(0, 0, w, h);
    const pw = 64, pl = 256;
    for (let row = -2; row < h / pw + 2; row++) {
      for (let col = -1; col < w / pl + 1; col++) {
        const x = col * pl + (row % 2 ? pl / 2 : 0), y = row * pw;
        const v = 14 + r() * 16;
        g.fillStyle = `rgb(${v + 10},${v},${v + 3})`;
        g.fillRect(x + 1, y + 1, pl - 2, pw - 2);
        for (let k = 0; k < 9; k++) {
          g.globalAlpha = 0.08 + r() * 0.1; g.fillStyle = r() > 0.5 ? '#000' : '#4a3030';
          g.fillRect(x + 1, y + 2 + r() * (pw - 4), pl - 2, 1);
        }
        g.globalAlpha = 1;
      }
    }
  }, { repeat: [5, 5] });
}

export function glowTexture(inner = 'rgba(255,255,255,1)', mid = 'rgba(255,255,255,0.25)') {
  return canvasTex(256, 256, (g, w, h) => {
    const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    gr.addColorStop(0, inner); gr.addColorStop(0.25, mid); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  });
}

export function shadowTexture() {
  return canvasTex(128, 128, (g, w, h) => {
    const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    gr.addColorStop(0, 'rgba(0,0,0,0.85)'); gr.addColorStop(0.45, 'rgba(0,0,0,0.4)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  });
}

// Ribbed, back-lit glass panel behind the bottles.
export function backlightTexture() {
  return canvasTex(1024, 512, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, '#2e0f07'); gr.addColorStop(0.5, '#8a4313'); gr.addColorStop(0.88, '#d88734'); gr.addColorStop(1, '#eea552');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 16) {
      const rg = g.createLinearGradient(x, 0, x + 16, 0);
      rg.addColorStop(0, 'rgba(0,0,0,0.42)'); rg.addColorStop(0.5, 'rgba(255,220,160,0.10)'); rg.addColorStop(1, 'rgba(0,0,0,0.42)');
      g.fillStyle = rg; g.fillRect(x, 0, 16, h);
    }
  });
}

// Glass that keeps its highlights: alpha is lifted by fresnel and by specular energy.
export function glassMaterial({ color = 0xffffff, opacity = 0.1, roughness = 0.04, side = THREE.FrontSide, rim = 0.55, envMapIntensity = 1.4 } = {}) {
  const m = new THREE.MeshStandardMaterial({
    color, roughness, metalness: 0, transparent: true, opacity, side, depthWrite: false, envMapIntensity,
  });
  m.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace(
      '#include <opaque_fragment>',
      `float vhFr = pow(1.0 - saturate(abs(dot(normalize(vViewPosition), normal))), 2.6);
       float vhSpec = max(max(outgoingLight.r, outgoingLight.g), outgoingLight.b);
       diffuseColor.a = saturate(diffuseColor.a + vhFr * ${rim.toFixed(3)} + vhSpec * 0.85);
       #include <opaque_fragment>`
    );
  };
  m.customProgramCacheKey = () => 'vhglass' + rim.toFixed(3);
  return m;
}

// Liquid lit "from behind": per-instance/vertex colour drives an inner glow.
export function liquidMaterial({ glow = 0.6, color = 0xffffff, instanced = true } = {}) {
  const m = new THREE.MeshStandardMaterial({ color, roughness: 0.12, metalness: 0 });
  m.userData.glow = { value: glow };
  m.onBeforeCompile = (sh) => {
    sh.uniforms.vhGlow = m.userData.glow;
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float vhGlow;')
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
         float vhNV = saturate(abs(dot(normalize(vViewPosition), normal)));
         totalEmissiveRadiance += diffuseColor.rgb * vhGlow * (0.35 + 0.65 * vhNV * vhNV);`
      );
  };
  m.customProgramCacheKey = () => 'vhliquid';
  return m;
}

// [radius, height] pairs of a turned solid, bottom to top, read back from its mesh.
export function profileOf(geometry) {
  const p = geometry.attributes.position, byY = new Map();
  for (let i = 0; i < p.count; i++) { const y = Math.round(p.getY(i) * 1e5) / 1e5; byY.set(y, Math.max(byY.get(y) || 0, Math.hypot(p.getX(i), p.getZ(i)))); }
  return [...byY].map(([y, r]) => [r, y]).sort((a, b) => a[1] - b[1]);
}

export function radiusAt(profile, y) {
  for (let i = 1; i < profile.length; i++) {
    const a = profile[i - 1], b = profile[i];
    if (y >= a[1] && y <= b[1]) {
      const t = b[1] === a[1] ? 1 : (y - a[1]) / (b[1] - a[1]);
      return a[0] + (b[0] - a[0]) * t;
    }
  }
  return profile[profile.length - 1][0];
}

// A citrus twist: a ribbon swept along a helix.
export function peelGeometry({ turns = 1.6, radius = 0.012, length = 0.07, width = 0.011, steps = 80 } = {}) {
  const pos = [], idx = [], uv = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps, a = t * turns * Math.PI * 2;
    const taper = Math.sin(Math.PI * Math.min(1, t * 1.15 + 0.06)) ** 0.5;
    const cx = Math.cos(a) * radius, cz = Math.sin(a) * radius, cy = (t - 0.5) * length;
    // ribbon across: mostly along the helix axis, rolled a little
    const wx = Math.cos(a) * 0.35, wz = Math.sin(a) * 0.35, wy = 0.94;
    const hw = (width / 2) * taper;
    pos.push(cx - wx * hw, cy - wy * hw, cz - wz * hw, cx + wx * hw, cy + wy * hw, cz + wz * hw);
    uv.push(t, 0, t, 1);
    if (i < steps) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// Small authored light studio, prefiltered: this is what the glass reflects.
export function makeEnvironment(renderer, { warm = 1 } = {}) {
  const s = new THREE.Scene();
  const mk = (w, h, color, pos, look = [0, 0, 0]) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide }));
    m.position.set(...pos); m.lookAt(...look); s.add(m); return m;
  };
  s.add(new THREE.Mesh(new THREE.SphereGeometry(30, 16, 12), new THREE.MeshBasicMaterial({ color: 0x0b0609, side: THREE.BackSide })));
  const C = (r, g, b) => new THREE.Color().setRGB(r * warm, g * warm, b * warm);
  mk(8, 2.2, C(7, 3.6, 1.2), [0, 1.2, -9]);          // back-bar glow
  mk(5, 5, C(3.2, 1.9, 0.9), [0, 9, 1]);             // overhead soft box
  mk(1.2, 7, C(9, 6.5, 3.6), [-9, 2, 3]);            // tall strip, left
  mk(0.8, 5, C(6, 1.2, 1.6), [9, 1, 2]);             // oxblood strip, right
  mk(1.4, 1.4, C(16, 11, 6), [4, 6, 7]);             // small hot key
  mk(0.5, 0.5, C(30, 24, 16), [-3, 4, 8]);           // sparkle
  mk(14, 14, C(0.12, 0.06, 0.05), [0, -6, 0]);       // dim floor bounce
  const pm = new THREE.PMREMGenerator(renderer);
  const rt = pm.fromScene(s, 0.035);
  pm.dispose();
  s.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
  return rt.texture;
}

// Compile every shader of a scene before its first frame. Where the driver can do it in the
// background (KHR_parallel_shader_compile) the page stays responsive meanwhile. Elsewhere each
// distinct material is compiled and linked in a task of its own, so input gets a turn in between.
export async function compileShaders(renderer, scene, camera) {
  if (renderer.extensions.has('KHR_parallel_shader_compile')) { await renderer.compileAsync(scene, camera); return; }
  const seen = new Set(), firsts = [];
  scene.traverse((o) => {
    if (!o.material || o.isLight) return;
    const key = o.material.uuid + (o.isInstancedMesh ? 'i' : '');
    if (!seen.has(key)) { seen.add(key); firsts.push(o); }
  });
  for (const o of firsts) {
    renderer.compile(o, camera, scene);
    const program = renderer.properties.get(o.material).currentProgram;
    if (program) program.getUniforms(); // waits for the link, here instead of in the first frame
    await new Promise((r) => setTimeout(r, 0));
  }
}

export function webglAvailable() {
  try {
    const c = document.createElement('canvas');
    return !!(window.WebGL2RenderingContext && c.getContext('webgl2'));
  } catch (e) { return false; }
}

export const ease = {
  inOut: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  out: (t) => 1 - Math.pow(1 - t, 3),
  outBack: (t) => { const c = 1.7; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); },
  bounce: (t) => {
    const n = 7.5625, d = 2.75;
    if (t < 1 / d) return n * t * t;
    if (t < 2 / d) return n * (t -= 1.5 / d) * t + 0.75;
    if (t < 2.5 / d) return n * (t -= 2.25 / d) * t + 0.9375;
    return n * (t -= 2.625 / d) * t + 0.984375;
  },
};
