/**
 * 小工具计算逻辑（纯函数，不碰 UI）
 * ============================================================
 * 1. 闪震：算打掉一座指定等级防御最少要几发闪电 + 几发地震。
 *    地震按最大血量百分比算，重复砸递减：第 1 发全额，第 2 发 1/3，
 *    第 3 发 1/5，第 4 发 1/7（Fandom 地震法术页；先砸高级地震
 *    伤害更高，这里默认全部同级）。法术容量按 12 格算（11 格
 *    法术工厂 + 1 格援军），超出 12 格的组合不采纳。
 * 2. 装备矿石：按稀有度取通用矿石表（普通 18 级 / 史诗 27 级），
 *    累加从当前级升到目标级的矿石。装备满级取数据库（已按官方
 *    数据包核对为 19 史诗 / 24 普通）。
 * 3. CWL 奖牌：名次基础奖牌 × 星数占比（20% + 每星 10%，8 星
 *    封顶 100%）+ 奖励包（可选）。联赛奖牌上限 2500 只作提示，
 *    不参与计算。
 */

import { getItemDef } from "./coc-database";
import {
  LIGHTNING_DAMAGE,
  QUAKE_PERCENT,
  ZAP_TARGETS,
  ORE_COMMON,
  ORE_EPIC,
  CWL_LEAGUES,
  type OreTable,
} from "./calculators-data";

export interface ZapResult {
  targetZh: string;
  targetLevel: number;
  hp: number;
  quakes: number;
  lightnings: number;
  totalSpells: number;
  damage: number;
  overkill: number;
  /** 纯闪电要几发（>12 时仍返回数字，前端提示超容量） */
  pureLightning: number;
}

/**
 * 闪震求解：暴力枚举地震 0-4 发 × 闪电 0-12 发，取总法术最少、
 * 其次地震最少的组合。12 格内打不掉返回 null。
 */
export function solveZap(
  targetId: string,
  targetLevel: number,
  lightningLevel: number,
  quakeLevel: number
): ZapResult | null {
  const target = ZAP_TARGETS.find((t) => t.id === targetId);
  if (!target) return null;
  const hp = target.hp[targetLevel - 1];
  if (!hp) return null;
  const bolt = LIGHTNING_DAMAGE[Math.min(Math.max(lightningLevel, 1), LIGHTNING_DAMAGE.length) - 1];
  const pct = QUAKE_PERCENT[Math.min(Math.max(quakeLevel, 1), QUAKE_PERCENT.length) - 1] / 100;

  const quakeFactor = [0, 1, 1 + 1 / 3, 1 + 1 / 3 + 1 / 5, 1 + 1 / 3 + 1 / 5 + 1 / 7];
  const pureLightning = Math.ceil(hp / bolt);

  let best: { q: number; l: number; damage: number } | null = null;
  for (let q = 0; q <= 4; q++) {
    for (let l = 0; l <= 12; l++) {
      if (q + l === 0 || q + l > 12) continue;
      const damage = hp * pct * quakeFactor[q] + l * bolt;
      if (damage < hp) continue;
      if (
        !best ||
        q + l < best.q + best.l ||
        (q + l === best.q + best.l && q < best.q)
      ) {
        best = { q, l, damage };
      }
    }
  }
  if (!best) return null;
  return {
    targetZh: target.zh,
    targetLevel,
    hp,
    quakes: best.q,
    lightnings: best.l,
    totalSpells: best.q + best.l,
    damage: Math.round(best.damage),
    overkill: Math.round(best.damage - hp),
    pureLightning,
  };
}

export interface OreResult {
  scId: number;
  fromLevel: number;
  toLevel: number;
  maxLevel: number;
  isEpic: boolean;
  shiny: number;
  glowing: number;
  starry: number;
}

/** 装备矿石：从 fromLevel 升到 toLevel 需要的三种矿石（fromLevel < toLevel <= 满级） */
export function calcOre(
  scId: number,
  fromLevel: number,
  toLevel: number
): OreResult | null {
  const def = getItemDef(scId);
  if (!def || def.category !== "equipment") return null;
  const maxLevel = def.maxLevel;
  if (fromLevel < 0 || fromLevel >= toLevel || toLevel > maxLevel) return null;
  const table: OreTable = maxLevel >= 27 ? ORE_EPIC : ORE_COMMON;
  let shiny = 0;
  let glowing = 0;
  let starry = 0;
  for (let lvl = fromLevel + 1; lvl <= toLevel; lvl++) {
    shiny += table.shiny[lvl - 1] ?? 0;
    glowing += table.glowing[lvl - 1] ?? 0;
    starry += table.starry[lvl - 1] ?? 0;
  }
  return { scId, fromLevel, toLevel, maxLevel, isEpic: maxLevel >= 27, shiny, glowing, starry };
}

export interface CwlResult {
  league: string;
  placement: number;
  stars: number;
  sharePercent: number;
  placementMedals: number;
  bonus: number;
  total: number;
}

/** CWL 奖牌：名次基础 × 星数占比 + 奖励包（若拿到） */
export function calcCwl(
  leagueIndex: number,
  placement: number,
  stars: number,
  hasBonus: boolean
): CwlResult | null {
  const league = CWL_LEAGUES[leagueIndex];
  if (!league) return null;
  const place = Math.min(Math.max(placement, 1), 8);
  const base = league.placement[place - 1];
  const share = Math.min(1, 0.2 + 0.1 * Math.max(0, stars));
  const placementMedals = Math.round(base * share);
  const bonus = hasBonus ? league.bonus : 0;
  return {
    league: league.name,
    placement: place,
    stars: Math.max(0, stars),
    sharePercent: Math.round(share * 100),
    placementMedals,
    bonus,
    total: placementMedals + bonus,
  };
}
