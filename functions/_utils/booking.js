// 共享模块：暗号词库、生成逻辑
const SECRET_WORDS = [
  ['轻舟已过','对影三人','月落西山','灯火阑珊','一蓑烟雨'],
  ['第四座山','不走栈道','剑门关外','青泥盘盘','百步九折'],
  ['今晚烤韭菜','三瓶乌苏','老板请客','带蒜了吗','微辣也是辣'],
  ['蜀道不难','半山听雨','把酒言欢','烟火人间','四海兄弟'],
  ['长歌当哭','醉卧沙场','笑谈渴饮','葡萄美酒','夜光杯满'],
  ['暮色苍茫','孤灯夜话','炭火正红','人间值得','慢烤时光'],
  ['太白遗风','东坡煮酒','稼轩挑灯','放翁听雨','摩诘弹琴'],
  ['南山南','北海北','东篱下','西窗前','北斗旁'],
];
const SEATS = ['壹','贰','叁','肆','伍','陆','柒','捌','玖','拾'];
const MAX_DAILY = 10;

export function generateSecret(today, usedCount) {
  const d = new Date(today + 'T00:00:00');
  const idx = Math.floor(d.getTime() / 86400000) % SECRET_WORDS.length;
  const pool = SECRET_WORDS[idx];
  const word = pool[usedCount % pool.length];
  return { secret: word, seat: `${SEATS[Math.min(usedCount, 9)]}·隅` };
}

export function generateId() {
  return (
    Date.now().toString(36).slice(-4).toUpperCase() +
    Math.random().toString(36).slice(2, 4).toUpperCase()
  );
}

export function todayStr() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export { SECRET_WORDS, SEATS, MAX_DAILY };
