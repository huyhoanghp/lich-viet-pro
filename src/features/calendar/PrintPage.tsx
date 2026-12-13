/**
 * PrintPage — in lịch tháng A4 (Phase 9A, LOG #045).
 * Route /print?ym=YYYY-MM (ngoài AppShell — không bottom nav). Dữ liệu đọc
 * trực tiếp từ IndexedDB (getEventsBetween) + engine âm lịch/nghỉ lễ dùng
 * chung với MonthView. CSS @media print ẩn nút, grid trắng đen in tốt.
 */
import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useI18n } from '../../i18n';
import { useSettings } from '../settings/SettingsContext';
import { getHolidays, LUNAR_MONTH_NAMES_VI, solar2Lunar } from '../../engines/lunar';
import { getEventsBetween, type EventDisplay } from '../events/eventService';

function pad2(n: number): string {
  return `${n}`.padStart(2, '0');
}

function keyOf(d: Date): string {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

export function PrintPage(): React.JSX.Element {
  const { t, language } = useI18n();
  const { settings } = useSettings();
  const [params] = useSearchParams();
  const [events, setEvents] = useState<EventDisplay[]>([]);

  const ym = params.get('ym') ?? '';
  const anchor = useMemo(() => {
    const m = /^(\d{4})-(\d{2})$/.exec(ym);
    if (m) return new Date(Number(m[1]), Number(m[2]) - 1, 1);
    return new Date();
  }, [ym]);

  const range = useMemo(() => {
    const from = new Date(anchor.getFullYear(), anchor.getMonth(), 1);
    const to = new Date(anchor.getFullYear(), anchor.getMonth() + 1, 0);
    return { from, to };
  }, [anchor]);

  useEffect(() => {
    let alive = true;
    void getEventsBetween(range.from, range.to).then((list) => {
      if (alive) setEvents(list);
    });
    return () => {
      alive = false;
    };
  }, [range]);

  const { cells, weekdayLabels } = useMemo(() => {
    const locale = language === 'vi' ? 'vi-VN' : 'en-US';
    const order = settings.weekStart === 'monday' ? [1, 2, 3, 4, 5, 6, 0] : [0, 1, 2, 3, 4, 5, 6];
    const labels = order.map((dow) =>
      new Intl.DateTimeFormat(locale, { weekday: 'short' }).format(new Date(2024, 0, 7 + dow)),
    );
    const firstOfMonth = new Date(anchor.getFullYear(), anchor.getMonth(), 1);
    const firstCell = new Date(firstOfMonth);
    firstCell.setDate(1 - (7 + firstOfMonth.getDay() - order[0]) % 7);
    const list: Date[] = [];
    const cursor = new Date(firstCell);
    for (let i = 0; i < 42; i++) {
      list.push(new Date(cursor));
      cursor.setDate(cursor.getDate() + 1);
    }
    return { cells: list, weekdayLabels: labels };
  }, [anchor, settings.weekStart, language]);

  const eventsByDate = useMemo(() => {
    const map = new Map<string, EventDisplay[]>();
    for (const ev of events) {
      const list = map.get(ev.date) ?? [];
      list.push(ev);
      map.set(ev.date, list);
    }
    return map;
  }, [events]);

  const locale = language === 'vi' ? 'vi-VN' : 'en-US';
  const title = new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric' }).format(anchor);

  return (
    <div className="print-page" data-testid="print-page">
      <div className="print-toolbar no-print">
        <button type="button" className="btn primary" onClick={() => window.print()}>
          {t('print.doIt')}
        </button>
        <span className="muted">{t('print.note')}</span>
      </div>
      <div className="print-sheet" data-testid="print-sheet">
        <div className="print-title">{title}</div>
        <div className="print-grid">
          {weekdayLabels.map((w) => (
            <div key={w} className="print-head">{w}</div>
          ))}
          {cells.map((date) => {
            const inMonth = date.getMonth() === anchor.getMonth();
            const lunar = solar2Lunar(date.getDate(), date.getMonth() + 1, date.getFullYear());
            const holidays = getHolidays(date).filter((h) => h.major);
            const dayEvents = eventsByDate.get(keyOf(date)) ?? [];
            return (
              <div key={keyOf(date)} className={`print-cell${inMonth ? '' : ' dim'}`}>
                <div className="print-num">
                  {date.getDate()}
                  <span className="print-lunar">
                    {lunar.day === 1 ? ` ${LUNAR_MONTH_NAMES_VI[lunar.month - 1]}` : ` ${lunar.day}`}
                  </span>
                </div>
                {holidays.length > 0 && <div className="print-holiday">{holidays[0].name}</div>}
                {dayEvents.slice(0, 3).map((ev) => (
                  <div key={ev.id} className="print-event">
                    {ev.allDay ? '' : `${ev.start.slice(11, 16)} `}
                    {ev.title}
                  </div>
                ))}
                {dayEvents.length > 3 && <div className="print-event more">+{dayEvents.length - 3}</div>}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
