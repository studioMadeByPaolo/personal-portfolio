// Makes the short muted preview loops used for featured concepts in the Lab (optional `video`
// field of the registry). Each loop is a real capture of the concept page being scrolled:
// frames are taken one by one at eased scroll positions, then played forward and backward so
// the loop has no jump. Output: public/lab/previews/<slug>-loop.mp4 (960×600, H.264, no audio).
//
// Needs Playwright (see scripts/lab-previews.mjs for LAB_TOOLS) and ffmpeg on the PATH.
//
//   node scripts/dev-server.mjs &
//   LAB_TOOLS=/tmp/lab-tools node scripts/lab-videos.mjs                 # every concept in LOOPS
//   LAB_TOOLS=/tmp/lab-tools node scripts/lab-videos.mjs casa-bruma-boutique-hotel
//
// After adding a loop for a new concept, set its `video` field in public/lab/registry.js.
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const outDir = path.join(here, '..', 'public', 'lab', 'previews');
const require = createRequire(path.join(process.env.LAB_TOOLS || process.cwd(), 'noop.js'));
const { chromium } = require('playwright');
const BASE = process.env.LAB_BASE || 'http://localhost:4200';

// from / to: scroll range in viewport heights. frames: forward frames (the loop is twice that).
// settle: ms to wait after each scroll step (pages ease their camera toward the scroll position).
const LOOPS = {
  'velvet-hour-cocktail-bar': { from: 0, to: 2.9, frames: 84, settle: 90, wait: 7000 },
  'casa-bruma-boutique-hotel': { from: 0, to: 1.78, frames: 72, settle: 60, wait: 2500 },
  'atelier-meridian-watchmaker': { from: 0, to: 2.6, frames: 84, settle: 90, wait: 5000 },
};
const HIDE = ['a.concept', 'p.concept', 'div.concept', '.concept-bar', '.concept-strip'];
const W = 1280, H = 800, FPS = 24;

const only = process.argv.slice(2);
const slugs = Object.keys(LOOPS).filter(s => !only.length || only.includes(s));
const browser = await chromium.launch({
  executablePath: process.env.LAB_CHROMIUM || undefined,
  args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--hide-scrollbars'],
});
for (const slug of slugs) {
  const cfg = LOOPS[slug];
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'lab-loop-'));
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1, locale: 'it-IT' });
  const page = await ctx.newPage();
  await page.goto(`${BASE}/lab/${slug}/?lang=it`, { waitUntil: 'load' });
  await page.addStyleTag({ content: `${HIDE.join(',')}{display:none!important} html{scroll-behavior:auto!important}` });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(cfg.wait);
  for (let i = 0; i < cfg.frames; i++) {
    const t = i / (cfg.frames - 1);
    const e = t * t * (3 - 2 * t); // ease in and out, so the turn-around of the loop is soft
    await page.evaluate(y => window.scrollTo(0, y), Math.round((cfg.from + (cfg.to - cfg.from) * e) * H));
    await page.waitForTimeout(cfg.settle);
    await page.screenshot({ path: path.join(tmp, `f${String(i).padStart(4, '0')}.jpg`), type: 'jpeg', quality: 92 });
  }
  await ctx.close();
  const out = path.join(outDir, `${slug}-loop.mp4`);
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', path.join(tmp, 'f%04d.jpg'),
    '-filter_complex', '[0:v]scale=960:600:flags=lanczos,split[a][b];[b]reverse[r];[a][r]concat=n=2:v=1[v]',
    '-map', '[v]', '-c:v', 'libx264', '-preset', 'slow', '-crf', '29', '-pix_fmt', 'yuv420p', '-an', '-movflags', '+faststart', out]);
  fs.rmSync(tmp, { recursive: true, force: true });
  console.log(`${slug}  ${(fs.statSync(out).size / 1024).toFixed(0)} KB`);
}
await browser.close();
