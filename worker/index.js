// Cloudflare Worker entry: serves the website/ files and handles POST /api.
// The /api logic lives in functions/api.js (shared with Cloudflare Pages).
import { onRequestPost } from '../functions/api.js';

export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);
    if (pathname === '/api') {
      if (request.method === 'POST') {
        const res = await onRequestPost({ request, env });
        res.headers.set('X-Content-Type-Options', 'nosniff');
        return res;
      }
      return new Response(null, { status: 405, headers: { Allow: 'POST' } });
    }
    return env.ASSETS.fetch(request);
  },
};
