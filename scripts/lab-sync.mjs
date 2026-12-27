// Keeps the two static lists that cannot read the registry at runtime in step with it:
//   - public/sitemap.xml          the /lab/ page and one <url> per published concept
//   - public/lab/index.html       the <noscript> list of links
// Both are rewritten between their "lab:…:start" / "lab:…:end" markers. No dependencies.
//
//   node scripts/lab-sync.mjs           rewrite
//   node scripts/lab-sync.mjs --check   exit 1 if something is out of date (changes nothing)
//   node scripts/lab-sync.mjs --touch   also set every Lab lastmod to today
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const pub = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'public');
const ORIGIN = 'https://www.madebypaolo.it';
const check = process.argv.includes('--check');

const sandbox = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(pub, 'lab', 'registry.js'), 'utf8'), sandbox);
const concepts = sandbox.window.LAB_REGISTRY.published();
const missing = concepts.filter(c => !fs.existsSync(path.join(pub, c.url, 'index.html')));
if (missing.length) { console.error('Registry entries without a folder:', missing.map(c => c.slug).join(', ')); process.exit(1); }

// lastmod: keep the date already in the sitemap (file times change on every checkout); a URL that
// is new gets today's date. Pass --touch to stamp every Lab URL with today's date.
const today = new Date().toISOString().slice(0, 10);
const known = {};
for (const m of fs.readFileSync(path.join(pub, 'sitemap.xml'), 'utf8').matchAll(/<loc>([^<]+)<\/loc>\s*<lastmod>([^<]+)<\/lastmod>/g)) known[m[1]] = m[2];
const day = loc => (process.argv.includes('--touch') ? today : known[loc] || today);
const escXml = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');

const sitemap = [
  `  <url>
    <loc>${ORIGIN}/lab/</loc>
    <lastmod>${day(`${ORIGIN}/lab/`)}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.9</priority>
    <xhtml:link rel="alternate" hreflang="it" href="${ORIGIN}/lab/"/>
    <xhtml:link rel="alternate" hreflang="en" href="${ORIGIN}/lab/?lang=en"/>
    <xhtml:link rel="alternate" hreflang="x-default" href="${ORIGIN}/lab/"/>
  </url>`,
  ...concepts.map(c => `  <url>
    <loc>${ORIGIN}${c.url}</loc>
    <lastmod>${day(`${ORIGIN}${c.url}`)}</lastmod>
    <changefreq>yearly</changefreq>
    <priority>0.5</priority>
  </url>`),
].join('\n');

const noscript = '        <ul>\n' + concepts.map(c =>
  `          <li><a href="${c.url}">${escXml(c.name)}</a> — ${escXml(c.kind.it)} (concept)</li>`).join('\n') + '\n        </ul>';

function between(file, startRe, endRe, body) {
  const src = fs.readFileSync(file, 'utf8');
  const s = src.match(startRe), e = src.match(endRe);
  if (!s || !e) { console.error(`Markers not found in ${file}`); process.exit(1); }
  const out = src.slice(0, s.index + s[0].length) + '\n' + body + '\n' + src.slice(src.lastIndexOf('\n', e.index) + 1);
  if (out === src) return false;
  if (!check) fs.writeFileSync(file, out);
  return true;
}
const changed = [
  between(path.join(pub, 'sitemap.xml'), /<!-- lab:start[^>]*-->/, /<!-- lab:end -->/, sitemap) && 'sitemap.xml',
  between(path.join(pub, 'lab', 'index.html'), /<!-- lab:noscript:start[^>]*-->/, /<!-- lab:noscript:end -->/, noscript) && 'lab/index.html',
].filter(Boolean);

if (check) { if (changed.length) { console.error('Out of date:', changed.join(', ')); process.exit(1); } console.log('In sync.'); }
else console.log(changed.length ? `Updated: ${changed.join(', ')}` : 'Already in sync.');
