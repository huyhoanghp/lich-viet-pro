/**
 * NoteEditor — editor ghi chú (Phase D, LOG #057, v1.8.0).
 * §6.3/§6.4: markdown-lite toolbar nhẹ + autosave 800ms + trạng thái
 * "Đang lưu…/Đã lưu" + draft recovery (appMetadata) + preview checklist.
 * Overlay full-screen ngoài pager — ghost-click guard 350ms (bài học LOG #056).
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { useI18n, type TranslationKey } from '../../i18n';
import type { Note, Notebook } from '../../db/types';
import { updateNote, saveNoteDraft, getNoteDraft, draftIsNewer, hardDeleteNote, tagsFromString } from './noteService';
import { parseNoteBlocks, toggleChecklist, type MdInline } from './notesRender';

const AUTOSAVE_MS = 800;
const GHOST_CLICK_MS = 350;

export interface NoteEditorProps {
  note: Note;
  notebooks: Notebook[];
  onClose: (changed: boolean) => void;
}

export function NoteEditor({ note, notebooks, onClose }: NoteEditorProps): React.JSX.Element {
  const { t } = useI18n();
  const [title, setTitle] = useState(note.title);
  const [body, setBody] = useState(note.body);
  const [tagsText, setTagsText] = useState(note.tags.join(', '));
  const [notebookId, setNotebookId] = useState(note.notebookId);
  const [saveState, setSaveState] = useState<'saved' | 'saving'>('saved');
  const [preview, setPreview] = useState(false);
  const [draft, setDraft] = useState<{ title: string; body: string } | null>(null);
  const [changed, setChanged] = useState(false);
  const bodyRef = useRef<HTMLTextAreaElement>(null);
  const openedAtRef = useRef<number>(0);
  const skipSaveRef = useRef<boolean>(true); // lần đầu mount không autosave

  // ghost-click guard (LOG #056): tap mở editor → click rơi vào overlay → đóng ngay
  useEffect(() => {
    openedAtRef.current = Date.now();
    void (async () => {
      const d = await getNoteDraft(note.id);
      if (d && draftIsNewer(d, note)) setDraft({ title: d.title, body: d.body });
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [note.id]);

  const doSave = useCallback(async (): Promise<void> => {
    const row = await updateNote(note.id, {
      title: title.trim(),
      body,
      tags: tagsFromString(tagsText),
      notebookId,
    });
    if (row) {
      await saveNoteDraft({ id: note.id, title: title.trim(), body, savedAt: row.updatedAt });
    }
    setSaveState('saved');
  }, [note.id, title, body, tagsText, notebookId]);

  // autosave debounce — mọi thay đổi nội dung (bỏ qua lần mount đầu)
  useEffect(() => {
    if (skipSaveRef.current) {
      skipSaveRef.current = false;
      return;
    }
    setSaveState('saving');
    setChanged(true);
    const timer = setTimeout(() => {
      void doSave();
    }, AUTOSAVE_MS);
    return () => clearTimeout(timer);
  }, [title, body, tagsText, notebookId, doSave]);

  // flush khi đóng app/ẩn tab (draft recovery §6.4)
  useEffect(() => {
    const flush = (): void => {
      void doSave();
    };
    const onVis = (): void => {
      if (document.visibilityState === 'hidden') flush();
    };
    window.addEventListener('pagehide', flush);
    document.addEventListener('visibilitychange', onVis);
    return () => {
      window.removeEventListener('pagehide', flush);
      document.removeEventListener('visibilitychange', onVis);
      flush();
    };
  }, [doSave]);

  const tryClose = (): void => {
    if (Date.now() - openedAtRef.current < GHOST_CLICK_MS) return;
    onClose(changed);
  };
  const onOverlayClick = (e: React.MouseEvent<HTMLDivElement>): void => {
    if (e.target === e.currentTarget) tryClose();
  };

  /** Chèn cú pháp markdown quanh selection / prefix đầu dòng. */
  const wrapSelection = (before: string, after: string, linePrefix: string): void => {
    const el = bodyRef.current;
    if (!el) return;
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const val = el.value;
    let next: string;
    let selEnd: number;
    if (linePrefix) {
      const lineStart = val.lastIndexOf('\n', start - 1) + 1;
      if (val.slice(lineStart, lineStart + linePrefix.length) === linePrefix) {
        next = val.slice(0, lineStart) + val.slice(lineStart + linePrefix.length);
        selEnd = Math.max(lineStart, start - linePrefix.length);
      } else {
        next = val.slice(0, lineStart) + linePrefix + val.slice(lineStart);
        selEnd = start + linePrefix.length;
      }
    } else {
      const sel = val.slice(start, end);
      next = `${val.slice(0, start)}${before}${sel}${after}${val.slice(end)}`;
      selEnd = start + before.length + sel.length;
    }
    setBody(next);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(selEnd, selEnd);
    });
  };

  const applyLink = (): void => {
    const el = bodyRef.current;
    if (!el) return;
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const sel = el.value.slice(start, end);
    const text = sel && !sel.startsWith('http') ? sel : t('nb.toolbar.link');
    const href = sel.startsWith('http') ? sel : `https://${sel || ''}`;
    const next = `${el.value.slice(0, start)}[${text}](${href})${el.value.slice(end)}`;
    setBody(next);
  };

  const onPreviewClick = (e: React.MouseEvent<HTMLDivElement>): void => {
    const cb = (e.target as HTMLElement).closest('[data-check-line]');
    if (!cb) return;
    const lineIndex = Number((cb as HTMLElement).dataset.checkLine);
    setBody((b) => toggleChecklist(b, lineIndex));
    setSaveState('saving');
    void doSave();
  };

  const isTrashed = note.state === 'trashed';
  const blocks = parseNoteBlocks(body);
  const doneCount = body.split('\n').filter((l) => /^[-*]\s+\[x\]/i.test(l)).length;
  const totalCount = body.split('\n').filter((l) => /^[-*]\s+\[/i.test(l)).length;

  const actionBtn = (testid: string, label: TranslationKey, icon: string, onClick: () => void): React.JSX.Element => (
    <button type="button" className="btn secondary nb-act" data-testid={testid} onClick={onClick}>
      {icon} {t(label)}
    </button>
  );

  return (
    <div className="nb-overlay" data-testid="nb-editor" onClick={onOverlayClick} role="dialog" aria-modal="true">
      <div className="nb-editor">
        <header className="app-header">
          <div className="app-header-row">
            <button type="button" className="icon-btn" aria-label={t('common.back')} data-testid="nb-editor-close" onClick={tryClose}>
              ‹
            </button>
            <div className="page-title nb-editor-title">{title.trim() || t('nb.newNote')}</div>
            <span className="nb-save-state" data-testid="nb-save-state" data-state={saveState}>
              {saveState === 'saving' ? t('nb.saving') : t('nb.saved')}
            </span>
          </div>
        </header>

        {draft && (
          <div className="card nb-draft" data-testid="nb-draft-banner">
            <span>⚠️ {t('nb.draftFound')}</span>
            <span className="nb-draft-actions">
              <button
                type="button"
                className="btn primary"
                data-testid="nb-draft-restore"
                onClick={() => {
                  skipSaveRef.current = true; // phục hồi không tính là sửa mới
                  setTitle(draft.title);
                  setBody(draft.body);
                  setDraft(null);
                }}
              >
                {t('nb.draftRestore')}
              </button>
              <button type="button" className="btn secondary" onClick={() => setDraft(null)}>
                {t('nb.draftDiscard')}
              </button>
            </span>
          </div>
        )}

        <div className="nb-toolbar" data-testid="nb-toolbar">
          <button type="button" title={t('nb.toolbar.heading')} onClick={() => wrapSelection('', '', '# ')}>H</button>
          <button type="button" title={t('nb.toolbar.bold')} onClick={() => wrapSelection('**', '**', '')}><b>B</b></button>
          <button type="button" title={t('nb.toolbar.italic')} onClick={() => wrapSelection('*', '*', '')}><i>I</i></button>
          <button type="button" title={t('nb.toolbar.list')} onClick={() => wrapSelection('', '', '- ')}>•</button>
          <button type="button" title={t('nb.toolbar.checklist')} onClick={() => wrapSelection('', '', '- [ ] ')}>☑</button>
          <button type="button" title={t('nb.toolbar.link')} onClick={applyLink}>🔗</button>
          <button
            type="button"
            className="nb-preview-toggle"
            onClick={() => setPreview((p) => !p)}
            data-testid="nb-preview-toggle"
          >
            {preview ? `✏️ ${t('nb.editor.write')}` : `👁 ${t('nb.editor.preview')}`}
          </button>
        </div>

        {preview ? (
          <div className="nb-preview" data-testid="nb-preview" onClick={onPreviewClick}>
            {blocks.length === 0 && <p className="muted">—</p>}
            {blocks.map((b, i) => {
              if (b.kind === 'heading') {
                const Tag = `h${Math.min(6, b.level + 1)}` as 'h2';
                return <Tag key={i}>{b.runs.map((r, j) => <InlineRun key={j} run={r} />)}</Tag>;
              }
              if (b.kind === 'list') {
                return (
                  <ul key={i}>
                    {b.items.map((item, j) => (
                      <li key={j}>{item.runs.map((r, k) => <InlineRun key={k} run={r} />)}</li>
                    ))}
                  </ul>
                );
              }
              if (b.kind === 'checklist') {
                return (
                  <div key={i}>
                    {b.items.map((item, j) => (
                      <button
                        key={j}
                        type="button"
                        className={`nb-check ${item.done ? 'done' : ''}`}
                        data-check-line={item.line}
                        data-testid={`nb-check-${item.line}`}
                      >
                        {item.done ? '☑' : '☐'} <span className={item.done ? 'nb-check-done' : ''}>{item.runs.map((r, k) => <InlineRun key={k} run={r} />)}</span>
                      </button>
                    ))}
                  </div>
                );
              }
              return (
                <p key={i}>
                  {b.runs.map((r, j) => (
                    <InlineRun key={j} run={r} />
                  ))}
                </p>
              );
            })}
            {totalCount > 0 && (
              <div className="muted nb-check-progress" data-testid="nb-check-progress">
                {doneCount}/{totalCount}
              </div>
            )}
          </div>
        ) : (
          <div className="nb-write">
            <input
              className="input nb-title-input"
              data-testid="nb-title-input"
              placeholder={t('nb.editor.titlePlaceholder')}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              disabled={isTrashed}
            />
            <textarea
              ref={bodyRef}
              className="input nb-body-input"
              data-testid="nb-body-input"
              placeholder={t('nb.editor.bodyPlaceholder')}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              disabled={isTrashed}
              rows={10}
            />
          </div>
        )}

        <input
          className="input nb-tags-input"
          data-testid="nb-tags-input"
          placeholder={t('nb.editor.tagsPlaceholder')}
          value={tagsText}
          onChange={(e) => setTagsText(e.target.value)}
          disabled={isTrashed}
        />

        {notebooks.length > 1 && (
          <div className="nb-notebook-picker" data-testid="nb-notebook-picker">
            {notebooks.map((nb) => (
              <button
                key={nb.id}
                type="button"
                className={`chip ${notebookId === nb.id ? 'active' : ''}`}
                data-testid={`nb-pick-${nb.id}`}
                onClick={() => setNotebookId(nb.id)}
              >
                {nb.emoji ? `${nb.emoji} ` : ''}
                {nb.title}
              </button>
            ))}
          </div>
        )}

        <div className="nb-actions" data-testid="nb-note-actions">
          {actionBtn('nb-pin', note.pinned ? 'nb.unpin' : 'nb.pin', note.pinned ? '📌' : '📍', () => {
            void updateNote(note.id, { pinned: !note.pinned }).then(() => setChanged(true));
          })}
          {actionBtn('nb-fav', note.favorite ? 'nb.unfavorite' : 'nb.favorite', note.favorite ? '⭐' : '☆', () => {
            void updateNote(note.id, { favorite: !note.favorite }).then(() => setChanged(true));
          })}
          {!isTrashed && note.state === 'archived' &&
            actionBtn('nb-unarchive', 'nb.unarchive', '📤', () => {
              void updateNote(note.id, { state: 'active' }).then(() => setChanged(true));
            })}
          {!isTrashed && note.state === 'active' &&
            actionBtn('nb-archive', 'nb.archive', '🗄️', () => {
              void updateNote(note.id, { state: 'archived' }).then(() => setChanged(true));
            })}
          {isTrashed ? (
            <>
              {actionBtn('nb-restore', 'nb.restore', '♻️', () => {
                void updateNote(note.id, { state: 'active', trashedAt: null }).then(() => setChanged(true));
              })}
              {actionBtn('nb-delete-forever', 'nb.deleteForever', '🗑️', () => {
                if (!window.confirm(t('nb.deleteForeverConfirm'))) return;
                void hardDeleteNote(note.id).then(() => onClose(true));
              })}
            </>
          ) : (
            actionBtn('nb-trash', 'nb.trash', '🗑️', () => {
              void updateNote(note.id, { state: 'trashed', trashedAt: new Date().toISOString() }).then(() =>
                setChanged(true),
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}

function InlineRun({ run }: { run: MdInline }): React.JSX.Element {
  switch (run.t) {
    case 'bold':
      return <strong>{run.v}</strong>;
    case 'italic':
      return <em>{run.v}</em>;
    case 'code':
      return <code>{run.v}</code>;
    case 'link':
      return (
        <a href={run.href} target="_blank" rel="noreferrer noopener">
          {run.v}
        </a>
      );
    default:
      return <>{run.v}</>;
  }
}
