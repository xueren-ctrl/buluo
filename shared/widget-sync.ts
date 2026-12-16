/**
 * 桌面小组件数据同步（网页端 → 原生端）
 * ============================================
 * 村庄解析成功后，把快照压缩成 widget-data.json，供原生小组件读取：
 *
 *   写入位置：Capacitor Filesystem Directory.Data
 *   = Android 应用内部 files 目录（Context.getFilesDir()，
 *     /data/data/com.xueren.buluo/files/），原生 WidgetProvider
 *     直接读同一个文件。已用插件源码核实（@capacitor/filesystem
 *     8.1.5：LegacyFilesystemImplementation "DATA" -> c.filesDir）。
 *
 *   文件名固定 widget-data.json，原生端按此名读取；每次解析成功
 *   都全量覆盖写一份。
 *
 *   只在原生 App 内执行（网页端直接跳过）；失败只记日志，不抛错，
 *   绝不能影响解析主流程。
 */
import { Filesystem, Directory, Encoding } from "@capacitor/filesystem";
import { registerPlugin } from "@capacitor/core";
import { getItemNameById, getUpgradeDisplay } from "./coc-assets";
import { getUpgradeTime } from "./coc-database";
import { getAccount, getAccountDisplayName } from "./indexeddb";
import { log, warn } from "./logger";
import { isNativeApp } from "./update-checker";
import type { VillageSnapshot } from "./types";

/** 原生小组件刷新插件接口（WidgetPlugin.java） */
interface WidgetPlugin {
  refresh(): Promise<{ ok: boolean }>;
}

const Widget = registerPlugin<WidgetPlugin>("Widget");

/** 小组件数据文件名（原生端按此名读取） */
export const WIDGET_DATA_FILE = "widget-data.json";

/** 小组件上的一行升级：名字 + 分类 + 完成时间（Unix 毫秒）+ 进度 0-100（null = 总时长未知，不画进度条） */
export interface WidgetUpgradeItem {
  name: string;
  category: string;
  finishesAt: number;
  progress: number | null;
}

/** widget-data.json 的内容 */
export interface WidgetData {
  playerTag: string;
  playerName: string;
  townHall: number;
  /** 写入时间（Unix 毫秒），原生端用来显示“更新于” */
  updatedAt: number;
  /** 家乡工人忙碌数（只计占家乡工人的升级：建筑/守卫/陷阱/英雄） */
  workersBusy: number;
  /** 家乡工人总数（导出里的建筑工人小屋数量） */
  workersTotal: number;
  /** 下 3 个最快完成的升级，按完成时间升序 */
  nextUpgrades: WidgetUpgradeItem[];
}

/** 占家乡工人的分类（实验室/宠物/装备/助力/夜世界不占家乡工人） */
const HOME_BUILDER_CATEGORIES = new Set([
  "buildings",
  "guardians",
  "traps",
  "heroes",
]);

/**
 * 把村庄快照压缩成 widget-data.json 并写入 Directory.Data。
 * - 升级名：有中文名就拼成“加农炮 Lv13→14”，没入库的用分类兜底名
 * - 只取还没完成的升级（finishesAt > 现在），按完成时间取前 3 个；
 *   助力（helpers）排在最后：它们升级时间短、三个共用同一个
 *   helper_cooldown，排前面会把三个格子全占了，建筑/英雄反而看不到
 *   （2026-12-02 用户反馈：小组件全是工人助手）。只有非助力的升级
 *   不足 3 个时，才用助力补位
 * - 工人忙数只计家乡工人线，夜世界（建筑大师）不计入
 */
export async function syncWidgetData(snapshot: VillageSnapshot): Promise<void> {
  // 网页端没有原生小组件可读，跳过
  if (!isNativeApp()) return;
  try {
    const now = Date.now();
    const upgrading = snapshot.items.filter(
      (item) =>
        item.isUpgrading &&
        typeof item.finishTime === "string" &&
        item.finishTime.length > 0
    );

    const nextUpgrades: WidgetUpgradeItem[] = upgrading
      .map((item) => {
        const finishesAt = new Date(item.finishTime as string).getTime();
        const targetLevel = item.targetLevel ?? item.currentLevel + 1;
        const info = getItemNameById(item.category, item.scId);
        const name = info
          ? `${info.zh} Lv${item.currentLevel}→${targetLevel}`
          : getUpgradeDisplay(item.category, item.scId, targetLevel).zh;
        // 进度条：总时长取数据库里这一级的升级耗时，剩余 = 完成时间 - 现在。
        // 数据库没入库（助力/未知 ID）或总时长为 0 时 progress = null，
        // 原生端不画进度条。
        const totalSec = getUpgradeTime(item.scId, item.currentLevel);
        const remainingSec = Math.max(0, (finishesAt - now) / 1000);
        const progress =
          totalSec > 0
            ? Math.min(
                100,
                Math.max(0, Math.round((1 - remainingSec / totalSec) * 100))
              )
            : null;
        return { name, category: item.category, finishesAt, progress };
      })
      .filter((u) => Number.isFinite(u.finishesAt) && u.finishesAt > now)
      // 助力排最后：三个助力共用同一个 helper_cooldown，时间又短，
      // 按时间排会把三个格子全占了。先排非助力，再用助力补位。
      .sort(
        (a, b) =>
          (a.category === "helpers" ? 1 : 0) -
            (b.category === "helpers" ? 1 : 0) ||
          a.finishesAt - b.finishesAt
      )
      .slice(0, 3);

    const busy = upgrading.filter((item) =>
      HOME_BUILDER_CATEGORIES.has(item.category)
    ).length;

    // 导出 JSON 通常没有玩家名；按 tag 读用户编辑的昵称，
    // 昵称为空时再回退 JSON 里的真实玩家名 / “（无名玩家）”。
    let accountNickname: string | null | undefined;
    let accountPlayerName = "";
    try {
      const account = await getAccount(snapshot.playerTag || "");
      accountNickname = account?.nickname;
      accountPlayerName = account?.player_name || "";
    } catch {
      // 读不到账号记录不影响小组件同步，下面用快照自身的名字兜底
    }

    const data: WidgetData = {
      playerTag: snapshot.playerTag || "",
      playerName: getAccountDisplayName({
        nickname: accountNickname,
        player_name: snapshot.playerName || accountPlayerName,
      }),
      townHall: snapshot.townHallLevel || 0,
      updatedAt: now,
      workersBusy: Math.min(busy, snapshot.builderCount || 0),
      workersTotal: snapshot.builderCount || 0,
      nextUpgrades,
    };

    await Filesystem.writeFile({
      path: WIDGET_DATA_FILE,
      data: JSON.stringify(data),
      directory: Directory.Data,
      encoding: Encoding.UTF8,
    });
    // 写完立刻让原生小组件重渲染：小组件平时只在添加时和 WorkManager
    // 每 30 分钟刷新一次，不通知它的话，桌面要等半小时才看到新数据
    // （2026-12-02 用户实测：粘贴新 JSON 后 App 更新了，小组件还显示旧数据）。
    // 通知失败也不影响解析主流程，30 分钟后自动刷新会补上。
    try {
      await Widget.refresh();
      log("widget-sync: 已通知原生小组件刷新");
    } catch (e) {
      warn("widget-sync: 通知小组件刷新失败（30 分钟后自动刷新）", e);
    }
    log(
      `widget-sync: 已写入 ${WIDGET_DATA_FILE}，下 ${nextUpgrades.length} 个升级，工人忙 ${data.workersBusy}/${data.workersTotal}`
    );
  } catch (e) {
    // 同步失败不影响解析主流程，只记日志
    warn("widget-sync: 写入小组件数据失败", e);
  }
}
