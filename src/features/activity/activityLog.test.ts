import { beforeEach, describe, expect, it } from 'vitest';
import { db } from '../../db/db';
import { createEvent, deleteEvent, duplicateEvent, splitOccurrenceFromSeries, getEventsBetween } from '../events/eventService';
import { listRecentActivity, logActivity, performUndo, deleteActivityEntry, clearActivityLog } from './activityLog';

async function simpleEvent(title: string, date = '2026-03-10'): Promise<string> {
  return createEvent({
    title,
    startDate: date,
    startTime: '09:00',
    endDate: date,
    endTime: '10:00',
    allDay: false,
    calendarKind: 'solar',
    reminders: [],
    color: null,
    categoryId: null,
    location: null,
    notes: null,
  });
}

describe('ACT-8.10 lịch sử + hoàn tác', () => {
  beforeEach(async () => {
    await db.delete();
    await db.open();
  });

  it('ACT-01: xóa sự kiện → hoàn tác khôi phục (hiện lại đúng ngày/giờ)', async () => {
    const id = await simpleEvent('Buổi họp quan trọng');
    await deleteEvent(id, { mode: 'series' });
    let rows = (await db.events.toArray()).filter((e) => !e.deleted);
    expect(rows).toHaveLength(0);
    const entries = await listRecentActivity(5);
    expect(entries.length).toBeGreaterThanOrEqual(1);
    const del = entries.find((e) => e.action === 'delete' && e.label === 'Buổi họp quan trọng');
    expect(del?.undo?.type).toBe('restore_records');
    const label = await performUndo(del!);
    expect(label).toBe('Buổi họp quan trọng');
    rows = (await db.events.toArray()).filter((e) => !e.deleted);
    expect(rows).toHaveLength(1);
    expect(rows[0]?.title).toBe('Buổi họp quan trọng');
    const on10 = await getEventsBetween(new Date(2026, 2, 10), new Date(2026, 2, 10));
    expect(on10).toHaveLength(1);
    // entry đã undone → không undo lần 2
    expect(await performUndo(del!)).toBeNull();
  });

  it('ACT-02: nhân bản → hoàn tác xóa bản sao (gốc giữ nguyên)', async () => {
    const id = await simpleEvent('Gốc');
    const copyId = await duplicateEvent(id, ' (bản sao)');
    let live = (await db.events.toArray()).filter((e) => !e.deleted);
    expect(live).toHaveLength(2);
    const dup = (await listRecentActivity(5)).find((e) => e.action === 'duplicate');
    await performUndo(dup!);
    live = (await db.events.toArray()).filter((e) => !e.deleted);
    expect(live).toHaveLength(1);
    expect(live[0]?.id).toBe(id);
    expect(live[0]?.title).toBe('Gốc');
    expect((await db.events.get(copyId as string))?.deleted).toBe(true);
  });

  it('ACT-03: tách occurrence → hoàn tác xóa exception + bản thay thế', async () => {
    await createEvent({
      title: 'Chuỗi A',
      startDate: '2026-03-02',
      startTime: '08:00',
      endDate: '2026-03-02',
      endTime: '09:00',
      allDay: false,
      calendarKind: 'solar',
      reminders: [],
      color: null,
      categoryId: null,
      location: null,
      notes: null,
      solarRepeat: { freq: 'weekly', interval: 1, byDay: [1], until: null, count: 4 },
    });
    const anchor = (await db.events.toArray()).find((e) => e.seriesId !== null)!;
    const newId = await splitOccurrenceFromSeries(anchor.id, '2026-03-09');
    expect(newId).not.toBeNull();
    const split = (await listRecentActivity(5)).find((e) => e.action === 'split');
    expect(split?.undo?.type).toBe('delete_exception');
    await performUndo(split!);
    expect(await db.eventExceptions.where('seriesId').equals(anchor.seriesId!).toArray()).toHaveLength(0);
    expect(await db.events.get(newId as string)).toBeUndefined();
    // chuỗi hoạt động lại như cũ — tuần 2 là occurrence ảo
    const week2 = await getEventsBetween(new Date(2026, 2, 9), new Date(2026, 2, 9));
    expect(week2).toHaveLength(1);
    expect(week2[0]?.kind).toBe('occurrence');
  });

  it('ACT-04: xóa chuỗi → hoàn tác khôi phục anchors + bật lại series', async () => {
    await createEvent({
      title: 'Chuỗi B',
      startDate: '2026-03-02',
      startTime: '08:00',
      endDate: '2026-03-02',
      endTime: '09:00',
      allDay: false,
      calendarKind: 'solar',
      reminders: [],
      color: null,
      categoryId: null,
      location: null,
      notes: null,
      solarRepeat: { freq: 'weekly', interval: 1, byDay: [1], until: null, count: 3 },
    });
    const anchor = (await db.events.toArray()).find((e) => e.seriesId !== null)!;
    await deleteEvent(anchor.id, { mode: 'series' });
    expect((await db.events.toArray()).filter((e) => !e.deleted)).toHaveLength(0);
    const del = (await listRecentActivity(5)).find((e) => e.action === 'delete');
    await performUndo(del!);
    const live = (await db.events.toArray()).filter((e) => !e.deleted);
    expect(live).toHaveLength(1);
    const series = await db.eventSeries.get(anchor.seriesId!);
    expect(series?.active).toBe(true);
    const week2 = await getEventsBetween(new Date(2026, 2, 9), new Date(2026, 2, 9));
    expect(week2).toHaveLength(1);
  });

  it('ACT-05: logActivity prune >50 entry', async () => {
    for (let i = 0; i < 55; i++) {
      await logActivity('event', 'update', `op ${i}`, null);
    }
    const rows = await db.activityLog.toArray();
    expect(rows.length).toBeLessThanOrEqual(50);
    const all = await listRecentActivity(60);
    expect(all[0]?.label).toBe('op 54');
  });

  it('ACT-06: xoá vĩnh viễn 1 entry — log biến mất, dữ liệu thật giữ nguyên (LOG #066)', async () => {
    const id = await simpleEvent('Sự kiện sẽ bị xoá log');
    await deleteEvent(id, { mode: 'series' });
    const del = (await listRecentActivity(5)).find((e) => e.action === 'delete');
    expect(del).toBeTruthy();
    await deleteActivityEntry(del!.id);
    // entry đã xoá khỏi lịch sử
    expect((await db.activityLog.get(del!.id)) ?? undefined).toBeUndefined();
    // nhưng dữ liệu thật KHÔNG đổi — sự kiện vẫn ở trạng thái đã xoá (chưa khôi phục)
    expect((await db.events.toArray()).filter((e) => !e.deleted)).toHaveLength(0);
  });

  it('ACT-07: xoá toàn bộ lịch sử — trả đúng số entry, table rỗng (LOG #066)', async () => {
    for (let i = 0; i < 7; i++) await logActivity('task', 'update', `việc ${i}`, null);
    const count = await clearActivityLog();
    expect(count).toBe(7);
    expect(await db.activityLog.count()).toBe(0);
    expect(await listRecentActivity(10)).toHaveLength(0);
  });
});
