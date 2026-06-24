import { getJson, setJson } from '../_utils/redis.js';
import { generateSecret, generateId, todayStr, MAX_DAILY } from '../_utils/booking.js';

export async function onRequest(context) {
  const { request, env } = context;

  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: corsHeaders() });
  }
  if (request.method !== 'POST') {
    return json({ ok: false, msg: 'Method not allowed' }, 405);
  }

  try {
    const { name, phone, people, time, spicy, note } = await request.json();
    if (!name || !phone || !people || !time) {
      return json({ ok: false, msg: '请填写完整信息' });
    }
    const today = todayStr();
    const key = `bookings:${today}`;
    let todayBookings = (await getJson(env, key)) || [];
    if (!Array.isArray(todayBookings)) todayBookings = [];

    if (todayBookings.length >= MAX_DAILY) {
      return json({ ok: false, msg: '抱歉，今晚已约满，请预约其他日期 🙏' });
    }

    const secretInfo = generateSecret(today, todayBookings.length);
    const booking = {
      id: generateId(), date: today, time,
      name, phone: String(phone), people: parseInt(people),
      spicy: spicy || '不辣', note: note || '',
      secret: secretInfo.secret, seat: secretInfo.seat,
      createdAt: new Date().toISOString(), status: 'confirmed',
    };

    todayBookings.push(booking);
    await setJson(env, key, todayBookings);

    return json({
      ok: true,
      booking: {
        id: booking.id, secret: booking.secret, seat: booking.seat,
        time: `${today} ${time}`, name: booking.name,
        people: booking.people, phone: booking.phone,
      },
    });
  } catch (err) {
    console.error('Booking error:', err);
    return json({ ok: false, msg: '系统繁忙，请稍后重试' }, 500);
  }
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
