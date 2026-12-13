/**
 * Tests — LOG #053 Cụm C: đếm ngược lễ tiết (FEST) + giờ làm việc (WU).
 */
import { describe, it, expect } from 'vitest';
import { upcomingFestivals, type UpcomingFestival } from './upcoming';
import { solar2Lunar } from '../../engines/lunar/conversion';
import { normalizeWorkRange, hhmmToMin, minToHHmm } from '../calendar/workHours';

describe('FEST — upcomingFestivals (10#6-C, LOG #053)', () => {
  it('FEST-01: từ 13/12/2026 → chứa Tết Nguyên Đán; ngày đó đúng là âm 1/1 (bất biến engine)', () => {
    const from = new Date(2026, 11, 13);
    const list: UpcomingFestival[] = upcomingFestivals(from, 20);
    const tet = list.find((f) => f.nameKey === 'holiday.tet');
    expect(tet).toBeDefined();
    const l = solar2Lunar(tet!.date.getDate(), tet!.date.getMonth() + 1, tet!.date.getFullYear());
    expect(l.day).toBe(1);
    expect(l.month).toBe(1);
    expect(l.isLeapMonth).toBe(false);
    expect(tet!.isLunar).toBe(true);
  });

  it('FEST-02: daysLeft khớp khoảng cách ngày (Tết từ 13/12/2026)', () => {
    const from = new Date(2026, 11, 13);
    const tet = upcomingFestivals(from, 20).find((f) => f.nameKey === 'holiday.tet')!;
    const diff = Math.round((tet.date.getTime() - from.getTime()) / 86400000);
    expect(tet.daysLeft).toBe(diff);
    expect(tet.daysLeft).toBeGreaterThan(0);
  });

  it('FEST-03: danh sách tăng dần theo ngày, tất cả ≥ from, mặc định 3 phần tử', () => {
    const from = new Date(2026, 11, 13);
    const list = upcomingFestivals(from);
    expect(list.length).toBe(3);
    for (let i = 1; i < list.length; i++) {
      expect(list[i].date.getTime()).toBeGreaterThanOrEqual(list[i - 1].date.getTime());
    }
    for (const f of list) {
      expect(f.date.getTime()).toBeGreaterThanOrEqual(from.getTime());
    }
  });

  it('FEST-04: ngày rơi đúng from → daysLeft 0 (hôm nay)', () => {
    // 1/1 dương — chắc chắn trong bộ countdown
    const list = upcomingFestivals(new Date(2027, 0, 1), 20);
    const ny = list.find((f) => f.nameKey === 'holiday.newYear')!;
    expect(ny).toBeDefined();
    expect(ny.daysLeft).toBe(0);
  });

  it('FEST-05: Tết 2028 sinh từ ngày ngay SAU Tết 2027 (chọn đúng năm âm kế)', () => {
    const tet27 = upcomingFestivals(new Date(2026, 11, 13), 20).find((f) => f.nameKey === 'holiday.tet')!;
    const after = new Date(tet27.date.getFullYear(), tet27.date.getMonth(), tet27.date.getDate() + 1);
    const tet28 = upcomingFestivals(after, 20).find((f) => f.nameKey === 'holiday.tet')!;
    expect(tet28.date.getFullYear()).toBe(tet27.date.getFullYear() + 1);
    const l = solar2Lunar(tet28.date.getDate(), tet28.date.getMonth() + 1, tet28.date.getFullYear());
    expect([l.day, l.month, l.isLeapMonth]).toEqual([1, 1, false]);
  });
});

describe('WU — giờ làm việc (10#6-C, LOG #053)', () => {
  it('WU-01: normalize giữ khoảng hợp lệ', () => {
    expect(normalizeWorkRange(480, 1020)).toEqual({ start: 480, end: 1020 });
  });

  it('WU-02: swap khi start > end + clamp biên', () => {
    expect(normalizeWorkRange(1020, 480)).toEqual({ start: 480, end: 1020 });
    expect(normalizeWorkRange(-50, 2000)).toEqual({ start: 0, end: 1440 });
  });

  it('WU-03: khoảng < 60′ được nâng tối thiểu', () => {
    const r = normalizeWorkRange(600, 630);
    expect(r.end - r.start).toBeGreaterThanOrEqual(60);
  });

  it('WU-04: hhmm ↔ phút roundtrip', () => {
    expect(hhmmToMin('08:00')).toBe(480);
    expect(hhmmToMin('17:00')).toBe(1020);
    expect(minToHHmm(480)).toBe('08:00');
    expect(minToHHmm(1020)).toBe('17:00');
  });
});
