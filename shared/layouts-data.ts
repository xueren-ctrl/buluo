/**
 * 阵型库精选集（国服分享码版）
 * ============================
 * 36 条：大本 15 / 16 / 17 各 8 条（战争 / 打资源 / 冲杯 / 混合，各 2 条）；
 * 大本 18 / 19 各 6 条（战争 / 打资源 / 冲杯，各 2 条）。
 * 混合暂缺：2026-12-07 在黑羽COC、163、233乐园、Bilibili 均未找到
 * 18/19 本明确标注 全能/万能/两用 或“家乡+部落战双用”的来源，
 * 未用其他类别或低本/国际服码充数，共 12 条（目标 16 条，缺 4 条混合）。
 *
 * 国服分享码铁律（2026-12-03 核实）：
 * - 每条的 shareCode 都是从来源页原文抄录的国服分享码，绝无编造。
 *   两种来源形式：①来源页原文直接印出的短码（A 档）；②来源页国服
 *   长链接（link.clashofclans.com/cn?action=OpenLayout&id=…）的 id
 *   参数仅做 URL 解码（%3A→:，其余逐字照抄）得到的码（B 档）。
 *   国际服链接（/en）与国服码 payload 完全不同，绝不能改写。
 * - 国服和国际服阵型链接不互通：国服玩家粘国际服链接会报
 *   “未搜索到阵型”。本站只收国服码；gameUrl 只填核实过的国服
 *   长链接（cn + platform=tencent），没有就不填。
 * - 分享码是作者在国服分享的，作者在游戏里删阵后会失效——页面上
 *   已如实说明。sourceUrl 是来源页，用户可在源站查看原图、重新复制。
 * - 分类口径：战争一律 WB 码；打资源一律 HV 码（家乡护资源）；
 *   冲杯 HV/WB 以来源为准；混合只收来源明确写 全能/万能/两用
 *   或“家乡+部落战双用”的家乡阵。分类是按来源站原文归的。
 *
 * 验证方式（2026-12-03）：
 * - 黑羽COC（coc.6oh.cn）：站内复制接口实取——POST /kj/ajax.aspx
 *  （act=zhenxing_fz，data={"sid":…}），返回 ok,THxx:… 即码本身。
 *   每条一个全新 session（该站匿名每个 session 只给一次复制）。
 * - 163 / 233乐园：来源页 HTML 原文逐字核对（长链接 id 参数解码）。
 * - Bilibili：视频简介多轮搜索原文比对一致；2026-12-03 盒子真 Chrome
 *   逐条复核完毕——视频页 __INITIAL_STATE__.videoData.desc 原文含码
 *   （国服长链接 id 参数 URL 编码形式，平台 tencent）：BV1ian46ZEoL
 *   （15 本战争②）、BV1DQ4y1t77w（15 本打资源①）、BV1EF411d7Xg
 *   （15 本冲杯①②）、BV1u54BzrEyw（17 本冲杯①②）共 6 条全部核实。
 *   注：B 站 desc 是异步拉取的，时有时无（风控 412），复核时需多等
 *   / 多刷几次；curl 直抓和 r.jina.ai 均被 412 挡住。
 *
 * 2026-12-04 复核：%3A 转录系统性错误——9 条 B 档码解码时把 %3A 末尾的 A 多数进码里，
 *   各长 1 字符，已按来源原文修正；自查规则：真码全长 40 字符，41 字符的 B 档码即错。
 * 2026-12-07 补 18/19 本（12 条）：黑羽 9 条复制接口实取，两次独立取回
 *   结果一致；163 两篇长链接 id 解码，逐条与原文逐字比对，12 条码全长
 *   均为 40 字符。注意 163 冲杯 TOP10 原文里 Top 10 断行成“Top 1\n0”，
 *   按 Top 号取码须以每段的“国服链接”为准（Top 01 码是
 *   TH18:WB:AAAAAwAAAAAjzZE_k__n3L73nZSzT0h2，jzXGp0… 是 Top 10 的码）。
 *   黑羽 19 本“部落战”标题条目多返回 HV 码，按“战争一律 WB 码”口径未收
 *   作战争；黑羽 25093 与 25094 取回同一码（疑似重复上架），只收 25094。
 * 配图（2026-12-03）:13 条有图，来自黑羽COC 详情页原图，下载到本地
 * frontend/public/layouts/ 自托管（720px q75，不 hotlink）。其余 11 条
 * 来源页未提供可用图片直链，留空，卡片保持文字样式。
 * 配图（2026-12-07）:18/19 本新增 7 条有图（黑羽详情页原图，720px q75）；
 * 19 本冲杯 2 条（黑羽 25239/25279）详情页无原图、留空；163 来源 3 条
 * 文章页无可用图片直链、留空。现有图共 20 条。
 *
 * 来源站（核实于 2026-12-03）：
 * - 黑羽COC（coc.6oh.cn）：国服阵型站，条目自带“国服”标注和复制按钮
 * - 网易号「部落冲突打法锦集」（163.com）：国服阵型文章，国服/国际服链接对照列
 * - 233乐园（new.233leyuan.com）：转载 XO 等创作者的国服阵型文案
 * - Bilibili 国服创作者（coc星辉、巨人化的利威尔等）：视频简介里的国服码
 */

export type LayoutCategory = "war" | "farming" | "trophy" | "hybrid";

export interface BaseLayout {
  /** 唯一 id：th{大本}-{类型}-{序号} */
  id: string;
  townHall: 15 | 16 | 17 | 18 | 19;
  category: LayoutCategory;
  /** 中文名（按来源站标题翻译/概括，不编阵型） */
  name: string;
  /** 一句话说明：适合什么打法 / 防什么（按来源站原文概括） */
  desc: string;
  /** 来源站名字 */
  source: string;
  /** 来源站的阵型页（列表页或详情页） */
  sourceUrl: string;
  /** 国服分享码（短码，THxx:HV/WB:…，粘进游戏“导入阵型”搜索框即用） */
  shareCode?: string;
  /** 国服长链接（核实过的才有；没有就只用分享码） */
  gameUrl?: string;
  /** 本地阵型预览图（frontend/public/layouts/<id>.jpg，2026-12-03 从来源站下载；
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
  // ── 17 本 · 战争（网易号「部落冲突打法锦集」：全新17本高防御阵型）──
  {
    id: "th17-war-1",
    townHall: 17,
    category: "war",
    name: "高防御阵型一",
    desc: "矩形框架，双弹跳加农炮锁陆军，援军3冰人+10弓箭",
    source: "网易号「部落冲突打法锦集」",
    sourceUrl: "https://www.163.com/dy/article/K8SFHF4C055250KV.html",
    shareCode: "TH17:WB:AAAAIwAAAAAgff2XfUsWAN10iQGhGPtd",
    gameUrl:
      "https://link.clashofclans.com/cn?action=OpenLayout&id=TH17%3AWB%3AAAAAIwAAAAAgff2XfUsWAN10iQGhGPtd&platform=tencent",
  },
  {
    id: "th17-war-2",
    townHall: 17,
    category: "war",
    name: "高防御阵型二",
    desc: "左右对称，大本偏置，双多头地狱塔，援军2冰人+1锅炉",
    source: "网易号「部落冲突打法锦集」",
    sourceUrl: "https://www.163.com/dy/article/K8SFHF4C055250KV.html",
    shareCode: "TH17:WB:AAAAIwAAAAAgff3d1fOAEoAdVshgekN8",
    gameUrl:
      "https://link.clashofclans.com/cn?action=OpenLayout&id=TH17%3AWB%3AAAAAIwAAAAAgff3d1fOAEoAdVshgekN8&platform=tencent",
  },
  // ── 17 本 · 打资源（黑羽COC）──
  {
    id: "th17-farm-1",
    image: "/layouts/th17-farm-1.jpg",
    townHall: 17,
    category: "farming",
    name: "日常护资源阵",
    desc: "日常护资源，资源守得住",
    source: "黑羽COC",
    sourceUrl: "https://coc.6oh.cn/en/zhen11207.html",
    shareCode: "TH17:HV:AAAAAMwAAAAAdG3DVpYtu50XC5i3xyva2",
  },
  {
    id: "th17-farm-2",
    image: "/layouts/th17-farm-2.jpg",
    townHall: 17,
    category: "farming",
    name: "种树·护资源阵",
    desc: "种树阵，防脚本，护资源",
    source: "黑羽COC",
    sourceUrl: "https://coc.6oh.cn/en/zhen11072.html",
    shareCode: "TH17:HV:AAAAXQAAAAAcCoxsxMgd2iHKwlw0eyqT",
  },
  // ── 17 本 · 冲杯（Bilibili·coc星辉：10月15号最新17本传奇冲杯系列）──
  {
    id: "th17-trophy-1",
    townHall: 17,
    category: "trophy",
    name: "传奇冲杯阵·国服1",
    desc: "10月15号最新17本传奇冲杯系列阵型，国服1",
    source: "Bilibili·coc星辉",
    sourceUrl: "https://www.bilibili.com/video/BV1u54BzrEyw/",
    shareCode: "TH17:WB:AAAAPAAAAAAgY1Vv9r_ZhIKurE3QIt_v",
  },
  {
    id: "th17-trophy-2",
    townHall: 17,
    category: "trophy",
    name: "传奇冲杯阵·国服2",
    desc: "同系列，国服2",
    source: "Bilibili·coc星辉",
    sourceUrl: "https://www.bilibili.com/video/BV1u54BzrEyw/",
    shareCode: "TH17:WB:AAAAPAAAAAAgMKOvUVvQaPV_8eFur-WJ",
  },
  // ── 17 本 · 混合（黑羽COC：两用/双用阵）──
  {
    id: "th17-hybrid-1",
    image: "/layouts/th17-hybrid-1.jpg",
    townHall: 17,
    category: "hybrid",
    name: "部落战家乡两用阵",
    desc: "部落战和家乡两用，一个阵两边都能打",
    source: "黑羽COC",
    sourceUrl: "https://coc.6oh.cn/en/zhen12596.html",
    shareCode: "TH17:HV:AAAADAAAAAAhmojAIGXcDjjHichnAdJt",
  },
  {
    id: "th17-hybrid-2",
    image: "/layouts/th17-hybrid-2.jpg",
    townHall: 17,
    category: "hybrid",
    name: "自用好阵·难三",
    desc: "家乡和部落战效果都不错，难被三星",
    source: "黑羽COC",
    sourceUrl: "https://coc.6oh.cn/en/zhen16493.html",
    shareCode: "TH17:HV:AAAANQAAAAAk953KybbJmJBAvKXsOL-b",
  },

  // ── 16 本 · 战争（黑羽COC）──
  {
    id: "th16-war-1",
    image: "/layouts/th16-war-1.jpg",
    townHall: 16,
    category: "war",
    name: "部落战联赛防三阵",
    desc: "法术塔毒药狂暴，部落战联赛防三",
    source: "黑羽COC",
    sourceUrl: "https://coc.6oh.cn/en/zhen21896.html",
    shareCode: "TH16:WB:AAAASAAAAAAoN7szVP2GLpgYCPvk080Z",
  },
  {
    id: "th16-war-2",
    image: "/layouts/th16-war-2.jpg",
    townHall: 16,
    category: "war",
    name: "2026年5月新联赛阵",
    desc: "2026年5月新联赛阵型",
    source: "黑羽COC",
    sourceUrl: "https://coc.6oh.cn/en/zhen20718.html",
    shareCode: "TH16:WB:AAAAGAAAAAAmtpei_T7PpE_afFFNJsAn",
  },
  // ── 16 本 · 打资源（黑羽COC）──
  {
    id: "th16-farm-1",
    image: "/layouts/th16-farm-1.jpg",
    townHall: 16,
    category: "farming",
    name: "家乡护资源阵",
    desc: "家乡护资源阵型，资源守得住",
    source: "黑羽COC",
    sourceUrl: "https://coc.6oh.cn/en/zhen21894.html",
    shareCode: "TH16:HV:AAAASAAAAAAoN7j8t1rTXuBEuqZnjy65",
  },
  {
    id: "th16-farm-2",
    image: "/layouts/th16-farm-2.jpg",
    townHall: 16,
    category: "farming",
    name: "新年护资源·防三星",
    desc: "护资源，防三星",
    source: "黑羽COC",
    sourceUrl: "https://coc.6oh.cn/en/zhen16357.html",
    shareCode: "TH16:HV:AAAAKQAAAAAkFKBfX3L75iCnk0VnzeHg",
  },
  // ── 16 本 · 冲杯──
  {
    id: "th16-trophy-1",
    townHall: 16,
    category: "trophy",
    name: "6000杯冲杯神阵",
    desc: "16本最强防三阵型，6000杯冲杯神阵，专克根蔓骑士",
    source: "233乐园",
    sourceUrl: "https://new.233leyuan.com/post-detail/2060264041749069824",
    shareCode: "TH16:WB:AAAAFQAAAAARIoo3201T8PgLPMssYD6T",
    gameUrl:
      "https://link.clashofclans.com/cn?action=OpenLayout&id=TH16%3AWB%3AAAAAFQAAAAARIoo3201T8PgLPMssYD6T&platform=tencent",
  },
  {
    id: "th16-trophy-2",
    townHall: 16,
    category: "trophy",
    name: "冲杯阵型特辑 Top14",
    desc: "十六本近期冲杯阵型特辑 TOP20 之 Top14",
    source: "网易号「部落冲突打法锦集」",
    sourceUrl: "https://m.163.com/dy/article/JD470JB2055250KV.html",
    shareCode: "TH16:WB:AAAADAAAAAAXa6Rcm7mylUI0F82JXZph",
  },
  // ── 16 本 · 混合（黑羽COC：万能/全能阵）──
  {
    id: "th16-hybrid-1",
    image: "/layouts/th16-hybrid-1.jpg",
    townHall: 16,
    category: "hybrid",
    name: "万能阵型",
    desc: "16本万能阵型，什么流派都能防一点",
    source: "黑羽COC",
    sourceUrl: "https://coc.6oh.cn/en/zhen7112.html",
    shareCode: "TH16:HV:AAAACAAAAAAQvFhbdXK13UUuh0PBFvTM",
  },
  {
    id: "th16-hybrid-2",
    image: "/layouts/th16-hybrid-2.jpg",
    townHall: 16,
    category: "hybrid",
    name: "最全能阵",
    desc: "国服16本最全能阵，可应对各种流派",
    source: "黑羽COC",
    sourceUrl: "https://coc.6oh.cn/en/zhen6907.html",
    shareCode: "TH16:WB:AAAAMAAAAAAPfTrdwW-zhH0l3bADdNie",
  },

  // ── 15 本 · 战争──
  {
    id: "th15-war-1",
    townHall: 15,
    category: "war",
    name: "Amoo 部落战阵",
    desc: "部落战阵，援军2冰人+1锅炉，适配背包火球超巫流",
    source: "233乐园",
    sourceUrl: "https://new.233leyuan.com/post-detail/2075562115399430144",
    shareCode: "TH15:WB:AAAATAAAAAAqXlVVZF6hkqf_10ohOfHx",
  },
  {
    id: "th15-war-2",
    townHall: 15,
    category: "war",
    name: "带精工·部落战阵",
    desc: "国服15本最新版带精工阵，部落战用",
    source: "Bilibili·巨人化的利威尔",
    sourceUrl: "https://www.bilibili.com/video/BV1ian46ZEoL/",
    shareCode: "TH15:WB:AAAAEwAAAAArNmYyPxaCIFbZE6JwGcge",
  },
  // ── 15 本 · 打资源──
  {
    id: "th15-farm-1",
    townHall: 15,
    category: "farming",
    name: "护黑油·防超弓阵",
    desc: "护黑油、护资源，防超级弓箭手",
    source: "Bilibili·bili_19630211583",
    sourceUrl: "https://www.bilibili.com/video/BV1DQ4y1t77w/",
    shareCode: "TH15:HV:AAAASAAAAAAPTV8ws48DBzHT-qUGOpC-",
  },
  {
    id: "th15-farm-2",
    image: "/layouts/th15-farm-2.jpg",
    townHall: 15,
    category: "farming",
    name: "15本护黑油阵",
    desc: "15本护黑油，黑油守得住",
    source: "黑羽COC",
    sourceUrl: "https://coc.6oh.cn/en/zhen6601.html",
    shareCode: "TH15:HV:AAAAUgAAAAAP1CZLwkGUVVNeZDY-W7lg",
  },
  // ── 15 本 · 冲杯（Bilibili·coc星辉：国服15本冲杯阵型分享）──
  {
    id: "th15-trophy-1",
    townHall: 15,
    category: "trophy",
    name: "15本冲杯阵·阵型一",
    desc: "国服15本冲杯阵型分享，阵型一",
    source: "Bilibili·coc星辉",
    sourceUrl: "https://www.bilibili.com/video/BV1EF411d7Xg/",
    shareCode: "TH15:HV:AAAAXQAAAAALSJyIz1i9mLhnstDvE3tD",
  },
  {
    id: "th15-trophy-2",
    townHall: 15,
    category: "trophy",
    name: "15本冲杯阵·阵型二",
    desc: "同系列，阵型二",
    source: "Bilibili·coc星辉",
    sourceUrl: "https://www.bilibili.com/video/BV1EF411d7Xg/",
    shareCode: "TH15:HV:AAAAXQAAAAALSKCQkErcUZcY5wPnTZCr",
  },
  // ── 15 本 · 混合（黑羽COC：全能阵）──
  {
    id: "th15-hybrid-1",
    image: "/layouts/th15-hybrid-1.jpg",
    townHall: 15,
    category: "hybrid",
    name: "防80流派全能阵",
    desc: "防80流派的全能阵，战争日常两用",
    source: "黑羽COC",
    sourceUrl: "https://coc.6oh.cn/en/zhen5740.html",
    shareCode: "TH15:WB:AAAALwAAAAAND_V11SrG_NagmvPQM6Ci",
  },
  {
    id: "th15-hybrid-2",
    image: "/layouts/th15-hybrid-2.jpg",
    townHall: 15,
    category: "hybrid",
    name: "防雷龙超弓全能阵",
    desc: "防雷龙、防超弓的全能型阵，战争日常两用",
    source: "黑羽COC",
    sourceUrl: "https://coc.6oh.cn/en/zhen5571.html",
    shareCode: "TH15:WB:AAAACAAAAAANYRxIOIXkrKyrlrDd_ZKe",
  },

  // ── 18 本 · 战争（黑羽COC + 网易号「部落冲突打法锦集」）──
  {
    id: "th18-war-1",
    image: "/layouts/th18-war-1.jpg",
    townHall: 18,
    category: "war",
    name: "防三星部落战阵",
    desc: "18本防三星部落战阵型",
    source: "黑羽COC",
    sourceUrl: "https://coc.6oh.cn/en/zhen25256.html",
    shareCode: "TH18:WB:AAAAJAAAAAAicF0z6VyVj8xtNdnYonUB",
  },
  {
    id: "th18-war-2",
    townHall: 18,
    category: "war",
    name: "比赛防三阵 Top 01",
    desc: "十八本精品比赛防三阵型特辑 Top 01，防飞龙/雷龙",
    source: "网易号「部落冲突打法锦集」",
    sourceUrl: "https://www.163.com/dy/article/KJ0T4D3E055250KV.html",
    shareCode: "TH18:WB:AAAAIwAAAAAjqlHWq5ItBwy7BeyLTAxK",
    gameUrl:
      "https://link.clashofclans.com/cn?action=OpenLayout&id=TH18%3AWB%3AAAAAIwAAAAAjqlHWq5ItBwy7BeyLTAxK&platform=tencent",
  },
  // ── 18 本 · 打资源（黑羽COC）──
  {
    id: "th18-farm-1",
    image: "/layouts/th18-farm-1.jpg",
    townHall: 18,
    category: "farming",
    name: "新版打资源阵",
    desc: "18本新版打资源阵型",
    source: "黑羽COC",
    sourceUrl: "https://coc.6oh.cn/en/zhen25166.html",
    shareCode: "TH18:HV:AAAAFgAAAAArqN8qQfRjGTLTZB9WBooW",
  },
  {
    id: "th18-farm-2",
    image: "/layouts/th18-farm-2.jpg",
    townHall: 18,
    category: "farming",
    name: "护资源阵",
    desc: "18本护资源阵",
    source: "黑羽COC",
    sourceUrl: "https://coc.6oh.cn/en/zhen25094.html",
    shareCode: "TH18:HV:AAAAFQAAAAAr5838DyRCqpidEOU2ThSu",
  },
  // ── 18 本 · 冲杯（网易号「部落冲突打法锦集」：18本顶级冲杯玩家防三阵型 TOP10）──
  {
    id: "th18-trophy-1",
    townHall: 18,
    category: "trophy",
    name: "顶级冲杯阵 Top 01",
    desc: "18本顶级冲杯玩家防三阵型 Top 01",
    source: "网易号「部落冲突打法锦集」",
    sourceUrl: "https://www.163.com/dy/article/KJT4HJ6E055250KV.html",
    shareCode: "TH18:WB:AAAAAwAAAAAjzZE_k__n3L73nZSzT0h2",
    gameUrl:
      "https://link.clashofclans.com/cn?action=OpenLayout&id=TH18%3AWB%3AAAAAAwAAAAAjzZE_k__n3L73nZSzT0h2&platform=tencent",
  },
  {
    id: "th18-trophy-2",
    townHall: 18,
    category: "trophy",
    name: "顶级冲杯阵 Top 02",
    desc: "18本顶级冲杯玩家防三阵型 Top 02",
    source: "网易号「部落冲突打法锦集」",
    sourceUrl: "https://www.163.com/dy/article/KJT4HJ6E055250KV.html",
    shareCode: "TH18:WB:AAAAAwAAAAAjzYpYBfLnHeJT5UKIpuUF",
    gameUrl:
      "https://link.clashofclans.com/cn?action=OpenLayout&id=TH18%3AWB%3AAAAAAwAAAAAjzYpYBfLnHeJT5UKIpuUF&platform=tencent",
  },

  // ── 19 本 · 战争（黑羽COC）──
  {
    id: "th19-war-1",
    image: "/layouts/th19-war-1.jpg",
    townHall: 19,
    category: "war",
    name: "防三星部落战联赛阵",
    desc: "19本防三星部落战联赛阵型",
    source: "黑羽COC",
    sourceUrl: "https://coc.6oh.cn/en/zhen25276.html",
    shareCode: "TH19:WB:AAAAIgAAAAAsZbS8HaBFAAjWU70adCNZ",
  },
  {
    id: "th19-war-2",
    image: "/layouts/th19-war-2.jpg",
    townHall: 19,
    category: "war",
    name: "部落战防三阵",
    desc: "19本部落战阵型，防三星",
    source: "黑羽COC",
    sourceUrl: "https://coc.6oh.cn/en/zhen25257.html",
    shareCode: "TH19:WB:AAAALQAAAAArKkQ752HyQOHnHS4JIOQp",
  },
  // ── 19 本 · 打资源（黑羽COC）──
  {
    id: "th19-farm-1",
    image: "/layouts/th19-farm-1.jpg",
    townHall: 19,
    category: "farming",
    name: "最牛种树阵",
    desc: "19本最牛种树阵型，日常护资源",
    source: "黑羽COC",
    sourceUrl: "https://coc.6oh.cn/en/zhen25269.html",
    shareCode: "TH19:HV:AAAACgAAAAAthO9-o5oASR9KtV4yQejL",
  },
  {
    id: "th19-farm-2",
    image: "/layouts/th19-farm-2.jpg",
    townHall: 19,
    category: "farming",
    name: "种树养老升级阵",
    desc: "19本种树养老升级阵",
    source: "黑羽COC",
    sourceUrl: "https://coc.6oh.cn/en/zhen25241.html",
    shareCode: "TH19:HV:AAAANQAAAAArEr90iqFA3q_2P5u4y9zS",
  },
  // ── 19 本 · 冲杯（黑羽COC；详情页无原图，image 留空）──
  {
    id: "th19-trophy-1",
    townHall: 19,
    category: "trophy",
    name: "19本冲杯阵一",
    desc: "19本冲杯阵型",
    source: "黑羽COC",
    sourceUrl: "https://coc.6oh.cn/en/zhen25239.html",
    shareCode: "TH19:WB:AAAAIgAAAAAsRa94SdS5wN6VDnwCdi5s",
  },
  {
    id: "th19-trophy-2",
    townHall: 19,
    category: "trophy",
    name: "19本冲杯阵二",
    desc: "19本冲杯阵型",
    source: "黑羽COC",
    sourceUrl: "https://coc.6oh.cn/en/zhen25279.html",
    shareCode: "TH19:HV:AAAARAAAAAAq8Cyd6fLPtFi8cA7Wp1v3",
  },
];
