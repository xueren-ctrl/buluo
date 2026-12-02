package com.xueren.buluo;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.view.View;
import android.widget.RemoteViews;

import androidx.work.ExistingPeriodicWorkPolicy;
import androidx.work.PeriodicWorkRequest;
import androidx.work.WorkManager;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.nio.charset.StandardCharsets;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;
import java.util.concurrent.TimeUnit;

/**
 * 桌面小组件（AppWidgetProvider）
 * - 数据来源：网页端解析村庄 JSON 后写入的 widget-data.json
 *   （应用内部 files 目录，与 Capacitor Filesystem Directory.Data
 *   是同一个位置：Context.getFilesDir()）
 * - 显示：紫色渐变品牌顶栏（图标 + 村庄名/大本 + 工人圆点），白底卡片，
 *   每行升级一张小卡片：分类彩点 + 名字 + 倒计时药丸 + 紫色进度条
 * - 倒计时是 TextView 纯文字（“剩 2天3小时”），WorkManager 30 分钟
 *   刷新一次 + 每次粘贴 JSON 后刷新。不用 Chronometer。
 * - 刷新：首次添加小组件时排一个 WorkManager 周期任务（30 分钟），
 *   读文件重渲染；点小组件打开 App
 * 排障要点（2026-12-02，iQOO Neo 9 Pro 实测白卡 + 转圈）：
 * - 装完 App 一次都没打开过时，安卓不会给它发任何广播（stopped 状态），
 *   onUpdate 根本不跑，桌面宿主就一直停在加载占位图上——这是代码修不了的，
 *   必须先打开 App 一次（再粘贴 JSON、删掉小组件重加）。
 * - 元凶是布局里的 <View> 分割线：二分定位 6 轮证实，真实布局去掉
 *   <View> 分割线后立刻能显示；Chronometer、setTextViewText、读文件、
 *   WorkManager、背景 drawable、图标全部洗清。以后别再往小组件布局
 *   里加 <View>（RemoteViews 官方支持列表里本来就没有它）。
 * - 图标不要用 ic_stat_icon：它是纯白的状态栏图标，米色底上看不见；
 *   用 @mipmap/ic_launcher（紫色盾牌）。
 * - updateWidget 全程包 try/catch：任何一步抛错都兜底推一张最简单的卡片，
 *   绝不能让宿主停在空白加载态。
 */
public class WidgetProvider extends AppWidgetProvider {

    /** 网页端写入的小组件数据文件名（shared/widget-sync.ts 约定） */
    private static final String FILE_NAME = "widget-data.json";

    /** WorkManager 周期刷新任务的唯一名 */
    private static final String REFRESH_WORK_NAME = "buluo-widget-refresh";

    /** 周期刷新间隔（分钟）：WorkManager 最小允许 15 分钟 */
    private static final long REFRESH_INTERVAL_MINUTES = 30;

    @Override
    public void onUpdate(Context context, AppWidgetManager appWidgetManager, int[] appWidgetIds) {
        for (int appWidgetId : appWidgetIds) {
            updateWidget(context, appWidgetManager, appWidgetId);
        }
    }

    @Override
    public void onEnabled(Context context) {
        // 第一个小组件被添加时，排上 30 分钟一次的周期刷新
        scheduleRefresh(context);
    }

    @Override
    public void onDisabled(Context context) {
        // 最后一个小组件被移除时，取消周期刷新
        try {
            WorkManager.getInstance(context).cancelUniqueWork(REFRESH_WORK_NAME);
        } catch (Exception ignored) {
            // WorkManager 未初始化：本来就没有任务可取消
        }
    }

    /** 排上（或保持）30 分钟一次的周期刷新任务 */
    static void scheduleRefresh(Context context) {
        try {
            PeriodicWorkRequest request = new PeriodicWorkRequest.Builder(
                    WidgetRefreshWorker.class,
                    REFRESH_INTERVAL_MINUTES, TimeUnit.MINUTES)
                    .build();
            WorkManager.getInstance(context).enqueueUniquePeriodicWork(
                    REFRESH_WORK_NAME,
                    ExistingPeriodicWorkPolicy.KEEP,
                    request);
        } catch (Exception ignored) {
            // WorkManager.getInstance() 在未初始化时会抛 IllegalStateException。
            // 本项目没关默认的 androidx.startup 自动初始化，正常不会走到这里；
            // 个别 ROM/进程状态下仍可能初始化失败。周期刷新排不上只影响
            // 后续自动刷新，不影响本次小组件渲染，下次打开 App 时再试。
        }
    }

    /** 刷新桌面上全部小组件（供 WidgetRefreshWorker 调用） */
    static void updateAllWidgets(Context context) {
        AppWidgetManager manager = AppWidgetManager.getInstance(context);
        ComponentName provider = new ComponentName(context, WidgetProvider.class);
        int[] ids = manager.getAppWidgetIds(provider);
        for (int id : ids) {
            updateWidget(context, manager, id);
        }
    }

    /**
     * 渲染一个小组件实例。
     * 关键：任何一步抛错都不能让宿主停在加载占位图上——国产 ROM 上一旦
     * updateAppWidget 没调到，桌面就一直是白卡 + 转圈。所以这里兜底
     * 推一张最简单的卡片（标题 + 一行提示，点开 App）。
     */
    private static void updateWidget(Context context, AppWidgetManager manager, int appWidgetId) {
        try {
            manager.updateAppWidget(appWidgetId, buildWidgetViews(context));
        } catch (Exception e) {
            try {
                manager.updateAppWidget(appWidgetId, buildFallbackViews(context));
            } catch (Exception ignored) {
                // 连兜底都推不出去：宿主侧已不可达，无能为力
            }
        }
    }

    /** 兜底卡片：只用 widget_buluo 布局，标题 + 一行提示，点开 App */
    private static RemoteViews buildFallbackViews(Context context) {
        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.widget_buluo);
        try {
            Intent openApp = new Intent(context, MainActivity.class);
            PendingIntent pendingOpen = PendingIntent.getActivity(
                    context, 0, openApp,
                    PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
            views.setOnClickPendingIntent(R.id.widget_root, pendingOpen);
        } catch (Exception ignored) {
            // 点按打不开也不影响卡片本身显示
        }
        views.setViewVisibility(R.id.widget_data, View.VISIBLE);
        views.setViewVisibility(R.id.widget_empty, View.GONE);
        views.setTextViewText(R.id.widget_title, "部落小助手");
        views.setTextViewText(R.id.widget_workers, "打开 App 查看升级进度");
        views.setViewVisibility(R.id.widget_worker_dots, View.GONE);
        views.setViewVisibility(R.id.widget_data, View.GONE);
        views.setViewVisibility(R.id.widget_empty, View.GONE);
        views.setViewVisibility(R.id.widget_up1_row, View.GONE);
        views.setViewVisibility(R.id.widget_up2_row, View.GONE);
        views.setViewVisibility(R.id.widget_up3_row, View.GONE);
        views.setViewVisibility(R.id.widget_no_upgrades, View.GONE);
        views.setViewVisibility(R.id.widget_updated, View.GONE);
        return views;
    }

    /** 正常渲染：读数据拼一份 RemoteViews（只负责拼，不负责推送） */
    private static RemoteViews buildWidgetViews(Context context) {
        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.widget_buluo);

        // 点小组件任意位置打开 App
        Intent openApp = new Intent(context, MainActivity.class);
        PendingIntent pendingOpen = PendingIntent.getActivity(
                context, 0, openApp,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        views.setOnClickPendingIntent(R.id.widget_root, pendingOpen);

        WidgetData data = readWidgetData(context);
        if (data == null || data.playerTag.isEmpty()) {
            // 无数据：顶栏显示引导，隐藏数据区
            views.setTextViewText(R.id.widget_title, "部落小助手");
            views.setTextViewText(R.id.widget_workers, "打开 App 查看升级进度");
            views.setViewVisibility(R.id.widget_worker_dots, View.GONE);
            views.setViewVisibility(R.id.widget_data, View.GONE);
            views.setViewVisibility(R.id.widget_empty, View.VISIBLE);
        } else {
            views.setViewVisibility(R.id.widget_data, View.VISIBLE);
            views.setViewVisibility(R.id.widget_empty, View.GONE);

            // 标题：只放村庄名（没有名字就用玩家标签），不加大本等级——
            // 标签本身就很长（#QG9U2G00U），再加“· 大本 17级”在卡片里放不下，
            // 会被截成“大本…”（2026-12-02 用户截图）。大本等级放第二行。
            String title = data.playerName.isEmpty() ? data.playerTag : data.playerName;
            views.setTextViewText(R.id.widget_title, title);
            String workers = "工人 " + data.workersBusy + "/" + data.workersTotal + " 忙";
            if (data.townHall > 0) {
                workers = "大本 " + data.townHall + "级 · " + workers;
            }
            views.setTextViewText(R.id.widget_workers, workers);

            // 工人圆点：亮白 = 忙，淡紫 = 闲；只显示实际有的工人数
            int[] wIds = {R.id.widget_w1, R.id.widget_w2, R.id.widget_w3,
                    R.id.widget_w4, R.id.widget_w5, R.id.widget_w6};
            if (data.workersTotal > 0) {
                views.setViewVisibility(R.id.widget_worker_dots, View.VISIBLE);
                for (int w = 0; w < wIds.length; w++) {
                    if (w < data.workersTotal) {
                        views.setViewVisibility(wIds[w], View.VISIBLE);
                        views.setTextColor(wIds[w],
                                android.graphics.Color.parseColor(
                                        w < data.workersBusy ? "#FFFFFF" : "#B79CFF"));
                    } else {
                        views.setViewVisibility(wIds[w], View.GONE);
                    }
                }
            } else {
                views.setViewVisibility(R.id.widget_worker_dots, View.GONE);
            }

            // 下 3 个升级：名字 + 倒计时 + 进度条（不足 3 个的行隐藏）
            // 渲染时已经完成的也隐藏：数据是上次粘贴时写的，30 分钟刷新
            // 只是重读同一份文件，到时间的那行会一直挂着“已完成”
            // （2026-12-02 用户截图：三个助力全是“已完成”）。如果三行
            // 全完成了，就显示“当前没有进行中的升级”。
            int visibleRows = 0;
            long now = System.currentTimeMillis();
            int[] nameIds = {R.id.widget_up1_name, R.id.widget_up2_name, R.id.widget_up3_name};
            int[] cdIds = {R.id.widget_up1_cd, R.id.widget_up2_cd, R.id.widget_up3_cd};
            int[] dotIds = {R.id.widget_up1_dot, R.id.widget_up2_dot, R.id.widget_up3_dot};
            int[] barIds = {R.id.widget_up1_bar, R.id.widget_up2_bar, R.id.widget_up3_bar};
            int[] rowIds = {R.id.widget_up1_row, R.id.widget_up2_row, R.id.widget_up3_row};
            for (int i = 0; i < 3; i++) {
                if (i < data.nextUpgrades.size()
                        && data.nextUpgrades.get(i).finishesAt > now) {
                    views.setViewVisibility(rowIds[i], View.VISIBLE);
                    views.setTextViewText(nameIds[i], data.nextUpgrades.get(i).name);
                    views.setTextViewText(dotIds[i], "●");
                    views.setTextColor(dotIds[i],
                            android.graphics.Color.parseColor(
                                    categoryColor(data.nextUpgrades.get(i).category)));
                    setCountdown(views, cdIds[i], data.nextUpgrades.get(i).finishesAt);
                    // 进度条：网页端算好的 0-100，-1 表示总时长未知（助力等），不画
                    int pct = data.nextUpgrades.get(i).progress;
                    if (pct >= 0) {
                        views.setViewVisibility(barIds[i], View.VISIBLE);
                        views.setProgressBar(barIds[i], 100, pct, false);
                    } else {
                        views.setViewVisibility(barIds[i], View.GONE);
                    }
                    visibleRows++;
                } else {
                    views.setViewVisibility(rowIds[i], View.GONE);
                }
            }
            if (visibleRows == 0) {
                views.setViewVisibility(R.id.widget_no_upgrades, View.VISIBLE);
            } else {
                views.setViewVisibility(R.id.widget_no_upgrades, View.GONE);
            }

            // 更新时间
            String updated = new SimpleDateFormat("MM-dd HH:mm", Locale.CHINA)
                    .format(new Date(data.updatedAt));
            views.setTextViewText(R.id.widget_updated, "更新于 " + updated);
        }

        return views;
    }

    /**
     * 给一行升级设置倒计时文字（“剩 2天3小时”/“剩 5小时20分”/“剩 45分”）。
     * 倒计时是纯文字，不用 Chronometer：渲染时算一次，WorkManager
     * 30 分钟刷新一次 + 每次粘贴 JSON 后刷新，精度够用。
     * 已完成的显示“已完成”。
     */
    private static void setCountdown(RemoteViews views, int textViewId, long finishesAt) {
        views.setTextViewText(textViewId, formatRemaining(finishesAt - System.currentTimeMillis()));
    }

    /** 行首圆点的颜色：按升级分类配色，一眼看出是哪类升级 */
    private static String categoryColor(String category) {
        if (category == null) return "#7A6A45";
        switch (category) {
            case "buildings": return "#D97706";   // 建筑：琥珀
            case "guardians": return "#0D9488";   // 守卫：青
            case "traps": return "#DC2626";       // 陷阱：红
            case "heroes": return "#7C3AED";      // 英雄：紫
            case "units": return "#2563EB";       // 兵种：蓝
            case "spells": return "#4F46E5";      // 法术：靛
            case "siege_machines": return "#52525B"; // 攻城机器：灰
            case "pets": return "#EA580C";        // 宠物：橙
            case "equipment": return "#CA8A04";   // 装备：黄
            case "helpers": return "#E11D48";     // 助力：玫红
            case "buildings2":
            case "heroes2":
            case "units2":
            case "traps2": return "#64748B";      // 夜世界：石板灰
            default: return "#7A6A45";
        }
    }

    /** 剩余毫秒格式化成中文倒计时文字 */
    private static String formatRemaining(long remainingMs) {
        if (remainingMs <= 0) return "已完成";
        long totalMinutes = remainingMs / 60000;
        if (totalMinutes < 1) return "即将完成";
        long days = totalMinutes / 1440;
        long hours = (totalMinutes % 1440) / 60;
        long minutes = totalMinutes % 60;
        if (days > 0) return "剩 " + days + "天" + hours + "小时";
        if (hours > 0) return "剩 " + hours + "小时" + minutes + "分";
        return "剩 " + minutes + "分";
    }

    /** 从 files 目录读 widget-data.json，读不到/解析失败返回 null */
    private static WidgetData readWidgetData(Context context) {
        try {
            // getFilesDir() 在极端情况下可能返回 null（目录建不出来），
            // new File(null, ...) 会抛 NPE，所以这行也要包在 try 里
            File file = new File(context.getFilesDir(), FILE_NAME);
            if (!file.exists()) return null;
            try (FileInputStream in = new FileInputStream(file);
                 ByteArrayOutputStream out = new ByteArrayOutputStream()) {
                byte[] buf = new byte[4096];
                int n;
                while ((n = in.read(buf)) != -1) {
                    out.write(buf, 0, n);
                }
                JSONObject json = new JSONObject(new String(out.toByteArray(), StandardCharsets.UTF_8));
                WidgetData data = new WidgetData();
                data.playerTag = json.optString("playerTag", "");
                data.playerName = json.optString("playerName", "");
                data.townHall = json.optInt("townHall", 0);
                data.updatedAt = json.optLong("updatedAt", 0);
                data.workersBusy = json.optInt("workersBusy", 0);
                data.workersTotal = json.optInt("workersTotal", 0);
                JSONArray arr = json.optJSONArray("nextUpgrades");
                if (arr != null) {
                    for (int i = 0; i < arr.length(); i++) {
                        JSONObject item = arr.optJSONObject(i);
                        if (item == null) continue;
                        WidgetUpgrade u = new WidgetUpgrade();
                        u.name = item.optString("name", "");
                        u.category = item.optString("category", "");
                        u.finishesAt = item.optLong("finishesAt", 0);
                        u.progress = item.optInt("progress", -1);
                        data.nextUpgrades.add(u);
                    }
                }
                return data;
            }
        } catch (Exception e) {
            // 文件损坏/格式不对：当无数据处理，显示引导
            return null;
        }
    }

    /** widget-data.json 的内存形态 */
    private static class WidgetData {
        String playerTag = "";
        String playerName = "";
        int townHall;
        long updatedAt;
        int workersBusy;
        int workersTotal;
        java.util.List<WidgetUpgrade> nextUpgrades = new java.util.ArrayList<>();
    }

    private static class WidgetUpgrade {
        String name = "";
        String category = "";
        long finishesAt;
        /** 升级进度 0-100，-1 = 总时长未知，不画进度条 */
        int progress = -1;
    }
}
