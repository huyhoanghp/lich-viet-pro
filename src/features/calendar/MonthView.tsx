import { useMemo } from 'react';
import { useI18n } from '../../i18n';
import { useSettings } from '../settings/SettingsContext';
import {
  getHolidays,
  LUNAR_MONTH_NAMES_VI,
  solar2Lunar,
} from '../../engines/lunar';
import { useSwipe } from './useSwipe';
import type { EventDisplay } from '../events/eventService';

function isoWeekNumber(date: Date): number {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  return Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
}

function sameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

interface MonthViewProps {
  anchor: Date;
  selected: Date;
  onSelect: (date: Date) => void;
  onPrev: () => void;
  onNext: () => void;
  onSwipeUp?: () => void;
  eventsByDate?: Map<string, EventDisplay[]>;
  onEventClick?: (ev: EventDisplay) => void;
}

export function MonthView({ anchor, selected, onSelect, onPrev, onNext, onSwipeUp, eventsByDate, onEventClick }: MonthViewProps): React.JSX.Element {
  const { t, language } = useI18n();
  const { settings } = useSettings();
  const swipe = useSwipe({ onPrev, onNext, onSwipeUp });

  const { cells, weekdayLabels, weeks } = useMemo(() => {
    const locale = language === 'vi' ? 'vi-VN' : 'en-US';
    const order =
      settings.weekStart === 'monday'
        ? [1, 2, 3, 4, 5, 6, 0]
        : [0, 1, 2, 3, 4, 5, 6];
    const labels = order.map((dow) =>
      new Intl.DateTimeFormat(locale, { weekday: 'short' }).format(new Date(2024, 0, 7 + dow)),
    );
    const firstOfMonth = new Date(anchor.getFullYear(), anchor.getMonth(), 1);
    const firstCell = new Date(firstOfMonth);
    firstCell.setDate(1 - (7 + firstOfMonth.getDay() - order[0]) % 7);
    const list: Array<{ date: Date; inMonth: boolean }> = [];
    const cursor = new Date(firstCell);
    for (let i = 0; i < 42; i++) {
      list.push({ date: new Date(cursor), inMonth: cursor.getMonth() === anchor.getMonth() });
      cursor.setDate(cursor.getDate() + 1);
    }
    const weekRows: number[] = [];
    for (let w = 0; w < 6; w++) {
      weekRows.push(isoWeekNumber(list[w * 7].date));
    }
    return { cells: list, weekdayLabels: labels, weeks: weekRows };
  }, [anchor, settings.weekStart, language]);

  const today = useMemo(() => new Date(), []);
  const year = anchor.getFullYear();
  const month = anchor.getMonth();

  return (
    <div className="month-view" {...swipe}>
      <div className="month-grid" role="grid" aria-label={t('calendar.view.month')}>
        <div className="cal-row cal-head">
          {settings.showWeekNumbers && <div className="cal-cell week-num-head">{t('calendar.weekNumber')}</div>}
          {weekdayLabels.map((label) => (
            <div key={label} className="cal-cell cal-head-cell">
              {label}
            </div>
          ))}
        </div>
        {[0, 1, 2, 3, 4, 5].map((row) => (
          <div key={row} className="cal-row">
            {settings.showWeekNumbers && <div className="cal-cell week-num">{weeks[row]}</div>}
            {cells.slice(row * 7, row * 7 + 7).map((cell) => {
              const lunar = solar2Lunar(
                cell.date.getDate(),
                cell.date.getMonth() + 1,
                cell.date.getFullYear(),
              );
              const holidays = settings.showHolidays
                ? getHolidays(cell.date).filter((h) => h.major)
                : [];
              const isToday = sameDay(cell.date, today);
              const isSelected = sameDay(cell.date, selected);
              const lunarLabel =
                lunar.day === 1
                  ? language === 'vi'
                    ? `${LUNAR_MONTH_NAMES_VI[lunar.month - 1]}${lunar.isLeapMonth ? ' (N)' : ''}`
                    : `1${lunar.isLeapMonth ? '*' : ''}`
                  : null;
              const dateKey = `${cell.date.getFullYear()}-${`${cell.date.getMonth() + 1}`.padStart(2, '0')}-${`${cell.date.getDate()}`.padStart(2, '0')}`;
              const dayEvents = eventsByDate?.get(dateKey) ?? [];
              const chipEvents = dayEvents.slice(0, 2);
              const moreCount = dayEvents.length - chipEvents.length;
              return (
                <button
                  key={cell.date.getTime()}
                  type="button"
                  className={[
                    'cal-cell',
                    'cal-day',
                    cell.inMonth ? '' : 'other-month',
                    isToday ? 'today' : '',
                    isSelected ? 'selected' : '',
                    holidays.length > 0 ? 'has-holiday' : '',
                    lunar.day === 1 ? 'lunar-first' : '',
                    lunar.day === 15 ? 'lunar-fullmoon' : '',
                    dayEvents.length > 0 ? 'has-events' : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                  aria-label={`${cell.date.getDate()}/${cell.date.getMonth() + 1}/${cell.date.getFullYear()}${dayEvents.length > 0 ? ` · ${dayEvents.length}` : ''}`}
                  aria-current={isToday ? 'date' : undefined}
                  onClick={() => onSelect(cell.date)}
                >
                  <span className="day-num">{cell.date.getDate()}</span>
                  {settings.showLunar && (
                    <span className="lunar-sub">
                      {lunarLabel ?? lunar.day}
                      {holidays.length > 0 && <i className="holiday-dot" />}
                    </span>
                  )}
                  {chipEvents.length > 0 && (
                    <span className="event-chips">
                      {chipEvents.map((ev) => (
                        <span
                          key={ev.id}
                          className="event-chip"
                          style={{
                            background: `${ev.color ?? '#2563EB'}22`,
                            color: ev.color ?? '#2563EB',
                            borderColor: `${ev.color ?? '#2563EB'}55`,
                          }}
                          onClick={(e) => {
                            e.stopPropagation();
                            onEventClick?.(ev);
                          }}
                        >
                          {ev.title}
                        </span>
                      ))}
                      {moreCount > 0 && (
                        <span className="event-chip more">
                          {t('month.moreEvents', { n: moreCount })}
                        </span>
                      )}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        ))}
      </div>
      <button
        type="button"
        className="month-handle"
        aria-label={t('month.swipeHint')}
        onClick={() => onSwipeUp?.()}
      >
        <span className="month-handle-bar" />
      </button>
      <div className="month-caption">
        {`${new Intl.DateTimeFormat(language === 'vi' ? 'vi-VN' : 'en-US', { month: 'long', year: 'numeric' }).format(anchor)} · ${year}${month + 1}`}
      </div>
    </div>
  );
}
