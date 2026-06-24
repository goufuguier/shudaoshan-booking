// Upstash Redis REST API 工具函数
// 适用于 Cloudflare Workers / Pages Functions 环境

function base(env) {
  return env.UPSTASH_REDIS_REST_URL;
}
function auth(env) {
  return { Authorization: `Bearer ${env.UPSTASH_REDIS_REST_TOKEN}` };
}

export async function getJson(env, key) {
  const res = await fetch(`${base(env)}/get/${key}`, {
    headers: auth(env),
  });
  const data = await res.json();
  if (data.result === null) return null;
  return JSON.parse(data.result);
}

export async function setJson(env, key, value) {
  const res = await fetch(`${base(env)}/set/${key}`, {
    method: 'POST',
    headers: { ...auth(env), 'Content-Type': 'application/json' },
    body: JSON.stringify(JSON.stringify(value)),
  });
  return res.json();
}

export async function mgetJson(env, ...keys) {
  const res = await fetch(`${base(env)}/mget`, {
    method: 'POST',
    headers: { ...auth(env), 'Content-Type': 'application/json' },
    body: JSON.stringify(keys),
  });
  const data = await res.json();
  return (data.result || []).map((r) => (r ? JSON.parse(r) : null));
}
