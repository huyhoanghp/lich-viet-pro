/**
 * Life Timeline — Service CRUD (Phase H, LOG #062, v2.2.0; §IX).
 * Giữ pattern noteService/docService: write-DB-first, updatedAt mới, notify
 * → scheduleCloudBackup + scheduleRtPush (Backup/Sync tự qua pipeline —
 * backup quét db.tables động; RT bảng 'milestones' LOG #062).
 */

import { db } from '../../db/db';
import type { Milestone, MilestoneKind } from '../../db/types';
import { scheduleCloudBackup } from '../cloud/cloudBackup';
import { scheduleRtPush, rtRecordDeleted } from '../realtime/rtSync';

type Subs = () => void;
const subs = new Set<Subs>();

export function notifyMilestonesChanged(): void {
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

export function onMilestonesChanged(cb: Subs): () => void {
  subs.add(cb);
  return () => {
    subs.delete(cb);
  };
}

const nowIso = (): string => new Date().toISOString();

export const KIND_ICONS: Record<MilestoneKind, string> = {
  birth: '🎂',
  wedding: '💍',
  child: '👶',
  career: '💼',
  achievement: '🏆',
  memory: '📸',
  other: '⭐',
};

export async function listMilestones(): Promise<Milestone[]> {
  return db.milestones.toArray();
}

export interface MilestoneInput {
  title: string;
  kind: MilestoneKind;
  dateISO: string;
  calendarKind: 'solar' | 'lunar';
  lunarDay: number | null;
  lunarMonth: number | null;
  lunarLeap: boolean;
  yearly: boolean;
  icon: string | null;
  photo?: string | null;
  notes: string;
  remindDaysBefore: number;
}

export async function createMilestone(input: MilestoneInput): Promise<string> {
  const now = nowIso();
  const row: Milestone = {
    id: crypto.randomUUID(),
    title: input.title.trim() || 'Dấu mốc',
    kind: input.kind,
    dateISO: input.dateISO,
    calendarKind: input.calendarKind,
    lunarDay: input.lunarDay,
    lunarMonth: input.lunarMonth,
    lunarLeap: input.lunarLeap,
    yearly: input.yearly,
    icon: input.icon ?? KIND_ICONS[input.kind],
    photo: input.photo ?? null,
    notes: input.notes,
    remindDaysBefore: input.remindDaysBefore,
    archived: false,
    createdAt: now,
    updatedAt: now,
  };
  await db.milestones.put(row);
  notifyMilestonesChanged();
  return row.id;
}

export async function updateMilestone(id: string, patch: Partial<Milestone> | MilestoneInput): Promise<void> {
  const row = await db.milestones.get(id);
  if (!row) return;
  const merged: Milestone = { ...row, ...patch } as Milestone;
  await db.milestones.put({ ...merged, updatedAt: nowIso() });
  notifyMilestonesChanged();
}

export async function archiveMilestone(id: string, archived: boolean): Promise<void> {
  await updateMilestone(id, { archived });
}

export async function deleteMilestone(id: string): Promise<void> {
  await db.milestones.delete(id);
  await rtRecordDeleted('milestones', id);
  notifyMilestonesChanged();
}
