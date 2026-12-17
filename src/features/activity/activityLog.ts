/**
 * 8.10 Lịch sử thao tác + hoàn tác (Phase 8 — LOG #041 duyệt).
 * Mỗi mutation đáng chú ý ghi 1 entry với undo payload; ND hoàn tác từ
 * Settings ("Hoạt động & hoàn tác"). Cap 50 entry mới nhất (prune).
 * Không đi qua RT sync — undo tạo mutation mới (push lại như thay đổi thường).
 */

import { db } from '../../db/db';
import type { ActivityEntry, ActivityUndo, CalendarEvent, Task } from '../../db/types';
import { rtRecordDeleted } from '../realtime/rtSync';

const MAX_ENTRIES = 50;

/**
 * Timestamp ISO monotonic: trong cùng 1ms bổ sung seq 4 chữ số trước 'Z'
 * để orderBy('createdAt') bảo toàn thứ tự chèn (CI chạy quá nhanh dễ trùng ms).
 */
let lastMs = -1;
let seq = 0;
function nextStamp(): string {
  const t = Date.now();
  if (t === lastMs) seq += 1;
  else {
    lastMs = t;
    seq = 0;
  }
  return `${new Date(t).toISOString().slice(0, -1)}${String(seq).padStart(4, '0')}Z`;
}

export async function logActivity(
  kind: ActivityEntry['kind'],
  action: ActivityEntry['action'],
  label: string,
  undo: ActivityUndo | null,
): Promise<void> {
  const now = nextStamp();
  await db.activityLog.put({
    id: crypto.randomUUID(),
    kind,
    action,
    label,
    undo,
    createdAt: now,
    undoneAt: null,
  });
  // prune > MAX
  const all = await db.activityLog.orderBy('createdAt').toArray();
  if (all.length > MAX_ENTRIES) {
    const old = all.slice(0, all.length - MAX_ENTRIES).map((e) => e.id);
    await db.activityLog.bulkDelete(old);
  }
}

export async function listRecentActivity(limit = 10): Promise<ActivityEntry[]> {
  const rows = await db.activityLog.orderBy('createdAt').toArray();
  return rows.reverse().slice(0, limit);
}

/** Thực hiện hoàn tác 1 entry — trả label đã hoàn tác (null nếu không undo được). */
export async function performUndo(entry: ActivityEntry): Promise<string | null> {
  const fresh = await db.activityLog.get(entry.id);
  if (!fresh || !fresh.undo || fresh.undoneAt) return null;
  const now = nextStamp();
  const u = fresh.undo;
  switch (u.type) {
    case 'restore_records': {
      if (u.table === 'events') {
        const records = u.records as CalendarEvent[];
        await db.events.bulkPut(records.map((r) => ({ ...r, deleted: false, dirty: true, updatedAt: now })));
        if (u.seriesId) await db.eventSeries.update(u.seriesId, { active: true, updatedAt: now });
      } else {
        await db.tasks.bulkPut(u.records as unknown as Task[]);
      }
      break;
    }
    case 'soft_delete_events': {
      for (const id of u.eventIds) {
        await db.events.update(id, { deleted: true, dirty: true, updatedAt: now });
        await rtRecordDeleted('events', id);
      }
      break;
    }
    case 'delete_created': {
      for (const id of u.eventIds) {
        await db.events.delete(id);
      }
      break;
    }
    case 'delete_exception': {
      await db.eventExceptions.delete(u.exceptionId);
      await db.events.delete(u.replacementId);
      break;
    }
  }
  await db.activityLog.update(entry.id, { undoneAt: now });
  return fresh.label;
}

/** (LOG #066 yêu cầu ND) Xoá vĩnh viễn 1 entry khỏi lịch sử — KHÔNG đụng dữ liệu thật. */
export async function deleteActivityEntry(id: string): Promise<void> {
  await db.activityLog.delete(id);
}

/** (LOG #066) Xoá toàn bộ lịch sử hoạt động — trả số entry đã xoá. */
export async function clearActivityLog(): Promise<number> {
  const count = await db.activityLog.count();
  await db.activityLog.clear();
  return count;
}
