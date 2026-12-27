// Rebuild the watch models: Sculta scripts -> GLB -> packed GLB in the site's models/ folder.
//   SCULTA=/path/to/sculta node build.mjs [-v]        (default: `sculta` on PATH; v0.5.1 was used)
// Sculta runs here only. The site ships the two packed .glb files and nothing of Sculta.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const models = path.join(here, '../../../../public/lab/atelier-meridian-watchmaker/models');
const sculta = process.env.SCULTA || 'sculta';
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'meridian-'));
fs.mkdirSync(models, { recursive: true });
for (const [name, ...flags] of [['front'], ['rear', '--turn']]) {
  const raw = path.join(tmp, `${name}.glb`);
  // --strict: a part that is not a closed, manifold solid stops the build
  execFileSync(sculta, ['eval', '--strict', '--scene', '--out', raw, path.join(here, `${name}.sculta`)], { stdio: ['ignore', 'ignore', 'inherit'] });
  const out = path.join(models, `${name}.glb`);
  execFileSync(process.execPath, [path.join(here, 'pack.mjs'), raw, out, ...flags, ...process.argv.slice(2)], { stdio: 'inherit' });
  // the copy the page asks for first: the host's CDN compresses scripts and pages but not .glb
  fs.writeFileSync(`${out}.gz`, zlib.gzipSync(fs.readFileSync(out), { level: 9 }));
  console.log(`${out}.gz: ${fs.statSync(`${out}.gz`).size} bytes`);
}
fs.rmSync(tmp, { recursive: true });
