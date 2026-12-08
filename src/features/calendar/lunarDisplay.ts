import {
  dayCanChi,
  getHolidays,
  getTietKhi,
  monthCanChi,
  solar2Lunar,
  VN_TIMEZONE,
  yearCanChi,
  jdFromDate,
  type CanChi,
  type DateHoliday,
  type LunarDate,
  type TietKhiInfo,
} from '../../engines/lunar';

/** Tổng hợp thông tin lịch âm + lễ của một ngày dương lịch. */
export interface LunarDayInfo {
  lunar: LunarDate;
  dayChi: CanChi;
  monthChi: CanChi;
  yearChi: CanChi;
  tietKhi: TietKhiInfo;
  holidays: DateHoliday[];
}

export function lunarDayInfo(date: Date, timeZone: number = VN_TIMEZONE): LunarDayInfo {
  const lunar = solar2Lunar(date.getDate(), date.getMonth() + 1, date.getFullYear(), timeZone);
  const jd = jdFromDate(date.getDate(), date.getMonth() + 1, date.getFullYear());
  return {
    lunar,
    dayChi: dayCanChi(jd),
    monthChi: monthCanChi(lunar.month, lunar.year),
    yearChi: yearCanChi(lunar.year),
    tietKhi: getTietKhi(date, timeZone),
    holidays: getHolidays(date),
  };
}
