function json(obj, status) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", "access-control-allow-origin": "*" },
  });
}

// /api 兜底：未被更具体函数匹配的 /api/* 一律返回 404 JSON。
// 目的：挡住 Pages 的 SPA 回退 —— 不存在的接口不应以 200 + index.html 冒充成功。
export async function onRequest(context) {
  const url = new URL(context.request.url);
  return json({ error: "not found", path: url.pathname }, 404);
}