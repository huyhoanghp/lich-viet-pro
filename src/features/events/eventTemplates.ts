/**
 * 8.9 Mẫu sự kiện tự tạo (Phase 8 — LOG #041 duyệt).
 * ND lưu 1 sự kiện hiện có làm mẫu (title/giờ/reminders/màu/notes) rồi tạo
 * nhanh sự kiện mới từ mẫu. Templates chỉ dữ liệu khởi tạo — không phải
 * sự kiện, không vào RT sync / backup riêng (đi cùng events trong backup).
 */

import { db } from '../../db/db';
import type { CalendarEvent, EventTemplate } from '../../db/types';
import type { EventInput } from '../events/eventService';

export async function listTemplates(): Promise<EventTemplate[]> {
  const rows = await db.eventTemplates.toArray();
  return rows.sort((a, b) => a.sortOrder - b.sortOrder || a.createdAt.localeCompare(b.createdAt));
}

/** Lưu sự kiện (hoặc occurrence của chuỗi qua anchor) thành mẫu mới (đầu danh sách). */
export async function saveTemplateFromEvent(ev: CalendarEvent): Promise<string> {
  const now = new Date().toISOString();
  const all = await db.eventTemplates.toArray();
  // đẩy sortOrder hiện có xuống 1 — mẫu mới đứng đầu
  for (const r of all) {
    await db.eventTemplates.update(r.id, { sortOrder: r.sortOrder + 1 });
  }
  const tpl: EventTemplate = {
    id: crypto.randomUUID(),
    title: ev.title,
    allDay: ev.allDay,
    startTime: ev.allDay ? '09:00' : ev.start.slice(11, 16) || '09:00',
    endTime: ev.allDay ? '09:00' : ev.end.slice(11, 16) || '10:00',
    reminders: [...ev.reminders],
    color: ev.color,
    categoryId: ev.categoryId,
    location: ev.location,
    notes: ev.notes,
    sortOrder: 0,
    createdAt: now,
  };
  await db.eventTemplates.put(tpl);
  return tpl.id;
}

export async function deleteTemplate(id: string): Promise<void> {
  await db.eventTemplates.delete(id);
}

/** Mẫu → EventInput khởi tạo (startDate = ngày ND đang chọn ở caller). */
export function templateToEventInput(tpl: EventTemplate, startDate: string): EventInput {
  return {
    title: tpl.title,
    startDate,
    startTime: tpl.allDay ? '09:00' : tpl.startTime,
    endDate: startDate,
    endTime: tpl.allDay ? '09:00' : tpl.endTime,
    allDay: tpl.allDay,
    calendarKind: 'solar',
    reminders: [...tpl.reminders],
    color: tpl.color,
    categoryId: tpl.categoryId,
    location: tpl.location,
    notes: tpl.notes,
  };
}
