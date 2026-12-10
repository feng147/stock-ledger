// 同源代理：东方财富 F10 分红实施方案（PageAjax）
// 页面用 /api/f10?code=600282 读取，避免浏览器直连 F10 的 CORS 限制。
// 仅允许 6 位 A 股代码，上游固定，不做通用 URL 代理。

const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";

function json(status, obj, extra = {}) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "public, max-age=300",
      "Access-Control-Allow-Origin": "*",
      "X-Content-Type-Options": "nosniff",
      ...extra,
    },
  });
}

// 600/601/603/605/688 -> SH；000/001/002/003/300/301 -> SZ；430/8xx/920 -> BJ
function marketPrefix(code) {
  if (/^(60|68|90)/.test(code)) return "SH";
  if (/^(00|20|30)/.test(code)) return "SZ";
  if (/^(43|83|87|92)/.test(code)) return "BJ";
  return null;
}

export async function onRequestGet({ request }) {
  let code = "";
  try {
    code = (new URL(request.url).searchParams.get("code") || "").trim();
  } catch (e) {
    return json(400, { error: "bad request" });
  }
  if (!/^[0-9]{6}$/.test(code)) return json(400, { error: "bad code" });
  const prefix = marketPrefix(code);
  if (!prefix) return json(400, { error: "unsupported code" });

  const upstream = "https://emweb.securities.eastmoney.com/PC_HSF10/BonusFinancing/PageAjax?code=" + prefix + code;
  let payload;
  try {
    const r = await fetch(upstream, {
      headers: {
        "User-Agent": UA,
        "Accept": "application/json, text/plain, */*",
        "Referer": "https://emweb.securities.eastmoney.com/",
      },
      signal: AbortSignal.timeout(8000),
    });
    if (!r.ok) return json(502, { error: "upstream " + r.status });
    payload = await r.json();
  } catch (e) {
    return json(502, { error: "upstream failed" });
  }
  const records = (payload && Array.isArray(payload.fhyx)) ? payload.fhyx : [];
  return json(200, { records, fetchedAt: new Date().toISOString() });
}

export async function onRequestOptions() {
  return new Response(null, {
    status: 204,
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET,OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
    },
  });
}
