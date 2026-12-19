import { useEffect, useRef } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { BottomNav } from '../components/BottomNav';
import { AppErrorBoundary } from '../components/ErrorBoundary';
import { ReloadPrompt } from '../components/ReloadPrompt';
import { ReminderToasts } from '../components/ReminderToasts';
import { startReminderScheduler } from '../features/reminders/reminderEngine';
import { startRtSync } from '../features/realtime/rtSync';
import { dedupeCategories } from '../features/categories/categoryService';
import { installAutoSync, syncOnAppStart } from '../features/sync/syncBridge';
import { dedupeGoogleCopies } from '../features/sync/syncEngine';
import { scheduleHousekeeping } from '../db/housekeeping';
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
/** Khoá trong lúc định vị chương trình chạy (p49-repro2): Chrome KHÔNG hủy
 *  fling của cử chỉ trước khi có scrollTo — fling còn kéo pager về đích cũ
 *  (teleport ngược), settle-navigate trong thời gian đó điều hướng NHẦM tab. */
let scrollLockUntil = 0;
/** Thời điểm scroll event thật gần nhất của pager (đo fling còn bay). */
let lastPagerScrollTs = 0;
/** Thời điểm route đổi gần nhất (phân biệt nav-click vs settle-nav chờ sync). */
let lastRouteChangeTs = 0;

/** WATCHDOG pager (0.9.9, p49-dbg01): Chrome THỈNH THOẢNG thả tay không sinh
 *  fling VÀ không chạy snap (mandatory!) → pager bỏ lửng giữa đường vô thời
 *  hạn. Watchdog 300ms: đứng yên ≥400ms, không phải lúc positioner đang làm
 *  việc (inline snap=none), scrollLeft lệch snap point >2px → snap về điểm
 *  GẦN NHẤT (tôn trọng ý đồ vuốt). Không set scrollLock: teleport này đúng ý
 *  user, settle-nav sau nó phải chạy để sync route. */
let watchdogTimer: number | null = null;
function startPagerWatchdog(getPager: () => HTMLDivElement | null): () => void {
  if (watchdogTimer !== null) window.clearInterval(watchdogTimer);
  watchdogTimer = window.setInterval(() => {
    const el = getPager();
    if (!el) return;
    if (el.style.display === 'none' || el.style.scrollSnapType === 'none') return;
    if (Date.now() - lastPagerScrollTs < 400) return;
    const w = el.clientWidth;
    if (w <= 0) return;
    const sl = el.scrollLeft;
    const snapped = Math.round(sl / w) * w;
    if (Math.abs(sl - snapped) > 2) {
      el.style.scrollSnapType = 'none';
      el.style.display = 'none';
      void el.offsetHeight;
      el.style.display = '';
      el.scrollLeft = snapped;
      window.setTimeout(() => {
        el.style.scrollSnapType = '';
      }, 80);
    }
  }, 300);
  return () => {
    if (watchdogTimer !== null) {
      window.clearInterval(watchdogTimer);
      watchdogTimer = null;
    }
  };
}

export function AppShell(): React.JSX.Element {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const pagerRef = useRef<HTMLDivElement | null>(null);
  const routeRef = useRef(pathname);
  useEffect(() => {
    routeRef.current = pathname;
    lastRouteChangeTs = Date.now();
  }, [pathname]);
  const pagerActive = inPager(pathname);

  useEffect(() => {
    installAutoSync();
    const stopWatchdog = startPagerWatchdog(() => pagerRef.current);
    let stop: (() => void) | null = null;
    void startReminderScheduler().then((fn) => {
      stop = fn;
    });
    void dedupeCategories().catch(() => {}); // 9A: gộp danh mục trùng tên (thiết bị cũ UUID + mới cat-*)
    // LOG #049: dọn bản sao do Google pull tạo — chạy MỖI LẦN mở app (bỏ cờ
    // "chạy 1 lần": cờ bị set ở lần mở đầu DB còn trống → lần sau bị skip).
    // Rẻ: 1 lần quét nhóm; an toàn: chỉ xóa google-copy (dirty=false, synced)
    // trùng hệt title+start+end với 1 bản local.
    void dedupeGoogleCopies().catch(() => {});
    // LOG #067: housekeeping — dọn tombstone/job/notification/conflict/backupHistory tích trữ
    scheduleHousekeeping();
    return () => {
      stopWatchdog();
      stop?.();
    };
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
      void syncOnAppStart().catch(() => {
        // offline/token hết hạn: bỏ qua — ND bấm "Đồng bộ ngay" khi cần
      });
      void startRtSync().catch(() => {
        // sync đa thiết bị Phase 7: lỗi im lặng, retry nội bộ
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

  const positionPager = (el: HTMLDivElement, initialTarget: number): (() => void) => {
    let cancelled = false;
    let waitTimer = 0;
    let timer = 0;
    let tries = 0;
    let restored = true;
    // p49-trap: fling/snap của cử chỉ trước có thể bị teleport "đóng băng"
    // (không scrollend) → TOUCHSTART KẾ TIẾP kế thừa vận tốc fling cũ, kéo
    // pager ngược ~180px rồi snap nhầm trang. Fix: (a) CHỜ yên tĩnh (scroll
    // event ngừng 250ms) rồi mới teleport; (b) user chạm vào → HỦY positioning
    // (nhượng quyền cho cử chỉ thật, snap + settle-nav tự lo); (c) teleport
    // bằng toggle display (phá TOÀN BỘ state scroller, kể cả fling "vô hình")
    // + verify; (d) tại thời điểm nổ, ĐỌC LẠI route hiện tại — positioner
    // treo từ nav-click cũ không được kéo pager ngược route mới của user.
    const targetNow = (): number => {
      const idx = (TAB_ORDER as readonly string[]).indexOf(routeRef.current);
      if (idx < 0) return initialTarget;
      return idx * el.clientWidth;
    };
    const abort = (reschedule: boolean): void => {
      cancelled = !reschedule;
      window.clearTimeout(waitTimer);
      window.clearTimeout(timer);
      if (!restored) {
        restored = true;
        el.style.scrollSnapType = '';
      }
      scrollLockUntil = 0;
      el.removeEventListener('scroll', onQuiet, true);
      if (reschedule) {
        // User chạm vào → dời positioning sang SAU cử chỉ (touchstart giữa
        // verify sẽ hỏng drag), nhưng KHÔNG hủy: nếu cử chỉ thả tay bỏ lửng
        // pager giữa đường (Chrome không fling/snap — p49-dbg01) vẫn cần ai
        // đó snap lại. doPosition tự chờ yên tĩnh nên sẽ nổ sau gesture.
        waitTimer = window.setTimeout(doPosition, 400);
      } else {
        el.removeEventListener('touchstart', onTouchStart, true);
      }
    };
    const onTouchStart = (): void => abort(true);
    const onQuiet = (): void => {
      window.clearTimeout(waitTimer);
      waitTimer = window.setTimeout(doPosition, 120);
    };
    const doPosition = (): void => {
      if (cancelled) return;
      let target = targetNow();
      // Fling/snap đang bay (scroll event < 150ms trước) → CHƯA phải yên tĩnh,
      // hẹn lại (không teleport giữa cử chỉ, kể cả fling không có touch).
      if (Date.now() - lastPagerScrollTs < 150) {
        waitTimer = window.setTimeout(doPosition, 120);
        return;
      }
      el.removeEventListener('scroll', onQuiet, true);
      const routeIdx = (TAB_ORDER as readonly string[]).indexOf(routeRef.current);
      // Pager mới hơn route (user vừa vuốt, settle-nav chưa kịp) → định vị về
      // SNAP-POINT GẦN NHẤT vị trí hiện tại (tôn trọng ý đồ vuốt — release
      // không fling bị Chrome bỏ lửng, p49-dbg01/TS-01c), KHÔNG yank về route
      // cũ. Route mới hơn pager (nav-click/deep-link) → teleport theo route.
      if (routeIdx >= 0 && lastRouteChangeTs < lastPagerScrollTs && snapIndex(el.scrollLeft, el.clientWidth, TAB_ORDER.length) !== routeIdx) {
        target = Math.round(el.scrollLeft / el.clientWidth) * el.clientWidth;
      }
      if (Math.abs(el.scrollLeft - target) <= 1) {
        el.removeEventListener('touchstart', onTouchStart, true);
        return;
      }
      scrollLockUntil = Date.now() + 700;
      restored = false;
      const restore = (): void => {
        if (restored) return;
        restored = true;
        el.style.scrollSnapType = '';
        el.removeEventListener('touchstart', onTouchStart, true);
      };
      el.style.display = 'none';
      void el.offsetHeight;
      el.style.display = '';
      el.style.scrollSnapType = 'none';
      el.scrollLeft = target;
      const verify = (): void => {
        if (Math.abs(el.scrollLeft - target) <= 1) {
          restore();
          return;
        }
        tries += 1;
        if (tries < 6) {
          el.scrollLeft = target;
          timer = window.setTimeout(verify, 150);
        } else {
          restore();
        }
      };
      el.scrollLeft = target;
      timer = window.setTimeout(verify, 80);
    };
    el.addEventListener('touchstart', onTouchStart, { capture: true, passive: true });
    el.addEventListener('scroll', onQuiet, { capture: true, passive: true });
    onQuiet();
    return () => {
      abort(false);
      window.clearTimeout(timer);
      if (!restored) {
        el.style.display = '';
        el.style.scrollSnapType = '';
      }
    };
  };

  /** Route → vị trí pager. */
  useEffect(() => {
    const el = pagerRef.current;
    if (!el) return;
    const idx = (TAB_ORDER as readonly string[]).indexOf(pathname);
    if (idx < 0) return;
    return positionPager(el, idx * el.clientWidth);
  }, [pathname]);

  /** Xoay/khác bề rộng: đưa pager về đúng trang hiện tại. */
  useEffect(() => {
    const onResize = (): void => {
      const el = pagerRef.current;
      if (!el) return;
      const idx = (TAB_ORDER as readonly string[]).indexOf(pathname);
      if (idx < 0) return;
      positionPager(el, idx * el.clientWidth);
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [pathname]);

  /** Pager ngừng cuộn (snap xong) → đồng bộ route bằng replace (không đè history). */
  const onPagerScroll = (e: React.UIEvent<HTMLDivElement>): void => {
    lastPagerScrollTs = Date.now();
    if (Date.now() < scrollLockUntil) {
      if (settleTimer !== null) {
        window.clearTimeout(settleTimer);
        settleTimer = null;
      }
      return;
    }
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
                <div className="vp-scroll">
                  <AppErrorBoundary area="page">{PAGER_PAGES[p]}</AppErrorBoundary>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="page">
            <AppErrorBoundary area="page">
              <Outlet />
            </AppErrorBoundary>
          </div>
        )}
        <BottomNav />
      </div>
      <ReminderToasts />
      <ReloadPrompt />
    </>
  );
}
