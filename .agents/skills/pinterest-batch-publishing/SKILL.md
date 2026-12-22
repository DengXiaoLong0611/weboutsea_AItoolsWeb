---
name: pinterest-batch-publishing
description: End-to-end playbook for batch-creating 1000x1500 vertical Pinterest Pin graphics, structuring GA4-ready UTM landing links, and using a built-in browser agent to batch-upload, disclose AI content, and schedule Pins via Pinterest's official scheduler. Use when setting up a Pinterest Business profile, designing Fresh Pins from repo assets, or batch-scheduling weekly Pinterest campaigns.
---

# Pinterest 批量制图、UTM 归因与内置浏览器定时发布指南

沉淀自 Pet With Me 第一周 Pinterest 实战，适用于出海 Web 工具与视觉类独立站。修改流程时同步维护本技能；严禁将账号密码、Cookie、个人邮箱或 API 密钥写入技能或 Git。

## 1. 商业号初始化与主页配置

1. **开通免费商业号**：通过 `https://business.pinterest.com/` 注册或切换为 Business Account，目标受众为欧美英语用户时将国家/地区设为 `United States`（美国），跳过广告投放与付款页。
2. **品牌名称与用户名**：
   - 显示名带核心英文搜索词（如 `Pet With Me | AI Pet Portraits`）。
   - 用户名优先抢注简短品牌词（如 `petwithme`）。
3. **头像制作**：从代表性成片裁剪 **800×800 正方形 JPG**（小圆框内清晰展示主体特写，避免纯文字小字模糊）。
4. **简介与网站栏**：
   - Bio 用 1–2 句英文写清核心价值与免费试用门槛。
   - **注意**：Pinterest 主页资料的 `Website` 栏会自动剥离 `?utm_...` 查询参数并保留根域名（属平台正常行为）；**带完整 UTM 的链接应填在每一条 Pin 图各自的 `Link` 栏中**。
5. **公开图板（Board）**：按核心搜索意图建公开图板（如 `Custom Pet & Owner Portraits`），确保“设为私密”未勾选。

## 2. UTM 链接构造与 GA4 归因规则

UTM 不是后台注册的短链，而是直接拼在落地页 URL 后的标准查询参数，访客点击后由站内 `captureUtmAttribution()`（`src/lib/analytics/events.ts`）首次写入 `sessionStorage` 并随所有 GA4 事件上报。

### 标准公式

```text
https://<domain>/<locale>/<landing-path>?utm_source=<渠道>&utm_medium=<媒介>&utm_campaign=<实验批次>&utm_content=<素材唯一编号>
```

| 参数 | 含义 | 本项目约定示例 |
|---|---|---|
| `utm_source` | 流量平台 | `pinterest`、`instagram`、`tiktok`、`facebook` |
| `utm_medium` | 媒介类型 | `social`（自然内容）、`paid_social`（付费投流） |
| `utm_campaign` | 活动/实验周次 | `week1`、`week2_memorial` |
| `utm_content` | 具体哪张图/哪个切口 | `pin_01_before_after`、`pin_02_parent_gift`、`pin_03_memorial` |

### 关键约束

- **一个卖点切口 = 一个对应落地页 + 一个唯一 `utm_content`**，7 天后在 GA4 按 `Session manual ad content (utm_content)` 直接对比哪张图带来最多免费预览与结账。
- **严禁在站内跳转链接中加 `utm_*`**（站内来源改用 `from=...`），避免覆盖首次外部归因。
- **严禁将邮箱、文件名、私有令牌写入 UTM**（`sanitizeAnalyticsParams` 会主动拦截）。

## 3. 批量制作 1000×1500（2:3）竖版 Pin 图

优先使用 **HTML + CSS + 本机 Headless Chrome 截图**（`scripts/render_pins.py`），比纯 Python 绘图库排版质感更高、字距与圆角阴影更稳定。

### 视觉与合规规范

- **尺寸**：固定 `1000×1500`（Pinterest 2:3 黄金占屏比），`--force-device-scale-factor=1`。
- **结构（3 秒看懂价值）**：
  1. 顶部 Eyebrow 胶囊标签（明确场景，如 `GIFT IDEA FOR PET LOVERS`、`PET MEMORIAL KEEPSAKE`）
  2. Georgia 衬线大标题 + 品牌色斜体副标题（避开换行孤词）
  3. 视觉主体：支持两种模板——`before_after`（两张独立原照 `+` 合成结果）或 `showcase`（杂志感竖版成片 + 底部说明胶囊）
  4. 3 个卖点小标签（如 `3 free previews`、`Printable HD`、`iPhone HEIC ready`）
  5. 底部深色 CTA 胶囊（含域名）+ 诚实标注 `AI-generated example · Results vary` / `AI-generated style example · Results vary`
- **视觉必检**：批量渲染后必须逐张用图片查看工具核对，确认无文字溢出、无孤词断行、无遮挡人物或宠物眼睛。

### 脚本用法

准备一份 JSON 清单（参考 `scripts/render_pins.py` 顶部格式说明），运行：

```bash
python3 .agents/skills/pinterest-batch-publishing/scripts/render_pins.py <pins.json> <output_dir>
```

## 4. 内置浏览器批量上传与官方定时发布流程

通过内置浏览器自动化把制作好的 Pin 图批量送入 Pinterest **官方自带定时发布器（`在较晚日期发布`）**，兼具“零风控”和“关电脑自动发”的优势。

### 标准执行步骤

1. **确认登录态**：用户在内置浏览器打开并登录 `https://www.pinterest.com/`（如遇登录、短信/邮箱验证、CAPTCHA 或付款页，立即暂停交还用户）。
2. **文件暂存（关键）**：将本批次要上传的图片复制为单层文件名放入浏览器沙盒上传目录（`<ArtifactDir>/browser_sandbox/uploads/<filename>`），调用文件选择器时传纯文件名；**整个批量操作期间保持在 `www.pinterest.com` 同域名内操作**，避免跨域导航触发上传目录自动清理。
3. **逐条填单（`https://www.pinterest.com/pin-creation-tool/`）**：
   - 上传 1000×1500 PNG
   - 填写英文 SEO **Title**（≤100 字符）与 **Description**（≤500 字符，含自然关键词、诚实 AI 声明与 4–6 个相关 `#hashtag`）
   - 填入对应的完整 **UTM Link**
   - 选择公开 **Board**
   - 在 **Tagged topics（已标记的主题）** 搜索并点选 2–3 个最相关类目（中文界面用中文词匹配，如 `宠物摄影`、`狗`、`猫`、`肖像摄影`、`礼物指南`）
   - 在 **More options（更多选项）** 勾选 **`标记为 AI 修改`**（`完全或部分由 AI 制作的内容`）
4. **发布策略与授权边界**：
   - **未经用户明确授权立即发布时**：仅等待 `更改已保存！` 留在草稿箱（`Pin 图草稿`），由用户复核后点发布。
   - **获授权排期定时发布时**：开启 **`在较晚日期发布`**，按目标市场黄金时段排期（面向北美时，设为 **北京时间次日 09:30 = 美东前晚 20:30 黄金档**），一天 1 张错峰排好后点击 **`定时发布`**。
5. **最终核验**：打开 `https://www.pinterest.com/<username>/scheduled-pins/` 刷新截图，确认全部排期 Pin 的缩略图、标题、图板与日期时间准确无误，再向用户交付清单。

## 5. 滚动测试与每周放量节奏（严禁一次盲做 300 张）

- **第 1 周（小样本对照组）**：每天 1 张、共发 5–7 张**完全不同情绪切口**的 Pin（如日常没合照、送爸妈礼物、宠物纪念、人狗、人猫），覆盖不同落地页与独立 `utm_content`。
- **第 7 天复盘**：联合查看 **Pinterest Analytics（展示/出站点击）+ GA4（按 `utm_content` 看 `generate_success`、`view_pricing`、`begin_checkout`、`purchase`）**。
- **第 2 周起（赢家批量复制）**：每周花 15–20 分钟，只针对数据跑赢的 1–2 个主题，用仓库现有不同场景/品种素材批量渲染 **7–14 张全新不重样的 Fresh Pins**（Pinterest 偏好新图配旧链接，切忌同一张图反复发），一次用官方定时排满未来 1–2 周（最多排未来 30 天，不堆砌 300 张同质图）。
