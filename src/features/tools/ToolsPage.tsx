import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { db } from '../../db/db';
import type { EventCategory, Task } from '../../db/types';
import { useI18n } from '../../i18n';
import { useEventRange } from '../events/useEvents';
import { solar2Lunar, lunar2Solar, dayCanChi, jdFromDate } from '../../engines/lunar';
import { clampInt, parseIsoDate, safeFormatDate } from './convertUtils';
import type { EventDisplay } from '../events/eventService';
import type { TranslationKey } from '../../i18n';
import { computeTimeReport, type TimeReport } from '../reports/timeReport';
import { dayTruc, hoursOfDay, hourRangeLabel } from '../../engines/astro/vanNien';
import { monthCanChi, yearCanChi, getTietKhi } from '../../engines/lunar';
import { findFreeSlots } from '../freeslot/freeSlot';
import { endMinutesFrom, minutesOfDay } from '../../lib/timeSpan';
import { useSettings } from '../settings/SettingsContext';

function pad2(n: number): string {
  return `${n}`.padStart(2, '0');
}

function isoOf(d: Date): string {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

type ToolTab = 'search' | 'jump' | 'calc' | 'convert' | 'report' | 'vannien' | 'freeslot';

/** Tìm kiếm & Tiện ích — yêu cầu ND: tìm sự kiện, đến ngày, tính ngày, đổi âm–dương. */
export function ToolsPage(): React.JSX.Element {
  const { t } = useI18n();
  const navigate = useNavigate();
  const [tab, setTab] = useState<ToolTab>('search');

  const tabs: Array<{ key: ToolTab; label: TranslationKey }> = [
    { key: 'search', label: 'tools.tabSearch' },
    { key: 'jump', label: 'tools.tabJump' },
    { key: 'calc', label: 'tools.tabCalc' },
    { key: 'convert', label: 'tools.tabConvert' },
    { key: 'report', label: 'tools.tabReport' },
    { key: 'vannien', label: 'tools.tabVanNien' },
    { key: 'freeslot', label: 'tools.tabFreeSlot' },
  ];

  return (
    <>
      <header className="app-header">
        <div className="app-header-row">
          <div>
            <div className="page-title">{t('tools.title')}</div>
          </div>
        </div>
        <div className="seg tools-tabs" role="tablist">
          {tabs.map((tb) => (
            <button
              key={tb.key}
              type="button"
              role="tab"
              aria-selected={tab === tb.key}
              className={`seg-item${tab === tb.key ? ' active' : ''}`}
              onClick={() => setTab(tb.key)}
            >
              {t(tb.label)}
            </button>
          ))}
        </div>
      </header>

      {tab === 'search' && <SearchTab navigate={navigate} />}
      {tab === 'jump' && <JumpTab />}
      {tab === 'calc' && <CalcTab />}
      {tab === 'convert' && <ConvertTab />}
      {tab === 'report' && <ReportTab />}
      {tab === 'vannien' && <VanNienTab />}
      {tab === 'freeslot' && <FreeSlotTab navigate={navigate} />}
    </>
  );
}

/* ======================= SEARCH ======================= */

function SearchTab({
  navigate,
}: {
  navigate: (path: string) => void;
}): React.JSX.Element {
  const { t } = useI18n();
  const [query, setQuery] = useState('');
  // 8.5 Tìm kiếm nâng cao: khoảng thời gian tùy chọn + lọc theo danh mục
  const from = useMemo(() => {
    const d = new Date();
    d.setMonth(d.getMonth() - 12);
    return d;
  }, []);
  const to = useMemo(() => {
    const d = new Date();
    d.setMonth(d.getMonth() + 12);
    return d;
  }, []);
  const [rangeFrom, setRangeFrom] = useState<string>(() => isoOf(from));
  const [rangeTo, setRangeTo] = useState<string>(() => isoOf(to));
  const [categories, setCategories] = useState<EventCategory[]>([]);
  const [catFilter, setCatFilter] = useState<string | null>(null);

  useEffect(() => {
    void db.eventCategories.toArray().then((list) => {
      list.sort((a, b) => a.sortOrder - b.sortOrder);
      setCategories(list);
    });
  }, []);

  const activeFrom = useMemo(() => {
    const d = parseIsoDate(rangeFrom);
    return d ?? from;
  }, [rangeFrom, from]);
  const activeTo = useMemo(() => {
    const d = parseIsoDate(rangeTo);
    return d ?? to;
  }, [rangeTo, to]);
  const events = useEventRange(activeFrom, activeTo);
  const [tasks, setTasks] = useState<Task[]>([]);

  useEffect(() => {
    void db.tasks.toArray().then(setTasks);
  }, []);

  const q = query.trim().toLowerCase();
  const eventHits: EventDisplay[] = useMemo(() => {
    if (q.length < 2 || !events) return [];
    return events
      .filter(
        (ev) =>
          (ev.title ?? '').toLowerCase().includes(q) ||
          (ev.location ?? '').toLowerCase().includes(q) ||
          (ev.notes ?? '').toLowerCase().includes(q),
      )
      .filter((ev) => catFilter === null || ev.categoryId === catFilter)
      .slice(0, 50);
  }, [events, q, catFilter]);
  const taskHits = useMemo(() => {
    if (q.length < 2) return [];
    return tasks
      .filter((tk) => tk.title.toLowerCase().includes(q))
      .filter((tk) => catFilter === null || tk.categoryId === catFilter)
      .slice(0, 20);
  }, [tasks, q, catFilter]);

  return (
    <>
      <div className="card tools-card">
        <input
          className="input"
          placeholder={t('tools.searchPlaceholder')}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          aria-label={t('tools.tabSearch')}
        />
        <div className="field-row two">
          <div className="field">
            <label className="field-caption" htmlFor="adv-from">{t('tools.advFrom')}</label>
            <input id="adv-from" className="input" type="date" value={rangeFrom} onChange={(e) => setRangeFrom(e.target.value)} />
          </div>
          <div className="field">
            <label className="field-caption" htmlFor="adv-to">{t('tools.advTo')}</label>
            <input id="adv-to" className="input" type="date" value={rangeTo} onChange={(e) => setRangeTo(e.target.value)} />
          </div>
        </div>
        {categories.length > 0 && (
          <div className="chips" role="group" aria-label={t('tools.advCategory')}>
            <button type="button" className={`chip${catFilter === null ? ' active' : ''}`} onClick={() => setCatFilter(null)}>
              {t('tools.advAllCats')}
            </button>
            {categories.map((c) => (
              <button
                key={c.id}
                type="button"
                className={`chip${catFilter === c.id ? ' active' : ''}`}
                onClick={() => setCatFilter(catFilter === c.id ? null : c.id)}
              >
                <span className="chip-dot" style={{ background: c.color }} />
                {c.name}
              </button>
            ))}
          </div>
        )}
        <div className="field-hint">{t('tools.searchHint')}</div>
      </div>
      {q.length >= 2 && eventHits.length === 0 && taskHits.length === 0 && (
        <div className="card">
          <div className="day-events-empty">
            <span className="cs-icon">🔍</span>
            <p>{t('tools.searchEmpty')}</p>
          </div>
        </div>
      )}
      {taskHits.length > 0 && (
        <div className="card">
          <div className="section-label">{t('tools.searchTasks')}</div>
          <ul className="task-list">
            {taskHits.map((tk) => (
              <li key={tk.id} className="task-item">
                <div className="task-main">
                  <span className={`task-title${tk.done ? ' done' : ''}`}>{tk.title}</span>
                  {tk.dueAt && <span className="task-sub">{tk.dueAt}</span>}
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
      {groupHitsByDate(eventHits).map(([date, list]) => (
        <div key={date} className="agenda-day">
          <div className="section-label">{date}</div>
          <div className="card">
            <ul className="event-list">
              {list.map((ev) => (
                <li key={ev.id}>
                  <button
                    type="button"
                    className="event-item"
                    onClick={() => navigate(`/calendar?date=${ev.date}`)}
                  >
                    <span className="event-bar" style={{ background: ev.color ?? '#2563EB' }} />
                    <span className="event-main">
                      <span className="event-title">{ev.title}</span>
                      <span className="event-sub">
                        {ev.allDay
                          ? t('dashboard.allDay')
                          : ev.start.slice(11, 16)}
                        {ev.location ? ` · ${ev.location}` : ''}
                        {ev.isLunar ? ` · ${t('event.kindLunar')}` : ''}
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>
      ))}
    </>
  );
}

function groupHitsByDate(events: EventDisplay[]): Array<[string, EventDisplay[]]> {
  const map = new Map<string, EventDisplay[]>();
  for (const ev of events) {
    const list = map.get(ev.date);
    if (list) list.push(ev);
    else map.set(ev.date, [ev]);
  }
  return [...map.entries()];
}

/* ======================= JUMP ======================= */

function JumpTab(): React.JSX.Element {
  const { t } = useI18n();
  const navigate = useNavigate();
  const [date, setDate] = useState<string>(() => isoOf(new Date()));

  return (
    <div className="card tools-card">
      <div className="section-label">{t('tools.jumpTitle')}</div>
      <input className="input" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
      <button
        type="button"
        className="btn primary"
        onClick={() => {
          if (date) navigate(`/calendar?date=${date}`);
        }}
      >
        {t('tools.jumpGo')}
      </button>
    </div>
  );
}

/* ======================= CALC ======================= */

function CalcTab(): React.JSX.Element {
  const { t, language } = useI18n();
  const today = useMemo(() => isoOf(new Date()), []);
  const [from, setFrom] = useState(today);
  const [to, setTo] = useState(today);
  const [includeEnd, setIncludeEnd] = useState(false);

  const result = useMemo((): { days: number; weeks: number; rest: number; from: Date; to: Date } | null => {
    const a = parseIsoDate(from);
    const b = parseIsoDate(to);
    if (!a || !b) return null;
    const diff = Math.round((b.getTime() - a.getTime()) / 86400000) + (includeEnd ? 1 : 0);
    const abs = Math.abs(diff);
    return { days: diff, weeks: Math.floor(abs / 7), rest: abs % 7, from: a, to: b };
  }, [from, to, includeEnd]);

  const fmtOpts: Intl.DateTimeFormatOptions = { day: '2-digit', month: '2-digit', year: 'numeric' };
  const locale2 = language === 'vi' ? 'vi-VN' : 'en-US';

  return (
    <div className="card tools-card">
      <div className="section-label">{t('tools.calcTitle')}</div>
      <div className="field-row two">
        <div className="field">
          <label className="field-caption" htmlFor="calc-from">{t('tools.calcFrom')}</label>
          <input id="calc-from" className="input" type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
        </div>
        <div className="field">
          <label className="field-caption" htmlFor="calc-to">{t('tools.calcTo')}</label>
          <input id="calc-to" className="input" type="date" value={to} onChange={(e) => setTo(e.target.value)} />
        </div>
      </div>
      <label className="field toggle-row as-button" role="switch" aria-checked={includeEnd} onClick={() => setIncludeEnd((s) => !s)}>
        <span className="field-caption">{t('tools.calcIncludeEnd')}</span>
        <span className={`switch${includeEnd ? ' on' : ''}`}>
          <span className="switch-knob" />
        </span>
      </label>
      {result && (
        <div className="calc-result">
          <div className="calc-days">
            {result.days === 0 ? t('tools.calcSameDay') : t('tools.calcResult', { days: result.days })}
          </div>
          {result.days !== 0 && (
            <div className="field-hint">
              {t('tools.calcDetail', {
                weeks: result.weeks,
                restDays: result.rest,
                from: safeFormatDate(result.from, locale2, fmtOpts),
                to: safeFormatDate(result.to, locale2, fmtOpts),
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/* ======================= REPORT (8.12) ======================= */

type ReportRange = 'thisWeek' | 'lastWeek' | 'thisMonth' | 'lastMonth';

function reportRangeDates(range: ReportRange): { from: Date; to: Date } {
  const now = new Date();
  const day = (now.getDay() + 6) % 7; // thứ Hai = 0
  const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - day);
  switch (range) {
    case 'thisWeek':
      return { from: monday, to: new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + 6, 23, 59, 59) };
    case 'lastWeek': {
      const last = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() - 7);
      return { from: last, to: new Date(last.getFullYear(), last.getMonth(), last.getDate() + 6, 23, 59, 59) };
    }
    case 'thisMonth':
      return { from: new Date(now.getFullYear(), now.getMonth(), 1), to: new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59) };
    case 'lastMonth':
      return { from: new Date(now.getFullYear(), now.getMonth() - 1, 1), to: new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59) };
  }
}

function ReportTab(): React.JSX.Element {
  const { t, language } = useI18n();
  const [range, setRange] = useState<ReportRange>('thisWeek');
  const [categories, setCategories] = useState<EventCategory[]>([]);

  useEffect(() => {
    void db.eventCategories.toArray().then((list) => {
      list.sort((a, b) => a.sortOrder - b.sortOrder);
      setCategories(list);
    });
  }, []);

  const { from, to } = useMemo(() => reportRangeDates(range), [range]);
  const events = useEventRange(from, to);

  const report: TimeReport | null = useMemo(() => {
    if (!events) return null;
    return computeTimeReport(events, categories, from, to);
  }, [events, categories, from, to]);

  const fmtHM = (mins: number): string => {
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return h > 0 ? (m > 0 ? `${h}h${m}` : `${h}h`) : `${m}p`;
  };
  const locale = language === 'vi' ? 'vi-VN' : 'en-US';
  const fmtOpts: Intl.DateTimeFormatOptions = { day: '2-digit', month: '2-digit' };

  return (
    <div className="card tools-card">
      <div className="section-label">{t('tools.reportTitle')}</div>
      <div className="seg">
        {(
          [
            ['thisWeek', 'tools.reportThisWeek'],
            ['lastWeek', 'tools.reportLastWeek'],
            ['thisMonth', 'tools.reportThisMonth'],
            ['lastMonth', 'tools.reportLastMonth'],
          ] as Array<[ReportRange, TranslationKey]>
        ).map(([key, labelKey]) => (
          <button
            key={key}
            type="button"
            className={`seg-item${range === key ? ' active' : ''}`}
            onClick={() => setRange(key)}
          >
            {t(labelKey)}
          </button>
        ))}
      </div>
      {report && (
        <>
          <div className="field-hint">
            {safeFormatDate(from, locale, fmtOpts)} → {safeFormatDate(to, locale, fmtOpts)}
            {report.totalMinutes > 0 ? ` · ${t('tools.reportTotal', { time: fmtHM(report.totalMinutes) })}` : ''}
          </div>
          {report.buckets.length === 0 && report.unclassified === null && (
            <div className="field-hint">{t('tools.reportEmpty')}</div>
          )}
          {[...report.buckets, ...(report.unclassified ? [report.unclassified] : [])].map((b) => (
            <div key={b.categoryId ?? 'none'} className="report-row">
              <div className="report-head">
                <span className="chip-dot" style={{ background: b.color }} />
                <span className="report-name">{b.name}</span>
                <span className="report-time">{fmtHM(b.minutes)} · {b.percent}%</span>
              </div>
              <div className="report-bar-track">
                <div className="report-bar" style={{ width: `${b.percent}%`, background: b.color }} />
              </div>
            </div>
          ))}
          {report.allDayCount > 0 && (
            <div className="field-hint">{t('tools.reportAllDay', { count: report.allDayCount })}</div>
          )}
        </>
      )}
    </div>
  );
}


function ConvertTab(): React.JSX.Element {
  const { t, language } = useI18n();
  const [mode, setMode] = useState<'s2l' | 'l2s'>('s2l');
  const today = useMemo(() => new Date(), []);
  const [solarDate, setSolarDate] = useState(() => isoOf(today));
  const [lunarDay, setLunarDay] = useState(15);
  const [lunarMonth, setLunarMonth] = useState(1);
  const [lunarLeap, setLunarLeap] = useState(false);
  const [lunarYear, setLunarYear] = useState(() => solar2Lunar(today.getDate(), today.getMonth() + 1, today.getFullYear()).year);

  const s2l = useMemo(() => {
    const d = parseIsoDate(solarDate);
    if (!d) return null;
    const l = solar2Lunar(d.getDate(), d.getMonth() + 1, d.getFullYear());
    const chi = dayCanChi(jdFromDate(d.getDate(), d.getMonth() + 1, d.getFullYear()));
    return { lunar: l, chi: chi?.label ?? '' };
  }, [solarDate]);

  /** Đầu vào âm lịch đã kẹp vùng — input ND có thể rỗng/ngoài vùng bất kỳ lúc nào. */
  const safeLunarDay = clampInt(lunarDay, 1, 30, 1);
  const safeLunarMonth = clampInt(lunarMonth, 1, 12, 1);
  const safeLunarYear = clampInt(lunarYear, 1200, 2199, solar2Lunar(new Date().getDate(), new Date().getMonth() + 1, new Date().getFullYear()).year);

  const l2s = useMemo(() => {
    const solar = lunar2Solar(safeLunarDay, safeLunarMonth, safeLunarYear, lunarLeap);
    if (solar[0] === 0) return null;
    const d = new Date(solar[2], solar[1] - 1, solar[0], 12);
    return Number.isNaN(d.getTime()) ? null : d; // chặn Invalid Date trước khi render
  }, [safeLunarDay, safeLunarMonth, safeLunarYear, lunarLeap]);

  const locale = language === 'vi' ? 'vi-VN' : 'en-US';
  const leapLabel = t('calendar.lunarLeap');

  return (
    <div className="card tools-card">
      <div className="seg">
        <button type="button" className={`seg-item${mode === 's2l' ? ' active' : ''}`} onClick={() => setMode('s2l')}>
          {t('tools.convertSolarToLunar')}
        </button>
        <button type="button" className={`seg-item${mode === 'l2s' ? ' active' : ''}`} onClick={() => setMode('l2s')}>
          {t('tools.convertLunarToSolar')}
        </button>
      </div>

      {mode === 's2l' ? (
        <>
          <input className="input" type="date" value={solarDate} onChange={(e) => setSolarDate(e.target.value)} aria-label={t('tools.convertSolarToLunar')} />
          {s2l && (
            <div className="convert-result">
              <div className="calc-days">
                {t('tools.convertSolarResult', {
                  day: s2l.lunar.day,
                  month: s2l.lunar.month,
                  year: s2l.lunar.year,
                  leap: s2l.lunar.isLeapMonth ? ` (${leapLabel})` : '',
                })}
              </div>
              <div className="field-hint">{t('tools.convertCanChi', { chi: s2l.chi })}</div>
            </div>
          )}
        </>
      ) : (
        <>
          <div className="field-row three">
            <div className="field">
              <label className="field-caption" htmlFor="cv-day">{t('event.lunarDay')}</label>
              <input id="cv-day" className="input" type="number" min={1} max={30} value={lunarDay} onChange={(e) => setLunarDay(Number(e.target.value))} />
            </div>
            <div className="field">
              <label className="field-caption" htmlFor="cv-month">{t('event.lunarMonth')}</label>
              <input id="cv-month" className="input" type="number" min={1} max={12} value={lunarMonth} onChange={(e) => setLunarMonth(Number(e.target.value))} />
            </div>
            <div className="field">
              <label className="field-caption" htmlFor="cv-year">{t('tools.convertYear')}</label>
              <input id="cv-year" className="input" type="number" min={1200} max={2199} value={lunarYear} onChange={(e) => setLunarYear(Number(e.target.value))} />
            </div>
          </div>
          <button
            type="button"
            className={`chip${lunarLeap ? ' active' : ''}`}
            onClick={() => setLunarLeap((s) => !s)}
          >
            {t('event.lunarLeap')}
          </button>
          <div className="convert-result">
            {l2s ? (
              <div className="calc-days">
                {t('tools.convertLunarResult', {
                  date: safeFormatDate(l2s, locale, { weekday: 'long', day: '2-digit', month: '2-digit', year: 'numeric' }),
                })}
              </div>
            ) : (
              <div className="form-error">{t('event.dateInvalid')}</div>
            )}
          </div>
        </>
      )}
    </div>
  );
}

/** Tab Vạn niên — âm lịch, can chi, trực, giờ hoàng đạo (Phase 9A, nguồn đã đối chiếu). */
function VanNienTab(): React.JSX.Element {
  const { t, language } = useI18n();
  const navigate = useNavigate();
  const today = useMemo(() => new Date(), []);
  const [date, setDate] = useState(isoOf(today));
  const selected = useMemo(() => parseIsoDate(date) ?? today, [date, today]);
  const locale = language === 'vi' ? 'vi-VN' : 'en-US';

  const lunar = useMemo(
    () => solar2Lunar(selected.getDate(), selected.getMonth() + 1, selected.getFullYear()),
    [selected],
  );
  const jd = useMemo(
    () => jdFromDate(selected.getDate(), selected.getMonth() + 1, selected.getFullYear()),
    [selected],
  );
  const dChi = useMemo(() => dayCanChi(jd), [jd]);
  const mChi = useMemo(() => monthCanChi(lunar.month, lunar.year), [lunar]);
  const yChi = useMemo(() => yearCanChi(lunar.year), [lunar]);
  const truc = useMemo(() => dayTruc(selected), [selected]);
  const hours = useMemo(() => hoursOfDay(selected), [selected]);
  const tietKhi = useMemo(() => getTietKhi(selected), [selected]);
  const monthIso = `${selected.getFullYear()}-${pad2(selected.getMonth() + 1)}`;

  return (
    <div className="card tools-card" data-testid="vn-tab">
      <div className="section-label">{t('tools.vnTitle')}</div>
      <div className="field">
        <label className="field-caption" htmlFor="vn-date">{t('tools.vnDate')}</label>
        <input id="vn-date" className="input" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
      </div>
      <div className="vn-actions no-print">
        <button type="button" className="btn secondary" onClick={() => navigate(`/print?ym=${monthIso}`)}>
          {t('tools.vnPrint')}
        </button>
      </div>

      <div className="vn-summary" data-testid="vn-summary">
        <div className="vn-line main">{safeFormatDate(selected, locale, { weekday: 'long', day: '2-digit', month: '2-digit', year: 'numeric' })}</div>
        <div className="vn-line">
          {t('tools.vnLunar', { day: lunar.day, month: lunar.month, year: lunar.year })}
          {lunar.isLeapMonth ? ` (${t('event.lunarLeap')})` : ''}
        </div>
        <div className="vn-line">{t('tools.vnDayChi', { label: dChi.label })} · {t('tools.vnMonthChi', { label: mChi.label })} · {t('tools.vnYearChi', { label: yChi.label })}</div>
        <div className="vn-line muted">{t('tools.vnTietKhi', { name: tietKhi.name })}</div>
      </div>

      <div className="vn-truc" data-testid="vn-truc">
        <div className="vn-truc-name">
          {t('tools.vnTruc', { name: truc.name })} — {truc.meaning}
        </div>
        <div className="vn-cols">
          <div className="vn-col good">
            <div className="vn-col-title">{t('tools.vnGoodFor')}</div>
            {truc.goodFor.map((g) => <div key={g} className="vn-item">{g}</div>)}
          </div>
          <div className="vn-col bad">
            <div className="vn-col-title">{t('tools.vnBadFor')}</div>
            {truc.badFor.map((b) => <div key={b} className="vn-item">{b}</div>)}
          </div>
        </div>
      </div>

      <div className="vn-hours" data-testid="vn-hours">
        <div className="vn-col-title">{t('tools.vnHoursTitle')}</div>
        <div className="vn-hour-grid">
          {hours.map((h) => (
            <div key={h.hourStart} className={`vn-hour${h.isGolden ? ' golden' : ''}`}>
              <span className="vn-hour-cc">{h.canChi}</span>
              <span className="vn-hour-range">{hourRangeLabel(h.hourStart)}</span>
            </div>
          ))}
        </div>
        <div className="vn-legend muted">{t('tools.vnHoursLegend')}</div>
      </div>
    </div>
  );
}

/** Tab Lịch rảnh (10#6-D, LOG #054 — P1): tìm khung trống ≥ thời lượng
 * trong giờ làm của ngày chọn; chạm "Dùng" → mở editor tạo nhanh khung đó. */
function FreeSlotTab({ navigate }: { navigate: (to: string) => void }): React.JSX.Element {
  const { t, formatTime } = useI18n();
  const { settings } = useSettings();
  const [dayISO, setDayISO] = useState<string>(() => isoOf(new Date()));
  const [duration, setDuration] = useState<number>(60);
  const day = useMemo(() => {
    const d = parseIsoDate(dayISO);
    return d ?? new Date();
  }, [dayISO]);
  const events = useEventRange(day, day);

  const slots = useMemo(() => {
    const evs = events ?? [];
    // LOG #067: end qua nửa đêm → tách 2 interval [start,24h] + [0,phần khuya]
    const busy = evs
      .filter((e) => !e.allDay)
      .flatMap((e) => {
        const em = endMinutesFrom(e.start, e.end);
        if (em === null) return [];
        const s = minutesOfDay(e.start);
        if (s === null) return [];
        if (em <= 1440) return em > s ? [{ start: s, end: em }] : [];
        return [
          { start: s, end: 1440 },
          { start: 0, end: em - 1440 },
        ];
      });
    return findFreeSlots(busy, settings.workStartMin, settings.workEndMin, duration);
  }, [events, settings.workStartMin, settings.workEndMin, duration]);

  const fmtMin = (m: number): string => `${pad2(Math.floor(m / 60))}:${pad2(m % 60)}`;

  return (
    <div className="fs-tab" data-testid="freeslot-tab">
      <div className="field-row">
        <input
          type="date"
          className="input"
          value={dayISO}
          aria-label={t('tools.tabJump')}
          onChange={(e) => setDayISO(e.target.value)}
        />
        <select className="input" value={duration} aria-label={t('freeslot.duration')} onChange={(e) => setDuration(parseInt(e.target.value, 10))}>
          {[15, 30, 60, 90, 120].map((d) => (
            <option key={d} value={d}>{t('freeslot.durationMin', { n: d })}</option>
          ))}
        </select>
      </div>
      <div className="muted fs-window">
        {t('freeslot.window', {
          from: fmtMin(settings.workStartMin),
          to: fmtMin(settings.workEndMin),
        })}
      </div>
      {slots.length === 0 ? (
        <div className="muted" data-testid="freeslot-empty">{t('freeslot.none')}</div>
      ) : (
        <ul className="fs-list" data-testid="freeslot-list">
          {slots.map((s) => (
            <li key={s.start} className="fs-slot">
              <span className="fs-range">{formatTime(new Date(2000, 0, 1, Math.floor(s.start / 60), s.start % 60))} – {formatTime(new Date(2000, 0, 1, Math.floor(s.end / 60), s.end % 60))}</span>
              <span className="fs-len muted">{t('freeslot.length', { n: s.length })}</span>
              <button
                type="button"
                className="btn primary fs-use"
                onClick={() => navigate(`/calendar?date=${dayISO}&slot=${fmtMin(s.start)}-${fmtMin(s.end)}`)}
              >
                {t('freeslot.use')}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
