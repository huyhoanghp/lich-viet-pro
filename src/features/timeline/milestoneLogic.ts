/**
 * Life Timeline — Logic kỷ niệm (Phase H, LOG #062, v2.2.0; §IX).
 * Thuần, không DOM — unit test được. Tái dùng Lunar Engine (§IX "Không viết
 * thuật toán lịch âm riêng"): lunar2Solar/solar2Lunar.
 * KHÔNG biến Timeline thành bản sao Agenda (§IX): mốc lặp theo NĂM (kỷ niệm)
 * hoặc mốc một lần; thống kê nhóm theo năm; "sắp kỷ niệm" cho Dashboard.
 * Lưu ý engine: lunar2Solar với tháng nhuận KHÔNG tồn tại trả [0,0,0] →
 * logic phải kiểm tra và fallback tháng thường.
 */

import { lunar2Solar, solar2Lunar } from '../../engines/lunar/conversion';
import type { Milestone } from '../../db/types';

const pad2 = (n: number): string => `${n}`.padStart(2, '0');

export function isoOf(y: number, m: number, d: number): string {
  return `${y}-${pad2(m)}-${pad2(d)}`;
}

function parseIso(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
}

function dayDiff(a: Date, b: Date): number {
  const MS = 86_400_000;
  const da = new Date(a.getFullYear(), a.getMonth(), a.getDate());
  const dbb = new Date(b.getFullYear(), b.getMonth(), b.getDate());
  return Math.round((dbb.getTime() - da.getTime()) / MS);
}

/** Tháng nhuận của năm âm (null = không nhuận). */
function leapMonthOf(lunarYear: number): number | null {
  // Lunar Engine không export trực tiếp — dò: convert ngày 1 tháng thường
  // rồi so isLeapMonth? Đơn giản + đúng: thử lunar2Solar(1, m, y, true) từng
  // tháng; tháng có nhuận trả về ngày hợp lệ (không 0/0/0) — đủ cho fallback.
  for (let m = 1; m <= 12; m++) {
    const [d, mm, y] = lunar2Solar(1, m, lunarYear, true);
    if (d > 0 && mm > 0 && y > 0) return m;
  }
  return null;
}

/**
 * Ngày dương KẾ TIẾP của mốc kể từ today (bao gồm hôm nay).
 * - Mốc một lần → dateISO gốc.
 * - Solar yearly → cùng d/m năm nay (đã qua → năm tới).
 * - Lunar yearly → kỷ niệm theo ngày ÂM: năm âm của lần gốc; occurrence =
 *   lunar2Solar(day, month, lunarYear). Tháng nhuận không tồn tại → fallback
 *   tháng thường (§IX "Leap month" — đúng hành vi dò tìm).
 */
export function nextOccurrence(m: Milestone, today: Date): string | null {
  if (!m.yearly) return m.dateISO;
  const origin = parseIso(m.dateISO);
  if (m.calendarKind === 'solar') {
    const thisYear = new Date(today.getFullYear(), origin.getMonth(), origin.getDate());
    if (thisYear >= new Date(today.getFullYear(), today.getMonth(), today.getDate())) {
      return isoOf(today.getFullYear(), origin.getMonth() + 1, origin.getDate());
    }
    return isoOf(today.getFullYear() + 1, origin.getMonth() + 1, origin.getDate());
  }
  // lunar
  const day = m.lunarDay ?? origin.getDate();
  const month = m.lunarMonth ?? origin.getMonth() + 1;
  const originLunar = solar2Lunar(origin.getDate(), origin.getMonth() + 1, origin.getFullYear());
  let ly = originLunar.year || today.getFullYear();
  const todayLunar = solar2Lunar(today.getDate(), today.getMonth() + 1, today.getFullYear());
  if (todayLunar.year > ly) ly = todayLunar.year;
  for (let tries = 0; tries < 3; tries++) {
    let occ: [number, number, number];
    if (m.lunarLeap) {
      const hasLeap = leapMonthOf(ly) === month;
      occ = lunar2Solar(day, month, ly, hasLeap);
      if (occ[0] === 0 || occ[1] === 0) occ = lunar2Solar(day, month, ly, false);
    } else {
      occ = lunar2Solar(day, month, ly, false);
    }
    if (occ[0] === 0 || occ[1] === 0) return null;
    const iso = isoOf(occ[2], occ[1], occ[0]);
    if (iso >= isoOf(today.getFullYear(), today.getMonth() + 1, today.getDate())) return iso;
    ly += 1;
  }
  return null;
}

export interface AnniversaryInfo {
  milestone: Milestone;
  /** ngày dương kỷ niệm kế tiếp */
  nextDate: string;
  /** kỷ niệm lần thứ N (năm tròn của mốc); mốc một lần = 0 */
  yearsDone: number;
  /** số ngày tới kỷ niệm (0 = hôm nay) */
  daysUntil: number;
}

/** Danh sách kỷ niệm sắp tới (yearly, chưa archive) — sort gần nhất trước. */
export function anniversariesOf(list: Milestone[], today: Date): AnniversaryInfo[] {
  const out: AnniversaryInfo[] = [];
  for (const m of list) {
    if (m.archived || !m.yearly) continue;
    const next = nextOccurrence(m, today);
    if (!next) continue;
    const originYear = Number(m.dateISO.slice(0, 4));
    out.push({
      milestone: m,
      nextDate: next,
      yearsDone: Number(next.slice(0, 4)) - originYear,
      daysUntil: dayDiff(today, parseIso(next)),
    });
  }
  return out.sort((a, b) => a.daysUntil - b.daysUntil);
}

/** Cần nhắc? (Dashboard "Kỷ niệm sắp đến" — §IX "Nhắc kỷ niệm"). */
export function shouldRemind(info: AnniversaryInfo): boolean {
  const r = info.milestone.remindDaysBefore;
  return r > 0 && info.daysUntil >= 0 && info.daysUntil <= r;
}

/** Cắt N kỷ niệm trong khoảng withinDays (mặc định 60 ngày — card Dashboard). */
export function upcomingOf(list: Milestone[], today: Date, limit = 3, withinDays = 60): AnniversaryInfo[] {
  return anniversariesOf(list, today)
    .filter((a) => a.daysUntil >= 0 && a.daysUntil <= withinDays)
    .slice(0, limit);
}

/** Thống kê theo năm (§IX) — nhóm mốc theo năm dateISO, năm mới trước. */
export function timelineYearsOf(list: Milestone[]): Array<{ year: number; items: Milestone[] }> {
  const active = list.filter((m) => !m.archived);
  const map = new Map<number, Milestone[]>();
  for (const m of active) {
    const y = Number(m.dateISO.slice(0, 4));
    if (!Number.isFinite(y)) continue;
    if (!map.has(y)) map.set(y, []);
    map.get(y)?.push(m);
  }
  return [...map.entries()]
    .map(([year, items]) => ({
      year,
      items: items.sort((a, b) => a.dateISO.localeCompare(b.dateISO)),
    }))
    .sort((a, b) => b.year - a.year);
}

/** "Kỷ niệm lần thứ N" hiển thị — mốc 1 lần → null. */
export function nthLabelOf(info: AnniversaryInfo): number | null {
  return info.yearsDone > 0 ? info.yearsDone : null;
}
