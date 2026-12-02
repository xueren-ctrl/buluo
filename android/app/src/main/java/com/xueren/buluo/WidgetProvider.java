package com.xueren.buluo;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.widget.RemoteViews;

/**
 * 最小测试小组件（诊断用，临时分支 widget-minimal-test）。
 * 只推一张静态卡片：没有 WorkManager、没有读文件、没有 Chronometer、
 * 没有 PendingIntent、没有自定义 drawable。
 * 用途：定位 iQOO OriginOS 上“无法添加小部件”的原因。
 * - 如果这个能加上：问题出在正式版小组件的实现细节里（文件读取 /
 *   Chronometer / WorkManager / drawable 其中之一），再逐项加回去定位。
 * - 如果这个也加不上：问题在注册/配置或系统侧（与小组件代码无关）。
 */
public class WidgetProvider extends AppWidgetProvider {

    @Override
    public void onUpdate(Context context, AppWidgetManager appWidgetManager, int[] appWidgetIds) {
        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.widget_minimal);
        for (int appWidgetId : appWidgetIds) {
            appWidgetManager.updateAppWidget(appWidgetId, views);
        }
    }

    /** 供 WidgetRefreshWorker 调用（保持编译通过，本测试里不会被调度）。 */
    static void updateAllWidgets(Context context) {
        AppWidgetManager manager = AppWidgetManager.getInstance(context);
        ComponentName provider = new ComponentName(context, WidgetProvider.class);
        int[] ids = manager.getAppWidgetIds(provider);
        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.widget_minimal);
        for (int id : ids) {
            manager.updateAppWidget(id, views);
        }
    }
}
