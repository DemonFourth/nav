# 公开 API 暴露面收敛设计（2026-12-08）

## 1. 背景与目标

匿名访问目前可以拿到远超「浏览公开书签」所需的信息：

- `/api/settings` 返回全部非 `secret_` 设置（含 AI prompt、AI 认证头/前缀、设置页偏好）；
- `/api/ai/status` 返回内部 AI 网关地址与模型名；
- `/api/fetch-metadata`、`/api/icon-proxy` 可被任何人当作免费出站抓取代理；
- 分类隐私不级联：私密分类下的书签/子分类只要自身没标私密就会公开；
- `publicMode` 缺省为公开（配置行缺失 = 公开），fail-open。

目标：**公开 API 只承担「公开书签 / 分类浏览」**，敏感配置与出站能力收口；同时保持访客界面与现有功能零变化。

## 2. 范围

### 2.1 本轮实施

| # | 项 | 类型 |
|---|---|---|
| 1 | `/api/ai/status` 未登录只返回必要字段 | 后端 |
| 2 | `/api/settings` 未登录只返回外观白名单 | 后端 |
| 3 | `/api/fetch-metadata` 移出公开名单 | 后端（+前端小提示） |
| 4 | `/api/icon-proxy` 域名白名单 + 私网拦截 + 大小上限 | 后端 |
| 5 | 分类隐私级联（bookmarks / categories / bootstrap / 查重） | 后端 |
| 6 | 新建时默认继承私密（书签 / 子分类） | 前端 |
| 7 | `publicMode` 缺省改为私有（fail-closed） | 前后端 + 上线顺序 |

### 2.2 本轮不做（已拍板）

- `notes` 保持公开，不做接口改动；
- token 吊销（版本号 / 退出所有设备）暂缓；
- **代码层限流移出本轮**；改为零代码运维项：确认 KV 绑定 + 用 Cloudflare 速率限制规则挡 `/api/login`；
- 书签/分类公开本身、CORS `*` 保持不动（扩展依赖）。

## 3. 与 2026-08-13 旧设计稿的关系

`docs/superpowers/specs/2026-08-13-api-security-hardening-design.md` **不被采用**，原因有据可查：

1. 仅由 commit `7e06408` 一次性加入，提交说明是无关的「数据加载失败时 toast 提示」；此后无任何修改。
2. 从未落地：无对应实施计划，全仓库 `checkRateLimit` 只出现在该文档正文中。
3. 前提不成立：文档声称「`wrangler.toml` 已绑定 `RATE_LIMIT_STORAGE`」，但该文件被 `.gitignore` 忽略，仓库只有 `wrangler.toml.example`，且其中 KV 绑定为注释状态；当前本地 `wrangler.toml` 亦无此绑定。按稿实施会在 `if (!env.RATE_LIMIT_STORAGE) return null` 处静默跳过。
4. 照做会与现有功能冲突：
   - 批量 AI 是**逐条**调用单条端点（`src/components/BatchAIGenerateDialog.vue:238`），`10 次/分` 会让批量生成中途失败；
   - 前端没有任何 429 处理，`src/utils/settingsFetch.js:17` 只对 ≥500 重试，429 会直接判定失败并回退缓存；
   - 对已登录用户也限流，正常的写后刷新与多标签会误伤；
   - 覆盖范围仅 8 项中的 2 项。

旧稿保留作历史记录。若未来重启代码限流，只采用修正规则：**验签后仅对未登录请求计数**、额度放宽、AI 端点不设限。

## 4. 认证模型（本次所有判定的基础）

- 登录：`POST /api/login` 校验 `ADMIN_USERNAME / ADMIN_PASSWORD`，签发 `token = 时间戳.类型.hash`，`hash = base64(SHA-256(时间戳_类型_JWT_SECRET))`；`long` 30 天、`short` 30 分钟。
- 客户端：token 存 `localStorage.authToken`，每个请求带 `Authorization: Bearer <token>`；401 自动登出。
- 服务端：`functions/_middleware.js` 验格式、验过期、重算 hash；通过则 `context.data.auth.verified = true`，否则 401。无 session、无用户表、单管理员账号。
- 所有可见性与白名单判定只依赖 `verified` 这一个布尔值；**限流类判断必须在验签之后进行**，不能按「是否存在 Authorization 头」判断。

## 5. 详细设计

### 5.1 `GET /api/ai/status`

- 未登录：`{ success: true, enabled }`；
- 登录：额外返回 `source / baseUrl / model`。
- 文件：`functions/api/ai/status.js`。
- 前端零改动：`App.vue:721` 访客调用仍成功，AI 按钮显隐逻辑不变。

### 5.2 `GET /api/settings`

未登录仅返回以下白名单（均为访客界面实际消费的键）：

```
customTitle, footerContent, avatarUrl, themeMode,
randomWallpaper, wallpaperApi, showSearch, hideEmptyCategories,
publicMode, enabledSearchEngines, enabledSearchEnginesPanel
```

- 登录：维持现状，返回全部非 `secret_` 键。
- 判定依据：
  - `src/composables/useSettings.js:73-109`（标题/页脚/头像/搜索/空分类/公开模式/壁纸）；
  - `src/composables/useSearchEngines.js:152-161`；
  - `src/composables/useTheme.js:62`（访客也会加载主题）。
- 明确不回传：`ai_*`、`activeSettingsTab`、`displayMode`（本地偏好，`loadSettingsFromDB` 不读取）、`themeStyle`（前端已无消费方）。
- 前端零改动：`settingsFetch` 已按认证态分别缓存（`src/utils/settingsFetch.js:43-46`）。

### 5.3 `GET /api/fetch-metadata`

- 从 `functions/_middleware.js` 的 `PUBLIC_READ_PATHS` 移除；未登录 401。
- 调用方 `NavBookmarkEditModal`、`BookmarkDialog` 均处于登录态，正常流程不受影响。
- 注意：`src/utils/pageMetadata.js` 直连 `fetch`，不会自动携带认证头。本次同时要求它从 `localStorage.authToken` 读取 token 并附加 `Authorization: Bearer`（带 `typeof localStorage` 守卫，保证 Node 测试可导入）。
- 401 分两类：中间件会话错误（`Unauthorized` / `Token expired` / `Invalid token` / `Invalid token format`）映射为「登录已过期，请先登录」；其余 401（如目标页登录墙「页面需要登录，无法自动获取」）透传后端文案，避免误报。
- 前端在 `src/utils/pageMetadata.js` 增加 401 分支，提示「请先登录」而不是笼统的「网络错误」。
- 其余 SSRF 校验（仅 http/https）保持不变。

### 5.4 `GET /api/icon-proxy`

保持公开（访客卡片图标可能使用），新增四道校验：

1. 目标必须是 http/https；端口仅 80/443（或默认端口）。
2. 拒绝字面私网/回环/链路本地地址：`10/8`、`172.16/12`、`192.168/16`、`127/8`、`169.254/16`、`::1`、`fc00::/7`、`fe80::/10`；hostname 为 `localhost` 或以 `.local` / `.internal` 结尾一律拒绝。
3. host 必须属于「匿名可见书签的 host 集合」（与 5.5 同一可见性口径）；集合用 Cache API 缓存 10 分钟，未命中时查库重建。
4. 图标响应 ≤ 512KB：优先 `Content-Length`，缺失时流式计数，超限中止。

解析出的最终图标地址与每一跳重定向都要过 `isSafeTargetUrl`（scheme/私网/端口）；私密模式（`publicMode !== 'true'`）下白名单直接为空。

失败统一返回 404，不暴露具体原因；保留现有 24 小时缓存。

已知取舍：白名单仅含公开书签域名，**私密书签不会使用自建代理**（回退到 favicon.im 等其它源）；该图标源默认关闭，影响可控。Workers 对 DNS 解析到内网地址的请求本身会被平台拦截，此处只处理字面 IP。

### 5.5 分类隐私级联

可见性定义：

- 分类可见 ⇔ 自身及所有祖先 `is_private = 0`；
- 书签可见 ⇔ 自身 `is_private = 0` 且所属分类可见。

影响端点（均为未登录视角）：

| 端点 | 处理 |
|---|---|
| `GET /api/bookmarks` | 过滤不可见书签 |
| `GET /api/bookmarks?url=` 查重 | 同一条件，避免泄露私密分类书签的存在性 |
| `GET /api/categories` | 过滤不可见分类（含私密分类的整棵子树） |
| `GET /api/bootstrap` | 分类同样过滤；标签只从可见书签聚合；路径构建使用过滤后的分类，避免泄露私密祖先名称 |

匿名 `?url=` 查重在 `publicMode` 判定之后执行，非公开模式返回空。

实现：新增 `functions/api/_visibility.js`：

- `loadCategoryIndex(db)`：一次查询全部分类（含私密）；
- `getHiddenCategoryIds(index)`：私密分类自身 + 全部后代；
- `isCategoryVisible(id, hidden)`。

性能：未登录请求多一次约百行的分类查询，相对 `/api/bookmarks` 的 728 行扫描可忽略。

现状核对：线上公开接口中位于非公开分类的书签为 **0 条**，上线无可见变化。

### 5.6 新建时默认继承私密

- `NavBookmarkEditModal`、`BookmarkDialog`：新增书签且所选分类 `is_private = 1` 时，`form.is_private` 默认 `true`；
- `CategoryCreateDialog` / `MenuDetailPanel`：父分类为私密时，新建子分类默认勾选私密；
- 不批量修改存量数据。

### 5.7 `publicMode` fail-closed

- 后端统一改为「缺省私有」：`value === 'true'` 才公开。涉及 `bookmarks/index.js`、`categories/index.js`、`bootstrap.js`。
- 匿名 `?url=` 查重在 `publicMode` 判定之后执行，非公开模式返回空（避免用查重探测书签是否存在）。
注：`bookmarks/search.js` 只按登录态过滤（`!isAuthenticated`），不再读取 `publicMode`。该接口本身要求登录，若沿用「私有缺省」判定，会让登录用户在缺省配置下搜索不到自己的私密书签。
- 前端 `useSettings` 初始值同步改为 `localStorage.getItem('publicMode') === 'true'`。
- **上线顺序（硬性）**：
  1. 在设置里把公开模式关一次再打开，写入 `publicMode='true'`；
  2. 验证匿名 `GET /api/settings` 返回 `publicMode=true`；
  3. 再发布后端改动。
- 回滚：恢复旧判断即可，无数据迁移。

## 6. 运维前置（零代码）

1. 到 Cloudflare Dashboard 确认 `RATE_LIMIT_STORAGE` KV 是否绑定——它决定 `login.js` 的 5 次/分限流是否真实生效。
2. 若已绑定：实测第 6 次错误登录返回 429；
   若未绑定：绑定 KV，或添加一条 Cloudflare 速率限制规则（如 `/api/login` 10 次/分/IP）。
3. 发布前完成 5.7 的 `publicMode` 写库。

## 7. 测试与验证

单测（`node --test`）：

- `tests/visibility.test.js`：自身私密 / 祖先私密 / 深层子树 / 公开 / 无分类；
- `tests/settings-public.test.js`：白名单命中与排除、登录返回全量；
- `tests/icon-proxy-guard.test.js`：私网 IPv4/IPv6、localhost、非 80/443、白名单外 host、大小截断；
- `tests/ai-status.test.js`：匿名响应不含 `baseUrl / model`。

预览部署 curl 矩阵（匿名 / 登录 × 7 个端点），再用无痕窗口回归：

- 访客：主题、壁纸、标题、页脚、头像、搜索引擎列表、卡片图标、站内搜索、标签筛选；
- 登录：编辑书签获取元数据、AI 状态、私密书签可见、拖动排序。

## 8. 风险与回滚

- 每项独立 commit，可单独 revert。
- 最大操作风险：`publicMode` 顺序错误导致站点短暂变私有，按 5.7 顺序执行。
- 分类级联引入额外查询；D1 读放大可忽略。
- 接受的残留风险：
  - `notes` 公开；
  - token 不可吊销，泄露后最长 30 天有效；
  - 无代码限流，配额型 DoS 仍可能（依赖边缘规则兜底）；
  - `icon-proxy` 仍可被匿名高频调用，但被域名白名单、大小上限与 24 小时缓存约束。

## 9. 验收标准

- 匿名 `/api/settings` 不含任何 `ai_*`、`activeSettingsTab`、`displayMode`、`themeStyle`；
- 匿名 `/api/ai/status` 不含 `baseUrl / model`；
- 匿名 `/api/fetch-metadata` 返回 401；
- 匿名 `icon-proxy` 对白名单外域名、字面私网 IP 返回 404；
- 私密分类及其子树对匿名在分类、书签、标签三处均不可见；
- `settings` 表无 `publicMode` 行时匿名书签为空；
- 访客界面外观与改动前一致。
