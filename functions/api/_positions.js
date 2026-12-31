// 计算同一父级（分类）或同一分类（书签）内下一个 position。
// 不能写成 (maxPosition || -1)：MAX(position) 为 0 时会被当成缺省，导致新项一直写 0 与已有项并列。
export function nextPositionAfter(maxPosition) {
  return (maxPosition ?? -1) + 1;
}

// 把「自己」插到兄弟列表的第 insertIndex 位，返回整组的 (id, position) 计划。
// rows 必须是已按 (position, id) 排好序的兄弟（不含自己），否则顺序会漂。
// 返回的 position 一定是连续的 0..n：整组重写，不留并列与空洞（007/008 的前提）。
export function planReorder(rows, movingId, insertIndex) {
  const index = clampIndex(insertIndex, rows.length);
  const ids = rows.map(row => row.id);
  ids.splice(index, 0, movingId);
  return ids.map((id, position) => ({ id, position }));
}

// 未传（null/undefined）按「追加末尾」处理；越界夹到 [0, length]。
function clampIndex(value, length) {
  if (value === null || value === undefined) return length;
  const n = Math.trunc(Number(value));
  if (Number.isNaN(n)) return length;
  return Math.max(0, Math.min(n, length));
}
