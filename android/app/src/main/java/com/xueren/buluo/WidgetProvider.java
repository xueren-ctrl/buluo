package com.xueren.buluo;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.os.SystemClock;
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
 * - 显示：村庄名/大本等级、工人忙闲、下 3 个升级的倒计时
 * - 倒计时用 Chronometer 的 countdown 模式（API 24+，minSdk 正好 24），
 *   系统自己每秒刷新，不需要我们轮询
 * - 刷新：首次添加小组件时排一个 WorkManager 周期任务（30 分钟），
 *   读文件重渲染；点小组件打开 App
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
        WorkManager.getInstance(context).cancelUniqueWork(REFRESH_WORK_NAME);
    }

    /** 排上（或保持）30 分钟一次的周期刷新任务 */
    static void scheduleRefresh(Context context) {
        PeriodicWorkRequest request = new PeriodicWorkRequest.Builder(
                WidgetRefreshWorker.class,
                REFRESH_INTERVAL_MINUTES, TimeUnit.MINUTES)
                .build();
        WorkManager.getInstance(context).enqueueUniquePeriodicWork(
                REFRESH_WORK_NAME,
                ExistingPeriodicWorkPolicy.KEEP,
                request);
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

    /** 读一份小组件数据，渲染一个小组件实例 */
    private static void updateWidget(Context context, AppWidgetManager manager, int appWidgetId) {
        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.widget_buluo);

        // 点小组件任意位置打开 App
        Intent openApp = new Intent(context, MainActivity.class);
        PendingIntent pendingOpen = PendingIntent.getActivity(
                context, 0, openApp,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        views.setOnClickPendingIntent(R.id.widget_root, pendingOpen);

        WidgetData data = readWidgetData(context);
        if (data == null || data.playerTag.isEmpty()) {
            // 无数据：显示引导，隐藏数据区
            views.setViewVisibility(R.id.widget_data, View.GONE);
            views.setViewVisibility(R.id.widget_empty, View.VISIBLE);
        } else {
            views.setViewVisibility(R.id.widget_data, View.VISIBLE);
            views.setViewVisibility(R.id.widget_empty, View.GONE);

            // 标题：村庄名（没有名字就用玩家标签）+ 大本等级
            String title = data.playerName.isEmpty() ? data.playerTag : data.playerName;
            if (data.townHall > 0) {
                title += " · 大本 " + data.townHall + " 级";
            }
            views.setTextViewText(R.id.widget_title, title);
            views.setTextViewText(R.id.widget_workers,
                    "工人 " + data.workersBusy + "/" + data.workersTotal + " 忙");

            // 下 3 个升级：名字 + 倒计时（不足 3 个的行隐藏）
            int[] nameIds = {R.id.widget_up1_name, R.id.widget_up2_name, R.id.widget_up3_name};
            int[] cdIds = {R.id.widget_up1_cd, R.id.widget_up2_cd, R.id.widget_up3_cd};
            int[] rowIds = {R.id.widget_up1_row, R.id.widget_up2_row, R.id.widget_up3_row};
            for (int i = 0; i < 3; i++) {
                if (i < data.nextUpgrades.size()) {
                    views.setViewVisibility(rowIds[i], View.VISIBLE);
                    views.setTextViewText(nameIds[i], data.nextUpgrades.get(i).name);
                    setCountdown(views, cdIds[i], data.nextUpgrades.get(i).finishesAt);
                } else {
                    views.setViewVisibility(rowIds[i], View.GONE);
                }
            }
            if (data.nextUpgrades.isEmpty()) {
                views.setViewVisibility(R.id.widget_no_upgrades, View.VISIBLE);
            } else {
                views.setViewVisibility(R.id.widget_no_upgrades, View.GONE);
            }

            // 更新时间
            String updated = new SimpleDateFormat("MM-dd HH:mm", Locale.CHINA)
                    .format(new Date(data.updatedAt));
            views.setTextViewText(R.id.widget_updated, "更新于 " + updated);
        }

        manager.updateAppWidget(appWidgetId, views);
    }

    /**
     * 给一行升级设置倒计时。
     * Chronometer 的 base 用的是开机 elapsedRealtime 轴，不是墙上时间，
     * 所以要把完成时间（Unix 毫秒）换算过去：base = 现在开机时长 + 剩余毫秒。
     * 已完成的显示“已完成”，不启动倒计时。
     */
    private static void setCountdown(RemoteViews views, int chronometerId, long finishesAt) {
        long remainingMs = finishesAt - System.currentTimeMillis();
        if (remainingMs <= 0) {
            views.setChronometer(chronometerId, 0, null, false);
            views.setTextViewText(chronometerId, "已完成");
            return;
        }
        long base = SystemClock.elapsedRealtime() + remainingMs;
        views.setChronometer(chronometerId, base, "剩 %s", true);
        // countdown 模式（API 24+，minSdk 正好 24，无需版本判断）
        views.setChronometerCountDown(chronometerId, true);
    }

    /** 从 files 目录读 widget-data.json，读不到/解析失败返回 null */
    private static WidgetData readWidgetData(Context context) {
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
                    u.finishesAt = item.optLong("finishesAt", 0);
                    data.nextUpgrades.add(u);
                }
            }
            return data;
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
        long finishesAt;
    }
}
