#!/usr/bin/env node
// Rebuilds the Materia models: Sculta scripts -> GLB -> packed GLB in public/lab/materia-fine-dining/models/.
//
//   SCULTA=/path/to/sculta node docs/lab/sculta/materia-fine-dining/build.mjs
//
// Sculta is a build-time tool only (GPL): nothing of it is shipped. Each script is prefixed with lib.sculta and
// evaluated with --strict. The GLB Sculta writes uses float32 attributes and carries CAD metadata in `extras`;
// the packing step below drops the metadata and stores positions as int16, normals as int8 and colours as uint8
// (KHR_mesh_quantization, which needs no decoder), about 40% of the original size.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const out = path.join(here, '../../../../public/lab/materia-fine-dining/models');
const sculta = process.env.SCULTA || 'sculta';
const MODELS = ['plate', 'inverno', 'primavera', 'autunno'];
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'materia-sculta-'));

const TYPE_SIZE = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
const READ = { 5120: ['getInt8', 1], 5121: ['getUint8', 1], 5122: ['getInt16', 2], 5123: ['getUint16', 2], 5125: ['getUint32', 4], 5126: ['getFloat32', 4] };

function readGlb(file) {
  const b = fs.readFileSync(file);
  const jsonLen = b.readUInt32LE(12);
  const json = JSON.parse(b.subarray(20, 20 + jsonLen).toString('utf8'));
  const bin = b.subarray(20 + jsonLen + 8);
  const view = new DataView(bin.buffer, bin.byteOffset, bin.byteLength);
  const accessor = (i) => {
    const a = json.accessors[i], bv = json.bufferViews[a.bufferView], n = TYPE_SIZE[a.type];
    const [fn, size] = READ[a.componentType], stride = bv.byteStride || n * size;
    const max = a.normalized ? { 5121: 255, 5123: 65535, 5120: 127, 5122: 32767 }[a.componentType] : 1;
    const rows = [];
    for (let i = 0, o = (bv.byteOffset || 0) + (a.byteOffset || 0); i < a.count; i++, o += stride) {
      const row = []; for (let k = 0; k < n; k++) row.push(view[fn](o + k * size, true) / max); rows.push(row);
    }
    return rows;
  };
  return { json, accessor };
}

function pack(src, dst) {
  const { json, accessor } = readGlb(src);
  const chunks = []; let length = 0;
  const g = { asset: { version: '2.0', generator: `${json.asset.generator} + materia build.mjs` }, extensionsUsed: ['KHR_mesh_quantization'], extensionsRequired: ['KHR_mesh_quantization'], scene: 0, scenes: [{ nodes: [] }], nodes: [], meshes: [], materials: json.materials.map(({ name, pbrMetallicRoughness }) => ({ name, pbrMetallicRoughness })), accessors: [], bufferViews: [], buffers: [] };
  const push = (bytes, stride, target, acc) => {
    const pad = (4 - (bytes.length % 4)) % 4;
    g.bufferViews.push({ buffer: 0, byteOffset: length, byteLength: bytes.length, target, ...(stride ? { byteStride: stride } : {}) });
    chunks.push(bytes, new Uint8Array(pad)); length += bytes.length + pad;
    g.accessors.push({ bufferView: g.bufferViews.length - 1, ...acc });
    return g.accessors.length - 1;
  };
  for (const node of json.nodes) {
    if (node.mesh == null) continue;
    const mesh = json.meshes[node.mesh];
    if (mesh.primitives.length !== 1) throw new Error(`${mesh.name}: expected one primitive`);
    const p = mesh.primitives[0];
    const pos = accessor(p.attributes.POSITION), nor = accessor(p.attributes.NORMAL), idx = accessor(p.indices).map((r) => r[0]);
    const col = p.attributes.COLOR_0 != null ? accessor(p.attributes.COLOR_0) : null;
    if (pos.length > 65535) throw new Error(`${mesh.name}: too many vertices for 16-bit indices`);
    const min = [0, 1, 2].map((k) => Math.min(...pos.map((r) => r[k]))), max = [0, 1, 2].map((k) => Math.max(...pos.map((r) => r[k])));
    const centre = min.map((m, k) => (m + max[k]) / 2), half = max.map((m, k) => Math.max((m - min[k]) / 2, 1e-9));
    const P = new Int16Array(pos.length * 4), N = new Int8Array(pos.length * 4);
    pos.forEach((r, i) => { for (let k = 0; k < 3; k++) { P[i * 4 + k] = Math.round(((r[k] - centre[k]) / half[k]) * 32767); N[i * 4 + k] = Math.round(nor[i][k] * 127); } });
    const attributes = {
      POSITION: push(new Uint8Array(P.buffer), 8, 34962, { componentType: 5122, normalized: true, count: pos.length, type: 'VEC3', min: [-1, -1, -1], max: [1, 1, 1] }),
      NORMAL: push(new Uint8Array(N.buffer), 4, 34962, { componentType: 5120, normalized: true, count: pos.length, type: 'VEC3' }),
    };
    if (col) {
      const C = new Uint8Array(pos.length * 4);
      col.forEach((r, i) => { for (let k = 0; k < 4; k++) C[i * 4 + k] = Math.round((r[k] ?? 1) * 255); });
      attributes.COLOR_0 = push(C, 4, 34962, { componentType: 5121, normalized: true, count: pos.length, type: 'VEC4' });
    }
    const indices = push(new Uint8Array(Uint16Array.from(idx).buffer), 0, 34963, { componentType: 5123, count: idx.length, type: 'SCALAR' });
    g.meshes.push({ name: mesh.name, primitives: [{ attributes, indices, material: p.material, mode: 4 }] });
    g.scenes[0].nodes.push(g.nodes.length);
    g.nodes.push({ name: node.name, mesh: g.meshes.length - 1, translation: centre, scale: half });
  }
  g.buffers.push({ byteLength: length });
  let jsonBytes = Buffer.from(JSON.stringify(g), 'utf8');
  jsonBytes = Buffer.concat([jsonBytes, Buffer.alloc((4 - (jsonBytes.length % 4)) % 4, 0x20)]);
  const head = Buffer.alloc(12); head.writeUInt32LE(0x46546c67, 0); head.writeUInt32LE(2, 4); head.writeUInt32LE(12 + 8 + jsonBytes.length + 8 + length, 8);
  const jh = Buffer.alloc(8); jh.writeUInt32LE(jsonBytes.length, 0); jh.writeUInt32LE(0x4e4f534a, 4);
  const bh = Buffer.alloc(8); bh.writeUInt32LE(length, 0); bh.writeUInt32LE(0x004e4942, 4);
  fs.writeFileSync(dst, Buffer.concat([head, jh, jsonBytes, bh, ...chunks.map((c) => Buffer.from(c.buffer, c.byteOffset, c.byteLength))]));
  return g.meshes.map((m, i) => `${m.name} ${g.accessors[m.primitives[0].attributes.POSITION].count}v/${g.accessors[m.primitives[0].indices].count / 3}t`);
}

fs.mkdirSync(out, { recursive: true });
const lib = fs.readFileSync(path.join(here, 'lib.sculta'), 'utf8');
let total = 0;
for (const name of MODELS) {
  const script = path.join(tmp, `${name}.sculta`), raw = path.join(tmp, `${name}.glb`), dst = path.join(out, `${name}.glb`);
  fs.writeFileSync(script, `${lib}\n${fs.readFileSync(path.join(here, `${name}.sculta`), 'utf8')}`);
  const args = ['eval', '--scene', '--strict', '--out', raw];
  if (process.env.PREVIEW) args.push('--render', path.join(process.env.PREVIEW, `${name}.png`), '--view', 'iso', '--size', '900');
  execFileSync(sculta, [...args, script], { stdio: ['ignore', 'ignore', 'inherit'] });
  const parts = pack(raw, dst);
  const size = fs.statSync(dst).size; total += size;
  console.log(`${name}.glb ${fs.statSync(raw).size} -> ${size} bytes: ${parts.join(', ')}`);
}
fs.rmSync(tmp, { recursive: true });
console.log(`total ${total} bytes`);
