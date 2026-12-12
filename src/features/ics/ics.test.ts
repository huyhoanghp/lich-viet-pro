import { describe, expect, it } from 'vitest';
import { buildIcs, escapeIcsText, parseIcsEvents, toIcsUtc, unescapeIcsText, veventToEventInput } from './ics';

describe('ICS-8.3', () => {
  it('ICS-01: escape/unescape đối xứng (\\ , ; newline)', () => {
    const raw = 'Họp; della,Task\nDòng 2';
    const esc = escapeIcsText(raw);
    expect(esc).toBe('Họp\\; della\\,Task\\nDòng 2');
    expect(unescapeIcsText(esc)).toBe(raw);
  });

  it('ICS-02: toIcsUtc → UTC không miligiây, kết thúc Z', () => {
    expect(toIcsUtc(new Date(Date.UTC(2026, 2, 10, 2, 0, 5)))).toBe('20260310T020005Z');
  });

  it('ICS-03: buildIcs — VCALENDAR + VEVENT với SUMMARY/DTSTART/DTEND UTC', () => {
    const ics = buildIcs([
      {
        title: 'Họp nhóm',
        startDate: '2026-03-10',
        startTime: '09:00',
        endDate: '2026-03-10',
        endTime: '10:00',
        allDay: false,
        location: 'Hà Nội',
        notes: 'Ghi chú, có dấu',
      },
    ]);
    expect(ics).toContain('BEGIN:VCALENDAR');
    expect(ics).toContain('VERSION:2.0');
    expect(ics).toContain('SUMMARY:Họp nhóm');
    expect(ics).toContain('LOCATION:Hà Nội');
    expect(ics).toContain('DESCRIPTION:Ghi chú\\, có dấu');
    expect(ics).toMatch(/DTSTART:\d{8}T\d{6}Z/);
    expect(ics).toMatch(/DTEND:\d{8}T\d{6}Z/);
    expect(ics.endsWith('END:VCALENDAR\r\n')).toBe(true);
  });

  it('ICS-04: parse ngược file vừa xuất — đúng ngày/giờ local', () => {
    const ics = buildIcs([
      {
        title: 'Khám răng',
        startDate: '2026-03-12',
        startTime: '14:30',
        endDate: '2026-03-12',
        endTime: '15:00',
        allDay: false,
        location: null,
        notes: null,
      },
    ]);
    const parsed = parseIcsEvents(ics);
    expect(parsed).toHaveLength(1);
    expect(parsed[0]?.summary).toBe('Khám răng');
    // datetime đã xuất ở UTC → parse trả về đúng thời điểm (local == local gốc)
    const ev = veventToEventInput(parsed[0]!);
    expect(ev.startDate).toBe('2026-03-12');
    expect(ev.startTime).toBe('14:30');
    expect(ev.allDay).toBe(false);
    expect(ev.calendarKind).toBe('solar');
  });

  it('ICS-05: parse file Google mẫu — VALUE=DATE + TZID + unfold dòng dài', () => {
    const ics = [
      'BEGIN:VCALENDAR',
      'PRODID:-//Google Inc//Google Calendar 70.9054//EN',
      'VERSION:2.0',
      'BEGIN:VEVENT',
      'DTSTART;VALUE=DATE:20260415',
      'DTEND;VALUE=DATE:20260416',
      'SUMMARY:Nghỉ lễ 30/4',
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      'TRIGGER:-PT10M',
      'END:VALARM',
      'END:VEVENT',
      'BEGIN:VEVENT',
      'DTSTART;TZID=Asia/Bangkok:20260520T090000',
      'DTEND;TZID=Asia/Bangkok:20260520T103000',
      'SUMMARY:Họp dài \\, có dấu',
      'END:VEVENT',
      'END:VCALENDAR',
    ].join('\r\n');
    const parsed = parseIcsEvents(ics);
    expect(parsed).toHaveLength(2);
    expect(parsed[0]?.allDay).toBe(true);
    expect(parsed[0]?.startDate).toBe('2026-04-15');
    expect(parsed[1]?.allDay).toBe(false);
    expect(parsed[1]?.summary).toBe('Họp dài , có dấu');
  });

  it('ICS-06: file rác → rỗng, không throw', () => {
    expect(parseIcsEvents('not an ics file')).toHaveLength(0);
    expect(parseIcsEvents('BEGIN:VCALENDAR\r\nEND:VCALENDAR')).toHaveLength(0);
  });
});
