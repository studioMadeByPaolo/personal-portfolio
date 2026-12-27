#!/usr/bin/env node
// Re-renders every image that is a picture of the 3D model, from the live page:
//   img/still-axon-wide.webp, img/still-axon-narrow.webp   posters shown until the canvas is ready
//   img/stills/s1.webp, s2.webp, s3-{floor}-{wall}-{time}.webp   static mode (no WebGL, Save-Data)
//   img/og-forma.jpg                                         share image
// Run it after the model, the materials or the lighting change, otherwise the poster and the
// stills show a different building from the canvas.
//
//   node scripts/dev-server.mjs &
//   LAB_TOOLS=/tmp/lab-tools node docs/lab/sculta/forma-studio-architecture/render-stills.mjs
//
// LAB_TOOLS is a folder outside the repo with playwright and sharp installed (see docs/lab/README.md).
// BASE (default http://localhost:4200) is the server; CHROME is an optional browser executable.
// The browser is asked for the real GPU (--use-angle=metal on a Mac); it also works on software GL.
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(path.join(process.env.LAB_TOOLS || process.cwd(), 'noop.js'));
const { chromium } = require('playwright');
const sharp = require('sharp');

const here = path.dirname(fileURLToPath(import.meta.url));
const IMG = path.join(here, '../../../../public/lab/forma-studio-architecture/img');
const URL = (process.env.BASE || 'http://localhost:4200') + '/lab/forma-studio-architecture/';
const FLOORS = ['rovere', 'travertino', 'cotto'], WALLS = ['pietra', 'calce', 'cemento'];
const TIMES = [[8.5, 'mattino'], [12.5, 'mezzogiorno'], [16, 'pomeriggio'], [19.9, 'sera']];

const browser = await chromium.launch({
  executablePath: process.env.CHROME || undefined,
  args: [...(process.platform === 'darwin' ? ['--use-angle=metal'] : []), '--enable-gpu', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'],
});

async function open(width, height) {
  const page = await (await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1 })).newPage();
  await page.goto(URL + '?lang=it');
  await page.waitForFunction(() => window.__forma && document.getElementById('stage').classList.contains('live'), null, { timeout: 60000 });
  await page.waitForTimeout(3200); // the opening line drawing
  return page;
}
// only the canvas: everything else on the page is hidden for the capture
const canvasOnly = (page) => page.addStyleTag({ content: 'body{visibility:hidden!important}#scene{visibility:visible!important;opacity:1!important}' });
const settle = (page, ms) => page.waitForTimeout(ms);
// quality 62 keeps the 38 stills near 1.5 MB in all; the posters are on the entry path and
// are replaced by the canvas within a second or two, so they go lower still
const webp = async (page, file, quality = 62) => {
  const png = await page.locator('#scene').screenshot();
  await sharp(png).webp({ quality, effort: 6 }).toFile(path.join(IMG, file));
  console.log(file);
};

// posters: the hero exactly as the canvas first shows it, wide (text column on the left) and stacked
{
  const page = await open(1600, 1000);
  await canvasOnly(page);
  await webp(page, 'still-axon-wide.webp', 40);
  await page.context().close();
}
{
  const page = await open(900, 1957); // the stacked stage is 46svh tall: 900 x 900
  await canvasOnly(page);
  await webp(page, 'still-axon-narrow.webp', 50);
  await page.context().close();
}

// static-mode stills, centre-framed
{
  const page = await open(1400, 1000);
  await canvasOnly(page);
  const at = (station) => page.evaluate((t) => { const s = window.__forma.scene; s.setOffset(false); s.setView(null); s.setProgress(t); s.snap(); }, station);
  await at(1); await settle(page, 600); await webp(page, 'stills/s1.webp');
  await at(2); await settle(page, 600); await webp(page, 'stills/s2.webp');
  await at(3);
  for (const floor of FLOORS) for (const wall of WALLS) {
    await page.evaluate(([f, w]) => { const s = window.__forma.scene; s.setMaterial('floor', f); s.setMaterial('wall', w); }, [floor, wall]);
    await settle(page, 900); // the finishes cross-dissolve
    for (const [hour, name] of TIMES) {
      await page.evaluate((h) => window.__forma.scene.setHour(h, false), hour);
      await settle(page, 350);
      await webp(page, `stills/s3-${floor}-${wall}-${name}.webp`);
    }
  }
  await page.context().close();
}

// share image: the hero as a visitor sees it
{
  const page = await open(1200, 630);
  await sharp(await page.screenshot()).jpeg({ quality: 84, mozjpeg: true }).toFile(path.join(IMG, 'og-forma.jpg'));
  console.log('og-forma.jpg');
  await page.context().close();
}
await browser.close();
