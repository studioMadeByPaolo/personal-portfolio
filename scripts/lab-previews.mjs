// Regenerates the Lab preview images from the real concept pages.
//
// Needs Playwright (Chromium) and sharp. They are NOT dependencies of the site, so install them
// somewhere outside the repo and point LAB_TOOLS at that folder:
//
//   mkdir -p /tmp/lab-tools && (cd /tmp/lab-tools && npm init -y && npm i playwright sharp && npx playwright install chromium)
//   node scripts/dev-server.mjs &                       # serves public/ on :4200
//   LAB_TOOLS=/tmp/lab-tools node scripts/lab-previews.mjs            # every published concept
//   LAB_TOOLS=/tmp/lab-tools node scripts/lab-previews.mjs serein-spa # only some
//   LAB_TOOLS=/tmp/lab-tools node scripts/lab-previews.mjs --og       # only the Lab share image (og-lab.jpg)
//
// Env: LAB_BASE (default http://localhost:4200), LAB_CHROMIUM (path to a Chromium binary, optional).
//
// Output, per concept, in public/lab/previews/:
//   <slug>-desktop.webp      1440×900  hero, desktop layout
//   <slug>-desktop-720.webp   720×450  same frame, small
//   <slug>-detail.webp        960×600  a second frame further down the page (hover cross-fade)
//   <slug>-mobile.webp        780×1688 hero, phone layout (390×844 at 2x)
//   <slug>-mobile-390.webp    390×844  same frame, small
// The concept list comes from public/lab/registry.js; CAPTURE below only holds per-concept
// framing tweaks. A new concept works with the defaults.
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const pub = path.join(here, '..', 'public');
const outDir = path.join(pub, 'lab', 'previews');
const require = createRequire(path.join(process.env.LAB_TOOLS || process.cwd(), 'noop.js'));
const { chromium } = require('playwright');
const sharp = require('sharp');

const BASE = process.env.LAB_BASE || 'http://localhost:4200';
const sandbox = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(pub, 'lab', 'registry.js'), 'utf8'), sandbox);
const registry = sandbox.window.LAB_REGISTRY;

// detail: where the second frame is taken. A number is a scroll position in viewport heights,
// a string is a selector scrolled to the top of the viewport (offset in px optional).
// wait: ms to let the hero settle (3D scenes need longer). hide: extra selectors to hide.
const DEFAULTS = { detail: 1.6, wait: 2500, detailWait: 1800, hide: [] };
const CAPTURE = {
  'velvet-hour-cocktail-bar': { wait: 7000 },                      // 3D bar fades in
  'atelier-meridian-watchmaker': { wait: 4500, detail: 2.6 },      // exploded view
  'materia-fine-dining': { wait: 4000, detail: 2.0 },              // dish lifted into its layers
  'forma-studio-architecture': { wait: 4000 },
  'serein-spa': { detail: ['#trattamenti', 240] },                 // treatment explorer
  'pulse-yard-fitness': { detail: ['#orario', 60] },               // weekly timetable
  'noor-field-photography': { detail: ['#provini', 60] },          // contact sheet
  'vector-north-consulting': { detail: ['#esempio', 300] },        // decision matrix
};
// The "Concept di Made by Paolo" markers are page chrome, not part of the design being shown.
const HIDE_ALWAYS = ['a.concept', 'p.concept', 'div.concept', '.concept-bar', '.concept-strip', '.concept-top'];

const ogOnly = process.argv.includes('--og');
const only = process.argv.slice(2).filter(a => !a.startsWith('--'));
const items = registry.concepts.filter(c => c.status === 'published' && (!only.length || only.includes(c.slug)));
if (!items.length) { console.error('No matching published concepts.'); process.exit(1); }
fs.mkdirSync(outDir, { recursive: true });

const browser = await chromium.launch({
  executablePath: process.env.LAB_CHROMIUM || undefined,
  args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--hide-scrollbars'],
});

async function open(slug, viewport, dpr, mobile) {
  const cfg = { ...DEFAULTS, ...(CAPTURE[slug] || {}) };
  const ctx = await browser.newContext({ viewport, deviceScaleFactor: dpr, isMobile: mobile, hasTouch: mobile, locale: 'it-IT', reducedMotion: 'no-preference' });
  const page = await ctx.newPage();
  await page.goto(`${BASE}/lab/${slug}/?lang=it`, { waitUntil: 'load' });
  await page.addStyleTag({ content: `${[...HIDE_ALWAYS, ...cfg.hide].join(',')}{display:none!important}` });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(cfg.wait);
  return { ctx, page, cfg };
}
const webp = (buf, width, file, quality = 80) =>
  sharp(buf).resize({ width }).webp({ quality, effort: 6 }).toFile(path.join(outDir, file));

for (const { slug } of ogOnly ? [] : items) {
  const t0 = Date.now();
  // desktop hero + detail
  let { ctx, page, cfg } = await open(slug, { width: 1440, height: 900 }, 1, false);
  const hero = await page.screenshot({ type: 'png' });
  await webp(hero, 1440, `${slug}-desktop.webp`, 80);
  await webp(hero, 720, `${slug}-desktop-720.webp`, 78);
  if (typeof cfg.detail === 'number') {
    // scroll in steps so scroll-driven pages pass through their intermediate states
    const target = Math.round(cfg.detail * 900);
    for (let y = 0; y <= target; y += 150) { await page.evaluate(v => window.scrollTo(0, v), Math.min(y, target)); await page.waitForTimeout(60); }
    await page.evaluate(v => window.scrollTo(0, v), target);
  } else {
    const [sel, off = 0] = [].concat(cfg.detail);
    await page.evaluate(([s, o]) => { const el = document.querySelector(s); window.scrollTo(0, el.getBoundingClientRect().top + scrollY + o); }, [sel, off]);
  }
  await page.waitForTimeout(cfg.detailWait);
  await webp(await page.screenshot({ type: 'png' }), 960, `${slug}-detail.webp`, 78);
  await ctx.close();
  // phone hero
  ({ ctx, page, cfg } = await open(slug, { width: 390, height: 844 }, 2, true));
  const phone = await page.screenshot({ type: 'png' });
  await webp(phone, 780, `${slug}-mobile.webp`, 76);
  await webp(phone, 390, `${slug}-mobile-390.webp`, 78);
  await ctx.close();
  console.log(`${slug}  ${((Date.now() - t0) / 1000).toFixed(1)}s`);
}
// Share image of the Lab page itself: its own hero, in English, at Open Graph size.
if (ogOnly || !only.length) {
  const ctx = await browser.newContext({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1, locale: 'en-US', reducedMotion: 'reduce' });
  const page = await ctx.newPage();
  await page.goto(`${BASE}/lab/?lang=en`, { waitUntil: 'load' });
  await page.addStyleTag({ content: '.nav{position:absolute!important;inset:0 0 auto 0}.nav-links,.nav-right,.show-ctl{visibility:hidden}' });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(1500);
  await sharp(await page.screenshot({ type: 'png' })).jpeg({ quality: 86, mozjpeg: true }).toFile(path.join(outDir, 'og-lab.jpg'));
  await ctx.close();
  console.log('og-lab.jpg');
}
await browser.close();
console.log(`Done → ${path.relative(process.cwd(), outDir)}`);
