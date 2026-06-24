const express = require('express');
const { Redis } = require('@upstash/redis');
const path = require('path');
const app = express();
const PORT = process.env.PORT || 3000;

// ─── Redis ───
const redis = new Redis({
  url: process.env.UPSTASH_REDIS_REST_URL,
  token: process.env.UPSTASH_REDIS_REST_TOKEN,
});

app.use(express.json());
app.use(express.static('public'));

// ─── 暗号词库 ───
const SECRET_WORDS = [
  ['轻舟已过','对影三人','月落西山','灯火阑珊','一蓑烟雨'],
  ['第四座山','不走栈道','剑门关外','青泥盘盘','百步九折'],
  ['今晚烤韭菜','三瓶乌苏','老板请客','带蒜了吗','微辣也是辣'],
  ['蜀道不难','半山听雨','把酒言欢','烟火人间','四海兄弟'],
  ['长歌当哭','醉卧沙场','笑谈渴饮','葡萄美酒','夜光杯满'],
  ['暮色苍茫','孤灯夜话','炭火正红','人间值得','慢烤时光'],
  ['太白遗风','东坡煮酒','稼轩挑灯','放翁听雨','摩诘弹琴'],
  ['南山南','北海北','东篱下','西窗前','北斗旁']
];
const SEATS = ['壹','贰','叁','肆','伍','陆','柒','捌','玖','拾'];
const MAX_DAILY = 10;

function generateSecret(today, usedCount) {
  const d = new Date(today + 'T00:00:00');
  const idx = Math.floor(d.getTime() / 86400000) % SECRET_WORDS.length;
  const pool = SECRET_WORDS[idx];
  const word = pool[usedCount % pool.length];
  const n = Math.min(usedCount, 9);
  return { secret: word, seat: `${SEATS[n]}·隅` };
}
function generateId() {
  return Date.now().toString(36).slice(-4).toUpperCase() +
    Math.random().toString(36).slice(2, 4).toUpperCase();
}
function todayStr() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
}

// ─── API: 预约提交 ───
app.post('/api/book', async (req, res) => {
  try {
    const { name, phone, people, time, spicy, note } = req.body;
    if (!name || !phone || !people || !time) {
      return res.json({ ok: false, msg: '请填写完整信息' });
    }
    const today = todayStr();
    const key = `bookings:${today}`;
    let todayBookings = await redis.get(key) || [];
    if (!Array.isArray(todayBookings)) todayBookings = [];

    if (todayBookings.length >= MAX_DAILY) {
      return res.json({ ok: false, msg: '抱歉，今晚已约满，请预约其他日期 🙏' });
    }

    const secretInfo = generateSecret(today, todayBookings.length);
    const booking = {
      id: generateId(), date: today, time,
      name, phone: String(phone), people: parseInt(people),
      spicy: spicy || '不辣', note: note || '',
      secret: secretInfo.secret, seat: secretInfo.seat,
      createdAt: new Date().toISOString(), status: 'confirmed'
    };

    todayBookings.push(booking);
    await redis.set(key, todayBookings);

    res.json({
      ok: true,
      booking: {
        id: booking.id, secret: booking.secret, seat: booking.seat,
        time: `${today} ${time}`, name: booking.name,
        people: booking.people, phone: booking.phone
      }
    });
  } catch (err) {
    console.error('Booking error:', err);
    res.status(500).json({ ok: false, msg: '系统繁忙，请稍后重试' });
  }
});

// ─── API: 查询预约 ───
app.get('/api/check', async (req, res) => {
  try {
    const phone = req.query.phone;
    if (!phone) return res.json({ ok: false, bookings: [] });

    const today = todayStr();
    const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0,10);
    const todayKey = `bookings:${today}`;
    const yesKey = `bookings:${yesterday}`;

    let tb = await redis.get(todayKey) || [];
    let yb = await redis.get(yesKey) || [];
    if (!Array.isArray(tb)) tb = [];
    if (!Array.isArray(yb)) yb = [];

    const all = [...tb, ...yb].filter(b => b.phone === phone);
    res.json({ ok: true, bookings: all.slice(0, 10) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ ok: false, msg: '查询失败' });
  }
});

// ─── API: 管理后台 ───
app.get('/api/admin', async (req, res) => {
  const key = req.headers['x-admin-key'] || req.query.key;
  if (key !== process.env.ADMIN_KEY) return res.status(401).json({ ok: false });
  try {
    const today = todayStr();
    const keys = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(Date.now() - i * 86400000);
      keys.push(`bookings:${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`);
    }
    const results = await redis.mget(...keys);
    res.json({
      today: Array.isArray(results[0]) ? results[0].reverse() : [],
      history: results.slice(1).flat().filter(Boolean).reverse().slice(0, 50)
    });
  } catch (err) { console.error(err); res.status(500).json({ ok: false }); }
});

app.post('/api/admin', async (req, res) => {
  const key = req.headers['x-admin-key'] || req.query.key;
  if (key !== process.env.ADMIN_KEY) return res.status(401).json({ ok: false });
  try {
    const { id, status } = req.body;
    const today = todayStr();
    let bookings = await redis.get(`bookings:${today}`) || [];
    if (!Array.isArray(bookings)) bookings = [];
    const idx = bookings.findIndex(b => b.id === id);
    if (idx === -1) return res.status(404).json({ ok: false });
    bookings[idx].status = status;
    await redis.set(`bookings:${today}`, bookings);
    res.json({ ok: true });
  } catch (err) { res.status(500).json({ ok: false }); }
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`🌶️ 蜀道山·暗号酒馆 预约系统运行中 :${PORT}`);
});
