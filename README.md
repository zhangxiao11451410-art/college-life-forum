# 大学生生活论坛

[中文说明](#中文说明) | [English](#english) | [更新日志](CHANGELOG.md) | [在线演示](https://c8v27j.gicp.fun)

一个**单文件、零构建、免服务器**的邀请码制校园论坛，基于花生壳 hbase 云数据库实现多人实时共享。适合社团、班级、小型社区快速搭建自己的内部讨论区。

> 本项目文档以中文为主。English version available [below](#english).
>
> A **single-file, zero-build, serverless** invite-code campus forum powered by Oray hbase cloud database. Real-time multi-user sharing, ideal for clubs, classes and small communities.

---

## 中文说明

### ✨ 功能特性

| 模块 | 说明 |
|---|---|
| 🔑 邀请码注册 | 注册必须填写邀请码，一码一号，激活后即失效；管理台可随机批量生成、作废、导出 |
| ✅ 账号激活 | 注册后自动激活；失败可手动输码激活；首位成员可免码成为创始管理员 |
| 📝 论坛核心 | 发帖 / 回复 / 点赞 / 置顶 / 搜索，多版块分区，云端实时共享 |
| 🗂️ 自定义分区 | 成员可自主创建分区（上限 16 个），管理员可删除违规分区 |
| 🖼️ 图片上传 | 发帖附图，浏览器端自动压缩（≤300KB），无需图床 |
| 💬 消息箱 | 左上角铃铛 + 未读角标，别人回复你的帖子时收到通知，点击直达原帖 |
| 📥 草稿箱 | 每人最多 5 篇私有草稿，可编辑 / 发布 / 删除 |
| 🔐 密码找回 / 修改 | 邮箱申请 + 管理员换发新账号；自助改密继承身份与帖子归属 |
| 🛡️ 管理员体系 | 管理员常驻登录、账号总览、紧急恢复令牌（防忘密码死锁） |
| ⚖️ 处罚与申诉 | 禁言（1 小时–7 天）/ 永久封禁，到期自动恢复；用户可申诉，管理员处理并回复 |
| 🗑️ 删帖权限 | 服务端强制：普通用户只能删自己的帖子，管理员可删全部 |
| ✏️ 昵称修改 | 每 30 天可修改一次昵称 |
| 📢 新人必读 | 注册时强制弹出社区守则与踩坑指南，站务公告置顶展示 |
| 🎲 邀请码生成器 | 附赠离线小工具，密码学随机数批量生成邀请码 |
| 📧 邮箱验证码（可选） | 配置 EmailJS 后启用：找回密码自助换发、改密新邮箱验证；未配置时自动走管理员人工通道 |
| ⚡ 性能优化 | 本地缓存（60s TTL）+ 请求节流 + 搜索防抖 + 消息轻轮询 + 每日自动清理过期数据 |
| 🖼️ 图床 + 预览 | 图片独立存储（帖子仅存引用），点击全屏灯箱放大 |
| 📜 管理操作日志 | 删帖 / 禁言 / 封禁 / 申诉等全部留痕，管理台查看 + 导出；附本地备份程序（自动清理 30 天前备份） |
| 🏷️ 昵称全局唯一 | 注册 / 改名先查重，重名拒绝 |

### 🏗️ 技术架构

- **前端**：单个 `index.html`（原生 HTML/CSS/JS，无任何框架与构建步骤）
- **后端**：[花生壳 hbase](https://hsk.oray.com/) 云数据库（声明式建表 + 行级权限 RLS + 邮箱密码认证）
- **托管**：花生壳文件托管（静态页面公网发布）
- **架构类型**：中心化（数据与托管均在花生壳云端）

### 🚀 快速部署

1. 安装 Node.js 18+ 与花生壳 CLI：
   ```bash
   npm install -g @aweray/hsk-cli
   hsk-cli auth login --format json   # 按提示登录花生壳账号
   ```
2. 将本仓库文件放入一个目录，修改 `hsk.hbase.json` 中的 `project.name` 为你自己的项目名。
3. 建库建表：
   ```bash
   hsk-cli hbase setup --yes --format json
   ```
   成功后会自动生成 `hbase-config.js`（含你的云端地址与 publishable key）。
4. 把生成的 `hbase-config.js` 内容同步到 `index.html` 顶部的 `__HSK_HBASE__` 配置块（替换占位符 `hsk_pub_YOUR_PUBLISHABLE_KEY` 与 `p_YOUR_PROJECT_ID`）。
5. **设置管理员 UID**：`hsk.hbase.json` 中多处 RLS 策略含占位 UUID `00000000-0000-0000-0000-000000000000`。先注册并激活你的第一个账号（自动成为创始管理员），从管理台或数据库查到你的 `user_id`，替换全部占位 UUID 后重新 `hsk-cli hbase setup --yes`。
6. 发布上线：
   ```bash
   hsk-cli file-hosting ./你的目录.zip --entry-file index.html --format json
   ```
7. （可选）启用邮箱验证码：在 [emailjs.com](https://www.emailjs.com/) 注册并创建 Service 与 Template（模板变量：`{{to_email}}`、`{{code}}`、`{{forum_name}}`、`{{expire_minutes}}`），把三项配置填入 `index.html` 顶部的 `__EMAILJS__`：
   ```js
   globalThis.__EMAILJS__ = {serviceId:'你的ServiceID', templateId:'你的TemplateID', publicKey:'你的PublicKey'};
   ```
   留空则自动走管理员人工找回通道。

### ⚠️ 平台限制（重要）

- 云数据库**无改密接口**：改密 / 找回通过「换发新账号 + 继承身份」实现，登录邮箱会变更；
- RLS 表达式仅支持 `auth.uid()` / `auth.role()` / 行内列 / AND / OR，**无跨表子查询**，管理员 UID 需写入策略；管理员账号换发后需同步更新策略中的 UID；
- 无唯一约束 / 聚合查询 / 文件存储：图片以 base64 存文本列（前端压缩限 300KB）；
- 单查询最多 1000 行。

### 📄 许可证

MIT License

---

## English

### ✨ Features

| Module | Description |
|---|---|
| 🔑 Invite-code registration | Registration requires an invite code; one code per account, invalidated on activation; admin console generates / revokes / exports codes in batches |
| ✅ Account activation | Auto-activation on signup; manual fallback; the first member becomes founding admin without a code |
| 📝 Forum core | Posts / replies / likes / pinning / search, multiple boards, real-time cloud sharing |
| 🗂️ Custom boards | Members can create boards (up to 16); admins can remove violating ones |
| 🖼️ Image upload | Attach images to posts, auto-compressed in browser (≤300KB), no image host needed |
| 💬 Message box | Bell icon with unread badge; notified when someone replies to your post; click to jump to the post |
| 📥 Draft box | Up to 5 private drafts per user; edit / publish / delete |
| 🔐 Password recovery / change | Email request + admin re-issues account; self-service change preserves identity and post ownership |
| 🛡️ Admin system | Persistent admin session, account overview, emergency recovery token (prevents lockout) |
| ⚖️ Sanctions & appeals | Mute (1 hour – 7 days) / permanent ban, auto-expiry; users can appeal, admins handle with replies |
| 🗑️ Delete permission | Server-enforced: users delete only their own posts; admins delete all |
| ✏️ Nickname change | Once every 30 days |
| 📢 Must-read notice | Community rules & pitfall guide forced on registration, pinned in announcements |
| 🎲 Invite-code generator | Bonus offline tool with cryptographic randomness |
| 📧 Email verification (optional) | Enable via EmailJS config: self-service password recovery & new-email verification on password change; falls back to admin-assisted flow when unconfigured |
| ⚡ Performance | Local cache (60s TTL) + request throttling + search debounce + lightweight message polling + daily auto-cleanup |
| 🖼️ Image host + preview | Images stored separately (posts keep references only); full-screen lightbox on click |
| 📜 Admin audit log | Delete / mute / ban / appeal actions all logged; admin viewer + CSV export; local backup tool with 30-day auto-purge |
| 🏷️ Unique nicknames | Duplicate check on register / rename |

### 🏗️ Architecture

- **Frontend**: a single `index.html` (vanilla HTML/CSS/JS, no framework, no build step)
- **Backend**: [Oray hbase](https://hsk.oray.com/) cloud database (declarative schema + row-level security + email/password auth)
- **Hosting**: Oray file hosting (static public deployment)
- **Architecture type**: centralized (data & hosting on Oray cloud)

### 🚀 Quick Start

1. Install Node.js 18+ and Oray CLI:
   ```bash
   npm install -g @aweray/hsk-cli
   hsk-cli auth login --format json   # follow the link to log in
   ```
2. Put repo files in a directory; set your own `project.name` in `hsk.hbase.json`.
3. Create the database & tables:
   ```bash
   hsk-cli hbase setup --yes --format json
   ```
   This generates `hbase-config.js` with your cloud URL and publishable key.
4. Copy the generated config into the `__HSK_HBASE__` block at the top of `index.html` (replace placeholders `hsk_pub_YOUR_PUBLISHABLE_KEY` and `p_YOUR_PROJECT_ID`).
5. **Set admin UID**: RLS policies in `hsk.hbase.json` contain the placeholder UUID `00000000-0000-0000-0000-000000000000`. Register and activate your first account (becomes founding admin), find your `user_id`, replace all placeholder UUIDs, then run `hsk-cli hbase setup --yes` again.
6. Deploy:
   ```bash
   hsk-cli file-hosting ./your-dir.zip --entry-file index.html --format json
   ```
7. (Optional) Enable email verification codes: register at [emailjs.com](https://www.emailjs.com/), create a Service and a Template (variables: `{{to_email}}`, `{{code}}`, `{{forum_name}}`, `{{expire_minutes}}`), then fill the `__EMAILJS__` block at the top of `index.html`:
   ```js
   globalThis.__EMAILJS__ = {serviceId:'YOUR_SERVICE_ID', templateId:'YOUR_TEMPLATE_ID', publicKey:'YOUR_PUBLIC_KEY'};
   ```
   Leave empty to fall back to the admin-assisted recovery flow.

### ⚠️ Platform Limitations (Important)

- **No password-change API**: password change/recovery works by "re-issuing a new account + inheriting identity"; the login email changes;
- RLS expressions only support `auth.uid()` / `auth.role()` / row columns / AND / OR — **no cross-table subqueries**; admin UID is embedded in policies and must be updated when the admin account is re-issued;
- No unique constraints / aggregates / file storage: images are stored as base64 text (client-side compressed to ≤300KB);
- Max 1000 rows per query.

### 📄 License

MIT License