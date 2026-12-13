/**
 * Trợ lý khung rảnh (10#6-D, LOG #054 — P1).
 * Thuần: từ các khoảng bận (phút trong ngày) + cửa sổ tìm (giờ làm) + thời
 * lượng cần → danh sách khung rảnh đủ dài (tối đa 12, sắp theo giờ).
 */

export interface Interval {
  start: number;
  end: number;
}

/** Gộp các khoảng chồng lấn/giếp nhau. */
export function mergeIntervals(list: Interval[]): Interval[] {
  if (list.length === 0) return [];
  const sorted = [...list].sort((a, b) => a.start - b.start || a.end - b.end);
  const out: Interval[] = [{ ...sorted[0] }];
  for (let i = 1; i < sorted.length; i++) {
    const last = out[out.length - 1];
    if (sorted[i].start <= last.end) {
      last.end = Math.max(last.end, sorted[i].end);
    } else {
      out.push({ ...sorted[i] });
    }
  }
  return out;
}

export interface FreeSlot {
  start: number;
  end: number;
  /** số phút rảnh trong khung */
  length: number;
}

/**
 * Tìm khung rảnh ≥ durationMin trong cửa sổ [windowStart, windowEnd].
 * Bận cắt mép cửa sổ được xử lý đúng. Trả tối đa 12 khung đầu tiên.
 */
export function findFreeSlots(
  busy: Interval[],
  windowStart: number,
  windowEnd: number,
  durationMin: number,
): FreeSlot[] {
  if (durationMin <= 0 || windowEnd - windowStart < durationMin) return [];
  const ws = Math.max(0, windowStart);
  const we = Math.min(1440, windowEnd);
  const merged = mergeIntervals(busy).filter((iv) => iv.end > ws && iv.start < we);
  const slots: FreeSlot[] = [];
  let cursor = ws;
  for (const iv of merged) {
    if (iv.start - cursor >= durationMin) {
      slots.push({ start: cursor, end: iv.start, length: iv.start - cursor });
      if (slots.length >= 12) return slots;
    }
    cursor = Math.max(cursor, Math.min(iv.end, we));
  }
  if (we - cursor >= durationMin && slots.length < 12) {
    slots.push({ start: cursor, end: we, length: we - cursor });
  }
  return slots;
}
