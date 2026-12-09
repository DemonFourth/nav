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
npm run dev
```

默认开发地址：`http://localhost:3000`

## 构建与预览

```bash
npm run build
npm run preview
```

## 部署

```bash
npm run deploy
```

部署前需要在 Cloudflare Pages 中配置：

### 构建配置（Dashboard → Settings → Build）

| 项 | 值 |
|----|-----|
| Framework preset | None / Vite |
| Build command | `npm run build` |
| Build output directory | `dist` |
| `NODE_VERSION` | `20` 或更高（本仓库测试用 `node:sqlite`，跑测试需 Node ≥ 22.5） |

`wrangler.toml` 已被 gitignore，仓库内仅保留本地开发用；生产 D1 绑定、环境变量都在 Dashboard 中设置。

### D1 绑定

- 绑定变量名：`DB`

### 必需环境变量

- `ADMIN_USERNAME`
- `ADMIN_PASSWORD`
- `JWT_SECRET`

### 可选环境变量

- `OPENAI_API_KEY`
- `OPENAI_BASE_URL`
- `OPENAI_MODEL`

### 可选 R2 绑定

- 绑定变量名：`BACKUP_BUCKET`

## 数据库与脚本

```bash
npm run db:create
npm run db:init:local
npm run db:init:remote
npm run db:migrate:indexes
```

`schema.sql` 是**纯 DDL**（建表 + 索引，`IF NOT EXISTS` 可重复执行），不含任何个人数据；初始化后由 `db:init:*` 追加执行 `migrations/006_seed_public_mode.sql` 写入 `publicMode='true'`（幂等，不覆盖已有的 `false`）。

### 数据迁移 / 恢复

- **应用内 JSON 导入**：设置 → 数据 → 导入，导入会保留 `tags`、`notes`、`is_private`、`description` 与 `created_at`/`updated_at`（旧版本会丢这些字段）。
- **整库迁移**：推荐直接用 D1 导出，避免字段裁剪。

```bash
npx wrangler d1 export bookmark-db --remote --output=backup.sql
npx wrangler d1 execute bookmark-db --remote --file=backup.sql
```

- 旧的 `schema.sql` 曾是含个人数据与 AI 配置的全量快照，现已改为 DDL-only；用它初始化新库不会带入任何数据。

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
