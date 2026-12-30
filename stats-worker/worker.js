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
 *   GET  /stats  请求头 Authorization: Bearer <STATS_SECRET>
 * /stats 只给 Telegram 机器人查询，密钥存 Worker secret，不进仓库；
 * 无密钥或密钥错误返回 401。统计数据也可继续用 D1 API 直接查。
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
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Authorization, Content-Type",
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

/** 按北京时间（UTC+8）取日期，格式 YYYY-MM-DD；offsetDays 可为负数 */
function beijingDate(offsetDays = 0) {
  const ms = Date.now() + (8 * 60 * 60 + offsetDays * 24 * 60 * 60) * 1000;
  return new Date(ms).toISOString().slice(0, 10);
}

/** 共享密钥比较：先比长度，再逐字符累积差异，避免明显的时间侧信道 */
function secretMatches(actual, expected) {
  if (typeof actual !== "string" || typeof expected !== "string" || !expected) {
    return false;
  }
  let diff = actual.length ^ expected.length;
  const len = Math.max(actual.length, expected.length);
  for (let i = 0; i < len; i++) {
    diff |= (actual.charCodeAt(i) || 0) ^ (expected.charCodeAt(i) || 0);
  }
  return diff === 0;
}

async function statsResponse(request, env, origin) {
  if (!env.STATS_SECRET) {
    return json({ ok: false, error: "stats not configured" }, 503, origin);
  }
  const auth = request.headers.get("Authorization") || "";
  const supplied = auth.startsWith("Bearer ") ? auth.slice(7) : "";
  if (!secretMatches(supplied, env.STATS_SECRET)) {
    return json({ ok: false, error: "unauthorized" }, 401, origin);
  }

  const today = beijingDate();
  const sevenDaysAgo = beijingDate(-6); // 近 7 天含今天
  const [summary, versions, platforms] = await env.DB.batch([
    env.DB.prepare(
      `SELECT
         COUNT(DISTINCT CASE WHEN date = ?1 THEN device_id END) AS today_active_devices,
         COUNT(DISTINCT CASE WHEN date >= ?2 THEN device_id END) AS last_7_days_active_devices,
         COUNT(DISTINCT device_id) AS total_devices
       FROM pings`
    ).bind(today, sevenDaysAgo),
    env.DB.prepare(
      `SELECT version, COUNT(DISTINCT device_id) AS devices
       FROM pings
       WHERE date >= ?1
       GROUP BY version
       ORDER BY devices DESC, version DESC`
    ).bind(sevenDaysAgo),
    env.DB.prepare(
      `SELECT platform, COUNT(DISTINCT device_id) AS devices
       FROM pings
       WHERE date >= ?1
       GROUP BY platform
       ORDER BY devices DESC, platform ASC`
    ).bind(sevenDaysAgo),
  ]);

  const row = summary.results?.[0] || {};
  return json(
    {
      ok: true,
      date: today,
      today_active_devices: Number(row.today_active_devices || 0),
      last_7_days_active_devices: Number(row.last_7_days_active_devices || 0),
      total_devices: Number(row.total_devices || 0),
      versions_last_7_days: (versions.results || []).map((r) => ({
        version: r.version,
        devices: Number(r.devices || 0),
      })),
      platforms_last_7_days: (platforms.results || []).map((r) => ({
        platform: r.platform,
        devices: Number(r.devices || 0),
      })),
    },
    200,
    origin
  );
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const origin = request.headers.get("Origin");

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders(origin) });
    }
    if (url.pathname === "/stats") {
      if (request.method !== "GET") {
        return json({ ok: false, error: "method not allowed" }, 405, origin);
      }
      return statsResponse(request, env, origin);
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
