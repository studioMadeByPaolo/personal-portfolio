# Casa Bruma — boutique alpine hotel (Creative Lab concept 03)

Fictional concept. No real hotel, no real booking, no data sent anywhere.

## Route

- URL: `/lab/casa-bruma-boutique-hotel/`
- Entry: `public/lab/casa-bruma-boutique-hotel/index.html`
- Files: `css/bruma.css`, `js/bruma.js` (one vanilla ES module), `fonts/`, `img/`
- Static HTML/CSS/JS, relative URLs only, no build step, no libraries.

## What it is

Palette: pine `#26372E`, fog `#E6E7DF`, oak `#BA946D`, ink `#232925`. Newsreader (serif) for display and body copy, Instrument Sans for labels and UI.

Sections: 01 arrival + availability check, manifesto, 02 three rooms (Larice, Betulla, Pietra), 03 a day in six moments (7:30 to 22:00, background shifts from fog to night), 04 surroundings with a generated contour map and three invented routes, 05 stay details + demo booking request, footer.

### Signature interaction

The hero is a 280vh section with a sticky 100svh stage.

1. At rest: a two-pane window aperture on the right, showing a misty fir slope. Layers inside the pane: morning photo, evening photo, two drifting fog layers, and the foreground firs (the same photo behind an alpha mask) so fog passes behind the near trees. Pointer movement adds a small parallax. A Mattino/Sera toggle crossfades the landscape.
2. On scroll: the copy fades, the aperture opens to full screen, and the real interior photograph fades in around the landscape. The glass of that photo is cut out with an alpha mask, so the live landscape stays visible through the actual window frame.
3. One continuous zoom-out (log-interpolated scale, about 2x) carries the view from "outside" to "standing in the room", while the landscape crossfades from morning mist to dusk. It ends on "17:40 — Poi, si rientra."

Rooms: tabs (arrow keys, Home/End), three hotspots per photo, and a morning/evening switch that crossfades two image sets and flips the section to a dark theme.

## Asset provenance

### Photographs

All from Pexels, under the Pexels licence (free for commercial use, no permission or attribution required, modification allowed). Each was downloaded, cropped, resized and converted to WebP locally. Author names are as shown in the Pexels listing; the ones in lower case with hyphens are profile slugs, because the listing did not show a display name.

| Use | Source | Author |
|---|---|---|
| Hero, morning | https://www.pexels.com/photo/green-pine-trees-on-mountain-area-10762369/ | lureofadventure |
| Hero, evening | https://www.pexels.com/photo/aerial-view-of-mountains-during-sunset-13766374/ | Kelly |
| Hero interior | https://www.pexels.com/photo/a-room-with-view-of-mountains-2346091/ | pripicart |
| Room Larice | https://www.pexels.com/photo/breakfast-on-bed-in-cabin-in-valley-in-mountains-17217061/ | matteo-milan |
| Room Betulla | https://www.pexels.com/photo/a-wooden-themed-bedroom-with-folded-white-robes-on-bed-9582421/ | Andrea Davis |
| Room Pietra | https://www.pexels.com/photo/contemporary-house-interior-design-8112712/ | Rachel Claire |
| Day: breakfast | https://www.pexels.com/photo/meal-and-cafe-latte-5865690/ | Rachel Claire |
| Day: trail | https://www.pexels.com/photo/man-with-a-backpack-standing-on-a-trail-in-a-forest-17048927/ | ekam-juneja |
| Day: sauna | https://www.pexels.com/photo/a-sauna-interior-25084818/ | fotografiagmazg |
| Day: stove | https://www.pexels.com/photo/wood-burning-stove-on-corner-side-of-a-house-8096682/ | Taryn Elliott |
| Day: dinner | https://www.pexels.com/photo/vegetable-dish-on-wooden-board-6232533/ | Anastasia Shuraeva |
| Day: bath | https://www.pexels.com/photo/bathtub-in-room-with-plants-9695833/ | 19x14 |
| Surroundings: lake | https://www.pexels.com/photo/a-lake-surrounded-by-rocks-and-trees-in-the-mountains-27413503/ | solomonikvik |
| Surroundings: ridge | https://www.pexels.com/photo/gray-rocks-near-lake-under-gloomy-sky-13592475/ | mateusz-feliksik |
| Stay: window | https://www.pexels.com/photo/cozy-cabin-retreat-with-forest-view-34563818/ | not named in the listing |

The breakfast photo was cropped to remove a branded sauce bottle at the top-right edge.

### Derived and generated assets (made for this concept)

- `stanza-*-sera-*.webp`: evening versions of the three room photos, produced offline from the day photos with a numpy script (dusk grade, darkened windows, warm lamp glows). They are graded derivatives, not separate photo shoots.
- `hero-mattino-maschera.webp`, `interno-maschera.webp`: alpha masks (foreground firs; window glass) computed from the photos.
- `nebbia.webp`: tileable procedural noise for the fog layers.
- `mappa.svg` and the inline route paths / elevation profiles: generated with a node script (domain-warped ridged noise, marching squares). Place names, heights, distances and times are invented.
- `og.jpg`: browser screenshot of the hero at 1200x630.

### Fonts

- Newsreader (roman + italic, variable) and Instrument Sans (variable), latin subsets, self-hosted as WOFF2 in `fonts/`. Both SIL Open Font License 1.1; notice in `fonts/LICENSE.txt`.

### Libraries

None vendored. No GSAP, no three.js, no WebGL.

## CSP

Works under the current policy with no changes: scripts are same-origin plus one inline one-liner, styles same-origin, fonts same-origin, images same-origin, no network calls. Verified in the browser: zero requests to any other origin.

## Accessibility

- Italian by default (`lang="it"`), IT/EN toggle that swaps text, `aria-label`s, alt text and `lang`; choice kept in `localStorage` under the site-wide key `lang` (see Lab integration).
- Skip link, landmarks, one `h1`, ordered headings.
- Room and route selectors are ARIA tablists with roving tabindex, arrow keys, Home and End. Hotspots are buttons with `aria-expanded`; Esc closes them.
- Morning/evening switches are button groups with `aria-pressed`.
- Forms: visible labels, inline errors linked to fields, focus moves to the first invalid field, messages announced via live regions. Dates are validated locally only (missing, past, order, over 21 nights, too far ahead).
- The booking success state says in words that nothing was sent or saved and that no one will reply.
- `prefers-reduced-motion`: the scroll-driven hero is replaced by a static hero plus a still "arrival" block; fog drift, parallax, reveal masks and route drawing are off (0 running animations measured).
- Without JavaScript: all content is in the DOM and visible, all three rooms and all three routes are listed in full, and script-only controls are hidden.
- Not done: no screen-reader pass with VoiceOver/NVDA, no automated axe run. Contrast was checked by eye on screenshots, not measured.

## Verification (Playwright, Chromium, served from `python3 -m http.server 4103`)

- Screenshots reviewed at 360, 390, 768, 1024, 1440 and 1920 px wide: hero at rest, mid-transition and end, rooms, map, booking form. Full-page pass at 390 and 1440.
- No horizontal overflow at any of the six widths (`scrollWidth == clientWidth`).
- No console errors or page errors in any run.
- Scripted interactions at 1440: hero evening toggle; availability check with invalid and valid dates; booking form prefilled from the hero; room tabs by keyboard (ArrowRight, End, Home); room evening switch; hotspot open and Esc; room CTA preselecting the room; route switch; booking errors and focus; success state and its wording; EN toggle; "edit request". All passed. One assertion in my script expected the estimate as "1.140" while the page prints "€ 1140"; the state itself is correct.
- Mobile menu at 390: opens, Esc closes.
- Reduced motion and JavaScript-disabled variants at 1440 and 390.

Only Chromium was used. Safari and Firefox were not tested. The hero relies on container query units, `clip-path` and CSS masks (with `-webkit-` prefixes included).

## Measured performance

Local server, so network numbers are best case except where throttled.

| Run | FCP | LCP | CLS | Blocking time |
|---|---|---|---|---|
| Desktop 1440x900, no throttling | 96 ms | 96 ms | 0 | 0 ms |
| Mobile 390x844 @2x, 1.6 Mbps / 150 ms latency, 4x CPU slowdown | 1.25 s | 2.07 s | 0.011 | 0 ms |

- Mobile LCP was 4.12 s in the first build and is 2.06 to 2.08 s across four runs of the same throttled profile after the fix (target 2.5 s). Two causes were removed: phones at 2x fetched the 2000 px hero file, and the foreground-fir layer was switched on at window `load`, which made it the LCP element at load time. Now viewports up to 860 px get the 1100 px hero, evening and interior renditions through `<picture media>`, the preload is split by the same media query so only the file actually used is preloaded, and the fir layer appears as soon as the hero image itself has loaded.
- Transfer: first view 843 KB (desktop) / 647 KB (mobile) in 14 requests; about 1.7 MB in 26 requests after scrolling the whole page. Images below the hero are lazy-loaded.
- Scrolling through the hero on desktop: 120 fps average, no frame over 25 ms out of 481.
- Folder size on disk: 3.3 MB (both resolutions of every image, both room light sets).
- These are lab numbers from a local server without compression; they are not field data.

## Known limitations

- The name "Casa Bruma" was not checked against existing businesses or trademarks.
- The photos show real, unnamed places. The Larice photo is a real cabin interior in a recognisable alpine valley; no name or brand is visible.
- Evening room images are colour-graded derivatives of the day shots (see above).
- Phones at 3x density also get the 1100 px hero, so the landscape is slightly soft there when fully zoomed; this was the trade for the faster first paint.
- In portrait viewports the 3:2 interior does not fill the height; the space below it fades into the night background (the earlier pine-green band at 768 px is gone, because the aperture now opens earlier in portrait).
- The fixed concept badge hides while it would overlap a control or a line of text (see Lab integration and Audit fixes), so on text-heavy and form-heavy stretches of the page, and across the whole rooms section (its tab panel is focusable), the way back to the Lab is the footer link.
- No analytics, no service worker, no real availability or booking back end by design.

## Lab integration

- Metadata: canonical and `og:url` on `https://www.madebypaolo.it/lab/casa-bruma-boutique-hotel/`; `og:image` is now absolute (same host, `img/og.jpg`, 1200×630, width/height tags added) with a matching `twitter:image`; `robots` is `index, follow, max-image-preview:large`; one JSON-LD `CreativeWork` block (part of "Made by Paolo — Lab"), deliberately no Hotel/LocalBusiness type, address or phone.
- Language: the private `sessionStorage` key `bruma-lang` is gone. Initial language is `?lang=it|en` (saved) → `localStorage.lang` → browser language starting with `en` → Italian. The IT/EN buttons write `localStorage.lang`, the key shared with the home page and `/lab/`. `<html lang>` follows. In English the `<title>` and the meta description are English too (`data-en` on `<title>`, `data-en-attr="content:…"` on the meta tag, both through the existing mechanism).
- Marker: links to `/lab/`; accessible name "Concept di design fittizio di Made by Paolo: torna al Lab" / "Fictional design concept by Made by Paolo: back to the Lab" (`aria-label` via `data-en-attr`, replacing the old `title`). Before, the fixed badge sat on top of room tabs, hotspots, route tabs, date inputs and the booking fields at most widths. Now a small block at the end of `bruma.js` adds `.away` (fade out, `visibility:hidden`, no pointer events) whenever the badge rectangle comes within 8 px of a visible link, button, field or focusable panel, or within 4 px of a visible line of text, on scroll, resize, click, key-up and language change. On short landscape phones (600–860 px wide, up to 480 px high) the badge sits in the free gap of the header instead of the bottom-left corner, where it covered the arrival date. Without JavaScript the badge stays where it was.
- CTA: footer line "Ti piace? Immaginalo per la tua attività →" / "Like it? Imagine this for your business →" to `/?concept=casa-bruma-boutique-hotel#contatti`. The footer link on "Made by Paolo" now points to `/lab/`.
- Checked with Playwright under the dev server's production CSP: language resolution (it-IT, en-US, `?lang=`, toggle, reload), English title/description, link targets, screenshots of badge and footer at 360 and 1440 px in both languages, and the overlap script at 360×740, 390×844, 768×1024, 1024×768, 1440×900, 1920×1080 and 740×360.

## Audit fixes, 28 December 2026

From `docs/lab/audit-2026-12-28.md`. Changed CSS and JS files are now referenced with `?v=2`, because the CDN lets browsers keep them for 4 hours.

- Map on phone and tablet (up to 860 px): the crop stays at 154% (x 200 to 980, y 40 to 760 of the 1200×800 drawing). The "Cima Bruma" and "Malga Alta" labels, the north arrow and the scale bar are moved inside the crop with CSS transforms (`.pl-cima`, `.pl-malga`, `.map-over .north`, `.map-over .scale`). The desktop map is unchanged.
- Stacked hero: the window height is one variable, `--wh`. From 600 px wide and 800 px tall it is `min(100cqh - 430px, 96cqw)`, so on a portrait tablet the window fills the screen down to the copy. Phones keep `min(41cqh, 96cqw)`.
- Stacked hero: the scrim under the eyebrow and the first heading line is stronger (`.lens::after`).
- Concept badge: the step-aside test now also covers text. It reads the line boxes of every visible text node, so a wide block with a short line does not hide the badge. The badge has a 46 px tap area through `::after`.
- `.frame-tag` has an English string.
- Tap targets: language buttons 44×44, "Menu" 44 px high, footer CTA and "Torna su" 44 px high.
- Left as designed: on phones the room photograph is a band with the text under it (`measure()` in `bruma.js`, portrait branch).
