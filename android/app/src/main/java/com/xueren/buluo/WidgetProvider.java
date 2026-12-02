package com.xueren.buluo;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.widget.RemoteViews;

/**
 * 二分定位第四步（诊断用，临时分支 widget-minimal-test）。
 * 真实布局（已去 Chronometer）+ 零 RemoteViews 操作：直接推布局，
 * 不调用 setTextViewText、不读文件、没有 PendingIntent、没有 WorkManager。
 * 用途：测试2/3 都失败后，剩下两个变量——(a) 布局内容本身，
 * (b) setTextViewText 这类 RemoteViews 操作。这一版去掉 (b)，只留 (a)。
 * - 如果这个能显示：setTextViewText 之类的操作就是元凶。
 * - 如果还是白版：布局内容本身有问题（背景 drawable / 图标 /
 *   weight / 嵌套 / visibility），下一轮再拆布局。
 */
public class WidgetProvider extends AppWidgetProvider {

    @Override
    public void onUpdate(Context context, AppWidgetManager appWidgetManager, int[] appWidgetIds) {
        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.widget_buluo);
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
        for (int id : ids) {
            manager.updateAppWidget(id, views);
        }
    }
}
