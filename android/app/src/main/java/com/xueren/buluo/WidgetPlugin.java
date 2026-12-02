package com.xueren.buluo;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * 桌面小组件刷新插件
 * ============================================
 * 网页端粘贴 JSON 后，widget-data.json 已经写好了，但原生小组件
 * 不会自动重渲染——它只在添加时（onUpdate）和 WorkManager 每 30 分钟
 * 刷新一次。所以写完文件后网页端调这个方法，立刻让 WidgetProvider
 * 重读文件重新渲染，桌面马上就看到新数据，不用等半小时。
 * （2026-12-02 用户实测：粘贴新 JSON 后 App 里更新了，小组件还
 *  显示旧数据，就是因为没有这个立即刷新。）
 */
@CapacitorPlugin(name = "Widget")
public class WidgetPlugin extends Plugin {

    /** 立刻刷新桌面上全部小组件实例（重读 widget-data.json 再渲染） */
    @PluginMethod
    public void refresh(PluginCall call) {
        try {
            WidgetProvider.updateAllWidgets(getContext());
            call.resolve(new JSObject().put("ok", true));
        } catch (Exception e) {
            call.reject("刷新小组件失败: " + e.getMessage());
        }
    }
}
