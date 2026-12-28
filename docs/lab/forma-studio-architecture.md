# Forma Studio — architecture and interiors (Lab concept 05)

Fictional design concept. "Forma Studio" is a placeholder name; many real practices use similar names and no affiliation is implied (the footer says so).

## Route and files

- Route: `/lab/forma-studio-architecture/` → `public/lab/forma-studio-architecture/index.html`
- `css/forma.css` — all styles
- `js/main.js` — page behaviour (language, scroll progress, study controls, static fallback, reveals, mock form)
- `js/scene.js` — the three.js scene: materials, lighting, camera path, render loop (loaded lazily with `import()`)
- `js/glb.js` — a small reader for the model file (no GLTFLoader)
- `js/textures.js` — procedural material library (2D canvases, shared by the 3D materials and the DOM swatches)
- `models/pavilion.glb`, `models/pavilion.glb.gz` — the pavilion model, built from the Sculta source (see "Rebuild the model")
- `vendor/three.forma.min.js`, `vendor/three.forma.entry.js`, `vendor/three.LICENSE.txt`
- `fonts/` — self-hosted woff2 (latin subsets)
- `img/` — photos, poster stills, `img/stills/` (38 static-mode renders), `og-forma.jpg`, `favicon.svg`

Plain static HTML, CSS, and ES modules. The site has no build step. The model and the three.js bundle are built by hand and committed (see "Rebuild the model" and "Libraries").

Sources that are not served:

- `docs/lab/sculta/forma-studio-architecture/pavilion.sculta` — the model, written for Sculta
- `docs/lab/sculta/forma-studio-architecture/build.mjs` — turns the Sculta output into `models/pavilion.glb`
- `docs/lab/sculta/forma-studio-architecture/render-stills.mjs` — re-renders the posters, the static stills, and the share image

## What it is

- **Hero**: a chalk "architect's model" of the Padiglione Corte in axonometric view, roof lifted off, edge lines drawing themselves in. Text sits in a left editorial column over the full-bleed canvas.
- **Signature interaction**: scrolling lowers the roof, turns the clay model into materials and moves the camera along an explicit path: axonometric → court threshold → interior I (living room) → interior II (fireplace wall). In the study panel, three labelled swatch groups (floor, fireplace wall, joinery/ceiling; three finishes each) cross-dissolve the materials, a time-of-day slider plus four presets move the sun (shadow map, sky, lamps and fire at dusk), three viewpoint buttons override the camera, a blueprint overlay adds a 2 m grid, dimension lines, structural axes, a 0–1–2–5 m scale bar and a north arrow (labels are DOM, projected from 3D), and Reset restores everything.
- Sections: 01 pavilion, 02 material/light study, 03 three fictional case studies (photo, facts, coded plan diagram, detail), 04 approach, 05 contact with a mock inquiry form.
- Italian by default, English toggle (`IT/EN`, also `?lang=en`), remembered in `localStorage` under the shared key `lang`.

## Libraries

| Library | Version | Licence | Use |
|---|---|---|---|
| three.js | 0.180.0 (from the npm package) | MIT, licence file vendored | WebGL scene |

No other runtime dependency. Scroll handling, tweens and reveals are hand-written.

`vendor/three.forma.min.js` is a subset of three.js: only the 31 names that `js/scene.js` imports, bundled with esbuild so that the rest is dropped. It is 495 KB (124 KB gzipped). The two stock files it replaces were 720 KB (180 KB gzipped). To rebuild it, follow the comment at the top of `vendor/three.forma.entry.js`. The same command reproduces the committed file byte for byte. When `js/scene.js` needs another three.js name, add the name to the entry file and rebuild.

Tools that run only when you rebuild, and are not part of the site:

| Tool | Version | Licence | Use |
|---|---|---|---|
| Sculta (`sculta-3d` on npm) | 0.5.1 | GPL-3.0-or-later | evaluates `pavilion.sculta` into meshes |
| esbuild | 0.28.2 | MIT | bundles the three.js subset |
| Playwright, sharp | any recent | Apache-2.0 | `render-stills.mjs` |

Sculta is GPL software, so it must stay a build-time tool. Do not copy Sculta or its WASM into `public/`. The browser only loads the GLB that Sculta helped to produce.

## Fonts (self-hosted, all SIL Open Font License 1.1, downloaded from Google Fonts)

- Archivo (variable, wght + wdth) — headings and text
- IBM Plex Mono 400/500 — labels, dimensions
- Instrument Serif Italic — accent words

## Asset provenance

Made in code: the whole pavilion (modelled in `pavilion.sculta`, see "The model"), every texture (canvas 2D: oak, travertine, cotto, split stone, limewash, board-formed concrete, weave, the painting), sky shader, blueprint lines, brand mark, icons, the three plan diagrams and the approach diagrams (inline SVG).

Rendered from the same model: `img/still-axon-wide.webp`, `img/still-axon-narrow.webp` (LCP posters), `img/stills/*.webp` (static mode: `s1`, `s2`, and `s3-{floor}-{wall}-{time}` for 3 floors × 3 walls × 4 times), `img/og-forma.jpg` (screenshot of the hero at 1200×630). `render-stills.mjs` captures all 41 files from the live page (see "Rebuild the model").

Photographs — all Unsplash, Unsplash License (free commercial use, no permission needed; none are Unsplash+). Cropped, resized to 1800/900 px wide, converted to WebP.

| File | Author | Source |
|---|---|---|
| `p1-main-*` | Manuel Szkolnik | https://unsplash.com/photos/modern-stone-patio-with-garden-bench-3wT3o0NX6Cg |
| `p1-detail-*` | Lasse Møller | https://unsplash.com/photos/gray-surface-HJ5zsJrJgAY |
| `p2-main-*` | Neon Wang | https://unsplash.com/photos/modern-concrete-room-with-large-windows-overlooking-mountains-fu0gz4lnoqo |
| `p2-detail-*` | Neon Wang | https://unsplash.com/photos/modern-room-with-large-windows-overlooking-a-lake-RXMxhm8HksY |
| `p3-main-*` | 和国 谢 | https://unsplash.com/photos/closed-wooden-door-vixV1HAss14 |
| `p3-detail-*` | Fito García | https://unsplash.com/photos/a-house-with-a-cactus-in-the-front-yard-wM4g_dRAlN0 |
| `contact-*` | Shio Yang | https://unsplash.com/photos/brown-wooden-chair-beside-white-wall-5lfwvz3Em7s |

The photos show real buildings (unnamed on the page, no visible signage). The case-study text attached to them is invented, and the page says so above the projects.

## The model

`pavilion.sculta` describes the Court Pavilion in metres, in the same axes as the three.js scene (the `B`, `BR`, and `CY` helpers at the top convert to Sculta's Z-up frame). It replaces the boxes that `js/scene.js` used to assemble at run time. What the Sculta version adds:

- walls 30 cm thick with real window openings and timber linings in the reveals
- a plinth, a floor finish, a roof slab with a parapet tray, gravel, a flue, and a timber soffit
- a welded steel glazing frame with 15 separate panes and a sliding leaf
- a fireplace wall with a recessed firebox, a liner, and a hearth
- cabinets with toe-kicks and shadow gaps between the doors
- bevelled edges on furniture, stone, and joinery, so that edges catch light
- two steps to the court, a pool with a rim, a coped garden wall with an opening, and two trees

Every part belongs to the group `body/...` or the group `roof/...`. The roof group is the part that lifts off in the axonometric. Every part has a named material (`floor`, `wall`, `joinery`, `glass`, and 20 more). `js/scene.js` maps each material name to a finish, and the three names `floor`, `wall`, and `joinery` are the ones that the study panel swaps. A material name that `js/scene.js` does not know stops the scene with an error and the page falls back to the stills.

`build.mjs` runs Sculta twice. The first run has the bevels and produces the solids. The second run has `DETAIL = 0` (no bevels) and produces the drawing lines, so that a bevelled edge draws as one line and not two. The script then merges parts by group, material, and shading, welds vertices, and writes positions as 16-bit integers on a 1 mm grid (`KHR_mesh_quantization`). Sculta's own export of the scene is 573 KB. The file that ships is 139 KB (64 KB as `pavilion.glb.gz`), with 33 meshes and about 7,200 triangles.

The GLB has no textures, no Draco, and no meshopt. The production CSP has no `blob:` image source and no `wasm-unsafe-eval`, and GLTFLoader needs one or the other for those features. Colour and grain come from `js/textures.js`, with UVs projected in `js/scene.js`.

`js/main.js` first requests `pavilion.glb.gz` and inflates it with `DecompressionStream`. If that request fails, or the browser has no `DecompressionStream`, `js/main.js` requests `pavilion.glb`. The sidecar exists because a CDN does not necessarily compress `.glb` responses.

### Shading

- Materials are `MeshStandardMaterial` with the canvas textures as colour and bump maps. Glass is transparent with a low roughness.
- The environment light is a small gradient sky drawn by a shader and prefiltered with `PMREMGenerator` at start. No HDR file is downloaded.
- The sun casts a variance shadow map (1024 px). The map is drawn again only when the sun or the roof moves. Glass must not receive shadows, because a variance shadow map also draws receivers into the map and the glass would then block the sun.
- A `ShadowMaterial` ground plane and painted contact shadows ground the building and the furniture.

### Rebuild the model

1. Edit `docs/lab/sculta/forma-studio-architecture/pavilion.sculta`.
2. Run `node docs/lab/sculta/forma-studio-architecture/build.mjs` from the repository root. The script fetches Sculta with `npx -y sculta-3d`. To use an installed copy, set `SCULTA=/path/to/sculta`.
3. Read the lint lines that the script prints. The build uses `--strict` and fails on geometry that is not watertight. Do not pass `--no-strict`. Six warnings are expected: `THIN_WALL` on `frame`, `FLOATING_SHELL` on `glass` (15 panes in one part), and `EXTREME_ASPECT` on the four sheets `court`, `floor`, `gravel`, and `soffit`.
4. Start the site (`node scripts/dev-server.mjs`) and look at the page.
5. Run `LAB_TOOLS=/path/to/tools node docs/lab/sculta/forma-studio-architecture/render-stills.mjs`. `LAB_TOOLS` is a folder outside the repository with `playwright` and `sharp` installed. If you skip this step, the poster and the static stills show the old building.

To preview a part without the browser, run `sculta eval --scene --render preview.png --view iso pavilion.sculta`.

## Accessibility

- All content and controls are DOM; the canvas is `aria-hidden` inside a `role="img"` stage with a text description. Material selectors are native radio groups in fieldsets, time is a native range input with `aria-valuetext`, presets/views use `aria-pressed`, the blueprint toggle is a native checkbox, and a polite live region announces the current selection.
- Skip link, semantic headings, visible focus, form errors linked with `aria-describedby`, focus moved to the first invalid field and to the success message.
- `prefers-reduced-motion`: camera snaps between stations instead of travelling, tweens and reveals are instant, smooth scrolling off.
- No scroll hijacking: native scroll drives the camera through sticky positioning.
- Static mode (no WebGL, context lost, `deviceMemory ≤ 2`, Save-Data, or `?static`): pre-rendered stills follow the scroll; floor, wall and the four time presets still work (36 baked combinations); joinery, slider, viewpoints and blueprint are disabled and marked as 3D-only.
- Not done: no screen-reader pass and no automated contrast audit. Terracotta `#A55E45` on chalk is about 4.6:1 and is used for large accent words; small terracotta text uses the darker `#8A4A35`.

## Performance

### Why entry was heavy, and what changed

The text was never the problem: it painted in about 50 ms. The 3D was. The first `renderer.render()` call held the main thread for about 1.8 s in one task, so the page could not scroll or respond while the model appeared. A CPU profile put about 300 ms of that time in JavaScript and the rest in the graphics driver: 14 shader programs to compile and link, and a 4096 px soft shadow map.

`js/scene.js` now does the same work without holding the main thread:

- The setup yields to the browser between steps (textures, model, environment, compile).
- Where the browser has `KHR_parallel_shader_compile`, shaders compile off the main thread (`renderer.compileAsync`).
- Before the first frame and after a hidden warm-up frame, the code waits on a GPU fence (`gl.fenceSync`) with timers. The page stays responsive while the GPU process catches up, and the canvas fades in over the poster when the frame is ready.
- The shadow is a 1024 px variance shadow map, where it was a 2048 or 4096 px PCF-soft map.
- Textured finishes share shader programs (12 programs, down from 14), and the three.js bundle is the 495 KB subset.
- The device pixel ratio is capped at 1.75 (1.5 on touch screens), and at a pixel budget of 3.2 million (1.6 million on touch screens).
- Nothing is drawn when nothing changes, when the stage is off screen, or when the tab is hidden. In those states no `requestAnimationFrame` callback is scheduled.
- The swatches in the study panel are painted one per idle slice.

### Measurements

Conditions: headless Chromium (Playwright `chromium_headless_shell` 1234) on an Apple M4 Pro, `node scripts/dev-server.mjs` on localhost (production CSP, no compression, no network throttle), cold cache, 5 runs per cell, the old version and the new version interleaved in one session. Cells show the median and, in parentheses, the range. Other jobs were running on the machine (load average 5 to 10), so read differences smaller than the ranges as noise. "Mobile" is 390×844 at DPR 3 with 4× CPU throttle. The old version is the site as committed before this change.

Software GL (SwiftShader, no GPU). Headless Chromium uses this by default. Treat the numbers as relative: a real GPU is far faster.

| | Desktop 1440×900, before | after | Mobile, before | after |
|---|---|---|---|---|
| First contentful paint | 32 ms (28–88) | 32 ms (28–32) | 136 ms (128–156) | 96 ms (88–100) |
| Controls usable | 33 ms (29–98) | 25 ms (24–31) | 122 ms (112–140) | 125 ms (116–140) |
| First 3D frame | 2029 ms (1975–2131) | 1599 ms (1559–1685) | 2715 ms (2665–2758) | 2136 ms (2086–2172) |
| Long tasks in the first 8 s, total | 2380 ms (2366–2561) | 327 ms (251–677) | 3057 ms (2914–3108) | 776 ms (698–1101) |
| Longest task | 1820 ms (1772–1929) | 121 ms (85–155) | 1886 ms (1856–1917) | 143 ms (142–171) |
| Frame cost while scrolling | 80 ms (78–84) | 130 ms (123–137) | 29 ms (27–29) | 47 ms (45–53) |
| Transferred on entry | 967 KB | 826 KB | 1088 KB | 947 KB |

Hardware GL (ANGLE Metal on the same machine, `--use-angle=metal`).

| | Desktop 1440×900, before | after | Mobile, before | after |
|---|---|---|---|---|
| First 3D frame | 236 ms (225–1155) | 282 ms (272–318) | 657 ms (613–683) | 949 ms (916–988) |
| Long tasks in the first 8 s, total | 185 ms (180–1101) | 0 ms | 571 ms (530–592) | 448 ms (431–504) |
| Longest task | 68 ms (67–856) | none over 50 ms | 192 ms (180–195) | 77 ms (75–85) |
| Frame cost while scrolling | 8 ms | 8 ms | 8 ms | 8 ms |

How to read the tables:

- The first two rows come from a separate run in which the test served both versions from disk in the same way. Through the real server the new version measured 56 ms and 57 ms on desktop, and 136 ms and 164 ms on mobile.
- "First 3D frame" is the moment the canvas replaces the poster. On a real GPU the new version shows the 3D later, by about 50 ms on desktop and about 300 ms on the throttled mobile profile. The setup now pauses between steps and waits for the GPU, so the poster stays up longer and the page stays responsive. On the throttled mobile profile the limit is the JavaScript that paints the material canvases (about 0.6 s at 4× throttle).
- On software GL the wait for the first 3D frame is graphics work in the GPU process (about 1 s between the marks `forma:compiled` and `forma:warm`). The work no longer blocks the page.
- "Frame cost" on software GL is higher than before. Physically based materials and environment light cost more per pixel than the old materials, and a CPU rasteriser pays for every pixel. On hardware GL both versions measure the same 8 ms, which is probably the frame interval of the test browser, so the test cannot tell them apart. A visitor whose browser has no GPU gets a slower 3D scroll than before.
- "Transferred on entry" has no compression, because the dev server has none. With gzip on text files, which is what the CDN does, the estimate is about 12 KB more than before on desktop and 11 KB more on mobile (about 3%). The three.js bundle shrinks from 180 KB to 124 KB gzipped, and the model adds 64 KB. This estimate is computed from file sizes, not measured on the live site.

To measure again, use the marks that `js/scene.js` writes: `forma:textures`, `forma:model`, `forma:environment`, `forma:compiled`, `forma:warm`, and `forma:first-frame`.

The folder is 3.8 MB on disk. Of that, 1.5 MB is static-mode stills, which the page requests only in static mode.

## Verified in the browser

Playwright with headless Chromium, against `node scripts/dev-server.mjs` (production CSP), after the Sculta model went in. Each line is a check that passed.

- A full tour at 1440×900 and at 390×844 (touch, DPR 3), on software GL and on hardware GL: load, scroll to the end, every finish, three time presets, three viewpoints, blueprint overlay, reset, language switch. No console errors, no CSP violations, no failed requests, and no requests to another origin. On software GL at 1440 the browser logs a driver performance message about `ReadPixels`, which is a warning and comes from software compositing.
- `scrollWidth` does not exceed the viewport at 360, 390, 768, 1024, 1440, and 1920 px, in Italian and in English, at 11 scroll positions.
- `?static` and a browser without WebGL: the stills appear, the floor and time controls change the still, and the page requests neither three.js nor the model.
- If the model request fails, the page falls back to the stills. If only `pavilion.glb.gz` is missing, the page loads `pavilion.glb`.
- `prefers-reduced-motion`: the scene goes live with no opening animation and still follows the scroll.
- The render loop draws nothing when idle, when the stage is off screen, and when the tab is hidden.
- A lost WebGL context switches the page to the stills with no error.
- The inquiry form shows three validation messages, then the local confirmation. The Lab marker links to `/lab/`. All 16 links resolve. The mobile menu opens.

Not tested: Safari, Firefox, real phones, low-end GPUs, and the live site behind the CDN. No screen-reader pass was made for this change, and `index.html` and `css/forma.css` did not change.

## Known limitations

- The 3D is a real-time render: direct sun with a soft shadow map, environment light from a generated sky, a hemisphere fill, and painted contact shadows. It has no global illumination, and the glass reflects only the generated sky.
- The trees are faceted on purpose (an architect's model tree). Fabric, stone, and timber get their detail from the canvas textures, not from geometry.
- The time-of-day lighting is hand-tuned, not physically measured.
- A browser with no GPU (software WebGL) renders the scroll at about 8 frames per second on a 1440×900 window. Such a browser is not switched to the stills automatically.
- Blueprint lines are 1 px (WebGL line limit); on the interior views the overlay is mostly the edge tracing, the dimensions read best in the axonometric.
- Static-mode stills are centre-framed, so on wide screens the text card covers part of the image.
- On a short desktop viewport (under ~760 px tall) the study panel scrolls internally.
- The concept marker (`a.concept`, links to `/lab/`) is fixed bottom-left; on the stacked (mobile/tablet) layout it moves to the top-left corner of the 3D stage while the experience is on screen, and on every layout it fades out whenever it would still touch a control (study panel, hero buttons, form, footer links).
- `robots` meta added and `og:image` made absolute at integration (see "Lab integration").
- No CSP change is needed.

## Lab integration

- **Metadata:** canonical and `og:url` on `https://www.madebypaolo.it/lab/forma-studio-architecture/`, absolute `og:image` (`img/og-forma.jpg`, 1200×630, with width/height) and `twitter:image`, `robots` = `index, follow, max-image-preview:large`, one JSON-LD `CreativeWork` block (fictional design concept, part of "Made by Paolo — Lab"); no business-type structured data.
- **Language:** uses the portfolio's shared `localStorage` key `lang` (`it`/`en`); the private key `forma-lang` is no longer read or written. Initial language: `?lang=it|en` (wins and is saved) → `localStorage.lang` → browser language starting with `en` → `it`. The toggle writes `lang`. `<html lang>`, `document.title` and the meta description follow the active language. English title and description are in `META` in `js/main.js` (they used to stay Italian).
- **Marker:** `.concept` links to `/lab/` (all Lab links now have the trailing slash) and has an accessible name that contains the visible text and says where it goes ("Concept di Made by Paolo, progetto di design fittizio: torna al Lab" / EN equivalent). A small block in `js/main.js` ("concept marker: step aside…") checks on scroll/resize/click whether the marker's box touches any visible link, button or form control and, if so, fades it out (`.concept.is-aside`) until it is clear again, so it never sits on a control. The existing `marker-up` behaviour is unchanged. On short landscape phones (`orientation: landscape` and `max-height: 560px`) the hero buttons sit in the bottom-left corner, so there the marker is placed top-right, under the header.
- **CTA:** one footer link next to the credit, "Ti piace? Immaginalo per la tua attività →" / "Like it? Imagine this for your business →", `href="/?concept=forma-studio-architecture#contatti"`. The footer had no link back to the Lab: a "Concept di Made by Paolo: torna al Lab" link was added beside the CTA (`.foot-lab`).
- **Fictional statement:** the footer already said, in both languages, that Forma Studio is a fictional studio created as a design concept with no affiliation to practices of the same name; left as is.

## Audit fixes, 28 December 2026

These changes answer findings FORMA-01, FORMA-02, FORMA-04 and FORMA-05 of `audit-2026-12-28.md`. They replace the older statements above where the two disagree.

- **Marker.** `body.marker-up` is now set on every layout while the 3D section crosses the middle of the screen. On the stacked layout the marker sits top-left on the stage, as before. On the overlay layout (1024 px and up) it sits top-right, because the cards and the study panel travel up the left side. Everywhere else the step-aside test now covers text as well as controls: it measures the line boxes of every text node that the marker's box reaches.
- **Material swatches.** Each chip and its name are wrapped in `<span class="mat">`, which does not break.
- **Stacked hero framing.** In `station(0)` of `js/scene.js` the axonometric camera stands further back when there is no text column (16.9 and 12.2 in place of 15.6 and 10.4). `img/still-axon-narrow.webp` was rendered again with the new framing, using the narrow-poster block of `render-stills.mjs`. The wide poster, the static stills and the share image did not change.
- **Tap targets.** The language switch, the segment buttons, the two sliders and "Ripristina" are 44 px tall. The study panel on the overlay layout keeps its compact sizes. Footer links have 14 px of vertical padding.
- **Left as it is.** FORMA-03 (the axonometric at "Sera" is grey) was marked unsure in the audit. The dusk lighting also produces the 36 static stills, so it was not changed.
- **Cache.** `css/forma.css`, `js/main.js`, `js/scene.js` and `img/still-axon-narrow.webp` are referenced with `?v=3`. `js/textures.js` and `js/glb.js` did not change and keep `?v=2` in both files that import them.
