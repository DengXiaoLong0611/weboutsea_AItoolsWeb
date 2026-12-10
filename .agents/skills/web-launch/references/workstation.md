# 开发工作站

| 工具 | 开始方式 | 验证 |
| --- | --- | --- |
| Codex CLI | `npm install -g @openai/codex`，运行 `codex` 按登录提示操作 | `codex --version`、`codex login status` |
| GitHub CLI | 按官方安装渠道安装 gh，使用 `gh auth login` | `gh auth status` |
| Vercel CLI | 用 `npx vercel` 或全局安装 `vercel`，执行 `vercel login` | `vercel whoami`、查看链接项目 |
| Supabase CLI | 用 `npx supabase` 或采用官方支持的系统安装方式，`npx supabase login` 后按项目执行 `npx supabase link --project-ref <ref>` | 版本、项目链接与 migration list |
| Creem | 从官方 [SKILL.md](https://creem.io/SKILL.md) 或开发文档确认当前 CLI 的安装、认证和支持范围。缺 CLI 时可用官方 API、连接器或仪表板 | 查看店铺、Test / Live 和读取权限 |

## MCP 与插件

优先使用已连接的 GitHub、Vercel、Supabase、Creem 能力。Codex 桌面从插件目录安装可用连接器，按 OAuth 界面选账户及工作区。用项目列表、只读日志或商品查询确认正确账号。CLI 登录和 MCP 授权各自验证。

没有内置连接器时，从官方 MCP 文档取得服务 URL、授权方式和范围。Codex CLI 用 `codex mcp add --help` 查看本版本参数。支持 HTTP 时可用 `codex mcp add <name> --url <official-url>`，然后按提供方说明执行 OAuth（若支持，可用 `codex mcp login <name>`），最后 `codex mcp list` 核验。用可用工具列表确认操作受支持。以只读能力起步，按需求追加权限。浏览器登录、验证码和邮件确认可让用户接管。

## 每次开工的交接信息

提供仓库、项目根、正式域名、Vercel/Supabase 项目标识、支付模式、目标用户流程、授权范围和测试完成条件。保留一个结果清单，注明已验证的环境和证据位置。凭据输入安全提示、托管环境变量或密钥管理器。项目交接文件只放变量名及占位符。功能测试区分接口单测、网站沙盒联动、生产免费点数验证、真实支付验证。

[Codex CLI](https://developers.openai.com/codex/cli) · [Codex MCP](https://developers.openai.com/codex/mcp) · [Vercel CLI](https://vercel.com/docs/cli) · [Supabase CLI](https://supabase.com/docs/guides/cli)
