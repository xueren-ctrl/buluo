/**
 * 满级进度总账
 * ============================================================
 * 按村庄快照（parseVillage 的全量解析）算：每个分类完成了多少、
 * 还剩多少级、还剩多少时间，以及按各条升级线并行推进时最早满级的时间。
 *
 * 升级线（并行）：
 * - 家乡工人：建筑 / 守卫 / 陷阱 / 英雄 —— 除以工人数（英雄升级
 *   也要占一个工人，见 Fandom 英雄殿堂页；数据库里 heroes 的
 *   usesBuilder 标的是 false，那是错的，这里按游戏实际规则纠正）
 * - 建筑大师：夜世界建筑 —— 只有 1 个大师
 * - 实验室：兵种 / 法术 / 攻城机器 —— 一次一件
 * - 宠物小屋：战宠 —— 一次一件
 * - 铁匠铺：装备 —— 升级不花时间（只花矿石），时间按 0 计
 * - 夜世界英雄：战斗机器 / 战斗直升机 —— 一次一件（数据库标
 *   usesBuilder=false，是否占大师未核实，暂按独立线计）
 * - 助力：助手 —— 一次一件（时间取数据库估算值）
 *
 * 时间口径：
 * - 用数据库的 getUpgradeTime（与 App 内其他地方同一口径）；
 *   正在升的那级按整级时间计，城墙不花时间（时间 0，只计级数）。
 * - 只算当前大本允许升到的级数（thRequired 超出当前大本的级数不计）。
 *   夜世界项目的大本要求也按家乡大本近似（数据库 buildings2 /
 *   traps2 的 thRequired 是按建筑大师大本营 / 星空实验室等级换算的
 *   逐级要求，快照未带建筑大师大本营等级）。
 * - 快照里没有数据库定义的项目（如制作站）不计入，在 skipped 里说明。
 * - 份数：同一 (scId, 等级) 的多份建筑按导出里的 cnt 计（城墙 179 面
 *   同级计 179 份），实例数、剩余级数、剩余时间都按份数乘。
 * - 边界误差：数据库的时间数组按“1 级起”编排，0 级（刚开建的
 *   第一级）和英雄 1→2 级的时间取不到，按 0 计， totals 会少算
 *   一点点（单个项目的首级时间，相对总量可忽略）。
 */

import { getItemDef, getUpgradeTime, getRemainingUpgrades } from "./coc-database";
import { ITEM_CATEGORY_LABELS } from "./coc-assets";
import type { VillageSnapshot } from "./types";

export type LaneId =
  | "builder"
  | "masterBuilder"
  | "lab"
  | "petHouse"
  | "blacksmith"
  | "bbHero"
  | "helper";

export interface LaneProgress {
  id: LaneId;
  label: string;
  /** 该线剩余总时间（秒，串行） */
  serialSeconds: number;
  /** 并行工人数（工人线=工人数，其余=1） */
  workers: number;
  /** 并行耗时 = 串行 / 工人数（秒） */
  parallelSeconds: number;
}

export interface CategoryProgress {
  category: string;
  label: string;
  /** 该分类快照里的实例数（如 4 座 X 连弩计 4） */
  instances: number;
  maxedInstances: number;
  /** 已到当前大本上限、但未到绝对满级的实例数 */
  thCappedInstances: number;
  levelsDone: number;
  levelsTotal: number;
  remainingLevels: number;
  remainingSeconds: number;
  /** 完成度 0-100（相对绝对满级） */
  percent: number;
}

export interface ProgressLedger {
  playerName: string;
  playerTag: string;
  townHallLevel: number;
  builderCount: number;
  capturedAt: string;
  categories: CategoryProgress[];
  lanes: LaneProgress[];
  totalInstances: number;
  maxedInstances: number;
  /** 已到当前大本上限、但未到绝对满级的实例数 */
  thCappedInstances: number;
  totalLevelsDone: number;
  totalLevels: number;
  overallPercent: number;
  totalRemainingLevels: number;
  /** 全部剩余时间串行合计（秒） */
  totalSerialSeconds: number;
  /** 最早满级：各线并行推进时最慢那条线的时间（秒） */
  maxOutSeconds: number;
  /** 最早满级日期（ISO），已满级或算不出时为 null */
  maxOutAt: string | null;
  /** 快照里没有数据库定义的条目数 */
  skippedCount: number;
  /** 被跳过的分类中文名（如“夜世界陷阱”） */
  skippedLabels: string[];
}

/** 分类在总账里的展示顺序 */
const CATEGORY_ORDER = [
  "buildings",
  "heroes",
  "units",
  "spells",
  "siege_machines",
  "pets",
  "equipment",
  "guardians",
  "traps",
  "helpers",
  "buildings2",
  "heroes2",
  "units2",
  "traps2",
];

const LANE_LABELS: Record<LaneId, string> = {
  builder: "家乡工人",
  masterBuilder: "建筑大师",
  lab: "实验室",
  petHouse: "宠物小屋",
  blacksmith: "铁匠铺",
  bbHero: "夜世界英雄",
  helper: "助力",
};

function laneOf(category: string, usesBuilder: boolean): LaneId {
  if (category === "buildings2") return "masterBuilder";
  if (category === "traps2") return "masterBuilder"; // 夜世界陷阱占建筑大师
  if (category === "heroes") return "builder"; // 英雄升级占工人（见文件头注释）
  if (usesBuilder) return "builder";
  if (category === "units" || category === "spells" || category === "siege_machines") return "lab";
  if (category === "pets") return "petHouse";
  if (category === "equipment") return "blacksmith";
  if (category === "heroes2") return "bbHero";
  return "helper";
}

export function buildProgressLedger(snapshot: VillageSnapshot): ProgressLedger {
  const thLevel = snapshot.townHallLevel;
  const builderCount = Math.max(1, snapshot.builderCount || 5);

  const catMap = new Map<string, CategoryProgress>();
  const laneSeconds = new Map<LaneId, number>();
  const skippedLabels = new Set<string>();
  let skippedCount = 0;
  let totalInstances = 0;
  let maxedInstances = 0;
  let thCappedInstances = 0;
  let totalLevelsDone = 0;
  let totalLevels = 0;
  let totalRemainingLevels = 0;

  for (const item of snapshot.items) {
    const def = getItemDef(item.scId);
    // 同 (scId, 等级) 的份数（导出 cnt，缺省 1）
    const n = item.count != null && item.count > 0 ? item.count : 1;
    if (!def) {
      skippedCount += n;
      skippedLabels.add(ITEM_CATEGORY_LABELS[item.category] || item.category);
      continue;
    }
    const cur = Math.min(Math.max(item.currentLevel, 0), def.maxLevel);
    const remainingLevels = getRemainingUpgrades(item.scId, cur, thLevel);
    // 装备升级不花时间（只花矿石），数据库里的估算时间不计
    let remainingSeconds = 0;
    if (def.category !== "equipment") {
      for (let lvl = cur; lvl < cur + remainingLevels; lvl++) {
        remainingSeconds += getUpgradeTime(item.scId, lvl);
      }
    }

    const label = ITEM_CATEGORY_LABELS[def.category] || def.category;
    let cat = catMap.get(def.category);
    if (!cat) {
      cat = {
        category: def.category,
        label,
        instances: 0,
        maxedInstances: 0,
        thCappedInstances: 0,
        levelsDone: 0,
        levelsTotal: 0,
        remainingLevels: 0,
        remainingSeconds: 0,
        percent: 0,
      };
      catMap.set(def.category, cat);
    }
    cat.instances += n;
    if (cur >= def.maxLevel) cat.maxedInstances += n;
    else if (remainingLevels === 0) cat.thCappedInstances += n;
    cat.levelsDone += cur * n;
    cat.levelsTotal += def.maxLevel * n;
    cat.remainingLevels += remainingLevels * n;
    cat.remainingSeconds += remainingSeconds * n;

    const lane = laneOf(def.category, def.usesBuilder);
    laneSeconds.set(lane, (laneSeconds.get(lane) ?? 0) + remainingSeconds * n);

    totalInstances += n;
    if (cur >= def.maxLevel) maxedInstances += n;
    else if (remainingLevels === 0) thCappedInstances += n;
    totalLevelsDone += cur * n;
    totalLevels += def.maxLevel * n;
    totalRemainingLevels += remainingLevels * n;
  }

  const categories = Array.from(catMap.values())
    .map((c) => ({
      ...c,
      percent: c.levelsTotal > 0 ? Math.round((c.levelsDone / c.levelsTotal) * 100) : 100,
    }))
    .sort(
      (a, b) =>
        CATEGORY_ORDER.indexOf(a.category) - CATEGORY_ORDER.indexOf(b.category)
    );

  const laneWorkers: Record<LaneId, number> = {
    builder: builderCount,
    masterBuilder: 1,
    lab: 1,
    petHouse: 1,
    blacksmith: 1,
    bbHero: 1,
    helper: 1,
  };
  const lanes: LaneProgress[] = (Object.keys(LANE_LABELS) as LaneId[])
    .map((id) => {
      const serialSeconds = laneSeconds.get(id) ?? 0;
      const workers = laneWorkers[id];
      return {
        id,
        label: LANE_LABELS[id],
        serialSeconds,
        workers,
        parallelSeconds: Math.ceil(serialSeconds / workers),
      };
    })
    .filter((l) => l.serialSeconds > 0 || l.id === "builder");

  const totalSerialSeconds = Array.from(laneSeconds.values()).reduce((a, b) => a + b, 0);
  const maxOutSeconds = lanes.reduce((m, l) => Math.max(m, l.parallelSeconds), 0);
  const overallPercent =
    totalLevels > 0 ? Math.round((totalLevelsDone / totalLevels) * 100) : 100;

  return {
    playerName: snapshot.playerName,
    playerTag: snapshot.playerTag,
    townHallLevel: thLevel,
    builderCount,
    capturedAt: snapshot.capturedAt,
    categories,
    lanes,
    totalInstances,
    maxedInstances,
    thCappedInstances,
    totalLevelsDone,
    totalLevels,
    overallPercent,
    totalRemainingLevels,
    totalSerialSeconds,
    maxOutSeconds,
    maxOutAt:
      totalRemainingLevels > 0
        ? new Date(Date.now() + maxOutSeconds * 1000).toISOString()
        : null,
    skippedCount,
    skippedLabels: Array.from(skippedLabels),
  };
}
