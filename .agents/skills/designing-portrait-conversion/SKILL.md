---
name: designing-portrait-conversion
description: Use when designing a responsive AI image form, optional prompt controls, guest trial flow, progress feedback, or the transition from a first result to sign-up and payment.
---

# 设计肖像体验与试用转化

用户首先要看懂输入怎样变成结果。展示两张参考照和一张成片，主流程保持上传、选风格、生成。把低频自定义放进默认收起的高级选项。补充要求用一项可留空的自然语言输入，例如「保留红色项圈」或「让我坐在宠物旁边」。默认沿用模板。用户明确覆盖的画面细节优先，保留参考对象的身份和审核规则。

- 桌面排版使用 CSS Grid，窄屏按内容宽度改变布局。在 [当前肖像样式](../../../ai-tools-site/src/components/pet-portrait.css) 中，首屏 900px 以下改为单列，540px 以下让原图并排、成片独占一行。图片按容器比例缩放。用 `sizes` 帮浏览器选图源，在手机宽度核对表单、文案和主要按钮。
- 产品原则是让匿名用户先获得有价值的结果，再解释为什么要登录和付费。现有真实入口是 [AI 手绘访客试用](../../../ai-tools-site/public/tools/hand-drawn-photo/app.js)，同一访客可用一次，再显示登录。人宠融合的钱包模式独立配置，上线文案以对应工具 API 返回的登录与额度状态为准。
- 资格检查时说明正在检查。实际提交生成后显示动态反馈、等待时间和恢复方式。资格不足时把下一步放在操作附近，不短暂显示误导性的「生成中」。明确展示免费条件、点数价格和失败退还行为。
- 匿名验收采用干净会话，核对首次资格、点击、结果可见、同一访客第二次的登录提示以及登录后可继续。评估转化时看首次出图、登录和结账完成，避免只追踪按钮点击。先检查用户卡在哪一步，再决定是否增加控件或提示。

参考 [肖像组件](../../../ai-tools-site/src/components/pet-portrait.tsx) 和 [生成等待规范](../../../ai-tools-site/技术栈原理与开发指导.md)。
