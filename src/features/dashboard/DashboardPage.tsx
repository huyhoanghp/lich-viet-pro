import { useI18n } from '../../i18n';
import { useSettings } from '../settings/SettingsContext';

/**
 * Dashboard — Phase 1: trạng thái local-first, thông tin hôm nay (dương),
 * khối tương lai được điền ở các phase sau. Không mô phỏng dữ liệu giả.
 */
export function DashboardPage(): React.JSX.Element {
  const { t, formatDateLong } = useI18n();
  const { settings } = useSettings();
  const now = new Date();

  return (
    <>
      <header className="app-header">
        <div className="app-header-row">
          <div>
            <div className="page-title">{t('app.name')}</div>
            <div className="page-sub">{formatDateLong(now)}</div>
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
            {new Intl.DateTimeFormat(settings.language === 'vi' ? 'vi-VN' : 'en-US', {
              weekday: 'long',
            }).format(now)}
          </div>
          <div className="canchi">{t('dashboard.localOnlyNote')}</div>
        </div>
      </div>

      <div className="card">
        <div className="page-sub">
          Lịch âm, Can Chi, tiết khí, ngày lễ — hiển thị chính xác sau khi
          Lunar Engine hoàn thành ở Phase 2 (đang chờ kiểm chứng dữ liệu).
        </div>
      </div>
    </>
  );
}
