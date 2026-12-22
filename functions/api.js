// Cloudflare Pages Function: POST /api
// Same job as server.mjs: forwards site requests to the Google Apps Script backend,
// adding the private PROXY_SECRET so it never reaches the browser.
// Set APPS_SCRIPT_URL and PROXY_SECRET in Cloudflare Pages > Settings > Variables and Secrets.
const ACTIONS = new Set(['tree', 'register', 'requestCode', 'verifyCode', 'update']);
const URL_RE = /^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/;
const MAX_BYTES = 20000;

// Best-effort per-instance rate limit (30 requests/minute per IP).
// For stronger protection add a Cloudflare WAF rate-limiting rule on /api.
const hits = new Map();
function allowed(ip) {
  const now = Date.now(), v = hits.get(ip);
  if (hits.size > 5000) for (const [k, x] of hits) if (now - x.start > 60000) hits.delete(k);
  if (!v || now - v.start > 60000) { hits.set(ip, { start: now, n: 1 }); return true; }
  return ++v.n <= 30;
}

function json(status, data) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
  });
}

export async function onRequestPost({ request, env }) {
  const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
  if (!allowed(ip)) return json(429, { ok: false, error: 'Too many requests. Try again in a minute.' });

  const url = env.APPS_SCRIPT_URL || '', secret = env.PROXY_SECRET || '';
  if (!url || !secret) return json(503, { ok: false, error: 'PREVIEW' });
  if (!URL_RE.test(url) || secret.length < 32) return json(500, { ok: false, error: 'Server is not configured correctly.' });
  if (!(request.headers.get('content-type') || '').startsWith('application/json')) return json(415, { ok: false, error: 'Invalid content type.' });

  try {
    const body = await request.text();
    if (new TextEncoder().encode(body).length > MAX_BYTES) return json(413, { ok: false, error: 'Request too large.' });
    const d = JSON.parse(body);
    if (!ACTIONS.has(d.action) || typeof d.payload !== 'object' || d.payload === null) return json(400, { ok: false, error: 'Invalid request.' });

    const upstream = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ secret, action: d.action, payload: d.payload }),
      redirect: 'follow',
      signal: AbortSignal.timeout(25000),
    });
    if (!upstream.ok || !(upstream.headers.get('content-type') || '').includes('application/json')) throw Error('Invalid backend response');
    const result = await upstream.json();
    return json(result.ok ? 200 : 400, result);
  } catch {
    return json(502, { ok: false, error: 'Unable to reach the family database. Please try again.' });
  }
}

export function onRequest() {
  return new Response(null, { status: 405, headers: { Allow: 'POST' } });
}
