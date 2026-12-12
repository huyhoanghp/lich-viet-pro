/**
 * 8.11 Nhập lịch từ CSV (Phase 8 — LOG #041 duyệt).
 * Hỗ trợ 2 mẫu phổ biến:
 *  - Google Calendar export: Subject, Start Date, Start Time, End Date, End
 *    Time, All Day Event, Description, Location...
 *  - Mẫu app: tiêu đề, ngày bắt đầu, giờ bắt đầu, ngày kết thúc, giờ kết thúc,
 *    cả ngày, địa điểm, ghi chú (tiếng Việt, có/không BOM).
 * Ngày nhận "DD/MM/YYYY" hoặc "YYYY-MM-DD"; giờ "HH:mm" hoặc "HH:mm AM/PM".
 * Parse CSV: delimiter "," hoặc ";", quote "..." với "" escape, bỏ dòng trống.
 */

import type { EventInput } from '../events/eventService';

export interface CsvParseResult {
  events: EventInput[];
  errors: string[];
  headerOk: boolean;
}

function splitCsvLine(line: string, delimiter: string): string[] {
  const out: string[] = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"') {
        if (line[i + 1] === '"') {
          cur += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        cur += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === delimiter) {
      out.push(cur);
      cur = '';
    } else {
      cur += ch;
    }
  }
  out.push(cur);
  return out;
}

function detectDelimiter(text: string): string {
  const firstLine = text.split(/\r?\n/)[0] ?? '';
  const commas = (firstLine.match(/,/g) ?? []).length;
  const semis = (firstLine.match(/;/g) ?? []).length;
  return semis > commas ? ';' : ',';
}

const HEADER_ALIASES: Record<string, string[]> = {
  title: ['subject', 'title', 'tiêu đề', 'tieu de', 'event'],
  startDate: ['start date', 'ngày bắt đầu', 'ngay bat dau', 'start'],
  startTime: ['start time', 'giờ bắt đầu', 'gio bat dau'],
  endDate: ['end date', 'ngày kết thúc', 'ngay ket thuc', 'end'],
  endTime: ['end time', 'giờ kết thúc', 'gio ket thuc'],
  allDay: ['all day event', 'cả ngày', 'ca ngay', 'all day'],
  location: ['location', 'địa điểm', 'dia diem'],
  notes: ['description', 'notes', 'ghi chú', 'ghi chu', 'mô tả', 'mo ta'],
};

function normalizeHeader(h: string): string | null {
  const clean = h.trim().toLowerCase().replace(/^\uFEFF/, '');
  for (const [key, aliases] of Object.entries(HEADER_ALIASES)) {
    if (aliases.includes(clean)) return key;
  }
  return null;
}

/** "31/12/2026" | "2026-12-31" | "12/31/2026" (Google US) → "YYYY-MM-DD". */
export function parseCsvDate(raw: string): string | null {
  const s = raw.trim();
  if (!s) return null;
  let m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(s);
  if (m) return `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`;
  m = /^(\d{1,2})[/\-.](\d{1,2})[/\-.](\d{4})$/.exec(s);
  if (m) {
    const [, a, b, y] = m;
    // DD/MM (Việt) — nếu a > 12 chắc chắn DD/MM; nếu b > 12 là MM/DD (US)
    const first = +a;
    const second = +b;
    const day = first > 12 ? first : second > 12 ? second : first;
    const month = first > 12 ? second : second > 12 ? first : second;
    return `${y}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  }
  return null;
}

/** "9:00 AM" | "14:30" | "9h30" → "HH:mm" (null nếu trống). */
export function parseCsvTime(raw: string): string | null {
  const s = raw.trim().toLowerCase();
  if (!s) return null;
  let m = /^(\d{1,2}):(\d{2})\s*(am|pm)?/.exec(s);
  if (m) {
    let h = +m[1];
    const min = m[2];
    if (m[3] === 'pm' && h < 12) h += 12;
    if (m[3] === 'am' && h === 12) h = 0;
    return `${String(h).padStart(2, '0')}:${min}`;
  }
  m = /^(\d{1,2})h(\d{2})?$/.exec(s);
  if (m) return `${String(+m[1]).padStart(2, '0')}:${m[2] ?? '00'}`;
  return null;
}

function parseCsvBool(raw: string): boolean {
  const s = raw.trim().toLowerCase();
  return s === 'true' || s === '1' || s === 'x' || s === 'có' || s === 'co' || s === 'yes';
}

export function parseCsvEvents(text: string): CsvParseResult {
  const errors: string[] = [];
  const clean = text.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  // giữ số dòng gốc để báo lỗi đúng vị trí trong file
  const rawLines = clean.split('\n');
  const lines: Array<{ text: string; no: number }> = [];
  rawLines.forEach((l, idx) => {
    if (l.trim().length > 0) lines.push({ text: l, no: idx + 1 });
  });
  if (lines.length < 2) return { events: [], errors: ['CSV trống hoặc thiếu dòng dữ liệu'], headerOk: false };

  const delimiter = detectDelimiter(clean);
  const headers = splitCsvLine(lines[0]!.text, delimiter).map((h) => normalizeHeader(h));
  const headerOk = headers.some((h) => h === 'title' || h === 'startDate');
  if (!headerOk) {
    return { events: [], errors: ['Không nhận diện được cột (cần "tiêu đề"/"Subject" hoặc "ngày bắt đầu"/"Start Date")'], headerOk: false };
  }
  const col = (name: string): number => headers.indexOf(name);

  const events: EventInput[] = [];
  for (let i = 1; i < lines.length; i++) {
    const lineNo = lines[i]!.no;
    const cells = splitCsvLine(lines[i]!.text, delimiter);
    const get = (name: string): string => {
      const idx = col(name);
      return idx >= 0 ? (cells[idx] ?? '').trim() : '';
    };
    const title = get('title');
    const startDate = parseCsvDate(get('startDate'));
    if (!title && !startDate) continue; // dòng trống hoàn toàn
    if (!title || !startDate) {
      errors.push(`Dòng ${lineNo}: thiếu tiêu đề hoặc ngày bắt đầu`);
      continue;
    }
    const allDay = parseCsvBool(get('allDay')) || !get('startTime');
    const startTime = allDay ? '09:00' : parseCsvTime(get('startTime')) ?? '09:00';
    const endDate = parseCsvDate(get('endDate')) ?? startDate;
    const endTimeRaw = parseCsvTime(get('endTime'));
    const endTime = allDay ? '09:00' : endTimeRaw ?? `${+startTime.split(':')[0] + 1}:00`.padStart(5, '0');
    events.push({
      title,
      startDate,
      startTime,
      endDate,
      endTime,
      allDay,
      calendarKind: 'solar',
      reminders: [],
      color: null,
      categoryId: null,
      location: get('location') || null,
      notes: get('notes') || null,
    });
  }
  return { events, errors, headerOk: true };
}
