import { beforeEach, describe, expect, it } from 'vitest';
import {
  BACKUP_FORMAT,
  BackupValidationError,
  canonicalJson,
  createBackup,
  restoreBackup,
  sha256Hex,
  validateBackupFile,
} from './backup';
import { db, DEFAULT_SETTINGS } from './db';

/**
 * BK-TEST-01..06: backup/restore round-trip, checksum, validation,
 * transaction rollback khi restore lỗi.
 */

const seedData = async (): Promise<void> => {
  const now = new Date().toISOString();
  await db.events.bulkPut([
    {
      id: 'evt-1',
      calendarId: 'local',
      seriesId: null,
      title: 'Sự kiện A',
      start: '2026-12-08T09:00',
      end: '2026-12-08T09:30',
      allDay: false,
      timezone: 'Asia/Ho_Chi_Minh',
      recurrenceRule: null,
      lunarRuleId: null,
      categoryId: null,
      color: null,
      location: null,
      notes: null,
      reminders: [],
      source: 'local',
      syncStatus: 'local_only',
      dirty: false,
      deleted: false,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'evt-2',
      calendarId: 'local',
      seriesId: null,
      title: 'Giỗ tổ (âm 10/3)',
      start: '2026-04-28T00:00',
      end: '2026-04-28T23:59',
      allDay: true,
      timezone: 'Asia/Ho_Chi_Minh',
      recurrenceRule: null,
      lunarRuleId: null,
      categoryId: null,
      color: null,
      location: null,
      notes: null,
      reminders: [1440],
      source: 'local',
      syncStatus: 'local_only',
      dirty: false,
      deleted: false,
      createdAt: now,
      updatedAt: now,
    },
  ]);
  await db.tasks.bulkPut([
    {
      id: 'task-1',
      title: 'Nộp báo cáo',
      notes: null,
      dueAt: '2026-12-08T17:00',
      lunarDue: null,
      priority: 'high',
      categoryId: null,
      done: false,
      completedAt: null,
      reminderAt: null,
      createdAt: now,
      updatedAt: now,
    },
  ]);
};

describe('Backup / Restore', () => {
  beforeEach(async () => {
    await db.delete();
    await db.open();
    await seedData();
  });

  it('BK-TEST-01: createBackup trả JSON đúng format + checksum khớp', async () => {
    const json = await createBackup(db, { reason: 'manual' });
    const file = await validateBackupFile(json);
    expect(file.app).toBe(BACKUP_FORMAT.app);
    expect(file.kind).toBe(BACKUP_FORMAT.kind);
    expect(file.schemaVersion).toBe(1);
    expect(file.data['events']).toHaveLength(2);
    expect(file.data['backupHistory']).toBeUndefined();
  });

  it('BK-TEST-02: canonicalJson ổn định bất kể thứ tự key', () => {
    const a = canonicalJson({ b: 1, a: [2, { z: 3, y: 4 }] });
    const b = canonicalJson({ a: [2, { y: 4, z: 3 }], b: 1 });
    expect(a).toBe(b);
    expect(a).toBe('{"a":[2,{"y":4,"z":3}],"b":1}');
  });

  it('BK-TEST-03: checksum phát hiện file bị sửa', async () => {
    const json = await createBackup(db, { reason: 'manual' });
    const file = JSON.parse(json);
    file.data['events'][0].title = 'Đã bị sửa trái phép';
    const tampered = JSON.stringify(file);
    await expect(validateBackupFile(tampered)).rejects.toBeInstanceOf(
      BackupValidationError,
    );
  });

  it('BK-TEST-04: validate từ chối JSON sai + file lạ', async () => {
    await expect(validateBackupFile('không phải json')).rejects.toBeInstanceOf(
      BackupValidationError,
    );
    await expect(
      validateBackupFile(JSON.stringify({ hello: 'world' })),
    ).rejects.toBeInstanceOf(BackupValidationError);
  });

  it('BK-TEST-05: restore round-trip giữ nguyên dữ liệu', async () => {
    const json = await createBackup(db, { reason: 'manual' });
    const file = await validateBackupFile(json);
    const eventsBefore = await db.events.toArray();
    const tasksBefore = await db.tasks.toArray();
    const settingsBefore = await db.settings.get('app');

    // Xóa sạch rồi restore
    await db.events.clear();
    await db.tasks.clear();
    expect(await db.events.count()).toBe(0);

    const expectedWritten = Object.values(file.data).reduce(
      (sum, rows) => sum + rows.length,
      0,
    );
    const written = await restoreBackup(file);
    expect(written).toBe(expectedWritten);

    const eventsAfter = await db.events.toArray();
    const tasksAfter = await db.tasks.toArray();
    const settingsAfter = await db.settings.get('app');
    expect(eventsAfter).toEqual(eventsBefore);
    expect(tasksAfter).toEqual(tasksBefore);
    expect(settingsAfter?.language).toBe(settingsBefore?.language);
  });

  it('BK-TEST-06: restore dùng transaction — lỗi giữa chừng không ghi nửa vời', async () => {
    const json = await createBackup(db, { reason: 'manual' });
    // Phá dữ liệu backup để bulkPut lỗi (events cần primary key 'id')
    const broken = JSON.parse(json);
    broken.checksum = await sha256Hex(canonicalJson(broken));
    delete broken.data['events'][1].id; // missing primary key => Dexie throws
    await expect(restoreBackup(broken)).rejects.toThrow();
    // Bảng events không bị clear (transaction rollback)
    expect(await db.events.count()).toBe(2);
  });

  it('BK-TEST-07: createBackup persist ghi vào backupHistory', async () => {
    const id = await createBackup(db, { reason: 'pre-migration', persist: true });
    const row = await db.backupHistory.get(id);
    expect(row).toBeTruthy();
    expect(row?.reason).toBe('pre-migration');
    expect(row?.sizeBytes).toBeGreaterThan(0);
    const parsed = JSON.parse(row!.payload);
    expect(parsed.kind).toBe(BACKUP_FORMAT.kind);
    // settings trong backup vẫn là mặc định populate
    const settingsInBackup = parsed.data['settings'].find(
      (s: { id: string }) => s.id === 'app',
    );
    expect(settingsInBackup.language).toBe(DEFAULT_SETTINGS.language);
  });
});
