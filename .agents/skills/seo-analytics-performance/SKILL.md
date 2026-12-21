---
name: seo-analytics-performance
description: Reusable playbook for overseas Next.js web apps covering multi-page SEO, JSON-LD, stable high-resolution favicons, Cloudflare DNS + Google Search Console indexing, privacy-safe GA4 funnel analytics with UTM preservation, public edge caching, RSC client-boundary splitting, request deduplication, and concurrent AI generation.
---

# 海外 Web 产品 SEO、埋点与首屏性能复用指南

沉淀自 Pet With Me 实战，适用于后续所有基于 Next.js App Router + Vercel + Supabase 的出海 Web 工具与内容站。修改相关实现时同步更新本技能；任何密钥、衡量 ID 或私密凭据均不得写入技能或 Git。

## 1. SEO 入口扩展、元数据与防孤岛

- **独立元数据与自指 Canonical**：每个可索引子页必须在自身 `generateMetadata` 中显式声明 `title`、`description`、`openGraph`、`twitter` 与 `alternates`（自指 `canonical` + 全部语言 `hreflang` + `x-default`）。切勿漏写 `alternates` 导致子页继承父级 layout 的首页 `canonical`（这会告诉 Google 放弃收录该子页）。
- **防止关键词自相残杀**：首页与核心工具页、专题落地页必须区分 `title` 与 `description` 的目标词，不复制同一套标题。
- **消除孤岛页（Orphan Pages）**：每个新增落地页必须同时满足三件事：① 加入 `src/app/sitemap.ts`（带多语言 `alternates.languages`）；② 在首页导航或底部专题区有可见同语言站内链接；③ 在 `robots.txt` 中不被 `Disallow` 误伤（只屏蔽 `/api/`、`/auth/`、`/account`）。
- **结构化数据（JSON-LD）**：通过统一的 `<JsonLd />`（对 `<` 做 `\u003c` 转义）为首页输出 `SoftwareApplication` + `FAQPage`，为场景落地页输出 `Product`（真实 `AggregateOffer` 价格区间）+ `BreadcrumbList` + `FAQPage`。禁止虚构评分或未上线价格。
- **高意图专题矩阵**：围绕真实付费场景（如送礼、纪念、细分品类）抽离可复用的 Server Component 落地页模板，快速扩展双语 SEO 入口，并用单元测试校验 Sitemap 数量、标题唯一性与引用资源合法性。

## 2. 稳定高分辨率图标、Cloudflare DNS 与 GSC 收录

- **固定 URL 的高分辨率图标**：图标路径保持长期稳定（如固定 `/favicon.ico` 或稳定的 App Icon 路由，避免每次构建变化哈希导致搜索引擎反复丢失图标）。素材采用高对比度正方形高分辨率源图（建议 512×512 PNG 生成，ICO 内所有尺寸帧统一为 RGBA 格式，避免构建报 `The PNG is not in RGBA format`；至少满足 Google ≥ 48×48 清晰展示要求）。
- **Cloudflare + Google Search Console 接入顺序**：
  1. 在 GSC 选择「网域（Domain）」资源类型，通过 Cloudflare 授权自动写入或手动添加 DNS TXT 记录完成所有权验证。
  2. 部署后用无登录请求核实 `https://<domain>/sitemap.xml`、`robots.txt`、图标 URL 与各落地页均返回 HTTP 200 且 `canonical` 正确。
  3. 在 GSC「站点地图」提交 `sitemap.xml`，再对首页及重点新专题页执行「网址检查 → 实时测试 → 请求编入索引」。
  4. 严格区分「部署上线」「GSC 已提交」「Google 实际编入索引并展示」，不将 200 响应等同于已获排名流量。
- 搜索摘要与图标排查细则见 [Google 搜索结果的摘要和网站图标](../web-launch/references/google-search-appearance.md)。

## 3. 隐私安全 GA4 埋点与 UTM 归因

- **按需开关加载**：通过公开环境变量 `NEXT_PUBLIC_GA_MEASUREMENT_ID`（校验 `^G-[A-Z0-9]{4,20}$`）配合 `next/script`（`strategy="afterInteractive"`）加载 GA4；未配置时零脚本开销。初始化设置 `send_page_view: false` 与 `anonymize_ip: true`，由前端路由监听发送剥离 query 与 hash 后的干净 `page_path`，防止找回令牌、`checkout_id` 等进入统计系统。
- **参数白名单与 PII 拦截**：所有自定义事件经过统一 `sanitizeAnalyticsParams`：仅放行白名单键（`locale`、`surface`、`scene`、`plan`、`value`、`currency`、`reason`、`count`、`from`、`utm_*`），并主动拦截含 `@`、`http(s)://`、`token=`、`restore=` 或图片后缀的值，确保邮箱、文件名、原图与私有链接绝不外泄。
- **首次外部 UTM 留存 + 站内禁止用 `utm_*`**：
  - 访客首次从社媒/广告带 `utm_source/medium/campaign/content/term` 入站时，写入 `sessionStorage` 贯穿全漏斗上报。
  - **站内链接严禁拼接 `utm_*`**（改用 `from=gift` 等站内来源参数），避免点击站内按钮把真实外部推广来源覆盖掉。
- **标准商业转化漏斗**：覆盖 `page_view` → `click_create` → 核心输入（如 `upload_*`、`select_style`）→ `generate_start/success/failed` → `preview_view` → `view_pricing`（`IntersectionObserver` 曝光一次）→ `begin_checkout` → `download_image` / `share`。真实成交额与去重订单以服务端支付 Webhook 为准，不以客户端回调页替代对账。

## 4. Next.js 性能架构：边缘缓存、RSC 拆分与并发体验

- **公开页边缘缓存（`proxy.ts` 旁路策略）**：若 Next.js `proxy.ts` / 中间件匹配了公开首页（如 `/en`、`/zh`），先检测请求是否携带认证 Cookie（如 Supabase `sb-*-auth-token*`）。**无认证 Cookie 的冷访客直接放行**，不发起远程 `getUser()` 也不强制写 `Cache-Control: private, no-store`，让 Vercel 边缘 CDN 直接命中 `PRERENDER`；已登录态及 `/auth/*`、`/account/*` 等敏感路径始终保持 `private, no-store` 与会话刷新，防止跨用户缓存泄漏。
- **RSC 动静分离（下沉 `'use client'` 边界 / 孤岛架构）**：
  - 顶层页面组件保持为纯 Server Component（不写 `'use client'`），由服务端直出导航、Hero、示例图、步骤说明、专题内链、FAQ 与法务页脚。
  - 只把强交互区域拆为独立的 Client Component 孤岛（如顶栏账号/语言切换、分享按钮、核心制作工作台），减小首屏 JS 体积并隔离营销文案与业务逻辑。
  - 关键 SEO 与转化信息（步骤说明、套餐价格、FAQ）必须在 SSR 首屏直接可见，不依赖客户端 `useEffect` 拉接口后才渲染或闪烁 `—`。
- **共享客户端状态与请求去重**：当页头与正文多处组件依赖同一接口（如余额钱包 `/api/generation-credits`）时，使用共享模块 Store + `useSyncExternalStore` 合并并发 `fetch` 与单个 `window.focus` 监听，避免页面加载与切回标签时重复发请求。
- **多任务 AI 生成并发加速**：在核对数据库锁、限流与幂等键确认后端支持并发后，将多张预览/批量生成由严格串行改为有并发上限的批次执行器（如 3 路并发），单张完成即展示、局部失败保留已成片并支持单独重试；进度指示器遵循项目等待规范，全部完成前封顶不报 100%。
- **及时清理旧版结账分支**：定价或计费模式切换后，立即移除前端旧价格/旧结账分支，确保公开页面只出现当前生效套餐；仅在后端按需保留历史订单核验函数。

## 5. 上线前自动与线上验收清单

1. 本地运行全量 `npm test`、`npm run lint`、`npm run build`（重点确认 Next.js `cacheComponents` 静态预渲染无报错，且新旧架构回归测试全部通过）。
2. 推送生产后用无登录请求核实：
   - 公开首页与专题页：`HTTP 200`、`Cache-Control: public...`、`X-Vercel-Cache: PRERENDER`、包含正确自指 `canonical`、JSON-LD 与首屏直出价格。
   - 受保护路径（`/auth/login`、`/account`）：保持 `Cache-Control: private, no-store`。
   - `/sitemap.xml` 与图标 URL：返回 `HTTP 200` 且数量、格式符合预期。
3. 单独核实外部平台状态：Vercel Production 环境变量（如 `NEXT_PUBLIC_GA_MEASUREMENT_ID`、`SUPABASE_GOOGLE_LOGIN_ENABLED`）、Cloudflare DNS 校验与 GSC 站点地图提交状态。
