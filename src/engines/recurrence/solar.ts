/**
 * Solar Recurrence Engine — quy tắc lặp dương lịch (§10.2).
 * Rule lưu dạng JSON "LVP-SOLAR-RULE v1" trong EventSeries.rule /
 * CalendarEvent.recurrenceRule (ruleVersion cho phép nâng cấp tương lai).
 */

export interface SolarRule {
  freq: 'daily' | 'weekly' | 'monthly' | 'yearly';
  /** Mỗi N ngày/tuần/tháng/năm (≥1) */
  interval: number;
  /** Weekly: ngày trong tuần (0=CN … 6=Bảy); Monthly-nthWeekday: thứ áp dụng */
  byDay?: number[];
  /** Monthly: 'sameDate' (cùng ngày) | 'nthWeekday' (thứ N của tháng) */
  monthlyMode?: 'sameDate' | 'nthWeekday';
  /** Monthly-nthWeekday: tuần thứ N (1–4), 5 = tuần cuối cùng */
  nthWeek?: number;
  /** Kết thúc tại ngày (ISO YYYY-MM-DD, inclusive) */
  until?: string | null;
  /** Kết thúc sau N lần xuất hiện */
  count?: number | null;
}

export const SOLAR_RULE_VERSION = 1;

export function serializeSolarRule(rule: SolarRule): string {
  return JSON.stringify({ v: SOLAR_RULE_VERSION, ...rule });
}

export function parseSolarRule(json: string | null): SolarRule | null {
  if (!json) return null;
  try {
    const obj = JSON.parse(json) as Partial<SolarRule> & { v?: number };
    if (!obj || typeof obj !== 'object' || !obj.freq) return null;
    return {
      freq: obj.freq,
      interval: Math.max(1, obj.interval ?? 1),
      byDay: Array.isArray(obj.byDay) ? obj.byDay : undefined,
      monthlyMode: obj.monthlyMode === 'nthWeekday' ? 'nthWeekday' : undefined,
      nthWeek: typeof obj.nthWeek === 'number' ? Math.min(5, Math.max(1, obj.nthWeek)) : undefined,
      until: obj.until ?? null,
      count: obj.count ?? null,
    };
  } catch {
    return null;
  }
}

function startOfDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

function sameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

function addMonthsKeepDay(d: Date, n: number): Date | null {
  const y = d.getFullYear();
  const m = d.getMonth() + n;
  const day = d.getDate();
  const last = new Date(y, m + 1, 0).getDate();
  if (day > last) return null; // tháng ngắn hơn (31 → tháng 30 ngày): bỏ qua lần này
  return new Date(y, m, day);
}

/**
 * Ngày "thứ N của tháng" (nthWeek 1–4; 5 = tuần cuối cùng).
 * Ví dụ: thứ Ba tuần thứ hai của tháng. Trả về null nếu tháng không có.
 */
function nthWeekdayOfMonth(year: number, month: number, weekday: number, nthWeek: number): Date | null {
  const lastOfMonth = new Date(year, month + 1, 0).getDate();
  if (nthWeek >= 5) {
    // Tuần cuối: lùi từ ngày cuối tháng đến weekday
    for (let day = lastOfMonth; day > lastOfMonth - 7; day--) {
      const d = new Date(year, month, day);
      if (d.getDay() === weekday) return d;
    }
    return null;
  }
  const firstDow = new Date(year, month, 1).getDay();
  const firstOccurrence = 1 + ((weekday - firstDow + 7) % 7);
  const day = firstOccurrence + 7 * (nthWeek - 1);
  if (day > lastOfMonth) return null;
  return new Date(year, month, day);
}

/**
 * Bung các lần xuất hiện của quy tắc trong khoảng [from, to] (đầu ngày).
 * anchorStart: ngày lần xuất hiện đầu tiên (start của sự kiện gốc).
 * Giới hạn an toàn: tối đa 5000 lần duyệt / 500 kết quả.
 */
export function expandSolarRule(
  rule: SolarRule,
  anchorStart: Date,
  from: Date,
  to: Date,
): Date[] {
  const out: Date[] = [];
  const until = rule.until ? startOfDay(new Date(`${rule.until}T12:00:00`)) : null;
  const maxCount = rule.count ?? null;
  let emitted = 0;
  let cursor = startOfDay(anchorStart);
  const from0 = startOfDay(from);
  const to0 = startOfDay(to);

  const push = (d: Date): boolean => {
    if (until && d > until) return false;
    if (maxCount !== null && emitted >= maxCount) return false;
    if (d >= from0 && d <= to0) out.push(new Date(d));
    emitted++;
    return true;
  };

  const iterations = 5000;
  for (let i = 0; i < iterations; i++) {
    if (until && cursor > until) break;
    if (maxCount !== null && emitted >= maxCount) break;
    if (cursor > to0 && maxCount === null) break;

    switch (rule.freq) {
      case 'daily': {
        if (!push(cursor)) return out;
        break;
      }
      case 'weekly': {
        const byDays = rule.byDay && rule.byDay.length > 0 ? [...rule.byDay].sort((a, b) => a - b) : [cursor.getDay()];
        // Duyệt từng ngày của tuần hiện hành theo byDay
        const weekStart = new Date(cursor);
        weekStart.setDate(cursor.getDate() - cursor.getDay());
        for (const dow of byDays) {
          const d = new Date(weekStart);
          d.setDate(weekStart.getDate() + dow);
          if (d < cursor) continue;
          if (d > to0 && maxCount === null) continue;
          if (!push(d)) return out;
        }
        break;
      }
      case 'monthly': {
        if (rule.monthlyMode === 'nthWeekday') {
          const d = nthWeekdayOfMonth(cursor.getFullYear(), cursor.getMonth(), rule.byDay?.[0] ?? cursor.getDay(), rule.nthWeek ?? 1);
          if (d) {
            if (!push(d)) return out;
          }
        } else {
          const next = addMonthsKeepDay(cursor, 0);
          if (next) {
            if (!push(next)) return out;
          }
        }
        break;
      }
      case 'yearly': {
        // 29/2 trong năm không nhuận: bỏ qua lần này
        const y = cursor.getFullYear();
        const m = cursor.getMonth();
        const day = cursor.getDate();
        if (m === 1 && day === 29) {
          const isLeap = (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
          if (!isLeap) break;
        }
        if (!push(cursor)) return out;
        break;
      }
    }

    // Tiến con trỏ
    switch (rule.freq) {
      case 'daily':
        cursor.setDate(cursor.getDate() + rule.interval);
        break;
      case 'weekly': {
        const weekStart = new Date(cursor);
        weekStart.setDate(cursor.getDate() - cursor.getDay());
        const nextWeek = new Date(weekStart);
        nextWeek.setDate(weekStart.getDate() + 7 * rule.interval);
        cursor = nextWeek;
        break;
      }
      case 'monthly': {
        if (rule.monthlyMode === 'nthWeekday') {
          const nextMonth = new Date(cursor.getFullYear(), cursor.getMonth() + rule.interval, 1);
          const d = nthWeekdayOfMonth(nextMonth.getFullYear(), nextMonth.getMonth(), rule.byDay?.[0] ?? cursor.getDay(), rule.nthWeek ?? 1);
          if (!d) return out;
          cursor = d;
        } else {
          const advanced = addMonthsKeepDay(cursor, rule.interval);
          if (!advanced) {
            // Tháng kế không có ngày này → dò tới tháng kế tiếp có
            // (KIỂM TRA độ dài tháng TRƯỚC khi new Date để tránh auto-roll)
            let probeMonth = cursor.getMonth() + rule.interval;
            const probeYear = cursor.getFullYear();
            let guard = 0;
            while (guard < 240) {
              const last = new Date(probeYear, probeMonth + 1, 0).getDate();
              if (cursor.getDate() <= last) {
                cursor = new Date(probeYear, probeMonth, cursor.getDate());
                break;
              }
              probeMonth++;
              guard++;
            }
            if (guard >= 240) return out;
          } else {
            cursor = advanced;
          }
        }
        break;
      }
      case 'yearly': {
        let advanced: Date | null = null;
        for (let step = 1; step <= 100; step++) {
          const probeY = cursor.getFullYear() + step * rule.interval;
          const cand = new Date(probeY, cursor.getMonth(), cursor.getDate());
          const isLeap = (probeY % 4 === 0 && probeY % 100 !== 0) || probeY % 400 === 0;
          if (cursor.getMonth() === 1 && cursor.getDate() === 29 && !isLeap) continue;
          advanced = cand;
          break;
        }
        if (!advanced) return out;
        cursor = advanced;
        break;
      }
    }
    if (out.length >= 500) break;
  }
  return out;
}

/** Nhảy từ một occurrence sang occurrence kế tiếp (dùng cho "sửa từ lần hiện tại"). */
export function nextOccurrenceAfter(rule: SolarRule, anchorStart: Date, after: Date): Date | null {
  const list = expandSolarRule(rule, anchorStart, after, new Date(after.getFullYear() + 3, 11, 31));
  for (const d of list) {
    if (!sameDay(d, after)) return d;
  }
  return null;
}
