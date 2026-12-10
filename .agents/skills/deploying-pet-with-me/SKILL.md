---
name: deploying-pet-with-me
description: Use when releasing Pet With Me from GitHub to Vercel, reproducing the stack for a new AI tool, or investigating a stale production domain, failed build, or denied push.
---

# 部署 Pet With Me

项目根目录在 `ai-tools-site`，技术栈以 [package.json](../../../ai-tools-site/package.json) 和 [CI 工作流](../../../.github/workflows/ci.yml) 为准。当前使用 Next.js App Router、React、CSS/Tailwind 和 VitePress，线上 `pet-with-me.com` 由 Vercel 从 GitHub 的 `main` 构建。

1. 核对远端分支和本地差异，保留用户的修改。在应用目录用锁定工具链运行 `npm ci`、`npm test`、`npm run lint` 和 `npm run build`。全量构建包括 VitePress 文档，Next.js 的 Google 字体在构建时需要网络。
2. 发布前核对 GitHub 实际连接的账号和仓库写权限。本项目由 `DengXiaoLong0611` 管理。公开仓库可读不代表有写权限。多账号连接时明确选择正确账号。更新 `main` 时使用快进，远端有新提交则先同步。
3. 在 Vercel 按 Preview 和 Production 核对环境变量、域名和 Git 连接。密钥只存部署平台或本地未跟踪的配置。服务迁移和支付配置分别参照同目录其他 Skills。
4. 推送后按 Git 提交 SHA 核对生产部署状态，再读正式域名上的目标页面和接口。匿名流程用无登录态会话。只查额度能验证资格，实际出图须另做端到端验证；避免为了重复检查多次产生供应商费用。

出现 403 时，查看错误中的账号是否为预期账号。构建失败时分开定位依赖安装、文档、字体联网、类型检查和页面构建。Vercel 显示 Ready 后若正式域名仍异常，检查域名指向、该部署的提交和环境差异。

## 上线与排障参考

配置 CLI、DNS、环境变量和公开页面回归时读 [发布链路](references/launch.md)；工作站安装及插件与 CLI 独立认证见 [工作站速查](../web-launch/references/workstation.md)。连接器失败不能推出网站故障，CLI 凭据失效也不代表插件未授权。按当前工具的帮助核对参数；日志仅记变量名，不输出凭据。

图标构建报 `The PNG is not in RGBA format` 时，检查 ICO 内各尺寸 PNG 帧并转为 RGBA，重新构建，再核验线上图标返回值。Google 展示须另按 [搜索展示](../web-launch/references/google-search-appearance.md) 检查，部署 READY 不代表已重新索引。访问统计须区分请求、浏览量和独立访客；机器人、本人及代理出口未能排除时，不声称已有真实客户。
