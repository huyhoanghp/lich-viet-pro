import { HashRouter, Route, Routes } from 'react-router-dom';
import { AppShell } from './AppShell';
import { AppErrorBoundary } from '../components/ErrorBoundary';
import { DashboardPage } from '../features/dashboard/DashboardPage';
import { CalendarPage } from '../features/calendar/CalendarPage';
import { PrintPage } from '../features/calendar/PrintPage';
import { FocusPage } from '../features/focus/FocusPage';
import { TasksPage } from '../features/tasks/TasksPage';
import { AgendaPage } from '../features/agenda/AgendaPage';
import { SettingsPage } from '../features/settings/SettingsPage';
import { ToolsPage } from '../features/tools/ToolsPage';
import { SearchPage } from '../features/search/SearchPage';
import { SyncCenterPage } from '../features/sync/SyncCenterPage';
import { NotebookPage } from '../features/notebook/NotebookPage';
import { DocsPage } from '../features/docs/DocsPage';
import { PlannerPage } from '../features/planner/PlannerPage';
import { CapturePage } from '../features/capture/CapturePage';
import { TimelinePage } from '../features/timeline/TimelinePage';

/**
 * Hash Router — phù hợp GitHub Pages project site (ADR-004):
 * không cần server rewrite, reload đúng mọi URL con.
 */
export function AppRouter(): React.JSX.Element {
  return (
    <HashRouter>
      <AppErrorBoundary>
        <Routes>
          {/* /print ngoài AppShell — trang in A4 không bottom nav (9A) */}
          <Route path="/print" element={<PrintPage />} />
          {/* /focus ngoài AppShell — chế độ tập trung fullscreen (10#5) */}
          <Route path="/focus" element={<FocusPage />} />
          {/* /search trong AppShell — tìm kiếm toàn cục (10#6, không tab pager) */}
          <Route element={<AppShell />}>
            <Route path="/search" element={<SearchPage />} />
            <Route path="/" element={<DashboardPage />} />
            <Route path="/calendar" element={<CalendarPage />} />
            <Route path="/tasks" element={<TasksPage />} />
            <Route path="/agenda" element={<AgendaPage />} />
            <Route path="/tools" element={<ToolsPage />} />
            <Route path="/settings" element={<SettingsPage />} />
            {/* Phase C (LOG #056): Trung tâm đồng bộ; Phase D/E (LOG #057/#058): Notebook + Sổ hạn thật */}
            <Route path="/sync" element={<SyncCenterPage />} />
            <Route path="/notebook" element={<NotebookPage />} />
            <Route path="/docs" element={<DocsPage />} />
            {/* Phase F (LOG #059): Smart Planner; Phase G (LOG #060): Smart Capture; Phase H (LOG #062): Timeline */}
            <Route path="/planner" element={<PlannerPage />} />
            <Route path="/capture" element={<CapturePage />} />
            <Route path="/timeline" element={<TimelinePage />} />
            <Route path="*" element={<DashboardPage />} />
          </Route>
        </Routes>
      </AppErrorBoundary>
    </HashRouter>
  );
}
