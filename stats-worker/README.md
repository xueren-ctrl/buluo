# 匿名使用统计（stats-worker）

部落小助手是纯本地应用，没有后端。想知道有多少人在用，就靠这个小 Worker：
App 打开时每天最多发一次匿名 ping，这里按天 + 设备去重计数。

## 线上信息

- 上报端点：`POST https://buluo-stats.li3256542896.workers.dev/ping`
- 请求体：`{ "device_id": "随机标识", "version": "1.2.22", "platform": "android" | "web" }`
- 查询端点：`GET https://buluo-stats.li3256542896.workers.dev/stats`
  - 请求头：`Authorization: Bearer <STATS_SECRET>`，无密钥或密钥错误返回 401
  - 返回今日活跃、近 7 天活跃、总设备数，以及近 7 天版本/平台分布
  - 密钥只存 Worker secret 和 Telegram 机器人配置，不进仓库
- 存储：Cloudflare D1 数据库 `buluo-stats`，表 `pings`
  （`device_id, date, version, platform, count`，`date + device_id` 唯一，重复 ping 只累加 count）
- 日期按北京时间（UTC+8）算；近 7 天含今天
- Telegram 机器人 `@xuexue_monitor_bot` 中，机主发送 `/buluo` 或“部落统计”即可查询
- 全程在 Cloudflare 免费额度内

## 隐私

只收随机设备标识、版本号、平台三样。不收账号 tag、村庄数据或任何个人信息。
App 设置页有说明文字，统计常开、用户不能关闭。

## 常用查询

```sql
-- 日活（最近 30 天每天多少台设备）
SELECT date, COUNT(*) AS devices FROM pings GROUP BY date ORDER BY date DESC LIMIT 30;

-- 总设备数
SELECT COUNT(DISTINCT device_id) AS total_devices FROM pings;

-- 版本分布（最近 7 天）
SELECT version, COUNT(DISTINCT device_id) AS devices FROM pings
WHERE date >= date('now', '+8 hours', '-6 days') GROUP BY version ORDER BY devices DESC;

-- 平台分布（最近 7 天）
SELECT platform, COUNT(DISTINCT device_id) AS devices FROM pings
WHERE date >= date('now', '+8 hours', '-6 days') GROUP BY platform;
```

## 重新部署

```bash
cd stats-worker
cp wrangler.example.toml wrangler.toml   # 仓库忽略 wrangler.toml，所以提交的是 example
wrangler deploy
```

或用 Cloudflare API 上传 `worker.js` 并绑定 D1（绑定名 `DB`）。
