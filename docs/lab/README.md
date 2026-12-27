# Made by Paolo — Lab

The Lab is the showcase of concept websites at `/lab/`. Everything is static: no build step, no
framework, no server code.

## Pieces

| What | Where |
| --- | --- |
| Registry (single source of truth) | `public/lab/registry.js` |
| Lab page | `public/lab/index.html` (inline CSS and JS, same language mechanism as the home page) |
| Home section "The Creative Lab" | `public/index.html`, `<section id="lab">`, rendered from the registry |
| Concept sites | `public/lab/<slug>/` — one self-contained site each, own fonts, CSS, JS |
| Preview images and loops | `public/lab/previews/` (generated) |
| Concept notes | `docs/lab/<slug>.md` |
| Scripts | `scripts/lab-previews.mjs`, `scripts/lab-videos.mjs`, `scripts/lab-sync.mjs`, `scripts/dev-server.mjs` |

The home page and the Lab page load `registry.js` and render from it. Neither loads a concept
site, an iframe, WebGL or any concept dependency: previews are WebP images (and, for the three
featured concepts on the Lab page only, a short MP4 loop that is fetched on desktop when its card
is on screen, never with reduced motion or data saver).

## Adding a concept

1. Put the site in `public/lab/<slug>/` (entry `index.html`, relative URLs only).
2. Add one entry to `concepts` in `public/lab/registry.js` (fields are documented at the top of
   the file). `status: 'published'` makes it appear; anything else hides it everywhere.
   `featured: true` puts it in "Sala I" of the Lab; the first three featured entries are the
   ones on the home page. The order of the array is the order on the page and the catalogue number.
3. Generate its previews (below), then run `node scripts/lab-sync.mjs` to update `sitemap.xml`
   and the `<noscript>` list of the Lab page.

A new category is one more line in `categories`; the filter appears on its own.

Inside the concept, follow what the twelve existing ones do (see any `docs/lab/<slug>.md`,
section "Lab integration"):

- canonical, `og:url`, absolute `og:image` on `https://www.madebypaolo.it/lab/<slug>/`,
  `robots: index, follow`, one `CreativeWork` JSON-LD block. Never `LocalBusiness`-style types.
- language: `?lang=` → `localStorage.lang` → browser language → Italian; the toggle writes
  `localStorage.lang` (the key shared with the home page and the Lab).
- a discreet link back to `/lab/`, a plain "fictional concept" statement in the footer, and a
  footer link `/?concept=<slug>#contatti` ("Ti piace? Immaginalo per la tua attività →").

## Previews

Previews are screenshots of the real pages, taken with Playwright. The tools are not
dependencies of the site: install them outside the repo.

```sh
mkdir -p /tmp/lab-tools && (cd /tmp/lab-tools && npm init -y && npm i playwright sharp && npx playwright install chromium)
node scripts/dev-server.mjs &                                   # http://localhost:4200
LAB_TOOLS=/tmp/lab-tools node scripts/lab-previews.mjs          # all published concepts
LAB_TOOLS=/tmp/lab-tools node scripts/lab-previews.mjs <slug>   # one
LAB_TOOLS=/tmp/lab-tools node scripts/lab-previews.mjs --og     # only the Lab share image
LAB_TOOLS=/tmp/lab-tools node scripts/lab-videos.mjs            # loops (needs ffmpeg)
```

Per concept: `<slug>-desktop.webp` (1440×900), `-desktop-720.webp`, `-detail.webp` (960×600, a
second frame shown on hover), `-mobile.webp` (780×1688), `-mobile-390.webp`. Framing tweaks
(where the second frame is taken, how long a 3D scene needs to settle) live in the `CAPTURE`
map of the script. The "Concept di Made by Paolo" markers are hidden during capture.

Images are served with a one-year immutable cache (`server.js`). When previews are regenerated
bump `V` in `registry.js` (`?v=2`, …) so returning visitors get the new files.

No photographs were added for the Lab page or the home section: every image there is a capture
of a concept page. The photographs inside the concepts are credited in each concept's note.

## Contact flow

Links of the form `/?concept=<slug>#contatti` open the home contact form with a "Richiesta
ispirata al concept: …" chip. On send, the message is prefixed with
`[Lab · concept: <Name> — https://www.madebypaolo.it/lab/<slug>/]`. No backend change: the API
still receives `name, email, message, consent, website`. Unknown slugs are ignored.

## Indexing

- `/lab/` is indexable, in the sitemap, with `it`/`en` hreflang like the home page, and a
  `CollectionPage` + `ItemList` JSON-LD written from the registry.
- Concept pages are indexable as portfolio pieces: self-canonical, in the sitemap at low
  priority, title and description say "concept", structured data is `CreativeWork` (creator
  Paolo Ferrari, part of the Lab). They carry no `LocalBusiness`/`Restaurant`/`Hotel` markup, no
  address or opening hours in structured data, so they cannot be read as local listings.
  To take one out of the index, change its `<meta name="robots">` to `noindex, follow` and remove
  it from the sitemap (`status` other than `published` does the latter via `lab-sync`).

## Local preview

`server.js` needs Postgres. `node scripts/dev-server.mjs` serves `public/` on port 4200 with the
same CSP (minus `upgrade-insecure-requests`, which breaks plain-http localhost), the same cache
headers and 404 fallback, and a stub `POST /api/contact` that stores nothing.
