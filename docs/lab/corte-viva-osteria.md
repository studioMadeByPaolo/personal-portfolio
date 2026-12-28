# Corte Viva — contemporary osteria concept

Fictional family-run osteria for the Creative Lab. Nothing on the page is a real business: name, people, hours,
prices, address ("Vicolo dei Gelsi 7, Bologna") and phone number ("051 555 0142") are invented. A web search for
"Corte Viva" osteria/ristorante returned no venue with that name (only similarly named "Osteria della Corte" places).

- **Route:** `/lab/corte-viva-osteria/` → `public/lab/corte-viva-osteria/index.html`
- **Stack:** static HTML + one CSS file + one ES module. No libraries, no build step, no WebGL.
- **Languages:** Italian in the DOM, English toggle (`data-en*` attributes; choice kept in `localStorage` under the site-wide key `lang`, see Lab integration).

## What it is

Tomato / butter / basil / espresso, set in Bricolage Grotesque (condensed, 800) with Newsreader for text and Caveat
for the handwritten notes. Arch-shaped photo frames (the "corte"), hard offset shadows and offset ink outlines give a
two-colour print feel without paper textures.

Signature interaction: the menu is a printed sheet with index tabs. Changing course turns the sheet like a page (3D
rotation around the spine), while the dish photos slide in on a horizontal rail. Dishes marked with a dot are linked to
the rail: hover, focus or tap one and its photo slides in; drag, arrows or the buttons move the rail and light up the
matching dish. "Lista completa" shows the whole menu as plain text and "Stampa" prints only the menu (print stylesheet).

Other pieces: live open/closed status computed from the hours table, today's date on the "Oggi in tavola" board,
a fork that flies into the hero, a rotating plate badge, a plate that turns with the scroll above the menu, illustrated
ingredients that enter on scroll, one pausable marquee carrying only the brand phrase, and a mock availability request.

## Files

```
index.html           all content, SVG sprite sheet for the illustrations
css/corte.css
js/app.js            i18n, hours/status, reveals, menu (tabs, page turn, rail), booking mock, mobile bar
fonts/*.woff2        3 variable fonts, latin subset
img/*-{420,800}.webp dish photos (4:5)   img/tavola-{760,1200}.webp hero
img/cucina|mani-{560,1000}.webp, img/sala-{760,1400}.webp
img/og-corte-viva.jpg (1200×630, screenshot of the hero), img/favicon.svg
```

`index.html` is the source of truth (the menu panels were first written out by a throwaway script, then kept as static HTML).

## Asset provenance and licences

No third-party scripts. Fonts are self-hosted from Google Fonts (latin subsets), all SIL Open Font License 1.1:
Bricolage Grotesque (variable opsz/wdth/wght), Newsreader (variable, roman only), Caveat (variable).

Photos are from Unsplash, found through its free-licence search (`license=free`), so all are under the Unsplash
Licence (free commercial use, no permission or attribution required). They were cropped, resized and converted to WebP;
`gnocchi` was also warmed slightly to match the set. The photo pages for `tavola` and `paccheri` were opened individually
and show "Free to use under the Unsplash License"; for the others the author and licence come from the search listing.

| File | Unsplash page | Author |
| --- | --- | --- |
| tavola (hero) | https://unsplash.com/photos/DRTqdLhJe9E | Andrew Amelianovich |
| paccheri | https://unsplash.com/photos/WXsMWzq2LMk | ornella falcone |
| polenta | https://unsplash.com/photos/kP_1qsaAwDs | ornella falcone |
| brasato | https://unsplash.com/photos/Q2tP44301To | ornella falcone |
| tortelli | https://unsplash.com/photos/GLgOYQlgea4 | ornella falcone |
| crocchette | https://unsplash.com/photos/pSPAobHcNw4 | ornella falcone |
| tiramisu | https://unsplash.com/photos/4hyLfxa06dQ | ornella falcone |
| tagliatelle | https://unsplash.com/photos/qfpVo7fMyII | Hailey Tong |
| gnocchi | https://unsplash.com/photos/OsYdnv2vVt0 | Priyanka Aggarwal |
| burrata | https://unsplash.com/photos/NNTV0JhNmis | Paras Kapoor |
| bruschetta | https://unsplash.com/photos/W7GSiXvsTY0 | Illia Bondar |
| tagliata | https://unsplash.com/photos/s-Z-h0fEiBM | José Ignacio Pompé |
| pannacotta | https://unsplash.com/photos/AuW5yjwnOUo | Lee Milo |
| latteinpiedi | https://unsplash.com/photos/gynfA2P1dis | Kamara Rahmat |
| cucina | https://unsplash.com/photos/cjzUO2rDXlU | Raphael Renter |
| mani | https://unsplash.com/photos/0AO26WNtGmU | Margaret Jaszowska |
| sala | https://unsplash.com/photos/FvgjdZ3hjkk | Gabriella Clare Marino |

Everything else (brand mark, fork, basil, tomato, chili, garlic, olive branch, plates, scribbles, icons, favicon) is
SVG written by hand in `index.html`; the hand-drawn wobble is an SVG displacement filter.

## Accessibility

- Semantic sections with headings, skip link, visible focus styles on every background. Buttons, tabs, time slots
  and form controls are 44 px or taller; the dotted dish names are inline text buttons with a 44 px tap area (`.dish-see::after`).
- Menu tabs follow the ARIA tabs pattern (arrow keys, Home/End); inactive panels are `inert`. All dishes, prices and
  allergens are text in the DOM; photos are an enhancement. Allergen codes are `<abbr>` with titles plus a legend; in English the codes are English too (Mi, Eg, Ce, Nu, Su).
- Without JavaScript the menu renders as one full list, reveals are skipped and all content is visible.
- `prefers-reduced-motion`: no page turn, marquee, spinning badge, fork entrance or reveals; rails scroll instantly.
- The marquee is decorative (`aria-hidden`), has a pause button, and its phrase also appears in the story text.
- Form: labels, inline errors, focus moves to the first invalid field, then to the success heading.
- Not done: no screen-reader pass with real assistive technology, no automated contrast audit (palette pairs were
  checked by calculation only: butter on tomato ≈ 4.7:1, butter on basil ≈ 7:1, espresso on butter > 10:1).

## Mock flows

- The availability form never submits: `preventDefault`, no network request (verified: 0 requests after submit). The
  success state says nothing was sent or stored. "Full" time slots are a deterministic fake.
- "Chiama" reveals a note that the number is made up instead of dialling it.

## Verified in headless Chromium (Playwright, local static server)

- Screenshots reviewed at 360, 390, 768, 1024, 1440 and 1920 px; no horizontal overflow and no console errors at any of them.
- Exercised: tab click and keyboard switching, page turn forward and back, hover/tap/drag/button rail linking, list mode,
  print media, IT/EN toggle, form errors, successful request, reset, closed-day message, call note, marquee pause,
  mobile reservation bar, reduced motion, JavaScript disabled.
- Not tested: Safari and Firefox, real touch devices. The production CSP was tested later, see Lab integration.

## Measured performance (local server, lab numbers, not field data)

| Profile | LCP | CLS | Worst interaction | Initial transfer |
| --- | --- | --- | --- | --- |
| Desktop 1440, no throttling | 76 ms | 0.000 | 24 ms | 827 KB / 21 requests |
| Mobile 390 @2x, 4× CPU, 9 Mbps / 170 ms | 756 ms | 0.000 | 56 ms | 758 KB / 11 requests |

The whole page after scrolling everything is about 0.9 MB (desktop) to 1.3 MB (mobile @2x). Fonts are 338 KB of that.
Localhost has no real latency, so production LCP will be higher than these figures.

## Known limitations

- `og:image`, `twitter:image`, canonical and `og:url` are absolute on `https://www.madebypaolo.it`; change them if the
  route or domain differs.
- Photos come from several photographers. The six-frame Falcone series anchors the menu; the others were picked to sit
  near it but it is not literally one shoot. The hero shows a shared-plates dinner, not specifically Italian dishes.
- Dish names are matched to the photos by eye; they are plausible, not verified descriptions of what was photographed.
- Without JavaScript the form has no handler and would reload the page with a query string.
- On stacked (mobile) layouts, tapping a dotted dish scrolls the page back up to the photo rail.

## Lab integration

- Metadata: canonical and `og:url` on `https://www.madebypaolo.it/lab/corte-viva-osteria/`; `og:image` moved from the non-www host to `https://www.madebypaolo.it/lab/corte-viva-osteria/img/og-corte-viva.jpg` (1200×630) with a matching `twitter:image`; `robots` is `index, follow, max-image-preview:large`; one JSON-LD `CreativeWork` block (part of "Made by Paolo — Lab"), deliberately no Restaurant/LocalBusiness type, address, phone or hours.
- Language: the private key `corteviva-lang` is gone. The inline `<head>` script resolves `?lang=it|en` → `localStorage.lang` → browser language starting with `en` → Italian and sets `<html lang>`; `app.js` starts from that. The IT/EN button writes `localStorage.lang` (shared with the home page and `/lab/`); a language given in the URL is saved too. In English the `<title>` and the meta description are now English (`data-en` on `<title>`, and `content` added to the translated attributes as `data-en-content`).
- Marker: the link in the dark strip at the top of the page and the footer credit both point to `/lab/`. The strip link has the accessible name "Concept di design fittizio di Made by Paolo: torna al Lab" / "Fictional design concept by Made by Paolo: back to the Lab" (`data-en-label`). The strip is in normal flow (not fixed), so it covers nothing; looked at on screenshots at 360 and 1440 px.
- CTA: the footer sentence "Vuoi un sito così per un locale vero? L’idea è quella." / "Want a site like this for a real restaurant? That’s the idea." is now a link (with an arrow) to `/?concept=corte-viva-osteria#contatti`, in body type under the credit.
- Production CSP: the page was loaded from the dev server, which sends the production policy (`script-src 'self' 'unsafe-inline'`, `script-src-attr 'none'`, `img-src 'self' data:` and so on), at the seven viewports of the overlap script, scrolling the whole page: zero CSP violations, zero console or page errors, zero failed requests, no horizontal scroll at any of them. The page has no inline event handlers and makes no external requests. (The mock flows were not re-run under the CSP in this pass; only load, scroll and the language toggle were.)

## Audit fixes, 28 December 2026

From `docs/lab/audit-2026-12-28.md`. Changed CSS and JS files are now referenced with `?v=2`, because the CDN lets browsers keep them for 4 hours.

- Story section: the caption of the large photograph starts to the right of the small overlapping photograph (`.s-a figcaption`, 33% left padding).
- Menu: the red "has a photo" dot is out of flow and sits in padding after the last word of the dish name, so it cannot wrap onto a line of its own.
- Allergen codes have English forms (`data-en` on each `<abbr>`).
- Tap targets: on touch layouts (up to 919 px, or a coarse pointer) the strip link is 44 px high and the strip has no padding of its own, so the strip is 44 px instead of 30 px. Brand link, footer credit and footer CTA are 44 px high. Dish names have a 44 px tap area.
- Checked and working: dish-name buttons, rail arrows, marquee pause, booking success state in both languages (no request on submit).
- Footer: a no-break space keeps the arrow of the CTA sentence on its line.
