/**
 * Tests — LOG #054 Cụm D: khung rảnh (FS) + Data Doctor (DD) + Pomodoro (PO).
 */
import { describe, it, expect } from 'vitest';
import { findFreeSlots, mergeIntervals } from '../freeslot/freeSlot';
import { scanDoctor } from '../doctor/dataDoctor';
import { initialPomo, pomoTick, pomoToggle, pomoReset, pomoDisplay } from '../focus/pomodoro';
import type { CalendarEvent, EventException } from '../../db/types';

function ev(partial: Partial<CalendarEvent>): CalendarEvent {
  return {
    id: 'e1',
    title: 'Sự kiện',
    allDay: false,
    calendarKind: 'solar',
    start: '2026-12-14T09:00',
    end: '2026-12-14T10:00',
    reminders: [],
    color: null,
    categoryId: null,
    location: null,
    notes: null,
    seriesId: null,
    rrule: null,
    source: 'local',
    syncStatus: 'none',
    dirty: false,
    deleted: false,
    createdAt: '2026-12-01T00:00:00Z',
    updatedAt: '2026-12-01T00:00:00Z',
    ...partial,
  } as CalendarEvent;
}

describe('FS — findFreeSlots (10#6-D, LOG #054)', () => {
  it('FS-01: mergeIntervals gộp chồng/giếp + sort', () => {
    expect(mergeIntervals([
      { start: 600, end: 660 },
      { start: 630, end: 700 },
      { start: 480, end: 540 },
      { start: 540, end: 545 },
    ])).toEqual([
      { start: 480, end: 545 },
      { start: 600, end: 700 },
    ]);
  });

  it('FS-02: ngày trống → 1 khung trọn cửa sổ', () => {
    expect(findFreeSlots([], 480, 1020, 60)).toEqual([{ start: 480, end: 1020, length: 540 }]);
  });

  it('FS-03: bận giữa giờ → 2 khung trước/sau', () => {
    const slots = findFreeSlots([{ start: 600, end: 660 }], 480, 1020, 60);
    expect(slots).toEqual([
      { start: 480, end: 600, length: 120 },
      { start: 660, end: 1020, length: 360 },
    ]);
  });

  it('FS-04: bận cắt mép cửa sổ — chỉ phần trong cửa sổ được tính', () => {
    const slots = findFreeSlots([{ start: 300, end: 500 }], 480, 1020, 60);
    expect(slots).toEqual([{ start: 500, end: 1020, length: 520 }]);
  });

  it('FS-05: khung < thời lượng bị loại; max 12 khung', () => {
    expect(findFreeSlots([{ start: 480, end: 960 }], 480, 1020, 60).length).toBe(1);
    const busy = Array.from({ length: 20 }, (_, i) => ({ start: 480 + i * 26, end: 480 + i * 26 + 20 }));
    expect(findFreeSlots(busy, 480, 1020, 5).length).toBeLessThanOrEqual(12);
  });
});

describe('DD — scanDoctor (10#6-D, LOG #054)', () => {
  it('DD-01: 2 bản trùng hệt → giữ bản cũ nhất, xóa bản sau', () => {
    const a = ev({ id: 'a', createdAt: '2026-12-01T00:00:00Z' });
    const b = ev({ id: 'b', createdAt: '2026-12-02T00:00:00Z', dirty: true });
    const r = scanDoctor([a, b], [], new Date(2026, 11, 14));
    expect(r.duplicates.length).toBe(1);
    expect(r.duplicates[0].keepId).toBe('a');
    expect(r.duplicates[0].removeIds).toEqual(['b']);
  });

  it('DD-02: khác end → KHÔNG tính trùng', () => {
    const a = ev({ id: 'a' });
    const b = ev({ id: 'b', end: '2026-12-14T11:00' });
    const r = scanDoctor([a, b], [], new Date(2026, 11, 14));
    expect(r.duplicates.length).toBe(0);
  });

  it('DD-03: bản đã xóa mềm không tính trùng', () => {
    const a = ev({ id: 'a' });
    const b = ev({ id: 'b', deleted: true });
    const r = scanDoctor([a, b], [], new Date(2026, 11, 14));
    expect(r.duplicates.length).toBe(0);
  });

  it('DD-04: exception trỏ series không tồn tại → mồ côi', () => {
    const ex: EventException = {
      id: 'x1',
      seriesId: 'gone',
      occurrenceDate: '2026-12-14',
      type: 'cancelled',
      modifiedEventId: null,
      createdAt: '2026-12-01T00:00:00Z',
      updatedAt: '2026-12-01T00:00:00Z',
    };
    const r = scanDoctor([ev({ id: 'live' })], [ex], new Date(2026, 11, 14));
    expect(r.orphanExceptionIds).toEqual(['x1']);
  });

  it('DD-05: dirty quá 7 ngày → kẹt; dirty mới → không', () => {
    const old = ev({ id: 'old', dirty: true, updatedAt: '2026-12-01T00:00:00Z' });
    const fresh = ev({ id: 'fresh', dirty: true, updatedAt: '2026-12-13T23:00:00Z' });
    const r = scanDoctor([old, fresh], [], new Date(2026, 11, 14, 12, 0));
    expect(r.stuckDirtyIds).toEqual(['old']);
  });
});

describe('PO — pomodoro (10#6-D, LOG #054)', () => {
  it('PO-01: initial 25/5 + pause', () => {
    const st = initialPomo(25, 5);
    expect(st).toEqual({ phase: 'work', remainingSec: 1500, completedWork: 0, running: false });
    const t1 = pomoTick(st, 25, 5);
    expect(t1.finished).toBeNull();
    expect(t1.state.remainingSec).toBe(1500);
    expect(pomoToggle(st).running).toBe(true);
  });

  it('PO-02: hết phiên work → break + completedWork +1', () => {
    let st = { ...initialPomo(25, 5), running: true, remainingSec: 1 };
    const r = pomoTick(st, 25, 5);
    expect(r.finished).toBe('work');
    expect(r.state.phase).toBe('break');
    expect(r.state.completedWork).toBe(1);
    expect(r.state.remainingSec).toBe(300);
    st = r.state;
    const r2 = pomoTick({ ...st, remainingSec: 1 }, 25, 5);
    expect(r2.finished).toBe('break');
    expect(r2.state.phase).toBe('work');
    expect(r2.state.completedWork).toBe(1);
  });

  it('PO-03: clamp thời lượng 1..120′', () => {
    const d = pomoReset(0, 999);
    expect(d.remainingSec).toBe(60);
  });

  it('PO-04: hiển thị mm:ss', () => {
    expect(pomoDisplay(1500)).toBe('25:00');
    expect(pomoDisplay(65)).toBe('01:05');
  });
});
