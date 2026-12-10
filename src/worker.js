// Secret Santa API. Serves the page from ./public and exposes one endpoint:
//
//   POST /api/claim  { token, name, device }
//
// - token:  the secret from the person's link (#k=...). Only its SHA-256 is stored.
// - name:   what the person typed; must match the link's owner.
// - device: a random id kept in that browser's localStorage. The first device to
//           confirm the right name claims the link; every other device is refused.
//
// Matches live only in the D1 database and are never sent to anyone but the claiming device.

const MAX_WRONG_NAMES = 5;

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json', 'cache-control': 'no-store' },
  });

const sha256 = async s =>
  [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))]
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');

// Forgiving comparison: ignores case, accents, punctuation and extra spaces.
const norm = s =>
  String(s ?? '')
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();

const isStr = (v, min, max) => typeof v === 'string' && v.length >= min && v.length <= max;

async function claim(req, env) {
  let body;
  try {
    body = await req.json();
  } catch {
    return json({ error: 'bad' }, 400);
  }
  const { token, name, device } = body ?? {};
  if (!isStr(token, 16, 64) || !isStr(device, 16, 128) || !isStr(name, 1, 200)) {
    return json({ error: 'bad' }, 400);
  }

  const tokenHash = await sha256(token);
  const deviceHash = await sha256(device);
  const row = await env.DB.prepare(
    'SELECT giver, recipient, device_hash, wrong_names FROM draws WHERE token_hash = ?'
  ).bind(tokenHash).first();

  if (!row) return json({ error: 'link' }, 404);
  if (row.device_hash && row.device_hash !== deviceHash) return json({ error: 'claimed' }, 409);
  if (row.wrong_names >= MAX_WRONG_NAMES) return json({ error: 'locked' }, 423);

  if (norm(name) !== norm(row.giver)) {
    await env.DB.prepare('UPDATE draws SET wrong_names = wrong_names + 1 WHERE token_hash = ?')
      .bind(tokenHash).run();
    const left = MAX_WRONG_NAMES - row.wrong_names - 1;
    return json({ error: left > 0 ? 'name' : 'locked', left }, left > 0 ? 403 : 423);
  }

  if (!row.device_hash) {
    // Atomic: only succeeds if nobody claimed it in the meantime.
    const res = await env.DB.prepare(
      'UPDATE draws SET device_hash = ?, claimed_at = ? WHERE token_hash = ? AND device_hash IS NULL'
    ).bind(deviceHash, new Date().toISOString(), tokenHash).run();
    if (!res.meta.changes) {
      const now = await env.DB.prepare('SELECT device_hash FROM draws WHERE token_hash = ?')
        .bind(tokenHash).first();
      if (now?.device_hash !== deviceHash) return json({ error: 'claimed' }, 409);
    }
  }

  return json({ from: row.giver, to: row.recipient });
}

export default {
  async fetch(req, env) {
    const { pathname } = new URL(req.url);
    if (pathname === '/api/claim') {
      if (req.method !== 'POST') return json({ error: 'bad' }, 405);
      return claim(req, env);
    }
    if (pathname.startsWith('/api/')) return json({ error: 'bad' }, 404);
    return env.ASSETS.fetch(req);
  },
};
