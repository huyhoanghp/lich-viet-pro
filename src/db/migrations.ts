import type { LichVietDB } from './db';
import { CURRENT_SCHEMA_VERSION } from './db';
import { createBackup } from './backup';

/**
 * Migration framework — ND yêu cầu D (backup/migration từ kiến trúc ban đầu).
 *
 * Quy tắc bắt buộc cho mọi migration tương lai:
 * 1. KHÔNG sửa version schema đã phát hành. Chỉ thêm `db.version(n+1)`.
 * 2. Migration chạy qua `runMigration()` — tự động tạo backup
 *    (reason='pre-migration') TRƯỚC khi thay đổi dữ liệu.
 * 3. Migration chạy trong transaction — lỗi => rollback, không dữ liệu nửa vời.
 * 4. Ghi ADR + cập nhật chat_lich_viet.md kèm phương án rollback.
 */

export interface Migration {
  targetVersion: number;
  description: string;
  migrate: (db: LichVietDB) => Promise<void>;
}

/** Registry các migration theo thứ tự targetVersion tăng dần. */
export const migrations: Migration[] = [];

/**
 * Chạy toàn bộ migration còn thiếu, mỗi migration kèm backup tự động.
 * Trả về danh sách migration đã chạy.
 */
export async function runPendingMigrations(db: LichVietDB): Promise<Migration[]> {
  const applied: Migration[] = [];
  for (const migration of [...migrations].sort(
    (a, b) => a.targetVersion - b.targetVersion,
  )) {
    await runMigration(db, migration);
    applied.push(migration);
  }
  return applied;
}

/**
 * Chạy 1 migration an toàn:
 * backup (nếu DB có dữ liệu) -> migrate trong transaction -> hoàn tất.
 * Nếu migrate() ném lỗi, transaction rollback và backup vẫn còn nguyên.
 */
export async function runMigration(
  db: LichVietDB,
  migration: Migration,
): Promise<void> {
  if (migration.targetVersion <= 0) {
    throw new Error(`Migration targetVersion phải > 0 (nhận ${migration.targetVersion})`);
  }
  const hasData = await dbHasData(db);
  const backupId = hasData
    ? await createBackup(db, { reason: 'pre-migration', persist: true })
    : null;
  try {
    await db.transaction('rw', db.tables, async () => {
      await migration.migrate(db);
    });
  } catch (err) {
    if (backupId) {
      console.error(
        `[migration] LỖI migration lên v${migration.targetVersion}. ` +
          `Dữ liệu giữ nguyên. Backup an toàn: ${backupId}`,
        err,
      );
    }
    throw err;
  }
}

async function dbHasData(db: LichVietDB): Promise<boolean> {
  const counts = await Promise.all(
    db.tables
      .filter((t) => t.name !== 'backupHistory')
      .map((t) => t.count()),
  );
  return counts.some((c) => c > 0);
}

export { CURRENT_SCHEMA_VERSION };
