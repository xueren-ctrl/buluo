/**
 * 阵型库：大本 15 / 16 / 17 / 18 / 19 精选阵型（国服分享码）
 * ==============================================
 * 阵型数据在 shared/layouts-data.ts（国服分享码，来源站核实）。
 * 15/16/17 本各 8 条（战争/打资源/冲杯/混合）；18/19 本各 6 条
 * （战争/打资源/冲杯，混合暂缺）。
 * 本页不依赖村庄数据也能用；若已上传村庄 JSON，
 * 默认按你的大本等级筛选。
 * 国服说明：阵型是国服“阵型分享码”（短码，THxx:HV/WB:…），
 * 点“复制分享码”后进游戏 → 导入阵型 → 粘贴分享码 → 搜索。
 * 国服和国际服阵型链接不互通，国际服链接（/en）国服粘了搜不到，
 * 所以本站只收国服码。有 shareCode 的显示“复制分享码”；
 * 只有 gameUrl（国服长链接）的显示“复制游戏链接”；都没有的
 * 只显示“去源站查看 / 复制”，绝不冒充一键进游戏。
 * 配图：有 image 的卡片顶部显示本地阵型预览图（点图或“预览阵型”
 * 打开全屏浮层看大图）；没图的条目保持纯文字卡片。
 */
"use client";

import { useEffect, useMemo, useState, useCallback } from "react";
import { TopNav } from "@/components/TopNav";
import { loadAll } from "@/lib/indexeddb";
import {
  LAYOUTS,
  LAYOUT_CATEGORIES,
  categoryMeta,
  type BaseLayout,
  type LayoutCategory,
} from "@/lib/layouts-data";
import type { VillageSnapshot } from "@/lib/types";

type ThFilter = "all" | "15" | "16" | "17" | "18" | "19";
type CatFilter = "all" | LayoutCategory;

const TH_OPTIONS: { value: ThFilter; label: string }[] = [
  { value: "all", label: "全部" },
  { value: "15", label: "15 本" },
  { value: "16", label: "16 本" },
  { value: "17", label: "17 本" },
  { value: "18", label: "18 本" },
  { value: "19", label: "19 本" },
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
  // 全屏预览浮层：null = 关闭；打开/关闭不碰 th/cat，筛选状态不变
  const [preview, setPreview] = useState<BaseLayout | null>(null);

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
      if (thLevel === 15 || thLevel === 16 || thLevel === 17 || thLevel === 18 || thLevel === 19) {
        setTh(String(thLevel) as ThFilter);
      }
      setThPrefilled(true);
    }
  }, [snapshot, thPrefilled]);

  // 预览打开时：按 Esc 关闭 + 锁住背后滚动
  useEffect(() => {
    if (!preview) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setPreview(null);
    };
    document.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [preview]);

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

  async function copyText(id: string, text: string) {
    setCopyError(null);
    try {
      await navigator.clipboard.writeText(text);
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
              精选 {LAYOUTS.length} 个阵型：大本 15 / 16 / 17 各 8 个（战争 / 打资源 / 冲杯 / 混合），
              18 / 19 本各 6 个（战争 / 打资源 / 冲杯，混合暂缺）。
              阵型是国服分享码：点“复制分享码”，进游戏 → 导入阵型 → 粘贴分享码 → 搜索，就能导入。
              分享码是作者在国服分享的，作者删阵后会失效，失效请去源站找替代。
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
                  {c.label}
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
              <p className="text-main text-sm font-medium">没有符合的阵型</p>
              <p className="text-muted text-xs mt-1">换个大本或类型筛选试试</p>
            </div>
          ) : (
            filtered.map((l) => {
              const meta = categoryMeta(l.category);
              const copied = copiedId === l.id;
              return (
                <article key={l.id} className="coc-card overflow-hidden">
                  {/* 有图：顶部缩略图（16/10），点图打开全屏预览 */}
                  {l.image && (
                    <button
                      type="button"
                      onClick={() => setPreview(l)}
                      className="block w-full relative"
                      aria-label={`预览阵型：${l.name}`}
                    >
                      <img
                        src={l.image}
                        alt={`${l.name} 阵型预览图`}
                        className="w-full object-cover block"
                        style={{ aspectRatio: "16 / 10" }}
                        loading="lazy"
                      />
                      <span className="absolute bottom-2 right-2 text-[11px] text-white bg-black/55 rounded px-2 py-0.5">
                        点击查看大图
                      </span>
                    </button>
                  )}
                  <div className="p-4">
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
                    {l.shareCode && (
                      <p className="text-[11px] mt-2 font-mono break-all bg-black/5 rounded px-2 py-1.5 text-sub">
                        <span className="text-muted">分享码：</span>
                        {l.shareCode}
                      </p>
                    )}
                    <div className="mt-3 flex gap-2">
                      {l.image && (
                        <button
                          type="button"
                          className="coc-btn-secondary text-xs shrink-0"
                          onClick={() => setPreview(l)}
                        >
                          预览阵型
                        </button>
                      )}
                      {l.shareCode ? (
                        <button
                          className="coc-btn text-xs flex-1"
                          onClick={() => copyText(l.id, l.shareCode!)}
                        >
                          {copied ? "已复制，去游戏里粘贴导入" : "复制分享码"}
                        </button>
                      ) : l.gameUrl ? (
                        <button
                          className="coc-btn text-xs flex-1"
                          onClick={() => copyText(l.id, l.gameUrl!)}
                        >
                          {copied ? "已复制，去游戏里打开导入" : "复制游戏链接"}
                        </button>
                      ) : (
                        <a
                          href={l.sourceUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="coc-btn-secondary text-xs flex-1 text-center"
                        >
                          去源站查看 / 复制
                        </a>
                      )}
                    </div>
                  </div>
                </article>
              );
            })
          )}
        </div>
      </main>

      {/* ======== 全屏预览浮层 ======== */}
      {preview && (
        <div
          className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-3"
          onClick={() => setPreview(null)}
        >
          <div
            className="coc-card max-w-2xl w-full max-h-[92vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-2 p-4 pb-0">
              <div className="flex items-center gap-1.5 flex-wrap min-w-0">
                <h2 className="text-main text-base font-bold">{preview.name}</h2>
                <span className="text-[11px] text-muted border border-[var(--border-light)] rounded px-1.5 py-0.5">
                  {preview.townHall} 本
                </span>
                <span className="text-[11px] text-muted border border-[var(--border-light)] rounded px-1.5 py-0.5">
                  {categoryMeta(preview.category).label}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setPreview(null)}
                className="coc-btn-secondary text-sm !py-1 !px-2.5 shrink-0"
                aria-label="关闭预览"
              >
                ✕
              </button>
            </div>
            {preview.image && (
              <div className="p-4 pb-0">
                <img
                  src={preview.image}
                  alt={`${preview.name} 阵型大图`}
                  className="w-full h-auto max-h-[62vh] object-contain bg-black rounded"
                />
              </div>
            )}
            <div className="p-4">
              <p className="text-sub text-xs leading-5">{preview.desc}</p>
              <p className="text-muted text-[11px] mt-1">
                来源：
                <a
                  href={preview.sourceUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="underline"
                >
                  {preview.source}
                </a>
              </p>
              {preview.shareCode && (
                <p className="text-[11px] mt-2 font-mono break-all bg-black/5 rounded px-2 py-1.5 text-sub">
                  <span className="text-muted">分享码：</span>
                  {preview.shareCode}
                </p>
              )}
              <div className="mt-3">
                {preview.shareCode ? (
                  <button
                    className="coc-btn text-xs w-full"
                    onClick={() => copyText(preview.id, preview.shareCode!)}
                  >
                    {copiedId === preview.id
                      ? "已复制，去游戏里粘贴导入"
                      : "复制分享码"}
                  </button>
                ) : preview.gameUrl ? (
                  <button
                    className="coc-btn text-xs w-full"
                    onClick={() => copyText(preview.id, preview.gameUrl!)}
                  >
                    {copiedId === preview.id
                      ? "已复制，去游戏里打开导入"
                      : "复制游戏链接"}
                  </button>
                ) : (
                  <a
                    href={preview.sourceUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="coc-btn-secondary text-xs w-full text-center"
                  >
                    去源站查看 / 复制
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
