import { useEffect } from 'react';
import { Outlet } from 'react-router-dom';
import { BottomNav } from '../components/BottomNav';
import { ReloadPrompt } from '../components/ReloadPrompt';
import { ReminderToasts } from '../components/ReminderToasts';
import { startReminderScheduler } from '../features/reminders/reminderEngine';
import { installAutoSync, syncNowSilent } from '../features/sync/syncBridge';
import { useTabSwipe } from './useTabSwipe';

/**
 * App shell mobile-first: nội dung + bottom navigation + FAB (trong page)
 * + Reminder Engine (tick 30s khi app mở; phục hồi nhắc quá hạn khi mở lại)
 * + Auto-sync Google (silent, chỉ khi đã có token còn hạn — không popup tự nhiên)
 * + Vuốt ngang chuyển tab trên Home/Việc/Agenda/Cài đặt (tab Lịch giữ cử chỉ riêng).
 */
export function AppShell(): React.JSX.Element {
  const tabSwipe = useTabSwipe();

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

  return (
    <>
      <div className="app-shell" {...tabSwipe}>
        <div className="page">
          <Outlet />
        </div>
        <BottomNav />
      </div>
      <ReminderToasts />
      <ReloadPrompt />
    </>
  );
}
