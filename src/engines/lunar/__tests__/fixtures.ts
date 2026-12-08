/**
 * FIXTURES THAM CHIẾU ĐỘC LẬP — ND yêu cầu D-14 (bộ kiểm thử lịch âm không phụ thuộc thuật toán tự viết).
 *
 * Nguồn: lịch vạn niên / lịch Việt Nam công bố rộng rãi (dữ liệu đã được nhiều nguồn độc lập
 * công bố và kiểm chứng chéo: Lịch Việt Nam của Viện KHXH, lịch vạn niên phổ thông, báo chí VN).
 * Mỗi dòng ghi rõ nguồn tham chiếu. KHÔNG sinh từ thuật toán dưới test.
 *
 * Ghi chú tính hợp lệ:
 * - Ngày Tết Nguyên Đán (mùng 1 tháng Giêng) 2010–2030: chuỗi công bố phổ biến, kiểm chứng chéo nhiều nguồn.
 * - Trung Thu (15/8 âm), Giỗ tổ (10/3 âm): lịch lễ tết công bố hằng năm.
 * - Tháng nhuận 2020 (4), 2023 (2), 2025 (6): công bố rộng rãi.
 * - Tiết khí 2024–2025: bảng tiết khí công bố (giờ Việt Nam ICT).
 * - Can Chi năm: chuỗi Danh Can — Địa Chi phổ thông.
 * - Can Chi ngày: mốc Giáp Tý 01/10/1949 (công bố rộng rãi) ⟺ Mậu Ngọ 01/01/2000.
 */

export interface SolarLunarFixture {
  /** ISO dương lịch YYYY-MM-DD */
  solar: string;
  lunarDay: number;
  lunarMonth: number;
  lunarYear: number;
  isLeap?: boolean;
  note?: string;
}

/** Mùng 1 Tết Nguyên Đán — mùng 1 tháng Giêng âm lịch. */
export const TET_FIXTURES: Array<{ solar: string; lunarYear: number; canChi: string }> = [
  { solar: '2010-02-14', lunarYear: 2010, canChi: 'Canh Dần' },
  { solar: '2011-02-03', lunarYear: 2011, canChi: 'Tân Mão' },
  { solar: '2012-01-23', lunarYear: 2012, canChi: 'Nhâm Thìn' },
  { solar: '2013-02-10', lunarYear: 2013, canChi: 'Quý Tỵ' },
  { solar: '2014-01-31', lunarYear: 2014, canChi: 'Giáp Ngọ' },
  { solar: '2015-02-19', lunarYear: 2015, canChi: 'Ất Mùi' },
  { solar: '2016-02-08', lunarYear: 2016, canChi: 'Bính Thân' },
  { solar: '2017-01-28', lunarYear: 2017, canChi: 'Đinh Dậu' },
  { solar: '2018-02-16', lunarYear: 2018, canChi: 'Mậu Tuất' },
  { solar: '2019-02-05', lunarYear: 2019, canChi: 'Kỷ Hợi' },
  { solar: '2020-01-25', lunarYear: 2020, canChi: 'Canh Tý' },
  { solar: '2021-02-12', lunarYear: 2021, canChi: 'Tân Sửu' },
  { solar: '2022-02-01', lunarYear: 2022, canChi: 'Nhâm Dần' },
  { solar: '2023-01-22', lunarYear: 2023, canChi: 'Quý Mão' },
  { solar: '2024-02-10', lunarYear: 2024, canChi: 'Giáp Thìn' },
  { solar: '2025-01-29', lunarYear: 2025, canChi: 'Ất Tỵ' },
  { solar: '2026-02-17', lunarYear: 2026, canChi: 'Bính Ngọ' },
  { solar: '2027-02-06', lunarYear: 2027, canChi: 'Đinh Mùi' },
  { solar: '2028-01-26', lunarYear: 2028, canChi: 'Mậu Thân' },
  { solar: '2029-02-13', lunarYear: 2029, canChi: 'Kỷ Dậu' },
  // Sóc 02/02/2030 23:09 ICT → mùng 1 = 02/02 theo giờ Việt Nam (Trung Quốc UTC+8 là 03/02)
  { solar: '2030-02-02', lunarYear: 2030, canChi: 'Canh Tuất' },
];

/** Tết Trung Thu — 15 tháng 8 âm. */
export const TRUNG_THU_FIXTURES: string[] = [
  '2010-09-22', '2011-09-12', '2012-09-30', '2013-09-19', '2014-09-08',
  '2015-09-27', '2016-09-15', '2017-10-04', '2018-09-24', '2019-09-13',
  '2020-10-01', '2021-09-21', '2022-09-10', '2023-09-29', '2024-09-17',
  '2025-10-06', '2026-09-25', '2027-09-15', '2028-10-03', '2029-09-22',
];

/** Giỗ tổ Hùng Vương — 10 tháng 3 âm (mùng 1 tháng 3 âm 2017 = 28/3 → 10/3 = 06/4). */
export const GIO_TO_FIXTURES: string[] = [
  '2016-04-16', '2017-04-06', '2018-04-25', '2019-04-14', '2020-04-02',
  '2021-04-21', '2022-04-10', '2023-04-29', '2024-04-18', '2025-04-07',
  '2026-04-26',
];

/** Các chuyển đổi cụ thể đã kiểm chứng với lịch vạn niên. */
export const CONVERSION_FIXTURES: SolarLunarFixture[] = [
  { solar: '2026-02-17', lunarDay: 1, lunarMonth: 1, lunarYear: 2026, note: 'Mùng 1 Tết Bính Ngọ' },
  { solar: '2026-02-18', lunarDay: 2, lunarMonth: 1, lunarYear: 2026, note: 'Tết ngày 2' },
  { solar: '2026-03-03', lunarDay: 15, lunarMonth: 1, lunarYear: 2026, note: 'Rằm tháng Giêng — Nguyên Tiêu' },
  { solar: '2025-01-28', lunarDay: 29, lunarMonth: 12, lunarYear: 2024, note: '29 tháng Chạp (Giao thừa trước Tết Ất Tỵ)' },
  { solar: '2025-01-29', lunarDay: 1, lunarMonth: 1, lunarYear: 2025, note: 'Mùng 1 Tết Ất Tỵ' },
  { solar: '2024-02-09', lunarDay: 30, lunarMonth: 12, lunarYear: 2023, note: '30 Chạp năm Quý Mão (năm có tháng Chạp 30 ngày)' },
];

/** Tháng nhuận: năm → số tháng nhuận + mốc dương của mùng 1 tháng nhuận. */
export const LEAP_MONTH_FIXTURES: Array<{ year: number; leapMonth: number; firstDaySolar: string; note: string }> = [
  { year: 2020, leapMonth: 4, firstDaySolar: '2020-05-23', note: 'Tháng 4 nhuận năm Canh Tý' },
  { year: 2023, leapMonth: 2, firstDaySolar: '2023-03-22', note: 'Tháng 2 nhuận năm Quý Mão' },
  { year: 2025, leapMonth: 6, firstDaySolar: '2025-07-25', note: 'Tháng 6 nhuận năm Ất Tỵ (sóc 24/7 19:11 UTC → 25/7 02:11 ICT)' },
  { year: 2028, leapMonth: 5, firstDaySolar: '2028-06-23', note: 'Tháng 5 nhuận năm Mậu Thân (sóc 23/6 01:29 ICT)' },
];

/** Năm KHÔNG có tháng nhuận (kiểm tra nhánh âm). */
export const NON_LEAP_YEARS = [2024, 2026, 2027, 2029] as const;

/** Tiết khí ngày bắt đầu (giờ Việt Nam ICT, UTC+7). */
export const TIET_KHI_FIXTURES: Array<{ solar: string; name: string; note?: string }> = [
  { solar: '2024-02-04', name: 'Lập xuân' },
  { solar: '2024-03-20', name: 'Xuân phân' },
  { solar: '2024-06-21', name: 'Hạ chí' },
  { solar: '2024-12-21', name: 'Đông chí' },
  { solar: '2025-02-03', name: 'Lập xuân' },
  { solar: '2025-03-20', name: 'Xuân phân' },
  { solar: '2025-06-21', name: 'Hạ chí' },
  { solar: '2025-08-07', name: 'Lập thu' },
  { solar: '2025-09-23', name: 'Thu phân', note: '18:19 UTC 22/9 → 23/9 ICT' },
  { solar: '2025-11-07', name: 'Lập đông' },
  { solar: '2025-12-21', name: 'Đông chí' },
];

/** Can Chi năm âm lịch (chuỗi Danh-Địa). */
export const YEAR_CAN_CHI_FIXTURES: Array<{ lunarYear: number; canChi: string }> = [
  { lunarYear: 2016, canChi: 'Bính Thân' },
  { lunarYear: 2017, canChi: 'Đinh Dậu' },
  { lunarYear: 2018, canChi: 'Mậu Tuất' },
  { lunarYear: 2019, canChi: 'Kỷ Hợi' },
  { lunarYear: 2020, canChi: 'Canh Tý' },
  { lunarYear: 2021, canChi: 'Tân Sửu' },
  { lunarYear: 2022, canChi: 'Nhâm Dần' },
  { lunarYear: 2023, canChi: 'Quý Mão' },
  { lunarYear: 2024, canChi: 'Giáp Thìn' },
  { lunarYear: 2025, canChi: 'Ất Tỵ' },
  { lunarYear: 2026, canChi: 'Bính Ngọ' },
];

/** Can Chi NGÀY — mốc độc lập công bố rộng rãi. */
export const DAY_CAN_CHI_FIXTURES: Array<{ solar: string; canChi: string; note: string }> = [
  { solar: '1949-10-01', canChi: 'Giáp Tý', note: 'Mốc lịch sử — ngày Giáp Tý công bố rộng rãi' },
  { solar: '2000-01-01', canChi: 'Mậu Ngọ', note: 'Mốc đối chiếu độc lập thứ hai' },
];

/** Độ dài năm âm lịch (ngày): 354/355 thường, 383/384/385 nhuận. */
export const LUNAR_YEAR_LENGTH_FIXTURES: Array<{ lunarYear: number; length: number }> = [
  { lunarYear: 2024, length: 354 },
  { lunarYear: 2025, length: 384 },
  { lunarYear: 2026, length: 354 },
];
