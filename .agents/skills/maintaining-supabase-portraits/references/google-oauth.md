# Web App 的 Google 快捷登录

适用于 Next.js App Router、Supabase Auth SSR 与 Vercel。使用应用自己的登录按钮和 Supabase 的 OAuth 跳转。Google 授权后先回 Supabase，再回网站。

## 1. 核对项目和网站代码

- 确认生产 Supabase 项目、Vercel 项目和正式域名。沿用现有邮箱登录入口与 SSR 客户端。
- 服务端使用带 Cookie 的 Supabase SSR 客户端调用 `signInWithOAuth({ provider: "google", options: { redirectTo } })`。Server Action 可以设置 `skipBrowserRedirect: true`，再跳到 SDK 返回的授权地址。用配置好的可信网站 origin 构造回跳 URL。
- 网站回调以 `exchangeCodeForSession(code)` 建立 Cookie 会话。回跳目标只允许已校验的站内地址，保留密码恢复的专用路径。授权取消或失败时回到可继续使用的登录页。
- 认证页保留邮箱密码入口，Google 按钮使用官方彩色 G 标志加清晰文字。用服务端功能开关控制显示，等提供商准备好再开启。

## 2. Google Cloud 建网页客户端

1. 在 Google Auth Platform 选正确的 Cloud 项目。品牌和受众是项目级配置，避免影响其他应用。
2. 在 Branding 填与网站一致的名称、可达的支持邮箱和联系邮箱。面向普通客户时选 External。测试阶段按 Google 当前配置加入测试账号。面向公众开放前查看发布状态与所需品牌验证。
3. Clients → Create client → Web application。通过 Supabase Google 设置里的 Copy 按钮取 **Callback URL (for OAuth)**，通常是 `https://<project-ref>.supabase.co/auth/v1/callback`，完整填到 Google 的 **Authorized redirect URIs**。纯服务端跳转流程可留空 JavaScript origins。使用 Google Identity Services 或 One Tap 时按其文档配置。
4. 创建后把 Client ID 和 Client Secret 填到 Supabase。Secret 可能只显示一次，使用密码管理器或直接粘贴到后台。截图、聊天、Git 和构建日志里避免出现凭据。泄露后在同一客户端创建新密钥，换入 Supabase，验证后撤销旧密钥。

## 3. Supabase 和 Vercel

1. Authentication → Sign In / Providers → Google，启用 Google，保存对应网站客户端的 ID 和 OAuth Secret。`Skip nonce checks` 及 `Allow users without an email` 保持关闭，除非应用有明确需求。
2. Authentication → URL Configuration，Site URL 填正式站，Redirect URLs 添加正式网站的路径，例如 `https://example.com/auth/confirm`。需要本地测试时用实际端口加入对应地址。Google Cloud 的回调是 Supabase URL，此处的回调是网站 URL。回跳带查询参数时验证实测落点。
3. 在 Vercel 确认网站 origin 与实际域名一致，然后设置应用开关，例如 `SUPABASE_GOOGLE_LOGIN_ENABLED=true`。重新部署正确 commit，确认正式域名已指向新部署。Google Secret 由 Supabase 保管。

## 4. 从测试版发布到正式版

Google Auth Platform 管理产品在 Google 登录中的身份与授权。**品牌塑造（Branding）**设置用户授权时可识别的应用名称和网站资料。**目标对象（Audience）**设置用户类型及发布状态。**客户端（Clients）**保存网站的 OAuth 客户端和 Google 到 Supabase 的回调。

1. 在 Branding 填与网站一致的名称、可收信的支持邮箱、公开 HTTPS 首页、隐私政策和服务条款。徽标可以先留空。上传前查看页面提示，正式公开时可能需要品牌验证。
2. 如果显示「缺少的网域」，把产品主域名加到「已获授权的网域」，只填域名，无需协议和路径。保留已有且仍用于 OAuth 回调的 Supabase 域名。若 Google 要求验证站点所有权，按验证中心和 Search Console 的提示处理。
3. 保存品牌信息，再到 Audience 确认用户类型为 **External（外部）**。如果「发布应用」不可点击，先查看按钮下方的缺项提示。点击「发布应用」并确认，核对状态变成 **In production（正式版）**。「返回测试版」是切回的按钮。
4. 正式网站能登录和 Google OAuth 已发布是两个检查。前者可以在测试阶段用现有账号跑通，后者看 Audience 的正式版状态。发布本身也与品牌或权限验证状态分开核对。Google 页显示 Supabase 项目域名时，确认它与实际配置的 OAuth 回调一致。
5. 发布后用无痕窗口从官网重新走一遍授权，确认回到网站且「我的账户」显示正确登录邮箱。无痕用于清空既有会话。同一 Google 账号足以做这项检查，首位从未加入测试名单的试用者可用于验证新客户体验。


### 测试版和正式版的实际区别

- 用户类型和发布状态是两个设置。面向公开网站客户时选择「外部 + 正式版」。内部类型面向同一个 Google Workspace 组织中的用户。
- 外部应用在测试版时适合联调。取决于请求的 OAuth 权限，Google 可能只允许测试名单中的账号授权。正式版用于对外开放，通常无需逐人加入测试名单；仍应核对敏感或受限权限的验证要求。
- Google 对只请求基础登录资料（例如 openid、email 和 profile）的应用有测试限制例外。用自己的 Gmail 登录成功，只能说明该账号的登录流程跑通。即使使用无痕窗口，确认发布状态也要看 Audience 页面是否显示「正式版」。

[Google OAuth 发布状态与测试用户](https://support.google.com/cloud/answer/10311615)


## 5. 验证和排错

- 先查提供商状态。Supabase Auth 的 `/auth/v1/settings` 可用项目的公开 key 读取 `external.google`。正式登录页应返回 200，显示 Google 按钮和原有邮箱入口。OAuth authorize 请求跳到 accounts.google.com 只证明入口通。
- 用真实 Google 测试账号在浏览器走完点击、授权、回跳和刷新。验证登录能回到触发入口，账户页识别当前账户，邮箱密码、密码重置仍可用。涉及钱包或私人相册时，核对账号 UUID 与权限。不同邮箱通常是不同账号，不能用邮箱猜测归属或迁移点数。
- `redirect_uri_mismatch` 时对照 Google 中的 Supabase Callback URL。登录后落到首页时检查 Supabase allowlist、传入的 redirectTo 与网站对 next 的校验。能跳到 Google 但回调报错时核对客户端密钥、PKCE cookies、回调域名和 Auth 日志。按钮没显示时核对 Vercel 环境、开关、网站 origin 和部署。
- 浏览器可操作时先核对活跃项目，再完成普通配置。Google 登录、验证码或需用户同意的授权由用户接管。插件未暴露 Auth Provider 配置时使用已授权的仪表板。报告分别写清按钮、Google 跳转和真实登录回跳的验证结果。

[Supabase Google 登录](https://supabase.com/docs/guides/auth/social-login/auth-google) · [Supabase Redirect URLs](https://supabase.com/docs/guides/auth/redirect-urls) · [Google 登录按钮品牌指南](https://developers.google.com/identity/branding-guidelines)
