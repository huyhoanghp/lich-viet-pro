/**
 * 8.12 Time Blocking + báo cáo theo nhóm (Phase 8 — LOG #041/#042 duyệt).
 * Tính tổng thời lượng sự kiện theo danh mục (5 nhóm hệ thống: Công việc /
 * Cá nhân / Gia đình / Học tập / Nghỉ ngơi — dùng EventCategory sẵn có) trong
 * khoảng [from, to]. Sự kiện allDay KHÔNG tính giờ (không có khung giờ thật) —
 * được đếm riêng "Sự kiện cả ngày". Sự kiện tràn biên chỉ tính phần giao.
 */

import type { EventCategory } from '../../db/types';
import type { EventDisplay } from '../events/eventService';

export interface CategoryBucket {
  categoryId: string | null;
  name: string;
  color: string;
  minutes: number;
  eventCount: number;
  percent: number;
}

export interface TimeReport {
  from: string;
  to: string;
  buckets: CategoryBucket[];
  unclassified: CategoryBucket | null;
  allDayCount: number;
  totalMinutes: number;
}

function overlapMinutes(
  ev: Pick<EventDisplay, 'start' | 'end' | 'allDay'>,
  from: Date,
  to: Date,
): number {
  if (ev.allDay) return 0;
  const s = new Date(ev.start.length === 10 ? `${ev.start}T00:00:00` : ev.start);
  const e = new Date(ev.end.length === 10 ? `${ev.end}T23:59:59` : ev.end);
  if (Number.isNaN(s.getTime()) || Number.isNaN(e.getTime())) return 0;
  const lo = Math.max(s.getTime(), from.getTime());
  const hi = Math.min(e.getTime(), to.getTime());
  return Math.max(0, Math.round((hi - lo) / 60000));
}

export function computeTimeReport(
  events: EventDisplay[],
  categories: EventCategory[],
  from: Date,
  to: Date,
): TimeReport {
  const byCat = new Map<string, { minutes: number; count: number }>();
  let allDayCount = 0;
  let totalMinutes = 0;

  for (const ev of events) {
    if (ev.allDay) {
      allDayCount += 1;
      continue;
    }
    const mins = overlapMinutes(ev, from, to);
    if (mins <= 0) continue;
    const key = ev.categoryId ?? '';
    const prev = byCat.get(key) ?? { minutes: 0, count: 0 };
    byCat.set(key, { minutes: prev.minutes + mins, count: prev.count + 1 });
    totalMinutes += mins;
  }

  const mkBucket = (categoryId: string | null, name: string, color: string, minutes: number, eventCount: number): CategoryBucket => ({
    categoryId,
    name,
    color,
    minutes,
    eventCount,
    percent: totalMinutes > 0 ? Math.round((minutes / totalMinutes) * 100) : 0,
  });

  const buckets: CategoryBucket[] = [];
  let unclassified: CategoryBucket | null = null;
  for (const cat of categories) {
    const data = byCat.get(cat.id);
    if (data) {
      buckets.push(mkBucket(cat.id, cat.name, cat.color, data.minutes, data.count));
      byCat.delete(cat.id);
    }
  }
  const rest = byCat.get('');
  if (rest) {
    unclassified = mkBucket(null, 'Chưa phân loại', '#94A3B8', rest.minutes, rest.count);
  }
  // category bị xóa nhưng event còn tham chiếu
  for (const [key, data] of byCat) {
    buckets.push(mkBucket(key, `(đã xóa)`, '#94A3B8', data.minutes, data.count));
  }

  buckets.sort((a, b) => b.minutes - a.minutes);
  return {
    from: from.toISOString().slice(0, 10),
    to: to.toISOString().slice(0, 10),
    buckets,
    unclassified,
    allDayCount,
    totalMinutes,
  };
}

export function formatMinutes(mins: number, h: (m: number) => string): string {
  return h(mins);
}
