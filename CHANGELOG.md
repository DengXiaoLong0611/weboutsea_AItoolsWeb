# WEB 出海更新记录

按日期倒序摘录重要变更。日期取自 Git 提交记录，部署时间和线上验收另行记录。完整历史见 [GitHub main](https://github.com/DengXiaoLong0611/weboutsea_AItoolsWeb/commits/main/)。

## 2026-12-21 · 沉淀跨项目复用技能（SEO / 埋点 / 图标 / 性能架构）

- 新增 `.agents/skills/seo-analytics-performance/SKILL.md`，沉淀多页 SEO 与防孤岛、固定 URL 高分辨率 RGBA 图标、Cloudflare DNS + GSC 索引、隐私安全 GA4 + UTM 埋点、`proxy.ts` 公开页边缘缓存、RSC 动静分离、请求去重与并发 AI 生成的跨项目复用规范。
- 更新 `web-launch` 总入口、[google-search-appearance.md](.agents/skills/web-launch/references/google-search-appearance.md) 与 `ai-tools-site/AGENTS.md` 索引。

## 2026-12-21 · 肖像组件 RSC 拆分与旧结账清理

- 将 `pet-portrait.tsx` 从 816 行单文件客户端组件拆分为纯 Server Component 营销外壳 + 轻量客户端 `pet-portrait-chrome.tsx` + 核心工作台 `pet-portrait-studio.tsx`。
- 清理前端 `pet-portrait-studio.tsx` 与 `portrait-rounds.tsx` 中的旧版 `$13/$20/$23` 单张结账及 `US$5` 预览轮次结账分支（后端保留历史订单校验兼容）。

## 2026-12-21 · SEO 扩展、隐私埋点与性能优化

- 区分首页与工作台页面元信息，为首页、礼物页、风格库、工作台及专题页补充 JSON-LD 结构化数据（`SoftwareApplication`/`Product`、`FAQPage`、`BreadcrumbList`）。
- 新增隐私安全的 GA4 埋点模块与首次 UTM 留存（通过 `NEXT_PUBLIC_GA_MEASUREMENT_ID` 启用，白名单脱敏，不发送邮箱、文件名或私有令牌），覆盖进入、上传、选风格、生成、预览、看套餐、发起结账、下载与分享事件。
- 优化 `proxy.ts`，对不携带 Supabase 登录 Cookie 的 `/en`、`/zh` 公开页跳过远程 `getUser()` 鉴权与 `no-store` 限制；保留已登录用户及敏感路由的严格隔离。
- 合并 `WalletAccountLink` 与 `GenerationWallet` 的重复 `/api/generation-credits` 请求与 focus 监听，改为动态风格计数，并让“三步制作”与套餐价格在 SSR 首屏直接可见。
- 将免费预览队列由串行改为最多 3 路并发执行，单张完成即展示且局部失败保留已成片。
- 新增宠物纪念（`/memorial`）、人狗合照（`/dog-portrait`）、人猫合照（`/cat-portrait`）中英文 SEO 落地页并补齐首页互链，Sitemap 扩展至 14 个中英文网址。

## 2026-12-21 · 项目交接

- 在 [AGENTS.md](AGENTS.md) 记录 ChatGPT 与本地 Codex 的分工、同步和交接方式。
- 新增 [项目背景](PROJECT.md)、[开发计划](ROADMAP.md)、[营销策略](MARKETING.md) 和本记录，更新 README 导航。本次仅修改文档。

## 2026-12-14 · 套餐和展示

- `c66d605` 增加 1、3、6 张套餐、商品校验、协助重做说明和定价研究。
- `1e79355` 展示核验后的生成额度，调整移动端文案。
- `7fe18fb` 更新价格、钱包返回及部分重试说明，增加搜索和社交分享元数据。

## 2026-12-11 · 礼物与上传

- `ef5aa88` 更新本地化支付方式和结账失败提示。
- `85f7df2` 增加肖像卡片生成等待动画。
- `664589e` 增加礼物页和 HEIC 上传支持。
