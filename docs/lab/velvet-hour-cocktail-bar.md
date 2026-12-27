# Velvet Hour — Cocktail bar (Creative Lab concept 01)

Fictional concept site. Nothing here describes a real business.

## Route and structure

- Served at `/lab/velvet-hour-cocktail-bar/` from `public/lab/velvet-hour-cocktail-bar/` (plain static HTML/CSS/ES modules, no build step, relative URLs only).
- `index.html` — all copy and content in the DOM (Italian, with an IT/EN toggle stored in `localStorage` under the shared key `lang`; `?lang=en` also works).
- `css/velvet.css` — the whole look.
- `js/main.js` — language, header/panel, scroll beats, render loop, ritual UI, booking mock.
- `js/kit.js` — shared 3D kit (procedural canvas textures, glass/liquid materials, lathe helpers, authored environment map).
- `js/scene.js` — the bar diorama (hero). `js/ritual.js` — the single-glass "rituale" scene.
- Debug switches: `?mode=stills` forces the no-WebGL presentation, `?mode=live` forces WebGL, `?debug` exposes `window.__vh`.

## What it is

- **Hero (01 Arrivo):** a real-time three.js bar diorama — walnut counter, brass rail, 93 instanced unlabeled bottles in 7 silhouettes on a back-lit rack, pendants, velvet curtains, stools, a signature coupe. One camera follows three scroll-defined viewpoints (enter / approach / sit) with a hold at each; two warm light pools travel across the rack; the light look drifts from amber to oxblood as you sit. No scroll hijacking: the section is a tall sticky stage and the camera eases toward native scroll position.
- **Signature interaction (02 Il rituale):** pick one of four drinks; the previous glass slides away, a new silhouette slides in, and the drink is built in sequence (pour with a rising clipped liquid mesh and wobbling surface, ice cube/spear, citrus twist drawn in, garnish). Step chips mirror the sequence; "Rifai il gesto" replays it.
- 03 La carta is a plain-text menu on an ivory "printed card" section (also available as a side panel from the header). 04 La sala uses photographs. 05 Visita has fictional hours, an illustrated fake map and a local booking demo.

## Deviations from the brief (deliberate)

- The repo is a static Express site, so: three.js instead of React Three Fiber/Drei; a small hand-written scroll/tween driver instead of GSAP ScrollTrigger; no Next.js.
- No glTF/GLB files: every mesh is authored in code (lathe profiles, boxes, instancing). Lighting is not baked in a DCC tool; highlights, light pools and contact shadows are faked with additive decals, sprites and blob shadows, and glass reflections come from a small authored light studio prefiltered with PMREM.
- The liquid is not simulated (as the brief asks): lathe mesh + clipping plane + surface disc.

## Libraries (vendored)

| Library | Version | Licence | File |
|---|---|---|---|
| three.js | 0.170.0 (r170), from the npm tarball | MIT (text in `vendor/three.LICENSE.txt`) | `vendor/three.module.min.js` (675 KB raw) |

No other JS libraries. Fonts are self-hosted: Bodoni Moda and Archivo Narrow, both SIL OFL 1.1 (see `fonts/LICENSE.txt`), latin subsets downloaded from Google Fonts.

## Asset provenance

Code-made (original, by this project):
- `img/hero-1..3.webp` and `img/hero-1..3-p.webp` — stills rendered from the hero scene itself (landscape 1920×1080 and portrait 900×1600) with headless Chromium. Used as LCP poster and as the stills presentation.
- `img/ritual-*.webp` — stills rendered from the ritual scene (800×1000), used as poster and no-WebGL fallback.
- `img/og.jpg` — 1200×630 screenshot of the hero.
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
- No WebGL, context loss, Save-Data, ≤2 GB device memory or ≤2 cores: stills for the hero and poster images for the ritual; every flow still works. If frame time stays above ~40 ms the hero lowers its pixel ratio twice, then hands over to the stills.
- Known gap: the "Guarda come nasce" link in the third hero beat is only tabbable once that beat is on stage (hidden beats are `visibility:hidden`); the three "Entra / Avvicinati / Siediti" buttons give keyboard access to the beats, and the link only duplicates the "Il rituale" nav item.
- Contrast was chosen by eye against the palette (ivory/amber on plum, plum on ivory); it was not run through an automated contrast audit. No screen-reader pass was done.

## Measured (headless Chromium 1234 on an Apple-silicon Mac, served locally with the production CSP header)

| Run | LCP | CLS (full scroll) | Worst interaction | Transfer at load + 4 s | After full scroll |
|---|---|---|---|---|---|
| Desktop 1440×900 | ~0.1 s (h1 text) | 0.011 | 32 ms | 968 KB | 1.40 MB |
| Mobile 390×844, DPR 3, 4× CPU throttle, 1.6 Mbps / 150 ms | ~1.2 s (h1 text) | 0.03 | 40 ms | 925 KB | 1.38 MB |

- Sizes are uncompressed bytes from a local server without gzip/brotli; three.js is 675 KB of that and is fetched after `load`, behind the poster.
- Desktop average frame time in the hero was ~8 ms in that headless run (about 185 draw calls, ~120k triangles at the heaviest view). These are lab numbers on a fast machine, not field data; no real phone was tested. "Worst interaction" is the longest Event Timing entry during scripted clicks, not a field INP.
- Both canvases stop rendering when off-screen, when the tab is hidden, and (if lights are paused) when nothing changes. DPR is capped at 1.6 (1.25 on small screens).

## Verified in the browser

Playwright driving the installed Chromium, with screenshots reviewed at 360, 390, 768, 1024, 1440 and 1920 px wide, plus 844×390 and 740×360 landscape:
- no horizontal overflow at any of those sizes; console clean (no errors/warnings), no failed or external requests, with and without the production CSP header (`upgrade-insecure-requests` left out of the local test because it cannot work on `http://localhost`);
- hero at the three scroll beats; drink switching (mid-sequence and end state) for all four; replay; pause; menu panel open/Esc/focus return; IT/EN toggle; booking validation (empty name, Monday, valid) with zero network requests on submit; `?mode=stills`; emulated reduced motion; JavaScript disabled (content readable, layout simplified).
- Not tested: Safari/WebKit, Firefox, real touch devices, screen readers.

## Known limitations / notes for integration

- **Name:** a web search shows "Velvet Hour" is also the name of a real cocktail bar and kitchen listed in South Africa and of a US mobile-bar company. This concept is set in Turin, says in the footer that it is fictional and unrelated to venues of the same name, but the owner may prefer to rename it.
- `og:image` is an absolute URL on `https://www.madebypaolo.it/lab/velvet-hour-cocktail-bar/img/og.jpg`; adjust if the route changes. `robots` meta and a `CreativeWork` JSON-LD block were added at integration (see "Lab integration").
- The "concept di Made by Paolo" marker is a fixed pill (`.concept`), top-left during the hero and bottom-left afterwards, linking to `/lab/`; the footer repeats the disclaimer. The pill fades out whenever it would touch a control (drink buttons, step chips, form fields, footer links), at every viewport including short landscape phones.
- No CSP change is needed. No workers, no `blob:` URLs, no external requests.
- The stills are renders of the same scene, so they match the live view; they are not regenerated automatically if the scene code changes.
- English copy is a straightforward translation; drink and dish names stay Italian by design.

## Lab integration

- **Metadata:** canonical and `og:url` on `https://www.madebypaolo.it/lab/velvet-hour-cocktail-bar/`, `og:image` moved to the **www** domain (`img/og.jpg`, 1200×630, with width/height) and `twitter:image`, `robots` = `index, follow, max-image-preview:large`, one JSON-LD `CreativeWork` block (fictional design concept, part of "Made by Paolo — Lab"); no business-type structured data.
- **Language:** uses the portfolio's shared `localStorage` key `lang` (`it`/`en`); the private key `vh-lang` is no longer read or written. Initial language: `?lang=it|en` (wins and is saved) → `localStorage.lang` → browser language starting with `en` → `it`. The toggle writes `lang`. `<html lang>`, `document.title` and the meta description follow the active language. The English meta description is new (`T.en.desc` in `js/main.js`).
- **Marker:** `.concept` links to `/lab/` (all Lab links now have the trailing slash) and has an accessible name that contains the visible text and says where it goes ("Concept di Made by Paolo, progetto di design fittizio: torna al Lab" / EN equivalent). A small block in `js/main.js` ("concept marker: step aside…") checks on scroll/resize/click whether the marker's box touches any visible link, button or form control and, if so, fades it out (`.concept.is-aside`) until it is clear again, so it never sits on a control. In this concept the ritual step chips (`.ritual-steps li`) count as controls too, which fixes the short-landscape overlap noted above. The marker text now lives in a `<span data-en>` so the amber dot is no longer lost when switching to English.
- **CTA:** one footer link next to the credit, "Ti piace? Immaginalo per la tua attività →" / "Like it? Imagine this for your business →", `href="/?concept=velvet-hour-cocktail-bar#contatti"`.
- **Fictional statement:** the footer already said, in both languages, that this Velvet Hour does not exist and has no link to any real venue of the same name; left as is.
