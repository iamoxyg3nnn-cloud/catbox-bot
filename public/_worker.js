/**
 * MewPocket frontend on Cloudflare Pages (advanced mode).
 *
 * This Worker fronts the static site in this directory and proxies the
 * backend routes to the API origin (the Express control plane behind its
 * Cloudflare tunnel), so the browser stays same-origin: session cookies,
 * the admin console and the upload endpoints all work without CORS, exactly
 * like the Vercel rewrites did before the frontend moved off Vercel.
 *
 * Routing order:
 *   1. Backend routes -> proxied to API_ORIGIN (method, headers, query and
 *      body — including streaming uploads and Range downloads — pass through).
 *   2. Browser pages (the SPA routes Express also serves) -> /index.html
 *      from the project's own static assets.
 *   3. Everything else -> served from the project's static assets.
 */

const API_ORIGIN = 'https://api.mew-pocket.de5.net';

// Exact backend endpoints (plain-text API + auth + contact + ops console).
const PROXY_EXACT = new Set([
  '/admin',
  '/admin.html',
  '/user/api.php',
  '/user/dologin.php',
  '/user/doregister.php',
  '/user/reset_password.php',
  '/user/logout.php',
  '/litterbox/api.php',
  '/do_contact.php',
  '/ops',
]);

// Backend prefixes (JSON API, file delivery).
const PROXY_PREFIXES = ['/api/', '/files/', '/i/'];

// SPA routes: the browser pages Express serves from index.html on the API
// origin. /user/* here is only reached after the exact .php endpoints above,
// so it covers /user/login.php, /user/register.php, /user/index.php, etc.
const PAGE_EXACT = new Set([
  '/',
  '/faq.php',
  '/tools.php',
  '/legal.php',
  '/contact.php',
  '/credits.php',
  '/nofun.php',
  '/litterbox.php',
]);

function isProxyPath(pathname) {
  if (PROXY_EXACT.has(pathname)) return true;
  return PROXY_PREFIXES.some(prefix => pathname.startsWith(prefix));
}

function isPagePath(pathname) {
  if (PAGE_EXACT.has(pathname)) return true;
  return pathname.startsWith('/user/') || pathname.startsWith('/a/');
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname.replace(/\/+$/, '') || '/';

    if (isProxyPath(path)) {
      const upstream = new URL(API_ORIGIN);
      upstream.pathname = url.pathname;
      upstream.search = url.search;

      const headers = new Headers(request.headers);
      // Keep the API's absolute-URL builder correct even when PUBLIC_BASE_URL
      // is unset: with TRUST_PROXY=1 Express reads these forwarded values.
      headers.set('X-Forwarded-Host', url.host);
      headers.set('X-Forwarded-Proto', 'https');

      const init = {
        method: request.method,
        headers,
        redirect: 'manual',
      };
      if (!['GET', 'HEAD'].includes(request.method)) {
        init.body = request.body;
      }
      const response = await fetch(upstream.toString(), init);
      // Return the upstream response untouched: Set-Cookie, CSP, Range and
      // Cache-Control headers all belong to the backend that produced them.
      return response;
    }

    if (isPagePath(path) && ['GET', 'HEAD'].includes(request.method)) {
      // Serve the SPA shell for the browser pages; app.js renders the page.
      return env.ASSETS.fetch(new URL('/index.html', url.origin));
    }

    return env.ASSETS.fetch(request);
  },
};
