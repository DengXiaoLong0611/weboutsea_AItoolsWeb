---
name: social-publishing
description: Use when validating manual social publishing or setting up recurring marketing posts from a shared asset library across Instagram, Facebook, Pinterest, X, TikTok, and Xiaohongshu.
---

# 社媒发布验证与排程

从素材库读取可公开发布的图、视频、文案和落地页。给每个素材分配 ID，记录使用权、目标渠道和历史使用情况。用营销主题轮换素材，按平台检查画幅、时长、字幕、链接位置和适用的 AI 内容标记。

## 从手动发帖到自动排程

1. 从用户已经在手机发布的 Instagram 帖开始。取得帖子链接、截图或用户确认，检查账号类型、发布形式、从观众视角看到的图片或视频、以及网站入口。实测主页链接或 Story 链接贴纸，正文域名只在实际可点击时当作流量入口。
2. 逐平台重复一次手动发布，记录所用入口、素材限制、完成时间、操作步骤、链接和卡点。个人动态、公共主页和群组分别核查。记录是否需要本人同意、审核、开通权限或付费。准备内容和操作步骤可并行，发布按用户授权执行。
3. 选择官方排程、获准的服务商或自建官方 API。优先验证 Instagram 专业账号和 Facebook 公共主页，再测试 Pinterest；最终顺序按账号访问和商业价值调整。先用单条授权测试确认实际可见、媒体正确、可点击链接能到站，再试跑一周不同素材。
4. 用调度器按目标受众时区执行，Webhook 接收审核通过或新增素材的事件。持久化平台、账号、素材 ID、排程时刻、状态、平台帖子 ID 和链接。超时先查询提交状态，确认未发再有限重试。遇授权失效、发布结果无法判断或平台限制时暂停该渠道，保留其他队列和人工接续入口。

## 平台与工具的接入边界

- Instagram 核对专业账号、授权和图片或 Reel 支持。Facebook 针对公共主页检查对应权限，优先评估 Meta Business Suite。 [Instagram API](https://developers.facebook.com/docs/instagram-platform/instagram-api-with-instagram-login/content-publishing/) · [Pages API](https://developers.facebook.com/docs/pages-api/posts/)
- Pinterest 检查 API 访问和看板权限，测试 Pin 的站外链接。X 检查当前写权限、媒体上传和实际费用。 [Pinterest API](https://developers.pinterest.com/docs/api/v5/pins-create/) · [X API](https://docs.x.com/x-api/posts/create-post)
- TikTok 核对应用审核与内容发布规则。未审核客户端的 Direct Post 有私密限制。可用上传到 TikTok 后由创作者完成发布的流程，或检验已获批排程服务。小红书先检查官方创作入口和当前可用权限。缺少已核实的公开发布接入时，准备素材并交给本人确认。 [TikTok 官方文档](https://developers.tiktok.com/doc/content-posting-api-get-started) · [小红书创作服务平台](https://www.xiaohongshu.com/creator)
- [Postiz](https://github.com/gitroomhq/postiz-app) 适合做排程和授权发布端，[n8n](https://github.com/n8n-io/n8n) 适合读取素材库、触发队列和汇总结果。实际选型核对维护状况、部署成本、每个平台审核和授权要求。开源工具的支持列表只是接入线索。
- Chrome 用于授权、手动试发与排查。遵守各平台自动化条款和发布频率；遇到验证码或必须人工完成的步骤时交还用户。正式排程使用受支持的接口或官方工具。令牌存放在服务端密钥管理中。

日常推广排程、群组发帖和买量分别确认权限。启用公开排程前确认账号、素材范围、频率、时区与停止方式。付费推广另行确认预算与广告账号。每轮输出各平台当前阶段、已验证证据、失败原因和下一项待用户操作。

## 短视频配音与验收

- 先查看原片分镜、英文字幕和音轨。用户要求英文 AI 配音时，使用经过试听的神经语音模型。微软 Ava Neural 是 Pet With Me 重制时可用的一个选项。系统朗读仅适合作为临时样音，交付时明确说明所用模型与声音。
- 按画面写口播。15 秒 Reel 可用开场、产品价值、行动引导三段。对齐前后对比、品牌名和结尾画面，核对英文发音、语气、停顿及 CTA。若说「link in bio」，发布时确认主页已有可点击链接。
- 保留原片，另导出带配音的竖屏 MP4。用 ffprobe 检查尺寸、时长和音轨，用 FFmpeg 检查解码、音量及削波。再播放成片，听开头、转场和收尾是否自然。音轨可解码只能证明文件完整，口播质感与画面同步需要试听确认。试听条件不足时如实标明。

## 经验集中同步

同一项目约每二十轮对话回顾一次，集中提炼可复用步骤、本人介入点、验证标准和平台限制。用户明确要求同步时处理当前批次。修改仓库内对应 Skill 后，再更新本地技能副本并比较内容。Git 提交只包含此次技能维护相关文件。
