import { describe, expect, it } from 'vitest';
import {
  solar2Lunar,
  lunar2Solar,
  lunarMonthLength,
  VN_TIMEZONE,
  dateToLunar,
} from '../conversion';
import { jdFromDate, jdToDate } from '../jd';
import { getSunLongitudeIndex } from '../astronomy';

/**
 * LUNAR-INV-01..06 — bất biến toán học (không phụ thuộc fixture):
 * bắt lỗi hệ thống trên toàn dải, kể cả nơi không có fixture.
 */

describe('Lunar invariants — tính chất bất biến', () => {
  it('LUNAR-INV-01: JD round-trip chính xác toàn dải 1900–2100 (mỗi 7 ngày)', () => {
    for (let jd = jdFromDate(1, 1, 1900); jd <= jdFromDate(31, 12, 2100); jd += 7) {
      const [d, m, y] = jdToDate(jd);
      expect(jdFromDate(d, m, y), `jd=${jd}`).toBe(jd);
    }
  });

  it('LUNAR-INV-02: round-trip dương→âm→dương chính xác 1900–2100 (mỗi 5 ngày)', () => {
    for (let jd = jdFromDate(1, 1, 1900); jd <= jdFromDate(31, 12, 2100); jd += 5) {
      const [d, m, y] = jdToDate(jd);
      const lunar = solar2Lunar(d, m, y, VN_TIMEZONE);
      const [d2, m2, y2] = lunar2Solar(lunar.day, lunar.month, lunar.year, lunar.isLeapMonth, VN_TIMEZONE);
      expect({ d: d2, m: m2, y: y2, jd }, `round-trip jd=${jd}`).toEqual({ d, m, y, jd });
    }
  });

  it('LUNAR-INV-03: ngày âm luôn trong [1..30], tháng trong [1..12]', () => {
    for (let jd = jdFromDate(1, 1, 1900); jd <= jdFromDate(31, 12, 2100); jd += 13) {
      const [d, m, y] = jdToDate(jd);
      const lunar = solar2Lunar(d, m, y, VN_TIMEZONE);
      expect(lunar.day, `jd=${jd}`).toBeGreaterThanOrEqual(1);
      expect(lunar.day, `jd=${jd}`).toBeLessThanOrEqual(30);
      expect(lunar.month, `jd=${jd}`).toBeGreaterThanOrEqual(1);
      expect(lunar.month, `jd=${jd}`).toBeLessThanOrEqual(12);
    }
  });

  it('LUNAR-INV-04: tháng âm chứa Đông chí luôn là tháng 11 (quy tắc sóc — định nghĩa lịch VN)', () => {
    for (let year = 1900; year <= 2100; year += 3) {
      // Ngày Đông chí = ngày trước ngày đầu tiên có chỉ số kinh độ Mặt Trời = 9 (270°)
      // (chỉ số được tính tại nửa đêm đầu ngày theo ICT — idx=9 nghĩa là Mặt Trời đã
      // vượt 270° trước nửa đêm đó, tức Đông chí rơi vào ngày hôm trước)
      let dongChiDay = 0;
      for (let d = 18; d <= 27; d++) {
        const jd = jdFromDate(d, 12, year);
        if (getSunLongitudeIndex(jd, VN_TIMEZONE) === 9) {
          dongChiDay = d - 1;
          break;
        }
      }
      expect(dongChiDay, `Đông chí ${year}`).toBeGreaterThanOrEqual(18);
      const lunar = solar2Lunar(dongChiDay, 12, year, VN_TIMEZONE);
      expect(lunar.month, `Đông chí ${dongChiDay}/12/${year}`).toBe(11);
      expect(lunar.isLeapMonth, `Đông chí ${dongChiDay}/12/${year}`).toBe(false);
    }
  });

  it('LUNAR-INV-05: năm âm có nhiều nhất MỘT tháng nhuận, độ dài năm 353–385 ngày', () => {
    for (let year = 1900; year <= 2100; year += 2) {
      const months: Array<{ month: number; leap: boolean }> = [];
      // duyệt mùng 1 các tháng bằng lunar2Solar
      let leapCount = 0;
      for (let month = 1; month <= 12; month++) {
        for (const leap of [false, true]) {
          const [d] = lunar2Solar(1, month, year, leap, VN_TIMEZONE);
          if (d !== 0) {
            months.push({ month, leap });
            if (leap) leapCount++;
          }
        }
      }
      expect(leapCount, `năm ${year}`).toBeLessThanOrEqual(1);
      // độ dài năm
      const len = ((): number => {
        const first = months[0];
        // tìm mùng 1 tháng Giêng của năm này và năm sau
        const [d1, m1, y1] = lunar2Solar(1, 1, year, false, VN_TIMEZONE);
        const [d2, m2, y2] = lunar2Solar(1, 1, year + 1, false, VN_TIMEZONE);
        void first;
        return jdFromDate(d2, m2, y2) - jdFromDate(d1, m1, y1);
      })();
      expect(len, `độ dài năm âm ${year}`).toBeGreaterThanOrEqual(353);
      expect(len, `độ dài năm âm ${year}`).toBeLessThanOrEqual(385);
    }
  });

  it('LUNAR-INV-06: độ dài tháng âm luôn 29 hoặc 30 (toàn dải, qua mùng 1 thực tế)', () => {
    for (let year = 1900; year <= 2100; year += 4) {
      for (let month = 1; month <= 12; month++) {
        const len = lunarMonthLength(month, year, false, VN_TIMEZONE);
        expect([29, 30], `tháng ${month}/${year}`).toContain(len);
      }
    }
  });

  it('LUNAR-INV-07: dateToLunar khớp solar2Lunar', () => {
    const dates = [
      new Date(2026, 1, 17), // Tết Bính Ngọ
      new Date(2025, 6, 24), // mùng 1 tháng 6 nhuận 2025
      new Date(2000, 0, 1),
    ];
    for (const dt of dates) {
      const a = dateToLunar(dt, VN_TIMEZONE);
      const b = solar2Lunar(dt.getDate(), dt.getMonth() + 1, dt.getFullYear(), VN_TIMEZONE);
      expect(a).toEqual(b);
    }
  });
});
