# Velvet Hour — Cocktail bar (Creative Lab concept 01)

Fictional concept site. Nothing here describes a real business.

## Route and structure

- Served at `/lab/velvet-hour-cocktail-bar/` from `public/lab/velvet-hour-cocktail-bar/` (plain static HTML/CSS/ES modules, no build step, relative URLs only).
- `index.html` — all copy and content in the DOM (Italian, with an IT/EN toggle stored in `localStorage` under the shared key `lang`; `?lang=en` also works).
- `css/velvet.css` — the whole look.
- `js/main.js` — language, header/panel, scroll beats, render loop, ritual UI, booking mock.
- `js/kit.js` — shared 3D kit (procedural canvas textures, glass/liquid materials, authored environment map, shader pre-compile).
- `js/glb.js` — reader for the model files in `models/` (see "3D models").
- `js/scene.js` — the bar diorama (hero). `js/ritual.js` — the single-glass "rituale" scene.
- `models/bar.glb`, `models/ritual.glb` — the Sculta models. Sources in `docs/lab/sculta/velvet-hour-cocktail-bar/`.
- Debug switches: `?mode=stills` forces the no-WebGL presentation, `?mode=live` forces WebGL, `?debug` exposes `window.__vh`.

## What it is

- **Hero (01 Arrivo):** a real-time three.js bar diorama — walnut counter, brass rail, 93 instanced unlabeled bottles in 7 silhouettes on a back-lit rack, pendants, velvet curtains, stools, a signature coupe. The bottles, glassware, bar tools, stools, pendants, table lamp and counter top are modelled in Sculta; the room, shelves and curtains are built in code. One camera follows three scroll-defined viewpoints (enter / approach / sit) with a hold at each; two warm light pools travel across the rack; the light look drifts from amber to oxblood as you sit. No scroll hijacking: the section is a tall sticky stage and the camera eases toward native scroll position.
- **Signature interaction (02 Il rituale):** pick one of four drinks; the previous glass slides away, a new silhouette slides in, and the drink is built in sequence (pour with a rising clipped liquid mesh and wobbling surface, ice cube/spear, citrus twist drawn in, garnish). Step chips mirror the sequence; "Rifai il gesto" replays it.
- 03 La carta is a plain-text menu on an ivory "printed card" section (also available as a side panel from the header). 04 La sala uses photographs. 05 Visita has fictional hours, an illustrated fake map and a local booking demo.

## Deviations from the brief (deliberate)

- The repo is a static Express site, so: three.js instead of React Three Fiber/Drei; a small hand-written scroll/tween driver instead of GSAP ScrollTrigger; no Next.js.
- The props are GLB files modelled offline in Sculta (see "3D models"); the room shell, shelves, fluted counter front and curtains are still authored in code. Lighting is not baked in a DCC tool: three spotlights and two point lights are real, the pools under the pendants and the table lamp, the highlights and the contact shadows are additive decals, sprites and blob shadows, and reflections come from a small authored light studio prefiltered with PMREM (no HDR file).
- Glass is not refractive: it is a physically based standard material whose alpha rises with fresnel and specular energy, drawn on models with real wall thickness. Transmission (`MeshPhysicalMaterial`) was left out because it costs a second pass of the scene every frame.
- The liquid is not simulated (as the brief asks): a modelled liquid volume + clipping plane + surface disc. Citrus peels, rosemary, bubbles and oil drops are still generated in code.

## Libraries (vendored)

| Library | Version | Licence | File |
|---|---|---|---|
| three.js | 0.170.0 (r170), from the npm tarball, reduced to the classes the page imports | MIT (text in `vendor/three.LICENSE.txt`, licence banner kept in the file) | `vendor/three.velvet.min.js` (543 KB raw, 138 KB gzip; the full build is 692 KB / 171 KB) |

`vendor/three.velvet.min.js` is `build/three.module.min.js` of `three@0.170.0` bundled through `docs/lab/sculta/velvet-hour-cocktail-bar/three-entry.mjs`, which lists the names in use; the command is in that file (esbuild 0.25.12 was used). If the page starts using a three.js class that is not on the list, the import is `undefined`: add the name and rebuild.

No other JS libraries. The models need no loader library and no decoder (`js/glb.js` is under 50 lines). Fonts are self-hosted: Bodoni Moda and Archivo Narrow, both SIL OFL 1.1 (see `fonts/LICENSE.txt`), latin subsets downloaded from Google Fonts.

## 3D models

The props are modelled in Sculta 0.5.1 (npm package `sculta-3d`), an offline modelling tool. Sculta runs at build time only. It is GPL software: neither Sculta nor its WASM is shipped, loaded or needed by the site, which only serves the two GLB files it produced. The models themselves are original work for this project.

| File | Parts | Size |
|---|---|---|
| `models/bar.glb` | 7 bottles (glass, liquid, stopper each), coupe and mixing glass with their liquid, bar spoon, jigger, cobbler shaker, old fashioned glass, orange, stool (brass, velvet), pendant (shade, lining, bulb), table lamp (brass, shade), counter top: 38 parts, 9,392 vertices, 14,370 triangles | 145 KB |
| `models/ritual.glb` | coupe, old fashioned, highball and Nick & Nora glasses with their liquid volumes, ice cube, ice spear, cherry, pick: 12 parts, 7,275 vertices, 14,168 triangles | 113 KB |

What changed against the code-built props: real proportions in millimetres (a 14 cm coupe, a 9 cm old fashioned, 25 to 37 cm bottles), glass with wall thickness, a heavy base and a rolled lip, punts under the bottles, a square and an eight-sided bottle, bevelled and rounded edges on metal, a bullnose on the counter top, liquid as a volume that fits inside the glass.

Sources and tools, in `docs/lab/sculta/velvet-hour-cocktail-bar/`:

- `bar.sculta`, `ritual.sculta` — the models. Units are millimetres, Z is up. Every part is named `<prop>_<role>` (`coupe_glass`, `coupe_liquid`); the page looks parts up by that name, and the role decides the shader.
- `pack.mjs` — repacks Sculta's GLB for the page: one node per part at its own origin, positions as normalised int16 (`KHR_mesh_quantization`), triangle strips, no normals, no `extras`. It is still plain glTF 2.0, but a viewer that does not compute smooth normals shows it faceted. No Draco or meshopt, because the production CSP has no `wasm-unsafe-eval`; no embedded textures, because GLTFLoader would turn them into `blob:` URLs that `img-src` blocks.
- `three-entry.mjs` — the list of three.js names for the reduced bundle (see "Libraries").

Rebuild (Node, with `sculta` on the path, for example `npm i sculta-3d` outside the repo):

```sh
cd docs/lab/sculta/velvet-hour-cocktail-bar
for n in bar ritual; do
  sculta eval --strict --critique --profile visual --scene --out /tmp/$n.glb $n.sculta
  node pack.mjs /tmp/$n.glb ../../../../public/lab/velvet-hour-cocktail-bar/models/$n.glb
done
sculta render --scene --view iso --size 1100 --out /tmp/bar.png bar.sculta   # preview without a GPU
```

Both scripts pass `--strict` (watertight, manifold). `--critique` reports nothing for either file. `pack.mjs` checks that every strip reproduces the original triangles and fails otherwise.

On the page, `js/glb.js` reads the files with `fetch`, rebuilds the triangle lists and computes the normals (Sculta has already split the vertices along hard edges, so averaging per vertex keeps them hard). Brass, steel, the orange and the cherry take colour, metalness and roughness from the GLB materials; glass, liquid, velvet and the emissive shades use the page's own shaders. The poster stills must be re-rendered when a model changes (they are captures of the live scenes).

## Asset provenance

Code-made (original, by this project):
- `models/bar.glb`, `models/ritual.glb` — modelled for this project in Sculta (see "3D models"). No third-party meshes, no textures.
- `img/hero-1..3.webp` and `img/hero-1..3-p.webp` — stills rendered from the hero scene itself (landscape 1920×1080 and portrait 900×1600) with headless Chromium. Used as LCP poster and as the stills presentation. Re-rendered after the models changed (WebP quality 74).
- `img/ritual-*.webp` — stills rendered from the ritual scene (800×1000), used as poster and no-WebGL fallback. Re-rendered too.
- `img/og.jpg` — 1200×630 screenshot of the hero. Not re-rendered: it still shows the earlier, code-built props.
- Brand mark, map, grain, icons: inline SVG / CSS.

Photographs (section "La sala" only), all from Unsplash under the Unsplash License (free for commercial use, no permission required; not Unsplash+). Cropped, resized, converted to WebP and lightly warm-graded in CSS:

| File | Source | Author |
|---|---|---|
| `img/sala-wide.webp`, `img/sala-wide-1100.webp` | https://unsplash.com/photos/turned-on-bar-lights-KIdkIGmYdBM | Jason Leung (@ninjason) |
| `img/sala-1.webp` | https://unsplash.com/photos/red-sofa-illuminated-by-a-wall-lamp-Hk9y6uaGj_Y | XinXin (@xinhao_6036) |
| `img/sala-2.webp` | https://unsplash.com/photos/bottles-on-backlit-bar-shelves-uTydPIXsMEU | Emanuel Haas (@dermanuskript) |
| `img/sala-3.webp` | https://unsplash.com/photos/a-person-holding-a-spoon-over-a-red-drink-CyvVuIJ8YBI | Doğu Tuncer (@tuncerdogu) |

Caveats on the photos: the licence wording and authors were read from each photo page through an automated page fetch, not by a person in a browser. Unsplash gives no property or model releases; `sala-wide` shows a real (unnamed) venue interior with small, unreadable bottles in the background, and `sala-3` shows a tattooed forearm (no face). The footer credits the photographers and says the photos show other places.

## Accessibility

- All core content (copy, full menu, hours, booking) is ordinary DOM; canvases are `aria-hidden`.
- Semantic headings, skip link, visible focus rings, native `<dialog>` for the menu panel (focus trapped, Esc closes, focus returns), drink selector as buttons with `aria-expanded`, form errors via `role="alert"`, success state receives focus.
- `prefers-reduced-motion`: the hero uses the three stills cross-faded by scroll (no camera motion, no WebGL), the ritual renders each drink in its final state without the sequence, reveals and the cue animation are off.
- "Ferma le luci" button stops the continuous light/camera drift in both scenes.
- No WebGL, context loss, Save-Data, ≤2 GB device memory or ≤2 cores, or a model file that fails to load: stills for the hero and poster images for the ritual; every flow still works. If frame time stays above ~40 ms the hero lowers its pixel ratio twice, then hands over to the stills.
- Known gap: the "Guarda come nasce" link in the third hero beat is only tabbable once that beat is on stage (hidden beats are `visibility:hidden`); the three "Entra / Avvicinati / Siediti" buttons give keyboard access to the beats, and the link only duplicates the "Il rituale" nav item.
- Contrast was chosen by eye against the palette (ivory/amber on plum, plum on ivory); it was not run through an automated contrast audit. No screen-reader pass was done.

## Measured

Headless Chromium 1234 on an Apple M4 Pro, served by `scripts/dev-server.mjs` (production CSP, no compression), cache off. Medians of 5 runs per side, range in brackets, the two versions alternated run by run because the machine was busy with other jobs (load average 22 to 36). "Before" is the page with every prop built in code and the full three.js build.

Two GL backends, because they answer different questions. The default headless backend is SwiftShader, a software rasteriser: nothing in it runs in the background, so its times are only good for comparing the two versions. `--use-angle=metal` uses the real GPU. There the harness adds a per-load constant to every shader, so each run compiles from cold as on a first visit (without that, the driver cache hides the cost after the first run).

| | Before | After |
|---|---|---|
| **Real GPU (Metal), desktop 1440×900, cold shaders** | | |
| First contentful paint | 100 ms (100–1072) | 100 ms (96–128) |
| Page answers (text painted, scroll works) | 1980 ms (1963–3478) | 247 ms (229–293) |
| First 3D frame | 1987 ms (1971–3494) | 578 ms (552–629) |
| Longest main-thread task | 1890 ms (1870–2254) | 114 ms (105–127) |
| Long tasks, total | 1890 ms (1870–3404) | 114 ms (105–127) |
| One hero frame, GPU-synchronised | 2.9 ms (2.4–3.3) | 2.1 ms (1.8–2.3) |
| **Real GPU (Metal), 390×844, DPR 3, 4× CPU throttle, cold shaders** | | |
| First contentful paint | 184 ms (168–200) | 200 ms (164–212) |
| First 3D frame | 2308 ms (2297–2362) | 861 ms (844–916) |
| Longest main-thread task | 2029 ms (2012–2078) | 168 ms (164–181) |
| Long tasks, total | 2085 ms (2029–2136) | 245 ms (221–286) |
| **Software GL (SwiftShader), desktop 1440×900** | | |
| First 3D frame | 5290 ms (4971–5497) | 4285 ms (4061–8555) |
| Longest main-thread task | 4226 ms (4045–4359) | 3025 ms (2902–6935) |
| Long tasks, total | 7128 ms (6678–8115) | 5043 ms (4632–9354) |
| Frame interval, steady | 383 ms (316–433) | 327 ms (308–908) |
| **Software GL, 390×844, 4× CPU throttle** | | |
| First 3D frame | 5477 ms (5369–9418) | 4020 ms (3860–4116) |
| Longest main-thread task | 4134 ms (3983–7866) | 2853 ms (2724–2922) |
| Frame interval, steady | 117 ms (108–217) | 142 ms (118–466) |
| **Transferred on entry (uncompressed server)** | | |
| Desktop | 1,004,925 B | 993,514 B |
| Mobile | 1,000,813 B | 989,419 B |

- What was slow: the first frame compiled and linked 17 shader programs on the main thread, each carrying loops for 6 spotlights and 4 point lights. On the real GPU that was one 1.9 s task in which the page could not scroll. Building the scene in JavaScript took about 50 ms and was never the problem; nor was the download.
- What removed it: shaders compile in the background before the first frame (`KHR_parallel_shader_compile` through `compileAsync`); three.js no longer reads the shader info logs, which made the first frame wait for every program; 3 spotlights and 2 point lights instead of 6 and 4; the scene is built in slices with a pause between them. Browsers without the extension compile one material per task: with the extension hidden on the same GPU the longest task was about 310 ms and the rest about 110 ms each (2 runs).
- Software GL still shows one 2.9 to 3.0 s task. It is the rasteriser compiling shaders at first draw, inside the browser and not in page code (3.3 s of the profile is outside JavaScript), so the page cannot split it. It is 28 to 31 % shorter than before because there are fewer and smaller shaders.
- First contentful paint did not change. In the software runs the version measured second painted later, whichever it was; swapping the order moved the gap to the other side.
- The steady frame interval on the real GPU is the display's 8.3 ms for both versions, so the frame cost is given as the time to draw 20 frames and read one pixel back. The mobile software difference (117 against 142 ms) is inside the run-to-run range.
- Bytes: the two entry totals are from the same uncompressed local server. The hero model (145 KB) is paid for by the smaller three.js bundle (149 KB less) and lighter posters. Behind a compressing CDN the JavaScript shrinks further and the GLB may not; `bar.glb` is 66 KB gzipped if the CDN does compress it. `ritual.glb` (113 KB) loads only when the ritual section is near.
- Both canvases stop rendering when off-screen (checked by counting draw calls: none while neither canvas is on screen) and when the tab is hidden. DPR is capped at 1.5 (1.25 on small screens).
- Not measured: a real phone, Windows (where shader compilation is usually slower than on Metal), Firefox and Safari.

## Verified in the browser

Playwright driving the installed Chromium, with screenshots reviewed at 360, 390, 768, 1024, 1440 and 1920 px wide, plus 844×390 and 740×360 landscape:
- no horizontal overflow at any of those sizes; console clean (no errors/warnings), no failed or external requests, with and without the production CSP header (`upgrade-insecure-requests` left out of the local test because it cannot work on `http://localhost`);
- hero at the three scroll beats; drink switching (mid-sequence and end state) for all four; replay; pause; menu panel open/Esc/focus return; IT/EN toggle; booking validation (empty name, Monday, valid) with zero network requests on submit; `?mode=stills`; emulated reduced motion; JavaScript disabled (content readable, layout simplified).
- After the move to Sculta models the same checks were scripted again (software GL and Metal): the six widths, console and CSP, all four drinks, IT/EN, marker and footer links, menu panel, booking, `?mode=stills`, reduced motion, WebGL unavailable, and a model file that fails to load. All passed.
- Not tested: Safari/WebKit, Firefox, real touch devices, screen readers.

## Known limitations / notes for integration

- **Name:** a web search shows "Velvet Hour" is also the name of a real cocktail bar and kitchen listed in South Africa and of a US mobile-bar company. This concept is set in Turin, says in the footer that it is fictional and unrelated to venues of the same name, but the owner may prefer to rename it.
- `og:image` is an absolute URL on `https://www.madebypaolo.it/lab/velvet-hour-cocktail-bar/img/og.jpg`; adjust if the route changes. `robots` meta and a `CreativeWork` JSON-LD block were added at integration (see "Lab integration").
- The "concept di Made by Paolo" marker is a fixed pill (`.concept`), top-left during the hero and bottom-left afterwards, linking to `/lab/`; the footer repeats the disclaimer. The pill fades out whenever it would touch a control (drink buttons, step chips, form fields, footer links), at every viewport including short landscape phones.
- No CSP change is needed. No workers, no `blob:` URLs, no external requests.
- The stills are renders of the same scene, so they match the live view; they are not regenerated automatically if the scene code or a model changes.
- The Lab preview images in `public/lab/previews/` and `img/og.jpg` were captured before the Sculta models and still show the code-built props. Regenerate the previews with `scripts/lab-previews.mjs velvet-hour-cocktail-bar` and bump `V` in the registry.
- English copy is a straightforward translation; drink and dish names stay Italian by design.

## Lab integration

- **Metadata:** canonical and `og:url` on `https://www.madebypaolo.it/lab/velvet-hour-cocktail-bar/`, `og:image` moved to the **www** domain (`img/og.jpg`, 1200×630, with width/height) and `twitter:image`, `robots` = `index, follow, max-image-preview:large`, one JSON-LD `CreativeWork` block (fictional design concept, part of "Made by Paolo — Lab"); no business-type structured data.
- **Language:** uses the portfolio's shared `localStorage` key `lang` (`it`/`en`); the private key `vh-lang` is no longer read or written. Initial language: `?lang=it|en` (wins and is saved) → `localStorage.lang` → browser language starting with `en` → `it`. The toggle writes `lang`. `<html lang>`, `document.title` and the meta description follow the active language. The English meta description is new (`T.en.desc` in `js/main.js`).
- **Marker:** `.concept` links to `/lab/` (all Lab links now have the trailing slash) and has an accessible name that contains the visible text and says where it goes ("Concept di Made by Paolo, progetto di design fittizio: torna al Lab" / EN equivalent). A small block in `js/main.js` ("concept marker: step aside…") checks on scroll/resize/click whether the marker's box touches any visible link, button or form control and, if so, fades it out (`.concept.is-aside`) until it is clear again, so it never sits on a control. In this concept the ritual step chips (`.ritual-steps li`) count as controls too, which fixes the short-landscape overlap noted above. The marker text now lives in a `<span data-en>` so the amber dot is no longer lost when switching to English.
- **CTA:** one footer link next to the credit, "Ti piace? Immaginalo per la tua attività →" / "Like it? Imagine this for your business →", `href="/?concept=velvet-hour-cocktail-bar#contatti"`.
- **Fictional statement:** the footer already said, in both languages, that this Velvet Hour does not exist and has no link to any real venue of the same name; left as is.

## Audit fixes, 28 December 2026

These changes answer findings VELVET-01 to VELVET-06 of `audit-2026-12-28.md`. They replace the older statements above where the two disagree.

- **Header over the rack.** The gradient behind the header (`.top::before`) is darker and reaches 2.6rem below the bar, so the links stay readable at the third hero viewpoint. The marker's background in the hero went from .55 to .82.
- **Drink picked off screen.** Below 900 px the glass is not sticky. When a visitor picks a drink and less than 60% of the glass is visible, `showStage()` in `js/main.js` scrolls the stage into view. It uses an instant scroll with reduced motion.
- **Marker.** The step-aside test now covers text as well as controls. It measures the line boxes of every text node that the marker's box reaches, so the booking error and headings are included. The marker has a transparent `::after` that extends its tap area by 8 px, and the test keeps the same distance.
- **Hyphens and dashes.** `'Velvet Dash'` is a second `@font-face` on the Archivo Narrow file, limited by `unicode-range` to the hyphen and the dashes. It is first in `--serif`, so Bodoni's hairline hyphen is never used. No markup changed.
- **Tap targets.** `.brand`, `.btn-small` and the hero viewpoint buttons are at least 44 px. The footer CTA has vertical padding.
- **Cache.** `css/velvet.css` and `js/main.js` are referenced with `?v=3`. The other modules and the images did not change and keep `?v=2`.
