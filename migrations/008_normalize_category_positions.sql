-- 按「当前展示顺序」把每个父级下的分类 position 归一化为 0..n-1。
-- 背景：旧逻辑 (maxPosition || -1) + 1 在 MAX(position)=0 时会把新分类也写成 0，
--       同父级下多个分类并列 0，菜单顺序没有查询层面的保证。
-- 排序键用 (position, id) 而不是 created_at：保留用户已经手工拖拽过的菜单顺序，只把并列项按 id 拆开。
-- 根分类的 parent_id 为 NULL，PARTITION BY parent_id 会把它们归为同一组，符合预期。
-- 幂等：重复执行结果不变。
-- 执行：wrangler d1 execute bookmark-db --remote --file=migrations/008_normalize_category_positions.sql
WITH ranked AS (
  SELECT
    id,
    ROW_NUMBER() OVER (PARTITION BY parent_id ORDER BY position, id) - 1 AS rn
  FROM categories
)
UPDATE categories
SET position = (SELECT ranked.rn FROM ranked WHERE ranked.id = categories.id);
