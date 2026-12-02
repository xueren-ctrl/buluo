package com.xueren.buluo;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.widget.RemoteViews;

/**
 * 二分定位第二步（诊断用，临时分支 widget-minimal-test）。
 * 真实布局 widget_buluo + 最小逻辑：只填标题和工人数就推过去。
 * 没有 WorkManager、没有读文件、没有 Chronometer 调用、没有 PendingIntent。
 * 用途：区分“布局本身有问题”还是“Provider 运行时逻辑有问题”。
 * - 如果这个能加上：布局和 drawable 没问题，问题在 Provider 逻辑里
 *   （读文件 / Chronometer / PendingIntent / WorkManager 其中之一）。
 * - 如果这个也加不上：问题在 widget_buluo 布局本身（某处导致宿主
 *   无法展开）或 previewLayout 上，下一步再拆布局。
 */
public class WidgetProvider extends AppWidgetProvider {

    @Override
    public void onUpdate(Context context, AppWidgetManager appWidgetManager, int[] appWidgetIds) {
        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.widget_buluo);
        views.setTextViewText(R.id.widget_title, "部落小助手");
        views.setTextViewText(R.id.widget_workers, "工人 3/5 忙");
        for (int appWidgetId : appWidgetIds) {
            appWidgetManager.updateAppWidget(appWidgetId, views);
        }
    }

    /** 供 WidgetRefreshWorker 调用（保持编译通过，本测试里不会被调度）。 */
    static void updateAllWidgets(Context context) {
        AppWidgetManager manager = AppWidgetManager.getInstance(context);
        ComponentName provider = new ComponentName(context, WidgetProvider.class);
        int[] ids = manager.getAppWidgetIds(provider);
        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.widget_buluo);
        views.setTextViewText(R.id.widget_title, "部落小助手");
        views.setTextViewText(R.id.widget_workers, "工人 3/5 忙");
        for (int id : ids) {
            manager.updateAppWidget(id, views);
        }
    }
}
