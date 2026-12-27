# Oddform — creative developer / designer portfolio (concept)

Fictional studio portfolio for the Creative Lab. Nothing in it is real: studio, projects, committenti and data are invented.

## Route and structure

- Served at `/lab/oddform-creative-portfolio/` from `public/lab/oddform-creative-portfolio/`. Plain static HTML/CSS/ES modules, no build step, no dependencies.
- One document. The three case studies are `<article>` elements already in the DOM; the router shows one with `?progetto=mezzavoce | attrezzeria | quota-marea` via `history.pushState`, so deep links and reload work on a static server. Back/forward restore scroll position and focus.
- Files: `index.html`, `css/oddform.css`, `js/app.js` (routing, language, kinetic type, mock flows), `js/sculpture.js` (WebGL), `fonts/`, `img/`.
- Italian by default, English toggle (`IT / EN`, stored in `localStorage` under `oddform-lang`).
- "Concept di Made by Paolo ↗" marker sits in the footer row and links to `/lab`; it is in normal flow and covers nothing. The footer and the meta description also say the studio is fictional.

## Art direction

- Palette: carta `#F4F3EF`, cobalto `#293DFF`, inchiostro `#181818`, arancio `#F76C33`. No other colours; shadows on the sculpture are an ink hatch rather than darker tints.
- Type: Anybody (variable width 50–150, weight 100–900) for display, Instrument Sans for text, Martian Mono for labels.
- Each project page re-uses the system with a different ground and composition: Mezzavoce on cobalt (posters), Attrezzeria on paper with an orange band (product UI), Quota Marea on ink (data and editorial).

## Signature interaction

- `js/sculpture.js`: one parametric strip (240×56 quads) deformed in a hand-written WebGL2 vertex shader. Five shape functions (Piega, Anello, Rotolo, Onda, Lettera) are blended by weights, so the same sheet re-folds between the hero, the hovered/focused project row, each project page, the studio section and the contact section. The canvas is fixed to the viewport and anchored to empty DOM "slots" (`[data-slot]`), which also carry the shape and colours. It tilts and re-creases slightly with the pointer.
- Page transition: View Transitions API, a diagonal "fold" wipe with the project title travelling from the list into the page heading while the sheet re-folds. Without the API, or with reduced motion, the views swap instantly.
- Index/grid switch on the work list; hero headline letters change width/weight near the pointer; Mezzavoce has a "dynamics → width" slider; Quota Marea has a demo tide curve (pointer or range input) that moves the waterline of the mock spread.

## Asset provenance

- No photography and no third-party imagery.
- 3D: authored in code (`js/sculpture.js`).
- `img/piega-hero.webp`, `piega-studio.webp`, `anello.webp`, `rotolo.webp`, `onda.webp`, `lettera.webp`: stills of that same shader, captured from the page with Playwright and converted with `cwebp`. Used as the static artwork on touch/small screens and as the WebGL fallback.
- `img/og.jpg`: screenshot of the hero. `img/favicon.svg`, brand mark, pictograms, covers, posters, phone screens, tide chart, editorial spread: hand-written SVG/HTML/CSS.
- Fonts, self-hosted as variable WOFF2 (latin subset, downloaded from Google Fonts), all SIL Open Font License 1.1:
  - Anybody — Tyler Finck (Etcetera Type Co)
  - Instrument Sans — Rodrigo Fuenzalida, Jordan Egstad (Instrument)
  - Martian Mono — Evil Martians
- Libraries vendored: none.

## CSP

Complies with the production policy as is: same-origin scripts, styles, fonts and images only; no `fetch`, no `blob:`, no workers. One small inline script in `<head>` (allowed by `'unsafe-inline'`) sets the mode classes before first paint. No directive changes needed.

## Accessibility

- All content is DOM text; the canvas and the decorative slots/mock-ups are `aria-hidden`. The kinetic headline has a visually hidden plain-text copy inside the `h1`.
- Skip link, one `h1` per view, visible `:focus-visible` outlines, 44 px minimum targets on nav, switch, chips and buttons.
- Route changes move focus to the project heading and announce it in a polite live region; going back returns focus to the link that opened the project.
- Index/grid switch uses `aria-pressed`. Sliders are native range inputs with `aria-valuetext`.
- Contact form: labels, `aria-invalid` + `aria-describedby` errors, focus to first invalid field. Submission is `preventDefault`ed; the success state says nothing was sent or stored.
- `prefers-reduced-motion`: no reveals, no kinetic intro, no view transition, sculpture rendered static and re-folding instantly.
- Text contrast: ink on paper, paper on cobalt (≈5.9:1), paper on ink, ink on orange. Orange is used for graphics and for small labels only on ink.
- No custom cursor replaces the system one; a small "Apri →" label follows the pointer over project links on fine pointers only.

## Fallbacks

- WebGL runs only on fine-pointer screens ≥ 900 px with WebGL2. Everything else (touch, small screens, no WebGL2, shader failure, context loss) gets the static WebP stills in the same slots and a conventional project list. `?nogl` forces this path for testing.
- Without JavaScript the home view is fully readable; project pages need JS to be shown.

## Measured (local, Playwright Chromium, `python3 -m http.server`)

Lab numbers from one machine, not field data.

| Run | LCP | CLS | Slowest interaction | Transfer |
| --- | --- | --- | --- | --- |
| Desktop 1440×900, unthrottled, incl. pointer movement, full scroll, grid switch, project open, language switch | ~0.1 s | 0.0004 | 48 ms | ~260 KB |
| Mobile 390×780 @3x, 4× CPU slowdown, 1.6 Mbps / 150 ms | ~1.9 s (hero still) | 0.0009 | 48 ms | ~390 KB |

The first version of the kinetic headline scored CLS 0.27; letters now sit in fixed-width slots and neighbours are moved with transforms, which brought it to the figures above.

## Verified in the browser

- Screenshots reviewed at 360, 390, 768, 1024, 1440 and 1920 px for the home view and the three project views; no horizontal overflow at any of them.
- Scripted checks, no console errors: project open by click and by keyboard, next-project link, back/forward with scroll and focus restore, nav from a project to a home section, index/grid switch, language switch, both sliders, form validation and success state (zero network requests on submit), reduced motion, `?nogl` fallback, JavaScript disabled.
- Not tested: Safari and Firefox (only Chromium was available), real devices, screen readers.

## Known limitations

- The sculpture is positioned from JS against the scroll position, so on very fast scrolls it can trail its slot by a frame.
- The view-transition fold only runs where `document.startViewTransition` exists; elsewhere the swap is instant.
- Project URLs use a query string rather than path segments because the host is a static file server.
- The share image leaves empty space in its lower third.
- Project names are ordinary Italian words (Mezzavoce, Attrezzeria, Quota Marea) and "Oddform" was given by the brief; none was checked against trademark registers.
