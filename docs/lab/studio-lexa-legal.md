# Studio Lexa — independent law practice (concept)

Fictional concept for the Creative Lab. Studio Lexa does not exist; address, phone, email, hours and the €90 sample fee are invented and labelled as such on the page.

## Route and files

- Route: `/lab/studio-lexa-legal/` → `public/lab/studio-lexa-legal/index.html`
- `css/lexa.css`, `js/lexa.js` (hand-written, no dependencies, no build step)
- `fonts/` (5 woff2 files), `img/` (11 WebP renditions + `og.jpg`)
- Folder weight: about 1.0 MB. All URLs are relative except the two `/lab` back-links and the contact CTA links and the absolute head URLs on `https://www.madebypaolo.it` (canonical, `og:url`, `og:image`, `twitter:image`).

## Art direction

- Palette from the brief: navy `#172B3B`, limestone `#F3F0E8`, bronze `#A07850`, charcoal `#292C2E`. Two derived bronzes are used for text contrast: `#7A5732` on limestone, `#CDA982` on navy.
- Type: Newsreader (display serif, roman + italic), Instrument Sans (text), IBM Plex Mono (labels, numbering).
- Motif: the page is set like a numbered file (§ 01–05, figure captions, margin note, hairline rules). No scales, columns or gavels.
- Signature interactions:
  1. Practice-area navigator: six sample areas; index on the left and a navy detail panel on the right on desktop, an accordion on mobile. Each area has plain-language examples, "how we start", "what to bring" and a CTA that preselects the topic in the form. Deep links `#materia-lavoro`, `-famiglia`, `-casa`, `-impresa`, `-digitale`, `-privacy`.
  2. "Giuridichese, tradotto": a sample formal notice switches phrase by phrase between legalese and plain Italian, with a live word count.
  3. FAQ accordion and a three-step inquiry form with progressive disclosure, local validation and a success state saying nothing was sent.
- Italian by default, English toggle (IT/EN in the header, in the drawer below 480 px). The choice is stored in `localStorage` under the site-wide key `lang`; `?lang=it|en` also works (see Lab integration).

## Libraries

None. No third-party JS or CSS.

## Fonts (self-hosted, latin subset, downloaded from Google Fonts)

| Family | Licence |
|---|---|
| Newsreader (variable, roman + italic) — Production Type | SIL Open Font License 1.1 |
| Instrument Sans (variable) — Rodrigo Fuenzalida, Jordan Egstad | SIL Open Font License 1.1 |
| IBM Plex Mono 400/500 — IBM | SIL Open Font License 1.1 |

## Photography

All from Unsplash under the Unsplash License (free for commercial use, no permission required). Each photo page was opened and showed "Free to use under the Unsplash License"; none is Unsplash+. Files were downloaded from the Unsplash CDN at 2400 px, resized and converted to WebP locally. No people's faces, brands or venue names are visible.

| File | Use | Source | Author |
|---|---|---|---|
| `img/hero-*.webp` | Hero, share image | https://unsplash.com/photos/hQEvJZ2FWVM | Annie Spratt |
| `img/scala-*.webp` | Studio, fig. 02 | https://unsplash.com/photos/0B7ijYKaKcE | Alesia Kazantceva |
| `img/nicchia-*.webp` | Studio, fig. 03 | https://unsplash.com/photos/GFeCGJ4R2E8 | Pawel Czerwinski |
| `img/sala-*.webp` | First meeting, fig. 04 | https://unsplash.com/photos/OCf42vBEMzY | Andrew Bright |
| `img/appunti-*.webp` | FAQ | https://unsplash.com/photos/TKk29MxSjAA | Khoiru Abdan |

The brand mark, icons, favicon (inline SVG data URI) and `og.jpg` (rendered from HTML with the same fonts and hero photo) are made in code.

## Accessibility

- Semantic landmarks and one `h1`; skip link; visible focus rings on every control.
- Navigator and FAQ are buttons with `aria-expanded` / `aria-controls`; arrow keys, Home and End move between practice areas. Closed FAQ answers are `visibility: hidden`.
- Form: real labels, fieldsets with legends, inline errors linked with `aria-describedby`, `aria-invalid`, focus moved to the first invalid field and then to the success panel. Hints use `aria-live`.
- Mobile menu sets `inert` on the content behind it, closes on Escape and returns focus.
- `prefers-reduced-motion`: reveals, line animations and the timeline progress are disabled and everything is shown immediately.
- Without JavaScript all content is visible: every practice panel and FAQ answer open, all form steps shown, the plain-Italian letter in a `noscript` block. The form cannot submit anywhere.
- Text colours were chosen for AA contrast against the palette; this was not audited with an automated tool.

## Performance (measured locally, Playwright Chromium, python `http.server`, cache disabled)

| Run | LCP | CLS | Longest interaction event |
|---|---|---|---|
| Desktop 1440×900, no throttling | 108 ms | 0.000 | 24 ms |
| Mobile 390×800, 1.6 Mbps / 150 ms latency, 4× CPU slowdown | 1600 ms | 0.025 | 24 ms |

12 requests, about 480–540 KB transferred for a full scroll. LCP element is the hero image in both runs. These are lab numbers on a local server, not field data, and the "interaction" figure is the longest Event Timing entry from three scripted clicks, not a real INP.

## Verified in the browser

- Screenshots reviewed at 360, 390, 768, 1024, 1440 and 1920 px; `scrollWidth` equals the viewport at all six; no console errors or failed requests.
- Exercised: navigator click, keyboard and deep link; mobile accordion open/close; translator switch; FAQ toggle; CTA preselecting the form topic; step-by-step disclosure; invalid phone; empty submit; successful mock submit; reset; language toggle (including while the success panel is shown); mobile drawer.
- Reduced motion and JavaScript-disabled runs.
- Not tested: Safari/WebKit, Firefox, real devices, screen readers.

## Known limitations and assumptions

- "Studio Lexa" is the name given in the brief. A web search found no law firm with that exact name, but similar names exist in Italy (e.g. Lexia, Lexalia). The concept is set in Turin with an invented street to keep distance; worth a second look before publishing.
- The English toggle swaps text in place from `data-en` attributes, including the `<title>` and the meta description (`data-en-content`); the Open Graph tags stay Italian.
- No CSP exceptions needed: no inline event handlers, no external requests, no `blob:` or workers. There is one small inline script in `<head>` (adds the `js` class) and one inline `style` attribute pattern for stagger delays, both allowed by the current policy.
- No `noindex` meta, as instructed.

## Lab integration

- Metadata: `canonical`, `og:url`, absolute `og:image` on `https://www.madebypaolo.it/lab/studio-lexa-legal/img/og.jpg` (was on the non-www domain), `twitter:image`, `robots` (`index, follow, max-image-preview:large`) and one `CreativeWork` JSON-LD block (no business type, address or hours).
- Language: uses the site-wide `localStorage` key `lang` (`it` | `en`), resolved as `?lang=` (wins and is saved) → `localStorage.lang` → browser language starts with `en` → `it`. The private key `lexa-lang` is gone. The IT/EN toggle writes `lang` and removes a leftover `?lang=` from the address (other query parameters and the hash are kept) so the choice survives a reload.
- English `<title>` and meta description: `<title data-en>` and `data-en-content` on the description (`content` added to the attribute list in `js/lexa.js`).
- Marker: same strip in normal flow. Links go to `/lab/`; the strip link has an `aria-label` ("Concept di Made by Paolo, design fittizio: torna al Lab" / "Concept by Made by Paolo, fictional design: back to the Lab"). From 720 px the strip also carries `Ne vuoi uno così? →` / `Want one like this? →`; hidden below, where the strip has no room.
- CTA: footer legal row, next to "Concept di Made by Paolo": `Ti piace? Immaginalo per la tua attività →` / `Like it? Imagine this for your business →` to `/?concept=studio-lexa-legal#contatti`.
- Checked with Playwright under the dev server's production CSP at 360×740, 390×844, 768×1024, 1024×768, 1440×900, 1920×1080 and 740×360.

## Audit fixes, 28 December 2026

From `docs/lab/audit-2026-12-28.md`. Changed CSS and JS files are now referenced with `?v=2`, because the CDN lets browsers keep them for 4 hours.

- Top strip under 480 px: the sentence is "Studio di fantasia" / "Fictional practice" (`.sm`), in place of the long one cut by an ellipsis.
- Tap targets: header "Colloquio" button 44 px high; on touch layouts (up to 900 px, or a coarse pointer) the strip links are 44 px high.
- "Fig. 04" was reported as a black rectangle after a jump to the FAQ. It loads and reveals within about a second after an instant jump at 1440, 1024, 768 and 390. The lower third of that photograph is close to black, which is what a partial view of it shows. Nothing was changed.
- Hero from 720 px up: the two hero links wrap before they reach the margin-note card, which covers 38% of its width of the copy column. In English at 1024 "Browse the practice areas" ran under the card. The "Fig. 01" caption has an English string.
