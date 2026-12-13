/**
 * Giờ làm việc cho Khối giờ (10#6-C, LOG #053 — P4).
 * Settings lưu phút trong ngày (workStartMin/workEndMin) + cờ dimOutsideWork.
 */

export interface WorkRange {
  start: number;
  end: number;
}

export const WORK_DEFAULTS = { start: 480, end: 1020 };

/** Clamp + hợp lệ hóa khoảng giờ làm (start < end, biên 0..1440, tối thiểu 60′). */
export function normalizeWorkRange(start: number, end: number): WorkRange {
  const clamp = (v: number): number => Math.max(0, Math.min(1440, Math.round(v)));
  let s = clamp(start);
  let e = clamp(end);
  if (s > e) [s, e] = [e, s];
  if (e - s < 60) e = Math.min(1440, s + 60);
  return { start: s, end: e };
}

export function hhmmToMin(v: string): number {
  const [h, m] = v.split(':').map((x) => parseInt(x, 10));
  if (Number.isNaN(h) || Number.isNaN(m)) return 0;
  return h * 60 + m;
}

export function minToHHmm(min: number): string {
  const h = Math.floor(min / 60);
  const m = min % 60;
  return `${`${h}`.padStart(2, '0')}:${`${m}`.padStart(2, '0')}`;
}
