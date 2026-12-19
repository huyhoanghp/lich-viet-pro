/**
 * RT Sync — đồng bộ đa thiết bị REALTIME qua Firestore (Phase 7, LOG #041
 * duyệt — Phương án A: Firestore từng bản ghi, ADR-008).
 *
 * Nguyên tắc:
 * - Firestore là KÊNH truyền (transport), IndexedDB vẫn là nguồn hiển thị (B-3).
 * - Path: users/{uid}/rt/{table}/{id} — doc = { p: payload, u: updatedAt, d: tombstone }.
 * - Last-write-wins theo chuỗi updatedAt (ISO) — máy nào sửa sau thắng (đã duyệt).
 * - PUSH: debounce sau notifyEventsChanged/updateSettings — quét bảng local so
 *   signature (updatedAt) với cache; khác mới ghi Firestore (không push mù).
 * - APPLY: onSnapshot docChanges — doc.u MỚI HƠN cache mới ghi vào Dexie →
 *   sau ghi cập nhật cache đúng signature đó → push quét lại sẽ bỏ qua
 *   (chống vòng lặp A→B→A). Tombstone task (d=1) → xóa local; xóa cục bộ
 *   task (hard delete) → rtRecordDeleted() ghi tombstone lên cloud.
 * - Phạm vi sync (bằng chứng điều tra LOG #041): events, eventSeries
 *   (rule âm nằm trong series.rule), eventExceptions, tasks, settings.
 *   LOG #045 (9A): thêm categories (Category CRUD đã có — last-write-wins
 *   theo updatedAt, xóa → tombstone). KHÔNG sync: lunarRules (bảng trống —
 *   chỉ seed), occurrences/jobs/mappings/queue (device-local, tạo lại từ
 *   engine).
 * - Auto backup cloud (cloudBackup) KHÔNG đụng — hai hệ chạy song song.
 */

import { db } from '../../db/db';
import type {
  AppSettings,
  CalendarEvent,
  DocProfile,
  EventCategory,
  EventException,
  EventSeries,
  MaintenanceRecord,
  Note,
  Notebook,
  RenewalRecord,
  Task,
 Milestone } from '../../db/types';
import { getCloudAccount } from '../cloud/cloudAuth';
import { getFirebaseRuntime } from '../cloud/firebase';

export type RtTable =
  | 'events'
  | 'series'
  | 'exceptions'
  | 'tasks'
  | 'categories'
  | 'settings'
  | 'notebooks'
  | 'notes'
  | 'docs'
  | 'doc_renewals'
  | 'doc_maintenances'
  | 'milestones';
export const RT_SETTINGS_ID = 'app';

/**
 * Firestore collection path BẮT BUỘC lẻ số segment — dùng `rt_{table}`
 * (3 segment: users/{uid}/rt_events) thay vì lồng `rt/{table}` (4 — invalid).
 */
export function rtCollectionName(table: RtTable): string {
  return `rt_${table}`;
}

/** Debounce push sau mutation. */
const PUSH_DEBOUNCE_MS = 2000;
/** Retry listener khi lỗi (mất mạng / quota). */
const LISTENER_RETRY_MS = 10_000;

export type RtState = 'off' | 'connecting' | 'on' | 'error';

export interface RtDoc {
  p: unknown;
  u: string;
  d?: number;
}

interface RtStatus {
  state: RtState;
  lastPushAt: string | null;
  lastApplyAt: string | null;
  error: string | null;
}

let status: RtStatus = { state: 'off', lastPushAt: null, lastApplyAt: null, error: null };
const statusSubs = new Set<(s: RtStatus) => void>();

/** signature đã biết của từng record (table → id → updatedAt). Trống = cloud có gì nhận nấy lúc init. */
const sigCache = new Map<RtTable, Map<string, string>>();
function sigOf(table: RtTable, id: string): string | undefined {
  return sigCache.get(table)?.get(id);
}
function sigSet(table: RtTable, id: string, u: string): void {
  let m = sigCache.get(table);
  if (!m) {
    m = new Map();
    sigCache.set(table, m);
  }
  m.set(id, u);
}

function setStatus(patch: Partial<RtStatus>): void {
  if (patch.error) console.warn('[rt-sync]', patch.error);
  status = { ...status, ...patch };
  for (const sub of statusSubs) sub(status);
}

export function getRtStatus(): RtStatus {
  return status;
}

export function subscribeRtStatus(sub: (s: RtStatus) => void): () => void {
  statusSubs.add(sub);
  return () => statusSubs.delete(sub);
}

/* ---------- Mapper thuần (unit test được) ---------- */

/** Chuỗi updatedAt dùng so sánh last-write-wins; thiếu → fallback createdAt → ''. */
export function rtSignatureOf(record: { updatedAt?: string | null; createdAt?: string | null }): string {
  return record.updatedAt ?? record.createdAt ?? '';
}

/** So sánh chuỗi ISO: đích đến có "mới hơn" không (chuỗi ISO cùng múi format so được). */
export function isNewer(remoteU: string, knownSig: string | undefined): boolean {
  if (knownSig === undefined) return true; // chưa biết → nhận (init snapshot)
  return remoteU > knownSig;
}

/**
 * MERGE settings khi nhận từ RT/cloud (LOG #043): settings là 1 hàng duy nhất
 * trộn cấu hình đa thiết bị (theme/font…) với dữ liệu THIẾT BỊ NHẬP —
 * googleClientId / googleAccountEmail. Thiết bị chưa nhập có hàng
 * googleClientId:null — put mù sẽ XÓA cấu hình Google của thiết bị đã cấu
 * hình (báo cáo ND 13/12: Cài đặt "Đã kết nối" nhưng tab Việc báo thiếu
 * Client ID). Remote null → giữ local; remote có giá trị → nhận.
 */
export function mergeSettingsOnApply<
  T extends { googleClientId?: string | null; googleAccountEmail?: string | null },
>(remote: T, local: Pick<T, 'googleClientId' | 'googleAccountEmail'> | undefined): T {
  return {
    ...remote,
    googleClientId: remote.googleClientId ?? local?.googleClientId ?? null,
    googleAccountEmail: remote.googleAccountEmail ?? local?.googleAccountEmail ?? null,
  };
}

export function toRtDoc(record: unknown, u: string, deleted = false): RtDoc {
  return { p: record, u, d: deleted ? 1 : 0 };
}

/* ---------- Firestore ops ---------- */

let unsubscribeFns: Array<() => void> = [];
let pushTimer: ReturnType<typeof setTimeout> | null = null;
let listenerRetryTimer: ReturnType<typeof setTimeout> | null = null;
let currentUid: string | null = null;
let starting = false;

/** Ghi tombstone khi xóa CỨNG bản ghi local (task) — máy khác biết mà xóa theo. */
export async function rtRecordDeleted(table: Exclude<RtTable, 'settings'>, id: string): Promise<void> {
  if (typeof window === 'undefined') return;
  try {
    const account = await getCloudAccount();
    if (!account) return;
    const { firestore } = await getFirebaseRuntime();
    const { doc, setDoc } = await import('firebase/firestore');
    const u = new Date().toISOString();
    await setDoc(
      doc(firestore as never, 'users', account.uid, rtCollectionName(table), id) as never,
      toRtDoc(null, u, true),
    );
    sigSet(table, id, u);
    void pushNow();
  } catch {
    /* im lặng — tombstone sẽ thử lại ở lần push kế */
  }
}

async function pushTableRecords(
  table:
    | 'events'
    | 'series'
    | 'exceptions'
    | 'tasks'
    | 'categories'
    | 'notebooks'
    | 'notes'
    | 'docs'
    | 'doc_renewals'
    | 'doc_maintenances'
    | 'milestones',
): Promise<void> {
  const account = await getCloudAccount();
  if (!account) return;
  const { firestore } = await getFirebaseRuntime();
  const { doc, writeBatch } = await import('firebase/firestore');

  const getRecords: Record<
    typeof table,
    () => Promise<
      Array<
        | CalendarEvent
        | EventSeries
        | EventException
        | Task
        | EventCategory
        | Notebook
        | Note
        | DocProfile
        | RenewalRecord
        | MaintenanceRecord
        | Milestone
      >
    >
  > = {
    events: () => db.events.toArray(),
    series: () => db.eventSeries.toArray(),
    exceptions: () => db.eventExceptions.toArray(),
    tasks: () => db.tasks.toArray(),
    categories: () => db.eventCategories.toArray(),
    notebooks: () => db.notebooks.toArray(),
    notes: () => db.notes.toArray(),
    docs: () => db.docProfiles.toArray(),
    doc_renewals: () => db.docRenewals.toArray(),
    doc_maintenances: () => db.docMaintenances.toArray(),
    milestones: () => db.milestones.toArray(),
  };
  const records = await getRecords[table]();
  const dirty = records.filter((r) => {
    const u = rtSignatureOf(r);
    if (!u) return false;
    return sigOf(table, r.id) !== u;
  });
  if (dirty.length === 0) return;

  const batch = writeBatch(firestore as never);
  // LOG #067: chỉ sigSet SAU khi commit thành công — offline commit fail → sig giữ cũ,
  // lần push sau (mutation kế / "Đồng bộ ngay") sẽ đẩy lại thay vì kẹt vĩnh viễn.
  const pushed: Array<{ id: string; u: string }> = [];
  for (const r of dirty.slice(0, 450)) {
    // trần batch 500 ops — slice an toàn
    const u = rtSignatureOf(r);
    const ref = doc(firestore as never, 'users', account.uid, rtCollectionName(table), r.id);
    batch.set(ref as never, toRtDoc(r, u) as never);
    pushed.push({ id: r.id, u });
  }
  await batch.commit();
  for (const p of pushed) sigSet(table, p.id, p.u);
  setStatus({ lastPushAt: new Date().toISOString() });
}

async function pushSettings(): Promise<void> {
  const account = await getCloudAccount();
  if (!account) return;
  const { firestore } = await getFirebaseRuntime();
  const { doc, setDoc } = await import('firebase/firestore');
  const s = await db.settings.get('app');
  if (!s) return;
  if (sigOf('settings', RT_SETTINGS_ID) === s.updatedAt) return;
  const ref = doc(firestore as never, 'users', account.uid, rtCollectionName('settings'), RT_SETTINGS_ID);
  await setDoc(ref as never, toRtDoc(s, s.updatedAt) as never);
  sigSet('settings', RT_SETTINGS_ID, s.updatedAt);
  setStatus({ lastPushAt: new Date().toISOString() });
}

/** Push ngay toàn bộ thay đổi (được debounce gọi / nút "Đồng bộ ngay" / E2E). */
export async function pushNow(): Promise<void> {
  if (typeof window === 'undefined') return;
  try {
    const account = await getCloudAccount();
    if (!account) return;
    await pushTableRecords('events');
    await pushTableRecords('series');
    await pushTableRecords('exceptions');
    await pushTableRecords('tasks');
    await pushTableRecords('categories');
    await pushTableRecords('notebooks');
    await pushTableRecords('notes');
    await pushTableRecords('docs');
    await pushTableRecords('doc_renewals');
    await pushTableRecords('doc_maintenances');
    await pushSettings();
    if (status.state === 'error' || status.state === 'connecting') setStatus({ state: 'on', error: null });
  } catch (err) {
    setStatus({ state: 'error', error: err instanceof Error ? err.message : String(err) });
  }
}

/** Debounce sau mutation — an toàn gọi bất kỳ đâu. */
export function scheduleRtPush(): void {
  if (typeof window === 'undefined') return;
  if (pushTimer) clearTimeout(pushTimer);
  pushTimer = setTimeout(() => {
    pushTimer = null;
    void pushNow();
  }, PUSH_DEBOUNCE_MS);
}

/* ---------- Apply remote ---------- */

/** (LOG #067) local CÓ updatedAt mới hơn remote → bỏ qua apply (giữ local, để push lại) —
 * chặn init snapshot ghi đè sửa offline (race push-first). */
async function isLocalNewer(table: RtTable, id: string, remoteU: string): Promise<boolean> {
  const getters: Partial<Record<RtTable, () => Promise<unknown>>> = {
    events: () => db.events.get(id),
    series: () => db.eventSeries.get(id),
    exceptions: () => db.eventExceptions.get(id),
    tasks: () => db.tasks.get(id),
    categories: () => db.eventCategories.get(id),
    notebooks: () => db.notebooks.get(id),
    notes: () => db.notes.get(id),
    docs: () => db.docProfiles.get(id),
    doc_renewals: () => db.docRenewals.get(id),
    doc_maintenances: () => db.docMaintenances.get(id),
    milestones: () => db.milestones.get(id),
  };
  const g = getters[table];
  if (!g) return false;
  const local = (await g()) as { updatedAt?: string } | undefined;
  if (!local?.updatedAt) return false;
  return local.updatedAt > remoteU;
}

/** (LOG #067) tombstone RT (d.p=null, d=1) cho events/series/exceptions — xóa MỀM
 * bản ghi local nếu tồn tại (trước đây put(null) văng và làm rớt phần còn lại của batch). */
async function rtSoftDelete(table: 'events' | 'series' | 'exceptions', id: string): Promise<void> {
  const now = new Date().toISOString();
  if (table === 'events') {
    const ex = await db.events.get(id);
    if (ex) await db.events.update(id, { deleted: true, dirty: true, updatedAt: now });
    return;
  }
  if (table === 'series') {
    const ex = await db.eventSeries.get(id);
    if (ex) await db.eventSeries.update(id, { active: false, updatedAt: now });
    return;
  }
  const ex = await db.eventExceptions.get(id);
  if (ex) await db.eventExceptions.delete(id);
}

async function applyRecord(table: RtTable, id: string, d: RtDoc): Promise<void> {
  switch (table) {
    case 'events':
      if (d.d === 1) await rtSoftDelete('events', id);
      else await db.events.put(d.p as CalendarEvent);
      return;
    case 'series':
      if (d.d === 1) await rtSoftDelete('series', id);
      else await db.eventSeries.put(d.p as EventSeries);
      return;
    case 'exceptions': {
      if (d.d === 1) {
        await rtSoftDelete('exceptions', id);
        return;
      }
      const rec = d.p as EventException;
      await db.eventExceptions.put({ ...rec, updatedAt: rec.updatedAt ?? d.u });
      return;
    }
    case 'tasks':
      if (d.d === 1) await db.tasks.delete(id);
      else await db.tasks.put(d.p as Task);
      return;
    case 'categories':
      if (d.d === 1) await db.eventCategories.delete(id);
      else await db.eventCategories.put(d.p as EventCategory);
      return;
    case 'notebooks':
      if (d.d === 1) await db.notebooks.delete(id);
      else await db.notebooks.put(d.p as Notebook);
      return;
    case 'notes':
      if (d.d === 1) await db.notes.delete(id);
      else await db.notes.put(d.p as Note);
      return;
    case 'docs':
      if (d.d === 1) await db.docProfiles.delete(id);
      else await db.docProfiles.put(d.p as DocProfile);
      return;
    case 'doc_renewals':
      if (d.d === 1) await db.docRenewals.delete(id);
      else await db.docRenewals.put(d.p as RenewalRecord);
      return;
    case 'doc_maintenances':
      if (d.d === 1) await db.docMaintenances.delete(id);
      else await db.docMaintenances.put(d.p as MaintenanceRecord);
      return;
    case 'milestones':
      if (d.d === 1) await db.milestones.delete(id);
      else await db.milestones.put(d.p as Milestone);
      return;
    case 'settings': {
      const remote = d.p as AppSettings;
      const local = await db.settings.get('app');
      const merged = mergeSettingsOnApply(remote, local);
      await db.settings.put(merged);
      return;
    }
  }
}

async function handleDocChange(table: RtTable, id: string, d: RtDoc): Promise<void> {
  const known = sigOf(table, id);
  if (!isNewer(d.u, known)) return; // cũ hơn hoặc đã biết → bỏ qua (chống vòng lặp)
  // LOG #067: local sửa offline mới hơn remote → giữ local, KHÔNG sigSet (push lại sau)
  if (await isLocalNewer(table, id, d.u)) return;
  await applyRecord(table, id, d);
  sigSet(table, id, d.u);
  setStatus({ lastApplyAt: new Date().toISOString() });
  // refresh UI — notifyEventsChanged cũng schedule push + cloud backup,
  // cả hai đều bỏ qua vì signature đã khớp cache (chống vòng lặp).
  if (table !== 'settings') {
    const { notifyEventsChanged } = await import('../events/eventService');
    notifyEventsChanged();
  }
}

/* ---------- Lifecycle ---------- */

async function openListeners(uid: string): Promise<void> {
  const { firestore } = await getFirebaseRuntime();
  const { collection, doc, onSnapshot } = await import('firebase/firestore');

  const tables: Array<Exclude<RtTable, 'settings'>> = [
    'events',
    'series',
    'exceptions',
    'tasks',
    'categories',
    'notebooks',
    'notes',
    'docs',
    'doc_renewals',
    'doc_maintenances',
    'milestones',
  ];
  for (const table of tables) {
    const colRef = collection(firestore as never, 'users', uid, rtCollectionName(table));
    const unsub = onSnapshot(colRef as never, (snap) => {
      void (async () => {
        const q = snap as unknown as { docChanges(): Array<{ doc: { id: string; data(): unknown } }> };
        for (const ch of q.docChanges()) {
          const d = ch.doc.data() as RtDoc;
          await handleDocChange(table, ch.doc.id, d);
        }
        if (status.state !== 'on') setStatus({ state: 'on', error: null });
      })();
    }, (err) => {
      setStatus({ state: 'error', error: err.message });
      scheduleListenerRetry();
    });
    unsubscribeFns.push(unsub);
  }

  const settingsRef = doc(firestore as never, 'users', uid, rtCollectionName('settings'), RT_SETTINGS_ID);
  const unsubSettings = onSnapshot(settingsRef as never, (snap) => {
    void (async () => {
      if (!snap.exists()) return;
      const d = snap.data() as RtDoc;
      await handleDocChange('settings', RT_SETTINGS_ID, d);
    })();
    }, (err) => {
      setStatus({ state: 'error', error: err.message });
      scheduleListenerRetry();
    });
    unsubscribeFns.push(unsubSettings);
}

function scheduleListenerRetry(): void {
  if (listenerRetryTimer) return;
  listenerRetryTimer = setTimeout(() => {
    listenerRetryTimer = null;
    void startRtSync();
  }, LISTENER_RETRY_MS);
}

/**
 * Mở sync đa thiết bị (idempotent). Gọi khi: mở app (đã đăng nhập),
 * đăng nhập cloud thành công, đổi mạng/online trở lại.
 */
export async function startRtSync(): Promise<void> {
  if (typeof window === 'undefined' || starting) return;
  starting = true;
  try {
    const account = await getCloudAccount();
    if (!account) {
      setStatus({ state: 'off' });
      return;
    }
    if (currentUid === account.uid && unsubscribeFns.length > 0) return; // đang chạy
    stopRtSync();
    currentUid = account.uid;
    setStatus({ state: 'connecting', error: null });
    // LOG #067: PUSH TRƯỚC khi mở listeners — sửa offline lên cloud trước khi
    // snapshot init về (chặn snapshot cũ ghi đè bản ghi local mới hơn).
    await pushNow();
    await openListeners(account.uid);
  } catch (err) {
    setStatus({ state: 'error', error: err instanceof Error ? err.message : String(err) });
    scheduleListenerRetry();
  } finally {
    starting = false;
  }
}

export function stopRtSync(): void {
  for (const unsub of unsubscribeFns) {
    try {
      unsub();
    } catch {
      /* đã unsub */
    }
  }
  unsubscribeFns = [];
  currentUid = null;
  if (pushTimer) {
    clearTimeout(pushTimer);
    pushTimer = null;
  }
  // LOG #067: hủy cả timer retry listener (tránh start lại sau sign-out)
  if (listenerRetryTimer) {
    clearTimeout(listenerRetryTimer);
    listenerRetryTimer = null;
  }
  setStatus({ state: 'off' });
}

/** Flush push đang treo (E2E/test). */
export async function flushRtPush(): Promise<void> {
  if (pushTimer) {
    clearTimeout(pushTimer);
    pushTimer = null;
    await pushNow();
  }
}
