import { useEffect, useMemo, useState } from 'react';
import { db } from '../../db/db';
import type { Task } from '../../db/types';
import { useI18n } from '../../i18n';
import { notifyEventsChanged, createEvent } from '../events/eventService';
import { rtRecordDeleted } from '../realtime/rtSync';
import { syncGoogleTasks, type TasksSyncResult } from '../sync/tasksSync';
import { getStoredClientId } from '../sync/syncBridge';
import { isGoogleConfigured } from '../google/gis';
import { logActivity } from '../activity/activityLog';

function pad2(n: number): string {
  return `${n}`.padStart(2, '0');
}

function isoOf(d: Date): string {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

/** Tasks — To-do cơ bản (Phase 3): CRUD + hạn + ưu tiên + hoàn thành. */
export function TasksPage(): React.JSX.Element {
  const { t } = useI18n();
  const [tasks, setTasks] = useState<Task[] | null>(null);
  const [draft, setDraft] = useState('');
  const [draftDue, setDraftDue] = useState('');
  const [draftPriority, setDraftPriority] = useState<Task['priority']>('medium');
  const [showDone, setShowDone] = useState(false);
  const [gSyncing, setGSyncing] = useState(false);
  const [gStatus, setGStatus] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  const priorityRank = (p: Task['priority']): number => (p === 'high' ? 0 : p === 'medium' ? 1 : 2);

  const load = (): void => {
    void db.tasks.toArray().then((list) => {
      list.sort((a, b) => {
        if (a.done !== b.done) return a.done ? 1 : -1;
        const da = a.dueAt ?? '9999-12-31';
        const dbb = b.dueAt ?? '9999-12-31';
        if (da !== dbb) return da < dbb ? -1 : 1;
        const pr = priorityRank(a.priority) - priorityRank(b.priority);
        return pr !== 0 ? pr : a.createdAt.localeCompare(b.createdAt);
      });
      setTasks(list);
    });
  };

  useEffect(load, []);

  const addTask = async (): Promise<void> => {
    const title = draft.trim();
    if (!title) return;
    const now = new Date().toISOString();
    const task: Task = {
      id: crypto.randomUUID(),
      title,
      notes: null,
      dueAt: draftDue || null,
      lunarDue: null,
      priority: draftPriority,
      categoryId: null,
      done: false,
      completedAt: null,
      reminderAt: null,
      createdAt: now,
      updatedAt: now,
    };
    await db.tasks.put(task);
    setDraft('');
    setDraftDue('');
    setDraftPriority('medium');
    notifyEventsChanged();
    load();
  };

  const toggle = async (task: Task): Promise<void> => {
    const now = new Date().toISOString();
    await db.tasks.update(task.id, { done: !task.done, completedAt: task.done ? null : now, updatedAt: now });
    notifyEventsChanged();
    load();
  };

  const remove = async (task: Task): Promise<void> => {
    if (window.confirm(t('tasks.deleteConfirm'))) {
      await db.tasks.delete(task.id);
      void rtRecordDeleted('tasks', task.id); // tombstone — máy khác xóa theo (Phase 7)
      // 8.10: hoàn tác xóa việc = khôi phục đúng bản ghi
      void logActivity('task', 'delete', task.title, {
        type: 'restore_records',
        table: 'tasks',
        records: [{ ...task }],
      });
      notifyEventsChanged();
      load();
    }
  };

  /** 8.8 Chuyển Task thành Event (§13.1): sự kiện 1h từ hạn của việc; việc gốc hoàn thành. */
  const toEvent = async (task: Task): Promise<void> => {
    const now = new Date();
    const pad = (n: number): string => `${n}`.padStart(2, '0');
    const day = task.dueAt ?? `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
    await createEvent({
      title: task.title,
      startDate: day,
      startTime: '09:00',
      endDate: day,
      endTime: '10:00',
      allDay: false,
      calendarKind: 'solar',
      reminders: [30],
      color: null,
      categoryId: task.categoryId,
      location: null,
      notes: task.notes ?? null,
    });
    await db.tasks.update(task.id, { done: true, completedAt: now.toISOString(), updatedAt: new Date().toISOString() });
    load();
  };

  /** 8.1 Google Tasks 2 chiều (KI-012): silent-first; lỗi hiện thân thiện, không văng. */
  const syncGoogle = async (): Promise<void> => {
    if (gSyncing) return;
    setGSyncing(true);
    setGStatus(null);
    try {
      const clientId = await getStoredClientId();
      if (!isGoogleConfigured(clientId)) {
        setGStatus({ kind: 'err', text: t('tasks.gNeedClient') });
        return;
      }
      const res: TasksSyncResult = await syncGoogleTasks(false);
      if (res.errors.length > 0 && res.pulled + res.pushed + res.updated === 0) {
        setGStatus({ kind: 'err', text: t('tasks.gError', { msg: res.errors[0] }) });
      } else {
        setGStatus({
          kind: 'ok',
          text: t('tasks.gDone', { pulled: res.pulled, pushed: res.pushed, updated: res.updated }),
        });
      }
      load();
    } catch (err) {
      const raw = err instanceof Error ? err.message : String(err);
      // LOG #043b: 403 phân loại — API chưa bật (Console) vs thiếu quyền (xin consent)
      if (raw.startsWith('tasks_api_disabled')) {
        setGStatus({ kind: 'err', text: t('tasks.gErrorApiDisabled') });
      } else if (raw.startsWith('tasks_insufficient_scope')) {
        setGStatus({ kind: 'err', text: t('tasks.gErrorScope') });
      } else {
        setGStatus({ kind: 'err', text: t('tasks.gError', { msg: raw }) });
      }
    } finally {
      setGSyncing(false);
    }
  };

  const todayKey = isoOf(new Date());
  const groups = useMemo(() => {
    const list = tasks ?? [];
    const today: Task[] = [];
    const upcoming: Task[] = [];
    const noDue: Task[] = [];
    const done: Task[] = [];
    for (const task of list) {
      if (task.done) done.push(task);
      else if (!task.dueAt) noDue.push(task);
      else if (task.dueAt <= todayKey) today.push(task);
      else upcoming.push(task);
    }
    return { today, upcoming, noDue, done };
  }, [tasks, todayKey]);

  const renderTask = (task: Task): React.JSX.Element => {
    const overdue = !task.done && task.dueAt !== null && task.dueAt < todayKey;
    return (
      <li key={task.id} className="task-item">
        <label className="task-check">
          <input type="checkbox" checked={task.done} onChange={() => void toggle(task)} />
        </label>
        <div className="task-main">
          <span className={`task-title${task.done ? ' done' : ''}`}>{task.title}</span>
          <span className="task-sub">
            {task.dueAt
              ? `${t('tasks.due')} ${task.dueAt}${overdue ? ` · ${t('tasks.overdue')}` : ''}`
              : t('tasks.noDue')}
            {` · ${t(task.priority === 'high' ? 'tasks.priorityHigh' : task.priority === 'medium' ? 'tasks.priorityMedium' : 'tasks.priorityLow')}`}
          </span>
        </div>
        {!task.done && (
          <button type="button" className="icon-btn" aria-label={t('tasks.toEvent')} onClick={() => void toEvent(task)}>
            📅
          </button>
        )}
        <button type="button" className="icon-btn danger" aria-label={t('event.delete')} onClick={() => void remove(task)}>
          🗑
        </button>
      </li>
    );
  };

  const sectionLabel = (key: 'tasks.today' | 'tasks.upcoming' | 'tasks.noDue' | 'tasks.completed', list: Task[]): React.JSX.Element | null =>
    list.length > 0 ? (
      <div className="section-label">{t(key)}</div>
    ) : null;

  return (
    <>
      <header className="app-header">
        <div className="app-header-row">
          <div className="page-title">{t('nav.tasks')}</div>
          <button
            type="button"
            className="btn ghost gsync-btn"
            disabled={gSyncing}
            aria-label={t('tasks.gSync')}
            onClick={() => void syncGoogle()}
          >
            {gSyncing ? '…' : `⟳ ${t('tasks.gSync')}`}
          </button>
        </div>
        {gStatus && (
          <div className={`gsync-status${gStatus.kind === 'err' ? ' error' : ''}`} role="status">
            {gStatus.text}
          </div>
        )}
      </header>

      <div className="card task-compose">
        <input
          className="input"
          placeholder={t('tasks.addPlaceholder')}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') void addTask();
          }}
        />
        <div className="field-row">
          <input className="input" type="date" value={draftDue} onChange={(e) => setDraftDue(e.target.value)} aria-label={t('tasks.due')} />
          <select
            className="input"
            value={draftPriority}
            onChange={(e) => setDraftPriority(e.target.value as Task['priority'])}
            aria-label={t('tasks.priority')}
          >
            <option value="low">{t('tasks.priorityLow')}</option>
            <option value="medium">{t('tasks.priorityMedium')}</option>
            <option value="high">{t('tasks.priorityHigh')}</option>
          </select>
          <button type="button" className="btn primary" onClick={() => void addTask()}>
            {t('tasks.add')}
          </button>
        </div>
      </div>

      {tasks === null ? null : (
        <div className="task-groups">
          {sectionLabel('tasks.today', groups.today)}
          {groups.today.length > 0 && <ul className="task-list">{groups.today.map(renderTask)}</ul>}
          {sectionLabel('tasks.upcoming', groups.upcoming)}
          {groups.upcoming.length > 0 && <ul className="task-list">{groups.upcoming.map(renderTask)}</ul>}
          {sectionLabel('tasks.noDue', groups.noDue)}
          {groups.noDue.length > 0 && <ul className="task-list">{groups.noDue.map(renderTask)}</ul>}

          {groups.done.length > 0 && (
            <>
              <button type="button" className="section-label as-link" onClick={() => setShowDone((s) => !s)}>
                {t('tasks.completed')} ({groups.done.length}) {showDone ? '▾' : '▸'}
              </button>
              {showDone && <ul className="task-list">{groups.done.map(renderTask)}</ul>}
            </>
          )}

          {tasks.length === 0 && (
            <div className="card">
              <div className="day-events-empty">
                <span className="cs-icon">☑</span>
                <p>{t('tasks.empty')}</p>
              </div>
            </div>
          )}
        </div>
      )}
    </>
  );
}
