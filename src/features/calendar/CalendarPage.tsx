import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useI18n } from '../../i18n';
import { useSettings } from '../settings/SettingsContext';
import { MonthView, type MonthMode } from './MonthView';
import { DayView } from './DayView';
import { WeekView } from './WeekView';
import { YearView } from './YearView';
import { Fab } from '../../components/Fab';
import { EventEditor, type EditingTarget } from '../events/EventEditor';
import { EventDetailSheet } from '../events/EventDetailSheet';
import { groupEventsByDate, useEventRange } from '../events/useEvents';
import { lunarDayInfo } from './lunarDisplay';
import { useSwipe } from './useSwipe';
import type { EventDisplay } from '../events/eventService';
import type { TranslationKey } from '../../i18n';

type View = 'day' | 'week' | 'month' | 'year';

function addDays(d: Date, n: number): Date {
  const out = new Date(d);
  out.setDate(out.getDate() + n);
  return out;
}

function addMonths(d: Date, n: number): Date {
  const out = new Date(d.getFullYear(), d.getMonth() + n, 1);
  const day = Math.min(d.getDate(), new Date(out.getFullYear(), out.getMonth() + 1, 0).getDate());
  out.setDate(day);
  return out;
}

function startOfWeek(d: Date, weekStart: 'monday' | 'sunday'): Date {
  const order = weekStart === 'monday' ? 1 : 0;
  const out = new Date(d);
  out.setDate(out.getDate() - ((7 + out.getDay() - order) % 7));
  return out;
}

export function CalendarPage(): React.JSX.Element {
  const { t, formatDateLong } = useI18n();
  const { settings } = useSettings();

  const [view, setView] = useState<View>(settings.defaultCalendarView === 'agenda' ? 'month' : settings.defaultCalendarView);
  const [anchor, setAnchor] = useState<Date>(() => new Date());
  const [selected, setSelected] = useState<Date>(() => new Date());
  const [monthMode, setMonthMode] = useState<MonthMode>('compact');
  const [editorOpen, setEditorOpen] = useState(false);
  const [editing, setEditing] = useState<EditingTarget | null>(null);
  const [detail, setDetail] = useState<EventDisplay | null>(null);

  // ToolsPage "Đến ngày" điều hướng về /calendar?date=YYYY-MM-DD
  const [searchParams, setSearchParams] = useSearchParams();
  const jumpDate = searchParams.get('date');
  const [appliedJump, setAppliedJump] = useState<string | null>(null);
  if (jumpDate && jumpDate !== appliedJump) {
    const d = new Date(`${jumpDate}T12:00:00`);
    setAppliedJump(jumpDate);
    if (!Number.isNaN(d.getTime())) {
      setAnchor(d);
      setSelected(d);
    }
  }
  useEffect(() => {
    if (jumpDate) setSearchParams({}, { replace: true });
  }, [jumpDate, setSearchParams]);

  // Khoảng nạp sự kiện theo view hiện hành (thêm biên ±7 ngày cho an toàn)
  const range = useMemo((): [Date, Date] => {
    switch (view) {
      case 'day':
        return [selected, selected];
      case 'week': {
        const s = startOfWeek(anchor, settings.weekStart);
        return [s, addDays(s, 6)];
      }
      case 'year':
        return [new Date(anchor.getFullYear(), 0, 1), new Date(anchor.getFullYear(), 11, 31)];
      case 'month':
      default:
        return [addDays(new Date(anchor.getFullYear(), anchor.getMonth(), 1), -7), addDays(new Date(anchor.getFullYear(), anchor.getMonth() + 1, 0), 7)];
    }
  }, [view, anchor, selected, settings.weekStart]);

  const events = useEventRange(range[0], range[1]);
  const eventsByDate = useMemo(() => groupEventsByDate(events), [events]);
  const navigate = useNavigate();
  const { formatTime } = useI18n();

  const selectedKey = `${selected.getFullYear()}-${`${selected.getMonth() + 1}`.padStart(2, '0')}-${`${selected.getDate()}`.padStart(2, '0')}`;
  const selectedEvents = eventsByDate.get(selectedKey) ?? [];

  const goToday = useCallback(() => {
    const now = new Date();
    setAnchor(now);
    setSelected(now);
  }, []);

  const prev = useMemo(() => {
    switch (view) {
      case 'day':
        return () => setAnchor((a) => addDays(a, -1));
      case 'week':
        return () => setAnchor((a) => addDays(a, -7));
      case 'month':
        return () => setAnchor((a) => addMonths(a, -1));
      case 'year':
        return () => setAnchor((a) => new Date(a.getFullYear() - 1, a.getMonth(), 1));
    }
  }, [view]);

  const next = useMemo(() => {
    switch (view) {
      case 'day':
        return () => setAnchor((a) => addDays(a, 1));
      case 'week':
        return () => setAnchor((a) => addDays(a, 7));
      case 'month':
        return () => setAnchor((a) => addMonths(a, 1));
      case 'year':
        return () => setAnchor((a) => new Date(a.getFullYear() + 1, a.getMonth(), 1));
    }
  }, [view]);

  const periodTitle = useMemo(() => {
    const locale = settings.language === 'vi' ? 'vi-VN' : 'en-US';
    switch (view) {
      case 'day':
        return formatDateLong(anchor);
      case 'week': {
        const start = new Date(anchor);
        const order = settings.weekStart === 'monday' ? 1 : 0;
        start.setDate(start.getDate() - ((7 + start.getDay() - order) % 7));
        const end = addDays(start, 6);
        const fmt = new Intl.DateTimeFormat(locale, { day: '2-digit', month: '2-digit' });
        return `${fmt.format(start)} — ${fmt.format(end)}`;
      }
      case 'month':
        return new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric' }).format(anchor);
      case 'year':
        return String(anchor.getFullYear());
    }
  }, [view, anchor, settings.language, settings.weekStart, formatDateLong]);

  const views: Array<{ key: View; label: TranslationKey }> = [
    { key: 'day', label: 'calendar.view.day' },
    { key: 'week', label: 'calendar.view.week' },
    { key: 'month', label: 'calendar.view.month' },
    { key: 'year', label: 'calendar.view.year' },
  ];

  /**
   * Cử chỉ thống nhất ở cấp trang (phản hồi ND: vùng nhận cảm ứng phải là
   * toàn bộ thân trang — lưới + panel + khoảng trống, không chỉ một khối).
   * Ngang: chuyển kỳ theo view. Dọc: co/giãn tháng; Tuần → về Tháng.
   * Gate dọc theo vị trí cuộn (bài học máy thật 0.9.2: `touch-action:none`
   * trên lưới CHẶN cuộn trang — vuốt lên giữa trang bị hiểu nhầm là "co"):
   * - Vuốt xuống (giãn): chỉ khi đang ở ĐỈNH trang (không cuộn ngược được).
   * - Vuốt lên (co): chỉ khi ở ĐÁY trang hoặc trang không cuộn được.
   * Ở giữa trang → cử chỉ dọc thuộc về cuộn nội dung (touch-action pan-y).
   */
  const scrollEl = (): HTMLElement | null => document.scrollingElement as HTMLElement | null;
  const atTop = (): boolean => (scrollEl()?.scrollTop ?? window.scrollY) <= 2;
  const atBottom = (): boolean => {
    const el = scrollEl();
    if (!el) return true;
    return el.scrollTop + el.clientHeight >= el.scrollHeight - 2;
  };
  const pageScrollable = (): boolean => {
    const el = scrollEl();
    return el ? el.scrollHeight > el.clientHeight + 2 : false;
  };

  const swipe = useSwipe({
    onPrev: () => {
      if (view === 'month' && monthMode === 'strip') setAnchor((a) => addDays(a, -7));
      else prev();
    },
    onNext: () => {
      if (view === 'month' && monthMode === 'strip') setAnchor((a) => addDays(a, 7));
      else next();
    },
    onSwipeUp: () => {
      if (view !== 'month') return;
      if (pageScrollable() && !atBottom()) return; // để cuộn trang
      if (monthMode === 'expanded') setMonthMode('compact');
      else if (monthMode === 'compact') setMonthMode('strip');
    },
    onSwipeDown: () => {
      if (view === 'week') {
        if (atTop()) setView('month');
        return;
      }
      if (view !== 'month' || !atTop()) return; // để cuộn trang
      if (monthMode === 'strip') setMonthMode('compact');
      else if (monthMode === 'compact') setMonthMode('expanded');
    },
  });

  return (
    <>
      <header className="app-header">
        <div className="app-header-row">
          <div>
            <div className="page-title">{t('nav.calendar')}</div>
            <div className="page-sub">{periodTitle}</div>
          </div>
          <div className="header-actions">
            <button
              type="button"
              className="icon-btn"
              aria-label={t('tools.openTools')}
              onClick={() => navigate('/tools')}
            >
              🔍
            </button>
            <button type="button" className="icon-btn" aria-label={t('calendar.today')} onClick={goToday}>
              •
            </button>
          </div>
        </div>
        <div className="seg cal-switch" role="tablist">
          {views.map((v) => (
            <button
              key={v.key}
              type="button"
              role="tab"
              aria-selected={view === v.key}
              className={`seg-item${view === v.key ? ' active' : ''}`}
              onClick={() => setView(v.key)}
            >
              {t(v.label)}
            </button>
          ))}
        </div>
      </header>

      <div className="cal-nav">
        <button type="button" className="icon-btn" aria-label="←" onClick={prev}>
          ‹
        </button>
        <button type="button" className="btn secondary" onClick={goToday}>
          {t('calendar.today')}
        </button>
        <button type="button" className="icon-btn" aria-label="→" onClick={next}>
          ›
        </button>
      </div>

      <div className="cal-body" {...swipe}>
        {view === 'month' && (
          <>
            <MonthView
              anchor={anchor}
              selected={selected}
              mode={monthMode}
              onSelect={(d) => setSelected(d)}
              onModeChange={setMonthMode}
              eventsByDate={eventsByDate}
              onEventClick={setDetail}
            />
            <SelectedDayPanel
              date={selected}
              events={selectedEvents}
              onEventClick={setDetail}
              formatTime={formatTime}
            />
          </>
        )}
        {view === 'day' && (
          <DayView
            anchor={selected}
            onPrev={() => setSelected((s) => addDays(s, -1))}
            onNext={() => setSelected((s) => addDays(s, 1))}
            events={eventsByDate.get(`${selected.getFullYear()}-${`${selected.getMonth() + 1}`.padStart(2, '0')}-${`${selected.getDate()}`.padStart(2, '0')}`) ?? []}
            onEventClick={setDetail}
          />
        )}
        {view === 'week' && (
          <WeekView
            anchor={anchor}
            onSelect={(d) => {
              setSelected(d);
              setView('day');
            }}
            onPrev={prev}
            onNext={next}
            eventsByDate={eventsByDate}
          />
        )}
        {view === 'year' && (
          <YearView
            anchor={anchor}
            onPickMonth={(m) => {
              setAnchor(new Date(anchor.getFullYear(), m, 1));
              setView('month');
            }}
            onPrev={prev}
            onNext={next}
          />
        )}
      </div>

      <Fab ariaLabel={t('event.editorTitleNew')} onClick={() => { setEditing(null); setEditorOpen(true); }} />
      <EventEditor
        key={`editor-${editorOpen}-${editing?.eventId ?? 'new'}-${editing?.occurrenceDate ?? ''}`}
        open={editorOpen}
        initialDate={selected}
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

interface PanelProps {
  date: Date;
  events: EventDisplay[];
  onEventClick: (ev: EventDisplay) => void;
  formatTime: (d: Date) => string;
}

/**
 * Panel dưới lưới tháng: chi tiết ngày đang chọn (âm lịch + danh sách sự
 * kiện) — yêu cầu ND hình 6: click ngày bất kỳ → hiện chi tiết bên dưới.
 */
function SelectedDayPanel({ date, events, onEventClick, formatTime }: PanelProps): React.JSX.Element {
  const { t, language } = useI18n();
  const dateKey = `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
  const info = useMemo(() => lunarDayInfo(date, 7), [dateKey]); // eslint-disable-line react-hooks/exhaustive-deps
  const locale = language === 'vi' ? 'vi-VN' : 'en-US';
  const headDate = new Intl.DateTimeFormat(locale, { weekday: 'long', day: 'numeric', month: 'long' }).format(date);

  return (
    <div className="card selected-day-panel" role="region" aria-label={headDate}>
      <div className="panel-head">
        <div className="panel-date">{headDate}</div>
        <div className="panel-lunar">
          {t('dashboard.lunarDate', { day: info.lunar.day, month: info.lunar.month, year: info.lunar.year })}
          {info.lunar.isLeapMonth && t('dashboard.lunarLeap')}
        </div>
      </div>
      {events.length === 0 ? (
        <div className="panel-empty">{t('event.panelNoEvents')}</div>
      ) : (
        <ul className="event-list">
          {events.map((ev) => (
            <li key={ev.id}>
              <button type="button" className="event-item" onClick={() => onEventClick(ev)}>
                <span className="event-bar" style={{ background: ev.color ?? '#2563EB' }} />
                <span className="event-main">
                  <span className="event-title">{ev.title}</span>
                  <span className="event-sub">
                    {ev.allDay
                      ? t('dashboard.allDay')
                      : `${formatTime(new Date(ev.start.length === 10 ? `${ev.start}T09:00:00` : ev.start))}${
                          ev.end.length > 10 ? ` – ${formatTime(new Date(ev.end))}` : ''
                        }`}
                    {ev.location ? ` · ${ev.location}` : ''}
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
