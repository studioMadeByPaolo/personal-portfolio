// The parts of three.js r170 this concept uses. Bundling this file drops the rest of the library:
//   npx esbuild three-entry.mjs --bundle --minify --format=esm --legal-comments=inline \
//     --outfile=../../../../public/lab/velvet-hour-cocktail-bar/vendor/three.velvet.min.js
// with build/three.module.min.js from the npm package three@0.170.0 next to this file.
// Add a name here when the page starts using a new class, then rebuild.
export {
  ACESFilmicToneMapping, AdditiveBlending, BackSide, BoxGeometry, BufferAttribute, BufferGeometry, CanvasTexture, CircleGeometry, Color, ConeGeometry, CylinderGeometry, DoubleSide, Float32BufferAttribute, Fog, FogExp2, FrontSide, Group, HemisphereLight, InstancedMesh, MathUtils, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, MeshStandardMaterial, Object3D, PMREMGenerator, PerspectiveCamera, Plane, PlaneGeometry, PointLight, RepeatWrapping, SRGBColorSpace, Scene, SphereGeometry, SpotLight, Sprite, SpriteMaterial, TorusGeometry, Vector3, WebGLRenderer,
} from './three.module.min.js';
