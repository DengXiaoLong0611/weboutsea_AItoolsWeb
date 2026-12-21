# WEB 出海 · Pet With Me

[协作规范](AGENTS.md) · [开发计划](ROADMAP.md) · [营销策略](MARKETING.md) · [变更记录](CHANGELOG.md)

## 产品和目标

一人公司项目。当前主产品 [Pet With Me](https://pet-with-me.com/en) 帮助没有合照的人，用一张人物照和一张宠物照制作共同肖像。优先验证真实用户能否顺利看到预览、愿意付费并拿到满意的成片。仓库还保留手绘、聊天等工具，修改共享登录或额度逻辑时检查影响范围。

## 用户流程与收入

用户选照片与风格，生成带水印预览，再登录、选购套餐、解锁并下载高清图。界面说明每个相册最多 3 张免费预览，实际剩余额度以服务端为准。

截至 2026-12-21，代码基线为 `c66d605`。[套餐定义](ai-tools-site/src/lib/creem/offer.ts) 中 1、3、6 张分别对应 9.99、19.99、29.99 美元和 1、2、3 次协助重做。对外报价前核对生产 Creem 商品、币种、权益和结账页面。此处没有确认线上成交或利润。

## 从哪里找代码

| 职责 | 技术与入口 |
| --- | --- |
| 多语言页面 | Next.js App Router、React、TypeScript、Tailwind CSS，见 [应用目录](ai-tools-site/src/app) |
| 选图、风格、等待反馈和结果 | [肖像组件](ai-tools-site/src/components/pet-portrait.tsx)、[风格目录](ai-tools-site/src/lib/pet-portrait/catalog.ts) |
| 生成与相册 | [服务端接口](ai-tools-site/src/app/api/pet-portrait)，由服务端调用 AI 服务 |
| 账户、数据、私有图片 | Supabase Auth、Postgres、Storage，见 [连接层](ai-tools-site/src/lib/supabase) |
| 套餐与支付 | Creem，见 [支付模块](ai-tools-site/src/lib/creem) 和 [套餐界面](ai-tools-site/src/components/portrait-price.tsx) |
| 发布 | GitHub main 保存源码，Vercel 部署。用部署对应的提交号确认线上版本 |

## 恢复开发

在仓库根目录同步 main 后，使用与项目兼容的 Node.js，在应用目录执行以下命令。

```sh
cd ai-tools-site
npm ci
npm run dev
```

测试命令见 [package.json](ai-tools-site/package.json)。新电脑单独配置本地环境变量。Supabase 地址和发布密钥对应目标项目，站点地址对应当前运行环境。不要复制其他电脑的回环代理或临时令牌。生产配置、用户数据和密钥不写入仓库。
