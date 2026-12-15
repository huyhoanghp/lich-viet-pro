/**
 * docService — Sổ hạn giấy tờ (Phase E, LOG #058, v1.9.0).
 * §7 đặc tả: hồ sơ là nguồn dữ liệu gốc; Calendar/Tasks chỉ THAM CHIẾU
 * (eventLink/taskLink — bấm tạo lần 2 → cập nhật bản cũ, không nhân bản).
 * Trạng thái tự tính mỗi lần render (§7.5 — không chuyển tay ngày nào cũng
 * kiểm tra). Mã nhận diện chỉ che (identityMasked), không log.
 * Offline CRUD; mutation → notifyDocsChanged (cloud backup + RT push).
 */

import { db } from '../../db/db';
import type {
  DocGroup,
  DocProfile,
  DocReminder,
  DocStatus,
  MaintenanceRecord,
  RenewalRecord,
  Task,
  VehicleExt,
} from '../../db/types';
import { scheduleCloudBackup } from '../cloud/cloudBackup';
import { scheduleRtPush, rtRecordDeleted } from '../realtime/rtSync';
import { createEvent, updateEvent, notifyEventsChanged } from '../events/eventService';

const nowIso = (): string => new Date().toISOString();

/* ---------- Notify ---------- */

type DocsSub = () => void;
const subs = new Set<DocsSub>();

export function notifyDocsChanged(): void {
  for (const cb of [...subs]) {
    try {
      cb();
    } catch {
      /* subscriber lỗi không phá vòng */
    }
  }
  scheduleCloudBackup();
  scheduleRtPush();
}

export function onDocsChanged(cb: DocsSub): () => void {
  subs.add(cb);
  return () => {
    subs.delete(cb);
  };
}

/* ---------- Thuần: trạng thái + mốc + severity (unit DOC-*) ---------- */

/** ISO date hôm nay (yyyy-mm-dd, giờ máy — hồ sơ so mốc theo ngày). */
export function todayIso(now: Date = new Date()): string {
  return `${now.getFullYear()}-${`${now.getMonth() + 1}`.padStart(2, '0')}-${`${now.getDate()}`.padStart(2, '0')}`;
}

/** Số ngày còn lại từ hôm nay đến hạn (âm = đã qua). */
export function daysUntil(expiry: string, today: string): number | null {
  if (!expiry) return null;
  const d = Date.parse(`${expiry}T00:00:00`);
  const t = Date.parse(`${today}T00:00:00`);
  if (Number.isNaN(d) || Number.isNaN(t)) return null;
  return Math.round((d - t) / 86_400_000);
}

/** Trạng thái tự tính (§7.5). archived/renewing đè trạng thái theo hạn. */
export function docStatusOf(
  doc: Pick<DocProfile, 'expiresAt' | 'archived' | 'renewing'>,
  today: string,
  expiringDays = 30,
): DocStatus {
  if (doc.archived) return 'archived';
  if (doc.renewing) return 'renewing';
  const left = daysUntil(doc.expiresAt ?? '', today);
  if (left === null) return 'active'; // không theo dõi hạn
  if (left < 0) return 'expired';
  if (left === 0) return 'due';
  if (left <= expiringDays) return 'expiring';
  return 'active';
}

/** Nhãn trạng thái dùng chung (i18n key suffix). */
export const DOC_STATUS_KEYS: Record<DocStatus, string> = {
  active: 'active',
  expiring: 'expiring',
  due: 'due',
  expired: 'expired',
  renewing: 'renewing',
  renewed: 'renewed',
  archived: 'archived',
};

/** Mức cảnh báo Dashboard (§7.8 — 3 mức): 3=đã hết hạn/đến hạn, 2=≤7 ngày, 1=≤30 ngày. */
export function docSeverityOf(
  doc: Pick<DocProfile, 'expiresAt' | 'archived' | 'renewing'>,
  today: string,
): 0 | 1 | 2 | 3 {
  const st = docStatusOf(doc, today);
  if (st === 'expired' || st === 'due') return 3;
  const left = daysUntil(doc.expiresAt ?? '', today);
  if (st === 'expiring' && left !== null && left <= 7) return 2;
  if (st === 'expiring') return 1;
  return 0;
}

/** Mốc nhắc đến hạn hôm nay (daysBefore khớp left)? — dùng card + chips. */
export function dueRemindersOf(
  reminders: DocReminder[],
  leftDays: number | null,
): DocReminder[] {
  if (leftDays === null || leftDays < 0) return [];
  return reminders.filter((r) => r.enabled && r.daysBefore === leftDays);
}

/** Mặc định mốc nhắc preset (§7.4 — preset không ép buộc). */
export const DEFAULT_DOC_REMINDERS: DocReminder[] = [
  { daysBefore: 90, enabled: true },
  { daysBefore: 30, enabled: true },
  { daysBefore: 7, enabled: true },
  { daysBefore: 1, enabled: true },
  { daysBefore: 0, enabled: true },
];

/** Che mã nhận diện: giữ 4 ký tự cuối, còn lại ••••. */
export function identityMasked(value: string | null): string {
  if (!value) return '';
  const v = value.trim();
  if (v.length <= 4) return '•'.repeat(v.length);
  return `•••• ${v.slice(-4)}`;
}

/** Bảo dưỡng phương tiện — điều kiện nào đến trước (§7.7). */
export interface MaintenanceDue {
  /** Số km còn lại đến mốc km. */
  kmLeft: number | null;
  /** Số ngày còn lại đến mốc ngày. */
  daysLeft: number | null;
  /** Điều kiện thắng (either: min của 2; date/km: đúng kênh). */
  trigger: 'date' | 'km' | null;
  /** Mức: 3=quá, 2=≤7 ngày/≤500km, 1=≤30 ngày/≤2000km, 0=chưa. */
  severity: 0 | 1 | 2 | 3;
}

export function maintenanceDueOf(
  vehicle: VehicleExt,
  today: string,
): MaintenanceDue {
  const kmLeft = vehicle.nextMaintenanceKm !== null && vehicle.nextMaintenanceKm > 0
    ? vehicle.nextMaintenanceKm - vehicle.currentKm
    : null;
  const daysLeft = vehicle.nextMaintenanceAt ? daysUntil(vehicle.nextMaintenanceAt, today) : null;
  const byDate = daysLeft !== null && (vehicle.maintenanceMode === 'date' || vehicle.maintenanceMode === 'either');
  const byKm = kmLeft !== null && (vehicle.maintenanceMode === 'km' || vehicle.maintenanceMode === 'either');
  let trigger: 'date' | 'km' | null = null;
  if (byDate && byKm) {
    // either — điều kiện nào đến trước
    const dateWin = daysLeft !== null && daysLeft <= 30;
    const kmWin = kmLeft !== null && kmLeft <= 2000;
    if (dateWin && kmWin) trigger = daysLeft <= (kmLeft / 100) * 3 ? 'date' : 'km';
    else if (dateWin) trigger = 'date';
    else if (kmWin) trigger = 'km';
  } else if (byDate) trigger = 'date';
  else if (byKm) trigger = 'km';

  let severity: 0 | 1 | 2 | 3 = 0;
  if (trigger === 'date' && daysLeft !== null) {
    if (daysLeft < 0) severity = 3;
    else if (daysLeft <= 7) severity = 2;
    else if (daysLeft <= 30) severity = 1;
  } else if (trigger === 'km' && kmLeft !== null) {
    if (kmLeft < 0) severity = 3;
    else if (kmLeft <= 500) severity = 2;
    else if (kmLeft <= 2000) severity = 1;
  }
  return { kmLeft, daysLeft, trigger, severity };
}

/* ---------- CRUD DocProfile ---------- */

export async function listDocs(includeArchived = true): Promise<DocProfile[]> {
  const rows = await db.docProfiles.toArray();
  return rows
    .filter((d) => includeArchived || !d.archived)
    .sort((a, b) => {
      const ea = a.expiresAt ?? '9999-12-31';
      const eb = b.expiresAt ?? '9999-12-31';
      if (ea !== eb) return ea < eb ? -1 : 1;
      return a.updatedAt > b.updatedAt ? -1 : 1;
    });
}

export async function getDoc(id: string): Promise<DocProfile | undefined> {
  return db.docProfiles.get(id);
}

export interface DocInput {
  title: string;
  group: DocGroup;
  typeName: string;
  owner?: string;
  issuer?: string;
  issuedAt?: string | null;
  expiresAt?: string | null;
  trackedFrom?: string | null;
  identityValue?: string | null;
  notes?: string;
  reminders?: DocReminder[];
  vehicle?: VehicleExt | null;
}

export async function createDoc(input: DocInput): Promise<string> {
  const now = nowIso();
  const row: DocProfile = {
    id: crypto.randomUUID(),
    title: input.title.trim() || 'Hồ sơ mới',
    group: input.group,
    typeName: input.typeName.trim(),
    owner: input.owner?.trim() ?? '',
    issuer: input.issuer?.trim() ?? '',
    issuedAt: input.issuedAt ?? null,
    expiresAt: input.expiresAt ?? null,
    trackedFrom: input.trackedFrom ?? todayIso(),
    identityValue: input.identityValue?.trim() || null,
    notes: input.notes ?? '',
    reminders: input.reminders ?? DEFAULT_DOC_REMINDERS,
    renewing: false,
    archived: false,
    vehicle: input.group === 'vehicle' ? (input.vehicle ?? emptyVehicle()) : null,
    eventLink: null,
    taskLink: null,
    createdAt: now,
    updatedAt: now,
  };
  await db.docProfiles.put(row);
  notifyDocsChanged();
  return row.id;
}

export function emptyVehicle(): VehicleExt {
  return {
    plate: '',
    vehicleType: '',
    inUseSince: null,
    currentKm: 0,
    nextMaintenanceAt: null,
    nextMaintenanceKm: null,
    maintenanceMode: 'either',
    intervalDays: null,
    intervalKm: null,
  };
}

export async function updateDoc(
  id: string,
  patch: Partial<Pick<DocProfile, 'title' | 'group' | 'typeName' | 'owner' | 'issuer' | 'issuedAt' | 'expiresAt' | 'trackedFrom' | 'identityValue' | 'notes' | 'reminders' | 'renewing' | 'archived' | 'vehicle' | 'eventLink' | 'taskLink'>>,
): Promise<DocProfile | undefined> {
  const row = await db.docProfiles.get(id);
  if (!row) return undefined;
  const merged: DocProfile = { ...row, ...patch, updatedAt: nowIso() };
  await db.docProfiles.put(merged);
  notifyDocsChanged();
  return merged;
}

/** Xóa CỨNG hồ sơ + lịch sử con + tombstone RT (không đụng event/task liên kết). */
export async function hardDeleteDoc(id: string): Promise<void> {
  const renewals = await db.docRenewals.where('docId').equals(id).toArray();
  const logs = await db.docMaintenances.where('vehicleId').equals(id).toArray();
  await db.transaction('rw', db.docProfiles, db.docRenewals, db.docMaintenances, async () => {
    await db.docRenewals.bulkDelete(renewals.map((r) => r.id));
    await db.docMaintenances.bulkDelete(logs.map((l) => l.id));
    await db.docProfiles.delete(id);
  });
  await rtRecordDeleted('docs', id);
  notifyDocsChanged();
}

/* ---------- Gia hạn (§7.6 — lịch sử chu kỳ) ---------- */

export async function renewDoc(
  id: string,
  newExpiry: string,
  cost: number | null = null,
  notes = '',
): Promise<RenewalRecord | null> {
  const doc = await db.docProfiles.get(id);
  if (!doc || !newExpiry) return null;
  const now = nowIso();
  const record: RenewalRecord = {
    id: crypto.randomUUID(),
    docId: id,
    oldExpiry: doc.expiresAt,
    newExpiry,
    renewedAt: todayIso(),
    cost,
    notes,
    createdAt: now,
  };
  await db.transaction('rw', db.docProfiles, db.docRenewals, async () => {
    await db.docRenewals.put(record);
    await db.docProfiles.put({
      ...doc,
      expiresAt: newExpiry,
      renewing: false,
      updatedAt: now,
    });
  });
  // đồng bộ event liên kết (nguồn gốc là hồ sơ — đổi hạn không nhân bản §7.9)
  if (doc.eventLink) {
    const ev = await db.events.get(doc.eventLink);
    if (ev) {
      await updateEvent(doc.eventLink, {
        startDate: newExpiry,
        endDate: newExpiry,
        allDay: true,
      });
    }
  }
  notifyDocsChanged();
  return record;
}

export async function listRenewals(docId: string): Promise<RenewalRecord[]> {
  const rows = await db.docRenewals.where('docId').equals(docId).toArray();
  return rows.sort((a, b) => (a.renewedAt < b.renewedAt ? 1 : -1));
}

/* ---------- Bảo dưỡng phương tiện (§7.7) ---------- */

export async function listMaintenanceLogs(vehicleId: string): Promise<MaintenanceRecord[]> {
  const rows = await db.docMaintenances.where('vehicleId').equals(vehicleId).toArray();
  return rows.sort((a, b) => (a.date < b.date ? 1 : -1));
}

export interface MaintenanceInput {
  type: string;
  date: string;
  odometer: number | null;
  cost: number | null;
  vendor?: string;
  notes?: string;
}

/**
 * Ghi lần bảo dưỡng: lưu log + cập nhật currentKm + tính kế tiếp theo chu kỳ
 * (intervalDays/intervalKm của hồ sơ — nếu cấu hình). RT lan cả 2 bản ghi.
 */
export async function logMaintenance(
  vehicleId: string,
  input: MaintenanceInput,
): Promise<MaintenanceRecord | null> {
  const doc = await db.docProfiles.get(vehicleId);
  if (!doc || !doc.vehicle) return null;
  const now = nowIso();
  const record: MaintenanceRecord = {
    id: crypto.randomUUID(),
    vehicleId,
    type: input.type.trim() || 'Bảo dưỡng',
    date: input.date,
    odometer: input.odometer,
    cost: input.cost,
    vendor: input.vendor?.trim() ?? '',
    notes: input.notes ?? '',
    createdAt: now,
  };
  const v = doc.vehicle;
  const nextVehicle: VehicleExt = {
    ...v,
    currentKm: input.odometer !== null && input.odometer > v.currentKm ? input.odometer : v.currentKm,
    nextMaintenanceAt:
      v.intervalDays !== null && v.intervalDays > 0
        ? addDaysIso(input.date, v.intervalDays)
        : v.nextMaintenanceAt,
    nextMaintenanceKm:
      v.intervalKm !== null && v.intervalKm > 0 && input.odometer !== null
        ? input.odometer + v.intervalKm
        : v.nextMaintenanceKm,
  };
  await db.transaction('rw', db.docProfiles, db.docMaintenances, async () => {
    await db.docMaintenances.put(record);
    await db.docProfiles.put({ ...doc, vehicle: nextVehicle, updatedAt: now });
  });
  notifyDocsChanged();
  return record;
}

function addDaysIso(isoDate: string, days: number): string {
  const d = Date.parse(`${isoDate}T00:00:00`);
  if (Number.isNaN(d)) return isoDate;
  const next = new Date(d + days * 86_400_000);
  return todayIso(next);
}

/** Cập nhật km hiện tại (ND đi xe về nhập — kiểm tra điều kiện km §7.7). */
export async function updateVehicleKm(vehicleId: string, km: number): Promise<void> {
  const doc = await db.docProfiles.get(vehicleId);
  if (!doc || !doc.vehicle || !Number.isFinite(km)) return;
  const v = doc.vehicle;
  if (km < v.currentKm) return; // km không lùi — bảo vệ dữ liệu
  await updateDoc(vehicleId, {
    vehicle: { ...v, currentKm: Math.round(km) },
  });
}

/* ---------- Liên kết Calendar/Tasks chống trùng (§7.9) ---------- */

/**
 * Tạo (hoặc cập nhật nếu đã có) sự kiện "Gia hạn {title}" vào ngày hết hạn.
 * Hồ sơ là nguồn gốc: expiresAt đổi → sự kiện theo (renewDoc đồng bộ).
 */
export async function linkExpiryEvent(docId: string): Promise<string | null> {
  const doc = await db.docProfiles.get(docId);
  if (!doc || !doc.expiresAt) return null;
  if (doc.eventLink) {
    const ev = await db.events.get(doc.eventLink);
    if (ev && !ev.deleted) {
      await updateEvent(doc.eventLink, {
        title: `Gia hạn: ${doc.title}`,
        startDate: doc.expiresAt,
        endDate: doc.expiresAt,
        allDay: true,
      });
      return doc.eventLink;
    }
  }
  const minutesFromReminders = doc.reminders
    .filter((r) => r.enabled)
    .map((r) => r.daysBefore * 1440)
    .filter((m) => m > 0);
  const eventId = await createEvent({
    title: `Gia hạn: ${doc.title}`,
    startDate: doc.expiresAt,
    startTime: '09:00',
    endDate: doc.expiresAt,
    endTime: '09:00',
    allDay: true,
    calendarKind: 'solar',
    reminders: minutesFromReminders,
    color: null,
    categoryId: null,
    location: null,
    notes: doc.identityValue
      ? `Hồ sơ: ${doc.title}\nMã: ${identityMasked(doc.identityValue)}`
      : `Hồ sơ: ${doc.title}`,
  });
  await updateDoc(docId, { eventLink: eventId });
  return eventId;
}

/** Task chuẩn theo pattern TasksPage — ghi db.tasks + notify. */
async function upsertLinkedTask(docId: string, oldTaskId: string | null, row: Task): Promise<string> {
  if (oldTaskId) {
    const old = await db.tasks.get(oldTaskId);
    if (old) {
      await db.tasks.update(oldTaskId, { ...row, id: oldTaskId, createdAt: old.createdAt });
      notifyEventsChanged();
      return oldTaskId;
    }
  }
  await db.tasks.put(row);
  notifyEventsChanged();
  await updateDoc(docId, { taskLink: row.id });
  return row.id;
}

/** Tạo (hoặc cập nhật) việc "Gia hạn {title}" hạn = ngày hết hạn. */
export async function linkRenewalTask(docId: string): Promise<string | null> {
  const doc = await db.docProfiles.get(docId);
  if (!doc) return null;
  const now = nowIso();
  const taskId = await upsertLinkedTask(docId, doc.taskLink, {
    id: doc.taskLink ?? crypto.randomUUID(),
    title: `Gia hạn: ${doc.title}`,
    notes: doc.notes || null,
    dueAt: doc.expiresAt,
    lunarDue: null,
    priority: 'medium',
    categoryId: null,
    done: false,
    completedAt: null,
    reminderAt: null,
    createdAt: now,
    updatedAt: now,
  });
  return taskId;
}

/** Task bảo dưỡng phương tiện: "Đưa {title} đi {type}". */
export async function linkMaintenanceTask(docId: string, type = 'bảo dưỡng'): Promise<string | null> {
  const doc = await db.docProfiles.get(docId);
  if (!doc) return null;
  const now = nowIso();
  const taskId = await upsertLinkedTask(docId, doc.taskLink, {
    id: doc.taskLink ?? crypto.randomUUID(),
    title: `Đưa ${doc.title} đi ${type}`,
    notes: doc.notes || null,
    dueAt: doc.vehicle?.nextMaintenanceAt ?? null,
    lunarDue: null,
    priority: 'medium',
    categoryId: null,
    done: false,
    completedAt: null,
    reminderAt: null,
    createdAt: now,
    updatedAt: now,
  });
  return taskId;
}

/* ---------- Dashboard Sắp hết hạn (§7.8) ---------- */

export interface DocAlert {
  docId: string;
  title: string;
  status: DocStatus;
  severity: 0 | 1 | 2 | 3;
  leftDays: number | null;
  kmLeft?: number | null;
  kind: 'doc' | 'maintenance';
  trigger?: 'date' | 'km' | null;
}

/** Danh sách cảnh báo gọn cho Dashboard: hồ sơ (severity ≥1) + bảo dưỡng (≥1). */
export function docAlertsOf(
  docs: DocProfile[],
  today: string,
): DocAlert[] {
  const alerts: DocAlert[] = [];
  for (const doc of docs) {
    if (doc.archived) continue;
    const sev = docSeverityOf(doc, today);
    if (sev > 0) {
      alerts.push({
        docId: doc.id,
        title: doc.title,
        status: docStatusOf(doc, today),
        severity: sev,
        leftDays: daysUntil(doc.expiresAt ?? '', today),
        kind: 'doc',
      });
    }
    if (doc.vehicle) {
      const md = maintenanceDueOf(doc.vehicle, today);
      if (md.severity > 0) {
        alerts.push({
          docId: doc.id,
          title: doc.title,
          status: docStatusOf(doc, today),
          severity: md.severity,
          leftDays: md.daysLeft,
          kmLeft: md.kmLeft,
          kind: 'maintenance',
          trigger: md.trigger,
        });
      }
    }
  }
  return alerts.sort((a, b) => b.severity - a.severity);
}

/* ---------- Loại hồ sơ tự tạo (§7.2) ---------- */

export function collectTypeNames(docs: DocProfile[]): string[] {
  const out: string[] = [];
  for (const d of docs) {
    const t = d.typeName.trim();
    if (t && !out.includes(t)) out.push(t);
  }
  return out;
}

export type { DocProfile, DocReminder, DocStatus, DocGroup, RenewalRecord, MaintenanceRecord, VehicleExt };
