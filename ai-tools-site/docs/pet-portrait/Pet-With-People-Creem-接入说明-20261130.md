# Pet With People：当前接入说明

技术栈为 Next.js、Supabase、Vercel、Creem。Creem 品牌拼写如此；当前支付代码不再调用 Stripe。

## 页面与服务

- `/en`、`/zh`：人宠融合主页，展示 24 种精选风格。
- `/{locale}/tools/pet-portrait/looks`：全部 115 种风格，90 种人宠、25 种宠物。
- 首次三张水印预览；购买成片沿用 1/2/3 张 US$13/20/23。
- 新一轮三张预览需要 1 轮额度，默认 US$5。预览额度与成片下载分开结算。
- 旧轮次及订单保留，可在工作室选择历史轮次。游客额度与账号额度均可使用。
- 手绘和相框可独立进入；已购成片通过私有下载接口导入，无公开原图链接。
- 相框支持 PNG、单页 PDF、最多 20 页数字相册。相册暂存在当前页面内，刷新即清空，不提供实体商品。

## Creem 配置

先使用测试模式；在 Creem 建立两个一次性、USD 产品（成片与预览轮次）。服务端通过 custom_price 指定套餐价格。

Vercel 仅服务端环境变量：

- `CREEM_MODE=test`（审核并联调完成后改为 live）
- `CREEM_API_KEY`
- `CREEM_PORTRAIT_PRODUCT_ID`
- `CREEM_PREVIEW_PRODUCT_ID`
- `CREEM_WEBHOOK_SECRET`

Webhook URL：`https://正式域名/api/pet-portrait/webhook`。订阅 `checkout.completed`、`refund.created`、`dispute.created`。验签使用 Creem 原始请求体和 creem-signature。成功跳转本身不能解锁下载；服务端重新核验订单产品、金额、币种和付款状态，数据库保证幂等。

Supabase 的既有 payment_intent 字段继续作为通用支付交易标识保存 Creem transaction ID，不代表仍接入 Stripe。历史文件中的 Stripe 说明属于旧版本。

还需配置 `.env.example` 中 Supabase service_role、签名 secret、百炼和 portrait 开关等既有服务配置；私密变量禁止使用 NEXT_PUBLIC_ 前缀。Cron 启用及部署套餐时限依照既有交接文档。

## 数据库与调试账号

已在项目 porkwrbitbjgeroyaosq 应用 drawing_credits、portrait_round_wallet、portrait_round_recovery。额度只允许服务端读写，开轮扣费及结算由事务函数处理。

管理员邮箱：382592406@qq.com。合照 9999 轮、手绘 9999 次。管理员标记在 Supabase app_metadata，浏览器不能自行授予。密码保存在本机 `/Users/dengxiaolong/.config/pet-with-people/管理员账号.txt`，不进入 Git。一次性开通函数已停用。

## 验证边界

自动测试包含支付伪造签名、未付款、金额错误、结算/退款和 PDF 对象偏移；完成生产构建与本地 HTTP 路由检查。数据库事务回滚检查通过（重复开轮、重复付款、重复退款）。没有触发付费 AI，也没有真实付款。浏览器自动化因本机连接故障未完成视觉验收。未推送或部署本次更改。

## 正式上线顺序

1. 在 Cloudflare Registrar 查询并购买域名（建议先查 petwithpeople.com；未确认可注册性）。入口 https://www.cloudflare.com/products/registrar/ 。
2. 在 Vercel 绑定域名，按照 Vercel 给出的 DNS 记录配置 Cloudflare；购买域名不会改变 Vercel 托管位置。
3. 设置 NEXT_PUBLIC_SITE_URL，Supabase Site URL 和允许的认证回调 URL。
4. 以正式站提交 Creem 审核，配置 live 产品、密钥和 webhook。
5. 测试模式完成付款、到账、下载、退款，再验证 live 小额闭环。
