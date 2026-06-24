const { Redis } = require('@upstash/redis');

const redis = new Redis({
  url: process.env.UPSTASH_REDIS_REST_URL,
  token: process.env.UPSTASH_REDIS_REST_TOKEN,
});

module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, X-Admin-Key');

  if (req.method === 'OPTIONS') return res.status(200).end();

  const adminKey = req.headers['x-admin-key'] || req.query.key;
  if (adminKey !== process.env.ADMIN_KEY) {
    return res.status(401).json({ ok: false, msg: 'Unauthorized' });
  }

  if (req.method === 'GET') {
    // List bookings
    try {
      const today = new Date();
      const todayStr = `${today.getFullYear()}-${String(today.getMonth()+1).padStart(2,'0')}-${String(today.getDate()).padStart(2,'0')}`;
      let tb = await redis.get(`bookings:${todayStr}`) || [];
      if (!Array.isArray(tb)) tb = [];
      const now = today.toISOString().slice(0, 16);
      // Get last 7 days
      const keys = [];
      for (let i = 0; i < 7; i++) {
        const d = new Date(Date.now() - i * 86400000);
        const ds = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
        keys.push(ds);
      }
      const results = await redis.mget(keys.map(k => `bookings:${k}`));
      const history = results.slice(1).flat().filter(Boolean).reverse().slice(0, 50);
      return res.status(200).json({
        today: Array.isArray(results[0]) ? results[0].reverse() : [],
        history
      });
    } catch (err) {
      console.error(err);
      return res.status(500).json({ ok: false });
    }
  }

  if (req.method === 'POST') {
    // Update booking status
    try {
      const { id, status } = req.body;
      const today = new Date();
      const todayStr = `${today.getFullYear()}-${String(today.getMonth()+1).padStart(2,'0')}-${String(today.getDate()).padStart(2,'0')}`;
      let bookings = await redis.get(`bookings:${todayStr}`) || [];
      if (!Array.isArray(bookings)) bookings = [];
      const idx = bookings.findIndex(b => b.id === id);
      if (idx === -1) return res.status(404).json({ ok: false });
      bookings[idx].status = status;
      await redis.set(`bookings:${todayStr}`, bookings);
      return res.status(200).json({ ok: true });
    } catch (err) {
      console.error(err);
      return res.status(500).json({ ok: false });
    }
  }

  return res.status(405).json({ ok: false, msg: 'Method not allowed' });
};
