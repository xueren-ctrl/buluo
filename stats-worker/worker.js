/**
 * 部落小助手匿名使用统计 Worker
 * ==============================
 * 只做一件事：接收 App 每天一次的匿名 ping，按天 + 设备去重计数，
 * 存进 D1 数据库 buluo-stats 的 pings 表，用来知道有多少人在用。
 *
 * 收到的数据只有三样：随机设备标识、App 版本号、平台（android/web）。
 * 不接收账号 tag、村庄数据或任何个人信息；多余字段直接忽略。
 *
 * 接口：
 *   POST /ping   body: { device_id, version, platform }
 * 没有公开查询接口；统计数据用 D1 API / wrangler d1 execute 直接查。
 *
 * 部署：Cloudflare Workers（免费额度），绑定 D1 数据库 buluo-stats（绑定名 DB）。
 * 线上地址：https://buluo-stats.li3256542896.workers.dev/ping
 */

// 允许跨域调用的来源：正式站、预览站（分支别名）、Capacitor 安卓 WebView
const ALLOWED_ORIGIN_PATTERNS = [
  /^https:\/\/buluo-6uv\.pages\.dev$/,
  /^https:\/\/[a-z0-9-]+\.buluo-6uv\.pages\.dev$/,
  /^https:\/\/localhost$/,
];

const DEVICE_ID_RE = /^[A-Za-z0-9-]{8,64}$/;
const VERSION_RE = /^[0-9]+\.[0-9]+\.[0-9]+[0-9A-Za-z.-]*$/;
const PLATFORMS = new Set(["android", "web", "ios"]);

function corsHeaders(origin) {
  if (!origin || !ALLOWED_ORIGIN_PATTERNS.some((re) => re.test(origin))) {
    return {};
  }
  return {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Max-Age": "86400",
    Vary: "Origin",
  };
}

function json(body, status, origin) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", ...corsHeaders(origin) },
  });
}

/** 按北京时间（UTC+8）取日期，格式 YYYY-MM-DD */
function beijingDate() {
  return new Date(Date.now() + 8 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const origin = request.headers.get("Origin");

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders(origin) });
    }
    if (url.pathname !== "/ping") {
      return json({ ok: false, error: "not found" }, 404, origin);
    }
    if (request.method !== "POST") {
      return json({ ok: false, error: "method not allowed" }, 405, origin);
    }

    let body;
    try {
      body = await request.json();
    } catch {
      return json({ ok: false, error: "invalid json" }, 400, origin);
    }

    const deviceId = body?.device_id;
    const version = body?.version;
    const platform = body?.platform;
    if (
      typeof deviceId !== "string" ||
      !DEVICE_ID_RE.test(deviceId) ||
      typeof version !== "string" ||
      version.length > 20 ||
      !VERSION_RE.test(version) ||
      typeof platform !== "string" ||
      !PLATFORMS.has(platform)
    ) {
      return json({ ok: false, error: "invalid fields" }, 400, origin);
    }

    const date = beijingDate();
    await env.DB.prepare(
      `INSERT INTO pings (device_id, date, version, platform, count)
       VALUES (?1, ?2, ?3, ?4, 1)
       ON CONFLICT (date, device_id) DO UPDATE SET
         count = count + 1,
         version = excluded.version,
         platform = excluded.platform`
    )
      .bind(deviceId, date, version, platform)
      .run();

    return json({ ok: true }, 200, origin);
  },
};
