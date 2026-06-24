const { Redis } = require('@upstash/redis');

const redis = new Redis({
  url: process.env.UPSTASH_REDIS_REST_URL,
  token: process.env.UPSTASH_REDIS_REST_TOKEN,
});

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
  return { secret: word, seat: `${SEATS[Math.min(usedCount, 9)]}·隅` };
}
function generateId() {
  return Date.now().toString(36).slice(-4).toUpperCase() +
    Math.random().toString(36).slice(2, 4).toUpperCase();
}
function todayStr() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
}

module.exports = async (req, res) => {
  // CORS headers
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ ok: false, msg: 'Method not allowed' });

  try {
    const { name, phone, people, time, spicy, note } = req.body;
    if (!name || !phone || !people || !time) {
      return res.status(400).json({ ok: false, msg: '请填写完整信息' });
    }
    const today = todayStr();
    const key = `bookings:${today}`;
    let todayBookings = await redis.get(key) || [];
    if (!Array.isArray(todayBookings)) todayBookings = [];

    if (todayBookings.length >= MAX_DAILY) {
      return res.status(200).json({ ok: false, msg: '抱歉，今晚已约满，请预约其他日期 🙏' });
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

    res.status(200).json({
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
};
