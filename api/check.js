const { Redis } = require('@upstash/redis');

const redis = new Redis({
  url: process.env.UPSTASH_REDIS_REST_URL,
  token: process.env.UPSTASH_REDIS_REST_TOKEN,
});

module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'GET') return res.status(405).json({ ok: false, msg: 'Method not allowed' });

  try {
    const phone = req.query.phone;
    if (!phone) return res.status(200).json({ ok: false, bookings: [] });

    const today = new Date();
    const todayStr = `${today.getFullYear()}-${String(today.getMonth()+1).padStart(2,'0')}-${String(today.getDate()).padStart(2,'0')}`;
    const yesterday = new Date(Date.now() - 86400000);
    const yesStr = `${yesterday.getFullYear()}-${String(yesterday.getMonth()+1).padStart(2,'0')}-${String(yesterday.getDate()).padStart(2,'0')}`;

    let tb = await redis.get(`bookings:${todayStr}`) || [];
    let yb = await redis.get(`bookings:${yesStr}`) || [];
    if (!Array.isArray(tb)) tb = [];
    if (!Array.isArray(yb)) yb = [];

    const all = [...tb, ...yb].filter(b => String(b.phone) === String(phone));
    res.status(200).json({ ok: true, bookings: all.slice(0, 10) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ ok: false, msg: '查询失败' });
  }
};
