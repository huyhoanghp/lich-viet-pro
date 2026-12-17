import { describe, expect, it } from 'vitest';
import {
  greetKeyOf,
  summarizeDay,
  nextEventOf,
  priorityTasks,
  dayProgressPct,
  type EventLike,
  type TaskLike,
} from './dashboardLogic';

const ev = (over: Partial<EventLike>): EventLike => ({
  id: 'e1',
  title: 'X',
  start: '2026-12-14T09:00',
  end: '2026-12-14T10:00',
  allDay: false,
  ...over,
});

describe('DCC — Dashboard Command Center (Phase C, LOG #056)', () => {
  it('DCC-01: chào theo buổi (sáng/chiều/tối)', () => {
    expect(greetKeyOf(7)).toBe('dashboard.greetMorning');
    expect(greetKeyOf(11)).toBe('dashboard.greetMorning');
    expect(greetKeyOf(12)).toBe('dashboard.greetAfternoon');
    expect(greetKeyOf(17)).toBe('dashboard.greetAfternoon');
    expect(greetKeyOf(18)).toBe('dashboard.greetEvening');
  });

  it('DCC-02: tổng quan — đếm sự kiện, việc, phút đã xếp (allDay loại)', () => {
    const events = [
      ev({}),
      ev({ id: 'e2', start: '2026-12-14T14:00', end: '2026-12-14T15:30' }),
      ev({ id: 'e3', allDay: true, start: '2026-12-14', end: '2026-12-14' }),
    ];
    const s = summarizeDay(events, 4, 480, 1020, 540);
    expect(s.eventCount).toBe(3);
    expect(s.taskCount).toBe(4);
    expect(s.scheduledMin).toBe(150);
  });

  it('DCC-03: khung trống trong giờ làm trừ khoảng bận (giao cắt merge đúng)', () => {
    // giờ làm 08:00–17:00 = 540′; bận 09:00–10:00 + 09:30–11:00 (merge 09:00–11:00) + 16:00–18:00 (cắt còn 16:00–17:00)
    const events = [
      ev({ id: 'a', start: '2026-12-14T09:00', end: '2026-12-14T10:00' }),
      ev({ id: 'b', start: '2026-12-14T09:30', end: '2026-12-14T11:00' }),
      ev({ id: 'c', start: '2026-12-14T16:00', end: '2026-12-14T18:00' }),
    ];
    const s = summarizeDay(events, 0, 480, 1020, 540);
    expect(s.freeMin).toBe(540 - 120 - 60);
  });

  it('DCC-04: Next Event — đang diễn ra trả minutesUntil -1, sắp tới chọn sớm nhất', () => {
    const events = [
      ev({ id: 'soon', start: '2026-12-14T10:00', end: '2026-12-14T11:00' }),
      ev({ id: 'later', start: '2026-12-14T15:00', end: '2026-12-14T16:00' }),
      ev({ id: 'running', start: '2026-12-14T08:30', end: '2026-12-14T09:30' }),
    ];
    expect(nextEventOf(events, 560)?.event.id).toBe('running'); // 09:20 đang diễn ra
    expect(nextEventOf(events, 560)?.minutesUntil).toBe(-1);
    expect(nextEventOf(events, 570)?.event.id).toBe('soon'); // 09:30 — running vừa kết thúc (end exclusive)
    expect(nextEventOf(events, 600)?.event.id).toBe('soon'); // 10:00 — vừa bắt đầu → đang diễn ra
    expect(nextEventOf(events, 600)?.minutesUntil).toBe(-1);
    expect(nextEventOf(events, 900)?.event.id).toBe('later'); // 15:00 — later vừa bắt đầu
    expect(nextEventOf(events, 900 + 60 + 1)).toBeNull(); // sau khi later kết thúc (16:01)
    expect(nextEventOf(events, 1200)).toBeNull(); // sau 20:00 — hết
  });

  it('DCC-05: Priority Tasks — high trước, cùng mức dueAt gần nhất trước, null cuối', () => {
    const tasks: TaskLike[] = [
      { id: '1', title: 'low', dueAt: '2026-12-20T09:00', priority: 'low' },
      { id: '2', title: 'med-late', dueAt: '2026-12-19T09:00', priority: 'medium' },
      { id: '3', title: 'high', dueAt: null, priority: 'high' },
      { id: '4', title: 'med-early', dueAt: '2026-12-15T09:00', priority: 'medium' },
      { id: '5', title: 'med-mid', dueAt: '2026-12-17T09:00', priority: 'medium' },
    ];
    const top = priorityTasks(tasks, 3);
    expect(top.map((t) => t.id)).toEqual(['3', '4', '5']);
  });

  it('DCC-06: tiến độ ngày 0–100% theo khung giờ làm', () => {
    expect(dayProgressPct(300, 480, 1020)).toBe(0); // trước giờ làm
    expect(dayProgressPct(750, 480, 1020)).toBe(50); // giữa 08:00–17:00
    expect(dayProgressPct(1400, 480, 1020)).toBe(100); // sau giờ làm
  });
});

// ===== v2.4.0 (LOG #065) — Dashboard Today-first redesign =====
import { alertsOf, mergeUpcoming, timelineStateOf, type DocAlertLike } from './dashboardLogic';

describe('DASH-A — v2.4.0 Today-first logic', () => {
  it('DASH-A01: timelineStateOf past/now/future + allDay = now', () => {
    expect(timelineStateOf(ev({ start: '2026-12-14T08:00', end: '2026-12-14T09:00' }), 600)).toBe('past');
    expect(timelineStateOf(ev({ start: '2026-12-14T09:00', end: '2026-12-14T11:00' }), 600)).toBe('now');
    expect(timelineStateOf(ev({ start: '2026-12-14T14:00', end: '2026-12-14T15:00' }), 600)).toBe('future');
    expect(timelineStateOf(ev({ allDay: true, start: '2026-12-14', end: '2026-12-14' }), 600)).toBe('now');
  });

  const docs: DocAlertLike[] = [
    { docId: 'd1', title: 'Căn cước', kind: 'expiry', severity: 3, leftDays: -10 },
    { docId: 'd2', title: 'Đăng kiểm', kind: 'maintenance', severity: 2, leftDays: 12 },
  ];

  it('DASH-A02: alertsOf — việc quá hạn severity 3 + chi tiết số ngày', () => {
    const items = alertsOf(
      [{ id: 't1', title: 'Nộp báo cáo', dueAt: '2026-12-12T17:00', priority: 'high' }],
      [],
      '2026-12-14',
    );
    expect(items).toHaveLength(1);
    expect(items[0].severity).toBe(3);
    expect(items[0].kind).toBe('task-overdue');
    expect(items[0].detail).toBe('overdue:2');
  });

  it('DASH-A03: alertsOf — task hạn hôm nay ưu tiên non-low = severity 2', () => {
    const items = alertsOf(
      [
        { id: 't1', title: 'Low hôm nay', dueAt: '2026-12-14T18:00', priority: 'low' },
        { id: 't2', title: 'Mid hôm nay', dueAt: '2026-12-14T18:00', priority: 'medium' },
      ],
      [],
      '2026-12-14',
    );
    expect(items.map((x) => x.id)).toEqual(['task-t2']);
    expect(items[0].severity).toBe(2);
  });

  it('DASH-A04: alertsOf — sắp severity giảm dần (doc hết hạn trước việc quá hạn cùng mức)', () => {
    const items = alertsOf(
      [{ id: 't1', title: 'Task overdue', dueAt: '2026-12-10T17:00', priority: 'high' }],
      docs,
      '2026-12-14',
    );
    expect(items[0].severity).toBe(3);
    expect(items.length).toBe(3);
    for (let i = 1; i < items.length; i++) {
      expect(items[i - 1].severity).toBeGreaterThanOrEqual(items[i].severity);
    }
  });

  it('DASH-A05: alertsOf — max cắt đúng, task không hạn không vào alerts', () => {
    const many = Array.from({ length: 9 }, (_, i) => ({ id: `t${i}`, title: `T${i}`, dueAt: `2026-12-1${i % 4}T17:00`, priority: 'high' as const }));
    const items = alertsOf(many, docs, '2026-12-14', 5);
    expect(items).toHaveLength(5);
    const none = alertsOf([{ id: 'tn', title: 'No due', dueAt: null, priority: 'high' }], [], '2026-12-14');
    expect(none).toHaveLength(0);
  });

  it('DASH-A06: mergeUpcoming — gộp lễ + kỷ niệm sort theo daysUntil', () => {
    const merged = mergeUpcoming(
      [
        { nameKey: 'countdown.giangSinh', date: new Date(2026, 11, 25), daysLeft: 8, isLunar: false },
        { nameKey: 'countdown.tetDL', date: new Date(2027, 0, 1), daysLeft: 15, isLunar: false },
      ],
      [{ milestone: { id: 'm1', title: 'Kỷ niệm cưới', icon: '💍' }, daysUntil: 3, nextDate: '2026-12-20' }],
      (k) => k,
      'vi-VN',
      6,
    );
    expect(merged.map((x) => x.daysUntil)).toEqual([3, 8, 15]);
    expect(merged[0].icon).toBe('💍');
    expect(merged[1].icon).toBe('🎉');
    expect(merged[1].route).toBe('/calendar?date=2026-12-25');
  });

  it('DASH-A07: mergeUpcoming — max 6 + lunar tag giữ nguyên', () => {
    const fests = Array.from({ length: 8 }, (_, i) => ({ nameKey: `k${i}`, date: new Date(2027, 0, i + 1), daysLeft: i + 1, isLunar: i % 2 === 0 }));
    const merged = mergeUpcoming(fests, [], (k) => k, 'vi-VN', 6);
    expect(merged).toHaveLength(6);
    expect(merged[0].lunarTag).toBe(true);
  });

  it('DASH-A08: alertsOf — chip detail doc variants', () => {
    const items = alertsOf(
      [],
      [
        { docId: 'd3', title: 'Hộ chiếu', kind: 'expiry', severity: 3, leftDays: 0 },
        { docId: 'd4', title: 'Bảo hiểm', kind: 'expiry', severity: 1, leftDays: 45 },
      ],
      '2026-12-14',
    );
    expect(items.find((x) => x.id === 'doc-d3-expiry')?.detail).toBe('docDue');
    expect(items.find((x) => x.id === 'doc-d4-expiry')?.detail).toBe('docSoon:45');
  });

  it('DASH-A09: sự kiện qua nửa đêm (23:00–00:00 ngày sau) → future lúc 22:05, không phải past (LOG #066)', () => {
    const ev = { id: 'e1', title: 'Xem bóng đá', start: '2026-12-17T23:00', end: '2026-12-18T00:00', allDay: false };
    expect(timelineStateOf(ev, 22 * 60 + 5)).toBe('future');
    expect(timelineStateOf(ev, 23 * 60 + 30)).toBe('now');
    expect(timelineStateOf({ ...ev, end: '2026-12-17T23:30' }, 23 * 60 + 45)).toBe('past');
  });

  it('DASH-A10: nextEventOf + summarizeDay xử lý cross-midnight đúng (LOG #066)', () => {
    const ev = { id: 'e1', title: 'Tiệc', start: '2026-12-17T23:00', end: '2026-12-18T00:00', allDay: false };
    const next = nextEventOf([ev], 22 * 60 + 5);
    expect(next?.event.title).toBe('Tiệc');
    expect(next?.minutesUntil).toBe(55);
    const sum = summarizeDay([ev], 0, 8 * 60, 22 * 60);
    expect(sum.scheduledMin).toBe(60);
  });

  it('DASH-A11: cross-midnight nhiều ngày (20:00 17/12 → 02:00 19/12) = 30h (LOG #066)', () => {
    const ev = { id: 'e1', title: 'Kỷ niệm', start: '2026-12-17T20:00', end: '2026-12-19T02:00', allDay: false };
    expect(summarizeDay([ev], 0, 8 * 60, 22 * 60).scheduledMin).toBe(30 * 60);
    expect(timelineStateOf(ev, 21 * 60)).toBe('now');
  });
});
