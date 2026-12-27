// Minimal reader for models/pavilion.glb, the file written by
// docs/lab/sculta/forma-studio-architecture/build.mjs. It is not a general glTF loader: it reads
// what that build emits (one primitive per mesh, KHR_mesh_quantization positions and normals,
// 16-bit indices, material names, two levels of nodes) and nothing else. No textures, so nothing
// here creates blob: URLs.

const MAGIC = 0x46546c67;

/**
 * @returns {{ root: string, material: string, lines: boolean, position: Float32Array,
 *             normal: Float32Array|null, index: Uint16Array|null }[]} in world space, metres
 */
export function parseModel(buffer) {
  const dv = new DataView(buffer);
  if (dv.getUint32(0, true) !== MAGIC) throw new Error('model: not a GLB file');
  const jsonLength = dv.getUint32(12, true);
  const json = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 20, jsonLength)));
  const unknown = (json.extensionsRequired || []).filter((e) => e !== 'KHR_mesh_quantization');
  if (unknown.length) throw new Error('model: unsupported extension ' + unknown.join(', '));
  const bin = 20 + jsonLength + 8;
  const at = (accessor) => { const v = json.bufferViews[accessor.bufferView]; return bin + (v.byteOffset || 0) + (accessor.byteOffset || 0); };

  const out = [];
  for (const rootIndex of json.scenes[json.scene || 0].nodes) {
    const root = json.nodes[rootIndex];
    for (const nodeIndex of root.children || []) {
      const node = json.nodes[nodeIndex];
      const prim = json.meshes[node.mesh].primitives[0];
      const [tx, ty, tz] = node.translation, scale = node.scale[0];

      const pa = json.accessors[prim.attributes.POSITION];
      const q = new Int16Array(buffer, at(pa), pa.count * 4); // xyz + padding
      const position = new Float32Array(pa.count * 3);
      for (let i = 0; i < pa.count; i++) {
        position[i * 3] = Math.max(q[i * 4] / 32767, -1) * scale + tx;
        position[i * 3 + 1] = Math.max(q[i * 4 + 1] / 32767, -1) * scale + ty;
        position[i * 3 + 2] = Math.max(q[i * 4 + 2] / 32767, -1) * scale + tz;
      }
      let normal = null;
      if (prim.attributes.NORMAL !== undefined) {
        const na = json.accessors[prim.attributes.NORMAL];
        const n = new Int8Array(buffer, at(na), na.count * 4);
        normal = new Float32Array(na.count * 3);
        for (let i = 0; i < na.count; i++) for (let k = 0; k < 3; k++) normal[i * 3 + k] = Math.max(n[i * 4 + k] / 127, -1);
      }
      let index = null;
      if (prim.indices !== undefined) { const ia = json.accessors[prim.indices]; index = new Uint16Array(buffer, at(ia), ia.count); }
      out.push({ root: root.name, material: prim.material === undefined ? '' : json.materials[prim.material].name, lines: prim.mode === 1, position, normal, index });
    }
  }
  return out;
}
