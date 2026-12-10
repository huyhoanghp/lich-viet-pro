import { useEffect, useRef } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { BottomNav } from '../components/BottomNav';
import { ReloadPrompt } from '../components/ReloadPrompt';
import { ReminderToasts } from '../components/ReminderToasts';
import { startReminderScheduler } from '../features/reminders/reminderEngine';
import { installAutoSync, syncNowSilent } from '../features/sync/syncBridge';
import { DashboardPage } from '../features/dashboard/DashboardPage';
import { CalendarPage } from '../features/calendar/CalendarPage';
import { TasksPage } from '../features/tasks/TasksPage';
import { AgendaPage } from '../features/agenda/AgendaPage';
import { SettingsPage } from '../features/settings/SettingsPage';
import { TAB_ORDER, inPager, snapIndex } from './viewpager';

/**
 * App shell mobile-first: ViewPager native (5 tab cạnh nhau, scroll-snap) +
 * bottom navigation + Reminder Engine + Auto-sync Google.
 *
 * 0.9.8 (LOG #031/#032): BỎ tab-swipe JS (useTabSwipe) — dữ liệu TouchDiagnostic
 * trên máy ND (0.9.7) chứng minh Chrome Android chiếm cử chỉ trên mọi bề mặt
 * cuộn được; JS chỉ nhận sự kiện khi bề mặt không cuộn. Giờ Chrome tự phân
 * tuyến ngang/dọc trong .viewpager: vuốt ngang Ở BẤT KỲ VỊ TRÍ NÀO = kéo
 * pager (native, GPU), cuộn dọc = cuộn nội dung trang. Tab Lịch chặn pager
 * ngang bằng touch-action:pan-y (.vp-page-calendar) để giữ cử đổi kỳ riêng.
 * 5 trang mounted song song → giữ nguyên trạng thái khi chuyển tab.
 */
const PAGER_PAGES: Record<(typeof TAB_ORDER)[number], React.JSX.Element> = {
  '/': <DashboardPage />,
  '/calendar': <CalendarPage />,
  '/tasks': <TasksPage />,
  '/agenda': <AgendaPage />,
  '/settings': <SettingsPage />,
};

const PAGE_CLASS: Record<(typeof TAB_ORDER)[number], string> = {
  '/': 'vp-page-home',
  '/calendar': 'vp-page-calendar',
  '/tasks': 'vp-page-tasks',
  '/agenda': 'vp-page-agenda',
  '/settings': 'vp-page-settings',
};

/** Debounce settle pager → navigate (module-level: app đơn thể). */
let settleTimer: number | null = null;

export function AppShell(): React.JSX.Element {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const pagerRef = useRef<HTMLDivElement | null>(null);
  const pagerActive = inPager(pathname);

  useEffect(() => {
    installAutoSync();
    let stop: (() => void) | null = null;
    void startReminderScheduler().then((fn) => {
      stop = fn;
    });
    return () => stop?.();
  }, []);

  /**
   * FORCE-CHECK cập nhật SW (LOG #029): Chrome chỉ tự kiểm tra sw.js khi
   * NAVIGATION — PWA Android nằm trong RAM không bao giờ check → ND kẹt
   * bundle cũ vô thời hạn (0.9.4–0.9.6 chưa tới máy ND). Chủ động gọi
   * registration.update() mỗi khi mở app / quay lại app / online; skipWaiting
   * + clientsClaim + ReloadPrompt tự reload sẽ áp dụng bản mới trong ~2s.
   */
  useEffect(() => {
    if (!('serviceWorker' in navigator)) return;
    let last = 0;
    const check = (): void => {
      const now = Date.now();
      if (now - last < 10_000) return; // throttle 10s
      last = now;
      navigator.serviceWorker
        .getRegistration()
        .then((r) => r?.update().catch(() => {}))
        .catch(() => {});
    };
    check();
    const onVis = (): void => {
      if (document.visibilityState === 'visible') check();
    };
    document.addEventListener('visibilitychange', onVis);
    window.addEventListener('focus', check);
    window.addEventListener('online', check);
    return () => {
      document.removeEventListener('visibilitychange', onVis);
      window.removeEventListener('focus', check);
      window.removeEventListener('online', check);
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    const run = (): void => {
      void syncNowSilent().catch(() => {
        // offline/token hết hạn: bỏ qua — ND bấm "Đồng bộ ngay" khi cần
      });
    };
    if (!cancelled && navigator.onLine) run();
    const onOnline = (): void => run();
    window.addEventListener('online', onOnline);
    return () => {
      cancelled = true;
      window.removeEventListener('online', onOnline);
    };
  }, []);

  /** Route → vị trí pager (instant; mount/deep-link/nav-click đều khớp ngay). */
  useEffect(() => {
    const el = pagerRef.current;
    if (!el) return;
    const idx = (TAB_ORDER as readonly string[]).indexOf(pathname);
    if (idx < 0) return;
    el.scrollTo({ left: idx * el.clientWidth, behavior: 'auto' });
  }, [pathname]);

  /** Xoay/khác bề rộng: đưa pager về đúng trang hiện tại. */
  useEffect(() => {
    const onResize = (): void => {
      const el = pagerRef.current;
      if (!el) return;
      const idx = (TAB_ORDER as readonly string[]).indexOf(pathname);
      if (idx < 0) return;
      el.scrollTo({ left: idx * el.clientWidth, behavior: 'auto' });
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [pathname]);

  /** Pager ngừng cuộn (snap xong) → đồng bộ route bằng replace (không đè history). */
  const onPagerScroll = (e: React.UIEvent<HTMLDivElement>): void => {
    const el = e.currentTarget;
    if (settleTimer !== null) window.clearTimeout(settleTimer);
    settleTimer = window.setTimeout(() => {
      settleTimer = null;
      const idx = snapIndex(el.scrollLeft, el.clientWidth, TAB_ORDER.length);
      const target: string = TAB_ORDER[idx];
      if (target && target !== pathname) navigate(target, { replace: true });
    }, 140);
  };

  return (
    <>
      <div className="app-shell">
        {pagerActive ? (
          <div className="viewpager" ref={pagerRef} onScroll={onPagerScroll}>
            {TAB_ORDER.map((p) => (
              <div
                key={p}
                className={`vp-page ${PAGE_CLASS[p]}${p === pathname ? ' vp-active' : ''}`}
              >
                <div className="vp-scroll">{PAGER_PAGES[p]}</div>
              </div>
            ))}
          </div>
        ) : (
          <div className="page">
            <Outlet />
          </div>
        )}
        <BottomNav />
      </div>
      <ReminderToasts />
      <ReloadPrompt />
    </>
  );
}
