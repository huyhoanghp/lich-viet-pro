import { beforeEach, describe, expect, it } from 'vitest';
import { db } from '../../db/db';
import {
  createEvent,
  createEventsBulk,
  deleteEvent,
  duplicateEvent,
  findConflicts,
  getEventsBetween,
  splitOccurrenceFromSeries,
  updateEvent,
  type EventInput,
} from './eventService';

/**
 * EVT-SVC-01..08: CRUD sự kiện + expansion + exceptions (§10.2, §10.3, §9.5–9.6).
 */
function input(partial: Partial<EventInput>): EventInput {
  return {
    title: 'Test event',
    startDate: '2026-03-10',
    startTime: '09:00',
    endDate: '2026-03-10',
    endTime: '10:00',
    allDay: false,
    calendarKind: 'solar',
    reminders: [15],
    color: null,
    categoryId: null,
    location: null,
    notes: null,
    ...partial,
  };
}

describe('Event Service', () => {
  beforeEach(async () => {
    await db.delete();
    await db.open();
  });

  it('EVT-SVC-01: tạo sự kiện đơn + truy vấn theo ngày', async () => {
    await createEvent(input({ title: 'Họp nhóm' }));
    const on10 = await getEventsBetween(new Date(2026, 2, 10), new Date(2026, 2, 10));
    expect(on10).toHaveLength(1);
    expect(on10[0]?.title).toBe('Họp nhóm');
    expect(on10[0]?.kind).toBe('oneoff');
    expect(on10[0]?.seriesId).toBeNull();
    const on11 = await getEventsBetween(new Date(2026, 2, 11), new Date(2026, 2, 11));
    expect(on11).toHaveLength(0);
  });

  it('EVT-SVC-02: tạo chuỗi lặp hằng tuần + bung occurrence ảo', async () => {
    await createEvent(
      input({
        title: 'Họp tuần',
        startDate: '2026-03-02', // Thứ Hai
        startTime: '08:00',
        endTime: '09:00',
        solarRepeat: { freq: 'weekly', interval: 1, byDay: [1], until: null, count: 10 },
      }),
    );
    const week = await getEventsBetween(new Date(2026, 2, 2), new Date(2026, 2, 8));
    expect(week).toHaveLength(1); // chỉ Thứ Hai 02/03
    expect(week[0]?.start).toBe('2026-03-02T08:00');
    const twoWeeks = await getEventsBetween(new Date(2026, 2, 2), new Date(2026, 2, 15));
    expect(twoWeeks.map((e) => e.date)).toEqual(['2026-03-02', '2026-03-09']);
    expect(twoWeeks.every((e) => e.kind === 'occurrence')).toBe(true);
  });

  it('EVT-SVC-03: chuỗi âm lịch hằng năm (rằm 7 âm) tự quy đổi ngày dương', async () => {
    await createEvent(
      input({
        title: 'Lễ Vu Lan',
        calendarKind: 'lunar',
        lunarDay: 15,
        lunarMonth: 7,
        lunarRepeat: {
          lunarDay: 15,
          lunarMonth: 7,
          isLeapMonth: false,
          leapMonthPolicy: 'regular_only',
          day30Policy: 'last_day',
          repeat: 'yearly',
        },
      }),
    );
    const year = await getEventsBetween(new Date(2026, 0, 1), new Date(2026, 11, 31));
    expect(year).toHaveLength(1);
    expect(year[0]?.date).toBe('2026-08-27');
    expect(year[0]?.isLunar).toBe(true);
  });

  it('EVT-SVC-04: sửa MỘT lần → exception modified + bản thay thế, chuỗi không đổi', async () => {
    await createEvent(
      input({
        title: 'Gym',
        startDate: '2026-03-02',
        startTime: '06:00',
        endTime: '07:00',
        solarRepeat: { freq: 'daily', interval: 1, until: null, count: 20 },
      }),
    );
    const before = await getEventsBetween(new Date(2026, 2, 2), new Date(2026, 2, 10));
    const anchor = before[0] as NonNullable<(typeof before)[number]>;

    // Sửa occurrence ngày 05/03 thành tiêu đề khác + giờ khác
    const exceptions = await db.eventExceptions.toArray();
    expect(exceptions).toHaveLength(0);

    // Tìm eventId anchor qua series
    const series = await db.eventSeries.toArray();
    expect(series).toHaveLength(1);
    const anchorEvent = await db.events.where('seriesId').equals(series[0]?.id as string).first();
    expect(anchorEvent).toBeTruthy();

    await updateEvent(
      anchorEvent?.id as string,
      { title: 'Gym (PT)', startTime: '18:00', endTime: '19:00' },
      { mode: 'single', occurrenceDate: '2026-03-05' },
    );

    const after = await getEventsBetween(new Date(2026, 2, 2), new Date(2026, 2, 10));
    const dates = after.map((e) => `${e.date} ${e.title} ${e.start.slice(11, 16)}`);
    expect(dates).toContain('2026-03-05 Gym (PT) 18:00');
    // Occurrence gốc 05/03 đã bị thay (không còn bản 06:00 của chuỗi)
    const originals = after.filter((e) => e.date === '2026-03-05' && e.title === 'Gym');
    expect(originals).toHaveLength(0);
    // Chuỗi vẫn còn các ngày khác
    expect(after.some((e) => e.date === '2026-03-06' && e.title === 'Gym')).toBe(true);
    expect(after.some((e) => e.date === '2026-03-02' && e.title === 'Gym')).toBe(true);
    void anchor;
  });

  it('EVT-SVC-05: hủy MỘT lần → exception cancelled, occurrence biến mất', async () => {
    await createEvent(
      input({
        title: 'Daily',
        startDate: '2026-03-02',
        solarRepeat: { freq: 'daily', interval: 1, until: null, count: 20 },
      }),
    );
    const series = await db.eventSeries.toArray();
    const anchorEvent = await db.events.where('seriesId').equals(series[0]?.id as string).first();
    await deleteEvent(anchorEvent?.id as string, { mode: 'single', occurrenceDate: '2026-03-04' });
    const week = await getEventsBetween(new Date(2026, 2, 2), new Date(2026, 2, 8));
    expect(week.map((e) => e.date)).toEqual(['2026-03-02', '2026-03-03', '2026-03-05', '2026-03-06', '2026-03-07', '2026-03-08']);
  });

  it('EVT-SVC-06: xóa toàn bộ chuỗi → series inactive + events deleted', async () => {
    await createEvent(
      input({
        title: 'Daily',
        startDate: '2026-03-02',
        solarRepeat: { freq: 'daily', interval: 1, until: null, count: 20 },
      }),
    );
    const series = await db.eventSeries.toArray();
    const anchorEvent = await db.events.where('seriesId').equals(series[0]?.id as string).first();
    await deleteEvent(anchorEvent?.id as string, { mode: 'series' });
    expect((await db.eventSeries.get(series[0]?.id as string))?.active).toBe(false);
    const month = await getEventsBetween(new Date(2026, 2, 1), new Date(2026, 2, 31));
    expect(month).toHaveLength(0);
  });

  it('EVT-SVC-07: sửa toàn bộ chuỗi → title mới áp cho mọi occurrence', async () => {
    await createEvent(
      input({
        title: 'Daily',
        startDate: '2026-03-02',
        solarRepeat: { freq: 'daily', interval: 1, until: null, count: 20 },
      }),
    );
    const series = await db.eventSeries.toArray();
    const anchorEvent = await db.events.where('seriesId').equals(series[0]?.id as string).first();
    await updateEvent(anchorEvent?.id as string, { title: 'Daily renamed' }, { mode: 'series' });
    const week = await getEventsBetween(new Date(2026, 2, 2), new Date(2026, 2, 8));
    expect(week).toHaveLength(7);
    expect(week.every((e) => e.title === 'Daily renamed')).toBe(true);
  });

  it('EVT-SVC-08: vật hóa reminder jobs — put lại không tạo trùng (deterministic id)', async () => {
    await createEvent(
      input({
        title: 'Nhắc test',
        startDate: '2026-03-10',
        startTime: '09:00',
        endTime: '10:00',
        reminders: [15, 60],
      }),
    );
    const jobs1 = await db.reminderJobs.toArray();
    const ids1 = new Set(jobs1.map((j) => j.id));
    expect(jobs1).toHaveLength(2);
    // Gọi lại materializeAllReminderJobs → không tăng số lượng
    const { materializeAllReminderJobs } = await import('./eventService');
    await materializeAllReminderJobs();
    const jobs2 = await db.reminderJobs.toArray();
    const ids2 = new Set(jobs2.map((j) => j.id));
    expect(jobs2).toHaveLength(2);
    expect(ids2.size).toBe(ids1.size);
    for (const id of ids1) expect(ids2.has(id)).toBe(true);
    // fireAt đúng = start − offset
    const job15 = jobs2.find((j) => j.ruleId.endsWith(':15'));
    expect(new Date(job15?.fireAt as string).toISOString().slice(0, 16)).toBe(new Date('2026-03-10T08:45:00').toISOString().slice(0, 16));
  });

  it('EVT-SVC-11: materialize lại GIỮ state fired — reminder không bắn lại mỗi lần mở app', async () => {
    await createEvent(
      input({
        title: 'Nhắc quá hạn',
        startDate: '2026-03-10',
        startTime: '09:00',
        endTime: '10:00',
        reminders: [15],
      }),
    );
    const job = (await db.reminderJobs.toArray()).find((j) => j.ruleId.endsWith(':15'));
    expect(job).toBeTruthy();
    // ND đã nhận nhắc: job fired
    await db.reminderJobs.update(job!.id, { state: 'fired', firedAt: '2026-03-10T08:45:00.000Z' });
    // Mở app lại → materializeAllReminderJobs chạy lại
    const { materializeAllReminderJobs } = await import('./eventService');
    await materializeAllReminderJobs();
    const after = await db.reminderJobs.get(job!.id);
    expect(after?.state).toBe('fired');
    expect(after?.firedAt).toBe('2026-03-10T08:45:00.000Z');
    // Job snoozed cũng giữ nguyên mốc snooze
    await db.reminderJobs.update(job!.id, { state: 'pending', snoozedUntil: '2026-03-10T09:30:00.000Z' });
    await materializeAllReminderJobs();
    const after2 = await db.reminderJobs.get(job!.id);
    expect(after2?.snoozedUntil).toBe('2026-03-10T09:30:00.000Z');
  });

  it('EVT-SVC-12: materialize giữ fireAt của job SNOOZED — nhắc hoãn không bắn lại tức thì', async () => {
    await createEvent(
      input({
        title: 'Nhắc snooze',
        startDate: '2026-03-10',
        startTime: '09:00',
        endTime: '10:00',
        reminders: [15],
      }),
    );
    const job = (await db.reminderJobs.toArray()).find((j) => j.ruleId.endsWith(':15'));
    expect(job).toBeTruthy();
    // ND snooze +20 phút: fireAt đẩy tới, state pending
    const snoozedFireAt = new Date('2026-03-10T09:05:00.000Z').toISOString();
    await db.reminderJobs.update(job!.id, { state: 'pending', fireAt: snoozedFireAt, snoozedUntil: snoozedFireAt });
    // Mở app lại / visibilitychange → materialize chạy lại
    const { materializeAllReminderJobs } = await import('./eventService');
    await materializeAllReminderJobs();
    const after = await db.reminderJobs.get(job!.id);
    expect(after?.fireAt).toBe(snoozedFireAt); // KHÔNG bị kéo về 08:45 (sẽ bắn ngay)
    expect(after?.state).toBe('pending');
    expect(after?.snoozedUntil).toBe(snoozedFireAt);
  });

  it('EVT-SVC-10: sự kiện âm một lần (15/1 âm) quy đổi đúng sang dương 03/03/2026', async () => {
    await createEvent(
      input({
        title: 'Rằm Giêng',
        calendarKind: 'lunar',
        lunarDay: 15,
        lunarMonth: 1,
        lunarLeap: false,
      }),
    );
    const events = await db.events.toArray();
    expect(events).toHaveLength(1);
    expect(events[0]?.start.slice(0, 10)).toBe('2026-03-03');
    const onMar3 = await getEventsBetween(new Date(2026, 2, 3), new Date(2026, 2, 3));
    expect(onMar3).toHaveLength(1);
  });

  it('EVT-SVC-09: sửa giờ sự kiện → job được tính lại theo giờ mới', async () => {
    const eventId = await createEvent(input({ title: 'X', startTime: '09:00', endTime: '10:00', reminders: [15] }));
    await updateEvent(eventId, { startTime: '14:00', endTime: '15:00' }, { mode: 'series' });
    const jobs = await db.reminderJobs.where('eventId').equals(eventId).toArray();
    expect(jobs).toHaveLength(1);
    expect(new Date(jobs[0]?.fireAt as string).getHours()).toBe(13); // 14:00 − 15 phút
  });

  it('EVT-SVC-14 (8.6): nhân bản sự kiện — giữ giờ, đổi ngày, hết gắn chuỗi', async () => {
    const id = await createEvent(input({ title: 'Họp' }));
    const copyId = await duplicateEvent(id, ' (bản sao)', '2026-03-12');
    expect(copyId).not.toBeNull();
    const copy = await db.events.get(copyId as string);
    expect(copy?.title).toBe('Họp (bản sao)');
    expect(copy?.start.slice(0, 10)).toBe('2026-03-12');
    expect(copy?.start.slice(11, 16)).toBe('09:00');
    expect(copy?.seriesId).toBeNull();
    expect(copy?.reminders).toEqual([15]);
    expect(copy?.deleted).toBe(false);
  });

  it('EVT-SVC-15 (8.7): phát hiện trùng giờ — trùng/cách ngày, loại sự kiện đã xóa', async () => {
    const id = await createEvent(input({ title: 'A' }));
    const c1 = await findConflicts('2026-03-10', '2026-03-10', false);
    expect(c1.some((c) => c.title === 'A')).toBe(true);
    const c2 = await findConflicts('2026-03-11', '2026-03-11', false);
    expect(c2).toHaveLength(0);
    // loại chính nó khi sửa
    const c3 = await findConflicts('2026-03-10', '2026-03-10', false, id);
    expect(c3).toHaveLength(0);
    // sự kiện đã xóa mềm không tính trùng
    await deleteEvent(id, { mode: 'series' });
    const c4 = await findConflicts('2026-03-10', '2026-03-10', false);
    expect(c4).toHaveLength(0);
  });

  it('EVT-SVC-16 (8.2): tách 1 lần khỏi chuỗi — lần đó standalone, các lần khác giữ nguyên', async () => {
    await createEvent(
      input({
        title: 'Họp tuần',
        startDate: '2026-03-02', // Thứ Hai
        endDate: '2026-03-02', // LOG #067: helper mặc định endDate 10/03 — chuỗi 1 giờ phải cùng ngày
        startTime: '08:00',
        endTime: '09:00',
        reminders: [15],
        solarRepeat: { freq: 'weekly', interval: 1, byDay: [1], until: null, count: 4 },
      }),
    );
    const anchor = (await db.events.toArray()).find((e) => e.seriesId !== null);
    expect(anchor).toBeTruthy();
    const newId = await splitOccurrenceFromSeries(anchor!.id, '2026-03-09');
    expect(newId).not.toBeNull();
    // Sự kiện mới: standalone, đúng ngày + giờ + reminders, không lặp
    const split = await db.events.get(newId as string);
    expect(split?.seriesId).toBeNull();
    expect(split?.start).toBe('2026-03-09T08:00');
    expect(split?.end).toBe('2026-03-09T09:00');
    expect(split?.recurrenceRule).toBeNull();
    expect(split?.reminders).toEqual([15]);
    expect(split?.deleted).toBe(false);
    // Exception modified ghi đúng series + ngày
    const exs = await db.eventExceptions.where('seriesId').equals(anchor!.seriesId as string).toArray();
    expect(exs).toHaveLength(1);
    expect(exs[0]?.type).toBe('modified');
    expect(exs[0]?.occurrenceDate).toBe('2026-03-09');
    expect(exs[0]?.modifiedEventId).toBe(newId);
    // Truy vấn tuần chứa cả 2 tuần: tuần 2 có sự kiện standalone (không còn occurrence ảo)
    const week2 = await getEventsBetween(new Date(2026, 2, 9), new Date(2026, 2, 9));
    expect(week2).toHaveLength(1);
    expect(week2[0]?.kind).toBe('oneoff');
    expect(week2[0]?.eventId).toBe(newId);
    // Tuần 3 vẫn occurrence ảo bình thường
    const week3 = await getEventsBetween(new Date(2026, 2, 16), new Date(2026, 2, 16));
    expect(week3).toHaveLength(1);
    expect(week3[0]?.kind).toBe('occurrence');
    // Split sự kiện đơn (không thuộc chuỗi) → null
    const standalone = await splitOccurrenceFromSeries(newId as string, '2026-03-09');
    expect(standalone).toBeNull();
  });

  it('EVT-SVC-17 (8.3): createEventsBulk — hàng loạt sự kiện đơn + hàng đợi sync đầy đủ', async () => {
    const n = await createEventsBulk([
      input({ title: 'ICS A', startDate: '2026-06-01', startTime: '08:00', endDate: '2026-06-01', endTime: '09:00' }),
      input({ title: 'ICS B', startDate: '2026-06-02', startTime: '10:00', endDate: '2026-06-02', endTime: '11:00', allDay: false }),
      input({ title: 'ICS C', startDate: '2026-06-03', startTime: '09:00', endDate: '2026-06-03', endTime: '09:00', allDay: true }),
    ]);
    expect(n).toBe(3);
    const all = await db.events.toArray();
    const icsRows = all.filter((e) => e.title.startsWith('ICS '));
    expect(icsRows).toHaveLength(3);
    expect(icsRows.every((e) => e.seriesId === null && e.dirty && e.syncStatus === 'pending')).toBe(true);
    const queue = await db.syncQueue.toArray();
    expect(queue.filter((q) => q.op === 'create' && icsRows.some((e) => e.id === q.entityId))).toHaveLength(3);
    const june1 = await getEventsBetween(new Date(2026, 5, 1), new Date(2026, 5, 1));
    expect(june1).toHaveLength(1);
    expect(june1[0]?.start).toBe('2026-06-01T08:00');
  });
});
