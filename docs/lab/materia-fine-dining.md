# Materia — fine dining concept

Fictional restaurant concept for the Creative Lab. Nothing on the page is a real business.

- **Route:** `/lab/materia-fine-dining/` → `public/lab/materia-fine-dining/index.html`
- **Stack:** static HTML + CSS + ES modules, no build step for the page. A subset of three.js is vendored. The 3D models are built offline with Sculta and shipped as GLB files.
- **Languages:** Italian in the DOM, English toggle (`data-en` attributes, choice kept in `localStorage` under the shared key `lang`).

## What it is

Bone / graphite / olive / saffron, Shippori Mincho + Instrument Sans (condensed), asymmetric editorial layout.
One three.js stage is shared by the hero and the "Composizione" section: scrolling lifts the dish into a five-level
exploded view (numbered labels tied to the semantic ingredient list beside it), turns it slowly, then settles it back.
A season selector (Inverno / Primavera / Autunno) dissolves to a different plate and swaps ingredients and tasting menu
without changing layout (the three versions are stacked in one grid cell).

## Files

```
index.html
css/materia.css
js/app.js            page behaviour, i18n, scroll choreography, booking mock, model downloads
js/plate.js          the 3D dish: GLB reader, layout of the prototypes, materials, lighting, explode logic
js/vendor/three.materia.min.js, three.LICENSE
models/plate.glb, inverno.glb, primavera.glb, autunno.glb
fonts/*.woff2        3 files, latin subset
img/plate-<season>.webp, plate-<season>-scomposto.webp   posters / no-WebGL fallback
img/chef-ritratto-{640,1200}.webp, chef-mani-gres-{640,1200}.webp
img/og-materia.jpg, favicon.svg
```

Sources of the models: `docs/lab/sculta/materia-fine-dining/`.

## 3D models

Each GLB is a set of named prototypes, one mesh each, sitting at the origin. `js/plate.js` places them: the
`SEASONS` table lists, for each of the five parts of a dish, which prototype goes where, and every entry becomes one
`InstancedMesh`.

| File | Bytes | Prototypes |
| --- | --- | --- |
| `plate.glb` | 45,844 | `plate`: stoneware coupe plate with foot ring, 3 mm wall and rolled lip |
| `inverno.glb` | 87,060 | `sauce`, `scallop`, `pearl`, `thread` (saffron), `leaflet` (wood sorrel), `wafer` (rice lace) |
| `primavera.glb` | 66,268 | `sauce`, `quenelle`, `pea`, `mint`, `petal`, `wafer` (bread) |
| `autunno.glb` | 98,112 | `sauce`, `fondant`, `hazelnut`, `crumb`, `sage`, `wafer` (buckwheat lace) |

Total 297,284 bytes. On entry the page fetches `plate.glb` and the current season. It fetches another season when
the visitor points at, focuses or clicks its button.

The files hold positions, normals, vertex colours and indices. They hold no textures, so `GLTFLoader` is not needed
and nothing becomes a `blob:` URL. They use `KHR_mesh_quantization`, which needs no decoder. The reader in
`js/plate.js` (`parseModels`) handles this layout and nothing else. The files are valid glTF 2.0 and open in other
viewers.

Colour is baked into the vertices by Sculta (`vcolor` ramps along height). On the scallop and the fondant, noise
lifts the top face unevenly and the ramp follows height, which gives a mottled crust that is darkest on the raised
edge. The page adds surface grain with one shared noise canvas, used as bump map and colour mottle.

### Rebuild the models

Sculta is a build-time tool. It is GPL, so do not copy it or its WASM into `public/`.

```sh
npm i sculta-3d            # anywhere outside the repo; v0.5.1 was used
SCULTA=/path/to/node_modules/.bin/sculta node docs/lab/sculta/materia-fine-dining/build.mjs
```

`build.mjs` prefixes each script with `lib.sculta`, runs `sculta eval --scene --strict`, then repacks the result
(int16 positions, int8 normals, uint8 colours, CAD metadata dropped) into `public/lab/materia-fine-dining/models/`.
The repacked files are about 45% of what Sculta writes. Set `PREVIEW=/some/dir` to also get a preview PNG per file.

To change a shape, edit the `.sculta` script and run the build. To move, add or remove something on a plate, edit
`SEASONS` in `js/plate.js`. After a visible change, render the posters again (see "Posters").

`sculta eval --critique` reports `PART_INTERSECTION` warnings for these scripts. They are expected: the files are
libraries of prototypes that all sit at the origin, not assemblies.

Limits met while modelling: `extrude2d` accepts at most 32 holes, so the lace wafers have about 30 holes each, and a
noise deform on a 2 mm sheet makes it intersect itself, so the leaves get their relief from the sheet's own grid.

### Rebuild the three.js subset

`three.materia.min.js` is three.js r180 reduced to the classes `js/plate.js` imports (538,584 bytes; the full r180
build is 720,032). It was made with esbuild 0.21.5 from the two official build files:

```sh
# in a folder that holds three.module.min.js and three.core.min.js from three@0.180.0/build/
echo "export { ACESFilmicToneMapping, BackSide, BoxGeometry, BufferAttribute, BufferGeometry, CanvasTexture, Color, DirectionalLight, Euler, Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, MirroredRepeatWrapping, NoColorSpace, PCFShadowMap, PMREMGenerator, PerspectiveCamera, PlaneGeometry, Quaternion, SRGBColorSpace, Scene, Vector3, WebGLRenderer } from './three.module.min.js';" > entry.js
npx esbuild@0.21.5 entry.js --bundle --format=esm --minify --legal-comments=none --outfile=three.materia.min.js
```

If `js/plate.js` starts to use another `THREE.*` name, add it to the list and rebuild, otherwise the import is
`undefined` at runtime.

### Posters

The six posters are 1200 px stills of the live scene (`window.__materia.snapshot()`), converted with
`cwebp -q 72 -alpha_q 70 -m 6`. Images are cached for a year, so the page asks for them with `?v=2`. When you render
them again, raise `POSTERS` in `js/app.js` and the two `?v=` in `index.html`.

## Asset provenance and licences

| Asset | Source | Licence |
| --- | --- | --- |
| three.js r180 subset (`js/vendor/three.materia.min.js`) | npm `three@0.180.0`, `build/` files, tree-shaken with esbuild | MIT (copy in `js/vendor/three.LICENSE`) |
| 3D models (`models/*.glb`) | Authored for this site in Sculta 0.5.1, sources in `docs/lab/sculta/materia-fine-dining/` | Original. Sculta is GPL; the GLB files are its output and contain no Sculta code |
| Shippori Mincho 400/500 | Google Fonts, latin subset, self-hosted | SIL Open Font License 1.1 |
| Instrument Sans (variable wdth/wght) | Google Fonts, latin subset, self-hosted | SIL Open Font License 1.1 |
| Chef portrait | https://www.pexels.com/photo/portrait-of-a-man-in-a-chefs-apron-7219631/ — cottonbro studio | Pexels Licence (free, commercial use, no attribution required) |
| Hands on black stoneware bowls | https://www.pexels.com/photo/7219617/ — same cottonbro studio series (author confirmed for 7219631; 7219617 is the adjacent frame of the same shoot, its page was not individually opened) | Pexels Licence |
| Posters, OG image | Stills and a screenshot of the page's own scene | Original |
| Favicon, wordmark | Inline SVG | Original |

Photos were resized to 1200 px and 640 px wide and converted to WebP (cwebp q≈80). The photographer is credited in the footer.
No GSAP/Lenis or other libraries are used.

## CSP

Complies with the current policy without changes: same-origin scripts and styles, self-hosted fonts, same-origin
images plus one inline `data:` SVG (select arrow), no workers, no `blob:`, no WASM. The only `fetch` calls are for
the same-origin GLB files. The three small textures (glaze speckle, grain, contact shadow) are drawn on `<canvas>`
and passed to WebGL directly.

## Accessibility

- All content (ingredients, menus for all three seasons, prices, info, allergens) is semantic HTML; the canvas is `aria-hidden` and the poster image carries the alt text.
- Skip link, visible focus (saffron outline), 44 px minimum targets, `aria-pressed` on season / explode / pause toggles, labelled form controls, errors announced through `role="alert"`, success panel receives focus.
- `prefers-reduced-motion`: no scroll-driven explode, no idle rotation, no reveals; the dish is taken apart only with the "Scomponi" button, as an instant state change.
- A "Pausa" button stops the idle rotation. No scroll hijacking: sticky positioning only.
- Without WebGL, with Save-Data, with less than 2 GB of device memory, or when a model fails to download, the stage cross-fades two stills (assembled / exploded) per season. In the first three cases three.js and the models are never requested.
- Text colours: graphite on bone, and a darkened olive (#555E3C) for small labels. Contrast was chosen by calculation, not audited with a tool.

## How entry stays light

The text and layout never waited for the 3D: the hero paints with a poster, and the 3D starts after `load`, on idle.
What made entry heavy was the work done when the 3D started. The profile of the previous version showed three costs:

- Textures were computed pixel by pixel in script: 221 ms on a desktop CPU, 893 ms with 4× CPU throttling.
- The scene used 16 shader programs (several `MeshPhysicalMaterial` variants). Linking them froze the first frame, up to 1.4 s on a real GPU with a cold shader cache.
- Every frame drew 46 calls into a 2048 px soft shadow map and a canvas at device pixel ratio 2, at the full refresh rate.

What the page does now:

- Geometry and colour come from the GLB files. The three remaining textures are drawn with canvas primitives in about a millisecond each.
- One `MeshStandardMaterial` program draws the plate and all food (6 programs in total with shadow depth, contact shadow and the environment pass). Where the browser has `KHR_parallel_shader_compile`, `compileAsync` links them off the main thread before the dish is shown.
- 16 draw calls per frame, a 1024 px shadow map, pixel ratio capped at 1.5, environment map at 128 px.
- The idle turn is drawn at about 30 frames per second. Scroll, drag and the explode transition are drawn at full rate.
- Nothing is drawn while the stage is off-screen, the tab is hidden, or the turn is paused and nothing moves.
- `js/app.js` starts the two model downloads next to the three.js download, and yields once between evaluating three.js and building the scene.

`js/plate.js` sets `performance.mark` entries (`materia:start`, `materia:lit`, `materia:models:<season>`,
`materia:built:<season>`, `materia:frame`) so the stages can be read in DevTools.

## Measured performance

Playwright, headless Chromium 1234, `scripts/dev-server.mjs` on localhost (no compression, no network delay unless
stated), cache disabled, a new browser per run, before and after alternated, 5 runs each. Values are medians with
the range in brackets. The machine was shared with other jobs during the runs (load average 7 to 17 on 14 cores).

Software GL (SwiftShader) is far slower than a GPU, so read its numbers as ratios. The GPU runs used the machine's
Apple M4 Pro through Metal; macOS keeps a shader cache that the test cannot clear, so those runs mostly show a warm
cache. One "before" run on desktop hit a cold cache: 2025 ms to the first 3D frame with a 1394 ms long task.

| Condition | Metric | Before | After |
| --- | --- | --- | --- |
| 1440×900, software GL | First 3D frame | 2873 ms (2735–3283) | 1100 ms (964–1206) |
| | Long tasks during entry, total | 3424 ms (3277–3820) | 1632 ms (1395–1697) |
| | Longest task | 2495 ms (2376–2914) | 968 ms (842–1075) |
| | Frame interval, steady state | 284 ms (250–285) | 75 ms (67–82) |
| 390×844, 4× CPU, software GL | First 3D frame | 3626 ms (3594–4133) | 1067 ms (1048–1094) |
| | Long tasks during entry, total | 3964 ms (3859–4506) | 938 ms (871–980) |
| | Longest task | 2309 ms (2264–2776) | 724 ms (717–743) |
| | Frame interval, steady state | 93 ms (92–108) | 34 ms (27–41) |
| 1440×900, M4 Pro GPU | First 3D frame | 470 ms (451–2025) | 179 ms (171–190) |
| | Long tasks during entry, total | 375 ms (369–1931) | 0 ms |
| 390×844, 4× CPU, M4 Pro GPU | First 3D frame | 1420 ms (1399–1481) | 418 ms (381–458) |
| | Long tasks during entry, total | 1235 ms (1181–1310) | 159 ms (97–199) |
| | Longest task | 1064 ms (1044–1096) | 100 ms (95–116) |
| 390×844, 4× CPU, GPU, 1.6 Mbps / 150 ms | First 3D frame | 7335 ms (7308–7373) | 5455 ms (5443–5481) |
| All | First contentful paint, title revealed | unchanged within noise (72–76 ms desktop, 152–227 ms mobile 4×) | |
| All | Bytes transferred on entry (uncompressed) | 1,090,153 | 974,185 |
| All | Shader programs / draw calls per frame | 16 / 46 | 6 / 16 |
| All | Canvas pixels at 1440×900, DPR 2 | 1440×1528 | 1080×1146 |

On the GPU both versions hold the display's 8.3 ms frame interval, so the frame interval says nothing there; the
page now renders 30 times per second while idle instead of 120.

The remaining long task on software GL is the first frame itself (shader compilation and the first draw inside
SwiftShader). The remaining 100 ms task at 4× CPU throttling is the evaluation of three.js. On the slow network the
first 3D frame is bound by the 539 KB three.js download, which the dev server sends uncompressed; gzip brings that
file to 137 KB and the full entry JS and models to about 227 KB.

Not measured: INP with real input, Safari, Firefox, phones, and the production CDN.

## Verified (Playwright, Chromium 1234, `scripts/dev-server.mjs` with the production CSP)

- Viewports 360×740, 390×844, 768×1024, 1024×768, 1440×900, 1920×1080 and 740×360: no horizontal scroll at five scroll positions, no console errors, no CSP violations, no failed requests, 3D live.
- Season switch (dish, ingredient list, both selectors in sync, models fetched on demand), explode toggle and labels, pause, drag, no draw calls while the stage is off-screen or the tab is hidden.
- IT/EN toggle, persistence, `?lang=en`, the Lab marker and footer links.
- Booking mock: empty submit, closed day, bad email, success state, reset; nothing is sent.
- No WebGL and Save-Data: stills shown and swapped, three.js and models not requested. Reduced motion: no idle rendering, no scroll explode, the button explodes at once. A blocked model download falls back to the stills.
- The Lab marker never sits on text or a control at 740×360, 390×844 and 1440×900 (checked at 31 scroll positions each).
- Under software GL, headless Chromium logs a driver warning ("GPU stall due to ReadPixels") when a screenshot is taken. The previous version logs it too.
- Not tested: Safari/Firefox, real touch devices, screen readers, the production Express server.

## Known limitations

- **Name:** real restaurants called "Materia" exist in Italy. The footer states that the restaurant is imaginary and unaffiliated, and the address/contacts are obviously invented, but the integration step may want a different name.
- The dish is modelled, not scanned. Surfaces have no image textures, so the sauces are plain and the lace wafers are coarser than a real one (about 30 holes).
- `compileAsync` could not be exercised under software GL (no `KHR_parallel_shader_compile`); it was exercised on the M4 Pro GPU only.
- three.js is a custom subset: see "Rebuild the three.js subset" before importing a new class.
- The Lab previews in `public/lab/previews/` still show the previous dish until they are generated again (`scripts/lab-previews.mjs materia-fine-dining`, then bump `V` in `registry.js`).
- On phones the 3D loads automatically (not tap-to-view) and the stage is `position: sticky` over the ingredient list; in short landscape viewports the sticky is switched off.
- Posters use fixed framing, so there is a small scale jump when the live canvas replaces the poster on desktop.
- Switching to English replaces text in place, including `<title>` and the meta description.

## Lab integration

- **Metadata:** canonical and `og:url` on `https://www.madebypaolo.it/lab/materia-fine-dining/`, absolute `og:image` (`img/og-materia.jpg`, 1200×630, with width/height) and `twitter:image`, `robots` = `index, follow, max-image-preview:large`, one JSON-LD `CreativeWork` block (fictional design concept, part of "Made by Paolo — Lab"); no business-type structured data.
- **Language:** uses the portfolio's shared `localStorage` key `lang` (`it`/`en`); the private key `materia-lang` is no longer read or written. Initial language: `?lang=it|en` (wins and is saved) → `localStorage.lang` → browser language starting with `en` → `it`. The toggle writes `lang`. `<html lang>`, `document.title` and the meta description follow the active language. English title and description are in `META` in `js/app.js`.
- **Marker:** `.concept` links to `/lab/` (all Lab links have the trailing slash) and has an accessible name that contains the visible text and says where it goes ("Concept di Made by Paolo, progetto di design fittizio: torna al Lab" / EN equivalent). A block in `js/app.js` ("concept marker: step aside…") checks on scroll, resize, click and after transitions whether the marker's box touches a visible link, button, form control or line of text and, if so, fades it out (`.concept.is-aside`) until it is clear again. At 740×360 the marker is therefore hidden over the hero and shown at the end of the page; the footer also links to `/lab/`. The small-screen `is-deep` hiding is unchanged.
- **CTA:** one footer link next to the credit, "Ti piace? Immaginalo per la tua attività →" / "Like it? Imagine this for your business →", `href="/?concept=materia-fine-dining#contatti"`.
- **Fictional statement:** footer sentence in both languages: Materia does not exist, it is an imaginary restaurant made as a design concept, and has no connection with any real restaurant or business of the same name.

## Audit fixes, 28 December 2026

These changes answer findings MATERIA-01 to MATERIA-05 of `audit-2026-12-28.md`.

- **Phone menu.** The header's blurred backing moved to `.top::before`. A `backdrop-filter` on `.top` itself made the header the containing block of the fixed `.nav`, so the menu was 68 px tall after the first scroll. Do not put `backdrop-filter`, `transform` or `filter` on `.top`.
- **Quote and photograph.** `.ph-b` now has a positive top margin, so it starts below the quote at every desktop width.
- **Dish labels.** `js/plate.js` pulls a label inward when it would cross the stage edge, by up to 42 px (the leader and its gap). When a label needs more, it adds `is-short` to `#labels` and all five labels show only their number, as they do on a phone. At 1024 px this is the normal state; from about 1280 px the names fit.
- **Wafer under the buttons.** `createPlate` takes `headroom()`, the pixels at the top of the stage that the buttons cover. `js/app.js` passes 58 below 560 px. The exploded view is framed inside the space that is left. The value must follow `.stage-tools` in the CSS.
- **Tap targets.** `.book` is 44 px tall, the guest stepper buttons no longer shrink, and the footer links have 12 px of vertical padding. The marker has a transparent `::after` that extends its tap area by 9 px.
- **Cache.** `css/materia.css`, `js/app.js` and `js/plate.js` are referenced with `?v=3`.
