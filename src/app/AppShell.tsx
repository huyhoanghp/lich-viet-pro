import { useEffect } from 'react';
import { Outlet } from 'react-router-dom';
import { BottomNav } from '../components/BottomNav';
import { ReloadPrompt } from '../components/ReloadPrompt';
import { ReminderToasts } from '../components/ReminderToasts';
import { startReminderScheduler } from '../features/reminders/reminderEngine';

/**
 * App shell mobile-first: nội dung + bottom navigation + FAB (trong page)
 * + Reminder Engine (tick 30s khi app mở; phục hồi nhắc quá hạn khi mở lại).
 */
export function AppShell(): React.JSX.Element {
  useEffect(() => {
    let stop: (() => void) | null = null;
    void startReminderScheduler().then((fn) => {
      stop = fn;
    });
    return () => stop?.();
  }, []);

  return (
    <>
      <div className="page">
        <Outlet />
      </div>
      <BottomNav />
      <ReminderToasts />
      <ReloadPrompt />
    </>
  );
}
