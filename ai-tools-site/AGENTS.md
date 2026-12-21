# 项目长期开发要求

每次开发、修改或接入工具前，必须先阅读 [技术栈原理与开发指导](./技术栈原理与开发指导.md)，并遵循其中的长期要求。

其中，整个工具栈的所有 AI 生成等待流程（包括未来新增工具）都必须提供明确的动态等待反馈或进度指示器；有真实进度显示真实进度，无真实进度使用循环动画，避免用户误认为网页卡顿。

## 仓库 Skills

按任务读取 [Vercel 发布](../.agents/skills/deploying-pet-with-me/SKILL.md)、[Supabase 认证和肖像任务](../.agents/skills/maintaining-supabase-portraits/SKILL.md)、[Creem 支付与点数](../.agents/skills/operating-creem-checkout/SKILL.md)、[响应式体验与试用转化](../.agents/skills/designing-portrait-conversion/SKILL.md) 或 [SEO、埋点与性能复用指南](../.agents/skills/seo-analytics-performance/SKILL.md)。

统一从 [上线总入口](../.agents/skills/web-launch/SKILL.md) 选择流程；AI 内容审核、钱包扣点与复审证据见 [AI 审核与点数](../.agents/skills/creem-ai-generation/SKILL.md)。

`.agents/skills/` 是本项目技能的唯一维护源，本地与云端均以仓库版本为准。以后新增经验、代码或流程变化直接更新仓库对应 Skill 并随 Git 提交，不再单独维护或覆盖回本地导出包。合并历史资料时核对当前代码和线上配置，区分实际行为、历史经验与待实现方案。

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
