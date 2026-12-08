import { useMemo } from 'react';
import { useI18n, type TranslationKey } from '../../i18n';
import { useSettings } from '../settings/SettingsContext';
import { lunarDayInfo } from './lunarDisplay';
import { useSwipe } from './useSwipe';
import type { EventDisplay } from '../events/eventService';

interface DayViewProps {
  anchor: Date;
  onPrev: () => void;
  onNext: () => void;
  events?: EventDisplay[];
  onEventClick?: (ev: EventDisplay) => void;
}

export function DayView({ anchor, onPrev, onNext, events = [], onEventClick }: DayViewProps): React.JSX.Element {
  const { t, language, formatTime, formatDateLong } = useI18n();
  const { settings } = useSettings();
  const swipe = useSwipe({ onPrev, onNext });

  const dayKey = `${anchor.getFullYear()}-${anchor.getMonth()}-${anchor.getDate()}`;
  const info = useMemo(
    () => lunarDayInfo(anchor, 7),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [dayKey],
  );

  return (
    <div className="day-view" {...swipe}>
      <div className="card accent day-head">
        <div className="day-head-main">
          <div className="day-head-num">{anchor.getDate()}</div>
          <div>
            <div className="day-head-solar">{formatDateLong(anchor)}</div>
            <div className="day-head-lunar">
              {t('dashboard.lunarDate', {
                day: info.lunar.day,
                month: info.lunar.month,
                year: info.lunar.year,
              })}
              {info.lunar.isLeapMonth && ` · ${t('calendar.lunarLeap')}`}
            </div>
          </div>
        </div>
        <div className="day-head-chi">
          <span>
            <b>{t('dashboard.canChiDay')}:</b> {info.dayChi.label}
          </span>
          <span>
            <b>{t('dashboard.canChiMonth')}:</b> {info.monthChi.label}
          </span>
          <span>
            <b>{t('dashboard.canChiYear')}:</b> {info.yearChi.label}
          </span>
        </div>
      </div>

      {info.holidays.length > 0 && (
        <div className="card holiday-card">
          <div className="section-label">{t('calendar.holidayToday')}</div>
          {info.holidays.map((h) => (
            <div key={h.nameKey} className="holiday-item">
              {t(h.nameKey as TranslationKey)}
            </div>
          ))}
        </div>
      )}

      {settings.showTietKhi && (
        <div className="card">
          <div className="page-sub">
            <b>{language === 'vi' ? 'Tiết khí' : 'Solar term'}:</b> {info.tietKhi.name}
          </div>
        </div>
      )}

      <div className="card">
        <div className="section-label">{t('dashboard.today')}</div>
        {events.length === 0 ? (
          <div className="day-events-empty">
            <span className="cs-icon">🗓️</span>
            <p>{t('calendar.noEvents')}</p>
          </div>
        ) : (
          <ul className="event-list">
            {events.map((ev) => (
              <li key={ev.id}>
                <button
                  type="button"
                  className="event-item"
                  onClick={() => onEventClick?.(ev)}
                >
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
                      {ev.seriesId ? ` · ${t('event.seriesInfo')}` : ''}
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
