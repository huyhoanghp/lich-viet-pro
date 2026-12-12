/**
 * Tiện ích phòng vệ cho Tools (Phase 6.1, LOG #039-5):
 * mọi giá trị Date/Number đến từ input ND phải qua clamp/validate trước khi
 * render — chặn tận gốc lớp lỗi "RangeError: Invalid time value" (văng app).
 */

/** Ép số nguyên về [min, max]; NaN/Infinity → fallback. */
export function clampInt(v: number, min: number, max: number, fallback: number): number {
  if (!Number.isFinite(v)) return fallback;
  return Math.min(max, Math.max(min, Math.round(v)));
}

/** Date hợp lệ (không null/undefined/Invalid Date). */
export function isValidDate(d: Date | null | undefined): d is Date {
  return d instanceof Date && !Number.isNaN(d.getTime());
}

/**
 * Format an toàn: Date invalid/locale lạ → trả fallback, KHÔNG throw.
 * Đây là lớp chặn cuối trước khi đưa chuỗi vào React tree.
 */
export function safeFormatDate(
  d: Date | null | undefined,
  locale: string,
  opts: Intl.DateTimeFormatOptions,
  fallback = '—',
): string {
  if (!isValidDate(d)) return fallback;
  try {
    return new Intl.DateTimeFormat(locale, opts).format(d);
  } catch {
    return fallback;
  }
}

/** Chuyển "YYYY-MM-DD" → Date an toàn (null nếu chuỗi sai). */
export function parseIsoDate(iso: string): Date | null {
  const d = new Date(`${iso}T12:00:00`);
  return isValidDate(d) ? d : null;
}
