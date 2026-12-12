/**
 * 8.3 Xuất/nhập ICS (iCalendar RFC 5545 — LOG #041 duyệt).
 * Xuất: occurrences trong [from, to] → từng VEVENT (chuỗi âm/dương bung hết —
 * Google/Zalo đọc được ngay, không cần hiểu RRULE).
 * Nhập: VEVENT DATE + DATE-TIME → EventInput; chỉ nhận local TZ (+giờ Z quy
 * về local); không key tạo id mới.
 * Escaping theo RFC 5545: \ , ; và newline thành \n.
 */

import type { EventInput } from '../events/eventService';

const CRLF = '\r\n';

export function escapeIcsText(s: string): string {
  return s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
}

export function unescapeIcsText(s: string): string {
  return s.replace(/\\n/g, '\n').replace(/\\,/g, ',').replace(/\\;/g, ';').replace(/\\\\/g, '\\');
}

/** Date → ICS UTC datetime (YYYYMMDDTHHMMSSZ). */
export function toIcsUtc(d: Date): string {
  const p = (n: number): string => String(n).padStart(2, '0');
  return (
    `${d.getUTCFullYear()}${p(d.getUTCMonth() + 1)}${p(d.getUTCDate())}T` +
    `${p(d.getUTCHours())}${p(d.getUTCMinutes())}${p(d.getUTCSeconds())}Z`
  );
}

interface VEvent {
  summary: string;
  startUtc: Date;
  endUtc: Date | null;
  allDay: boolean;
  /** ngày bắt đầu theo ngày đã ghi trong file (DATE hoặc DATE-TIME local) */
  startDate: string;
  endDate: string;
  startTime: string;
  endTime: string;
  location: string | null;
  description: string | null;
}

function pad2(n: number): string {
  return `${n}`.padStart(2, '0');
}

/** "20261212T090000Z" | "20261212T090000" | "20261212" → Date (giờ file → local). */
function parseIcsDateTime(raw: string, isUtc: boolean): Date | null {
  const m = /^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2}))?$/.exec(raw.trim().replace(/Z$/i, ''));
  if (!m) return null;
  const [, y, mo, d, h = '00', mi = '00', s = '00'] = m;
  if (isUtc) {
    return new Date(Date.UTC(+y, +mo - 1, +d, +h, +mi, +s));
  }
  return new Date(+y, +mo - 1, +d, +h, +mi, +s);
}

function foldLine(line: string): string {
  // RFC: dòng >75 octet gập bằng CRLF + space (đơn giản: cắt theo char)
  if (line.length <= 74) return line;
  const parts: string[] = [line.slice(0, 74)];
  let rest = line.slice(74);
  while (rest.length > 73) {
    parts.push(` ${rest.slice(0, 73)}`);
    rest = rest.slice(73);
  }
  if (rest) parts.push(` ${rest}`);
  return parts.join(CRLF);
}

/** "2026-03-10" + "09:00" → "20260310T090000" (bổ sung giây nếu thiếu). */
function compactDateTime(date: string, time: string): string {
  const c = `${date.replace(/-/g, '')}T${(time || '00:00').replace(/:/g, '')}`;
  return c.length === 13 ? `${c}00` : c;
}

/** Gói 1 danh sách sự kiện (đã resolve) thành nội dung .ics. */
export function buildIcs(items: Array<Pick<EventInput, 'title' | 'startDate' | 'startTime' | 'endDate' | 'endTime' | 'allDay' | 'location' | 'notes'>>): string {
  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//LichVietPro//PWA//VI',
    'CALSCALE:GREGORIAN',
  ];
  for (const it of items) {
    const start = parseIcsDateTime(compactDateTime(it.startDate, it.allDay ? '00:00' : it.startTime || '09:00'), false);
    if (!start) continue;
    const end = parseIcsDateTime(compactDateTime(it.endDate, it.allDay ? '23:59' : it.endTime || '10:00'), false);
    lines.push('BEGIN:VEVENT');
    lines.push(`UID:${crypto.randomUUID()}@lich-viet-pro`);
    lines.push(`DTSTAMP:${toIcsUtc(new Date())}`);
    lines.push(`DTSTART:${toIcsUtc(start)}`);
    if (end) lines.push(`DTEND:${toIcsUtc(end)}`);
    lines.push(`SUMMARY:${escapeIcsText(it.title)}`);
    if (it.location) lines.push(`LOCATION:${escapeIcsText(it.location)}`);
    if (it.notes) lines.push(`DESCRIPTION:${escapeIcsText(it.notes)}`);
    lines.push('END:VEVENT');
  }
  lines.push('END:VCALENDAR');
  return lines.map(foldLine).join(CRLF) + CRLF;
}

/** Unfold + tách property "NAME;PARAMS:VALUE". */
function unfoldIcs(text: string): string[] {
  return text.replace(/\r\n[ \t]/g, '').replace(/\n[ \t]/g, '').split(/\r?\n/);
}

interface IcsProp {
  name: string;
  params: Record<string, string>;
  value: string;
}

function parseProp(line: string): IcsProp | null {
  const idx = line.indexOf(':');
  if (idx <= 0) return null;
  const head = line.slice(0, idx);
  const value = line.slice(idx + 1);
  const segs = head.split(';');
  const name = segs[0].toUpperCase();
  const params: Record<string, string> = {};
  for (let i = 1; i < segs.length; i++) {
    const eq = segs[i].indexOf('=');
    if (eq > 0) params[segs[i].slice(0, eq).toUpperCase()] = segs[i].slice(eq + 1);
  }
  return { name, params, value };
}

/** Parse nội dung .ics → VEvent[] (chỉ VEVENT có DTSTART). */
export function parseIcsEvents(text: string): VEvent[] {
  const lines = unfoldIcs(text);
  const out: VEvent[] = [];
  let cur: Partial<VEvent> & { dtstampRaw?: string; dtstartRaw?: string; dtendRaw?: string; dtstartUtc?: boolean; dtendUtc?: boolean } | null = null;
  const flush = (): void => {
    if (!cur?.dtstartRaw) return;
    const start = parseIcsDateTime(cur.dtstartRaw, cur.dtstartUtc === true);
    if (!start) return;
    const end = cur.dtendRaw ? parseIcsDateTime(cur.dtendRaw, cur.dtendUtc === true) : null;
    out.push({
      summary: cur.summary ?? '(Không tên)',
      startUtc: start,
      endUtc: end,
      allDay: cur.dtstartRaw.length === 8,
      startDate: `${start.getFullYear()}-${pad2(start.getMonth() + 1)}-${pad2(start.getDate())}`,
      startTime: `${pad2(start.getHours())}:${pad2(start.getMinutes())}`,
      endDate: end
        ? `${end.getFullYear()}-${pad2(end.getMonth() + 1)}-${pad2(end.getDate())}`
        : `${start.getFullYear()}-${pad2(start.getMonth() + 1)}-${pad2(start.getDate())}`,
      endTime: end ? `${pad2(end.getHours())}:${pad2(end.getMinutes())}` : '10:00',
      location: cur.location ?? null,
      description: cur.description ?? null,
    });
  };
  for (const line of lines) {
    const prop = parseProp(line);
    if (!prop) continue;
    switch (prop.name) {
      case 'BEGIN':
        if (prop.value.toUpperCase() === 'VEVENT') cur = {};
        break;
      case 'END':
        if (prop.value.toUpperCase() === 'VEVENT') {
          flush();
          cur = null;
        }
        break;
      default:
        if (cur) {
          if (prop.name === 'SUMMARY') cur.summary = unescapeIcsText(prop.value);
          else if (prop.name === 'LOCATION') cur.location = unescapeIcsText(prop.value);
          else if (prop.name === 'DESCRIPTION') cur.description = unescapeIcsText(prop.value);
          else if (prop.name === 'DTSTART') {
            cur.dtstartRaw = prop.value;
            cur.dtstartUtc = prop.value.endsWith('Z');
          } else if (prop.name === 'DTEND') {
            cur.dtendRaw = prop.value;
            cur.dtendUtc = prop.value.endsWith('Z');
          }
        }
    }
  }
  return out;
}

/** VEvent → EventInput (sự kiện đơn, lịch dương). */
export function veventToEventInput(v: VEvent): EventInput {
  return {
    title: v.summary,
    startDate: v.startDate,
    startTime: v.allDay ? '09:00' : v.startTime,
    endDate: v.endDate,
    endTime: v.allDay ? '09:00' : v.endTime,
    allDay: v.allDay,
    calendarKind: 'solar',
    reminders: [],
    color: null,
    categoryId: null,
    location: v.location,
    notes: v.description,
  };
}
