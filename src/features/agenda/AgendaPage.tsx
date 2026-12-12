import { useEffect, useMemo, useState } from 'react';
import { db } from '../../db/db';
import type { Task } from '../../db/types';
import { useI18n } from '../../i18n';
import { useEventRange } from '../events/useEvents';
import type { EventDisplay } from '../events/eventService';

function pad2(n: number): string {
  return `${n}`.padStart(2, '0');
}

function isoOf(d: Date): string {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

/** Agenda — danh sách phẳng 30 ngày tới: sự kiện nhóm theo ngày + việc đến hạn. */
export function AgendaPage(): React.JSX.Element {
  const { t, formatDateLong, formatTime } = useI18n();  const today = useMemo(() => new Date(), []);
  const to = useMemo(() => {
    const d = new Date(today);
    d.setDate(d.getDate() + 30);
    return d;
  }, [today]);
  const events = useEventRange(today, to);
  const [tasks, setTasks] = useState<Task[]>([]);

  useEffect(() => {
    void db.tasks.toArray().then((list) => setTasks(list.filter((x) => !x.done && x.dueAt !== null && x.dueAt <= isoOf(to))));
  }, [to]);

  const grouped = useMemo(() => {
    const map = new Map<string, EventDisplay[]>();
    if (events) {
      for (const ev of events) {
        const list = map.get(ev.date);
        if (list) list.push(ev);
        else map.set(ev.date, [ev]);
      }
    }
    return [...map.entries()];
  }, [events]);

  return (
    <>
      <header className="app-header">
        <div className="app-header-row">
          <div>
            <div className="page-title">{t('nav.agenda')}</div>
            <div className="page-sub">{t('agenda.next30')}</div>
          </div>
        </div>
      </header>

      {!events || (grouped.length === 0 && tasks.length === 0) ? (
        <div className="card">
          <div className="day-events-empty">
            <span className="cs-icon">≡</span>
            <p>{t('agenda.empty')}</p>
          </div>
        </div>
      ) : (
        <>
          {tasks.length > 0 && (
            <div className="card">
              <div className="section-label">{t('agenda.tasksSection')}</div>
              <ul className="task-list">
                {tasks
                  .sort((a, b) => (a.dueAt ?? '').localeCompare(b.dueAt ?? ''))
                  .map((task) => (
                    <li key={task.id} className="task-item">
                      <div className="task-main">
                        <span className="task-title">{task.title}</span>
                        <span className="task-sub">
                          {t('tasks.due')} {task.dueAt}
                        </span>
                      </div>
                    </li>
                  ))}
              </ul>
            </div>
          )}

          {grouped.map(([date, list]) => {
            const dayDate = new Date(`${date}T12:00:00`);
            const dayLabel = Number.isNaN(dayDate.getTime()) ? date : formatDateLong(dayDate);
            return (
              <div key={date} className="agenda-day">
                <div className="section-label">{dayLabel}</div>
                <div className="card">
                  <ul className="event-list">
                    {list.map((ev) => (
                      <li key={ev.id}>
                        <div className="event-item static">
                          <span className="event-bar" style={{ background: ev.color ?? '#2563EB' }} />
                          <span className="event-main">
                            <span className="event-title">{ev.title}</span>
                            <span className="event-sub">
                              {ev.allDay
                                ? t('dashboard.allDay')
                                : (() => {
                                    const s = new Date(ev.start.length === 10 ? `${ev.start}T09:00:00` : ev.start);
                                    const e = ev.end.length > 10 ? new Date(ev.end) : null;
                                    if (Number.isNaN(s.getTime())) return '';
                                    const sTxt = formatTime(s);
                                    const eTxt = e && !Number.isNaN(e.getTime()) ? ` – ${formatTime(e)}` : '';
                                    return `${sTxt}${eTxt}`;
                                  })()}
                              {ev.location ? ` · ${ev.location}` : ''}
                              {ev.isLunar ? ` · ${t('event.kindLunar')}` : ''}
                            </span>
                          </span>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            );
          })}
        </>
      )}
    </>
  );
}
