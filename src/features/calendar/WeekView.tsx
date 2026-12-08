import { useMemo } from 'react';
import { useI18n, type TranslationKey } from '../../i18n';
import { useSettings } from '../settings/SettingsContext';
import { getHolidays, solar2Lunar, LUNAR_MONTH_NAMES_VI } from '../../engines/lunar';
import { useSwipe } from './useSwipe';
import type { EventDisplay } from '../events/eventService';

interface WeekViewProps {
  anchor: Date;
  onSelect: (date: Date) => void;
  onPrev: () => void;
  onNext: () => void;
  /** Vuốt xuống → quay lại view tháng (yêu cầu ND #6) */
  onSwipeDown?: () => void;
  eventsByDate?: Map<string, EventDisplay[]>;
}

export function WeekView({ anchor, onSelect, onPrev, onNext, onSwipeDown, eventsByDate }: WeekViewProps): React.JSX.Element {
  const { t, language } = useI18n();
  const { settings } = useSettings();
  const swipe = useSwipe({ onPrev, onNext, onSwipeDown: onSwipeDown ?? (() => undefined) });

  const days = useMemo(() => {
    const order =
      settings.weekStart === 'monday'
        ? [1, 2, 3, 4, 5, 6, 0]
        : [0, 1, 2, 3, 4, 5, 6];
    const start = new Date(anchor);
    start.setDate(start.getDate() - ((7 + start.getDay() - order[0]) % 7));
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      return d;
    });
  }, [anchor, settings.weekStart]);

  const today = useMemo(() => new Date(), []);

  return (
    <div className="week-view" {...swipe}>
      {days.map((d) => {
        const lunar = solar2Lunar(d.getDate(), d.getMonth() + 1, d.getFullYear());
        const holidays = getHolidays(d);
        const isToday =
          d.getFullYear() === today.getFullYear() &&
          d.getMonth() === today.getMonth() &&
          d.getDate() === today.getDate();
        const dateKey = `${d.getFullYear()}-${`${d.getMonth() + 1}`.padStart(2, '0')}-${`${d.getDate()}`.padStart(2, '0')}`;
        const dayEvents = eventsByDate?.get(dateKey) ?? [];
        return (
          <button
            key={d.getTime()}
            type="button"
            className={`card week-row${isToday ? ' today' : ''}`}
            onClick={() => onSelect(d)}
          >
            <div className="week-row-main">
              <div className="week-row-date">
                {new Intl.DateTimeFormat(language === 'vi' ? 'vi-VN' : 'en-US', {
                  weekday: 'long',
                }).format(d)}
                <span> {d.getDate()}/{d.getMonth() + 1}</span>
              </div>
              {settings.showLunar && (
                <div className="week-row-lunar">
                  {lunar.day === 1 && language === 'vi'
                    ? `${LUNAR_MONTH_NAMES_VI[lunar.month - 1]}${lunar.isLeapMonth ? ' (N)' : ''}`
                    : `${lunar.day}/${lunar.month}`}
                </div>
              )}
            </div>
            <div className="week-row-right">
              {dayEvents.length > 0 && (
                <span className="event-count-pill">
                  {dayEvents.length}
                  <i className="event-dot" style={{ background: dayEvents[0]?.color ?? '#2563EB' }} />
                </span>
              )}
            </div>
            {holidays.length > 0 && settings.showHolidays && (
              <div className="week-row-holidays">
                {holidays.map((h) => (
                  <span key={h.nameKey} className="pill warn">
                    {t(h.nameKey as TranslationKey)}
                  </span>
                ))}
              </div>
            )}
          </button>
        );
      })}
    </div>
  );
}
