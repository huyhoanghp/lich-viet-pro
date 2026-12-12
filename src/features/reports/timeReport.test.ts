import { describe, expect, it } from 'vitest';
import { computeTimeReport } from './timeReport';
import type { EventCategory } from '../../db/types';
import type { EventDisplay } from '../events/eventService';

const cats: EventCategory[] = [
  { id: 'c-work', name: 'Công việc', color: '#2563EB', sortOrder: 0, system: true },
  { id: 'c-rest', name: 'Nghỉ ngơi', color: '#0D9488', sortOrder: 4, system: true },
];

const ev = (over: Partial<EventDisplay> & { title: string }): EventDisplay => ({
  id: over.title,
  eventId: null,
  seriesId: null,
  date: over.start.slice(0, 10),
  title: over.title,
  start: '2026-03-10T09:00',
  end: '2026-03-10T10:00',
  allDay: false,
  color: null,
  categoryId: null,
  location: null,
  notes: null,
  reminders: [],
  isLunar: false,
  kind: 'oneoff',
  ...over,
});

const from = new Date(2026, 2, 9); // 09/03
const to = new Date(2026, 2, 15, 23, 59, 59); // 15/23:59

describe('RPT-8.12 báo cáo thời gian', () => {
  it('RPT-01: tổng giờ theo nhóm — 2h Công việc + 1h Nghỉ ngơi → 67%/33%', () => {
    const report = computeTimeReport(
      [
        ev({ title: 'A', categoryId: 'c-work', start: '2026-03-10T09:00', end: '2026-03-10T10:30' }),
        ev({ title: 'B', categoryId: 'c-work', start: '2026-03-11T14:00', end: '2026-03-11T15:30' }),
        ev({ title: 'C', categoryId: 'c-rest', start: '2026-03-12T20:00', end: '2026-03-12T21:00' }),
      ],
      cats,
      from,
      to,
    );
    expect(report.totalMinutes).toBe(240);
    expect(report.buckets).toHaveLength(2);
    expect(report.buckets[0]).toMatchObject({ name: 'Công việc', minutes: 180, eventCount: 2, percent: 75 });
    expect(report.buckets[1]).toMatchObject({ name: 'Nghỉ ngơi', minutes: 60, percent: 25 });
  });

  it('RPT-02: không category → nhóm "Chưa phân loại"', () => {
    const report = computeTimeReport(
      [ev({ title: 'X', categoryId: null, start: '2026-03-10T09:00', end: '2026-03-10T11:00' })],
      cats,
      from,
      to,
    );
    expect(report.unclassified).toMatchObject({ name: 'Chưa phân loại', minutes: 120, percent: 100 });
  });

  it('RPT-03: allDay không tính giờ — đếm riêng', () => {
    const report = computeTimeReport(
      [ev({ title: 'Cả ngày', allDay: true, start: '2026-03-10', end: '2026-03-10' })],
      cats,
      from,
      to,
    );
    expect(report.totalMinutes).toBe(0);
    expect(report.allDayCount).toBe(1);
    expect(report.buckets).toHaveLength(0);
  });

  it('RPT-04: sự kiện ngoài khoảng bị bỏ; tràn biên chỉ tính phần giao', () => {
    const report = computeTimeReport(
      [
        ev({ title: 'Ngoài', categoryId: 'c-work', start: '2026-03-20T09:00', end: '2026-03-20T10:00' }),
        ev({ title: 'Tràn biên', categoryId: 'c-work', start: '2026-03-08T20:00', end: '2026-03-10T10:00' }),
      ],
      cats,
      from,
      to,
    );
    // giao [09/03 00:00, 10/03 10:00] = 34h = 2040 phút
    expect(report.totalMinutes).toBe(2040);
    expect(report.buckets[0]?.eventCount).toBe(1);
  });

  it('RPT-05: sort giảm dần theo phút + category đã xóa vẫn hiện "(đã xóa)"', () => {
    const report = computeTimeReport(
      [
        ev({ title: 'A', categoryId: 'c-gone', start: '2026-03-10T09:00', end: '2026-03-10T12:00' }),
        ev({ title: 'B', categoryId: 'c-work', start: '2026-03-10T13:00', end: '2026-03-10T14:00' }),
      ],
      cats,
      from,
      to,
    );
    expect(report.buckets[0]?.minutes).toBe(180);
    expect(report.buckets[0]?.name).toBe('(đã xóa)');
    expect(report.buckets[1]?.name).toBe('Công việc');
  });
});
