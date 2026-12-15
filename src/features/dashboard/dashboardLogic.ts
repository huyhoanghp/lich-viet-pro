/**
 * Dashboard Command Center — logic thuần (Phase C, LOG #056).
 * Tách khỏi component để unit test: greeting, tổng quan ngày, Next Event,
 * Priority Tasks, tiến độ ngày. KHÔNG đụng DB — nhận dữ liệu vào.
 */

export type GreetKey = 'dashboard.greetMorning' | 'dashboard.greetAfternoon' | 'dashboard.greetEvening';

/** Chào theo buổi: <12 sáng, 12–17 chiều, ≥18 tối */
export function greetKeyOf(hour: number): GreetKey {
  if (hour < 12) return 'dashboard.greetMorning';
  if (hour < 18) return 'dashboard.greetAfternoon';
  return 'dashboard.greetEvening';
}

export interface EventLike {
  id: string;
  title: string;
  start: string;
  end: string;
  allDay: boolean;
  color?: string | null;
  location?: string | null;
  categoryId?: string | null;
}

/** Phút trong ngày từ start/end "YYYY-MM-DDTHH:mm" (bỏ qua allDay) */
function minutesOf(iso: string): number | null {
  if (iso.length < 16 || iso[10] !== 'T') return null;
  const h = Number(iso.slice(11, 13));
  const m = Number(iso.slice(14, 16));
  if (!Number.isFinite(h) || !Number.isFinite(m)) return null;
  return h * 60 + m;
}

export interface DaySummary {
  /** số sự kiện hôm nay (allDay tính riêng nhưng vẫn đếm) */
  eventCount: number;
  /** số việc chưa hoàn thành */
  taskCount: number;
  /** tổng phút đã xếp lịch (allDay không có giờ thật — chỉ đếm sự kiện có giờ) */
  scheduledMin: number;
  /** phút còn trống trong khung giờ làm việc */
  freeMin: number;
}

/** Tổng quan ngày: đếm + tính khung trống trong cửa sổ giờ làm (workStart→workEnd). */
export function summarizeDay(
  events: readonly EventLike[],
  taskCount: number,
  workStartMin: number,
  workEndMin: number,
): DaySummary {
  const busy: Array<[number, number]> = [];
  let eventCount = 0;
  let scheduledMin = 0;
  for (const ev of events) {
    eventCount += 1;
    if (ev.allDay) continue;
    const s = minutesOf(ev.start);
    const e = minutesOf(ev.end);
    if (s === null || e === null || e <= s) continue;
    scheduledMin += e - s;
    busy.push([s, e]);
  }
  // merge khoảng bận rồi cộng phần trống trong cửa sổ giờ làm
  busy.sort((a, b) => a[0] - b[0]);
  const merged: Array<[number, number]> = [];
  for (const iv of busy) {
    const last = merged[merged.length - 1];
    if (last && iv[0] <= last[1]) last[1] = Math.max(last[1], iv[1]);
    else merged.push([iv[0], iv[1]]);
  }
  const from = Math.max(workStartMin, 0);
  const to = Math.min(workEndMin, 1440);
  let freeMin = Math.max(0, to - from);
  for (const [s, e] of merged) {
    const os = Math.max(s, from);
    const oe = Math.min(e, to);
    if (oe > os) freeMin -= oe - os;
  }
  return { eventCount, taskCount, scheduledMin, freeMin: Math.max(0, freeMin) };
}

export interface NextEventInfo {
  event: EventLike;
  /** phút tới khi sự kiện bắt đầu (âm = đang diễn ra) */
  minutesUntil: number;
}

/** Sự kiện hiện tại hoặc sắp tới sớm nhất hôm nay (theo nowMin). */
export function nextEventOf(events: readonly EventLike[], nowMin: number): NextEventInfo | null {
  let best: NextEventInfo | null = null;
  for (const ev of events) {
    if (ev.allDay) continue;
    const s = minutesOf(ev.start);
    const e = minutesOf(ev.end);
    if (s === null || e === null) continue;
    if (nowMin < e) {
      const until = nowMin < s ? s - nowMin : -1; // -1 = đang diễn ra
      if (!best || until < best.minutesUntil) best = { event: ev, minutesUntil: until };
    }
  }
  return best;
}

const PRIO_RANK: Record<string, number> = { high: 0, medium: 1, low: 2 };

export interface TaskLike {
  id: string;
  title: string;
  dueAt: string | null;
  priority: 'low' | 'medium' | 'high';
}

/** Priority Tasks: high→medium→low, trong cùng mức dueAt gần nhất trước, null cuối. */
export function priorityTasks(tasks: readonly TaskLike[], max = 3): TaskLike[] {
  return [...tasks]
    .sort((a, b) => {
      const pr = (PRIO_RANK[a.priority] ?? 1) - (PRIO_RANK[b.priority] ?? 1);
      if (pr !== 0) return pr;
      if (a.dueAt && b.dueAt) return a.dueAt < b.dueAt ? -1 : a.dueAt > b.dueAt ? 1 : 0;
      if (a.dueAt) return -1;
      if (b.dueAt) return 1;
      return 0;
    })
    .slice(0, max);
}

/** Tiến độ ngày = % khung giờ làm đã trôi qua (0 khi trước giờ làm, 100 khi sau). */
export function dayProgressPct(nowMin: number, workStartMin: number, workEndMin: number): number {
  const span = Math.max(1, workEndMin - workStartMin);
  return Math.min(100, Math.max(0, Math.round(((nowMin - workStartMin) / span) * 100)));
}
