import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useI18n } from '../../i18n';
import { useSettings } from '../settings/SettingsContext';
import { MonthView, type MonthMode } from './MonthView';
import { DayView } from './DayView';
import { WeekView } from './WeekView';
import { YearView } from './YearView';
import { TimeGrid } from './TimeGrid';
import { Fab } from '../../components/Fab';
import { EventEditor, type EditingTarget } from '../events/EventEditor';
import { EventDetailSheet } from '../events/EventDetailSheet';
import { groupEventsByDate, useEventRange } from '../events/useEvents';
import { updateEvent } from '../events/eventService';
import { lunarDayInfo } from './lunarDisplay';
import { useSwipe } from './useSwipe';
import type { EventDisplay } from '../events/eventService';
import type { TranslationKey } from '../../i18n';

type View = 'day' | 'week' | 'month' | 'year' | 'timegrid';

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
  /** 10#6 (LOG #050): khung giờ truyền vào editor khi tạo nhanh từ lưới trống. */
  const [quickSlot, setQuickSlot] = useState<{ date: string; start: string; end: string } | null>(null);
  /** 10#6 (LOG #051): Khối giờ — chế độ Ngày | Tuần. */
  const [tgMode, setTgMode] = useState<'day' | 'week'>('day');
  /** 10#6: toast hoàn tác sau khi kéo/resize — restore = ghi lại giờ cũ. */
  const [undoInfo, setUndoInfo] = useState<{ label: string; ev: EventDisplay; start: string; end: string } | null>(null);

  // ToolsPage "Đến ngày" điều hướng về /calendar?date=YYYY-MM-DD
  // 10#6-D (LOG #054): &slot=HH:mm-HH:mm từ tab "Lịch rảnh" → mở editor tạo nhanh khung đó
  const [searchParams, setSearchParams] = useSearchParams();
  const jumpDate = searchParams.get('date');
  const slotParam = searchParams.get('slot');
  const [appliedJump, setAppliedJump] = useState<string | null>(null);
  if (jumpDate && jumpDate !== appliedJump) {
    const d = new Date(`${jumpDate}T12:00:00`);
    setAppliedJump(jumpDate);
    if (!Number.isNaN(d.getTime())) {
      setAnchor(d);
      setSelected(d);
      if (slotParam && /^\d{2}:\d{2}-\d{2}:\d{2}$/.test(slotParam)) {
        const [s, e] = slotParam.split('-');
        setQuickSlot({ date: jumpDate, start: s, end: e });
        setEditing(null);
        setEditorOpen(true);
      }
    }
  }
  useEffect(() => {
    if (jumpDate) setSearchParams({}, { replace: true });
  }, [jumpDate, setSearchParams]);

  // 8.4 PWA shortcut "Tạo sự kiện": mở editor tự động (?new=1), xóa param sau khi áp
  const newParam = searchParams.get('new');
  const [appliedNew, setAppliedNew] = useState(false);
  if (newParam === '1' && !appliedNew) {
    setAppliedNew(true);
    setEditing(null);
    setEditorOpen(true);
  }
  useEffect(() => {
    if (newParam === '1') setSearchParams({}, { replace: true });
  }, [newParam, setSearchParams]);

  // 10#6: toast hoàn tác tự ẩn sau 6s
  useEffect(() => {
    if (!undoInfo) return;
    const timer = setTimeout(() => setUndoInfo(null), 6000);
    return () => clearTimeout(timer);
  }, [undoInfo]);

  // Khoảng nạp sự kiện theo view hiện hành (thêm biên ±7 ngày cho an toàn)
  const range = useMemo((): [Date, Date] => {
    switch (view) {
      case 'day':
        return [selected, selected];
      case 'timegrid': {
        if (tgMode === 'week') {
          const s = startOfWeek(anchor, settings.weekStart);
          return [s, addDays(s, 6)];
        }
        return [selected, selected];
      }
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
  }, [view, anchor, selected, tgMode, settings.weekStart]);

  const events = useEventRange(range[0], range[1]);
  const eventsByDate = useMemo(() => groupEventsByDate(events), [events]);
  const navigate = useNavigate();
  const { formatTime } = useI18n();

  const selectedKey = `${selected.getFullYear()}-${`${selected.getMonth() + 1}`.padStart(2, '0')}-${`${selected.getDate()}`.padStart(2, '0')}`;
  const selectedEvents = eventsByDate.get(selectedKey) ?? [];

  /** 10#6 (LOG #051): 7 ngày của tuần hiện hành cho Khối giờ chế độ Tuần. */
  const tgWeekDays = useMemo(() => {
    const s = startOfWeek(anchor, settings.weekStart);
    return Array.from({ length: 7 }, (_, i) => addDays(s, i));
  }, [anchor, settings.weekStart]);

  const goToday = useCallback(() => {
    const now = new Date();
    setAnchor(now);
    setSelected(now);
  }, []);

  /**
   * LOG #047: view Ngày/Khối giờ render theo `selected` — prev/next chỉ
   * setAnchor khiến lưới đứng yên (ND: "Khối giờ luôn hiển thị hôm nay").
   * Bước ngày phải đồng bộ CẢ anchor (title/‹›) và selected (lưới).
   * LOG #051: Khối giờ CHẾ ĐỘ TUẦN → bước ±7 ngày.
   */
  const prev = useMemo(() => {
    switch (view) {
      case 'day':
        return () => {
          const d = addDays(anchor, -1);
          setAnchor(d);
          setSelected(d);
        };
      case 'timegrid':
        return () => {
          const d = addDays(anchor, tgMode === 'week' ? -7 : -1);
          setAnchor(d);
          setSelected(d);
        };
      case 'week':
        return () => setAnchor((a) => addDays(a, -7));
      case 'month':
        return () => setAnchor((a) => addMonths(a, -1));
      case 'year':
        return () => setAnchor((a) => new Date(a.getFullYear() - 1, a.getMonth(), 1));
    }
  }, [view, anchor, tgMode]);

  const next = useMemo(() => {
    switch (view) {
      case 'day':
        return () => {
          const d = addDays(anchor, 1);
          setAnchor(d);
          setSelected(d);
        };
      case 'timegrid':
        return () => {
          const d = addDays(anchor, tgMode === 'week' ? 7 : 1);
          setAnchor(d);
          setSelected(d);
        };
      case 'week':
        return () => setAnchor((a) => addDays(a, 7));
      case 'month':
        return () => setAnchor((a) => addMonths(a, 1));
      case 'year':
        return () => setAnchor((a) => new Date(a.getFullYear() + 1, a.getMonth(), 1));
    }
  }, [view, anchor, tgMode]);

  const periodTitle = useMemo(() => {
    const locale = settings.language === 'vi' ? 'vi-VN' : 'en-US';
    switch (view) {
      case 'day':
        return formatDateLong(anchor);
      case 'timegrid': {
        if (tgMode === 'week') {
          const start = startOfWeek(anchor, settings.weekStart);
          const end = addDays(start, 6);
          const fmt = new Intl.DateTimeFormat(locale, { day: '2-digit', month: '2-digit' });
          return `${fmt.format(start)} — ${fmt.format(end)}`;
        }
        return formatDateLong(anchor);
      }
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
  }, [view, anchor, tgMode, settings.language, settings.weekStart, formatDateLong]);

  const views: Array<{ key: View; label: TranslationKey }> = [
    { key: 'day', label: 'calendar.view.day' },
    { key: 'week', label: 'calendar.view.week' },
    { key: 'month', label: 'calendar.view.month' },
    { key: 'year', label: 'calendar.view.year' },
    { key: 'timegrid', label: 'calendar.view.timegrid' },
  ];

  /**
   * Cử chỉ thống nhất ở cấp trang (phản hồi ND: vùng nhận cảm ứng phải là
   * toàn bộ thân trang). Ngang: chuyển kỳ theo view. Dọc: co/giãn tháng;
   * Tuần → về Tháng. Từ 0.9.4 trang Lịch cao cố định (không cuộn tài liệu —
   * .cal-page overflow hidden, panel/view tự cuộn trong) nên vuốt dọc không
   * còn bị trình duyệt chiếm làm cuộn → bỏ hẳn gate top/bottom của 0.9.3:
   * swipe ăn ở MỌI vị trí, kể cả khi ngón tay hơi lệch chéo (bài học máy thật).
   */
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
      if (monthMode === 'expanded') setMonthMode('compact');
      else if (monthMode === 'compact') setMonthMode('strip');
    },
    onSwipeDown: () => {
      // P-B (LOG #025): bỏ vuốt xuống Tuần→Tháng theo yêu cầu ND.
      // Chỉ co/giãn ở view Tháng; view khác vuốt dọc = cuộn native.
      if (view !== 'month') return;
      if (monthMode === 'strip') setMonthMode('compact');
      else if (monthMode === 'compact') setMonthMode('expanded');
    },
  });

  return (
    <div className="cal-page">
      <header className="app-header">
        <div className="app-header-row">
          <div className="cal-period-nav">
            <button type="button" className="icon-btn" aria-label="←" onClick={prev}>
              ‹
            </button>
            <div className="cal-period-title">{periodTitle}</div>
            <button type="button" className="icon-btn" aria-label="→" onClick={next}>
              ›
            </button>
          </div>
          <div className="header-actions">
            <button type="button" className="btn secondary btn-today" onClick={goToday}>
              {t('calendar.today')}
            </button>
            <button
              type="button"
              className="icon-btn"
              aria-label={t('tools.openTools')}
              onClick={() => navigate('/tools')}
            >
              🔍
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
        {/* 10#6 (LOG #051): Khối giờ — chọn Ngày | Tuần */}
        {view === 'timegrid' && (
          <div className="seg tg-mode-switch" role="tablist" data-testid="tg-mode">
            {(['day', 'week'] as const).map((m) => (
              <button
                key={m}
                type="button"
                role="tab"
                aria-selected={tgMode === m}
                className={`seg-item${tgMode === m ? ' active' : ''}`}
                onClick={() => setTgMode(m)}
              >
                {t(m === 'day' ? 'calendar.tgDay' : 'calendar.tgWeek')}
              </button>
            ))}
          </div>
        )}
      </header>

      {/* p50-ND: swipe KHÔNG nằm trên .cal-body nữa — panel Sự kiện phải
          tách biệt hoàn toàn khỏi vùng cử chỉ Lịch (ND: vuốt trong vùng
          Sự kiện bị tác động sang vùng Lịch → khoá). Month view: swipe zone
          bọc RIÊNG lưới; view khác (ngày/tuần/năm) giữ swipe trên view đó. */}
      <div className="cal-body">
        {view === 'month' && (
          <>
            <div className="cal-swipe-zone" {...swipe}>
              <MonthView
                anchor={anchor}
                selected={selected}
                mode={monthMode}
                onSelect={(d) => setSelected(d)}
                onModeChange={setMonthMode}
                eventsByDate={eventsByDate}
                onEventClick={setDetail}
              />
            </div>
            <SelectedDayPanel
              date={selected}
              events={selectedEvents}
              onEventClick={setDetail}
              formatTime={formatTime}
            />
          </>
        )}
        {view === 'day' && (
          <div className="cal-swipe-zone" {...swipe}>
            <DayView
              anchor={selected}
              onPrev={() => setSelected((s) => addDays(s, -1))}
              onNext={() => setSelected((s) => addDays(s, 1))}
              events={eventsByDate.get(`${selected.getFullYear()}-${`${selected.getMonth() + 1}`.padStart(2, '0')}-${`${selected.getDate()}`.padStart(2, '0')}`) ?? []}
              onEventClick={setDetail}
            />
          </div>
        )}
        {view === 'week' && (
          <div className="cal-swipe-zone" {...swipe}>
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
          </div>
        )}
        {view === 'timegrid' && (
          <div className="cal-swipe-zone tg-zone" {...swipe}>
            <TimeGrid
              date={selected}
              days={tgMode === 'week' ? tgWeekDays : undefined}
              events={tgMode === 'week' ? (events ?? []) : selectedEvents}
              workRange={{ start: settings.workStartMin, end: settings.workEndMin, dim: settings.dimOutsideWork }}
              onEventClick={setDetail}
              onMove={(ev, start, end) => {
                if (!ev.eventId) return;
                setUndoInfo({ label: ev.title, ev, start: ev.start, end: ev.end });
                void updateEvent(ev.eventId, {
                  startDate: start.slice(0, 10),
                  startTime: start.slice(11, 16),
                  endDate: end.slice(0, 10),
                  endTime: end.slice(11, 16),
                }).catch(() => {});
              }}
              onQuickCreate={(day, startMin, endMin) => {
                const fmt = (m: number): string => `${`${Math.floor(m / 60)}`.padStart(2, '0')}:${`${m % 60}`.padStart(2, '0')}`;
                const dayKey = `${day.getFullYear()}-${`${day.getMonth() + 1}`.padStart(2, '0')}-${`${day.getDate()}`.padStart(2, '0')}`;
                setQuickSlot({ date: dayKey, start: fmt(startMin), end: fmt(endMin) });
                setEditing(null);
                setEditorOpen(true);
              }}
              onResize={(ev, start, end) => {
                if (!ev.eventId) return;
                setUndoInfo({ label: ev.title, ev, start: ev.start, end: ev.end });
                void updateEvent(ev.eventId, {
                  startDate: start.slice(0, 10),
                  startTime: start.slice(11, 16),
                  endDate: end.slice(0, 10),
                  endTime: end.slice(11, 16),
                }).catch(() => {});
              }}
            />
          </div>
        )}
        {view === 'year' && <YearView anchor={anchor} onPickMonth={(m) => {
          setAnchor(new Date(anchor.getFullYear(), m, 1));
          setView('month');
        }} />}
      </div>

      {/* 10#6: toast hoàn tác sau khi kéo/resize block */}
      {undoInfo && (
        <div className="undo-toast" data-testid="undo-toast" role="status">
          <span className="undo-toast-label">{t('calendar.movedToast', { title: undoInfo.label })}</span>
          <button
            type="button"
            className="undo-toast-btn"
            onClick={() => {
              if (undoInfo.ev.eventId) {
                void updateEvent(undoInfo.ev.eventId, {
                  startDate: undoInfo.start.slice(0, 10),
                  startTime: undoInfo.start.slice(11, 16),
                  endDate: undoInfo.end.slice(0, 10),
                  endTime: undoInfo.end.slice(11, 16),
                }).catch(() => {});
              }
              setUndoInfo(null);
            }}
          >
            {t('activity.undo')}
          </button>
        </div>
      )}

      <Fab ariaLabel={t('event.editorTitleNew')} onClick={() => { setEditing(null); setEditorOpen(true); }} />
      <EventEditor
        key={`editor-${editorOpen}-${editing?.eventId ?? 'new'}-${editing?.occurrenceDate ?? ''}-${quickSlot?.date ?? ''}-${quickSlot?.start ?? ''}`}
        open={editorOpen}
        initialDate={quickSlot ? new Date(`${quickSlot.date}T12:00:00`) : selected}
        initialSlot={quickSlot}
        editing={editing}
        onClose={() => {
          setEditorOpen(false);
          setEditing(null);
          setQuickSlot(null);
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
    </div>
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
