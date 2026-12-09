import { useEffect, useRef, useState } from 'react';
import { registerSW } from 'virtual:pwa-register';
import { useI18n } from '../i18n';

/**
 * Thông báo cập nhật PWA (doc §5.4: "Có thông báo khi có bản cập nhật").
 * registerType='prompt' — SW mới chờ người dùng xác nhận, không tự cài đè,
 * dữ liệu IndexedDB không bị ảnh hưởng.
 * Bài học (phản hồi ND): dismiss chỉ ẩn toast trong phiên — lần mở app sau
 * SW mới vẫn waiting nên toast hiện lại. Ghi nhớ thời điểm dismiss, không
 * hỏi lại trong 24h.
 */
const DISMISS_KEY = 'lvp.updateDismissedAt';
const DISMISS_COOLDOWN_MS = 24 * 60 * 60 * 1000;

export function ReloadPrompt(): React.JSX.Element | null {
  const { t } = useI18n();
  const [needRefresh, setNeedRefresh] = useState(false);
  const updateFnRef = useRef<(() => Promise<void>) | null>(null);

  useEffect(() => {
    let dismissedAt = 0;
    try {
      dismissedAt = Number(localStorage.getItem(DISMISS_KEY) ?? '0');
    } catch {
      // localStorage bị chặn — coi như chưa từng dismiss
    }
    if (Date.now() - dismissedAt < DISMISS_COOLDOWN_MS) return;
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
      <button
        type="button"
        className="toast-close"
        onClick={() => {
          try {
            localStorage.setItem(DISMISS_KEY, String(Date.now()));
          } catch {
            // localStorage đầy/bị chặn — vẫn ẩn toast trong phiên này
          }
          setNeedRefresh(false);
        }}
      >
        ✕
      </button>
    </div>
  );
}
