/**
 * Chuyển đổi Dương ↔ Âm lịch Việt Nam (UTC+7).
 * Thuật toán Hồ Ngọc Đức (public domain) — quy tắc sóc + Đông chí,
 * KHÔNG dùng quy tắc lịch Trung Quốc (UTC+8).
 */
import { getNewMoonDay, getSunLongitudeIndex } from './astronomy';
import { int, jdFromDate, jdToDate } from './jd';

/** Múi giờ lịch âm Việt Nam — bắt buộc theo đặc tả (doc §IX). */
export const VN_TIMEZONE = 7;

export interface LunarDate {
  /** Ngày âm 1..30 */
  day: number;
  /** Tháng âm 1..12 */
  month: number;
  /** Năm âm lịch (bắt đầu từ mùng 1 Tết) */
  year: number;
  /** Tháng này có nhuận không */
  isLeapMonth: boolean;
}

function getLunarMonth11(yy: number, timeZone: number): number {
  const off = jdFromDate(31, 12, yy) - 2415021;
  const k = int(off / 29.530588853);
  let nm = getNewMoonDay(k, timeZone);
  const sunLong = getSunLongitudeIndex(nm, timeZone);
  if (sunLong >= 9) {
    nm = getNewMoonDay(k - 1, timeZone);
  }
  return nm;
}

function getLeapMonthOffset(a11: number, timeZone: number): number {
  const k = int((a11 - 2415021.076998695) / 29.530588853 + 0.5);
  let last: number;
  let i = 1;
  let arc = getSunLongitudeIndex(getNewMoonDay(k + i, timeZone), timeZone);
  do {
    last = arc;
    i++;
    arc = getSunLongitudeIndex(getNewMoonDay(k + i, timeZone), timeZone);
  } while (arc !== last && i < 14);
  return i - 1;
}

/** Dương → Âm (UTC+7). */
export function solar2Lunar(
  day: number,
  month: number,
  year: number,
  timeZone: number = VN_TIMEZONE,
): LunarDate {
  const dayNumber = jdFromDate(day, month, year);
  const k = int((dayNumber - 2415021.076998695) / 29.530588853);
  let monthStart = getNewMoonDay(k + 1, timeZone);
  if (monthStart > dayNumber) {
    monthStart = getNewMoonDay(k, timeZone);
  }
  let a11 = getLunarMonth11(year, timeZone);
  let b11 = a11;
  let lunarYear: number;
  if (a11 >= monthStart) {
    lunarYear = year;
    a11 = getLunarMonth11(year - 1, timeZone);
  } else {
    lunarYear = year + 1;
    b11 = getLunarMonth11(year + 1, timeZone);
  }
  const lunarDay = dayNumber - monthStart + 1;
  const diff = int((monthStart - a11) / 29);
  let lunarLeap = 0;
  let lunarMonth = diff + 11;
  if (b11 - a11 > 365) {
    const leapMonthDiff = getLeapMonthOffset(a11, timeZone);
    if (diff >= leapMonthDiff) {
      lunarMonth = diff + 10;
      if (diff === leapMonthDiff) {
        lunarLeap = 1;
      }
    }
  }
  if (lunarMonth > 12) {
    lunarMonth = lunarMonth - 12;
  }
  if (lunarMonth >= 11 && diff < 4) {
    lunarYear -= 1;
  }
  return { day: lunarDay, month: lunarMonth, year: lunarYear, isLeapMonth: lunarLeap === 1 };
}

/**
 * Âm → Dương (UTC+7).
 * Mốc neo theo cấu trúc chuẩn Hồ Ngọc Đức: tháng 1-10 neo tháng 11 âm của năm trước,
 * tháng 11-12 neo tháng 11 âm của cùng năm. leapMonth được chuẩn hóa (giá trị ≤ 0 → +12)
 * để xử lý đúng tháng 11 nhuận đặc biệt (Quý Sửu 2033).
 * @returns [day, month, year] dương lịch; [0,0,0] nếu tháng nhuận không tồn tại.
 */
export function lunar2Solar(
  lunarDay: number,
  lunarMonth: number,
  lunarYear: number,
  isLeapMonth = false,
  timeZone: number = VN_TIMEZONE,
): [number, number, number] {
  let a11: number;
  let b11: number;
  if (lunarMonth < 11) {
    a11 = getLunarMonth11(lunarYear - 1, timeZone);
    b11 = getLunarMonth11(lunarYear, timeZone);
  } else {
    a11 = getLunarMonth11(lunarYear, timeZone);
    b11 = getLunarMonth11(lunarYear + 1, timeZone);
  }
  const k = int(0.5 + (a11 - 2415021.076998695) / 29.530588853);
  let off = lunarMonth - 11;
  if (off < 0) {
    off += 12;
  }
  const hasLeap = b11 - a11 > 365;
  let leapMonth = 0;
  let leapOff = 0;
  if (hasLeap) {
    leapOff = getLeapMonthOffset(a11, timeZone);
    leapMonth = leapOff - 2;
    if (leapMonth <= 0) {
      leapMonth += 12;
    }
  }
  if (isLeapMonth && lunarMonth !== leapMonth) {
    return [0, 0, 0];
  }
  if (hasLeap && (isLeapMonth || off >= leapOff)) {
    off += 1;
  }
  const monthStart = getNewMoonDay(k + off, timeZone);
  return jdToDate(monthStart + lunarDay - 1);
}

/**
 * Tháng nhuận của năm âm lịch (1..12); 0 nếu năm không nhuận.
 * Nhuận tháng 1-10 của năm âm Y nằm giữa tháng 11 âm (Y-1) và tháng 11 âm Y;
 * nhuận tháng 11/12 (hiếm, ví dụ Quý Sửu 2033) nằm giữa tháng 11 âm Y và tháng 11 âm (Y+1).
 */
export function leapMonthOfYear(
  lunarYear: number,
  timeZone: number = VN_TIMEZONE,
): number {
  const a11Prev = getLunarMonth11(lunarYear - 1, timeZone);
  const b11 = getLunarMonth11(lunarYear, timeZone);
  if (b11 - a11Prev > 365) {
    const m = getLeapMonthOffset(a11Prev, timeZone) - 2;
    if (m >= 1 && m <= 10) {
      return m;
    }
  }
  const a11 = getLunarMonth11(lunarYear, timeZone);
  const b11Next = getLunarMonth11(lunarYear + 1, timeZone);
  if (b11Next - a11 > 365) {
    const m = getLeapMonthOffset(a11, timeZone) - 2;
    if (m <= 0) {
      return m + 12;
    }
  }
  return 0;
}

/** Số ngày của tháng âm (29 hoặc 30). */
export function lunarMonthLength(
  lunarMonth: number,
  lunarYear: number,
  isLeapMonth = false,
  timeZone: number = VN_TIMEZONE,
): number {
  const [d1, m1, y1] = lunar2Solar(1, lunarMonth, lunarYear, isLeapMonth, timeZone);
  if (d1 === 0) {
    return 0;
  }
  const jd1 = jdFromDate(d1, m1, y1);
  // Tháng kế: sau tháng thường m là tháng m nhuận (nếu năm có nhuận m), ngược lại là m+1
  let nextMonth = lunarMonth;
  let nextYear = lunarYear;
  let nextLeap = !isLeapMonth;
  if (isLeapMonth || leapMonthOfYear(lunarYear, timeZone) !== lunarMonth) {
    nextLeap = false;
    nextMonth = lunarMonth + 1;
    if (nextMonth > 12) {
      nextMonth = 1;
      nextYear += 1;
    }
  }
  const [d2, m2, y2] = lunar2Solar(1, nextMonth, nextYear, nextLeap, timeZone);
  const jd2 = jdFromDate(d2, m2, y2);
  return jd2 - jd1;
}

/** Độ dài thực của năm âm lịch (353–385 ngày): Tết năm kế trừ Tết năm nay. */
export function lunarYearLength(
  lunarYear: number,
  timeZone: number = VN_TIMEZONE,
): number {
  const [d1, m1, y1] = lunar2Solar(1, 1, lunarYear, false, timeZone);
  const [d2, m2, y2] = lunar2Solar(1, 1, lunarYear + 1, false, timeZone);
  return jdFromDate(d2, m2, y2) - jdFromDate(d1, m1, y1);
}

/** JD từ LunarDate thuận tiện. */
export function lunarToJd(
  lunarDay: number,
  lunarMonth: number,
  lunarYear: number,
  isLeapMonth = false,
  timeZone: number = VN_TIMEZONE,
): number | null {
  const [d, m, y] = lunar2Solar(lunarDay, lunarMonth, lunarYear, isLeapMonth, timeZone);
  if (d === 0) return null;
  return jdFromDate(d, m, y);
}

/** solar2Lunar từ Date object (giờ địa phương). */
export function dateToLunar(date: Date, timeZone: number = VN_TIMEZONE): LunarDate {
  return solar2Lunar(date.getDate(), date.getMonth() + 1, date.getFullYear(), timeZone);
}

/** jd → Date (giờ địa phương của hệ thống). */
export function jdToDateObject(jd: number): Date {
  const [d, m, y] = jdToDate(jd);
  return new Date(y, m - 1, d);
}

export { jdFromDate, jdToDate, int };
