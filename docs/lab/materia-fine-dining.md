# Materia — fine dining concept

Fictional restaurant concept for the Creative Lab. Nothing on the page is a real business.

- **Route:** `/lab/materia-fine-dining/` → `public/lab/materia-fine-dining/index.html`
- **Stack:** static HTML + CSS + ES modules, no build step. three.js is vendored; everything else is hand-written.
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
js/app.js            page behaviour, i18n, scroll choreography, booking mock
js/plate.js          the 3D dish: meshes, procedural textures, lighting, explode logic
js/vendor/three.module.min.js, three.core.min.js, three.LICENSE
fonts/*.woff2        3 files, latin subset
img/plate-<season>.webp, plate-<season>-scomposto.webp   posters / no-WebGL fallback
img/chef-ritratto-{640,1200}.webp, chef-mani-gres-{640,1200}.webp
img/og-materia.jpg, favicon.svg
```

## Asset provenance and licences

| Asset | Source | Licence |
| --- | --- | --- |
| three.js r180 (`js/vendor/`) | npm `three@0.180.0`, `build/` files unmodified | MIT (copy in `js/vendor/three.LICENSE`) |
| Shippori Mincho 400/500 | Google Fonts, latin subset, self-hosted | SIL Open Font License 1.1 |
| Instrument Sans (variable wdth/wght) | Google Fonts, latin subset, self-hosted | SIL Open Font License 1.1 |
| Chef portrait | https://www.pexels.com/photo/portrait-of-a-man-in-a-chefs-apron-7219631/ — cottonbro studio | Pexels Licence (free, commercial use, no attribution required) |
| Hands on black stoneware bowls | https://www.pexels.com/photo/7219617/ — same cottonbro studio series (author confirmed for 7219631; 7219617 is the adjacent frame of the same shoot, its page was not individually opened) | Pexels Licence |
| Plates, food, posters, OG image | Authored in code (`js/plate.js`); posters are stills captured from that scene | Original |
| Favicon, wordmark | Inline SVG | Original |

Photos were resized to 1200 px and 640 px wide and converted to WebP (cwebp q≈80). The photographer is credited in the footer.
No GSAP/Lenis or other libraries are used.

## CSP

Complies with the current policy without changes: same-origin scripts and styles, self-hosted fonts, same-origin
images plus one inline `data:` SVG (select arrow), no fetch/XHR, no workers, no `blob:`. Textures are generated on
`<canvas>` and passed to WebGL directly.

## Accessibility

- All content (ingredients, menus for all three seasons, prices, info, allergens) is semantic HTML; the canvas is `aria-hidden` and the poster image carries the alt text.
- Skip link, visible focus (saffron outline), 44 px minimum targets, `aria-pressed` on season / explode / pause toggles, labelled form controls, errors announced through `role="alert"`, success panel receives focus.
- `prefers-reduced-motion`: no scroll-driven explode, no idle rotation, no reveals; the dish is taken apart only with the "Scomponi" button, as an instant state change.
- A "Pausa" button stops the idle rotation. No scroll hijacking: sticky positioning only.
- Without WebGL (or with Save-Data / <2 GB device memory) three.js is never started and the stage cross-fades two pre-rendered stills (assembled / exploded) per season.
- Text colours: graphite on bone, and a darkened olive (#555E3C) for small labels. Contrast was chosen by calculation, not audited with a tool.

## Verified (Playwright, Chromium 1234, local `python3 -m http.server`)

- Viewports 360×740, 390×844, 768×1024, 1024×768, 1440×900, 1920×1080 and 844×390 landscape: no horizontal scroll, no console errors or failed requests, WebGL live at all sizes. Screenshots reviewed by eye at 390, 768, 1024, 1440, 1920 and 844×390.
- Season switch (dish, ingredient list, menu, both selectors stay in sync), explode toggle, IT/EN toggle, mobile sticky stage.
- Booking mock: empty submit, closed day, lunch on a weekday, auto private room above 8 guests, bad email, success state with summary and "nothing was sent" note; zero network requests on submit; reset.
- Reduced motion and WebGL-disabled runs: no errors, fallback stills shown and swapped.
- Not tested: Safari/Firefox, real touch devices, screen readers, the production Express server with its real CSP header (compliance is by construction, see above).

## Measured performance (local server, so network numbers are optimistic)

| Run | LCP | CLS | Notes |
| --- | --- | --- | --- |
| Desktop 1440×900 | 72 ms (poster image) | 0.0006 | two long tasks ≈ 280 ms each when the 3D scene builds after `load` |
| 390×844, 4× CPU throttle, 1.6 Mbps / 150 ms | 1.84 s (poster image) | 0.0015 | one ≈ 1.2 s long task when the scene builds; rAF ≈ 72 fps afterwards |

INP was not measured with real input; a season click returned to idle within two frames (~15 ms) in both runs.
First-view transfer ≈ 1.08 MB uncompressed, of which three.js is ≈ 700 KB (≈ 180 KB gzipped) and is loaded after `load`, on idle. Whole folder: 2.2 MB.

## Known limitations

- **Name:** real restaurants called "Materia" exist in Italy. The footer states that the restaurant is imaginary and unaffiliated, and the address/contacts are obviously invented, but the integration step may want a different name.
- The dish is stylised, illustrated-looking 3D rather than photoreal; flat geometry has no thickness (wafer, leaves).
- Scene construction blocks the main thread once (see long tasks above); it happens after first paint, behind the poster.
- On phones the 3D loads automatically (not tap-to-view) and the stage is `position: sticky` over the ingredient list; in short landscape viewports the sticky is switched off.
- Posters use fixed framing, so there is a small scale jump when the live canvas replaces the poster on desktop.
- Switching to English replaces text in place, including `<title>` and the meta description.
- The fixed "Concept di Made by Paolo" marker (bottom-left, links to `/lab/`) hides on small screens while scrolling mid-page and returns at the top and bottom, and on every viewport fades out whenever it would touch a control; the footer also links back to `/lab/`.
- `og:image` is now absolute (see "Lab integration").

## Lab integration

- **Metadata:** canonical and `og:url` on `https://www.madebypaolo.it/lab/materia-fine-dining/`, absolute `og:image` (`img/og-materia.jpg`, 1200×630, with width/height) and `twitter:image`, `robots` = `index, follow, max-image-preview:large`, one JSON-LD `CreativeWork` block (fictional design concept, part of "Made by Paolo — Lab"); no business-type structured data.
- **Language:** uses the portfolio's shared `localStorage` key `lang` (`it`/`en`); the private key `materia-lang` is no longer read or written. Initial language: `?lang=it|en` (wins and is saved) → `localStorage.lang` → browser language starting with `en` → `it`. The toggle writes `lang`. `<html lang>`, `document.title` and the meta description follow the active language. English title and description are in `META` in `js/app.js`.
- **Marker:** `.concept` links to `/lab/` (all Lab links now have the trailing slash) and has an accessible name that contains the visible text and says where it goes ("Concept di Made by Paolo, progetto di design fittizio: torna al Lab" / EN equivalent). A small block in `js/app.js` ("concept marker: step aside…") checks on scroll/resize/click whether the marker's box touches any visible link, button or form control and, if so, fades it out (`.concept.is-aside`) until it is clear again, so it never sits on a control. The existing small-screen `is-deep` hiding is unchanged.
- **CTA:** one footer link next to the credit, "Ti piace? Immaginalo per la tua attività →" / "Like it? Imagine this for your business →", `href="/?concept=materia-fine-dining#contatti"`.
- **Fictional statement:** footer sentence sharpened in both languages: Materia does not exist, it is an imaginary restaurant made as a design concept, and has no connection with any real restaurant or business of the same name.
