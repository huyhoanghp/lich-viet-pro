import { describe, expect, it } from 'vitest';
import { clampInt, isValidDate, parseIsoDate, safeFormatDate } from './convertUtils';

describe('convertUtils — phòng vệ Tools (P61, LOG #039-5)', () => {
  it('CV-01: clampInt giữ giá trị trong [min,max]', () => {
    expect(clampInt(15, 1, 30, 1)).toBe(15);
    expect(clampInt(99, 1, 30, 1)).toBe(30);
    expect(clampInt(0, 1, 30, 1)).toBe(1);
    expect(clampInt(-5, 1, 12, 3)).toBe(1);
  });

  it('CV-02: clampInt trả fallback cho NaN/Infinity', () => {
    expect(clampInt(Number.NaN, 1, 30, 7)).toBe(7);
    expect(clampInt(Number.POSITIVE_INFINITY, 1, 30, 7)).toBe(7);
    expect(clampInt(Number('abc'), 1, 30, 5)).toBe(5);
    expect(clampInt(Number(''), 1, 30, 5)).toBe(1); // Number('')=0 → kẹp về min
  });

  it('CV-03: isValidDate phân biệt Date hợp lệ/invalid/null', () => {
    expect(isValidDate(new Date(2026, 2, 3, 12))).toBe(true);
    expect(isValidDate(new Date(Number.NaN))).toBe(false);
    expect(isValidDate(null)).toBe(false);
    expect(isValidDate(undefined)).toBe(false);
  });

  it('CV-04: safeFormatDate KHÔNG throw với Date invalid (nguồn crash văng app)', () => {
    const bad = new Date(Number.NaN);
    expect(() => safeFormatDate(bad, 'vi-VN', { weekday: 'long' })).not.toThrow();
    expect(safeFormatDate(bad, 'vi-VN', { weekday: 'long' })).toBe('—');
    expect(safeFormatDate(null, 'vi-VN', { day: '2-digit' }, '?')).toBe('?');
  });

  it('CV-05: safeFormatDate format đúng khi Date hợp lệ', () => {
    const d = new Date(2026, 2, 3, 12);
    const out = safeFormatDate(d, 'vi-VN', { weekday: 'long', day: '2-digit', month: '2-digit', year: 'numeric' });
    expect(out).toContain('2026');
    expect(out).toContain('03');
  });

  it('CV-06: parseIsoDate trả null cho chuỗi sai, Date đúng cho ISO hợp lệ', () => {
    expect(parseIsoDate('2026-12-12')?.getDate()).toBe(12);
    expect(parseIsoDate('abc')).toBeNull();
    expect(parseIsoDate('')).toBeNull();
  });
});
