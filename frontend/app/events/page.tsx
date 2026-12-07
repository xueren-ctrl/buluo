/**
 * 活动日历：当月游戏活动一览（状态 + 倒计时）
 * ==============================================
 * 数据在 shared/events-data.ts：固定规律（赛季/部落竞赛/突袭周末/
 * 每周）由代码自动算，当月特别活动是核实过的日期数据。
 * 本页不依赖村庄数据也能用。
 * 倒计时说明：公告只给日期不给小时的活动，按当天 00:00 UTC 起算，
 * 具体小时以游戏内为准；突袭周末按官方 07:00 UTC 起止。
 * 国服活动时间以游戏内活动中心为准，如有出入以游戏内为准。
 *
 * 表现层（2026-12-07 卡片式重设计）：
 *  - 进行中：大卡片 + 类别主色 + 大号倒计时数字 + 进行中进度条；
 *    剩余时间最短的进行中项置顶放大（紫色渐变品牌卡）。
 *  - 即将开始：紧凑横排，倒计时次要显示。
 *  - 已结束：灰色折叠区，默认收起。
 *  - 图标只用能对上号的真实游戏原图（金券→储金罐、联赛→部落城堡），
 *    对不上的用类别色块 + 首字，不硬贴 emoji、不现编图片。
 */
"use client";

import { useEffect, useMemo, useState } from "react";
import { TopNav } from "@/components/TopNav";
import { ItemIcon } from "@/components/ItemIcon";
import {
  CURRENT_SEASON,
  CATEGORY_META,
  getCalendarEvents,
  formatRange,
  type CalendarEvent,
  type EventCategory,
  type EventStatus,
} from "@/lib/events-data";

/* ── 类别视觉：主色（沿用 App 主题色）+ 真实游戏图标（只映射能对上号的） ── */
const CATEGORY_STYLE: Record<
  EventCategory,
  { color: string; icon: string | null; iconEmoji: string }
> = {
  // 黄金通行证 → 储金罐（金色）
  season: { color: "var(--color-gold)", icon: "/icons/items/1000005.png", iconEmoji: "🏦" },
  // 部落联赛 → 部落城堡（部落战争）
  cwl: { color: "var(--color-danger)", icon: "/icons/items/1000014.png", iconEmoji: "🏰" },
  "clan-games": { color: "var(--color-success)", icon: null, iconEmoji: "🎯" },
  craft: { color: "var(--color-countdown)", icon: null, iconEmoji: "🔨" },
  raid: { color: "#6D28D9", icon: null, iconEmoji: "🏰" },
  weekly: { color: "var(--color-warning)", icon: null, iconEmoji: "🔄" },
  special: { color: "var(--color-gold-light)", icon: null, iconEmoji: "✨" },
};

const DAY_MS = 86400000;
const HOUR_MS = 3600000;

/** "2026-12-01" → 当天 00:00 UTC 的毫秒数（仅用于本页进度条/排序展示） */
function parseDateMs(s: string): number {
  const p = s.split("-").map(Number);
  return Date.UTC(p[0], p[1] - 1, p[2]);
}

function evStartMs(ev: CalendarEvent): number {
  return parseDateMs(ev.startDate) + (ev.startHourUtc ?? 0) * HOUR_MS;
}

function evEndMs(ev: CalendarEvent): number {
  if (ev.exactHours) return parseDateMs(ev.endDate) + (ev.endHourUtc ?? 0) * HOUR_MS;
  return parseDateMs(ev.endDate) + DAY_MS;
}

/** 进行中进度（0–1），已过时间 / 总时长 */
function progressOf(ev: CalendarEvent, now: Date): number | null {
  const s = evStartMs(ev);
  const e = evEndMs(ev);
  if (e <= s) return null;
  return Math.min(1, Math.max(0, (now.getTime() - s) / (e - s)));
}

/** 剩余毫秒（进行中按结束算，即将开始按开始算），用于“最急的”排序 */
function remainingMs(ev: CalendarEvent, now: Date): number {
  return ev.status === "live" ? evEndMs(ev) - now.getTime() : evStartMs(ev) - now.getTime();
}

/** 把倒计时文案拆成大数字 + 单位（仅解析 events-data.ts 已有的几种文案） */
function parseCountdown(
  c: string
): { big: string; unit: string; sub: string } {
  let m = c.match(/^还剩 (\d+) 天(?: (\d+) 小时)?$/);
  if (m) return { big: m[1], unit: "天", sub: m[2] ? `${m[2]} 小时` : "" };
  m = c.match(/^还剩 (\d+) 小时$/);
  if (m) return { big: m[1], unit: "小时", sub: "" };
  if (c === "今天结束" || c === "今天") return { big: "今天", unit: "", sub: "" };
  m = c.match(/^(\d+) 天后开始$/);
  if (m) return { big: m[1], unit: "天", sub: "后开始" };
  m = c.match(/^(\d+) 小时后开始$/);
  if (m) return { big: m[1], unit: "小时", sub: "后开始" };
  if (c === "即将开始") return { big: "即将", unit: "", sub: "开始" };
  return { big: c, unit: "", sub: "" };
}

/** 类别图标块：有真实游戏图标就用原图，没有就用类别色块 + 首字 */
function CategoryTile({
  ev,
  size,
}: {
  ev: CalendarEvent;
  size: number;
}) {
  const st = CATEGORY_STYLE[ev.category];
  const meta = CATEGORY_META[ev.category];
  if (st.icon) {
    return (
      <span
        className="coc-icon-tile shrink-0 overflow-hidden"
        style={{ width: size, height: size }}
      >
        <ItemIcon
          iconSrc={st.icon}
          emoji={st.iconEmoji}
          className="block h-full w-full"
        />
      </span>
    );
  }
  return (
    <span
      className="shrink-0 flex items-center justify-center rounded-xl font-black text-white"
      style={{
        width: size,
        height: size,
        fontSize: size * 0.42,
        background: `linear-gradient(150deg, ${st.color}, ${st.color})`,
      }}
      aria-hidden
    >
      {meta.label.charAt(0)}
    </span>
  );
}

function ProgressBar({
  value,
  color,
  track,
}: {
  value: number;
  color: string;
  track: string;
}) {
  return (
    <div
      className="h-2 rounded-full overflow-hidden"
      style={{ background: track }}
    >
      <div
        className="h-full rounded-full"
        style={{ width: `${Math.round(value * 100)}%`, background: color }}
      />
    </div>
  );
}

function LiveBadge() {
  return (
    <span className="inline-flex items-center gap-1.5 text-[11px] font-bold px-2 py-0.5 rounded-full bg-[var(--color-success-bg)] text-[var(--color-success)]">
      <span className="w-2 h-2 rounded-full bg-[#4A8C28] animate-pulse" />
      进行中
    </span>
  );
}

/* ── 置顶放大卡：剩余时间最短的进行中项（无进行中时取最近的即将开始项） ── */
function FeaturedCard({ ev, now }: { ev: CalendarEvent; now: Date }) {
  const meta = CATEGORY_META[ev.category];
  const cd = parseCountdown(ev.countdown);
  const isLive = ev.status === "live";
  const p = isLive ? progressOf(ev, now) : null;
  return (
    <article
      className="rounded-[14px] overflow-hidden text-white"
      style={{
        background: "linear-gradient(135deg, #8B5CF6 0%, #6D28D9 100%)",
        boxShadow: "var(--shadow-card)",
      }}
    >
      <div className="p-4">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold px-2 py-0.5 rounded-full bg-white/20">
            <span className="w-2 h-2 rounded-full bg-[#7CE38B] animate-pulse" />
            {isLive ? "进行中" : "即将开始"} · {meta.label}
          </span>
          <span className="text-[11px] text-white/70">{formatRange(ev)}</span>
        </div>
        <div className="flex items-end justify-between gap-3 mt-3">
          <h2 className="text-xl font-black leading-7 min-w-0">{ev.name}</h2>
          <CategoryTile ev={ev} size={52} />
        </div>
        {/* 大号倒计时 */}
        <div className="flex items-baseline gap-1.5 mt-1">
          {isLive && cd.big !== "今天" && (
            <span className="text-[11px] text-white/70">还剩</span>
          )}
          <span className="text-6xl font-black leading-none tracking-tight">
            {cd.big}
          </span>
          {cd.unit && (
            <span className="text-xl font-bold">{cd.unit}</span>
          )}
          {cd.sub && <span className="text-sm text-white/80">{cd.sub}</span>}
        </div>
        {/* 进度条 */}
        {p !== null && (
          <div className="mt-4">
            <ProgressBar value={p} color="#E0C488" track="rgba(255,255,255,0.25)" />
            <p className="text-[11px] text-white/70 mt-1.5">
              已过 {Math.round(p * 100)}%
            </p>
          </div>
        )}
        <p className="text-[12px] leading-5 text-white/85 mt-3 line-clamp-2">
          {ev.desc}
        </p>
      </div>
    </article>
  );
}

/* ── 进行中大卡 ── */
function LiveCard({ ev, now }: { ev: CalendarEvent; now: Date }) {
  const meta = CATEGORY_META[ev.category];
  const st = CATEGORY_STYLE[ev.category];
  const cd = parseCountdown(ev.countdown);
  const p = progressOf(ev, now);
  return (
    <article
      className="coc-card p-4"
      style={{ borderTop: `4px solid ${st.color}` }}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <CategoryTile ev={ev} size={52} />
          <div className="min-w-0">
            <p className="text-main text-base font-bold leading-6">{ev.name}</p>
            <p className="text-muted text-[11px] mt-0.5">
              {meta.label} · {formatRange(ev)}
            </p>
          </div>
        </div>
        <div className="text-right shrink-0">
          {cd.big !== "今天" && (
            <p className="text-[11px] text-muted">还剩</p>
          )}
          <p
            className="leading-none font-black"
            style={{ color: st.color, fontSize: 32 }}
          >
            {cd.big}
            {cd.unit && (
              <span className="text-base font-bold ml-0.5">{cd.unit}</span>
            )}
          </p>
          {cd.sub && (
            <p className="text-[11px] text-muted mt-0.5">{cd.sub}</p>
          )}
        </div>
      </div>
      <div className="flex items-center justify-between gap-2 mt-3">
        <LiveBadge />
        {p !== null && (
          <span className="text-[11px] text-muted">已过 {Math.round(p * 100)}%</span>
        )}
      </div>
      {p !== null && (
        <div className="mt-2">
          <ProgressBar
            value={p}
            color={st.color}
            track="var(--bg-panel-alt)"
          />
        </div>
      )}
      <p className="text-sub text-xs leading-5 mt-2.5 line-clamp-2">{ev.desc}</p>
    </article>
  );
}

/* ── 即将开始：紧凑横排 ── */
function UpcomingRow({ ev }: { ev: CalendarEvent }) {
  const meta = CATEGORY_META[ev.category];
  const st = CATEGORY_STYLE[ev.category];
  return (
    <div className="coc-card px-3 py-2.5 flex items-center gap-3">
      <span
        className="w-2.5 h-2.5 rounded-full shrink-0"
        style={{ background: st.color }}
        aria-hidden
      />
      <div className="min-w-0 flex-1">
        <p className="text-main text-sm font-bold leading-5 truncate">{ev.name}</p>
        <p className="text-muted text-[11px] leading-4">
          {meta.label} · {formatRange(ev)}
        </p>
      </div>
      <span
        className="text-sm font-bold shrink-0"
        style={{ color: st.color }}
      >
        {ev.countdown}
      </span>
    </div>
  );
}

/* ── 已结束：灰色折叠区，默认收起 ── */
function EndedSection({ events }: { events: CalendarEvent[] }) {
  const [open, setOpen] = useState(false);
  if (events.length === 0) return null;
  return (
    <section className="coc-card overflow-hidden opacity-80">
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between px-4 py-3"
      >
        <span className="text-sub text-sm font-bold">
          已结束（{events.length}）
        </span>
        <span
          className={`transition-transform duration-200 text-xs text-muted ${
            open ? "rotate-180" : ""
          }`}
        >
          ▼
        </span>
      </button>
      {open && (
        <div className="px-4 pb-3 flex flex-col gap-2">
          {events.map((ev) => (
            <div
              key={ev.id}
              className="flex items-center justify-between gap-2 border-t border-[var(--divider)] pt-2"
            >
              <p className="text-muted text-sm truncate">{ev.name}</p>
              <span className="text-muted text-[11px] shrink-0">
                {formatRange(ev)} · 已结束
              </span>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

export default function EventsPage() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = window.setInterval(() => setNow(new Date()), 60000);
    return () => window.clearInterval(t);
  }, []);

  const events = useMemo(() => getCalendarEvents(now), [now]);
  const live = useMemo(() => events.filter((e) => e.status === "live"), [events]);
  const upcoming = useMemo(
    () => events.filter((e) => e.status === "upcoming"),
    [events]
  );
  const ended = useMemo(
    () => events.filter((e) => e.status === "ended"),
    [events]
  );

  /* 置顶：剩余时间最短的进行中项；没有进行中就取最近的即将开始项 */
  const featured = useMemo(() => {
    if (live.length > 0) {
      return [...live].sort((a, b) => remainingMs(a, now) - remainingMs(b, now))[0];
    }
    if (upcoming.length > 0) {
      return [...upcoming].sort((a, b) => remainingMs(a, now) - remainingMs(b, now))[0];
    }
    return null;
  }, [live, upcoming, now]);
  const restLive = useMemo(
    () => (featured ? live.filter((e) => e.id !== featured.id) : live),
    [live, featured]
  );
  const monthLabel = `${now.getUTCFullYear()} 年 ${now.getUTCMonth() + 1} 月`;

  return (
    <>
      <TopNav title="活动日历" />
      <main className="min-h-screen px-3 py-5 md:px-6 md:py-8 max-w-2xl mx-auto app-shell">
        <div className="flex flex-col gap-4">
          {/* ======== 赛季横条 ======== */}
          <div
            className="rounded-[14px] px-4 py-2.5"
            style={{
              background:
                "linear-gradient(90deg, var(--color-gold-light), var(--color-gold))",
              boxShadow: "var(--shadow-card)",
            }}
          >
            <p className="text-sm font-bold" style={{ color: "#2D2410" }}>
              {monthLabel} · {CURRENT_SEASON.nameZh}赛季
              <span className="font-normal opacity-80">
                {" "}
                — 黄金通行证专属皮肤：{CURRENT_SEASON.goldPassSkin}
              </span>
            </p>
          </div>

          {/* ======== 置顶大卡 ======== */}
          {featured && <FeaturedCard ev={featured} now={now} />}

          {/* ======== 进行中 ======== */}
          {restLive.length > 0 && (
            <section>
              <h2 className="text-main text-sm font-bold mb-2">
                进行中（{restLive.length}）
              </h2>
              <div className="flex flex-col gap-3">
                {restLive.map((ev) => (
                  <LiveCard key={ev.id} ev={ev} now={now} />
                ))}
              </div>
            </section>
          )}

          {/* ======== 即将开始 ======== */}
          {upcoming.length > 0 && (
            <section>
              <h2 className="text-main text-sm font-bold mb-2">
                即将开始（{upcoming.length}）
              </h2>
              <div className="flex flex-col gap-2">
                {upcoming.map((ev) => (
                  <UpcomingRow key={ev.id} ev={ev} />
                ))}
              </div>
            </section>
          )}

          {/* ======== 已结束（默认收起） ======== */}
          <EndedSection events={ended} />

          {/* ======== 口径说明 ======== */}
          <p className="text-muted text-[11px] leading-5 px-1">
            数据来源：{CURRENT_SEASON.source}；每月初随新赛季公告更新。
            倒计时口径：官方公告只给日期不给小时的活动，按当天 00:00 UTC
            起算，具体小时以游戏内为准；突袭周末按官方 07:00 UTC 起止。
            国服活动时间以游戏内活动中心为准，如有出入以游戏内为准。
          </p>
        </div>
      </main>
    </>
  );
}
