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

/** Phút END kể từ ngày của start — sự kiện qua nửa đêm (end 00:00 ngày sau) cộng 1440/ngày (LOG #066). */
function endOffsetMin(start: string, end: string): number | null {
  const s = minutesOf(start);
  const e = minutesOf(end);
  if (s === null || e === null) return null;
  const a = new Date(`${start.slice(0, 10)}T00:00:00`).getTime();
  const b = new Date(`${end.slice(0, 10)}T00:00:00`).getTime();
  if (Number.isNaN(a) || Number.isNaN(b)) return e;
  const days = Math.round((b - a) / 86400000);
  return e + Math.max(0, days) * 1440;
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
    const e = endOffsetMin(ev.start, ev.end);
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
    const e = endOffsetMin(ev.start, ev.end);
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

// ===== v2.4.0 (LOG #065) — Dashboard Today-first redesign =====

export type TimelineState = 'past' | 'now' | 'future';

/** Trạng thái sự kiện trong ngày so với nowMin (allDay coi như đang diễn ra). */
export function timelineStateOf(ev: EventLike, nowMin: number): TimelineState {
  if (ev.allDay) return 'now';
  const s = minutesOf(ev.start);
  const e = endOffsetMin(ev.start, ev.end);
  if (s === null || e === null) return 'future';
  if (nowMin >= s && nowMin < e) return 'now';
  if (nowMin >= e) return 'past';
  return 'future';
}

export interface DocAlertLike {
  docId: string;
  title: string;
  kind: 'expiry' | 'maintenance';
  severity: number;
  leftDays: number | null;
}

export interface AlertItem {
  id: string;
  kind: 'task-overdue' | 'task-today' | 'doc';
  title: string;
  /** 3 = nguy cấp (quá hạn/hết hạn), 2 = cần chú ý (hôm nay/đến hạn), 1 = thông tin */
  severity: 1 | 2 | 3;
  detail: string;
  route: string;
}

/** daysBetween theo ngày dương (YYYY-MM-DD) — âm = quá hạn. */
function daysDiff(fromIsoDate: string, todayIsoDate: string): number {
  const a = new Date(`${fromIsoDate}T00:00:00`).getTime();
  const b = new Date(`${todayIsoDate}T00:00:00`).getTime();
  if (Number.isNaN(a) || Number.isNaN(b)) return 0;
  return Math.round((a - b) / 86400000);
}

/**
 * Gộp cảnh báo cần hành động (§6.3.D): việc quá hạn/hạn hôm nay + giấy tờ
 * hết hạn/đến hạn/bảo dưỡng — sắp theo mức nghiêm trọng giảm dần, tối đa max.
 */
export function alertsOf(
  tasks: readonly TaskLike[],
  docAlerts: readonly DocAlertLike[],
  todayIsoDate: string,
  max = 5,
): AlertItem[] {
  const items: AlertItem[] = [];
  for (const tk of tasks) {
    if (!tk.dueAt) continue;
    const dayKey = tk.dueAt.slice(0, 10);
    const diff = daysDiff(dayKey, todayIsoDate);
    if (diff < 0) {
      items.push({
        id: `task-${tk.id}`,
        kind: 'task-overdue',
        title: tk.title,
        severity: 3,
        detail: diff === -1 ? 'overdue1' : `overdue:${-diff}`,
        route: '/tasks',
      });
    } else if (diff === 0 && tk.priority !== 'low') {
      items.push({
        id: `task-${tk.id}`,
        kind: 'task-today',
        title: tk.title,
        severity: 2,
        detail: 'dueToday',
        route: '/tasks',
      });
    }
  }
  for (const a of docAlerts) {
    const sev = a.severity >= 3 ? 3 : a.severity === 2 ? 2 : 1;
    items.push({
      id: `doc-${a.docId}-${a.kind}`,
      kind: 'doc',
      title: a.title,
      severity: sev,
      detail: a.kind === 'maintenance' ? (a.leftDays ?? 0) < 0 ? `maintOver:${-(a.leftDays ?? 0)}` : `maintIn:${a.leftDays ?? 0}` : (a.leftDays ?? 0) < 0 ? 'docExpired' : a.leftDays === 0 ? 'docDue' : `docSoon:${a.leftDays ?? 0}`,
      route: `/docs?edit=${a.docId}`,
    });
  }
  const rank = { 3: 0, 2: 1, 1: 2 } as const;
  return items.sort((x, y) => rank[x.severity] - rank[y.severity]).slice(0, max);
}

export interface UpcomingItem {
  id: string;
  icon: string;
  title: string;
  dateTxt: string;
  daysUntil: number;
  lunarTag: boolean;
  route: string;
}

/** Gộp lễ/tết + kỷ niệm thành 1 danh sách "Sắp tới" sort theo ngày (§6.3.G). */
export function mergeUpcoming(
  festivals: readonly { nameKey: string; date: Date; daysLeft: number; isLunar: boolean }[],
  anniversaries: readonly { milestone: { id: string; title: string; icon: string | null }; daysUntil: number; nextDate: string }[],
  festTitle: (nameKey: string) => string,
  locale: string,
  max = 6,
): UpcomingItem[] {
  const out: UpcomingItem[] = [];
  for (const f of festivals) {
    const dTxt = new Intl.DateTimeFormat(locale, { day: '2-digit', month: '2-digit', year: 'numeric' }).format(f.date);
    const y = f.date.getFullYear();
    const m = `${f.date.getMonth() + 1}`.padStart(2, '0');
    const d = `${f.date.getDate()}`.padStart(2, '0');
    out.push({
      id: `fest-${f.nameKey}`,
      icon: f.isLunar ? '🌙' : '🎉',
      title: festTitle(f.nameKey),
      dateTxt: dTxt,
      daysUntil: f.daysLeft,
      lunarTag: f.isLunar,
      route: `/calendar?date=${y}-${m}-${d}`,
    });
  }
  for (const a of anniversaries) {
    const dTxt = a.nextDate.slice(0, 10).split('-').reverse().join('/');
    out.push({
      id: `anniv-${a.milestone.id}`,
      icon: a.milestone.icon ?? '⭐',
      title: a.milestone.title,
      dateTxt: dTxt,
      daysUntil: a.daysUntil,
      lunarTag: false,
      route: '/timeline',
    });
  }
  return out.sort((x, y) => x.daysUntil - y.daysUntil).slice(0, max);
}
