# 书签管理系统

基于 Vue 3 + Vite + Cloudflare Pages Functions + D1 构建的书签管理系统，支持默认管理模式与导航站模式两种界面。

## 功能特性

- 多级分类管理，支持嵌套分类与排序
- 书签增删改查，支持描述、图标、备注、标签等信息
- 默认管理模式：适合整理、编辑和批量维护书签
- 导航站模式：适合日常访问，支持顶部菜单、站内/站外搜索、固定壁纸、卡片动画
- 搜索功能：支持书签筛选与导航站搜索引擎切换
- 主题与外观设置：亮色/暗色、随机壁纸、自定义标题、页脚内容
- 图标源配置：支持多图标源回退、启用/禁用、顺序调整
- 批量操作：批量移动、编辑、删除
- 导入导出：支持 JSON / HTML
- AI 辅助：支持描述生成、分类推荐（需配置兼容 OpenAI 的 API）
- 浏览器扩展构建：支持 Chromium / Firefox

## 导航站模式说明

项目内置 `displayMode` 双模式切换：

- `default`：默认书签管理界面
- `nav-item`：导航站模式

导航站模式最近做了以下增强：

- 参考 [eooce/Nav-Item](https://github.com/eooce/Nav-Item) 的视觉风格进行了重新调整
- 支持固定壁纸地址配置
- 支持卡片切换动画开关
- 卡片、菜单栏、搜索框样式按导航站场景独立优化
- 上述导航站专属设置仅保存在本地，不同步到 D1

## 技术栈

- Vue 3
- Vite
- Cloudflare Pages Functions
- Cloudflare D1
- Cloudflare R2（可选，用于备份）
- Wrangler

## 项目结构

```text
src/
├── components/          # 通用组件与设置面板
│   └── settings/        # 设置页子模块
├── composables/         # 组合式逻辑（认证、书签、设置、主题等）
├── views/               # 页面级视图（含 NavItemView）
├── utils/               # 工具函数
├── assets/              # 全局样式
├── App.vue              # 应用入口视图
└── main.js              # 应用入口
```

## 本地开发

```bash
npm install
```

联调需要两个进程（前端 3000，Functions/D1 8787）：

```bash
# 终端 1：本地 Functions + D1（首次先 npm run build）
npm run build
npx wrangler d1 execute bookmark-db --local --file=schema.sql
npx wrangler d1 execute bookmark-db --local --file=migrations/006_seed_public_mode.sql
npx wrangler pages dev dist --port 8787

# 终端 2：前端（/api 代理到 127.0.0.1:8787）
npm run dev
```

本地账号等环境变量写在 `.dev.vars`（已 gitignore，模板见 `.env.example.txt`）。前端默认地址：`http://localhost:3000`。

## 构建与预览

```bash
npm run build
npm run preview
```

## 部署

推荐 **Git 连接 + Cloudflare 控制台**，全程不需要 `wrangler login`；CLI 路线见「方式二」。

### 方式一：控制台手动部署（推荐）

1. **创建 D1**：Dashboard → Storage & Databases → D1 → Create database，记下库名（示例 `bookmark-db`）。
2. **初始化表结构**：进入该库 → **Console**，粘贴仓库根目录 `schema.sql` 全文 → Execute。
   - `schema.sql` 是纯 DDL，表与索引均为 `IF NOT EXISTS`，重复执行无副作用。
   - 若提示 `No SQL statements detected`：多行被合并成一行后，开头的 `--` 注释会把后面所有语句都注释掉。去掉 `--` 注释再粘，或按「三张表 → 索引」分两段执行（语句之间保留分号即可）。
3. **写入公开模式**（可选）：在同一 Console 执行：

   ```sql
   INSERT OR IGNORE INTO settings (key, value) VALUES ('publicMode', 'true');
   ```

   不执行也能用，但缺省为私有模式，需要先登录、再在设置里打开「公开模式」。

4. **创建 Pages 项目**：Workers & Pages → Create → Pages → 连接 Git 仓库，在创建向导里一次填完：

   | 项 | 值 |
   |----|-----|
   | 项目名 | 自定义（决定 `xxx.pages.dev`） |
   | Production branch | `main` |
   | Framework preset | None / Vite |
   | Build command | `npm run build` |
   | Build output directory | `dist` |
   | 环境变量 | `NODE_VERSION=20`（20 或更高；本仓库测试用 `node:sqlite`，跑测试需 Node ≥ 22.5） |

   填完点 Save and Deploy。必须用 Git 集成，`functions/` 才会随构建部署；只拖拽上传静态文件不会带后端接口。

5. **绑定 D1**：项目 Settings → **Bindings** → Add → **D1 database**，Variable name 填 `DB`，数据库选第 1 步的库。

6. **配置管理员变量**：项目 Settings → **Variables and Secrets**，添加：
   - `ADMIN_USERNAME`：登录用户名
   - `ADMIN_PASSWORD`：登录密码（用 Secret 类型）
   - `JWT_SECRET`：token 签名密钥（用 Secret 类型），至少 32 位随机字符，建议 48～64 位
   - 可选：`OPENAI_API_KEY` 等 AI 配置、KV `RATE_LIMIT_STORAGE`、R2 `BACKUP_BUCKET`

   创建向导里的环境变量只用于构建（`NODE_VERSION`）；运行时密钥统一在 Settings 里加，避免向导不保存的问题。

7. **重新部署**：Deployments → 最新一条 → Retry deployment。新增绑定或变量后必须有一次新部署才生效。

8. **验证**：打开 `https://<项目名>.pages.dev`，用管理员账号登录，新增一条书签并刷新页面，确认仍在；需要公开访问时确认设置里的「公开模式」已打开。

9. **恢复数据**（可选）：登录 → 设置 → 数据 → 导入 JSON（会保留标签、备注、私密与时间字段）。

10. 可选：Settings → Custom domains 绑定域名。

### 方式二：Wrangler CLI（可选）

```bash
npx wrangler login
npx wrangler d1 create bookmark-db
npm run db:init:remote   # schema.sql + publicMode seed
npm run deploy           # 本地构建并直接上传；也可推送走 Git 构建
```

没有 `wrangler.toml` 也能按库名执行：`npx wrangler d1 execute <库名> --remote --file=schema.sql`（seed 同理）。

### 绑定与环境变量

| 位置 | 名称 | 必填 | 说明 |
|------|------|------|------|
| Bindings → D1 | `DB` | 是 | 主数据库 |
| Variables and Secrets | `ADMIN_USERNAME` | 是 | 登录用户名 |
| Variables and Secrets | `ADMIN_PASSWORD` | 是 | 登录密码（建议用 Secret） |
| Variables and Secrets | `JWT_SECRET` | 是 | token 签名密钥（建议用 Secret），至少 32 位随机字符，建议 48～64 位 |
| Variables and Secrets | `OPENAI_API_KEY` / `OPENAI_BASE_URL` / `OPENAI_MODEL` | 否 | AI 功能；也可登录后在设置页配置 |
| Bindings → KV | `RATE_LIMIT_STORAGE` | 否 | 登录失败限流：同用户名 1 分钟 5 次；不绑定则不启用 |
| Bindings → R2 | `BACKUP_BUCKET` | 否 | 备份功能 |

`wrangler.toml` 已被 gitignore，仓库内仅保留本地开发用；生产 D1 绑定、环境变量都在 Dashboard 中设置。

## 数据库脚本（CLI 等价命令）

本地开发必须用 CLI 管理本地 D1；远程初始化可选，控制台路线见上方「方式一」。

```bash
npm run db:create
npm run db:init:local
npm run db:init:remote
```

`schema.sql` 是**纯 DDL**（建表 + 索引，`IF NOT EXISTS` 可重复执行），不含任何个人数据；初始化后由 `db:init:*` 追加执行 `migrations/006_seed_public_mode.sql` 写入 `publicMode='true'`（幂等，不覆盖已有的 `false`）。

### 数据迁移 / 恢复

- **应用内 JSON 导入 / 导出**（设置 → 数据）：无需 CLI，导入会保留 `tags`、`notes`、`is_private`、`description` 与 `created_at`/`updated_at`（旧版本会丢这些字段）。
- **整库迁移**（需要连同 settings、自增序列一起搬）：用 D1 导出，避免字段裁剪。

```bash
npx wrangler d1 export bookmark-db --remote --output=backup.sql
npx wrangler d1 execute bookmark-db --remote --file=backup.sql
```

- 旧的 `schema.sql` 曾是含个人数据与 AI 配置的全量快照，现已改为 DDL-only；用它初始化新库不会带入任何数据。

### 从旧数据恢复后：补跑 position 归一化（007 / 008）

历史版本写 `position` 用的是 `(MAX(position) || -1) + 1`：当某个分类（书签）或父级（分类）下最大 position 恰好是 `0` 时，`0 || -1` 会被当成缺省，新条目继续写 `0`，于是同组大量并列、顺序没有查询层面的保证。该逻辑已在书签与分类的**创建、导入**路径修复（统一走 `functions/api/_positions.js` 的 `nextPositionAfter`），查询侧也统一加了 `id` 兜底。

但**恢复旧数据会把并列带回来**：旧版本导出的 JSON（分类 position 原样写入）、旧 D1 导出回灌。恢复后补跑一次归一化即可（两条都幂等，重复执行结果不变）：

```bash
npx wrangler d1 execute bookmark-db --remote --file=migrations/007_normalize_bookmark_positions.sql
npx wrangler d1 execute bookmark-db --remote --file=migrations/008_normalize_category_positions.sql
```

也可以在 D1 控制台直接粘贴两个迁移文件里的 `WITH ranked AS (...) UPDATE ...`。

- 只重写 `position` 一列，按 `(position, id)` 重排为 `0..n-1`，**保留已手工拖拽过的顺序**；不改 id、不改内容、不碰 `updated_at`。
- 注意 `db:init:local` / `db:init:remote` **不包含**这两个文件（全新环境没有历史数据，不需要）。

验证（两个查询都应返回 `0`）：

```sql
SELECT COUNT(*) FROM (SELECT category_id, position FROM bookmarks GROUP BY category_id, position HAVING COUNT(*)>1);
SELECT COUNT(*) FROM (SELECT COALESCE(parent_id, -1) AS p, position FROM categories GROUP BY p, position HAVING COUNT(*)>1);
```

> 匿名访问 `/api/bookmarks`、`/api/categories` 会过滤掉私密行，所以按公开接口看到的 position 可能有「空洞」——那是私密数据占位，不是迁移漏了；以数据库全表的上面两个查询为准。

## 浏览器扩展

```bash
npm run ext:build:chromium
npm run ext:build:firefox
```

## 当前外观设置的存储策略

### 同步到 D1 的设置

- `showSearch`
- `hideEmptyCategories`
- `customTitle`
- `footerContent`
- `activeSettingsTab`
- `publicMode`（显式写入；缺省行不存在时按代码缺省处理，2026-12 起缺省为私有）
- `randomWallpaper`
- `wallpaperApi`
- `avatarUrl`

> `publicMode` 只有拨动开关、调用 `POST /api/settings` 或执行 seed 才会写库；从未设置过时，2026-12 之前的版本按公开处理，之后按私有处理。`db:init:*` 已内置幂等 seed（`migrations/006_seed_public_mode.sql`），已有库可运行 `npm run db:seed:public:remote`（不会覆盖已有的 `false`）。

### 仅本地存储的设置

- `displayMode`
- `navWallpaper`
- `iconSources`
- `proxyUrl`

## 参考项目

导航站模式视觉风格参考：

- GitHub: [https://github.com/eooce/Nav-Item](https://github.com/eooce/Nav-Item)
- 示例站点: [https://eooce.ct8.pl/](https://eooce.ct8.pl/)

本项目并非该项目的直接移植，而是在现有书签管理系统基础上，参考其导航站布局与交互风格进行适配。

## 许可证

Apache License 2.0
