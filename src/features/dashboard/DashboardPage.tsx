import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useI18n, type TranslationKey } from '../../i18n';
import { useSettings } from '../settings/SettingsContext';
import { upcomingFestivals } from '../countdown/upcoming';
import { lunarDayInfo } from '../calendar/lunarDisplay';
import { Fab } from '../../components/Fab';
import { EventEditor, type EditingTarget } from '../events/EventEditor';
import { EventDetailSheet } from '../events/EventDetailSheet';
import { useEventRange } from '../events/useEvents';
import type { EventDisplay } from '../events/eventService';

/**
 * Dashboard — Phase 3: hôm nay (dương + âm + Can Chi + tiết khí) + sự kiện
 * hôm nay + đếm ngược lễ tiết Việt (10#6-C LOG #053 — P2: top 3 lễ sắp đến,
 * chạm nhảy Lịch ngày đó).
 */
export function DashboardPage(): React.JSX.Element {
  const { t, formatTime } = useI18n();
  const { settings } = useSettings();
  const navigate = useNavigate();
  const now = useMemo(() => new Date(), []);
  const info = useMemo(() => lunarDayInfo(now, 7), [now]);
  const festivals = useMemo(() => upcomingFestivals(now, 3), [now]);
  const todayEvents = useEventRange(now, now);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editing, setEditing] = useState<EditingTarget | null>(null);
  const [detail, setDetail] = useState<EventDisplay | null>(null);

  return (
    <>
      <header className="app-header">
        <div className="app-header-row">
          <div>
            <div className="page-title">{t('app.name')}</div>
            <div className="page-sub">
              {new Intl.DateTimeFormat(settings.language === 'vi' ? 'vi-VN' : 'en-US', {
                weekday: 'long',
              }).format(now)}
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

      <div className="section-label">{t('dashboard.today')}</div>
      <div className="card accent today-card">
        <div className="today-num">{now.getDate()}</div>
        <div className="today-info">
          <div className="lunar-line">
            <b>
              {t('dashboard.lunarDate', {
                day: info.lunar.day,
                month: info.lunar.month,
                year: info.lunar.year,
              })}
            </b>
            {info.lunar.isLeapMonth && t('dashboard.lunarLeap')}
          </div>
          <div className="canchi">
            {info.dayChi.label} · {info.monthChi.label} · {info.yearChi.label}
          </div>
        </div>
        <button type="button" className="btn secondary focus-entry" data-testid="focus-entry" onClick={() => navigate('/focus')}>
          🎯 {t('focus.entry')}
        </button>
      </div>

      {settings.showTietKhi && (
        <div className="card">
          <div className="section-label">{t('dashboard.lunarSection')}</div>
          <div className="page-sub">
            {settings.language === 'vi' ? 'Tiết khí' : 'Solar term'}: <b>{info.tietKhi.name}</b>
          </div>
        </div>
      )}

      <div className="section-label">{t('dashboard.todayEvents')}</div>
      <div className="card">
        {!todayEvents || todayEvents.length === 0 ? (
          <div className="day-events-empty">
            <span className="cs-icon">🗓️</span>
            <p>{t('dashboard.noEvents')}</p>
          </div>
        ) : (
          <ul className="event-list">
            {todayEvents.map((ev) => (
              <li key={ev.id}>
                <button type="button" className="event-item" onClick={() => setDetail(ev)}>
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
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {settings.showHolidays && festivals.length > 0 && (
        <div className="card" data-testid="upcoming-card">
          <div className="section-label">{t('dashboard.upcoming')}</div>
          {festivals.map((f) => {
            const locale = settings.language === 'vi' ? 'vi-VN' : 'en-US';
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

      <Fab ariaLabel={t('event.editorTitleNew')} onClick={() => { setEditing(null); setEditorOpen(true); }} />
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
