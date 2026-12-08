import { useMemo } from 'react';
import { useI18n, type TranslationKey } from '../../i18n';
import { useSettings } from '../settings/SettingsContext';
import { nextMajorHoliday } from '../../engines/lunar';
import { lunarDayInfo } from '../calendar/lunarDisplay';

/**
 * Dashboard — Phase 2: thông tin hôm nay đầy đủ (dương + âm + Can Chi +
 * tiết khí + lễ gần nhất). Sự kiện & việc sẽ nối vào ở Phase 3.
 */
export function DashboardPage(): React.JSX.Element {
  const { t } = useI18n();
  const { settings } = useSettings();
  const now = useMemo(() => new Date(), []);
  const info = useMemo(() => lunarDayInfo(now, 7), [now]);
  const upcoming = useMemo(() => nextMajorHoliday(now), [now]);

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
        </div>
        <div style={{ marginTop: '0.5rem' }}>
          <span className="pill off">
            <span className="dot" />
            {t('dashboard.syncLocalOnly')}
          </span>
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
      </div>

      {settings.showTietKhi && (
        <div className="card">
          <div className="section-label">{t('dashboard.lunarSection')}</div>
          <div className="page-sub">
            {settings.language === 'vi' ? 'Tiết khí' : 'Solar term'}: <b>{info.tietKhi.name}</b>
          </div>
        </div>
      )}

      {settings.showHolidays && upcoming && (
        <div className="card">
          <div className="section-label">{t('dashboard.nextHoliday')}</div>
          <div className="page-sub">
            <b>{t(upcoming.holiday.nameKey as TranslationKey)}</b>
            <br />
            {new Intl.DateTimeFormat(settings.language === 'vi' ? 'vi-VN' : 'en-US', {
              weekday: 'long',
              day: '2-digit',
              month: '2-digit',
              year: 'numeric',
            }).format(upcoming.date)}
          </div>
        </div>
      )}

      <div className="card">
        <div className="status-note">{t('dashboard.localOnlyNote')}</div>
      </div>
    </>
  );
}
