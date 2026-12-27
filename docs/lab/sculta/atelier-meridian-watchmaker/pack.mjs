// Repack a Sculta GLB for the page. Usage: node pack.mjs in.glb out.glb [--turn] [-v]
//
// Sculta writes one mesh per named part with float positions, normals and a block of "extras".
// The page needs far less, so this keeps: one node per (part, material) with the part's world
// placement baked in, positions as normalised int16 (KHR_mesh_quantization), triangle strips,
// the material's name and base values, and the pivot of the parts that move. Parts whose names
// are equal up to "__" are one part for the page (plate_balance and plate_balance__spring turn
// together). Normals are dropped: Sculta has already split the vertices along every hard edge,
// so the page gets the same shading back by averaging face normals per vertex (js/watch.js).
// --turn gives the model half a turn about the 12-6 axis, which puts the movement, drawn from
// the back, into the frame of the dial side. The result is plain glTF 2.0 and needs no decoder;
// a viewer that does not compute smooth normals shows it faceted.
// The strip builder follows docs/lab/sculta/velvet-hour-cocktail-bar/pack.mjs.
import fs from 'node:fs';

const args = process.argv.slice(2), flags = args.filter((a) => a.startsWith('-')), [src, dst] = args.filter((a) => !a.startsWith('-'));
const turn = flags.includes('--turn'), verbose = flags.includes('-v');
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

// world matrices (column-major 4x4) down the node tree
const mul = (a, b) => { const o = new Array(16).fill(0); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k]; return o; };
const local = (n) => {
  if (n.matrix) return n.matrix;
  const [x, y, z, w] = n.rotation || [0, 0, 0, 1], [sx, sy, sz] = n.scale || [1, 1, 1], [tx, ty, tz] = n.translation || [0, 0, 0];
  return [(1 - 2 * (y * y + z * z)) * sx, 2 * (x * y + z * w) * sx, 2 * (x * z - y * w) * sx, 0, 2 * (x * y - z * w) * sy, (1 - 2 * (x * x + z * z)) * sy, 2 * (y * z + x * w) * sy, 0, 2 * (x * z + y * w) * sz, 2 * (y * z - x * w) * sz, (1 - 2 * (x * x + y * y)) * sz, 0, tx, ty, tz, 1];
};
const TURN = turn ? [-1, 0, 0, 0, 0, -1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1] : [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];   // glTF is Y-up: the 12-6 axis is Z

const parts = new Map();   // "name|material" -> { name, material, pos: number[], idx: number[], pivot }
const visit = (i, parent) => {
  const node = gltf.nodes[i], world = mul(parent, local(node));
  for (const c of node.children || []) visit(c, world);
  if (node.mesh === undefined) return;
  const pivoted = node.extras?.sculta?.pivot && node.extras.sculta.pivot !== 'origin';
  for (const prim of gltf.meshes[node.mesh].primitives) {
    if ((prim.mode ?? 4) !== 4) throw new Error(`${node.name}: expected triangles`);
    const name = node.name.split('__')[0], material = prim.material, key = `${name}|${material}`;
    if (!parts.has(key)) parts.set(key, { name, material, pos: [], idx: [], pivot: null });
    const p = parts.get(key), base = p.pos.length / 3, pos = read(prim.attributes.POSITION), idx = read(prim.indices);
    for (let k = 0; k < pos.length; k += 3) for (let r = 0; r < 3; r++) p.pos.push(world[r] * pos[k] + world[4 + r] * pos[k + 1] + world[8 + r] * pos[k + 2] + world[12 + r]);
    for (const v of idx) p.idx.push(base + v);
    if (pivoted) p.pivot = [world[12], world[13], world[14]];
  }
};
for (const i of gltf.scenes[gltf.scene || 0].nodes) visit(i, TURN);

// Greedy strips: walk from triangle to triangle across the newest edge, join strips with
// repeated indices (degenerate triangles) and keep the winding by padding odd joins. Which edge
// of the seed the walk leaves by decides whether it runs along a ring, along the profile or in
// a spiral, so several fixed choices are tried for the whole mesh and the shortest result wins.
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
      const t = n % 2 ? edge.get(key(b, a)) : edge.get(key(a, b));
      if (t === undefined || used[t]) break;
      used[t] = 1; seen.push(t); s.push(third(t, a, b));
    }
    return { s, seen };
  };
  const build = (even, odd, from, top) => {
    const used = new Uint8Array(nt), out = [];
    for (let least = top; least >= 1; least = least > 1 ? Math.max(1, least >> 1) : 0) for (let i = 0; i < nt; i++) {
      const t0 = (i + from) % nt;
      if (used[t0]) continue;
      let best = null;
      for (const r of [t0 % 2 ? odd : even, 0, 1, 2]) {
        const c = walk(t0, r, used);
        for (const t of c.seen) used[t] = 0;
        if (!best || c.s.length > best.s.length) best = c;
        if (least > 1) break;
      }
      if (best.seen.length < least) continue;
      for (const t of best.seen) used[t] = 1;
      if (out.length) { out.push(out[out.length - 1], best.s[0]); if (out.length % 2) out.push(best.s[0]); }
      out.push(...best.s);
    }
    return out;
  };
  let best = null;
  for (let even = 0; even < 3; even++) for (let odd = 0; odd < 3; odd++) for (let k = 0; k < 4; k++) for (const top of [96, 16]) {
    const o = build(even, odd, 2 * Math.floor((nt * k) / 8), top);
    if (!best || o.length < best.length) best = o;
  }
  return best;
}
function checkStrip(strip, idx) {   // the strip must give back exactly the same wound triangles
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

const out = { asset: { version: '2.0', generator: `${gltf.asset.generator} + pack.mjs` }, extensionsUsed: ['KHR_mesh_quantization'], extensionsRequired: ['KHR_mesh_quantization'], scene: 0, scenes: [{ nodes: [] }], nodes: [], meshes: [], materials: [], accessors: [], bufferViews: [], buffers: [] };
const round = (a, d = 4) => a.map((x) => +x.toFixed(d));
const matIndex = new Map();
const useMaterial = (i) => {
  if (!matIndex.has(i)) {
    const { name, pbrMetallicRoughness: p, emissiveFactor } = gltf.materials[i];
    const o = { name, pbrMetallicRoughness: { baseColorFactor: round(p.baseColorFactor), metallicFactor: +(p.metallicFactor ?? 1).toFixed(3), roughnessFactor: +(p.roughnessFactor ?? 1).toFixed(3) } };
    if (emissiveFactor) o.emissiveFactor = round(emissiveFactor);
    matIndex.set(i, out.materials.push(o) - 1);
  }
  return matIndex.get(i);
};

const P = [], I = [];
let verts = 0, tris = 0;
for (const part of [...parts.values()].sort((a, b) => a.name.localeCompare(b.name))) {
  const n = part.pos.length / 3;
  if (n > 65535) throw new Error(`${part.name}: too many vertices for 16-bit indices`);
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < part.pos.length; i++) { min[i % 3] = Math.min(min[i % 3], part.pos[i]); max[i % 3] = Math.max(max[i % 3], part.pos[i]); }
  // one scale for the three axes, so the node transform leaves the normals alone
  const centre = min.map((v, k) => (v + max[k]) / 2), scale = Math.max(...max.map((v, k) => (v - min[k]) / 2)) || 1;
  const qmin = [32767, 32767, 32767], qmax = [-32767, -32767, -32767];
  const a0 = out.accessors.length, at = P.length;
  for (let i = 0; i < n; i++) {
    for (let k = 0; k < 3; k++) { const v = Math.round(((part.pos[i * 3 + k] - centre[k]) / scale) * 32767); P.push(v); qmin[k] = Math.min(qmin[k], v); qmax[k] = Math.max(qmax[k], v); }
    P.push(0);
  }
  const strip = stripify(part.idx);
  if (!checkStrip(strip, part.idx)) throw new Error(`${part.name}: strip does not match the triangle list`);
  out.accessors.push(
    { bufferView: 0, byteOffset: at * 2, componentType: 5122, normalized: true, count: n, type: 'VEC3', min: qmin.map((v) => +(v / 32767).toFixed(5)), max: qmax.map((v) => +(v / 32767).toFixed(5)) },
    { bufferView: 1, byteOffset: I.length * 2, componentType: 5123, count: strip.length, type: 'SCALAR' },
  );
  for (const v of strip) I.push(v);
  out.meshes.push({ primitives: [{ attributes: { POSITION: a0 }, indices: a0 + 1, material: useMaterial(part.material), mode: 5 }] });
  const sc = +scale.toFixed(7), node = { name: part.name, mesh: out.meshes.length - 1, translation: round(centre, 7), scale: [sc, sc, sc] };
  if (part.pivot) node.extras = { pivot: round(part.pivot, 7) };
  out.scenes[0].nodes.push(out.nodes.push(node) - 1);
  verts += n; tris += part.idx.length / 3;
  if (verbose) console.log(`  ${part.name.padEnd(18)} ${out.materials[useMaterial(part.material)].name.padEnd(9)} ${String(n).padStart(5)} v ${String(part.idx.length / 3).padStart(5)} t ${String(strip.length).padStart(5)} strip${part.pivot ? '  pivot' : ''}`);
}

const pad4 = (b) => Buffer.concat([b, Buffer.alloc((4 - (b.length % 4)) % 4)]);
const bp = pad4(Buffer.from(Int16Array.from(P).buffer)), bi = pad4(Buffer.from(Uint16Array.from(I).buffer));
out.bufferViews.push(
  { buffer: 0, byteOffset: 0, byteLength: bp.length, byteStride: 8, target: 34962 },
  { buffer: 0, byteOffset: bp.length, byteLength: bi.length, target: 34963 },
);
const body = Buffer.concat([bp, bi]);
out.buffers.push({ byteLength: body.length });
let json = Buffer.from(JSON.stringify(out)); json = Buffer.concat([json, Buffer.alloc((4 - (json.length % 4)) % 4, 0x20)]);
const head = Buffer.alloc(12); head.writeUInt32LE(0x46546c67, 0); head.writeUInt32LE(2, 4); head.writeUInt32LE(12 + 8 + json.length + 8 + body.length, 8);
const jh = Buffer.alloc(8); jh.writeUInt32LE(json.length, 0); jh.writeUInt32LE(0x4e4f534a, 4);
const bh = Buffer.alloc(8); bh.writeUInt32LE(body.length, 0); bh.writeUInt32LE(0x004e4942, 4);
fs.writeFileSync(dst, Buffer.concat([head, jh, json, bh, body]));
console.log(`${dst}: ${out.nodes.length} parts, ${verts} vertices, ${tris} triangles, ${fs.statSync(dst).size} bytes (json ${json.length})`);
