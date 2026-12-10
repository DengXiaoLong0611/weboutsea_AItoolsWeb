---
name: maintaining-supabase-portraits
description: Use when changing Supabase authentication, image storage, migrations, guest quotas, portrait job state, retention, or recovery in Pet With Me.
---

# 维护 Supabase 认证与肖像任务

从 [迁移目录](../../../ai-tools-site/supabase/migrations)、[Supabase 服务端认证](../../../ai-tools-site/src/lib/supabase/server.ts) 和 [肖像任务存储](../../../ai-tools-site/src/lib/pet-portrait/server.ts) 查当前实现。开发、预览和生产环境分开核对。新项目先建立 Auth、数据库和私有 Storage，再按迁移顺序应用表、RPC、权限和清理任务。

- 浏览器只使用项目 URL 和公开密钥。服务角色密钥保留在服务端。Auth 会话、签名访客 Cookie、恢复链接是不同权限凭证。保持私有存储与短期授权，核对照片删除和生成数据保留策略。
- 把额度预留、消费与结算放在持久化存储或供应商钱包。手绘和融合按各自签名访客 ID 复用 [drawing credits RPC](../../../ai-tools-site/supabase/migrations/202610300001_drawing_credits.sql)。融合 worker 在调用模型前原子预留，明确拒绝时返还。保留同一 Cookie 的额度连续性、全站匿名开销上限、并发保护和退款规则。
- 肖像任务持久化当次 prompt、模型和参数。请求重试要复用当次任务，校验归属和幂等性。上游明确拒绝可进入现有退还流程；超时或结果不明时先查状态及对账，避免重复生成和扣点。
- 部署涉及数据库时先核对目标数据库、迁移状态、RLS、RPC 授权及调度任务。保留旧任务数据兼容路径，确认试用成功后额度减少，重复请求只有一次消费，失效链接和跨访客请求被拒绝。

参考 [Supabase 登录配置](../../../docs/Supabase登录配置.md) 和 [肖像生命周期测试](../../../ai-tools-site/tests/pet-portrait-lifecycle.sql)。

## 登录配置与交付

Auth Site URL 使用正式域名，Redirect URLs 按实际本地、预览和生产回调分别配置。邮箱可变，外部关联使用已验证的用户 UUID，支付 Customer ID 按环境隔离。验证邮箱确认、密码重置、账户删除与图片保留的实际行为。

接入或排查 Google 登录时读 [Google OAuth 配置与验收](references/google-oauth.md)。Google 到 Supabase 与 Supabase 到网站是两段回调；按钮出现、授权跳转和真实账号回跳分别验收。部署和 DNS 配置读 [发布技能](../deploying-pet-with-me/SKILL.md)。
