import { useMemo } from 'react';
import { useI18n } from '../../i18n';
import { useSettings } from '../settings/SettingsContext';
import { getHolidays } from '../../engines/lunar';
import { useSwipe } from './useSwipe';

interface YearViewProps {
  anchor: Date;
  onPickMonth: (month: number) => void;
  onPrev: () => void;
  onNext: () => void;
}

export function YearView({ anchor, onPickMonth, onPrev, onNext }: YearViewProps): React.JSX.Element {
  const { language } = useI18n();
  const { settings } = useSettings();
  const swipe = useSwipe({ onPrev, onNext });
  const year = anchor.getFullYear();
  const locale = language === 'vi' ? 'vi-VN' : 'en-US';
  const today = useMemo(() => new Date(), []);

  const months = useMemo(() => {
    return Array.from({ length: 12 }, (_, m) => {
      const first = new Date(year, m, 1);
      const daysInMonth = new Date(year, m + 1, 0).getDate();
      const firstDow = first.getDay();
      const cells: Array<{ day: number | null; holiday: boolean; today: boolean }> = [];
      for (let i = 0; i < firstDow; i++) cells.push({ day: null, holiday: false, today: false });
      for (let d = 1; d <= daysInMonth; d++) {
        const date = new Date(year, m, d);
        cells.push({
          day: d,
          holiday: settings.showHolidays && getHolidays(date).some((h) => h.major),
          today:
            date.getFullYear() === today.getFullYear() &&
            date.getMonth() === today.getMonth() &&
            date.getDate() === today.getDate(),
        });
      }
      return { month: m, cells };
    });
  }, [year, settings.showHolidays, today]);

  return (
    <div className="year-view" {...swipe}>
      <div className="year-grid">
        {months.map(({ month, cells }) => (
          <button
            key={month}
            type="button"
            className="card mini-month"
            onClick={() => onPickMonth(month)}
            aria-label={new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric' }).format(new Date(year, month, 1))}
          >
            <div className="mini-month-title">
              {new Intl.DateTimeFormat(locale, { month: 'short' }).format(new Date(year, month, 1))}
            </div>
            <div className="mini-grid">
              {cells.map((c, i) => (
                <span
                  key={i}
                  className={[
                    'mini-cell',
                    c.day === null ? 'blank' : '',
                    c.today ? 'today' : '',
                    c.holiday ? 'holiday' : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                >
                  {c.day ?? ''}
                </span>
              ))}
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
