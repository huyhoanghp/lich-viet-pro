/**
 * Lunar Engine — public API.
 * Lịch âm Việt Nam UTC+7 (bắt buộc theo đặc tả, doc §IX).
 */
export { VN_TIMEZONE, solar2Lunar, lunar2Solar, lunarMonthLength, lunarYearLength, lunarToJd, dateToLunar, jdToDateObject } from './conversion';
export type { LunarDate } from './conversion';
export { CAN, CHI, CHI_ANIMAL, yearCanChi, monthCanChi, dayCanChi } from './canChi';
export type { CanChi } from './canChi';
export { TIET_KHI, getTietKhi, tietKhiOfYear } from './tietKhi';
export type { TietKhiInfo } from './tietKhi';
export {
  getHolidays,
  getLunarHolidays,
  nextMajorHoliday,
  SOLAR_HOLIDAYS,
  LUNAR_HOLIDAYS,
} from './holidays';
export type { Holiday, DateHoliday } from './holidays';
export { jdFromDate, jdToDate } from './jd';

/** Tên tháng âm kiểu Việt Nam (mùng 1 hiển thị trên lịch). */
export const LUNAR_MONTH_NAMES_VI = [
  'Giêng', 'Hai', 'Ba', 'Tư', 'Năm', 'Sáu', 'Bảy', 'Tám', 'Chín', 'Mười', 'Một', 'Chạp',
] as const;

/** Nhãn ngày âm ngắn trong ô lịch. Trả null nếu không cần hiện đặc biệt. */
export function lunarCellLabel(lunar: { day: number; month: number; isLeapMonth: boolean }): string | null {
  if (lunar.day === 1) {
    const leap = lunar.isLeapMonth ? ' (N)' : '';
    const name = LUNAR_MONTH_NAMES_VI[lunar.month - 1];
    return `${name}${leap}`;
  }
  return null;
}
