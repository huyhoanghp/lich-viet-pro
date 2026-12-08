import { useI18n } from '../i18n';

interface ComingSoonProps {
  icon: string;
  titleKey?: Parameters<ReturnType<typeof useI18n>['t']>[0];
  bodyKey: Parameters<ReturnType<typeof useI18n>['t']>[0];
}

/**
 * Empty state trung thực cho tính năng CHƯA triển khai.
 * Không mô phỏng chức năng (nguyên tắc "không tạo nút/tính năng giả").
 */
export function ComingSoon({
  icon,
  bodyKey,
  titleKey = 'comingSoon.title',
}: ComingSoonProps): React.JSX.Element {
  const { t } = useI18n();
  return (
    <div className="coming-soon">
      <div className="cs-icon" aria-hidden="true">
        {icon}
      </div>
      <h2>{t(titleKey)}</h2>
      <p>{t(bodyKey)}</p>
      <span className="cs-badge">Phase 2+</span>
    </div>
  );
}
