// Short customer links: the agreement data is kept in KV for 3 days under a short id,
// so the link sent to the customer is /p/AbC123xy instead of a very long address.
const ABC='ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
const rand=n=>{const b=crypto.getRandomValues(new Uint8Array(n));return [...b].map(v=>ABC[v%ABC.length]).join('')};
export default {
  async fetch(req, env) {
    const u = new URL(req.url);
    if (u.pathname === '/api/link' && req.method === 'POST') {
      const t = (await req.text()).trim();
      if (!/^[zj][A-Za-z0-9_-]{10,}$/.test(t) || t.length > 400000) return new Response('Bad link data', { status: 400 });
      let id = rand(8);
      for (let i = 0; i < 4 && await env.LINKS.get(id); i++) id = rand(8);
      await env.LINKS.put(id, t, { expirationTtl: 3 * 86400 });
      return Response.json({ id }, { headers: { 'cache-control': 'no-store' } });
    }
    const m = u.pathname.match(/^\/api\/link\/([A-Za-z0-9]{6,12})$/);
    if (m) {
      const t = await env.LINKS.get(m[1]);
      return t ? new Response(t, { headers: { 'content-type': 'text/plain', 'cache-control': 'no-store' } })
               : new Response('Not found', { status: 404 });
    }
    return env.ASSETS.fetch(req);
  }
};
