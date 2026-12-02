/**
 * 阵型库精选集
 * ============
 * 24 条：大本 15 / 16 / 17 × 战争 / 打资源 / 冲杯 / 混合，各 2 条。
 *
 * 链接铁律（2026-12-02 核实）：
 * - 每条的 gameUrl 都是在来源站的“复制 / Base Link”按钮上亲手点开、
 *   跟到 link.clashofclans.com 着陆页确认过的真实游戏内链接，绝无编造。
 *   链接是作者分享的，作者在游戏里删阵后会失效——页面上已如实说明。
 * - sourceUrl 是来源站的阵型页（列表页或详情页），用户可在源站查看原图、
 *   重新复制。不要 hotlink 别站的图片，本文件不含任何外站图片地址。
 * - 若某条将来拿不到游戏内链接，只能填 sourceUrl、不填 gameUrl，
 *   页面会显示“去源站查看 / 复制”，绝不冒充一键进游戏。
 *
 * 配图（2026-12-02）：每条的 image 是从来源站页面上亲手核对过的阵型图
 * （ClashCodes 列表页按 Base 序号逐条跟游戏链接核对 gameUrl id；
 * clashofclans-layouts.com 详情页是原图），下载到本地
 * frontend/public/layouts/ 自托管，不 hotlink。5 条 17 本（war-1/2、
 * trophy-1/2、hybrid-1）无图：其来源页 10-best-th17-base-links
 * 抓取超时无法重试，留空等以后补。
 *
 * 来源站（核实于 2026-12-02）：
 * - ClashCodes（clashcodes.com）：列表页，每条都有“Base Link | Copy Layout”
 * - Clash of Clans Layouts（clashofclans-layouts.com）：详情页有
 *   “Base Link | Copy this Plan”，跟链接确认过着陆页
 */

export type LayoutCategory = "war" | "farming" | "trophy" | "hybrid";

export interface BaseLayout {
  /** 唯一 id：th{大本}-{类型}-{序号} */
  id: string;
  townHall: 15 | 16 | 17;
  category: LayoutCategory;
  /** 中文名（按来源站标题翻译/概括，不编阵型） */
  name: string;
  /** 一句话说明：适合什么打法 / 防什么（按来源站原文概括） */
  desc: string;
  /** 来源站名字 */
  source: string;
  /** 来源站的阵型页（列表页或详情页） */
  sourceUrl: string;
  /** 游戏内复制链接（核实过的才有；没有就只显示来源页入口） */
  gameUrl?: string;
  /** 本地阵型预览图（frontend/public/layouts/<id>.jpg，2026-12-02 从来源站下载；
      没有的条目不填，卡片保持文字样式） */
  image?: string;
}

export const LAYOUT_CATEGORIES: {
  value: LayoutCategory;
  label: string;
}[] = [
  { value: "war", label: "战争" },
  { value: "farming", label: "打资源" },
  { value: "trophy", label: "冲杯" },
  { value: "hybrid", label: "混合" },
];

export function categoryMeta(category: LayoutCategory) {
  return LAYOUT_CATEGORIES.find((c) => c.value === category)!;
}

export const LAYOUTS: BaseLayout[] = [
  // ── 17 本 · 战争（ClashCodes：10 Best TH17 Base Layouts）──
  {
    id: "th17-war-1",
    townHall: 17,
    category: "war",
    name: "蛋糕炮台·全能防御",
    desc: "蛋糕炮台溅射加爆炸，克制成群推进的投掷手，部落战 / CWL 主力阵",
    source: "ClashCodes",
    sourceUrl: "https://clashcodes.com/10-best-th17-base-links",
    image: "/layouts/th17-war-1.jpg",
    gameUrl:
      "https://link.clashofclans.com/en?action=OpenLayout&id=TH17%3AWB%3AAAAAGAAAAAK-vkMQBoHW_0buKGwMYYKD",
  },
  {
    id: "th17-war-2",
    townHall: 17,
    category: "war",
    name: "陨石魔像·部落战阵",
    desc: "多隔间拖住陨石魔像，层层消耗，不让它直捣大本",
    source: "ClashCodes",
    sourceUrl: "https://clashcodes.com/10-best-th17-base-links",
    image: "/layouts/th17-war-2.jpg",
    gameUrl:
      "https://link.clashofclans.com/en?action=OpenLayout&id=TH17%3AWB%3AAAAAGAAAAAK-vks5oBboTa7hozS4wLd6",
  },
  // ── 17 本 · 打资源（ClashCodes：Top 10 TH17 Farming Bases）──
  {
    id: "th17-farm-1",
    image: "/layouts/th17-farm-1.jpg",
    townHall: 17,
    category: "farming",
    name: "混合打资源·黑油保护",
    desc: "黑油贴大本重点保护，金水和黑油都难偷，逼对手只拿 2 星",
    source: "ClashCodes",
    sourceUrl:
      "https://clashcodes.com/top-10-th17-farming-base-links-anti-2-star",
    gameUrl:
      "https://link.clashofclans.com/en?action=OpenLayout&id=TH17%3AHV%3AAAAAGAAAAAKzNL611u_pnCOi-fJ7TiN_",
  },
  {
    id: "th17-farm-2",
    image: "/layouts/th17-farm-2.jpg",
    townHall: 17,
    category: "farming",
    name: "双狂暴·资源保护阵",
    desc: "主防偷资源哥布林，仓库分格，路难走就没人愿意打",
    source: "ClashCodes",
    sourceUrl:
      "https://clashcodes.com/top-10-th17-farming-base-links-anti-2-star",
    gameUrl:
      "https://link.clashofclans.com/en?action=OpenLayout&id=TH17%3AHV%3AAAAAGAAAAAKzNUtEjIPniMWIulWkJiK0",
  },
  // ── 17 本 · 冲杯（ClashCodes：10 Best TH17 Base Layouts）──
  {
    id: "th17-trophy-1",
    townHall: 17,
    category: "trophy",
    name: "传奇防三星阵",
    desc: "中央蛋糕炮台加地狱塔，传奇联赛里守住不被三星",
    source: "ClashCodes",
    sourceUrl: "https://clashcodes.com/10-best-th17-base-links",
    image: "/layouts/th17-trophy-1.jpg",
    gameUrl:
      "https://link.clashofclans.com/en?action=OpenLayout&id=TH17%3AWB%3AAAAAGAAAAAK-vtpsXIP57PiU0cx8oUHy",
  },
  {
    id: "th17-trophy-2",
    townHall: 17,
    category: "trophy",
    name: "防女皇冠军·传奇阵",
    desc: "防御分开站，女皇冠军一次清不掉几个关键防御",
    source: "ClashCodes",
    sourceUrl: "https://clashcodes.com/10-best-th17-base-links",
    image: "/layouts/th17-trophy-2.jpg",
    gameUrl:
      "https://link.clashofclans.com/en?action=OpenLayout&id=TH17%3AWB%3AAAAAGAAAAAK-vt_oI-njsVFJxgs06ca_",
  },
  // ── 17 本 · 混合（ClashCodes）──
  {
    id: "th17-hybrid-1",
    townHall: 17,
    category: "hybrid",
    name: "大本死区·混合阵",
    desc: "大本周大片死区，部队打不到大本，只能绕路吃伤害",
    source: "ClashCodes",
    sourceUrl: "https://clashcodes.com/10-best-th17-base-links",
    image: "/layouts/th17-hybrid-1.jpg",
    gameUrl:
      "https://link.clashofclans.com/en?action=OpenLayout&id=TH17%3AWB%3AAAAAGAAAAAK-vtznQYLXwz_2YDAXmwA-",
  },
  {
    id: "th17-hybrid-2",
    image: "/layouts/th17-hybrid-2.jpg",
    townHall: 17,
    category: "hybrid",
    name: "地面+空中·混合阵",
    desc: "复杂走位同时防地面和空中，资源和杯一起守",
    source: "ClashCodes",
    sourceUrl:
      "https://clashcodes.com/top-10-th17-farming-base-links-anti-2-star",
    gameUrl:
      "https://link.clashofclans.com/en?action=OpenLayout&id=TH17%3AHV%3AAAAAGAAAAAKzNR-3ymEB1LW1v8JbpB-C",
  },

  // ── 16 本 · 战争（ClashCodes：10 Latest TH16 Bases | War & Ranked）──
  {
    id: "th16-war-1",
    image: "/layouts/th16-war-1.jpg",
    townHall: 16,
    category: "war",
    name: "双毒塔·大本死区阵",
    desc: "大本死区拉长进攻路线，毒塔削弱进来的英雄",
    source: "ClashCodes",
    sourceUrl:
      "https://clashcodes.com/top-10-th16-base-layouts-war-cwl-ranked-battle",
    gameUrl:
      "https://link.clashofclans.com/en?action=OpenLayout&id=TH16%3AWB%3AAAAAGAAAAALA1ThjrgWNJYQ3QtwGCE2J",
  },
  {
    id: "th16-war-2",
    image: "/layouts/th16-war-2.jpg",
    townHall: 16,
    category: "war",
    name: "巨石碑·防二星部落战阵",
    desc: "巨石碑护大本，隐形塔藏大本，援军配超级亡灵",
    source: "ClashCodes",
    sourceUrl:
      "https://clashcodes.com/top-10-th16-base-layouts-war-cwl-ranked-battle",
    gameUrl:
      "https://link.clashofclans.com/en?action=OpenLayout&id=TH16%3AWB%3AAAAAGAAAAALA1Tu2BJOjPm3gNrCfQ1E4",
  },
  // ── 16 本 · 打资源（ClashCodes：TH16 Farming Bases）──
  {
    id: "th16-farm-1",
    image: "/layouts/th16-farm-1.jpg",
    townHall: 16,
    category: "farming",
    name: "打资源·全能防护阵",
    desc: "部队绕外围走，仓库难碰，少丢金水黑油",
    source: "ClashCodes",
    sourceUrl:
      "https://clashcodes.com/10-best-th16-farming-bases-for-maximum-loots-in-clash-of-clans",
    gameUrl:
      "https://link.clashofclans.com/en?action=OpenLayout&id=TH16%3AHV%3AAAAAGAAAAAKyqXnE-i8RfvP5YIuUwuuJ",
  },
  {
    id: "th16-farm-2",
    image: "/layouts/th16-farm-2.jpg",
    townHall: 16,
    category: "farming",
    name: "黑油防御·打资源阵",
    desc: "黑油放核心重防，偷资源不划算",
    source: "ClashCodes",
    sourceUrl:
      "https://clashcodes.com/10-best-th16-farming-bases-for-maximum-loots-in-clash-of-clans",
    gameUrl:
      "https://link.clashofclans.com/en?action=OpenLayout&id=TH16%3AHV%3AAAAAGAAAAAKykj9xtBkglx8Z5PlqREbL",
  },
  // ── 16 本 · 冲杯（ClashCodes：10 Latest TH16 Bases | War & Ranked）──
  {
    id: "th16-trophy-1",
    image: "/layouts/th16-trophy-1.jpg",
    townHall: 16,
    category: "trophy",
    name: "传奇熔电龙阵",
    desc: "不规则墙减电龙链伤，英雄猎手点杀进来的英雄",
    source: "ClashCodes",
    sourceUrl:
      "https://clashcodes.com/top-10-th16-base-layouts-war-cwl-ranked-battle",
    gameUrl:
      "https://link.clashofclans.com/en?action=OpenLayout&id=TH16%3AWB%3AAAAAGAAAAALA1s46pIxcM3gQuWTo1V3D",
  },
  {
    id: "th16-trophy-2",
    image: "/layouts/th16-trophy-2.jpg",
    townHall: 16,
    category: "trophy",
    name: "联赛·奖杯保护阵",
    desc: "大本死区加隐形塔，联赛里逼对手低摧毁",
    source: "ClashCodes",
    sourceUrl:
      "https://clashcodes.com/top-10-th16-base-layouts-war-cwl-ranked-battle",
    gameUrl:
      "https://link.clashofclans.com/en?action=OpenLayout&id=TH16%3AWB%3AAAAAGAAAAALA1TrTWFTRBYXShcW9Z4d3",
  },
  // ── 16 本 · 混合（Clash of Clans Layouts 详情页，站内标注 Hybrid）──
  {
    id: "th16-hybrid-1",
    image: "/layouts/th16-hybrid-1.jpg",
    townHall: 16,
    category: "hybrid",
    name: "奖杯防御·混合阵 #72",
    desc: "来源站标注 Hybrid，奖杯和资源兼顾的 16 本混合阵",
    source: "Clash of Clans Layouts",
    sourceUrl: "https://clashofclans-layouts.com/plans/th_16/defence_72.html",
    gameUrl:
      "https://link.clashofclans.com/en?action=OpenLayout&id=TH16%3AWB%3AAAAAEAAAAALOZmQYEFdO0-jjS05D0wvN",
  },
  {
    id: "th16-hybrid-2",
    image: "/layouts/th16-hybrid-2.jpg",
    townHall: 16,
    category: "hybrid",
    name: "满级混合阵 #74",
    desc: "满级 16 本混合阵，奖杯资源一把抓",
    source: "Clash of Clans Layouts",
    sourceUrl: "https://clashofclans-layouts.com/plans/th_16/defence_74.html",
    gameUrl:
      "https://link.clashofclans.com/en?action=OpenLayout&id=TH16%3AHV%3AAAAAEAAAAALR4qUObhc36tyacF3WQErY",
  },

  // ── 15 本 · 战争（ClashCodes：TH15 Legend Base Links）──
  {
    id: "th15-war-1",
    image: "/layouts/th15-war-1.jpg",
    townHall: 15,
    category: "war",
    name: "双狂暴·部落战阵",
    desc: "狂暴塔加成巨石碑和英雄，防三星",
    source: "ClashCodes",
    sourceUrl:
      "https://clashcodes.com/10-legend-th15baselinks-for-unbeatable-clanwar-defense",
    gameUrl:
      "https://link.clashofclans.com/en?action=OpenLayout&id=TH15%3AWB%3AAAAAKQAAAAKmAiaLpqjh1HHR89AQHrPZ",
  },
  {
    id: "th15-war-2",
    image: "/layouts/th15-war-2.jpg",
    townHall: 15,
    category: "war",
    name: "防树根骑手·联赛阵",
    desc: "英雄站位加狂暴塔覆盖克制树根骑手，联赛和传奇都能用",
    source: "ClashCodes",
    sourceUrl:
      "https://clashcodes.com/10-legend-th15baselinks-for-unbeatable-clanwar-defense",
    gameUrl:
      "https://link.clashofclans.com/en?action=OpenLayout&id=TH15%3AWB%3AAAAAKQAAAAKmAjLdhWhe8sSAqC6W7ZsJ",
  },
  // ── 15 本 · 打资源（Clash of Clans Layouts 详情页）──
  {
    id: "th15-farm-1",
    image: "/layouts/th15-farm-1.jpg",
    townHall: 15,
    category: "farming",
    name: "打资源·防二星 #40",
    desc: "仓库分格保护，偷资源要多花法术",
    source: "Clash of Clans Layouts",
    sourceUrl: "https://clashofclans-layouts.com/plans/th_15/farm_40.html",
    gameUrl:
      "https://link.clashofclans.com/en?action=OpenLayout&id=TH15%3AHV%3AAAAARQAAAAJQaU9nNSe5bxH0c_znQ-s4",
  },
  {
    id: "th15-farm-2",
    image: "/layouts/th15-farm-2.jpg",
    townHall: 15,
    category: "farming",
    name: "打资源·防三星 #38",
    desc: "防三星全能打资源阵，资源守得住",
    source: "Clash of Clans Layouts",
    sourceUrl: "https://clashofclans-layouts.com/plans/th_15/farm_38.html",
    gameUrl:
      "https://link.clashofclans.com/en?action=OpenLayout&id=TH15%3AHV%3AAAAARQAAAAJOR-8Js4wWEQz-vc8N2FyC",
  },
  // ── 15 本 · 冲杯（ClashCodes）──
  {
    id: "th15-trophy-1",
    image: "/layouts/th15-trophy-1.jpg",
    townHall: 15,
    category: "trophy",
    name: "传奇防三星阵",
    desc: "传奇联赛验证，防电龙和超级飞艇",
    source: "ClashCodes",
    sourceUrl:
      "https://clashcodes.com/top-5-best-coc-th15-base-links-war-hybrid-farming",
    gameUrl:
      "https://link.clashofclans.com/en?action=OpenLayout&id=TH15%3AHV%3AAAAAGAAAAAKOHRc1zkd3KZnQs1MjcJPh",
  },
  {
    id: "th15-trophy-2",
    image: "/layouts/th15-trophy-2.jpg",
    townHall: 15,
    category: "trophy",
    name: "排位双毒塔阵",
    desc: "双毒塔加特斯拉田，防树根骑手冲杯",
    source: "ClashCodes",
    sourceUrl:
      "https://clashcodes.com/10-legend-th15baselinks-for-unbeatable-clanwar-defense",
    gameUrl:
      "https://link.clashofclans.com/en?action=OpenLayout&id=TH15%3AWB%3AAAAAKQAAAAKmAiioLfVJNk30lKqRNMZ4",
  },
  // ── 15 本 · 混合（ClashCodes）──
  {
    id: "th15-hybrid-1",
    image: "/layouts/th15-hybrid-1.jpg",
    townHall: 15,
    category: "hybrid",
    name: "地面+空中·混合阵",
    desc: "狂暴女王和王子火力覆盖地面空中，战争和日常通用",
    source: "ClashCodes",
    sourceUrl:
      "https://clashcodes.com/10-legend-th15baselinks-for-unbeatable-clanwar-defense",
    gameUrl:
      "https://link.clashofclans.com/en?action=OpenLayout&id=TH15%3AWB%3AAAAAKQAAAAKmAzSfoY4Obl1JkX8jUFjx",
  },
  {
    id: "th15-hybrid-2",
    image: "/layouts/th15-hybrid-2.jpg",
    townHall: 15,
    category: "hybrid",
    name: "混合·战争打资源阵",
    desc: "建筑小屋给地狱塔和散射回血，战争打资源两用",
    source: "ClashCodes",
    sourceUrl:
      "https://clashcodes.com/top-5-best-coc-th15-base-links-war-hybrid-farming",
    gameUrl:
      "https://link.clashofclans.com/en?action=OpenLayout&id=TH15%3AHV%3AAAAAGAAAAAKOHQ842fQ6K-EKqV069uAn",
  },
];
