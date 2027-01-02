/**
 * 活动日历数据（2027 年 1 月 · Collector Chaos 赛季）
 * =================================================
 * 两部分：
 * ① 固定规律（下面函数自动算，不用每月改数据）：
 *    - 黄金通行证赛季：自然月 1 日 00:00 UTC → 下月 1 日 00:00 UTC
 *    - 部落竞赛：每月 22–28 日（2026 年每月都是这个规律）
 *    - 突袭周末：每周五 07:00 UTC → 周一 07:00 UTC（官方时间）
 *    - 每周：周一排位赛、周二商人刷新
 * ② 当月特别活动（JANUARY_2027_SPECIALS，每月初随新赛季公告更新）：
 *    只写已核实的日期，来源：Supercell 2027-01-01 Collector Chaos 赛季公告
 *    https://supercell.com/en/games/clashofclans/blog/news/its-collector-chaos/
 *    核实于 2027-01-02：CWL 1月1–11日、Clash of Cards Season II 1月1–31日、
 *    哥布林建筑工/研究员 1月1日–2月1日、Super Dragon 迷你奖牌活动 1月7–14日
 *    （活动商店到 1月16日关）、资源收集器 4 倍加速 1月9–11日与 1月23–25日、
 *    Clan Rush 1月14–19日、Giant Giant + Super Valkyrie 大军活动 1月18–19日；
 *    部落竞赛 1月22–28日与黄金通行证 1月1日–2月1日由固定规律算出，
 *    与公告一致，不在特辑里重复写。
 *    公告只给日期不给小时，倒计时按当天 00:00 UTC 起算，页面已注明
 *    “具体小时以游戏内为准”；突袭周末有官方小时（07:00 UTC），按小时算。
 *    只收玩法类活动，商店皮肤/外观类日期不收。
 * 更新方式：每月初看 Supercell 当月赛季公告，把 JANUARY_2027_SPECIALS
 * 换成新月份的特辑（改数组名和日期），再把 CURRENT_SEASON 换成新赛季；
 * 固定规律不用动。国服活动时间以游戏内活动中心为准，如有出入以游戏内为准。
 */

export type EventCategory =
  | "season"
  | "cwl"
  | "clan-games"
  | "craft"
  | "raid"
  | "weekly"
  | "special";

export type EventStatus = "live" | "upcoming" | "ended";

export interface GameEvent {
  id: string;
  name: string;
  desc: string;
  category: EventCategory;
  /** 开始日期（含，YYYY-MM-DD，UTC） */
  startDate: string;
  /** 结束日期（含，YYYY-MM-DD，UTC） */
  endDate: string;
  /** 来源说明：特别活动填公告来源，固定规律填规律说明 */
  source: string;
  /** true = 有精确小时（如突袭周末 07:00 UTC），倒计时算到小时 */
  exactHours?: boolean;
  /** 带小时的事件：开始/结束的 UTC 小时（0–23） */
  startHourUtc?: number;
  endHourUtc?: number;
}

export interface CalendarEvent extends GameEvent {
  status: EventStatus;
  countdown: string;
}

export const CATEGORY_META: Record<EventCategory, { label: string; emoji: string }> = {
  season: { label: "赛季", emoji: "🎫" },
  cwl: { label: "部落联赛", emoji: "⚔️" },
  "clan-games": { label: "部落竞赛", emoji: "🎯" },
  craft: { label: "制作活动", emoji: "🔨" },
  raid: { label: "突袭周末", emoji: "🏰" },
  weekly: { label: "每周", emoji: "🔄" },
  special: { label: "特别活动", emoji: "✨" },
};

/** 本月赛季（每月初随公告更新） */
export const CURRENT_SEASON = {
  month: "2027-01",
  nameEn: "Collector Chaos",
  nameZh: "收藏大乱斗",
  goldPassSkin: "Manga Fury King（漫画狂怒蛮王）",
  source: "Supercell 2027-01-01 赛季公告",
};

/** 2027 年 1 月特别活动（已核实，见文件头来源） */
export const JANUARY_2027_SPECIALS: GameEvent[] = [
  {
    id: "cwl-jan-2027",
    name: "部落联赛（CWL）",
    desc: "1 月部落联赛：报名后每天一战，联赛奖牌在联赛商店换锤子等奖励。联赛期间升级中的英雄无法参战，升英雄尽量放在当天打完之后。",
    category: "cwl",
    startDate: "2027-01-01",
    endDate: "2027-01-11",
    source: "Supercell 2027-01-01 Collector Chaos 赛季公告",
  },
  {
    id: "cards-jan-2027",
    name: "Clash of Cards Season II（卡牌收藏第二季）",
    desc: "战斗赢卡包，收集英雄、宠物、装备卡，重复卡可与部落成员交换补齐图鉴；图鉴里新增部落排行榜。",
    category: "special",
    startDate: "2027-01-01",
    endDate: "2027-01-31",
    source: "Supercell 2027-01-01 Collector Chaos 赛季公告",
  },
  {
    id: "goblin-jan-2027",
    name: "哥布林建筑工 / 研究员",
    desc: "可雇哥布林建筑工帮忙升级建筑、哥布林研究员帮忙实验室研究；两次资源收集器加速期间还会再来一个哥布林建筑工。",
    category: "special",
    startDate: "2027-01-01",
    endDate: "2027-02-01",
    source: "Supercell 2027-01-01 Collector Chaos 赛季公告",
  },
  {
    id: "superdragon-jan-2027",
    name: "Super Dragon 迷你奖牌活动",
    desc: "8 本及以上可参加，赢奖牌在活动商店兑换；活动商店到 1 月 16 日关闭，别忘了花完奖牌。",
    category: "special",
    startDate: "2027-01-07",
    endDate: "2027-01-14",
    source: "Supercell 2027-01-01 Collector Chaos 赛季公告",
  },
  {
    id: "collector-boost-1-jan-2027",
    name: "资源收集器 4 倍加速（第一次）",
    desc: "8 本及以上，收集器产量变为平时的 4 倍；期间多一个哥布林建筑工。",
    category: "special",
    startDate: "2027-01-09",
    endDate: "2027-01-11",
    source: "Supercell 2027-01-01 Collector Chaos 赛季公告",
  },
  {
    id: "clan-rush-jan-2027",
    name: "Clan Rush（部落冲刺）",
    desc: "从主世界战斗、单人模式、收集器和战利品车收集金币换 Lost Crowns（收集 1000 金币得 1000 皇冠），与部落成员凑在一起共享奖励，跑满进度解锁装饰。",
    category: "special",
    startDate: "2027-01-14",
    endDate: "2027-01-19",
    source: "Supercell 2027-01-01 Collector Chaos 赛季公告",
  },
  {
    id: "mass-troop-jan-2027",
    name: "限时兵种：Giant Giant + Super Valkyrie",
    desc: "大军活动：24 小时内 Giant Giant 和 Super Valkyrie 作为额外兵力加入。",
    category: "special",
    startDate: "2027-01-18",
    endDate: "2027-01-19",
    source: "Supercell 2027-01-01 Collector Chaos 赛季公告",
  },
  {
    id: "collector-boost-2-jan-2027",
    name: "资源收集器 4 倍加速（第二次）",
    desc: "8 本及以上，收集器产量变为平时的 4 倍；期间多一个哥布林建筑工。",
    category: "special",
    startDate: "2027-01-23",
    endDate: "2027-01-25",
    source: "Supercell 2027-01-01 Collector Chaos 赛季公告",
  },
];

// ── UTC 日期工具（全部按 UTC 算，避免手机时区干扰） ──────────────────

const DAY_MS = 86400000;
const HOUR_MS = 3600000;

function pad(n: number): string {
  return n < 10 ? `0${n}` : String(n);
}

function isoOf(d: Date): string {
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
}

/** "2026-12-01" → 当天 00:00 UTC 的毫秒数 */
function parseDate(s: string): number {
  const parts = s.split("-").map(Number);
  return Date.UTC(parts[0], parts[1] - 1, parts[2]);
}

/** now 所在 UTC 日的 00:00 */
function utcDayMs(now: Date): number {
  return Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
}

function evStartMs(ev: GameEvent): number {
  return parseDate(ev.startDate) + (ev.startHourUtc ?? 0) * HOUR_MS;
}

/** 结束时刻（不含）：日期类 = 结束日次日 00:00 UTC；带小时的 = 结束日当天结束小时 */
function evEndMs(ev: GameEvent): number {
  if (ev.exactHours) return parseDate(ev.endDate) + (ev.endHourUtc ?? 0) * HOUR_MS;
  return parseDate(ev.endDate) + DAY_MS;
}

export function eventStatus(ev: GameEvent, now: Date): EventStatus {
  const t = now.getTime();
  if (t < evStartMs(ev)) return "upcoming";
  if (t >= evEndMs(ev)) return "ended";
  return "live";
}

/** 倒计时文案（日期类活动按整 UTC 日算，带小时的算到小时） */
export function countdownText(ev: GameEvent, now: Date): string {
  const st = eventStatus(ev, now);
  if (st === "ended") return "已结束";
  if (st === "upcoming") {
    if (ev.exactHours) {
      const hours = Math.ceil((evStartMs(ev) - now.getTime()) / HOUR_MS);
      if (hours < 48) return `${hours} 小时后开始`;
      return `${Math.ceil(hours / 24)} 天后开始`;
    }
    const days = Math.round((parseDate(ev.startDate) - utcDayMs(now)) / DAY_MS);
    return days <= 0 ? "即将开始" : `${days} 天后开始`;
  }
  // 进行中
  if (ev.startDate === ev.endDate) return "今天";
  if (ev.exactHours) {
    const hours = Math.floor((evEndMs(ev) - now.getTime()) / HOUR_MS);
    if (hours < 24) return `还剩 ${hours} 小时`;
    const days = Math.floor(hours / 24);
    return `还剩 ${days} 天 ${hours % 24} 小时`;
  }
  const days = Math.round((parseDate(ev.endDate) - utcDayMs(now)) / DAY_MS);
  return days <= 0 ? "今天结束" : `还剩 ${days} 天`;
}

/** "2026-12-01" → "12月1日" */
export function fmtDate(s: string): string {
  const parts = s.split("-").map(Number);
  return `${parts[1]}月${parts[2]}日`;
}

export function formatRange(ev: GameEvent): string {
  const s = fmtDate(ev.startDate);
  const e = fmtDate(ev.endDate);
  const range = s === e ? s : `${s} – ${e}`;
  return ev.exactHours ? `${range}（07:00 UTC）` : range;
}

// ── 固定规律（自动算） ────────────────────────────────────────────────

function goldPassEvent(now: Date): GameEvent {
  const y = now.getUTCFullYear();
  const m = now.getUTCMonth();
  const lastDay = new Date(Date.UTC(y, m + 1, 1) - DAY_MS);
  const monthKey = `${y}-${pad(m + 1)}`;
  const seasonNote =
    monthKey === CURRENT_SEASON.month
      ? `本月赛季 ${CURRENT_SEASON.nameZh}（${CURRENT_SEASON.nameEn}），专属皮肤 ${CURRENT_SEASON.goldPassSkin}。`
      : "";
  return {
    id: "gold-pass",
    name: `黄金通行证（${m + 1} 月赛季）`,
    desc: `每月 1 日开启新赛季：赛季奖励、进度加成与专属英雄皮肤。${seasonNote}`,
    category: "season",
    startDate: `${y}-${pad(m + 1)}-01`,
    endDate: isoOf(lastDay),
    source: "固定规律：每月 1 日 – 月底",
  };
}

function clanGamesEvent(now: Date): GameEvent {
  const y = now.getUTCFullYear();
  const m = now.getUTCMonth();
  return {
    id: "clan-games",
    name: "部落竞赛",
    desc: "每月 22–28 日：和部落成员一起做挑战，按档位领奖励。",
    category: "clan-games",
    startDate: `${y}-${pad(m + 1)}-22`,
    endDate: `${y}-${pad(m + 1)}-28`,
    source: "固定规律：每月 22–28 日",
  };
}

function raidWeekendEvent(now: Date): GameEvent {
  const dow = now.getUTCDay(); // 0 周日 … 6 周六
  const sinceFri = (dow + 2) % 7; // 距本周五的天数（周五=0）
  const friMid = utcDayMs(now) - sinceFri * DAY_MS;
  let friStart = friMid + 7 * HOUR_MS;
  let monEnd = friMid + 3 * DAY_MS + 7 * HOUR_MS;
  if (now.getTime() >= monEnd) {
    friStart += 7 * DAY_MS;
    monEnd += 7 * DAY_MS;
  }
  const fri = new Date(friStart);
  const mon = new Date(monEnd);
  const fmt = (d: Date) => `${d.getUTCMonth() + 1}月${d.getUTCDate()}日`;
  return {
    id: "raid-weekend",
    name: "突袭周末",
    desc: `本周突袭：${fmt(fri)} 07:00 – ${fmt(mon)} 07:00（UTC）。进攻部落都城各分区，赚突袭奖牌。`,
    category: "raid",
    startDate: isoOf(fri),
    endDate: isoOf(mon),
    source: "固定规律：每周五 07:00 UTC – 周一 07:00 UTC",
    exactHours: true,
    startHourUtc: 7,
    endHourUtc: 7,
  };
}

/** 下一个周几（target：1=周一，2=周二；当天就是当天） */
function nextWeekday(now: Date, target: number): Date {
  const delta = (target - now.getUTCDay() + 7) % 7;
  return new Date(utcDayMs(now) + delta * DAY_MS);
}

function weeklyEvents(now: Date): GameEvent[] {
  const mon = nextWeekday(now, 1);
  const tue = nextWeekday(now, 2);
  return [
    {
      id: "ranked-weekly",
      name: "排位赛",
      desc: "排位赛每周一刷新。",
      category: "weekly",
      startDate: isoOf(mon),
      endDate: isoOf(mon),
      source: "固定规律：每周一",
    },
    {
      id: "trader-weekly",
      name: "商人刷新",
      desc: "商人每周二刷新商品。",
      category: "weekly",
      startDate: isoOf(tue),
      endDate: isoOf(tue),
      source: "固定规律：每周二",
    },
  ];
}

// ── 合并：当月日历 ────────────────────────────────────────────────────

export function getCalendarEvents(now: Date): CalendarEvent[] {
  const monthStart = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1);
  const nextMonthStart = Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1);
  const all: GameEvent[] = [
    goldPassEvent(now),
    clanGamesEvent(now),
    raidWeekendEvent(now),
    ...weeklyEvents(now),
    ...JANUARY_2027_SPECIALS.filter((ev) => {
      const s = parseDate(ev.startDate);
      const e = parseDate(ev.endDate) + DAY_MS;
      return s < nextMonthStart && e > monthStart;
    }),
  ];
  // 按 id 去重（特辑优先于固定规律）
  const byId = new Map<string, GameEvent>();
  for (const ev of all) {
    if (!byId.has(ev.id)) byId.set(ev.id, ev);
  }
  const withStatus: CalendarEvent[] = Array.from(byId.values()).map((ev) => ({
    ...ev,
    status: eventStatus(ev, now),
    countdown: countdownText(ev, now),
  }));
  const order = { live: 0, upcoming: 1, ended: 2 } as const;
  withStatus.sort(
    (a, b) =>
      order[a.status] - order[b.status] ||
      parseDate(a.startDate) - parseDate(b.startDate) ||
      a.id.localeCompare(b.id)
  );
  return withStatus;
}
