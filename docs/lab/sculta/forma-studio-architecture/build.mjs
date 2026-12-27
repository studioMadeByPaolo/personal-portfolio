#!/usr/bin/env node
// Builds public/lab/forma-studio-architecture/models/pavilion.glb (and its .gz copy) from pavilion.sculta.
//
//   SCULTA=/path/to/sculta node docs/lab/sculta/forma-studio-architecture/build.mjs
//   (without SCULTA it runs `npx -y sculta-3d`)
//
// Sculta runs here, at build time, and is not shipped. The script evaluates the source twice:
//   DETAIL = 1  the bevelled model. Parts are merged per (top group, material, shading), welded,
//               and quantized with KHR_mesh_quantization (int16 positions, int8 normals).
//               Faceted parts are stored WITHOUT normals and welded by position alone: a box is
//               8 vertices instead of 24, and the page derives the face normals when it loads.
//               Parts that sculta smoothed (turned objects, soft bevels) keep their normals.
//   DETAIL = 0  the same model with crisp arrises. Its edges sharper than 25 degrees become the
//               drawing lines, stored as indexed LINES primitives sorted west to east (the page
//               reveals them by draw range).
// The output has no textures, no UVs and no extras: the page maps its own tiling textures from
// position and normal, and binds materials by name.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import zlib from 'node:zlib';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const SRC = path.join(here, 'pavilion.sculta');
const OUT = path.join(here, '../../../../public/lab/forma-studio-architecture/models/pavilion.glb');
const EDGE_ANGLE = 25;
// no drawing lines on foliage, glazing, thin sheets and small turned objects
const NO_LINES_MATERIAL = new Set(['leaves', 'trunk', 'glass', 'water', 'ember', 'lamp', 'court', 'gravel', 'ceramic', 'terracotta']);
const NO_LINES_PART = new Set(['stool_a', 'stool_b', 'side_table', 'lamp_stand', 'flue', 'pendant', 'chair_frame', 'bench_frame_n', 'bench_frame_s', 'leaf']);

function sculta(detail) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'forma-sculta-'));
  const src = path.join(tmp, 'in.sculta'), glb = path.join(tmp, 'out.glb');
  const text = fs.readFileSync(SRC, 'utf8');
  if (!/^DETAIL = 1$/m.test(text)) throw new Error('pavilion.sculta must contain the line "DETAIL = 1"');
  fs.writeFileSync(src, text.replace(/^DETAIL = 1$/m, `DETAIL = ${detail}`));
  const [cmd, pre] = process.env.SCULTA ? [process.env.SCULTA, []] : ['npx', ['-y', 'sculta-3d']];
  // --strict: a part that is not a watertight manifold fails the build
  const log = execFileSync(cmd, [...pre, 'eval', '--strict', '--critique', '--scene', '--out', glb, src], { encoding: 'utf8' });
  const bytes = fs.readFileSync(glb);
  fs.rmSync(tmp, { recursive: true });
  return { bytes, log };
}

/* ---------- read a GLB into flat triangle soups, one per part, in world space ---------- */
function readParts(glb) {
  const jsonLen = glb.readUInt32LE(12);
  const json = JSON.parse(glb.subarray(20, 20 + jsonLen).toString('utf8'));
  const bin = glb.subarray(20 + jsonLen + 8);
  const TYPES = { 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array };
  const SIZE = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
  const read = (i) => {
    const a = json.accessors[i], v = json.bufferViews[a.bufferView];
    if (v.byteStride) throw new Error('interleaved input is not expected from sculta');
    const T = TYPES[a.componentType], n = a.count * SIZE[a.type];
    const off = (v.byteOffset || 0) + (a.byteOffset || 0);
    return new T(bin.buffer.slice(bin.byteOffset + off, bin.byteOffset + off + n * T.BYTES_PER_ELEMENT));
  };
  const mul = (a, b) => { const o = new Array(16).fill(0); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k]; return o; };
  const local = (n) => {
    if (n.matrix) return n.matrix;
    const [x, y, z, w] = n.rotation || [0, 0, 0, 1], [sx, sy, sz] = n.scale || [1, 1, 1], [tx, ty, tz] = n.translation || [0, 0, 0];
    return [
      (1 - 2 * (y * y + z * z)) * sx, 2 * (x * y + z * w) * sx, 2 * (x * z - y * w) * sx, 0,
      2 * (x * y - z * w) * sy, (1 - 2 * (x * x + z * z)) * sy, 2 * (y * z + x * w) * sy, 0,
      2 * (x * z + y * w) * sz, 2 * (y * z - x * w) * sz, (1 - 2 * (x * x + y * y)) * sz, 0,
      tx, ty, tz, 1];
  };
  const parts = [];
  const visit = (i, parent, root) => {
    const n = json.nodes[i], m = mul(parent, local(n));
    root = root || n.name;
    if (n.mesh !== undefined) for (const prim of json.meshes[n.mesh].primitives) {
      const pos = read(prim.attributes.POSITION), nor = read(prim.attributes.NORMAL), idx = read(prim.indices);
      // normals go through the inverse transpose of the upper 3x3
      const [a, b, c, , d, e, f, , g, h, k] = m;
      const det = a * (e * k - f * h) - d * (b * k - c * h) + g * (b * f - c * e);
      const it = [(e * k - f * h) / det, (c * h - b * k) / det, (b * f - c * e) / det, (f * g - d * k) / det, (a * k - c * g) / det, (c * d - a * f) / det, (d * h - e * g) / det, (b * g - a * h) / det, (a * e - b * d) / det];
      const P = new Float64Array(pos.length), N = new Float64Array(nor.length);
      for (let v = 0; v < pos.length; v += 3) {
        const x = pos[v], y = pos[v + 1], z = pos[v + 2];
        P[v] = m[0] * x + m[4] * y + m[8] * z + m[12]; P[v + 1] = m[1] * x + m[5] * y + m[9] * z + m[13]; P[v + 2] = m[2] * x + m[6] * y + m[10] * z + m[14];
        const nx = nor[v], ny = nor[v + 1], nz = nor[v + 2];
        const X = it[0] * nx + it[1] * ny + it[2] * nz, Y = it[3] * nx + it[4] * ny + it[5] * nz, Z = it[6] * nx + it[7] * ny + it[8] * nz, l = Math.hypot(X, Y, Z) || 1;
        N[v] = X / l; N[v + 1] = Y / l; N[v + 2] = Z / l;
      }
      parts.push({ name: n.name, root, material: json.materials[prim.material], P, N, idx, flip: det < 0, faceted: isFaceted(P, N, idx, det < 0) });
    }
    for (const c of n.children || []) visit(c, m, root);
  };
  const I = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
  for (const r of json.scenes[json.scene || 0].nodes) visit(r, I, null);
  return parts;
}

// true when every vertex normal is its own triangle's face normal, i.e. the part is flat shaded
function isFaceted(P, N, idx, flip) {
  for (let t = 0; t < idx.length; t += 3) {
    const a = idx[t] * 3, b = idx[t + 1] * 3, c = idx[t + 2] * 3;
    const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const l = Math.hypot(nx, ny, nz) * (flip ? -1 : 1);
    if (Math.abs(l) < 1e-12) continue;
    nx /= l; ny /= l; nz /= l;
    for (const v of [a, b, c]) if (N[v] * nx + N[v + 1] * ny + N[v + 2] * nz < 0.999) return false;
  }
  return true;
}

/* ---------- drawing lines from the crisp model ---------- */
function creaseSegments(part) {
  const { P, idx } = part;
  const key = (v) => `${Math.round(P[v * 3] * 1e4)},${Math.round(P[v * 3 + 1] * 1e4)},${Math.round(P[v * 3 + 2] * 1e4)}`;
  const edges = new Map();
  for (let t = 0; t < idx.length; t += 3) {
    const [a, b, c] = [idx[t], idx[t + 1], idx[t + 2]];
    const ux = P[b * 3] - P[a * 3], uy = P[b * 3 + 1] - P[a * 3 + 1], uz = P[b * 3 + 2] - P[a * 3 + 2];
    const vx = P[c * 3] - P[a * 3], vy = P[c * 3 + 1] - P[a * 3 + 1], vz = P[c * 3 + 2] - P[a * 3 + 2];
    let n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
    const l = Math.hypot(...n);
    if (l < 1e-12) continue;
    n = n.map((x) => x / l);
    for (const [p, q] of [[a, b], [b, c], [c, a]]) {
      const kp = key(p), kq = key(q), k = kp < kq ? kp + '|' + kq : kq + '|' + kp;
      if (!edges.has(k)) edges.set(k, { p, q, normals: [] });
      edges.get(k).normals.push(n);
    }
  }
  const cos = Math.cos(EDGE_ANGLE * Math.PI / 180), out = [];
  for (const e of edges.values()) {
    const [n0, n1] = e.normals;
    if (e.normals.length === 2 && n0[0] * n1[0] + n0[1] * n1[1] + n0[2] * n1[2] > cos) continue;
    out.push([P[e.p * 3], P[e.p * 3 + 1], P[e.p * 3 + 2], P[e.q * 3], P[e.q * 3 + 1], P[e.q * 3 + 2]]);
  }
  return out;
}

/* ---------- write ---------- */
// accessor bounds of a normalized int16 attribute, as the float the reader will see
const unit = (v) => Math.round(Math.max(v / 32767, -1) * 1e6) / 1e6;
const r6 = (v) => Math.round(v * 1e6) / 1e6;

class Bin {
  constructor() { this.chunks = []; this.length = 0; this.views = []; this.accessors = []; }
  view(typed, target, byteStride) {
    const pad = (4 - (this.length % 4)) % 4;
    if (pad) { this.chunks.push(Buffer.alloc(pad)); this.length += pad; }
    const buf = Buffer.from(typed.buffer, typed.byteOffset, typed.byteLength);
    this.views.push({ buffer: 0, byteOffset: this.length, byteLength: buf.length, ...(byteStride ? { byteStride } : {}), target });
    this.chunks.push(buf); this.length += buf.length;
    return this.views.length - 1;
  }
  accessor(a) { this.accessors.push(a); return this.accessors.length - 1; }
}

// Positions as normalized int16 on one 1 mm grid for the whole model (the node scale turns the
// integers back into metres). Most of the building sits on round millimetres, so values
// repeat and the gzip sidecar is about 5% smaller than with a tight box per mesh.
const GRID = 0.001, HALF = 32767 * GRID;
function quantizer(points) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < points.length; i += 3) for (let k = 0; k < 3; k++) { min[k] = Math.min(min[k], points[i + k]); max[k] = Math.max(max[k], points[i + k]); }
  if (Math.max(...max, ...min.map((v) => -v)) > HALF) throw new Error('model is larger than the 1 mm int16 grid (32.7 m from the origin)');
  const q = (v) => Math.round(v / GRID);
  return { centre: [0, 0, 0], half: HALF, q, min: min.map(q), max: max.map(q) };
}

function build() {
  const fine = sculta(1), crisp = sculta(0);
  const lint = fine.log.split('\n').filter((l) => /lint\[|WARN|ERR/.test(l));
  const bin = new Bin();
  const gltf = {
    asset: { version: '2.0', generator: 'sculta 0.5 + docs/lab/sculta/forma-studio-architecture/build.mjs' },
    extensionsUsed: ['KHR_mesh_quantization'], extensionsRequired: ['KHR_mesh_quantization'],
    scene: 0, scenes: [{ nodes: [] }], nodes: [], meshes: [], materials: [],
  };
  const roots = new Map();
  const rootNode = (name) => {
    if (!roots.has(name)) { gltf.nodes.push({ name, children: [] }); roots.set(name, gltf.nodes.length - 1); gltf.scenes[0].nodes.push(gltf.nodes.length - 1); }
    return gltf.nodes[roots.get(name)];
  };
  const materialIndex = (m) => {
    let i = gltf.materials.findIndex((x) => x.name === m.name);
    if (i < 0) { gltf.materials.push(m); i = gltf.materials.length - 1; }
    return i;
  };
  const addMesh = (root, name, primitive, qz) => {
    const parent = rootNode(root);
    gltf.meshes.push({ name, primitives: [primitive] });
    gltf.nodes.push({ name, mesh: gltf.meshes.length - 1, translation: qz.centre.map(r6), scale: [r6(qz.half), r6(qz.half), r6(qz.half)] });
    parent.children.push(gltf.nodes.length - 1);
  };
  const report = [];

  // solids: one mesh per (root, material)
  const groups = new Map();
  for (const p of readParts(fine.bytes)) {
    const k = `${p.root}/${p.material.name}/${p.faceted ? 'faceted' : 'smooth'}`;
    if (!groups.has(k)) groups.set(k, { key: k, root: p.root, material: p.material, faceted: p.faceted, parts: [] });
    groups.get(k).parts.push(p);
  }
  for (const g of groups.values()) {
    const all = [];
    for (const p of g.parts) for (let i = 0; i < p.P.length; i++) all.push(p.P[i]);
    const qz = quantizer(all);
    const seen = new Map(), pos = [], nor = [], idx = [];
    for (const p of g.parts) {
      const remap = new Uint32Array(p.P.length / 3);
      for (let v = 0; v < remap.length; v++) {
        const rec = [qz.q(p.P[v * 3], 0), qz.q(p.P[v * 3 + 1], 1), qz.q(p.P[v * 3 + 2], 2), Math.round(p.N[v * 3] * 127), Math.round(p.N[v * 3 + 1] * 127), Math.round(p.N[v * 3 + 2] * 127)];
        const k = (g.faceted ? rec.slice(0, 3) : rec).join(',');
        if (!seen.has(k)) { seen.set(k, pos.length / 4); pos.push(rec[0], rec[1], rec[2], 0); nor.push(rec[3], rec[4], rec[5], 0); }
        remap[v] = seen.get(k);
      }
      for (let t = 0; t < p.idx.length; t += 3) {
        const [a, b, c] = [remap[p.idx[t]], remap[p.idx[t + 1]], remap[p.idx[t + 2]]];
        if (a === b || b === c || a === c) continue;
        if (p.flip) idx.push(a, c, b); else idx.push(a, b, c);
      }
    }
    const count = pos.length / 4;
    if (count > 65535) throw new Error(`${g.root}/${g.material.name}: ${count} vertices do not fit 16-bit indices`);
    const P = bin.accessor({ bufferView: bin.view(new Int16Array(pos), 34962, 8), componentType: 5122, normalized: true, count, type: 'VEC3', min: qz.min.map(unit), max: qz.max.map(unit) });
    const attributes = { POSITION: P };
    if (!g.faceted) attributes.NORMAL = bin.accessor({ bufferView: bin.view(new Int8Array(nor), 34962, 4), componentType: 5120, normalized: true, count, type: 'VEC3' });
    const X = bin.accessor({ bufferView: bin.view(new Uint16Array(idx), 34963), componentType: 5123, count: idx.length, type: 'SCALAR' });
    addMesh(g.root, g.material.name, { attributes, indices: X, material: materialIndex(g.material), mode: 4 }, qz);
    report.push([g.key, count, idx.length / 3, count * (g.faceted ? 8 : 12) + idx.length * 2]);
  }

  // lines
  const lines = new Map();
  for (const p of readParts(crisp.bytes)) {
    if (NO_LINES_MATERIAL.has(p.material.name) || NO_LINES_PART.has(p.name)) continue;
    if (!lines.has(p.root)) lines.set(p.root, []);
    lines.get(p.root).push(...creaseSegments(p));
  }
  for (const [root, segs] of lines) {
    segs.sort((a, b) => Math.min(a[0], a[3]) - Math.min(b[0], b[3]));
    const qz = quantizer(segs.flat());
    const seen = new Map(), pos = [], idx = [];
    const vertex = (x, y, z) => {
      const rec = [qz.q(x, 0), qz.q(y, 1), qz.q(z, 2)], k = rec.join(',');
      if (!seen.has(k)) { seen.set(k, pos.length / 4); pos.push(...rec, 0); }
      return seen.get(k);
    };
    for (const s of segs) idx.push(vertex(s[0], s[1], s[2]), vertex(s[3], s[4], s[5]));
    const count = pos.length / 4;
    if (count > 65535) throw new Error(`${root}/lines: ${count} vertices do not fit 16-bit indices`);
    const P = bin.accessor({ bufferView: bin.view(new Int16Array(pos), 34962, 8), componentType: 5122, normalized: true, count, type: 'VEC3', min: qz.min.map(unit), max: qz.max.map(unit) });
    const X = bin.accessor({ bufferView: bin.view(new Uint16Array(idx), 34963), componentType: 5123, count: idx.length, type: 'SCALAR' });
    addMesh(root, 'lines', { attributes: { POSITION: P }, indices: X, mode: 1 }, qz);
    report.push([`${root}/lines`, count, 0, count * 8 + idx.length * 2]);
  }

  gltf.accessors = bin.accessors; gltf.bufferViews = bin.views; gltf.buffers = [{ byteLength: bin.length }];
  let json = Buffer.from(JSON.stringify(gltf));
  json = Buffer.concat([json, Buffer.alloc((4 - (json.length % 4)) % 4, 0x20)]);
  let body = Buffer.concat(bin.chunks);
  body = Buffer.concat([body, Buffer.alloc((4 - (body.length % 4)) % 4)]);
  const head = Buffer.alloc(12); head.writeUInt32LE(0x46546c67, 0); head.writeUInt32LE(2, 4); head.writeUInt32LE(12 + 8 + json.length + 8 + body.length, 8);
  const jh = Buffer.alloc(8); jh.writeUInt32LE(json.length, 0); jh.writeUInt32LE(0x4e4f534a, 4);
  const bh = Buffer.alloc(8); bh.writeUInt32LE(body.length, 0); bh.writeUInt32LE(0x004e4942, 4);
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  const glb = Buffer.concat([head, jh, json, bh, body]);
  fs.writeFileSync(OUT, glb);
  // The page fetches this copy and inflates it with DecompressionStream; the .glb is the fallback.
  const gz = zlib.gzipSync(glb, { level: 9 });
  fs.writeFileSync(OUT + '.gz', gz);

  for (const r of report.sort((a, b) => b[3] - a[3])) console.log(`${String(r[3]).padStart(7)} B  ${r[0].padEnd(30)} ${r[1]} verts  ${r[2]} tris`);
  console.log(`\nsculta lint (${lint.length} lines):\n  ${lint.join('\n  ') || 'clean'}`);
  console.log(`\n${path.relative(process.cwd(), OUT)}: ${glb.length} bytes (sculta output was ${fine.bytes.length}), ${gltf.meshes.length} meshes, json ${json.length} B`);
  console.log(`${path.relative(process.cwd(), OUT)}.gz: ${gz.length} bytes`);
}
build();
