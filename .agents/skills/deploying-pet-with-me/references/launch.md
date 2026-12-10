# Vercel 与 Supabase

## 数据与权限

- 将用户身份放在 Supabase Auth。应用表关联内部用户 UUID。邮箱可变，用经验证的用户 ID 建立外部关联。测试和正式的支付客户 ID 分开存。
- 启用 RLS，围绕所有者定义读写策略。照片使用私有桶，按身份签发短期 URL。验证用户 A 无法访问用户 B 的文件和任务。公开示例可放在独立公开桶。
- 客户端只读取 Supabase URL、publishable key 等公开配置。服务角色密钥保留在服务端。数据库变更用迁移。先检查实际链接的数据库和迁移差异，再应用到授权环境。
- Auth 的 Site URL 用正式域名。Redirect URLs 加入需要的本地和预览回调。测试邮件验证与重置链接，核对 `localhost`、`127.0.0.1` 和端口与生成链接一致。记录账户删除、源图和成品归档的实际行为。

## 部署顺序

1. 从项目目录确认 GitHub 仓库、生产分支、Vercel Root Directory 和团队。单仓多应用尤其关注工作目录。
2. 使用 `vercel whoami` 检查 CLI 登录。需要时用 `vercel link --project <project>` 关联本地目录，再核对 `.vercel/project.json`。已有 Vercel 项目仍可能缺少本地关联。
3. 检查 Development、Preview、Production 的配置。使用当前 CLI 的 `vercel env add --help` 核对选项，支持时以 `vercel env add <NAME> --environment production --sensitive` 交互输入。密钥通过交互输入或托管平台的保密输入。日志及证据只记变量名。生产环境变量修改后重新部署。
4. 在 Vercel Domains 验证正式域名已连接。到权威 DNS 服务商填写 Vercel 给出的记录。检查主域名与 www 的 DNS、TLS、HTTP 和重定向。将有效的规范地址录入 Creem。用无痕或无登录 HTTP 请求检查，排除认证墙和失效域名。
5. 部署后验证页面、API、登录、RLS 与日志。Git push 后核对生产部署对应的 commit，预览部署成功单独记录。

## 排障顺序

- 本地按启动输出和监听进程确认端口。看到已有 Next.js 进程时，访问其地址。只有需要重启时才停止对应项目进程。
- PowerShell 另开终端，用 `Get-Content <实际日志路径> -Tail 30 -Wait` 追踪。Next 日志路径以启动输出为准。生产用 Vercel Runtime Logs，按时间、Production、路径或请求 ID 定位。
- CLI 超时依次检查目标域名连通、已知代理设置、CLI 登录、团队权限和项目关联。插件或浏览器可作为独立验证途径。
- 密钥泄露时创建替代 Key，更新所有使用它的部署环境，回归后撤销旧 Key。

[部署文档](https://vercel.com/docs/deployments) · [环境变量](https://vercel.com/docs/environment-variables) · [Supabase CLI](https://supabase.com/docs/guides/cli) · [Supabase RLS](https://supabase.com/docs/guides/database/postgres/row-level-security)

## 公开页面发布回归

- 推送前使用本地生产构建或预览部署，检查匿名首页、核心入口、FAQ、政策链接和展示素材。只纳入已验证的改动。正式发布后核对部署提交与环境，在自定义域名复测实际页面和跳转。店铺审核期间尤其留意首页、条款与公开产品页能否在无登录状态打开。
- 涉及邮箱转发时，用与转发目标不同的邮箱发信，检查收件箱和垃圾邮件。有需要时查看路由活动日志。收到测试信后再对外更新客服地址，保留备用地址时标注用途。

接入 Google 网页快捷登录时，读 [Google OAuth 配置与验收](../../maintaining-supabase-portraits/references/google-oauth.md)，核对两段回调、Google Provider、Vercel 开关和真实账号回跳。

数据权限与认证以 [Supabase 技能](../../maintaining-supabase-portraits/SKILL.md) 为维护入口；本页保留跨系统发布顺序。
