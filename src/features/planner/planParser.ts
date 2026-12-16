/**
 * Smart Planner — Input Parser (Phase F, LOG #059, v2.0.0; đặc tả Nang_cap_Prompt.md §V).
 * KHÔNG cloud AI (§5.1) — regex tiếng Việt thuần, chạy offline, tái dùng pattern
 * Natural Input Engine (parser thuần + mốc tham chiếu truyền vào).
 * Trích xuất: công việc + thời lượng (mỗi mệnh đề được phép nhiều thời lượng),
 * deadline ("ưu tiên X trước thứ Tư" — mệnh đề riêng cũng OK), quy tắc không
 * khả dụng ("không bố trí tối thứ Sáu"), khung thời gian ("tuần tới" → T2–CN).
 */

export interface PlanItem {
  /** mảnh gốc trong câu */
  raw: string;
  title: string;
  /** tổng thời lượng (phút) */
  minutes: number;
  /** ngày hạn (ISO) — công việc phải XONG trước ngày này */
  deadline: string | null;
  /** "ưu tiên X" → high */
  high: boolean;
}

export interface AvoidRule {
  /** 1 = Thứ 2 … 7 = Thứ Bảy, 8 = Chủ nhật (pattern WEEKDAY_WORDS naturalInput) */
  weekday: number;
  fromMin: number;
  toMin: number;
  label: string;
}

export interface ParsedPlan {
  items: PlanItem[];
  avoids: AvoidRule[];
  /** ISO — ngày đầu có thể xếp */
  horizonStart: string;
  /** ISO — ngày cuối (bao đủng) */
  horizonEnd: string;
  matched: boolean;
}

const pad2 = (n: number): string => `${n}`.padStart(2, '0');
/** dấu chấm thập phân tạm (chống đụng dấu chấm câu khi tách mệnh đề) */
const DEC = '\uE000';
const DEC_RE = new RegExp(DEC, 'g');

function isoOf(d: Date): string {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

/** Thứ 2 = 1 … Thứ 7 = 7, Chủ nhật = 8 — đồng bộ WEEKDAY_WORDS naturalInput */
const WEEKDAY_WORDS: Record<string, number> = {
  'thứ 2': 1, 'thứ hai': 1, 'thứ 3': 2, 'thứ ba': 2, 'thứ 4': 3, 'thứ tư': 3,
  'thứ 5': 4, 'thứ năm': 4, 'thứ 6': 5, 'thứ sáu': 5, 'thứ 7': 6, 'thứ bảy': 6,
  'chủ nhật': 8, 'cn': 8,
};

/** Phần ngày trong ngày: sáng 06–12, trưa 12–14, chiều 12–18, tối 17–24 */
const DAYPART: Record<string, { from: number; to: number }> = {
  'sáng': { from: 360, to: 720 },
  'trưa': { from: 720, to: 840 },
  'chiều': { from: 720, to: 1080 },
  'tối': { from: 1020, to: 1440 },
};

/** tiền tố vô nghĩa lặp-strip: mốc thời gian + đại từ/trợ động từ (GIỮ động từ chính như "xử lý/làm bài/hoàn thành") */
const STRIP_WORDS = /^(?:tuần\s+(?:tới|sau)|hôm\s+nay|ngày\s+mai|mai|mốt|tôi|cần|phải|muốn|sẽ|đang)\s+/i;

function dateFrom(base: Date, offsetDays: number): Date {
  const d = new Date(base.getFullYear(), base.getMonth(), base.getDate());
  d.setDate(d.getDate() + offsetDays);
  return d;
}

/** Ngày ISO của thứ W (1–8) ĐẦU TIÊN tính từ ref (ref được tính nếu khớp) —
 * deadline "trước thứ Tư" trong "tuần tới" = thứ Tư của tuần lịch, không phải
 * thứ Tư gần nhất trước horizon. */
function weekdayOnOrAfterIso(ref: Date, weekday: number): string {
  for (let i = 0; i <= 7; i++) {
    const d = dateFrom(ref, i);
    const wd = d.getDay() === 0 ? 8 : d.getDay();
    if (wd === weekday) return isoOf(d);
  }
  return isoOf(dateFrom(ref, 7));
}

function cleanTitle(s: string): string {
  let t = s.replace(/\s{2,}/g, ' ').trim();
  for (;;) {
    const next = t.replace(STRIP_WORDS, '').replace(/^(?:và|then|tiếp|nữa)\s+/i, '').trim();
    if (next === t) break;
    t = next;
  }
  return t.replace(/^[,\-–—:;]+|[,\-–—:;]+$/g, '').trim();
}

/** "không bố trí tối thứ Sáu" / "không xếp sáng thứ 2" — có thể nhiều mệnh đề. */
function avoidsOf(text: string): AvoidRule[] {
  const out: AvoidRule[] = [];
  const re = /không\s+(?:bố\s+trí|xếp|lịch|đặt)\s+(?:(sáng|trưa|chiều|tối)\s+)?((?:thứ\s+[2-7])|(?:thứ\s+(?:hai|ba|tư|năm|sáu|bảy))|chủ\s+nhật|cn)/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    const dpKey = m[1] ? m[1].toLowerCase() : null;
    const dp = dpKey ? DAYPART[dpKey] : null;
    const key = m[2].toLowerCase().replace(/\s+/g, ' ').trim();
    const weekday = WEEKDAY_WORDS[key];
    if (!weekday) continue;
    out.push({
      weekday,
      fromMin: dp ? dp.from : 0,
      toMin: dp ? dp.to : 1440,
      label: `${dpKey ? dpKey + ' ' : ''}${key}`,
    });
  }
  return out;
}

interface PrioHint {
  target: string;
  hasDeadline: boolean;
}

/** Mệnh đề "ưu tiên X [trước thứ W]" — không kèm thời lượng. */
function prioHintsOf(text: string): PrioHint[] {
  const out: PrioHint[] = [];
  const re = /ưu\s*(?:tiên|tien)\s+([^,.;!?…]+)/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    let seg = m[1].trim();
    const dlM = seg.match(/\s+trước\s+((?:thứ\s+[2-7])|(?:thứ\s+(?:hai|ba|tư|năm|sáu|bảy))|chủ\s+nhật|cn)\s*$/i);
    let hasDeadline = false;
    if (dlM) {
      hasDeadline = true;
      seg = seg.slice(0, dlM.index).trim();
    }
    if (seg) out.push({ target: seg, hasDeadline });
  }
  return out;
}

const DURATION_RE = new RegExp('(\\d+(?:\\uE000|\\.)?\\d*)\\s*(giờ|tiếng|phút)', 'gi');

export function parsePlanRequest(text: string, today: Date): ParsedPlan {
  // "1,5 giờ" → bảo vệ dấu phẩy thập phân khỏi bị coi là dấu tách mệnh đề
  const plain = text.replace(/\s+/g, ' ').trim().replace(/(\d),(\d)/g, `$1${DEC}$2`);
  const nextWeek = /tuần\s+(tới|sau)/i.test(plain);
  const horizonStartDate = nextWeek
    ? (() => {
        const offsetToMonday = ((8 - (today.getDay() === 0 ? 8 : today.getDay())) % 7) || 7;
        return dateFrom(today, offsetToMonday);
      })()
    : dateFrom(today, 1);
  const horizonStart = isoOf(horizonStartDate);
  const horizonEnd = isoOf(dateFrom(horizonStartDate, 6));

  const avoids = avoidsOf(plain);
  const prioHints = prioHintsOf(plain);
  const dlPhrase = plain.match(/trước\s+((?:thứ\s+[2-7])|(?:thứ\s+(?:hai|ba|tư|năm|sáu|bảy))|chủ\s+nhật|cn)/i);
  const deadlineIso = dlPhrase
    ? weekdayOnOrAfterIso(horizonStartDate, WEEKDAY_WORDS[dlPhrase[1].toLowerCase().replace(/\s+/g, ' ').trim()] ?? 0)
    : null;

  const items: PlanItem[] = [];
  const clauses = plain.split(/[.,;!?…]+/);
  for (const clauseRaw of clauses) {
    const clause = clauseRaw.replace(DEC_RE, '.').trim();
    if (!clause) continue;
    DURATION_RE.lastIndex = 0;
    let m: RegExpExecArray | null;
    let prevEnd = 0;
    while ((m = DURATION_RE.exec(clause)) !== null) {
      const n = Number(m[1].replace(DEC_RE, '.'));
      if (Number.isFinite(n) && n > 0) {
        const minutes = /phút/i.test(m[2]) ? Math.round(n) : Math.round(n * 60);
        const title = cleanTitle(clause.slice(prevEnd, m.index));
        if (title) items.push({ raw: clause, title, minutes, deadline: null, high: false });
      }
      prevEnd = m.index + m[0].length;
    }
  }

  // gắn "ưu tiên X [trước thứ W]" vào item có tiêu đề khớp
  for (const hint of prioHints) {
    const target = hint.target.toLowerCase();
    const hit = items.find((it) => it.title.toLowerCase().includes(target) || target.includes(it.title.toLowerCase()));
    if (hit) {
      hit.high = true;
      if (hint.hasDeadline && deadlineIso) hit.deadline = deadlineIso;
    }
  }

  return { items, avoids, horizonStart, horizonEnd, matched: items.length > 0 };
}
