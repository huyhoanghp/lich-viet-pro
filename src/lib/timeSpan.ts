/**
 * timeSpan — util thuần xử lý khoảng giờ sự kiện CÓ THỂ QUA NỮA ĐÊM
 * (end "ngày sau T00:xx"). Audit LOG #067: dashboardLogic đã fix riêng cho
 * Dashboard; util này chuẩn hoá cho toàn app (TimeGrid, editor, series
 * expand/split, Lịch rảnh, Planner) — mỗi chỗ chỉ lấy HH:mm và bỏ phần ngày
 * đều sai khi end < start theo phút trong ngày.
 */

/** Phút trong ngày từ ISO cục bộ "YYYY-MM-DDTHH:mm[:ss]" — sai định dạng → null. */
export function minutesOfDay(iso: string): number | null {
  if (iso.length < 16 || iso[10] !== 'T') return null;
  const h = Number(iso.slice(11, 13));
  const m = Number(iso.slice(14, 16));
  if (!Number.isFinite(h) || !Number.isFinite(m) || h > 23 || m > 59) return null;
  return h * 60 + m;
}

/** Số ngày end nằm SAU start theo phần ngày của ISO (0 = cùng ngày). */
export function dayOffsetBetween(startIso: string, endIso: string): number {
  if (startIso.length < 10 || endIso.length < 10) return 0;
  const a = new Date(`${startIso.slice(0, 10)}T00:00:00`).getTime();
  const b = new Date(`${endIso.slice(0, 10)}T00:00:00`).getTime();
  if (Number.isNaN(a) || Number.isNaN(b)) return 0;
  return Math.round((b - a) / 86400000);
}

/** "YYYY-MM-DD" + N ngày (UTC-safe, không đụng timezone). */
export function addDaysISO(day: string, n: number): string {
  const [y, m, d] = day.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  dt.setUTCDate(dt.getUTCDate() + n);
  return `${dt.getUTCFullYear()}-${`${dt.getUTCMonth() + 1}`.padStart(2, '0')}-${`${dt.getUTCDate()}`.padStart(2, '0')}`;
}

/**
 * Phút END kể từ ngày của start — end qua nửa đêm (00:xx ngày sau) cộng
 * 1440/ngày chênh. end "2026-12-17T23:00"→"2026-12-18T00:30" → 1470.
 * Lỗi định dạng → null.
 */
export function endMinutesFrom(startIso: string, endIso: string): number | null {
  const s = minutesOfDay(startIso);
  const e = minutesOfDay(endIso);
  if (s === null || e === null) return null;
  return e + Math.max(0, dayOffsetBetween(startIso, endIso)) * 1440;
}

/**
 * Chuẩn hoá khoảng {endDate, endTime} khi endTime < startTime cùng ngày:
 * đẩy endDate +1 ngày (rào chắn lưu — nd gõ "23h-1h" hoặc template qua đêm).
 * allDay hoặc đã có ngày chênh → giữ nguyên.
 */
export function normalizeEndDay(
  startDate: string,
  endDate: string,
  startTime: string,
  endTime: string,
  allDay: boolean,
): string {
  if (allDay || startDate.length < 10 || endDate.length < 10) return endDate;
  if (dayOffsetBetween(startDate, endDate) !== 0) return endDate;
  const s = minutesOfDay(`${startDate}T${startTime}`);
  const e = minutesOfDay(`${startDate}T${endTime}`);
  if (s === null || e === null) return endDate;
  return e < s ? addDaysISO(startDate, 1) : endDate;
}
