/**
 * 即将完成高亮卡片 — 倒计时最短的一项（CoC 简约风格）
 */
import type { UpgradeItem } from "@/types";
import { getUpgradeDisplay } from "@/lib/coc-assets";
import { formatCompactRemaining, getRemainingSeconds } from "@/lib/utils";
import { ItemIcon } from "./ItemIcon";

export function NextCompletingCard({ item }: { item: UpgradeItem }) {
  const remaining = getRemainingSeconds(item.finish_time);
  const done = remaining <= 0;
  const display = getUpgradeDisplay(item.category, item.data_id ?? null, item.item_level);

  return (
    <div
      className={`coc-card p-3 ${done ? "coc-completed" : "coc-card-highlight"}`}
    >
      <div className="flex items-center gap-3">
        <div className="coc-icon-tile w-11 h-11 flex items-center justify-center text-xl flex-shrink-0">
          <ItemIcon iconSrc={display.iconSrc} emoji={display.icon} className="flex h-full w-full items-center justify-center" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-bold text-main truncate">{display.zh}</p>
          <p className="text-xs text-muted">
            {done ? "已完成" : "即将完成"}
          </p>
        </div>
        {!done && (
          <div className="coc-countdown coc-countdown-large coc-countdown-urgent flex-shrink-0">
            {formatCompactRemaining(remaining)}
          </div>
        )}
        {done && <span className="coc-tag coc-tag-done">已完成</span>}
      </div>
    </div>
  );
}

export default NextCompletingCard;
