/* Oddform — "Piega": one folded sheet, five behaviours.
   Hand-written WebGL2, no library. A single parametric strip is deformed in the
   vertex shader; five shape functions are blended by weights, so moving between
   project cards re-folds the same piece of paper instead of swapping models.
   The canvas is fixed to the viewport and the sculpture is anchored to DOM
   "slots" (elements with [data-slot]); all content lives in the DOM. */

const VERT = `#version 300 es
precision highp float;
layout(location=0) in vec2 aUv;
uniform float uW[5];
uniform float uTime;
uniform float uFold;
uniform float uTwist;
uniform mat3 uRot;
uniform vec2 uView;     // viewport px
uniform vec3 uAnchor;   // cx, cy, px-per-unit
out vec3 vPos;
out vec3 vNrm;
out vec2 vUv;
const float PI = 3.14159265;

vec3 rotX(vec3 p, float a){ float c=cos(a), s=sin(a); return vec3(p.x, c*p.y-s*p.z, s*p.y+c*p.z); }
vec3 rotZ(vec3 p, float a){ float c=cos(a), s=sin(a); return vec3(c*p.x-s*p.y, s*p.x+c*p.y, p.z); }
float tri(float x){ return asin(sin(x*PI)*0.992)/(PI*0.5); }

// 0 — Piega: a pleated strip, bent into an arc and twisted until it shows its reverse
vec3 sPiega(float a, float b){
  float th = a*1.05;
  float r = 1.25 + b*0.6;
  float z = tri(a*6.0 + 0.5) * 0.13 * (0.75 + 0.35*b) * (1.0 + uFold*0.5);
  vec3 p = vec3(r*sin(th), r*cos(th) - 1.05, z);
  p = rotX(p, a*1.35 + 0.25 + uTwist*0.6 + sin(uTime*0.35)*0.1);
  return p;
}
// 1 — Anello: a ring with one full twist
vec3 sAnello(float a, float b){
  float th = a*PI;
  float ph = th + uTime*0.22 + uTwist;
  float w = 0.44 + 0.05*sin(th*3.0);
  float rr = 1.06 + b*w*cos(ph);
  return vec3(rr*cos(th), rr*sin(th), b*w*sin(ph));
}
// 2 — Rotolo: a loose coil, like a shaving off a plane
vec3 sRotolo(float a, float b){
  float s = (a+1.0)*0.5;
  float th = s*2.2*2.0*PI + uTwist*0.5 + 0.4;
  float r = 0.3 + 0.95*s + 0.03*sin(uTime*0.5 + s*4.0);
  vec3 p = vec3(r*cos(th), b*0.3 + (s-0.5)*0.75*(1.0+uFold*0.3), r*sin(th));
  return rotX(p, 1.12);
}
// 3 — Onda: a travelling surface
vec3 sOnda(float a, float b){
  float y = sin(a*3.3 + b*1.25 + uTime*0.55)*0.27*(1.0+uFold*0.3) + sin(a*1.35 - b*0.6 - uTime*0.33)*0.2;
  vec3 p = vec3(a*1.55, y, b*1.02);
  p = rotX(p, 0.98 + uTwist*0.25);
  return rotZ(p, -0.12);
}
// 4 — Lettera: a sheet folded in thirds, never quite closed
vec3 sLettera(float a, float b){
  float f = 1.2 + 0.16*sin(uTime*0.4) + uFold*0.25;
  float h = 1.0/3.0;
  float L = 1.45;
  float y, z;
  if (a > h)       { float d=(a-h)*L; y = h*L + d*cos(f);  z = d*sin(f); }
  else if (a < -h) { float d=(a+h)*L; y = -h*L + d*cos(f); z = d*sin(f); }
  else             { y = a*L; z = 0.0; }
  vec3 p = vec3(-b*0.98, y, z);
  return rotX(p, uTwist*0.3);
}
vec3 shape(float a, float b){
  vec3 p = vec3(0.0);
  if (uW[0] > 0.0005) p += uW[0]*sPiega(a,b);
  if (uW[1] > 0.0005) p += uW[1]*sAnello(a,b);
  if (uW[2] > 0.0005) p += uW[2]*sRotolo(a,b);
  if (uW[3] > 0.0005) p += uW[3]*sOnda(a,b);
  if (uW[4] > 0.0005) p += uW[4]*sLettera(a,b);
  return p;
}
void main(){
  float a = aUv.x, b = aUv.y;
  const float e = 0.006;
  vec3 p  = shape(a,b);
  vec3 pa = shape(a+e,b) - shape(a-e,b);
  vec3 pb = shape(a,b+e) - shape(a,b-e);
  vec3 n = normalize(cross(pa,pb));
  p = uRot*p; n = uRot*n;
  vPos = p; vNrm = n; vUv = aUv;
  float persp = 1.0/(1.0 - p.z*0.13);
  vec2 px = vec2(uAnchor.x + p.x*uAnchor.z*persp, uAnchor.y - p.y*uAnchor.z*persp);
  gl_Position = vec4(px.x/uView.x*2.0-1.0, 1.0-px.y/uView.y*2.0, -p.z*0.22, 1.0);
}`;

const FRAG = `#version 300 es
precision highp float;
in vec3 vPos;
in vec3 vNrm;
in vec2 vUv;
uniform vec3 uFront;
uniform vec3 uBack;
uniform vec3 uInk;
uniform float uAlpha;
uniform float uHatch;
out vec4 o;
float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)))*43758.5453); }
void main(){
  vec3 n = normalize(vNrm);
  bool back = n.z < 0.0;
  if (back) n = -n;
  vec3 L = normalize(vec3(-0.45, 0.72, 0.62));
  float nl = dot(n, L);
  // printed, not rendered: three flat tones; the darkest is a hatch, not a darker ink
  float t1 = smoothstep(0.08, 0.15, nl);
  float t2 = smoothstep(0.5, 0.57, nl);
  vec3 base = back ? uBack : uFront;
  vec3 col = base * (0.8 + 0.1*t1 + 0.1*t2);
  float hd = (gl_FragCoord.x + gl_FragCoord.y) / uHatch;
  float hl = 1.0 - smoothstep(0.23, 0.34, abs(fract(hd) - 0.5));
  if (!back) col = mix(col, mix(base*0.3, uInk, 0.5), hl*(1.0 - t1)*0.9);
  else col *= 0.82 + 0.18*t1;
  col = mix(col, vec3(1.0), 0.08*smoothstep(0.8, 0.98, nl));
  // ruled lines on the reverse side
  if (back) {
    float g = vUv.x*26.0;
    float fw = fwidth(g);
    float d = abs(fract(g) - 0.5);
    float line = 1.0 - smoothstep(0.05, 0.05 + fw*1.2, d);
    col = mix(col, uInk, line*0.85);
  }
  // inked edge
  float eb = 1.0 - abs(vUv.y);
  float ea = 1.0 - abs(vUv.x);
  float fe = fwidth(vUv.y)*1.5;
  float edge = 1.0 - smoothstep(0.022, 0.022+fe, eb);
  edge = max(edge, 1.0 - smoothstep(0.006, 0.006+fwidth(vUv.x)*1.5, ea));
  col = mix(col, uInk, edge*0.9);
  col += (hash(gl_FragCoord.xy) - 0.5)*0.035;
  o = vec4(col*uAlpha, uAlpha);
}`;

const PALETTE = {
  paper: [0.957, 0.953, 0.937],
  cobalt: [0.161, 0.239, 1.0],
  ink: [0.094, 0.094, 0.094],
  orange: [0.969, 0.424, 0.2],
};

// resting orientation per shape: [rx, ry, rz]
const POSE = [
  [-0.32, 0.5, -0.3],
  [-0.95, 0.35, 0.2],
  [-0.12, -0.5, 0.1],
  [-0.1, 0.42, -0.08],
  [-0.85, -0.6, 0.3],
];

const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const lerp = (a, b, t) => a + (b - a) * t;

function rotMatrix(rx, ry, rz) {
  const cx = Math.cos(rx), sx = Math.sin(rx);
  const cy = Math.cos(ry), sy = Math.sin(ry);
  const cz = Math.cos(rz), sz = Math.sin(rz);
  // R = Rx * Ry * Rz, column-major
  return new Float32Array([
    cy * cz, sx * sy * cz + cx * sz, -cx * sy * cz + sx * sz,
    -cy * sz, -sx * sy * sz + cx * cz, cx * sy * sz + sx * cz,
    sy, -sx * cy, cx * cy,
  ]);
}

function compile(gl, type, src) {
  const s = gl.createShader(type);
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    const log = gl.getShaderInfoLog(s);
    gl.deleteShader(s);
    throw new Error(log);
  }
  return s;
}

export function createSculpture(canvas, { continuous = true, maxDpr = 1.75, instant = false } = {}) {
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: 'high-performance' });
  if (!gl) return null;

  let prog;
  try {
    prog = gl.createProgram();
    gl.attachShader(prog, compile(gl, gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, compile(gl, gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
  } catch (err) {
    console.warn('Oddform sculpture disabled:', err.message);
    return null;
  }
  gl.useProgram(prog);

  // strip mesh in (a,b) ∈ [-1,1]²
  const NA = 240, NB = 56;
  const verts = new Float32Array((NA + 1) * (NB + 1) * 2);
  let k = 0;
  for (let j = 0; j <= NB; j++) for (let i = 0; i <= NA; i++) { verts[k++] = (i / NA) * 2 - 1; verts[k++] = (j / NB) * 2 - 1; }
  const idx = new Uint16Array(NA * NB * 6);
  k = 0;
  for (let j = 0; j < NB; j++) for (let i = 0; i < NA; i++) {
    const p = j * (NA + 1) + i;
    idx[k++] = p; idx[k++] = p + 1; idx[k++] = p + NA + 1;
    idx[k++] = p + 1; idx[k++] = p + NA + 2; idx[k++] = p + NA + 1;
  }
  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, verts, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);

  const U = {};
  for (const n of ['uW', 'uTime', 'uFold', 'uTwist', 'uRot', 'uView', 'uAnchor', 'uFront', 'uBack', 'uInk', 'uAlpha', 'uHatch']) U[n] = gl.getUniformLocation(prog, n);

  gl.enable(gl.DEPTH_TEST);
  gl.clearColor(0, 0, 0, 0);

  const state = {
    w: new Float32Array([1, 0, 0, 0, 0]),
    from: new Float32Array([1, 0, 0, 0, 0]),
    shape: 0,
    morphStart: -1,
    pose: POSE[0].slice(), poseFrom: POSE[0].slice(),
    colors: { front: PALETTE.cobalt.slice(), back: PALETTE.orange.slice(), ink: PALETTE.ink.slice() },
    colorTarget: { front: PALETTE.cobalt, back: PALETTE.orange, ink: PALETTE.ink },
    slot: null, prevSlot: null, slotStart: -1,
    anchor: null,
    alpha: 0, alphaTarget: 0,
    px: 0, py: 0, tx: 0, ty: 0,
    time: 2.4, last: 0,
    dirty: true, running: false, visible: true,
    continuous,
    frozenTime: null,
  };
  const MORPH = instant ? 0.001 : 1.15, TRAVEL = instant ? 0.001 : 0.95;
  let W = 0, H = 0, dpr = 1;

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
    W = window.innerWidth; H = window.innerHeight;
    const cw = Math.round(W * dpr), ch = Math.round(H * dpr);
    if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }
    gl.viewport(0, 0, cw, ch);
    invalidate();
  }

  function slotRect(el) {
    if (!el || !el.isConnected) return null;
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height) return null;
    const scale = parseFloat(el.dataset.scale || '1');
    return { cx: r.left + r.width / 2, cy: r.top + r.height / 2, s: Math.min(r.width, r.height) * 0.31 * scale, top: r.top, bottom: r.bottom };
  }

  function pickSlot() {
    const slots = document.querySelectorAll('[data-slot]');
    let best = null, bestD = Infinity;
    for (const el of slots) {
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) continue;
      if (r.bottom < -H * 0.15 || r.top > H * 1.15) continue;
      const d = Math.abs(r.top + r.height / 2 - H / 2) - (el === state.slot ? H * 0.12 : 0);
      if (d < bestD) { bestD = d; best = el; }
    }
    return best;
  }

  function readSlot(el, now) {
    const shape = parseInt(el.dataset.shape || '0', 10);
    if (shape !== state.shape) {
      state.from.set(state.w);
      state.poseFrom = state.pose.slice();
      state.shape = shape;
      state.morphStart = now;
    }
    const c = (el.dataset.colors || 'cobalt,orange,ink').split(',');
    state.colorTarget = { front: PALETTE[c[0]] || PALETTE.cobalt, back: PALETTE[c[1]] || PALETTE.orange, ink: PALETTE[c[2]] || PALETTE.ink };
  }

  function frame(ts) {
    state.running = false;
    const now = ts / 1000;
    const dt = Math.min(0.05, state.last ? now - state.last : 0.016);
    state.last = now;
    if (state.continuous) state.time += dt;
    let active = false;

    // slot
    const slot = pickSlot();
    if (slot !== state.slot) {
      if (state.slot && slot && state.anchor) { state.prevAnchorFrozen = { ...state.anchor }; state.prevSlot = state.slot; state.slotStart = now; }
      else { state.slotStart = -1; }
      state.slot = slot;
    }
    if (slot) readSlot(slot, now);
    state.alphaTarget = slot ? 1 : 0;
    const target = slotRect(slot);
    if (target) {
      if (state.slotStart >= 0) {
        const t = Math.min(1, (now - state.slotStart) / TRAVEL);
        const e = ease(t);
        const prev = slotRect(state.prevSlot) || state.prevAnchorFrozen;
        state.anchor = { cx: lerp(prev.cx, target.cx, e), cy: lerp(prev.cy, target.cy, e), s: lerp(prev.s, target.s, e) };
        if (t >= 1) state.slotStart = -1; else active = true;
      } else state.anchor = { cx: target.cx, cy: target.cy, s: target.s };
    }

    // morph
    let spin = 0;
    if (state.morphStart >= 0) {
      const t = Math.min(1, (now - state.morphStart) / MORPH);
      const e = ease(t);
      for (let i = 0; i < 5; i++) state.w[i] = lerp(state.from[i], i === state.shape ? 1 : 0, e);
      for (let i = 0; i < 3; i++) state.pose[i] = lerp(state.poseFrom[i], POSE[state.shape][i], e);
      spin = Math.sin(Math.PI * e) * 0.9;
      if (t >= 1) state.morphStart = -1; else active = true;
    }

    // colours, alpha, pointer
    const kc = 1 - Math.pow(0.002, dt);
    for (const key of ['front', 'back', 'ink']) for (let i = 0; i < 3; i++) {
      const d = state.colorTarget[key][i] - state.colors[key][i];
      if (Math.abs(d) > 0.002) { state.colors[key][i] += d * kc; active = true; } else state.colors[key][i] = state.colorTarget[key][i];
    }
    const da = state.alphaTarget - state.alpha;
    if (Math.abs(da) > 0.004) { state.alpha += da * (1 - Math.pow(0.0005, dt)); active = true; } else state.alpha = state.alphaTarget;
    const kp = 1 - Math.pow(0.02, dt);
    if (Math.abs(state.tx - state.px) + Math.abs(state.ty - state.py) > 0.002) { state.px += (state.tx - state.px) * kp; state.py += (state.ty - state.py) * kp; active = true; }

    // draw
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    if (state.anchor && state.alpha > 0.004) {
      const t = state.frozenTime != null ? state.frozenTime : state.time;
      const wob = state.continuous ? 1 : 0;
      const rx = state.pose[0] + state.py * 0.28 + Math.sin(t * 0.31) * 0.05 * wob;
      const ry = state.pose[1] + state.px * 0.42 + Math.sin(t * 0.23) * 0.09 * wob + spin;
      const rz = state.pose[2] + Math.sin(t * 0.17) * 0.03 * wob;
      gl.uniform1fv(U.uW, state.w);
      gl.uniform1f(U.uTime, t);
      gl.uniform1f(U.uFold, state.py * -0.8);
      gl.uniform1f(U.uTwist, state.px * 0.55);
      gl.uniformMatrix3fv(U.uRot, false, rotMatrix(rx, ry, rz));
      gl.uniform2f(U.uView, W, H);
      gl.uniform3f(U.uAnchor, state.anchor.cx, state.anchor.cy, state.anchor.s);
      gl.uniform3fv(U.uFront, state.colors.front);
      gl.uniform3fv(U.uBack, state.colors.back);
      gl.uniform3fv(U.uInk, state.colors.ink);
      gl.uniform1f(U.uAlpha, state.alpha);
      gl.uniform1f(U.uHatch, 5.5 * dpr);
      gl.drawElements(gl.TRIANGLES, idx.length, gl.UNSIGNED_SHORT, 0);
    }

    state.dirty = false;
    const idle = state.continuous && slot && state.visible;
    if (active || idle) request();
  }

  function request() {
    if (state.running || !state.visible) return;
    state.running = true;
    requestAnimationFrame(frame);
  }
  function invalidate() { state.dirty = true; state.last = 0; request(); }

  const onScroll = () => { if (!state.running) invalidate(); };
  const onPointer = (e) => {
    if (e.pointerType && e.pointerType !== 'mouse') return;
    state.tx = (e.clientX / W) * 2 - 1;
    state.ty = (e.clientY / H) * 2 - 1;
    if (!state.running) request();
  };
  const onVis = () => { state.visible = !document.hidden; if (state.visible) invalidate(); };
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', resize);
  window.addEventListener('pointermove', onPointer, { passive: true });
  document.addEventListener('visibilitychange', onVis);
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); document.documentElement.classList.remove('gl'); });

  resize();

  return {
    invalidate,
    setContinuous(v) { state.continuous = v; invalidate(); },
    // for stills: jump straight to a shape with no animation
    snap(shape, time = 2.4) {
      state.shape = shape; state.morphStart = -1;
      for (let i = 0; i < 5; i++) state.w[i] = i === shape ? 1 : 0;
      state.pose = POSE[shape].slice();
      state.frozenTime = time;
      invalidate();
    },
  };
}
