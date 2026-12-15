import { useNavigate } from 'react-router-dom';
import { useI18n, type TranslationKey } from '../../i18n';

/**
 * Trang khai báo trung thực (Phase C, LOG #056): Notebook/Sổ hạn giấy tờ sẽ có
 * ở Phase D/E — KHÔNG giả lập tính năng. Vào từ Quick Access/FAB menu.
 */
export function ComingSoonPage({ which }: { which: 'notebook' | 'docs' }): React.JSX.Element {
  const { t } = useI18n();
  const navigate = useNavigate();
  const titleKey: TranslationKey = which === 'notebook' ? 'nb.title' : 'doc.title';
  const soonKey: TranslationKey = which === 'notebook' ? 'nb.comingSoon' : 'doc.comingSoon';
  const icon = which === 'notebook' ? '📒' : '🪪';
  return (
    <>
      <header className="app-header">
        <div className="app-header-row">
          <div className="page-title">{t(titleKey)}</div>
          <button type="button" className="icon-btn" aria-label={t('common.close')} onClick={() => navigate('/')}>
            ✕
          </button>
        </div>
      </header>
      <div className="card" style={{ textAlign: 'center', padding: '38px 18px' }} data-testid="coming-soon">
        <div style={{ fontSize: 44 }}>{icon}</div>
        <h3 style={{ margin: '12px 0 6px', fontSize: 16 }}>{t(titleKey)}</h3>
        <p className="page-sub">{t(soonKey)}</p>
        <button type="button" className="btn secondary" style={{ marginTop: 16 }} onClick={() => navigate('/')}>
          ← {t('common.back')}
        </button>
      </div>
    </>
  );
}
