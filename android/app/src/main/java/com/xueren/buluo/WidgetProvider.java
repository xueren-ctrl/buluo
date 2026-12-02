package com.xueren.buluo;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.widget.RemoteViews;

/**
 * 二分定位第五步（诊断用，临时分支 widget-minimal-test）。
 * 已知能显示的最小布局 + 真实布局的背景 drawable + 图标，
 * 零 RemoteViews 操作。区分“背景 drawable / 图标”还是
 * “真实布局的结构（weight / 嵌套 / View 分割线 / ellipsize）”。
 * - 如果这个能显示：背景和图标都没问题，问题在真实布局的结构里。
 * - 如果还是白版：元凶是背景 drawable 或图标，下一轮二者拆开测。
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
