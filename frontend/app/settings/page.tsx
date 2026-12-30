/**
 * 设置页面
 * ============================================
 * 7 大模块：
 *  1. 应用信息（版本 / GitHub 仓库 / 构建时间）
 *  2. 反馈与联系（反馈邮箱 / 写邮件 / 复制邮箱）
 *  3. 匿名使用统计（开关，默认开）
 *  4. 更新管理（检查更新 / 当前版本 / 更新日志）
 *  5. 通知设置（升级完成 / 提前30分钟 / 提前10分钟 / 工人空闲 / 实验室完成）
 *  6. 后台运行（电池优化状态 / 后台权限状态 / 厂商教程）
 *  7. 数据管理（导出 / 导入 / 清空 / 清除通知记录）
 */
"use client";

import { useEffect, useState, useCallback, useMemo } from "react";
import toast from "react-hot-toast";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { TopNav } from "@/components/TopNav";
import { Modal } from "@/components/Modal";
import {
  GITHUB_REPO,
  GITHUB_RELEASES_PAGE,
  CURRENT_VERSION,
  checkForUpdate,
  clearUpdateCache,
  getLastCacheTime,
  isNativeApp,
  openApkDownload,
  openReleasesPage,
  formatApkSize,
  formatPublishedAt,
  renderMarkdown,
  type UpdateCheckResult,
} from "@/lib/update-checker";
import {
  downloadAndInstallApk,
  SITE_APK_URL,
} from "@/lib/in-app-update";
import {
  detectBatteryOptimization,
  openBatteryOptimizationSettings,
  openAppBatteryOptimizationSettings,
  openAutostartSettings,
  openPowerSaveWhitelistSettings,
  openAppNotificationSettings,
  getVendorGuide,
  getAllVendorGuides,
  type BatteryOptimizationStatus,
  type VendorGuide,
  type Manufacturer,
} from "@/lib/battery-optimizer";
import {
  loadSettings,
  saveSettings,
  clearNotifyState,
  resetAll,
  loadAll,
  loadJsonHistory,
  loadAllAccounts,
  loadNotifyState,
  restoreFullBackup,
  validateBackup,
  BackupValidationError,
  BACKUP_SCHEMA_VERSION,
  type SchedulerSettings,
} from "@/lib/indexeddb";
import { loadMonthlyCard, clearMonthlyCard } from "@/lib/monthly-card";
import { Capacitor } from "@capacitor/core";
import { FEEDBACK_EMAIL, getFeedbackMailtoUrl } from "@/lib/feedback";
import { isAnalyticsEnabled, setAnalyticsEnabled } from "@/lib/analytics";
import { requestNotificationPermission, detectNotifyStatusAsync, scheduleTestNotification, type NotifyStatus } from "@/lib/notification-system";

export default function SettingsPage() {
  const router = useRouter();

  // 应用信息
  const buildTime = useMemo(() => {
    const t = process.env.NEXT_PUBLIC_BUILD_TIME as string | undefined;
    if (!t) return "未知";
    try {
      return new Date(t).toLocaleString("zh-CN");
    } catch {
      return t;
    }
  }, []);

  // 通知设置
  const [settings, setSettings] = useState<SchedulerSettings | null>(null);
  const [notifyStatus, setNotifyStatus] = useState<NotifyStatus | null>(null);
  const [testingNotif, setTestingNotif] = useState(false);

  // 更新管理
  const [updateResult, setUpdateResult] = useState<UpdateCheckResult | null>(null);
  const [checking, setChecking] = useState(false);
  const [showUpdateModal, setShowUpdateModal] = useState(false);
  // 应用内下载进度（null = 未在下载）
  const [downloadProgress, setDownloadProgress] = useState<number | null>(null);
  const [lastCacheTime, setLastCacheTime] = useState<number | null>(null);

  // 后台运行
  const [batteryStatus, setBatteryStatus] = useState<BatteryOptimizationStatus | null>(null);
  const [vendorGuide, setVendorGuide] = useState<VendorGuide | null>(null);
  const [showAllGuides, setShowAllGuides] = useState(false);

  // 数据管理
  const [jsonHistoryCount, setJsonHistoryCount] = useState(0);
  const [accountCount, setAccountCount] = useState(0);

  // 匿名使用统计开关（默认开，进页面时读本地状态）
  const [analyticsOn, setAnalyticsOn] = useState(true);
  useEffect(() => {
    setAnalyticsOn(isAnalyticsEnabled());
  }, []);

  // 初始化加载
  const init = useCallback(async () => {
    try {
      const [s, status, cacheTime, battery, history, accounts] = await Promise.all([
        loadSettings(),
        detectNotifyStatusAsync(),
        Promise.resolve(getLastCacheTime()),
        detectBatteryOptimization(),
        loadJsonHistory(),
        loadAllAccounts(),
      ]);
      setSettings(s);
      setNotifyStatus(status);
      setLastCacheTime(cacheTime);
      setBatteryStatus(battery);
      setVendorGuide(getVendorGuide(battery.manufacturer));
      setJsonHistoryCount(history.length);
      setAccountCount(accounts.length);
    } catch (e) {
      console.error("初始化设置页失败", e);
    }
  }, []);

  useEffect(() => {
    init();
  }, [init]);

  // ── 通知设置变更 ──
  const handleSettingChange = useCallback(async (patch: Partial<SchedulerSettings>) => {
    if (!settings) return;
    const next = { ...settings, ...patch };
    setSettings(next);
    await saveSettings(next);
    toast.success("设置已保存", { className: "toast-success", duration: 1500 });
  }, [settings]);

  const handleEnableNotify = useCallback(async () => {
    try {
      const granted = await requestNotificationPermission();
      const status = await detectNotifyStatusAsync();
      setNotifyStatus(status);
      if (granted) {
        toast.success("通知权限已开启", { className: "toast-success" });
      } else {
        toast.error("通知权限未开启，请在系统设置中开启", { className: "toast-error", duration: 6000 });
      }
    } catch (e) {
      toast.error("请求通知权限失败", { className: "toast-error" });
      console.error(e);
    }
  }, []);

  // ── 测试后台通知：30 秒后弹一条通知，期间用户可退出 APP 验证 AlarmManager 是否生效 ──
  const handleTestNotification = useCallback(async () => {
    if (testingNotif) return;
    if (!notifyStatus?.browserNotifGranted) {
      toast.error("请先开启通知权限", { className: "toast-error" });
      return;
    }
    setTestingNotif(true);
    try {
      const r = await scheduleTestNotification(30);
      if (r.ok) {
        toast.success(
          `测试通知已调度，30 秒后弹出。请立即退出 APP（按 Home 键）等待。`,
          { className: "toast-success", duration: 6000 }
        );
      } else {
        toast.error(r.message, { className: "toast-error", duration: 6000 });
      }
    } catch (e) {
      toast.error(`测试失败: ${e instanceof Error ? e.message : String(e)}`, { className: "toast-error" });
    } finally {
      setTimeout(() => setTestingNotif(false), 2000);
    }
  }, [testingNotif, notifyStatus]);

  const handleClearNotifyState = useCallback(async () => {
    if (!confirm("确定要重置通知去重状态吗？所有已发送的通知标记将被清除，可能导致通知重复发送。")) return;
    try {
      await clearNotifyState();
      toast.success("通知去重状态已重置", { className: "toast-success" });
    } catch (e) {
      toast.error("重置失败", { className: "toast-error" });
      console.error(e);
    }
  }, []);

  // ── 检查更新 ──
  const handleCheckUpdate = useCallback(async (force: boolean) => {
    setChecking(true);
    try {
      const result = await checkForUpdate(force);
      setUpdateResult(result);
      setLastCacheTime(getLastCacheTime());
      if (result.hasUpdate) {
        setShowUpdateModal(true);
      } else if (result.error) {
        toast.error(result.error, { className: "toast-error", duration: 5000 });
      } else {
        toast.success(`已是最新版本 v${result.currentVersion}`, { className: "toast-success" });
      }
    } catch (e) {
      toast.error("检查更新失败", { className: "toast-error" });
      console.error(e);
    } finally {
      setChecking(false);
    }
  }, []);

  // ── 更新下载：原生端应用内下载安装，网站端仍用浏览器直链 ──
  const handleUpdateDownload = async () => {
    if (!isNativeApp()) {
      if (updateResult?.apkUrl) {
        openApkDownload(updateResult.apkUrl);
        toast.success("正在打开浏览器下载...", { className: "toast-success" });
      } else {
        openReleasesPage();
      }
      setShowUpdateModal(false);
      return;
    }
    if (downloadProgress !== null) return;
    setDownloadProgress(0);
    try {
      const urls = [SITE_APK_URL, updateResult?.apkUrl].filter(
        (u): u is string => !!u
      );
      await downloadAndInstallApk(urls, (p) =>
        setDownloadProgress(p.percent >= 0 ? p.percent : 0)
      );
      toast.success("下载完成，正在打开安装…", { className: "toast-success" });
    } catch {
      // 应用内下载失败：回退浏览器下载
      if (updateResult?.apkUrl) {
        openApkDownload(updateResult.apkUrl);
        toast("应用内下载失败，已改用浏览器下载", { icon: "⚠️" });
      } else {
        openReleasesPage();
      }
    } finally {
      setDownloadProgress(null);
      setShowUpdateModal(false);
    }
  };

  // ── 数据管理 ──
  const handleExportData = useCallback(async () => {
    try {
      // 从 IndexedDB 导出全部数据为 JSON 文件
      const [all, history, accounts, notifyState] = await Promise.all([
        loadAll(),
        loadJsonHistory(),
        loadAllAccounts(),
        loadNotifyState(),
      ]);
      // settings 里含 store 的 key 字段（"settings"），导出前剥掉，恢复时不再依赖它
      const { key: _settingsKey, ...settingsExport } = all.settings as SchedulerSettings & { key?: string };
      const exportData = {
        _meta: {
          app: "coc-upgrade-reminder",
          version: CURRENT_VERSION,
          schema: BACKUP_SCHEMA_VERSION,
          exported_at: new Date().toISOString(),
        },
        state: { ...all, settings: settingsExport },
        json_history: history,
        accounts,
        notify_state: notifyState,
        monthly_card: loadMonthlyCard(),
      };
      const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `coc-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.style.display = "none";
      document.body.appendChild(a);
      a.click();
      setTimeout(() => {
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      }, 200);
      toast.success("数据已导出", { className: "toast-success" });
    } catch (e) {
      toast.error("导出失败", { className: "toast-error" });
      console.error(e);
    }
  }, []);

  const handleImportData = useCallback(() => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "application/json,.json";
    input.style.display = "none";
    input.onchange = async () => {
      try {
        const file = input.files?.[0];
        if (!file) return;
        const text = await file.text();
        let data: unknown;
        try {
          data = JSON.parse(text);
        } catch {
          toast.error("备份文件不是有效的 JSON", { className: "toast-error" });
          return;
        }
        // 先校验（纯校验，不写任何数据）：文件无效直接拒绝，不弹确认框
        try {
          validateBackup(data);
        } catch (e) {
          if (e instanceof BackupValidationError) {
            toast.error("备份文件无效：" + e.message + "，没有修改任何数据", {
              className: "toast-error",
              duration: 5000,
            });
            return;
          }
          throw e;
        }
        if (!confirm("导入将覆盖当前所有数据，确定继续吗？")) return;
        // 统一恢复：IndexedDB 单事务 + 月卡（localStorage），失败整体回滚
        const result = await restoreFullBackup(data);
        const notes: string[] = [];
        if (result.monthlyCard === "kept") notes.push("此备份不含月卡数据，已保留当前月卡");
        if (result.monthlyCard === "cleared") notes.push("备份中无月卡数据，已清除当前月卡");
        notes.push(...result.warnings);
        toast.success(
          `备份已导入（升级 ${result.counts.upgrades} 条、账号 ${result.counts.accounts} 个），正在刷新...` +
            (notes.length ? `（${notes.join("；")}）` : ""),
          { className: "toast-success", duration: 5000 }
        );
        setTimeout(() => window.location.reload(), 800);
      } catch (e) {
        if (e instanceof BackupValidationError) {
          toast.error("备份文件无效：" + e.message + "，没有修改任何数据", {
            className: "toast-error",
            duration: 5000,
          });
        } else {
          toast.error("导入失败，本地数据可能已被部分清除，请立即重新导入备份", {
            className: "toast-error",
            duration: 8000,
          });
        }
        console.error(e);
      } finally {
        // 处理完再移除 input（之前 1s 定时移除可能在文件选择框还开着时就删掉元素）
        input.remove();
      }
    };
    document.body.appendChild(input);
    input.click();
  }, []);

  const handleClearAll = useCallback(async () => {
    if (!confirm("⚠️ 确定要清空所有本地数据吗？\n\n这将永久删除：\n• 所有升级记录\n• 玩家信息\n• 历史记录\n• 账号信息\n• 通知设置\n• 月卡信息\n\n此操作不可撤销！")) return;
    if (!confirm("再次确认：这将永久删除所有数据，确定继续吗？")) return;
    try {
      await resetAll();
      clearMonthlyCard();
      toast.success("所有数据已清除", { className: "toast-success" });
      setTimeout(() => router.push("/"), 1000);
    } catch (e) {
      toast.error("清除失败", { className: "toast-error" });
      console.error(e);
    }
  }, [router]);

  return (
    <>
      <TopNav title="设置" />

      <main className="max-w-2xl mx-auto px-3 py-5 space-y-4 min-h-screen pb-12">
        {/* ======== 1. 应用信息 ======== */}
        <Section title="应用信息" emoji="📦">
          <InfoRow label="当前版本" value={`v${CURRENT_VERSION}`} />
          <InfoRow label="构建时间" value={buildTime} />
          <InfoRow
            label="GitHub 仓库"
            value={GITHUB_REPO}
            action={
              <button
                onClick={() => openReleasesPage()}
                className="coc-btn-secondary text-[10px] !py-0.5 !px-2"
              >
                打开
              </button>
            }
          />
        </Section>

        {/* ======== 2. 反馈与联系 ======== */}
        <Section title="反馈与联系" emoji="✉️">
          <InfoRow
            label="反馈邮箱"
            value={FEEDBACK_EMAIL}
            action={
              <>
                <a
                  href={getFeedbackMailtoUrl(CURRENT_VERSION)}
                  className="coc-btn-secondary text-[10px] !py-0.5 !px-2"
                >
                  写邮件
                </a>
                <button
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(FEEDBACK_EMAIL);
                      toast.success("邮箱已复制", { className: "toast-success" });
                    } catch {
                      toast.error("复制失败，请长按邮箱手动复制", { className: "toast-error" });
                    }
                  }}
                  className="coc-btn-secondary text-[10px] !py-0.5 !px-2"
                >
                  复制
                </button>
              </>
            }
          />
          <p className="text-muted text-[11px] leading-relaxed">
            遇到问题、阵型或配兵失效、有建议都可以发邮件反馈，写邮件时会自动带上当前版本号。
          </p>
        </Section>

        {/* ======== 3. 匿名使用统计 ======== */}
        <Section title="匿名使用统计" emoji="📊">
          <ToggleRow
            label="允许匿名使用统计"
            checked={analyticsOn}
            onChange={(v) => {
              setAnalyticsOn(v);
              setAnalyticsEnabled(v);
              toast.success(v ? "已开启匿名统计" : "已关闭匿名统计", {
                className: "toast-success",
                duration: 1500,
              });
            }}
          />
          <p className="text-muted text-[11px] leading-relaxed">
            每天打开时发送一次，只发送随机设备标识和版本号，用来统计有多少人在用，不含账号和村庄数据，可随时关闭。
          </p>
        </Section>

        {/* ======== 4. 更新管理 ======== */}
        <Section title="更新管理" emoji="🔄">
          <div className="flex items-center justify-between gap-2">
            <div className="text-xs">
              <p className="text-sub">当前版本：<span className="text-gold font-bold">v{CURRENT_VERSION}</span></p>
              {updateResult?.hasUpdate && updateResult.release ? (
                <p className="text-success mt-0.5">
                  发现新版本：<span className="font-bold">{updateResult.latestTag}</span>
                </p>
              ) : updateResult ? (
                <p className="text-muted mt-0.5">已是最新版本</p>
              ) : (
                <p className="text-muted mt-0.5">尚未检查</p>
              )}
              {lastCacheTime && (
                <p className="text-muted text-[10px] mt-0.5">
                  上次检查：{new Date(lastCacheTime).toLocaleString("zh-CN")}
                </p>
              )}
            </div>
            <button
              onClick={() => handleCheckUpdate(true)}
              disabled={checking}
              className="coc-btn text-xs !py-2 !px-4"
            >
              {checking ? "检查中..." : "立即检查"}
            </button>
          </div>

          {updateResult?.release && (
            <button
              onClick={() => setShowUpdateModal(true)}
              className="coc-btn-secondary text-xs !py-1.5 !px-3 w-full mt-2 text-left"
            >
              📋 查看更新日志
            </button>
          )}
        </Section>

        {/* ======== 5. 通知设置 ======== */}
        <Section title="通知设置" emoji="🔔">
          {/* 通知健康状态总览 */}
          <div
            className="rounded-xl p-3 mb-3 space-y-2"
            style={{
              background: "var(--bg-elevated, rgba(255,255,255,0.04))",
              border: "1px solid var(--divider)",
            }}
          >
            <p className="text-[10px] text-muted font-semibold uppercase tracking-wide">通知健康状态</p>

            {/* 通知权限 */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-sm">
                  {notifyStatus?.browserNotifGranted ? "✅" : "❌"}
                </span>
                <div className="flex flex-col">
                  <span className="text-xs text-sub font-medium">通知权限</span>
                  <span className="text-[10px] text-muted">
                    {notifyStatus?.browserNotifGranted ? "已授权" : "未授权"}
                  </span>
                </div>
              </div>
              <button
                onClick={handleEnableNotify}
                disabled={!notifyStatus?.browserNotifAvailable}
                className={`text-xs font-medium rounded-lg px-3 py-1.5 transition-all duration-200 active:scale-95 ${
                  notifyStatus?.browserNotifGranted
                    ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30"
                    : notifyStatus?.browserNotifAvailable
                      ? "bg-gradient-to-br from-amber-500 to-orange-600 text-white shadow-md shadow-amber-500/20 hover:shadow-lg hover:shadow-amber-500/30 hover:-translate-y-0.5"
                      : "bg-gray-500/10 text-gray-500 border border-gray-500/20 cursor-not-allowed"
                }`}
              >
                {notifyStatus?.browserNotifGranted ? "✓ 已开启" : "申请权限"}
              </button>
            </div>

            {/* 后台服务状态（仅原生平台显示） */}
            {Capacitor.isNativePlatform() && (
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-sm">
                    {notifyStatus?.browserNotifGranted ? "✅" : "⚪"}
                  </span>
                  <div className="flex flex-col">
                    <span className="text-xs text-sub font-medium">后台监督服务</span>
                    <span className="text-[10px] text-muted">
                      {notifyStatus?.browserNotifGranted
                        ? "运行中 · 通知中心常驻"
                        : "需先开启通知权限"}
                    </span>
                  </div>
                </div>
                <span className="text-[10px] text-muted">自动启动</span>
              </div>
            )}

            {/* 电池优化状态 */}
            {batteryStatus && (
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-sm">
                    {batteryStatus.isOptimized ? "⚠️" : "✅"}
                  </span>
                  <div className="flex flex-col">
                    <span className="text-xs text-sub font-medium">电池优化</span>
                    <span className="text-[10px] text-muted">
                      {batteryStatus.isOptimized
                        ? `${batteryStatus.manufacturer.toUpperCase()} 可能杀后台`
                        : "未受限"}
                    </span>
                  </div>
                </div>
                <span className="text-[10px] text-muted">
                  {batteryStatus.needsAutostart ? "需加白名单" : "正常"}
                </span>
              </div>
            )}

            {/* 综合诊断提示 */}
            {notifyStatus?.browserNotifGranted && batteryStatus?.isOptimized && (
              <div
                className="mt-1 p-2 rounded-lg text-[10px] leading-relaxed"
                style={{
                  background: "rgba(251, 191, 36, 0.08)",
                  border: "1px solid rgba(251, 191, 36, 0.2)",
                }}
              >
                <p className="text-amber-500 font-semibold">⚠️ 通知可能失效</p>
                <p className="text-muted mt-0.5">
                  您的设备（{batteryStatus.manufacturer.toUpperCase()}）可能杀后台进程。
                  请点击下方「关闭电池优化」和「允许自启动」，然后点「测试通知」验证。
                </p>
              </div>
            )}
            {notifyStatus?.browserNotifGranted && !batteryStatus?.isOptimized && (
              <div
                className="mt-1 p-2 rounded-lg text-[10px] leading-relaxed"
                style={{
                  background: "rgba(52, 211, 153, 0.08)",
                  border: "1px solid rgba(52, 211, 153, 0.2)",
                }}
              >
                <p className="text-emerald-400 font-semibold">✓ 通知环境正常</p>
                <p className="text-muted mt-0.5">
                  权限已开启，电池优化未受限。如通知仍不弹出，请点「测试通知」验证。
                </p>
              </div>
            )}
          </div>

          {/* 提醒时机开关 */}
          <div className="space-y-1">
            <ToggleRow
              label="升级完成"
              checked={!!settings?.enableComplete}
              onChange={(v) => handleSettingChange({ enableComplete: v })}
            />
            <ToggleRow
              label="提前 30 分钟"
              checked={!!settings?.enablePre30m}
              onChange={(v) => handleSettingChange({ enablePre30m: v })}
            />
            <ToggleRow
              label="提前 10 分钟"
              checked={!!settings?.enablePre10m}
              onChange={(v) => handleSettingChange({ enablePre10m: v })}
            />
            <ToggleRow
              label="完成后 10 分钟（再次提醒）"
              checked={!!settings?.enablePostComplete}
              onChange={(v) => handleSettingChange({ enablePostComplete: v })}
            />
          </div>

          {/* 后台提醒 + 测试按钮 */}
          <div
            className="mt-3 pt-3 rounded-xl"
            style={{ borderTop: "1px solid var(--divider)" }}
          >
            <div className="flex items-center justify-between mb-2">
              <div className="flex flex-col">
                <span className="text-xs text-sub font-medium">后台提醒测试</span>
                <span className="text-[10px] text-muted mt-0.5">
                  30 秒后弹通知 · 验证 APP 退出后能否触发
                </span>
              </div>
              <button
                onClick={handleTestNotification}
                disabled={testingNotif || !notifyStatus?.browserNotifGranted}
                className={`text-xs font-medium rounded-lg px-3 py-1.5 transition-all duration-200 active:scale-95 ${
                  testingNotif
                    ? "bg-gray-500/15 text-gray-400 cursor-wait"
                    : notifyStatus?.browserNotifGranted
                      ? "bg-gradient-to-br from-sky-500 to-blue-600 text-white shadow-md shadow-sky-500/20 hover:shadow-lg hover:shadow-sky-500/30 hover:-translate-y-0.5"
                      : "bg-gray-500/10 text-gray-500 border border-gray-500/20 cursor-not-allowed"
                }`}
              >
                {testingNotif ? "调度中…" : "🔔 测试通知"}
              </button>
            </div>

            {/* 国产 ROM 引导（仅 APK 显示）*/}
            {Capacitor.isNativePlatform() && (
              <div
                className="mt-2 p-2.5 rounded-lg text-[11px] leading-relaxed"
                style={{
                  background: "rgba(251, 191, 36, 0.08)",
                  border: "1px solid rgba(251, 191, 36, 0.2)",
                }}
              >
                <p className="font-semibold text-amber-500 mb-1">⚠️ 国产手机需加白名单</p>
                <p className="text-muted">
                  小米/华为/OPPO/vivo 会杀后台进程导致通知失效。请前往系统设置：
                </p>
                <ol className="text-muted mt-1 pl-4 list-decimal space-y-0.5">
                  <li>应用管理 → 部落小助手 → 自启动 → 开启</li>
                  <li>电池优化 / 省电策略 → 设为「无限制」</li>
                  <li>后台弹出界面 / 锁屏显示 → 允许</li>
                </ol>
                <p className="text-muted mt-1.5">
                  设置后点「测试通知」，立即退出 APP 等 30 秒验证。
                </p>
              </div>
            )}
          </div>

          {/* 工人/实验室说明 */}
          <div
            className="mt-3 pt-2"
            style={{ borderTop: "1px solid var(--divider)" }}
          >
            <p className="text-xs text-muted mb-1">工人空闲 / 实验室完成</p>
            <p className="text-[11px] text-muted leading-relaxed">
              通过同一套调度系统自动触发，无需单独开关。
            </p>
          </div>

          {/* 重置去重按钮 */}
          <button
            onClick={handleClearNotifyState}
            className="mt-3 w-full text-xs font-medium rounded-lg px-3 py-2 transition-all duration-200 active:scale-95 bg-transparent border border-current text-muted hover:text-danger hover:border-danger/40 hover:bg-red-500/5"
          >
            重置通知去重
          </button>
        </Section>

        {/* ======== 6. 后台运行 ======== */}
        <Section title="后台运行" emoji="⚡">
          {batteryStatus ? (
            <>
              <InfoRow
                label="设备厂商"
                value={batteryStatus.manufacturer.toUpperCase()}
              />
              <InfoRow
                label="电池优化状态"
                value={
                  batteryStatus.isOptimized ? (
                    <span className="text-warning">⚠️ 可能受限</span>
                  ) : (
                    <span className="text-success">✓ 正常</span>
                  )
                }
              />
              <InfoRow
                label="需要自启动权限"
                value={batteryStatus.needsAutostart ? "是" : "否"}
              />
              <InfoRow
                label="需要省电白名单"
                value={batteryStatus.needsPowerSaveWhitelist ? "是" : "否"}
              />

              <div className="mt-3 space-y-2">
                <button
                  onClick={() => openBatteryOptimizationSettings()}
                  className="coc-btn text-xs !py-2 w-full"
                >
                  ⚡ 关闭电池优化
                </button>
                {batteryStatus.needsAutostart && (
                  <button
                    onClick={() => openAutostartSettings(batteryStatus.manufacturer)}
                    className="coc-btn-secondary text-xs !py-2 w-full"
                  >
                    🚀 允许自启动（{batteryStatus.manufacturer.toUpperCase()}）
                  </button>
                )}
                {batteryStatus.needsPowerSaveWhitelist && (
                  <button
                    onClick={() => openPowerSaveWhitelistSettings(batteryStatus.manufacturer)}
                    className="coc-btn-secondary text-xs !py-2 w-full"
                  >
                    🔋 加入省电白名单
                  </button>
                )}
                <button
                  onClick={() => openAppNotificationSettings()}
                  className="coc-btn-secondary text-xs !py-2 w-full"
                >
                  🔔 打开 APP 通知设置
                </button>
              </div>

              {/* 厂商教程 */}
              <div className="mt-4 pt-3" style={{ borderTop: "1px solid var(--divider)" }}>
                <div className="flex items-center justify-between mb-2">
                  <p className="text-xs text-muted font-semibold">
                    后台运行指南{vendorGuide ? `（${vendorGuide.label}）` : ""}
                  </p>
                  <button
                    onClick={() => setShowAllGuides(true)}
                    className="text-[10px] text-gold underline"
                  >
                    查看全部厂商
                  </button>
                </div>

                {vendorGuide ? (
                  <ol className="space-y-2 text-xs text-sub">
                    {vendorGuide.steps.map((step, i) => (
                      <li key={i} className="coc-card p-2">
                        <p className="text-main font-semibold text-xs mb-0.5">{step.title}</p>
                        <p className="text-muted text-[11px] leading-relaxed">{step.desc}</p>
                      </li>
                    ))}
                  </ol>
                ) : (
                  <p className="text-[11px] text-muted">
                    您的设备不需要特殊设置。如有通知未弹出，请检查系统通知权限。
                  </p>
                )}
              </div>
            </>
          ) : (
            <p className="text-xs text-muted">检测中...</p>
          )}
        </Section>

        {/* ======== 7. 数据管理 ======== */}
        <Section title="数据管理" emoji="💾">
          <div className="grid grid-cols-2 gap-2 text-xs mb-3">
            <div className="coc-card p-2">
              <p className="text-muted text-[10px]">JSON 历史</p>
              <p className="text-main font-bold">{jsonHistoryCount}/5 条</p>
            </div>
            <div className="coc-card p-2">
              <p className="text-muted text-[10px]">账号数量</p>
              <p className="text-main font-bold">{accountCount} 个</p>
            </div>
          </div>

          <div className="space-y-2">
            <button
              onClick={handleExportData}
              className="coc-btn text-xs !py-2 w-full"
            >
              📤 导出全部数据（JSON 备份）
            </button>
            <button
              onClick={handleImportData}
              className="coc-btn-secondary text-xs !py-2 w-full"
            >
              📥 导入备份
            </button>
            <Link
              href="/history"
              className="coc-btn-secondary text-xs !py-2 w-full text-center block"
            >
              📜 查看历史记录
            </Link>
            <button
              onClick={handleClearAll}
              className="coc-btn-secondary text-xs !py-2 w-full text-danger"
            >
              🗑 清空所有数据
            </button>
          </div>
        </Section>

        {/* ======== 底部 ======== */}
        <footer className="text-center text-muted text-[11px] pt-4 pb-8">
          <p>部落冲突升级规划助手 · v{CURRENT_VERSION}</p>
          <p className="mt-1">纯本地安卓 APP · 数据本地存储 · 离线运行</p>
        </footer>
      </main>

      {/* ======== 更新弹窗（查看更新日志时复用：无新版本时标题改为“更新日志”，避免误报） ======== */}
      <Modal
        open={showUpdateModal}
        onClose={() => setShowUpdateModal(false)}
        title={
          updateResult?.hasUpdate
            ? `发现新版本 ${updateResult?.latestTag ?? ""}`
            : `更新日志 ${updateResult?.latestTag ?? ""}`
        }
        maxWidth="max-w-lg"
        footer={
          updateResult?.hasUpdate ? (
            <>
              <button
                onClick={() => setShowUpdateModal(false)}
                className="coc-btn-secondary text-xs !py-2 !px-4"
              >
                稍后提醒
              </button>
              <button
                onClick={handleUpdateDownload}
                disabled={downloadProgress !== null}
                className="coc-btn text-xs !py-2 !px-4"
              >
                {downloadProgress !== null ? `下载中 ${downloadProgress}%` : "立即更新"}
              </button>
            </>
          ) : (
            <button
              onClick={() => setShowUpdateModal(false)}
              className="coc-btn text-xs !py-2 !px-4"
            >
              关闭
            </button>
          )
        }
      >
        {updateResult?.release && (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="coc-card p-2">
                <p className="text-muted text-[10px]">当前版本</p>
                <p className="text-main font-bold">v{updateResult.currentVersion}</p>
              </div>
              <div className="coc-card p-2">
                <p className="text-muted text-[10px]">最新版本</p>
                <p className="text-gold font-bold">{updateResult.latestTag}</p>
              </div>
              <div className="coc-card p-2">
                <p className="text-muted text-[10px]">发布时间</p>
                <p className="text-main">{formatPublishedAt(updateResult.release.published_at)}</p>
              </div>
              <div className="coc-card p-2">
                <p className="text-muted text-[10px]">APK 大小</p>
                <p className="text-main">{updateResult.apkSize ? formatApkSize(updateResult.apkSize) : "—"}</p>
              </div>
            </div>

            {downloadProgress !== null && (
              <div>
                <div
                  className="h-2 rounded-full overflow-hidden"
                  style={{ background: "var(--bg-panel-alt)" }}
                >
                  <div
                    className="h-full rounded-full transition-all duration-200"
                    style={{ width: `${downloadProgress}%`, background: "var(--btn-green)" }}
                  />
                </div>
                <p className="text-[11px] text-muted mt-1">正在应用内下载安装包，请勿关闭页面…</p>
              </div>
            )}

            <div>
              <p className="text-xs text-muted mb-1 font-semibold">更新日志</p>
              <div
                className="coc-card p-3 text-xs prose-update-log max-h-60 overflow-y-auto"
                dangerouslySetInnerHTML={{
                  __html: renderMarkdown(updateResult.release.body || "（无更新日志）"),
                }}
              />
            </div>

            {!updateResult.apkUrl && (
              <p className="text-[11px] text-warning">
                ⚠️ 此 Release 未附带 APK 资源，点击"立即更新"将跳转到 GitHub Releases 页面查看。
              </p>
            )}
          </div>
        )}
      </Modal>

      {/* ======== 全部厂商教程弹窗 ======== */}
      <Modal
        open={showAllGuides}
        onClose={() => setShowAllGuides(false)}
        title="厂商后台运行指南"
        maxWidth="max-w-lg"
        footer={
          <button
            onClick={() => setShowAllGuides(false)}
            className="coc-btn-secondary text-xs !py-2 !px-4"
          >
            关闭
          </button>
        }
      >
        <AllVendorGuides manufacturer={batteryStatus?.manufacturer} />
      </Modal>
    </>
  );
}

// ── 子组件 ──────────────────────────

function Section({ title, emoji, children }: { title: string; emoji: string; children: React.ReactNode }) {
  return (
    <section className="coc-panel">
      <div className="coc-panel-header flex items-center gap-2">
        <span>{emoji}</span>
        <span>{title}</span>
      </div>
      <div className="coc-panel-body space-y-2">{children}</div>
    </section>
  );
}

function InfoRow({ label, value, action }: { label: string; value: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between text-xs py-1">
      <span className="text-muted">{label}</span>
      <div className="flex items-center gap-2 min-w-0">
        <span className="text-main text-right truncate">{value}</span>
        {action}
      </div>
    </div>
  );
}

function ToggleRow({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex items-center justify-between text-xs text-sub cursor-pointer py-1">
      <span>{label}</span>
      <button
        type="button"
        onClick={() => onChange(!checked)}
        className={`coc-toggle ${checked ? "on" : ""}`}
      >
        <span className="coc-toggle-knob" />
      </button>
    </label>
  );
}

function AllVendorGuides({ manufacturer }: { manufacturer?: Manufacturer }) {
  const guides = getAllVendorGuides();
  return (
    <div className="space-y-3 max-h-[70vh] overflow-y-auto">
      {guides.map((g) => (
        <div
          key={g.vendor}
          className={`coc-card p-3 ${manufacturer === g.vendor ? "border-[var(--color-gold)]" : ""}`}
        >
          <p className="text-sm font-bold text-main mb-1">
            {g.emoji} {g.label}
            {manufacturer === g.vendor && (
              <span className="ml-2 text-[10px] px-1.5 py-0.5 rounded-full bg-[var(--color-warning-bg)] text-[var(--color-warning)] font-semibold">
                您的设备
              </span>
            )}
          </p>
          <ol className="space-y-1.5">
            {g.steps.map((step, i) => (
              <li key={i} className="text-xs text-sub">
                <p className="text-main font-semibold text-[11px]">{step.title}</p>
                <p className="text-muted text-[11px] leading-relaxed">{step.desc}</p>
              </li>
            ))}
          </ol>
        </div>
      ))}
    </div>
  );
}
