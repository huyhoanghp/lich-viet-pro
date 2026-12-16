/**
 * Smart Capture — Input Parser (Phase G, LOG #060, v2.1.0; đặc tả Nang_cap_Prompt.md §VIII).
 * Thuần, không DOM — unit test được. Nhận diện từ văn bản (gõ tay hoặc OCR):
 * tiêu đề, ngày/giờ, địa điểm + ĐỀ XUẤT phân loại (event/task/note/doc §VIII.5).
 * KHÔNG tự lưu gì — chỉ đề xuất; xác nhận là việc của UI (§VIII "không tự động
 * lưu nội dung OCR chưa được xác nhận").
 */

export type CaptureKind = 'event' | 'task' | 'note' | 'doc';

export interface CaptureParse {
  /** dòng đầu có nghĩa (≤80 ký tự) */
  title: string;
  /** ngày ISO hoặc null */
  dateISO: string | null;
  /** phút trong ngày (0–1439) hoặc null */
  timeMin: number | null;
  location: string | null;
  /** đề xuất phân loại (§VIII.5) */
  suggest: CaptureKind;
  /** với doc: nhóm + tên loại hồ sơ */
  docGroup: 'personal' | 'vehicle' | 'contract' | null;
  docTypeName: string | null;
  /** false → nội dung không dùng được (OCR rỗng/nonsense) — UI chặn lưu */
  matched: boolean;
  /** lý do không nhận diện được */
  reason: 'ok' | 'no_text' | 'too_short';
}

const pad2 = (n: number): string => `${n}`.padStart(2, '0');

function isoOf(d: Date): string {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

function dateFrom(base: Date, offsetDays: number): Date {
  const d = new Date(base.getFullYear(), base.getMonth(), base.getDate());
  d.setDate(d.getDate() + offsetDays);
  return d;
}

/* ---------- Tiêu đề: dòng đầu có nghĩa ---------- */

export function titleOf(text: string): string {
  const line = text
    .split('\n')
    .map((l) => l.replace(/^[#*\->\s]+/, '').replace(/\s{2,}/g, ' ').trim())
    .find((l) => l.length >= 3 && /[a-z0-9]/i.test(l)); // phải còn chữ/số thật — OCR rác '... ..' bị loại
  if (!line) return '';
  return line.length > 80 ? `${line.slice(0, 80)}…` : line;
}

/* ---------- Ngày ---------- */

const MONTHS_VI = ['một', 'hai', 'ba', 'tư', 'năm', 'sáu', 'bảy', 'tám', 'chín', 'mười', 'mười một', 'mười hai'];

/**
 * Ngày ưu tiên: d/m/y đầy đủ → d/m (năm hiện tại, đã qua → năm tới) →
 * "ngày N tháng M (năm Y)" → hôm nay/mai/mốt.
 */
export function dateOf(text: string, today: Date): string | null {
  let m = text.match(/\b(\d{1,2})[/\-.](\d{1,2})[/\-.](\d{4})\b/);
  if (m) {
    const d = new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1]));
    return Number.isNaN(d.getTime()) ? null : isoOf(d);
  }
  m = text.match(/\b(\d{1,2})[/\-.](\d{1,2})\b(?!\s*[/\-.]\s*\d)/);
  if (m) {
    const dd = Number(m[1]);
    const mm = Number(m[2]) - 1;
    let year = today.getFullYear();
    const cand = new Date(year, mm, dd);
    if (cand < new Date(today.getFullYear(), today.getMonth(), today.getDate())) {
      year += 1;
    }
    const d = new Date(year, mm, dd);
    return Number.isNaN(d.getTime()) ? null : isoOf(d);
  }
  m = text.match(/ngày\s+(\d{1,2})\s+tháng\s+(\d{1,2})(?:\s+năm\s+(\d{4}))?/i);
  if (m) {
    const year = m[3] ? Number(m[3]) : today.getFullYear();
    const d = new Date(year, Number(m[2]) - 1, Number(m[1]));
    return Number.isNaN(d.getTime()) ? null : isoOf(d);
  }
  for (const mi of MONTHS_VI) {
    const re = new RegExp(`ngày\\s+(\\d{1,2})\\s+${mi}\\b`, 'i');
    const mm = text.match(re);
    if (mm) {
      const idx = MONTHS_VI.indexOf(mi);
      const d = new Date(today.getFullYear(), idx, Number(mm[1]));
      return Number.isNaN(d.getTime()) ? null : isoOf(d);
    }
  }
  if (/\b(hôm\s*nay)\b/i.test(text)) return isoOf(today);
  if (/\bngày\s*mai\b|\bmai\b/i.test(text)) return isoOf(dateFrom(today, 1));
  if (/\bmốt\b/i.test(text)) return isoOf(dateFrom(today, 2));
  return null;
}

/* ---------- Giờ ---------- */

/** "14:00", "14h30", "9h sáng", "8 giờ tối", "lúc 8 giờ 30 tối". */
export function timeOf(text: string): number | null {
  let m = text.match(/\b(\d{1,2})\s*[:h]\s*(\d{2})\b/);
  if (m) {
    const h = Number(m[1]);
    const min = Number(m[2]);
    if (h <= 23 && min <= 59) return h * 60 + min;
  }
  m = text.match(/\b(\d{1,2})\s*(?:giờ|h)(?:\s+(\d{1,2}))?\s*(sáng|trưa|chiều|tối)?/i);
  if (m) {
    let h = Number(m[1]);
    const min = m[2] ? Number(m[2]) : 0;
    const part = m[3] ? m[3].toLowerCase() : null;
    if ((part === 'chiều' || part === 'tối') && h < 12) h += 12;
    if (h <= 23 && min <= 59) return h * 60 + min;
  }
  return null;
}

/* ---------- Địa điểm ---------- */

export function locationOf(text: string): string | null {
  const m = text.match(/(?:tại|địa điểm\s*[:\-]|nơi\s*[:\-])\s*([^.,;\n]{3,60})/i);
  if (!m) return null;
  return m[1].replace(/\s{2,}/g, ' ').trim() || null;
}

/* ---------- Loại hồ sơ giấy tờ (§VIII.5 "Hồ sơ giấy tờ") ---------- */

const DOC_WORDS: Array<{ re: RegExp; group: 'personal' | 'vehicle' | 'contract'; name: string }> = [
  { re: /đăng\s*kiểm/i, group: 'vehicle', name: 'Đăng kiểm' },
  { re: /bảo\s*hiểm\s*(xe|ô\s*tô|x\s*máy|phương\s*tiện)?/i, group: 'vehicle', name: 'Bảo hiểm' },
  { re: /hộ\s*chiếu/i, group: 'personal', name: 'Hộ chiếu' },
  { re: /căn\s*cước|cccd|cmnd/i, group: 'personal', name: 'Căn cước' },
  { re: /bằng\s*lái|giấy\s*phép\s*lái\s*xe|gplx/i, group: 'personal', name: 'Bằng lái xe' },
  { re: /khai\s*sinh/i, group: 'personal', name: 'Giấy khai sinh' },
  { re: /hộ\s*khẩu|cư\s*trú/i, group: 'personal', name: 'Hộ khẩu' },
  { re: /sổ\s*đỏ|sổ\s*hồng|đất\s*đai/i, group: 'contract', name: 'Sổ đất' },
  { re: /hợp\s*đồng/i, group: 'contract', name: 'Hợp đồng' },
];

export function guessDoc(text: string): { group: 'personal' | 'vehicle' | 'contract'; name: string } | null {
  for (const d of DOC_WORDS) {
    if (d.re.test(text)) return { group: d.group, name: d.name };
  }
  return null;
}

/* ---------- Gộp: phân tích toàn văn ---------- */

const TASK_WORDS = /hạn\s*chót|deadline|nộp\s+hồ\s*sơ|nộp\s+trước|hoàn\s*thành\s+trước|hẹn\s+trước|trước\s+ngày/i;
const EVENT_WORDS = /giấy\s*mời|thư\s*mời|cuộc\s*họp|họp\s|lịch\s|hẹn\s|buổi\s|khai\s*mạc|lễ|tiệc|gặp/i;

export function parseCapture(text: string, today: Date = new Date()): CaptureParse {
  const plain = text.replace(/\r/g, '').trim();
  if (!plain) {
    return { title: '', dateISO: null, timeMin: null, location: null, suggest: 'note', docGroup: null, docTypeName: null, matched: false, reason: 'no_text' };
  }
  const title = titleOf(plain);
  if (!title) {
    return { title: '', dateISO: null, timeMin: null, location: null, suggest: 'note', docGroup: null, docTypeName: null, matched: false, reason: 'too_short' };
  }
  const dateISO = dateOf(plain, today);
  const timeMin = timeOf(plain);
  const location = locationOf(plain);
  const doc = guessDoc(plain);

  let suggest: CaptureKind = 'note';
  if (doc) suggest = 'doc';
  else if (dateISO && TASK_WORDS.test(plain)) suggest = 'task';
  else if (dateISO && (timeMin !== null || EVENT_WORDS.test(plain))) suggest = 'event';

  return {
    title,
    dateISO,
    timeMin,
    location,
    suggest,
    docGroup: doc ? doc.group : null,
    docTypeName: doc ? doc.name : null,
    matched: true,
    reason: 'ok',
  };
}
