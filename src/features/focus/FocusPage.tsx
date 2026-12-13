/**
 * FocusPage — chế độ tập trung (Phase 10 #5, LOG #046; mở rộng 10#6-D
 * LOG #054: Pomodoro — vòng phiên 25′/5′ tùy chỉnh, đếm phiên hôm nay,
 * tùy chọn tự tạo sự kiện "Tập trung").
 * Route #/focus (ngoài AppShell — fullscreen, nút ✕ thoát).
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useI18n } from '../../i18n';
import { useEventRange } from '../events/useEvents';
import { useSettings } from '../settings/SettingsContext';
import { db } from '../../db/db';
import {
  initialPomo,
  pomoDisplay,
  pomoReset,
  pomoTick,
  pomoToggle,
  type PomoPhase,
} from './pomodoro';
import { createEvent, notifyEventsChanged } from '../events/eventService';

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

/** số phiên pomodoro hoàn tất hôm nay (db.appMetadata key `pomo:YYYY-MM-DD`). */
async function readPomoToday(): Promise<number> {
  const key = `pomo:${new Date().getFullYear()}-${`${new Date().getMonth() + 1}`.padStart(2, '0')}-${`${new Date().getDate()}`.padStart(2, '0')}`;
  const row = await db.appMetadata.get(key);
  return typeof row?.value === 'number' ? row.value : 0;
}

export function FocusPage(): React.JSX.Element {
  const { t, language } = useI18n();
  const { settings } = useSettings();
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

  // ===== Pomodoro (10#6-D, LOG #054) =====
  const [pomoMode, setPomoMode] = useState(false);
  const [pomo, setPomo] = useState(() => initialPomo(settings.pomodoroWorkMin, settings.pomodoroBreakMin));
  const [pomoToday, setPomoToday] = useState(0);
  const [pomoFlash, setPomoFlash] = useState<PomoPhase | null>(null);
  const sessionStartRef = useRef<number | null>(null);

  useEffect(() => {
    void readPomoToday().then(setPomoToday);
  }, []);

  useEffect(() => {
    if (!pomo.running) return;
    const id = setInterval(() => {
      setPomo((st) => {
        const r = pomoTick(st, settings.pomodoroWorkMin, settings.pomodoroBreakMin);
        if (r.finished === 'work') {
          void (async () => {
            const key = `pomo:${new Date().getFullYear()}-${`${new Date().getMonth() + 1}`.padStart(2, '0')}-${`${new Date().getDate()}`.padStart(2, '0')}`;
            const row = await db.appMetadata.get(key);
            const cur = typeof row?.value === 'number' ? row.value : 0;
            await db.appMetadata.put({ key, value: cur + 1 });
            setPomoToday(cur + 1);
            // tùy chọn: tạo sự kiện "🍅 Tập trung" đúng khung phiên vừa xong
            if (settings.pomodoroAutoEvent && sessionStartRef.current) {
              const started = new Date(sessionStartRef.current);
              const ended = new Date();
              const iso = (d: Date): string =>
                `${d.getFullYear()}-${`${d.getMonth() + 1}`.padStart(2, '0')}-${`${d.getDate()}`.padStart(2, '0')}T${`${d.getHours()}`.padStart(2, '0')}:${`${d.getMinutes()}`.padStart(2, '0')}`;
              void createEvent({
                title: '🍅 Tập trung',
                allDay: false,
                calendarKind: 'solar',
                startDate: iso(started).slice(0, 10),
                startTime: iso(started).slice(11, 16),
                endDate: iso(ended).slice(0, 10),
                endTime: iso(ended).slice(11, 16),
                reminders: [],
                color: '#DC2626',
                categoryId: null,
                location: null,
                notes: null,
              }).then(() => notifyEventsChanged()).catch(() => {});
            }
          })();
          setPomoFlash('work');
          setTimeout(() => setPomoFlash(null), 5000);
        } else if (r.finished === 'break') {
          setPomoFlash('break');
          setTimeout(() => setPomoFlash(null), 5000);
        }
        return r.state;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [pomo.running, settings.pomodoroWorkMin, settings.pomodoroBreakMin, settings.pomodoroAutoEvent]);

  const startPomo = (): void => {
    if (!pomo.running && pomo.remainingSec === pomoDisplayStart()) {
      sessionStartRef.current = now; // mốc bắt đầu phiên (now cập nhật mỗi giây)
    }
    setPomo(pomoToggle);
  };
  const pomoDisplayStart = (): number => (pomo.phase === 'work' ? settings.pomodoroWorkMin * 60 : settings.pomodoroBreakMin * 60);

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

      {/* 10#6-D (LOG #054): Pomodoro */}
      <div className="focus-card pomo" data-testid="pomo-card">
        <div className="pomo-seg" role="tablist">
          <button type="button" role="tab" aria-selected={!pomoMode} className={`seg-item${!pomoMode ? ' active' : ''}`} onClick={() => setPomoMode(false)}>
            {t('focus.countdown')}
          </button>
          <button type="button" role="tab" aria-selected={pomoMode} className={`seg-item${pomoMode ? ' active' : ''}`} data-testid="pomo-mode" onClick={() => setPomoMode(true)}>
            🍅 {t('focus.pomodoro')}
          </button>
        </div>
        {pomoMode && (
          <div className="pomo-body">
            <div className={`pomo-clock ${pomo.phase}${pomo.running ? ' running' : ''}`} data-testid="pomo-clock">
              {pomoDisplay(pomo.remainingSec)}
            </div>
            <div className="pomo-phase">{pomo.phase === 'work' ? t('focus.pomoWork') : t('focus.pomoBreak')}</div>
            {pomoFlash === 'work' && <div className="pomo-flash" data-testid="pomo-flash">{t('focus.pomoDone', { n: settings.pomodoroBreakMin })}</div>}
            {pomoFlash === 'break' && <div className="pomo-flash">{t('focus.pomoBreakDone')}</div>}
            <div className="pomo-controls">
              <button type="button" className="btn primary" data-testid="pomo-toggle" onClick={startPomo}>
                {pomo.running ? t('focus.pomoPause') : t('focus.pomoStart')}
              </button>
              <button
                type="button"
                className="btn secondary"
                data-testid="pomo-reset"
                onClick={() => {
                  sessionStartRef.current = null;
                  setPomo(pomoReset(settings.pomodoroWorkMin, settings.pomodoroBreakMin));
                }}
              >
                {t('focus.pomoReset')}
              </button>
            </div>
            <div className="pomo-today" data-testid="pomo-today">{t('focus.pomoToday', { n: pomoToday })}</div>
          </div>
        )}
      </div>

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
