import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import express from 'express';
import helmet from 'helmet';

const GOOGLE = 'https://accounts.google.com/gsi/';

/** CSP hashes for the inline scripts in index.html (the theme script). */
function inlineScriptHashes(html) {
  // Browsers turn CRLF into LF before hashing, so do the same.
  return [...html.replace(/\r\n/g, '\n').matchAll(/<script>([\s\S]*?)<\/script>/g)].map(
    ([, code]) => `'sha256-${createHash('sha256').update(code).digest('base64')}'`,
  );
}

/**
 * Security headers for a server that also serves the web app: helmet's defaults,
 * opened up only as far as Google sign-in and the inline theme script need.
 * Throws if the folder has no index.html, so a broken build fails at start-up.
 */
export function clientSecurityHeaders(dist) {
  const html = readFileSync(path.join(dist, 'index.html'), 'utf8');
  return helmet({
    contentSecurityPolicy: {
      directives: {
        'script-src': ["'self'", `${GOOGLE}client`, ...inlineScriptHashes(html)],
        'frame-src': [GOOGLE],
        'connect-src': ["'self'", GOOGLE],
        // A load balancer may serve plain http, where upgrading would break the page.
        'upgrade-insecure-requests': null,
        // style-src already allows https: and inline styles (Google Fonts and the button).
      },
    },
    // Google's sign-in popup has to be able to talk back to the page.
    crossOriginOpenerPolicy: { policy: 'same-origin-allow-popups' },
    // Google needs to see which origin is asking.
    referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
  });
}

/** Serves the built web app: static files, then index.html for client-side routes. */
export function serveClient(dist) {
  const router = express.Router();
  const index = path.resolve(dist, 'index.html');
  const sendIndex = (res) => res.sendFile(index, { headers: { 'Cache-Control': 'no-cache' } });

  router.get('/', (req, res) => sendIndex(res));
  // Asset file names contain a content hash, so they can be cached for good.
  router.use('/assets', express.static(path.join(dist, 'assets'), { maxAge: '1y', immutable: true }));
  router.use(express.static(dist, { index: false }));
  router.use((req, res, next) => {
    const isPage = req.method === 'GET' && !/^\/(api|assets)(\/|$)/i.test(req.path) && req.accepts('html');
    return isPage ? sendIndex(res) : next();
  });
  return router;
}
