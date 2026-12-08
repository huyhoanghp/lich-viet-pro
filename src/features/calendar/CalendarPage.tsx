import { ComingSoon } from '../../components/ComingSoon';
import { useI18n } from '../../i18n';

export function CalendarPage(): React.JSX.Element {
  const { t } = useI18n();
  return (
    <>
      <header className="app-header">
        <div className="app-header-row">
          <div className="page-title">{t('nav.calendar')}</div>
        </div>
      </header>
      <ComingSoon icon="📅" bodyKey="comingSoon.calendarPhase2" />
    </>
  );
}
