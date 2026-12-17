/**
 * Cloud Backup — sao lưu toàn bộ DB lên Firestore (Phase 5.2, LOG #037;
 * thiết kế lại LOG #040 — "1 bản tự động + N bản lưu tay").
 * Chiến lược (Phương án C): reuse pipeline backup JSON v1 + checksum SHA-256
 * sẵn có → chia chunk <1MB (giới hạn doc Firestore) → users/{uid}/backups.
 * - AUTO (sau notifyEventsChanged, debounce 30s): GHI ĐÈ lên đúng 1 bản
 *   `backups/auto` — đếm backup không tăng dù ND tạo/sửa nhiều sự kiện.
 *   Nội dung không đổi (checksum trùng) → bỏ qua, không ghi.
 * - MANUAL ("Sao lưu ngay"): snapshot riêng theo thời gian, giữ tối đa
 *   KEEP_CLOUD_BACKUPS bản mới nhất (bản cũ tự dọn).
 * Bảng nào backup bảng đó khôi phục; validate lại khi restore (không bỏ qua).
 * B-3: IndexedDB vẫn là nguồn sự thật.
 */

import { db } from '../../db/db';
import { canonicalJson, createBackup, restoreBackup, sha256Hex, validateBackupFile } from '../../db/backup';
import { getFirebaseRuntime } from './firebase';
import { getCloudAccount } from './cloudAuth';

/** Chunk an toàn dưới trần 1MB/doc (chi phí metadata Firestore tính cả key). */
export const CHUNK_SIZE = 600_000;
/** Số bản LƯU TAY (manual) giữ lại — bản auto không tính. */
export const KEEP_CLOUD_BACKUPS = 5;
/** Doc id cố định của bản backup tự động (ghi đè). */
export const AUTO_BACKUP_ID = 'auto';
const AUTO_DEBOUNCE_MS = 30_000;

export interface CloudBackupMeta {
  id: string;
  exportedAt: string;
  createdAt: string;
  sizeBytes: number;
  chunks: number;
  schemaVersion: number;
  checksum: string;
  reason: 'auto' | 'manual';
}

interface CloudMetaDoc {
  lastBackupAt: string | null;
  lastChecksum: string | null;
  lastId: string | null;
  lastSizeBytes: number | null;
}

/* ---------- Helpers thuần (unit test được) ---------- */

/** Chia JSON string thành các chunk ≤ size ký tự, KHÔNG cắt giữa surrogate pair. */
export function splitChunks(json: string, size = CHUNK_SIZE): string[] {
  const parts: string[] = [];
  let start = 0;
  while (start < json.length) {
    let end = Math.min(start + size, json.length);
    // Lùi 1 nếu cắt giữa cặp surrogate (emoji — Firestore từ chối string có surrogate lẻ)
    if (end < json.length && end > start) {
      const code = json.charCodeAt(end - 1);
      if (code >= 0xd800 && code <= 0xdbff) end -= 1;
    }
    parts.push(json.slice(start, end));
    start = end;
  }
  return parts;
}

/** Nối lại JSON từ các chunk theo đúng thứ tự. */
export function joinChunks(parts: string[]): string {
  return parts.join('');
}

/* ---------- Firestore ops ---------- */

/**
 * Checksum NỘI DUNG (schemaVersion + data, KHÔNG gồm exportedAt) — dùng dedupe:
 * createBackup đổi exportedAt mỗi lần nên checksum file luôn khác dù dữ liệu nguyên.
 */
export async function contentChecksumOf(file: { schemaVersion: number; data: Record<string, unknown[]> }): Promise<string> {
  return sha256Hex(canonicalJson({ schemaVersion: file.schemaVersion, data: file.data }));
}

/** Auto backup chỉ ghi khi nội dung THẬT SỰ đổi so với bản auto trước (thuần — unit test được). */
export function shouldSkipAuto(lastChecksum: string | null, lastId: string | null, contentChecksum: string): boolean {
  return lastChecksum === contentChecksum && lastId === AUTO_BACKUP_ID;
}

async function getCloudMetaDoc(firestore: unknown, uid: string): Promise<CloudMetaDoc> {
  const { doc, getDoc } = await import('firebase/firestore');
  const ref = doc(firestore as never, 'users', uid, 'meta', 'cloud');
  const snap = await getDoc(ref as never);
  const data = (snap.data() ?? {}) as Partial<CloudMetaDoc>;
  return {
    lastBackupAt: data.lastBackupAt ?? null,
    lastChecksum: data.lastChecksum ?? null,
    lastId: data.lastId ?? null,
    lastSizeBytes: data.lastSizeBytes ?? null,
  };
}

/**
 * Tạo backup mới (JSON v1 + checksum) → chunk → Firestore.
 * - cloud-auto: GHI ĐÈ `backups/auto` (id cố định) — nội dung không đổi → bỏ qua.
 * - cloud-manual: snapshot mới, prune tự giữ KEEP_CLOUD_BACKUPS bản lưu tay.
 */
export async function uploadBackup(
  reason: 'cloud-auto' | 'cloud-manual',
): Promise<{ ok: boolean; skipped?: boolean; meta?: CloudBackupMeta; error?: string }> {
  try {
    const account = await getCloudAccount();
    if (!account) return { ok: false, error: 'not_signed_in' };
    const { firestore } = await getFirebaseRuntime();
    const { doc, setDoc, getDocs, deleteDoc, query, orderBy, collection } = await import('firebase/firestore');

    const json = await createBackup(db, { reason });
    const meta0 = await getCloudMetaDoc(firestore, account.uid);
    const file = (await validateBackupFile(json)) as {
      checksum: string;
      exportedAt: string;
      schemaVersion: number;
      data: Record<string, unknown[]>;
    };
    const contentChecksum = await contentChecksumOf(file);
    const isAuto = reason === 'cloud-auto';
    if (isAuto && shouldSkipAuto(meta0.lastChecksum, meta0.lastId, contentChecksum)) {
      return { ok: true, skipped: true };
    }

    const parts = splitChunks(json);
    const id = isAuto ? AUTO_BACKUP_ID : `${Date.now().toString(36)}-${crypto.randomUUID().slice(0, 8)}`;
    const backupRef = doc(firestore as never, 'users', account.uid, 'backups', id);

    // Auto ghi đè: xóa parts thừa nếu lần trước chunk nhiều hơn (chunk co lại).
    if (isAuto) {
      const oldParts = await getDocs(collection(firestore as never, 'users', account.uid, 'backups', id, 'parts') as never);
      for (const pd of oldParts.docs) {
        if (Number(pd.id) >= parts.length) await deleteDoc(pd.ref);
      }
    }
    for (let i = 0; i < parts.length; i++) {
      const partRef = doc(firestore as never, 'users', account.uid, 'backups', id, 'parts', String(i));
      await setDoc(partRef as never, { n: i, data: parts[i] });
    }
    const meta: CloudBackupMeta = {
      id,
      exportedAt: file.exportedAt,
      createdAt: new Date().toISOString(),
      sizeBytes: json.length,
      chunks: parts.length,
      schemaVersion: file.schemaVersion,
      checksum: file.checksum,
      reason: isAuto ? 'auto' : 'manual',
    };
    await setDoc(backupRef as never, meta as never);
    await setDoc(doc(firestore as never, 'users', account.uid, 'meta', 'cloud'), {
      lastBackupAt: meta.createdAt,
      lastChecksum: contentChecksum,
      lastId: id,
      lastSizeBytes: meta.sizeBytes,
    } satisfies CloudMetaDoc);

    // Dọn bản LƯU TAY cũ vượt KEEP_CLOUD_BACKUPS (bản auto không bị prune).
    const colRef = collection(firestore as never, 'users', account.uid, 'backups');
    const all = await getDocs(query(colRef as never, orderBy('createdAt', 'desc')));
    let manualCount = 0;
    for (const d of all.docs) {
      if (d.id === AUTO_BACKUP_ID) continue;
      manualCount += 1;
      if (manualCount <= KEEP_CLOUD_BACKUPS) continue;
      const partsCol = collection(firestore as never, 'users', account.uid, 'backups', d.id, 'parts');
      const partsSnap = await getDocs(partsCol as never);
      for (const pd of partsSnap.docs) await deleteDoc(pd.ref);
      await deleteDoc(d.ref);
    }
    return { ok: true, meta };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err) };
  }
}

/** Danh sách backup (mới nhất trước, tối đa 20). */
export async function listCloudBackups(): Promise<CloudBackupMeta[]> {
  const account = await getCloudAccount();
  if (!account) return [];
  const { firestore } = await getFirebaseRuntime();
  const { collection, getDocs, query, orderBy, limit } = await import('firebase/firestore');
  const colRef = collection(firestore as never, 'users', account.uid, 'backups');
  const snap = await getDocs(query(colRef as never, orderBy('createdAt', 'desc'), limit(20)));
  return snap.docs.map((d) => d.data() as CloudBackupMeta);
}

/** Đọc đủ parts → JSON string nguyên vẹn (validate do caller/restore thực hiện). */
export async function downloadBackupJson(id: string): Promise<string> {
  const account = await getCloudAccount();
  if (!account) throw new Error('not_signed_in');
  const { firestore } = await getFirebaseRuntime();
  const { doc, getDoc, collection, getDocs, query, orderBy } = await import('firebase/firestore');
  const metaSnap = await getDoc(doc(firestore as never, 'users', account.uid, 'backups', id) as never);
  if (!metaSnap.exists()) throw new Error('backup_not_found');
  const partsCol = collection(firestore as never, 'users', account.uid, 'backups', id, 'parts');
  const snap = await getDocs(query(partsCol as never, orderBy('n')));
  const parts: string[] = snap.docs.map((d) => String((d.data() as { data: string }).data));
  if (parts.length === 0) throw new Error('backup_empty');
  return joinChunks(parts);
}

/**
 * Khôi phục từ cloud. UI phải confirm trước. Tự tạo backup cục bộ
 * 'pre-cloud-restore' (persist) trước khi ghi đè — đường lui an toàn.
 * @returns số dòng đã ghi.
 */
export async function restoreFromCloud(id: string): Promise<number> {
  const json = await downloadBackupJson(id);
  const file = await validateBackupFile(json);
  await createBackup(db, { reason: 'pre-cloud-restore', persist: true });
  return restoreBackup(file);
}

export async function getCloudLastBackupInfo(): Promise<CloudMetaDoc> {
  const account = await getCloudAccount();
  if (!account) return { lastBackupAt: null, lastChecksum: null, lastId: null, lastSizeBytes: null };
  const { firestore } = await getFirebaseRuntime();
  return getCloudMetaDoc(firestore, account.uid);
}

/** (LOG #066) Meta sau khi xoá backup id — nếu id là bản cuối (lastId) thì clear dedupe để auto chạy lại. Thuần — unit test được. */
export function metaAfterDelete(meta: CloudMetaDoc, deletedId: string): CloudMetaDoc {
  if (meta.lastId !== deletedId) return meta;
  return { lastBackupAt: null, lastChecksum: null, lastId: null, lastSizeBytes: null };
}

/** (LOG #066 yêu cầu ND) Xoá vĩnh viễn 1 backup cloud: parts + meta doc + dọn meta dedupe. */
export async function deleteCloudBackup(id: string): Promise<void> {
  const account = await getCloudAccount();
  if (!account) throw new Error('not_signed_in');
  const { firestore } = await getFirebaseRuntime();
  const { doc, deleteDoc, getDocs, collection, setDoc } = await import('firebase/firestore');
  const partsCol = collection(firestore as never, 'users', account.uid, 'backups', id, 'parts');
  const partsSnap = await getDocs(partsCol as never);
  for (const pd of partsSnap.docs) await deleteDoc(pd.ref);
  await deleteDoc(doc(firestore as never, 'users', account.uid, 'backups', id) as never);
  const meta = await getCloudMetaDoc(firestore, account.uid);
  const next = metaAfterDelete(meta, id);
  if (next !== meta) {
    await setDoc(doc(firestore as never, 'users', account.uid, 'meta', 'cloud'), next as never);
  }
}

/* ---------- Auto backup (debounce + dedupe) ---------- */

let autoTimer: ReturnType<typeof setTimeout> | null = null;
let lastRunAt = 0;

/** Hẹn giờ auto backup sau mutation. An toàn gọi bất kỳ đâu (node/window). */
export function scheduleCloudBackup(): void {
  if (typeof window === 'undefined') return;
  if (autoTimer) clearTimeout(autoTimer);
  autoTimer = setTimeout(() => {
    autoTimer = null;
    lastRunAt = Date.now();
    void runAutoBackup();
  }, AUTO_DEBOUNCE_MS);
}

/** Chạy auto backup nếu điều kiện đủ (config + đăng nhập + bật auto). */
export async function runAutoBackup(): Promise<void> {
  try {
    const s = await db.settings.get('app');
    if (s?.cloudAutoBackup === false) return;
    const account = await getCloudAccount();
    if (!account) return;
    await uploadBackup('cloud-auto');
  } catch {
    /* im lặng — auto backup không được phá UI; lần sau thử lại */
  }
}

/** Chạy ngay nếu có hẹn giờ đang treo (E2E/test — không đợi 30s). */
export async function flushPendingCloudBackup(): Promise<void> {
  if (!autoTimer) return;
  clearTimeout(autoTimer);
  autoTimer = null;
  await runAutoBackup();
}

export function getLastAutoRunAt(): number {
  return lastRunAt;
}
