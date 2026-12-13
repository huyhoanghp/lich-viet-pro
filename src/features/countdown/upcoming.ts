/**
 * Đếm ngược lễ tiết Việt Nam (10#6-C, LOG #053 — P2).
 * Tái sử dụng bảng lễ dương/âm của lunar engine (đã đối chiếu 2 nguồn Phase 2)
 * — mỗi lễ tính MỘT lần occurrence kế tiếp bằng công thức trực tiếp
 * (lunar2Solar cho lễ âm — không quét 400 ngày như nextMajorHoliday).
 */
import { lunar2Solar } from '../../engines/lunar/conversion';
import { LUNAR_HOLIDAYS, SOLAR_HOLIDAYS } from '../../engines/lunar/holidays';

export interface UpcomingFestival {
  nameKey: string;
  name: string;
  /** lễ âm lịch */
  isLunar: boolean;
  /** lễ chính thức (nghỉ) */
  major: boolean;
  /** ngày dương lịch sắp tới */
  date: Date;
  /** số ngày còn lại tính từ `from` (0 = hôm nay) */
  daysLeft: number;
}

/** Bộ lễ hiển thị trên Dashboard — chọn lọc đáng đếm ngược. */
const COUNTDOWN_KEYS = new Set([
  'holiday.tet',
  'holiday.giaoThua',
  'holiday.hungKings',
  'holiday.trungThu',
  'holiday.nguyenTieu',
  'holiday.doanNgo',
  'holiday.vuLan',
  'holiday.taoQuan',
  'holiday.newYear',
  'holiday.reunification',
  'holiday.labour',
  'holiday.nationalDay',
  'holiday.christmas',
  'holiday.intlWomen',
  'holiday.vnWomen',
  'holiday.teacherDay',
  'holiday.intlChildren',
]);

function startOfDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

/** occurrence kế tiếp của lễ dương (năm này, hết thì năm sau). */
function nextSolarOccurrence(day: number, month: number, from: Date): Date {
  const y0 = from.getFullYear();
  let date = new Date(y0, month - 1, day);
  if (date.getTime() < from.getTime()) date = new Date(y0 + 1, month - 1, day);
  return date;
}

/** độ dài tháng Chạp (tháng 12 âm) của một năm âm — 29 hoặc 30. */
function chapaLength(lunarYear: number): number {
  const [d1, m1, y1] = lunar2Solar(1, 12, lunarYear, false);
  if (d1 === 0) return 30;
  const [d2, m2, y2] = lunar2Solar(1, 1, lunarYear + 1, false);
  if (d2 === 0) return 30;
  return Math.round((new Date(y2, m2 - 1, d2).getTime() - new Date(y1, m1 - 1, d1).getTime()) / 86400000);
}

/** occurrence kế tiếp của lễ âm (năm âm này, hết thì năm sau — không tính tháng nhuận). */
function nextLunarOccurrence(day: number, month: number, from: Date): Date | null {
  for (const y of [solar2LunarYear(from), solar2LunarYear(from) + 1]) {
    let d = day;
    if (day === 30 && month === 12) {
      // "30 Tết": tháng Chạp chỉ có 29 ngày → rơi vào 29
      d = chapaLength(y) === 29 ? 29 : 30;
    }
    const [dd, mm, yy] = lunar2Solar(d, month, y, false);
    if (dd === 0) continue; // ngày không tồn tại trong năm âm này
    const date = new Date(yy, mm - 1, dd);
    if (date.getTime() >= from.getTime()) return date;
  }
  return null;
}

function solar2LunarYear(from: Date): number {
  // năm âm hiện hành — chỉ cần cho việc sinh occurrence kế: dùng năm dương - 1
  // nếu đang trước Tết (vd tháng 1 dương chưa tới Tết của năm âm trước).
  const [d, m, y] = lunar2Solar(1, 1, from.getFullYear(), false);
  const tetThisYear = new Date(y, m - 1, d);
  return from.getTime() < tetThisYear.getTime() ? from.getFullYear() - 1 : from.getFullYear();
}

/** Danh sách lễ sắp đến (tăng dần theo ngày) — lọc theo bộ đáng đếm ngược. */
export function upcomingFestivals(from: Date, limit = 3, pool: Set<string> = COUNTDOWN_KEYS): UpcomingFestival[] {
  const from0 = startOfDay(from);
  const result: UpcomingFestival[] = [];
  for (const h of SOLAR_HOLIDAYS) {
    if (!pool.has(h.nameKey)) continue;
    const date = nextSolarOccurrence(h.day, h.month, from0);
    result.push({
      nameKey: h.nameKey,
      name: h.name,
      isLunar: false,
      major: h.major,
      date,
      daysLeft: Math.round((date.getTime() - from0.getTime()) / 86400000),
    });
  }
  for (const h of LUNAR_HOLIDAYS) {
    if (!pool.has(h.nameKey)) continue;
    if (h.nameKey === 'holiday.tetDay2' || h.nameKey === 'holiday.tetDay3' || h.nameKey === 'holiday.hanThuc') continue;
    const date = nextLunarOccurrence(h.day, h.month, from0);
    if (!date) continue;
    result.push({
      nameKey: h.nameKey,
      name: h.name,
      isLunar: true,
      major: h.major,
      date,
      daysLeft: Math.round((date.getTime() - from0.getTime()) / 86400000),
    });
  }
  result.sort((a, b) => a.date.getTime() - b.date.getTime());
  return result.slice(0, limit);
}
