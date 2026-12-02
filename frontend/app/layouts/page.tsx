/**
 * 阵型库：大本 15 / 16 / 17 精选阵型
 * ==================================
 * 阵型数据在 shared/layouts-data.ts（来源站核实过的游戏内链接，
 * 或来源站阵型页）。本页不依赖村庄数据也能用；若已上传村庄 JSON，
 * 默认按你的大本等级筛选。
 * 诚实标注：有 gameUrl 的显示“复制游戏链接”；没有的只显示
 * “去源站查看 / 复制”，绝不冒充一键进游戏。
 */
"use client";

import { useEffect, useMemo, useState, useCallback } from "react";
import { TopNav } from "@/components/TopNav";
import { loadAll } from "@/lib/indexeddb";
import {
  LAYOUTS,
  LAYOUT_CATEGORIES,
  categoryMeta,
  type LayoutCategory,
} from "@/lib/layouts-data";
import type { VillageSnapshot } from "@/lib/types";

type ThFilter = "all" | "15" | "16" | "17";
type CatFilter = "all" | LayoutCategory;

const TH_OPTIONS: { value: ThFilter; label: string }[] = [
  { value: "all", label: "全部" },
  { value: "15", label: "15 本" },
  { value: "16", label: "16 本" },
  { value: "17", label: "17 本" },
];

function Chip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className={
        active
          ? "coc-btn text-xs !py-1.5 !px-3 whitespace-nowrap shrink-0"
          : "coc-btn-secondary text-xs !py-1.5 !px-3 whitespace-nowrap shrink-0"
      }
    >
      {children}
    </button>
  );
}

export default function LayoutsPage() {
  const [snapshot, setSnapshot] = useState<VillageSnapshot | null>(null);
  const [th, setTh] = useState<ThFilter>("all");
  const [cat, setCat] = useState<CatFilter>("all");
  const [thPrefilled, setThPrefilled] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [copyError, setCopyError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      const all = await loadAll();
      setSnapshot(all.village?.snapshot ?? null);
    } catch (e) {
      console.error(e);
    }
  }, []);

  useEffect(() => {
    refresh();
    const handler = () => refresh();
    window.addEventListener("coc-account-switched", handler);
    return () => window.removeEventListener("coc-account-switched", handler);
  }, [refresh]);

  // 有村庄数据时，按你的大本等级默认筛选（只做一次，用户可手动改）
  useEffect(() => {
    if (snapshot && !thPrefilled) {
      const thLevel = snapshot.items.find((i) => i.scId === 1000001)?.currentLevel;
      if (thLevel === 15 || thLevel === 16 || thLevel === 17) {
        setTh(String(thLevel) as ThFilter);
      }
      setThPrefilled(true);
    }
  }, [snapshot, thPrefilled]);

  const filtered = useMemo(
    () =>
      LAYOUTS.filter(
        (l) =>
          (th === "all" || l.townHall === Number(th)) &&
          (cat === "all" || l.category === cat)
      ),
    [th, cat]
  );

  const myTh = snapshot?.items.find((i) => i.scId === 1000001)?.currentLevel;

  async function copyGameLink(id: string, gameUrl: string) {
    setCopyError(null);
    try {
      await navigator.clipboard.writeText(gameUrl);
      setCopiedId(id);
      window.setTimeout(() => {
        setCopiedId((cur) => (cur === id ? null : cur));
      }, 2500);
    } catch {
      setCopyError("复制失败：浏览器不允许直接复制，请点卡片下的来源链接，在源站复制。");
    }
  }

  return (
    <>
      <TopNav title="阵型库" />
      <main className="min-h-screen px-3 py-5 md:px-6 md:py-8 max-w-2xl mx-auto app-shell">
        <div className="flex flex-col gap-4">
          {/* ======== 说明 ======== */}
          <section className="coc-card p-4">
            <p className="text-sub text-xs leading-5">
              精选 24 个阵型，大本 15 / 16 / 17 × 战争 / 打资源 / 冲杯 / 混合。
              游戏链接是 2026-12-02 在来源站复制按钮上点开核实过的，点复制后打开部落冲突导入。
              链接是作者分享的，作者删阵后会失效，失效请去源站找替代。
            </p>
            {myTh ? (
              <p className="text-muted text-[11px] mt-2">
                你的大本是 {myTh} 级，已默认筛出该等级阵型，可手动切换。
              </p>
            ) : (
              <p className="text-muted text-[11px] mt-2">
                未检测到村庄数据（先在首页上传村庄 JSON 会自动按你的大本筛选）。
              </p>
            )}
          </section>

          {/* ======== 筛选 ======== */}
          <section className="coc-card p-4">
            <div className="flex items-center gap-1.5 overflow-x-auto mb-2">
              <span className="text-xs text-sub shrink-0">大本：</span>
              {TH_OPTIONS.map((o) => (
                <Chip key={o.value} active={th === o.value} onClick={() => setTh(o.value)}>
                  {o.label}
                </Chip>
              ))}
            </div>
            <div className="flex items-center gap-1.5 overflow-x-auto">
              <span className="text-xs text-sub shrink-0">类型：</span>
              <Chip active={cat === "all"} onClick={() => setCat("all")}>
                全部
              </Chip>
              {LAYOUT_CATEGORIES.map((c) => (
                <Chip
                  key={c.value}
                  active={cat === c.value}
                  onClick={() => setCat(c.value)}
                >
                  {c.emoji} {c.label}
                </Chip>
              ))}
            </div>
            <p className="text-muted text-[11px] mt-3">共 {filtered.length} 个阵型</p>
          </section>

          {copyError && (
            <div className="rounded-lg bg-[var(--color-danger-bg)] border border-[var(--color-danger)] p-3 text-xs text-danger leading-5">
              {copyError}
            </div>
          )}

          {/* ======== 阵型列表 ======== */}
          {filtered.length === 0 ? (
            <div className="coc-card p-8 text-center">
              <p className="text-3xl mb-2">🏰</p>
              <p className="text-main text-sm font-medium">没有符合的阵型</p>
              <p className="text-muted text-xs mt-1">换个大本或类型筛选试试</p>
            </div>
          ) : (
            filtered.map((l) => {
              const meta = categoryMeta(l.category);
              const copied = copiedId === l.id;
              return (
                <article key={l.id} className="coc-card p-4">
                  <div className="flex items-start gap-3">
                    <span className="coc-icon-tile text-2xl w-11 h-11 flex items-center justify-center shrink-0">
                      {meta.emoji}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <h2 className="text-main text-sm font-bold">{l.name}</h2>
                        <span className="text-[11px] text-muted border border-[var(--border-light)] rounded px-1.5 py-0.5">
                          {l.townHall} 本
                        </span>
                        <span className="text-[11px] text-muted border border-[var(--border-light)] rounded px-1.5 py-0.5">
                          {meta.label}
                        </span>
                      </div>
                      <p className="text-sub text-xs mt-1 leading-5">{l.desc}</p>
                      <p className="text-muted text-[11px] mt-1">
                        来源：
                        <a
                          href={l.sourceUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="underline"
                        >
                          {l.source}
                        </a>
                      </p>
                    </div>
                  </div>
                  <div className="mt-3">
                    {l.gameUrl ? (
                      <button
                        className="coc-btn text-xs w-full"
                        onClick={() => copyGameLink(l.id, l.gameUrl!)}
                      >
                        {copied ? "✓ 已复制，去游戏里打开导入" : "📋 复制游戏链接"}
                      </button>
                    ) : (
                      <a
                        href={l.sourceUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="coc-btn-secondary text-xs w-full"
                      >
                        🔗 去源站查看 / 复制
                      </a>
                    )}
                  </div>
                </article>
              );
            })
          )}
        </div>
      </main>
    </>
  );
}
