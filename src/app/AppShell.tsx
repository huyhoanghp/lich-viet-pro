import { Outlet } from 'react-router-dom';
import { BottomNav } from '../components/BottomNav';
import { ReloadPrompt } from '../components/ReloadPrompt';

/**
 * App shell mobile-first: nội dung + bottom navigation cố định.
 * FAB tạo sự kiện sẽ thêm ở Phase 3 (khi có Event Editor thật).
 */
export function AppShell(): React.JSX.Element {
  return (
    <>
      <div className="page">
        <Outlet />
      </div>
      <BottomNav />
      <ReloadPrompt />
    </>
  );
}
