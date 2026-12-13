const DEFAULT_UPSTREAM = "https://vercel-dividend-d8faqegf03442b6c.service.tcloudbase.com/stockPrice";
const ALLOWED_ACTIONS = new Set(["", "forecastData", "dividendPayout", "dividendHistory", "dividendCommitmentSummary", "search"]);
const CORS = {
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "GET,OPTIONS",
  "access-control-allow-headers": "*",
};

function json(obj, status) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...CORS },
  });
}

// 分红预测数据代理：白名单 action 透传到第三方上游（上游有 CORS 白名单，只能服务端转发）。
// 与原 Node 服务 server.js 的 proxyDiv 语义保持一致：字节透传 + 保留上游 content-type（价格是 gbk 文本）。
export async function onRequest(context) {
  const { request, env } = context;
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
  if (request.method !== "GET") return json({ error: "method not allowed" }, 405);

  const url = new URL(request.url);
  const action = url.searchParams.get("action") || "";
  if (!ALLOWED_ACTIONS.has(action)) return json({ error: "unsupported action" }, 400);

  const upstream = String(env.DIV_API || DEFAULT_UPSTREAM);
  const target = upstream + url.search;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 25000);
  try {
    const up = await fetch(target, {
      headers: {
        "Origin": "https://www.manmanbianfu.top",
        "Referer": "https://www.manmanbianfu.top/",
        "User-Agent": request.headers.get("user-agent") || "Mozilla/5.0",
        "Accept": request.headers.get("accept") || "*/*",
      },
      signal: controller.signal,
    });
    const buf = await up.arrayBuffer();
    return new Response(buf, {
      status: up.status,
      headers: {
        "content-type": up.headers.get("content-type") || "application/octet-stream",
        "cache-control": "no-store",
        ...CORS,
      },
    });
  } catch (e) {
    return json({ error: "upstream unavailable", detail: e && e.message ? e.message : "fetch failed" }, 502);
  } finally {
    clearTimeout(timer);
  }
}