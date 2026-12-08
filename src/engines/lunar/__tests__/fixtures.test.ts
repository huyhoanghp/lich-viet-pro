import { describe, expect, it } from 'vitest';
import {
  solar2Lunar,
  lunar2Solar,
  lunarMonthLength,
  lunarYearLength,
  VN_TIMEZONE,
} from '../conversion';
import { yearCanChi, dayCanChi } from '../canChi';
import { tietKhiStartDate, TIET_KHI } from '../tietKhi';
import { jdFromDate, jdToDate } from '../jd';
import {
  TET_FIXTURES,
  TRUNG_THU_FIXTURES,
  GIO_TO_FIXTURES,
  CONVERSION_FIXTURES,
  LEAP_MONTH_FIXTURES,
  NON_LEAP_YEARS,
  TIET_KHI_FIXTURES,
  YEAR_CAN_CHI_FIXTURES,
  DAY_CAN_CHI_FIXTURES,
  LUNAR_YEAR_LENGTH_FIXTURES,
} from './fixtures';

/**
 * LUNAR-FIX-01..07 — đối chiếu với dữ liệu tham chiếu ĐỘC LẬP (fixtures.ts).
 * Đây là bộ kiểm thử bắt buộc theo yêu cầu D-14: dữ liệu từ nguồn công bố,
 * KHÔNG sinh từ thuật toán đang test.
 */

function parseISO(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
}

function jdOf(iso: string): number {
  const dt = parseISO(iso);
  return jdFromDate(dt.getDate(), dt.getMonth() + 1, dt.getFullYear());
}

describe('Lunar fixtures — dữ liệu tham chiếu độc lập', () => {
  it('LUNAR-FIX-01: Mùng 1 Tết Nguyên Đán 2010–2030 đúng (mùng 1 tháng Giêng + Can Chi năm)', () => {
    for (const f of TET_FIXTURES) {
      const dt = parseISO(f.solar);
      const lunar = solar2Lunar(dt.getDate(), dt.getMonth() + 1, dt.getFullYear(), VN_TIMEZONE);
      expect(
        { ...lunar, iso: f.solar },
        `Tết ${f.solar} phải là mùng 1 tháng Giêng`,
      ).toEqual({
        day: 1,
        month: 1,
        year: f.lunarYear,
        isLeapMonth: false,
        iso: f.solar,
      });
      expect(yearCanChi(lunar.year).label, `Can Chi Tết ${f.solar}`).toBe(f.canChi);
    }
  });

  it('LUNAR-FIX-02: Tết Trung Thu (15/8 âm) đúng 2010–2029', () => {
    for (const iso of TRUNG_THU_FIXTURES) {
      const dt = parseISO(iso);
      const lunar = solar2Lunar(dt.getDate(), dt.getMonth() + 1, dt.getFullYear(), VN_TIMEZONE);
      expect({ ...lunar, iso }, `Trung thu ${iso}`).toEqual({
        day: 15,
        month: 8,
        year: expect.any(Number),
        isLeapMonth: false,
        iso,
      });
    }
  });

  it('LUNAR-FIX-03: Giỗ tổ Hùng Vương (10/3 âm) đúng 2016–2026', () => {
    for (const iso of GIO_TO_FIXTURES) {
      const dt = parseISO(iso);
      const lunar = solar2Lunar(dt.getDate(), dt.getMonth() + 1, dt.getFullYear(), VN_TIMEZONE);
      expect(lunar.day, iso).toBe(10);
      expect(lunar.month, iso).toBe(3);
      expect(lunar.isLeapMonth, iso).toBe(false);
    }
  });

  it('LUNAR-FIX-04: Các chuyển đổi cụ thể (mùng 2 Tết, Rằm Giêng, 29/30 Chạp)', () => {
    for (const f of CONVERSION_FIXTURES) {
      const dt = parseISO(f.solar);
      const lunar = solar2Lunar(dt.getDate(), dt.getMonth() + 1, dt.getFullYear(), VN_TIMEZONE);
      expect(
        { day: lunar.day, month: lunar.month, year: lunar.year, isLeap: lunar.isLeapMonth, iso: f.solar },
        f.note,
      ).toEqual({ day: f.lunarDay, month: f.lunarMonth, year: f.lunarYear, isLeap: !!f.isLeap, iso: f.solar });
      // chiều ngược
      const [d, m, y] = lunar2Solar(lunar.day, lunar.month, lunar.year, lunar.isLeapMonth, VN_TIMEZONE);
      const back = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      expect(back, `lunar2Solar round-trip ${f.solar}`).toBe(f.solar);
    }
  });

  it('LUNAR-FIX-05: Tháng nhuận 2020(4), 2023(2), 2025(6) + năm không nhuận', () => {
    for (const f of LEAP_MONTH_FIXTURES) {
      const first = parseISO(f.firstDaySolar);
      const lunar = solar2Lunar(first.getDate(), first.getMonth() + 1, first.getFullYear(), VN_TIMEZONE);
      expect(lunar.isLeapMonth, `${f.note}: phải là tháng nhuận`).toBe(true);
      expect(lunar.month, f.note).toBe(f.leapMonth);
      expect(lunar.day, f.note).toBe(1);
      // chiều ngược
      const [d, m, y] = lunar2Solar(1, f.leapMonth, f.year, true, VN_TIMEZONE);
      const back = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      expect(back, `${f.note}: lunar2Solar(1, ${f.leapMonth}, ${f.year}, nhuận)`).toBe(f.firstDaySolar);
    }
    for (const year of NON_LEAP_YEARS) {
      // quét toàn bộ năm — không ngày nào rơi vào tháng nhuận
      const start = jdFromDate(1, 1, year);
      const end = jdFromDate(31, 12, year);
      for (let jd = start; jd <= end; jd += 11) {
        const [d, m, y] = jdToDate(jd);
        const lunar = solar2Lunar(d, m, y, VN_TIMEZONE);
        expect(lunar.isLeapMonth, `năm ${year} không có tháng nhuận (jd=${jd})`).toBe(false);
      }
    }
  });

  it('LUNAR-FIX-06: Tiết khí 2024–2025 đúng ngày bắt đầu (giờ ICT)', () => {
    for (const f of TIET_KHI_FIXTURES) {
      const dt = parseISO(f.solar);
      const start = tietKhiStartDate(TIET_KHI.indexOf(f.name as (typeof TIET_KHI)[number]), dt.getFullYear(), VN_TIMEZONE);
      const iso = `${start.getFullYear()}-${String(start.getMonth() + 1).padStart(2, '0')}-${String(start.getDate()).padStart(2, '0')}`;
      expect(iso, `Tiết ${f.name} ${dt.getFullYear()}${f.note ? ` (${f.note})` : ''}`).toBe(f.solar);
    }
  });

  it('LUNAR-FIX-07: Can Chi năm + Can Chi ngày (2 mốc độc lập) + độ dài năm âm', () => {
    for (const f of YEAR_CAN_CHI_FIXTURES) {
      expect(yearCanChi(f.lunarYear).label, `Can Chi năm ${f.lunarYear}`).toBe(f.canChi);
    }
    for (const f of DAY_CAN_CHI_FIXTURES) {
      expect(dayCanChi(jdOf(f.solar)).label, f.note).toBe(f.canChi);
    }
    for (const f of LUNAR_YEAR_LENGTH_FIXTURES) {
      expect(lunarYearLength(f.lunarYear, VN_TIMEZONE), `Độ dài năm âm ${f.lunarYear}`).toBe(f.length);
    }
  });

  it('LUNAR-FIX-08: Độ dài mọi tháng âm thuộc {29, 30} — quét 2020–2030', () => {
    for (let year = 2020; year <= 2030; year++) {
      for (let month = 1; month <= 12; month++) {
        for (const leap of [false, true]) {
          const len = lunarMonthLength(month, year, leap, VN_TIMEZONE);
          // tháng nhuận không tồn tại → lunar2Solar trả [0,0,0] → lunarMonthLength trả 30 mặc định
          if (leap) continue; // phủ bởi LUNAR-FIX-05/09
          expect([29, 30], `tháng ${month}/${year} phải 29 hoặc 30 ngày`).toContain(len);
        }
      }
    }
  });
});
