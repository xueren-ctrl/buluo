/**
 * 小工具：闪震 / 装备矿石 / CWL 奖牌 三个计算器
 * ============================================
 * 法术和装备等级尽量从村庄快照里自动带出来（闪电 26000000、
 * 地震 26000010；装备按快照里的当前等级），没有快照就用满级默认。
 * 所有数值都来自 shared/calculators-data.ts（官方游戏数据包
 * + TH19 补丁核对），计算在 shared/calculators.ts。
 */
"use client";

import { useEffect, useState, useCallback, useMemo } from "react";
import { TopNav } from "@/components/TopNav";
import { EmptyState } from "@/components/EmptyState";
import { loadAll } from "@/lib/indexeddb";
import { getAvailableItems } from "@/lib/coc-database";
import { getItemNameById } from "@/lib/coc-assets";
import { solveZap, calcOre, calcCwl } from "@/lib/calculators";
import {
  ZAP_TARGETS,
  LIGHTNING_DAMAGE,
  QUAKE_PERCENT,
  CWL_LEAGUES,
} from "@/lib/calculators-data";
import type { VillageSnapshot } from "@/lib/types";

const LIGHTNING_SCID = 26000000;
const QUAKE_SCID = 26000010;

function spellLevel(snapshot: VillageSnapshot | null, scId: number, fallback: number): number {
  const item = snapshot?.items.find((i) => i.scId === scId);
  return item ? Math.max(1, item.currentLevel) : fallback;
}

function Section({
  title,
  desc,
  children,
}: {
  title: string;
  desc: string;
  children: React.ReactNode;
}) {
  return (
    <section className="coc-card p-4">
      <h2 className="text-main text-sm font-bold">{title}</h2>
      <p className="text-muted text-[11px] mb-3 leading-4">{desc}</p>
      {children}
    </section>
  );
}

function Select({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
}) {
  return (
    <label className="flex flex-col gap-1 text-xs text-sub min-w-0">
      <span>{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="coc-input w-full"
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}

function rangeOptions(n: number, suffix = " 级"): { value: string; label: string }[] {
  return Array.from({ length: n }, (_, i) => ({
    value: String(i + 1),
    label: `${i + 1}${suffix}`,
  }));
}

export default function ToolsPage() {
  const [snapshot, setSnapshot] = useState<VillageSnapshot | null>(null);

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

  // ── 闪震 ──
  const [zapTarget, setZapTarget] = useState("x-bow");
  const [zapTargetLevel, setZapTargetLevel] = useState("14");
  const [lightningLevel, setLightningLevel] = useState(
    String(spellLevel(snapshot, LIGHTNING_SCID, 14))
  );
  const [quakeLevel, setQuakeLevel] = useState(
    String(spellLevel(snapshot, QUAKE_SCID, 8))
  );
  const zapTargetDef = ZAP_TARGETS.find((t) => t.id === zapTarget)!;
  const zapResult = useMemo(
    () =>
      solveZap(
        zapTarget,
        Number(zapTargetLevel),
        Number(lightningLevel),
        Number(quakeLevel)
      ),
    [zapTarget, zapTargetLevel, lightningLevel, quakeLevel]
  );

  // ── 装备矿石 ──
  const equipmentDefs = useMemo(
    () => getAvailableItems(19).filter((d) => d.category === "equipment"),
    []
  );
  const [oreEq, setOreEq] = useState("106000022");
  const oreDef = equipmentDefs.find((d) => String(d.scId) === oreEq);
  const [oreFrom, setOreFrom] = useState("1");
  const [oreTo, setOreTo] = useState(String(oreDef?.maxLevel ?? 18));

  // 快照加载后，把法术和装备等级自动带入（只带一次，用户改过的不覆盖）
  const [prefilled, setPrefilled] = useState(false);
  useEffect(() => {
    if (snapshot && !prefilled) {
      setLightningLevel(String(spellLevel(snapshot, LIGHTNING_SCID, 14)));
      setQuakeLevel(String(spellLevel(snapshot, QUAKE_SCID, 8)));
      const eq = snapshot.items.find((i) => i.scId === Number(oreEq));
      if (eq && oreDef) {
        setOreFrom(String(Math.max(1, Math.min(eq.currentLevel, oreDef.maxLevel - 1))));
      }
      setPrefilled(true);
    }
  }, [snapshot, prefilled, oreEq, oreDef]);
  const oreResult = useMemo(
    () => calcOre(Number(oreEq), Number(oreFrom), Number(oreTo)),
    [oreEq, oreFrom, oreTo]
  );

  // ── CWL ──
  const [cwlLeague, setCwlLeague] = useState("11");
  const [cwlPlace, setCwlPlace] = useState("3");
  const [cwlStars, setCwlStars] = useState("5");
  const [cwlBonus, setCwlBonus] = useState(false);
  const cwlResult = useMemo(
    () => calcCwl(Number(cwlLeague), Number(cwlPlace), Number(cwlStars), cwlBonus),
    [cwlLeague, cwlPlace, cwlStars, cwlBonus]
  );

  return (
    <>
      <TopNav title="小工具" />
      <main className="min-h-screen px-3 py-5 md:px-6 md:py-8 max-w-2xl mx-auto app-shell">
        <div className="flex flex-col gap-4">
          {!snapshot && (
            <EmptyState
              emoji="🧮"
              title="未检测到村庄数据，计算器仍可用"
              desc="先在首页上传村庄 JSON，法术和装备等级会自动带入；现在先用默认满级算"
            />
          )}

          {/* ======== 闪震 ======== */}
          <Section
            title="⚡ 闪震计算器"
            desc="算打掉一座指定等级的防御最少要几发闪电 + 几发地震。地震按最大血量百分比算，重复砸递减（第 2 发 1/3、第 3 发 1/5、第 4 发 1/7）；法术容量按 12 格算。"
          >
            <div className="grid grid-cols-2 gap-2">
              <Select
                label="目标防御"
                value={zapTarget}
                onChange={(v) => {
                  setZapTarget(v);
                  const def = ZAP_TARGETS.find((t) => t.id === v)!;
                  setZapTargetLevel(String(def.hp.length));
                }}
                options={ZAP_TARGETS.map((t) => ({ value: t.id, label: t.zh }))}
              />
              <Select
                label="目标等级"
                value={zapTargetLevel}
                onChange={setZapTargetLevel}
                options={rangeOptions(zapTargetDef.hp.length)}
              />
              <Select
                label="闪电法术等级"
                value={lightningLevel}
                onChange={setLightningLevel}
                options={rangeOptions(LIGHTNING_DAMAGE.length)}
              />
              <Select
                label="地震法术等级"
                value={quakeLevel}
                onChange={setQuakeLevel}
                options={rangeOptions(QUAKE_PERCENT.length)}
              />
            </div>
            {zapResult ? (
              <div className="mt-3 rounded-lg bg-[var(--divider)]/60 p-3 text-sm leading-6">
                <p className="text-main font-bold">
                  {zapResult.quakes > 0 && `${zapResult.quakes} 发地震`}
                  {zapResult.quakes > 0 && zapResult.lightnings > 0 && " + "}
                  {zapResult.lightnings > 0 && `${zapResult.lightnings} 发闪电`}
                  <span className="text-muted font-normal">（共 {zapResult.totalSpells} 格）</span>
                </p>
                <p className="text-sub text-xs">
                  {zapResult.targetZh} {zapResult.targetLevel} 级 · 血量 {zapResult.hp} · 伤害{" "}
                  {zapResult.damage}（溢出 {zapResult.overkill}）
                </p>
                <p className="text-muted text-xs">
                  纯闪电要 {zapResult.pureLightning} 发
                  {zapResult.pureLightning > 12 ? "（超 12 格，单靠闪电打不掉）" : "。"}
                </p>
              </div>
            ) : (
              <div className="mt-3 rounded-lg bg-[var(--divider)]/60 p-3 text-sm text-sub">
                12 格法术内打不掉这座防御，考虑先升级闪电/地震，或换别的打法。
              </div>
            )}
          </Section>

          {/* ======== 装备矿石 ======== */}
          <Section
            title="🔨 装备矿石计算器"
            desc="算把一件装备从当前级升到目标级要多少矿石。普通装备 18 级满、史诗装备 27 级满；装备升级不花时间，只花矿石。"
          >
            <div className="grid grid-cols-2 gap-2">
              <Select
                label="装备"
                value={oreEq}
                onChange={(v) => {
                  setOreEq(v);
                  const def = equipmentDefs.find((d) => String(d.scId) === v);
                  setOreTo(String(def?.maxLevel ?? 18));
                  setOreFrom("1");
                }}
                options={equipmentDefs.map((d) => ({
                  value: String(d.scId),
                  label: `${getItemNameById("equipment", d.scId)?.zh ?? d.en}（${d.maxLevel >= 27 ? "史诗" : "普通"}）`,
                }))}
              />
              <div className="grid grid-cols-2 gap-2">
                <Select
                  label="当前等级"
                  value={oreFrom}
                  onChange={setOreFrom}
                  options={Array.from(
                    { length: Math.max(1, (oreDef?.maxLevel ?? 18) - 1) },
                    (_, i) => ({ value: String(i + 1), label: `${i + 1} 级` })
                  )}
                />
                <Select
                  label="目标等级"
                  value={oreTo}
                  onChange={setOreTo}
                  options={rangeOptions(oreDef?.maxLevel ?? 18)}
                />
              </div>
            </div>
            {oreResult ? (
              <div className="mt-3 rounded-lg bg-[var(--divider)]/60 p-3 text-sm leading-6">
                <p className="text-main font-bold">
                  {getItemNameById("equipment", Number(oreEq))?.zh} {oreResult.fromLevel}→
                  {oreResult.toLevel} 级
                  <span className="text-muted font-normal text-xs">
                    （{oreResult.isEpic ? "史诗" : "普通"}，满级 {oreResult.maxLevel}）
                  </span>
                </p>
                <p className="text-sub">
                  🟡 闪耀矿石 {oreResult.shiny.toLocaleString()} · 🔵 辉光矿石{" "}
                  {oreResult.glowing.toLocaleString()} · ⭐ 星辰矿石{" "}
                  {oreResult.starry.toLocaleString()}
                </p>
              </div>
            ) : (
              <div className="mt-3 rounded-lg bg-[var(--divider)]/60 p-3 text-sm text-sub">
                目标等级要高于当前等级，且不超过满级 {oreDef?.maxLevel ?? ""} 级。
              </div>
            )}
          </Section>

          {/* ======== CWL 奖牌 ======== */}
          <Section
            title="🏆 CWL 奖牌计算器"
            desc="联赛战争奖牌 = 名次基础奖牌 × 星数占比（0 星 20%，每多 1 星 +10%，8 星 100%）+ 奖励包。联赛奖牌上限 2500。"
          >
            <div className="grid grid-cols-2 gap-2">
              <Select
                label="联赛"
                value={cwlLeague}
                onChange={setCwlLeague}
                options={CWL_LEAGUES.map((l, i) => ({ value: String(i), label: l.name }))}
              />
              <Select
                label="名次"
                value={cwlPlace}
                onChange={setCwlPlace}
                options={Array.from({ length: 8 }, (_, i) => ({
                  value: String(i + 1),
                  label: `第 ${i + 1} 名`,
                }))}
              />
              <Select
                label="个人星数"
                value={cwlStars}
                onChange={setCwlStars}
                options={Array.from({ length: 9 }, (_, i) => ({
                  value: String(i),
                  label: `${i} 星`,
                }))}
              />
              <label className="flex items-end gap-2 text-xs text-sub pb-2">
                <input
                  type="checkbox"
                  checked={cwlBonus}
                  onChange={(e) => setCwlBonus(e.target.checked)}
                  className="w-4 h-4"
                />
                拿到奖励包
              </label>
            </div>
            {cwlResult && (
              <div className="mt-3 rounded-lg bg-[var(--divider)]/60 p-3 text-sm leading-6">
                <p className="text-main font-bold">
                  共 {cwlResult.total} 枚奖牌
                  <span className="text-muted font-normal text-xs">
                    （{cwlResult.league} · 第 {cwlResult.placement} 名 · {cwlResult.stars} 星）
                  </span>
                </p>
                <p className="text-sub text-xs">
                  名次奖牌 {cwlResult.placementMedals}（{cwlResult.sharePercent}%）
                  {cwlResult.bonus > 0 && ` + 奖励包 ${cwlResult.bonus}`}
                </p>
              </div>
            )}
          </Section>
        </div>
      </main>
    </>
  );
}
