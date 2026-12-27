# Forma Studio — architecture and interiors (Lab concept 05)

Fictional design concept. "Forma Studio" is a placeholder name; many real practices use similar names and no affiliation is implied (the footer says so).

## Route and files

- Route: `/lab/forma-studio-architecture/` → `public/lab/forma-studio-architecture/index.html`
- `css/forma.css` — all styles
- `js/main.js` — page behaviour (language, scroll progress, study controls, static fallback, reveals, mock form)
- `js/scene.js` — the three.js pavilion (loaded lazily with `import()`)
- `js/textures.js` — procedural material library (2D canvases, shared by the 3D materials and the DOM swatches)
- `vendor/three.module.min.js`, `vendor/three.core.min.js`, `vendor/three.LICENSE.txt`
- `fonts/` — self-hosted woff2 (latin subsets)
- `img/` — photos, poster stills, `img/stills/` (38 static-mode renders), `og-forma.jpg`, `favicon.svg`

Plain static HTML/CSS/ES modules, no build step. Nothing outside the concept folder and this note was changed.

## What it is

- **Hero**: a chalk "architect's model" of the Padiglione Corte in axonometric view, roof lifted off, edge lines drawing themselves in. Text sits in a left editorial column over the full-bleed canvas.
- **Signature interaction**: scrolling lowers the roof, turns the clay model into materials and moves the camera along an explicit path: axonometric → court threshold → interior I (living room) → interior II (fireplace wall). In the study panel, three labelled swatch groups (floor, fireplace wall, joinery/ceiling; three finishes each) cross-dissolve the materials, a time-of-day slider plus four presets move the sun (shadow map, sky, lamps and fire at dusk), three viewpoint buttons override the camera, a blueprint overlay adds a 2 m grid, dimension lines, structural axes, a 0–1–2–5 m scale bar and a north arrow (labels are DOM, projected from 3D), and Reset restores everything.
- Sections: 01 pavilion, 02 material/light study, 03 three fictional case studies (photo, facts, coded plan diagram, detail), 04 approach, 05 contact with a mock inquiry form.
- Italian by default, English toggle (`IT/EN`, also `?lang=en`), remembered in `localStorage` under the shared key `lang`.

## Libraries

| Library | Version | Licence | Use |
|---|---|---|---|
| three.js | 0.188.0 (from the npm package) | MIT, licence file vendored | WebGL scene |

No other runtime dependency. Scroll handling, tweens and reveals are hand-written.

## Fonts (self-hosted, all SIL Open Font License 1.1, downloaded from Google Fonts)

- Archivo (variable, wght + wdth) — headings and text
- IBM Plex Mono 400/500 — labels, dimensions
- Instrument Serif Italic — accent words

## Asset provenance

Made in code: the whole pavilion (box/cylinder/icosahedron meshes), every texture (canvas 2D: oak, travertine, cotto, split stone, limewash, board-formed concrete, weave, the painting), sky shader, blueprint lines, brand mark, icons, the three plan diagrams and the approach diagrams (inline SVG).

Rendered from the same model: `img/still-axon-wide.webp`, `img/still-axon-narrow.webp` (LCP posters), `img/stills/*.webp` (static mode: `s1`, `s2`, and `s3-{floor}-{wall}-{time}` for 3 floors × 3 walls × 4 times), `img/og-forma.jpg` (screenshot of the hero at 1200×630). They were captured with Playwright from a temporary harness page that has been removed; re-rendering them needs that harness again (a page that calls `createScene` with `reduced: true` and sets progress/material/hour from the query string).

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

## Accessibility

- All content and controls are DOM; the canvas is `aria-hidden` inside a `role="img"` stage with a text description. Material selectors are native radio groups in fieldsets, time is a native range input with `aria-valuetext`, presets/views use `aria-pressed`, the blueprint toggle is a native checkbox, and a polite live region announces the current selection.
- Skip link, semantic headings, visible focus, form errors linked with `aria-describedby`, focus moved to the first invalid field and to the success message.
- `prefers-reduced-motion`: camera snaps between stations instead of travelling, tweens and reveals are instant, smooth scrolling off.
- No scroll hijacking: native scroll drives the camera through sticky positioning.
- Static mode (no WebGL, context lost, `deviceMemory ≤ 2`, Save-Data, or `?static`): pre-rendered stills follow the scroll; floor, wall and the four time presets still work (36 baked combinations); joinery, slider, viewpoints and blueprint are disabled and marked as 3D-only.
- Not done: no screen-reader pass and no automated contrast audit. Terracotta `#A55E45` on chalk is about 4.6:1 and is used for large accent words; small terracotta text uses the darker `#8A4A35`.

## Performance (measured locally, headless Chromium on an Apple-silicon Mac, local server with gzip and the production CSP header replicated)

| Viewport | LCP | CLS | Slowest interaction event |
|---|---|---|---|
| 1440×900 | 60 ms (h1) | 0.001 | 40 ms |
| 390×844, DPR 3, 4× CPU throttle | 144 ms (poster image) | 0.002 | 48 ms |

Localhost numbers, no network throttling: they show there is no layout shift and no long interaction, not real-world load time. A full scroll plus study interactions fetched about 1.25 MB (desktop) / 1.5 MB (mobile) uncompressed, of which three.js is ~720 KB (~180 KB gzipped). The folder is 3.6 MB on disk, 1.4 MB of it static-mode stills that are only requested in static mode.

Measures taken: poster image preloaded as LCP, three.js imported after idle, render-on-demand (no frame is drawn unless something changes), shadow map re-rendered only when sun or roof move, DPR capped at 2 (1.5 on touch/small screens), 2048 px shadow map on touch/small screens (4096 on desktop), rendering suspended when the experience is off screen, lazy-loaded photos with explicit dimensions.

## Verified in the browser

Playwright + Chromium, console clean (no errors or warnings) at every step:

- Screenshots reviewed at 360×740, 390×844, 768×1024, 1024×768, 1440×900, 1920×1080 and 844×390 (landscape touch); `scrollWidth == clientWidth` at all of them.
- Interaction run at 1440, 768 and 390: material radios, dusk and morning presets, keyboard arrows on the time slider, blueprint + axonometric and living-room views, reset, language toggle, form validation, success state, "compose another".
- `?static` at 1440 and reduced motion at 390 and 1440.
- CSP: the Express server could not be started locally (it needs its Postgres database), so the page was served by a small script sending the same directives as `server.js`; no violations. No inline event handlers are used (helmet's default `script-src-attr 'none'` would block them).

Not tested: Safari/WebKit, Firefox, real phones, real GPU performance on low-end devices.

## Known limitations

- The 3D is a stylised real-time render: direct sun, hemisphere fill and painted contact shadows, no global illumination or reflections. Glass is a simple transparent material.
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
