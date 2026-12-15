import { beforeEach, describe, expect, it } from 'vitest';
import { db, ensureDefaultNotebook, DEFAULT_NOTEBOOK_ID, CURRENT_SCHEMA_VERSION } from './db';
import type { Note } from './types';
import {
  bodySnippet,
  createNote,
  createNotebook,
  deleteNotebook,
  filterAndSortNotes,
  hardDeleteNote,
  listNotebooks,
  restoreNote,
  saveNoteDraft,
  draftIsNewer,
  clearNoteDraftIfStale,
  getNoteDraft,
  searchNotes,
  tagsFromString,
  titleOfNote,
  trashNote,
  updateNote,
  archiveNote,
} from '../features/notebook/noteService';
import { parseNoteBlocks, parseInline, toggleChecklist } from '../features/notebook/notesRender';

/**
 * NDB (Notebook) — Phase D, LOG #057.
 * CRUD + filter/sort/search + tags + snippet + renderer + draft recovery.
 */

const note = (over: Partial<Note>): Note => ({
  id: over.id ?? 'n1',
  notebookId: over.notebookId ?? DEFAULT_NOTEBOOK_ID,
  title: over.title ?? '',
  body: over.body ?? '',
  tags: over.tags ?? [],
  pinned: over.pinned ?? false,
  favorite: over.favorite ?? false,
  state: over.state ?? 'active',
  trashedAt: over.trashedAt ?? null,
  createdAt: over.createdAt ?? '2026-12-15T08:00:00.000Z',
  updatedAt: over.updatedAt ?? '2026-12-15T08:00:00.000Z',
});

describe('NDB — thuần: title/snippet/tags', () => {
  it('NDB-01: titleOfNote — title nhập ưu tiên; rỗng → dòng đầu body (bỏ markdown, cắt 60)', () => {
    expect(titleOfNote({ title: ' Kế hoạch ', body: 'bỏ qua' })).toBe('Kế hoạch');
    const t1 = titleOfNote({ title: '', body: '# Tiêu đề từ body\nNội dung' });
    expect(t1).toBe('Tiêu đề từ body');
    const long = 'x'.repeat(80);
    const t2 = titleOfNote({ title: '', body: `**${long}**` });
    expect(t2.length).toBe(61);
    expect(t2.endsWith('…')).toBe(true);
    expect(titleOfNote({ title: '', body: '' })).toBe('');
  });

  it('NDB-02: bodySnippet — bỏ cú pháp markdown-lite, join dòng, cắt len', () => {
    expect(bodySnippet('# H\n- [ ] mua **sữa**\n- rửa [*chén*](https://x.vn)')).toBe('H ☐ mua sữa rửa chén');
    expect(bodySnippet('á'.repeat(200), 10).length).toBe(11);
  });

  it('NDB-03: tagsFromString — tách phẩy/space, bỏ #, lowercase, dedupe', () => {
    expect(tagsFromString('Việc nhà, #Học tập  học  #việc,nhà')).toEqual(['việc', 'nhà', 'học', 'tập']);
    expect(tagsFromString('  ###  ,;')).toEqual([]);
  });
});

describe('NDB — thuần: filter/sort/search', () => {
  const rows: Note[] = [
    note({ id: 'a', title: 'Ghim cũ', pinned: true, updatedAt: '2026-12-14T08:00:00Z' }),
    note({ id: 'b', title: 'Mới nhất', updatedAt: '2026-12-15T10:00:00Z' }),
    note({ id: 'c', title: 'Lưu trữ', state: 'archived' }),
    note({ id: 'd', title: 'Rác', state: 'trashed', trashedAt: '2026-12-15T09:00:00Z' }),
    note({ id: 'e', title: 'Yêu thích', favorite: true, updatedAt: '2026-12-13T08:00:00Z' }),
    note({ id: 'f', title: 'Khác sổ', notebookId: 'nb-x' }),
  ];

  it('NDB-04: filterAndSortNotes theo chip + ghim trước, mới trước', () => {
    expect(filterAndSortNotes(rows, { kind: 'all' }).map((n) => n.id)).toEqual(['a', 'b', 'f', 'e']);
    expect(filterAndSortNotes(rows, { kind: 'pinned' }).map((n) => n.id)).toEqual(['a']);
    expect(filterAndSortNotes(rows, { kind: 'favorite' }).map((n) => n.id)).toEqual(['e']);
    expect(filterAndSortNotes(rows, { kind: 'archived' }).map((n) => n.id)).toEqual(['c']);
    expect(filterAndSortNotes(rows, { kind: 'trashed' }).map((n) => n.id)).toEqual(['d']);
    expect(filterAndSortNotes(rows, { kind: 'notebook', notebookId: 'nb-x' }).map((n) => n.id)).toEqual(['f']);
  });

  it('NDB-05: searchNotes — title/body/tags, bỏ thùng rác', () => {
    const rows2 = [
      note({ id: '1', title: 'Kế hoạch bảo dưỡng xe', tags: ['xe'] }),
      note({ id: '2', body: 'Ghi chú về BẢO DƯỠNG máy lạnh' }),
      note({ id: '3', title: 'Linh tinh', state: 'trashed' }),
    ];
    expect(searchNotes(rows2, 'bảo dưỡng').map((n) => n.id)).toEqual(['1', '2']);
    expect(searchNotes(rows2, 'XE')).toEqual([rows2[0]]);
    expect(searchNotes(rows2, '')).toEqual([]);
  });
});

describe('NDB — thuần: markdown-lite renderer', () => {
  it('NDB-06: parseNoteBlocks — heading/checklist/list/paragraph + inline', () => {
    const blocks = parseNoteBlocks(
      '# H1\nDòng **đậm** *nghiêng* `code` [link](https://a.vn)\n\n- việc 1\n- việc 2\n- [ ] chưa xong\n- [x] xong rồi',
    );
    expect(blocks.map((b) => b.kind)).toEqual(['heading', 'paragraph', 'list', 'checklist']);
    const list = blocks[2];
    if (list.kind !== 'list') throw new Error('not list');
    expect(list.items).toHaveLength(2);
    const checks = blocks[3];
    if (checks.kind !== 'checklist') throw new Error('not checklist');
    expect(checks.items.map((i) => i.done)).toEqual([false, true]);
    const para = blocks[1];
    if (para.kind !== 'paragraph') throw new Error('not para');
    expect(para.runs.map((r) => r.t)).toEqual(['text', 'bold', 'text', 'italic', 'text', 'code', 'text', 'link']);
    // line index cho checklist toggle
    expect(checks.items[0].line).toBe(5);
    expect(checks.items[1].line).toBe(6);
  });

  it('NDB-07: parseInline — link javascript: bị chặn thành text', () => {
    const runs = parseInline('[x](javascript:alert(1)) [ok](mailto:a@b.c)');
    expect(runs[0].t).toBe('text');
    expect(runs[runs.length - 1].t).toBe('link');
  });

  it('NDB-08: toggleChecklist — bật/tắt đúng dòng, dòng thường giữ nguyên', () => {
    const body = 'đầu\n- [ ] mua sữa\n- [x] quét nhà';
    expect(toggleChecklist(body, 1)).toBe('đầu\n- [x] mua sữa\n- [x] quét nhà');
    expect(toggleChecklist(body, 2)).toBe('đầu\n- [ ] mua sữa\n- [ ] quét nhà');
    expect(toggleChecklist(body, 0)).toBe(body);
    expect(toggleChecklist(body, 99)).toBe(body);
  });
});

describe('NDB — DB CRUD + draft recovery', () => {
  beforeEach(async () => {
    await db.delete();
    await db.open();
  });

  it('NDB-09: ensureDefaultNotebook id cố định + listNotebooks', async () => {
    const nb = await ensureDefaultNotebook();
    expect(nb.id).toBe(DEFAULT_NOTEBOOK_ID);
    expect(nb.system).toBe(true);
    // gọi lại không nhân đôi
    await ensureDefaultNotebook();
    expect(await db.notebooks.count()).toBe(1);
    expect((await listNotebooks()).map((n) => n.id)).toEqual([DEFAULT_NOTEBOOK_ID]);
  });

  it('NDB-10: create/update note — ghi đúng, không đổi gì giữ updatedAt', async () => {
    const id = await createNote(null);
    let row = await db.notes.get(id);
    expect(row?.notebookId).toBe(DEFAULT_NOTEBOOK_ID);
    const updated = await updateNote(id, { title: 'Tiêu đề', body: '# Nội dung', tags: ['a'] });
    expect(updated?.title).toBe('Tiêu đề');
    const u1 = updated?.updatedAt ?? '';
    const same = await updateNote(id, { title: 'Tiêu đề', body: '# Nội dung', tags: ['a'] });
    expect(same?.updatedAt).toBe(u1); // no-op không đụng updatedAt
    row = await db.notes.get(id);
    expect(row?.tags).toEqual(['a']);
  });

  it('NDB-11: trash/restore/archive transitions', async () => {
    const id = await createNote(null);
    await trashNote(id);
    expect((await db.notes.get(id))?.state).toBe('trashed');
    expect((await db.notes.get(id))?.trashedAt).toBeTruthy();
    await restoreNote(id);
    expect((await db.notes.get(id))?.state).toBe('active');
    await archiveNote(id);
    expect((await db.notes.get(id))?.state).toBe('archived');
  });

  it('NDB-12: hardDeleteNote xóa cứng (tombstone RT ngoài scope E2E)', async () => {
    const id = await createNote(null);
    await hardDeleteNote(id);
    expect(await db.notes.get(id)).toBeUndefined();
  });

  it('NDB-13: deleteNotebook — sổ mềm + notes chuyển về sổ mặc định', async () => {
    const nbId = await createNotebook('Công việc');
    const n1 = await createNote(nbId);
    await deleteNotebook(nbId);
    expect((await db.notebooks.get(nbId))?.deleted).toBe(true);
    expect((await db.notes.get(n1))?.notebookId).toBe(DEFAULT_NOTEBOOK_ID);
    // sổ mặc định không xóa được
    await deleteNotebook(DEFAULT_NOTEBOOK_ID);
    expect((await db.notebooks.get(DEFAULT_NOTEBOOK_ID))?.deleted).toBe(false);
  });

  it('NDB-14: draft recovery — save/draftIsNewer/clear', async () => {
    const id = await createNote(null);
    const row = (await db.notes.get(id))!;
    // draft cũ hơn note → không coi là mới hơn
    await saveNoteDraft({ id, title: 'nháp', body: 'nội dung nháp', savedAt: '2020-01-01T00:00:00Z' });
    expect(draftIsNewer((await getNoteDraft(id))!, row)).toBe(false);
    await clearNoteDraftIfStale(id, row);
    expect(await getNoteDraft(id)).toBeNull();
    // draft mới hơn note → khôi phục được
    await saveNoteDraft({ id, title: 'nháp mới', body: 'body mới', savedAt: '2030-01-01T00:00:00Z' });
    expect(draftIsNewer((await getNoteDraft(id))!, row)).toBe(true);
    expect((await getNoteDraft(id))?.title).toBe('nháp mới');
  });

  it('NDB-15: schemaVersion data = 2 (Phase D) — backup mới chặn restore về app cũ', async () => {
    expect(CURRENT_SCHEMA_VERSION).toBe(2);
    const { createBackup, validateBackupFile } = await import('./backup');
    const json = await createBackup(db, { reason: 'manual' });
    const file = await validateBackupFile(json);
    expect(file.schemaVersion).toBe(2);
    // backup tự phủ bảng mới (createBackup quét database.tables)
    expect(Array.isArray(file.data['notebooks'])).toBe(true);
    expect(Array.isArray(file.data['notes'])).toBe(true);
  });
});
