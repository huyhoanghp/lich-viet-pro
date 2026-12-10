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
      <div className="page" {...tabSwipe}>
        <Outlet />
      </div>
      <BottomNav />
      <ReminderToasts />
      <ReloadPrompt />
    </>
  );
}
