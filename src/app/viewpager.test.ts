import { describe, expect, it } from 'vitest';
import { TAB_ORDER, inPager, snapIndex } from './viewpager';

describe('viewpager helpers', () => {
  it('VP-01: TAB_ORDER đúng thứ tự 5 tab nav', () => {
    expect(TAB_ORDER).toEqual(['/', '/calendar', '/tasks', '/agenda', '/settings']);
  });

  it('VP-02: inPager nhận 5 tab, loại /calendar không? — Lịch CÓ trong pager (chỉ chặn cuộn ngang bằng touch-action), /tools loại', () => {
    expect(inPager('/')).toBe(true);
    expect(inPager('/calendar')).toBe(true);
    expect(inPager('/tasks')).toBe(true);
    expect(inPager('/agenda')).toBe(true);
    expect(inPager('/settings')).toBe(true);
    expect(inPager('/tools')).toBe(false);
    expect(inPager('/khac')).toBe(false);
  });

  it('VP-03: snapIndex làm tròn về trang gần nhất', () => {
    expect(snapIndex(0, 390, 5)).toBe(0);
    expect(snapIndex(390, 390, 5)).toBe(1);
    expect(snapIndex(585, 390, 5)).toBe(2); // 1.5 → 2
    expect(snapIndex(580, 390, 5)).toBe(1); // 1.49 → 1
  });

  it('VP-04: snapIndex kẹp biên + clientWidth 0', () => {
    expect(snapIndex(-100, 390, 5)).toBe(0);
    expect(snapIndex(9999, 390, 5)).toBe(4);
    expect(snapIndex(100, 0, 5)).toBe(0);
  });
});
