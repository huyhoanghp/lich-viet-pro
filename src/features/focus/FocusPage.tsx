/**
 * FocusPage — chế độ tập trung (Phase 10 #5, LOG #046).
 * Route #/focus (ngoài AppShell — fullscreen, nút ✕ thoát). Hiển thị sự kiện
 * ĐANG diễn ra (đếm ngược) + sự kiện KẾ TIẾP trong 48h; nút "Giữ màn hình
 * sáng" dùng Screen Wake Lock API (nếu trình duyệt hỗ trợ — Chrome Android ✓,
 * iOS Safari không có → nút ẩn, trung thực).
 */
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useI18n } from '../../i18n';
import { useEventRange } from '../events/useEvents';

interface WakeLockSentinelLike {
  released: boolean;
  release: () => Promise<void>;
}

function fmtCountdown(ms: number, language: 'vi' | 'en'): string {
  if (ms <= 0) return language === 'vi' ? '0 phút' : '0 min';
  const totalMin = Math.floor(ms / 60000);
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  if (h > 0) return language === 'vi' ? `${h} giờ ${m} phút` : `${h} h ${m} min`;
  return language === 'vi' ? `${m} phút` : `${m} min`;
}

export function FocusPage(): React.JSX.Element {
  const { t, language } = useI18n();
  const navigate = useNavigate();
  const today = useMemo(() => new Date(), []);
  const tomorrow = useMemo(() => {
    const d = new Date(today);
    d.setDate(d.getDate() + 1);
    return d;
  }, [today]);
  const loaded = useEventRange(today, tomorrow);
  const events = useMemo(() => loaded ?? [], [loaded]);

  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const wakeLockSupported = typeof navigator !== 'undefined' && 'wakeLock' in navigator;
  const [wakeLock, setWakeLock] = useState<WakeLockSentinelLike | null>(null);

  useEffect(() => {
    return () => {
      void wakeLock?.release().catch(() => {});
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const toggleWakeLock = (): void => {
    void (async () => {
      if (wakeLock) {
        await wakeLock.release().catch(() => {});
        setWakeLock(null);
        return;
      }
      try {
        const nav = navigator as unknown as { wakeLock: { request: (type: string) => Promise<WakeLockSentinelLike> } };
        const sentinel = await nav.wakeLock.request('screen');
        setWakeLock(sentinel);
      } catch {
        setWakeLock(null);
      }
    })();
  };

  const { current, next } = useMemo(() => {
    const nowDate = new Date(now);
    let cur: { ev: (typeof events)[number]; endMs: number } | null = null;
    let nxt: { ev: (typeof events)[number]; startMs: number } | null = null;
    for (const ev of events) {
      if (ev.allDay || ev.start.length <= 10) continue;
      const startMs = new Date(`${ev.start}:00`).getTime();
      const endMs = new Date(`${ev.end}:00`).getTime();
      if (Number.isNaN(startMs) || Number.isNaN(endMs)) continue;
      if (startMs <= nowDate.getTime() && nowDate.getTime() < endMs) {
        if (!cur || endMs < cur.endMs) cur = { ev, endMs };
      } else if (startMs > nowDate.getTime()) {
        if (!nxt || startMs < nxt.startMs) nxt = { ev, startMs };
      }
    }
    return { current: cur, next: nxt };
  }, [events, now]);

  const timeFmt = (iso: string): string => {
    const d = new Date(`${iso}:00`);
    return new Intl.DateTimeFormat(language === 'vi' ? 'vi-VN' : 'en-US', { hour: '2-digit', minute: '2-digit' }).format(d);
  };

  return (
    <div className={`focus-page${current ? ' in-event' : ''}`} data-testid="focus-page">
      <button type="button" className="icon-btn focus-close" aria-label={t('focus.close')} onClick={() => navigate('/')}>
        ✕
      </button>

      {current ? (
        <div className="focus-card current" data-testid="focus-current">
          <div className="focus-label">{t('focus.now')}</div>
          <div className="focus-title">{current.ev.title}</div>
          <div className="focus-sub">{timeFmt(current.ev.start)} – {timeFmt(current.ev.end)}</div>
          <div className="focus-countdown" data-testid="focus-countdown">
            {t('focus.remaining', { time: fmtCountdown(current.endMs - now, language) })}
          </div>
        </div>
      ) : (
        <div className="focus-card idle" data-testid="focus-idle">
          <span className="cs-icon">🎯</span>
          <div className="focus-title">{t('focus.nothingNow')}</div>
        </div>
      )}

      {next ? (
        <div className="focus-card next" data-testid="focus-next">
          <div className="focus-label">{t('focus.next')}</div>
          <div className="focus-title">{next.ev.title}</div>
          <div className="focus-sub">
            {timeFmt(next.ev.start)} · {t('focus.in', { time: fmtCountdown(next.startMs - now, language) })}
          </div>
        </div>
      ) : (
        <div className="focus-card next empty" data-testid="focus-none">
          <div className="focus-sub">{t('focus.noNext')}</div>
        </div>
      )}

      {wakeLockSupported && (
        <button
          type="button"
          className={`btn secondary focus-wakelock${wakeLock ? ' active' : ''}`}
          data-testid="focus-wakelock"
          onClick={toggleWakeLock}
        >
          {wakeLock ? t('focus.wakeOn') : t('focus.wakeOff')}
        </button>
      )}
    </div>
  );
}
