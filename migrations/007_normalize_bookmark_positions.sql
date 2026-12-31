-- 按「当前展示顺序」把每个分类的书签 position 归一化为 0..n-1。
-- 背景：旧逻辑 (maxPosition || -1) + 1 在 MAX(position)=0 时会把新书签也写成 0，
--       导致大量书签 position 并列、同组顺序没有查询层面的保证。
-- 排序键用 (position, id) 而不是 created_at：保留已经手工拖拽过的顺序，只把并列项按 id 拆开。
-- 幂等：重复执行结果不变。
-- 执行：wrangler d1 execute bookmark-db --remote --file=migrations/007_normalize_bookmark_positions.sql
WITH ranked AS (
  SELECT
    id,
    ROW_NUMBER() OVER (PARTITION BY category_id ORDER BY position, id) - 1 AS rn
  FROM bookmarks
)
UPDATE bookmarks
SET position = (SELECT ranked.rn FROM ranked WHERE ranked.id = bookmarks.id);
