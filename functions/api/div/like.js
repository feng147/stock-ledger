const SEED = 17; // 与参考站 2026-08-31 的点赞数对齐
const KEY = "dividendForecastCount";
const CORS = {
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "GET,POST,OPTIONS",
  "access-control-allow-headers": "*",
};

function json(obj, status) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...CORS },
  });
}

async function readCount(kv) {
  if (!kv) return SEED;
  const raw = await kv.get(KEY);
  const n = parseInt(raw == null ? "" : String(raw), 10);
  return Number.isFinite(n) && n >= 0 ? n : SEED;
}

// 分红预测点赞计数：Pages Functions 没有文件系统，持久化用 KV 绑定 LIKES。
// 未绑定 KV 时诚实降级：GET 返回种子值，POST 返回 503 JSON（前端会回滚点赞态，不伪造成功）。
export async function onRequest(context) {
  const { request, env } = context;
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
  const kv = env.LIKES;

  if (request.method === "GET") {
    return json({ dividendForecastCount: await readCount(kv) }, 200);
  }
  if (request.method === "POST") {
    if (!kv) return json({ error: "like storage not configured" }, 503);
    const next = (await readCount(kv)) + 1;
    await kv.put(KEY, String(next));
    return json({ dividendForecastCount: next }, 200);
  }
  return json({ error: "method not allowed" }, 405);
}