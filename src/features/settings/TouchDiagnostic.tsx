import { useEffect, useState } from 'react';
import { useI18n } from '../../i18n';
import { detectSwipe, type SwipeAction } from '../calendar/useSwipe';

interface LogEntry {
  type: string;
  x: number;
  y: number;
}

const ACTION_SYMBOL: Record<SwipeAction, string> = { prev: '→', next: '←', up: '↑', down: '↓' };

/**
 * Chẩn đoán cảm ứng (LOG #029 — fix "vuốt chỉ ăn vùng dưới cùng" máy thật):
 * Agent không có thiết bị thật → ND tự đo. Khung ghi mọi sự kiện touch
 * (start/move/end/cancel + tọa độ) + cử chỉ nhận diện được (detectSwipe) +
 * nút force-check cập nhật SW (registration.update()).
 */
export function TouchDiagnostic(): React.JSX.Element {
  const { t } = useI18n();
  const [log, setLog] = useState<LogEntry[]>([]);
  const [gesture, setGesture] = useState<SwipeAction | null>(null);
  const [cancelled, setCancelled] = useState(false);
  const [start, setStart] = useState<{ x: number; y: number } | null>(null);
  const [swReady, setSwReady] = useState<boolean | null>(null);
  const [checking, setChecking] = useState(false);
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    let alive = true;
    void (async (): Promise<void> => {
      if (!('serviceWorker' in navigator)) {
        if (alive) setSwReady(false);
        return;
      }
      try {
        const r = await navigator.serviceWorker.getRegistration();
        if (alive) setSwReady(r != null);
      } catch {
        if (alive) setSwReady(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  const onTrack = (type: string) => (e: React.TouchEvent<HTMLDivElement>): void => {
    const p = e.touches[0] ?? e.changedTouches[0];
    if (!p) return;
    if (type === 'start') {
      setStart({ x: p.clientX, y: p.clientY });
      setGesture(null);
      setCancelled(false);
    }
    if (type === 'end' && start) {
      setGesture(detectSwipe(start.x, start.y, p.clientX, p.clientY));
    }
    if (type === 'cancel') setCancelled(true);
    setLog((l) => [...l.slice(-5), { type, x: Math.round(p.clientX), y: Math.round(p.clientY) }]);
  };

  const checkUpdate = async (): Promise<void> => {
    setChecking(true);
    try {
      if (!('serviceWorker' in navigator)) {
        setSwReady(false);
        return;
      }
      const r = await navigator.serviceWorker.getRegistration();
      if (!r) {
        setSwReady(false);
        return;
      }
      setSwReady(true);
      await r.update();
      setChecked(true);
    } catch {
      setSwReady(false);
    } finally {
      setChecking(false);
    }
  };

  return (
    <div className="card touch-diag">
      {/* KHÔNG dùng .panel-date (của panel Lịch) — 0.9.8 mount 5 trang song
          song, class trùng làm E2E đếm sai (P41-06). */}
      <div className="touch-diag-head">{t('settings.touchDiag.title')}</div>
      <div
        className="touch-diag-area"
        onTouchStart={onTrack('start')}
        onTouchMove={onTrack('move')}
        onTouchEnd={onTrack('end')}
        onTouchCancel={onTrack('cancel')}
      >
        <div className="touch-diag-gesture" aria-live="polite">
          {gesture ? ACTION_SYMBOL[gesture] : cancelled ? '✕' : '⋯'}
        </div>
        <div>{t('settings.touchDiag.hint')}</div>
        <div className="touch-diag-log">
          {log.length === 0
            ? t('settings.touchDiag.empty')
            : log.map((l) => `${l.type}(${l.x},${l.y})`).join(' · ')}
        </div>
      </div>
      <div className="touch-diag-row">
        <button type="button" className="btn secondary" disabled={checking} onClick={() => void checkUpdate()}>
          {checking ? t('settings.touchDiag.checking') : t('settings.touchDiag.check')}
        </button>
        <span className="page-sub touch-diag-msg">
          {swReady === false
            ? t('settings.touchDiag.noSw')
            : checked
              ? t('settings.touchDiag.checked')
              : ''}
        </span>
      </div>
    </div>
  );
}
