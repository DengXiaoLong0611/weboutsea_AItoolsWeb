---
name: operating-creem-checkout
description: Use when configuring Creem checkout, generation credits, payment methods, webhooks, refunds, or investigating a paid order or wallet discrepancy.
---

# 接入 Creem 支付与生成点数

先判断订单是当前的生成点数包，还是旧版相册成片及预览轮次。当前点数包入口是 [generation-credits API](../../../ai-tools-site/src/app/api/generation-credits/route.ts)，它使用 [Creem 钱包服务](../../../ai-tools-site/src/lib/creem/generation-credits.ts)。旧肖像订单的签名回调在 [portrait webhook](../../../ai-tools-site/src/app/api/pet-portrait/webhook/route.ts)。

- 点数流程由服务端验证登录和产品配置，生成托管结账链接。用 Creem 钱包查询到账和余额。对旧版订单，按规则验证 webhook 签名、商品与订单归属并幂等记账。成功跳转只用于返回页面和刷新状态。
- 用对应环境的商品 ID 和密钥，分开管理测试和生产。启用 `CREEM_GENERATION_PRODUCT_ID` 会进入钱包点数模式；发布后立即专门回归匿名手绘资格，避免付费分支拦掉访客试用。
- 钱包扣点使用生成任务引用，保留交易记录。区分已确认失败与上游结果未知。逆向交易异常需对账，避免看到失败提示就继续扣点。
- 托管收银台的支付方式取决于支付服务商、产品和买家环境。仅展示已核实会出现的方式。考虑新增支付商时一并核对 MoR、税务、退款、结算与点数到账行为。

使用 [支付测试](../../../ai-tools-site/tests/creem-payments.test.mjs) 和 [手绘钱包测试](../../../ai-tools-site/tests/drawing-generation-credits.test.mjs) 核对业务边界。手动验证时分别查看结账前、返回后、余额刷新、重复通知与失败退点。

## 商店上线与复审

商品、收款资格、政策、客服邮箱、价格权益与复审流程见 [支付上线](references/launch.md)。将经认证的内部用户与当前环境的 Creem Customer 绑定，按服务端配置创建结账。`Live Payments Not Enabled` 属于商家收款资格问题，不能用成功回跳证明开通。品牌客服邮箱在外部测试信收到后再公开更新。

AI 商品交付、审核 ID、稳定任务引用、扣点、冲正和正式复审证据统一读 [AI 审核与点数](../creem-ai-generation/SKILL.md)，本技能不重复维护该流程。价格与免费承诺以当前商品和真实 API 行为为准。

## 结账前的支付方式说明

- `PaymentMethods` 组件集中维护肖像及账户购买入口的中、英、西、法说明；静态手绘入口同步中英文简要说明。
- 2026-12-11 核验的官方 [支付方式](https://docs.creem.io/merchant-of-record/finance/payment-methods) 只将银行卡写作 Cards，并列出 Apple Pay、Google Pay、Alipay、iDEAL、Alipay HK。展示随商品类型、买家地区、账单地址、价格及设备变化，平台清单不能当作当前商户全部开通证明。
- 未取得商户或支付方的明确证据前，不将 Visa、Mastercard、银联、CB 等卡组织标为已接受，也不因底层 SDK 支持而宣称商户支持。支付宝不等于直接受理银联；法国 CB 联名卡和西班牙 Bizum 应分别解释。
- Creem 托管字段与银行拒付提示由其控制；本站仅区分创建结账时的登录过期、安全校验、服务不可用与连接失败，不把开户/网络错误猜成卡被拒。已扣款未到账先对账，避免诱导重复支付。

## 两档一次性点数包（待发布配置）

- 在 Creem 创建两个买断商品：US$5 / 5 点、US$10 / 10 点；Delivery 都发到原有 generation 钱包。不强制顾客买大包。保留旧商品与用户余额，不复用旧 US$9 价格来标 US$10。
- 验证 Delivery 后再同时配置 `CREEM_GENERATION_PACK_5_ID` 和 `CREEM_GENERATION_PACK_10_ID`（旧 `CREEM_GENERATION_PRODUCT_ID` 仍用于旧配置识别）。仅两档均配置时开启新界面：原片 5 点，手绘 1 点。预览、排版和同一张原片重下不扣点。
- 结账前后用测试账号对照 5 和 10 点到账；返回同一相册，分别验证 1 张和 2 张解锁。选错、价格/币种错配、余额不足、返回重试和部分解锁都不能产生额外扣点。只有真实顾客的成功订单才计入转化，商家自购测试单单列。
