// Serein — caustiche d'acqua. Un solo quad, uno shader, nessuna libreria.
// La luce è calcolata come concentrazione di raggi rifratti da una superficie
// d'acqua lenta: intensità = 1 / |det J| della mappa p -> p + k * grad(h).

const VERT = `attribute vec2 a;varying vec2 v;void main(){v=a*.5+.5;gl_Position=vec4(a,0.,1.);}`;

const FRAG = `precision highp float;
varying vec2 v;
uniform float t;
uniform float aspect;
uniform float scale;
uniform float gain;

vec2 hash2(vec2 p){
  vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
  q+=dot(q,q.yzx+33.33);
  return fract((q.xx+q.yz)*q.zy)*2.-1.;
}
// rumore a gradiente con interpolazione quintica: derivate seconde continue,
// quindi nessuna griglia visibile nello jacobiano
float noise(vec2 p){
  vec2 i=floor(p),f=fract(p);
  vec2 u=f*f*f*(f*(f*6.-15.)+10.);
  float a=dot(hash2(i),f);
  float b=dot(hash2(i+vec2(1.,0.)),f-vec2(1.,0.));
  float c=dot(hash2(i+vec2(0.,1.)),f-vec2(0.,1.));
  float d=dot(hash2(i+vec2(1.,1.)),f-vec2(1.,1.));
  return mix(mix(a,b,u.x),mix(c,d,u.x),u.y);
}
const mat2 R1=mat2(.8,.6,-.6,.8);
const mat2 R2=mat2(.28,.96,-.96,.28);
float height(vec2 p){
  float h=noise(p+vec2(t*.045,t*.028));
  h+=.5*noise(R1*p*1.7+vec2(-t*.040,t*.055)+7.3);
  h+=.2*noise(R2*p*3.1+vec2(t*.062,-t*.047)+19.1);
  return h;
}
vec2 refr(vec2 p,float k){
  const float e=.06;
  float h=height(p);
  vec2 g=vec2(height(p+vec2(e,0.))-h,height(p+vec2(0.,e))-h)/e;
  return p+k*g;
}
float light(vec2 p,float k){
  const float d=.05;
  vec2 q=refr(p,k);
  vec2 qx=(refr(p+vec2(d,0.),k)-q)/d;
  vec2 qy=(refr(p+vec2(0.,d),k)-q)/d;
  float det=abs(qx.x*qy.y-qx.y*qy.x);
  return 1./(det+.3);
}
void main(){
  vec2 p=vec2(v.x*aspect,v.y)*scale;
  p+=vec2(.12*sin(t*.07),.1*cos(t*.05));
  float r=light(p,gain);
  float b=light(p,gain*1.035);
  vec3 c=vec3(r,.5*(r+b),b);
  c=max(c-.84,0.)*.6;
  c=c*c/(.3+c)*.95;
  c*=vec3(1.,.985,.94);
  gl_FragColor=vec4(min(c,1.),1.);
}`;

export function createCaustics(canvas, { scale = 3, gain = 0.14, quality = 0.6, maxDpr = 1.5, fps = 30 } = {}) {
  let gl = null;
  try {
    const opts = { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'low-power', preserveDrawingBuffer: false };
    gl = canvas.getContext('webgl', opts) || canvas.getContext('experimental-webgl', opts);
  } catch (e) { gl = null; }
  if (!gl) return null;

  const compile = (type, src) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) || 'shader');
    return s;
  };
  let prog, uT, uA, uS, uG;
  try {
    prog = gl.createProgram();
    gl.attachShader(prog, compile(gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error('link');
    gl.useProgram(prog);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, 'a');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    uT = gl.getUniformLocation(prog, 't');
    uA = gl.getUniformLocation(prog, 'aspect');
    uS = gl.getUniformLocation(prog, 'scale');
    uG = gl.getUniformLocation(prog, 'gain');
  } catch (e) {
    return null;
  }

  let raf = 0, running = false, last = 0, clock = 40, lost = false, frames = 0;
  const frameMs = 1000 / fps;

  function resize() {
    const r = canvas.getBoundingClientRect();
    const k = Math.min(window.devicePixelRatio || 1, maxDpr) * quality;
    const w = Math.max(64, Math.round(r.width * k));
    const h = Math.max(64, Math.round(r.height * k));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
      gl.viewport(0, 0, w, h);
    }
  }
  function draw() {
    if (lost) return;
    gl.uniform1f(uT, clock);
    gl.uniform1f(uA, canvas.width / canvas.height);
    gl.uniform1f(uS, scale);
    gl.uniform1f(uG, gain);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    frames++;
  }
  function loop(now) {
    if (!running) return;
    raf = requestAnimationFrame(loop);
    const dt = now - last;
    if (dt < frameMs - 2) return;
    last = now;
    clock += Math.min(dt, 100) / 1000;
    draw();
  }
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); lost = true; stop(); canvas.dispatchEvent(new CustomEvent('caustics:lost')); });

  function start() {
    if (running || lost) return;
    running = true;
    last = performance.now();
    resize();
    raf = requestAnimationFrame(loop);
  }
  function stop() {
    running = false;
    cancelAnimationFrame(raf);
  }
  resize();
  draw();
  return {
    start, stop, resize: () => { resize(); if (!running) draw(); },
    get running() { return running; },
    get frames() { return frames; },
    // usato solo per generare il fermo immagine statico (img/caustica.webp)
    still(w, h, time) {
      canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h);
      clock = time; draw();
      return canvas.toDataURL('image/png');
    }
  };
}
