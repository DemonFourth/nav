// 计算同一父级（分类）或同一分类（书签）内下一个 position。
// 不能写成 (maxPosition || -1)：MAX(position) 为 0 时会被当成缺省，导致新项一直写 0 与已有项并列。
export function nextPositionAfter(maxPosition) {
  return (maxPosition ?? -1) + 1;
}
