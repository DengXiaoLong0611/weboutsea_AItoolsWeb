---
name: creem-ai-generation
description: 在 AI 图像或视频商品中实现 Creem 正式审核、Customer Credits 和同一生成任务的扣点证据，处理发点、复审与重试。
---

# Creem AI 生成审核与点数

先读取最新 [技术集成指南](https://docs.creem.io/merchant-of-record/account-reviews/gen-ai-technical-integration-guide) 和 [Moderation 文档](https://docs.creem.io/features/moderation)。根据产品实际类型及 Creem 回复确认要求。

## 当前项目适配

先读 [钱包实现](../../../ai-tools-site/src/lib/creem/generation-credits.ts)、[手绘入口](../../../ai-tools-site/src/app/api/hand-drawn-photo/route.ts) 和 [肖像任务](../../../ai-tools-site/src/lib/pet-portrait/server.ts)。当前签名访客的免费预览使用 Supabase drawing credits RPC，登录付费生成使用 Creem 钱包；分别核对审核与记账，不能把下文钱包要求误套为所有访客必须登录。是否符合服务商现行审核要求须另行核验，代码存在不证明已经获批。

## 付费闭环

- 在对应环境创建并启用商品。Delivery 设置正数 AI generation credits，用户购买后由 Creem 发到该用户的 generation 钱包。App 可以展示余额与交易状态。用户资料、生成任务和相册仍可在 Supabase 管理。
- 每个生成入口都走共用服务端授权，包括图生图、上传驱动、重试及新增入口。先确认用户、钱包与余额，再按官方支持的输入格式筛查实际生成输入。把审核 ID 和任务引用关联。Audit log 记录任务引用、审核 ID、decision、mode，省略私密提示词和密钥。
- 仅在 `allow` 后用同一个 `moderation_id` 从钱包扣点，随后才提交生成。审核拦截、超时或未知响应停止生成。审核对图片和其他输入的覆盖按当前 API 能力及审核方要求核实。
- 扣点使用基于任务 ID 的稳定幂等键。持久化 debit ID 和任务状态。生成最终失败时按官方 reverse API 对原交易冲正，处理重复回调、进程中断和冲正失败的重试对账。下载已有结果若按产品规则免费，验证重复下载余额不变。
- `api.creem.io` 用正式 Key，`test-api.creem.io` 用测试 Key。生产配置避免误用测试 Key。单独命令行获得沙盒 allow 只证明 API 连通，网页生成应有独立证据。

## 复审用正式测试

1. 确认正式站和真实 Customer 绑定。按官方接口查询 generation 钱包。新钱包可用 `initial_balance`，已有钱包用 `POST /v1/customer-credits/accounts/{id}/credit`。按当前文档或 SDK 传字符串 amount、reference 与稳定 idempotency_key。只发给明确授权的账号和数量。
2. 从正式网站登录发起一次生成。审核邮件若明确接受免费额度，使用正式钱包内免费点即可。保留生成成功与余额差。生成会消耗服务商额度，按用户授权执行。
3. 在 Vercel Production 日志按 `/api/<生成入口>` 与请求 ID 找到 `mode: live`、`decision: allow`、`moderationId`。直接查询 `GET /v1/customer-credits/transactions?reference=<URL编码的任务引用>`。核对流水条目 `side: debit`、`amount` 与顶层 `moderation_id`。付款交易 API 查询的是订单。两条记录绑定到同一个任务后归档。
4. 对照站点上线与当前退回事项提交复审。证据使用时间、生产域名、任务引用、审核 ID、扣点流水 ID、扣减和用户可见结果。记录真实验证范围。

典型误诊：已有余额但页面读的是别的环境、重复买点后落到其他 Customer、已有任务直接打开下载却没有新审核、生产结账未开通。先核对任务和环境，再决定是否需要重新生成。

## 免费体验和重做

- 价值展示可以从样片、选风格和本地准备素材开始。正式免费生成若需要登录和正式钱包，提前说明。获准提供免费点时，可先小范围试一张，采用服务端幂等发放和必要的防滥用控制，继续执行正式审核与钱包扣点。审核使用的临时免费额度和公开首张免费活动分别验收。
- 商业上的「免费重做」属于同一订单或成片的权益。先明确次数、使用条件和失败是否占次数，再做服务端归属验证、幂等与并发保护。每次实际生成仍走要求的审核和扣点流程，重做资金或点数来源要可对账。生成失败冲正及重复下载分别测试。
- 测试图能解码、上传页返回 200、界面选择文件、真实上传生成成功，是不同层级的证据。复测使用有权限的样片，核对实际输入、出图、余额和生成流水。

重做采用人工审核后按已付款订单补回一个生成名额。详见 [套餐与核验](../operating-creem-checkout/SKILL.md)。不得在结账时预先叠加售后次数，不得因回跳或用户自行提交的订单号发放。生成与解锁仍走正式审核和扣点。
