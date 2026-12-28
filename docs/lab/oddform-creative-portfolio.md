# Oddform — creative developer / designer portfolio (concept)

Fictional studio portfolio for the Creative Lab. Nothing in it is real: studio, projects, committenti and data are invented.

## Route and structure

- Served at `/lab/oddform-creative-portfolio/` from `public/lab/oddform-creative-portfolio/`. Plain static HTML/CSS/ES modules, no build step, no dependencies.
- One document. The three case studies are `<article>` elements already in the DOM; the router shows one with `?progetto=mezzavoce | attrezzeria | quota-marea` via `history.pushState`, so deep links and reload work on a static server. Back/forward restore scroll position and focus.
- Files: `index.html`, `css/oddform.css`, `js/app.js` (routing, language, kinetic type, mock flows), `js/sculpture.js` (WebGL), `fonts/`, `img/`.
- Italian by default, English toggle (`IT / EN`, stored in `localStorage` under the site-wide key `lang`, see Lab integration).
- "Concept di Made by Paolo ↗" marker sits in the footer row and, since the Lab integration, also at the top of every view; both link to `/lab/` and neither is fixed, so they cover nothing. The footer and the meta description also say the studio is fictional.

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
- Fonts, self-hosted as variable WOFF2 (latin subset, downloaded from Google Fonts), all SIL Open Font License 1.1. Confirmed on 2026-12-27 from the licence files in the `google/fonts` repository (the claim in the earlier version of this note was right; designer names below are as the earlier note had them and were not re-checked, the copyright lines are quoted from the files):
  - Anybody — Tyler Finck (Etcetera Type Co). File: `https://raw.githubusercontent.com/google/fonts/main/ofl/anybody/OFL.txt`. Copyright line: "Copyright 2020 The Anybody Project Authors (https://github.com/Etcetera-Type-Co/Anybody)". Licence line: "This Font Software is licensed under the SIL Open Font License, Version 1.1." (FAQ URL given: `https://scripts.sil.org/OFL`).
  - Instrument Sans — Rodrigo Fuenzalida, Jordan Egstad (Instrument). File: `https://raw.githubusercontent.com/google/fonts/main/ofl/instrumentsans/OFL.txt`. Copyright line: "Copyright 2022 The Instrument Sans Project Authors (https://github.com/Instrument/instrument-sans)". Licence line: "This Font Software is licensed under the SIL Open Font License, Version 1.1." (FAQ URL given: `https://scripts.sil.org/OFL`).
  - Martian Mono — Evil Martians. File: `https://raw.githubusercontent.com/google/fonts/main/ofl/martianmono/OFL.txt`. Copyright line: "Copyright 2021 The Martian Mono Project Authors (https://github.com/evilmartians/mono)". Licence line: "This Font Software is licensed under the SIL Open Font License, Version 1.1." (FAQ URL given: `http://scripts.sil.org/OFL`).
  - In all three files the licence body is headed "SIL OPEN FONT LICENSE Version 1.1 - 26 February 2007" and no Reserved Font Name is declared after the copyright line (the phrase appears only in the licence's own definitions and conditions). The foundries' own repositories were not read; the three files above were enough.
  - OFL condition 2 asks that copies carry the copyright notice and the licence. `fonts/LICENSE.txt` was added with the three copyright lines and the licence name and URL (it does not reproduce the full licence text). Whether the subset WOFF2 files still carry these notices in their own metadata was not checked.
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

## Lab integration

- Metadata: canonical and `og:url` on `https://www.madebypaolo.it/lab/oddform-creative-portfolio/`; `og:image` is now absolute (same host, `img/og.jpg`, 1200×630, width/height tags added) with a matching `twitter:image`; `robots` is `index, follow, max-image-preview:large`; one JSON-LD `CreativeWork` block (part of "Made by Paolo — Lab"), no organisation or business type.
- Language: the private key `oddform-lang` is gone. The inline `<head>` script resolves `?lang=it|en` → `localStorage.lang` → browser language starting with `en` → Italian and sets `<html lang>` before first paint; `app.js` reads it from there. The IT/EN button writes `localStorage.lang` (shared with the home page and `/lab/`); a language given in the URL is saved too; a language only inferred from the browser is not. Title and description were already translated.
- Marker: the footer credit links to `/lab/`. New: the same credit as a small mono line at the top of every view (`p.concept-top`, after the header in the DOM). It is absolutely positioned in the page, not fixed, so it scrolls away and adds no layout height: on the home view it sits on the "(01) Manifesto" line at the right; in project views, which have the back link and the counter on that line, and under 360px, it sits one line lower. Accessible name "Concept di design fittizio di Made by Paolo: torna al Lab" / "Fictional design concept by Made by Paolo: back to the Lab" (`aria-label`, switched in `setLang`). It does not touch the sculpture's slot at the tested sizes, and the canvas ignores pointer events anyway.
- CTA: in the footer row next to the credit, "Ti piace? Immaginalo per la tua attività →" / "Like it? Imagine this for your business →" to `/?concept=oddform-creative-portfolio#contatti`, underlined so it reads as a link. Up to 640px the two footer links stack, so their 44px tap areas do not overlap.
- Checked with Playwright under the dev server's production CSP: language resolution (it-IT, en-US, `?lang=`, toggle, reload), English title/description, link targets, screenshots of the top line and footer at 320, 360, 740×360, 1024 and 1440 px (home, the three project views, `?nogl`), and the overlap script at 360×740, 390×844, 768×1024, 1024×768, 1440×900, 1920×1080 and 740×360.

## Audit fixes, 28 December 2026

From `docs/lab/audit-2026-12-28.md`. Changed CSS and JS files are now referenced with `?v=2`, because the CDN lets browsers keep them for 4 hours.

- Mezzavoce: the front face of the sheet is ink, not paper (`data-colors="ink,orange,ink"`), so the paper-coloured title stays readable at every moment of the rotation. The static still `img/anello.webp` (no WebGL) still shows a paper face; its orange face is the one behind the title, so it was left.
- Quota Marea: the title has a halo in the page colour (`text-shadow`, 0.022em), invisible off the sheet, which breaks the paper lines of the sheet around each letter.
- Hero footer from 900 px up: the button column and the meta column cannot get narrower than their content, so "Scrivici" no longer drops under "Guarda i lavori". This happened up to about 1400 px, not only at 1024.
- Contact form: an error now clears while the visitor types, not on blur. Before, after a failed submit, the first click on "Piega e invia" was lost: the blur removed an error line and the button moved 33 px up between mousedown and mouseup.
