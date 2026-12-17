/**
 * Smart Capture — Input Parser (Phase G LOG #060 v2.1.0 + M2 v2.1.1 LOG #061; §VIII).
 * Thuần, không DOM — unit test được. Nhận diện từ văn bản (gõ tay hoặc OCR):
 * tiêu đề, ngày/giờ, địa điểm + ĐỀ XUẤT phân loại (event/task/note/doc §VIII.5).
 * M2: ngày poster "CHỦ NHẬT 27 THÁNG 12" (xếp dọc); ÂM lịch "nhằm ngày N tháng M
 * năm <Can Chi>" → lunar2Solar (Can-Chi gần năm hiện tại nhất, so KHÔNG DẤU vì
 * OCR hay mất dấu); từ khóa tân hôn/hôn lễ → đề xuất Sự kiện.
 * KHÔNG tự lưu gì — chỉ đề xuất; xác nhận là việc của UI (§VIII "không tự động
 * lưu nội dung OCR chưa được xác nhận").
 */

import { lunar2Solar } from '../../engines/lunar/conversion';
import { yearCanChi } from '../../engines/lunar/canChi';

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
  let m = text.match(/\b(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})\b/);
  if (m) {
    const d = new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1]));
    return Number.isNaN(d.getTime()) ? null : isoOf(d);
  }
  m = text.match(/\b(\d{1,2})[-/.](\d{1,2})\b(?!\s*[-/.]\s*\d)/);
  if (m) {
    return isoOf(withYear(new Date(0, Number(m[2]) - 1, Number(m[1])), Number(m[2]) - 1, Number(m[1]), today));
  }
  // "ngày N tháng M (năm Y)" + poster "CHỦ NHẬT 27 THÁNG 12" (xếp dọc — \s+ xuyên dòng)
  m = text.match(/(?:ngày\s+)?(\d{1,2})\s+tháng\s+(\d{1,2})(?:\s+năm\s+(\d{4}))?/i);
  if (m) {
    const dd = Number(m[1]);
    const mm = Number(m[2]) - 1;
    if (m[3]) {
      const d = new Date(Number(m[3]), mm, dd);
      return Number.isNaN(d.getTime()) ? null : isoOf(d);
    }
    return isoOf(withYear(new Date(0, mm, dd), mm, dd, today));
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

/** Năm cho ngày không năm (thiệp poster): năm hiện tại; đã qua → năm tới. */
function withYear(_probe: Date, mm: number, dd: number, today: Date): Date {
  let year = today.getFullYear();
  if (new Date(year, mm, dd) < new Date(today.getFullYear(), today.getMonth(), today.getDate())) {
    year += 1;
  }
  return new Date(year, mm, dd);
}

/* ---------- Giờ ---------- */

/** "14:00", "14h30", "9h sáng", "8 giờ tối", "lúc 8 giờ 30 tối".
 * M2+: OCR hay đọc 0 → chữ "o" ("o8:oo" thiệp cưới) — chấp nhận o/O thay 0. */
export function timeOf(text: string): number | null {
  const num = (s: string): number => Number(s.replace(/[oO]/g, '0'));
  let m = text.match(/\b([0-9oO]{1,2})\s*[:h]\s*([0-9oO]{2})\b/);
  if (m) {
    const h = num(m[1]);
    const min = num(m[2]);
    if (h <= 23 && min <= 59) return h * 60 + min;
  }
  m = text.match(/\b([0-9oO]{1,2})\s*(?:giờ|h)(?:\s+([0-9oO]{1,2}))?\s*(sáng|trưa|chiều|tối)?/i);
  if (m) {
    let h = num(m[1]);
    const min = m[2] ? num(m[2]) : 0;
    const part = m[3] ? m[3].toLowerCase() : null;
    if ((part === 'chiều' || part === 'tối') && h < 12) h += 12;
    if (h <= 23 && min <= 59) return h * 60 + min;
  }
  return null;
}

/* ---------- Âm lịch Can Chi (M2 — thiệp luôn ghi "nhằm ngày … năm …") ---------- */

/** Bỏ dấu + lowercase — OCR hay mất dấu ("Binh Ngo" = "Bính Ngọ"). */
export function stripDiacritics(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase();
}

/**
 * "(Nhằm) ngày N tháng M năm <Can> <Chi>" → ngày ISO DƯƠNG qua lunar2Solar.
 * Năm = candidate Can-Chi GẦN năm hiện tại nhất (thiệp là sự kiện tương lai/gần).
 * 'Tý'/'Tỵ' đều thành "ty" khi mất dấu — ưu tiên Tý (phổ biến trong thiệp).
 */
export function lunarOf(text: string, today: Date): string | null {
  // so trên bản KHÔNG DẤU — OCR hay mất dấu ("Nhim ngay 19 thang 11 nam Binh Ngo")
  const norm = stripDiacritics(text);
  const m = norm.match(/ngay\s+(\d{1,2})\s+thang\s+(\d{1,2})\s+nam\s+([a-z]+)\s+([a-z]+)/);
  if (!m) return null;
  const dd = Number(m[1]);
  const mm = Number(m[2]);
  if (dd < 1 || dd > 30 || mm < 1 || mm > 12) return null;
  const canQ = m[3];
  const chiQ = m[4];
  const base = today.getFullYear();
  let best: number | null = null;
  let bestDist = Number.MAX_SAFE_INTEGER;
  for (let y = base - 79; y <= base + 9; y++) {
    const cc = yearCanChi(y);
    if (stripDiacritics(cc.can) === canQ && stripDiacritics(cc.chi) === chiQ) {
      const dist = Math.abs(y - base);
      if (dist < bestDist) {
        bestDist = dist;
        best = y;
      }
    }
  }
  if (best === null) return null;
  const [d, mo, yr] = lunar2Solar(dd, mm, best, false);
  return `${yr}-${pad2(mo)}-${pad2(d)}`;
}

/* ---------- Địa điểm ---------- */

export function locationOf(text: string): string | null {
  const m = text.match(/(?:tại|địa điểm\s*[:-]|nơi\s*[:-])\s*([^.,;\n]{3,60})/i);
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
// M2: thiệp cưới/hôn lễ — "lễ" cũ đã phủ; thêm tân hôn/thành hôn/cưới/hôn lễ rõ nghĩa
const EVENT_WORDS = /giấy\s*mời|thư\s*mời|cuộc\s*họp|họp\s|lịch\s|hẹn\s|buổi\s|khai\s*mạc|lễ|tiệc|gặp|tân\s*hôn|thành\s*hôn|hôn\s*lễ|cưới/i;

export function parseCapture(text: string, today: Date = new Date()): CaptureParse {
  const plain = text.replace(/\r/g, '').trim();
  if (!plain) {
    return { title: '', dateISO: null, timeMin: null, location: null, suggest: 'note', docGroup: null, docTypeName: null, matched: false, reason: 'no_text' };
  }
  const title = titleOf(plain);
  if (!title) {
    return { title: '', dateISO: null, timeMin: null, location: null, suggest: 'note', docGroup: null, docTypeName: null, matched: false, reason: 'too_short' };
  }
  // M2: ngày ÂM lịch ("nhằm ngày 19 tháng 11 năm Bính Ngọ") — loại khỏi text
  // trước khi parse DƯƠNG để "19 tháng 11" không bị nhầm là ngày dương
  const lunarMatch = plain.match(/ngày\s+\d{1,2}\s+tháng\s+\d{1,2}\s+(?:năm|nam)\s+[\p{L}]+\s+[\p{L}]+/u);
  const textSolar = lunarMatch ? plain.replace(lunarMatch[0], ' ') : plain;
  const lunarISO = lunarOf(plain, today);
  const solarISO = dateOf(textSolar, today);
  // dương ưu tiên (thiệp in cả hai thì dương là mốc chính); chỉ âm → convert
  const dateISO = solarISO ?? lunarISO;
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
