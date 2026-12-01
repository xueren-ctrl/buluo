/**
 * 满级进度总账 + “先升什么”推荐
 * ============================================
 * 读首页解析后存下的村庄快照（IndexedDB village），算：
 * 每个分类完成了多少、还剩多少级、还剩多少时间，
 * 以及按各条升级线并行推进时最早满级的时间。
 * 时间只算当前大本允许升到的级数；装备不花时间（只花矿石）。
 */
"use client";

import { useEffect, useState, useCallback } from "react";
import { TopNav } from "@/components/TopNav";
import { EmptyState } from "@/components/EmptyState";
import { ItemIcon } from "@/components/ItemIcon";
import { loadAll } from "@/lib/indexeddb";
import { formatRemaining, formatFinishTime } from "@/lib/utils";
import { buildProgressLedger, type ProgressLedger } from "@/lib/progress-ledger";
import { recommendUpgrades, type Recommendation } from "@/lib/upgrade-recommendations";
import { getItemNameById, getUpgradeDisplay } from "@/lib/coc-assets";
import type { VillageSnapshot } from "@/lib/types";

export default function ProgressPage() {
  const [snapshot, setSnapshot] = useState<VillageSnapshot | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const all = await loadAll();
      setSnapshot(all.village?.snapshot ?? null);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
    const handler = () => refresh();
    window.addEventListener("coc-account-switched", handler);
    return () => window.removeEventListener("coc-account-switched", handler);
  }, [refresh]);

  const ledger: ProgressLedger | null = snapshot ? buildProgressLedger(snapshot) : null;
  const recs: Recommendation[] = snapshot ? recommendUpgrades(snapshot, 10).items : [];

  return (
    <>
      <TopNav title="满级进度" />
      <main className="min-h-screen px-3 py-5 md:px-6 md:py-8 max-w-2xl mx-auto app-shell">
        {loading ? (
          <div className="coc-card p-6 text-center text-muted text-sm">正在算账…</div>
        ) : !snapshot || !ledger ? (
          <EmptyState
            emoji="📊"
            title="还没有村庄数据"
            desc="先在首页上传一份村庄 JSON，解析后就能看到满级进度和升级推荐"
          />
        ) : (
          <div className="flex flex-col gap-4">
            {/* ======== 总账头 ======== */}
            <section className="coc-card p-4">
              <div className="flex items-baseline justify-between gap-2">
                <h2 className="text-main text-base font-bold">
                  {ledger.playerName} · {ledger.playerTag}
                </h2>
                <span className="text-muted text-xs">大本 {ledger.townHallLevel} 级</span>
              </div>
              <div className="flex items-end gap-2 mt-3">
                <span className="text-4xl font-bold text-main">{ledger.overallPercent}%</span>
                <span className="text-sub text-sm pb-1">
                  已满 {ledger.maxedInstances}/{ledger.totalInstances} · 还剩{" "}
                  {ledger.totalRemainingLevels} 级
                </span>
              </div>
              <div className="h-2.5 rounded-full bg-[var(--divider)] mt-2 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-amber-500 to-emerald-500"
                  style={{ width: `${ledger.overallPercent}%` }}
                />
              </div>
              <div className="text-sub text-xs mt-3 leading-5">
                {ledger.totalRemainingLevels === 0 ? (
                  <p>🎉 已全部满级（按当前大本算）！</p>
                ) : (
                  <>
                    <p>
                      最早满级：预计{" "}
                      <span className="text-main font-medium">
                        {ledger.maxOutAt ? formatFinishTime(ledger.maxOutAt) : "—"}
                      </span>
                      （约 {formatRemaining(ledger.maxOutSeconds)}）
                    </p>
                    <p className="text-muted">
                      理想情况：资源管够、各条线不停工；全部串行加起来约{" "}
                      {formatRemaining(ledger.totalSerialSeconds)}。
                    </p>
                  </>
                )}
                {ledger.thCappedInstances > 0 && (
                  <p className="text-muted">
                    其中 {ledger.thCappedInstances} 件已到本级大本上限，升大本后才能继续。
                  </p>
                )}
              </div>
            </section>

            {/* ======== 各条升级线 ======== */}
            <section className="coc-card p-4">
              <h2 className="text-main text-sm font-bold mb-2">各条升级线</h2>
              <div className="flex flex-col gap-2">
                {ledger.lanes.map((lane) => (
                  <div key={lane.id} className="flex items-center gap-2 text-xs">
                    <span className="text-main w-16 shrink-0">{lane.label}</span>
                    <span className="text-muted shrink-0">
                      {lane.workers > 1 ? `${lane.workers} 人 · ` : ""}
                      {formatRemaining(lane.parallelSeconds)}
                    </span>
                    <div className="flex-1 h-2 rounded-full bg-[var(--divider)] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-sky-500"
                        style={{
                          width: `${ledger.maxOutSeconds > 0 ? Math.max(2, Math.round((lane.parallelSeconds / ledger.maxOutSeconds) * 100)) : 0}%`,
                        }}
                      />
                    </div>
                    <span className="text-muted shrink-0 w-24 text-right whitespace-nowrap">
                      串行约
                      {lane.serialSeconds >= 86400
                        ? `${Math.ceil(lane.serialSeconds / 86400)}天`
                        : formatRemaining(lane.serialSeconds)}
                    </span>
                  </div>
                ))}
              </div>
              <p className="text-muted text-[11px] mt-2 leading-4">
                英雄升级也要占一个工人；实验室、宠物小屋、铁匠铺一次只能升一件。
              </p>
            </section>

            {/* ======== 分类明细 ======== */}
            <section className="coc-card p-4">
              <h2 className="text-main text-sm font-bold mb-2">分类明细</h2>
              <div className="flex flex-col gap-3">
                {ledger.categories.map((c) => (
                  <div key={c.category}>
                    <div className="flex items-baseline justify-between text-xs gap-2">
                      <span className="text-main font-medium">{c.label}</span>
                      <span className="text-muted">
                        {c.remainingLevels > 0
                          ? `剩 ${c.remainingLevels} 级 · 约 ${formatRemaining(c.remainingSeconds)}`
                          : c.thCappedInstances > 0
                            ? "本级已满"
                            : "已满级"}
                        {c.thCappedInstances > 0 && ` · 本级上限 ${c.thCappedInstances} 件`}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 mt-1">
                      <div className="flex-1 h-2 rounded-full bg-[var(--divider)] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-emerald-500"
                          style={{ width: `${c.percent}%` }}
                        />
                      </div>
                      <span className="text-muted text-xs w-9 text-right">{c.percent}%</span>
                    </div>
                  </div>
                ))}
              </div>
              <p className="text-muted text-[11px] mt-3 leading-4">
                城墙升级不花时间（只花资源），时间按 0 计；装备升级也不花时间（只花矿石）。
                {ledger.skippedCount > 0 &&
                  ` 另有 ${ledger.skippedCount} 项（${ledger.skippedLabels.join("、")}）数据库里没有定义，未计入。`}
              </p>
            </section>

            {/* ======== 先升什么 ======== */}
            <section className="coc-card p-4">
              <h2 className="text-main text-sm font-bold">先升什么</h2>
              <p className="text-muted text-[11px] mb-2 leading-4">
                按数据库优先级排，耗时长的优先开工；正在升的和大本不允许升的不在内。
              </p>
              {recs.length === 0 ? (
                <p className="text-muted text-xs py-2">
                  当前大本下没有可升的项目了——要么已满级，要么等升大本。
                </p>
              ) : (
                <div className="flex flex-col divide-y divide-[var(--divider)]">
                  {recs.map((r, i) => {
                    const info = getItemNameById(r.category, r.scId);
                    const display = getUpgradeDisplay(r.category, r.scId, r.nextLevel);
                    return (
                      <div key={`${r.scId}-${r.currentLevel}`} className="flex items-center gap-3 py-2.5">
                        <span className="text-muted text-xs w-4 shrink-0 text-center">{i + 1}</span>
                        <ItemIcon
                          iconSrc={display.iconSrc}
                          emoji={info?.icon ?? "📦"}
                          className="w-10 h-10 shrink-0 text-2xl flex items-center justify-center"
                        />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="text-main text-sm font-medium truncate">
                              {info?.zh ?? r.label}
                            </span>
                            <span className="text-muted text-xs shrink-0">
                              Lv{r.currentLevel}→{r.nextLevel}
                            </span>
                          </div>
                          <p className="text-muted text-xs truncate">{r.reason}</p>
                        </div>
                        <div className="text-right shrink-0">
                          <span className="inline-block text-[11px] px-1.5 py-0.5 rounded bg-[var(--divider)] text-sub">
                            {r.lane}
                          </span>
                          <p className="text-sub text-xs mt-1">
                            {r.nextTimeSec > 0 ? formatRemaining(r.nextTimeSec) : "不花时间"}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </div>
        )}
      </main>
    </>
  );
}
