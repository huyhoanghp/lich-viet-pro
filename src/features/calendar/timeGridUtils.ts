/**
 * Time Grid utils — khối giờ kéo-thả (Phase 10 #5, LOG #046 duyệt).
 * Thuần (unit test được): hình học block, snap 15′, dịch giờ giữ thời lượng.
 * Tác vụ chỉ áp dụng sự kiện CÓ GIỜ (không allDay). Series hiển thị read-only
 * (kéo sẽ đổi toàn chuỗi — không hợp ngữ cảnh khối giờ, chờ đặc tả riêng).
 */

import { endMinutesFrom } from '../../lib/timeSpan';

export const PX_PER_HOUR = 56;
export const SLOT_MIN = 30;
export const SNAP_MIN = 15;

export interface BlockGeometry {
  top: number;
  height: number;
}

/** Hình học block từ phút trong ngày (clamp vào 0..1440, tối thiểu 30′). */
export function blockGeometry(startMin: number, endMin: number, pxPerHour = PX_PER_HOUR): BlockGeometry {
  const pxPerMin = pxPerHour / 60;
  const s = Math.max(0, Math.min(1440, startMin));
  const e = Math.max(s, Math.min(1440, endMin));
  const top = s * pxPerMin;
  const height = Math.max(SLOT_MIN * pxPerMin, (e - s) * pxPerMin);
  return { top, height };
}

/** Lấy phút trong ngày từ ISO cục bộ "YYYY-MM-DDTHH:mm[:ss]". */
export function isoMinutes(iso: string): number {
  const time = iso.length > 10 ? iso.slice(11, 16) : '09:00';
  const [h, m] = time.split(':');
  const hh = Number.parseInt(h, 10);
  const mm = Number.parseInt(m, 10);
  if (!Number.isFinite(hh) || !Number.isFinite(mm)) return 9 * 60;
  return Math.max(0, Math.min(1439, hh * 60 + mm));
}

/** Snap về bội step (mặc định 15′). */
export function snapMinutes(min: number, step = SNAP_MIN): number {
  return Math.round(min / step) * step;
}

export interface ShiftResult {
  start: string;
  end: string;
  /** true nếu thay đổi thực sự (khác ban đầu). */
  changed: boolean;
}

/** Định dạng phút (0..1439) thành "HH:mm". */
export function minutesToHHmm(min: number): string {
  const clamped = Math.max(0, Math.min(1439, min));
  const h = Math.floor(clamped / 60);
  const m = clamped % 60;
  return `${`${h}`.padStart(2, '0')}:${`${m}`.padStart(2, '0')}`;
}

/** "YYYY-MM-DD" → hôm sau (UTC-safe, không đụng timezone). */
export function nextDayISO(day: string): string {
  const [y, m, d] = day.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  dt.setUTCDate(dt.getUTCDate() + 1);
  return `${dt.getUTCFullYear()}-${`${dt.getUTCMonth() + 1}`.padStart(2, '0')}-${`${dt.getUTCDate()}`.padStart(2, '0')}`;
}

/**
 * Dịch block theo delta phút (dương = xuống dưới), giữ thời lượng, clamp
 * trong 0..1440. startISO/endISO là ISO cục bộ "YYYY-MM-DDTHH:mm" của CÙNG
 * ngày (khối giờ v1 chỉ dịch trong ngày — ND kéo dọc đổi giờ). Block chạm
 * đáy (end 1440) → end ghi "ngày kế T00:00" (chuẩn ISO, app hỗ trợ cross-day).
 * LOG #067: end "ngày sau T00:xx" (qua nửa đêm) → thời lượng tính +1440 —
 * kéo/resixe KHÔNG làm mất thời lượng nữa (trước đây dur bị âm → ép 30′).
 */
export function shiftTimes(startISO: string, endISO: string, deltaMin: number): ShiftResult {
  if (startISO.length <= 10 || endISO.length <= 10) {
    return { start: startISO, end: endISO, changed: false };
  }
  const day = startISO.slice(0, 10);
  const s0 = isoMinutes(startISO);
  const e0 = endMinutesFrom(startISO, endISO) ?? 1440;
  const dur = Math.max(SLOT_MIN, e0 - s0);
  let s1 = snapMinutes(s0 + deltaMin);
  if (e0 > 1440) {
    // LOG #067: block gốc ĐÃ qua nửa đêm → cho tràn nửa đêm (clamp bội 15 ≤ 23:45)
    s1 = Math.max(0, Math.min(1425, s1));
  } else {
    s1 = Math.max(0, Math.min(1440 - dur, s1));
  }
  const e1 = s1 + dur;
  const start = `${day}T${minutesToHHmm(s1)}`;
  const end = e1 >= 1440 ? `${nextDayISO(day)}T${minutesToHHmm(e1 - 1440)}` : `${day}T${minutesToHHmm(e1)}`;
  const startBefore = `${day}T${minutesToHHmm(s0)}`;
  return { start, end, changed: start !== startBefore };
}

/* ---------- 10#6 (LOG #050): tạo nhanh + resize mép block ---------- */

/** Khoảng phút trong ngày của selection trên lưới trống (snap 15′, ≤1440).
 * Tap (start===end) → 60′; kéo → tối thiểu 15′. */
export function blankRangeFrom(yStartMin: number, yEndMin: number): { start: number; end: number } {
  const a = snapMinutes(Math.max(0, Math.min(1440, yStartMin)));
  const b = snapMinutes(Math.max(0, Math.min(1440, yEndMin)));
  if (a === b) {
    // tap 1 điểm → khung 60 phút mặc định, chạm đáy thì co lại
    return { start: a, end: Math.min(1440, a + 60) };
  }
  return a < b
    ? { start: a, end: Math.min(1440, Math.max(a + SLOT_MIN, b)) }
    : { start: b, end: Math.min(1440, Math.max(b + SLOT_MIN, a)) };
}

export type ResizeMode = 'resize-start' | 'resize-end';

/**
 * Đổi mép block (kéo handle trên/dưới): giữ mép kia, snap 15′, tối thiểu
 * SLOT_MIN (30′), clamp 0..1440. Trả khoảng phút mới + cờ có thay đổi.
 */
export function resizeRange(
  startMin: number,
  endMin: number,
  mode: ResizeMode,
  deltaMin: number,
): { start: number; end: number; changed: boolean } {
  if (mode === 'resize-start') {
    // kéo mép trên: mép dưới giữ nguyên (đổi thời lượng theo start)
    const s = Math.max(0, Math.min(endMin - SLOT_MIN, snapMinutes(startMin + deltaMin)));
    return { start: s, end: endMin, changed: s !== startMin };
  }
  // kéo mép dưới: mép trên giữ nguyên
  const e = Math.max(startMin + SLOT_MIN, Math.min(1440, snapMinutes(endMin + deltaMin)));
  return { start: startMin, end: e, changed: e !== endMin };
}

/**
 * Khoảng giờ ISO từ selection lưới trống cho NGÀY đã chọn — dùng khi mở
 * editor tạo nhanh (tap → 60′, kéo-chọn → theo khung).
 */
export function blankSlotISO(
  dayISO: string,
  startMin: number,
  endMin: number,
): { start: string; end: string } {
  const endOfs = endMin >= 1440 ? nextDayISO(dayISO) : dayISO;
  const endMinN = endMin >= 1440 ? 0 : endMin;
  return {
    start: `${dayISO}T${minutesToHHmm(startMin)}`,
    end: `${endOfs}T${minutesToHHmm(endMinN)}`,
  };
}
