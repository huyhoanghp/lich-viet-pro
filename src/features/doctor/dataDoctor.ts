/**
 * Data Doctor — quét & gợi ý dọn dữ liệu (10#6-D, LOG #054 — P3).
 * Phát hiện: (a) sự kiện trùng lặp nội dung (title+start+end) — hệ quả các
 * đợt sync lỗi cũ; (b) exception mồ côi (seriesId không tồn tại); (c) sự
 * kiện dirty "kẹt" chưa đẩy lên >7 ngày. Thuần để test unit.
 */
import type { CalendarEvent, EventException } from '../../db/types';

export interface DuplicateGroup {
  title: string;
  start: string;
  end: string;
  ids: string[];
  /** id giữ lại — bản CŨ nhất (createdAt nhỏ nhất) */
  keepId: string;
  /** id xóa mềm */
  removeIds: string[];
}

export interface DoctorReport {
  duplicates: DuplicateGroup[];
  /** exception trỏ về series không tồn tại (đã xóa cứng/đồng bộ lệch) */
  orphanExceptionIds: string[];
  /** event dirty quá 7 ngày chưa sync */
  stuckDirtyIds: string[];
}

const STUCK_DIRTY_MS = 7 * 24 * 3600 * 1000;

export function scanDoctor(
  events: CalendarEvent[],
  exceptions: EventException[],
  now: Date = new Date(),
): DoctorReport {
  // (a) trùng lặp: chỉ xét bản chưa xóa, cùng title+start+end+allDay
  const groups = new Map<string, CalendarEvent[]>();
  for (const ev of events) {
    if (ev.deleted) continue;
    const key = `${ev.title}\n${ev.start}\n${ev.end}\n${ev.allDay ? 1 : 0}`;
    const arr = groups.get(key);
    if (arr) arr.push(ev);
    else groups.set(key, [ev]);
  }
  const duplicates: DuplicateGroup[] = [];
  for (const [, arr] of groups) {
    if (arr.length < 2) continue;
    const sorted = [...arr].sort((a, b) => (a.createdAt < b.createdAt ? -1 : 1));
    duplicates.push({
      title: sorted[0].title,
      start: sorted[0].start,
      end: sorted[0].end,
      ids: sorted.map((e) => e.id),
      keepId: sorted[0].id,
      removeIds: sorted.slice(1).map((e) => e.id),
    });
  }
  duplicates.sort((a, b) => b.removeIds.length - a.removeIds.length);

  // (b) exception mồ côi — trỏ về series không còn tồn tại (kể cả đã xóa mềm)
  const seriesFromEvents = new Set(events.map((e) => e.id));
  const orphanExceptionIds = exceptions
    .filter((ex) => !ex.seriesId || !seriesFromEvents.has(ex.seriesId))
    .map((ex) => ex.id);

  // (c) dirty kẹt
  const nowMs = now.getTime();
  const stuckDirtyIds = events
    .filter((e) => !e.deleted && e.dirty && e.updatedAt && nowMs - new Date(e.updatedAt).getTime() > STUCK_DIRTY_MS)
    .map((e) => e.id);

  return { duplicates, orphanExceptionIds, stuckDirtyIds };
}
