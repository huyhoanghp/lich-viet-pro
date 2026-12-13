import { describe, expect, it } from 'vitest';
import { dayTruc, hourCanChi, hoursOfDay, hourRangeLabel } from './vanNien';

/**
 * Dữ liệu đối chiếu từ licham.vn (ngày 13–28/12/2026 — tháng Tý âm Bính Ngọ)
 * + Wikipedia "Giờ hoàng đạo" (Phan Kế Bính). Ghi nguồn trong header vanNien.ts.
 */
const d = (m: number, day: number, year = 2026): Date => new Date(year, m - 1, day);

describe('VAN-9A Giờ Hoàng đạo + Thập nhị Trực (nguồn đối chiếu licham.vn + Wikipedia)', () => {
  it('VAN-01: 12 Trực — 12 ngày liên tiếp 16–27/12/2026 (tháng Tý)', () => {
    // Trực = (chi ngày − chi tháng Tý) mod 12 — nguồn: Kiến Trừ Mãn Bình Định Chấp Phá Nguy Thành Thâu Khai Bế
    expect(dayTruc(d(12, 16)).name).toBe('Kiến'); // Giáp Tý
    expect(dayTruc(d(12, 17)).name).toBe('Trừ'); // Ất Sửu
    expect(dayTruc(d(12, 19)).name).toBe('Bình'); // Đinh Mão
    expect(dayTruc(d(12, 20)).name).toBe('Định'); // Mậu Thìn
    expect(dayTruc(d(12, 21)).name).toBe('Chấp'); // Kỷ Tỵ
    expect(dayTruc(d(12, 22)).name).toBe('Phá'); // Canh Ngọ
    expect(dayTruc(d(12, 23)).name).toBe('Nguy'); // Tân Mùi
    expect(dayTruc(d(12, 24)).name).toBe('Thành'); // Nhâm Thân
    expect(dayTruc(d(12, 25)).name).toBe('Thâu'); // Quý Dậu
    expect(dayTruc(d(12, 26)).name).toBe('Khai'); // Giáp Tuất
    expect(dayTruc(d(12, 27)).name).toBe('Bế'); // Ất Hợi
  });

  it('VAN-02: Trực theo tháng khác — 20/2/2027 (âm 15/1, tháng Dần) → Định', () => {
    // Nguồn licham.vn 20-02-2027: Trực Định (ngày Ngọ, tháng Dần: (6-2)%12=4=Định)
    expect(dayTruc(d(2, 20, 2027)).name).toBe('Định');
    expect(dayTruc(d(2, 21, 2027)).name).toBe('Chấp');
    expect(dayTruc(d(2, 22, 2027)).name).toBe('Phá');
  });

  it('VAN-03: giờ hoàng đạo ngày Dậu → Tý Dần Mão Ngọ Mùi Dậu (2 nguồn độc lập)', () => {
    const hs = hoursOfDay(d(12, 13)).filter((h) => h.isGolden).map((h) => h.branch);
    expect(hs).toEqual(['Tý', 'Dần', 'Mão', 'Ngọ', 'Mùi', 'Dậu']);
    // 19/12 Đinh Mão — cùng bảng (cặp xung Mão/Dậu)
    expect(hoursOfDay(d(12, 19)).filter((h) => h.isGolden).map((h) => h.branch)).toEqual(['Tý', 'Dần', 'Mão', 'Ngọ', 'Mùi', 'Dậu']);
  });

  it('VAN-04: giờ hoàng đạo đủ 6 cặp xung (nguồn licham.vn 13–28/12)', () => {
    // Tý/Ngọ
    expect(hoursOfDay(d(12, 16)).filter((h) => h.isGolden).map((h) => h.branch)).toEqual(['Tý', 'Sửu', 'Mão', 'Ngọ', 'Thân', 'Dậu']);
    expect(hoursOfDay(d(12, 22)).filter((h) => h.isGolden).map((h) => h.branch)).toEqual(['Tý', 'Sửu', 'Mão', 'Ngọ', 'Thân', 'Dậu']);
    // Sửu/Mùi
    expect(hoursOfDay(d(12, 17)).filter((h) => h.isGolden).map((h) => h.branch)).toEqual(['Dần', 'Mão', 'Tỵ', 'Thân', 'Tuất', 'Hợi']);
    expect(hoursOfDay(d(12, 23)).filter((h) => h.isGolden).map((h) => h.branch)).toEqual(['Dần', 'Mão', 'Tỵ', 'Thân', 'Tuất', 'Hợi']);
    // Dần/Thân
    expect(hoursOfDay(d(12, 18)).filter((h) => h.isGolden).map((h) => h.branch)).toEqual(['Tý', 'Sửu', 'Thìn', 'Tỵ', 'Mùi', 'Tuất']);
    expect(hoursOfDay(d(12, 24)).filter((h) => h.isGolden).map((h) => h.branch)).toEqual(['Tý', 'Sửu', 'Thìn', 'Tỵ', 'Mùi', 'Tuất']);
    // Thìn/Tuất
    expect(hoursOfDay(d(12, 20)).filter((h) => h.isGolden).map((h) => h.branch)).toEqual(['Dần', 'Thìn', 'Tỵ', 'Thân', 'Dậu', 'Hợi']);
    expect(hoursOfDay(d(12, 26)).filter((h) => h.isGolden).map((h) => h.branch)).toEqual(['Dần', 'Thìn', 'Tỵ', 'Thân', 'Dậu', 'Hợi']);
    // Tỵ/Hợi
    expect(hoursOfDay(d(12, 21)).filter((h) => h.isGolden).map((h) => h.branch)).toEqual(['Sửu', 'Thìn', 'Ngọ', 'Mùi', 'Tuất', 'Hợi']);
    expect(hoursOfDay(d(12, 27)).filter((h) => h.isGolden).map((h) => h.branch)).toEqual(['Sửu', 'Thìn', 'Ngọ', 'Mùi', 'Tuất', 'Hợi']);
  });

  it('VAN-05: can chi giờ — 13/12/2026 (Tân Dậu): giờ Tý = Mậu Tý, giờ Sửu = Kỷ Sửu', () => {
    // can ngày Tân(7) → giờ Tý can = (7%5)*2 = 4 → Mậu; chi giờ Tý
    expect(hourCanChi(d(12, 13), 23).label).toBe('Mậu Tý');
    // giờ Sửu (1h): can 5 = Kỷ, chi Sửu
    expect(hourCanChi(d(12, 13), 1).label).toBe('Kỷ Sửu');
    // 12 giờ: lần lượt Mậu Tý, Kỷ Sửu, Canh Dần, Tân Mão, Nhâm Thìn, Quý Tỵ, Giáp Ngọ, Ất Mùi, Bính Thân, Đinh Dậu, Mậu Tuất, Kỷ Hợi
    const seq = hoursOfDay(d(12, 13)).map((h) => h.canChi);
    expect(seq).toEqual([
      'Mậu Tý', 'Kỷ Sửu', 'Canh Dần', 'Tân Mão', 'Nhâm Thìn', 'Quý Tỵ',
      'Giáp Ngọ', 'Ất Mùi', 'Bính Thân', 'Đinh Dậu', 'Mậu Tuất', 'Kỷ Hợi',
    ]);
  });

  it('VAN-06: nhãn khung giờ + đúng 6 giờ hoàng đạo mỗi ngày', () => {
    expect(hourRangeLabel(23)).toBe('23–1');
    expect(hourRangeLabel(11)).toBe('11–13');
    for (let day = 13; day <= 27; day++) {
      const hs = hoursOfDay(d(12, day));
      expect(hs.filter((h) => h.isGolden)).toHaveLength(6);
      expect(hs).toHaveLength(12);
    }
  });
});
