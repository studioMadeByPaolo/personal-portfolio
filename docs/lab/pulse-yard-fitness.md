# Pulse Yard — boutique fitness / personal training concept

Fictional small-group training studio for the Creative Lab. Nothing on the page is a real business: name, coaches,
prices, timetable, availability and address ("Via del Cortile 8, Milano") are invented. A web search for
"Pulse Yard" gym/fitness studio returned no business with that exact name; similarly named ones exist
(The Yard Gym, Pulse Fitness, Pulse Studio), so the name stays a placeholder and should not be used commercially as is.

- **Route:** `/lab/pulse-yard-fitness/` → `public/lab/pulse-yard-fitness/index.html`
- **Stack:** static HTML + one CSS file + three ES modules. No libraries, no build step, no WebGL, no network calls.
- **Languages:** Italian in the DOM, English toggle (dictionary in `js/i18n.js`; choice kept in `localStorage` under the site-wide key `lang`, see Lab integration).

## What it is

Near-black `#141414`, acid lime `#C4F64B`, steel `#A8ABB0`, off-white `#F4F4EF`. Sofia Sans Extra Condensed
(900 italic, uppercase) for display, Sofia Sans for text, JetBrains Mono for times and labels. All photography is
graded to black and white so it reads as one shoot; lime is the only colour. Shapes are skewed 10° (buttons, chips,
diagonal photo crops) instead of rounded cards.

Hero: split composition, "Ai vostri posti. / Pronti. / Via." set against a sprinter in the start position, cut by a
lime diagonal. Primary CTA goes to the trial form, secondary to the timetable.

Signature interaction: the weekly timetable (39 classes) filters by discipline, level and day.
- ≥1200 px: six-lane week grid; choosing a day turns it into a wide card layout for that day.
- <1200 px: a condensed list grouped by day (two columns from 900 px); phones open on a single day (today, or Monday on Sundays).
- Cards re-flow with a FLIP animation only when a filter changes. Filters are mirrored in the URL
  (`?disciplina=&livello=&giorno=`), a live region announces the count, and an empty combination shows a reset state.
- A class opens a detail drawer (`<dialog>`: side panel on desktop, bottom sheet on phones) with time, length, level,
  coach, area, what to bring and demo availability. It pushes `#classe-<id>` so Back closes it and the link is shareable.
  "Prova questa classe" pre-selects that class in the trial form.

Track motif (decorative, `aria-hidden`): a lap counter in the header whose oval fills with page progress, and two
lane bands between sections where a lime lane and a runner dot draw with scroll. No scroll hijacking.

Trial booking mock: local validation (name, email, class), then a race-bib success state that says no booking was
sent or saved. The submit handler only calls `preventDefault()`; nothing is stored.

## Files

```
index.html            all content; the timetable and <select> options are static markup between
                      <!--BOARD:START/END--> and <!--OPTIONS:START/END--> (generated once from js/data.js)
css/pulse.css
js/data.js            fictional timetable data + pure render functions (no DOM access)
js/i18n.js            English strings
js/app.js             language, menu, programme stage, filters + FLIP, drawer + history, form mock, scroll motif, reveals
fonts/*.woff2         4 files, latin subset
img/hero-{640,1000,1400}.webp, img/<program>-{560,1000}.webp, img/c1..c4-{420,760}.webp
img/og-pulse-yard.jpg (1200×630, screenshot of the hero), img/favicon.svg
```

If the timetable data changes, the static markup in `index.html` must be regenerated (import `renderBoard('it')` and
`renderOptions('it')` from `js/data.js` and paste between the markers); with JavaScript on, the page re-renders from

## Asset provenance and licences

Fonts, downloaded from Google Fonts and self-hosted, all SIL Open Font License 1.1:
Sofia Sans Extra Condensed (roman + italic, variable), Sofia Sans (variable), JetBrains Mono (variable).

Photos, all from Unsplash under the Unsplash License (free commercial use, no permission needed). Each was cropped,
converted to greyscale with a contrast curve and exported to WebP with ImageMagick.

| File | Author | Source |
| --- | --- | --- |
| hero | Gabriel Meinert | https://unsplash.com/photos/a-man-kneeling-down-on-a-basketball-court-j-dz6O-vveI |
| forza | Corey Young | https://unsplash.com/photos/woman-in-white-tank-top-and-black-shorts-holding-bar-Po4VrJmK9h8 |
| motore | Scott Webb | https://unsplash.com/photos/woman-holding-brown-ropes-U5kQvbQWoG0 |
| boxe | Maxim Kostenko | https://unsplash.com/photos/a-man-is-doing-a-handstand-in-a-gym-xH_TvMt3dSU |
| mobilita | Michael Starkie | https://unsplash.com/photos/a-woman-is-doing-a-yoga-pose-on-a-mat-MnrYmqIL1FE |
| corsa | Piergiovanni Di Blasi | https://unsplash.com/photos/person-running-on-stadium-track-XstZXgRkbA8 |
| personal | Jan Gunnar Nygård | https://unsplash.com/photos/a-man-is-holding-a-kettle-in-the-air-10FlDY7YBWo |
| c1 (Luca) | Ludovic Migneault | https://unsplash.com/photos/man-in-black-and-white-striped-long-sleeve-shirt-zxNa4VGL9zM |
| c2 (Irene) | Sven Mieke | https://unsplash.com/photos/woman-lifting-barbell-jO6vBWX9h9Y |
| c3 (Dario) | Shane Monarc | https://unsplash.com/photos/boxer-silhouette-in-dark-lighting-CyPPiNAfeXY |
| c4 (Marta) | Sven Mieke | https://unsplash.com/photos/woman-holding-dumbbell-RXD5QFweBvA |

The coach photos were chosen so that no face is identifiable (backs, silhouettes, a chin-down crop), since the people
shown are presented under invented names. The c2 crop removes a branded weight plate. Brand mark, icons, lane bands
and the bib are SVG/CSS written for this concept.

## Accessibility

- Skip link, one `h1`, section `h2`s, day `h3`s; landmarks for header, nav, main, footer.
- Filters are buttons with `aria-pressed` in labelled groups; class cards are buttons; the drawer is a modal
  `<dialog>` (focus trapped by the browser, Esc closes, focus returns to the card that opened it).
- Form: visible labels, inline errors linked with `aria-describedby`, `aria-invalid`, focus moves to the first
  invalid field and then to the success panel.
- Visible focus ring everywhere (lime on dark, black on lime). Interactive targets are at least 44 px, except the
  inline "Made by Paolo" text links.
- `prefers-reduced-motion`: no entrance, reveal or FLIP animation, lane bands drawn statically, smooth scroll off.
- Without JavaScript the content, timetable and form markup are all present (filters, drawer and validation need JS).

## Checks run (Chromium via Playwright, 27 Dec 2026)

Served both with `python3 -m http.server` and with a local server sending the production CSP (minus
`upgrade-insecure-requests`): no console errors, no CSP violations, no external requests.

- Widths 360, 390, 768, 1024, 1440, 1920 (plus 844×390 landscape): no horizontal overflow in Italian or English, in
  week and single-day views; hero and each section reviewed in screenshots.
- Filters (single and combined, empty state, reset, URL sync, deep link with query + hash), drawer (mouse, keyboard,
  Esc, Back/Forward), "try this class" hand-off, form errors and success, language switch, mobile menu, programme
  hover stage, reduced motion, JavaScript disabled.
- Performance, lab only, one run each: phone profile (390 px, 4× CPU slowdown, ~1.6 Mbps, 150 ms latency)
  LCP 1.43 s, CLS 0, slowest measured interaction 56 ms; desktop on localhost LCP 0.07 s, CLS 0, 32 ms.
  LCP element is the hero image (`hero-1000.webp`, 41 kB; 20 kB at 640 w). Whole page after scrolling everything:
  about 560 kB on the phone profile, 360 kB on desktop. No Lighthouse run and no field data.

## Known limitations

- Tested in Chromium only; Safari and Firefox were not run. The drawer animation and `text-wrap: balance` degrade
  quietly where unsupported.
- No screen-reader pass was done; the semantics above are by construction.
- On a phone held in landscape the hero is serviceable but less composed than in portrait.
- The English toggle translates the interface and class data; the invented class names used as coach tags are
  translated too, but proper names and the address stay Italian.
- CSP: nothing beyond the existing policy is needed.

## Lab integration

- Metadata: `canonical`, `og:url`, absolute `og:image` on `https://www.madebypaolo.it/lab/pulse-yard-fitness/img/og-pulse-yard.jpg`, `twitter:image`, `robots` (`index, follow, max-image-preview:large`) and one `CreativeWork` JSON-LD block (no business type, address or hours).
- Language: uses the site-wide `localStorage` key `lang` (`it` | `en`), resolved as `?lang=` (wins and is saved) → `localStorage.lang` → browser language starts with `en` → `it`. The private key `pulseyard-lang` is gone; the inline `<head>` script pre-sets `<html lang>` with the same order. The IT/EN toggle writes `lang` and removes a leftover `?lang=` from the address (other query parameters and the hash are kept) so the choice survives a reload.
  `?lang=` lives next to the filter parameters (`?disciplina=&livello=&giorno=`) and the `#classe-<id>` hash; checked together (deep link, filter change, drawer open/Esc/Back).
- Marker: the top strip is unchanged in position (normal flow, not fixed). Lab links are `/lab/`; the inline "Made by Paolo" link has `aria-label` "Made by Paolo: torna al Lab" / "back to the Lab". From 861 px the strip also shows `Ne vuoi uno così? →` / `Want one like this? →` before "← Creative Lab"; below that the strip keeps only the text and the Lab link.
- CTA: footer, under the fictional-concept statement: `Ti piace? Immaginalo per la tua attività →` / `Like it? Imagine this for your business →` to `/?concept=pulse-yard-fitness#contatti`.
- Checked with Playwright under the dev server's production CSP at 360×740, 390×844, 768×1024, 1024×768, 1440×900, 1920×1080 and 740×360.
