# AGENTS.md - 书签管理器开发指南

## 开发流程（superpowers）

> **最高优先级**：所有开发活动必须遵守 superpowers 开发流程。用户明确指令 > 本文件 > 默认行为。

### 核心门控：未经同意禁止修改

- **修改项目文件前必须先获得用户明确同意**
- **讨论阶段**（用户提出想法、咨询、讨论方案时）：
  - 只允许**只读**项目文件（Read/Glob/Grep/codegraph/git log）
  - 禁止 edit/write 项目内任何文件
  - 允许向系统临时目录（Windows 通过 `%TEMP%` / `%TMP%` 环境变量查询实际路径）写入草稿/计划等辅助文件
- 仅当用户明确说"开始做/动手改/按此执行"或批准了计划后，才进入**实施模式**

### 强制 skill 调用链

回应前必须先判断是否有适用 skill，符合时必须调用：

| 场景 | 必须先调用 | 之后 |
|------|-----------|------|
| 任何会话开始 | `using-superpowers` | 判断后续 skill |
| 创建功能/组件/改行为 | `brainstorming` | 探索意图 → `writing-plans` → 计划获批后才实施 |
| 修 bug/异常 | `systematic-debugging` | 定位根因 → 修复 |
| 多文件/大型改动 | `writing-plans` / `executing-plans` | 按计划实施 |
| 声称完成前 | `verification-before-completion` | 先跑 build/test 再下结论 |
| 合并/PR 前 | `code-review-and-quality` | 多维度审查 |

### 完整流程（功能开发）

```
1. 讨论（brainstorming）：明确意图/需求/边界 —— 只读项目 + 可写临时目录
2. 计划（writing-plans）：拆解任务 —— 输出到临时目录，或经同意后写入 docs/
3. 【门控】计划经用户批准
4. 实施（executing-plans）：按计划小步修改
5. 验证（verification-before-completion）：运行 npm run build / 测试
6. 审查（code-review-and-quality）：合并前检查
```

### 配套规则

- 未经同意，不主动重构、格式整理、无关优化
- 讨论中发现可行方案时先**提出方案**，不直接动手
- 用户说"先讨论/看看怎么做"时，只讨论不改码

## 构建和开发命令

```bash
# 安装依赖
npm install

# 启动开发服务器（http://localhost:3000）
npm run dev

# 启动开发服务器并更换端口
npm run dev -- --port 3001

# 构建生产版本
npm run build

# 本地预览生产构建
npm run preview

# 启动本地 D1 后台服务端（需先执行 npm run build 生成 dist，http://localhost:8787）
npx wrangler pages dev dist --port 8787

# 部署到 Cloudflare Pages
npm run deploy
```

## 项目结构

```
src/
├── components/          # Vue 组件（对话框、卡片、侧边栏等）
│   └── settings/        # 设置面板子组件
├── composables/        # Vue 组合式函数（useAuth、useBookmarks 等）
├── views/              # 页面级组件（NavItemView）
├── utils/              # 辅助函数（categoryTree、helpers）
├── assets/             # CSS 样式（main.css，含 CSS 变量主题）
├── App.vue             # 根组件
└── main.js             # 入口文件
```

## 代码风格规范

### Vue 组件
- 使用 **Composition API** 和 `<script setup>` 语法
- 组件为 `.vue` 单文件组件
- 使用 `defineProps` 和 `defineEmits` 声明类型安全的 props 和 emits
- 推荐使用 scoped 样式（`<style scoped>`）

### 命名规范
- **组件**：PascalCase（`CategorySidebar.vue`、`BookmarkDialog.vue`）
- **Composables**：camelCase 并以 `use` 开头（`useAuth.js`、`useBookmarks.js`）
- **CSS 类名**：kebab-case（`.nav-bar-content`、`.bookmark-card`）
- **变量/函数**：camelCase（`fetchData`、`searchQuery`）
- **常量**：模块级使用 UPPER_SNAKE_CASE

### 导入顺序
- 使用 `@/` 别名导入 src 下的模块（如 `import { useBookmarks } from '@/composables/useBookmarks'`）
- Vue 内置模块：从 'vue' 导入
- 本地模块：使用路径别名
- 顺序：Vue 导入 → 外部库 → 内部别名 → 相对导入

### CSS 和主题
- 使用 `:root` 和 `html.dark` 中定义的 CSS 自定义属性（变量）
- 可用 token：`--primary`、`--bg`、`--text`、`--border`、`--radius`、`--transition` 等
- 主题感知组件通过 `html.dark` 选择器支持亮色和暗色模式
- 使用 `var(--variable)` 保持一致性
- 避免硬编码颜色值

### 错误处理
- API 函数返回 `{ success: boolean, error?: string, ... }` 对象
- 使用 try/catch 并提供适当的错误消息
- 通过调用 `logout()` 处理 401 未授权
- 使用 `useToast` 通过 toast 通知显示错误

### 类型安全
- 使用 JSDoc 标记复杂对象结构
- 尽量解构 props
- 使用 TypeScript 友好的 `ref()` 和 `computed()` 模式

### Composables 模式
- 为可复用逻辑创建 composables（auth、bookmarks、theme、toast 等）
- Composables 返回响应式状态和函数
- Composables 可以调用其他 composables（如 `useBookmarks` 调用 `useAuth` 和 `useToast`）

### API 模式
- 所有 API 调用通过 `/api/*` 端点（代理到 Cloudflare Workers）
- 通过 `useAuth` 的 `getAuthHeaders()` 添加认证头
- 使用 `apiRequest()` 包装器处理认证请求
- `fetchData()` 支持 `{ forceRefresh, background }` 选项控制缓存

### 公开 API 暴露面约定（2026-12）

匿名可读（`functions/_middleware.js` 的 `PUBLIC_READ_PATHS`）：`/api/bookmarks`、`/api/categories`、`/api/bootstrap`、`/api/settings`、`/api/ai/status`、`/api/icon-proxy`、`/api/ping`。

- `/api/settings` 匿名只返回外观白名单（`PUBLIC_SETTINGS_KEYS`），AI 配置与偏好仅登录可见；
- `/api/ai/status` 匿名只返回 `{ success, enabled }`；
- `/api/fetch-metadata` 要求登录；
- `/api/icon-proxy` 只允许公开书签中出现过的域名，拒绝字面私网地址与非 80/443 端口，响应上限 512KB，同时校验解析出的图标地址与每一跳重定向（拒绝私网/非 80·443）；
- 分类可见性：书签可见 = 自身非私密且所有祖先分类非私密（`functions/api/_visibility.js`）；
- `publicMode` 缺省为私有：数据库无该配置行时不公开。`db:init:local/remote` 会执行 `migrations/006_seed_public_mode.sql` 幂等写入 `publicMode='true'`；已有库可单独运行 `npm run db:seed:public:remote`（不会覆盖已有的 `false`）。
- 私密模式下，匿名 `?url=` 查重返回空，图标代理白名单返回空集（404）。

### 性能优化
- 使用 `computed()` 处理派生状态
- 搜索输入使用 `utils/helpers.js` 中的 `debounce()`
- Vite 配置了代码分割：`vue-vendor`、`cf-vendor`、`composables`、`components` 分块
- 合理使用 `v-if` / `v-show`（从 DOM 移除 vs 隐藏）
- 状态变更后需要 DOM 更新时使用 `nextTick()`

## 测试

纯逻辑测试用 Node 内置 test runner（`node --test`），不需要额外依赖：

```bash
npm run test:counts   # 分类计数（含后代）
npm run test:move     # 层级/自身/后代/深度
npm run test:parents  # 父级选择列表（新建 / 移动两种模式）
npm run test:tags     # 标签浏览
npm run test:links    # 死链检测
npm run test:cache    # 缓存元数据
npm run test:ext      # 浏览器扩展共享逻辑 + URL 变体
npm run test:meta     # 网页元数据抓取
npm run test:clicks   # 书签点击统计（分桶/汇总/走势/清空）
npm run test:history  # 书签打开历史（事件校验/裁剪/按天分组）
npm run test:import   # 导入字段保留（分类/书签全字段 + 真实 SQLite 集成）
npm run test:schema   # schema.sql 契约（无数据/无密钥/结构完整/可重复执行）
```

- 测试文件放在 `tests/*.test.js`，直接 import `src/utils/*` 的纯函数
- 组件交互（拖拽、弹窗）没有自动化测试，仍靠浏览器手动验证
- 若将来引入组件测试，再考虑 Vitest

## 常用模式

### 对话框/模态框模式
- 使用 `<Teleport to="body">` 避免 z-index 问题
- 用 `<Transition name="modal">` 包裹实现动画
- 向父组件 emit confirm/cancel 事件

### 状态管理
- 使用带 `ref()` 的 composables 管理本地状态
- 使用 `computed()` 处理派生状态
- 父组件通过 props 接收状态，通过 emit 发送事件

### 乐观更新 + 回滚机制

项目采用**乐观更新**模式，在 API 请求返回前先更新本地状态，提升响应速度。

#### 核心流程（以 `saveBookmark` 为例）

```
1. 保存原始状态快照（originalBookmark）
2. 立即更新本地 bookmarks.value（乐观更新）
3. 发送 PUT 请求 await updateBookmark()
4. 请求失败 → 回滚 + toast 提示错误
   请求成功 → closeDetailModal()
5. fetchData 在后台静默同步（不阻塞 UI）
```

#### Rollback 机制

mutation 操作（如 `saveBookmark`）在 `try/catch` 中捕获失败：

```javascript
// 失败时回滚到原始状态
bookmarks.value = bookmarks.value.map(b => {
  if (b.id === originalBookmark.id) return originalBookmark
  return b
})
errorToast(result.error || '保存失败，请重试')
```

#### 后台静默同步

`updateBookmark` 成功后调用 `fetchData({ forceRefresh: true })` **不 await**，让它在后台运行：

```javascript
if (result.success) {
  fetchData({ forceRefresh: true })  // 非阻塞，后台同步
  return { success: true }
}
```

这样用户感知到的响应是：弹窗秒关，数据最终一致性由后台 fetch 保证。

分类侧同样处理：`updateCategory`（改名/描述/移动）与 `reorderItems`（书签/菜单排序）在写成功后 `fetchData({ forceRefresh: true, silent: true })` 不 await；`addCategory` / `deleteCategory` 仍等待刷新（创建要拿到新 id、删除要等列表收敛）。

#### 已知风险

| 风险 | 处理方式 |
|------|----------|
| 服务器更新失败但本地已乐观更新 | catch 中回滚 + toast |
| 并发冲突（多 Tab 同时修改） | 无特殊处理，下次 fetchData 覆盖 |
| 网络异常 | 回滚 + toast 提示"保存失败，请重试" |

### 写操作的三段式 Toast（新增 / 编辑 / 删除）

nav 模式下新增、编辑、删除书签复用**同一条 toast 就地更新**，不再各弹一条结果提示：

| 阶段 | 文案 | 触发 |
|------|------|------|
| `saving` | 正在保存到云端… | 写请求发出前 |
| `syncing` | 已保存 · 正在同步列表… | 写请求成功、`fetchData` 前 |
| `done` | 已同步 | 两次 GET 完成，1.5s 后自动收起 |
| `sync-failed` | 已保存，但列表同步失败 | `fetchData` 失败，4s 警告 |

- `useBookmarks.addBookmark / deleteBookmark / updateBookmark` 接受 `{ onPhase }`；`fetchData` 返回成功与否，并支持 `silent` 抑制自身错误 toast。
- `ToastNotification` 提供 `loading()`（常驻、不自动消失）与 `update(id, patch)`；`useToast` 同步透出。
- 写请求失败时由调用方把同一条 toast 改为红色错误态，不新开第二条。
- 编辑保存**不做差异判断**：每次点击保存都 PUT D1 并走三段提示，避免「点了没反应」；分类变化时完成文案为「已同步 · 已移动到「X」」。
- 编辑的列表同步仍在后台进行，不阻塞弹窗关闭；同步结束后再推进 toast。
- 目前仅 nav 模式接入；设置页与默认模式仍用原有结果 toast。

### 响应式设计
- 使用 CSS 媒体查询设置断点（768px、1024px）
- 采用桌面端优先，移动端覆盖的方式
- 书签卡片网格：`repeat(auto-fill, minmax(200px, 1fr))`

## 代码检查

项目未配置 ESLint。提交前：
- 运行 `npm run build` 验证构建成功
- 检查开发环境控制台是否有错误

## Git 工作流程

**重要**：修改代码后要及时提交 git，但**不要主动 push 到远程仓库**。

- 完成功能或修复后尽早提交
- 提交信息应简洁描述变更内容
- 仅在用户明确要求时才推送到远程仓库

## 风格切换（displayMode）

### 两种风格模式

| 模式 | displayMode 值 | 说明 |
|------|---------------|------|
| 默认风格 | `'default'` | 标准书签管理界面，支持分类侧边栏、编辑模式等完整功能 |
| 导航站风格 | `'nav-item'` | 简洁的导航站界面，顶部导航菜单 + 搜索框 + 卡片网格 |

### 存储策略

**重要**：`displayMode` 仅保存在本地 `localStorage` 中，**不同步到 D1 数据库**，以确保各设备风格偏好独立。

```javascript
// useSettings.js
// 未设置过（新访客 / 清除 localStorage）时默认进入导航站风格
const displayMode = ref(localStorage.getItem('displayMode') || 'nav-item')

const toggleDisplayMode = () => {
  displayMode.value = displayMode.value === 'default' ? 'nav-item' : 'default'
  localStorage.setItem('displayMode', displayMode.value)
}
```

### 相关文件

| 文件 | 作用 |
|------|------|
| `src/composables/useSettings.js` | displayMode 状态定义、切换逻辑 |
| `src/App.vue` | 根组件，根据 displayMode 条件渲染不同视图 |
| `src/views/NavItemView.vue` | 导航站风格页面组件 |
| `src/components/NavBar.vue` | 导航站风格的顶部导航栏（含风格切换、登录/头像按钮） |
| `src/components/NavSearch.vue` | 导航站风格的搜索组件 |
| `src/components/NavCardGrid.vue` | 导航站风格的书签卡片网格 |
| `src/components/settings/AppearanceSettings.vue` | 设置页面中的风格切换开关 |

### 导航站布局

导航站模式采用三段式布局：
```
[ 左侧10%空白 ] [ 中间80%菜单/内容 ] [ 右侧10%按钮区 ]
```

- **左侧10%**：空白区域（`.nav-left-space`）
- **中间80%**：菜单栏（`.nav-bar-container`）和书签卡片网格（居中）
- **右侧10%**：功能按钮区（`.nav-right-area`），左对齐，包含：
  - 风格切换按钮（始终可见）
  - 登录按钮（未登录）或头像菜单（已登录）

### CSS 布局结构

```css
.nav-bar {
  display: flex;
}
.nav-left-space { flex: 0 0 10%; }
.nav-bar-container { flex: 0 0 80%; }
.nav-right-area { flex: 0 0 10%; }
```

### 切换入口

1. **默认风格**：
   - 右上角风格切换按钮（登录/头像按钮左侧）
   - 设置 → 外观 → 风格开关
2. **导航站风格**：
   - 顶部导航栏右侧按钮（始终可见）
   - 设置 → 外观 → 风格开关

### 注意事项

- `loadSettingsFromDB()` **不会**从 D1 加载 displayMode，避免登录后覆盖本地偏好
- 风格设置为纯本地行为，不会同步到其他设备
- 未设置过 displayMode 的访客默认进入导航站风格（`'nav-item'`），已设置过的设备保持原选择
- 导航站模式下切换菜单/子菜单、提交站内搜索、标签筛选（点标签 / 移除标签 / 清除筛选 / 清空搜索）都会立即回到页面顶部，不沿用上一次的滚动位置（`resetScrollToTop`，`behavior: 'instant'`）
- 导航站风格下右侧按钮区独立于80%菜单区域，始终可见
- 导航站模式支持完整的登录/登出功能和设置页面访问

## 导航站连接状态胶囊（左上角）

`src/components/ConnectionStatus.vue` 在 nav 顶栏左侧显示 `/api/ping` 延迟，点击展开详情面板。

- 胶囊状态类必须带 `is-` 前缀：`is-fast` / `is-mid` / `is-slow` / `is-fail` / `is-offline` / `is-loading` / `is-idle`。
- **原因**：`main.css` 里有全局 `.loading { display:flex; flex-direction:column; ... }`。胶囊直接挂 `loading` 会被改成竖排 flex：圆点跑到文字上方、文字被压到胶囊底部，看起来就是「连接中…」换行。`idle` / `fast` 这类通用词都有同样风险，所以统一加前缀。
- 胶囊本身没有 `max-width`，且 `white-space: nowrap`，文字不会折行；窄窗口（769~960px）下它会伸进菜单区，但不会换行。

## 导航站搜索结果展示

站内搜索（Google/Baidu/Bing/GitHub 除外）的结果**不再以弹窗显示**，而是在 `content-section` 卡片区域直接展示。

### 触发搜索结果的方式

| 触发方式 | 组件/位置 | 行为 |
|----------|-----------|------|
| 搜索框输入 + 回车 | `NavSearch.vue` → `searchInSite()` | 在 content-section 显示匹配书签 |
| 点击卡片上的标签 | `NavCardGrid.vue` → `@tag-click` → `handleTagClick` | 进入**标签筛选视图**（见下方「导航站标签浏览」，不再写入搜索框） |
| 点击标签行 / 全部标签弹窗 | `NavItemView.vue` → `handleTagClick` | 同上 |
| 点击搜索框的 X 清除按钮 | `NavSearch.vue` → `clearSearch()` | 清除搜索结果显示，恢复分类浏览 |

### 释放搜索结果的时机

当以下任一事件发生时，搜索结果被清除，恢复分类浏览模式：

1. **点击顶部菜单分类** → `handleSelectMenu` → `clearSearchResults()`
2. **点击子菜单** → `handleSelectSubMenu` → `clearSearchResults()`
3. **点击搜索框 X 按钮** → `emit('clear-results')` → `clearSearchResults()`

### 核心实现

#### NavSearch.vue — 事件驱动

```javascript
// 搜索组件不再管理弹窗状态，改为 emit 事件
const emit = defineEmits(['search-results', 'clear-results'])

const searchInSite = () => {
  // ... 执行搜索 ...
  searchResults.value = results
  emit('search-results', results)  // 发送给父组件
}

const clearSearch = () => {
  searchQuery.value = ''
  emit('clear-results')  // 通知父组件清除搜索结果
}

// 父组件点标签时需要清空搜索框文本（clearSearch 不会触发标签筛选）
defineExpose({ clearSearch })
```

#### NavItemView.vue — 状态驱动

```javascript
// 搜索结果状态
const searchResults = ref(null)

// 搜索结果优先于分类书签
const currentBookmarks = computed(() => {
  if (searchResults.value) {
    return searchResults.value  // 有搜索结果时直接返回
  }
  // 否则按分类 + 标签筛选返回书签
  // ...
})

const clearSearchResults = () => {
  searchResults.value = null
  animationKey.value++
}

// 父组件监听 NavSearch 的事件
// @search-results="handleSearchResults"  →  设置 searchResults
// @clear-results="clearSearchResults"   →  清除搜索结果
```

### 相关文件

| 文件 | 作用 |
|------|------|
| `src/components/NavSearch.vue` | 搜索组件，emit `search-results` 和 `clear-results`，暴露 `clearSearch()` |
| `src/views/NavItemView.vue` | 管理 `searchResults` / `activeTags` 状态，`currentBookmarks` 根据搜索/标签/分类返回不同数据 |
| `src/components/NavCardGrid.vue` | 书签卡片网格，接收 `currentBookmarks` 并展示；`groups` prop 非 null 时按分类分组 |

### 后续开发提示

- 如果需要区分"搜索结果显示"和"分类浏览"的视觉样式，可以在 `NavCardGrid` 中通过 `searchResults.value !== null` 判断
- 搜索结果的排序默认跟随书签的 `position` 字段，如需自定义排序可修改 `currentBookmarks` 中的逻辑
- 标签筛选不再经过搜索框：`handleTagClick` 调用 `navSearchRef.value?.clearSearch()` 只清空输入，再用 `activeTags` 驱动结果视图
- **顺序约束**：`clearSearch()` 会同步 emit `clear-results` → `clearSearchResults()` 清空 `activeTags`，所以 `handleTagClick` 必须**先算出 next 再清搜索框**，否则多标签累加会被抹掉

## 导航站标签浏览

nav 模式支持按标签浏览书签，访客与登录用户均可用。标签行固定在搜索框下方（`category-tabs` 位置），不改变 nav 结构。标签筛选支持**多标签同时满足（AND）**。**搜索结果展示时整行隐藏**（`!searchResults`），清空搜索后恢复——搜索态下同屏出现标签行会让「点标签」静默丢弃搜索结果。

### 界面结构

| 位置 | 内容 |
|------|------|
| 标签行 | 全站最热 10 个标签（按数量降序）+ 末尾虚线胶囊「全部标签 N ›」；可多个同时实心 |
| 吸顶容器 | `.tag-filter-sticky` 包住标签行 + 上下文栏，**仅 `activeTags` 非空时**吸顶 |
| 全部标签弹窗 | 居中弹窗（复用 `BaseDialog`），搜索 + 数量/名称排序 + 每个标签计数；点标签**切换选中且不关闭**，可连续选多个 |
| 上下文栏 | 每个选中标签一个可 × 胶囊（带全站数量）+ 命中数 + 涉及分类数 + 「清除筛选」 |
| 标签结果卡片 | 按**菜单顺序**分组，组头为 `父路径 / 分类名 + 数量`；组内按 `position`，未分类最后 |

### 多标签 AND

- 语义：书签的标签集合必须**包含全部选中标签**（不是任一）。
- 交互：点标签**累加**，再点同一标签**取消**（大小写忽略）。
- 三个入口行为一致：标签行 / 全部标签弹窗 / 卡片上的标签。
- 标签上的数字徽标保持**全站数量**，不随筛选联动。
- 表头分两段：数量摘要（`已选 N 个 · 当前命中 M 个书签`，未选时 `共 T 个标签 · 覆盖 B 个书签`，T/B 为全站统计）紧贴标题右侧走 `#header-meta`；「点标签累加筛选，再点取消」只在已选标签时出现，走 `#header-extra` 贴右侧关闭按钮，`≤900px` 自动隐藏。
- 弹窗**无底部 footer**（原「完成」按钮已移除，关闭走右上角 × / 遮罩 / Esc）；底部留白由 `body-padding` 底边 1.5rem 保证，列表滚到底不贴边。
- 空态：单标签为 `没有带“A”标签的书签`；多标签为 `没有同时带「A、B」标签的书签`。

### 吸顶规则

- `.tag-filter-sticky.is-pinned`：`position: sticky; top: var(--nav-bar-height, 56px); z-index: 60`。
- 背景 `var(--nav-glass)` + `backdrop-filter: blur(20px) saturate(1.4)`，与 `NavBar` 一致；底部加 `1px` 边框和轻微阴影。
- `z-index: 60` 必须低于 `NavBar`（100）与下拉（200/300）。
- `≤640px` 吸顶时标签行改为 `flex-wrap: nowrap` + 横向滚动、左对齐，避免堆成多行压住卡片。
- 普通浏览（无标签筛选）**不吸顶**，不占常驻空间。

### 关键规则

- 标签匹配、统计、排序全部**忽略大小写**；展示用首次出现的写法（上下文栏也用规范写法）。
- 同一书签内重复标签（含大小写差异）只计一次。
- 标签视图期间顶部菜单不高亮任何分类，但保留 `activeMenu` / `activeSubMenu`；清除筛选后恢复。
- 标签视图**禁用卡片拖拽**（`canReorder` 为 false，且 `NavCardGrid` 分组态有额外守卫）；`POST /api/reorder` 会把传入 id 的 `position` 全量重写。
- 状态互斥：标签 / 搜索 / 分类三者任意切换都会清掉另外两个；`handleTagClick` **先算 next 再 `clearSearch()`**（`clear-results` 会清空 `activeTags`）。
- 标签行在搜索态隐藏；但搜索结果**卡片上的标签仍可点击**，点击会退出搜索并进入标签筛选（与标签行规则相同，属保留行为）。
- 标签失效：`pruneMissingTags` 只移除数据刷新后消失的标签，其余选择保留。
- 组头是原生 `<button>`，可键盘回车跳转；未分类组头 `disabled`。

### 相关文件

| 文件 | 作用 |
|------|------|
| `src/utils/tagBrowse.js` | 纯函数：`parseTags` / `buildTagStats` / `countBookmarksWithTags` / `normalizeTagList` / `toggleTagSelection` / `matchesAllTags` / `pruneMissingTags` / `buildTagGroups`（AND）/ `filterAndSortTags` |
| `src/components/TagOverviewDialog.vue` | 多选弹窗：emit `toggle`，不自动关闭；已选/命中摘要走 `#header-extra` 表头右侧，无底部 footer |
| `src/components/NavCardGrid.vue` | `groups` / `emptyText` / `group-click`；分组态禁用拖拽 |
| `src/views/NavItemView.vue` | 标签行、吸顶容器、`activeTags` / `tagGroups` / `tagMatchCount`、组头跳分类、菜单高亮开关 |
| `tests/tag-browse.test.js` | 15 个 Node 单测，`npm run test:tags` |

## 导航站卡片拖拽排序

nav 模式下支持在**当前分类内**拖拽卡片调整顺序，复用后端 `POST /api/reorder`（`useBookmarks.reorderItems('bookmarks', items)`）。

### 触发条件（canReorder）

`NavItemView.vue` 的 `canReorder`：**已登录 + 浏览某分类 + 非搜索结果 + 非标签筛选** 时才允许排序。不满足则把手不渲染、不可拖。

### 交互

| 阶段 | 行为 |
|------|------|
| hover 卡片 | 右上角出现**拖拽把手**（`NavCard` 内 `draggable` 元素），点卡片本体仍打开 URL |
| 拖动到目标卡 | 以该卡**水平中线**分界：左半显示蓝条+「插入左侧」，右半「插入右侧」，随指针实时切换 |
| 拖动到网格空白区 | 显示**视口底部固定**的「移动到末尾」，松手该卡追加到末尾 |
| 拖动期间 | **固定顶部 NavBar 上滑隐藏**（`drag-reordering` 类 + `:deep(.nav-bar)`），`search-section` 顶部留白压缩到 `1rem`，松手恢复 |
| 松手 | 乐观重排 → `reorderItems` 持久化 → 后台 `fetchData` 同步；失败回滚 + toast |

### 数据流

```
NavCard（dragstart/drop）→ NavCardGrid（计算重排 items）→ NavItemView（handleReorder 乐观更新+持久化）→ /api/reorder
```

- `NavCard` emit：`dragstart`、`dragend`、`drop`（含 `draggedId/targetId/position/draggedBookmark`）
- `NavCardGrid` emit：`dragstart/dragend`（转发，供拖时隐藏菜单）、`reorder`（`[{id, position}]`）
- 空白区置底：`handleGridDrop` 把拖拽卡移到 `bookmarks` 末尾

### 相关文件

| 文件 | 作用 |
|------|------|
| `src/components/NavCard.vue` | 拖拽把手、dragstart/drop、插入左右条+文字提示（`drop-before`/`drop-after`）、`reorderable` prop |
| `src/components/NavCardGrid.vue` | 转发拖拽生命周期、`handleCardDrop` 重排、空白区置底（`gridAppendActive` + 固定「移动到末尾」提示） |
| `src/views/NavItemView.vue` | `canReorder`、`handleReorder`（乐观更新+回滚+持久化）、拖拽期间隐藏 NavBar |

### 已知限制

- **无滚轮控制**：原生 HTML5 `draggable` 拖拽期间浏览器**不派发 `wheel` 事件**，无法在拖拽时用滚轮滚动。长列表定位靠①视口边缘原生自动滚动、②空白区置底。曾尝试 `window.addEventListener('wheel')` 无效，已回滚（commit `db7b386`）。
- **不要用占位格 `<div>` 做插入指示**：`auto-fill` 网格插入占位格会触发整行重排 → 拖拽时卡片闪烁 + 松手时落点错位。必须用不影响布局的 `outline`/`inset box-shadow` + drop 时按 `dropInfo` 算终序（commit `1b74ca5`）。
- **拖拽交互无法自动化验证**：需登录态浏览器会话（登录需用户接管），手动验证把手/指示条/落位行为。

## 书签排序位置编辑（数字输入）

nav 模式下，**编辑书签弹窗**里可以直接输入「第 N 位 / 共 M 位」调整顺序，效果与拖拽一致，但长列表里更好定位（不依赖 HTML5 拖拽）。

### 入口与布局

位置放在 **URL 那一行**，与「URL」并列成一个独立字段格（各有标题，各管各的）：

```
URL                                        位置
[ https://... ] [获取] [↗]                ☰ [ 3 ⌃⌄ ] │ 共 37 位
```

- `NavBookmarkEditModal.vue` 的 URL 行用 `.detail-section-row` 包裹：`grid-column: 1 / -1` + `grid-template-columns: minmax(0, 1fr) max-content`，URL 拿剩余宽度、位置列按内容自适应（不再固定 180px，避免「共 N 位」后留一块死白）。
- 位置框 = 图标 + 数字输入 + 上下步进箭头 + 细竖分隔 + `共 N 位`。输入框宽度由 `positionInputWidth` 按位数动态给出：`calc(digits ch + 12px)`，`digits = max(2, String(positionTotal).length, String(positionInput).length)`，即至少预留 2 位、并覆盖总数与当前值的位数（支持 2–3 位甚至更多），配 `min-width: 30px` 兜底。
- `≤640px` 时 `.form-grid` 变单列，`.detail-section-row` 也要改成 `grid-template-columns: 1fr`，位置块落到 URL 下方。
- 只在编辑模式（有 `bookmark.id`）且能算出位次时显示；`total <= 1` 时输入框禁用。
- 数字框用 `type="number" inputmode="numeric"`，并去掉 WebKit 的上下箭头（窄列里会挤掉数字）。

### 位次口径（分母是「移动之后」的）

| 情况 | 显示 |
|---|---|
| 没改分类 | `total` = 当前分类条数（含自己），`index` = 自己当前位次 |
| 改了分类 | `total` = 目标分类条数 **+ 1**，`index` = `total`（默认末尾） |

例：目标分类原有 6 条，移进去后共 7 条 → 显示 `第 7 / 共 7 位`。**不能显示「共 6 位」**，否则会出现「第 7 / 共 6 位」自相矛盾。目标分类为空时 `第 1 / 共 1 位` 且禁用。

位次必须用**全量** `bookmarks` 算（`allBookmarks` prop），不能用可见列表——标签筛选/搜索态下可见列表不完整会算错。

### 请求与重排

- 保存仍只发 **1 次 PUT** `/api/bookmarks/:id`，请求体带可选 `position`（0-based）。**不要把 position 从前端 payload 里删掉**：真正的整组重排在服务端做，前端 `applyMove` 只是即时反馈（曾把 `delete payload.position` 写进去，导致位置永远不生效）。
- 同分类内调序只重写该分类；换分类时额外重排旧分类（`0..m-1`），避免留空洞。
- `position` 判空必须用 `position !== undefined && position !== null`：`0` 是最常见的值，写成 `if (position)` 会把「移到第一位」当成没传。
- 比较「分类有没有变」前先归一化 id：弹窗没动分类时 `form.category_id` 可能是空串，库里的 `category_id` 是数字，直接 `!==` 会误判成换分类。
- 后端先 `SELECT` 自身，查不到直接 404（旧实现是「UPDATE 影响 0 行也返回 success」）。
- 所有写语句放进一个 `env.DB.batch`：字段更新 + 目标分类整组重排 +（换分类时的）旧分类重排，单事务。

### 乐观更新与回滚

`NavItemView.handleSaveBookmark` 快照的是**整组** `originalList`（不是单条）：位置变化会波及同分类其它书签，只回滚单条会留下错位的兄弟。前端重排走 `src/utils/bookmarkOrder.js` 的 `applyMove(list, movingId, targetCategoryId, targetIndex)`，返回新数组。

### 相关文件

| 文件 | 作用 |
|------|------|
| `functions/api/_positions.js` | `nextPositionAfter`（新建取 MAX+1）、`planReorder`（整组重排计划，越界夹取） |
| `functions/api/bookmarks/[id].js` | PUT 的 position 语义、归一化分类 id、先读自身 404、batch 事务 |
| `src/utils/bookmarkOrder.js` | `applyMove` 前端重排纯函数（跨分类时同时重写旧分类） |
| `src/components/NavBookmarkEditModal.vue` | 位置字段格、位次计算（跟随 `form.category_id`）、提交时带上 position |
| `src/views/NavItemView.vue` | 传 `allBookmarks`、整组快照、乐观重排、失败回滚、toast 文案 |
| `tests/bookmark-position-edit.test.js` | planReorder + PUT 集成测试（替身含 `batch` 事务） |
| `tests/bookmark-order.test.js` | applyMove 单测 |
| `docs/superpowers/specs/2026-12-31-bookmark-position-edit-design.md` | 设计稿与实施约束（§0 必读） |

```bash
npm run test:position   # 含 position-edit 与 bookmark-order
```

## 导航站菜单拖拽排序

nav 模式下支持在**同一父级内**拖拽菜单项调整顺序，覆盖根菜单、下拉第一层及更深的每一级。复用后端 `POST /api/reorder`（`useBookmarks.reorderItems('categories', items)`），**只写 `position`，不写 `parent_id`**。

### 触发条件

- `NavItemView` 将 `isAuthenticated` 传给 `NavBar` 的 `reorderable`，只有登录后才渲染拖拽把手。
- `/api/reorder` 的 POST 不在公开读名单内，未登录返回 401，服务端二次兜底。
- 触摸设备（`@media (hover: none)`）隐藏把手：原生 HTML5 拖拽在触屏不工作。

### 统一机制（useMenuReorder）

`src/composables/useMenuReorder.js` 是唯一拖拽状态机，根菜单与所有下拉层级共用：

| 状态/方法 | 说明 |
|-----------|------|
| `draggingId` / `draggingParentId` | 被拖项及其父级 |
| `targetId` / `targetParentId` / `dropPosition` | 当前落点与 `before`/`after` |
| `beginDrag` / `hoverItem` / `dropItem` / `endDrag` | 生命周期入口 |
| `rowState(id)` | 返回 `{ dragging, before, after, forbidden }`，组件映射成 class |
| `dropCue(id)` | 返回 `before`/`after`，用于目标项旁的「插入…」胶囊 |
| `wasJustDragging()` | 松手后 300ms 内抑制误触发的点击 |

核心规则：**只有 `draggingParentId === targetParentId` 才认可落点**；父级不同时显示禁止样式与提示，松手不产生任何写入。落点方向由 `resolveDropPosition(event, element, 'horizontal' | 'vertical')` 按目标元素中线计算。

### 交互

| 阶段 | 行为 |
|------|------|
| hover 菜单项 | 左侧出现抓手（`v-tooltip` 提示「按住并拖动，调整同级顺序」，悬停 500ms 显示），热区 10px，绝对定位在行内留白中 |
| 拖拽开始 | 被拖整项：主色 14% 浅底 + 主色文字 + 1px 虚线描边 + 85% 不透明度；抓手保持高亮；tooltip 主动收起 |
| 同级落点 | 整行 2px 主色描边（`outline-inset`）+ 内侧 4px 主色条（`inset box-shadow`），行内居中出现「插入上方 / 插入下方」胶囊 |
| 跨父级落点 | 整行 1.5px 红色虚线描边，不显示插入条与胶囊 |
| 无效松手 | 不写库；浮条提示「「X」只能在同一层级内排序」+「移动到其他分类…」+ 关闭，8 秒自动消失（导航栏与设置页同款，无 warning toast） |
| 有效松手 | 乐观更新组内 `position`（1..n）→ `reorderItems` → 失败回滚 + toast |
| 拖拽期间 | 冻结下拉展开/收起与隐藏定时器（根 200ms / 移动端 2000ms、嵌套浮层 100ms），避免拖到一半浮层被销毁 |

### 选中与祖先标记

- `NavItemView` 计算 `activePath`（根 → 当前选中项），传给 `NavBar` 与各级 `NavMenuItem`。
- 当前项：主色文字 + 左侧 3px 主色竖线；祖先按距离递减：`100% / 55% / 35% / 22% / 15%`（父级 55%，祖级 35%），竖线宽 2px、颜色与文字同步变淡。
- 根菜单按同一距离递减文字与背景强度（背景 `18% / 10% / 6% / 4% / 3%`），使三级选中时能顺着二级父项找到根分类。
- 竖线用 `::before` 绝对定位，不参与布局；**禁止用“实心底 + 内侧白条”组合**，两者叠在圆角里会看成两个重叠矩形。

### 数据流

```
NavBar / NavMenuItem（共用 useMenuReorder）
  → NavBar emit reorder-categories { parentId, ids }
  → NavItemView.handleMenuReorder（快照 → 乐观改 position 1..n）
  → reorderItems('categories', [{ id, position }])
  → POST /api/reorder（只更新 categories.position）
```

- 顺序未变、拖到自身、拖到无效区域都不发请求。
- 失败时按快照回滚该组 `position` 并提示。
- 与设置页菜单 Tab 一致：两者都用 `useMenuReorder` 并**即时保存**。
- **跨父级移动不在本机制内**：`/api/reorder` 不写 `parent_id`。跨层级松手会弹出浮条「移动到其他分类…」，打开共享 `MoveCategoryDialog`（设置 → 菜单的行 `⋯` 也有同一入口）。

### 相关文件

| 文件 | 作用 |
|------|------|
| `src/composables/useMenuReorder.js` | 统一拖拽状态机、同父级判定、落点方向、提示文案 |
| `src/components/NavBar.vue` | 根菜单把手与横向拖拽、冻结 hover 定时器、跨级浮条（Teleport）、emit `reorder-categories` / `move-category` |
| `src/components/NavMenuItem.vue` | 各层级纵向拖拽、递归透传 `reorder` / `activePath`、祖先递减标记 |
| `src/views/NavItemView.vue` | `activePath`、`handleMenuReorder`（乐观更新+回滚+持久化）、`MoveCategoryDialog` 承载、传入 `reorderable` |

### 布局与已知限制

- 抓手绝对定位在行内左留白中（根菜单 `left: 4px`，下拉行 `left: 3px`），**不占布局宽度**；下拉行 `padding-left: 1rem`，抓手需保持在该留白内，避免压住文字。
- 插入指示只用 `outline` / `inset box-shadow` / 绝对定位胶囊，不插占位元素，避免重排闪烁。
- 原生 HTML5 拖拽期间无法滚轮滚动；触摸端不可用。
- 拖拽交互需要登录态浏览器手动验证（把手、插入条、落点、刷新后顺序保持、断网回滚）。

## 导航站菜单内联新建分类

nav 模式下可在菜单栏直接新建分类，覆盖根分类与各层级子分类，仅登录态显示入口。

### 入口

| 位置 | 父级 | 说明 |
|------|------|------|
| 导航栏根菜单末尾「＋」 | `null`（根分类） | 仅登录态渲染 |
| 有子项的下拉/浮层底部「＋ 新建子分类」 | 当前菜单 id | 自动带入父级 |
| 叶子菜单 hover 右侧「＋」 | 该菜单 id | 叶子没有下拉/浮层，用行内＋补齐；触屏隐藏 |

- 深度达到 5 层时隐藏子级入口，服务端仍二次校验。
- 入口显示条件沿用 `reorderable`（= `isAuthenticated`），未登录服务端返回 401。

### 弹窗（CategoryCreateDialog）

`src/components/CategoryCreateDialog.vue`：分类名称 + 内置的父分类列表（`CategoryParentPicker`，与「移动到…」共用）。

- 打开时按点击位置预填父分类：根级＋为「作为根分类」，子级/叶子＋为该项完整路径。
- 父分类列表可搜索、可修改，最终以选择结果为准（不强制锁定点击位置）；搜索时「作为根分类」始终置顶。
- 深度已满（`depth >= 5`）的父级**置灰并标注原因**，不再等后端返回错误。
- 名称为空或提交中时「创建」禁用；失败（重名 409 / 父级不存在）保留弹窗与已填内容并 toast；成功后关闭并刷新。
- 创建后保持当前浏览分类不变。

### 数据流

```
NavBar / NavMenuItem（emit create-category(parentId)）
  → NavItemView.handleCreateCategory（打开弹窗）
  → CategoryCreateDialog emit confirm({ name, parentId })
  → useBookmarks.addCategory(name, parentId)
  → POST /api/categories（父级校验、depth、同父级重名、position 末尾）
  → fetchData({ forceRefresh: true })
```

### 相关文件

| 文件 | 作用 |
|------|------|
| `src/components/CategoryCreateDialog.vue` | 名称 + 父分类选择弹窗（导航栏主题） |
| `src/components/NavBar.vue` | 根级＋、下拉底部入口 |
| `src/components/NavMenuItem.vue` | 各级浮层底部入口、叶子行内＋、depth 传递 |
| `src/views/NavItemView.vue` | 打开弹窗、调用 `addCategory`、成功/失败处理 |

### 样式约束

- 新建入口是次级操作：字号 12px（菜单项 14px），图标 12px。
- 该行 `white-space: nowrap`；下拉用 `width: max-content`（上限 320px），**不要用固定 `min-width`**，否则短菜单会被撑出大块留白。
- 嵌套浮层在移动端恢复 `width: auto`，避免横向溢出。

### 已知限制

- 父分类允许修改（产品选择），不是严格绑定入口位置。
- 第 5 层分类在列表中置灰（`buildParentOptions` 判定 `depth >= 5`），原因写在右侧，客户端即拦下。
- 导航栏与设置页新增分类**共用** `CategoryCreateDialog`，不再有两套父级下拉。

## 统一书签搜索（src/utils/search.js）

### searchBookmarks(bookmarks, query, options)

nav 模式下 NavSearch.vue 和 NavSettingsModal.vue 共享的搜索函数。

```javascript
import { searchBookmarks, SEARCH_FIELD_OPTIONS } from '@/utils/search'

// 默认搜索 name/url/description/tags/notes 全字段
searchBookmarks(bookmarks, 'vue')

// 指定单字段搜索
searchBookmarks(bookmarks, 'vue', { field: 'name' })

// 指定多字段搜索
searchBookmarks(bookmarks, 'vue', { fields: ['name', 'url'] })
```

### SEARCH_FIELD_OPTIONS

```javascript
[
  { value: 'all', label: '全部字段' },
  { value: 'name', label: '名称' },
  { value: 'url', label: 'URL' },
  { value: 'description', label: '描述' },
  { value: 'tags', label: '标签' },
  { value: 'notes', label: '备注' },
]
```

### 字段筛选按钮 + 下拉菜单

两处搜索框都实现了字段筛选按钮：

| 位置 | 文件 | 可见条件 |
|------|------|----------|
| 主页搜索框 | `NavSearch.vue` | 仅选中"站内"搜索引擎时显示 |
| 设置-书签搜索框 | `NavSettingsModal.vue` | 始终显示 |

下拉菜单通过 `<Teleport to="body">` + `position: fixed` 渲染，避免 stacking context 层级问题。点击外部自动收起。按钮始终显示当前选中的字段名。

### CSS 样式规则

NavSearch.vue 使用 scoped 样式 + `--nav-*` 全局变量。
NavSettingsModal.vue 使用 non-scoped `<style>` 块 + 全局变量（`--text-tertiary`、`--bg-secondary`、`--border`、`--success`、`--text`），因为 Teleport 到 body 后 scoped CSS 变量不生效。

**修改搜索字段**：只需改 `searchBookmarks()` 的默认 `fields` 数组和 `SEARCH_FIELD_OPTIONS` 即可，两处搜索框自动生效。

## 浏览器扩展

### 构建与打包

```bash
# Windows（本机可用）
npm run ext:build:win

# Linux/macOS
npm run ext:build

# 共享逻辑单测（Node 内置 test runner，无需额外依赖）
npm run test:ext
```

- 产物固定输出到 `browser-extension/dist/`（已 gitignore）：`bookmark-manager-chromium.zip`、`bookmark-manager-firefox.zip`
- **不要再往 `browser-extension/` 根目录放 zip**（历史遗留包已删除，`.gitignore` 已加 `browser-extension/*.zip` 兜底）
- `package.ps1` 与 `package.sh` 各自维护文件白名单，**新增共享脚本（如 `shared.js`）必须同时加进两个脚本**，否则打包后会 `BMExt is not defined`

### 共享逻辑 shared.js（BMExt）

`browser-extension/shared.js` 用 IIFE 挂到 `globalThis.BMExt`，被 popup / options / background 三处共用；纯函数、不碰 DOM，可直接单测。

| 成员 | 作用 |
|------|------|
| `parseTokenExpiry(token)` | 解析 `timestamp.type.hash`，返回过期时间戳 |
| `shouldRenewToken(expiry, now)` | 是否进入续期提前量 |
| `cacheState(ts, now)` | `fresh`(<60s) / `stale`(60s~7d) / `old`(>7d) |
| `latencyLevel(ms)` | `fast`(≤500) / `medium`(≤1500) / `slow` |
| `formatLatency(ms)` | `68ms` / `1.2s` |
| `formatRelativeTime(ts, now)` | `刚刚` / `30 秒前` / `5 分钟前`（胶囊面板用，保持短文本） |
| `buildDuplicateHint(bookmark)` | 内联查重提示文案 |

token TTL 必须与 `functions/_middleware.js` 的 `validateToken` 保持一致：`long` 30 天、`short` 30 分钟。

### popup 首屏（stale-while-revalidate）

`popup.js` 的 `init()` 顺序：

1. 读 settings → 无 `serverUrl` / `authToken` 直接显示 `auth-section`
2. token 已过期且未开自动续期 → 清 token，显示「登录已过期」
3. 读 `prefetchCache` → **先渲染表单**（分类为空时才禁用输入框）
4. 缓存非 fresh 或无分类 → 后台 `refreshBootstrap()`，不阻塞界面
5. `getTabInfo()` 与 `schedulePingIfIdle()` 并行

- `/api/bootstrap` 一次返回 `categories` + `tags`；遇 404/405/401/403 或返回非 JSON（被 SPA 重写成 HTML）时回退 `refreshLegacyData()` 的两个旧请求
- `sessionEpoch` 在切换服务器 / 重新登录时递增，用于丢弃在途响应，避免分类串台

### 描述获取（📥 从页面获取）

描述行右侧有两个图标按钮：📥 手动获取、🤖 AI 生成（`.field-actions` 包一层，避免 `space-between` 把两个按钮撑到中间）。

- **手动获取的回退链**：`meta[name=description]` → `og:description` → 正文首段（`article / main / [role=main] / #app` 下第一个 ≥20 字的 `p`）→ `h1`，截断 300 字。首段排在 `h1` 前面：`h1` 通常只是标题（常与 `<title>` 重复），首段才更像描述。
- 获取成功后 toast 标注来源（`来源：meta / og / 首段 / h1`），便于判断填入内容的质量。
- **只填空字段**：描述已有内容时提示「描述已有内容，清空后可重新获取」，绝不覆盖用户输入（与网页版「获取元数据」一致）。
- **打开弹窗时的自动填充仍只读 meta/og**，首段与 h1 只给手动按钮用——避免把页面标题或正文随手塞成描述。
- 该逻辑对**没有 meta 的站点**有效：例如 `dalei.rokoai.fun` 只有 `<title>`，手动获取会取 `h1` 下方的介绍段落；首段需要 content script 是新版，已打开的旧页面会退回到 `h1`，刷新页面后才有 `firstParagraph`。
- `content.js` 的 `capturePageMeta` 与 `popup.js` 的 `readPageMetadataInPage` **必须同步新增字段**，否则按需注入路径会缺字段。
- `readPageMetadataInPage` 会被 `chrome.scripting.executeScript` 序列化后执行，内部只能引用自身作用域（辅助函数写在函数体内）。

### 描述 / 分类一键清除

- 描述 `textarea` 与分类输入框右侧各有一个 `×`（`.field-clear-btn`），只在字段有内容时显示。
- 描述与备注共用同一个 `textarea`：`×` 清空**当前活动字段**，tooltip / `aria-label` 随 tab 切换为「清空描述」或「清空备注」。
- 分类 `×` 同时清空输入文本与 `dataset.selectedId`，并收起建议列表；清空后保存按钮仍可点，提交时按必填项校验提示。
- 清除按钮统一 `type="button"`，避免触发表单提交；文本区外层加 `.field-with-clear` 后，`textarea` 不再是 `.form-group` 的直接 flex 子项，必须补 `width: 100%; box-sizing: border-box`，否则会缩成默认列宽。
- tooltip 单独定义（不透明深色底、12px、浮在字段**上方**），不要直接复用 `.ai-icon-btn` 那套 `top: 100%` 的 tooltip：它会压在 textarea 正文上，且 11px + 细字在浅色背景里几乎看不清。
- `.ai-icon-btn`（📥 从页面获取 / 🤖 AI 生成 / AI 推荐）的 tooltip 同样改为不透明 `#1f2933` + 投影 + 12px/500，过渡 0.06s；`.connection-pill` 仍保留原来的轻量样式，不要再把两者合并成一条规则。
- **`.ai-icon-btn` 必须带 `position: relative; z-index: 1`**：hover 时的 `transform: translateY(-1px)` 会创建 stacking context，把 `::after` 的 `z-index: 100` 锁在按钮内部，导致 tooltip 被下方 `.field-with-clear` / `.category-input-container`（`position: relative`，`z-index: auto`）连同 textarea 的 0.9 白底盖住，看起来又淡又糊。抬高按钮本身（`z-index: 1` > 同级 0）才能正常显示。

### 连接延迟胶囊

唯一的连接状态展示，位于标题行右侧（`#connection-main`），不再有独立状态栏：

| 状态 | 文案 |
|------|------|
| 正常 | `68ms`；缓存超 7 天为 `68ms · 旧` |
| 后端无 `/api/ping` | 最近一次真实请求耗时（请求名前缀只在详情里看） |
| 加载中 / 尚无数据 | `连接中…`（**绝不显示"已连接"这种无数据支撑的状态**） |
| 失败 | `分类加载失败`（灰点） |
| 未登录 / 过期 | `未连接` / `登录已过期` |

- 点击胶囊 = 展开/收起详情面板：最近 5 次请求耗时、查重结论、后端能力提示、失败时的「重试」、`ping` 可用时的「重新测速」、缓存较旧说明
- 计时来源优先级：**`/api/ping` 的纯连接耗时优先**，其次才是最近一次真实请求（`recordTiming`）。原因：bootstrap 这类批量接口要 1~2s，用它当"连接延迟"会让冷启动看起来像网络故障（曾出现「已连接(灰) → 1.9s(红)」的误导状态）
- 打开 300ms 后主动测速；10 秒内复用上次结果，不重复请求
- **测速前先等在途请求落地**：`apiFetch` 维护 `activeRequests`，`waitForRequestsIdle()` 最多等 1.2s。bootstrap 动辄 1~2s，与 ping 并发会把延迟一起拖高，看起来像服务端问题
- **只认 JSON + `{ok:true}`**：200 不代表是 ping。别的 CF 项目可能被 SPA 兜底或 Cloudflare Access 登录页接走（返回 200 HTML）或 302 跳转；这类响应判定为「后端无 `/api/ping`」并降级，**不能把首页下载时间当延迟**。降级后面板补一行「后端无 /api/ping，延迟取自最近一次请求」
- **失败要留痕**：ping 失败（超时/网络错误/非 2xx）写入一条 `测速（失败）` 记录，胶囊显示「测速失败」而不是继续挂着上一次的成功数字；若此前成功过，面板补一行「最近测速成功：X 分钟前（Nms）」
- 胶囊 `max-width: 104px`（`styles.css`）：**只放数值或 4 字以内的状态**，相对时间、来源说明一律放详情面板，避免标题行被挤占
- 「重新测速」点击后：按钮先变「测速中…」并禁用 → 结果写入 `requestTimings`（面板新增一行 `测速 124ms`）→ 胶囊数字同步更新；失败时按钮变「测速失败，再试一次」。**不要只改胶囊数字**，几毫秒的差异用户看不出来，会被当成"点了没反应"
- 切换服务器（`resetSessionState`）必须清空 `lastPingMs` / `lastPingAt` / `lastPingFailAt`，否则会把旧服务器的延迟显示给新服务器
- `renderConnection(state)` 只负责渲染；重试回调存 `pendingRetry`，由面板按钮触发，点击后自动收起面板

### URL 查重（内联提示）

- 触发：打开弹窗自动填 URL 后立即查、URL 输入停顿 600ms、`blur`、保存返回 409
- 命中重复后保存按钮**锁定为「已保存过」并禁用**（`title` 说明原因），不再让用户点一个注定失败的按钮；表单仍可被回车提交，`saveBookmark` 入口兜底 toast「该网址已收藏过（分类）」。修改 URL 会先解除锁定再重新查重。服务端 409（旧后端漏判 / 竞态）同样锁按钮并弹提示
- 后端 `GET /api/bookmarks?url=` 正常返回 `{ data, exactUrl: true }`；**旧后端忽略 `url` 参数返回全量列表（无 `exactUrl`）时，改为本地逐条归一化比对**，不能直接判定重复
- **等价规则（前后端必须一致）**：`functions/api/bookmarks/_shared.js` 的 `getUrlComparisonVariants` 生成变体集合，忽略三类差异 —— `http`/`https`、`www.`/非 `www.`、**任意路径**的尾部斜杠。变体对输入是对称的，所以只需用输入的变体去 `b.url IN (...)` 精确匹配即可（保留 `url` 索引）。客户端 `normalizeUrlForCompare` 用同一套规则（去掉协议与 `www`、去掉尾部斜杠）生成比对键
- **URL 必须以 `tab.url` 为准**：`getTabInfo()` 里只有在用户真正 `keydown`/`paste` 过 URL 字段（`urlEditedByUser`）时才保留输入值；**不要用 `formDirty` 或「字段已有值」判断**。浏览器自动填充/表单恢复也会写入并触发 `input`，但它不产生 `keydown`/`paste`——一旦用「已改过」来判断，旧 URL 会顶掉 `tab.url`，查重就会去查一个用户根本没在看的地址（曾出现：面板显示「未找到匹配」，实际查的是自动填充留下的 `...?from=old`；表单改成先渲染后这个竞态才暴露）。输入框与 `<form>` 也加了 `autocomplete="off"` 从源头减少自动填充
- 结果同时记进 `duplicateCheckInfo`，详情面板显示「已存在（分类）/ 未找到匹配 / 旧后端无 exactUrl / 请求失败」；**未命中时附带比对键**（如 `比对 expreview.com/ketang`），用于对照存储值找出真正的差异（query、fragment、不同路径）
- `/api/bootstrap` 回退旧接口时 `backendFallback` 置位，面板显示「后端缺少 /api/bootstrap，已回退旧接口」，用于识别扩展与后端版本不一致

### toast

- 位于 `.sticky-top` 内，`width: fit-content`：出现时把表单轻微下推，**不遮挡字段、不超视口**
- 保存成功：先 `showToast`，**1 秒后再 `window.close()`**；不要缩短，否则用户看不到提示

### 保存超时与「已存在」误报

写请求超时**不代表没保存**：`AbortController` 只中断客户端连接，服务端的 `INSERT` 可能仍在 20s 内完成，这正是「提示超时，再点一次却说已收藏过」的原因。

- POST `/api/bookmarks` 超时放宽到 **20s**（GET 仍 8s，超时确认请求 6s）。
- 超时后不提示「请重试」，而是用 `GET /api/bookmarks?url=`（`exactUrl` 精确匹配，旧后端回退本地比对）在 0s / 1.5s / 3s 查三次：命中即按成功处理并关窗。
- 超时 URL 记入 `pendingSave`（2 分钟窗口）；期间同一 URL 的 409 不能直接判成功：重新 `GET` 完整记录，比对 `name / description / category_id / tags / notes`，一致才按成功关窗；不一致提示「已在书签中，本次修改未写入」并保持弹窗，避免静默丢弃超时后修改的字段。
- 注意 `GET /api/bookmarks?url=` 的分支只返回 `id/name/url/category_id/category_name`（精简字段）；`fetchExistingBookmark(url, { full: true })` 发现缺 `description/tags/notes` 时会再拉一次全量列表本地匹配。不要假设该端点返回 `b.*`。
- 未命中时提示「保存结果未确认，请勿重复提交」，详情面板记一条 `保存：请求超时，未确认是否写入`。
- 未做服务端幂等键（`client_request_id`）与 URL 唯一索引，属后续可选项。

### 弹窗高度

- `body` 不要写 `min-height`：弹窗高度由内容决定，写死会在底部留白
- 未登录页需要撑一点高度，用 `#auth-section:not(.hidden) { min-height: 200px; display: flex; ... }`
- 必须带 `:not(.hidden)`，否则 ID 选择器优先级压过 `.hidden`，登录页会永远显示

### 本地安装与验证

- Chrome/Edge：`chrome://extensions` → 开发者模式 → 「加载已解压的扩展程序」指向 `browser-extension/`；**改代码后点 ↻ 重新加载即可，不需要重装**
- Firefox：`about:debugging#/runtime/this-firefox` → 临时载入 `browser-extension/manifest.firefox.json`，改后点「重新载入」（Firefox 重启后临时扩展失效）
- `/api/ping`、`/api/bootstrap` 是新端点，需随主站一起部署（`npm run deploy` 或 Git 自动部署），否则扩展走降级路径（功能正常，只是没有一次请求与 ping 数值）

## 书签死链检测（Link Health）

在书签卡片 URL 行最前面显示一个 6px 状态圆点，帮助识别已失效的书签。**检测请求全部由浏览器扩展后台发出，不经过 `/api/*`，不消耗 Cloudflare 请求数**。

### 状态模型（三态）

| 状态 | 圆点 | 判定 |
|------|------|------|
| `ok` | 绿 `var(--success)` | HTTP 2xx / 3xx |
| `dead` | 红 `var(--error)` | **仅** HTTP 404 / 410 |
| `unsure` | 灰 `var(--text-tertiary)` | 5xx、401/403/429、超时、DNS/连接失败、`http://` 被拦 |

- **只有 404/410 判死链**，其余一律「待确认」，永不自动删除。
- 未检测不显示圆点，但保留同尺寸透明占位，避免 URL 文字左右跳动。
- 状态行并入卡片已有的 tooltip（`状态：已失效 · HTTP 404 · 检测于 3 小时前`）；**圆点绝不单独挂 `v-tooltip`**——全局单例会被两个 500ms 计时器抢写同一元素导致闪烁。

### 触发与请求控制

- 只在**当前列表变化**时触发：切根分类、点子菜单、标签筛选、站内搜索。滚动不触发。
- 只挑「没检测过」或「超过 24h」的 URL；单批 ≤ 20、并发 5、单条超时 8s、同 URL 5 分钟冷却（手动「重新检测」绕过冷却）。
- 单次检测不并发：新的触发在上一轮结束前直接跳过（`running` 门闩）。
- 缓存 24h 新鲜期、30 天过期、上限 2000 条，只存 `localStorage`（key `linkHealthCache` / `linkHealthEnabled`），不写 D1、不跨设备同步。
- 关闭检测开关或没装扩展时，卡片**不显示**残留缓存里的圆点（`NavCard` 先看 `checksEnabled && hasExtension`）。
- 后台拒绝内网/环回/链路本地地址：content script 对任意页面开放，不拦就等于把扩展变成内网端口扫描器。

### 数据流

```
NavItemView watch(currentBookmarks) → useLinkHealth.checkBookmarks
  → window.postMessage {source:'bm-link-health', reqId, urls}
  → content.js（校验 source/协议/长度）→ chrome.runtime.sendMessage
  → background checkLinks（并发 5、8s 超时、读完取消 body）
  → BMExt.classifyLinkResult → 回包 → localStorage
```

- 页面侧缓存 key 用**原始 URL**，后台返回的是 `new URL().href`（会补尾斜杠），`applyResults` 用 canonical 映射回原始 key，勿改成直接按 `result.url` 存。
- 扩展是否装好靠 content script 写入的 `document.documentElement.dataset.bmExt`；网页轮询最多 10 秒（content script 是 `document_end` 注入）。
- 未装扩展：卡片不显示圆点，设置 → 书签 tab 显示「死链检测 · 需安装扩展」并弹出 `BaseDialog` 安装说明。**不做纯网页 `no-cors` 兜底**——网页读不到跨域状态码（实测 200 与 404 都是 `opaque, status 0`）。

### 设置页统计口径

统计行是 `已检测 66/334 · 可访问 48 · 待确认 17 · 已失效 1 · 最近检测 7 分钟前`（`NavSettingsModal.linkHealthSummary`）：

- **以书签集为准**（按 URL 去重），不是数缓存条目：缓存 30 天过期、书签删除后条目仍在，直接数缓存会得到对不上的数字。
- `已检测 X/总数` 提供分母，`未检测 = 总数 - 已检测`。**不要只显示「N 个已失效 · N 个待确认」**——没有分母时用户会误以为书签就那么点（曾出现 334 个书签只显示「1 个已失效 · 18 个待确认」）。
- 「可访问」必须显示，否则统计行只有坏消息。
- `最近检测` 取这批书签条目里最大的 `at`，语义是「最新一次检测」，不是「整库刚检测过」。
- 检测由列表变化触发，**不做全库扫描**，所以「已检测」覆盖率取决于用户翻过多少分类；要做全库检测需先加按域名节流（单域名可能上百条）+ 小批次回包（MV3 30s 回收）。

### Firefox 需要额外授权

`manifest.firefox.json` 里 `http://*/*`、`https://*/*` 是 `optional_permissions`，默认未授予，后台跨站 fetch 会被拦（结果全为「待确认」）。扩展 options 页新增「死链检测」区块，用户点「授予访问所有网站权限」后调用 `permissions.request`。Chromium 版是必需 `host_permissions`，无需授权。

### 相关文件

| 文件 | 作用 |
|------|------|
| `browser-extension/shared.js` | `BMExt.classifyLinkResult` / `LINK_STATES`（三态判定） |
| `browser-extension/background.js` / `background.firefox.js` | `probeOne` / `checkLinks`（两处逻辑必须同步，后者 `browser.*` Promise 风格） |
| `browser-extension/content.js` | postMessage 桥 + `data-bm-ext` 标记 |
| `browser-extension/options.html` / `options.js` | Firefox 授权入口 |
| `src/utils/linkHealth.js` | 纯函数：TTL、筛选、分片、裁剪、状态文案（可 Node 单测） |
| `src/composables/useLinkHealth.js` | 扩展探测、批量请求、缓存与统计 |
| `src/components/NavCard.vue` | URL 行圆点 + tooltip 状态行 |
| `src/views/NavItemView.vue` | 列表变化触发检测 |
| `src/components/NavSettingsModal.vue` | 统计行、状态筛选、重新检测、未装扩展提示、总开关（外观面板） |
| `tests/extension-shared.test.js` / `tests/link-health.test.js` | `npm run test:ext` / `npm run test:links` |

## 书签点击统计（本地）

nav 模式记录每个书签从卡片被打开的**今日 / 本周 / 全部**次数，用来识别长期没用的收藏。**v1 只写本机 localStorage：不上传 D1、不发请求、不改表结构。**

### 记账口径

- 只有**卡片点击跳转**计数：`NavCard.handleCardClick`、`BookmarkCard.handleClick` 的非编辑分支。
- 详情弹窗的打开按钮、右键菜单、直接输入网址都不计。
- 登录与未登录都记录；数字是「这台浏览器打开过多少次」，不跨设备、不跨浏览器。
- 访客的点击只写进访客自己的浏览器，不会进入维护者的数据。

### 存储

`localStorage['bookmarkClickStats']`：

```js
{
  v: 1,
  deviceId: 'd_xxx',                 // 首次生成后稳定
  stats: { '1164': { c: 48, d: { '2026-11-18': 3 }, t: 1763456000000 } }
}
// c = 全部累计（不裁剪）  d = 按天桶（永久保留）  t = 最后打开毫秒
```

- 今日 = 今天的桶；本周 = 本自然周（周一 00:00 起、本地时区）；全部 = `c`。
- **日桶不按时间删除**（曾经的 35 天裁剪已移除）：数据一直保留，只有用户手动「清空」才会归零。
- 条目上限 2000，超出时按 `t` 最旧淘汰（只影响条目数，不影响某条目的历史日桶）。
- **体积**：约 17 字节/天桶。一个书签连续每天打开一年约 6KB；设置 → 点击页会显示「当前占用 xx KB」，便于观察。
- `deviceId` 与统计放在**同一个 key**，清掉统计即视为新设备。它是给以后上传预留的：上传按 `(device_id, bookmark_id)` 存绝对值、服务端取 `MAX`，重试/乱序回包不会重复计数。

### 展示

- 卡片 **URL 行右端**显示胶囊「今天·总计」，形如 `1·12`（今日主色 600、分隔点 40% 透明、总计灰色），浅蓝底 + 1px 主色描边；总数 0 时整块不渲染（未打开不占位）。
- **不要**把次数放到描述右侧：那块留白是描述末行的自然剩余，长度随文案变化；无描述时更是无处安放。URL 行是唯一位置稳定的位置。
- 标题右侧的 28px（`reorderable` 时 68px）只给右上角按钮让位，**预留写在 `.nav-card-title` 上**，不要写回 `.nav-card-top`，否则描述会白让 28px 宽。
- 卡片 tooltip：有记录时显示「使用：打开 N 次 · 今天 N 次」（悬停 500ms），作为 `1·12` 的无歧义对照。
- 设置 → 书签：每行在 **URL 行末尾**显示「今日 X · 本周 Y · 共 Z」，没有记录显示「未打开」（不要放回分类路径与操作按钮之间，也不要单独占一列挤出 URL）。
- 设置 → **点击**（独立 tab）：顶部四块 `今日点击 / 本周点击 / 总点击 / 用过的书签`，下面是一张**全量**列表「已记录的书签」（总数 > 0 的都在，不截断前 10），支持搜索与排序（总次数 / 最近打开 / 今日次数），行尾 ↗ 直接打开书签。**不要再把它塞回「趋势」tab**：趋势讲的是「新增书签」，两者口径不同，混在一页会被读成同一套数据。
- 列表行尾「最近打开」用**精确时刻** `formatExactOpenedAt`：`今天 14:32:05` / `昨天 09:10:41` / `11-26 14:32:05` / `2025-11-26 14:32:05`（列宽 124px，`white-space: nowrap`）。`≤640px` 隐藏「今 / 周 / 共」保留名称与时刻；数据来自 `clickStats.lastAt`，不需要事件流。
- 清空入口在**标题行右侧**（`当前占用 609 B · 清空统计`，ghost 小按钮 + `v-tooltip` 说明），底部不再单独占一块危险区域；点按钮仍走 `ConfirmDialog` 二次确认。这一行用 `.panel-header-row` 并**必须保留 `padding-right: 40px`**：设置弹窗的 `.modal-close-btn` 绝对定位在右上角（`top/right: 16px`、30px 宽），不留出这段间距时右侧按钮会被 X 压住。
- 点击列表**不再单独做「最近打开」区块**（那只是同一批数据按 `lastAt` 的前 5 条）；需要看最近就切排序。也**不要在统计页放「编辑」入口**：这个页面的动作只有看走势和打开书签。
- 列表用 `useIncrementalRender`（60 行/批，`scrollRootRef: settingsContentRef`，`activateWhen: activeTab === 'clicks'`），不要一次渲染几百行图标。
- 全库汇总走 `src/utils/clickStats.js` 的 `getClickTotals(state, now, { top, recent })`（今日/本周/总/`tracked`/`top[]`/`recent[]`），`useClickStats().totals` 与 `.statsBytes` 是响应式封装；不要在组件里自己遍历 `state.stats`。清空走 `useClickStats().clearStats()`（保留 `deviceId`）。
- 「最常用」每行可点开**按天走势**：最近 90 天，缺数据的天补 0 保证等距；0 次不画柱（画 1px 基线会变成噪音），峰值柱高亮；摘要一行给「峰值日 · N 次 / 有记录 N 天 / 近 90 天共 N 次 / 自 N 起记录」。数据走 `getDailySeries(entry, { days, now })`。
- **只有天粒度，没有小时**：想看“某个时段（如晚上 8 点）”需要另加 24 格时钟桶 `h`，当前没做；历史也补不回来。
- 时间文案统一用 `formatLastOpenedAt(ms, now)`（刚刚 / N 分钟前 / N 小时前 / N 天前 / 日期），不要在组件里各写一份。
- **不做全库点击趋势图**（趋势 tab 的柱状图仍只画「新增书签」）：全库点击从功能上线才开始积累，前期几乎是空图；单书签的 90 天走势已经够回答“什么时候用得多、后来怎么冷下来”。
- 书签详情弹窗（`NavBookmarkEditModal`）：标题下方一行 `今日 X · 本周 Y · 共 Z 次`，总数 0 时不显示。
- 排序（默认 / 打开次数 / 最近打开）与「从未打开」放在「书签管理」**标题行右侧**，与「新增」同组；**不要放回搜索工具栏**——两个控件会把搜索框压窄。
- 排序与筛选只作用在分类分组**内部**，保留吸顶 header、增量渲染、搜索与分类筛选。
- `≤900px` 隐藏行内统计，避免挤压书签名称与 URL。

### 注意

- localStorage 写失败（隐私模式 / 配额满）只 `console.warn`，**绝不能影响打开网页**。
- **「今日 / 本周」按调用时刻的 `Date.now()` 计算**，`useClickStats` 里的 `dayKey` 只是跨天触发器（每分钟轮询 + `focus` / `visibilitychange` + 每次 `recordClick` 各校准一次）。不要退回"缓存一个 `now` ref 再传给 `getClickSummary`"的写法：零点后最多一分钟内会按昨天算，且当天那次点击会被 `key <= todayKey` 排除出「本周」。只有本地**日期变化**才更新 `dayKey`，不要每分钟都换值（会把列表派生数据换成新数组，打断增量渲染并丢掉滚动位置）。
- 多 tab 通过 `storage` 事件同步；同一刻点击可能丢 1 次（读改写竞争）。
- 清除站点数据会丢失未上传的统计（上传是第二阶段）。

### 相关文件

| 文件 | 作用 |
|------|------|
| `src/utils/clickStats.js` | 纯函数：日期键、自然周、记账、口径汇总、裁剪、容错解析 |
| `src/composables/useClickStats.js` | 模块级响应式状态、持久化、`storage` 跨 tab 同步、60 秒跨天刷新 |
| `src/components/NavCard.vue` / `BookmarkCard.vue` | 点击计数 + 卡片 tooltip |
| `src/components/NavSettingsModal.vue` | 书签行统计、打开次数/最近打开排序、从未打开筛选；「点击」tab（汇总 / 全量列表 / 90 天走势 / 清空） |
| `tests/click-stats.test.js` | `npm run test:clicks` |
| `docs/plans/2026-11-18-click-stats-design.md` | 设计稿与最终实现的差异记录 |

## 书签打开历史（本地）

与「书签点击统计」互补：统计回答**打开过几次**（按书签聚合），打开历史回答**什么时候打开了哪个**（按事件流水）。**纯本地：只写 localStorage，不上传 D1、不发请求、不做跨设备同步。**

### 与点击统计的分工（不要合并存储）

| | 点击统计 `bookmarkClickStats` | 打开历史 `bookmarkOpenHistory` |
|---|---|---|
| 粒度 | 按书签聚合 + 每天次数桶 | 每次打开一条 `{ id, at }` |
| 容量 | 日桶永久保留，累计不裁剪 | 最近 2000 条，超出淘汰最旧 |
| 用途 | 卡片 `今天·总计` 胶囊、设置 → 点击 | 右下角悬浮钮打开的按天时间线 |

- 合并会互相拖累：事件流有 2000 条上限，用它当唯一数据源会让「共 N 次」随截断越用越小；两者的保留策略天然冲突。
- **写入统一走 `src/composables/useBookmarkOpen.js` 的 `recordBookmarkOpen(id)`**：内部同时写统计和事件，新增记录点只调它，不要分别调两个 composable。

### 记账口径

- 与点击统计同一调用点：`NavCard.handleCardClick`、`BookmarkCard.handleClick` 的非编辑分支。
- 从历史视图里点条目再打开**也会再记一条**（那是真实打开，卡片胶囊同步 +1）。
- 登录与未登录都记录；访客的轨迹只留在访客自己的浏览器。

### 存储

`localStorage['bookmarkOpenHistory']`：

```js
{ v: 1, events: [{ id: 9001, at: 1763456000000 }] }  // 末尾为最新
```

- 约 30 字节/条，2000 条约 60KB；写失败（隐私模式 / 配额满）只 `console.warn`，不影响打开网页。
- 已删除的书签按**当前书签集**在渲染时过滤（id 找不到就跳过），避免点开不存在的条目。

### 界面（内联视图，不是弹窗）

与标签筛选/站内搜索同构：结果直接渲染在 `content-section`，**不使用 BaseDialog**。

- **右下角悬浮圆钮**（`.open-history-fab`，`fixed; right/bottom: 24px`），挂在 `NavItemView`，`needsLogin` 时不渲染；点击**切换**历史视图（激活时钮变主色实心、`aria-pressed="true"`）。
- 历史视图 = `OpenHistoryPanel`：顶部上下文栏「最近打开 · 共 N 条 · M 个书签 · 只记录最近 2000 次打开」（上限取自 `OPEN_HISTORY_MAX_ENTRIES`，不要硬编码）+「清空历史」+「退出」；下方按天分组时间线，组头「今天 / 昨天 / M月D日 / YYYY年M月D日」+ 条数，行 = `LazyIcon` + 名称 + `HH:MM:SS`，点行在新标签打开。
- 清空走 `ConfirmDialog` 二次确认；空态「还没有打开记录」。
- 列表用 `useIncrementalRender`（60 行/批，滚动根为视口；组件挂载后 `nextTick(setup)` 建立观察器）。

### 视图互斥（必须遵守）

`openHistoryActive` 是第三种内联视图状态，与搜索 / 标签筛选 / 分类浏览互斥：

- 进入历史：清空搜索与标签、`animationKey++`、回顶部；菜单不高亮（`active-menu`/`active-sub-menu` 传 `null`，`activePath` 返回 `[]`）。
- 退出历史（点钮 / 「退出」/ 选菜单 / 搜索 / 点标签）：恢复分类浏览并回顶部。
- 历史视图期间：标签行隐藏（`!searchResults && !openHistoryActive`）、禁用卡片拖拽（`canReorder` 加 `!openHistoryActive`）、`currentBookmarks` 返回 `[]` 以跳过死链检测等副作用。
- 悬浮钮 `z-index: 150`（高于内容、低于弹窗遮罩 10000）。

### 相关文件

| 文件 | 作用 |
|------|------|
| `src/utils/openHistory.js` | 纯函数：事件校验、追加、2000 条裁剪、按天分组、时刻/日期标签、容错解析 |
| `src/composables/useOpenHistory.js` | 模块级响应式状态、持久化、`storage` 跨 tab 同步、60 秒跨天刷新 |
| `src/composables/useBookmarkOpen.js` | 统一写入入口：一次写统计 + 历史 |
| `src/components/OpenHistoryButton.vue` | 右下角悬浮切换钮（纯触发器，不承载列表） |
| `src/components/OpenHistoryPanel.vue` | 内联时间线：上下文栏 / 按天分组 / 增量渲染 / 清空确认 |
| `src/views/NavItemView.vue` | `openHistoryActive` 状态、视图互斥、挂载钮与面板（`!needsLogin`） |
| `tests/open-history.test.js` | `npm run test:history` |

## 故障排查：白屏问题

Nav 模式（`displayMode === 'nav-item'`）白屏通常由以下原因导致：

### 1. 缺少 composable 的 import

**症状**：控制台有 `useXXX is not defined` 或 `useXXX is not a function` 错误。

**原因**：组件调用了某个 composable（如 `useMenuReorder`）但没有 import 它。

**预防**：
- 重构时删除函数调用后，确保同步删除 import 语句
- 新增 composable 调用后，确保添加对应的 import
- 使用 `npm run build` 验证构建成功（构建时会更严格检查）

**检查方法**：
```bash
# 构建时会暴露缺失的 import
npm run build
```

### 2. 运行时错误静默失败

**原因**：部分错误在开发模式被 Vite 忽略，但生产构建会拒绝。

**预防**：
- 开发时经常用 `npm run build` 检查
- 关注开发服务器控制台的 Warning 和 Error

### 3. 循环依赖

**症状**：构建警告 `Circular chunk`，可能导致运行时异常。

**原因**：组件 → composable → 组件形成了循环引用。

**检查**：查看 `vite.config.js` 中的 chunk 分割配置是否合理。

### 快速恢复

如果遇到白屏，先尝试：
```bash
# 清除浏览器缓存（尤其 localStorage）
# 或者按 F12 打开控制台检查错误

# 重启开发服务器
npm run dev
```

## 数据库（Cloudflare D1）

```bash
# 创建新的 D1 数据库
npm run db:create

# 初始化本地数据库
npm run db:init:local

# 初始化远程数据库
npm run db:init:remote

# 已有库补写 publicMode='true'（幂等，不覆盖已有的 false）
npm run db:seed:public:remote
```

- `schema.sql` 是**纯 DDL**（建表 + 索引，`IF NOT EXISTS`），不含任何数据；`db:init:*` 会再执行 `migrations/006_seed_public_mode.sql`。
- 生产部署可以**全程走 Cloudflare 控制台**（D1 Console 粘 `schema.sql` + seed，Pages 走 Git 集成，绑定与变量在 Dashboard），CLI 仅为可选项；详见 README《部署》。
- 数据迁移/恢复：应用内 JSON 导入已保留 `tags`/`notes`/`is_private`/`description`/时间戳；整库迁移优先 `wrangler d1 export`，不要指望 `schema.sql` 带数据。
- `npm run test:import` / `npm run test:schema` 分别锁定导入字段保留与 schema 契约。

## NavSettingsModal 设置弹窗 UI 设计

`src/components/NavSettingsModal.vue` 是导航站模式的设置弹窗，包含以下 UI 设计决策：

### Sidebar 布局

| 属性 | 值 | 说明 |
|------|-----|------|
| 展开宽度 | `150px` | 固定宽度，`flex-shrink: 0` |
| 折叠宽度 | `52px` | 仅图标模式，隐藏文字和 footer |
| 折叠按钮 | sidebar-header 内"设置"标题旁 | `◀` / `▶` 图标切换 |
| 折叠持久化 | `localStorage` key `navSettingsSidebarCollapsed` | 跨会话保存 |

### 关闭按钮

- X 关闭按钮位于 modal **右上角**（`position: absolute; top: 16px; right: 16px; z-index: 10`）
- 样式沿用原 `.sidebar-close`（hover 变红色）

### 书签 Tab — 粘性分类分组

书签列表按 `category_id` 分组渲染，每组上方有分类 header：

- **分组逻辑**：`groupedBookmarks` computed 按 `categoryFlatList` 顺序排序，无分类的书签归入"未分类"
- **粘性 header**：`.bookmark-group-header { position: sticky; top: 0; z-index: 1 }`，滚动时当前分类 header 固定在顶部
- **header 内容**：左侧彩色竖条（`3px var(--accent)`）+ 分类名 + 数量 badge
- **书签项**：`padding: 10px 14px`，无缩进

### 相关状态

```javascript
// 书签 tab 状态
const bookmarkSearch = ref('')           // 搜索关键词
const bookmarkCategoryFilter = ref(null) // 分类筛选
const selectedBookmarks = ref(new Set()) // 批量选中
```

### 注意事项

- 曾尝试 collapsed-groups-bar + IntersectionObserver/scroll 自动折叠功能，因效果不理想已移除
- 如需重新实现自动折叠，建议使用 `IntersectionObserver` 监听每组末尾的 sentinel 元素
- 折叠状态不保存到 localStorage（临时浏览偏好）

### 菜单 Tab — 分类管理（宽屏两列 + 单编辑会话 + 显式保存）

菜单 Tab 由 `src/components/settings/MenuSettings.vue` + 递归行 `MenuCategoryRow.vue` + 右栏 `MenuDetailPanel.vue` 实现，交互与导航栏菜单同源：

| 视口 | 布局 | 编辑入口 |
|------|------|----------|
| > 1100px | 两列：`grid: minmax(0,1fr) 340px`，左树 + 右详情 | **只有右栏表单**（双击行 / `⋯` 重命名 = 聚焦右栏字段） |
| ≤ 1100px | 单列（`.menu-detail` 不渲染） | 行内编辑（Enter 保存、Esc 取消、blur 保存） |

**单编辑会话（核心约束）**

- 同一时刻只有一个草稿：`draft = { id, name, description, savedName, savedDescription }`，`dirty` 由草稿与基线比较得出。
- 一次保存 = **1 次** `PUT /api/categories/:id`，body 同时带 `name` + `description`（后端单条 UPDATE）。
- 同一分类里名称和描述一起改 → 一次请求原子提交；**不同分类不能同时改**：dirty 时点另一行 / 另一行的「重命名」，弹三选一 `取消 / 放弃更改 / 保存并切换`。
- 关闭设置弹窗（× / 遮罩）时 dirty → 三选一 `取消 / 放弃更改 / 保存并关闭`；保存失败**不关闭**、草稿保留。
- 处置串行（`resolving` 门闩），连点两行不会弹两个确认框。

**失败闭环（不允许静默失败）**

| 场景 | 反馈 |
|------|------|
| 名称为空 | 字段下红字 + toast + 聚焦名称框，不写库 |
| 409 重名 / 服务端错误 | 红色 toast 显示服务端文案，草稿保留、按钮恢复 |
| 网络 / 401 | 回滚乐观更新 + 红色 toast；401 走登录框或「登录已过期」 |
| 选中分类被外部删除 | 自动选中第一条根分类 + `warning` toast「未保存的修改已丢弃」 |
| 自己删除当前分类 | 不重复提示（`expectedRemoval` 标记），清空会话 |

**其余**

| 功能 | 实现 |
|------|------|
| 创建分类 | `useBookmarks.addCategory`，弹窗复用 `CategoryCreateDialog`（根级 / 行内「新建子分类」） |
| 删除分类 | `useBookmarks.deleteCategory`，三选一（取消 / 查看并迁移书签 / 连同书签一起删除） |
| 同级拖拽排序 | 复用 `useMenuReorder`（与导航栏同一状态机），乐观更新 + `reorderItems('categories')` + 失败回滚 |
| 跨层级移动 | 拖拽落到不同父级只提示不写库；底部浮条「移动到其他分类…」打开共享 `MoveCategoryDialog` |

- **dirty 提示**：选中行显示小圆点，右栏底部显示「未保存」；搜索过滤不影响选中。
- **计数口径**：书签数走 `src/utils/categoryCounts.js`（含所有后代），与导航栏徽标一致；子分类数单独显示为 `N子`。
- **同级拖拽约束**：仅登录可用，搜索态禁用；跨父级松手不写库，浮条 8 秒自动消失。
- **高度**：`.settings-content.content-flush` 已 `overflow:hidden`，两栏内部各自滚动，禁止再套固定高面板（旧版两层滚动就是这么来的）。
- `categoryFlatList` 由 `MenuSettings` 内 `buildCategoryTree(categories.value).flatList` 派生，供书签 Tab 的分类下拉使用。

### 相关文件

| 文件 | 作用 |
|------|------|
| `src/components/settings/MenuSettings.vue` | 菜单 Tab：两列外壳、选中/草稿/保存、dirty 处置、搜索、拖拽、浮条 |
| `src/components/settings/MenuDetailPanel.vue` | 右栏详情：名称/描述草稿、父级 + 移动到…、位置、计数、新建子分类/删除、固定保存条 |
| `src/components/settings/MenuCategoryRow.vue` | 递归行：选中态、dirty 圆点、行内编辑、`⋯` 操作菜单、拖拽落点样式、键盘操作 |
| `docs/plans/2026-11-18-menu-tab-two-column.md` | 本次两列改造的计划与失败闭环清单 |
| `src/components/MoveCategoryDialog.vue` | 共享「移动到…」弹窗（`CategoryParentPicker` + 自身/后代/深度禁用 + 当前位置标记） |
| `src/components/CategoryParentPicker.vue` | 共享父分类列表：搜索、缩进、根选项置顶、禁用原因、当前位置 |
| `src/utils/categoryParents.js` | 纯函数：`buildParentOptions`（新建 / 移动两种模式） |
| `src/utils/categoryMove.js` | 纯函数：`getSubtreeHeight` / `canMoveToParent` |
| `src/utils/categoryCounts.js` | 纯函数：`buildCategoryBookmarkCounts`（含后代汇总） |
| `src/composables/useMenuReorder.js` | 同级拖拽状态机（导航栏与设置菜单共用） |

### 父分类选择（CategoryParentPicker）

「新增分类」与「移动到…」共用同一套父级列表，不再各写一份：

| 文件 | 作用 |
|------|------|
| `src/components/CategoryParentPicker.vue` | 搜索框 + `role="listbox"` 列表 + 根选项 + 缩进 + 禁用原因 + 当前位置；`v-model` 只承载父级 id（`null` = 根） |
| `src/utils/categoryParents.js` | `buildParentOptions(categories, { excludeId, currentParentId })` 生成 options |

规则：

- `excludeId` 为空（新建）：只拦深度，`depth >= 5` 置灰并写「已达最大层级（5 层）」。
- `excludeId` 有值（移动）：复用 `canMoveToParent`，拦自身 / 自己的子分类 / 子树过高。
- 搜索按完整路径匹配（`displayName`），**根选项不参与过滤**，始终置顶。
- 选项缩进 `10 + (depth + 1) * 14px`；右侧优先显示禁用原因，其次「当前位置」胶囊。
- 两个弹窗只负责各自外壳：新建有名称输入与提交按钮，移动有「当前：路径」脚注与移动按钮。
- **`categories` 必须传完整分类对象**（含 `name` / `parent_id` / `depth` / `position`），`buildParentOptions` 会重新建树；只传 `{ id, displayName }` 会在列表里渲染出一片空白行（导航栏 `categoryOptions` 曾如此）。

`CategoryCreateDialog` 原有的下拉触发器与 `.select-dropdown-fixed`（`z-index: 100001`）已随重构删除。

## Token 过期预检机制

`src/composables/useAuth.js` 实现了客户端 token 过期预检，在发起 API 请求前先判断 token 是否已过期，避免无效网络请求和意外的 401 登出。

### 实现方式

`apiRequest` 函数在 `fetch` 调用前插入预检：

```javascript
if (token.value && isTokenExpired(token.value)) {
  logout()
  throw new Error('Token expired')
}
```

### isTokenExpired 规则

| token 格式 | 类型 | 有效期 |
|-----------|------|--------|
| `timestamp.type.hash`（3段） | `long` | 30 天 |
| `timestamp.type.hash`（3段） | `short` | 30 分钟 |
| `timestamp.hash`（2段，旧格式） | 默认为 `short` | 30 分钟 |
| 其他格式 | - | 视为已过期 |

### 效果

- **token 有效**：正常发起请求，不受影响
- **token 已过期**：不发起网络请求，直接调用 `logout()` 清除本地 token，抛出 `Token expired` 错误
- **未登录（无 token）**：跳过预检，正常发起请求（服务端会返回 401，由后续逻辑处理）
- **token 格式异常**：视为已过期，直接登出

### 注意事项

- 预检逻辑与服务端 `functions/_middleware.js` 的 `validateToken` 保持一致
- 仅检查时间戳，不验证 hash（客户端没有 `JWT_SECRET`）
- 一处修改，全局生效：所有通过 `apiRequest` 发起的请求都会自动预检

## 删除操作确认

nav 模式所有删除操作（书签/分类）统一使用 `ConfirmDialog` 组件：

```javascript
const confirmed = await confirmDialog.value.open('确定要删除"xxx"吗？', '标题')
if (!confirmed) return
// 执行删除...
```

| 触发位置 | 操作 | 调用的 API |
|----------|------|-----------|
| 卡片详情弹窗 `NavBookmarkEditModal` → 底部删除按钮 | 删除书签 | `deleteBookmark(id)` |
| 设置 → 书签 tab → 行内删除按钮 | 删除书签 | `deleteBookmark(id)` |
| 设置 → 菜单 tab → 危险区域 | 删除分类 | `confirmDelete(id)` |

- `ConfirmDialog` 内嵌在调用的组件模板中（`<ConfirmDialog ref="confirmDialog" />`），通过 `ref` 调用 `open()`
- z-index 为 `99999`（定义在 `src/assets/main.css`），始终浮在所有弹窗之上
- 确认弹窗的 `message` 支持 `\n` 换行（`.dialog-message` 设置了 `white-space: pre-line`）

### 批量删除的作用范围（2026-12）

- 批量删除 / 移动 / 编辑只提交「当前可见且已选中」的书签 id：`src/utils/batchDeleteScope.js` 的 `pickVisibleSelectedIds(selectedIds, visibleIds)`。
- 选中集合必须跟随可见集合裁剪：nav 设置 → 书签 tab 在筛选/搜索变化时自动丢弃隐藏项（`watch(visibleBookmarks)`），关闭设置弹窗、切走书签页签时清空；默认风格编辑模式监听 `visibleBookmarkIds` 变化并调用 `removeMissingSelections`。
- 批量删除分类的确认框要给出真实影响范围：后代分类数 + 分类树内书签数（`collectCategoryScope` / `countBookmarksInScope`，私密书签同样计入）。
- 回归测试：`npm run test:batch`（`tests/batch-delete-scope.test.js`）。

### 清理空分类的判空规则（2026-12）

- 文件：`functions/api/cleanup-empty-categories.js`。空分类 = 分类自身及其所有后代分类都没有书签；书签计数 SQL 不按 `is_private` 过滤，**私密书签与公开书签同等计入**。
- **Map 键必须归一化**：`categoriesMap`、`bookmarksByCategoryId` 的键和查找值（`cat.id` / `cat.parent_id` / `bc.category_id`）统一用 `Number()` 转成正整数（`normalizeId`）。Map 是严格相等比较，数字 `1` 与字符串 `"1"` 会被当成两个键——子分类挂不到父分类上，父分类就会被判空，`DELETE FROM categories` 经外键级联把子树里的书签一起删掉。
- 历史坑：2025-11-14 之前（`a5c9d3c` 之前）用 `LEFT JOIN bookmarks ... WHERE b.id IS NULL` 按「无直属书签」判空，根分类没有直属书签时会连带清掉子分类和书签；现行实现已按子树判空。
- 回归测试：`npm run test:cleanup`（`tests/cleanup-empty-categories.test.js`，含字符串 `parent_id` 场景）。

## BaseDialog 通用弹窗

`src/components/BaseDialog.vue` 是 nav 模式的通用弹窗骨架，封装 System B 模式（`.dialog-overlay` → `.dialog-menu` → header/body/footer 三段式布局），通过 CSS 变量自动跟随主题。

```vue
<BaseDialog :show="showDialog" title="标题" max-width="520px" @close="showDialog = false">
  <p>自定义 body 内容</p>
  <template #footer>
    <button class="btn-secondary-sm" @click="showDialog = false">取消</button>
    <button class="btn-primary-sm" @click="handleSave">确定</button>
  </template>
</BaseDialog>
```

| Prop | 类型 | 默认 | 说明 |
|------|------|------|------|
| `show` | boolean | `false` | 弹窗可见性 |
| `title` | string | — | 弹窗标题 |
| `maxWidth` | string | `'440px'` | 面板最大宽度 |
| `bodyFill` | boolean | `false` | body 变为纵向 flex 容器，插槽内 `.is-grow` 区块吃剩余高度（见下） |

- **Slots**：default（body 内容区）、`header-meta`（紧贴标题右侧的附加信息，左对齐、单行省略）、`header-extra`（表头右侧、关闭按钮左侧的附加信息，右对齐且单行省略）、`footer`（底部按钮区）
- **CSS**：非 scoped，集中管理；依赖 `var(--nav-glass)`、`var(--nav-bg)`、`var(--nav-border)` 等主题变量
- **滚动锁**：打开时把 `body.style.overflow` 设为 `hidden`（模块级计数，多个弹窗嵌套时最后一个关闭才恢复），`.dialog-body` 与列表另加 `overscroll-behavior: contain`，避免滚轮/触摸透传到背后页面
- **不要**用于纯文字确认弹窗（用 `ConfirmDialog`）

| 弹窗用途 | 使用组件 | 示例 |
|----------|---------|------|
| 纯文字确认（删除/放弃等） | `ConfirmDialog` | 确认删除书签、确认放弃更改 |
| 带表单/列表内容的弹窗 | `BaseDialog` | 新增分类、移动到其他分类、标签重命名 |

### bodyFill：长列表弹窗别叠两层滚动

`.dialog-menu` 有 `max-height: 80vh`，`.dialog-body` 是 `overflow-y: auto`。如果 body 里再放一个**固定 `max-height` 的可滚动列表**，矮窗口下就会变成「body 滚动 + 列表滚动」两层滚动：列表底部连同下面的说明文字被 body 裁掉，滚轮在列表上滚的又是内层，看起来就是「列表显示不全」。

正确做法是让列表自己缩短，而不是让 body 滚动：

```vue
<BaseDialog body-fill ...>
  <div class="form-group-menu is-grow">   <!-- flex: 1 1 auto; min-height: 0; display: flex; flex-direction: column -->
    <label>父分类</label>
    <CategoryParentPicker fill max-height="240px" />
  </div>
</BaseDialog>
```

- `.dialog-body.is-fill { display:flex; flex-direction:column; min-height:0 }`，子项默认 `flex: 0 0 auto`，只有显式加 `.is-grow` 的区块参与拉伸。
- 高度链上**每一层**都要 `display:flex` + `flex: 1 1 auto` + `min-height: 0`（`CategoryParentPicker` 的 `fill`、`MoveCategoryDialog` 的 `.move-dialog` 都是为此）。
- `max-height` 参数退化为**上限**：宽屏下与原来一致；矮窗口下降为剩余空间，列表内部滚动。
- 列表保底 `min-height: 96px`，触底后由 `.dialog-body` 的 `overflow-y: auto` 兜底整体滚动，不会出现点不到的空白。
- 注意 `.picker-search` / `.picker-note` 必须 `flex: 0 0 auto`，否则会被压成 0 高。

## AI 功能

### 架构总览

```
用户操作 (Vue组件)
    ↓
useAI.js (composable) → 通过 apiRequest() 发请求（自动加认证头）
    ↓
Cloudflare Functions (functions/api/ai/*.js) → 8 个端点
    ↓
_shared.js (callOpenAI) → OpenAI 兼容 API (chat/completions)
```

前端不直接持有 API key，所有请求通过后端代理转发。

### 配置文件与环境变量

定义在 `wrangler.toml`（生产环境在 Cloudflare Pages 控制台设置）：

| 变量 | 说明 | 默认值 |
|------|------|--------|
| `OPENAI_API_KEY` | API key（**必须**，或在 UI 中填写） | - |
| `OPENAI_BASE_URL` | API 基础地址 | `https://api.openai.com/v1` |
| `OPENAI_MODEL` | 模型名称 | `gpt-4o-mini` |
| `OPENAI_AUTH_HEADER` | 认证 Header 名称 | `Authorization` |
| `OPENAI_AUTH_PREFIX` | 认证前缀 | `Bearer ` |

也支持通过 D1 的 `settings` 表存储（详见下方配置优先级）。

### 配置方式（双层优先级）

| 层级 | 配置途径 | 优先级 | 代码位置 |
|------|---------|--------|---------|
| **环境变量** | `wrangler.toml` / Cloudflare Pages 控制台 | **高** | `_shared.js:25` |
| **D1 数据库** | 设置页面 UI → `settings` 表 | 低 | `_shared.js:25` |

合并逻辑（`functions/api/ai/_shared.js:25`）：
```javascript
const apiKey = env.OPENAI_API_KEY || settings.secret_openai_api_key || ''
```

环境变量在前，`||` 短路求值，**环境变量完全覆盖 D1 设置**。

`settings.js` 保存时检查：如果对应环境变量已设置，拒绝写入 DB（`settings.js:85`）。UI 中锁定字段显示为灰色不可编辑。

### API 端点一览

全部文件位于 `functions/api/ai/` 目录：

| 端点 | 文件 | 方法 | 功能 | 调用 AI？ |
|------|------|------|------|-----------|
| `/api/ai/status` | `status.js` | GET | 检查 AI 是否启用（匿名仅返回 `success/enabled`，登录才返回 `source/baseUrl/model`） | 否 |
| `/api/ai/settings` | `settings.js` | GET | 读取 AI 配置（API key 返回空字符串） | 否 |
| `/api/ai/settings` | `settings.js` | POST | 保存 AI 配置到 D1 | 否 |
| `/api/ai/generate-description` | `generate-description.js` | POST | **生成单个书签描述** | 是 |
| `/api/ai/suggest-category` | `suggest-category.js` | POST | **推荐单个书签分类** | 是 |
| `/api/ai/batch-generate-descriptions` | `batch-generate-descriptions.js` | POST | **批量生成描述** | 是 |
| `/api/ai/batch-classify` | `batch-classify.js` | POST | **批量分类** | 是 |
| `/api/ai/verify` | `verify.js` | POST | 验证 API key 有效性（调 GET /models） | 是（调 models） |
| `/api/ai/proxy` | `proxy.js` | POST | 通用 OpenAI 代理转发 | 是 |

### 核心实现（_shared.js）

**`callOpenAI(env, { path, method, body, headers })`** (`functions/api/ai/_shared.js:55`):
1. 调用 `getAIConfig(env)` 合并环境变量 + D1 配置
2. 拼接 URL：`joinBaseUrl(baseUrl, path)` → `${baseUrl}/${path}`
3. 自动注入认证头（可配置 authHeader / authPrefix）
4. 非 2xx 响应时解析 error message 并 throw

**`getAIConfig(env)`** (`functions/api/ai/_shared.js:16`):
从 D1 `settings` 表读取 `secret_openai_api_key`、`ai_base_url`、`ai_model`、`ai_auth_header`、`ai_auth_prefix`，与环境变量合并。

### useAI composable

**引入**：
```javascript
import { useAI } from '@/composables/useAI'
const { aiEnabled, aiSource, ... } = useAI()
```

**响应式状态**：

| 状态 | 类型 | 说明 |
|------|------|------|
| `aiEnabled` | `Ref<boolean>` | AI 是否已启用（全局状态，模块级单例） |
| `aiSource` | `Ref<string>` | API key 来源：`'env'` / `'db'` / `'none'` |
| `aiApiKey` | `Ref<string>` | API key（前端存储仅用于显示） |
| `aiBaseUrl` | `Ref<string>` | 当前 base URL |

**方法**：

```javascript
// 检查 AI 状态
checkAIAvailability()         // → { success, enabled, source }

// 单条操作
generateDescription(name, url)       // → { success, description }
suggestCategory(name, url, description, categories)
// → { success, categoryId, reason }

// 批量操作
batchGenerateDescriptions(bookmarks)  // → { success, results[], successCount, failedCount }
batchClassify(bookmarks, categories)  // → { success, results[], successCount, failedCount }

// 配置管理
getAISettings()                // → { success, apiKey, baseUrl, model, authHeader, authPrefix, hasApiKey, lockedFields, customPromptDescription, customPromptDescriptionEnabled }
saveAISettings(settings)       // → { success }
verifyApiKey(apiKey, baseUrl, model) // → { success, valid, message }
```

所有方法通过 `apiRequest()` 发送（自动处理 token 过期、401 登出）。

### 前端组件与 AI 功能对应

| 组件 | 文件 | AI 功能 | 调用方式 |
|------|------|---------|---------|
| **BookmarkDialog** | `src/components/BookmarkDialog.vue` | 单条描述生成 + 分类推荐 | 点击"AI 生成"→ `generateDescription()`，点击"AI 推荐"→ `suggestCategory()` |
| **EditModeToolbar** | `src/components/EditModeToolbar.vue` | 批量操作入口 | 选中书签后点击"AI 生成"/"AI 分类"，打开对应 Batch 弹窗 |
| **BatchAIGenerateDialog** | `src/components/BatchAIGenerateDialog.vue` | 批量生成描述 UI | 逐个调 `generateDescription()` + `updateBookmark()` 实时保存，显示进度条 |
| **BatchAIClassifyDialog** | `src/components/BatchAIClassifyDialog.vue` | 批量分类 UI | 逐个调 `suggestCategory()`，支持自动应用 / 审核后应用 |
| **AISettings** | `src/components/settings/AISettings.vue` | 默认模式 AI 配置 | 调 `getAISettings()` / `saveAISettings()` |
| **NavSettingsModal** | `src/components/NavSettingsModal.vue` | 导航模式 AI 配置 | 同上，嵌入侧边栏设置 |
| **App.vue** | `src/App.vue` | 根组件 | 全局 `aiEnabled` 状态控制 AI 按钮显示/禁用 |

**Browser Extension**：`browser-extension/popup.js` 直接 `fetch` 后端 API，调用 `generate-description` 和 `suggest-category`。

### Prompt 机制

**描述生成**（`generate-description.js:22`）：

默认 Prompt 模板：
```
You are an assistant that generates concise and helpful descriptions for bookmarks/websites.
Name: {name}
URL: {url}
→ 1-2 句描述，max 100 词，语言与书籍名称一致
```

- temperature: **0.5**, max_tokens: **150**
- 支持**自定义 Prompt**（D1 中 `ai_custom_prompt_description`），用开关 `ai_custom_prompt_description_enabled` 控制
- 自定义 Prompt 可用变量：`{name}`、`{url}`
- 开关关闭或自定义 Prompt 为空时回退到默认 Prompt

**分类推荐**（`suggest-category.js:35`）：

默认 Prompt 模板：
```
Choose the most suitable existing category ID based on the bookmark information.
Name: {name}, URL: {url}, Description: {description}
Categories: {id}: {path}
→ 返回 JSON: {"categoryId": "...", "reason": "..."}
```

- temperature: **0.3**（更低，追求确定性）, max_tokens: **180**
- 用 `extractJson()` 正则 `/\{[\s\S]*\}/` 提取 AI 返回中的 JSON 对象
- 返回的 `categoryId` 通过 `Number.parseInt` 转为整数验证

**批量操作**：
- 逐个调用单条 API
- 描述生成间隔 **500ms**（`batch-generate-descriptions.js:105`）
- 分类间隔 **100ms**（`batch-classify.js:133`）

### 常见故障排查

| 错误信息 | 原因 | 排查方向 |
|---------|------|---------|
| `Access denied: please complete identity verification` | OpenAI 账号未绑定支付方式或被风控 | 登录 platform.openai.com → Billing 绑定信用卡；检查 Usage 是否有余额 |
| `401 Invalid Authentication` | API key 无效 | 检查 key 是否正确、是否过期；用 `curl Get /models` 测试 |
| `404 The model does not exist` | 模型名拼写错误或无权访问 | 检查 `OPENAI_MODEL` 配置（默认 `gpt-4o-mini`） |
| `Insufficient quota` | API 额度已用完 | OpenAI → Usage 查看额度/账单 |
| AI 按钮灰色不可点击 | AI 未启用 | 调用 `checkAIAvailability()` 检查状态；配置 API key |
| settings 输入框灰色锁定 | 对应字段已通过环境变量配置 | 修改 wrangler.toml / Cloudflare Pages 控制台 |
| AI 返回速度慢 | 网络延迟或模型响应慢 | 检查 `baseUrl` 是否为国内可直连地址；考虑使用 `gpt-4o-mini` 而非 `gpt-4o` |

## 统一图标获取模块（useIcon）

`src/composables/useIcon.js` 是所有界面（nav 模式卡片、编辑弹窗、设置书签列表、标签页）**共享的图标获取唯一入口**。各界面不再各自对接图标源，只调用两个函数：

```javascript
import { getIconUrl, handleIconError } from '@/composables/useIcon'

// 模板中绑定
<img v-if="getIconUrl(bookmark)" :src="getIconUrl(bookmark)" @error="handleIconError(bookmark)" />
// getIconUrl 返回空字符串时显示字母图标兜底
```

### 获取优先级

```
① bookmark.icon（自定义，存在 D1）—— 除非已被标记"失效"（见下）
② 启用的图标源链，按优先级依次尝试
③ 全部失败 → 字母图标
```

### 共享失败记忆（localStorage `bookmarkIconSourceMemory`）

- 模块级 `reactive(Map)`，key = `String(bookmark.id)`，value = **源 id**（或 `null` = 已耗尽）
- 所有界面共用一份进度：A 界面失败切换源后，B 界面直接用记忆的源，不再各自从头遍历
- 已耗尽（`null`）**不持久化**，刷新后重新探测；成功记忆跨刷新保留
- 记忆的源失效/被禁用时自动回落到第 0 个启用的源重试

### 自定义 icon 失效自动回退（方案 A）

`src/composables/useIcon.js` 实现"自定义图标死链自动回退源链"：

- `customIconBroken`（`reactive(Map)`，key = bookmark.id，value = **失败的自定义 icon URL**），持久化到 localStorage `bookmarkCustomIconBroken`
- `getIconUrl`：仅当 `bookmark.icon` 存在**且未被标记失效**时使用它；该 URL 已被标记失效 → 自动回退源链
- `handleIconError`：带自定义 icon 的书签加载失败时，该 URL 尚未标记 → 标记失效并返回；已标记 → 走正常源链切换
- **标记绑定 URL 而非布尔值**：用户改新 icon URL → 立即恢复正常；清除 icon → 走源链，标记不再阻塞
- 不改数据库字段；想彻底清掉仍用「清除图标」或「批量清除」

### 已接入界面

| 文件 | 说明 |
|------|------|
| `src/components/NavCard.vue` | nav 卡片 |
| `src/components/NavBookmarkEditModal.vue` | 编辑弹窗 header 图标 + 图标URL字段（清除/重新获取） |
| `src/components/NavSettingsModal.vue` | 书签 tab 列表 + 趋势 tab 时间轴 |
| `src/components/TagManagement.vue` | 标签 tab 展开书签列表 |

`NavSearch.vue` 曾有过一套独立的搜索图标逻辑（`searchIconSourceIndexes`/`getSearchResultIconUrl` 等），搜索结果显示已移交 `NavCardGrid` 渲染后即为死代码，已删除。

### 注意

- 模块在文件加载时调用 `useSettings()`（模块级单例，无生命周期钩子，可在模块作用域安全调用）
- `proxyUrl`（代理）目前**只用于"测试图标源"**，实际图标加载不走代理
- `resetIconMemory()` 可清空源记忆与失效标记（当前未接 UI）

### favicon.im 占位图自动回退（方案 A）

favicon.im 对**无公开 favicon 的域名**默认返回其专属占位图（HTTP 200），浏览器 `onload` 成功 → 回退链永不触发，卡片会一直显示占位图。解决方案：

- favicon.im 默认 URL 模板改为 `https://favicon.im/{domain}?throw-error-on-404=true`
- 无真实图标时 favicon.im 返回 **HTTP 404** → 触发 `handleIconError` 现有回退链 → 自动切到下一源
- 该模板同时是 `defaultIconSources` 与 `mergeIconSources` 自动升级的基准：老用户 localStorage 里存的旧版 `https://favicon.im/{domain}` 会在模块加载时被升级
- **勿将 URL 模板改回不带参数版本**，除非有意恢复"占位图不回退"行为

### 测试图标源结果预览

两处测试界面（`NavSettingsModal.vue` 表格、`AppearanceSettings.vue` 卡片）除文字状态外，还展示**真实获取到的图标**：

- 表格：新增"图标"列（源列右侧）；卡片：源名称右侧图标区
- 用 `getPreferredIcon(result)` 选择展示源：**直连成功优先**，直连失败才用代理图标；都失败显示 `–`/无
- 图标下方/旁带来源角标（`直连`/`代理`）
- 图标按测试时实际尺寸渲染（`width/height` 单独存储，不占 `size` 字符串），`max-width/max-height: 48px` 防撑爆布局；加载失败时用内联 `@error` 隐藏
- 直连/代理测试仍为串行、各自记录耗时，展示层只是额外选一个快照

### 清除图标缓存（refreshBookmarkIcon）

- 点击编辑弹窗「清除图标缓存」调用 `refreshBookmarkIcon(id)`：清空该书签的源记忆/失效标记，并写入**刷新戳**（localStorage `bookmarkIconRefreshStamp`）
- `getIconUrl` 为带刷新戳的书签源 URL 追加 `?t=<戳>`，URL 变化绕过浏览器 HTTP 缓存 → 发起**真实重新请求**
- 机制是"清缓存"而非"主动抓取保存"：编辑弹窗头部图标因 URL 变化立即重新请求；卡片页下次显示时也用带戳 URL 获取最新
- 戳持久化：刷新后卡片的源 URL 保持带戳，首次新鲜加载后被浏览器缓存，不再反复请求；再次点击清除缓存才更新戳
- `resetBookmarkIconMemory(id)` 只清空记忆不加戳（可用于纯重置场景）

## 图标懒加载（LazyIcon + useIncrementalRender）

所有图标展示界面统一懒加载，**图标进入视口附近（rootMargin 200px）才发起请求**，加载成功后立即显示，无需刷新页面。

### LazyIcon 组件（`src/components/LazyIcon.vue`）

- 图片级懒加载：默认 slot 传入 `<img>`，组件在元素进入视口前不渲染 slot，避免一次性为所有书签并发请求图标
- `size` prop 指定占位盒尺寸（卡片 40 / 书签列表 24 / 趋势 20 / 标签 20），`display: inline-flex` 居中，不破坏各界面原有布局
- 触发一次即断开 observer，图标保持显示；失败换源仍由 `useIcon` 的响应式记忆驱动 `:src` 变化

```html
<LazyIcon v-if="bm.url && getIconUrl(bm)" :size="24">
  <img :src="getIconUrl(bm)" alt="" @error="handleIconError(bm)" />
</LazyIcon>
<div v-else class="letter-icon">{{ bm.name.charAt(0) }}</div>
```

### useIncrementalRender composable（`src/composables/useIncrementalRender.js`）

行级增量渲染，用于大列表（设置→书签 tab、趋势 tab）：

- 把分组列表**扁平化为行数组**（`{type:'header'}` / `{type:'bookmark'|'item'}`），每批渲染 60 行，哨兵元素进入滚动容器附近（rootMargin 300px）时继续加载下一批
- 参数：`rows`（computed）、`scrollRootRef`（滚动容器 ref，趋势用 `settingsContentRef`）、`activateWhen`（getter，tab 激活时初始化 observer）
- 返回 `{ sentinelRef, rendered, hasMore }`；`rendered` 用于 `v-for`，`sentinelRef` 绑定哨兵 `<div ref="..." class="bookmark-load-more">`
- 列表数据变化自动重置为首屏并重建观察器，组件卸载时断开

### 各界面懒加载情况

| 界面 | 图片级（LazyIcon） | 行级分批 |
|------|-------------------|---------|
| 主页卡片网格（NavCard） | ✅ | —（按分类只渲染当前） |
| 设置→书签 tab | ✅ | ✅（60/批，root=列表滚动容器） |
| 设置→趋势 tab 时间轴 | ✅ | ✅（60/批，root=内容滚动容器） |
| 设置→标签 tab 展开书签 | ✅ | — |
| 编辑书签弹窗 header | —（单个书签，本就即时） | — |

### 注意事项

- `LazyIcon` 依赖 `useIcon.getIconUrl`，图标 URL 计算与懒加载解耦：懒加载只决定**何时**渲染 `<img>`，URL/失败切换仍由 `useIcon` 统一管理
- 书签/趋势两个大列表同时启用"行级分批 + 图片级懒加载"：分批控制 DOM 数量，懒加载控制图标请求时机

## 自建图标代理（/api/icon-proxy）

`functions/api/icon-proxy.js` 提供自建 favicon 抓取端点，用 Cloudflare 原生 `HTMLRewriter` 解析目标站点真实图标，不依赖第三方图标服务。

### 端点行为

```
GET /api/icon-proxy?url=<目标网站完整URL，URL编码>
```

| 输入 | 行为 |
|------|------|
| 白名单内且非私网的站点 | 抓取首页 HTML，解析 `apple-touch-icon` → `link[rel~=icon]` → 回退 `/favicon.ico`，返回图片（image/*） |
| host 不在白名单 / 字面私网地址 / 非 80·443 端口 | 404（不发起出站请求） |
| 无图标 / 抓取失败 | 返回 404，前端自动回退到下一个图标源 |
| 缺 `url` 参数 | 返回 400 |
| 非 http/https scheme | 返回 400（防 SSRF） |

### 关键实现点

- **HTMLRewriter 流式解析**：用 `transformed.body.getReader()` 流式读取，找到 icon 链接或读到 64KB 上限即 `reader.cancel()` 终止，避免下载完整 HTML 页面
- **两跳请求**：第一跳抓首页 HTML 解析 link，第二跳抓图标图片，串行执行
- **缓存**：用 `caches.default` 缓存响应（`Cache-Control: public, max-age=86400, s-maxage=86400`），同一 URL 第二次起命中缓存不再出站
- **出站超时**：第一跳有 5 秒 `AbortController` 超时
- **SSRF 防护**：仅允许 http/https；目标 host 必须是**匿名可见书签中出现过的域名**（Cache API 缓存 10 分钟）；拒绝字面私网/回环/链路本地 IPv4 与 IPv6（含 `::ffff:` 映射）、`localhost` / `.local` / `.internal`、非 80/443 端口；解析出的图标地址与每一跳重定向同样依次校验（`redirect: 'manual'` 逐跳验证 Location）
- **响应上限**：图标正文 ≤512KB，`Content-Length` 超限直接拒绝，流式读取超限中止，均返回 404
- **私密模式**：`publicMode !== 'true'` 时白名单直接为空，匿名一律 404

### 前端接入

- 作为第 6 个图标源（`useSettings.js` 的 `defaultIconSources`），默认 `enabled: false`，用户手动开启
- URL 模板：`/api/icon-proxy?url={url}`，`{url}` 占位符在 `parseIconSourceUrl` 中被替换为 `encodeURIComponent(url.href)`
- 老用户 localStorage 已有 `iconSources` 时，`mergeIconSources()` 会补充缺失的默认源
- **注意**：两处图标源测试函数（`NavSettingsModal.vue` 的 `handleTestAll`、`AppearanceSettings.vue` 的 `testIconSource`）都必须单独替换 `{url}` 占位符，不要只替换 `{domain}`/`{origin}`

### 已知限制

- 该端点出站请求走 Cloudflare 服务器网络：**境外站（github、google 等）CF 可直连，国内站（百度等）CF 访问不稳定**，与本地 dev 环境的网络情况相反
- 本地 dev 环境下 `functions/` 由 wrangler pages dev 运行，出站走本机网络（google 被墙则抓取失败）
- 图标命中率不如三方服务的场景，由现有回退链（favicon.im、icon.horse 等）兜底
- 白名单只含**匿名可见**书签域名：私密书签不会使用自建代理，会回退到其它图标源

## 网页元数据获取（/api/fetch-metadata）

编辑/新增书签弹窗的「自动获取标题与描述」：后端 `functions/api/fetch-metadata.js`，前端封装 `src/utils/pageMetadata.js`。

- **接口要求登录**：`/api/fetch-metadata` 不在 `PUBLIC_READ_PATHS`，未登录返回 401。前端 `pageMetadata.js` 直连 `fetch` 不会自动带头，因此从 `localStorage.authToken` 读取并附加 `Authorization: Bearer`（带 `typeof localStorage` 守卫，保证 Node 测试可导入）。
- **401 两类分流**：会话类错误（`Unauthorized` / `Token expired` / `Invalid token` / `Invalid token format`）→「登录已过期，请先登录」；目标网站登录墙的 401 → 透传后端文案「页面需要登录，无法自动获取」。
- **只读 `</head>` 就停**：标题/描述都在 head 前几 KB。**禁止改回 `await response.text()` 整页读取**——大页面/限速站（如 tophub.today 首页 1.29MB、约 18KB/s）整页下完要 14s 以上，会先撞 10s 超时而失败。
- 流式读取上限 256KB；命中 `</head>` 立即 `reader.cancel()`，剩余页面不再下载。
- 超时：后端 10s（`AbortSignal.timeout`），前端 15s 兜底并提示「获取超时」。
- 错误分级：超时 504、目标站非 2xx 502、非网页（PDF/JSON/图片）415、网络/TLS 502、被重定向到登录页 401「页面需要登录，无法自动获取」（按 `response.url` 最终地址 + `accounts./login` 等特征判断，跳转后不读正文）。
- 无元数据（返回 200 但 title/description 为空）由前端提示「未找到标题或描述（页面可能由 JS 渲染）」；实测 biji.com 为 Vue 空壳、飞书 miaoda 为登录墙。
- 结果归属：请求按发起时的书签（id + URL）绑定；弹窗关闭后结果暂存，重开同一书签且字段为空时自动填入，不会误填到别的书签。只填入空字段。
- 空字段预判：名称和描述**都已有内容**时，点击直接提示「名称和描述都已有内容，无需获取」，不发请求；任一为空仍会抓取（名称空时用来补标题）。
- 入口位置：按钮固定在 **URL 行右侧**（它是「从这个网址读取」的锚点，且同时填名称），文字「获取」/「获取中」，图标用云下载、**不要用环形箭头**（图标 URL 行的 ⟳ 是刷新图标缓存，两者图标相同会混淆）；描述标题行的「AI 生成」是另一种动作（LLM 生成、覆盖），不合并。
- **JS 跳转页抓不到**：如 `https://www.baidu.com` 对非浏览器客户端返回「JS 跳转到 http」的小页面（无 title），浏览器能打开但抓取端没有元数据，属站点反爬行为，不是超时问题。
- 单测：`npm run test:meta`（客户端超时/错误映射 + 后端协议校验、超时、非 2xx、非网页、提前停止）。

## v-tooltip 自定义指令

`src/directives/tooltip.js` 提供全局 `v-tooltip` 指令，替换原生 `title` 属性的延迟、不可样式化、移动端无效缺陷。

### 用法

```vue
<!-- 静态文本 -->
<button v-tooltip="'添加书签'">+</button>

<!-- 响应式变量（\n 换行） -->
<button v-tooltip="hoverTitle">info</button>

<!-- 条件显隐（空值 no-op） -->
<div v-tooltip="shouldShowTitle ? hoverTitle : ''">卡片</div>
```

| 场景 | 行为 |
|------|------|
| 空字符串 / undefined | 不显示 tooltip |
| 多行文本 | `white-space: pre-line` 支持 `\n` 换行 |
| 窗口边缘 | 自动翻转避免溢出视口 |
| 页面滚动 | 自动隐藏 |

### 实现要点

- **单例元素**：首次显示时创建 `.app-tooltip` 并 append 到 `document.body`，避免 stacking context 裁剪
- **事件委托**：mounted 时挂 mouseenter/mouseleave，滚动时统一隐藏
- **样式**：`.app-tooltip` 在 `src/assets/main.css` 末尾，用 CSS 变量跟随主题，`z-index: 100000`（高于 ConfirmDialog 的 99999）
- **注册**：`src/main.js` 通过 `app.directive('tooltip', tooltipDirective)` 全局注册

### 已迁移组件

| 组件 | 替换数量 |
|------|---------|
| `EditModeToolbar.vue` | 14 处静态 title |
| `CategoryTreeItem.vue` | 6 处操作按钮 |
| `SearchBar.vue` | 3 处（清除/过滤/关闭结果） |
| `NavSearch.vue` | 2 处（搜索按钮 + 动态搜索范围） |
| `NavBar.vue` | 1 处（切换风格按钮） |
| `NavCard.vue` | 2 处（条件 hover 信息 + 查看详情） |

**注意**：`SearchBar.vue` 的 `:title="engine.name"`（搜索引擎名）和 `NavBar.vue` 的 `:title="menu.description"`（菜单描述）仍保留原生 title，未迁移。
