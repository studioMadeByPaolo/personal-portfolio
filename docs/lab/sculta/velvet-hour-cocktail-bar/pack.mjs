// Repack a Sculta GLB for the page: one node per part at its own origin, positions as
// normalised int16 (KHR_mesh_quantization), triangle lists turned into triangle strips, every
// "extras" block dropped. Normals are left out: Sculta has already split the vertices along
// every hard edge, so the page gets the same shading back by averaging face normals per vertex
// (js/glb.js). The result is plain glTF 2.0 that needs no decoder; a viewer that does not
// compute smooth normals will show it faceted. Usage: node pack.mjs in.glb out.glb [-v]
import fs from 'node:fs';

const [src, dst, verbose] = process.argv.slice(2);
const glb = fs.readFileSync(src);
const jsonLen = glb.readUInt32LE(12);
const gltf = JSON.parse(glb.subarray(20, 20 + jsonLen));
const bin = glb.subarray(20 + jsonLen + 8);

const read = (i) => {
  const a = gltf.accessors[i], v = gltf.bufferViews[a.bufferView];
  const n = a.count * { SCALAR: 1, VEC3: 3 }[a.type];
  const T = { 5126: Float32Array, 5123: Uint16Array, 5125: Uint32Array }[a.componentType];
  if (!T || v.byteStride) throw new Error(`unsupported accessor ${i}`);
  const at = bin.byteOffset + (v.byteOffset || 0) + (a.byteOffset || 0);
  return new T(bin.buffer.slice(at, at + n * T.BYTES_PER_ELEMENT));
};

const out = { asset: { version: '2.0', generator: `${gltf.asset.generator} + pack.mjs` }, extensionsUsed: ['KHR_mesh_quantization'], extensionsRequired: ['KHR_mesh_quantization'], scene: 0, scenes: [{ nodes: [] }], nodes: [], meshes: [], materials: [], accessors: [], bufferViews: [], buffers: [] };
const P = [], I = [];   // positions and strip indices of every part, back to back

// Greedy strips: walk from triangle to triangle across the newest edge, join strips with
// repeated indices (degenerate triangles) and keep the winding by padding odd joins. Which edge
// of the seed the walk leaves by decides whether it runs along a ring, along the profile or in
// a spiral, so every fixed choice is tried for the whole mesh, from several starting triangles, and the
// shortest result wins.
function stripify(idx) {
  const nt = idx.length / 3, edge = new Map();
  const key = (a, b) => a * 65536 + b;
  for (let t = 0; t < nt; t++) for (let k = 0; k < 3; k++) edge.set(key(idx[t * 3 + k], idx[t * 3 + (k + 1) % 3]), t);
  const third = (t, a, b) => { for (let k = 0; k < 3; k++) { const v = idx[t * 3 + k]; if (v !== a && v !== b) return v; } return -1; };
  const walk = (t0, r, used) => {
    const s = [idx[t0 * 3 + r], idx[t0 * 3 + (r + 1) % 3], idx[t0 * 3 + (r + 2) % 3]], seen = [t0];
    used[t0] = 1;
    for (;;) {
      const n = s.length, a = s[n - 2], b = s[n - 1];
      // the next triangle shares edge a-b and must wind (b,a,x) when n is odd, (a,b,x) when even
      const t = n % 2 ? edge.get(key(b, a)) : edge.get(key(a, b));
      if (t === undefined || used[t]) break;
      used[t] = 1; seen.push(t); s.push(third(t, a, b));
    }
    return { s, seen };
  };
  const build = (even, odd, from, top) => {
    const used = new Uint8Array(nt), out = [];
    // long runs first: a short strip taken early would cut the long ones into pieces
    for (let least = top; least >= 1; least = least > 1 ? Math.max(1, least >> 1) : 0) for (let i = 0; i < nt; i++) {
      const t0 = (i + from) % nt;
      if (used[t0]) continue;
      let best = null;
      for (const r of [t0 % 2 ? odd : even, 0, 1, 2]) {
        const c = walk(t0, r, used);
        for (const t of c.seen) used[t] = 0;
        if (!best || c.s.length > best.s.length) best = c;
        if (least > 1) break;   // leftovers at the end take whichever rotation is longest
      }
      if (best.seen.length < least) continue;
      for (const t of best.seen) used[t] = 1;
      if (out.length) { out.push(out[out.length - 1], best.s[0]); if (out.length % 2) out.push(best.s[0]); }
      out.push(...best.s);
    }
    return out;
  };
  let best = null;
  for (let even = 0; even < 3; even++) for (let odd = 0; odd < 3; odd++) for (let k = 0; k < 8; k++) for (const top of [96, 40, 16]) {
    const o = build(even, odd, 2 * Math.floor((nt * k) / 16), top);
    if (!best || o.length < best.length) best = o;
  }
  return best;
}
function checkStrip(strip, idx) {   // the strip must reproduce exactly the same set of wound triangles
  const norm = (a, b, c) => (a <= b && a <= c ? [a, b, c] : b <= a && b <= c ? [b, c, a] : [c, a, b]).join(',');
  const want = new Map(), got = new Map();
  for (let t = 0; t < idx.length; t += 3) { const k = norm(idx[t], idx[t + 1], idx[t + 2]); want.set(k, (want.get(k) || 0) + 1); }
  for (let i = 0; i + 2 < strip.length; i++) {
    const [a, b, c] = i % 2 ? [strip[i + 1], strip[i], strip[i + 2]] : [strip[i], strip[i + 1], strip[i + 2]];
    if (a === b || b === c || a === c) continue;
    const k = norm(a, b, c); got.set(k, (got.get(k) || 0) + 1);
  }
  if (want.size !== got.size) return false;
  for (const [k, v] of want) if (got.get(k) !== v) return false;
  return true;
}

for (const m of gltf.materials) {
  const { name, pbrMetallicRoughness, emissiveFactor, alphaMode, extensions } = m;
  const round = (a) => a.map((x) => +x.toFixed(4));
  const p = pbrMetallicRoughness;
  const o = { name, pbrMetallicRoughness: { baseColorFactor: round(p.baseColorFactor), metallicFactor: +p.metallicFactor.toFixed(3), roughnessFactor: +p.roughnessFactor.toFixed(3) } };
  if (emissiveFactor) o.emissiveFactor = round(emissiveFactor);
  if (alphaMode) o.alphaMode = alphaMode;
  if (extensions) { o.extensions = extensions; for (const e of Object.keys(extensions)) if (!out.extensionsUsed.includes(e)) out.extensionsUsed.push(e); }
  out.materials.push(o);
}

let verts = 0, tris = 0;
for (const node of [...gltf.nodes].sort((a, b) => a.name.localeCompare(b.name))) {
  if (node.mesh === undefined) continue;
  const prims = gltf.meshes[node.mesh].primitives;
  if (prims.length !== 1 || (prims[0].mode ?? 4) !== 4) throw new Error(`${node.name}: expected one triangle primitive`);
  const prim = prims[0];
  const pos = read(prim.attributes.POSITION), idx = read(prim.indices);
  const n = pos.length / 3;
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < pos.length; i++) { min[i % 3] = Math.min(min[i % 3], pos[i]); max[i % 3] = Math.max(max[i % 3], pos[i]); }
  // one scale for the three axes, so the node transform leaves the normals alone
  const centre = min.map((v, k) => (v + max[k]) / 2), scale = Math.max(...max.map((v, k) => (v - min[k]) / 2)) || 1;
  const q = new Int16Array(n * 4);
  const qmin = [32767, 32767, 32767], qmax = [-32767, -32767, -32767];
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) {
    const v = Math.round(((pos[i * 3 + k] - centre[k]) / scale) * 32767);
    q[i * 4 + k] = v; qmin[k] = Math.min(qmin[k], v); qmax[k] = Math.max(qmax[k], v);
  }
  if (n > 65535) throw new Error(`${node.name}: too many vertices for 16-bit indices`);
  const strip = stripify(idx);
  if (!checkStrip(strip, idx)) throw new Error(`${node.name}: strip does not match the triangle list`);
  const a0 = out.accessors.length;
  out.accessors.push(
    { bufferView: 0, byteOffset: P.length * 2, componentType: 5122, normalized: true, count: n, type: 'VEC3', min: qmin.map((v) => +(v / 32767).toFixed(5)), max: qmax.map((v) => +(v / 32767).toFixed(5)) },
    { bufferView: 1, byteOffset: I.length * 2, componentType: 5123, count: strip.length, type: 'SCALAR' },
  );
  for (const v of q) P.push(v); for (const v of strip) I.push(v);
  out.meshes.push({ primitives: [{ attributes: { POSITION: a0 }, indices: a0 + 1, material: prim.material, mode: 5 }] });
  const sc = +scale.toFixed(6);
  out.nodes.push({ name: node.name, mesh: out.meshes.length - 1, translation: centre.map((v) => +v.toFixed(6)), scale: [sc, sc, sc] });
  out.scenes[0].nodes.push(out.nodes.length - 1);
  verts += n; tris += idx.length / 3;
  if (verbose) console.log(`  ${node.name.padEnd(18)} ${String(n).padStart(5)} v ${String(idx.length / 3).padStart(5)} t ${String(strip.length).padStart(5)} strip`);
}

const pad4 = (b) => Buffer.concat([b, Buffer.alloc((4 - (b.length % 4)) % 4)]);
const bp = pad4(Buffer.from(Int16Array.from(P).buffer)), bi = pad4(Buffer.from(Uint16Array.from(I).buffer));
out.bufferViews.push(
  { buffer: 0, byteOffset: 0, byteLength: bp.length, byteStride: 8, target: 34962 },
  { buffer: 0, byteOffset: bp.length, byteLength: bi.length, target: 34963 },
);
const chunks = [bp, bi];
const body = Buffer.concat(chunks);
out.buffers.push({ byteLength: body.length });
let json = Buffer.from(JSON.stringify(out)); json = Buffer.concat([json, Buffer.alloc((4 - (json.length % 4)) % 4, 0x20)]);
const head = Buffer.alloc(12); head.writeUInt32LE(0x46546c67, 0); head.writeUInt32LE(2, 4); head.writeUInt32LE(12 + 8 + json.length + 8 + body.length, 8);
const jh = Buffer.alloc(8); jh.writeUInt32LE(json.length, 0); jh.writeUInt32LE(0x4e4f534a, 4);
const bh = Buffer.alloc(8); bh.writeUInt32LE(body.length, 0); bh.writeUInt32LE(0x004e4942, 4);
fs.writeFileSync(dst, Buffer.concat([head, jh, json, bh, body]));
console.log(`${dst}: ${out.nodes.length} parts, ${verts} vertices, ${tris} triangles, ${fs.statSync(dst).size} bytes (json ${json.length})`);
