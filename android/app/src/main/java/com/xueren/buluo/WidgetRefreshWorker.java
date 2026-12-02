package com.xueren.buluo;

import android.content.Context;

import androidx.annotation.NonNull;
import androidx.work.Worker;
import androidx.work.WorkerParameters;

/**
 * 小组件周期刷新任务（WorkManager）
 * - 每 30 分钟跑一次（WidgetProvider.onEnabled 里排期），读
 *   widget-data.json 重渲染桌面上全部小组件
 * - 只读本地文件，不联网；系统可能因省电（Doze/国产 ROM 后台限制）
 *   推迟执行，所以刷新间隔是“最快 30 分钟”，不是精确准时
 */
public class WidgetRefreshWorker extends Worker {

    public WidgetRefreshWorker(@NonNull Context context, @NonNull WorkerParameters params) {
        super(context, params);
    }

    @NonNull
    @Override
    public Result doWork() {
        try {
            WidgetProvider.updateAllWidgets(getApplicationContext());
            return Result.success();
        } catch (Exception e) {
            // 读文件失败等：下次周期再试，不重试本次
            return Result.success();
        }
    }
}
