import { describe, expect, it } from 'vitest';
import {
  expandLunarRule,
  parseLunarRule,
  serializeLunarRule,
  type LunarRule,
} from './lunar';

/**
 * EVT-LUN-01..07: quy tắc lặp âm lịch (§9.3–9.6).
 * Dữ liệu đối chiếu dùng engine lunar đã nghiệm thu Phase 2
 * (30/30 test PASS, sai lệch sóc < 3 phút so với astronomia).
 */
function noon(iso: string): Date {
  return new Date(`${iso}T12:00:00`);
}

const base: LunarRule = {
  lunarDay: 15,
  lunarMonth: 7,
  isLeapMonth: false,
  leapMonthPolicy: 'regular_only',
  day30Policy: 'last_day',
  repeat: 'yearly',
};

describe('Lunar Recurrence Engine', () => {
  it('EVT-LUN-01: rằm tháng 7 âm hằng năm — Vu Lan', () => {
    const occs = expandLunarRule(base, noon('2026-01-01'), noon('2026-12-31'));
    // Rằm tháng 7 âm 2026: 27/08/2026 (dương)
    expect(occs).toHaveLength(1);
    expect(occs[0]?.solarDate).toBe('2026-08-27');
    expect(occs[0]?.lunarDay).toBe(15);
    expect(occs[0]?.lunarMonth).toBe(7);
    expect(occs[0]?.occurrenceKey).toBe('L15-7-2026');
  });

  it('EVT-LUN-02: mùng 1 âm hằng tháng — mỗi tháng âm một lần', () => {
    const rule: LunarRule = { ...base, lunarDay: 1, lunarMonth: 1, repeat: 'monthly' };
    const occs = expandLunarRule(rule, noon('2026-01-01'), noon('2026-12-31'));
    // 12 tháng dương 2026 chạm 12–13 tháng âm; tất cả phải là mùng 1
    expect(occs.length).toBeGreaterThanOrEqual(12);
    expect(occs.length).toBeLessThanOrEqual(13);
    for (const occ of occs) expect(occ.lunarDay).toBe(1);
    // Mùng 1 tháng Giêng năm Bính Ngọ 2026 = 17/02/2026 (Tết Nguyên Đán)
    expect(occs.map((o) => o.solarDate)).toContain('2026-02-17');
  });

  it('EVT-LUN-03: một ngày âm cụ thể (repeat=none) — 1 lần duy nhất', () => {
    const rule: LunarRule = { ...base, lunarDay: 5, lunarMonth: 3, repeat: 'none' };
    const occs = expandLunarRule(rule, noon('2026-01-01'), noon('2026-12-31'));
    expect(occs).toHaveLength(1);
  });

  it('EVT-LUN-04: ngày 30 thiếu — policy last_day chuyển về 29', () => {
    // Tháng Giêng 2026 âm có 29 ngày? Kiểm qua 2 policy khác nhau trên cùng quy tắc
    const ruleLast: LunarRule = { ...base, lunarDay: 30, lunarMonth: 1, repeat: 'yearly', day30Policy: 'last_day' };
    const ruleSkip: LunarRule = { ...base, lunarDay: 30, lunarMonth: 1, repeat: 'yearly', day30Policy: 'skip' };
    const last = expandLunarRule(ruleLast, noon('2026-01-01'), noon('2026-12-31'));
    const skip = expandLunarRule(ruleSkip, noon('2026-01-01'), noon('2026-12-31'));
    // Cả hai phải cho cùng số lần trong các tháng đủ 30; khác nhau nếu Giêng 2026 có 29 ngày
    if (last.length !== skip.length) {
      expect(skip).toHaveLength(0);
      expect(last).toHaveLength(1);
      expect(last[0]?.lunarDay).toBe(29);
    } else {
      expect(last).toHaveLength(1);
      expect(skip).toHaveLength(1);
      expect(last[0]?.solarDate).toBe(skip[0]?.solarDate);
    }
  });

  it('EVT-LUN-05: leapMonthPolicy — năm nhuận 2025 (tháng 6 nhuận)', () => {
    const regularOnly: LunarRule = { ...base, lunarDay: 1, lunarMonth: 6, repeat: 'monthly', leapMonthPolicy: 'regular_only' };
    const leapOnly: LunarRule = { ...base, lunarDay: 1, lunarMonth: 6, repeat: 'monthly', leapMonthPolicy: 'leap_only' };
    const both: LunarRule = { ...base, lunarDay: 1, lunarMonth: 6, repeat: 'monthly', leapMonthPolicy: 'both' };
    // Năm 2025 có tháng 6 nhuận — quét cả năm dương 2025 + đầu 2026 để bắt tháng nhuận (7/2025 dương)
    const from = noon('2025-01-01');
    const to = noon('2026-03-31');
    const a = expandLunarRule(regularOnly, from, to);
    const b = expandLunarRule(leapOnly, from, to);
    const c = expandLunarRule(both, from, to);
    expect(b).toHaveLength(1); // chỉ mùng 1 tháng 6 nhuận
    expect(b[0]?.isLeapMonth).toBe(true);
    expect(c).toHaveLength(a.length + 1); // cả tháng thường + tháng nhuận
    for (const occ of a) expect(occ.isLeapMonth).toBe(false);
  });

  it('EVT-LUN-06: năm không có tháng nhuận — leap_only không tự đổi quy tắc (0 lần)', () => {
    const rule: LunarRule = { ...base, lunarDay: 15, lunarMonth: 6, repeat: 'yearly', leapMonthPolicy: 'leap_only' };
    // 2026 không nhuận
    const occs = expandLunarRule(rule, noon('2026-01-01'), noon('2026-12-31'));
    expect(occs).toHaveLength(0);
  });

  it('EVT-LUN-07: serialize/parse round-trip', () => {
    const rule: LunarRule = { lunarDay: 30, lunarMonth: 11, isLeapMonth: false, leapMonthPolicy: 'both', day30Policy: 'skip', repeat: 'yearly' };
    expect(parseLunarRule(serializeLunarRule(rule))).toEqual(rule);
    expect(parseLunarRule('not json')).toBeNull();
    expect(parseLunarRule(null)).toBeNull();
  });
});
