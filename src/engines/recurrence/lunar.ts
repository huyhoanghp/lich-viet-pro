/**
 * Lunar Recurrence Engine — quy tắc lặp âm lịch (§9.3–9.6, ADR-005).
 * Quy tắc âm gốc được lưu trong PWA; ngày dương của từng lần xuất hiện
 * được tính tại chỗ (cửa sổ truy vấn) — Phase 4 sẽ vật hóa occurrence
 * để đồng bộ Google.
 */
import { solar2Lunar, lunarMonthLength } from '../lunar';

export interface LunarRule {
  /** Ngày âm 1–30 */
  lunarDay: number;
  /** Tháng âm 1–12 (áp dụng khi repeat='yearly') */
  lunarMonth: number;
  /** Gợi ý UI: rule nhắm vào tháng nhuận */
  isLeapMonth: boolean;
  /** §9.4: chính sách tháng nhuận */
  leapMonthPolicy: 'regular_only' | 'leap_only' | 'both';
  /** §9.5: ngày 30 không tồn tại */
  day30Policy: 'last_day' | 'skip';
  /** none = một ngày âm cụ thể; yearly = hằng năm; monthly = hằng tháng;
   *  everyNMonths = lặp cách N tháng âm (LOG #039-4) */
  repeat: 'none' | 'yearly' | 'monthly' | 'everyNMonths';
  /** Chu kỳ N tháng (repeat='everyNMonths'), 1–12 */
  intervalMonths?: number;
  /** Mốc pha: tháng âm bắt đầu chu kỳ (repeat='everyNMonths') */
  anchorLunarMonth?: number;
  /** Mốc pha: năm âm bắt đầu chu kỳ (repeat='everyNMonths') */
  anchorLunarYear?: number | null;
}

export const LUNAR_RULE_VERSION = 1;

export function serializeLunarRule(rule: LunarRule): string {
  return JSON.stringify({ v: LUNAR_RULE_VERSION, ...rule });
}

export function parseLunarRule(json: string | null): LunarRule | null {
  if (!json) return null;
  try {
    const obj = JSON.parse(json) as Partial<LunarRule> & { v?: number };
    if (!obj || typeof obj !== 'object' || typeof obj.lunarDay !== 'number') return null;
    const intervalMonths = Math.min(12, Math.max(1, Math.round(obj.intervalMonths ?? 1)));
    const lunarMonth = Math.min(12, Math.max(1, obj.lunarMonth ?? 1));
    return {
      lunarDay: Math.min(30, Math.max(1, obj.lunarDay)),
      lunarMonth,
      isLeapMonth: obj.isLeapMonth === true,
      leapMonthPolicy: obj.leapMonthPolicy ?? 'regular_only',
      day30Policy: obj.day30Policy ?? 'last_day',
      repeat: obj.repeat ?? 'yearly',
      intervalMonths,
      anchorLunarMonth: Math.min(12, Math.max(1, Math.round(obj.anchorLunarMonth ?? lunarMonth))),
      anchorLunarYear:
        typeof obj.anchorLunarYear === 'number' && Number.isFinite(obj.anchorLunarYear)
          ? Math.round(obj.anchorLunarYear)
          : null,
    };
  } catch {
    return null;
  }
}

export interface LunarOccurrence {
  /** Ngày dương (ISO YYYY-MM-DD) của lần xuất hiện */
  solarDate: string;
  /** Khóa chống trùng khi sync Google (§9.6) */
  occurrenceKey: string;
  lunarDay: number;
  lunarMonth: number;
  isLeapMonth: boolean;
  lunarYear: number;
}

function isoDate(d: Date): string {
  const m = `${d.getMonth() + 1}`.padStart(2, '0');
  const day = `${d.getDate()}`.padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}

/**
 * Quét các ngày dương trong [from, to], trả về các lần xuất hiện
 * khớp quy tắc âm lịch. Mỗi ngày dương tối đa 1 lần (1 ngày = 1 ngày âm).
 */
export function expandLunarRule(
  rule: LunarRule,
  from: Date,
  to: Date,
): LunarOccurrence[] {
  const out: LunarOccurrence[] = [];
  const f = new Date(from.getFullYear(), from.getMonth(), from.getDate());
  const t = new Date(to.getFullYear(), to.getMonth(), to.getDate());

  for (let d = new Date(f); d <= t; d.setDate(d.getDate() + 1)) {
    const probe = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    const l = solar2Lunar(probe.getDate(), probe.getMonth() + 1, probe.getFullYear());
    if (l.day === 0 || l.month === 0) continue; // ngày không hợp lệ

    // Tháng: repeat monthly/everyNMonths → nhiều tháng; yearly/none → đúng tháng mục tiêu
    if (rule.repeat === 'yearly' || rule.repeat === 'none') {
      if (l.month !== rule.lunarMonth) continue;
    } else if (rule.repeat === 'everyNMonths') {
      const n = Math.max(1, rule.intervalMonths ?? 1);
      const anchorM = rule.anchorLunarMonth ?? rule.lunarMonth;
      const anchorY = rule.anchorLunarYear;
      if (anchorY === null || anchorY === undefined) {
        // Không có mốc pha → rơi về hành vi hằng tháng (xác định, không nhảy loạn)
        if (n !== 1) continue;
      } else {
        const phase = (l.year * 12 + l.month) - (anchorY * 12 + anchorM);
        if (phase < 0 || phase % n !== 0) continue;
      }
    }

    // Chính sách tháng nhuận (§9.4): không tự ý thay đổi quy tắc
    const monthPolicyOk = l.isLeapMonth
      ? rule.leapMonthPolicy === 'leap_only' || rule.leapMonthPolicy === 'both'
      : rule.leapMonthPolicy === 'regular_only' || rule.leapMonthPolicy === 'both';
    if (!monthPolicyOk) continue;

    // Ngày: xử lý ngày 30 không tồn tại (§9.5)
    const monthLen = lunarMonthLength(l.year, l.month, l.isLeapMonth);
    let dayMatch = false;
    if (l.day === rule.lunarDay) {
      dayMatch = true;
    } else if (
      rule.lunarDay === 30 &&
      rule.day30Policy === 'last_day' &&
      l.day === monthLen &&
      monthLen < 30
    ) {
      // Quy tắc ngày 30 nhưng tháng chỉ có 29 → chuyển đến ngày cuối tháng
      dayMatch = true;
    }
    if (!dayMatch) continue;

    out.push({
      solarDate: isoDate(probe),
      occurrenceKey: `L${l.day}-${l.month}${l.isLeapMonth ? 'L' : ''}-${l.year}`,
      lunarDay: l.day,
      lunarMonth: l.month,
      isLeapMonth: l.isLeapMonth,
      lunarYear: l.year,
    });
  }
  return out;
}
