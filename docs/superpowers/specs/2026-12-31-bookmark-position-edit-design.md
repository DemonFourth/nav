# 书签编辑弹窗内直接输入排序位置（设计稿）

- 日期：2026-12-31
- 状态：评审通过，已补约束，待实施（供新会话按此执行）
- 相关既有改动：`14d95f0`（排序加 id 兜底）、`12b5fba` / `cd6fd9f`（position=0 bug 修复 + 007/008 归一化迁移）
- 评审记录：2026-12-31 复核代码依据全部成立；新增 §0「实施前必须遵守的约束」（0.1 判空用 `!== undefined`、0.2 比较分类 id 前先归一化、0.3 先读自身否则 404、0.4 测试替身补 `batch`），实施时不得省略

## 0. 实施前必须遵守的约束（评审补充）

> 背景：`12b5fba` 只修了**新建路径**的 position 计算（`(maxPosition || -1) + 1` → `nextPositionAfter`），
> 并配 007/008 把存量数据归一化成 `0..n-1`；`14d95f0` 给排序 SQL 加了 id 兜底。
> 这三条修的是「库里已有数据是否干净」。本次编辑弹窗的 PUT 是一条**全新的写入路径**，
> 下面几处是同一个病根在新路径上复现的高发点，必须在代码里显式处理。

### 0.1 `position` 必须用 `!== undefined` 判「传没传」，不能用真假值

`position = 0` 是最常见的值（排在第一位）。写成 `if (position)` 或 `position || ...` 会把 `0` 当成「没传」，
退化成「分类不变则不动」，**直接打掉成功判据第一条**（输入 1 保存后到第一位）。

```js
const positionProvided = position !== undefined && position !== null   // null 视同未传
```

校验也只在 `positionProvided` 时做：`Number.isInteger(position)` 否则 400 `position 必须是整数`。
前端永远传整数；手调传 `null` 按「未传」处理，不返回 400。

### 0.2 判断「分类变没变」前必须先归一化 id

- 前端：`NavBookmarkEditModal.open()`（`:466`）把 `form.category_id` 赋成 `bookmark.category_id || ''`，
  没动分类下拉时是**空串**，动了是数字；`selectCategory`（`:599`）直接写 `cat.id`。
  所以「没改分类」时 `formData.category_id` 可能是 `''` 或字符串 `"174"`，而库里的 `existing.category_id` 是数字 `174`——
  直接 `!==` 会误判成「换了分类」，把书签当换类处理（追加末尾 / 重排旧分类）。
- 后端：`body.category_id` 可能缺省，也可能与 `existing.category_id` 类型不一致。

做法：前端先用 `NavItemView.vue:621` 已有 `normalizeCategoryId` 把两边都归成「数字或 null」再比较；
后端同样归一化后再比较（`Number(...)`，空值统一成 `null`）。未分类 = `null`。

### 0.3 必须「先读自身」，不存在直接 404

现状 `bookmarks/[id].js` 是「先 UPDATE，影响 0 行也返回 success」。本次要「先读自身拿
`existing.category_id` 决定目标分类」，所以读这一步必须**早于任何写**：

1. `SELECT id, category_id, position FROM bookmarks WHERE id = ?`
2. 查不到 → 直接 `404`（不要继续往下算出「旧分类」和「兄弟列表」）

### 0.4 测试替身要补 `batch`

`tests/bookmark-position.test.js:38` 的 `createD1` 只实现了 `prepare`，没有 `batch`。
本次实现改成 `env.DB.batch(statements)` 后，新测试若「沿用」这个替身会直接 `TypeError`。
新测试的替身必须补：

```js
batch: async (statements) => {
  db.exec('BEGIN')
  try {
    const results = []
    for (const s of statements) results.push(await s.run())
    db.exec('COMMIT')
    return results
  } catch (e) { db.exec('ROLLBACK'); throw e }
}
```

（用内存 SQLite 逐条执行，模拟事务；只要有一条失败就 `ROLLBACK`。）

## 1. 背景与目标

目前调整同一分类内书签顺序只能靠拖拽（`NavCardGrid` → `POST /api/reorder`）。拖拽在长列表里难定位，且原生 HTML5 拖拽期间无法滚轮滚动（已知限制）。

目标：在 nav 模式的**书签编辑弹窗**里直接看到「第 N 位 / 共 M 位」，改数字保存后该书签移动到该位置，其余书签顺序顺移，效果与拖拽一致。

成功判据：

- 输入 1 保存后，该书签出现在当前分类第一位；刷新页面顺序保持。
- 全分类 position 始终是 `0..n-1` 无并列、无空洞（与拖拽后的状态一致）。
- 保存仍只发 1 次 PUT（后台静默同步 GET 沿用现有逻辑），不新增接口、不新增请求。

## 2. 现状（代码级依据）

| 事项 | 现状 |
|---|---|
| position 字段 | `schema.sql:22`，`NOT NULL DEFAULT 0` |
| 排序 | `functions/api/bookmarks/index.js:83`（`ORDER BY category_id, position, id`）、`search.js:93`、`backup/create.js:45` |
| 新建写入 | `bookmarks/index.js:167`，用 `nextPositionAfter()` 算 `MAX+1` |
| 拖拽写入 | `functions/api/reorder.js:12-17`，整组 `UPDATE bookmarks SET position = ? WHERE id = ?` |
| 导入写入 | `functions/api/import.js:177`，按分类递增 |
| 批量移动写入 | `functions/api/batch-operations.js:116`，追加到目标分类末尾 |
| **编辑弹窗保存** | `functions/api/bookmarks/[id].js:9` 只解构 8 个字段，`:69` 的 UPDATE **不含 position** |
| **改分类时 position 不动** | `[id].js:69` 的 SET 里没有 position；前端 `NavItemView.vue:684` 的 `{...b, ...formData}`、`useBookmarks.js:458` 的 `{...b, ...data}` 也都不含 → 旧值被原样带进新分类 |
| 改分类的后果 | 新分类里可能**并列**（撞上同 position 的行，靠 `ORDER BY position, id` 的 id 兜底拆开）或**越界**（旧值 > 新分类条数，落末尾）；**旧分类留下空洞**（如 `0,1,2,4..9` 缺 3），没有任何代码补 |
| 与批量移动不一致 | `batch-operations.js:107-117` 批量移动是 `MAX(position)+1` **追加末尾**；单条编辑改分类却沿用旧值。同为「移到新分类」，两条路径行为不同 |
| 弹窗表单 | `src/components/NavBookmarkEditModal.vue:36-228`，8 个字段；props 仅 `show / categoryOptions / allTags` |
| 保存链路 | `NavItemView.vue:635 handleSaveBookmark`：本地乐观更新 → `updateBookmark()` → 成功后台静默 `fetchData`，失败回滚单条 |

结论：position 的数据线是通的，**唯一不认 position 的写入路径就是编辑接口 PUT**。因此本功能必须改后端；顺带修掉「编辑时改分类但 position 不动」的既有隐患（会把旧分类的位置带进新分类，可能并列或越界，同时旧分类留空洞）。

> 注意：`007` / `008` 迁移是**一次性**归一化存量数据。而「编辑弹窗改分类」这条路径会**持续**产生新的并列与空洞——迁移跑完之后，用户每移动一次书签，库里就又多一处脏数据。所以本节不是顺手优化，而是必须修，否则 007 的效果会被慢慢磨掉。

## 3. 非目标

- 不改拖拽交互，不改 `/api/reorder` 语义。
- 不做分类菜单的 position 编辑（入口与书签不同，后续单独评估）。
- 不改导出 JSON 格式与顺序（导出跟随 API 顺序，自动受益）。
- 不做「跨分类批量指定位置」。
- 不引入新的 API 端点。

## 4. 方案对比

| 方案 | 做法 | 代价 | 结论 |
|---|---|---|---|
| **A（选定）** | PUT 接受可选 `position`；服务端一个 `env.DB.batch` 事务内完成「改名等字段 + 目标分类重排 + 旧分类重排」 | 后端 1 文件为主 | 一次请求、与拖拽结果一致、能同时处理换分类 |
| B | 前端先 PUT 字段，再 `POST /api/reorder` 全量写 position | 两次请求；可能「字段存了、顺序没存」的中间态 | 备选，代码少但一致性差 |
| C | 只 `UPDATE` 该行的 position | 两行代码 | **排除**：立刻产生并列/空洞，破坏 007/008 已修好的约束 |

选 A：结果确定、事务保证、请求数与现在的编辑完全一致。D1 的 `batch` 是单事务，任一语句失败全部回滚（见 Cloudflare D1 文档 `batch()`）。

## 5. 设计

### 5.1 接口

`PUT /api/bookmarks/:id`（现有端点，鉴权走现有中间件，未登录 401）

请求体新增可选字段：

```jsonc
{
  "name": "...", "url": "...", "category_id": 174, "description": "...",
  "icon": "...", "is_private": false, "tags": "...", "notes": "...",
  "position": 0   // 可选，0-based，目标分类内的最终下标；整数
}
```

语义：

- **不传 `position`**（`undefined` 或 `null`，见 §0.1）：不改变相对顺序（与现在行为一致）；但若 `category_id` 变了，追加到目标分类末尾（修既有隐患）。
- **传了 `position`**：该书签最终位于目标分类的第 `position` 位（0-based），越界一律夹到 `[0, n]`（`n` = 目标分类除自己以外的条数）。
- `category_id` 与 `position` 同时变：以「新分类里的第 position 位」为准。
- 「`category_id` 变了」的判断必须先归一化（§0.2），否则 `""` vs `174` 会被误判成换类。

响应（新增两个便于前端同步的字段，向后兼容）：

```jsonc
{ "success": true, "category_id": 174, "position": 3 }
```

校验：仅当 `position !== undefined && position !== null` 时要求 `Number.isInteger`，否则 400 `position 必须是整数`；`null` / 缺省视为「未传」。

### 5.2 服务端算法

1. 读取自身：`SELECT id, category_id, position FROM bookmarks WHERE id = ?`，不存在 → 404（**读必须在任何写之前**，见 §0.3）。
2. 确定目标分类 `targetCategoryId = body.category_id ?? existing.category_id`（两边先归一化，见 §0.2）。
3. 执行字段 UPDATE（沿用现有语句，**不加 position**）。
4. 取目标分类兄弟（排除自己）：`SELECT id FROM bookmarks WHERE category_id = ? AND id != ? ORDER BY position, id`。
5. 计算插入下标（两条路径的差异见 §5.2.1）：
   - 传了 `position`（`!== undefined && !== null`，见 §0.1）：`idx = clamp(position, 0, siblings.length)`；
   - 未传、分类未变：`idx` = 自己在原排序中的位置（相对顺序不变）；
   - 未传、分类变了：`idx = siblings.length`（追加末尾）。
6. 用纯函数生成整组新顺序：`planReorder(siblings, idx)` → `[{ id, position: 0..n }]`（含自己），目标分类整组重写。
7. **仅当** `targetCategoryId !== existing.category_id` 时：取旧分类剩余行 `ORDER BY position, id`，同样整组重写 `0..m-1`。同分类内调序不做这一步（否则同一批行会重写两遍）。
8. 所有 UPDATE 语句放进一个 `env.DB.batch([...])`：字段 UPDATE + 目标分类重排 +（仅换分类时的）旧分类重排，单事务。
9. 返回 `{ success, category_id, position }`（position 为该书签最终值）。

纯函数放 `functions/api/_positions.js`（该文件已存在，承接 `nextPositionAfter`）：

```js
// rows: [{ id }]，按当前顺序排好；insertIndex: 自己插入的位置
export function planReorder(rows, movingId, insertIndex) → [{ id, position }]
```

对空分类（`siblings.length === 0`）返回 `[{ id: movingId, position: 0 }]`。

#### 5.2.1 两条路径的差异（别多做）

| | 同分类内调序 | 换分类 |
|---|---|---|
| 目标分类 | 就是当前分类 | 另一个分类 |
| `siblings`（排除自己） | 该分类其余 36 条 | 目标分类全部 6 条（自己不在其中） |
| `idx` | 用户填的值 − 1 | 用户没填 → 6（末尾）；填了 → 值 − 1 |
| 整组重写 | 37 条 | 7 条 |
| **重排旧分类** | **不做**（旧分类 = 目标分类，已在整组里） | 做，剩 5 条重写 `0..4` |
| 请求数 | **1 次 PUT** | **1 次 PUT** |

要点：

- **同分类内调序没有「先作为新增落到末尾」这一步**。总条数不变、没有「进入新分类」的语义，`idx` 直接取用户给的位次，一次 `planReorder` 得到最终数组就写库。
- **即使换分类，也不真的先算「第 7 位」的中间数组再改成第 3**。`idx` 直接取最终值（没填就 `siblings.length`，填了就 `值 − 1`），第一次计算就产出写库结果。
- 「先排到末尾（第 7），再按指定位次调整」只是解释默认值的**心智模型**（不填位置就落在末尾，与 `batch-operations.js` 批量移动一致），不是实现步骤。
- 因此 §5.2 第 7 步的前置条件 `targetCategoryId !== existing.category_id` 是必需的：同分类时跳过旧分类重排，否则会把同一批行重写两遍。

### 5.3 事务与容量

- `DB.batch` 单事务；D1 对各语句单独套用「单条 SQL 100KB」等限制，`batch` 本身计为一次查询，无语句数硬上限。本库单分类最多几十条，无需分片；若将来单分类上千条，再按 500 条分片（分片会失去整体事务性，届时需重新评估）。

### 5.4 前端

**位置信息从哪来**：不能用「当前可见列表」下标（标签筛选/搜索结果时列表不完整，会算错）。由 `NavItemView` 用**全量** `bookmarks.value` 计算：

```js
const orderInfo = computed(() => {
  const id = detailBookmark.value?.id
  if (!id) return null
  const catId = normalizeCategoryId(detailBookmark.value.category_id)
  const siblings = bookmarks.value
    .filter(b => normalizeCategoryId(b.category_id) === catId)
    .sort((a, b) => a.position - b.position || a.id - b.id)
  const idx = siblings.findIndex(b => b.id === id)
  return idx < 0 ? null : { index: idx + 1, total: siblings.length }  // 1-based
})
```

通过新 prop `orderInfo` 传给 `NavBookmarkEditModal`。

**弹窗 UI**：放在 **URL 那一行**，作为与「URL」平级的字段格，**位置列窄、URL 列宽**。当前 URL 行是 `.detail-section.full-width`（`NavBookmarkEditModal.vue:58`），改成一行两格：

```html
<div class="detail-section-row">              <!-- 跨满两列 -->
  <div class="detail-section">                <!-- URL：拿大头 -->
    <div class="detail-section-title">URL</div>
    <div class="input-with-btn"> ... 输入框 + 获取 + 打开 ... </div>
  </div>
  <div class="detail-section">                <!-- 位置：固定窄列 -->
    <div class="detail-section-title">位置</div>
    <div class="position-field">
      <span class="position-prefix">第</span>
      <input class="position-input" type="number" inputmode="numeric" :min="1" :max="total" />
      <span class="position-suffix">/ 共 {{ total }} 位</span>
    </div>
  </div>
</div>
```

```css
.detail-section-row {
  grid-column: 1 / -1;
  display: grid;
  grid-template-columns: minmax(0, 1fr) 180px;   /* URL 拿剩余宽度，位置固定窄列 */
  gap: 12px;
  align-items: start;
}
```

桌面端（网格内容约 1090px）：URL 列约 900px、位置列 180px；URL 输入框从现在的约 860px 缩到约 690px（输入框里少显示约 20% 字符，仍够长 URL）。窄屏 `≤640px` 时 `.form-grid` 变单列，这行内部也要叠成一行：`@media (max-width: 640px) { .detail-section-row { grid-template-columns: 1fr; } }`——位置块自然落到 URL 下方，不用处理。

- 位置格内容：`第 [ 数字框 ] / 共 N 位`，1-based；只有编辑模式（有 `bookmark.id`）且 `orderInfo` 存在时显示。
- `total <= 1` 时禁用输入（只有自己，选无可选）。
- 输入变化即 clamp 到 `1..total`（失焦时回写显示值）；数字框用 `type="number" inputmode="numeric"`，不做滑条/上移下移按钮。
- **同分类内只调顺序时，不显示「正在移动到新分类」类提示**：总条数不变，位次只是交换（§5.2.1）。
- 不加「置顶/置底」按钮（保持最小；如后续需要再补）。

**改分类后的位次口径**（分母必须是「移动之后」的）：目标分类加自己之后的条数。例如目标分类原有 6 个书签，移进去后共 7 个，显示 `第 7 / 共 7 位`（默认在末尾，与后端「未传 position + 分类变 → 追加末尾」一致）；用户手改成 3 则 `第 3 / 共 7 位`。目标分类为空时显示 `第 1 / 共 1 位` 且输入禁用。因此 `orderInfo` 需要能反映**表单当前选中的分类**（`form.category_id`），而不只是书签原来的分类：未改分类时 `total` = 当前分类条数（含自己）、`index` = 自己当前位次；改了分类时 `total` = 目标分类条数 + 1、`index` = `total`。

**提交**：`handleSave` 只在用户改过该值时才带 `position`（`index - 1`），否则不传（后端「不传就不动」）。`index` 用 1-based 输入值，提交前先 clamp 到 `1..total`。注意：**分类也变了时，即使没改过位置数字，也要带 `position`**（用新分类的末尾 `total - 1` 或让前端把新分类的位次算出来），否则后端按「未传 + 分类变了 → 追加末尾」虽一致，但前端无法预知旧兄弟列表；建议统一走「分类变化 = 显式传新分类的目标下标」，减少后端歧义。

**本地乐观更新 + 回滚**：`handleSaveBookmark` 现在只快照单条。改为：保存前快照涉及的整组（当前分类 + 目标分类）的 `id → position`，本地按同一规则重排 `bookmarks.value`（把该项移到目标下标，其余顺移并重写 0..n-1）；失败时按整组快照回滚。前端重排写成 `src/utils/bookmarkOrder.js` 的纯函数，便于 Node 单测：

```js
export function applyMove(list, movingId, targetCategoryId, targetIndex) → 新数组
```

约定（实现时写死）：`list` 是全量 `bookmarks`；只重写目标分类、以及跨类时的旧分类的 `position`；被移动项除 `position` 外的字段不动；`targetIndex` 是 0-based 且已 clamp 到 `0..siblings.length`；返回新数组（Vue 里不可变替换）。

**与 `updateBookmark` 的链路约定**（容易做两遍）：`useBookmarks.updateBookmark`（`:458`）成功后还会用传入的 `data` 再 `{...b, ...data}` 覆盖一次。所以约定：
- 重排的 position 由 `NavItemView` 在乐观更新时一次性写好；
- 传给 `updateBookmark` 的 `data` **不带 `position`**（或者由 `updateBookmark` 成功后不覆盖 position），
  避免「单条被 data 改、兄弟停留在旧值」的中间态；
- 后台 `fetchData({ forceRefresh: true, silent: true })` 回来后以服务端为准。

**Toast**：完成文案在现有 `已同步` 基础上追加 ` · 已移到第 N 位`；分类变化时**只显示** `已同步 · 已移动到「X」`（不叠加位次，避免两个「移到」歧义）。

### 5.5 与缓存/同步的关系

- 保存成功后仍走现有后台静默 `fetchData({ forceRefresh: true, silent: true })`，不阻塞弹窗关闭。
- 不新增全量刷新点；顺序的正确性由服务端保证，前端乐观更新只为即时反馈。

## 6. 边界与错误处理

| 场景 | 预期行为 |
|---|---|
| 不传 position、分类不变 | 顺序不变，行为同现在 |
| 不传 position、分类变 | 追加到目标分类末尾；旧分类重排为 0..m-1 |
| position 越界（-3 / 999） | 夹到 `[0, n]`，返回实际最终位置 |
| 分类只有 1 条 | position 固定 0，弹窗输入禁用 |
| 改分类到有 6 条的分类 | 位置格显示 `第 7 / 共 7 位`（目标分类 6 + 自己），默认追加末尾 |
| position 非整数（1.5、"a"） | 400，前端不可能发（前端已取整），仅防手调 |
| 书签不存在 | 404（现状不变） |
| 未登录 | 401（中间件拦截，现状不变） |
| 两处并发保存同一分类 | 后写覆盖前者；结果仍是 `0..n-1`（因为每次都整组重写），不会留下并列 |
| 目标分类不存在 | 现状不校验 category_id 外键；本次不新增校验（外键在 schema 有声明，但 D1 默认不强制）。保持现状，不扩大改动面 |

## 7. 测试计划

新增 `tests/bookmark-position-edit.test.js`（`node --test`，沿用 `tests/bookmark-position.test.js` 的 D1 内存替身，**但必须先补 `batch`（见 §0.4），否则实现改 batch 后会 `TypeError`**）：

1. `planReorder` 纯函数：首/中/尾插入、单元素、insertIndex 越界夹取。
2. PUT `position=0`：移到最前，其余顺移，整组 `0..n-1` 无并列。
3. PUT `position=999`：落到底部，返回实际位置。
4. PUT 不传 position：顺序不变。
5. PUT 改分类不带 position：追加目标分类末尾；旧分类重排无空洞。
6. PUT 改分类带 position：落在新分类指定位置。
7. PUT `position=1.5`：400。
8. 其余字段（name/url/tags/notes/is_private）随本次保存正常写入，不受重排影响。
9. PUT 不存在的 id：404（§0.3）。
10. PUT `position: null`：按「未传」处理，顺序不变（§0.1 约定）。
11. PUT 未传 position 但 `category_id` 与自身相同（含 `""`/字符串形式，§0.2）：不得误判为换类重排。

前端纯函数 `applyMove` 单测并入同一文件或 `tests/bookmark-order.test.js`，并挂到 `npm run test:position`。

验证命令：`npm run test:position`、`npm run test:api`、`npm run test:import`、`npm run build`。

手动验证（需登录）：改数值保存 → 卡片位置立即变化 → 刷新后保持 → 拖拽仍正常 → 标签筛选态下弹窗显示的位次仍是分类内真实位次。

## 8. 风险与已知限制

- **筛选态位次**：必须用全量数据算，否则标签筛选/搜索时显示的「第 N 位」是筛选结果的位次。设计已规避。
- **乐观更新范围变大**：从单条回滚变成整组回滚，要确保快照包含自己与所有受影响的兄弟。
- **分类菜单未覆盖**：本次只做书签；分类 position 的编辑入口后续单独评估。
- **移动端数字输入**：小键盘输入，仍是可用方案；不做滑条/上下移按钮。
- **不改变 id**：排序只动 position，id 语义不变（见 2026-12-31 迁移说明）。

## 9. 实施顺序（每步可独立验证）

1. `functions/api/_positions.js` 增加 `planReorder` + 单测（TDD）。
2. `functions/api/bookmarks/[id].js` 接入 position 语义与 batch 重排 + 集成测试（**按 §0.1/§0.2/§0.3/§0.4 实现**）。
3. `src/utils/bookmarkOrder.js` 增加 `applyMove` + 单测。
4. `NavBookmarkEditModal.vue` 加「排序」输入 + `orderInfo` prop。
5. `NavItemView.vue` 计算 `orderInfo`、快照整组、乐观重排、失败回滚、toast 文案（**按 §0.2 归一化 id；按 §5.4 链路约定不重复写 position**）。
6. 跑全部相关测试与 `npm run build`，浏览器手动验证。
7. AGENTS.md 补一节「书签排序位置编辑」说明；一个 commit 一件事，不 push。
