import { beforeEach, describe, expect, it } from 'vitest';
import { db } from './db';
import {
  migrations,
  runMigration,
  runPendingMigrations,
  type Migration,
} from './migrations';

/**
 * MIG-TEST-01..03: migration framework luôn backup trước khi chạy,
 * rollback khi lỗi, đánh dấu version sau khi thành công.
 */

describe('Migration framework', () => {
  beforeEach(async () => {
    await db.delete();
    await db.open();
  });

  it('MIG-TEST-01: migration thành công tạo backup pre-migration + chạy migrate', async () => {
    // Dữ liệu "cũ" tồn tại trước migration
    await db.tasks.put({
      id: 't1',
      title: 'Task cũ',
      notes: null,
      dueAt: null,
      lunarDue: null,
      priority: 'medium',
      categoryId: null,
      done: false,
      completedAt: null,
      reminderAt: null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });

    const migration: Migration = {
      targetVersion: 2,
      description: 'test: thêm cờ cho task',
      migrate: async (d) => {
        const all = await d.tasks.toArray();
        for (const t of all) {
          await d.tasks.put({ ...t, priority: 'high' });
        }
      },
    };

    await runMigration(db, migration);

    // Backup đã tạo với đủ dữ liệu TRƯỚC migration
    const backups = await db.backupHistory.toArray();
    expect(backups).toHaveLength(1);
    expect(backups[0]?.reason).toBe('pre-migration');
    const backupData = JSON.parse(backups[0]!.payload);
    expect(backupData.data['tasks'][0].priority).toBe('medium');

    // Migration đã áp dụng
    expect((await db.tasks.get('t1'))?.priority).toBe('high');
  });

  it('MIG-TEST-02: migration lỗi -> rollback, dữ liệu nguyên vẹn, backup còn', async () => {
    await db.events.put({
      id: 'e1',
      calendarId: 'local',
      seriesId: null,
      title: 'Giữ nguyên nhé',
      start: '2026-01-01T08:00',
      end: '2026-01-01T09:00',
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
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });

    const failing: Migration = {
      targetVersion: 2,
      description: 'test: migration gây lỗi giữa chừng',
      migrate: async (d) => {
        await d.events.put({ ...(await d.events.get('e1'))!, title: 'Đã sửa rồi hỏng' });
        throw new Error('boom — lỗi giữa migration');
      },
    };

    await expect(runMigration(db, failing)).rejects.toThrow('boom');

    // Transaction rollback: title cũ giữ nguyên
    expect((await db.events.get('e1'))?.title).toBe('Giữ nguyên nhé');
    // Backup vẫn tồn tại để khôi phục thủ công
    const backups = await db.backupHistory.toArray();
    expect(backups).toHaveLength(1);
    expect(backups[0]?.reason).toBe('pre-migration');
  });

  it('MIG-TEST-03: runPendingMigrations chạy đúng thứ tự + bỏ qua DB trống không backup', async () => {
    // DB mới populate (settings/categories) — xóa sạch để thử nhánh "không có dữ liệu"
    await db.transaction('rw', db.tables, async () => {
      for (const t of db.tables) await t.clear();
    });

    const ran: Migration[] = [
      {
        targetVersion: 2,
        description: 'bước 1',
        migrate: async (d) => {
          await d.appMetadata.put({ key: 'mig2', value: true });
        },
      },
      {
        targetVersion: 3,
        description: 'bước 2',
        migrate: async (d) => {
          await d.appMetadata.put({ key: 'mig3', value: true });
        },
      },
    ];

    for (const m of ran) {
      migrations.push(m);
    }
    try {
      const applied = await runPendingMigrations(db);
      expect(applied.map((m) => m.targetVersion)).toEqual([2, 3]);
      expect((await db.appMetadata.get('mig2'))?.value).toBe(true);
      expect((await db.appMetadata.get('mig3'))?.value).toBe(true);
      // Migration v1 chạy khi DB trống => không backup.
      // Migration v2 chạy khi DB đã có appMetadata (từ v1) => tạo backup hợp lệ.
      const backups = await db.backupHistory.toArray();
      expect(backups).toHaveLength(1);
      expect(backups[0]?.reason).toBe('pre-migration');
      const backupData = JSON.parse(backups[0]!.payload);
      expect(
        backupData.data['appMetadata'].some((m: { key: string }) => m.key === 'mig2'),
      ).toBe(true);
    } finally {
      migrations.length = 0;
    }
  });
});
