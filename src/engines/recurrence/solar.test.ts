import { describe, expect, it } from 'vitest';
import {
  expandSolarRule,
  nextOccurrenceAfter,
  parseSolarRule,
  serializeSolarRule,
  type SolarRule,
} from './solar';

/**
 * EVT-SOL-01..08: quy tắc lặp dương lịch (§10.2).
 * Anchor dùng giờ trưa để tránh ranh giới DST.
 */
function noon(iso: string): Date {
  return new Date(`${iso}T12:00:00`);
}

function isoOf(d: Date): string {
  const p = (n: number): string => `${n}`.padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

const baseRule: SolarRule = { freq: 'daily', interval: 1, until: null, count: null };

describe('Solar Recurrence Engine', () => {
  it('EVT-SOL-01: hằng ngày — đủ số ngày trong khoảng truy vấn', () => {
    const occs = expandSolarRule(baseRule, noon('2026-01-01'), noon('2026-01-10'), noon('2026-01-14'));
    expect(occs.map(isoOf)).toEqual([
      '2026-01-10',
      '2026-01-11',
      '2026-01-12',
      '2026-01-13',
      '2026-01-14',
    ]);
  });

  it('EVT-SOL-02: mỗi N ngày (interval=3)', () => {
    const rule: SolarRule = { ...baseRule, interval: 3 };
    const occs = expandSolarRule(rule, noon('2026-01-01'), noon('2026-01-01'), noon('2026-01-31'));
    expect(occs.map(isoOf)).toEqual([
      '2026-01-01',
      '2026-01-04',
      '2026-01-07',
      '2026-01-10',
      '2026-01-13',
      '2026-01-16',
      '2026-01-19',
      '2026-01-22',
      '2026-01-25',
      '2026-01-28',
      '2026-01-31',
    ]);
  });

  it('EVT-SOL-03: hằng tuần với byDay [1,3,5] (T2, T4, T6)', () => {
    const rule: SolarRule = { ...baseRule, freq: 'weekly', byDay: [1, 3, 5] };
    const occs = expandSolarRule(rule, noon('2026-01-05'), noon('2026-01-05'), noon('2026-01-18'));
    // 05/01/2026 = Thứ Hai; tuần: 5,7,9 + tuần sau 12,14,16
    expect(occs.map(isoOf)).toEqual([
      '2026-01-05',
      '2026-01-07',
      '2026-01-09',
      '2026-01-12',
      '2026-01-14',
      '2026-01-16',
    ]);
  });

  it('EVT-SOL-04: hằng tháng — ngày 31 bỏ qua tháng ngắn (chuẩn RRULE)', () => {
    const rule: SolarRule = { ...baseRule, freq: 'monthly' };
    const occs = expandSolarRule(rule, noon('2026-01-31'), noon('2026-01-31'), noon('2026-05-31'));
    expect(occs.map(isoOf)).toEqual(['2026-01-31', '2026-03-31', '2026-05-31']);
  });

  it('EVT-SOL-05: hằng năm — anchor 29/2 chỉ xuất hiện năm nhuận', () => {
    const rule: SolarRule = { ...baseRule, freq: 'yearly' };
    const occs = expandSolarRule(rule, noon('2028-02-29'), noon('2027-01-01'), noon('2033-03-01'));
    expect(occs.map(isoOf)).toEqual(['2028-02-29', '2032-02-29']);
  });

  it('EVT-SOL-06: kết thúc theo UNTIL', () => {
    const rule: SolarRule = { ...baseRule, until: '2026-01-12' };
    const occs = expandSolarRule(rule, noon('2026-01-10'), noon('2026-01-01'), noon('2026-02-28'));
    expect(occs.map(isoOf)).toEqual(['2026-01-10', '2026-01-11', '2026-01-12']);
  });

  it('EVT-SOL-07: kết thúc theo COUNT (kể cả vượt khỏi cửa sổ truy vấn)', () => {
    // Anchor 01/01: lần thứ 32 = 01/02, thứ 33 = 02/02, thứ 35 = 04/02
    const rule: SolarRule = { ...baseRule, count: 35 };
    const occs = expandSolarRule(rule, noon('2026-01-01'), noon('2026-02-01'), noon('2026-02-05'));
    expect(occs.map(isoOf)).toEqual(['2026-02-01', '2026-02-02', '2026-02-03', '2026-02-04']);
    const occs3 = expandSolarRule({ ...baseRule, count: 33 }, noon('2026-01-01'), noon('2026-02-01'), noon('2026-02-05'));
    expect(occs3.map(isoOf)).toEqual(['2026-02-01', '2026-02-02']);
    const occs4 = expandSolarRule({ ...baseRule, count: 32 }, noon('2026-01-01'), noon('2026-02-01'), noon('2026-02-05'));
    expect(occs4.map(isoOf)).toEqual(['2026-02-01']);
    const before = expandSolarRule({ ...baseRule, count: 3 }, noon('2026-01-01'), noon('2026-02-01'), noon('2026-03-01'));
    expect(before.map(isoOf)).toEqual([]);
  });

  it('EVT-SOL-08: serialize/parse round-trip + nextOccurrenceAfter', () => {
    const rule: SolarRule = { freq: 'weekly', interval: 2, byDay: [3], until: null, count: 10 };
    const parsed = parseSolarRule(serializeSolarRule(rule));
    expect(parsed).toEqual(rule);
    const next = nextOccurrenceAfter(parsed as SolarRule, noon('2026-01-07'), noon('2026-01-07'));
    // byDay 3 = Thứ Tư, interval 2 tuần → 21/01
    expect(isoOf(next as Date)).toBe('2026-01-21');
  });

  it('EVT-SOL-09: hằng tháng theo thứ N của tháng (thứ Ba tuần thứ 2)', () => {
    const rule: SolarRule = { ...baseRule, freq: 'monthly', monthlyMode: 'nthWeekday', byDay: [2], nthWeek: 2 };
    const occs = expandSolarRule(rule, noon('2026-01-13'), noon('2026-01-01'), noon('2026-04-30'));
    // Thứ Ba tuần 2: 13/01, 10/02, 10/03, 14/04
    expect(occs.map(isoOf)).toEqual(['2026-01-13', '2026-02-10', '2026-03-10', '2026-04-14']);
  });

  it('EVT-SOL-10: hằng tháng tuần cuối cùng (nthWeek=5)', () => {
    const rule: SolarRule = { ...baseRule, freq: 'monthly', monthlyMode: 'nthWeekday', byDay: [1], nthWeek: 5 };
    const occs = expandSolarRule(rule, noon('2026-01-26'), noon('2026-01-01'), noon('2026-03-31'));
    // Thứ Hai tuần cuối: 26/01, 23/02, 30/03
    expect(occs.map(isoOf)).toEqual(['2026-01-26', '2026-02-23', '2026-03-30']);
  });

  it('EVT-SOL-11: Thứ Hai đến Thứ Sáu (byDay 1..5)', () => {
    const rule: SolarRule = { ...baseRule, freq: 'weekly', byDay: [1, 2, 3, 4, 5] };
    const occs = expandSolarRule(rule, noon('2026-01-05'), noon('2026-01-05'), noon('2026-01-11'));
    // Tuần 05–11/01: T2–T6 = 5,6,7,8,9
    expect(occs.map(isoOf)).toEqual(['2026-01-05', '2026-01-06', '2026-01-07', '2026-01-08', '2026-01-09']);
  });
});
