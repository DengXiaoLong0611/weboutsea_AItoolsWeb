# Google 搜索结果的摘要和网站图标

## 网站提供素材，Google 抓取后决定展示

- **搜索摘要**：在希望被索引的首页输出独立的 HTML title 和 meta description，并在可见正文中写出同样的核心卖点。Google 会根据搜索词从正文自动生成摘要，也可能采用 meta description。没有固定的一行限制，显示长度随设备和结果而变。把品类、使用方式或真实卖点放在前面。每种语言各写自然文案，避免宣传未上线的免费试用。
- **左侧网站图标**：在首页 head 提供 link rel="icon"，让 Google 能访问声明的图标 URL。用品牌图形，优先选择清晰的正方形高对比图标。Google 支持至少 8×8 像素，建议大于 48×48。Next.js App Router 可用 src/app/favicon.ico 或 App Icons 文件约定，部署后查实际输出的 icon 链接。保持图标 URL 稳定。Google 按主机名识别图标，所以核对实际出现在搜索结果里的主机名和规范跳转。该图标与 Google OAuth 品牌徽标分别配置。

## 冲刺与上线验收

1. 在发布前检查首页 HTML 的标题、描述、canonical 和图标链接。Next.js 项目同时查看路由自己的 generateMetadata 与共享 layout，避免只改了被页面覆盖的默认文案。
2. 正式部署后用无登录请求打开根域名及实际返回的语言首页。记录跳转、最终状态、摘要与图标的实际 URL。直接访问图标，确认返回图片且 HTTP 200。检查 Googlebot 能抓首页、Googlebot-Image 能抓图标，排除登录墙和 robots.txt 阻挡。
3. 如果网页已经更新但 Google 仍显示旧摘要或默认地球，在 Search Console 对实际索引的规范首页做 URL 检查，用实时测试区分已上线版本和已索引版本。必要时请求重新编入索引，等待 Google 重新抓取。上线验证、重新抓取和搜索结果实际更新分别记录；摘要可能因查询改写，图标也由 Google 决定是否显示。

[Google 搜索摘要](https://developers.google.com/search/docs/appearance/snippet) · [Google 网站图标](https://developers.google.com/search/docs/appearance/favicon-in-search) · [请求重新抓取](https://developers.google.com/search/docs/crawling-indexing/ask-google-to-recrawl) · [Next.js App Icons](https://nextjs.org/docs/app/api-reference/file-conventions/metadata/app-icons)
