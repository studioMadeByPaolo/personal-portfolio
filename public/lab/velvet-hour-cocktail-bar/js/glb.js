// Velvet Hour — reader for the site's own model files (models/*.glb). They are written by
// docs/lab/sculta/velvet-hour-cocktail-bar/pack.mjs and use one small corner of glTF 2.0:
// flat nodes, one triangle-strip primitive each, int16 positions, no normals, no textures.
// Anything else is refused. three's GLTFLoader would read them too, at ten times the size.
import { THREE } from './kit.js?v=2';

export async function loadModels(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`);
  const buf = await res.arrayBuffer(), head = new DataView(buf);
  if (head.getUint32(0, true) !== 0x46546c67 || head.getUint32(4, true) !== 2) throw new Error(`${url}: not a GLB 2 file`);
  const jsonLen = head.getUint32(12, true), bin = 20 + jsonLen + 8;
  const gltf = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 20, jsonLen)));
  const parts = {};
  for (const node of gltf.nodes) {
    const prim = gltf.meshes[node.mesh].primitives[0];
    const pa = gltf.accessors[prim.attributes.POSITION], ia = gltf.accessors[prim.indices];
    if (prim.mode !== 5 || pa.componentType !== 5122 || ia.componentType !== 5123) throw new Error(`${url}: ${node.name} is not in the packed layout`);
    const q = new Int16Array(buf, bin + gltf.bufferViews[pa.bufferView].byteOffset + pa.byteOffset, pa.count * 4);
    const strip = new Uint16Array(buf, bin + gltf.bufferViews[ia.bufferView].byteOffset + ia.byteOffset, ia.count);
    const [tx, ty, tz] = node.translation, s = node.scale[0] / 32767;
    const pos = new Float32Array(pa.count * 3);
    for (let i = 0; i < pa.count; i++) { pos[i * 3] = q[i * 4] * s + tx; pos[i * 3 + 1] = q[i * 4 + 1] * s + ty; pos[i * 3 + 2] = q[i * 4 + 2] * s + tz; }
    const idx = [];
    for (let i = 0; i + 2 < strip.length; i++) {
      const a = strip[i], b = strip[i + 1], c = strip[i + 2];
      if (a === b || b === c || a === c) continue; // joins between strips
      if (i % 2) idx.push(b, a, c); else idx.push(a, b, c);
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geometry.setIndex(idx);
    // the modeller split the vertices along every hard edge, so averaging per vertex keeps them hard
    geometry.computeVertexNormals();
    const m = gltf.materials[prim.material], p = m.pbrMetallicRoughness;
    parts[node.name] = { geometry, look: { name: m.name, color: p.baseColorFactor.slice(0, 3), metalness: p.metallicFactor, roughness: p.roughnessFactor, emissive: m.emissiveFactor || null } };
  }
  return parts;
}

// Physically based material from the values authored with the model (colours are linear).
export function standard(look, extra = {}) {
  const m = new THREE.MeshStandardMaterial({ metalness: look.metalness, roughness: look.roughness, ...extra });
  m.color.setRGB(...look.color);
  if (look.emissive) m.emissive.setRGB(...look.emissive);
  return m;
}
