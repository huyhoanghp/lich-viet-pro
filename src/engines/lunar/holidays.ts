/**
 * Ngày lễ / sự kiện truyền thống Việt Nam (dương + âm).
 * Phase 2: xác định ngày lễ để nhấn mạnh trên lịch — chưa gắn reminder (Phase 3).
 */
import { jdFromDate, lunar2Solar, solar2Lunar, type LunarDate } from './conversion';

export type HolidayKind = 'solar' | 'lunar';

export interface Holiday {
  kind: HolidayKind;
  /** ngày dương (nếu kind=solar) hoặc ngày âm (nếu kind=lunar) */
  day: number;
  month: number;
  /** key i18n */
  nameKey: string;
  /** tên tiếng Việt mặc định (fallback) */
  name: string;
  /** lễ chính thức / phổ biến */
  major: boolean;
}

export interface DateHoliday extends Holiday {
  /** Nhãn rút gọn cho ô lịch (vd "Tết", "30 Tết") */
  shortName: string;
}

export const SOLAR_HOLIDAYS: Holiday[] = [
  { kind: 'solar', day: 1, month: 1, nameKey: 'holiday.newYear', name: 'Tết Dương lịch', major: true },
  { kind: 'solar', day: 14, month: 2, nameKey: 'holiday.valentine', name: 'Lễ tình nhân', major: false },
  { kind: 'solar', day: 8, month: 3, nameKey: 'holiday.intlWomen', name: 'Quốc tế Phụ nữ', major: false },
  { kind: 'solar', day: 30, month: 4, nameKey: 'holiday.reunification', name: 'Ngày giải phóng miền Nam', major: true },
  { kind: 'solar', day: 1, month: 5, nameKey: 'holiday.labour', name: 'Quốc tế Lao động', major: true },
  { kind: 'solar', day: 1, month: 6, nameKey: 'holiday.intlChildren', name: 'Quốc tế Thiếu nhi', major: false },
  { kind: 'solar', day: 2, month: 9, nameKey: 'holiday.nationalDay', name: 'Quốc khánh', major: true },
  { kind: 'solar', day: 20, month: 10, nameKey: 'holiday.vnWomen', name: 'Ngày Phụ nữ Việt Nam', major: false },
  { kind: 'solar', day: 20, month: 11, nameKey: 'holiday.teacherDay', name: 'Ngày Nhà giáo Việt Nam', major: false },
  { kind: 'solar', day: 22, month: 12, nameKey: 'holiday.armyDay', name: 'Thành lập QĐND Việt Nam', major: false },
  { kind: 'solar', day: 24, month: 12, nameKey: 'holiday.christmasEve', name: 'Đêm Giáng sinh', major: false },
  { kind: 'solar', day: 25, month: 12, nameKey: 'holiday.christmas', name: 'Lễ Giáng sinh', major: false },
];

export const LUNAR_HOLIDAYS: Holiday[] = [
  { kind: 'lunar', day: 1, month: 1, nameKey: 'holiday.tet', name: 'Tết Nguyên Đán', major: true },
  { kind: 'lunar', day: 2, month: 1, nameKey: 'holiday.tetDay2', name: 'Tết ngày 2', major: true },
  { kind: 'lunar', day: 3, month: 1, nameKey: 'holiday.tetDay3', name: 'Tết ngày 3', major: true },
  { kind: 'lunar', day: 15, month: 1, nameKey: 'holiday.nguyenTieu', name: 'Tết Nguyên Tiêu (Rằm tháng Giêng)', major: false },
  { kind: 'lunar', day: 3, month: 3, nameKey: 'holiday.hanThuc', name: 'Tết Hàn thực', major: false },
  { kind: 'lunar', day: 10, month: 3, nameKey: 'holiday.hungKings', name: 'Giỗ tổ Hùng Vương', major: true },
  { kind: 'lunar', day: 15, month: 4, nameKey: 'holiday.buddhaBirthday', name: 'Lễ Phật Đản', major: false },
  { kind: 'lunar', day: 5, month: 5, nameKey: 'holiday.doanNgo', name: 'Tết Đoan Ngọ', major: false },
  { kind: 'lunar', day: 15, month: 7, nameKey: 'holiday.vuLan', name: 'Lễ Vu Lan', major: false },
  { kind: 'lunar', day: 15, month: 8, nameKey: 'holiday.trungThu', name: 'Tết Trung Thu', major: true },
  { kind: 'lunar', day: 23, month: 12, nameKey: 'holiday.taoQuan', name: 'Tết Táo Quân (ông Công ông Táo)', major: false },
  { kind: 'lunar', day: 30, month: 12, nameKey: 'holiday.giaoThua', name: 'Tất niên — Giao thừa', major: true },
];

function shorten(nameKey: string, name: string): string {
  switch (nameKey) {
    case 'holiday.tet': return 'Tết';
    case 'holiday.giaoThua': return '30 Tết';
    case 'holiday.hungKings': return 'Giỗ tổ';
    case 'holiday.trungThu': return 'T.Thu';
    case 'holiday.doanNgo': return 'Đoan Ngọ';
    case 'holiday.newYear': return 'DL 1/1';
    case 'holiday.reunification': return '30/4';
    case 'holiday.labour': return '1/5';
    case 'holiday.nationalDay': return '2/9';
    case 'holiday.christmas': return 'Noel';
    default: return name;
  }
}

function withShort(h: Holiday): DateHoliday {
  return { ...h, shortName: shorten(h.nameKey, h.name) };
}

/** Số ngày của tháng âm (không nhuận) — 29 hoặc 30. */
function lunarMonthLength(month: number, year: number): number {
  const [d1, m1, y1] = lunar2Solar(1, month, year, false);
  if (d1 === 0) return 30;
  const nextMonth = month === 12 ? 1 : month + 1;
  const nextYear = month === 12 ? year + 1 : year;
  const [d2, m2, y2] = lunar2Solar(1, nextMonth, nextYear, false);
  if (d2 === 0) return 30;
  return jdFromDate(d2, m2, y2) - jdFromDate(d1, m1, y1);
}

/** Tất cả lễ của một ngày dương lịch (cả dương + âm). */
export function getHolidays(date: Date): DateHoliday[] {
  const d = date.getDate();
  const m = date.getMonth() + 1;
  const result: DateHoliday[] = [];

  for (const h of SOLAR_HOLIDAYS) {
    if (h.day === d && h.month === m) {
      result.push(withShort(h));
    }
  }

  result.push(...getLunarHolidays(solar2Lunar(d, m, date.getFullYear())));
  return result;
}

/** Lễ âm của một ngày âm lịch cụ thể. Lễ âm không tính trên tháng nhuận. */
export function getLunarHolidays(lunar: LunarDate): DateHoliday[] {
  if (lunar.isLeapMonth) return [];
  const result: DateHoliday[] = [];
  for (const h of LUNAR_HOLIDAYS) {
    if (h.day !== lunar.day || h.month !== lunar.month) continue;
    if (h.day === 30 && h.month === 12) {
      // "30 Tết": nếu tháng Chạp chỉ có 29 ngày → Giao thừa rơi vào 29/12
      const chapaLength = lunarMonthLength(12, lunar.year);
      const targetDay = chapaLength === 29 ? 29 : 30;
      if (lunar.day !== targetDay) continue;
    }
    result.push(withShort(h));
  }
  return result;
}

/** Lễ lớn gần nhất kể từ một ngày (quét tối đa 400 ngày tới). */
export function nextMajorHoliday(from: Date, maxDays = 400): { holiday: DateHoliday; date: Date } | null {
  const probe = new Date(from.getFullYear(), from.getMonth(), from.getDate());
  for (let i = 0; i < maxDays; i++) {
    const holidays = getHolidays(probe).filter((h) => h.major);
    if (holidays.length > 0) {
      return { holiday: holidays[0], date: new Date(probe) };
    }
    probe.setDate(probe.getDate() + 1);
  }
  return null;
}

/** Ngày cuối năm âm lịch (Giao thừa dương lịch) của năm âm. */
export function giaoThuaDate(lunarYear: number): Date | null {
  const [d, m, y] = lunar2Solar(1, 1, lunarYear + 1, false);
  if (d === 0) return null;
  const tet = new Date(y, m - 1, d);
  tet.setDate(tet.getDate() - 1);
  return tet;
}
