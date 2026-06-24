import { getJson } from '../_utils/redis.js';

export async function onRequest(context) {
  const { request, env } = context;

  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: corsHeaders() });
  }
  if (request.method !== 'GET') {
    return json({ ok: false, msg: 'Method not allowed' }, 405);
  }

  try {
    const url = new URL(request.url);
    const phone = url.searchParams.get('phone');
    if (!phone) return json({ ok: false, bookings: [] });

    const today = new Date();
    const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
    const yesterday = new Date(Date.now() - 86400000);
    const yesStr = `${yesterday.getFullYear()}-${String(yesterday.getMonth() + 1).padStart(2, '0')}-${String(yesterday.getDate()).padStart(2, '0')}`;

    let tb = (await getJson(env, `bookings:${todayStr}`)) || [];
    let yb = (await getJson(env, `bookings:${yesStr}`)) || [];
    if (!Array.isArray(tb)) tb = [];
    if (!Array.isArray(yb)) yb = [];

    const all = [...tb, ...yb].filter((b) => String(b.phone) === String(phone));
    return json({ ok: true, bookings: all.slice(0, 10) });
  } catch (err) {
    console.error(err);
    return json({ ok: false, msg: '查询失败' }, 500);
  }
}

function corsHeaders() {
  return {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, X-Admin-Key',
  };
}
function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json', ...corsHeaders() },
  });
}
