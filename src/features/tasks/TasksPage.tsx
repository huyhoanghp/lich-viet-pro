import { ComingSoon } from '../../components/ComingSoon';
import { useI18n } from '../../i18n';

export function TasksPage(): React.JSX.Element {
  const { t } = useI18n();
  return (
    <>
      <header className="app-header">
        <div className="app-header-row">
          <div className="page-title">{t('nav.tasks')}</div>
        </div>
      </header>
      <ComingSoon icon="☑" bodyKey="comingSoon.tasksPhase3" />
    </>
  );
}
