import { beforeEach, describe, expect, it } from 'vitest';
import { db } from './db';
import { runHousekeeping } from './housekeeping';

describe('HOUSE — dọn dữ liệu tích trữ (LOG #067)', () => {
  beforeEach(async () => {
    await db.delete();
    await db.open();
  });

  it('HOUSE-01: tombstone events — !dirty dọn ngay, dirty cũ 61 ngày dọn, dirty mới giữ', async () => {
    const old = new Date(Date.now() - 61 * 86400000).toISOString();
    await db.events.bulkPut([
      { id: 't1', calendarId: 'local', seriesId: null, title: 'A', start: '2026-01-01T09:00', end: '2026-01-01T10:00', allDay: false, timezone: 'Asia/Ho_Chi_Minh', recurrenceRule: null, lunarRuleId: null, categoryId: null, color: null, location: null, notes: null, reminders: [], source: 'local', syncStatus: 'local_only', dirty: false, deleted: true, createdAt: old, updatedAt: old },
      { id: 't2', calendarId: 'local', seriesId: null, title: 'B', start: '2026-01-01T09:00', end: '2026-01-01T10:00', allDay: false, timezone: 'Asia/Ho_Chi_Minh', recurrenceRule: null, lunarRuleId: null, categoryId: null, color: null, location: null, notes: null, reminders: [], source: 'local', syncStatus: 'local_only', dirty: true, deleted: true, createdAt: old, updatedAt: old },
      { id: 't3', calendarId: 'local', seriesId: null, title: 'C', start: '2026-01-01T09:00', end: '2026-01-01T10:00', allDay: false, timezone: 'Asia/Ho_Chi_Minh', recurrenceRule: null, lunarRuleId: null, categoryId: null, color: null, location: null, notes: null, reminders: [], source: 'local', syncStatus: 'local_only', dirty: true, deleted: true, createdAt: old, updatedAt: new Date().toISOString() },
      { id: 't4', calendarId: 'local', seriesId: null, title: 'D sống', start: '2026-01-01T09:00', end: '2026-01-01T10:00', allDay: false, timezone: 'Asia/Ho_Chi_Minh', recurrenceRule: null, lunarRuleId: null, categoryId: null, color: null, location: null, notes: null, reminders: [], source: 'local', syncStatus: 'local_only', dirty: false, deleted: false, createdAt: old, updatedAt: old },
    ]);
    const rep = await runHousekeeping();
    expect(rep.tombstones).toBe(2); // t1 (!dirty) + t2 (dirty nhưng >60d); t3 dirty mới giữ
    expect(await db.events.get('t3')).toBeTruthy();
    expect(await db.events.get('t4')).toBeTruthy();
    expect(await db.events.get('t1')).toBeUndefined();
  });

  it('HOUSE-02: reminderJobs fired cũ >60 ngày dọn; backupHistory giữ 3 bản', async () => {
    const old = new Date(Date.now() - 61 * 86400000).toISOString();
    await db.reminderJobs.bulkPut([
      { id: 'j1', eventId: 'e1', ruleId: null, offsetMin: 30, fireAt: old, state: 'fired', firedAt: old, snoozedUntil: null, createdAt: old },
      { id: 'j2', eventId: 'e1', ruleId: null, offsetMin: 30, fireAt: new Date(Date.now() + 3600000).toISOString(), state: 'pending', firedAt: null, snoozedUntil: null, createdAt: old },
    ]);
    for (let i = 0; i < 5; i++) {
      await db.backupHistory.put({ id: `b${i}`, reason: 'manual', payload: `{"v":${i}}`, createdAt: new Date(Date.now() - i * 86400000).toISOString() });
    }
    const rep = await runHousekeeping();
    expect(rep.reminderJobs).toBe(1); // j1 fired cũ; j2 pending giữ
    expect(await db.reminderJobs.get('j2')).toBeTruthy();
    expect(rep.backups).toBe(2);
    expect((await db.backupHistory.toArray()).map((b) => b.id).sort()).toEqual(['b0', 'b1', 'b2']);
  });
});
