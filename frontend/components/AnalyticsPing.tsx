"use client";

/**
 * 匿名统计启动器：挂在全局 layout，App 打开时发一次当天的匿名 ping。
 * 每天最多一次、开关可关、失败静默，逻辑都在 @/lib/analytics。
 */

import { useEffect } from "react";
import { pingAnalytics } from "@/lib/analytics";

export function AnalyticsPing() {
  useEffect(() => {
    pingAnalytics();
  }, []);
  return null;
}
