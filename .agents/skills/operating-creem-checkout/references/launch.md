# Creem 支付与店铺上线

## 商品与结账

1. 从 Creem 仪表板确认店铺和模式，按一次性商品或订阅创建对应商品。保存每个环境的商品 ID。Gen AI 商品额外走点数交付配置。
2. 后端用已认证用户找到或创建 Creem Customer，绑定稳定内部用户 ID 并校验归属。按环境隔离同一用户的 Creem Customer ID。带 `customer.id` 调用 Create Checkout，返回托管结账 URL。商品 ID、金额、成功回跳 URL 和权限由服务端决定。
3. 支付成功以经过验证的 webhook 或服务端查询为准。回跳只负责引导刷新。根据官方文档验证原始请求体签名，以事件 ID 幂等处理重试、乱序与重复。若 Creem 已交付 Customer Credits，应用 webhook 刷新状态或做对账。
4. 按商品验证测试购买、取消、回跳、账号归属和商品交付。公开商品链接可单独测结账，但应用联动要从登录后的购买按钮发起。测试卡只用于 Test Mode。
5. 正式商品开关和商家收款资格分开确认。`Live Payments Not Enabled` 来自商家尚未获准正式收款。若复审允许用免费点验证生成，按 AI 技能走免费点路线。

## 审核和客服

- 读取最新退回原因与清单。确认 Store Settings / Business Details 保存的是可匿名访问的 HTTPS 主域名。重新打开字段验证保存。若已提交的字段锁定，走 Creem 支持渠道。
- 首页页脚放可直达的隐私政策、服务条款和客服入口。根据目标语言提供对应版本。隐私说明覆盖真实采集用途、处理商、保留删除和联系方法。条款描述价格、点数、下载、订阅取消或退款、上传授权与使用限制。图像产品的 AI 使用规则按现行要求和真实功能拟定。
- 网站、Creem 联系方式和收据使用可达且一致的品牌支持地址。Cloudflare Email Routing 可转发至已有邮箱。先确认权威 DNS 及现有 MX，再按服务商步骤添加并验证收件目标，测试外部来信抵达。品牌地址发信需要另行配置，普通 Gmail 回复显示 Gmail 发件人。
- 有复审文本框时提供证据摘要。只有勾选项时，在各项得到验证后勾选提交。复审提交与复审获批分别记录。

[Creem 审核清单](https://docs.creem.io/merchant-of-record/account-reviews/account-reviews) · [测试模式](https://docs.creem.io/getting-started/test-mode) · [Cloudflare 邮件转发](https://developers.cloudflare.com/email-routing/get-started/enable-email-routing/)

## 买家看到的价格与权益

- 在主要购买或生成按钮附近交代币种、商品含多少额度、每次消耗、什么时候扣点，以及下载与重新生成是否收费。FAQ、结账、条款与后端同口径。价格先查当前商品配置，折算单次价格时核实交付点数和税费。
- 对比竞品时按同一交付物比较。免费水印预览、购买额外成片、重做已有订单属于不同权益。评估计费单位时把模型生成和免费重做的成本算进去。
- 发布重做、试用或退款承诺前，先验证对应接口、触发条件、额度与恢复路径。可公开已兑现的功能，待实现的方案留在内部。
