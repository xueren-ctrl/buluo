/**
 * “先升什么”推荐
 * ============================================================
 * 从村庄快照里挑出下一步最值得开工的项目（前 10 名）。
 *
 * 规则（只用数据库里已有的字段，不编新数据）：
 * - 只考虑还没满级、下一级当前大本允许升、且当前没在升级的项目
 *   （正在升的没法再开一遍）；
 * - 同一种项目多份（如 4 座 X 连弩）只取等级最低的那份；
 * - 排序：priority（数据库里的优先级，英雄 8-9、核心防御 7-8）
 *   从高到低；同优先级内下一级耗时长的排前面（工人空出来先开
 *   最耗时的，后面再用短升级填空）；
 * - 每条给一句话理由，按分类 + 优先级套模板写死，不靠模型现编。
 *
 * 注意：这只是“先升哪件”的清单，不是排期时间线（用户 2026-11-28
 * 已明确不要时间线），不排“几点开工”。
 */

import { getItemDef, getUpgradeTime, getRemainingUpgrades } from "./coc-database";
import { ITEM_CATEGORY_LABELS } from "./coc-assets";
import type { VillageSnapshot } from "./types";

export type RecommendLane = "工人" | "实验室" | "宠物小屋" | "铁匠铺" | "建筑大师" | "夜世界英雄" | "助力";

export interface Recommendation {
  scId: number;
  category: string;
  label: string;
  currentLevel: number;
  nextLevel: number;
  /** 下一级耗时（秒）；装备为 0（升级不花时间，只花矿石） */
  nextTimeSec: number;
  priority: number;
  lane: RecommendLane;
  reason: string;
}

export interface RecommendationResult {
  items: Recommendation[];
  /** 候选总数（符合条件的项目种数） */
  totalCandidates: number;
}

function laneOf(category: string, usesBuilder: boolean): RecommendLane {
  if (category === "buildings2") return "建筑大师";
  if (category === "traps2") return "建筑大师"; // 夜世界陷阱占建筑大师
  if (category === "heroes") return "工人";
  if (usesBuilder) return "工人";
  if (category === "units" || category === "spells" || category === "siege_machines") return "实验室";
  if (category === "pets") return "宠物小屋";
  if (category === "equipment") return "铁匠铺";
  if (category === "heroes2") return "夜世界英雄";
  return "助力";
}

function reasonFor(
  category: string,
  buildCategory: string,
  priority: number
): string {
  if (category === "heroes") return "英雄等级是战力核心，耗时最长，先开起来";
  if (category === "guardians") return "守卫升级占工人，尽早开工";
  if (category === "pets") return "战宠跟着英雄走，尽早升满";
  if (category === "equipment") return "不占工人也不占实验室，有矿石就升";
  if (category === "units") return "实验室别空转，优先研究常用兵种";
  if (category === "spells") return "实验室别空转，优先研究常用法术";
  if (category === "siege_machines") return "实验室科技，攻城机器部落战刚需";
  if (category === "buildings") {
    if (buildCategory === "defense") {
      return priority >= 7 ? "核心防御，优先补满" : "防御有短板，补满少个缺口";
    }
    if (buildCategory === "resource") return "资源建筑先满，发育更快";
    return "功能建筑，升满解锁更高上限";
  }
  if (category === "traps") return "陷阱补满，防守少个漏洞";
  if (category === "traps2") return "夜世界陷阱，别落下";
  if (category === "helpers") return "助力升级，日常收益更高";
  if (category === "buildings2" || category === "units2" || category === "heroes2") {
    return "夜世界进度，别落下";
  }
  return "按优先级推荐";
}

export function recommendUpgrades(
  snapshot: VillageSnapshot,
  limit = 10
): RecommendationResult {
  const thLevel = snapshot.townHallLevel;
  // 同种项目只留等级最低的一份
  const bestById = new Map<number, { category: string; currentLevel: number }>();
  for (const item of snapshot.items) {
    if (item.isUpgrading) continue;
    const prev = bestById.get(item.scId);
    if (!prev || item.currentLevel < prev.currentLevel) {
      bestById.set(item.scId, { category: item.category, currentLevel: item.currentLevel });
    }
  }

  const candidates: Recommendation[] = [];
  for (const [scId, { category, currentLevel }] of Array.from(bestById.entries())) {
    const def = getItemDef(scId);
    if (!def) continue;
    if (getRemainingUpgrades(scId, currentLevel, thLevel) <= 0) continue;
    const nextTimeSec =
      def.category === "equipment" ? 0 : getUpgradeTime(scId, currentLevel);
    candidates.push({
      scId,
      category: def.category,
      label: ITEM_CATEGORY_LABELS[def.category] || def.category,
      currentLevel,
      nextLevel: currentLevel + 1,
      nextTimeSec,
      priority: def.priority,
      lane: laneOf(def.category, def.usesBuilder),
      reason: reasonFor(def.category, def.buildCategory, def.priority),
    });
  }

  candidates.sort((a, b) => {
    if (b.priority !== a.priority) return b.priority - a.priority;
    return b.nextTimeSec - a.nextTimeSec;
  });

  return { items: candidates.slice(0, limit), totalCandidates: candidates.length };
}
