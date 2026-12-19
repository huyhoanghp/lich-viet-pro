/**
 * SearchPage — tìm kiếm toàn cục sự kiện + việc + ghi chú + hồ sơ (10#6 LOG
 * #050; mở rộng Notebook Phase D LOG #057, Sổ hạn Phase E LOG #058).
 */
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { db } from '../../db/db';
import { useI18n } from '../../i18n';
import type { CalendarEvent, DocProfile, Note, Task } from '../../db/types';
import { titleOfNote, bodySnippet } from '../notebook/noteService';
import { fuzzyMatch } from '../../lib/fuzzySearch';

export function SearchPage(): React.JSX.Element {
  const { t, language } = useI18n();
  const navigate = useNavigate();
  const [q, setQ] = useState('');
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [notes, setNotes] = useState<Note[]>([]);
  const [docs, setDocs] = useState<DocProfile[]>([]);

  // nạp dữ liệu thô một lần (DB cục bộ) — lọc theo query client-side
  useEffect(() => {
    void (async () => {
      const evs = await db.events.filter((e) => !e.deleted).toArray();
      const tsks = await db.tasks.toArray();
      const nts = await db.notes.toArray();
      const dcs = await db.docProfiles.toArray();
      setEvents(evs.sort((a, b) => (a.start < b.start ? -1 : 1)));
      setTasks(tsks);
      setNotes(nts);
      setDocs(dcs);
    })();
  }, []);

  const norm = (s: string): string => s.toLowerCase().trim();
  const query = norm(q);

  // LOG #067: fuzzy bỏ dấu + Levenshtein — "hop" ra "Họp", "bao cao" ra "Báo cáo"
  const evHits = useMemo(() => {
    if (!query) return [];
    return events
      .filter((e) => fuzzyMatch(`${e.title}\n${e.notes ?? ''}\n${e.location ?? ''}`, query))
      .slice(0, 20);
  }, [events, query]);

  const taskHits = useMemo(() => {
    if (!query) return [];
    return tasks
      .filter((task) => fuzzyMatch(`${task.title}\n${task.notes ?? ''}`, query))
      .slice(0, 20);
  }, [tasks, query]);

  const noteHits = useMemo(() => {
    if (!query) return [];
    return notes
      .filter((n) => n.state !== 'trashed')
      .filter((n) => fuzzyMatch(`${n.title}\n${n.body}\n${n.tags.join(' ')}`, query))
      .slice(0, 20);
  }, [notes, query]);

  const docHits = useMemo(() => {
    if (!query) return [];
    return docs
      .filter((d) => !d.archived)
      .filter((d) => fuzzyMatch(`${d.title}\n${d.typeName}\n${d.owner}\n${d.identityValue ?? ''}`, query))
      .slice(0, 20);
  }, [docs, query]);

  const fmtDay = (iso: string): string => {
    const locale = language === 'vi' ? 'vi-VN' : 'en-US';
    const d = new Date(iso.length === 10 ? `${iso}T12:00:00` : iso);
    return Number.isNaN(d.getTime()) ? iso : new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short' }).format(d);
  };

  return (
    <div className="search-page">
      <header className="app-header">
        <div className="app-header-row">
          <button type="button" className="icon-btn" aria-label="←" onClick={() => navigate(-1)}>
            ‹
          </button>
          <div className="page-title">{t('search.title')}</div>
        </div>
      </header>

      <div className="search-bar">
        <input
          type="search"
          className="input search-input"
          placeholder={t('search.placeholder')}
          value={q}
          autoFocus
          onChange={(e) => setQ(e.target.value)}
          data-testid="search-input"
        />
      </div>

      {query && evHits.length === 0 && taskHits.length === 0 && noteHits.length === 0 && docHits.length === 0 && (
        <div className="search-empty muted">{t('search.noResults')}</div>
      )}

      {evHits.length > 0 && (
        <>
          <div className="section-label">{t('search.events', { n: evHits.length })}</div>
          <div className="card search-card" data-testid="search-events">
            {evHits.map((e) => (
              <button
                key={e.id}
                type="button"
                className="search-hit"
                onClick={() => navigate(`/calendar?date=${e.start.slice(0, 10)}`)}
              >
                <span className="event-bar" style={{ background: e.color ?? '#2563EB' }} />
                <span className="search-hit-main">
                  <span className="search-hit-title">{e.title}</span>
                  <span className="search-hit-sub">
                    {fmtDay(e.start)}
                    {e.start.length > 10 ? ` · ${e.start.slice(11, 16)}` : ''}
                    {e.location ? ` · ${e.location}` : ''}
                  </span>
                </span>
              </button>
            ))}
          </div>
        </>
      )}

      {taskHits.length > 0 && (
        <>
          <div className="section-label">{t('search.tasks', { n: taskHits.length })}</div>
          <div className="card search-card" data-testid="search-tasks">
            {taskHits.map((task) => (
              <button key={task.id} type="button" className="search-hit" onClick={() => navigate('/tasks')}>
                <span className="event-bar" style={{ background: '#0D9488' }} />
                <span className="search-hit-main">
                  <span className="search-hit-title">{task.title}</span>
                  {task.dueAt && <span className="search-hit-sub">{fmtDay(task.dueAt)}</span>}
                </span>
              </button>
            ))}
          </div>
        </>
      )}

      {noteHits.length > 0 && (
        <>
          <div className="section-label">{t('search.notes', { n: noteHits.length })}</div>
          <div className="card search-card" data-testid="search-notes">
            {noteHits.map((n) => (
              <button
                key={n.id}
                type="button"
                className="search-hit"
                onClick={() => navigate(`/notebook?edit=${n.id}`)}
              >
                <span className="event-bar" style={{ background: '#7C3AED' }} />
                <span className="search-hit-main">
                  <span className="search-hit-title">{titleOfNote(n)}</span>
                  <span className="search-hit-sub">{bodySnippet(n.body, 80)}</span>
                </span>
              </button>
            ))}
          </div>
        </>
      )}

      {docHits.length > 0 && (
        <>
          <div className="section-label">{t('search.docs', { n: docHits.length })}</div>
          <div className="card search-card" data-testid="search-docs">
            {docHits.map((d) => (
              <button
                key={d.id}
                type="button"
                className="search-hit"
                onClick={() => navigate(`/docs?edit=${d.id}`)}
              >
                <span className="event-bar" style={{ background: '#EA580C' }} />
                <span className="search-hit-main">
                  <span className="search-hit-title">
                    {d.group === 'vehicle' ? '🚗 ' : d.group === 'contract' ? '📄 ' : '🧑 '}
                    {d.title}
                  </span>
                  <span className="search-hit-sub">
                    {[d.typeName, d.expiresAt].filter(Boolean).join(' · ') || '—'}
                  </span>
                </span>
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
