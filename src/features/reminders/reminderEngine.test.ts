import { beforeEach, describe, expect, it } from 'vitest';
import { db } from '../../db/db';
import type { CalendarEvent } from '../../db/types';
import { fireDueJobs, snoozeReminder, startReminderScheduler } from './reminderEngine';
import { onReminderToast, type ReminderToast } from './reminderBus';
import { materializeReminderJobs } from '../events/eventService';

/**
 * REM-01..05: Reminder Engine (§XI.3) — hàng đợi, chống trùng, snooze,
 * phục hồi quá hạn khi mở lại app, hết hạn quá 7 ngày.
 * Dùng thời gian thật: fireAt tính từ Date.now() để tránh fake timers đơ Dexie.
 */
const MIN = 60000;

function fakeEvent(overrides: Partial<CalendarEvent>): CalendarEvent {
  return {
    id: 'ev1',
    calendarId: 'local',
    seriesId: null,
    title: 'Sự kiện test',
    start: '2026-03-10T09:00',
    end: '2026-03-10T10:00',
    allDay: false,
    timezone: 'Asia/Ho_Chi_Minh',
    recurrenceRule: null,
    lunarRuleId: null,
    categoryId: null,
    color: null,
    location: null,
    notes: null,
    reminders: [15],
    source: 'local',
    syncStatus: 'pending',
    dirty: true,
    deleted: false,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    ...overrides,
  };
}

function isoLocal(d: Date): string {
  const p = (n: number): string => `${n}`.padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}

describe('Reminder Engine', () => {
  beforeEach(async () => {
    await db.delete();
    await db.open();
  });

  it('REM-01: job đến hạn → fired, NotificationHistory, toast đúng 1 lần; job chưa đến hạn thì không bắn', async () => {
    const now = Date.now();
    // Job ĐẾN HẠN: start = now + 5 phút, nhắc trước 15 phút → fireAt = now − 10 phút
    const evDue = fakeEvent({ id: 'ev-due', start: isoLocal(new Date(now + 5 * MIN)), end: isoLocal(new Date(now + 65 * MIN)) });
    await db.events.put(evDue);
    await materializeReminderJobs(evDue);
    // Job CHƯA đến hạn: start = now + 30 phút, nhắc tại giờ (offset 0)
    const evFuture = fakeEvent({ id: 'ev-future', start: isoLocal(new Date(now + 30 * MIN)), end: isoLocal(new Date(now + 90 * MIN)), reminders: [0] });
    await db.events.put(evFuture);
    await materializeReminderJobs(evFuture);

    const toasts: ReminderToast[] = [];
    const off = onReminderToast((t) => toasts.push(t));

    let fired = await fireDueJobs();
    expect(fired).toBe(1);
    expect(toasts).toHaveLength(1);
    expect(toasts[0]?.title).toBe('Sự kiện test');
    expect(toasts[0]?.overdue).toBe(true); // fireAt trước now 10 phút

    // Chống trùng: fire lại → 0
    fired = await fireDueJobs();
    expect(fired).toBe(0);
    expect(toasts).toHaveLength(1);

    const job = await db.reminderJobs.get(toasts[0]?.jobId as string);
    expect(job?.state).toBe('fired');
    expect(job?.firedAt).toBeTruthy();
    const history = await db.notificationHistory.toArray();
    expect(history).toHaveLength(1);
    expect(history[0]?.channel).toBe('in_app');
    off();
  });

  it('REM-02: snooze 10 phút → pending lại với fireAt mới, bắn khi tới hạn', async () => {
    const now = Date.now();
    const ev = fakeEvent({ id: 'ev-snooze', start: isoLocal(new Date(now + 5 * MIN)), end: isoLocal(new Date(now + 65 * MIN)) });
    await db.events.put(ev);
    await materializeReminderJobs(ev);
    await fireDueJobs();

    const job = (await db.reminderJobs.toArray()).find((j) => j.state === 'fired');
    expect(job).toBeTruthy();
    await snoozeReminder(job?.id as string, 10);

    const snoozed = await db.reminderJobs.get(job?.id as string);
    expect(snoozed?.state).toBe('pending');
    const fireAt = new Date(snoozed?.fireAt as string).getTime();
    expect(Math.abs(fireAt - (Date.now() + 10 * MIN))).toBeLessThan(2000);

    // Lùi fireAt về quá khứ → tick bắn lại 1 lần
    await db.reminderJobs.update(job?.id as string, { fireAt: new Date(Date.now() - MIN).toISOString() });
    expect(await fireDueJobs()).toBe(1);
    expect(await fireDueJobs()).toBe(0);
  });

  it('REM-03: quá hạn > 7 ngày → dismissed, không toast', async () => {
    const now = Date.now();
    const ev = fakeEvent({ id: 'ev-old', start: isoLocal(new Date(now - 8 * 24 * 60 * MIN)), end: isoLocal(new Date(now - 8 * 24 * 60 * MIN + 60 * MIN)) });
    await db.events.put(ev);
    await materializeReminderJobs(ev);

    const toasts: ReminderToast[] = [];
    const off = onReminderToast((t) => toasts.push(t));
    const fired = await fireDueJobs();
    expect(fired).toBe(0);
    expect(toasts).toHaveLength(0);
    const job = (await db.reminderJobs.toArray())[0];
    expect(job?.state).toBe('dismissed');
    off();
  });

  it('REM-04: sự kiện đã xóa → job bị dismissed khi quét', async () => {
    const now = Date.now();
    const ev = fakeEvent({ id: 'ev-del', start: isoLocal(new Date(now + 5 * MIN)), end: isoLocal(new Date(now + 65 * MIN)) });
    await db.events.put(ev);
    await materializeReminderJobs(ev);
    // Xóa mềm sự kiện sau khi job đã tồn tại
    await db.events.update(ev.id, { deleted: true });
    const toasts: ReminderToast[] = [];
    const off = onReminderToast((t) => toasts.push(t));
    expect(await fireDueJobs()).toBe(0);
    expect((await db.reminderJobs.toArray())[0]?.state).toBe('dismissed');
    off();
  });

  it('REM-05: startReminderScheduler chạy được và trả về hàm dừng', async () => {
    const stop = await startReminderScheduler();
    expect(typeof stop).toBe('function');
    stop();
  });
});
