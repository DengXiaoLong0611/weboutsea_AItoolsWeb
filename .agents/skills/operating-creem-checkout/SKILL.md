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

## 点数回跳验收

- 当 purchase=generation-credits 时，钱包挂载即查询，随后在第 3 和第 10 秒尝试只读刷新。核对延迟到账、未到账和普通访问。回跳参数不能证明已付款，不能用它发点或自动重新创建订单。
- 人宠合照以当前相册额度为准。部分失败时核对已出图仍可查看、重试只处理失败任务、刷新后相册保留。

## 公开商品报价

- 展开首页价格或登录后购买时，GET /api/credit-offer 只展示同一环境、同一商品的有效固定价一次性商品。核实名称、价格、币种与结账页一致。接口无法确认时保留结账核对提示，禁止用旧版成片价格兜底。点数包售价与解锁一张原片需要的点数分开核对。

## 三档选片与售后重做（2026-12-14）

- CREEM_GENERATION_PRODUCT_ID 为单张，CREEM_FAVORITE_PRODUCT_ID 为三张，CREEM_KEEPSAKE_PRODUCT_ID 为六张。各环境单独配置，不在仓库记录实际商品 ID。商品用 USD 一次性固定价，Delivery 选择 AI 生成积分，发放数量与原片数量一致。关闭自动充值。手绘和合照共用钱包，手绘单次购买走单张档。
- GET /api/credit-offer 仅返回已验证的套餐键。每次创建 checkout 再次验证同一商品、环境、状态、价格、币种和生成钱包发放数。失配时暂停对应套餐，禁止回退至其他档位。仅使用服务端绑定客户的托管结账，禁止直接发商品页代替。调价需同步 src/lib/creem/offer.ts 与展示文案和测试。
- 顾客在「账户 → 最近付款」发起重做邮件。支持人员核验购买邮箱、付款记录、申请原因和已解锁原片，确认是本次新套餐的肖像订单。不得要求发来银行卡或原始人像。旧商品、退款、拒付及无法核验的申请先对账。
- 在受信工作站通过密钥管理注入上述三个 ID、CREEM_MODERATION_API_KEY 与 REDO_VERIFIED_EMAIL，进入 ai-tools-site，执行 node --experimental-strip-types scripts/portrait-redo.mjs 交易ID 序号。序号从 1 开始，单张/三张/六张上限为 1/2/3。默认仅核查最近百笔订单。核准后同命令加 --apply。每次只补回一个共用钱包名额，不收款。按订单与序号防重，发放结果不明时查 Creem 账本，不换序号重试。若 API 无权限须先对账，不承诺自动发放。重做使用重新上传的照片，沿用原有生成审核和解锁流程，生成失败重试不重复发放。退款前同时核对已补发的名额。
