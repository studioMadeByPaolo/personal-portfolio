// Re-render the pre-rendered images of the watch (no-WebGL fallbacks, finish variants, collection
// cards) from the live page, through the ?studio hook. Run after the models or materials change:
//   node scripts/dev-server.mjs &                      (serves http://localhost:4200)
//   LAB_TOOLS=/tmp/lab-tools [BASE=http://localhost:4200] [CHROME=/path/to/chrome] node stills.mjs
// LAB_TOOLS is a folder with playwright installed (see docs/lab/README.md); cwebp must be on PATH.
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(path.join(process.env.LAB_TOOLS || '/tmp/lab-tools', 'node_modules/'));
const { chromium } = require('playwright');
const here = path.dirname(fileURLToPath(import.meta.url));
const img = path.join(here, '../../../../public/lab/atelier-meridian-watchmaker/img');
const base = (process.env.BASE || 'http://localhost:4200') + '/lab/atelier-meridian-watchmaker/';

const DEG = Math.PI / 180;
const DIALS = ['notte', 'porcellana', 'champagne', 'argento'], STRAPS = ['blu', 'cuoio', 'pietra', 'nero'];
const front = { ppu: 146, rx: .12, ry: -.32 }, finish = { ppu: 104, rx: .34, ry: .62, x: 348, y: 415.6 };
// [file, width, height, dial, strap, pose]
const jobs = [
  ['still-hero', 1200, 1200, 'notte', 'blu', { ppu: 171, rx: .13, ry: -.34 }],
  ['still-exploded', 1600, 800, 'notte', 'blu', { ppu: 131, rx: .13, ry: -65 * DEG, explode: 1, gap: 1.3 }],
  ['c-notte', 900, 1100, 'notte', 'blu', front],
  ['c-porcellana', 900, 1100, 'porcellana', 'cuoio', front],
  ['c-champagne', 900, 1100, 'champagne', 'nero', front],
  ...DIALS.flatMap(d => STRAPS.map(s => [`v-${d}-${s}`, 800, 800, d, s, finish])),
];

// a real GPU where there is one: the software renderer draws the same picture, slowly
const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
await page.goto(base + '?studio&t=10:08:37&lang=it', { waitUntil: 'load' });
await page.waitForFunction(() => window.__meridian && window.__meridian.watch.state.rear, null, { timeout: 60000 });
await page.evaluate(() => document.fonts.ready);
await page.waitForTimeout(1500);
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'meridian-stills-'));
for (const [name, w, h, dial, strap, pose] of jobs) {
  const url = await page.evaluate(([w, h, dial, strap, pose]) => {
    const watch = window.__meridian.watch;
    watch.applyDial(dial); watch.applyStrap(strap); watch.setTime(10, 8, 37);
    return watch.snapshot(w, h, { x: w / 2, y: h / 2, shadow: 0, ...pose });
  }, [w, h, dial, strap, pose]);
  const png = path.join(tmp, name + '.png');
  fs.writeFileSync(png, Buffer.from(url.split(',')[1], 'base64'));
  execFileSync('cwebp', ['-quiet', '-q', '82', '-alpha_q', '90', '-m', '6', png, '-o', path.join(img, name + '.webp')]);
  console.log(name, fs.statSync(path.join(img, name + '.webp')).size);
}
fs.rmSync(tmp, { recursive: true });
await browser.close();
