import { db, CURRENT_SCHEMA_VERSION } from './db';
import type { BackupHistory } from './types';

/**
 * Backup / Restore — ND yêu cầu D (§14.2 App_Lich_Viet.md).
 *
 * - Export JSON có version + checksum SHA-256.
 * - Import kiểm tra kind + checksum, CHỈ ghi sau khi caller xác nhận.
 * - Import trong MỘT transaction — lỗi => rollback toàn bộ.
 * - Không tự gửi dữ liệu lên bất kỳ server nào (local-only).
 */

export const BACKUP_FORMAT = {
  app: 'lich-viet-pro',
  kind: 'lich-viet-pro-backup',
  /** Tăng khi thay đổi cấu trúc backup format (khác schemaVersion DB). */
  format: 1,
} as const;

export interface BackupFile {
  app: string;
  kind: string;
  format: number;
  schemaVersion: number;
  exportedAt: string;
  data: Record<string, unknown[]>;
  checksum: string;
}

export interface CreateBackupOptions {
  reason: BackupHistory['reason'];
  /** Lưu payload vào backupHistory trong DB hay chỉ trả về JSON string. */
  persist?: boolean;
}

/** Hex SHA-256 qua WebCrypto (browser + node ≥18). */
export async function sha256Hex(text: string): Promise<string> {
  const bytes = new TextEncoder().encode(text);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

/**
 * Tạo backup toàn bộ bảng (trừ backupHistory để tránh đệ quy).
 * Canonical JSON: key đã sort để checksum ổn định.
 * @returns JSON string của file backup (hoặc id bản ghi nếu persist).
 */
export async function createBackup(
  database = db,
  options: CreateBackupOptions = { reason: 'manual' },
): Promise<string> {
  const data: Record<string, unknown[]> = {};
  for (const table of database.tables) {
    if (table.name === 'backupHistory') continue;
    data[table.name] = await table.toArray();
  }
  const exportedAt = new Date().toISOString();
  const base = {
    ...BACKUP_FORMAT,
    schemaVersion: CURRENT_SCHEMA_VERSION,
    exportedAt,
    data,
  };
  const checksum = await sha256Hex(canonicalJson(base));
  const file: BackupFile = { ...base, checksum };

  if (options.persist) {
    const payload = JSON.stringify(file);
    const id = crypto.randomUUID();
    await database.backupHistory.put({
      id,
      createdAt: exportedAt,
      reason: options.reason,
      schemaVersion: CURRENT_SCHEMA_VERSION,
      sizeBytes: payload.length,
      payload,
    });
    return id;
  }
  return JSON.stringify(file);
}

export class BackupValidationError extends Error {}

/** Kiểm tra tính toàn vẹn của file backup. Ném BackupValidationError nếu sai. */
export async function validateBackupFile(raw: string): Promise<BackupFile> {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new BackupValidationError('File không phải JSON hợp lệ');
  }
  const file = parsed as Partial<BackupFile>;
  if (file.app !== BACKUP_FORMAT.app || file.kind !== BACKUP_FORMAT.kind) {
    throw new BackupValidationError('File không phải bản backup của Lịch Việt Pro');
  }
  if (file.format !== BACKUP_FORMAT.format) {
    throw new BackupValidationError(
      `Backup format ${String(file.format)} không được hỗ trợ (cần ${BACKUP_FORMAT.format})`,
    );
  }
  if (typeof file.schemaVersion !== 'number') {
    throw new BackupValidationError('Thiếu schemaVersion');
  }
  if (file.schemaVersion > CURRENT_SCHEMA_VERSION) {
    throw new BackupValidationError(
      `Backup từ phiên bản DB mới hơn (${file.schemaVersion} > ${CURRENT_SCHEMA_VERSION}). Hãy cập nhật ứng dụng trước khi khôi phục.`,
    );
  }
  if (!file.data || typeof file.data !== 'object') {
    throw new BackupValidationError('Thiếu dữ liệu backup');
  }
  const { checksum, ...rest } = file as BackupFile;
  if (!checksum) throw new BackupValidationError('Thiếu checksum');
  const actual = await sha256Hex(canonicalJson(rest));
  if (actual !== checksum) {
    throw new BackupValidationError('Checksum không khớp — file bị sửa đổi hoặc hỏng');
  }
  return file as BackupFile;
}

/**
 * Khôi phục backup. GỌI SAU KHI người dùng xác nhận ghi đè (UI).
 * validateBackupFile được gọi lại bên trong — không thể bỏ qua.
 * Chỉ thay thế các bảng có trong backup; bảng ngoài backup giữ nguyên.
 * @returns số dòng đã ghi.
 */
export async function restoreBackup(file: BackupFile): Promise<number> {
  await validateBackupFile(JSON.stringify(file));
  let written = 0;
  await db.transaction('rw', db.tables, async () => {
    for (const table of db.tables) {
      const rows = file.data[table.name];
      if (!Array.isArray(rows)) continue;
      await table.clear();
      if (rows.length > 0) {
        // cast an toàn: dữ liệu từ backup cùng schema
        await table.bulkPut(rows as never[]);
        written += rows.length;
      }
    }
  });
  return written;
}

/** Canonical JSON với key sort đệ quy — đầu vào ổn định cho checksum. */
export function canonicalJson(value: unknown): string {
  if (value === null || typeof value !== 'object') {
    return JSON.stringify(value) ?? 'null';
  }
  if (Array.isArray(value)) {
    return `[${value.map((v) => canonicalJson(v)).join(',')}]`;
  }
  const entries = Object.entries(value as Record<string, unknown>)
    .filter(([, v]) => v !== undefined)
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
  return `{${entries.map(([k, v]) => `${JSON.stringify(k)}:${canonicalJson(v)}`).join(',')}}`;
}
