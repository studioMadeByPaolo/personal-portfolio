# Serein — spa and wellness studio (Creative Lab concept 07)

Fictional concept. No real studio, no real booking, no data sent anywhere.

## Route

- URL: `/lab/serein-spa/`
- Entry: `public/lab/serein-spa/index.html`
- Files: `css/serein.css`, `js/serein.js` (view logic), `js/data.js` (treatments, filters, strings), `js/caustics.js` (WebGL water light), `fonts/`, `img/`
- Static HTML/CSS/JS, relative URLs only, no build step, no JavaScript libraries.

## What it is

Palette from the brief: mist `#DDE7E3`, sand `#E7D7C2`, sage `#81968A`, deep green `#253D35`, plus a paper white `#F5F3ED`. Spectral (light serif, weights 200/300) for display, Hanken Grotesk for labels and UI. Brand mark: a circle with a water line, echoing the round window of the hero room.

Sections: 01 arrival (hero + intro), 02 treatment explorer, 03 rituals and spaces (tea, sauna, pool, linen rooms), 04 people and services, 05 demo booking, footer. Italian first, with an IT/EN toggle (stored in `localStorage` under the site-wide key `lang`, see Lab integration).

### Signature interaction

1. **Water light in the hero.** The hero photo (a tiled pool room with a round window) sits under a small WebGL layer that draws slow caustics. The shader treats a noise height field as a water surface and computes light concentration as `1 / |det J|` of the refraction map, with a slight red/blue offset. It is blended with `mix-blend-mode: screen` and a mask that fades it upward. Three frosted "glass" panes (`backdrop-filter`) drift slowly over the photo and react a little to the pointer. The copy sits on a fully opaque mist panel next to it, never on the moving image.
2. **Treatment explorer.** Eight invented treatments in structured data. Filters by time available and by preference; the list is a native radio group (arrow keys work), rows that do not match are dimmed and disabled, not removed. Selecting a row crossfades the photo while the text column keeps its place. Each duration has its price next to it. "Book this treatment" carries treatment and duration into the booking flow.
3. **Booking mock.** Three steps (what, when, you) with a live summary. Day chips are generated from today's date (Mondays skipped as "closed"), time-of-day preference filters sample slots, some slots are marked taken by a hash of the date. The success state states that nothing was sent or saved.

## Asset provenance

### Photographs

All from Unsplash, free section (`license=free` filter; each page checked to show "Unsplash License", none are Unsplash+). The Unsplash License allows free commercial use without permission or attribution. Each file was downloaded, cropped, resized, lightly graded (reduced saturation plus a green-shadow/sand-highlight wash for coherence) and converted to WebP locally.

| File | Use | Source | Author |
|---|---|---|---|
| `vasca-1400.webp`, `vasca-800.webp`, `og.jpg` | Hero, "La vasca" | https://unsplash.com/photos/modern-bathroom-with-a-small-pool-and-round-window-O_E78mH4J5A | Ela De Pure |
| `a-tenda.webp` | Arrival, arch | https://unsplash.com/photos/sunlight-streams-through-sheer-curtains-and-blinds-k1-bP44Ds28 | realfish |
| `a-eucalipto.webp` | Arrival, small | https://unsplash.com/photos/green-plant-in-close-up-photography-Hzz7AEyLhZk | Diana Polekhina |
| `t-massaggio.webp` | Massaggio Serein | https://unsplash.com/photos/massage-on-leg-with-white-towel-yBLLzNcA6GU | Mat Kilkeary |
| `t-profondo.webp` | Tessuto profondo | https://unsplash.com/photos/hands-massaging-a-persons-forearm-with-gentle-pressure-YBfzGCJjLuI | Stephen Olmo |
| `t-sale.webp` | Rituale del sale | https://unsplash.com/photos/two-hands-gently-holding-each-other-Z08MudCULdo | ika ika |
| `t-vapore.webp` | Viso al vapore | https://unsplash.com/photos/a-woman-laying-down-in-a-bathtub-with-steam-coming-out-of-it-q3iVNEKJIyo | Dominique Rivas |
| `t-lino.webp` | Viso di lino | https://unsplash.com/photos/person-with-white-textile-on-head-jgLvmlyXelc | engin akyurt |
| `t-acqua.webp` | Percorso d'acqua | https://unsplash.com/photos/light-reflected-on-water-at-daytime-2mKYEVGA4jE | Marissa Rodriguez |
| `t-sauna.webp` | Sauna e infuso, sauna room | https://unsplash.com/photos/a-wooden-room-with-a-bench-and-a-light-DeYbNYGucjk | JosephAli Music |
| `t-lenta.webp` | Mezza giornata lenta, tea room | https://unsplash.com/photos/white-ceramic-mug-on-white-table-tU0FJB1UQR4 | Yi Wei |
| `s-lino.webp` | Linen rooms, arch | https://unsplash.com/photos/a-bedroom-with-a-bed-mirror-and-plant-0q6QzzopVIs | volant |
| `s-lettino.webp` | Linen rooms, detail | https://unsplash.com/photos/brown-and-green-plant-on-brown-wooden-table-lPZZXH9sjZU | Thanos Pal |
| `p-mani.webp` | People | https://unsplash.com/photos/multiple-hands-of-different-sizes-layered-together-TwWlariJ-Dw | ika ika |
| `b-vetro.webp` | Booking background | https://unsplash.com/photos/clear-glass-surface-with-moist-y52E7vih-go | Siora Photography |

Note on the hero image: it reads as a CGI/rendered interior rather than a camera photograph. It is published on Unsplash under the Unsplash License like the others; it was chosen because its sand tiles, mist-grey tiles and round window match the palette exactly. Two tiny soap dispensers are visible on the ledge; no brand is legible.

### Made for this concept

- `caustica.webp`: one frame of the caustics shader, rendered through `createCaustics().still()` in headless Chromium. Used as the static water light on phones, touch devices, reduced motion and when WebGL is unavailable.
- `favicon.svg` and the inline brand mark: hand-written SVG.
- `og.jpg`: browser screenshot of the hero at 1200x630.

### Fonts (self-hosted, latin subsets from Google Fonts)

- Spectral 200, 300, 300 italic, 400 — SIL Open Font License 1.1 (Production Type).
- Hanken Grotesk variable 300–600 — SIL Open Font License 1.1 (Hanken Design Co.).

### Libraries

None vendored. The WebGL layer is about 130 lines of own code.

## Accessibility

- Semantic landmarks, one `h1`, ordered headings, skip link, visible `:focus-visible` everywhere.
- Explorer: native radios and checkboxes inside fieldsets with legends; result count in a polite live region; filtered-out rows are `disabled` so arrow keys skip them; empty state with a reset button.
- Booking: native `select`, radios, inputs with labels; step change moves focus to the step legend and announces "Passo n di 3"; errors use `role="alert"` and `aria-invalid`; success panel receives focus.
- Motion: a "Ferma l'acqua" button in the hero stops the shader, the image breathing and the pane drift. With `prefers-reduced-motion` the page starts in that stopped state with the static caustic still (the button lets the visitor opt in).
- No text inside canvas. Text is always on opaque backgrounds; secondary text `#4D6258` on mist is about 5.6:1.
- Touch targets are 44px or more. The concept marker is drawn 28–32px high and has a 44px tap area through `::after`.
- Without JavaScript: hero, intro, spaces, people and services render normally; the explorer is replaced by a static price list and the booking by a short notice (both in `<noscript>`).

## Performance (measured locally, headless Chromium, `python3 -m http.server`, no compression)

| Run | LCP | CLS | Slowest interaction seen | Transfer at load |
|---|---|---|---|---|
| Desktop 1440x900, unthrottled | 76–112 ms | 0.0003 | 40–48 ms | about 541 KB, 15 requests |
| Mobile 390x844, DPR 2, 4x CPU slowdown, 1.6 Mbps / 150 ms | about 1.17 s | 0.0003 | 48 ms in two runs, 232 ms in one run | about 404 KB, 14 requests |

- "Slowest interaction" is the longest Event Timing entry while clicking treatments and filters; it is a lab proxy, not field INP. One of three throttled runs exceeded 200 ms.
- CLS was measured while scrolling the whole page and using the explorer.
- Whole folder: about 1.0 MB. Hero image is preloaded (`800w` on phones, about 60 KB; `1400w` on desktop, about 169 KB). Secondary images are `loading="lazy"`; the explorer's other seven photos load when the section approaches the viewport.
- The shader starts after `load` in an idle callback, renders at 0.6x of a DPR capped at 1.5, at 30 fps, and stops when the hero is off screen or the tab is hidden. It never runs under 900px, on coarse pointers or on devices reporting 2 cores / 2 GB or less; those get the still with a slow CSS drift.
- No Lighthouse run was made.

## Verified in the browser

Playwright Chromium, screenshots inspected at 360, 390, 768, 1024, 1440 and 1920 wide, plus 844x390 and 740x360 landscape. Automated checks, all passing on the last run:

- no horizontal overflow at the six widths, in the base state, booking steps 2 and 3, and in English;
- 20 interaction assertions: caustics live on desktop, pause button, filters and count, empty state and reset, arrow-key selection, "book this" prefill, step validation errors, success state, zero network requests on submit, EN toggle, restart;
- no console errors or failed requests;
- the same assertions and screenshots under a local server sending the production CSP header (copied from `server.js`): no violations. The real `server.js` was not used because it needs a database to start;
- WebGL disabled (`--disable-3d-apis`): static still shown, explorer works, no errors;
- `prefers-reduced-motion`: starts paused with the still;
- JavaScript disabled: static price list and notice shown.

Not tested: Safari, Firefox, real phones, screen readers.

## Known limitations and assumptions

- "Serein" is the brief's placeholder name. I did not research whether real businesses use it; the page states in the title, description, booking success state and footer that it is a fictional concept.
- The hero source image is 2400px square; on screens wider than about 2500 CSS px the hero column would upscale the 1400px file.
- Under 900px, and in windows up to 520px high, the concept marker is not fixed: it sits at the top of the page over the hero photo and scrolls away. Further down, the way back to the Lab on those screens is the footer link.
- Frosted panes rely on `backdrop-filter`; where unsupported they fall back to a translucent white gradient.
- Day chips start from the visitor's current date, so "today" can show slots that are already past: they are labelled as samples.
- Booking steps do not create history entries; section anchors work with back/forward as normal.
- No CSP change is needed.

## Lab integration

- Metadata: canonical and `og:url` on `https://www.madebypaolo.it/lab/serein-spa/`; `og:image` is now absolute (same host, `img/og.jpg`, 1200×630) with a matching `twitter:image`; `robots` is `index, follow, max-image-preview:large`; one JSON-LD `CreativeWork` block (part of "Made by Paolo — Lab"), deliberately no DaySpa/LocalBusiness type, address, phone or hours.
- Language: the private key `serein-lang` is gone. Initial language is `?lang=it|en` (saved) → `localStorage.lang` → browser language starting with `en` → Italian. The IT/EN buttons write `localStorage.lang`, the key shared with the home page and `/lab/`. `<html lang>` follows. In English the `<title>` and the meta description are English too (`data-en` on `<title>`; `content` was added to the attributes the existing i18n loop translates, so the meta tag uses `data-en-content`).
- Marker: links to `/lab/`; accessible name "Concept di design fittizio di Made by Paolo: torna al Lab" / "Fictional design concept by Made by Paolo: back to the Lab" (`data-en-aria-label`). The fixed pill covered the primary hero button at 360×740 and 740×360 and the secondary hero link at 390×844. Under 900px it is now `position:absolute` at the top of the page, over the hero photo (top left in portrait, top right in short landscape, clear of "Ferma l'acqua"), so it never floats over controls; the same applies to wide but very short windows (up to 520px high). From 900px up it is the fixed bottom-left pill as before. The `in-booking` observer and its CSS rule, which hid the fixed pill over the booking form on small screens, were removed because the pill is no longer fixed there.
- Footer: "Torna al Creative Lab" points to `/lab/`; new link under it, "Ti piace? Immaginalo per la tua attività →" / "Like it? Imagine this for your business →", to `/?concept=serein-spa#contatti`.
- Checked with Playwright under the dev server's production CSP: language resolution (it-IT, en-US, `?lang=`, toggle, reload), English title/description, link targets, screenshots of marker and footer at 360 and 1440 px in both languages, and the overlap script at 360×740, 390×844, 768×1024, 1024×768, 1440×900, 1920×1080 and 740×360.

## Audit fixes, 28 December 2026

From `docs/lab/audit-2026-12-28.md`. Changed CSS and JS files are now referenced with `?v=2`, because the CDN lets browsers keep them for 4 hours.

- People list: the four rows share one set of columns (`subgrid` on `.team li`), so the row with the longest schedule no longer starts its description further left. Browsers without `subgrid` keep the old per-row grid.
- Concept marker, from 900 px up (where it is fixed): a block at the end of `serein.js` adds `.is-away` while the pill is within 8 px of a visible control or 4 px of a visible line of text, on scroll, resize, click, change, key-up and language change. Under 900 px the marker is not fixed and the block does nothing.
- Tap targets: language buttons 44×44; marker tap area 44 px.
