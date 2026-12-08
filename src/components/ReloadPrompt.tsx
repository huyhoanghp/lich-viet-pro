import { useEffect, useRef, useState } from 'react';
import { registerSW } from 'virtual:pwa-register';
import { useI18n } from '../i18n';

/**
 * Thông báo cập nhật PWA (doc §5.4: "Có thông báo khi có bản cập nhật").
 * registerType='prompt' — SW mới chờ người dùng xác nhận, không tự cài đè,
 * dữ liệu IndexedDB không bị ảnh hưởng.
 */
export function ReloadPrompt(): React.JSX.Element | null {
  const { t } = useI18n();
  const [needRefresh, setNeedRefresh] = useState(false);
  const updateFnRef = useRef<(() => Promise<void>) | null>(null);

  useEffect(() => {
    const register = registerSW({
      immediate: true,
      onNeedRefresh() {
        setNeedRefresh(true);
      },
    });
    updateFnRef.current = register;
  }, []);

  if (!needRefresh) return null;

  return (
    <div className="toast" role="alert">
      <div className="toast-text">
        <b>🔄 {t('update.available')}</b>
        <small>{t('update.note')}</small>
      </div>
      <button
        type="button"
        onClick={() => {
          void updateFnRef.current?.();
        }}
      >
        {t('update.reload')}
      </button>
      <button type="button" className="toast-close" onClick={() => setNeedRefresh(false)}>
        ✕
      </button>
    </div>
  );
}
