import { describe, expect, it } from 'vitest';
import { TAB_ORDER, nextTab } from './useTabSwipe';

/**
 * TABSWIPE: helper điều hướng vuốt ngang chuyển tab (P-A — LOG #024/#025).
 * Thứ tự: Home → Lịch → Việc → Agenda → Cài đặt; Lịch + Tools KHÔNG tham gia
 * (Lịch giữ cử chỉ riêng: ngang = đổi kỳ — duyệt LOG #025).
 */
describe('nextTab (tab swipe)', () => {
  it('TABSWIPE-01: Home vuốt trái → Lịch; chuỗi đầy đủ theo thứ tự nav', () => {
    expect(nextTab('/', 'next')).toBe('/calendar');
    expect(nextTab('/calendar', 'next')).toBeNull(); // Lịch không tham gia
    expect(nextTab('/tasks', 'next')).toBe('/agenda');
    expect(nextTab('/agenda', 'next')).toBe('/settings');
    expect(nextTab('/settings', 'next')).toBeNull(); // tab cuối
  });

  it('TABSWIPE-02: vuốt phải đi ngược chuỗi; tab đầu = null', () => {
    expect(nextTab('/settings', 'prev')).toBe('/agenda');
    expect(nextTab('/agenda', 'prev')).toBe('/tasks');
    expect(nextTab('/tasks', 'prev')).toBe('/calendar'); // đích là Lịch (navigate thường, không qua swipe hook)
    expect(nextTab('/', 'prev')).toBeNull(); // tab đầu
  });

  it('TABSWIPE-03: Tools + path lạ không điều hướng', () => {
    expect(nextTab('/tools', 'next')).toBeNull();
    expect(nextTab('/tools', 'prev')).toBeNull();
    expect(nextTab('/khong-ton-tai', 'next')).toBeNull();
  });

  it('TABSWIPE-04: TAB_ORDER khớp bottom nav (5 tab)', () => {
    expect(TAB_ORDER).toEqual(['/', '/calendar', '/tasks', '/agenda', '/settings']);
  });
});
