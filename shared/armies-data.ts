/**
 * 配兵推荐（CopyArmy 一键复制链接版）
 * ===================================
 * 11 支：大本 17 各 5 支，大本 16 / 15 各 3 支。
 * 全部来自 Blueprint CoC（blueprintcoc.com）的三星打法攻略，
 * 每条的 copyLink 都是来源页公布的配兵链接原文照抄，绝无编造；
 * 组成（兵种/法术/英雄/攻城机器/援军）是把链接反向解码后逐字
 * 写进数据文件的，解码脚本 /tmp/decode-army.js（仓库外，仅核对用）。
 *
 * 来源（3 篇，作者 Loki）：
 * - 17 本：《5 Best TH17 Attack Strategies For Easy 3-STARs + Links》
 *   2026-11-12，https://blueprintcoc.com/blogs/town-hall-17/top-5-th17-army-links
 * - 16 本：《Top 3 Best TH16 Attack Strategies For Easy 3-Stars!》
 *   2026-10-30，https://blueprintcoc.com/blogs/town-hall-16/top-3-th16-army-links
 * - 15 本：《3 Best TH15 Army Links That 3-Star Any Base》
 *   2026-10-27，https://blueprintcoc.com/blogs/town-hall-15/top-3-th15-army-links
 *
 * 链接编码（以 coc.py create_army_link / clash.js ArmyLink 为准）：
 * - 兵种 id = SC ID − 4000000；法术 id = SC ID − 26000000；
 *   英雄 id = SC ID − 28000000；宠物 id = SC ID − 73000000；
 *   装备 id = 1060000xx 的后两位；攻城机器与兵种同段（u / i），
 *   小队 id 200+。英雄段格式 h<id>[m<mode>]p<宠物>e<装备1>_<装备2>，
 *   咏王带 m1（模式标记）；王子可无宠物（如 15 本九头蛇的 6e49_43）。
 * - 宠物 id 注意：游戏真实 dataId（chiefpansancolt 游戏数据包 /
 *   coc.py static_data.json 核对：灵狐 73000010、水母 73000011、
 *   啾啾 73000016、地兽 73000008、冰牙 73000009、猛蜥 73000007、
 *   凤凰 73000004、大牦 73000001、闪枭 73000002、独角 73000003）。
 *   Buluo 自身 shared/coc-assets.ts 的宠物 id 是错位编排的
 *   （73000008 写成灵狐等），不要按它“修正”本文件的宠物 id；
 *   中文名用的是 Buluo 的叫法（大牦/闪枭/独角/猛蜥/地兽/冰牙/
 *   灵狐/水母/啾啾），id 以游戏数据为准。
 * - 攻城机器中文名用 Buluo 的叫法：攻城飞艇/攻城投石车/战营/
 *   滚木车/喷火器/部队发射器/空中部队发射器（coc.py 核对：
 *   滚木车 4000087、喷火器 4000091、部队发射器 4000135；
 *   空中部队发射器 4000188 未进该版 coc.py 数据，Buluo 资产表有）。
 * - 装备中文名用 Buluo 的叫法；17 号装备 Buluo 写“巨型箭失”
 *   是错别字，本文件用正确的“巨型箭矢”。
 * - 超级兵种须在游戏内强化：数据里 superBase 记本体兵种，
 *   页面按本体等级判断（本体没解锁 = 缺；本体已解锁 = 需强化）。
 *
 * 核对结果（2026-12-07，解码脚本）：
 * - 11 条链接全部解码，0 未知 id；兵种人口 17 本 340/340、
 *   16/15 本 320/320，法术人口 10–11/11，援军人口 17 本 55/55、
 *   16/15 本 50/50，全满（援军上限按游戏数据：15/16 本 50，
 *   17 本 55；此前“15 本援军 45”的说法是错的，见下）。
 * - 根蔓骑士人口是 20 不是 25（coc.py static_data.json 核对），
 *   错按 25 算会误判两支根蔓流超人口。
 * - 15 本根蔓骑士原文打法第 6 步提到“龙骑补伤害”，但链接里
 *   没有龙骑——原文笔误，本文件略去该句，不编兵种。
 *
 * 用途口径（实事求是）：
 * - 11 支全是三星打法攻略，主攻部落战；17 本 5 支原文写明
 *   “在传奇杯实测过”，兼标冲杯；没有一篇写打资源，
 *   所以不给任何一支贴“打资源”标签，不编 farming 配兵。
 * - 打法步骤是把原文 How to use 浓缩成 3–5 步，不加原文没有
 *   的操作；难度取原文对照表（简单 / 简单~中等 / 中等）。
 * - 国服实测：用户 2026-12-07 在国服客户端点配兵链接，
 *   游戏弹出“将军队保存为新配置”，链接格式国服可用。
 */

export type ArmyPurpose = "war" | "trophy";
export type ArmyDifficulty = "easy" | "easy-medium" | "medium";

/** 兵种/援军条目：linkId 是链接里的 id（SC ID − 4000000） */
export interface ArmyUnit {
  linkId: number;
  name: string;
  count: number;
  /** 攻城机器（链接 u / i 段里出现；出战只能三选一） */
  isSiege?: boolean;
  /** 超级兵种的本体（游戏内强化前须先解锁本体） */
  superBase?: { linkId: number; name: string };
}

/** 法术条目：linkId 是链接里的 id（SC ID − 26000000） */
export interface ArmySpell {
  linkId: number;
  name: string;
  count: number;
}

/** 英雄条目：linkId 是链接里的 id（SC ID − 28000000） */
export interface ArmyHero {
  linkId: number;
  name: string;
  /** 宠物中文名（按游戏 dataId 对应的宠物）；无宠物为空字符串 */
  pet: string;
  /** 两件装备中文名 */
  equipment: [string, string];
  /** 咏王链接里带 m1 模式标记的记 true（只做核对用，页面不展示） */
  wardenMode?: boolean;
}

export interface Army {
  /** 唯一 id：th{大本}-{序号} */
  id: string;
  townHall: 15 | 16 | 17;
  name: string;
  enName: string;
  purposes: ArmyPurpose[];
  difficulty: ArmyDifficulty;
  /** 一句话说明（按来源站原文概括） */
  desc: string;
  /** 主力兵种（含攻城机器，isSiege 标记；攻城机器三选一） */
  troops: ArmyUnit[];
  spells: ArmySpell[];
  heroes: ArmyHero[];
  /** 援军兵种（含援军攻城机器，isSiege 标记；攻城机器三选一） */
  ccTroops: ArmyUnit[];
  ccSpells: ArmySpell[];
  /** 打法步骤（原文 How to use 浓缩，3–5 步） */
  steps: string[];
  /** 来源站名字 */
  source: string;
  /** 来源文章页 */
  sourceUrl: string;
  /** 来源页公布的配兵链接原文（照抄，点复制后进游戏打开即用） */
  copyLink: string;
}

export const ARMY_PURPOSES: { value: ArmyPurpose; label: string }[] = [
  { value: "war", label: "部落战" },
  { value: "trophy", label: "冲杯" },
];

export function purposeLabel(p: ArmyPurpose): string {
  return p === "war" ? "部落战" : "冲杯";
}

export function difficultyLabel(d: ArmyDifficulty): string {
  return d === "easy" ? "简单" : d === "easy-medium" ? "简单~中等" : "中等";
}

/** 17 本大本营人口上限 340；16/15 本 320（核对用） */
export const CAMP_CAP: Record<15 | 16 | 17, number> = { 15: 320, 16: 320, 17: 340 };
/** 援军人口上限：17 本 55；16/15 本 50（核对用；援军城堡 11 级 50 格
 *  12 级仍 50 格，13 级 55 格——15/16 本援军上限都是 50，不是 45） */
export const CC_CAP: Record<15 | 16 | 17, number> = { 15: 50, 16: 50, 17: 55 };

const TH17_URL =
  "https://blueprintcoc.com/blogs/town-hall-17/top-5-th17-army-links";
const TH16_URL =
  "https://blueprintcoc.com/blogs/town-hall-16/top-3-th16-army-links";
const TH15_URL =
  "https://blueprintcoc.com/blogs/town-hall-15/top-3-th15-army-links";

export const ARMIES: Army[] = [
  // ================= 17 本（5 支）=================
  {
    id: "th17-1",
    townHall: 17,
    name: "龙公爵+超级蓝胖",
    enName: "Dragon Duke + Super Bowlers",
    purposes: ["war", "trophy"],
    difficulty: "medium",
    desc: "龙公爵开路，超级蓝胖弹射推进打核心；地面强推，传奇杯实测。",
    troops: [
      { linkId: 7, name: "天使", count: 5 },
      { linkId: 97, name: "守护者学徒", count: 1 },
      { linkId: 28, name: "超级炸弹人", count: 2, superBase: { linkId: 4, name: "炸弹人" } },
      { linkId: 80, name: "超级蓝胖", count: 5, superBase: { linkId: 22, name: "蓝胖" } },
      { linkId: 82, name: "英雄猎手", count: 1 },
      { linkId: 58, name: "冰人", count: 2 },
      { linkId: 5, name: "气球", count: 2 },
      { linkId: 6, name: "法师", count: 2 },
      { linkId: 1, name: "弓箭手", count: 2 },
      { linkId: 10, name: "亡灵", count: 1 },
      { linkId: 123, name: "德鲁伊", count: 1 },
      { linkId: 23, name: "龙宝", count: 1 },
      { linkId: 87, name: "滚木车", count: 1, isSiege: true },
      { linkId: 75, name: "战营", count: 1, isSiege: true },
      { linkId: 91, name: "喷火器", count: 1, isSiege: true },
    ],
    spells: [
      { linkId: 35, name: "隐身法术", count: 4 },
      { linkId: 2, name: "狂暴法术", count: 2 },
      { linkId: 70, name: "蔓生法术", count: 1 },
      { linkId: 120, name: "图腾法术", count: 1 },
    ],
    heroes: [
      { linkId: 7, name: "龙公爵", pet: "灵狐", equipment: ["烈焰之心", "雷电獠牙"] },
      { linkId: 1, name: "女王", pet: "独角", equipment: ["动作人偶", "魔镜"] },
      { linkId: 2, name: "咏王", pet: "猛蜥", equipment: ["永恒书卷", "英雄火炬"] },
      { linkId: 4, name: "冠军", pet: "凤凰", equipment: ["火箭飞矛", "雷电战靴"] },
    ],
    ccTroops: [
      { linkId: 53, name: "雪怪", count: 2 },
      { linkId: 5, name: "气球", count: 3 },
      { linkId: 10, name: "亡灵", count: 2 },
      { linkId: 188, name: "空中部队发射器", count: 1, isSiege: true },
      { linkId: 135, name: "部队发射器", count: 1, isSiege: true },
    ],
    ccSpells: [
      { linkId: 98, name: "复活法术", count: 1 },
      { linkId: 9, name: "毒药法术", count: 1 },
    ],
    steps: [
      "龙公爵从一侧开路，隐身法术保护他清理外围建筑。",
      "漏斗做好后，沿龙公爵的路线下超级蓝胖。",
      "攻城战车带天使跟进主攻；女王在另一侧清理外围，防止蓝胖绕圈。",
      "冠军进场，咏王开英雄火炬护超级蓝胖进核心。",
      "蔓生法术控住后方防御；龙公爵倒了用复活法术拉起来。",
    ],
    source: "Blueprint CoC",
    sourceUrl: TH17_URL,
    copyLink:
      "https://link.clashofclans.com/en/?action=CopyArmy&army=h7p10e52_59-1p3e48_39-2p7e4_19-4p4e13_40i2x53-3x5-2x10-1x188-1x135d1x98-1x9u5x7-1x97-2x28-5x80-1x82-2x58-2x5-2x6-2x1-1x10-1x123-1x23-1x87-1x75-1x91s4x35-2x2-1x70-1x120",
  },
  {
    id: "th17-2",
    townHall: 17,
    name: "九头蛇",
    enName: "Hydra Spam",
    purposes: ["war", "trophy"],
    difficulty: "easy-medium",
    desc: "飞龙+龙骑空军抱团推核心，能打 18 本；传奇杯实测。",
    troops: [
      { linkId: 8, name: "飞龙", count: 8 },
      { linkId: 5, name: "气球", count: 8 },
      { linkId: 23, name: "龙宝", count: 1 },
      { linkId: 65, name: "龙骑", count: 5 },
      { linkId: 1, name: "弓箭手", count: 1 },
      { linkId: 10, name: "亡灵", count: 2 },
      { linkId: 52, name: "攻城飞艇", count: 1, isSiege: true },
      { linkId: 62, name: "攻城投石车", count: 1, isSiege: true },
      { linkId: 188, name: "空中部队发射器", count: 1, isSiege: true },
    ],
    spells: [
      { linkId: 2, name: "狂暴法术", count: 1 },
      { linkId: 109, name: "冰块法术", count: 4 },
      { linkId: 120, name: "图腾法术", count: 1 },
      { linkId: 10, name: "地震法术", count: 1 },
      { linkId: 9, name: "毒药法术", count: 1 },
      { linkId: 70, name: "蔓生法术", count: 1 },
    ],
    heroes: [
      { linkId: 7, name: "龙公爵", pet: "水母", equipment: ["烈焰之心", "反击卡组"] },
      { linkId: 4, name: "冠军", pet: "灵狐", equipment: ["寻踪飞盾", "火箭飞矛"] },
      { linkId: 2, name: "咏王", pet: "啾啾", equipment: ["永恒书卷", "狂暴宝石"], wardenMode: true },
      { linkId: 6, name: "王子", pet: "凤凰", equipment: ["陨星法杖", "暗黑魔球"] },
    ],
    ccTroops: [
      { linkId: 81, name: "超级飞龙", count: 1, superBase: { linkId: 8, name: "飞龙" } },
      { linkId: 63, name: "地狱飞龙", count: 1 },
      { linkId: 188, name: "空中部队发射器", count: 1, isSiege: true },
      { linkId: 135, name: "部队发射器", count: 1, isSiege: true },
    ],
    ccSpells: [
      { linkId: 98, name: "复活法术", count: 1 },
      { linkId: 123, name: "愤怒法术", count: 1 },
    ],
    steps: [
      "龙公爵一侧开漏斗，挨打重时用冰块法术保他多清一段。",
      "冠军在另一侧做第二个漏斗。",
      "攻城战车清理辅助建筑，帮飞龙聚团。",
      "两侧漏斗做好后一起下九头蛇，别让飞龙散开。",
      "进核心时开咏王技能+狂暴法术；王子技能看准时机放；龙公爵倒了用复活拉起来。",
    ],
    source: "Blueprint CoC",
    sourceUrl: TH17_URL,
    copyLink:
      "https://link.clashofclans.com/en/?action=CopyArmy&army=h7p11e52_60-4p10e6_13-2m1p16e4_24-6p4e49_43i1x81-1x63-1x188-1x135d1x98-1x123u8x8-8x5-1x23-5x65-1x1-2x10-1x52-1x62-1x188s1x2-4x109-1x120-1x10-1x9-1x70",
  },
  {
    id: "th17-3",
    townHall: 17,
    name: "火球+火箭气球",
    enName: "Fireball + Rocket Balloons",
    purposes: ["war", "trophy"],
    difficulty: "medium",
    desc: "咏王火球先炸掉一个隔间，再上火箭气球收尾；技术流，传奇杯实测。",
    troops: [
      { linkId: 7, name: "天使", count: 5 },
      { linkId: 5, name: "气球", count: 1 },
      { linkId: 57, name: "火箭气球", count: 20, superBase: { linkId: 5, name: "气球" } },
      { linkId: 10, name: "亡灵", count: 6 },
      { linkId: 150, name: "熔炉", count: 1 },
      { linkId: 28, name: "超级炸弹人", count: 2, superBase: { linkId: 4, name: "炸弹人" } },
      { linkId: 82, name: "英雄猎手", count: 2 },
      { linkId: 58, name: "冰人", count: 2 },
      { linkId: 123, name: "德鲁伊", count: 1 },
      { linkId: 1, name: "弓箭手", count: 1 },
      { linkId: 91, name: "喷火器", count: 1, isSiege: true },
      { linkId: 87, name: "滚木车", count: 1, isSiege: true },
      { linkId: 135, name: "部队发射器", count: 1, isSiege: true },
    ],
    spells: [
      { linkId: 35, name: "隐身法术", count: 4 },
      { linkId: 10, name: "地震法术", count: 2 },
      { linkId: 5, name: "冰冻法术", count: 1 },
      { linkId: 120, name: "图腾法术", count: 1 },
      { linkId: 109, name: "冰块法术", count: 2 },
      { linkId: 9, name: "毒药法术", count: 1 },
    ],
    heroes: [
      { linkId: 7, name: "龙公爵", pet: "凤凰", equipment: ["烈焰之心", "火箭背包"] },
      { linkId: 1, name: "女王", pet: "独角", equipment: ["巨型箭矢", "天使木偶"] },
      { linkId: 2, name: "咏王", pet: "啾啾", equipment: ["狂暴宝石", "巨大火球"] },
      { linkId: 4, name: "冠军", pet: "灵狐", equipment: ["寻踪飞盾", "火箭飞矛"] },
    ],
    ccTroops: [
      { linkId: 53, name: "雪怪", count: 2 },
      { linkId: 12, name: "武神", count: 1 },
      { linkId: 55, name: "隐秘哥布林", count: 3, superBase: { linkId: 2, name: "哥布林" } },
      { linkId: 10, name: "亡灵", count: 1 },
      { linkId: 87, name: "滚木车", count: 1, isSiege: true },
      { linkId: 135, name: "部队发射器", count: 1, isSiege: true },
    ],
    ccSpells: [
      { linkId: 98, name: "复活法术", count: 1 },
      { linkId: 123, name: "愤怒法术", count: 1 },
    ],
    steps: [
      "咏王带队从一侧推进，隐身法术引导路线。",
      "找准目标后，火球+两发地震法术炸掉一个重要隔间。",
      "龙公爵和冠军分两侧清理外围、做漏斗。",
      "滚木车带咏王和其他英雄进核心，天使跟上续命。",
      "大本和关键防御处理完后，下火箭气球收尾。",
    ],
    source: "Blueprint CoC",
    sourceUrl: TH17_URL,
    copyLink:
      "https://link.clashofclans.com/en/?action=CopyArmy&army=h7p4e52_53-1p3e17_20-2p16e24_22-4p10e6_13i2x53-1x87-1x135-1x12-3x55-1x10d1x98-1x123u5x7-1x5-20x57-6x10-1x150-2x28-2x82-2x58-1x123-1x1-1x91-1x87-1x135s4x35-2x10-1x5-1x120-2x109-1x9",
  },
  {
    id: "th17-4",
    townHall: 17,
    name: "火箭背包+巨型箭矢投掷手",
    enName: "Rocket Backpack + Giant Arrow Throwers",
    purposes: ["war", "trophy"],
    difficulty: "easy-medium",
    desc: "龙公爵火箭背包+女王巨型箭矢先手打残核心，再上投掷手；传奇杯实测。",
    troops: [
      { linkId: 7, name: "天使", count: 5 },
      { linkId: 5, name: "气球", count: 2 },
      { linkId: 82, name: "英雄猎手", count: 1 },
      { linkId: 6, name: "法师", count: 2 },
      { linkId: 1, name: "弓箭手", count: 2 },
      { linkId: 150, name: "熔炉", count: 1 },
      { linkId: 10, name: "亡灵", count: 1 },
      { linkId: 132, name: "投掷手", count: 13 },
      { linkId: 28, name: "超级炸弹人", count: 2, superBase: { linkId: 4, name: "炸弹人" } },
      { linkId: 87, name: "滚木车", count: 1, isSiege: true },
      { linkId: 91, name: "喷火器", count: 1, isSiege: true },
      { linkId: 75, name: "战营", count: 1, isSiege: true },
    ],
    spells: [
      { linkId: 2, name: "狂暴法术", count: 1 },
      { linkId: 10, name: "地震法术", count: 3 },
      { linkId: 120, name: "图腾法术", count: 5 },
      { linkId: 9, name: "毒药法术", count: 1 },
    ],
    heroes: [
      { linkId: 7, name: "龙公爵", pet: "凤凰", equipment: ["烈焰之心", "火箭背包"] },
      { linkId: 1, name: "女王", pet: "冰牙", equipment: ["巨型箭矢", "天使木偶"] },
      { linkId: 2, name: "咏王", pet: "独角", equipment: ["永恒书卷", "狂暴宝石"] },
      { linkId: 4, name: "冠军", pet: "灵狐", equipment: ["寻踪飞盾", "火箭飞矛"] },
    ],
    ccTroops: [
      { linkId: 53, name: "雪怪", count: 2 },
      { linkId: 5, name: "气球", count: 3 },
      { linkId: 10, name: "亡灵", count: 2 },
      { linkId: 87, name: "滚木车", count: 1, isSiege: true },
      { linkId: 135, name: "部队发射器", count: 1, isSiege: true },
    ],
    ccSpells: [
      { linkId: 98, name: "复活法术", count: 1 },
      { linkId: 123, name: "愤怒法术", count: 1 },
    ],
    steps: [
      "从 6 点方向开打，龙公爵火箭背包和女王巨型箭矢沿同一条线放。",
      "三发地震法术配合，削弱中部建筑。",
      "核心打残后，冠军去另一侧做辅助漏斗。",
      "投掷手+天使进场，沿清理好的路线推核心。",
      "防御开始集火投掷手时下图腾法术吸引火力；龙公爵倒了用复活拉起来。",
    ],
    source: "Blueprint CoC",
    sourceUrl: TH17_URL,
    copyLink:
      "https://link.clashofclans.com/en/?action=CopyArmy&army=h7p4e52_53-1p9e17_20-2p3e4_24-4p10e6_13i2x53-3x5-2x10-1x87-1x135d1x98-1x123u5x7-2x5-1x82-2x6-2x1-1x150-1x10-13x132-2x28-1x87-1x91-1x75s1x2-3x10-5x120-1x9",
  },
  {
    id: "th17-5",
    townHall: 17,
    name: "人海投掷手",
    enName: "Mass Thrower",
    purposes: ["war", "trophy"],
    difficulty: "easy",
    desc: "最简单的 17 本打法：双漏斗+滚木车开路，投掷手隔墙输出，图腾保命。",
    troops: [
      { linkId: 7, name: "天使", count: 5 },
      { linkId: 132, name: "投掷手", count: 13 },
      { linkId: 28, name: "超级炸弹人", count: 2, superBase: { linkId: 4, name: "炸弹人" } },
      { linkId: 82, name: "英雄猎手", count: 1 },
      { linkId: 5, name: "气球", count: 2 },
      { linkId: 6, name: "法师", count: 2 },
      { linkId: 1, name: "弓箭手", count: 4 },
      { linkId: 150, name: "熔炉", count: 1 },
      { linkId: 91, name: "喷火器", count: 1, isSiege: true },
      { linkId: 87, name: "滚木车", count: 1, isSiege: true },
      { linkId: 75, name: "战营", count: 1, isSiege: true },
    ],
    spells: [
      { linkId: 120, name: "图腾法术", count: 8 },
      { linkId: 2, name: "狂暴法术", count: 1 },
      { linkId: 9, name: "毒药法术", count: 1 },
    ],
    heroes: [
      { linkId: 7, name: "龙公爵", pet: "水母", equipment: ["烈焰之心", "爆震器"] },
      { linkId: 1, name: "女王", pet: "独角", equipment: ["动作人偶", "魔镜"] },
      { linkId: 2, name: "咏王", pet: "啾啾", equipment: ["狂暴宝石", "永恒书卷"] },
      { linkId: 4, name: "冠军", pet: "凤凰", equipment: ["寻踪飞盾", "火箭飞矛"] },
    ],
    ccTroops: [
      { linkId: 5, name: "气球", count: 3 },
      { linkId: 10, name: "亡灵", count: 2 },
      { linkId: 53, name: "雪怪", count: 2 },
      { linkId: 87, name: "滚木车", count: 1, isSiege: true },
      { linkId: 135, name: "部队发射器", count: 1, isSiege: true },
    ],
    ccSpells: [
      { linkId: 98, name: "复活法术", count: 1 },
      { linkId: 123, name: "愤怒法术", count: 1 },
    ],
    steps: [
      "咏王从一侧推进清外围、做第一个漏斗。",
      "另一侧下龙公爵+女王，清掉剩余外围建筑。",
      "两侧漏斗做好后，投掷手+滚木车一起进场。",
      "滚木车在前面破墙，投掷手沿直线进核心。",
      "投掷手走到哪、图腾法术就下到哪，吸引防御火力。",
    ],
    source: "Blueprint CoC",
    sourceUrl: TH17_URL,
    copyLink:
      "https://link.clashofclans.com/en/?action=CopyArmy&army=h7p11e52_56-1p3e48_39-2p16e24_4-4p4e6_13i3x5-2x10-2x53-1x87-1x135d1x98-1x123u5x7-13x132-2x28-1x82-2x5-2x6-4x1-1x150-1x91-1x87-1x75s8x120-1x2-1x9",
  },
  // ================= 16 本（3 支）=================
  {
    id: "th16-1",
    townHall: 16,
    name: "投掷手",
    enName: "Thrower Spam",
    purposes: ["war"],
    difficulty: "medium",
    desc: "女王巨型箭矢+龙公爵火箭背包先手开路，投掷手隔墙推核心。",
    troops: [
      { linkId: 7, name: "天使", count: 5 },
      { linkId: 132, name: "投掷手", count: 13 },
      { linkId: 28, name: "超级炸弹人", count: 2, superBase: { linkId: 4, name: "炸弹人" } },
      { linkId: 5, name: "气球", count: 2 },
      { linkId: 6, name: "法师", count: 2 },
      { linkId: 82, name: "英雄猎手", count: 1 },
      { linkId: 1, name: "弓箭手", count: 2 },
      { linkId: 91, name: "喷火器", count: 1, isSiege: true },
      { linkId: 87, name: "滚木车", count: 1, isSiege: true },
      { linkId: 75, name: "战营", count: 1, isSiege: true },
    ],
    spells: [
      { linkId: 10, name: "地震法术", count: 3 },
      { linkId: 9, name: "毒药法术", count: 1 },
      { linkId: 2, name: "狂暴法术", count: 1 },
      { linkId: 120, name: "图腾法术", count: 5 },
    ],
    heroes: [
      { linkId: 7, name: "龙公爵", pet: "凤凰", equipment: ["烈焰之心", "火箭背包"] },
      { linkId: 1, name: "女王", pet: "冰牙", equipment: ["巨型箭矢", "天使木偶"] },
      { linkId: 2, name: "咏王", pet: "独角", equipment: ["狂暴宝石", "永恒书卷"] },
      { linkId: 4, name: "冠军", pet: "灵狐", equipment: ["火箭飞矛", "寻踪飞盾"] },
    ],
    ccTroops: [
      { linkId: 53, name: "雪怪", count: 2 },
      { linkId: 5, name: "气球", count: 2 },
      { linkId: 10, name: "亡灵", count: 2 },
      { linkId: 135, name: "部队发射器", count: 1, isSiege: true },
      { linkId: 188, name: "空中部队发射器", count: 1, isSiege: true },
    ],
    ccSpells: [
      { linkId: 98, name: "复活法术", count: 1 },
      { linkId: 123, name: "愤怒法术", count: 1 },
    ],
    steps: [
      "女王巨型箭矢直线穿多个建筑，瞄准援军城堡附近的重要防御。",
      "龙公爵火箭背包再冲一段，打开缺口。",
      "三发地震法术削弱援军城堡隔间及周边防御。",
      "女王+龙公爵分两侧做漏斗，投掷手+滚木车进核心。",
      "进核心后下图腾法术吸引关键防御，投掷手和天使抱团推进。",
    ],
    source: "Blueprint CoC",
    sourceUrl: TH16_URL,
    copyLink:
      "https://link.clashofclans.com/en/?action=CopyArmy&army=h7p4e52_53-1p9e17_20-2p3e24_4-4p10e13_6i2x53-2x5-2x10-1x135-1x188d1x98-1x123u5x7-13x132-2x28-2x5-2x6-1x82-2x1-1x91-1x87-1x75s3x10-1x9-1x2-5x120",
  },
  {
    id: "th16-2",
    townHall: 16,
    name: "根蔓骑士",
    enName: "Root Rider Spam",
    purposes: ["war"],
    difficulty: "easy-medium",
    desc: "根蔓骑士破墙直推核心，操作简单；能打 18 本。",
    troops: [
      { linkId: 110, name: "根蔓骑士", count: 8 },
      { linkId: 12, name: "武神", count: 8 },
      { linkId: 6, name: "法师", count: 2 },
      { linkId: 82, name: "英雄猎手", count: 1 },
      { linkId: 97, name: "守护者学徒", count: 1 },
      { linkId: 123, name: "德鲁伊", count: 2 },
      { linkId: 26, name: "超级野蛮人", count: 6, superBase: { linkId: 0, name: "野蛮人" } },
      { linkId: 75, name: "战营", count: 1, isSiege: true },
      { linkId: 87, name: "滚木车", count: 1, isSiege: true },
      { linkId: 91, name: "喷火器", count: 1, isSiege: true },
    ],
    spells: [
      { linkId: 2, name: "狂暴法术", count: 2 },
      { linkId: 70, name: "蔓生法术", count: 1 },
      { linkId: 109, name: "冰块法术", count: 4 },
      { linkId: 10, name: "地震法术", count: 1 },
    ],
    heroes: [
      { linkId: 7, name: "龙公爵", pet: "凤凰", equipment: ["烈焰之心", "火箭背包"] },
      { linkId: 1, name: "女王", pet: "独角", equipment: ["天使木偶", "巨型箭矢"] },
      { linkId: 2, name: "咏王", pet: "猛蜥", equipment: ["治疗书卷", "永恒书卷"] },
      { linkId: 4, name: "冠军", pet: "灵狐", equipment: ["野猪骑士木偶", "雷电战靴"] },
    ],
    ccTroops: [
      { linkId: 53, name: "雪怪", count: 2 },
      { linkId: 5, name: "气球", count: 2 },
      { linkId: 10, name: "亡灵", count: 2 },
      { linkId: 87, name: "滚木车", count: 1, isSiege: true },
      { linkId: 135, name: "部队发射器", count: 1, isSiege: true },
    ],
    ccSpells: [
      { linkId: 98, name: "复活法术", count: 1 },
      { linkId: 9, name: "毒药法术", count: 1 },
    ],
    steps: [
      "龙公爵一侧开漏斗，冰块法术保他清建筑。",
      "另一侧下几个超级野蛮人清外围、做第二个漏斗。",
      "两侧清好后，根蔓骑士带辅助部队直推核心。",
      "滚木车跟在主力后面破墙开隔间，冠军随时点杀关键防御。",
      "根蔓骑士进核心后对危险区域下蔓生法术；龙公爵倒了用复活拉起来。",
    ],
    source: "Blueprint CoC",
    sourceUrl: TH16_URL,
    copyLink:
      "https://link.clashofclans.com/en/?action=CopyArmy&army=h7p4e52_53-1p3e20_17-2p7e34_4-4p10e9_40i2x53-2x5-2x10-1x87-1x135d1x98-1x9u8x110-8x12-2x6-1x82-1x97-2x123-6x26-1x75-1x87-1x91s2x2-1x70-4x109-1x10",
  },
  {
    id: "th16-3",
    townHall: 16,
    name: "九头蛇",
    enName: "Hydra Spam",
    purposes: ["war"],
    difficulty: "easy-medium",
    desc: "飞龙+龙骑空军抱团推核心，能打 18 本。",
    troops: [
      { linkId: 8, name: "飞龙", count: 8 },
      { linkId: 23, name: "龙宝", count: 1 },
      { linkId: 5, name: "气球", count: 9 },
      { linkId: 65, name: "龙骑", count: 4 },
      { linkId: 1, name: "弓箭手", count: 1 },
      { linkId: 10, name: "亡灵", count: 2 },
      { linkId: 75, name: "战营", count: 1, isSiege: true },
      { linkId: 87, name: "滚木车", count: 1, isSiege: true },
      { linkId: 91, name: "喷火器", count: 1, isSiege: true },
    ],
    spells: [
      { linkId: 2, name: "狂暴法术", count: 1 },
      { linkId: 109, name: "冰块法术", count: 4 },
      { linkId: 10, name: "地震法术", count: 1 },
      { linkId: 120, name: "图腾法术", count: 1 },
      { linkId: 70, name: "蔓生法术", count: 1 },
      { linkId: 9, name: "毒药法术", count: 1 },
    ],
    heroes: [
      { linkId: 7, name: "龙公爵", pet: "水母", equipment: ["烈焰之心", "反击卡组"] },
      { linkId: 1, name: "女王", pet: "独角", equipment: ["巨型箭矢", "天使木偶"] },
      { linkId: 2, name: "咏王", pet: "闪枭", equipment: ["狂暴宝石", "永恒书卷"], wardenMode: true },
      { linkId: 6, name: "王子", pet: "凤凰", equipment: ["陨星法杖", "暗黑魔球"] },
    ],
    ccTroops: [
      { linkId: 81, name: "超级飞龙", count: 1, superBase: { linkId: 8, name: "飞龙" } },
      { linkId: 10, name: "亡灵", count: 5 },
      { linkId: 62, name: "攻城投石车", count: 1, isSiege: true },
      { linkId: 188, name: "空中部队发射器", count: 1, isSiege: true },
    ],
    ccSpells: [
      { linkId: 98, name: "复活法术", count: 1 },
      { linkId: 123, name: "愤怒法术", count: 1 },
    ],
    steps: [
      "龙公爵开路打高价值防御，顺手做漏斗。",
      "冰块法术保龙公爵，让他多清一段。",
      "漏斗做好后从另一侧下飞龙，让大部队朝核心走、别散开。",
      "攻城战车帮开隔间，飞龙进危险区时下蔓生法术。",
      "英雄技能看准时机开；龙公爵倒了用复活+冰块法术拉起来继续清。",
    ],
    source: "Blueprint CoC",
    sourceUrl: TH16_URL,
    copyLink:
      "https://link.clashofclans.com/en/?action=CopyArmy&army=h7p11e52_60-1p3e17_20-2m1p2e24_4-6p4e49_43i1x62-1x188-1x81-5x10d1x98-1x123u8x8-1x23-9x5-4x65-1x1-2x10-1x75-1x87-1x91s1x2-4x109-1x10-1x120-1x70-1x9",
  },
  // ================= 15 本（3 支）=================
  {
    id: "th15-1",
    townHall: 15,
    name: "超级雪怪",
    enName: "Super Yeti Smash",
    purposes: ["war"],
    difficulty: "easy-medium",
    desc: "超级雪怪抱团推核心，龙公爵+女王双漏斗开路。",
    troops: [
      { linkId: 7, name: "天使", count: 4 },
      { linkId: 5, name: "气球", count: 2 },
      { linkId: 1, name: "弓箭手", count: 4 },
      { linkId: 6, name: "法师", count: 3 },
      { linkId: 23, name: "龙宝", count: 1 },
      { linkId: 28, name: "超级炸弹人", count: 2, superBase: { linkId: 4, name: "炸弹人" } },
      { linkId: 58, name: "冰人", count: 1 },
      { linkId: 82, name: "英雄猎手", count: 1 },
      { linkId: 123, name: "德鲁伊", count: 1 },
      { linkId: 147, name: "超级雪怪", count: 5, superBase: { linkId: 53, name: "雪怪" } },
      { linkId: 91, name: "喷火器", count: 1, isSiege: true },
      { linkId: 87, name: "滚木车", count: 1, isSiege: true },
      { linkId: 75, name: "战营", count: 1, isSiege: true },
    ],
    spells: [
      { linkId: 70, name: "蔓生法术", count: 1 },
      { linkId: 2, name: "狂暴法术", count: 2 },
      { linkId: 17, name: "骷髅法术", count: 1 },
      { linkId: 109, name: "冰块法术", count: 4 },
    ],
    heroes: [
      { linkId: 0, name: "蛮王", pet: "大牦", equipment: ["尖刺足球", "灵蛇手镯"] },
      { linkId: 1, name: "女王", pet: "独角", equipment: ["冰冻箭", "魔镜"] },
      { linkId: 2, name: "咏王", pet: "猛蜥", equipment: ["永恒书卷", "治疗书卷"] },
      { linkId: 7, name: "龙公爵", pet: "凤凰", equipment: ["烈焰之心", "反击卡组"] },
    ],
    ccTroops: [
      { linkId: 53, name: "雪怪", count: 2 },
      { linkId: 12, name: "武神", count: 1 },
      { linkId: 0, name: "野蛮人", count: 1 },
      { linkId: 5, name: "气球", count: 1 },
      { linkId: 87, name: "滚木车", count: 1, isSiege: true },
    ],
    ccSpells: [
      { linkId: 98, name: "复活法术", count: 1 },
      { linkId: 9, name: "毒药法术", count: 1 },
    ],
    steps: [
      "龙公爵一侧深清做漏斗，冰块法术保他。",
      "女王另一侧做第二个漏斗，别让超级雪怪被边路建筑勾走。",
      "破开第一层墙，超级雪怪+蛮王+滚木车一起进场。",
      "主力抱团推核心，咏王火炬看准时机开。",
      "后方出问题时用蔓生法术控住；龙公爵倒了用复活+冰块拉起来。",
    ],
    source: "Blueprint CoC",
    sourceUrl: TH15_URL,
    copyLink:
      "https://link.clashofclans.com/en/?action=CopyArmy&army=h0p1e14_32-1p3e15_39-2p7e4_34-7p4e52_60i1x87-2x53-1x12-1x0-1x5d1x98-1x9u4x7-2x5-4x1-3x6-1x23-2x28-1x58-1x82-1x123-5x147-1x91-1x87-1x75s1x70-2x2-1x17-4x109",
  },
  {
    id: "th15-2",
    townHall: 15,
    name: "九头蛇",
    enName: "Hydra Spam",
    purposes: ["war"],
    difficulty: "easy",
    desc: "飞龙+龙骑空军直推，最简单的 15 本三星打法。",
    troops: [
      { linkId: 5, name: "气球", count: 6 },
      { linkId: 1, name: "弓箭手", count: 1 },
      { linkId: 8, name: "飞龙", count: 7 },
      { linkId: 10, name: "亡灵", count: 2 },
      { linkId: 23, name: "龙宝", count: 2 },
      { linkId: 65, name: "龙骑", count: 5 },
      { linkId: 52, name: "攻城飞艇", count: 1, isSiege: true },
      { linkId: 62, name: "攻城投石车", count: 1, isSiege: true },
      { linkId: 91, name: "喷火器", count: 1, isSiege: true },
    ],
    spells: [
      { linkId: 70, name: "蔓生法术", count: 1 },
      { linkId: 2, name: "狂暴法术", count: 1 },
      { linkId: 9, name: "毒药法术", count: 1 },
      { linkId: 10, name: "地震法术", count: 1 },
      { linkId: 5, name: "冰冻法术", count: 1 },
      { linkId: 109, name: "冰块法术", count: 4 },
    ],
    heroes: [
      { linkId: 7, name: "龙公爵", pet: "凤凰", equipment: ["烈焰之心", "反击卡组"] },
      { linkId: 6, name: "王子", pet: "", equipment: ["陨星法杖", "暗黑魔球"] },
      { linkId: 2, name: "咏王", pet: "闪枭", equipment: ["永恒书卷", "治疗书卷"], wardenMode: true },
      { linkId: 4, name: "冠军", pet: "地兽", equipment: ["寻踪飞盾", "火箭飞矛"] },
    ],
    ccTroops: [
      { linkId: 81, name: "超级飞龙", count: 1, superBase: { linkId: 8, name: "飞龙" } },
      { linkId: 23, name: "龙宝", count: 1 },
      { linkId: 188, name: "空中部队发射器", count: 1, isSiege: true },
    ],
    ccSpells: [
      { linkId: 98, name: "复活法术", count: 1 },
      { linkId: 120, name: "图腾法术", count: 1 },
    ],
    steps: [
      "龙公爵+冠军先做漏斗，清两侧建筑和防御。",
      "冠军技能早开，点掉重要防御多赚价值。",
      "两侧控住后下九头蛇，飞龙+龙骑朝核心和大本推。",
      "冰块法术保龙公爵继续深清，蔓生法术控危险防御或开干净路线。",
      "法术别一次全交，看局势补；龙公爵单刷价值够大时把冠军留到收尾。",
    ],
    source: "Blueprint CoC",
    sourceUrl: TH15_URL,
    copyLink:
      "https://link.clashofclans.com/en/?action=CopyArmy&army=h7p4e52_60-6e49_43-2m1p2e4_34-4p8e6_13i1x81-1x23-1x188d1x98-1x120u6x5-1x1-7x8-2x10-2x23-5x65-1x52-1x62-1x91s1x70-1x2-1x9-1x10-1x5-4x109",
  },
  {
    id: "th15-3",
    townHall: 15,
    name: "根蔓骑士",
    enName: "Root Rider Spam",
    purposes: ["war"],
    difficulty: "easy-medium",
    desc: "根蔓骑士破墙直推核心，龙公爵+女王双漏斗开路。",
    troops: [
      { linkId: 6, name: "法师", count: 2 },
      { linkId: 12, name: "武神", count: 9 },
      { linkId: 26, name: "超级野蛮人", count: 7, superBase: { linkId: 0, name: "野蛮人" } },
      { linkId: 82, name: "英雄猎手", count: 1 },
      { linkId: 97, name: "守护者学徒", count: 1 },
      { linkId: 110, name: "根蔓骑士", count: 8 },
      { linkId: 1, name: "弓箭手", count: 3 },
      { linkId: 123, name: "德鲁伊", count: 1 },
      { linkId: 91, name: "喷火器", count: 1, isSiege: true },
      { linkId: 52, name: "攻城飞艇", count: 1, isSiege: true },
      { linkId: 87, name: "滚木车", count: 1, isSiege: true },
    ],
    spells: [
      { linkId: 5, name: "冰冻法术", count: 2 },
      { linkId: 70, name: "蔓生法术", count: 1 },
      { linkId: 109, name: "冰块法术", count: 4 },
      { linkId: 2, name: "狂暴法术", count: 1 },
      { linkId: 17, name: "骷髅法术", count: 1 },
    ],
    heroes: [
      { linkId: 7, name: "龙公爵", pet: "凤凰", equipment: ["反击卡组", "烈焰之心"] },
      { linkId: 1, name: "女王", pet: "独角", equipment: ["冰冻箭", "魔镜"] },
      { linkId: 2, name: "咏王", pet: "冰牙", equipment: ["永恒书卷", "治疗书卷"] },
      { linkId: 4, name: "冠军", pet: "地兽", equipment: ["火箭飞矛", "雷电战靴"] },
    ],
    ccTroops: [
      { linkId: 53, name: "雪怪", count: 2 },
      { linkId: 12, name: "武神", count: 1 },
      { linkId: 6, name: "法师", count: 1 },
      { linkId: 1, name: "弓箭手", count: 2 },
      { linkId: 87, name: "滚木车", count: 1, isSiege: true },
    ],
    ccSpells: [
      { linkId: 98, name: "复活法术", count: 1 },
      { linkId: 9, name: "毒药法术", count: 1 },
    ],
    steps: [
      "龙公爵一侧开漏斗，冰块法术保他。",
      "女王另一侧做第二个漏斗，别让主力被边路勾走。",
      "路线清好后，根蔓骑士朝大本方向进场。",
      "滚木车随主力破墙开核心，蔓生法术控鹰炮等重火力。",
      "剩余法术和英雄技能跟上补伤害，龙公爵从侧面继续支援。",
    ],
    source: "Blueprint CoC",
    sourceUrl: TH15_URL,
    copyLink:
      "https://link.clashofclans.com/en/?action=CopyArmy&army=h7p4e60_52-1p3e15_39-2p9e4_34-4p8e13_40i2x53-1x12-1x87-1x6-2x1d1x98-1x9u2x6-9x12-7x26-1x82-1x97-8x110-3x1-1x123-1x91-1x52-1x87s2x5-1x70-4x109-1x2-1x17",
  },
];
