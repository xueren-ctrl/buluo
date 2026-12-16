/**
 * 反馈邮箱
 * ==================
 * 玩家有问题（功能异常、阵型/配兵失效、建议）可通过邮箱反馈。
 * 邮箱是作者本人的 QQ 邮箱（用户 2026-12-08 决定公开在应用内）。
 * mailto 链接：点开后走系统邮件客户端；正文带上当前版本号，方便定位问题。
 * 没装邮件客户端的玩家用旁边的复制按钮复制邮箱地址。
 */

export const FEEDBACK_EMAIL = "3256542896@qq.com";

/** 生成反馈邮件的 mailto 链接（主题预填，正文带版本号） */
export function getFeedbackMailtoUrl(version: string): string {
  const subject = "部落小助手反馈";
  const body = `部落小助手 v${version}\n\n问题描述：\n\n（请写下遇到的问题，尽量附上截图和操作步骤）`;
  return `mailto:${FEEDBACK_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}
