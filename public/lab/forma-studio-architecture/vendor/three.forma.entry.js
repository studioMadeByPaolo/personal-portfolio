// Entry for vendor/three.forma.min.js: the parts of three.js that js/scene.js uses, so the
// bundler can drop the rest (loaders, animation, audio, helpers, most geometries).
// Rebuild (three and esbuild are build-time tools, not dependencies of the site):
//   npm i three@0.180.0 esbuild
//   npx esbuild three.forma.entry.js --bundle --format=esm --minify --legal-comments=none \
//     --banner:js='/* three.js 0.180.0, MIT, Copyright 2010-2025 Three.js Authors. Subset built from three.forma.entry.js; licence in three.LICENSE.txt */' \
//     --outfile=three.forma.min.js
// Add a name here when scene.js starts using it.
export {
  BackSide, BufferAttribute, BufferGeometry, CanvasTexture, ClampToEdgeWrapping, Color, DirectionalLight, Float32BufferAttribute, Group, HemisphereLight, LineBasicMaterial, LineDashedMaterial, LineSegments, MathUtils, Mesh, MeshBasicMaterial, MeshStandardMaterial, NeutralToneMapping, PMREMGenerator, PerspectiveCamera, PlaneGeometry, PointLight, RepeatWrapping, SRGBColorSpace, Scene, ShaderMaterial, ShadowMaterial, SphereGeometry, VSMShadowMap, Vector3, WebGLRenderer,
} from 'three';
