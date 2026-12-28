# Noor Field — photographer portfolio (Creative Lab concept 09)

Fictional concept. Noor Field is not a real studio; name, series, copy and facts are invented.

## Route and files

- Route: `/lab/noor-field-photography/` → `public/lab/noor-field-photography/index.html`
- `css/noor.css`, `js/noor.js` (ES module, no dependencies), `js/i18n-en.js` (English strings; Italian is in the DOM)
- `fonts/` 5 self-hosted woff2 files, `img/` 54 WebP photos (18 × 480/960/1600 w) + `og.jpg`
- No libraries vendored. No WebGL, no canvas, no build step. `index.html` is the source of truth
  (it was first emitted by a throwaway generator script kept outside the repo; edit the HTML directly).

## What it is

Soft black `#111111`, ivory `#F2F1EB`, muted red `#A44D48`; Bodoni Moda display, Hanken Grotesk text,
IBM Plex Mono captions. Sections: opening photograph with index of series → three series
(tabs + broken editorial grid, 6 frames each) → contact sheet → statement → commission inquiry → colophon.

Signature interaction: every frame (editorial grid or contact sheet) opens an immersive `<dialog>` viewer.
The thumbnail morphs into the viewer image through the View Transitions API (shared `view-transition-name`),
and back on close when the frame is on screen. The contact sheet shows the same 18 photos as three film
strips, verticals lying on their side as on a real roll, with red grease-pencil marks (inline SVG, stroke
animated once) and a "view the negative" switch.

## Photo provenance

All photographs come from Unsplash (free, non-Plus). For each one the photo's own page was fetched and
shows the "Unsplash License" link, and Unsplash's photo endpoint returned `premium: false, plus: false`
(checked 2026-12-27). The Unsplash License allows commercial use and modification without permission.
Processing applied to every file (ImageMagick): greyscale conversion, crop to 4:5 or 3:2, mild contrast
curve, light uniform grain, warm black/ivory toning, export to WebP q78. Authors are credited visibly in the
footer colophon (linked) and in the viewer's metadata ("Foto di").

| File prefix (`img/…`) | Author | Source page | Licence |
|---|---|---|---|
| `ritratto-01` | behrouz sasani (@behrouzsasani) | https://unsplash.com/photos/woman-in-white-and-black-stripe-shirt-KJiqMXBuZbs | Unsplash License |
| `ritratto-02` | Mateusz Butkiewicz (@puszkins) | https://unsplash.com/photos/grayscale-photo-of-woman-in-white-and-black-stripe-shirt-6ZeDMfAdDmA | Unsplash License |
| `ritratto-03` | ola szkolda (@olaszkolda) | https://unsplash.com/photos/young-woman-in-black-turtleneck-with-dappled-light-bR92FC3OvVc | Unsplash License |
| `ritratto-04` | mojtaba mosayebzadeh (@mojiw) | https://unsplash.com/photos/grayscale-photo-of-womans-face-X3siEFqvWr0 | Unsplash License |
| `ritratto-05` | Anton Gavrilov (@anthonygavrilov) | https://unsplash.com/photos/close-up-of-a-womans-face-with-striped-shadows-um0g9nPUIRs | Unsplash License |
| `ritratto-06` | Vitaliy Shevchenko (@vitaliyshev89) | https://unsplash.com/photos/black-and-white-portrait-of-a-young-woman-ZOaUzMvOKj4 | Unsplash License |
| `architettura-01` | uve sanchez (@uvesanchez) | https://unsplash.com/photos/grayscale-photography-of-concrete-blocks-9DRX_cW48RQ | Unsplash License |
| `architettura-02` | charlesdeluvio (@charlesdeluvio) | https://unsplash.com/photos/gray-stair-in-grayscale-photography--lCL0t9RvCY | Unsplash License |
| `architettura-03` | Pedro Miguel Aires (@pp_79) | https://unsplash.com/photos/a-black-and-white-photo-of-a-staircase-xI97Rc1ji34 | Unsplash License |
| `architettura-04` | Mauro Lima (@limamauro23) | https://unsplash.com/photos/grayscale-photo-of-concrete-staircase-b5YlVPjRH3A | Unsplash License |
| `architettura-05` | Ricardo Gomez Angel (@rgaleriacom) | https://unsplash.com/photos/gray-building-geBHIpvA6us | Unsplash License |
| `architettura-06` | Christophe Laurenceau (@justcallmechristophe) | https://unsplash.com/photos/architectural-photo-of-building-MPWbGMrZ6eo | Unsplash License |
| `editoriale-01` | Shine_ Photos (@lara_corviello) | https://unsplash.com/photos/grayscale-photo-of-woman-in-black-dress-Gc6qNm-TQHA | Unsplash License |
| `editoriale-02` | Sebastian Schuster (@sschusterphotoart) | https://unsplash.com/photos/a-delicate-white-flower-hangs-against-a-black-background-3dAzWGuGTlY | Unsplash License |
| `editoriale-03` | Tristan Davison (@tristandavison) | https://unsplash.com/photos/person-in-flowing-white-dress-8cMQiSkFMcY | Unsplash License |
| `editoriale-04` | adriaan venner scheepers (@venner) | https://unsplash.com/photos/a-person-with-the-hair-blowing-in-the-wind-4HcWO6XV5ko | Unsplash License |
| `editoriale-05` | Shine_ Photos (@lara_corviello) | https://unsplash.com/photos/woman-in-black-dress-standing-0PdEw3i3N3E | Unsplash License |
| `editoriale-06` | Tristan Davison (@tristandavison) | https://unsplash.com/photos/woman-in-flowing-dress-silhouette-sXZHeKxWCBI | Unsplash License |

Everything else (brand mark, favicon, film sprockets, paper grain, pencil marks, icons) is inline SVG / CSS.
`img/og.jpg` is a screenshot of the page's own hero.

## Fonts

Bodoni Moda (variable, roman + italic), Hanken Grotesk (variable), IBM Plex Mono 400/500: latin subsets
downloaded from Google Fonts and self-hosted. All three are SIL Open Font License 1.1.

## CSP

Complies with the production policy as-is: same-origin module scripts plus one inline one-liner
(`class="js"` switch), same-origin CSS and fonts, same-origin images plus `data:` SVGs (favicon, select arrow,
sprocket holes, paper grain). No fetch/XHR, no workers, no `blob:`. Nothing extra is needed. Checked in
Chromium with the policy injected as a response header: no violations in the console.

## Accessibility

- Landmarks, one `h1`, skip link, visible focus rings, `lang` switches with the IT/EN toggle (choice kept in
  `localStorage` under the site-wide key `lang`, nothing else stored).
- Series selector is a real tablist (arrow keys, Home/End); all three panels and all 18 captions are in the DOM.
- Viewer is a native modal `<dialog>`: focus trapped, Esc closes, ←/→ and Home/End browse, visible
  prev/next/close buttons, thumbnail strip, horizontal swipe; metadata is a polite live region; focus
  returns to the opener. Each frame has a URL (`#foto-<slug>`); browser Back closes the viewer,
  Forward reopens it, deep links open it on load.
- Hover on the hero index only swaps the hero picture; the rows are ordinary links.
- Form has labels, inline errors (`aria-invalid` + `aria-describedby`), focus moved to first error and to the
  success heading. It is a mock: the success state says nothing was sent; no request is made.
- `prefers-reduced-motion`: reveals, crossfades, mark drawing and view transitions are disabled.
- Without JavaScript the page shows the first series, the contact sheet and all text (viewer, tabs and
  form feedback need JS).

## Verified in a browser (Playwright, Chromium 2026-12-27)

- Layout at 360, 390, 768, 1024, 1440, 1920 px and a 780×360 landscape phone: screenshots reviewed,
  no horizontal overflow (`scrollWidth == clientWidth`, no element outside the viewport), no console errors.
- Interaction script at 1440, 390 (touch) and 1024 (reduced motion): hero index hover/click, tabs by
  keyboard, open from grid and from contact sheet, arrows / Home / End / buttons / swipe / strip, focus trap,
  Esc, Back/Forward, deep link, negative switch, EN toggle, form validation, success state (0 network
  requests on submit), reset. All behaved as intended.
- WebKit (Playwright build): page, contact sheet and viewer render and work; no errors.
- Measured (lab, local server, single run each, not field data):
  - Desktop 1440×900, no throttling: LCP ≈ 0.05 s, CLS 0.000, longest event ≈ 48 ms.
  - Mobile 390×780, DPR 3, 4× CPU slowdown, 1.6 Mbps / 150 ms: LCP ≈ 1.35 s (hero image, 41 KB),
    CLS 0.000, longest event ≈ 32 ms.
  - Initial load ≈ 0.5–0.75 MB (fonts 155 KB, the rest photos near the first viewport); the other two
    series and viewer-size images load on demand.

## Known limitations / notes for integration

- Not tested on real devices or with a screen reader; Firefox not run (it should fall back to a plain
  open/close where view transitions are unavailable, like reduced motion does).
- The thumbnail-to-viewer morph could not be judged frame by frame from screenshots; it was verified to run
  without errors and to end in the correct state.
- The header is sticky from 761 px up and static on phones (two-row header there).
- Sample-size caveat: architecture frames show real buildings (no names or signage visible); Unsplash
  listed locations for three of them. No venue is named on the page.
- The name "Noor Field" was not checked against business registers; the page states prominently that it is
  fictional.
- The "Concept di Made by Paolo" marker is the thin non-fixed strip at the very top plus a footer link, both
  to `/lab/`.

## Lab integration

- Metadata: `canonical`, `og:url`, absolute `og:image` on `https://www.madebypaolo.it/lab/noor-field-photography/img/og.jpg`, `twitter:image`, `robots` (`index, follow, max-image-preview:large`) and one `CreativeWork` JSON-LD block (no business type, address or hours).
- Language: uses the site-wide `localStorage` key `lang` (`it` | `en`), resolved as `?lang=` (wins and is saved) → `localStorage.lang` → browser language starts with `en` → `it`. The private key `noor-lang` is gone. The IT/EN toggle writes `lang` and removes a leftover `?lang=` from the address (other query parameters and the hash are kept) so the choice survives a reload.
- Marker: same thin non-fixed strip. Links go to `/lab/`; the strip link has an `aria-label` ("Concept di Made by Paolo, design fittizio: torna al Lab" / "Concept by Made by Paolo, fictional design: back to the Lab", via `data-i18n-aria-label`). From 381 px the strip also carries `Ne vuoi uno così? →` / `Want one like this? →`; at 380 px and below it would wrap, so it is hidden there.
- CTA: footer, under the "torna al Lab" link: `Ti piace? Immaginalo per la tua attività →` / `Like it? Imagine this for your business →` to `/?concept=noor-field-photography#contatti`.
- Checked with Playwright under the dev server's production CSP at 360×740, 390×844, 768×1024, 1024×768, 1440×900, 1920×1080 and 740×360.

## Audit fixes, 28 December 2026

From `docs/lab/audit-2026-12-28.md`. Changed CSS and JS files are now referenced with `?v=2`, because the CDN lets browsers keep them for 4 hours.

- Contact sheet: below 1110 px a roll is wider than the page and scrolls sideways. A small arrow at the right end of each roll label says so (`.roll__label::after`). The bleed to the screen edge under 600 px is unchanged.
- Tap targets: language buttons 44×44. On touch layouts (up to 900 px, or a coarse pointer) the two strip links are 44 px high and the strip has no padding of its own (45 px instead of 31 px; `--strip-h` keeps the hero height in step).
- Inquiry form: an error now clears while the visitor types, not on blur. Before, pressing "submit" blurred the last corrected field, the error line disappeared, the button moved 26 px up between mousedown and mouseup, and a click on its lower half was lost.
