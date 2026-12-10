import { useEffect, useRef, useState } from 'react';
import { registerSW } from 'virtual:pwa-register';
import { useI18n } from '../i18n';

/**
 * Cập nhật PWA (doc §5.4 "Có thông báo khi có bản cập nhật").
 * registerType='autoUpdate' + skipWaiting: SW mới tự activate; khi nó tiếp
 * quyền điều khiển trang (controllerchange) → toast thông báo ngắn 1.5s →
 * tự tải lại trang để chạy bundle mới. Không cần ND bấm gì (LOG #018 P-2).
 * Chỉ reload khi trang ĐÃ có SW cũ (hadController) — lần cài đầu không reload.
 * Bài học 0.9.2: cooldown 24h sau dismiss đã ĐÈ kênh cập nhật → bỏ hẳn.
 */
export function ReloadPrompt(): React.JSX.Element | null {
  const { t } = useI18n();
  const [showNotice, setShowNotice] = useState(false);
  const hadController = useRef(false);

  useEffect(() => {
    if (!('serviceWorker' in navigator)) return;
    hadController.current = navigator.serviceWorker.controller !== null;
    registerSW({ immediate: true });
    const onChange = (): void => {
      if (!hadController.current) return; // cài đầu: claim lần đầu, không reload
      setShowNotice(true);
      setTimeout(() => {
        window.location.reload();
      }, 1500);
    };
    navigator.serviceWorker.addEventListener('controllerchange', onChange);
    return () => navigator.serviceWorker.removeEventListener('controllerchange', onChange);
  }, []);

  if (!showNotice) return null;

  return (
    <div className="toast" role="status">
      <div className="toast-text">
        <b>🔄 {t('update.applied')}</b>
      </div>
    </div>
  );
}
