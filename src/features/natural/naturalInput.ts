/**
 * 8.13 Parser câu tự nhiên cục bộ (Phase 8 — LOG #041/#042 duyệt).
 * KHÔNG gọi AI/API (§13.4) — regex tiếng Việt thuần, chạy offline.
 * Hỗ trợ:
 *  - Thời điểm: "hôm nay", "mai", "mốt", "tuần sau", "thứ 2/hai"…, "3/5",
 *    "12-05", "ngày 15/7".
 *  - Giờ: "9h", "9h30", "14:30", "9 giờ sáng", "3 giờ chiều", "9h tối",
 *    "9:30 am/pm".
 *  - Khoảng: "9h-11h", "9h đến 11h30", "14:30 - 15:30".
 * Trả về { title (đã cắt phần thời gian), startDate, startTime, endDate,
 * endTime, allDay } — gợi ý điền form; ND kiểm tra rồi lưu.
 */

export interface NaturalParse {
  title: string;
  startDate: string;
  endDate: string;
  startTime: string;
  endTime: string;
  allDay: boolean;
  /** có nhận diện được gì đó để điền không */
  matched: boolean;
}

const pad2 = (n: number): string => `${n}`.padStart(2, '0');

function isoOf(d: Date): string {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

/** Ngày chuẩn hóa từ mốc tham chiếu (midnight) + offset ngày. LOG #055: phải
 * dùng `today` truyền vào — KHÔNG new Date() riêng (parser sai "mai/tuần sau"
 * khi người gọi truyền mốc khác ngày hiện hành — bắt được ở Phase A audit). */
function dateFrom(base: Date, offsetDays = 0): Date {
  const d = new Date(base.getFullYear(), base.getMonth(), base.getDate());
  d.setDate(d.getDate() + offsetDays);
  return d;
}

/** Thứ 2 = 1 … CN = 8 (hỏi "thứ X" trong tiếng Việt) */
const WEEKDAY_WORDS: Record<string, number> = {
  'thứ 2': 1, 'thứ hai': 1, 'thứ 3': 2, 'thứ ba': 2, 'thứ 4': 3, 'thứ tư': 3,
  'thứ 5': 4, 'thứ năm': 4, 'thứ 6': 5, 'thứ sáu': 5, 'thứ 7': 6, 'thứ bảy': 6,
  'chủ nhật': 7, 'chunhat': 7, 'cn': 7,
};

function parseExplicitDate(text: string, ref: Date): { date: string | null; consumed: string | null } {
  // ngày 15/7 | 15/7 | 15-7 | 15-07-2026
  const m = /\bngày\s+(\d{1,2})[/-](\d{1,2})(?:[/-](\d{4}))?\b/.exec(text)
    ?? /\b(\d{1,2})[/-](\d{1,2})(?:[/-](\d{4}))?\b/.exec(text);
  if (m) {
    const day = +m[1];
    const month = +m[2];
    const year = m[3] ? +m[3] : dateFrom(ref).getFullYear();
    if (day >= 1 && day <= 31 && month >= 1 && month <= 12) {
      return { date: `${year}-${pad2(month)}-${pad2(day)}`, consumed: m[0] };
    }
  }
  const lower = ` ${text.toLowerCase()} `;
  if (lower.includes(' hôm nay ')) return { date: isoOf(dateFrom(ref)), consumed: 'hôm nay' };
  if (lower.includes(' ngày mai ') || lower.includes(' mai ')) return { date: isoOf(dateFrom(ref, 1)), consumed: /ngày mai/.test(lower) ? 'ngày mai' : 'mai' };
  if (lower.includes(' mốt ')) return { date: isoOf(dateFrom(ref, 2)), consumed: 'mốt' };
  if (lower.includes(' tuần sau ')) {
    // thứ Hai tuần sau
    const day = (ref.getDay() + 6) % 7;
    return { date: isoOf(new Date(ref.getFullYear(), ref.getMonth(), ref.getDate() - day + 7)), consumed: 'tuần sau' };
  }
  for (const [word, dow] of Object.entries(WEEKDAY_WORDS)) {
    // "thứ 2" (tuần này/này — nếu đã qua thì tuần sau)
    const re = new RegExp(`\\b${word}\\b`);
    if (re.test(lower)) {
      const todayDow = (ref.getDay() + 6) % 7 + 1; // 1..7
      let diff = dow - todayDow;
      if (diff < 0) diff += 7;
      return { date: isoOf(new Date(ref.getFullYear(), ref.getMonth(), ref.getDate() + diff)), consumed: word };
    }
  }
  return { date: null, consumed: null };
}

function to24h(h: number, part: string | null): number {
  if (part === null) return h;
  if (part === 'pm' && h < 12) return h + 12;
  if (part === 'am' && h === 12) return 0;
  return h;
}

/** Trả mảng [giờ, phút] theo thứ tự xuất hiện trong text. */
function parseTimes(text: string): Array<{ time: string; raw: string; index: number }> {
  const out: Array<{ time: string; raw: string; index: number }> = [];
  const re = /(\d{1,2})\s*(?:h|:|giờ)\s*(\d{2})?(?:\s*(giờ)?\s*(sáng|chiều|tối|trưa)|\s*(am|pm))?/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    let h = +m[1];
    const min = m[2] ?? '00';
    let part: string | null = m[5] ?? null;
    if (!part && m[4]) {
      // "sáng/chiều/tối/trưa" đứng ngay trước giờ? — regex bắt sau giờ
      part = m[4];
    }
    if (part === 'chiều' && h < 12) h += 12;
    if (part === 'tối' && h < 12) h += 12;
    if (part === 'trưa' && h < 12) h += 12;
    h = to24h(h, part);
    if (h > 23 || +min > 59) continue;
    out.push({ time: `${pad2(h)}:${min}`, raw: m[0], index: m.index });
  }
  return out;
}

/** Cắt phần thời gian khỏi title: bỏ các token ngày + giờ đã match. */
function stripTimeParts(title: string, consumed: Array<string | null>): string {
  let out = title;
  for (const c of consumed) {
    if (!c) continue;
    out = out.replace(c, ' ');
  }
  return out.replace(/\s{2,}/g, ' ').replace(/\s+([,.-])\s*/g, '$1 ').trim().replace(/^[-,.\s]+|[-,.\s]+$/g, '');
}

export function parseNaturalEvent(input: string, today = new Date()): NaturalParse {
  const text = input.trim();
  if (!text) {
    return { title: text, startDate: isoOf(today), endDate: isoOf(today), startTime: '09:00', endTime: '10:00', allDay: false, matched: false };
  }

  const { date, consumed: dateConsumed } = parseExplicitDate(text, today);
  const times = parseTimes(text);
  const consumed: Array<string | null> = [dateConsumed];

  const startDate = date ?? isoOf(today);
  const endDate = startDate;
  let startTime = '09:00';
  let endTime = '10:00';
  let allDay = true;

  if (times.length === 1) {
    startTime = times[0].time;
    // LOG #067: 23h → wrap 00:00 (qua nửa đêm) thay vì 0 phút; rào chắn resolveInputRange đẩy endDate +1
    endTime = `${pad2((+times[0].time.slice(0, 2) + 1) % 24)}:${times[0].time.slice(3)}`;
    consumed.push(times[0].raw);
    allDay = false;
  } else if (times.length >= 2) {
    // phân biệt "9h-11h" (cùng ngày) vs 2 mốc
    startTime = times[0].time;
    endTime = times[1].time;
    consumed.push(times[0].raw, times[1].raw);
    allDay = false;
  }

  const title = stripTimeParts(text, consumed) || text;
  return { title, startDate, endDate, startTime, endTime, allDay, matched: date !== null || times.length > 0 };
}
