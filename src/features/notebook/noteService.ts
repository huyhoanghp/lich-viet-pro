/**
 * noteService — CRUD Notebook/Ghi chú (Phase D, LOG #057, v1.8.0).
 *
 * Nguyên tắc (giữ pattern eventService):
 * - Write-DB-first; mọi mutation set updatedAt mới + notifyNotesChanged
 *   (scheduleCloudBackup + scheduleRtPush).
 * - Xóa cứng note/notebook → tombstone RT (rtRecordDeleted) — thiết bị khác
 *   biết mà xóa theo (pattern task).
 * - Sổ xóa MỀM (deleted:true) — ghi chú trong sổ chuyển về sổ mặc định.
 * - Thùng rác: state='trashed' + trashedAt; khôi phục về 'active'.
 * - Offline CRUD hoàn toàn (IndexedDB là nguồn sự thật — B-3).
 */

import { db, DEFAULT_NOTEBOOK_ID, ensureDefaultNotebook } from '../../db/db';
import type { Note, NoteState, Notebook } from '../../db/types';
import { scheduleCloudBackup } from '../cloud/cloudBackup';
import { scheduleRtPush, rtRecordDeleted } from '../realtime/rtSync';

/* ---------- Notify (pattern notifyEventsChanged) ---------- */

type NotesSub = () => void;
const subs = new Set<NotesSub>();

export function notifyNotesChanged(): void {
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

export function onNotesChanged(cb: NotesSub): () => void {
  subs.add(cb);
  return () => {
    subs.delete(cb);
  };
}

/* ---------- Thuần helpers (unit test được) ---------- */

const nowIso = (): string => new Date().toISOString();

/** Tiêu đề hiển thị: title nhập; rỗng → dòng đầu body (cắt 60 ký tự). */
export function titleOfNote(note: Pick<Note, 'title' | 'body'>): string {
  const t = note.title.trim();
  if (t) return t;
  const firstLine = note.body
    .split('\n')
    .map((l) => l.replace(/^#{1,6}\s+/, '').replace(/[*`>-]/g, '').trim())
    .find((l) => l.length > 0);
  const line = firstLine ?? '';
  return line.length > 60 ? `${line.slice(0, 60)}…` : line;
}

/** Preview gọn: bỏ cú pháp markdown-lite (checklist → ☑/☐), cắt len ký tự. */
export function bodySnippet(body: string, len = 120): string {
  const text = body
    .split('\n')
    .map((l) =>
      l
        .replace(/^#{1,6}\s+/, '')
        .replace(/^[-*]\s+\[([ xX])\]\s+/, (_m, c: string) => (c.toLowerCase() === 'x' ? '☑ ' : '☐ '))
        .replace(/^[-*]\s+/, '')
        .replace(/\*\*(.+?)\*\*/g, '$1')
        .replace(/\*(.+?)\*/g, '$1')
        .replace(/`(.+?)`/g, '$1')
        .replace(/\[(.+?)\]\((.+?)\)/g, '$1')
        .trim(),
    )
    .filter((l) => l.length > 0)
    .join(' ');
  return text.length > len ? `${text.slice(0, len)}…` : text;
}

/**
 * Chuỗi tags → mảng normalize: tách phẩy/space, bỏ '#', lowercase, dedupe,
 * rỗng bỏ. "Việc nhà, #Học tập" → ['việc nhà', 'học tập'].
 */
export function tagsFromString(raw: string): string[] {
  const out: string[] = [];
  for (const piece of raw.split(/[,;\s]+/)) {
    const tag = piece.replace(/^#+/, '').trim().toLowerCase();
    if (tag && !out.includes(tag)) out.push(tag);
  }
  return out;
}

/** Điều kiện lọc theo chip (đơn vị: listNotes dùng). */
export type NoteFilter =
  | { kind: 'all' }
  | { kind: 'pinned' }
  | { kind: 'favorite' }
  | { kind: 'archived' }
  | { kind: 'trashed' }
  | { kind: 'notebook'; notebookId: string };

/** Lọc + sắp: ghim trước, mới cập nhật trước; trash theo trashedAt mới nhất. */
export function filterAndSortNotes(notes: Note[], filter: NoteFilter): Note[] {
  let rows = notes;
  switch (filter.kind) {
    case 'all':
      rows = notes.filter((n) => n.state === 'active');
      break;
    case 'pinned':
      rows = notes.filter((n) => n.state === 'active' && n.pinned);
      break;
    case 'favorite':
      rows = notes.filter((n) => n.state === 'active' && n.favorite);
      break;
    case 'archived':
      rows = notes.filter((n) => n.state === 'archived');
      break;
    case 'trashed':
      rows = notes.filter((n) => n.state === 'trashed');
      break;
    case 'notebook':
      rows = notes.filter((n) => n.state === 'active' && n.notebookId === filter.notebookId);
      break;
  }
  return [...rows].sort((a, b) => {
    if (filter.kind === 'trashed') {
      return (b.trashedAt ?? b.updatedAt) > (a.trashedAt ?? a.updatedAt) ? 1 : -1;
    }
    if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
    return a.updatedAt > b.updatedAt ? -1 : 1;
  });
}

/** Tìm kiếm toàn văn: title + body + tags (không phân biệt hoa/thường). */
export function searchNotes(notes: Note[], query: string): Note[] {
  const q = query.toLowerCase().trim();
  if (!q) return [];
  return notes
    .filter((n) => {
      if (n.state === 'trashed') return false;
      const hay = `${n.title}\n${n.body}\n${n.tags.join(' ')}`.toLowerCase();
      return hay.includes(q);
    })
    .sort((a, b) => (a.updatedAt > b.updatedAt ? -1 : 1));
}

/* ---------- Notebooks ---------- */

export async function listNotebooks(): Promise<Notebook[]> {
  await ensureDefaultNotebook();
  const rows = await db.notebooks.toArray();
  return rows
    .filter((n) => !n.deleted)
    .sort((a, b) => (a.sortOrder !== b.sortOrder ? a.sortOrder - b.sortOrder : a.createdAt < b.createdAt ? -1 : 1));
}

export async function createNotebook(title: string, emoji: string | null = null): Promise<string> {
  await ensureDefaultNotebook();
  const now = nowIso();
  const count = await db.notebooks.filter((n) => !n.deleted).count();
  const row: Notebook = {
    id: crypto.randomUUID(),
    title: title.trim() || 'Sổ mới',
    emoji,
    sortOrder: count,
    system: false,
    deleted: false,
    createdAt: now,
    updatedAt: now,
  };
  await db.notebooks.put(row);
  notifyNotesChanged();
  return row.id;
}

export async function renameNotebook(id: string, title: string, emoji?: string | null): Promise<void> {
  const row = await db.notebooks.get(id);
  if (!row || row.system) return;
  const next: Notebook = {
    ...row,
    title: title.trim() || row.title,
    emoji: emoji === undefined ? row.emoji : emoji,
    updatedAt: nowIso(),
  };
  await db.notebooks.put(next);
  notifyNotesChanged();
}

/**
 * Xóa sổ (mềm): sổ ẩn đi; ghi chú bên trong chuyển về sổ mặc định
 * (không mất dữ liệu — §6.2 ND tự xóa sổ nhưng ghi chú là tài sản).
 */
export async function deleteNotebook(id: string): Promise<void> {
  const row = await db.notebooks.get(id);
  if (!row || row.system || row.deleted) return;
  const now = nowIso();
  await db.notebooks.put({ ...row, deleted: true, updatedAt: now });
  const moved = await db.notes.where('notebookId').equals(id).toArray();
  if (moved.length > 0) {
    await db.notes.bulkPut(moved.map((n) => ({ ...n, notebookId: DEFAULT_NOTEBOOK_ID, updatedAt: now })));
  }
  notifyNotesChanged();
}

/* ---------- Notes ---------- */

export async function listNotes(): Promise<Note[]> {
  await ensureDefaultNotebook();
  return db.notes.toArray();
}

export async function getNote(id: string): Promise<Note | undefined> {
  return db.notes.get(id);
}

/**
 * Tạo ghi chú TRỐNG ngay trong DB (write-DB-first — mất điện giữa chừng
 * vẫn còn bản ghi rỗng; nội dung gõ vào editor do autosave giữ).
 */
export async function createNote(notebookId: string | null = null): Promise<string> {
  await ensureDefaultNotebook();
  const now = nowIso();
  const row: Note = {
    id: crypto.randomUUID(),
    notebookId: notebookId ?? DEFAULT_NOTEBOOK_ID,
    title: '',
    body: '',
    tags: [],
    pinned: false,
    favorite: false,
    state: 'active',
    trashedAt: null,
    createdAt: now,
    updatedAt: now,
  };
  await db.notes.put(row);
  notifyNotesChanged();
  return row.id;
}

/** Ghi nội dung (autosave + mọi sửa). Nếu không đổi gì → bỏ qua (giữ updatedAt). */
export async function updateNote(
  id: string,
  patch: Partial<Pick<Note, 'title' | 'body' | 'tags' | 'notebookId' | 'pinned' | 'favorite' | 'state' | 'trashedAt'>>,
): Promise<Note | undefined> {
  const row = await db.notes.get(id);
  if (!row) return undefined;
  const merged: Note = { ...row, ...patch };
  if (
    merged.title === row.title &&
    merged.body === row.body &&
    merged.notebookId === row.notebookId &&
    merged.pinned === row.pinned &&
    merged.favorite === row.favorite &&
    merged.state === row.state &&
    merged.trashedAt === row.trashedAt &&
    merged.tags.length === row.tags.length &&
    merged.tags.every((t, i) => t === row.tags[i])
  ) {
    return row;
  }
  merged.updatedAt = nowIso();
  await db.notes.put(merged);
  notifyNotesChanged();
  return merged;
}

/** Vào thùng rác (khôi phục được). */
export async function trashNote(id: string): Promise<void> {
  await updateNote(id, { state: 'trashed', trashedAt: nowIso() });
}

/** Khôi phục từ thùng rác / lưu trữ. */
export async function restoreNote(id: string): Promise<void> {
  await updateNote(id, { state: 'active', trashedAt: null });
}

/** Lưu trữ (ẩn khỏi danh sách chính). */
export async function archiveNote(id: string): Promise<void> {
  await updateNote(id, { state: 'archived', trashedAt: null });
}

/** Xóa CỨNG khỏi DB + tombstone RT (máy khác xóa theo). */
export async function hardDeleteNote(id: string): Promise<void> {
  await db.notes.delete(id);
  await rtRecordDeleted('notes', id);
  notifyNotesChanged();
}

/* ---------- Draft recovery (§6.4) ---------- */

export const NOTE_DRAFT_KEY = 'noteDraft';

export interface NoteDraft {
  id: string;
  title: string;
  body: string;
  savedAt: string;
}

/** Ghi bản nháp (appMetadata — không phải Note) sau mỗi lần autosave. */
export async function saveNoteDraft(draft: NoteDraft): Promise<void> {
  await db.appMetadata.put({ key: NOTE_DRAFT_KEY, value: draft });
}

export async function getNoteDraft(id: string): Promise<NoteDraft | null> {
  const row = await db.appMetadata.get(NOTE_DRAFT_KEY);
  const draft = row?.value as NoteDraft | undefined;
  return draft && draft.id === id ? draft : null;
}

/**
 * Nháp còn mới hơn bản ghi? (app bị đóng đột ngột trước khi autosave DB kịp
 * — draft luôn ghi cùng lúc nên so theo ISO; mới hơn → hỏi khôi phục).
 */
export function draftIsNewer(draft: NoteDraft, note: Pick<Note, 'updatedAt'>): boolean {
  return draft.savedAt > note.updatedAt;
}

/** Draft hết giá trị (note đã cùng mức) → dọn. */
export async function clearNoteDraftIfStale(id: string, note: Pick<Note, 'updatedAt'>): Promise<void> {
  const draft = await getNoteDraft(id);
  if (draft && !draftIsNewer(draft, note)) {
    await db.appMetadata.delete(NOTE_DRAFT_KEY);
  }
}

/* ---------- Re-export tiện dụng ---------- */

export type { Note, NoteState, Notebook };
export { DEFAULT_NOTEBOOK_ID };
