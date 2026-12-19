import { describe, expect, it } from 'vitest';
import { foldVN, fuzzyMatch, levenshteinWithin } from './fuzzySearch';

describe('FUZZ — tìm kiếm bỏ dấu + Levenshtein (LOG #067)', () => {
  it('foldVN: bỏ dấu + đ→d + lowercase', () => {
    expect(foldVN('Báo cáo tháng')).toBe('bao cao thang');
    expect(foldVN('Sinh nhật vợ')).toBe('sinh nhat vo');
    expect(foldVN('Ngân hàng Đầu tư')).toBe('ngan hang dau tu');
  });

  it('FUZZ-01: gõ không dấu ra kết quả có dấu', () => {
    expect(fuzzyMatch('Buổi Họp quan trọng', 'hop')).toBe(true);
    expect(fuzzyMatch('Báo cáo tháng 12', 'bao cao')).toBe(true);
    expect(fuzzyMatch('Sinh nhật vợ', 'sinh nhat')).toBe(true);
    expect(fuzzyMatch('Ca trực đêm', 'ca truc')).toBe(true);
  });

  it('FUZZ-02: fuzzy Levenshtein ≤2 cho token ≥4 ký tự', () => {
    expect(fuzzyMatch('Meeting phòng A', 'meating')).toBe(true);
    expect(fuzzyMatch('Tập luyện gym', 'tap luyên')).toBe(true);
    expect(levenshteinWithin('hop', 'hop', 0)).toBe(true);
    expect(levenshteinWithin('hop', 'hoip', 1)).toBe(true);
    expect(levenshteinWithin('hop', 'xyz', 2)).toBe(false);
  });

  it('FUZZ-03: token ngắn dùng prefix, không khớp từ khác', () => {
    expect(fuzzyMatch('Họp nhóm', 'ho')).toBe(true);
    expect(fuzzyMatch('Họp nhóm', 'nh')).toBe(true);
    expect(fuzzyMatch('Họp nhóm', 'xy')).toBe(false);
  });

  it('FUZZ-04: nhiều token — mọi token phải khớp', () => {
    expect(fuzzyMatch('Họp quan trọng với khách', 'hop khach')).toBe(true);
    expect(fuzzyMatch('Họp quan trọng với khách', 'hop xyz')).toBe(false);
  });

  it('FUZZ-05: query rỗng / haystack rỗng', () => {
    expect(fuzzyMatch('Họp', '')).toBe(false);
    expect(fuzzyMatch('', 'hop')).toBe(false);
  });
});
