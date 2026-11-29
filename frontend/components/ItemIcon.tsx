"use client";

/**
 * 升级项图标 — 优先显示游戏原图（/icons/items/<SC ID>.png），
 * 图片缺失或加载失败时回落到原来的 emoji。
 */
import { useState } from "react";

export function ItemIcon({
  iconSrc,
  emoji,
  className,
}: {
  iconSrc: string | null;
  emoji: string;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);
  if (!iconSrc || failed) {
    return <span className={className}>{emoji}</span>;
  }
  return (
    <span className={className}>
      <img
        src={iconSrc}
        alt=""
        draggable={false}
        onError={() => setFailed(true)}
        className="h-full w-full object-contain"
      />
    </span>
  );
}

export default ItemIcon;
