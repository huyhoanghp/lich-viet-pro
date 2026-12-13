/**
 * Vạn Niên — Giờ Hoàng đạo + Thập nhị Trực (Phase 9A, LOG #045 duyệt).
 * NGUỒN dữ liệu chuẩn (đối chiếu chéo, ghi trong chat_lich_viet.md §5):
 * - Giờ hoàng đạo theo chi NGÀY (6 cặp xung Tý↔Ngọ … Tỵ↔Hợi): đối chiếu
 *   licham.vn (12 ngày liên tiếp 13–28/12/2026 phủ đủ 12 chi) + Wikipedia
 *   "Giờ hoàng đạo" (câu lục bát "Chọn ngày kén giờ" — Phan Kế Bính):
 *   ngày Mão/Dậu = Tý Dần Mão Ngọ Mùi Dậu ✓ khớp độc lập.
 * - Thập nhị Trực (Kiến Trừ Mãn Bình Định Chấp Phá Nguy Thành Thâu Khai Bế):
 *   trực = (chi ngày − chi tháng âm) mod 12 — verify 10 ngày trên licham.vn
 *   (16/12/2026 Giáp Tý tháng Tý → Kiến; 25/12 Quý Dậu → Thâu; …) ✓.
 * - Can chi giờ: can giờ Tý = (can ngày % 5) × 2 (quy tắc Ngũ thử đạo) —
 *   công thức truyền thống chuẩn, khớp bảng "Giáp Kỷ ngày: Giáp Tý giờ…".
 * Trung thực: KHÔNG gồm "ngày hoàng đạo/hắc đạo" cấp ngày (nguồn dị biệt,
 * chưa chốt công thức chuẩn — ghi KI-015).
 */

import { CAN, CHI, solar2Lunar } from '../lunar';
import { jdFromDate } from '../lunar/jd';

/** JD của ngày dương lịch (jdFromDate nhận day/month/year — không nhận Date). */
function jdOf(date: Date): number {
  return jdFromDate(date.getDate(), date.getMonth() + 1, date.getFullYear());
}

export const TRUC_NAMES = [
  'Kiến', 'Trừ', 'Mãn', 'Bình', 'Định', 'Chấp', 'Phá', 'Nguy', 'Thành', 'Thâu', 'Khai', 'Bế',
] as const;
export type TrucName = (typeof TRUC_NAMES)[number];

export interface TrucInfo {
  name: TrucName;
  /** Ý nghĩa ngắn gọn theo truyền thống (Ngọc Hạp thập nhị trực). */
  meaning: string;
  goodFor: string[];
  badFor: string[];
}

const TRUC_MEANINGS: Record<TrucName, Omit<TrucInfo, 'name'>> = {
  Kiến: { meaning: 'Khởi đầu, khai sáng', goodFor: ['Họp mặt', 'Khởi sự kế hoạch', 'Xin việc'], badFor: ['Động thổ', 'An táng'] },
  Trừ: { meaning: 'Cải tạo, trừ khử cũ', goodFor: ['Dọn dẹp', 'Chữa bệnh', 'Xử lý tồn đọng'], badFor: ['Cưới hỏi', 'Khai trương'] },
  Mãn: { meaning: 'Đầy mãn — thỏa mãn', goodFor: ['Cúng bái', 'Mua sắm đồ dùng'], badFor: ['Nhập trạch', 'Khởi công'] },
  Bình: { meaning: 'Bình đẳng, hòa thuận', goodFor: ['Giao dịch', 'Hòa giải', 'Rửa tội'], badFor: ['Xây móng', 'Kê bệnh'] },
  Định: { meaning: 'Ổn định, an định', goodFor: ['Ký kết hợp đồng', 'Cưới hỏi', 'Đính ước'], badFor: ['Kiện tụng', 'Xuất hành xa'] },
  Chấp: { meaning: 'Nắm giữ, chấp hành', goodFor: ['Thu tiền', 'Nhận chức', 'Xây cất nhỏ'], badFor: ['Mở đường', 'Di dời'] },
  Phá: { meaning: 'Phá dỡ, thay thế', goodFor: ['Phá bỏ công trình cũ', 'Tháo dỡ'], badFor: ['Cưới hỏi', 'Mở hàng', 'Ký kết'] },
  Nguy: { meaning: 'Nguy hiểm — cẩn trọng', goodFor: ['Rào chắn', 'Trồng cây cao'], badFor: ['Xuất hành', 'Động thổ', 'Leo cao'] },
  Thành: { meaning: 'Thành đạt, hoàn thành', goodFor: ['Khai trương', 'Cưới hỏi', 'Nhập trạch', 'Ký kết'], badFor: ['Kiện tụng'] },
  Thâu: { meaning: 'Thu hoạch, thu giữ', goodFor: ['Gặt hái', 'Thu hồi nợ', 'Mua bán thu vào'], badFor: ['Xuất hành', 'Đưa tang'] },
  Khai: { meaning: 'Khai mở, bắt đầu', goodFor: ['Khai trương', 'Xuất hành', 'Cưới hỏi', 'Họp'], badFor: ['An táng'] },
  Bế: { meaning: 'Đóng bế — nghỉ ngơi', goodFor: ['Đắp đê', 'Chôn ống dẫn', 'Vá đường'], badFor: ['Khai trương', 'Cưới hỏi', 'Xuất hành'] },
};

/** Trực của ngày dương lịch (theo tháng âm hiện tại). */
export function dayTruc(date: Date): TrucInfo {
  const lunar = solar2Lunar(date.getDate(), date.getMonth() + 1, date.getFullYear());
  const jd = jdOf(date);
  const dayChi = (jd + 1) % 12;
  // Tháng 1 âm = Dần(2), tháng 11 = Tý(0), tháng 12 = Sửu(1) → branch = month + 1 (mod 12)
  const monthBranch = (lunar.month + 1) % 12;
  const trucIndex = ((dayChi - monthBranch) % 12 + 12) % 12;
  const name = TRUC_NAMES[trucIndex];
  return { name, ...TRUC_MEANINGS[name] };
}

/** Can chi của 1 giờ trong ngày (hour 0–23; giờ Tý = 23–1). */
export function hourCanChi(date: Date, hour: number): { label: string; branch: string } {
  const jd = jdOf(date);
  const dayCan = (jd + 9) % 10;
  const branchIdx = Math.floor(((hour + 1) % 24) / 2);
  const hourCan = (dayCan % 5) * 2 + branchIdx;
  return { label: `${CAN[hourCan % 10]} ${CHI[branchIdx]}`, branch: CHI[branchIdx] };
}

/** Bảng giờ hoàng đạo theo CHI NGÀY — 6 cặp xung (nguồn đã đối chiếu). */
const GOLDEN_HOURS: Record<number, number[]> = {
  0: [0, 1, 3, 6, 8, 9], // Tý: Tý, Sửu, Mão, Ngọ, Thân, Dậu
  6: [0, 1, 3, 6, 8, 9], // Ngọ (xung Tý — cùng bảng)
  1: [2, 3, 5, 8, 10, 11], // Sửu: Dần, Mão, Tỵ, Thân, Tuất, Hợi
  7: [2, 3, 5, 8, 10, 11], // Mùi
  2: [0, 1, 4, 5, 7, 10], // Dần: Tý, Sửu, Thìn, Tỵ, Mùi, Tuất
  8: [0, 1, 4, 5, 7, 10], // Thân
  3: [0, 2, 3, 6, 7, 9], // Mão: Tý, Dần, Mão, Ngọ, Mùi, Dậu
  9: [0, 2, 3, 6, 7, 9], // Dậu
  4: [2, 4, 5, 8, 9, 11], // Thìn: Dần, Thìn, Tỵ, Thân, Dậu, Hợi
  10: [2, 4, 5, 8, 9, 11], // Tuất
  5: [1, 4, 6, 7, 10, 11], // Tỵ: Sửu, Thìn, Ngọ, Mùi, Tuất, Hợi
  11: [1, 4, 6, 7, 10, 11], // Hợi
};

export interface HourEntry {
  /** Giờ bắt đầu (giờ âm bắt đầu tại 23h hôm trước — Tý = 23–1). */
  hourStart: number;
  branch: string;
  canChi: string;
  isGolden: boolean;
}

/** 12 giờ (Tý→Hợi, bắt đầu 23h hôm trước) của ngày dương lịch — đánh dấu hoàng đạo. */
export function hoursOfDay(date: Date): HourEntry[] {
  const jd = jdOf(date);
  const dayChi = (jd + 1) % 12;
  const golden = new Set(GOLDEN_HOURS[dayChi] ?? []);
  const out: HourEntry[] = [];
  for (let i = 0; i < 12; i++) {
    const hourStart = (23 + i * 2) % 24;
    const info = hourCanChi(date, hourStart);
    out.push({ hourStart, branch: info.branch, canChi: info.label, isGolden: golden.has(i) });
  }
  return out;
}

/** Nhãn khung giờ Việt ("Tý 23–1"). */
export function hourRangeLabel(hourStart: number): string {
  const end = (hourStart + 2) % 24;
  return `${hourStart}–${end}`;
}
