/**
 * housekeeping — dọn dữ liệu tích trữ vô hạn (LOG #067, audit sâu).
 * Chạy 1 lần/phiên từ AppShell (delay, không chặn, im lặng):
 *  - Tombstone events (deleted=true): dọn khi !dirty (đã push) hoặc quá 60 ngày.
 *  - reminderJobs fired/dismissed quá 60 ngày (trước đây nằm vĩnh viễn).
 *  - notificationHistory quá 90 ngày (chỉ ghi, không có UI).
 *  - syncConflicts đã resolved quá 30 ngày (kèm 2 snapshot nặng).
 *  - backupHistory: chỉ giữ 3 bản mới nhất (mỗi bản = full-DB JSON).
 */

import { db } from './db';

const TOMBSTONE_KEEP_DAYS = 60;
const REMINDER_JOB_KEEP_DAYS = 60;
const NOTIF_HISTORY_KEEP_DAYS = 90;
const RESOLVED_CONFLICT_KEEP_DAYS = 30;
const BACKUP_HISTORY_KEEP = 3;

function cutoffISO(days: number): string {
  return new Date(Date.now() - days * 86400000).toISOString();
}

export interface HousekeepingReport {
  tombstones: number;
  reminderJobs: number;
  notificationHistory: number;
  conflicts: number;
  backups: number;
}

let ranThisSession = false;

/** Chạy toàn bộ dọn dẹp; idempotent, im lặng khi lỗi từng phần. */
export async function runHousekeeping(): Promise<HousekeepingReport> {
  const report: HousekeepingReport = { tombstones: 0, reminderJobs: 0, notificationHistory: 0, conflicts: 0, backups: 0 };

  try {
    // Tombstone events: !dirty (đã đẩy Google) hoặc cũ hơn 60 ngày
    const cut = cutoffISO(TOMBSTONE_KEEP_DAYS);
    const dead = await db.events
      .filter((e) => e.deleted && (!e.dirty || e.updatedAt < cut))
      .toArray();
    if (dead.length > 0) {
      await db.events.bulkDelete(dead.map((e) => e.id));
      report.tombstones = dead.length;
    }
  } catch {
    /* bỏ qua */
  }

  try {
    const cut = cutoffISO(REMINDER_JOB_KEEP_DAYS);
    const stale = await db.reminderJobs
      .filter((j) => j.state !== 'pending' && j.fireAt < cut)
      .toArray();
    if (stale.length > 0) {
      await db.reminderJobs.bulkDelete(stale.map((j) => j.id));
      report.reminderJobs = stale.length;
    }
  } catch {
    /* bỏ qua */
  }

  try {
    const cut = cutoffISO(NOTIF_HISTORY_KEEP_DAYS);
    const stale = await db.notificationHistory.filter((h) => h.firedAt < cut).toArray();
    if (stale.length > 0) {
      await db.notificationHistory.bulkDelete(stale.map((h) => h.id));
      report.notificationHistory = stale.length;
    }
  } catch {
    /* bỏ qua */
  }

  try {
    const cut = cutoffISO(RESOLVED_CONFLICT_KEEP_DAYS);
    const stale = await db.syncConflicts
      .filter((c) => c.state.startsWith('resolved') && (c.resolvedAt ?? '') < cut)
      .toArray();
    if (stale.length > 0) {
      await db.syncConflicts.bulkDelete(stale.map((c) => c.id));
      report.conflicts = stale.length;
    }
  } catch {
    /* bỏ qua */
  }

  try {
    const all = await db.backupHistory.orderBy('createdAt').toArray();
    if (all.length > BACKUP_HISTORY_KEEP) {
      const old = all.slice(0, all.length - BACKUP_HISTORY_KEEP).map((b) => b.id);
      await db.backupHistory.bulkDelete(old);
      report.backups = old.length;
    }
  } catch {
    /* bỏ qua */
  }

  return report;
}

/** Gọi từ AppShell: 1 lần/phiên, delay 8s cho app khởi động xong. */
export function scheduleHousekeeping(): void {
  if (typeof window === 'undefined' || ranThisSession) return;
  ranThisSession = true;
  setTimeout(() => {
    void runHousekeeping().catch(() => undefined);
  }, 8000);
}
