/**
 * 活动日历：当月游戏活动一览（状态 + 倒计时）
 * ==============================================
 * 数据在 shared/events-data.ts：固定规律（赛季/部落竞赛/突袭周末/
 * 每周）由代码自动算，当月特别活动是核实过的日期数据。
 * 本页不依赖村庄数据也能用。
 * 倒计时说明：公告只给日期不给小时的活动，按当天 00:00 UTC 起算，
 * 具体小时以游戏内为准；突袭周末按官方 07:00 UTC 起止。
 * 国服活动时间以游戏内活动中心为准，如有出入以游戏内为准。
 */
"use client";

import { useEffect, useMemo, useState } from "react";
import { TopNav } from "@/components/TopNav";
import {
  CURRENT_SEASON,
  CATEGORY_META,
  getCalendarEvents,
  formatRange,
  type CalendarEvent,
  type EventStatus,
} from "@/lib/events-data";

const STATUS_META: Record<EventStatus, { label: string; cls: string }> = {
  live: {
    label: "进行中",
    cls: "bg-[var(--color-success-bg)] text-[var(--color-success)]",
  },
  upcoming: {
    label: "即将开始",
    cls: "bg-[var(--color-warning-bg)] text-[var(--color-warning)]",
  },
  ended: {
    label: "已结束",
    cls: "bg-[var(--divider)] text-[var(--text-muted)]",
  },
};

function StatusPill({ ev }: { ev: CalendarEvent }) {
  const m = STATUS_META[ev.status];
  const text = ev.status === "ended" ? m.label : `${m.label} · ${ev.countdown}`;
  return (
    <span
      className={`text-[10px] px-1.5 py-0.5 rounded-full font-semibold shrink-0 ${m.cls}`}
    >
      {text}
    </span>
  );
}

function EventCard({ ev }: { ev: CalendarEvent }) {
  const meta = CATEGORY_META[ev.category];
  return (
    <article className="coc-card p-4">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-main text-sm font-bold">
            {meta.emoji} {ev.name}
          </p>
          <p className="text-muted text-[11px] mt-0.5">
            {meta.label} · {formatRange(ev)}
          </p>
        </div>
        <StatusPill ev={ev} />
      </div>
      <p className="text-sub text-xs leading-5 mt-2">{ev.desc}</p>
      <p className="text-muted text-[11px] mt-2">来源：{ev.source}</p>
    </article>
  );
}

function GroupSection({
  title,
  events,
}: {
  title: string;
  events: CalendarEvent[];
}) {
  if (events.length === 0) return null;
  return (
    <section>
      <h2 className="text-main text-sm font-bold mb-2">
        {title}（{events.length}）
      </h2>
      <div className="flex flex-col gap-3">
        {events.map((ev) => (
          <EventCard key={ev.id} ev={ev} />
        ))}
      </div>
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
  const monthLabel = `${now.getUTCFullYear()} 年 ${now.getUTCMonth() + 1} 月`;

  return (
    <>
      <TopNav title="活动日历" />
      <main className="min-h-screen px-3 py-5 md:px-6 md:py-8 max-w-2xl mx-auto app-shell">
        <div className="flex flex-col gap-4">
          {/* ======== 说明 ======== */}
          <section className="coc-card p-4">
            <p className="text-main text-sm font-bold">
              📅 {monthLabel}活动
            </p>
            <p className="text-sub text-xs leading-5 mt-1">
              本月赛季：{CURRENT_SEASON.nameZh}（{CURRENT_SEASON.nameEn}），
              黄金通行证专属皮肤 {CURRENT_SEASON.goldPassSkin}。
              赛季、部落竞赛、突袭周末和每周活动按固定规律自动算；
              当月特别活动按 Supercell 每月赛季公告核实后更新。
            </p>
            <p className="text-muted text-[11px] mt-2">
              数据来源：{CURRENT_SEASON.source}；每月初随新赛季公告更新。
            </p>
          </section>

          <GroupSection title="进行中" events={live} />
          <GroupSection title="即将开始" events={upcoming} />
          <GroupSection title="已结束" events={ended} />

          {/* ======== 口径说明 ======== */}
          <section className="coc-card p-4">
            <p className="text-muted text-[11px] leading-5">
              倒计时口径：官方公告只给日期不给小时的活动，按当天 00:00 UTC
              起算，具体小时以游戏内为准；突袭周末按官方 07:00 UTC 起止。
              国服活动时间以游戏内活动中心为准，如有出入以游戏内为准。
            </p>
          </section>
        </div>
      </main>
    </>
  );
}
