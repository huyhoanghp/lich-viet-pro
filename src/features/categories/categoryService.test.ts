/**
 * CAT-TEST (9A, LOG #045): CRUD danh mục + dedupe seed UUID/cố định.
 * fake-indexeddb qua setup vitest. scheduleRtPush/scheduleCloudBackup/rtRecordDeleted
 * là no-op guard trong node (typeof window === 'undefined' / không account).
 */

import { beforeEach, describe, expect, it } from 'vitest';
import { db, DEFAULT_CATEGORIES } from '../../db/db';
import { dedupeCategories, deleteCategory, listCategories, saveCategory } from './categoryService';

async function seedFreshDb(): Promise<void> {
  await db.eventCategories.clear();
  await db.events.clear();
  await db.tasks.clear();
  const now = new Date().toISOString();
  await db.eventCategories.bulkAdd(
    DEFAULT_CATEGORIES.map((c) => ({ ...c, id: c.seedId, updatedAt: now })),
  );
}

describe('CAT-01 CRUD danh mục', () => {
  beforeEach(seedFreshDb);

  it('tạo mới → có updatedAt, sortOrder kế tiếp', async () => {
    const before = await listCategories();
    const id = await saveCategory({ name: 'Thể thao', color: '#DC2626' });
    const after = await listCategories();
    expect(after).toHaveLength(before.length + 1);
    const created = after.find((c) => c.id === id);
    expect(created?.name).toBe('Thể thao');
    expect(created?.updatedAt).toBeTruthy();
    expect(created?.sortOrder).toBe(Math.max(...before.map((c) => c.sortOrder)) + 1);
  });

  it('cập nhật tên + màu giữ nguyên id', async () => {
    const cats = await listCategories();
    const target = cats[0];
    const id = await saveCategory({ id: target.id, name: 'Công việc', color: '#111111' });
    expect(id).toBe(target.id);
    const updated = (await db.eventCategories.get(target.id))!;
    expect(updated.name).toBe('Công việc');
    expect(updated.color).toBe('#111111');
  });

  it('tên trùng (không phân biệt hoa thường) → CATEGORY_DUPLICATE', async () => {
    await expect(saveCategory({ name: 'việc', color: '#000000' })).rejects.toThrow('CATEGORY_DUPLICATE');
  });

  it('tên rỗng → CATEGORY_NAME_REQUIRED', async () => {
    await expect(saveCategory({ name: '   ', color: '#000000' })).rejects.toThrow('CATEGORY_NAME_REQUIRED');
  });
});

describe('CAT-02 xóa danh mục → events/tasks về null', () => {
  beforeEach(seedFreshDb);

  it('reassign events + tasks, xóa hàng', async () => {
    const cats = await listCategories();
    const target = cats[1];
    const now = new Date().toISOString();
    const eid = crypto.randomUUID();
    await db.events.add({
      id: eid,
      calendarId: 'local',
      title: 'Buổi tập',
      start: now,
      end: now,
      allDay: false,
      categoryId: target.id,
      seriesId: null,
      recurrenceRule: null,
      location: null,
      notes: null,
      color: null,
      deleted: false,
      syncStatus: 'new',
      dirty: true,
      source: 'local',
      createdAt: now,
      updatedAt: now,
      remindMinutes: null,
    } as never);
    await db.tasks.add({ id: crypto.randomUUID(), title: 'Việc nhà', dueAt: null, priority: 'normal', categoryId: target.id, done: false, createdAt: now, updatedAt: now } as never);
    const ok = await deleteCategory(target.id);
    expect(ok).toBe(true);
    const ev = await db.events.get(eid);
    expect(ev?.categoryId).toBeNull();
    const task = await db.tasks.toArray();
    expect(task[0].categoryId).toBeNull();
    expect(await db.eventCategories.get(target.id)).toBeUndefined();
  });

  it('xóa id không tồn tại → false', async () => {
    expect(await deleteCategory('khong-ton-tai')).toBe(false);
  });
});

describe('CAT-03 dedupe gộp trùng tên (thiết bị cũ UUID + mới cat-*)', () => {
  it('giữ cat-*, reassign events, xóa UUID dư', async () => {
    await db.eventCategories.clear();
    await db.events.clear();
    await db.tasks.clear();
    const now = new Date().toISOString();
    const oldId = crypto.randomUUID();
    await db.eventCategories.bulkAdd([
      { id: oldId, name: 'Việc', color: '#2563EB', sortOrder: 0, system: true }, // thiết bị cũ, không updatedAt
      { id: 'cat-viec', name: 'Việc', color: '#2563EB', sortOrder: 0, system: true, updatedAt: now },
      { id: crypto.randomUUID(), name: 'Thể thao', color: '#DC2626', sortOrder: 5, system: false, updatedAt: now },
    ]);
    const eid = crypto.randomUUID();
    await db.events.add({
      id: eid, calendarId: 'local', title: 'A', start: now, end: now, allDay: false,
      categoryId: oldId, seriesId: null, recurrenceRule: null, location: null, notes: null,
      color: null, deleted: false, syncStatus: 'new', dirty: true, source: 'local',
      createdAt: now, updatedAt: now, remindMinutes: null,
    } as never);
    await dedupeCategories();
    const all = await listCategories();
    expect(all.map((c) => c.name).filter((n) => n === 'Việc')).toHaveLength(1);
    expect(all.find((c) => c.id === oldId)).toBeUndefined();
    expect((await db.events.get(eid))?.categoryId).toBe('cat-viec');
  });
});
