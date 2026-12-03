# 更新日志 · Changelog

[中文](#中文) | [English](#english)

## 中文

### v1.4.0（2026-12-03）
- **小游戏合集**：预置 4 款无广告网页小游戏（鱼了个鱼 / 羊了个羊无广告版、蓄力跳一跳、平台跳跃挑战、涂鸦跳跃），点击即玩
- **成员添加游戏**：成员可自主添加游戏网址到合集，全员可玩；本人或管理员可删除；游戏名自动审查
- **自定义游戏地址**：主游戏官网无法访问时可填镜像地址

### v1.3.1（2026-12-03）
- **修复**：回复删除权限收紧，服务端强制仅本人或管理员可删
- **修复**：新回复记录作者账号标识
- **优化**：帖子 / 回复列表显式字段查询，传输体积进一步减小

### v1.3.0（2026-12-03）
- **自动内容审查**：发帖 / 回复前本地敏感词拦截（违法违规 / 黄赌毒 / 暴恐 / 诈骗 / 辱骂），防变体绕过，违规留痕进管理日志
- **游戏中心**：接入 Auto-100B（1000亿分之一自动抽卡脚本，GitHub: dyjy0730/Auto-100B），一键打开游戏 + 脚本包下载 + 安装教程
- **抽卡战绩排行榜**：提交总抽数，全服排名，每人取最佳
- **删除自己的回复**：用户可删本人回复，管理员可删任意回复（服务端强制）
- **传输提速**：帖子列表显式字段查询，不再拉取内嵌图片大字段
- **定期清理增强**：过期处罚记录（90 天）、孤儿图片（7 天未引用）自动清理；账号页「清理缓存」按钮
- **站内更新日志**：完整版本历史直接发布在网站游戏中心
- **模块化**：新功能独立为 `forum-community.js`

### v1.2.0（2026-12-03）
- **图床**：图片独立存储于 `images` 表，帖子仅存 `image_id` 引用，减小帖子表体积；删帖自动清理图片
- **图片预览**：点击帖子图片全屏灯箱放大，Esc / 点击关闭
- **管理操作日志**：删帖、置顶、禁言、封禁、解除处罚、申诉处理、删分区、换发账号、注册、改昵称全部自动留痕；管理台「操作日志」卡片查看与导出 CSV
- **日志本地备份程序**（`备份管理日志.js`）：一键导出云端日志到本地「任务日志」文件夹，自动清理 30 天前旧备份
- **昵称全局唯一**：注册 / 改名先查重，重名拒绝；老成员登录自动补登记
- **模块化重构**：新功能独立为 `forum-enhance.js` 模块，主文件仅挂接，防止代码膨胀

### v1.1.0（2026-12-03）
- **性能优化**：本地缓存（60s TTL）、请求节流、搜索防抖、消息轻轮询、每日自动清理过期数据
- **邮箱验证码（可选）**：配置 EmailJS 后启用自助找回密码与改密新邮箱验证；未配置自动走管理员人工通道
- **消息箱**：左上角铃铛 + 未读角标，回复通知点击直达原帖
- **图片上传**：发帖附图，浏览器端自动压缩（≤300KB）
- **自定义分区**：成员自主创建分区（上限 16 个），管理员可删除违规分区

### v1.0.0（2026-12-02）
- 首个开源版本：邀请码注册 / 激活、论坛核心（发帖 / 回复 / 点赞 / 置顶 / 搜索）、草稿箱（限 5 篇）、密码找回 / 修改（换发新账号继承身份）、管理员体系（常驻登录 / 账号总览 / 紧急恢复令牌）、处罚与申诉（禁言 1h–7 天 / 永久封禁 / 到期自动恢复）、删帖权限服务端强制、昵称每月一改、新人必读公告、离线邀请码生成器

## English

### v1.4.0 (2026-12-03)
- **Mini-game collection**: 4 preset ad-free web games (Yu-Le-Ge-Yu / sheep-tile ad-free clone, charge-jump, platform jumper, doodle jump), click to play
- **Member-added games**: members can add game URLs to the collection for everyone; owner or admin can delete; game names auto-moderated
- **Custom game URL**: fill a mirror address when the main game site is unreachable

### v1.3.1 (2026-12-03)
- **Fix**: reply deletion restricted server-side to owner or admin
- **Fix**: new replies record author account id
- **Perf**: explicit column selection for post / reply lists

### v1.3.0 (2026-12-03)
- **Auto content moderation**: client-side banned-word filter on posts / replies (illegal / gambling / drugs / terror / scam / abuse), variant-resistant, violations logged
- **Game center**: Auto-100B integration (1-in-100-billion auto card-opening script, GitHub: dyjy0730/Auto-100B), one-click game launch + script download + install guide
- **Score leaderboard**: submit total draws, global ranking, best score per user
- **Delete own replies**: users delete their own replies, admins delete any (server-enforced)
- **Transfer speedup**: explicit column selection, no embedded image blobs in list queries
- **Enhanced cleanup**: expired sanctions (90d) & orphan images (7d) auto-purged; manual cache-clear button
- **In-site changelog**: full version history published in the game center
- **Modularization**: new features isolated in `forum-community.js`

### v1.2.0 (2026-12-03)
- **Image hosting**: images stored separately in `images` table; posts keep only an `image_id` reference; auto-cleanup on post deletion
- **Image preview**: full-screen lightbox on click, close via Esc / click
- **Admin audit log**: delete / pin / mute / ban / lift / appeal / board-delete / account-reissue / register / nickname-change all logged; admin console viewer + CSV export
- **Local log backup tool** (`备份管理日志.js`): one-command export of cloud logs to a local folder, auto-purge backups older than 30 days
- **Globally unique nicknames**: duplicate check on register / rename; existing members auto-registered on login
- **Modular refactor**: new features isolated in `forum-enhance.js`; main file only hooks in

### v1.1.0 (2026-12-03)
- **Performance**: local cache (60s TTL), request throttling, search debounce, lightweight message polling, daily auto-cleanup
- **Email verification (optional)**: self-service recovery & new-email verification via EmailJS; falls back to admin-assisted flow when unconfigured
- **Message box**: bell icon + unread badge, reply notifications jump to the post
- **Image upload**: attach images, auto-compressed in browser (≤300KB)
- **Custom boards**: members create boards (up to 16); admins remove violating ones

### v1.0.0 (2026-12-02)
- Initial open-source release: invite-code registration / activation, forum core (post / reply / like / pin / search), draft box (max 5), password recovery / change (re-issue account with identity inheritance), admin system (persistent session / account overview / emergency recovery token), sanctions & appeals (mute 1h–7d / permanent ban / auto-expiry), server-enforced delete permission, monthly nickname change, must-read notice, offline invite-code generator