/**
 * Google Sync Engine (P4-06 + P4-08, §7.2–7.6).
 * - Pull: fullSync lần đầu → incrementalSync (syncToken); 410 → full lại an toàn.
 * - Push: hàng đợi SyncQueue idempotent (§7.4).
 * - Chống vòng lặp: so sánh etag lần sync trước (§7.4).
 * - Xung đột: local dirty + Google đổi → SyncConflict, không ghi đè âm thầm (§7.5).
 * - Âm lịch: vật hóa occurrence + push từng ngày kèm metadata §9.6.
 * Test: unit test thay transport bằng setApiTransport (không gọi mạng thật).
 */

import { db } from '../../db/db';
import { notifyEventsChanged } from '../events/eventService';
import type {
  CalendarEvent,
  CalendarSource,
  EventSeries,
  GoogleSyncState,
  SyncConflict,
  SyncQueueItem,
} from '../../db/types';
import { parseSolarRule, serializeSolarRule, type SolarRule } from '../../engines/recurrence/solar';
import { parseLunarRule } from '../../engines/recurrence/lunar';
import {
  deleteEvent as gDelete,
  insertEvent as gInsert,
  listCalendars as gListCalendars,
  listEvents as gListEvents,
  patchEvent as gPatch,
  type GoogleEvent,
} from '../google/googleApi';
import {
  deleteMapping,
  findMapping,
  findMappingByGoogleEvent,
  findMappingByOccurrenceKey,
  occurrenceExtendedProps,
  readOccurrenceProps,
  upsertMapping,
  APP_ID,
} from '../google/mapping';
import { buildRrule, parseRrule } from '../google/rrule';
import { materializeSeries, SYNC_WINDOW_MONTHS_FORWARD } from './materialize';

const nowIso = (): string => new Date().toISOString();

function pad2(n: number): string {
  return `${n}`.padStart(2, '0');
}

export function isoDay(d: Date): string {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

function timeMinIso(now = new Date()): string {
  const d = new Date(now.getFullYear(), now.getMonth() - 12, 1);
  return `${isoDay(d)}T00:00:00Z`;
}

function timeMaxIso(now = new Date()): string {
  const d = new Date(now.getFullYear(), now.getMonth() + SYNC_WINDOW_MONTHS_FORWARD + 1, 0);
  return `${isoDay(d)}T23:59:59Z`;
}

/* ===================== CONNECT (§7.2) ===================== */

export interface ConnectResult {
  accountId: string;
  calendars: CalendarSource[];
}

/** Kết nối Google: token → CalendarList → calendarSources + googleSyncStates. */
export async function connectGoogle(token: string): Promise<ConnectResult> {
  const calList = await gListCalendars(token);
  const primary = calList.find((c) => c.primary === true);
  const accountId = primary?.id ?? 'google:unknown';
  const sources: CalendarSource[] = [];
  for (const cal of calList) {
    const existing = await db.calendarSources.where('externalId').equals(cal.id).first();
    const row: CalendarSource = {
      id: existing?.id ?? crypto.randomUUID(),
      type: 'google',
      externalId: cal.id,
      name: cal.summary ?? '(không tên)',
      color: cal.backgroundColor ?? existing?.color ?? '#2563EB',
      visible: cal.primary === true || existing?.visible === true,
      sortOrder: existing?.sortOrder ?? (cal.primary ? 0 : 10),
      createdAt: existing?.createdAt ?? nowIso(),
    };
    await db.calendarSources.put(row);
    sources.push(row);
  }
  // Tạo state sync cho mọi lịch + ghi nhận tài khoản (không lưu token — ADR-003)
  const existingAccount = await db.googleAccounts.get(accountId);
  if (!existingAccount) {
    await db.googleAccounts.put({
      id: accountId,
      email: accountId,
      displayName: primary?.summary ?? accountId,
      connectedAt: nowIso(),
    });
  }
  for (const src of sources) {
    if (!src.externalId) continue;
    const state = await db.googleSyncStates.get(src.externalId);
    if (!state) {
      const st: GoogleSyncState = {
        calendarId: src.externalId,
        accountId,
        nextSyncToken: null,
        lastFullSyncAt: null,
        lastIncrementalSyncAt: null,
      };
      await db.googleSyncStates.put(st);
    }
  }
  return { accountId, calendars: sources };
}

/* ===================== PULL (§7.3) ===================== */

export interface PullResult {
  calendarId: string;
  mode: 'full' | 'incremental';
  applied: number;
  skipped: number;
}

export async function pullCalendar(token: string, calendarId: string): Promise<PullResult> {
  const now = new Date();
  const state = await db.googleSyncStates.get(calendarId);
  if (state?.nextSyncToken) {
    try {
      return await pullLoop(token, calendarId, { syncToken: state.nextSyncToken }, 'incremental');
    } catch (err) {
      if (err instanceof Error && (err as { status?: number }).status === 410) {
        // syncToken hết hạn (GOOGLE_GONE) → full sync lại an toàn (§7.3)
        return pullLoop(token, calendarId, { timeMin: timeMinIso(now), timeMax: timeMaxIso(now) }, 'full');
      }
      throw err;
    }
  }
  return pullLoop(token, calendarId, { timeMin: timeMinIso(now), timeMax: timeMaxIso(now) }, 'full');
}

async function pullLoop(
  token: string,
  calendarId: string,
  params: { syncToken?: string; timeMin?: string; timeMax?: string },
  mode: 'full' | 'incremental',
): Promise<PullResult> {
  let pageToken: string | undefined;
  let nextSyncToken: string | null = null;
  let applied = 0;
  let skipped = 0;

  // Pagination đầy đủ; chỉ lưu nextSyncToken SAU khi xử lý xong toàn bộ (§7.3)
  for (;;) {
    const page = await gListEvents(token, calendarId, { ...params, pageToken });
    for (const gEvent of page.items) {
      const r = await applyGoogleEvent(gEvent, calendarId);
      if (r === 'applied') applied++;
      else skipped++;
    }
    pageToken = page.nextPageToken;
    if (page.nextSyncToken) nextSyncToken = page.nextSyncToken;
    if (!pageToken) break;
  }

  const prev = await db.googleSyncStates.get(calendarId);
  const state: GoogleSyncState = {
    calendarId,
    accountId: prev?.accountId ?? 'google:unknown',
    nextSyncToken,
    lastFullSyncAt: mode === 'full' ? nowIso() : (prev?.lastFullSyncAt ?? null),
    lastIncrementalSyncAt: mode === 'incremental' ? nowIso() : (prev?.lastIncrementalSyncAt ?? null),
  };
  await db.googleSyncStates.put(state);
  return { calendarId, mode, applied, skipped };
}

type ApplyResult = 'applied' | 'skipped';

/**
 * So 2 mốc giờ theo WALL-CLOCK (giờ địa phương ghi trong chuỗi), KHÔNG so
 * getTime — Google dateTime luôn có offset (RFC3339) còn local "T02:30" thì
 * không: so getTime sai trên thiết bị khác múi giờ (CI UTC: lệch 7h → KHÔNG
 * match → vẫn tạo bản sao — chính là lỗi còn sót của LOG #048).
 */
export function sameMoment(a: string | undefined, b: string): boolean {
  if (!a) return false;
  const m = /^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})/.exec(a);
  if (!m) return false;
  return m[1] === b.slice(0, 10) && m[2] === b.slice(11, 16);
}

/**
 * LOG #049: tìm row local trùng nội dung (title + allDay + start + end) với
 * Google event LEGACY (không appLocalId). Chỉ ghép khi: row chưa dirty
 * (không bẻ nhầm bản đang sửa) và chưa có mapping nào trỏ đi.
 */
export async function findLocalDuplicateOf(
  gEvent: GoogleEvent,
  calendarId: string,
): Promise<CalendarEvent | undefined> {
  const title = gEvent.summary;
  if (!title) return undefined;
  const allDay = Boolean(gEvent.start?.date);
  const gs = allDay ? gEvent.start?.date : gEvent.start?.dateTime;
  const ge = allDay ? gEvent.end?.date ?? gEvent.start?.date : gEvent.end?.dateTime ?? gEvent.start?.dateTime;
  if (!gs) return undefined;
  const rows = await db.events
    .filter((e) => !e.deleted && !e.dirty && e.title === title && e.allDay === allDay)
    .toArray();
  for (const e of rows) {
    if (allDay) {
      if (e.start === gs && e.end === ge && !(await findMapping(e.id, calendarId))) return e;
    } else if (sameMoment(gs, e.start) && sameMoment(ge, e.end) && !(await findMapping(e.id, calendarId))) {
      return e;
    }
  }
  return undefined;
}

/** Áp dụng 1 Google Event vào local — idempotent, chống vòng lặp (§7.4). */
export async function applyGoogleEvent(gEvent: GoogleEvent, calendarId: string): Promise<ApplyResult> {
  const googleEventId = gEvent.id;
  if (!googleEventId) return 'skipped';

  const mapping = await findMappingByGoogleEvent(calendarId, googleEventId);

  // Xóa từ Google (showDeleted=true → status='cancelled')
  if (gEvent.status === 'cancelled') {
    if (!mapping) return 'skipped';
    if (mapping.lunarOccurrenceKey && mapping.localSeriesId) {
      // Hủy 1 occurrence âm lịch, KHÔNG xóa cả chuỗi (§9.6)
      const occ = await db.eventOccurrences
        .where('[seriesId+occurrenceKey]')
        .equals([mapping.localSeriesId, mapping.lunarOccurrenceKey])
        .first();
      if (occ) await db.eventOccurrences.update(occ.id, { status: 'cancelled' });
    } else {
      const local = await db.events.get(mapping.localEventId);
      if (local && !local.deleted) {
        await db.events.put({ ...local, deleted: true, syncStatus: 'synced', dirty: false, updatedAt: nowIso() });
      }
    }
    await deleteMapping(mapping.id);
    return 'applied';
  }

  const props = readOccurrenceProps(gEvent);

  // Occurrence âm lịch từ thiết bị khác (§9.6): khớp theo lunarOccurrenceKey
  if (!mapping && props.appId === APP_ID && props.occurrenceKey) {
    const byKey = await findMappingByOccurrenceKey(calendarId, props.occurrenceKey);
    if (byKey) {
      const changed = await markOccurrenceSynced(byKey, gEvent, calendarId);
      return changed ? 'applied' : 'skipped';
    }
    // Series chưa có cục bộ → bỏ qua (giới hạn v1: chuỗi âm không lan thiết bị mới)
    return 'skipped';
  }

  if (!mapping) {
    // Instance lẻ của recurring (không có metadata app) → đã có master, bỏ qua
    if (gEvent.originalStart !== undefined || (gEvent.recurrence === undefined && props.localSeriesId)) {
      return 'skipped';
    }
    // LOG #048: Google event do chính app push (thiết bị khác) — mappings là
    // device-local nên pull trên máy thiếu mapping trước đây TẠO BẢN SAO
    // (ND báo: kéo block sinh thêm khối giống hệt). Row local đã về máy này
    // qua RT → nối mapping theo appLocalId thay vì tạo mới (§7.4 đúng nghĩa).
    if (props.appId === APP_ID && props.appLocalId) {
      const local = await db.events.get(props.appLocalId);
      if (local && !local.deleted) {
        await upsertMapping({
          localEventId: local.id,
          googleCalendarId: calendarId,
          googleEventId,
          etag: gEvent.etag ?? null,
          appId: APP_ID,
          localSeriesId: props.localSeriesId ?? local.seriesId,
          lunarOccurrenceKey: null,
          ruleVersion: props.ruleVersion,
        });
        return 'applied';
      }
    }
    // LOG #049: G-event LEGACY (insert trước 1.1.2, không có appLocalId) vẫn
    // rơi xuống đây trên máy thiếu mapping → tạo bản sao lần nữa. Match nội
    // dung (title + start + end) với row local sẵn có, chưa dirty, chưa có
    // mapping → nối mapping thay vì tạo (an toàn: chỉ ghép khi trùng cả 3).
    const dup = await findLocalDuplicateOf(gEvent, calendarId);
    if (dup) {
      await upsertMapping({
        localEventId: dup.id,
        googleCalendarId: calendarId,
        googleEventId,
        etag: gEvent.etag ?? null,
        appId: props.appId ?? APP_ID,
        localSeriesId: dup.seriesId,
        lunarOccurrenceKey: null,
        ruleVersion: props.ruleVersion,
      });
      return 'applied';
    }
    await createLocalFromGoogle(gEvent, calendarId);
    return 'applied';
  }

  const local = await db.events.get(mapping.localEventId);
  if (!local || local.deleted) return 'skipped';

  // Chống vòng lặp: etag không đổi so với lần sync trước → bỏ qua (§7.4)
  if (mapping.etag && gEvent.etag && mapping.etag === gEvent.etag) return 'skipped';

  // Xung đột: local có thay đổi chưa push → ghi conflict, không ghi đè (§7.5)
  if (local.dirty) {
    await recordConflict(local, gEvent, calendarId);
    return 'skipped';
  }

  const changed = applyGoogleFields(local, gEvent);
  await upsertMapping({
    localEventId: local.id,
    googleCalendarId: calendarId,
    googleEventId,
    etag: gEvent.etag ?? null,
    appId: props.appId ?? APP_ID,
    localSeriesId: props.localSeriesId ?? mapping.localSeriesId,
    lunarOccurrenceKey: props.occurrenceKey ?? mapping.lunarOccurrenceKey,
    ruleVersion: props.ruleVersion ?? mapping.ruleVersion,
  });
  if (!changed) return 'skipped';
  await db.events.put(local);
  return 'applied';
}

/** Occurrence đã biết mapping: chỉ cập nhật etag/trạng thái (idempotent). */
async function markOccurrenceSynced(
  mapping: {
    id: string;
    localEventId: string;
    localSeriesId: string | null;
    lunarOccurrenceKey: string | null;
    ruleVersion: number | null;
    etag: string | null;
  },
  gEvent: GoogleEvent,
  calendarId: string,
): Promise<boolean> {
  if (mapping.etag && gEvent.etag && mapping.etag === gEvent.etag) return false;
  if (mapping.localSeriesId && mapping.lunarOccurrenceKey) {
    const occ = await db.eventOccurrences
      .where('[seriesId+occurrenceKey]')
      .equals([mapping.localSeriesId, mapping.lunarOccurrenceKey])
      .first();
    if (occ && occ.status === 'planned') await db.eventOccurrences.update(occ.id, { status: 'synced' });
  }
  await upsertMapping({
    localEventId: mapping.localEventId,
    googleCalendarId: calendarId,
    googleEventId: gEvent.id ?? '',
    etag: gEvent.etag ?? null,
    appId: APP_ID,
    localSeriesId: mapping.localSeriesId,
    lunarOccurrenceKey: mapping.lunarOccurrenceKey,
    ruleVersion: mapping.ruleVersion,
  });
  return true;
}

/** Ghi đè trường local từ Google Event; trả true nếu có thay đổi thật. */
function applyGoogleFields(local: CalendarEvent, gEvent: GoogleEvent): boolean {
  const title = gEvent.summary ?? local.title;
  const location = gEvent.location ?? null;
  const notes = gEvent.description ?? null;
  let start = local.start;
  let end = local.end;
  let allDay = local.allDay;
  if (gEvent.start?.date) {
    allDay = true;
    start = gEvent.start.date;
    end = gEvent.end?.date ?? gEvent.start.date;
  } else if (gEvent.start?.dateTime) {
    allDay = false;
    start = gEvent.start.dateTime;
    end = gEvent.end?.dateTime ?? gEvent.start.dateTime;
  }
  const changed =
    title !== local.title ||
    start !== local.start ||
    end !== local.end ||
    allDay !== local.allDay ||
    location !== local.location ||
    notes !== local.notes;
  if (changed) {
    local.title = title;
    local.location = location;
    local.notes = notes;
    local.start = start;
    local.end = end;
    local.allDay = allDay;
    local.updatedAt = nowIso();
    local.syncStatus = 'synced';
    local.dirty = false;
  }
  return changed;
}

async function createLocalFromGoogle(gEvent: GoogleEvent, calendarId: string): Promise<void> {
  const googleEventId = gEvent.id ?? crypto.randomUUID();
  const props = readOccurrenceProps(gEvent);

  const isRecurring = Array.isArray(gEvent.recurrence) && gEvent.recurrence.length > 0;
  let seriesId: string | null = null;
  let recurrenceRule: string | null = null;

  if (isRecurring) {
    const parsed = parseRrule(gEvent.recurrence);
    if (parsed && parsed.exact) {
      seriesId = crypto.randomUUID();
      const series: EventSeries = {
        id: seriesId,
        title: gEvent.summary ?? '(không tiêu đề)',
        ruleType: 'solar',
        rule: serializeSolarRule(parsed.rule as SolarRule),
        ruleVersion: 1,
        active: true,
        createdAt: nowIso(),
        updatedAt: nowIso(),
      };
      await db.eventSeries.put(series);
      recurrenceRule = series.rule;
    } else {
      // RRULE ngoài subset (google-raw): lưu metadata raw; hiển thị v1 chỉ lấy
      // lần đầu (instance pull đầy đủ để làm sau — ghi KI).
      await db.appMetadata.put({
        key: `googleRawSeries:${googleEventId}`,
        value: gEvent.recurrence ?? [],
      });
    }
  }

  const allDay = Boolean(gEvent.start?.date);
  const start = gEvent.start?.date ?? gEvent.start?.dateTime ?? nowIso();
  const end = gEvent.end?.date ?? gEvent.end?.dateTime ?? start;

  const event: CalendarEvent = {
    id: crypto.randomUUID(),
    calendarId,
    seriesId,
    title: gEvent.summary ?? '(không tiêu đề)',
    start,
    end,
    allDay,
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Ho_Chi_Minh',
    recurrenceRule,
    lunarRuleId: null,
    categoryId: null,
    color: null,
    location: gEvent.location ?? null,
    notes: gEvent.description ?? null,
    reminders: [], // sự kiện Google: nhắc do Google app phụ trách (D-08)
    source: 'google',
    syncStatus: 'synced',
    dirty: false,
    deleted: false,
    createdAt: nowIso(),
    updatedAt: gEvent.updated ?? nowIso(),
  };
  await db.events.put(event);

  await upsertMapping({
    localEventId: event.id,
    googleCalendarId: calendarId,
    googleEventId,
    etag: gEvent.etag ?? null,
    appId: props.appId ?? APP_ID,
    localSeriesId: seriesId,
    lunarOccurrenceKey: props.occurrenceKey,
    ruleVersion: props.ruleVersion,
  });
}

async function recordConflict(local: CalendarEvent, gEvent: GoogleEvent, calendarId: string): Promise<void> {
  const googleEventId = gEvent.id ?? '';
  const existing = await db.syncConflicts
    .where('localEventId')
    .equals(local.id)
    .filter((c) => c.state === 'open' && c.googleEventId === googleEventId)
    .first();
  if (existing) return; // đã có conflict đang mở cho cặp này
  const conflict: SyncConflict = {
    id: crypto.randomUUID(),
    localEventId: local.id,
    googleCalendarId: calendarId,
    googleEventId,
    localSnapshot: { ...local },
    googleSnapshot: { ...gEvent },
    state: 'open',
    createdAt: nowIso(),
    resolvedAt: null,
  };
  await db.syncConflicts.add(conflict);
  await db.events.put({ ...local, syncStatus: 'conflict' });
}

/**
 * LOG #048: dọn bản sao do pull tạo trước khi có fix (mappings device-local —
 * thiết bị kia pull Google event của app → createLocalFromGoogle → RT lan
 * ngược thành 2 khối giống hệt). An toàn: chỉ xóa mềm bản copy khi nhóm
 * (title+start+end+allDay) có bản source='local' chính thống; bản copy nhận
 * diện source='google' + dirty=false + synced. Trả số bản đã xóa mềm.
 */
export async function dedupeGoogleCopies(): Promise<number> {
  const all = await db.events.filter((e) => !e.deleted && !!e.title).toArray();
  const groups = new Map<string, CalendarEvent[]>();
  for (const ev of all) {
    const key = `${ev.title}\n${ev.allDay ? 'A' : 'T'}\n${ev.start}\n${ev.end}`;
    const g = groups.get(key);
    if (g) g.push(ev);
    else groups.set(key, [ev]);
  }
  const now = nowIso();
  let removed = 0;
  for (const g of groups.values()) {
    if (g.length < 2) continue;
    const locals = g.filter((e) => e.source === 'local');
    if (locals.length === 0) continue;
    const copies = g.filter(
      (e) => e.source === 'google' && e.dirty === false && e.syncStatus === 'synced',
    );
    for (const copy of copies) {
      await db.events.update(copy.id, { deleted: true, dirty: true, updatedAt: now });
      removed++;
    }
  }
  if (removed > 0) notifyEventsChanged();
  return removed;
}

/* ===================== PUSH QUEUE (§7.6) ===================== */

export interface PushResult {
  processed: number;
  failed: number;
  remaining: number;
}

/** Hook UI đăng ký (syncBridge dùng để lên lịch auto-sync sau mutation). */
let queueChangedCb: (() => void) | null = null;
export function setQueueChangedCallback(cb: (() => void) | null): void {
  queueChangedCb = cb;
}

/** Đưa thay đổi sự kiện local vào hàng đợi. Idempotent: gộp op liên tiếp. */
export async function enqueueEvent(op: SyncQueueItem['op'], entityId: string, payload: unknown): Promise<void> {
  const existing = await db.syncQueue.where('entityId').equals(entityId).toArray();
  const last = existing.sort((a, b) => (b.seq ?? 0) - (a.seq ?? 0))[0];
  if (last && last.op !== 'delete' && op !== 'delete') {
    await db.syncQueue.update(last.seq!, { op, payload, lastError: null });
    queueChangedCb?.();
    return;
  }
  if (last && last.op === 'delete' && op === 'delete') return; // đã chờ xóa
  await db.syncQueue.add({
    op,
    entityType: 'event',
    entityId,
    payload,
    attempts: 0,
    lastError: null,
    createdAt: nowIso(),
  });
  queueChangedCb?.();
}

/** Xử lý hàng đợi: push local → Google. Offline/5xx → dừng, giữ item retry sau. */
export async function drainQueue(token: string, calendarId: string): Promise<PushResult> {
  const items = await db.syncQueue.orderBy('seq').toArray();
  let processed = 0;
  let failed = 0;

  for (const item of items) {
    if (item.entityType !== 'event') continue;
    try {
      await pushQueueItem(token, calendarId, item);
      await db.syncQueue.delete(item.seq!);
      processed++;
    } catch (err) {
      const status = err instanceof Error && 'status' in err ? ((err as { status?: number }).status ?? 0) : 0;
      const attempts = item.attempts + 1;
      const lastError = err instanceof Error ? err.message : String(err);
      if (status === 404 || status === 410) {
        // Google đã không còn đối tượng — bỏ item (an toàn: pull sẽ kéo lại)
        await db.syncQueue.delete(item.seq!);
        processed++;
      } else if (status === 0 || status >= 500) {
        // offline / lỗi server → dừng cả lượt, giữ item
        await db.syncQueue.update(item.seq!, { attempts, lastError });
        failed++;
        break;
      } else {
        // lỗi dữ liệu (4xx) — tăng attempts, sau 5 lần đánh dấu failed để ND thấy
        await db.syncQueue.update(item.seq!, { attempts, lastError });
        if (attempts >= 5) {
          await db.events.update(item.entityId, { syncStatus: 'failed' });
          await db.syncQueue.delete(item.seq!);
        }
        failed++;
      }
    }
  }

  const remaining = await db.syncQueue.count();
  return { processed, failed, remaining };
}

async function pushQueueItem(token: string, calendarId: string, item: SyncQueueItem): Promise<void> {
  const local = await db.events.get(item.entityId);

  if (item.op === 'delete') {
    // Chuỗi âm: xóa mappings của TẤT CẢ occurrence (anchor dùng chung localEventId)
    if (local?.seriesId) {
      const series = await db.eventSeries.get(local.seriesId);
      if (series?.ruleType === 'lunar') {
        const occMappings = await db.eventExternalMappings
          .where('localEventId')
          .equals(local.id)
          .filter((m) => m.localSeriesId === series.id && m.lunarOccurrenceKey !== null)
          .toArray();
        for (const m of occMappings) {
          await gDelete(token, calendarId, m.googleEventId);
          await deleteMapping(m.id);
        }
        return;
      }
    }
    const mapping = await findMapping(item.entityId, calendarId);
    if (mapping?.googleEventId) {
      await gDelete(token, calendarId, mapping.googleEventId);
      await deleteMapping(mapping.id);
    }
    return;
  }

  if (!local || local.deleted) return;

  // Chuỗi âm lịch: vật hóa + push từng occurrence (§9.6)
  if (local.seriesId) {
    const series = await db.eventSeries.get(local.seriesId);
    if (!series) return;
    if (series.ruleType === 'lunar') {
      await pushLunarSeries(token, calendarId, series);
      return;
    }
    await pushSolarSeries(token, calendarId, local, series);
    return;
  }

  const mapping = await findMapping(local.id, calendarId);
  const body = localToGoogleEvent(local);

  if (item.op === 'create') {
    if (mapping) return; // idempotent (§7.4)
    const created = await gInsert(token, calendarId, body);
    await finishPush(local, calendarId, created.id ?? '', created.etag ?? null);
    return;
  }

  // update: chưa có trên Google → tạo mới; có → patch
  if (!mapping?.googleEventId) {
    const created = await gInsert(token, calendarId, body);
    await finishPush(local, calendarId, created.id ?? '', created.etag ?? null);
  } else {
    const updated = await gPatch(token, calendarId, mapping.googleEventId, body);
    await finishPush(local, calendarId, mapping.googleEventId, updated.etag ?? null);
  }
}

async function finishPush(
  local: CalendarEvent,
  calendarId: string,
  googleEventId: string,
  etag: string | null,
): Promise<void> {
  const ruleVersion = local.seriesId
    ? ((await db.eventSeries.get(local.seriesId))?.ruleVersion ?? null)
    : null;
  await upsertMapping({
    localEventId: local.id,
    googleCalendarId: calendarId,
    googleEventId,
    etag,
    appId: APP_ID,
    localSeriesId: local.seriesId,
    lunarOccurrenceKey: null,
    ruleVersion,
  });
  await db.events.update(local.id, { syncStatus: 'synced', dirty: false, updatedAt: nowIso() });
}

/** Chuỗi âm → các occurrence riêng trên Google kèm metadata §9.6. */
async function pushLunarSeries(token: string, calendarId: string, series: EventSeries): Promise<void> {
  const occurrences = await materializeSeries(series);
  const anchor = await db.events.where('seriesId').equals(series.id).first();
  const lunarRule = parseLunarRule(series.rule);

  for (const occ of occurrences) {
    if (occ.status === 'cancelled') {
      const mapping = await findMappingByOccurrenceKey(calendarId, occ.occurrenceKey);
      if (mapping) {
        await gDelete(token, calendarId, mapping.googleEventId);
        await deleteMapping(mapping.id);
      }
      continue;
    }
    const mapping = await findMappingByOccurrenceKey(calendarId, occ.occurrenceKey);
    if (mapping) continue; // idempotent (§7.4)
    const body: GoogleEvent = {
      summary: anchor?.title ?? series.title,
      location: anchor?.location ?? undefined,
      description: anchor?.notes ?? undefined,
      start: { date: occ.date },
      end: { date: addDaysIso(occ.date, 1) }, // Google end.date exclusive
      extendedProperties: occurrenceExtendedProps({
        localSeriesId: series.id,
        occurrenceKey: occ.occurrenceKey,
        ruleVersion: series.ruleVersion,
        lunar: lunarRule
          ? { day: lunarRule.lunarDay, month: lunarRule.lunarMonth, leap: lunarRule.isLeapMonth }
          : null,
      }),
    };
    const created = await gInsert(token, calendarId, body);
    await upsertMapping({
      localEventId: anchor?.id ?? occ.id,
      googleCalendarId: calendarId,
      googleEventId: created.id ?? '',
      etag: created.etag ?? null,
      appId: APP_ID,
      localSeriesId: series.id,
      lunarOccurrenceKey: occ.occurrenceKey,
      ruleVersion: series.ruleVersion,
    });
    await db.eventOccurrences.update(occ.id, { status: 'synced' });
  }
  if (anchor) await db.events.update(anchor.id, { syncStatus: 'synced', dirty: false });
}

/** Chuỗi dương → 1 sự kiện recurring Google (RRULE). */
async function pushSolarSeries(
  token: string,
  calendarId: string,
  anchor: CalendarEvent,
  series: EventSeries,
): Promise<void> {
  const rule = parseSolarRule(series.rule);
  if (!rule) return;
  const mapping = await findMapping(anchor.id, calendarId);
  const body: GoogleEvent = {
    summary: anchor.title,
    location: anchor.location ?? undefined,
    description: anchor.notes ?? undefined,
    start: anchor.allDay ? { date: anchor.start.slice(0, 10) } : { dateTime: toRfc3339(anchor.start) },
    end: anchor.allDay ? { date: anchor.end.slice(0, 10) } : { dateTime: toRfc3339(anchor.end) },
    recurrence: buildRrule(rule),
    extendedProperties: {
      private: {
        appId: APP_ID,
        appLocalId: anchor.id,
        localSeriesId: series.id,
        ruleVersion: String(series.ruleVersion),
      },
    },
  };
  if (mapping?.googleEventId) {
    const updated = await gPatch(token, calendarId, mapping.googleEventId, body);
    await upsertMapping({
      localEventId: anchor.id,
      googleCalendarId: calendarId,
      googleEventId: mapping.googleEventId,
      etag: updated.etag ?? null,
      appId: APP_ID,
      localSeriesId: series.id,
      lunarOccurrenceKey: null,
      ruleVersion: series.ruleVersion,
    });
  } else {
    const created = await gInsert(token, calendarId, body);
    await upsertMapping({
      localEventId: anchor.id,
      googleCalendarId: calendarId,
      googleEventId: created.id ?? '',
      etag: created.etag ?? null,
      appId: APP_ID,
      localSeriesId: series.id,
      lunarOccurrenceKey: null,
      ruleVersion: series.ruleVersion,
    });
  }
  await db.events.update(anchor.id, { syncStatus: 'synced', dirty: false, updatedAt: nowIso() });
}

/** Bù giây + múi giờ thiết bị để dateTime đạt RFC3339 (Google API yêu cầu có giây và offset/Z). */
export function toRfc3339(localIso: string): string {
  let s = localIso;
  if (/T\d{2}:\d{2}$/.test(s)) s += ':00';
  if (/Z$|[+-]\d{2}:\d{2}$/.test(s)) return s;
  const d = new Date(s);
  if (Number.isNaN(d.getTime())) return s;
  const off = -d.getTimezoneOffset();
  const sign = off >= 0 ? '+' : '-';
  const oh = String(Math.floor(Math.abs(off) / 60)).padStart(2, '0');
  const om = String(Math.abs(off) % 60).padStart(2, '0');
  return `${s}${sign}${oh}:${om}`;
}

function localToGoogleEvent(local: CalendarEvent): GoogleEvent {
  return {
    summary: local.title,
    location: local.location ?? undefined,
    description: local.notes ?? undefined,
    start: local.allDay ? { date: local.start.slice(0, 10) } : { dateTime: toRfc3339(local.start) },
    end: local.allDay ? { date: local.end.slice(0, 10) } : { dateTime: toRfc3339(local.end) },
    // LOG #048: metadata app để thiết bị khác pull nhận diện (nối mapping,
    // không tạo bản sao — mappings device-local, row data đi qua RT).
    extendedProperties: { private: { appId: APP_ID, appLocalId: local.id } },
  };
}

function addDaysIso(iso: string, days: number): string {
  const d = new Date(`${iso}T12:00:00`);
  d.setDate(d.getDate() + days);
  return isoDay(d);
}

/* ===================== ORCHESTRATION (§7.6) ===================== */

export interface SyncAllResult {
  pulled: number;
  pushed: number;
  failed: number;
  errors: string[];
}

export interface SyncAllOptions {
  /**
   * Sync thủ công (ND bấm "Đồng bộ ngay"): thử lại cả sự kiện đã đánh dấu
   * 'failed' và reset số lần thử. Auto-sync (mở app/online) KHÔNG retry
   * 'failed' để tránh lặp lỗi dữ liệu vô hạn (§7.6 retry có kiểm soát).
   */
  manual?: boolean;
}

/** Đồng bộ mọi lịch Google visible: pull từng lịch + drain queue. */
export async function syncAll(token: string, opts: SyncAllOptions = {}): Promise<SyncAllResult> {
  const result: SyncAllResult = { pulled: 0, pushed: 0, failed: 0, errors: [] };
  const sources = await db.calendarSources.where('type').equals('google').toArray();
  const enabled = sources.filter((s) => s.visible && s.externalId);
  for (const src of enabled) {
    try {
      const pull = await pullCalendar(token, src.externalId!);
      result.pulled += pull.applied;
    } catch (err) {
      result.failed++;
      result.errors.push(`pull ${src.name}: ${err instanceof Error ? err.message : String(err)}`);
    }
  }
  // Khôi phục op từ trạng thái nguồn (DB là nguồn sự thật, queue chỉ tối ưu):
  // mọi sự kiện dirty chưa lên queue sẽ được đưa vào lại — bắt các item bị
  // mất sau khi drain đánh dấu 'failed' hoặc app bị đóng giữa chừng.
  const dirty = await db.events.filter((e) => e.dirty && !e.deleted).toArray();
  for (const ev of dirty) {
    if (!opts.manual && ev.syncStatus === 'failed') continue;
    await enqueueEvent('update', ev.id, null);
  }
  if (opts.manual) {
    const items = await db.syncQueue.toArray();
    for (const item of items) {
      if (item.attempts > 0 || item.lastError) {
        await db.syncQueue.update(item.seq!, { attempts: 0, lastError: null });
      }
    }
  }
  // Push vào lịch chính (primary), nếu không có thì lịch Google đầu tiên
  const primary = enabled.find((s) => s.sortOrder === 0) ?? enabled[0];
  if (primary?.externalId) {
    const push = await drainQueue(token, primary.externalId);
    result.pushed = push.processed;
    result.failed += push.failed;
  }
  // 0.9.8: 5 trang mounted song song trong pager — sync ghi thẳng vào DB
  // (không qua eventService) nên phải phát sự kiện để các trang ẩn nạp lại.
  notifyEventsChanged();
  return result;
}

/* ===================== CONFLICT RESOLUTION (P4-08, §7.5) ===================== */

export type ConflictChoice = 'keep_local' | 'keep_remote' | 'keep_both';

export async function resolveConflict(
  conflictId: string,
  choice: ConflictChoice,
  token: string | null,
): Promise<void> {
  const conflict = await db.syncConflicts.get(conflictId);
  if (!conflict || conflict.state !== 'open') return;
  const local = await db.events.get(conflict.localEventId);

  if (choice === 'keep_local') {
    if (local && token) {
      const mapping = await findMapping(local.id, conflict.googleCalendarId);
      const body = localToGoogleEvent(local);
      if (mapping?.googleEventId) {
        const updated = await gPatch(token, conflict.googleCalendarId, mapping.googleEventId, body);
        await upsertMapping({
          localEventId: local.id,
          googleCalendarId: conflict.googleCalendarId,
          googleEventId: mapping.googleEventId,
          etag: updated.etag ?? null,
          appId: APP_ID,
          localSeriesId: local.seriesId,
          lunarOccurrenceKey: null,
          ruleVersion: null,
        });
      }
    }
    if (local) await db.events.update(local.id, { syncStatus: 'synced', dirty: false });
  } else if (choice === 'keep_remote') {
    const gEvent = conflict.googleSnapshot as GoogleEvent;
    if (local) {
      applyGoogleFields(local, gEvent);
      await db.events.update(local.id, { syncStatus: 'synced', dirty: false });
      const mapping = await findMapping(local.id, conflict.googleCalendarId);
      if (mapping) {
        await upsertMapping({
          localEventId: local.id,
          googleCalendarId: conflict.googleCalendarId,
          googleEventId: mapping.googleEventId,
          etag: gEvent.etag ?? null,
          appId: APP_ID,
          localSeriesId: local.seriesId,
          lunarOccurrenceKey: null,
          ruleVersion: null,
        });
      }
    }
  } else {
    // keep_both: giữ local như bản riêng (mất liên kết Google của bản này)
    if (local) await db.events.update(local.id, { syncStatus: 'local_only', dirty: false });
  }

  await db.syncConflicts.update(conflictId, {
    state: `resolved_${choice}`,
    resolvedAt: nowIso(),
  });
}

export async function openConflicts(): Promise<SyncConflict[]> {
  return db.syncConflicts.where('state').equals('open').toArray();
}
