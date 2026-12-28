# Atelier Meridian — artisan watchmaker (Creative Lab concept 06)

Fictional concept. Route: `/lab/atelier-meridian-watchmaker/` (static folder `public/lab/atelier-meridian-watchmaker/`, entry `index.html`). Nothing outside that folder and this note was touched.

## What it is

A museum-style page for an imaginary workshop that builds one watch, the "Meridiano 38". Blue-black / silver / champagne / porcelain palette, Cormorant Garamond with IBM Plex Mono numerals. Italian copy with an IT/EN toggle (choice stored in `localStorage` under the shared key `lang`; `?lang=it|en` also works).

- **Signature interaction:** the watch is an original 3D model, drawn offline with Sculta and rendered with three.js (`js/watch.js`): crystal, bezel, hands, dial, case + crown, main plate with wheels, bridges, case back, plus a leather strap. See "The 3D model" below. One fixed canvas follows placeholder "stage" boxes in the DOM, so the same watch travels from the hero to the anatomy section to the configurator.
- **Anatomy (desktop):** a pinned section; scrolling separates the eight groups along the watch axis, steps through each part with projected labels, flips to the rear side for the movement parts and reassembles. "Vista esplosa" / "Lato fondello" buttons and a previous/next stepper do the same without scrolling.
- **Anatomy (≤900 px, short viewports, reduced motion, no WebGL):** no pinning; a vertical exploded stack driven by the previous/next stepper. This is live WebGL, not pre-rendered frames as the brief suggested; without WebGL a single pre-rendered exploded still is shown.
- **Finishes:** 4 dials × 4 straps, redrawn procedurally; the watch can be dragged (or turned with arrow keys) and makes one turn on change.
- **Enquiry form:** local mock only. Success state says nothing was sent; no network request is made.
- **Concept marker:** "Concept di Made by Paolo" linking to `/lab/` (fixed chip bottom-left on desktop, top of hero on mobile, and in the footer). The fixed chip fades out whenever it would touch a control.

## Files

- `index.html`, `css/style.css`, `css/fonts.css`
- `js/main.js` (language, stepper, configurator, form, scroll choreography), `js/watch.js` (model reader, materials, procedural textures, studio lighting, snapshot helper)
- `models/front.glb`, `models/rear.glb` and a gzipped copy of each (`.glb.gz`)
- `vendor/three.meridian.min.js` (the parts of three.js the page uses) + `vendor/three.LICENSE.txt`
- `fonts/*.woff2`, `img/*`
- Sources of the models, outside the site: `docs/lab/sculta/atelier-meridian-watchmaker/`

## The 3D model

The watch is drawn in millimetres in two Sculta scripts and shipped as two geometry-only GLB files.

| File | Holds | Size (raw / gzip) |
|---|---|---|
| `models/front.glb` | case, lugs, spring bars, crown, bezel, crystal, dial with applied indices and sunk seconds register, three hands, strap (15 named parts) | 102 kB / 49 kB |
| `models/rear.glb` | main plate, pillars, barrel and gear train with cut teeth, escape wheel, pallet, balance with hairspring, four bridges, chatons, jewels, blued screws, winding wheels, case back with window (20 named parts) | 181 kB / 79 kB |

- **Sources:** `docs/lab/sculta/atelier-meridian-watchmaker/front.sculta` and `rear.sculta`. Part names are the contract with the page: the text before the first `_` is the anatomy group (`case`, `bezel`, `crystal`, `dial`, `hands`, `plate`, `bridges`, `back`, `strap`), the material name picks the finish, and a `pivot` marks a part that turns (hands, crown, fourth wheel, escape wheel, balance).
- **Rebuild the models:** `SCULTA=/path/to/sculta node docs/lab/sculta/atelier-meridian-watchmaker/build.mjs`. It runs `sculta eval --strict` on each script, then `pack.mjs`, which merges meshes per part and material, stores positions as 16-bit integers (`KHR_mesh_quantization`) and triangles as strips, drops normals (the page computes them) and writes the `.glb` and its `.glb.gz` copy. Both scripts pass the strict check; lint warnings remain (arbors pass through their wheels on purpose, screws sit flush in their sinks).
- **Rebuild three.js:** see the header of `three-entry.mjs`. Add a name there when `js/watch.js` starts using a new three.js class.
- **Rebuild the stills:** `stills.mjs` in the same folder re-renders the 21 pre-rendered images from the live page. Run it after a change to the models or materials.
- **Shading:** `MeshStandardMaterial` throughout. Brushing, perlage, Geneva stripes, the dial and the leather are canvas textures drawn in code, with texture coordinates generated at load. Reflections come from a small room of coloured cards built in code and filtered with `PMREMGenerator`; no HDR file. One directional light casts the shadows of hands and indices on the dial. A soft blob behind the watch grounds it.
- **No decoder:** the files need neither Draco nor meshopt, so the CSP needs no `wasm-unsafe-eval`. The page fetches the `.glb.gz` copy and inflates it with `DecompressionStream`, because the CDN does not compress `.glb`; without that API it fetches the plain `.glb`.
- **Loading:** the page is usable before any 3D code arrives. `js/main.js` creates the WebGL2 context, then imports three.js and `front.glb`. Shaders compile off the main thread (`KHR_parallel_shader_compile`); without the extension they compile one family per task. `rear.glb` is fetched on the first scroll, key, touch or pointer press, because the movement is not visible on arrival.

## Third-party code and fonts

| Asset | Version | Licence |
|---|---|---|
| three.js (`vendor/three.meridian.min.js`) | 0.170.0, from npm, bundled with esbuild to the names listed in `three-entry.mjs` | MIT (licence file vendored, licence comment kept in the bundle) |
| Cormorant Garamond (variable, latin + latin-ext) | from Google Fonts | SIL Open Font License 1.1 |
| IBM Plex Mono 300/400 (latin + latin-ext) | from Google Fonts | SIL Open Font License 1.1 |

No GSAP or other library. No external requests at runtime (fonts are self-hosted), so the page complies with the existing CSP as-is; no directive changes needed. Dial, strap and metal-finish textures use `CanvasTexture` (no `blob:`/`data:` image URLs, no workers). The model files hold geometry only and need no decoder (no Draco, no meshopt, no WASM).

Build-time tools, not shipped: Sculta 0.5.1 (npm `sculta-3d`, GPL-3.0-or-later) writes the models; esbuild 0.28 (MIT) bundles three.js. Nothing of Sculta is in the site: the `.glb` files are its output from the scripts in this repo, original work with no third-party asset in them.

## Photography (section 04)

All resized/cropped and converted to WebP (1200–1600 px long side).

| File | Source page | Author | Licence |
|---|---|---|---|
| `img/atelier-01.webp` | https://unsplash.com/photos/watchmaker-adjusting-gear-with-metal-tool-uOPjNgaxkwU | Vanishing Point Images | Unsplash License |
| `img/atelier-02.webp` | https://unsplash.com/photos/watchmaker-examining-mechanical-watch-movement-Kav-8gHoocU | Vanishing Point Images | Unsplash License |
| `img/atelier-03.webp` | https://unsplash.com/photos/a-close-up-of-a-watch-face-with-the-gears-missing-3dyDozzCORw | Lukas Tennie | Unsplash License |
| `img/atelier-04.webp` | https://unsplash.com/photos/a-black-and-white-photo-of-a-watch-movement-a-vYdevMehQ | Mario Mesaglio | Unsplash License |
| `img/atelier-05.webp` | https://unsplash.com/photos/gold-and-black-leather-textile-u_RiRTA_TtY | Josh Redd | Unsplash License |

Licence check: each of the five photo pages was opened individually; all five show "Free to use under the Unsplash License" with a free download, and none is an Unsplash+ item. The files are 2400 px CDN renditions, not originals.

Brand check at full resolution:
- `atelier-02`: the Unsplash caption says the movement is a Rolex calibre. No text is legible on the movement, but the winding crown carried a small embossed emblem, so the crown face was blurred in the shipped file (a 64 px patch on the 2400 px source; the Unsplash License permits modification).
- `atelier-04`: the Unsplash description names a Seiko movement. Inspected at full size, the shipped crop shows no legible name, logo or number, so it was kept.
- `atelier-01`, `-03`, `-05`: no legible brand.
- Rejected during selection: a frame from the same shoot showing a calibre number, and two movement shots with small maker's emblems.

## Generated imagery

`img/still-hero.webp`, `img/still-exploded.webp`, `img/v-<dial>-<strap>.webp` (16), `img/c-*.webp` (3) and the watch in `img/share.jpg` are renders of the page's own model, captured through `window.__meridian.watch.snapshot()` in headless Chromium (`docs/lab/sculta/atelier-meridian-watchmaker/stills.mjs`). The watch inside `img/share.jpg` is a composite and still shows the earlier code-built model. That global exists only when the page is opened with `?studio`; the normal page exposes nothing. They are used for the collection cards, the share image and the no-WebGL fallback. `img/mark.svg` is hand-written. `?t=HH:MM:SS` freezes the hands (used for the stills).

## Accessibility

- All copy, the eight part descriptions, the configurator and the form are DOM content; the canvas and its labels are `aria-hidden` and duplicated by the stepper. Without JS all parts are listed.
- Skip link, semantic headings, visible focus styles, labelled form fields with inline errors (`aria-invalid`, `aria-describedby`), radio inputs for swatches, `aria-pressed` on toggles, 44 px+ targets.
- `prefers-reduced-motion`: no pinned scroll sequence, no damping, no ticking seconds, no variant spin, no auto crossfade; CSS transitions effectively disabled.
- No scroll hijacking; stepper/labels in the pinned mode use ordinary `scrollTo`.
- Not done: screen-reader testing, automated contrast audit. The small mono captions in `--silver-2` on dark are the lowest-contrast text.

## Performance (measured, not field data)

Headless Chromium, local dev server with the production CSP and no compression, cold shader cache on every run, old and new page alternated, median with range. Other work was running on the machine. "Old" is the earlier version, with the model built in code and all of three.js.

| Condition | Metric | Old | New |
|---|---|---|---|
| 1440×900, Metal GPU, 6 runs | long-task time on entry | 1307 ms (1249–1378) | 0 ms (0–0) |
| | first 3D frame | 1433 ms (1369–1567) | 431 ms (402–463) |
| 390×844, 4x CPU throttle, Metal GPU, 6 runs | long-task time on entry | 1521 ms (1485–1810) | 74 ms (73–146) |
| | first 3D frame | 1763 ms (1739–2109) | 676 ms (636–711) |
| 1440×900, software GL, 5 runs | long-task time on entry | 3462 ms (3238–4156) | 1980 ms (0–2226) |
| 390×844, 4x CPU throttle, software GL, 5 runs | long-task time on entry | 3503 ms (3489–3936) | 1911 ms (1910–1998) |

- First contentful paint did not change (60–190 ms in every condition); the text was already painted before the 3D.
- The old cost was shader work on the main thread during the first frame: 13 programs compiled and linked in one task of about 1.1 s. The new page links 10 programs without blocking.
- A frame costs 0.5–0.8 ms of main-thread time on the Metal GPU, the same as before, with 36 draw calls instead of 91.
- Transfer on entry, uncompressed, fonts included, essay photos excluded: 798 kB, was 912 kB. With gzip on text files the estimate is about 321 kB against 307 kB: three.js went from 171 kB to 135 kB, and the model adds 49 kB that used to be built in code.
- Rendering is on demand: frames are drawn only while something changes (scroll, pointer, the once-a-second tick, the balance while the movement is in view, damping), and the canvas is hidden once the finishes section has scrolled away. The canvas is capped at 4 million pixels and at a device pixel ratio of 2 (1.75 under 900 px). One 1024² shadow map.
- INP was not measured. No test on a physical phone or in Safari/Firefox.

## Verified in the browser

Playwright (Chromium headless shell), screenshots reviewed at 360×740, 390×844, 768×1024, 1024×768, 1440×900, 1920×1080: no horizontal overflow at any of them. Scripted checks that passed: WebGL canvas draws; EN toggle and back; scroll explodes/reassembles and flips to the rear; toggles work without scrolling; stepper and label click; configurator updates model and text; CTA prefill; form validation, success state with zero network requests, reset; skip link is first tab stop; reduced-motion stepper; WebGL disabled → stills load, stepper and variant swap still work; the fallback was also reviewed in screenshots at 390×844 and 1440×900 (hero, anatomy, finishes, collection) after the final CSS changes. Console was clean apart from the intentional "WebGL unavailable" warning in the fallback run.

Re-run after the Sculta rebuild, on the dev server with the production CSP: no horizontal overflow, console errors or CSP violations at the six sizes; `?studio` gate; `?lang=en`; language toggle; explode and case-back toggles; stepper and label click; configurator and CTA prefill; form errors and success with zero requests; Lab marker and footer link; no draw calls off screen; no WebGL at 390 and 1440 (stills, toggles hidden, three.js and models not fetched); reduced motion; no `DecompressionStream`; no `KHR_parallel_shader_compile`; `rear.glb` fetched only after the first scroll.

## Known limitations

- The movement is a simplified illustration, not a working calibre. The balance swings and the escape and fourth wheels step while the movement is in view; the other wheels do not turn. Hour and minute hands show the visitor's local time and the small seconds ticks; no specifications are claimed beyond the 38 mm name.
- In the desktop exploded view the rear-facing parts (plate, bridges) are fairly dark until the scroll flips to the rear side, and neighbouring labels can sit close to the lugs at some widths.
- On mobile the active part is marked only by its number tag and a small sideways nudge.
- "Atelier Meridian"/"Meridiano" were not checked against trademark registers; the footer states the brand is fictional.
- `js/watch.js` warms the PMREM shaders through private members of three.js r170's `PMREMGenerator`; re-check that code when three.js is upgraded.
- Without WebGL the anatomy shows one exploded still for every step (the stepper changes the description only) and the two view toggles are hidden.
- `robots` meta (`index, follow`) added at integration (see "Lab integration").

## Lab integration

- **Metadata:** canonical and `og:url` on `https://www.madebypaolo.it/lab/atelier-meridian-watchmaker/`, absolute `og:image` (`img/share.jpg`, 1200×630, with width/height) and `twitter:image`, `robots` = `index, follow, max-image-preview:large`, one JSON-LD `CreativeWork` block (fictional design concept, part of "Made by Paolo — Lab"); no business-type structured data.
- **Language:** uses the portfolio's shared `localStorage` key `lang` (`it`/`en`); the private key `meridian-lang` is no longer read or written. Initial language: `?lang=it|en` (wins and is saved) → `localStorage.lang` → browser language starting with `en` → `it`. The toggle writes `lang`. `<html lang>`, `document.title` and the meta description follow the active language. `?lang=` support is new for this concept. English title and description were already handled.
- **Marker:** `.concept` links to `/lab/` (all Lab links now have the trailing slash) and has an accessible name that contains the visible text and says where it goes ("Concept di Made by Paolo, progetto di design fittizio: torna al Lab" / EN equivalent). A small block in `js/main.js` ("concept marker: step aside…") checks on scroll/resize/click whether the marker's box touches any visible link, button or form control and, if so, fades it out (`.concept.is-aside`) until it is clear again, so it never sits on a control. On short desktop windows (`min-width: 901px` and `max-height: 820px`) the hero is taller than the screen and its scroll cue sits where the chip would be, so there the marker uses the mobile placement (top of the hero, not fixed). The mobile marker's opacity went from .6 to .85 so it is easier to see. On desktop this includes the draggable configurator stage (`.stage-fin`, focusable), so the chip is hidden while that stage is under it. The footer Lab link carries the same accessible name.
- **CTA:** one footer link next to the credit, "Ti piace? Immaginalo per la tua attività →" / "Like it? Imagine this for your business →", `href="/?concept=atelier-meridian-watchmaker#contatti"`. It sits under the footer Lab link in `.foot-concept`, same mono style.
- **Fictional statement:** the footer already said, in both languages, that Atelier Meridian is a fictional brand and everything is invented; left as is.

## Audit fixes, 28 December 2026

These changes answer findings MERIDIAN-01 to MERIDIAN-05 and MERIDIAN-07 of `audit-2026-12-28.md`. They replace the older statements above where the two disagree.

- **Exploded watch over the stepper (stacked layout).** The exploded stack already fitted its stage. The cause was the hand-over between stages: the watch set off for the configurator when the anatomy stage passed the middle of the screen, which on a phone happens while the visitor reads the text under the stage. In the stacked layout the watch now stays in the anatomy stage until the stage centre is above 15% of the screen height, and lands when the next stage centre reaches 60% (`LEAVE` and `LAND` in `js/main.js`). The desktop layout did not change.
- **Part labels.** When two names in the same row would overlap, `#tags` gets the class `tight`: every label shows its number, and the name stays on the part being read and on hover. This is the normal state at 1024 px. A label that would sit on the lugs gets a longer leader through `--lead` (`LUG_RISE`, `LUG_HALF`).
- **Case-back side, assembled.** The rear angle is squarer (`-π + .26`) and `watch.frame()` takes `strap`, an opacity factor. The strap fades to 12% while the case back is shown, so the closed strap no longer hides it.
- **"Fig. 03" caption.** It moved to the bottom-left of the configurator stage. The watch arrives from above and crossed the caption when it was at the top.
- **English heading.** "thirty‑eight" uses a non-breaking hyphen.
- **Tap targets.** `.bar-cta` is 44 px tall. The marker at the top of the hero is 44 px tall, and the fixed marker has a transparent `::after` that extends its tap area by 8 px. The step-aside test now covers text as well as controls.
- **Left as it is.** MERIDIAN-06 ("Sala 01" stays Italian in English) was marked unsure in the audit. To translate it, add `data-en="Room 01"` to the five labels.
- **Cache.** `css/style.css`, `js/main.js` and `js/watch.js` are referenced with `?v=3`.
