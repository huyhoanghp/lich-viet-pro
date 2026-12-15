import { beforeEach, describe, expect, it } from 'vitest';
import { db, CURRENT_SCHEMA_VERSION } from './db';
import type { DocProfile, VehicleExt } from './types';
import {
  createDoc,
  daysUntil,
  docAlertsOf,
  docSeverityOf,
  docStatusOf,
  dueRemindersOf,
  hardDeleteDoc,
  identityMasked,
  linkExpiryEvent,
  linkRenewalTask,
  listDocs,
  listMaintenanceLogs,
  listRenewals,
  logMaintenance,
  maintenanceDueOf,
  renewDoc,
  todayIso,
  updateVehicleKm,
} from '../features/docs/docService';

/**
 * DOC — Sổ hạn giấy tờ (Phase E, LOG #058).
 * Trạng thái tự tính + severity + mốc nhắc + gia hạn lịch sử + bảo dưỡng
 * ngày/km/either + liên kết event/task chống trùng.
 */

const vehicle = (over: Partial<VehicleExt>): VehicleExt => ({
  plate: '30K-123.45',
  vehicleType: 'Ô tô',
  inUseSince: null,
  currentKm: 30000,
  nextMaintenanceAt: null,
  nextMaintenanceKm: null,
  maintenanceMode: 'either',
  intervalDays: null,
  intervalKm: null,
  ...over,
});

const doc = (over: Partial<DocProfile>): DocProfile => ({
  id: over.id ?? 'd1',
  title: over.title ?? 'Hộ chiếu',
  group: over.group ?? 'personal',
  typeName: over.typeName ?? 'Hộ chiếu',
  owner: over.owner ?? '',
  issuer: over.issuer ?? '',
  issuedAt: over.issuedAt ?? null,
  expiresAt: over.expiresAt ?? '2027-06-30',
  trackedFrom: over.trackedFrom ?? null,
  identityValue: over.identityValue ?? null,
  notes: over.notes ?? '',
  reminders: over.reminders ?? [
    { daysBefore: 90, enabled: true },
    { daysBefore: 30, enabled: true },
    { daysBefore: 7, enabled: true },
    { daysBefore: 1, enabled: true },
    { daysBefore: 0, enabled: true },
  ],
  renewing: over.renewing ?? false,
  archived: over.archived ?? false,
  vehicle: over.vehicle ?? null,
  eventLink: over.eventLink ?? null,
  taskLink: over.taskLink ?? null,
  createdAt: over.createdAt ?? '2026-12-15T08:00:00.000Z',
  updatedAt: over.updatedAt ?? '2026-12-15T08:00:00.000Z',
});

describe('DOC — thuần: trạng thái + severity + mốc', () => {
  it('DOC-01: docStatusOf — active/expiring/due/expired + archived/renewing đè', () => {
    const today = '2026-12-15';
    expect(docStatusOf(doc({ expiresAt: '2027-06-30' }), today)).toBe('active');
    expect(docStatusOf(doc({ expiresAt: '2027-01-10' }), today)).toBe('expiring'); // 26 ngày
    expect(docStatusOf(doc({ expiresAt: '2026-12-15' }), today)).toBe('due');
    expect(docStatusOf(doc({ expiresAt: '2026-12-10' }), today)).toBe('expired');
    expect(docStatusOf(doc({ expiresAt: '2026-12-10' }), today, 3)).toBe('expired');
    expect(docStatusOf(doc({ expiresAt: '2027-06-30', renewing: true }), today)).toBe('renewing');
    expect(docStatusOf(doc({ expiresAt: '2026-12-10', archived: true }), today)).toBe('archived');
    expect(docStatusOf(doc({ expiresAt: null }), today)).toBe('active');
  });

  it('DOC-02: docSeverityOf — 3 mức cảnh báo §7.8', () => {
    const today = '2026-12-15';
    expect(docSeverityOf(doc({ expiresAt: '2026-12-10' }), today)).toBe(3); // hết hạn
    expect(docSeverityOf(doc({ expiresAt: '2026-12-15' }), today)).toBe(3); // đến hạn
    expect(docSeverityOf(doc({ expiresAt: '2026-12-20' }), today)).toBe(2); // ≤7
    expect(docSeverityOf(doc({ expiresAt: '2027-01-05' }), today)).toBe(1); // ≤30
    expect(docSeverityOf(doc({ expiresAt: '2027-06-30' }), today)).toBe(0);
  });

  it('DOC-03: daysUntil + dueRemindersOf — mốc đến đúng ngày', () => {
    expect(daysUntil('2026-12-20', '2026-12-15')).toBe(5);
    expect(daysUntil('2026-12-15', '2026-12-15')).toBe(0);
    expect(daysUntil('2026-12-10', '2026-12-15')).toBe(-5);
    expect(daysUntil('', '2026-12-15')).toBeNull();
    const reminders = [
      { daysBefore: 90, enabled: true },
      { daysBefore: 7, enabled: false },
      { daysBefore: 0, enabled: true },
    ];
    expect(dueRemindersOf(reminders, 90).map((r) => r.daysBefore)).toEqual([90]);
    expect(dueRemindersOf(reminders, 7)).toEqual([]); // đã tắt
    expect(dueRemindersOf(reminders, 0).map((r) => r.daysBefore)).toEqual([0]);
    expect(dueRemindersOf(reminders, -3)).toEqual([]);
  });

  it('DOC-04: identityMasked — che giữ 4 cuối', () => {
    expect(identityMasked('C123456789')).toBe('•••• 6789');
    expect(identityMasked('1234')).toBe('••••');
    expect(identityMasked('12')).toBe('••');
    expect(identityMasked(null)).toBe('');
  });

  it('DOC-05: maintenanceDueOf — ngày/km/either, điều kiện đến trước', () => {
    const today = '2026-12-15';
    // theo km: còn 300 km → severity 2
    expect(maintenanceDueOf(vehicle({ nextMaintenanceKm: 30300, maintenanceMode: 'km' }), today)).toMatchObject({
      kmLeft: 300,
      trigger: 'km',
      severity: 2,
    });
    // vượt km → 3
    expect(maintenanceDueOf(vehicle({ nextMaintenanceKm: 29500, maintenanceMode: 'km' }), today).severity).toBe(3);
    // theo ngày: còn 5 ngày → 2
    expect(maintenanceDueOf(vehicle({ nextMaintenanceAt: '2026-12-20', maintenanceMode: 'date' }), today)).toMatchObject({
      daysLeft: 5,
      trigger: 'date',
      severity: 2,
    });
    // either: cả hai trong ngưỡng — ngày 3 ngày, km còn 500 → km đến trước (500km≈1.5 ngày 3km/ngày? công thức: daysLeft<= (kmLeft/100)*3 → 3 <= 15 → date)
    expect(maintenanceDueOf(vehicle({ nextMaintenanceAt: '2026-12-18', nextMaintenanceKm: 30500, maintenanceMode: 'either' }), today).trigger).toBe('date');
    // chưa tới ngưỡng → 0, trigger null
    expect(maintenanceDueOf(vehicle({ nextMaintenanceKm: 40000, nextMaintenanceAt: '2027-06-01', maintenanceMode: 'either' }), today)).toMatchObject({
      severity: 0,
      trigger: null,
    });
  });

  it('DOC-06: docAlertsOf — gộp hồ sơ + bảo dưỡng, sort severity giảm', () => {
    const today = '2026-12-15';
    const rows = [
      doc({ id: 'a', expiresAt: '2026-12-10' }), // hết hạn → 3
      doc({ id: 'b', expiresAt: '2027-06-30' }), // còn hạn → bỏ
      doc({ id: 'c', title: 'Xe', group: 'vehicle', expiresAt: '2027-06-30', vehicle: vehicle({ nextMaintenanceKm: 30300, maintenanceMode: 'km' }) }), // bảo dưỡng 2
    ];
    const alerts = docAlertsOf(rows, today);
    expect(alerts.map((a) => `${a.docId}:${a.kind}`)).toEqual(['a:doc', 'c:maintenance']);
    expect(alerts[0].severity).toBe(3);
    expect(alerts[1].severity).toBe(2);
  });
});

describe('DOC — DB: CRUD + gia hạn + bảo dưỡng + liên kết', () => {
  beforeEach(async () => {
    await db.delete();
    await db.open();
  });

  it('DOC-07: createDoc — nhóm vehicle tự tạo vehicle ext; listDocs sort theo hạn', async () => {
    const id = await createDoc({ title: 'Đăng kiểm xe', group: 'vehicle', typeName: 'Đăng kiểm', expiresAt: '2027-03-01' });
    const row = (await db.docProfiles.get(id))!;
    expect(row.vehicle).not.toBeNull();
    expect(row.reminders.map((r) => r.daysBefore)).toEqual([90, 30, 7, 1, 0]);
    await createDoc({ title: 'Hộ chiếu', group: 'personal', typeName: 'Hộ chiếu', expiresAt: '2026-12-20' });
    const list = await listDocs();
    expect(list.map((d) => d.title)).toEqual(['Hộ chiếu', 'Đăng kiểm xe']); // hạn sớm trước
  });

  it('DOC-08: renewDoc — lịch sử chu kỳ + expiresAt mới + renewing tắt', async () => {
    const id = await createDoc({ title: 'Hộ chiếu', group: 'personal', typeName: 'Hộ chiếu', expiresAt: '2026-12-31' });
    const rec = await renewDoc(id, '2031-12-31', 250000, 'đổi mới');
    expect(rec).not.toBeNull();
    expect(rec?.oldExpiry).toBe('2026-12-31');
    expect((await db.docProfiles.get(id))?.expiresAt).toBe('2031-12-31');
    const history = await listRenewals(id);
    expect(history).toHaveLength(1);
    expect(history[0].cost).toBe(250000);
    // trạng thái quay lại active theo hạn mới
    expect(docStatusOf((await db.docProfiles.get(id))!, todayIso())).toBe('active');
  });

  it('DOC-09: logMaintenance — log + currentKm cập nhật + kế tiếp theo chu kỳ', async () => {
    const id = await createDoc({
      title: 'Xe', group: 'vehicle', typeName: 'Đăng kiểm', expiresAt: '2027-03-01',
      vehicle: vehicle({ currentKm: 30000, intervalDays: 180, intervalKm: 5000, maintenanceMode: 'either' }),
    });
    await logMaintenance(id, { type: 'Thay dầu', date: '2026-12-15', odometer: 30500 });
    const row = (await db.docProfiles.get(id))!;
    expect(row.vehicle?.currentKm).toBe(30500);
    expect(row.vehicle?.nextMaintenanceAt).toBe('2027-06-13'); // +180 ngày
    expect(row.vehicle?.nextMaintenanceKm).toBe(35500); // +5000
    const logs = await listMaintenanceLogs(id);
    expect(logs).toHaveLength(1);
    expect(logs[0].type).toBe('Thay dầu');
  });

  it('DOC-10: updateVehicleKm — km không lùi', async () => {
    const id = await createDoc({ title: 'Xe', group: 'vehicle', typeName: 'Đăng kiểm', expiresAt: '2027-03-01', vehicle: vehicle({ currentKm: 30000 }) });
    await updateVehicleKm(id, 1000); // lùi → bỏ qua
    expect((await db.docProfiles.get(id))?.vehicle?.currentKm).toBe(30000);
    await updateVehicleKm(id, 31500.7);
    expect((await db.docProfiles.get(id))?.vehicle?.currentKm).toBe(31501);
  });

  it('DOC-11: linkExpiryEvent — tạo 1 lần; bấm lại KHÔNG nhân bản (eventLink)', async () => {
    const id = await createDoc({ title: 'Bảo hiểm xe', group: 'vehicle', typeName: 'Bảo hiểm', expiresAt: '2027-01-15', identityValue: 'AB123456' });
    const evId1 = await linkExpiryEvent(id);
    expect(evId1).toBeTruthy();
    const evId2 = await linkExpiryEvent(id);
    expect(evId2).toBe(evId1);
    const events = await db.events.toArray();
    expect(events).toHaveLength(1);
    expect(events[0].title).toBe('Gia hạn: Bảo hiểm xe');
    expect(events[0].allDay).toBe(true);
    // reminders từ mốc nhắc hồ sơ (90/30/7/1 ngày → phút, 0 bỏ)
    expect(events[0].reminders).toEqual([129600, 43200, 10080, 1440]);
    // notes chứa mã CHE (không giá trị thật)
    expect(events[0].notes).toContain('•••• 3456');
    expect(events[0].notes).not.toContain('AB123456');
  });

  it('DOC-12: linkRenewalTask — tạo 1 lần; bấm lại cập nhật (taskLink)', async () => {
    const id = await createDoc({ title: 'Hộ chiếu', group: 'personal', typeName: 'Hộ chiếu', expiresAt: '2027-01-15' });
    const t1 = await linkRenewalTask(id);
    expect(t1).toBeTruthy();
    const t2 = await linkRenewalTask(id);
    expect(t2).toBe(t1);
    const tasks = await db.tasks.toArray();
    expect(tasks).toHaveLength(1);
    expect(tasks[0].title).toBe('Gia hạn: Hộ chiếu');
    expect(tasks[0].dueAt).toBe('2027-01-15');
  });

  it('DOC-13: renewDoc đồng bộ event liên kết (nguồn gốc là hồ sơ §7.9)', async () => {
    const id = await createDoc({ title: 'Visa', group: 'personal', typeName: 'Visa', expiresAt: '2027-01-15' });
    await linkExpiryEvent(id);
    await renewDoc(id, '2028-01-15');
    const ev = await db.events.get((await db.docProfiles.get(id))!.eventLink!);
    expect(ev?.start.slice(0, 10)).toBe('2028-01-15');
    expect(await db.events.count()).toBe(1); // không nhân bản
  });

  it('DOC-14: hardDeleteDoc — xóa hồ sơ + renewals + logs (event/task giữ)', async () => {
    const id = await createDoc({ title: 'Xe', group: 'vehicle', typeName: 'Đăng kiểm', expiresAt: '2027-03-01', vehicle: vehicle({}) });
    await linkRenewalTask(id);
    await logMaintenance(id, { type: 'Thay dầu', date: '2026-12-15', odometer: 30000 });
    await renewDoc(id, '2028-03-01');
    await hardDeleteDoc(id);
    expect(await db.docProfiles.get(id)).toBeUndefined();
    expect(await listRenewals(id)).toHaveLength(0);
    expect(await listMaintenanceLogs(id)).toHaveLength(0);
    // task liên kết KHÔNG bị xóa (tham chiếu — nguồn gốc là hồ sơ nhưng task là dữ liệu ND)
    expect(await db.tasks.count()).toBe(1);
  });

  it('DOC-15: schemaVersion data = 3 + backup tự phủ 3 bảng docs', async () => {
    expect(CURRENT_SCHEMA_VERSION).toBe(3);
    await createDoc({ title: 'Hộ chiếu', group: 'personal', typeName: 'Hộ chiếu', expiresAt: '2027-06-30' });
    const { createBackup, validateBackupFile } = await import('./backup');
    const file = await validateBackupFile(await createBackup(db, { reason: 'manual' }));
    expect(file.schemaVersion).toBe(3);
    expect(Array.isArray(file.data['docProfiles'])).toBe(true);
    expect(Array.isArray(file.data['docRenewals'])).toBe(true);
    expect(Array.isArray(file.data['docMaintenances'])).toBe(true);
  });

  it('DOC-16: createEvent import dùng thật (không stub) — sự kiện trong DB', async () => {
    const id = await createDoc({ title: 'CCCD', group: 'personal', typeName: 'CCCD', expiresAt: '2027-02-01' });
    await linkExpiryEvent(id);
    const evs = await db.events.toArray();
    expect(evs[0].calendarId).toBeTruthy();
    expect(evs[0].source).toBe('local');
  });
});
