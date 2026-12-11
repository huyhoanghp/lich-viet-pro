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
 *
 * 0.9.9 (LOG #033): ND báo tab Cài đặt chỉ nhận cử chỉ trong khung test —
 * desktop không tái hiện được (Pixel 7 emulation PASS) → thêm LOGGER TOÀN CỤC
 * (capture trên window): ghi MỌI touch của app (kể cả bắt đầu NGOÀI khung)
 * kèm phần tử bị chạm + scrollLeft của pager lúc bắt đầu / lúc nhả / sau snap
 * (+350ms) và đánh dấu ⚠HỦY khi trình duyệt chiếm cử chỉ (touchcancel).
 * Một ảnh chụp của ND sẽ chỉ ra đúng cơ chế chết (B-7: kiểm chứng bằng dữ liệu ND).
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
  const [gLog, setGLog] = useState<string[]>([]);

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

  /** LOGGER TOÀN CỤC — capture trên window, ghi cả touch bắt đầu ngoài khung. */
  useEffect(() => {
    const pagerSl = (): string => {
      const vp = document.querySelector('.viewpager');
      return vp ? String(Math.round(vp.scrollLeft)) : '-';
    };
    const push = (s: string): void => {
      setGLog((l) => [...l.slice(-9), s]);
    };
    let moves = 0;
    const onEv = (e: TouchEvent): void => {
      const tch = e.touches[0] ?? e.changedTouches[0];
      const p = tch ? `${Math.round(tch.clientX)},${Math.round(tch.clientY)}` : '?';
      if (e.type === 'touchstart') {
        moves = 0;
        const el = e.target instanceof Element ? e.target : null;
        const cls = el && typeof el.className === 'string' && el.className
          ? `.${el.className.split(' ')[0]}`
          : '';
        const hit = el ? `${el.tagName.toLowerCase()}${cls}` : '?';
        push(`▶${p}@${hit} pager=${pagerSl()}`);
      } else if (e.type === 'touchmove') {
        moves += 1;
        if (moves === 1 || moves % 5 === 0) push(`•${p}`);
      } else if (e.type === 'touchend') {
        const at = pagerSl();
        window.setTimeout(() => {
          push(`■${p} pager=${at}→${pagerSl()}`);
        }, 350);
      } else if (e.type === 'touchcancel') {
        push(`⚠HỦY${p} (trình duyệt chiếm cử chỉ)`);
      }
    };
    window.addEventListener('touchstart', onEv, { capture: true, passive: true });
    window.addEventListener('touchmove', onEv, { capture: true, passive: true });
    window.addEventListener('touchend', onEv, { capture: true, passive: true });
    window.addEventListener('touchcancel', onEv, { capture: true, passive: true });
    return () => {
      window.removeEventListener('touchstart', onEv, { capture: true });
      window.removeEventListener('touchmove', onEv, { capture: true });
      window.removeEventListener('touchend', onEv, { capture: true });
      window.removeEventListener('touchcancel', onEv, { capture: true });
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
      <div className="touch-diag-global">
        <div className="touch-diag-global-title">{t('settings.touchDiag.global')}</div>
        <div className="touch-diag-log">
          {gLog.length === 0
            ? t('settings.touchDiag.globalEmpty')
            : gLog.map((s, i) => <div key={`${i}-${s.slice(0, 6)}`}>{s}</div>)}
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
