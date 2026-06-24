import { getJson, setJson, mgetJson } from '../_utils/redis.js';

export async function onRequest(context) {
  const { request, env } = context;

  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: corsHeaders() });
  }

  const adminKey = request.headers.get('X-Admin-Key') || new URL(request.url).searchParams.get('key');
  if (adminKey !== env.ADMIN_KEY) {
    return json({ ok: false, msg: 'Unauthorized' }, 401);
  }

  if (request.method === 'GET') {
    try {
      const keys = [];
      for (let i = 0; i < 7; i++) {
        const d = new Date(Date.now() - i * 86400000);
        const ds = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
        keys.push(`bookings:${ds}`);
      }
      const results = await mgetJson(env, ...keys);

      return json({
        today: Array.isArray(results[0]) ? results[0].reverse() : [],
        history: results.slice(1).flat().filter(Boolean).reverse().slice(0, 50),
      });
    } catch (err) {
      console.error(err);
      return json({ ok: false }, 500);
    }
  }

  if (request.method === 'POST') {
    try {
      const { id, status } = await request.json();
      const today = new Date();
      const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
      let bookings = (await getJson(env, `bookings:${todayStr}`)) || [];
      if (!Array.isArray(bookings)) bookings = [];
      const idx = bookings.findIndex((b) => b.id === id);
      if (idx === -1) return json({ ok: false }, 404);
      bookings[idx].status = status;
      await setJson(env, `bookings:${todayStr}`, bookings);
      return json({ ok: true });
    } catch (err) {
      console.error(err);
      return json({ ok: false }, 500);
    }
  }

  return json({ ok: false, msg: 'Method not allowed' }, 405);
}

function corsHeaders() {
  return {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, X-Admin-Key',
  };
}
function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json', ...corsHeaders() },
  });
}
