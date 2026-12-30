/**
 * 匿名使用统计
 * ==================
 * 部落小助手是纯本地应用，没有后端。为了知道有多少人在用，
 * App 打开时每天最多发一次匿名 ping 到统计 Worker，按天去重计数。
 *
 * 只发送三样：随机设备标识、App 版本号、平台（android / web）。
 * 不发送账号 tag、村庄数据或任何个人信息。
 * 设置页有开关（默认开），关掉就不再发送。
 *
 * 失败一律静默：统计绝不能影响正常使用，更不能弹错给用户。
 * 服务端代码在仓库 stats-worker/ 目录。
 */

import { Capacitor } from "@capacitor/core";
import { CURRENT_VERSION } from "./update-checker";

/** 统计端点（Cloudflare Worker，免费额度） */
export const ANALYTICS_ENDPOINT =
  "https://buluo-stats.li3256542896.workers.dev/ping";

const DEVICE_ID_KEY = "buluo_analytics_device_id";
const LAST_PING_KEY = "buluo_analytics_last_ping";
const ENABLED_KEY = "buluo_analytics_enabled";

/** 统计开关状态（默认开） */
export function isAnalyticsEnabled(): boolean {
  try {
    return localStorage.getItem(ENABLED_KEY) !== "0";
  } catch {
    return true;
  }
}

export function setAnalyticsEnabled(enabled: boolean): void {
  try {
    localStorage.setItem(ENABLED_KEY, enabled ? "1" : "0");
  } catch {
    // 存不进去就算了，不影响使用
  }
}

/** 随机设备标识：首次生成后存本地，之后一直用同一个（与账号无关） */
function getOrCreateDeviceId(): string {
  try {
    const existing = localStorage.getItem(DEVICE_ID_KEY);
    if (existing) return existing;
  } catch {
    // 读不到就重新生成
  }
  const id =
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID()
      : `dev-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
  try {
    localStorage.setItem(DEVICE_ID_KEY, id);
  } catch {
    // 存不进去就每次生成新的，统计略有偏差但不影响使用
  }
  return id;
}

/** 本地日期 YYYY-MM-DD，用来保证每天最多 ping 一次 */
function todayLocal(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/**
 * 发送今天的匿名 ping（每天最多一次）。
 * App 启动时调用；开关关了、今天发过了、或发送失败，都静默返回。
 */
export function pingAnalytics(): void {
  try {
    if (typeof window === "undefined") return;
    if (!isAnalyticsEnabled()) return;

    const today = todayLocal();
    try {
      if (localStorage.getItem(LAST_PING_KEY) === today) return;
      // 先记日期再发：保证每天最多发一次，失败也不重试刷屏
      localStorage.setItem(LAST_PING_KEY, today);
    } catch {
      // localStorage 不可用时直接发，服务端会按天去重
    }

    const platform = Capacitor.isNativePlatform()
      ? Capacitor.getPlatform()
      : "web";

    fetch(ANALYTICS_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        device_id: getOrCreateDeviceId(),
        version: CURRENT_VERSION,
        platform,
      }),
      keepalive: true,
    }).catch(() => {
      // 静默失败
    });
  } catch {
    // 静默失败，统计绝不影响正常使用
  }
}
