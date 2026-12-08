/**
 * Can Chi — năm / tháng / ngày.
 * Năm: bắt đầu từ mùng 1 Tết (quy ước VN).
 * Tháng: tháng Giêng = tháng Dần, can theo quy tắc "ngũ hổ đạo" (Giáp-Kỷ→Bính Dần…).
 * Ngày: chu kỳ 60 ngày liên tục, anchor độc lập: 01/10/1949 = ngày Giáp Tý
 * (mốc công bố rộng rãi) ⟺ 01/01/2000 = ngày Mậu Ngọ.
 */

export const CAN = ['Giáp', 'Ất', 'Bính', 'Đinh', 'Mậu', 'Kỷ', 'Canh', 'Tân', 'Nhâm', 'Quý'] as const;
export const CHI = ['Tý', 'Sửu', 'Dần', 'Mão', 'Thìn', 'Tỵ', 'Ngọ', 'Mùi', 'Thân', 'Dậu', 'Tuất', 'Hợi'] as const;
export const CHI_ANIMAL = ['Tý (chuột)', 'Sửu (trâu)', 'Dần (hổ)', 'Mão (mèo)', 'Thìn (rồng)', 'Tỵ (rắn)', 'Ngọ (ngựa)', 'Mùi (dê)', 'Thân (khỉ)', 'Dậu (gà)', 'Tuất (chó)', 'Hợi (lợn)'] as const;

export interface CanChi {
  can: string;
  chi: string;
  /** "Giáp Thìn" */
  label: string;
}

/** Can Chi năm âm lịch. */
export function yearCanChi(lunarYear: number, canNames = CAN, chiNames = CHI): CanChi {
  const can = canNames[(lunarYear + 6) % 10];
  const chi = chiNames[(lunarYear + 8) % 12];
  return { can, chi, label: `${can} ${chi}` };
}

/** Can Chi tháng âm (tháng 1 = tháng Dần, quy tắc ngũ hổ đạo). */
export function monthCanChi(lunarMonth: number, lunarYear: number, canNames = CAN, chiNames = CHI): CanChi {
  const yearCanIndex = (lunarYear + 6) % 10;
  const can = canNames[((yearCanIndex % 5) * 2 + 2 + (lunarMonth - 1)) % 10];
  const chi = chiNames[(lunarMonth + 1) % 12];
  return { can, chi, label: `${can} ${chi}` };
}

/** Can Chi ngày dương lịch (jd). */
export function dayCanChi(jd: number, canNames = CAN, chiNames = CHI): CanChi {
  const can = canNames[(jd + 9) % 10];
  const chi = chiNames[(jd + 1) % 12];
  return { can, chi, label: `${can} ${chi}` };
}
