import { describe, expect, it } from 'vitest';
import { parseCsvDate, parseCsvEvents, parseCsvTime } from './csvImport';

describe('CSV-8.11 nhập CSV', () => {
  it('CSV-01: parseCsvDate — DD/MM/YYYY, YYYY-MM-DD, MM/DD/YYYY (US)', () => {
    expect(parseCsvDate('31/12/2026')).toBe('2026-12-31');
    expect(parseCsvDate('2026-12-31')).toBe('2026-12-31');
    expect(parseCsvDate('12/31/2026')).toBe('2026-12-31'); // b>12 → MM/DD
    expect(parseCsvDate('05/06/2026')).toBe('2026-06-05'); // mơ hồ → ưu tiên DD/MM (Việt)
    expect(parseCsvDate('')).toBeNull();
    expect(parseCsvDate('abc')).toBeNull();
  });

  it('CSV-02: parseCsvTime — 24h, 12h AM/PM, 9h30', () => {
    expect(parseCsvTime('14:30')).toBe('14:30');
    expect(parseCsvTime('9:00 AM')).toBe('09:00');
    expect(parseCsvTime('2:30 PM')).toBe('14:30');
    expect(parseCsvTime('12:00 pm')).toBe('12:00');
    expect(parseCsvTime('12:15 am')).toBe('00:15');
    expect(parseCsvTime('9h30')).toBe('09:30');
    expect(parseCsvTime('')).toBeNull();
  });

  it('CSV-03: mẫu Google Calendar (Subject, Start Date, ...) + quote có dấu phẩy', () => {
    const csv = [
      'Subject,Start Date,Start Time,End Date,End Time,All Day Event,Description,Location',
      '"Họp, giao ban",2026-07-01,9:00 AM,2026-07-01,10:00 AM,False,"Ghi chú, dài",Phòng A',
      'Khám răng,01/07/2026,2:30 PM,01/07/2026,3:00 PM,False,',
      'Nghỉ lễ,15/07/2026,,15/07/2026,,True,,',
    ].join('\n');
    const res = parseCsvEvents(csv);
    expect(res.headerOk).toBe(true);
    expect(res.errors).toHaveLength(0);
    expect(res.events).toHaveLength(3);
    expect(res.events[0]).toMatchObject({
      title: 'Họp, giao ban',
      startDate: '2026-07-01',
      startTime: '09:00',
      endTime: '10:00',
      allDay: false,
      notes: 'Ghi chú, dài',
      location: 'Phòng A',
    });
    expect(res.events[1]).toMatchObject({ title: 'Khám răng', startDate: '2026-07-01', startTime: '14:30' });
    expect(res.events[2]).toMatchObject({ title: 'Nghỉ lễ', startDate: '2026-07-15', allDay: true });
  });

  it('CSV-04: mẫu tiếng Việt với delimiter ";"', () => {
    const csv = [
      'tiêu đề;ngày bắt đầu;giờ bắt đầu;ngày kết thúc;giờ kết thúc;cả ngày;địa điểm;ghi chú',
      'Họp gia đình;20/08/2026;18h00;20/08/2026;20h00;không;Nhà bà;',
    ].join('\n');
    const res = parseCsvEvents(csv);
    expect(res.events).toHaveLength(1);
    expect(res.events[0]).toMatchObject({
      title: 'Họp gia đình',
      startDate: '2026-08-20',
      startTime: '18:00',
      endTime: '20:00',
      allDay: false,
      location: 'Nhà bà',
    });
  });

  it('CSV-05: thiếu giờ → allDay 09:00; có giờ nhưng thiếu end → +1h', () => {
    const csv1 = 'Subject,Start Date\nKiểm tra,2026-09-01';
    const r1 = parseCsvEvents(csv1);
    expect(r1.events[0]).toMatchObject({
      title: 'Kiểm tra',
      startDate: '2026-09-01',
      startTime: '09:00',
      endDate: '2026-09-01',
      endTime: '09:00',
      allDay: true,
    });
    const csv2 = 'Subject,Start Date,Start Time\nKiểm tra giờ,2026-09-01,08:00';
    const r2 = parseCsvEvents(csv2);
    expect(r2.events[0]).toMatchObject({
      title: 'Kiểm tra giờ',
      startTime: '08:00',
      endTime: '09:00',
      allDay: false,
    });
  });

  it('CSV-06: dòng thiếu dữ liệu → errors, dòng trống bỏ qua', () => {
    const csv = [
      'Subject,Start Date',
      'OK event,2026-09-01',
      '',
      ',2026-09-02',
    ].join('\n');
    const res = parseCsvEvents(csv);
    expect(res.events).toHaveLength(1);
    expect(res.errors).toHaveLength(1);
    expect(res.errors[0]).toContain('Dòng 4');
  });

  it('CSV-07: file rác → headerOk=false, rỗng', () => {
    const res = parseCsvEvents('not,a,csv\n1,2,3');
    expect(res.headerOk).toBe(false);
    expect(res.events).toHaveLength(0);
  });
});
