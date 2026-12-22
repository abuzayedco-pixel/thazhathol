// Cloudflare Worker entry: serves the website/ files and handles POST /api.
// The /api logic lives in functions/api.js (shared with Cloudflare Pages).
import { onRequestPost } from '../functions/api.js';

// Launch gate: before this moment the main address shows the countdown page.
// 5:00 PM IST, 22 Dec 2026 = 11:30 UTC. /home always shows the full website.
export const LAUNCH_AT = Date.parse('2026-12-22T11:30:00Z');

const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'X-Frame-Options': 'DENY',
  'Content-Security-Policy': "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; script-src 'self'; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'",
};

function secure(res, cache) {
  const out = new Response(res.body, res);
  for (const [k, v] of Object.entries(SECURITY_HEADERS)) out.headers.set(k, v);
  if (cache) out.headers.set('Cache-Control', cache);
  return out;
}

function asset(env, request, path) {
  return env.ASSETS.fetch(new Request(new URL(path, request.url), request));
}

export default {
  async fetch(request, env, now = Date.now()) {
    const { pathname } = new URL(request.url);

    if (pathname === '/api') {
      if (request.method === 'POST') return secure(await onRequestPost({ request, env }), 'no-store');
      return new Response(null, { status: 405, headers: { Allow: 'POST' } });
    }

    const launched = (typeof now === 'number' ? now : Date.now()) >= LAUNCH_AT;

    if (pathname === '/' || pathname === '/index.html') {
      return secure(await asset(env, request, launched ? '/' : '/launch'), 'no-cache, no-store, must-revalidate');
    }
    if (pathname === '/home/') return Response.redirect(new URL('/home', request.url).toString(), 301);
    if (pathname === '/home') {
      return secure(await asset(env, request, '/'), 'no-cache');
    }
    return secure(await env.ASSETS.fetch(request));
  },
};
