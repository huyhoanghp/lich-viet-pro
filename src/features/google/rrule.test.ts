/**
 * RRULE-TEST: parseRrule/buildRrule (P4-05).
 * Subset hỗ trợ: FREQ, INTERVAL, BYDAY (thường + 2MO tháng), UNTIL, COUNT.
 */
import { describe, expect, it } from 'vitest';
import { buildRrule, parseRrule } from './rrule';
import type { SolarRule } from '../../engines/recurrence/solar';

describe('parseRrule', () => {
  it('RRULE-01: WEEKLY BYDAY nhiều ngày → exact, byDay đúng', () => {
    const res = parseRrule(['RRULE:FREQ=WEEKLY;BYDAY=MO,WE,FR']);
    expect(res).not.toBeNull();
    expect(res!.exact).toBe(true);
    expect(res!.rule.freq).toBe('weekly');
    expect(res!.rule.byDay).toEqual([1, 3, 5]);
    expect(res!.unsupported).toEqual([]);
  });

  it('RRULE-02: MONTHLY BYDAY=2MO → nthWeekday + nthWeek=2', () => {
    const res = parseRrule(['RRULE:FREQ=MONTHLY;BYDAY=2MO']);
    expect(res!.exact).toBe(true);
    expect(res!.rule.monthlyMode).toBe('nthWeekday');
    expect(res!.rule.nthWeek).toBe(2);
    expect(res!.rule.byDay).toEqual([1]);
  });

  it('RRULE-03: BYMONTH ngoài subset → exact=false', () => {
    const res = parseRrule(['RRULE:FREQ=MONTHLY;BYMONTHDAY=15']);
    expect(res!.exact).toBe(false);
    expect(res!.unsupported).toContain('BYMONTHDAY');
  });

  it('RRULE-04: INTERVAL + UNTIL đọc đúng', () => {
    const res = parseRrule(['RRULE:FREQ=DAILY;INTERVAL=3;UNTIL=20261231T235959Z']);
    expect(res!.rule.interval).toBe(3);
    expect(res!.rule.until).toBe('2026-12-31');
    expect(res!.rule.count).toBeNull();
  });

  it('RRULE-05: không có RRULE → null', () => {
    expect(parseRrule(['RECURRENCE-ID:xyz'])).toBeNull();
    expect(parseRrule(undefined)).toBeNull();
  });
});

describe('buildRrule (roundtrip)', () => {
  const cases: Array<[SolarRule, string]> = [
    [{ freq: 'daily', interval: 1, until: null, count: null }, 'RRULE:FREQ=DAILY'],
    [{ freq: 'weekly', interval: 2, byDay: [1, 5], until: null, count: null }, 'RRULE:FREQ=WEEKLY;INTERVAL=2;BYDAY=MO,FR'],
    [{ freq: 'monthly', interval: 1, byDay: [3], monthlyMode: 'nthWeekday', nthWeek: 2, until: null, count: null }, 'RRULE:FREQ=MONTHLY;BYDAY=2WE'],
    [{ freq: 'yearly', interval: 1, until: '2027-01-31', count: null }, 'RRULE:FREQ=YEARLY;UNTIL=20270131T235959Z'],
  ];

  it.each(cases)('RRULE-RT: %s', (rule, expected) => {
    expect(buildRrule(rule)).toEqual([expected]);
  });

  it('RRULE-RT-05: parse → build → parse ổn định (roundtrip)', () => {
    const original = ['RRULE:FREQ=WEEKLY;INTERVAL=2;BYDAY=TU,SA;COUNT=10'];
    const first = parseRrule(original)!;
    const rebuilt = buildRrule(first.rule);
    const second = parseRrule(rebuilt)!;
    expect(second.exact).toBe(true);
    expect(second.rule.freq).toBe(first.rule.freq);
    expect(second.rule.interval).toBe(first.rule.interval);
    expect(second.rule.byDay).toEqual(first.rule.byDay);
    expect(second.rule.count).toBe(first.rule.count);
  });
});
