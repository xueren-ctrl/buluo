/**
 * 配兵推荐：大本 15 / 16 / 17 主流配兵，一键复制 CopyArmy 链接
 * ============================================================
 * 配兵数据在 shared/armies-data.ts（11 支，来源页公布的链接原文照抄，
 * 组成是链接反向解码后写进文件的，核对脚本 /tmp/verify-armies.mjs）。
 * 本页不依赖村庄数据也能用；若已上传村庄 JSON，
 * 默认按你的大本等级筛选，并按你的兵种/法术/英雄等级打标记。
 * 点“复制配兵链接”后进游戏打开链接（或在浏览器里打开），
 * 游戏会弹出“将军队保存为新配置”，确认即保存（用户 2026-12-07
 * 国服实测可用）。
 * 标记口径（只按导出快照里实际有的等级判断）：
 * - 全部练到了 →“可直接用”；
 * - 超级兵种本体已解锁、但须在游戏内强化 → 列为“需强化”，
 *   不算缺（快照里没有超级兵种是否强化的信息，不假装知道）；
 * - 没解锁的兵种/法术/英雄 → 列为缺的项。
 * - 不判断：攻城机器（车间等级另算）、援军（找部落要）、
 *   宠物和装备搭配（导出里没有英雄当前带的宠物/装备信息）。
 */
"use client";

import { useEffect, useMemo, useState, useCallback } from "react";
import { TopNav } from "@/components/TopNav";
import { loadAll } from "@/lib/indexeddb";
import {
  ARMIES,
  ARMY_PURPOSES,
  difficultyLabel,
  purposeLabel,
  type Army,
  type ArmyPurpose,
} from "@/lib/armies-data";
import type { VillageSnapshot } from "@/lib/types";

type ThFilter = "all" | "15" | "16" | "17";
type PurposeFilter = "all" | ArmyPurpose;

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

/** 按快照等级判断一支配兵能不能直接用（只查兵种/法术/英雄等级） */
function checkAvailability(
  a: Army,
  levels: Map<number, number>
): { missing: string[]; needsBoost: string[] } {
  const missing: string[] = [];
  const needsBoost: string[] = [];
  const has = (scId: number) => (levels.get(scId) ?? 0) >= 1;
  for (const t of a.troops) {
    if (t.isSiege) continue;
    if (t.superBase) {
      if (has(4000000 + t.superBase.linkId)) needsBoost.push(t.name);
      else missing.push(t.name);
    } else if (!has(4000000 + t.linkId)) {
      missing.push(t.name);
    }
  }
  for (const s of a.spells) {
    if (!has(26000000 + s.linkId)) missing.push(s.name);
  }
  for (const h of a.heroes) {
    if (!has(28000000 + h.linkId)) missing.push(h.name);
  }
  return { missing, needsBoost };
}

export default function ArmiesPage() {
  const [snapshot, setSnapshot] = useState<VillageSnapshot | null>(null);
  const [th, setTh] = useState<ThFilter>("all");
  const [purpose, setPurpose] = useState<PurposeFilter>("all");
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

  // 快照等级表：scId -> 最高等级（同一 scId 有多条时取最高）
  const levels = useMemo(() => {
    const m = new Map<number, number>();
    if (!snapshot) return m;
    for (const item of snapshot.items) {
      const cur = m.get(item.scId) ?? 0;
      if (item.currentLevel > cur) m.set(item.scId, item.currentLevel);
    }
    return m;
  }, [snapshot]);

  const filtered = useMemo(
    () =>
      ARMIES.filter(
        (a) =>
          (th === "all" || a.townHall === Number(th)) &&
          (purpose === "all" || a.purposes.includes(purpose))
      ),
    [th, purpose]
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
      setCopyError("复制失败：浏览器不允许直接复制，请长按卡片下的链接手动复制。");
    }
  }

  return (
    <>
      <TopNav title="配兵推荐" />
      <main className="min-h-screen px-3 py-5 md:px-6 md:py-8 max-w-2xl mx-auto app-shell">
        <div className="flex flex-col gap-4">
          {/* ======== 说明 ======== */}
          <section className="coc-card p-4">
            <p className="text-sub text-xs leading-5">
              精选 {ARMIES.length} 支配兵：大本 17 各 5 支，16 / 15 本各 3 支，
              全部来自 Blueprint CoC 的三星打法攻略，主攻部落战；
              17 本 5 支在传奇杯实测过，可兼冲杯。
              点“复制配兵链接”，进游戏打开链接就能保存整支军队。
            </p>
            {myTh ? (
              <p className="text-muted text-[11px] mt-2">
                你的大本是 {myTh} 级，已默认筛出该等级配兵，可手动切换。
                标记按你上传的村庄快照算：只看兵种/法术/英雄等级，
                攻城机器、援军、宠物和装备搭配不参与判断。
              </p>
            ) : (
              <p className="text-muted text-[11px] mt-2">
                未检测到村庄数据（先在首页上传村庄 JSON，会自动按你的大本筛选，
                并标出每支配兵能不能直接用）。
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
              <span className="text-xs text-sub shrink-0">用途：</span>
              <Chip active={purpose === "all"} onClick={() => setPurpose("all")}>
                全部
              </Chip>
              {ARMY_PURPOSES.map((p) => (
                <Chip
                  key={p.value}
                  active={purpose === p.value}
                  onClick={() => setPurpose(p.value)}
                >
                  {p.label}
                </Chip>
              ))}
            </div>
            <p className="text-muted text-[11px] mt-3">共 {filtered.length} 支配兵</p>
          </section>

          {copyError && (
            <div className="rounded-lg bg-[var(--color-danger-bg)] border border-[var(--color-danger)] p-3 text-xs text-danger leading-5">
              {copyError}
            </div>
          )}

          {/* ======== 配兵列表 ======== */}
          {filtered.length === 0 ? (
            <div className="coc-card p-8 text-center">
              <p className="text-main text-sm font-medium">没有符合的配兵</p>
              <p className="text-muted text-xs mt-1">换个大本或用途筛选试试</p>
            </div>
          ) : (
            filtered.map((a) => {
              const copied = copiedId === a.id;
              const avail = snapshot ? checkAvailability(a, levels) : null;
              const troops = a.troops.filter((t) => !t.isSiege);
              const sieges = a.troops.filter((t) => t.isSiege);
              const ccTroops = a.ccTroops.filter((t) => !t.isSiege);
              const ccSieges = a.ccTroops.filter((t) => t.isSiege);
              return (
                <article key={a.id} className="coc-card p-4">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <h2 className="text-main text-sm font-bold">{a.name}</h2>
                    <span className="text-[11px] text-muted border border-[var(--border-light)] rounded px-1.5 py-0.5">
                      {a.townHall} 本
                    </span>
                    {a.purposes.map((p) => (
                      <span
                        key={p}
                        className="text-[11px] text-muted border border-[var(--border-light)] rounded px-1.5 py-0.5"
                      >
                        {purposeLabel(p)}
                      </span>
                    ))}
                    <span className="text-[11px] text-muted border border-[var(--border-light)] rounded px-1.5 py-0.5">
                      难度：{difficultyLabel(a.difficulty)}
                    </span>
                  </div>
                  <p className="text-sub text-xs mt-1 leading-5">{a.desc}</p>

                  {/* 可用性标记（有村庄数据时才显示） */}
                  {avail && (
                    <div className="mt-2">
                      {avail.missing.length === 0 && avail.needsBoost.length === 0 ? (
                        <p className="text-xs font-bold text-[var(--color-success)]">
                          ✅ 可直接用
                        </p>
                      ) : avail.missing.length === 0 ? (
                        <p className="text-xs leading-5">
                          <span className="font-bold text-[var(--color-success)]">
                            ✅ 可直接用
                          </span>
                          <span className="text-sub">
                            （需先在游戏内强化：{avail.needsBoost.join("、")}）
                          </span>
                        </p>
                      ) : (
                        <p className="text-xs leading-5">
                          <span className="font-bold text-[var(--color-warning)]">
                            缺 {avail.missing.length} 项：
                          </span>
                          <span className="text-sub">{avail.missing.join("、")}</span>
                          {avail.needsBoost.length > 0 && (
                            <span className="text-sub">
                              ；另需在游戏内强化：{avail.needsBoost.join("、")}
                            </span>
                          )}
                        </p>
                      )}
                    </div>
                  )}

                  {/* 组成 */}
                  <div className="mt-3 space-y-1.5 text-xs leading-5">
                    <p>
                      <span className="text-muted">英雄：</span>
                      <span className="text-sub">
                        {a.heroes
                          .map(
                            (h) =>
                              `${h.name}（${h.pet || "无宠物"}；${h.equipment[0]}+${h.equipment[1]}）`
                          )
                          .join("、")}
                      </span>
                    </p>
                    <p>
                      <span className="text-muted">兵种：</span>
                      <span className="text-sub">
                        {troops.map((t) => `${t.count}×${t.name}`).join("、")}
                      </span>
                    </p>
                    <p>
                      <span className="text-muted">攻城机器（三选一）：</span>
                      <span className="text-sub">{sieges.map((t) => t.name).join("、")}</span>
                    </p>
                    <p>
                      <span className="text-muted">法术：</span>
                      <span className="text-sub">
                        {a.spells.map((s) => `${s.count}×${s.name}`).join("、")}
                      </span>
                    </p>
                    <p>
                      <span className="text-muted">援军：</span>
                      <span className="text-sub">
                        {ccTroops.map((t) => `${t.count}×${t.name}`).join("、")}
                        {ccSieges.length > 0 &&
                          `（攻城机器三选一：${ccSieges.map((t) => t.name).join("、")}）`}
                        {a.ccSpells.length > 0 &&
                          `；法术 ${a.ccSpells.map((s) => `${s.count}×${s.name}`).join("、")}`}
                      </span>
                    </p>
                  </div>

                  {/* 打法步骤 */}
                  <ol className="mt-3 space-y-1 text-xs leading-5 list-decimal list-inside">
                    {a.steps.map((s, i) => (
                      <li key={i} className="text-sub">
                        {s}
                      </li>
                    ))}
                  </ol>

                  <p className="text-muted text-[11px] mt-2">
                    来源：
                    <a
                      href={a.sourceUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="underline"
                    >
                      {a.source} · {a.enName}
                    </a>
                  </p>

                  <div className="mt-3 flex gap-2">
                    <button
                      className="coc-btn text-xs flex-1"
                      onClick={() => copyText(a.id, a.copyLink)}
                    >
                      {copied ? "已复制，去游戏里打开" : "复制配兵链接"}
                    </button>
                    <a
                      href={a.copyLink}
                      target="_blank"
                      rel="noreferrer"
                      className="coc-btn-secondary text-xs shrink-0"
                    >
                      直接打开
                    </a>
                  </div>
                  <p className="text-muted text-[11px] mt-2 font-mono break-all">
                    {a.copyLink}
                  </p>
                </article>
              );
            })
          )}
        </div>
      </main>
    </>
  );
}
