// Local preview server for the static site. NOT used in production (that is server.js).
//
// server.js refuses to start without a Postgres DATABASE_URL, so this serves public/ with the
// same security headers, cache headers, directory redirects and 404 fallback, and stubs
// POST /api/contact (nothing is stored; the payload is printed and kept in memory for tests).
//
//   node scripts/dev-server.mjs            → http://localhost:4200
//   PORT=4300 node scripts/dev-server.mjs
//
// Keep the helmet options below identical to server.js, otherwise CSP tests mean nothing.
import express from 'express';
import helmet from 'helmet';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'public');
const app = express();
app.disable('x-powered-by');

app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'", "'unsafe-inline'"],
        styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
        fontSrc: ["'self'", 'https://fonts.gstatic.com'],
        imgSrc: ["'self'", 'data:'],
        connectSrc: ["'self'"],
        formAction: ["'self'"],
        frameAncestors: ["'none'"],
        baseUri: ["'self'"],
        objectSrc: ["'none'"],
        // Production also sends upgrade-insecure-requests; over plain http://localhost it would
        // rewrite every sub-resource to https and break the preview, so it is left out here.
        upgradeInsecureRequests: null,
      },
    },
    hsts: false, // meaningless over http
    referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
    crossOriginOpenerPolicy: { policy: 'same-origin' },
    crossOriginResourcePolicy: { policy: 'same-site' },
  })
);

app.use(express.json({ limit: '20kb' }));

const received = [];
app.post('/api/contact', (req, res) => {
  received.push(req.body);
  console.log('[stub] POST /api/contact', JSON.stringify(req.body));
  res.status(201).json({ ok: true, stub: true });
});
app.get('/__dev/contact-log', (_req, res) => res.json(received));

app.use(
  express.static(root, {
    setHeaders(res, p) {
      if (p.endsWith('.html')) {
        res.setHeader('Cache-Control', 'public, max-age=0, must-revalidate');
      } else if (/\.(svg|png|jpg|jpeg|webp|woff2?)$/i.test(p)) {
        res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
      }
    },
  })
);

app.use((_req, res) => res.status(404).sendFile(path.join(root, '404.html')));

const PORT = process.env.PORT || 4200;
app.listen(PORT, () => console.log(`Dev preview on http://localhost:${PORT} (static + stubbed /api/contact)`));
