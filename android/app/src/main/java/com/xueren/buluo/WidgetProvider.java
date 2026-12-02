package com.xueren.buluo;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.widget.RemoteViews;

/**
 * 二分定位第六步（诊断用，临时分支 widget-minimal-test）。
 * 真实布局（已去 Chronometer）+ 零 RemoteViews 操作，
 * 只拆掉 <View> 分割线（布局里唯一不在 RemoteViews 官方支持
 * 列表里的 View 类）。其余原封不动。
 * - 如果这个能显示：分割线就是元凶，正式版改用 TextView 做分割线。
 * - 如果还是白版：分割线洗清，下一轮拆 gone 的空态容器。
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
