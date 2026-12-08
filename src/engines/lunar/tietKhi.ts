/**
 * 24 tiết khí — theo kinh độ Mặt Trời, múi giờ UTC+7.
 * Index 0 = Xuân phân (0°), mỗi tiết khí cách 15°.
 */
import { sunLongitudeJd } from './astronomy';
import { int, jdFromDate, jdToDate } from './jd';
import { VN_TIMEZONE } from './conversion';

export const TIET_KHI = [
  'Xuân phân', 'Thanh minh', 'Cốc vũ', 'Lập hạ', 'Tiểu mãn', 'Mang chủng',
  'Hạ chí', 'Tiểu thử', 'Đại thử', 'Lập thu', 'Xử thử', 'Bạch lộ',
  'Thu phân', 'Hàn lộ', 'Sương giáng', 'Lập đông', 'Tiểu tuyết', 'Đại tuyết',
  'Đông chí', 'Tiểu hàn', 'Đại hàn', 'Lập xuân', 'Vũ thủy', 'Kinh trập',
] as const;

export interface TietKhiInfo {
  /** 0..23 — index trong TIET_KHI */
  index: number;
  name: string;
  /** Ngày bắt đầu tiết khí (dương lịch) */
  startDate: Date;
}

/**
 * Chỉ số tiết khí (0..23) phục vụ cho NGÀY jd.
 * Dùng vị trí Mặt Trời tại nửa đêm KẾ TIẾP (cuối ngày) để ngày chứa
 * thời điểm giao tiết mang tên tiết khí mới — đúng quy ước lịch Việt Nam
 * (ví dụ: Lập xuân 04/02/2024 dù thời điểm giao là 23:26 ngày 04/02).
 */
function tietKhiIndexAtEndOfDay(jd: number, timeZone: number): number {
  const L = sunLongitudeJd(jd + 1 - 0.5 - timeZone / 24);
  return int((L / Math.PI) * 12);
}

/**
 * Ngày bắt đầu của tiết khí index (0..23) trong năm dương lịch
 * = ngày ĐẦU TIÊN của chuỗi ngày mang chỉ số đó (ngày chứa thời điểm giao tiết).
 * Cung Đông chí (270°-285°) vắt qua ranh giới năm, nhưng ngày bắt đầu của nó
 * luôn nằm trong tháng 12 của năm dương lịch — quy tắc này vẫn đúng cho mọi chỉ số.
 */
export function tietKhiStartDate(index: number, solarYear: number, timeZone: number = VN_TIMEZONE): Date {
  let jd = jdFromDate(1, 1, solarYear);
  const endJd = jdFromDate(31, 12, solarYear);
  while (jd <= endJd) {
    if (tietKhiIndexAtEndOfDay(jd, timeZone) === index && tietKhiIndexAtEndOfDay(jd - 1, timeZone) !== index) {
      const [d, m, y] = jdToDate(jd);
      return new Date(y, m - 1, d);
    }
    jd++;
  }
  throw new Error(`Không tìm thấy tiết khí ${TIET_KHI[index]} năm ${solarYear}`);
}

/** Danh sách 24 tiết khí của năm dương lịch (kèm ngày bắt đầu). */
export function tietKhiOfYear(solarYear: number, timeZone: number = VN_TIMEZONE): TietKhiInfo[] {
  return TIET_KHI.map((name, index) => ({
    index,
    name,
    startDate: tietKhiStartDate(index, solarYear, timeZone),
  }));
}

/** Tiết khí đang hiệu lực của một ngày (tiết khí bắt đầu gần nhất ≤ ngày). */
export function getTietKhi(date: Date, timeZone: number = VN_TIMEZONE): TietKhiInfo {
  const jd = jdFromDate(date.getDate(), date.getMonth() + 1, date.getFullYear());
  const index = tietKhiIndexAtEndOfDay(jd, timeZone);
  // Đầu chuỗi hiện tại: lùi dần khi ngày trước vẫn cùng chỉ số
  let startJd = jd;
  while (startJd - 1 >= jdFromDate(1, 1, date.getFullYear() - 1) && tietKhiIndexAtEndOfDay(startJd - 1, timeZone) === index) {
    startJd--;
  }
  const [d, m, y] = jdToDate(startJd);
  return { index, name: TIET_KHI[index], startDate: new Date(y, m - 1, d) };
}
