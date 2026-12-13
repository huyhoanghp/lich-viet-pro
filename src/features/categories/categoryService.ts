/**
 * Category Service — CRUD danh mục (Phase 9A, LOG #045 duyệt).
 * - Mọi mutation ghi updatedAt (ISO) → RT last-write-wins + cloud backup.
 * - Xóa danh mục: events/tasks của danh mục chuyển về null ("Chưa phân loại"),
 *   tombstone RT để máy khác xóa theo.
 * - dedupeCategories(): thiết bị cũ seed UUID random, thiết bị mới seed id
 *   cố định `cat-*` (db.ts) — khi bật RT máy cũ nhận đủ 2 bộ trùng tên →
 *   gộp theo tên (giữ `cat-*` nếu có), reassign events, xóa hàng dư.
 */
import { db } from '../../db/db';
import type { EventCategory } from '../../db/types';
import { scheduleCloudBackup } from '../cloud/cloudBackup';
import { rtRecordDeleted, scheduleRtPush } from '../realtime/rtSync';

export const UNCATEGORIZED: string | null = null;

export async function listCategories(): Promise<EventCategory[]> {
  const all = await db.eventCategories.toArray();
  return all.sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name));
}

export interface CategoryInput {
  id?: string;
  name: string;
  color: string;
  sortOrder?: number;
}

/** Tạo mới hoặc cập nhật danh mục; trả id. Không cho trùng tên (so sánh không dấu hoa thị). */
export async function saveCategory(input: CategoryInput): Promise<string> {
  const name = input.name.trim();
  if (!name) throw new Error('CATEGORY_NAME_REQUIRED');
  const all = await db.eventCategories.toArray();
  const dup = all.find(
    (c) => c.name.localeCompare(name, 'vi', { sensitivity: 'accent' }) === 0 && c.id !== input.id,
  );
  if (dup) throw new Error('CATEGORY_DUPLICATE');
  const updatedAt = new Date().toISOString();
  let id = input.id;
  if (id && (await db.eventCategories.get(id))) {
    await db.eventCategories.update(id, { name, color: input.color, updatedAt });
  } else {
    if (!id) id = crypto.randomUUID();
    const maxOrder = all.reduce((m, c) => Math.max(m, c.sortOrder), -1);
    const rec: EventCategory = {
      id,
      name,
      color: input.color,
      sortOrder: input.sortOrder ?? maxOrder + 1,
      system: false,
      updatedAt,
    };
    await db.eventCategories.put(rec);
  }
  scheduleRtPush();
  scheduleCloudBackup();
  return id;
}

/** Xóa danh mục — events/tasks liên quan về null. Đã xóa → true. */
export async function deleteCategory(id: string): Promise<boolean> {
  const cat = await db.eventCategories.get(id);
  if (!cat) return false;
  await db.events.where('categoryId').equals(id).modify({ categoryId: null });
  await db.tasks.where('categoryId').equals(id).modify({ categoryId: null });
  await db.eventCategories.delete(id);
  await rtRecordDeleted('categories', id);
  scheduleRtPush();
  scheduleCloudBackup();
  return true;
}

/** Gộp các danh mục trùng TÊN (thiết bị cũ UUID + mới `cat-*`); chạy mỗi app start. */
export async function dedupeCategories(): Promise<void> {
  const all = await db.eventCategories.toArray();
  const byName = new Map<string, EventCategory[]>();
  for (const c of all) {
    const key = c.name.trim().toLowerCase();
    const group = byName.get(key) ?? [];
    group.push(c);
    byName.set(key, group);
  }
  for (const group of byName.values()) {
    if (group.length < 2) continue;
    const keep = group.find((c) => c.id.startsWith('cat-')) ?? group.slice().sort((a, b) => a.sortOrder - b.sortOrder)[0];
    for (const dup of group) {
      if (dup.id === keep.id) continue;
      await db.events.where('categoryId').equals(dup.id).modify({ categoryId: keep.id });
      await db.tasks.where('categoryId').equals(dup.id).modify({ categoryId: null });
      await db.eventCategories.delete(dup.id);
    }
  }
}
