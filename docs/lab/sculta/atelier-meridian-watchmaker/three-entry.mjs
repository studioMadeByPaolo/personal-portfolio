// The parts of three.js r170 this concept uses. Bundling this file drops the rest of the library:
//   npx esbuild three-entry.mjs --bundle --minify --format=esm --legal-comments=inline \
//     --outfile=../../../../public/lab/atelier-meridian-watchmaker/vendor/three.meridian.min.js
// with build/three.module.min.js from the npm package three@0.170.0 next to this file.
// Add a name here when js/watch.js starts using a new class, then rebuild.
export {
  ACESFilmicToneMapping, AddEquation, BackSide, BufferAttribute, BufferGeometry, CanvasTexture, Color, CustomBlending, DirectionalLight, Group, Line, LineDashedMaterial, Mesh, MeshBasicMaterial, MeshDepthMaterial, MeshStandardMaterial, NoToneMapping, Object3D, OneFactor, PCFSoftShadowMap, PMREMGenerator, PerspectiveCamera, PlaneGeometry, RGBADepthPacking, RepeatWrapping, SRGBColorSpace, Scene, Vector3, WebGLRenderTarget, WebGLRenderer, ZeroFactor,
} from './three.module.min.js';
