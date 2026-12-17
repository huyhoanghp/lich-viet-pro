import { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { db } from '../../db/db';
import { useI18n, type TranslationKey } from '../../i18n';
import { useSettings } from '../settings/SettingsContext';
import { upcomingFestivals } from '../countdown/upcoming';
import { lunarDayInfo } from '../calendar/lunarDisplay';
import { FabMenu, type FabAction } from '../../components/FabMenu';
import { EventEditor, type EditingTarget } from '../events/EventEditor';
import { EventDetailSheet } from '../events/EventDetailSheet';
import { useEventRange } from '../events/useEvents';
import type { EventDisplay } from '../events/eventService';
import {
  dayProgressPct,
  greetKeyOf,
  nextEventOf,
  priorityTasks,
  summarizeDay,
  type TaskLike,
} from './dashboardLogic';
import { docAlertsOf, listDocs, todayIso, type DocAlert } from '../docs/docService';
import { upcomingOf, type AnniversaryInfo } from '../timeline/milestoneLogic';
import { listMilestones } from '../timeline/milestoneService';

/**
 * Dashboard — Personal Command Center (Phase C, LOG #056 — Nang_cap_Prompt §4.2).
 * 8 khối: A chào theo buổi + can chi · B Today's Overview 4 ô · C Next Event
 * hero · D Today's Timeline · E Priority Tasks · F Upcoming (lễ tiết — mở rộng
 * hồ sơ ở Phase E) · G Quick Access 4 loại · H Productivity. Mỗi khối ẩn/hiện
 * qua settings.dashboardHidden (Cài đặt → Trang chủ).
 */
export function DashboardPage(): React.JSX.Element {
  const { t, formatTime } = useI18n();
  const { settings } = useSettings();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const now = useMemo(() => new Date(), []);
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const info = useMemo(() => lunarDayInfo(now, 7), [now]);
  const festivals = useMemo(() => upcomingFestivals(now, 3), [now]);
  const todayEvents = useEventRange(now, now);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editing, setEditing] = useState<EditingTarget | null>(null);
  const [detail, setDetail] = useState<EventDisplay | null>(null);
  const [tasks, setTasks] = useState<TaskLike[]>([]);
  const [pomoCount, setPomoCount] = useState(0);

  // Việc chưa hoàn thành (E Priority Tasks) — pattern như TasksPage (toArray + filter).
  // Reload mỗi lần quay lại Trang chủ (pager mount 1 lần — bài học LOG #056:
  // không reload theo route thì khối E "đóng băng" dữ liệu lúc mở app).
  useEffect(() => {
    void db.tasks.toArray().then((list) => {
      setTasks(list.filter((tk) => !tk.done));
    });
  }, [editorOpen, pathname]); // refresh khi mở editor hoặc quay về Trang chủ

  useEffect(() => {
    const key = `pomo:${now.getFullYear()}-${`${now.getMonth() + 1}`.padStart(2, '0')}-${`${now.getDate()}`.padStart(2, '0')}`;
    void db.appMetadata.get(key).then((row) => {
      setPomoCount(typeof row?.value === 'number' ? row.value : 0);
    });
  }, [now, pathname]);

  const events: EventDisplay[] = useMemo(() => todayEvents ?? [], [todayEvents]);
  const hidden = new Set(settings.dashboardHidden ?? []);
  const show = (id: string): boolean => !hidden.has(id);

  // Phase E (LOG #058): card "Sắp hết hạn" — hồ sơ giấy tờ + bảo dưỡng (3 mức cảnh báo)
  const [docAlerts, setDocAlerts] = useState<DocAlert[]>([]);
  useEffect(() => {
    let alive = true;
    void (async () => {
      const docs = await listDocs();
      if (!alive) return;
      setDocAlerts(docAlertsOf(docs, todayIso()));
    })();
    return () => {
      alive = false;
    };
  }, [editorOpen, pathname]);

  // Phase H (LOG #062): card "Kỷ niệm sắp đến" — Life Timeline (§IX)
  const [anniv, setAnniv] = useState<AnniversaryInfo[]>([]);
  useEffect(() => {
    let alive = true;
    void (async () => {
      const rows = await listMilestones();
      if (!alive) return;
      setAnniv(upcomingOf(rows, new Date(), 3, 60));
    })();
    return () => {
      alive = false;
    };
  }, [editorOpen, pathname]);

  const summary = useMemo(
    () => summarizeDay(events, tasks.length, settings.workStartMin, settings.workEndMin),
    [events, tasks.length, settings.workStartMin, settings.workEndMin],
  );
  const next = useMemo(() => nextEventOf(events, nowMin), [events, nowMin]);
  const topTasks = useMemo(() => priorityTasks(tasks, 3), [tasks]);
  const progress = dayProgressPct(nowMin, settings.workStartMin, settings.workEndMin);
  const greet = greetKeyOf(now.getHours());
  const locale = settings.language === 'vi' ? 'vi-VN' : 'en-US';

  const onFab = (kind: FabAction): void => {
    if (kind === 'event') {
      setEditing(null);
      setEditorOpen(true);
    } else if (kind === 'task') navigate('/tasks');
    else if (kind === 'note') navigate('/notebook');
    else navigate('/docs');
  };

  const nextTimeTxt = next
    ? (() => {
        const s = new Date(next.event.start);
        if (Number.isNaN(s.getTime())) return '';
        return formatTime(s);
      })()
    : '';
  const nextCountdown = next
    ? next.minutesUntil < 0
      ? t('dashboard.happeningNow')
      : next.minutesUntil < 60
        ? t('dashboard.inMinutes', { n: next.minutesUntil })
        : t('dashboard.inHours', { n: Math.round(next.minutesUntil / 60) })
    : '';

  return (
    <>
      <header className="app-header">
        <div className="app-header-row">
          <div>
            <div className="page-title">
              {t(greet)}
              {settings.language === 'vi' ? ', ' : ', '}
              {t('app.userName')}
            </div>
            <div className="page-sub">
              {new Intl.DateTimeFormat(locale, { weekday: 'long', day: '2-digit', month: '2-digit', year: 'numeric' }).format(now)}
              {settings.showLunar && (
                <>
                  {' · '}
                  <span className="lunar-inline">
                    {t('dashboard.lunarDate', { day: info.lunar.day, month: info.lunar.month, year: info.lunar.year })}
                  </span>
                </>
              )}
              {settings.showCanChi && (
                <>
                  {' · '}
                  <span className="canchi-inline">{info.dayChi.label}</span>
                </>
              )}
            </div>
          </div>
          {/* 10#6 (LOG #050): tìm kiếm toàn cục */}
          <button
            type="button"
            className="icon-btn search-entry"
            data-testid="search-entry"
            aria-label={t('search.title')}
            onClick={() => navigate('/search')}
          >
            🔍
          </button>
        </div>
      </header>

      {show('overview') && (
        <div className="overview-grid" data-testid="dash-overview">
          <button type="button" className="ov as-link" data-testid="ov-events" onClick={() => navigate('/calendar')}><div className="n">{summary.eventCount}</div><div className="l">{t('dashboard.ovEvents')}</div></button>
          <button type="button" className="ov as-link" data-testid="ov-tasks" onClick={() => navigate('/tasks')}><div className="n">{summary.taskCount}</div><div className="l">{t('dashboard.ovTasks')}</div></button>
          <button type="button" className="ov as-link" data-testid="ov-agenda" onClick={() => navigate('/agenda')}><div className="n">{Math.floor(summary.scheduledMin / 60)}h</div><div className="l">{t('dashboard.ovScheduled')}</div></button>
          <button type="button" className="ov as-link" data-testid="ov-free" onClick={() => navigate('/tools')}><div className="n">{Math.floor(summary.freeMin / 60)}h</div><div className="l">{t('dashboard.ovFree')}</div></button>
        </div>
      )}

      {show('next') && next && (
        <button
          type="button"
          className="next-event hero-btn"
          data-testid="next-event"
          onClick={() => setDetail(next.event as unknown as EventDisplay)}
        >
          <div className="when">
            {nextTimeTxt}
            {next.event.allDay ? '' : next.minutesUntil < 0 ? ' · ' + t('dashboard.happeningNow') : ''}
          </div>
          <div className="what">{next.event.title}</div>
          <div className="meta">
            {next.event.location ? <span>📍 {next.event.location}</span> : null}
          </div>
          <div className="countdown">⏱ {nextCountdown}</div>
        </button>
      )}

      {show('timeline') && (
        <>
          <div className="section-label">{t('dashboard.timeline')}</div>
          <div className="card" data-testid="dash-timeline">
            {events.length === 0 ? (
              <div className="day-events-empty">
                <span className="cs-icon">🗓️</span>
                <p>{t('dashboard.noEvents')}</p>
              </div>
            ) : (
              <div className="timeline">
                {[...events]
                  .sort((a, b) => (a.start < b.start ? -1 : 1))
                  .map((ev) => {
                    const s = new Date(ev.start.length === 10 ? `${ev.start}T09:00:00` : ev.start);
                    const e = ev.end.length > 10 ? new Date(ev.end) : null;
                    const sTxt = Number.isNaN(s.getTime()) ? '' : ev.allDay ? t('dashboard.allDay') : formatTime(s);
                    const eTxt = e && !Number.isNaN(e.getTime()) && !ev.allDay ? ` – ${formatTime(e)}` : '';
                    return (
                      <button
                        key={ev.id}
                        type="button"
                        className="tl-item as-button"
                        onClick={() => setDetail(ev)}
                      >
                        <span className="tl-time">{sTxt}</span>
                        <span className="tl-bar" style={{ background: ev.color ?? '#2563EB' }} />
                        <span className="tl-body">
                          <span className="t">{ev.title}</span>
                          <span className="s">{`${sTxt}${eTxt}${ev.location ? ` · 📍 ${ev.location}` : ''}`}</span>
                        </span>
                      </button>
                    );
                  })}
              </div>
            )}
          </div>
        </>
      )}

      {show('tasks') && topTasks.length > 0 && (
        <>
          <div className="section-label">{t('dashboard.priorityTasks')}</div>
          <div className="card" data-testid="dash-tasks">
            {topTasks.map((tk) => (
              <button
                key={tk.id}
                type="button"
                className="up-item as-button"
                onClick={() => navigate('/tasks')}
              >
                <span className={`dot ${tk.priority === 'high' ? 'p-high' : tk.priority === 'medium' ? 'p-mid' : 'p-low'}`}>
                  {tk.priority === 'high' ? '❗' : tk.priority === 'medium' ? '⚠️' : '•'}
                </span>
                <span className="txt">
                  <span className="tt">{tk.title}</span>
                  <span className="s">
                    {tk.dueAt
                      ? t('dashboard.dueAt', { time: new Date(tk.dueAt).toLocaleString(locale, { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) })
                      : t('dashboard.noDue')}
                  </span>
                </span>
              </button>
            ))}
          </div>
        </>
      )}

      {show('upcoming') && settings.showHolidays && festivals.length > 0 && (
        <div className="card" data-testid="upcoming-card">
          <div className="section-label">{t('dashboard.upcoming')}</div>
          {festivals.map((f) => {
            const dTxt = new Intl.DateTimeFormat(locale, { day: '2-digit', month: '2-digit', year: 'numeric' }).format(f.date);
            const left = f.daysLeft === 0 ? t('countdown.today') : f.daysLeft === 1 ? t('countdown.tomorrow') : t('countdown.inDays', { n: f.daysLeft });
            return (
              <button
                key={f.nameKey}
                type="button"
                className="cd-item"
                onClick={() => navigate(`/calendar?date=${f.date.getFullYear()}-${`${f.date.getMonth() + 1}`.padStart(2, '0')}-${`${f.date.getDate()}`.padStart(2, '0')}`)}
              >
                <span className="cd-icon">{f.isLunar ? '🌙' : '🎉'}</span>
                <span className="cd-main">
                  <span className="cd-name">{t(f.nameKey as TranslationKey)}</span>
                  <span className="cd-date">{dTxt}{f.isLunar ? ' · ÂL' : ''}</span>
                </span>
                <span className={`cd-left${f.daysLeft <= 7 ? ' soon' : ''}`}>{left}</span>
              </button>
            );
          })}
        </div>
      )}

      {show('docs') && docAlerts.length > 0 && (
        <>
          <div className="section-label">{t('dash.docs.title')}</div>
          <div className="card" data-testid="dash-docs">
            {docAlerts.map((a) => {
              const label =
                a.kind === 'maintenance'
                  ? (a.leftDays ?? 0) < 0
                    ? t('dash.docs.maintOverDate', { n: -(a.leftDays ?? 0) })
                    : t('dash.docs.maintDate', { n: a.leftDays ?? 0 })
                  : a.status === 'expired'
                    ? t('dash.docs.docExpired')
                    : a.status === 'due'
                      ? t('dash.docs.docDue')
                      : t('dash.docs.docSoon', { n: a.leftDays ?? 0 });
              const sev = a.severity >= 3 ? 'danger' : a.severity === 2 ? 'warn' : '';
              return (
                <button
                  key={`${a.docId}-${a.kind}`}
                  type="button"
                  className="set-row as-button"
                  data-testid="dash-doc-alert"
                  onClick={() => navigate(`/docs?edit=${a.docId}`)}
                >
                  <span>{a.kind === 'maintenance' ? '🔧' : '🪪'} {a.title}</span>
                  <span className="v">
                    <span className={`chip ${sev}`}>{label}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </>
      )}

      {show('milestones') && anniv.length > 0 && (
        <>
          <div className="section-label">{t('timeline.dashCard')}</div>
          <div className="card" data-testid="dash-milestones">
            {anniv.map((a) => (
              <button
                key={a.milestone.id}
                type="button"
                className="set-row as-button"
                data-testid="dash-milestone-row"
                onClick={() => navigate('/timeline')}
              >
                <span>{a.milestone.icon} {a.milestone.title}</span>
                <span className="v">
                  <span className={`tl-count ${a.daysUntil <= 7 ? 'urgent' : ''}`}>
                    {a.daysUntil === 0 ? `🎉 ${t('timeline.today')}` : `⏳ ${t('timeline.inDays', { n: a.daysUntil })}`}
                  </span>
                </span>
              </button>
            ))}
          </div>
        </>
      )}

      {show('quick') && (
        <>
          <div className="section-label">{t('dashboard.quickAccess')}</div>
          <div className="qa-grid" data-testid="dash-quick">
            <button type="button" className="qa" onClick={() => { setEditing(null); setEditorOpen(true); }}>
              <span className="ic">📅</span>{t('fab.event')}
            </button>
            <button type="button" className="qa" onClick={() => navigate('/tasks')}>
              <span className="ic">✅</span>{t('fab.task')}
            </button>
            <button type="button" className="qa" onClick={() => navigate('/notebook')}>
              <span className="ic">📝</span>{t('fab.note')}
            </button>
            <button type="button" className="qa" onClick={() => navigate('/docs')}>
              <span className="ic">🪪</span>{t('fab.doc')}
            </button>
            <button type="button" className="qa" onClick={() => navigate('/planner')}>
              <span className="ic">🤖</span>{t('planner.short')}
            </button>
            <button type="button" className="qa" onClick={() => navigate('/capture')}>
              <span className="ic">📥</span>{t('capture.short')}
            </button>
            <button type="button" className="qa" onClick={() => navigate('/timeline')}>
              <span className="ic">🕰️</span>{t('timeline.short')}
            </button>
            <button type="button" className="qa" onClick={() => navigate('/settings')} data-testid="qa-settings">
              <span className="ic">⚙️</span>{t('settings.title')}
            </button>
          </div>
        </>
      )}

      {show('productivity') && (
        <>
          <div className="section-label">{t('dashboard.productivity')}</div>
          <div className="card" data-testid="dash-productivity">
            <div className="prod-row">
              <span className="chip brand">🍅 {t('dashboard.pomoToday', { n: pomoCount })}</span>
              <button type="button" className="btn secondary focus-entry" data-testid="focus-entry" onClick={() => navigate('/focus')}>
                🎯 {t('focus.entry')}
              </button>
            </div>
            <div className="progress-line">
              <div className="progress-bar"><div className="progress-fill" style={{ width: `${progress}%` }} /></div>
              <span className="progress-num">{t('dashboard.dayProgress', { n: progress })}</span>
            </div>
          </div>
        </>
      )}

      {show('tietkhi') && settings.showTietKhi && (
        <div className="card">
          <div className="section-label">{t('dashboard.lunarSection')}</div>
          <div className="page-sub">
            {settings.language === 'vi' ? 'Tiết khí' : 'Solar term'}: <b>{info.tietKhi.name}</b>
          </div>
        </div>
      )}

      <FabMenu ariaLabel={t('event.editorTitleNew')} onAction={onFab} />
      <EventEditor
        key={`editor-${editorOpen}-${editing?.eventId ?? 'new'}-${editing?.occurrenceDate ?? ''}`}
        open={editorOpen}
        initialDate={now}
        editing={editing}
        onClose={() => {
          setEditorOpen(false);
          setEditing(null);
        }}
      />
      <EventDetailSheet
        key={detail?.id ?? 'none'}
        event={detail}
        onClose={() => setDetail(null)}
        onEdit={(target) => {
          setDetail(null);
          setEditing(target);
          setEditorOpen(true);
        }}
      />
    </>
  );
}
