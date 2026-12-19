/**
 * Event Service — CRUD sự kiện + bung occurrence (Phase 3).
 * Mô hình lưu trữ (ADR-006):
 *  - Sự kiện đơn: 1 dòng CalendarEvent (seriesId = null).
 *  - Chuỗi lặp (dương hoặc âm): 1 dòng EventSeries (rule JSON) + 1 dòng
 *    CalendarEvent "anchor" (seriesId ≠ null, start = lần đầu).
 *    Occurrence bung ảo tại thời điểm truy vấn (local-only, Phase 3);
 *    Phase 4 vật hóa EventOccurrence khi đồng bộ Google (ADR-005).
 *  - Sửa/hủy MỘT lần: EventException + sự kiện thay thế (seriesId = null).
 *  - Xóa dùng soft-delete (deleted = true) để sẵn sàng cho sync Phase 4.
 */
import { db } from '../../db/db';
import type {
  CalendarEvent,
  EventException,
  EventSeries,
  ReminderJob,
  ReminderRule,
  SyncQueueItem,
} from '../../db/types';
import {
  expandSolarRule,
  parseSolarRule,
  serializeSolarRule,
} from '../../engines/recurrence/solar';
import {
  expandLunarRule,
  parseLunarRule,
  serializeLunarRule,
  type LunarRule,
} from '../../engines/recurrence/lunar';
import { lunar2Solar } from '../../engines/lunar';
import { enqueueEvent } from '../sync/syncEngine';
import { scheduleCloudBackup } from '../cloud/cloudBackup';
import { scheduleRtPush } from '../realtime/rtSync';
import { logActivity } from '../activity/activityLog';
import { normalizeEndDay, dayOffsetBetween, addDaysISO } from '../../lib/timeSpan';

const REMINDER_WINDOW_DAYS = 60;
const EVENT_CHANGED_EVENT = 'lichviet:events-changed';

/** Phát tín hiệu cho các hook UI nạp lại dữ liệu sự kiện. */
export function notifyEventsChanged(): void {
  if (typeof window === 'undefined') return; // môi trường test/node
  window.dispatchEvent(new CustomEvent(EVENT_CHANGED_EVENT));
  scheduleCloudBackup(); // Phase 5.2: auto backup đám mây sau mutation (debounce + dedupe)
  scheduleRtPush(); // Phase 7: push đa thiết bị realtime (debounce, signature-guard chống vòng lặp)
}

export function onEventsChanged(cb: () => void): () => void {
  window.addEventListener(EVENT_CHANGED_EVENT, cb);
  return () => window.removeEventListener(EVENT_CHANGED_EVENT, cb);
}

export interface EventDisplay {
  /** eventId (sự kiện đơn) hoặc `${seriesId}@${date}` (occurrence) */
  id: string;
  eventId: string | null;
  seriesId: string | null;
  /** Ngày dương ISO của occurrence (chuỗi) hoặc ngày start (sự kiện đơn) */
  date: string;
  title: string;
  start: string;
  end: string;
  allDay: boolean;
  color: string | null;
  categoryId: string | null;
  location: string | null;
  notes: string | null;
  reminders: number[];
  isLunar: boolean;
  kind: 'oneoff' | 'occurrence';
}

export interface EventInput {
  title: string;
  /** YYYY-MM-DD */
  startDate: string;
  /** HH:mm — bỏ qua nếu allDay */
  startTime: string;
  endDate: string;
  endTime: string;
  allDay: boolean;
  /** 'solar' = dương, 'lunar' = âm (ngày bắt đầu nhập theo âm lịch) */
  calendarKind: 'solar' | 'lunar';
  /** Áp dụng khi calendarKind='lunar' — ngày âm của lần đầu */
  lunarDay?: number;
  lunarMonth?: number;
  lunarLeap?: boolean;
  /** Quy tắc lặp dương (calendarKind='solar') */
  solarRepeat?: {
    freq: 'daily' | 'weekly' | 'monthly' | 'yearly';
    interval: number;
    byDay?: number[];
    /** Monthly: 'sameDate' (mặc định, cùng ngày) | 'nthWeekday' (thứ N của tháng) */
    monthlyMode?: 'sameDate' | 'nthWeekday';
    /** Monthly-nthWeekday: tuần thứ N (1–4), 5 = tuần cuối */
    nthWeek?: number;
    until: string | null;
    count: number | null;
  };
  /** Quy tắc lặp âm (calendarKind='lunar' + repeat ≠ none) */
  lunarRepeat?: LunarRule;
  reminders: number[];
  color: string | null;
  categoryId: string | null;
  location: string | null;
  notes: string | null;
}

function pad2(n: number): string {
  return `${n}`.padStart(2, '0');
}

export function isoOfDate(d: Date): string {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

function combineDateTime(date: string, time: string): string {
  return time ? `${date}T${time}` : date;
}

/** start/end ISO từ input; lunar → quy đổi sang dương (lần đầu).
 * Rào chắn LOG #067: end qua nửa đêm (endTime < startTime cùng ngày) tự đẩy endDate +1
 * — bảo vệ mọi đường tạo/sửa (editor, natural, template, capture, replacement). */
export function resolveInputRange(input: EventInput): { start: string; end: string } {
  let startDate = input.startDate;
  if (input.calendarKind === 'lunar' && input.lunarDay && input.lunarMonth) {
    // lunar2Solar trả [day, month, year]
    const solar = lunar2Solar(input.lunarDay, input.lunarMonth, new Date().getFullYear(), input.lunarLeap === true);
    if (solar[0] !== 0) {
      startDate = `${solar[2]}-${pad2(solar[1])}-${pad2(solar[0])}`;
    }
  }
  const endDate = normalizeEndDay(startDate, input.endDate, input.startTime, input.endTime, input.allDay === true);
  return {
    start: combineDateTime(startDate, input.allDay ? '' : input.startTime),
    end: combineDateTime(endDate, input.allDay ? '' : input.endTime),
  };
}

function ruleJsonOf(input: EventInput): { series: EventSeries | null; ruleType: 'solar' | 'lunar' | null; rule: string | null } {
  if (input.calendarKind === 'lunar' && input.lunarRepeat && input.lunarRepeat.repeat !== 'none') {
    return { series: null, ruleType: 'lunar', rule: serializeLunarRule(input.lunarRepeat) };
  }
  if (input.calendarKind === 'solar' && input.solarRepeat) {
    return { series: null, ruleType: 'solar', rule: serializeSolarRule(input.solarRepeat) };
  }
  return { series: null, ruleType: null, rule: null };
}

/** Tạo sự kiện (đơn hoặc chuỗi). Trả về id sự kiện anchor/đơn. */
export async function createEvent(input: EventInput): Promise<string> {
  const now = new Date().toISOString();
  const eventId = crypto.randomUUID();
  const { start, end } = resolveInputRange(input);
  const { ruleType, rule } = ruleJsonOf(input);

  let seriesId: string | null = null;
  if (ruleType) {
    seriesId = crypto.randomUUID();
    const series: EventSeries = {
      id: seriesId,
      title: input.title,
      ruleType,
      rule: rule ?? '',
      ruleVersion: ruleType === 'lunar' ? 1 : 1,
      active: true,
      createdAt: now,
      updatedAt: now,
    };
    await db.eventSeries.put(series);
  }

  const event: CalendarEvent = {
    id: eventId,
    calendarId: 'local',
    seriesId,
    title: input.title,
    start,
    end,
    allDay: input.allDay,
    timezone: 'Asia/Ho_Chi_Minh',
    recurrenceRule: rule,
    lunarRuleId: ruleType === 'lunar' && seriesId ? seriesId : null,
    categoryId: input.categoryId,
    color: input.color,
    location: input.location,
    notes: input.notes,
    reminders: [...input.reminders],
    source: 'local',
    syncStatus: 'pending',
    dirty: true,
    deleted: false,
    createdAt: now,
    updatedAt: now,
  };
  await db.events.put(event);
  await saveReminderConfigs(event);
  await enqueueEvent('create', eventId, null);
  notifyEventsChanged();
  return eventId;
}

/**
 * 8.3 Import ICS hàng loạt: bulkPut 1 giao dịch thay vì n × createEvent
 * (nông: mỗi createEvent notify + queue-query riêng → chậm dần khi n lớn).
 * Chỉ tạo sự kiện ĐƠN (ICS bung sẵn); trả về số bản ghi đã ghi.
 */
export async function createEventsBulk(inputs: EventInput[]): Promise<number> {
  if (inputs.length === 0) return 0;
  const now = new Date().toISOString();
  const rows: CalendarEvent[] = [];
  for (const input of inputs) {
    const { start, end } = resolveInputRange(input);
    const eventId = crypto.randomUUID();
    rows.push({
      id: eventId,
      calendarId: 'local',
      seriesId: null,
      title: input.title,
      start,
      end,
      allDay: input.allDay,
      timezone: 'Asia/Ho_Chi_Minh',
      recurrenceRule: null,
      lunarRuleId: null,
      categoryId: input.categoryId,
      color: input.color,
      location: input.location,
      notes: input.notes,
      reminders: [...input.reminders],
      source: 'local',
      syncStatus: 'pending',
      dirty: true,
      deleted: false,
      createdAt: now,
      updatedAt: now,
    });
  }
  await db.events.bulkPut(rows);
  const queueRows: SyncQueueItem[] = rows.map((ev) => ({
    op: 'create' as const,
    entityType: 'event' as const,
    entityId: ev.id,
    payload: null,
    attempts: 0,
    lastError: null,
    createdAt: now,
  }));
  await db.syncQueue.bulkPut(queueRows);
  for (const ev of rows) {
    if (ev.reminders.length > 0) await materializeReminderJobs(ev);
  }
  // 8.10: hoàn tác nhập hàng loạt = xóa mềm các bản ghi vừa tạo
  void logActivity('ics', 'import', `Nhập ${rows.length} sự kiện (.ics)`, {
    type: 'soft_delete_events',
    eventIds: rows.map((r) => r.id),
  });
  notifyEventsChanged();
  return rows.length;
}

/** Sinh ReminderRule + ReminderJob cho cửa sổ truy vấn (chống trùng bằng id deterministic). */
export async function saveReminderConfigs(event: CalendarEvent): Promise<void> {
  const oldRules = await db.reminderRules.where('eventId').equals(event.id).toArray();
  const keepOffsets = new Set(event.reminders);
  const obsolete = oldRules.filter((r) => !keepOffsets.has(r.offsetMinutes));
  if (obsolete.length > 0) {
    await db.reminderRules.bulkDelete(obsolete.map((r) => r.id));
    // Xóa job tương ứng còn pending
    const jobs = await db.reminderJobs.where('eventId').equals(event.id).toArray();
    const obsoleteJobIds = jobs
      .filter((j) => j.state === 'pending' && obsolete.some((r) => r.id === j.ruleId))
      .map((j) => j.id);
    if (obsoleteJobIds.length > 0) await db.reminderJobs.bulkDelete(obsoleteJobIds);
  }

  for (const offset of event.reminders) {
    const ruleId = `${event.id}:${offset}`;
    const rule: ReminderRule = {
      id: ruleId,
      eventId: event.id,
      seriesId: event.seriesId,
      offsetMinutes: offset,
      createdAt: new Date().toISOString(),
    };
    await db.reminderRules.put(rule);
  }
  await materializeReminderJobs(event);
}

/**
 * Vật hóa ReminderJob cho các lần xuất hiện trong cửa sổ 60 ngày tới.
 * jobId = `${eventId}:${offset}:${startISO}` — deterministic → put không trùng.
 */
export async function materializeReminderJobs(event: CalendarEvent): Promise<void> {
  if (event.reminders.length === 0 || event.deleted) return;
  const now = new Date();
  const windowStart = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
  const windowEnd = new Date(now.getFullYear(), now.getMonth(), now.getDate() + REMINDER_WINDOW_DAYS);

  const starts: Array<{ start: string; date: string }> = [];
  if (!event.seriesId) {
    starts.push({ start: event.start, date: event.start.slice(0, 10) });
  } else {
    const series = await db.eventSeries.get(event.seriesId);
    if (!series || !series.active) return;
    const anchorDate = new Date(`${event.start.slice(0, 10)}T12:00:00`);
    if (series.ruleType === 'solar') {
      const rule = parseSolarRule(series.rule);
      if (!rule) return;
      for (const d of expandSolarRule(rule, anchorDate, windowStart, windowEnd)) {
        const iso = isoOfDate(d);
        starts.push({ start: combineDateTime(iso, event.allDay ? '' : event.start.slice(11, 16)), date: iso });
      }
    } else if (series.ruleType === 'lunar') {
      const rule = parseLunarRule(series.rule);
      if (!rule) return;
      for (const occ of expandLunarRule(rule, windowStart, windowEnd)) {
        const timePart = event.allDay ? '' : event.start.slice(11, 16);
        starts.push({ start: combineDateTime(occ.solarDate, timePart), date: occ.solarDate });
      }
    }
  }

  const jobs: ReminderJob[] = [];
  // Giữ nguyên trạng thái runtime của job trùng id (state/firedAt/snoozedUntil/
  // fireAt của job SNOOZED) — put đè sẽ reset fired→pending (toast lặp mỗi lần
  // mở app) và reset fireAt làm nhắc đã snooze bắn lại tức thì.
  const existingJobs = await db.reminderJobs.where('eventId').equals(event.id).toArray();
  const stateById = new Map(existingJobs.map((j) => [j.id, j]));
  for (const s of starts) {
    const base = event.allDay ? `${s.date}T09:00:00` : s.start;
    const baseMs = new Date(base).getTime();
    if (Number.isNaN(baseMs)) continue;
    for (const offset of event.reminders) {
      const fireAt = new Date(baseMs - offset * 60000);
      const id = `${event.id}:${offset}:${s.start}`;
      const prev = stateById.get(id);
      jobs.push({
        id,
        eventId: event.id,
        ruleId: `${event.id}:${offset}`,
        fireAt: prev?.fireAt ?? fireAt.toISOString(),
        state: prev?.state ?? 'pending',
        snoozedUntil: prev?.snoozedUntil ?? null,
        firedAt: prev?.firedAt ?? null,
      });
    }
  }
  if (jobs.length > 0) await db.reminderJobs.bulkPut(jobs);

  // Dọn job pending không còn khớp (giờ sự kiện đã đổi, occurrence bị hủy…)
  const validIds = new Set(jobs.map((j) => j.id));
  const existing = await db.reminderJobs.where('eventId').equals(event.id).toArray();
  const staleIds = existing
    .filter((j) => j.state === 'pending' && !validIds.has(j.id))
    .map((j) => j.id);
  if (staleIds.length > 0) await db.reminderJobs.bulkDelete(staleIds);
}

/** Vật hóa lại job cho mọi chuỗi/sự kiện có reminder (chạy khi mở app). */
export async function materializeAllReminderJobs(): Promise<void> {
  const events = await db.events.filter((e) => !e.deleted && e.reminders.length > 0).toArray();
  for (const ev of events) {
    await materializeReminderJobs(ev);
  }
}

/** Bung occurrence của một chuỗi trong [from, to], loại trừ exception. */
export async function expandSeriesBetween(
  series: EventSeries,
  anchor: CalendarEvent,
  from: Date,
  to: Date,
): Promise<EventDisplay[]> {
  const from0 = new Date(from.getFullYear(), from.getMonth(), from.getDate());
  const to0 = new Date(to.getFullYear(), to.getMonth(), to.getDate());
  const exceptions = await db.eventExceptions.where('seriesId').equals(series.id).toArray();
  const cancelled = new Set(
    exceptions.filter((e) => e.type === 'cancelled').map((e) => e.occurrenceDate),
  );

  const timePart = anchor.allDay ? '' : anchor.start.slice(11, 16);
  const endTimePart = anchor.allDay ? '' : anchor.end.slice(11, 16);
  // LOG #067: anchor qua nửa đêm (end 00:xx ngày sau) → mỗi occurrence giữ offset ngày
  const anchorDayOffset = anchor.allDay ? 0 : dayOffsetBetween(anchor.start, anchor.end);
  const durationMs = anchor.end.slice(11) !== anchor.start.slice(11) || !anchor.allDay
    ? Math.max(0, new Date(anchor.end).getTime() - new Date(anchor.start).getTime())
    : 0;

  let items: Array<{ date: string; solarDate: string }>;
  if (series.ruleType === 'solar') {
    const rule = parseSolarRule(series.rule);
    if (!rule) return [];
    items = expandSolarRule(rule, new Date(`${anchor.start.slice(0, 10)}T12:00:00`), from0, to0)
      .map((d) => ({ date: isoOfDate(d), solarDate: isoOfDate(d) }));
  } else if (series.ruleType === 'lunar') {
    const rule = parseLunarRule(series.rule);
    if (!rule) return [];
    items = expandLunarRule(rule, from0, to0).map((occ) => ({ date: occ.solarDate, solarDate: occ.solarDate }));
  } else {
    return [];
  }

  const out: EventDisplay[] = [];
  for (const item of items) {
    if (cancelled.has(item.date)) continue;
    const hasMod = exceptions.some((e) => e.type === 'modified' && e.occurrenceDate === item.date);
    if (hasMod) continue; // sự kiện thay thế (seriesId=null) đã nằm trong truy vấn riêng
    const start = combineDateTime(item.date, timePart);
    const end =
      endTimePart && timePart
        ? combineDateTime(addDaysISO(item.date, anchorDayOffset), endTimePart)
        : new Date(new Date(combineDateTime(item.date, timePart || '09:00')).getTime() + durationMs).toISOString();
    out.push({
      id: `${series.id}@${item.date}`,
      eventId: null,
      seriesId: series.id,
      date: item.date,
      title: anchor.title,
      start,
      end,
      allDay: anchor.allDay,
      color: anchor.color,
      categoryId: anchor.categoryId,
      location: anchor.location,
      notes: anchor.notes,
      reminders: anchor.reminders,
      isLunar: series.ruleType === 'lunar',
      kind: 'occurrence',
    });
  }
  return out;
}

/** Sự kiện trong khoảng [from, to] (đầu ngày). Đã sắp theo start. */
export async function getEventsBetween(from: Date, to: Date): Promise<EventDisplay[]> {
  const from0 = new Date(from.getFullYear(), from.getMonth(), from.getDate());
  const toEnd = new Date(to.getFullYear(), to.getMonth(), to.getDate(), 23, 59, 59, 999);
  const fromKey = isoOfDate(from0);
  const toKey = isoOfDate(toEnd);

  const out: EventDisplay[] = [];
  const oneOffs = await db.events.filter((e) => !e.deleted && e.seriesId === null).toArray();
  for (const ev of oneOffs) {
    const evEnd = new Date(ev.end.length === 10 ? `${ev.end}T23:59:59` : ev.end);
    const evStart = new Date(ev.start.length === 10 ? `${ev.start}T00:00:00` : ev.start);
    if (evEnd < from0 || evStart > toEnd) continue;
    out.push({
      id: ev.id,
      eventId: ev.id,
      seriesId: null,
      date: ev.start.slice(0, 10),
      title: ev.title,
      start: ev.start,
      end: ev.end,
      allDay: ev.allDay,
      color: ev.color,
      categoryId: ev.categoryId,
      location: ev.location,
      notes: ev.notes,
      reminders: ev.reminders,
      isLunar: ev.recurrenceRule !== null && ev.lunarRuleId !== null,
      kind: 'oneoff',
    });
  }

  const anchors = await db.events.filter((e) => !e.deleted && e.seriesId !== null).toArray();
  for (const anchor of anchors) {
    const series = await db.eventSeries.get(anchor.seriesId as string);
    if (!series || !series.active) continue;
    const occs = await expandSeriesBetween(series, anchor, from0, toEnd);
    // Giữ occurrence trong khoảng truy vấn (quy đổi ISO ngày)
    out.push(...occs.filter((o) => o.date >= fromKey && o.date <= toKey));
  }

  out.sort((a, b) => (a.start < b.start ? -1 : a.start > b.start ? 1 : a.title.localeCompare(b.title)));
  return out;
}

export async function getEventsOn(date: Date): Promise<EventDisplay[]> {
  return getEventsBetween(date, date);
}

export async function getEventById(id: string): Promise<CalendarEvent | undefined> {
  return db.events.get(id);
}

export interface EditScope {
  mode: 'single' | 'series';
  occurrenceDate?: string;
}

const SOLAR_PATCH_KEYS = [
  'title',
  'color',
  'categoryId',
  'location',
  'notes',
  'reminders',
  'allDay',
] as const;

function patchMap(input: Partial<EventInput>): Partial<CalendarEvent> {
  const patch: Partial<CalendarEvent> = {};
  for (const k of SOLAR_PATCH_KEYS) {
    const v = input[k as keyof EventInput];
    if (v !== undefined) {
      (patch as Record<string, unknown>)[k] = k === 'reminders' ? [...(v as number[])] : v;
    }
  }
  if (input.location !== undefined) patch.location = input.location;
  if (input.notes !== undefined) patch.notes = input.notes;
  return patch;
}

/** Sửa sự kiện. mode='single' với sự kiện thuộc chuỗi → tạo exception + bản thay thế. */
export async function updateEvent(
  eventId: string,
  input: Partial<EventInput>,
  scope: EditScope = { mode: 'series' },
): Promise<void> {
  const ev = await db.events.get(eventId);
  if (!ev) return;
  const now = new Date().toISOString();

  if (!ev.seriesId || scope.mode === 'series' || !scope.occurrenceDate) {
    // Cập nhật trực tiếp (sự kiện đơn hoặc toàn bộ chuỗi qua anchor)
    const patch = patchMap(input);
    if (input.startDate !== undefined || input.startTime !== undefined || input.endDate !== undefined || input.endTime !== undefined || input.allDay !== undefined) {
      const merged: EventInput = {
        title: input.title ?? ev.title,
        startDate: input.startDate ?? ev.start.slice(0, 10),
        startTime: input.startTime ?? (ev.allDay ? '09:00' : ev.start.slice(11, 16)),
        endDate: input.endDate ?? ev.end.slice(0, 10),
        endTime: input.endTime ?? (ev.allDay ? '09:00' : ev.end.slice(11, 16)),
        allDay: input.allDay ?? ev.allDay,
        calendarKind: 'solar',
        reminders: input.reminders ?? ev.reminders,
        color: input.color ?? ev.color,
        categoryId: input.categoryId ?? ev.categoryId,
        location: input.location ?? ev.location,
        notes: input.notes ?? ev.notes,
      };
      // Với chuỗi: giữ nguyên ngày anchor (không dịch lần đầu khi chỉ sửa nội dung)
      if (ev.seriesId && input.startDate === undefined) {
        merged.startDate = ev.start.slice(0, 10);
        merged.endDate = ev.end.slice(0, 10);
      }
      const { start, end } = resolveInputRange(merged);
      patch.start = start;
      patch.end = end;
    }
    await db.events.update(eventId, { ...patch, updatedAt: now, dirty: true });
    const updated = await db.events.get(eventId);
    if (updated) {
      await saveReminderConfigs(updated);
      if (ev.seriesId) await db.eventSeries.update(ev.seriesId, { title: updated.title, updatedAt: now });
    }
    await enqueueEvent('update', eventId, null);
    notifyEventsChanged();
    return;
  }

  // Sửa MỘT lần xuất hiện: exception(modified) + sự kiện thay thế mới
  const series = await db.eventSeries.get(ev.seriesId);
  if (!series) return;
  const exception: EventException = {
    id: crypto.randomUUID(),
    seriesId: series.id,
    occurrenceDate: scope.occurrenceDate,
    type: 'modified',
    modifiedEventId: null,
    createdAt: now,
    updatedAt: now,
  };
  const replacement: EventInput = {
    title: input.title ?? ev.title,
    startDate: input.startDate ?? scope.occurrenceDate,
    startTime: input.startTime ?? (ev.allDay ? '09:00' : ev.start.slice(11, 16)),
    // LOG #067: anchor qua nửa đêm → end của replacement = ngày occurrence + offset anchor
    endDate:
      input.endDate ??
      (ev.allDay ? scope.occurrenceDate : addDaysISO(scope.occurrenceDate, dayOffsetBetween(ev.start, ev.end))),
    endTime: input.endTime ?? (ev.allDay ? '09:00' : ev.end.slice(11, 16)),
    allDay: input.allDay ?? ev.allDay,
    calendarKind: 'solar',
    reminders: input.reminders ?? ev.reminders,
    color: input.color ?? ev.color,
    categoryId: input.categoryId ?? ev.categoryId,
    location: input.location ?? ev.location,
    notes: input.notes ?? ev.notes,
  };
  const { start, end } = resolveInputRange(replacement);
  const replacementId = crypto.randomUUID();
  const replacementEvent: CalendarEvent = {
    id: replacementId,
    calendarId: 'local',
    seriesId: null,
    title: replacement.title,
    start,
    end,
    allDay: replacement.allDay,
    timezone: ev.timezone,
    recurrenceRule: null,
    lunarRuleId: null,
    categoryId: replacement.categoryId,
    color: replacement.color,
    location: replacement.location,
    notes: replacement.notes,
    reminders: [...replacement.reminders],
    source: 'local',
    syncStatus: 'pending',
    dirty: true,
    deleted: false,
    createdAt: now,
    updatedAt: now,
  };
  exception.modifiedEventId = replacementId;
  exception.updatedAt = now;
  await db.eventExceptions.put(exception);
  await db.events.put(replacementEvent);
  await saveReminderConfigs(replacementEvent);
  await enqueueEvent('create', replacementId, null);
  notifyEventsChanged();
}

/** Xóa sự kiện. mode='single' với occurrence của chuỗi → exception(cancelled). */
export async function deleteEvent(
  eventId: string,
  scope: EditScope = { mode: 'series' },
): Promise<void> {
  const ev = await db.events.get(eventId);
  if (!ev) return;
  const now = new Date().toISOString();

  if (!ev.seriesId) {
    await db.events.update(eventId, { deleted: true, updatedAt: now, dirty: true });
    await cancelPendingJobsOfEvent(eventId);
    await enqueueEvent('delete', eventId, null);
    // 8.10: hoàn tác xóa = khôi phục đúng bản ghi trước khi xóa
    void logActivity('event', 'delete', ev.title, {
      type: 'restore_records',
      table: 'events',
      records: [{ ...ev, deleted: false }],
      seriesId: null,
    });
    notifyEventsChanged();
    return;
  }

  if (scope.mode === 'single' && scope.occurrenceDate) {
    const occDate: string = scope.occurrenceDate;
    const exception: EventException = {
      id: crypto.randomUUID(),
      seriesId: ev.seriesId,
      occurrenceDate: occDate,
      type: 'cancelled',
      modifiedEventId: null,
      createdAt: now,
      updatedAt: now,
    };
    await db.eventExceptions.put(exception);
    await db.reminderJobs
      .where('eventId')
      .equals(eventId)
      .filter((j) => j.state === 'pending' && j.fireAt.startsWith(occDate))
      .delete();
    notifyEventsChanged();
    return;
  }

  // Xóa toàn bộ chuỗi
  await db.eventSeries.update(ev.seriesId, { active: false, updatedAt: now });
  const anchors = await db.events.where('seriesId').equals(ev.seriesId).toArray();
  for (const a of anchors) {
    await db.events.update(a.id, { deleted: true, updatedAt: now, dirty: true });
    await cancelPendingJobsOfEvent(a.id);
    await enqueueEvent('delete', a.id, null);
  }
  // 8.10: hoàn tác xóa chuỗi = khôi phục anchors + bật lại series
  void logActivity('event', 'delete', `${ev.title} (chuỗi)`, {
    type: 'restore_records',
    table: 'events',
    records: anchors.map((a) => ({ ...a, deleted: false })),
    seriesId: ev.seriesId,
  });
  notifyEventsChanged();
}

/**
 * 8.2 Tách 1 lần lặp khỏi chuỗi (KI-006, §10.3 — LOG #041 duyệt):
 * lần đó thành sự kiện độc lập giữ nguyên nội dung; chuỗi ẩn lần đó qua
 * exception(modified) — cùng cơ chế "sửa một lần" nhưng không đổi gì nội dung.
 * Trả về id sự kiện mới (null nếu eventId không thuộc chuỗi).
 */
export async function splitOccurrenceFromSeries(
  eventId: string,
  occurrenceDate: string,
): Promise<string | null> {
  const ev = await db.events.get(eventId);
  if (!ev || !ev.seriesId) return null;
  const seriesId = ev.seriesId;
  const now = new Date().toISOString();

  const replacementId = crypto.randomUUID();
  const exception: EventException = {
    id: crypto.randomUUID(),
    seriesId,
    occurrenceDate,
    type: 'modified',
    modifiedEventId: replacementId,
    createdAt: now,
    updatedAt: now,
  };

  const startTime = ev.start.slice(11, 16);
  const endTime = ev.end.slice(11, 16);
  // LOG #067: anchor qua nửa đêm → bản thay thế giữ offset ngày (end = ngày occurrence + n)
  const splitDayOffset = ev.allDay ? 0 : dayOffsetBetween(ev.start, ev.end);
  const replacement: CalendarEvent = {
    ...ev,
    id: replacementId,
    seriesId: null,
    start: combineDateTime(occurrenceDate, ev.allDay ? '' : startTime),
    end: combineDateTime(addDaysISO(occurrenceDate, splitDayOffset), ev.allDay ? '' : endTime || startTime),
    recurrenceRule: null,
    lunarRuleId: null,
    source: 'local',
    syncStatus: 'pending',
    dirty: true,
    deleted: false,
    createdAt: now,
    updatedAt: now,
  };

  await db.eventExceptions.put(exception);
  await db.events.put(replacement);
  await saveReminderConfigs(replacement);
  await db.reminderJobs
    .where('eventId')
    .equals(eventId)
    .filter((j) => j.state === 'pending' && j.fireAt.startsWith(occurrenceDate))
    .delete();
  await enqueueEvent('create', replacementId, null);
  // 8.10: hoàn tác tách = xóa exception + xóa bản thay thế
  void logActivity('event', 'split', ev.title, {
    type: 'delete_exception',
    exceptionId: exception.id,
    replacementId,
  });
  notifyEventsChanged();
  return replacementId;
}

async function cancelPendingJobsOfEvent(eventId: string): Promise<void> {
  const jobs = await db.reminderJobs.where('eventId').equals(eventId).toArray();
  const pending = jobs.filter((j) => j.state === 'pending').map((j) => j.id);
  if (pending.length > 0) await db.reminderJobs.bulkDelete(pending);
}

/** Nhân bản sự kiện (8.6, §13.3): bản sao sự kiện ĐƠN cùng giờ/giữ màu+nhắc; trả id mới. */
export async function duplicateEvent(
  eventId: string,
  titleSuffix = ' (bản sao)',
  newStartDate?: string,
): Promise<string | null> {
  const orig = await db.events.get(eventId);
  if (!orig) return null;
  const now = new Date().toISOString();
  // LOG #067: giữ quan hệ end-quá-nửa-đêm khi dịch sang ngày mới
  const origDayOffset = orig.allDay || !newStartDate ? 0 : dayOffsetBetween(orig.start, orig.end);
  const shift = (iso: string): string => {
    if (!newStartDate) return iso;
    const d = new Date(iso.length === 10 ? `${iso}T09:00:00` : iso);
    if (Number.isNaN(d.getTime())) return iso;
    const nd = new Date(newStartDate);
    if (Number.isNaN(nd.getTime())) return iso;
    nd.setHours(d.getHours(), d.getMinutes(), 0, 0);
    if (iso !== orig.start && origDayOffset > 0 && iso.slice(0, 10) === orig.end.slice(0, 10)) {
      nd.setDate(nd.getDate() + origDayOffset); // end nằm ngày sau start → dịch cùng offset
    }
    const pad = (n: number): string => `${n}`.padStart(2, '0');
    if (iso.length === 10 && orig.allDay) {
      return `${nd.getFullYear()}-${pad(nd.getMonth() + 1)}-${pad(nd.getDate())}`;
    }
    return `${nd.getFullYear()}-${pad(nd.getMonth() + 1)}-${pad(nd.getDate())}T${pad(nd.getHours())}:${pad(nd.getMinutes())}:00`;
  };
  const copy: CalendarEvent = {
    ...orig,
    id: crypto.randomUUID(),
    seriesId: null,
    lunarRuleId: null,
    recurrenceRule: null,
    title: `${orig.title}${titleSuffix}`,
    start: shift(orig.start),
    end: orig.end ? shift(orig.end) : orig.end,
    source: 'local',
    syncStatus: 'pending',
    dirty: true,
    deleted: false,
    createdAt: now,
    updatedAt: now,
  };
  await db.events.put(copy);
  await saveReminderConfigs(copy);
  await enqueueEvent('create', copy.id, null);
  // 8.10: hoàn tác nhân bản = xóa mềm bản sao
  void logActivity('event', 'duplicate', copy.title, {
    type: 'soft_delete_events',
    eventIds: [copy.id],
  });
  notifyEventsChanged();
  return copy.id;
}

export interface EventConflict {
  id: string;
  title: string;
  start: string;
  end: string;
}

/**
 * Phát hiện lịch trùng (8.7, §13.3): các sự kiện active chồng lấn [start, end).
 * allDay chiếm trọn ngày (00:00–23:59). Trả tối đa 3 — đủ cho banner cảnh báo.
 */
export async function findConflicts(
  startISO: string,
  endISO: string,
  _allDay: boolean,
  excludeEventId?: string,
): Promise<EventConflict[]> {
  // ISO chỉ có ngày (10 ký tự) → quét TRỌN NGÀY 00:00–23:59; có giờ → dùng giờ thật.
  const parse = (iso: string, isEnd: boolean): number => {
    if (iso.length === 10) return new Date(`${iso}T${isEnd ? '23:59:59' : '00:00:00'}`).getTime();
    const d = new Date(iso);
    return d.getTime();
  };
  const s = parse(startISO, false);
  const e = parse(endISO || startISO, true);
  if (Number.isNaN(s) || Number.isNaN(e) || e < s) return [];
  const all = await db.events.toArray();
  const out: EventConflict[] = [];
  for (const ev of all) {
    if (ev.deleted || ev.id === excludeEventId) continue;
    const os = parse(ev.start, false);
    const oe = parse(ev.end || ev.start, true);
    if (Number.isNaN(os) || Number.isNaN(oe)) continue;
    if (os < e && oe > s) {
      out.push({ id: ev.id, title: ev.title, start: ev.start, end: ev.end });
      if (out.length >= 3) break;
    }
  }
  return out;
}
