/**
 * NotebookPage — Sổ ghi chép (Phase D, LOG #057, v1.8.0; màn 7 UI/UX v2).
 * 2 cấp Sổ → ghi chú; chips lọc (Ghim/Yêu thích/Lưu trữ/Thùng rác);
 * search client-side; thẻ ghi chú (title/snippet/tags/meta);
 * FAB ⊕ tạo ngay (note rỗng vào DB trước — không mất khi app chết);
 * mở editor qua ?edit=<id> / ?new=1 (search hit + PWA shortcut dùng chung).
 */
import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useI18n, type TranslationKey } from '../../i18n';
import type { Note, Notebook } from '../../db/types';
import {
  listNotebooks,
  listNotes,
  createNote,
  createNotebook,
  renameNotebook,
  deleteNotebook,
  getNote,
  hardDeleteNote,
  onNotesChanged,
  filterAndSortNotes,
  searchNotes,
  titleOfNote,
  bodySnippet,
  type NoteFilter,
} from './noteService';
import { NoteEditor } from './NoteEditor';

type FilterKind = Extract<NoteFilter['kind'], 'all' | 'pinned' | 'favorite' | 'archived' | 'trashed'>;

const FILTER_KINDS: Array<{ kind: FilterKind; labelKey: TranslationKey; icon: string; testid: string }> = [
  { kind: 'all', labelKey: 'nb.filter.all', icon: '📋', testid: 'nb-filter-all' },
  { kind: 'pinned', labelKey: 'nb.filter.pinned', icon: '📌', testid: 'nb-filter-pinned' },
  { kind: 'favorite', labelKey: 'nb.filter.favorite', icon: '⭐', testid: 'nb-filter-favorite' },
  { kind: 'archived', labelKey: 'nb.filter.archived', icon: '🗄️', testid: 'nb-filter-archived' },
  { kind: 'trashed', labelKey: 'nb.filter.trashed', icon: '🗑️', testid: 'nb-filter-trashed' },
];

export function NotebookPage(): React.JSX.Element {
  const { t } = useI18n();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [notebooks, setNotebooks] = useState<Notebook[]>([]);
  const [notes, setNotes] = useState<Note[]>([]);
  const [filterKind, setFilterKind] = useState<FilterKind>('all');
  const [notebookFilter, setNotebookFilter] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const reload = useCallback(async (): Promise<void> => {
    const [nbs, ns] = await Promise.all([listNotebooks(), listNotes()]);
    setNotebooks(nbs);
    setNotes(ns);
    setLoading(false);
  }, []);

  useEffect(() => {
    let alive = true;
    void (async () => {
      const [nbs, ns] = await Promise.all([listNotebooks(), listNotes()]);
      if (!alive) return;
      setNotebooks(nbs);
      setNotes(ns);
      setLoading(false);
    })();
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    return onNotesChanged(() => {
      void reload();
    });
  }, [reload]);

  // mở editor từ param (?edit=<id> / ?new=1[&nb=<notebookId>]);
  // param mất (hash đổi / reload cùng document) → đóng editor
  useEffect(() => {
    void (async () => {
      const editId = searchParams.get('edit');
      const isNew = searchParams.get('new');
      if (editId) {
        const note = await getNote(editId);
        if (note) setEditingId(note.id);
        else setSearchParams({}, { replace: true });
      } else if (isNew) {
        const nbParam = searchParams.get('nb');
        const id = await createNote(nbParam);
        setEditingId(id);
        setSearchParams({ edit: id }, { replace: true });
      } else {
        setEditingId(null);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  const closeEditor = (changed: boolean): void => {
    setEditingId(null);
    setSearchParams({}, { replace: true });
    if (changed) void reload();
  };

  const filter: NoteFilter =
    notebookFilter && filterKind === 'all'
      ? { kind: 'notebook', notebookId: notebookFilter }
      : ({ kind: filterKind } as NoteFilter);
  const visible = query.trim() ? searchNotes(notes, query) : filterAndSortNotes(notes, filter);
  const trashCount = notes.filter((n) => n.state === 'trashed').length;
  const editingNote = editingId ? notes.find((n) => n.id === editingId) : null;

  const fmtWhen = (iso: string): string => {
    const locale = 'vi-VN';
    const d = new Date(iso);
    const now = new Date();
    if (d.toDateString() === now.toDateString()) {
      return new Intl.DateTimeFormat(locale, { hour: '2-digit', minute: '2-digit' }).format(d);
    }
    return new Intl.DateTimeFormat(locale, { day: '2-digit', month: '2-digit' }).format(d);
  };

  const emptyTrash = async (): Promise<void> => {
    if (trashCount === 0) return;
    if (!window.confirm(t('nb.emptyTrashConfirm', { n: trashCount }))) return;
    const trashed = notes.filter((n) => n.state === 'trashed');
    for (const n of trashed) await hardDeleteNote(n.id);
  };

  const newNotebook = async (): Promise<void> => {
    const title = window.prompt(t('nb.notebook.new'));
    if (title === null || !title.trim()) return;
    await createNotebook(title);
  };

  return (
    <>
      <header className="app-header">
        <div className="app-header-row">
          <button type="button" className="icon-btn" aria-label={t('common.back')} onClick={() => navigate('/')}>
            ‹
          </button>
          <div className="page-title">{t('nb.title')}</div>
          <button type="button" className="icon-btn" aria-label={t('nb.notebook.new')} data-testid="nb-new-notebook" onClick={() => void newNotebook()}>
            ＋
          </button>
        </div>
      </header>

      <input
        type="search"
        className="input nb-search"
        data-testid="nb-search-input"
        placeholder={t('nb.searchPlaceholder')}
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />

      <div className="nb-chips" data-testid="nb-filters">
        {FILTER_KINDS.map((f) => (
          <button
            key={f.kind}
            type="button"
            className={`chip ${filterKind === f.kind ? 'active' : ''}`}
            data-testid={f.testid}
            onClick={() => {
              setFilterKind(f.kind);
              if (f.kind !== 'all') setNotebookFilter(null);
            }}
          >
            {f.icon} {t(f.labelKey)}
            {f.kind === 'trashed' && trashCount > 0 ? ` (${trashCount})` : ''}
          </button>
        ))}
      </div>

      <div className="nb-chips" data-testid="nb-notebook-chips">
        <button
          type="button"
          className={`chip ${notebookFilter === null && filterKind === 'all' ? 'active' : ''}`}
          data-testid="nb-chip-all"
          onClick={() => {
            setNotebookFilter(null);
            setFilterKind('all');
          }}
        >
          {t('nb.notebook.all')}
        </button>
        {notebooks.map((nb) => (
          <span key={nb.id} className="nb-chip-wrap">
            <button
              type="button"
              className={`chip ${notebookFilter === nb.id ? 'active' : ''}`}
              data-testid={`nb-chip-${nb.id}`}
              onClick={() => {
                setNotebookFilter(nb.id);
                setFilterKind('all');
              }}
            >
              {nb.emoji ? `${nb.emoji} ` : ''}
              {nb.title}
            </button>
            {!nb.system && (
              <span className="nb-chip-menu" data-testid={`nb-chip-menu-${nb.id}`}>
                <button
                  type="button"
                  aria-label={t('nb.notebook.rename')}
                  onClick={() => {
                    const title = window.prompt(t('nb.notebook.rename'), nb.title);
                    if (title !== null && title.trim()) void renameNotebook(nb.id, title);
                  }}
                >
                  ✎
                </button>
                <button
                  type="button"
                  aria-label={t('nb.notebook.delete')}
                  onClick={() => {
                    if (!window.confirm(t('nb.notebook.deleteConfirm', { title: nb.title }))) return;
                    void deleteNotebook(nb.id);
                  }}
                >
                  ✕
                </button>
              </span>
            )}
          </span>
        ))}
      </div>

      {filterKind === 'trashed' && trashCount > 0 && (
        <button type="button" className="btn secondary nb-empty-trash" data-testid="nb-empty-trash" onClick={() => void emptyTrash()}>
          🧹 {t('nb.emptyTrash')}
        </button>
      )}

      <div className="card nb-list" data-testid="nb-list">
        {loading ? (
          <div className="muted">…</div>
        ) : visible.length === 0 ? (
          <div className="nb-empty" data-testid="nb-empty">
            <div style={{ fontSize: 40 }}>📒</div>
            <h3>{query ? t('search.noResults') : t('nb.empty')}</h3>
            {!query && <p className="muted">{t('nb.emptySub')}</p>}
          </div>
        ) : (
          visible.map((n) => {
            const nb = notebooks.find((b) => b.id === n.notebookId);
            return (
              <button key={n.id} type="button" className="search-hit nb-card" data-testid={`nb-card-${n.id}`} onClick={() => setEditingId(n.id)}>
                <span className="nb-card-icon">{nb?.emoji ?? '📝'}</span>
                <span className="search-hit-main">
                  <span className="search-hit-title">
                    {n.pinned ? '📌 ' : ''}
                    {n.favorite ? '⭐ ' : ''}
                    {titleOfNote(n) || t('nb.newNote')}
                  </span>
                  <span className="search-hit-sub">{bodySnippet(n.body) || '—'}</span>
                  <span className="nb-card-meta">
                    <span className="muted">{fmtWhen(n.updatedAt)}</span>
                    {nb && <span className="muted"> · {nb.title}</span>}
                    {n.state === 'archived' && <span className="chip warn nb-badge">{t('nb.archivedBadge')}</span>}
                    {n.state === 'trashed' && <span className="chip warn nb-badge">{t('nb.trashBadge')}</span>}
                    {n.tags.slice(0, 3).map((tag) => (
                      <span key={tag} className="chip nb-badge">
                        #{tag}
                      </span>
                    ))}
                  </span>
                </span>
              </button>
            );
          })
        )}
      </div>

      {filterKind === 'all' && visible.length > 0 && (
        <div className="muted nb-count" data-testid="nb-count">
          {t('nb.notebookCount', { n: visible.length })}
        </div>
      )}

      <button
        type="button"
        className="fab fab-solo"
        aria-label={t('nb.newNote')}
        data-testid="nb-fab"
        onClick={() => setSearchParams({ new: '1' })}
      >
        ⊕
      </button>

      {editingNote && <NoteEditor note={editingNote} notebooks={notebooks} onClose={closeEditor} />}
    </>
  );
}
