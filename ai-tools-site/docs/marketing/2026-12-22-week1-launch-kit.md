# Pet With Me · 第一周实战发布包（2026-12-22）

本文档记录第一周冷启动已落地的平台设置、全部 5 条 Pinterest Pin 排期与独立 UTM 链接、短视频脚本与 7 天 GA4 复盘口径，供本地电脑、另一台设备及 Antigravity 云端无缝接力。

> 相关文档：[MARKETING.md](../../../MARKETING.md) · [ROADMAP.md](../../../ROADMAP.md) · [Pinterest 批量技能](../../../.agents/skills/pinterest-batch-publishing/SKILL.md) · [社媒发布技能](../../../.agents/skills/social-publishing/SKILL.md)

---

## 一、线上基线核验（2026-12-22 已实测）

- **GA4 生产埋点**：已生效（全站加载 `G-X61GFX8857`，首次外部 UTM 通过 `captureUtmAttribution()` 持久化至 `sessionStorage`）。
- **核心英语落地页（均返回 HTTP 200 + JSON-LD + 公共缓存）**：
  - 首页：`https://pet-with-me.com/en`
  - 送礼页：`https://pet-with-me.com/en/gift`
  - 宠物纪念页：`https://pet-with-me.com/en/memorial`
  - 人狗合照页：`https://pet-with-me.com/en/dog-portrait`
  - 人猫合照页：`https://pet-with-me.com/en/cat-portrait`
- **商业套餐**：`single`（$9.99 / 1 张）、`favorite`（$19.99 / 3 张）、`keepsake`（$29.99 / 6 张），每相册最多 3 张免费带水印预览。

---

## 二、统一主页 Bio 与外部链接规范

**通用英文 Bio（适用于 IG / TikTok / Pinterest / FB）**：

```text
Turn 2 separate photos of you & your pet into 1 portrait 🐾
Try up to 3 free previews ↓
```

**各平台主页链接**：
- **Pinterest**：`https://www.pinterest.com/petwithme/`（资料 Website 栏：`pet-with-me.com`，Pinterest 会自动剥离主页栏 query 参数，完整 UTM 挂在每条 Pin 的 Link 栏中）
- **Instagram Bio Link**：`https://pet-with-me.com/en?utm_source=instagram&utm_medium=social&utm_campaign=week1&utm_content=bio`
- **TikTok Bio Link**：`https://pet-with-me.com/en?utm_source=tiktok&utm_medium=social&utm_campaign=week1&utm_content=bio`
- **Facebook Page Website**：`https://pet-with-me.com/en?utm_source=facebook&utm_medium=social&utm_campaign=week1&utm_content=bio`

---

## 三、Pinterest 第一周 5 条实战矩阵（已上线 + 官方定时排期）

- **品牌账号**：`Pet With Me | AI Pet Portraits`（`@petwithme`，国家/地区：美国，商业号，已更换人宠合照头像）
- **公开图板**：`Custom Pet & Owner Portraits`
- **AI 透明标注**：全部 5 条均在画面底部标注 `AI-generated example · Results vary` 并在 Pinterest 勾选「标记为 AI 修改」。

| 编号 | 发布时间（北京时间 / 美东） | 状态 | 切口主题 | 标题（SEO Title） | 独立 UTM 落地页 |
|---|---|---|---|---|---|
| **Pin 1** | 2026-12-22 | 已发布 | 日常刚需：两张单照合一张 | `No Photo With Your Pet? Turn 2 Separate Photos Into 1 Portrait` | `https://pet-with-me.com/en?utm_source=pinterest&utm_medium=social&utm_campaign=week1&utm_content=pin_01_before_after` |
| **Pin 2** | 2026-12-22 | 已发布 | 送爸妈礼物 | `Thoughtful Gift for Pet-Loving Parents: Portrait From 2 Separate Photos` | `https://pet-with-me.com/en/gift?utm_source=pinterest&utm_medium=social&utm_campaign=week1&utm_content=pin_02_parent_gift` |
| **Pin 3** | 2026-12-23 09:30（美东前晚 20:30） | 已定时 | 宠物纪念 Keepsake | `Pet Memorial Portrait From Two Separate Photos — A Gentle Keepsake` | `https://pet-with-me.com/en/memorial?utm_source=pinterest&utm_medium=social&utm_campaign=week1&utm_content=pin_03_memorial` |
| **Pin 4** | 2026-12-24 09:30（美东前晚 20:30） | 已定时 | 人狗合照（边牧） | `Dog Won’t Sit Still for a Photo? Merge 2 Separate Photos Into 1 Portrait` | `https://pet-with-me.com/en/dog-portrait?utm_source=pinterest&utm_medium=social&utm_campaign=week1&utm_content=pin_04_dog_portrait` |
| **Pin 5** | 2026-12-25 09:30（美东前晚 20:30） | 已定时 | 人猫合照（奶牛猫） | `Cat & Owner Portrait From 2 Separate Photos — Zero Stress for Your Cat` | `https://pet-with-me.com/en/cat-portrait?utm_source=pinterest&utm_medium=social&utm_campaign=week1&utm_content=pin_05_cat_portrait` |

---

## 四、Instagram / TikTok 第一周短视频脚本（待发布）

### 视频 1（Day 1–2 · 日常痛点：手机里几百张宠物照却没一张合照）
- **画幅 / 时长**：1080×1920 竖屏，12–15 秒
- **0–3 秒（Hook）**：左右分屏展示两张普通单照（人物单照 + 金毛单照），屏幕大字：`500 photos of your dog. 0 good photos together.`
- **3–6 秒（动作）**：过渡提示 `2 separate photos → 1 portrait`
- **6–11 秒（Reveal）**：丝滑切入影棚合照成片（缓慢推进），再切海边夕阳合照成片，屏幕字幕：`Made from two separate photos · 115 looks`
- **11–15 秒（CTA）**：保留成片缩略图 + 字幕：`Try up to 3 free previews — link in bio (pet-with-me.com)` + 底部小字 `AI-generated example · Results vary`
- **配文草案**：
  > You have hundreds of photos of your pet, and almost none of the two of you together. Upload one photo of you and one of your pet to preview up to 3 AI portraits for free before unlocking HD downloads. Link in bio 🐾
  > (AI-generated example. Results vary.)
  > #petportrait #dogmom #catmom #petandowner #custompetportrait #petwithme

### 视频 2（Day 3–4 · 送爸妈礼物）
- **Hook**：`The sweetest gift for pet-loving parents (no photoshoot needed)` → 展示单照变夕阳合照 → 引导 `Link in bio → Gift page`

### 视频 3（Day 5–6 · 养猫痛点）
- **Hook**：`Cats never sit still for a portrait.` → 展示窗边人猫合照成片 → 引导 `Try 3 free previews — link in bio`

---

## 五、宠物小博主免费换返图私信模板（1 万–5 万粉）

```text
Hi [Name]! I love your posts with [Pet Name] 🐾

I built a small tool called Pet With Me (pet-with-me.com) that turns one separate photo of you and one photo of your pet into a natural studio or cozy portrait together.

I'd love to gift you 3 free watermark-free HD portraits of you and [Pet Name]—no strings attached, and no obligation to post unless you genuinely love how they turn out.

Would you like to try it? I can send over a quick note on how to claim them!
```

---

## 六、第 7 天 GA4 复盘口径（2026-12-29 执行）

1. 打开 GA4（`G-X61GFX8857`）→ **Reports → Acquisition → Traffic acquisition**，切换次维度 **`Session manual ad content`**（即 `utm_content`）。
2. 按每个 `utm_content` 记录：`page_view` → `upload_pet` → `generate_success` → `preview_view` → `view_pricing` → `begin_checkout` → 服务端核验成交单数。
3. **第 2 周动作**：砍掉 0 点击/低预览的切口，只挑前 2 名赢家主题，用 `.agents/skills/pinterest-batch-publishing/scripts/render_pins.py` 换仓库内不同品种与场景图，批量渲染 7–14 张全新 Fresh Pins 并用 Pinterest 官方定时排满下周。

---

## 七、云端 / 多机接力边界

- **适合交给云端 Agent（Antigravity Web / Remote Agents）**：读取本文件与 GA4 周报数据生成下周复盘、批量新增 SEO 落地页并提 PR、准备下周 `pins.json` 文案与排期表。
- **保留在本地浏览器或手机官方工具执行**：登录个人 TikTok / Instagram / Pinterest 账号执行上传、定时排期与私信，避免异地登录风控；发帖优先使用 Pinterest 官方定时发布与 Meta Business Suite 官方免费排期。
