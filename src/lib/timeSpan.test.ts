import { describe, expect, it } from 'vitest';
import { minutesOfDay, dayOffsetBetween, addDaysISO, endMinutesFrom, normalizeEndDay } from './timeSpan';

describe('TIMESPAN — khoảng giờ qua nửa đêm (LOG #067)', () => {
  it('minutesOfDay: parse "YYYY-MM-DDTHH:mm"', () => {
    expect(minutesOfDay('2026-12-17T23:00')).toBe(1380);
    expect(minutesOfDay('2026-12-18T00:30')).toBe(30);
    expect(minutesOfDay('2026-12-17')).toBeNull();
    expect(minutesOfDay('rác')).toBeNull();
  });

  it('dayOffsetBetween + addDaysISO (UTC-safe)', () => {
    expect(dayOffsetBetween('2026-12-17T23:00', '2026-12-18T00:30')).toBe(1);
    expect(dayOffsetBetween('2026-12-17T09:00', '2026-12-17T10:00')).toBe(0);
    expect(addDaysISO('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDaysISO('2026-03-01', -1)).toBe('2026-02-28');
  });

  it('endMinutesFrom: end 00:30 ngày sau → 1470 (không phải 30)', () => {
    expect(endMinutesFrom('2026-12-17T23:00', '2026-12-18T00:30')).toBe(1470);
    expect(endMinutesFrom('2026-12-17T09:00', '2026-12-17T10:00')).toBe(600);
    expect(endMinutesFrom('2026-12-17T20:00', '2026-12-19T02:00')).toBe(3000);
  });

  it('normalizeEndDay: endTime < startTime cùng ngày → endDate +1', () => {
    expect(normalizeEndDay('2026-12-17', '2026-12-17', '23:00', '00:30', false)).toBe('2026-12-18');
    expect(normalizeEndDay('2026-12-17', '2026-12-17', '09:00', '10:00', false)).toBe('2026-12-17');
    expect(normalizeEndDay('2026-12-17', '2026-12-17', '23:00', '00:30', true)).toBe('2026-12-17'); // allDay bỏ qua
    expect(normalizeEndDay('2026-12-17', '2026-12-18', '23:00', '00:30', false)).toBe('2026-12-18');
  });
});
