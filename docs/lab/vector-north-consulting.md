# Vector North — independent business consultant (concept)

Fictional concept for the Creative Lab. Vector North and the consultant "Irene Castaldi" do not exist; address, email (`.example`), hours, prices and the sample case are invented and labelled as such on the page.

## Route and files

- Route: `/lab/vector-north-consulting/` → `public/lab/vector-north-consulting/index.html`
- `css/vn.css`, `js/vn.js` (hand-written, no dependencies, no build step, no network calls)
- `fonts/` (4 woff2), `img/` (4 WebP renditions, `favicon.svg`, `og.jpg`)
- Folder weight: about 436 KB. First load transfers about 220–260 KB in 10 requests.
- All URLs are relative except the two `/lab` back-links and the contact CTA links and the absolute head URLs on `https://www.madebypaolo.it` (canonical, `og:url`, `og:image`, `twitter:image`).
- No robots meta was added; indexing is left to the integration step.

## Art direction

- Palette from the brief: midnight `#152535`, glacier `#DDE9EF`, teal `#2B867E`, warm white `#F9F8F4`. Derived teals for text contrast: `#1D6A63` on light, `#7FD0C5` on midnight.
- Type: Geologica (variable, display and text), Instrument Serif Italic (accent words), DM Mono (labels, indices).
- Motif: a vector that points north. The brand mark is a V whose right arm ends in an arrowhead; link arrows, list bullets and the roadmap all use the same north-east corner.
- Hero: copy-led ("Dal rumore alla rotta."), with Fig. 1: seven scattered input tags converge through hand-plotted curves into one synthesis node, from which a single teal line rises north through the four stages. Behind it a canvas 2D field of small needles is disordered low down and aligned north near the line; the pointer "combs" nearby needles into alignment.
- Signature interaction (sections 03 and 04):
  1. Roadmap with four selectable stages (Scopri, Ordina, Esegui, Affina) on a rising line; WAI-ARIA tabs with arrow/Home/End keys, a progress line drawn to the active stage, a per-stage SVG mini-diagram that redraws on selection. Below 760 px it becomes a vertical rail with buttons.
  2. Editable decision matrix for a synthetic sample company: 5 initiatives × 3 criteria (three-level bar controls built on native radios) plus a weight per criterion and four "what if" presets. Output: a four-lane priority board (tokens move with a FLIP animation), an impact/ease plot, and a plain-language summary in an `aria-live` region. "Ora" holds at most two initiatives; the summary says so when one spills over. Nothing is expressed as money or ROI.
- Other sections: five problem scenarios as an accordion whose glyphs resolve from disorder to order when opened; three service formats compared with CSS subgrid (stacked on mobile); mock inquiry form.
- IT/EN toggle (`data-en` attributes; `?lang=it|en` also works; choice stored in `localStorage` under the site-wide key `lang`).

## Asset provenance

Fonts, self-hosted, SIL Open Font License 1.1 (latin subsets downloaded from Google Fonts):
- Geologica (Monotype / Sveta Sebyakina and others)
- Instrument Serif (Rodrigo Fuenzalida, Jordan Egstad)
- DM Mono (Colophon Foundry)

Photographs (downloaded from Wikimedia Commons, cropped, slightly desaturated, converted to WebP):
- `img/band-*.webp`: "Cracks in the ice (8141638926)", NASA ICE / Operation IceBridge, public domain (NASA work). https://commons.wikimedia.org/wiki/File:Cracks_in_the_ice_(8141638926).jpg
- `img/desk-*.webp`: "Plan a lifetime adventure (Unsplash)", Glenn Carstens-Peters, CC0 1.0. https://commons.wikimedia.org/wiki/File:Plan_a_lifetime_adventure_(Unsplash).jpg (original: https://unsplash.com/photos/RLw-UC03Gwc). Shows only a hand and a notebook; the caption states it is a stock photograph and that the consultant is fictional.

Licences were read from each file's Commons metadata (LicenseShortName "Public domain" and "CC0"). Unsplash itself could not be browsed from this environment (bot check), so both photos come from Commons.

Everything else (brand mark, hero diagram, needle field, glyphs, roadmap, stage figures, matrix, plot, favicon) is hand-written SVG, CSS and canvas 2D. `og.jpg` is a 1200×630 screenshot of the hero. No third-party JavaScript.

Name check: a web search for "Vector North" consulting returned firms with similar names (various "Vector Consulting" companies) but none called exactly Vector North. The page states in the top bar, the photo caption, the form and the footer that the studio is fictional.

## Accessibility

- All core content is in the DOM. Without JavaScript the four stage panels and all scenario texts are shown in full; the matrix has a `<noscript>` text summary.
- Every diagram has a text equivalent: visible caption for Fig. 1, `<title>` plus caption for each stage figure, the `aria-live` summary for the matrix (board and plot are `aria-hidden`).
- Tabs follow the WAI-ARIA pattern; accordion buttons use `aria-expanded`/`aria-controls`; matrix levels are native radio groups (arrow keys work); language and preset buttons use `aria-pressed`.
- Skip link, visible focus on light and dark surfaces, `lang` switches with the toggle, form errors announced via `role="alert"` with focus moved to the first invalid field, success state focused.
- `prefers-reduced-motion`: all CSS animations and transitions are off, the needle field renders one static frame, reveals are disabled. A "pause animation" button under Fig. 1 stops the hero loop for everyone else. The canvas loop also stops when the hero is offscreen or the tab is hidden.
- No WebGL is used, so no WebGL fallback is needed. If canvas 2D is unavailable the hero simply has no needle field.

## Verified (Playwright Chromium, local `python3 -m http.server`)

- Widths 360, 390, 768, 1024, 1440, 1920 plus 844×390 landscape touch: no horizontal overflow, no element outside the viewport, no console errors, no failed requests.
- At 390 and 1440: tab click and keyboard (ArrowRight, Home), accordion exclusivity, matrix presets, radio change by click and by keyboard, reset, empty-submit validation, successful mock submit (0 network requests on submit, success text "Rotta tracciata. Nulla è stato inviato."), "fill in again", EN toggle (no overflow in EN), mobile menu.
- Reduced motion: 0 running animations, canvas painted.
- Screenshots were reviewed by eye for hero (all six widths), full page (390, 768, 1440), matrix, success state, mobile menu and EN.

## Measured performance (lab, local server, not field data)

| Profile | FCP / LCP | CLS (load + full scroll + interactions) | Longest event duration |
|---|---|---|---|
| Desktop 1440×900, no throttling | 56 ms / 56 ms (LCP = h1) | 0 | 24 ms |
| Mobile 390×844, DPR 3, 4× CPU, 1.6 Mbps / 150 ms | 964 ms / 964 ms (LCP = lede paragraph) | 0 | 32 ms |

Local figures are optimistic for network time; they do show that LCP is text, that nothing shifts, and that interactions stay short. No Lighthouse run was made. The page was later loaded behind the production CSP during the Lab integration (see below).

## Known limitations and assumptions

- Tested in Chromium only. The hero's travelling dots use CSS `offset-path` on SVG circles and the plot animates the SVG `r` property through CSS; in a browser that lacks either, the dots stay hidden or the radius changes without easing. Not checked in Safari or Firefox.
- The service comparison relies on CSS subgrid for row alignment on desktop; without subgrid the three columns still render, rows just do not line up.
- Fonts use `font-display: swap` with preload for the two display faces; on a very slow first load a brief fallback-font flash is possible.
- The English copy is a full translation, including the `<title>` and the meta description; the Open Graph tags stay Italian.
- The concept marker is a thin bar in normal flow above the header (and repeated in the footer); it is not fixed, so it never covers controls.
- CSP: no additional directive is needed. Inline `style` attributes and one inline script (adds the `js` class) are used, both allowed by the current policy; the only `data:` URL is the select chevron.

## Lab integration

- Metadata: `canonical`, `og:url`, absolute `og:image` on `https://www.madebypaolo.it/lab/vector-north-consulting/img/og.jpg` (was on the non-www domain), `og:image:width/height` 1200×630, `twitter:image`, `robots` (`index, follow, max-image-preview:large`) and one `CreativeWork` JSON-LD block (no business type, address or hours).
- Language: uses the site-wide `localStorage` key `lang` (`it` | `en`), resolved as `?lang=` (wins and is saved) → `localStorage.lang` → browser language starts with `en` → `it`. The private key `vn-lang` is gone. The IT/EN toggle writes `lang` and removes a leftover `?lang=` from the address (other query parameters and the hash are kept) so the choice survives a reload.
- English `<title>` and meta description: `<title data-en>` and `data-en-content` on the description, applied in `setLang` (`js/vn.js`).
- Marker: same bar in normal flow. Links go to `/lab/`; the bar link has an `aria-label` ("Concept di Made by Paolo, design fittizio: torna al Lab" / "Concept by Made by Paolo, fictional design: back to the Lab", via `data-en-label`). From 381 px the bar also carries `Ne vuoi uno così? →` / `Want one like this? →`; hidden at 380 px and below, where it would wrap.
- CTA: footer "Concept" column, under the Made by Paolo credit: `Ti piace? Immaginalo per la tua attività →` / `Like it? Imagine this for your business →` to `/?concept=vector-north-consulting#contatti`.
- Production CSP: loaded from the dev server that sends the production policy (`script-src-attr 'none'` included) at 360×740, 390×844, 768×1024, 1024×768, 1440×900, 1920×1080 and 740×360 with a full scroll, plus an interaction pass at 1440 and 390 (tabs, presets, matrix levels, accordions, language toggle, empty and valid form submit): zero CSP violations, zero console or page errors, no failed requests. Nothing had to be changed for the CSP.

## Audit fixes, 28 December 2026

From `docs/lab/audit-2026-12-28.md`. Changed CSS and JS files are now referenced with `?v=2`, because the CDN lets browsers keep them for 4 hours.

- English matrix title: a no-break space keeps "Change it." together.
- Tap targets: language buttons 44×44, "Metti in pausa l'animazione" and the brand link 44 px high. On touch layouts (up to 900 px, or a coarse pointer) the two bar links are 44 px high and the bar has no padding of its own.
- Left as designed: markers that share a cell of the priority chart sit side by side (30 px apart, 9 px up and down, in `update()`). B and C have the same impact and ease in the sample; the gap between them measures 12 px at 768.
