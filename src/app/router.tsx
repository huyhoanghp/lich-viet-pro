import { HashRouter, Route, Routes } from 'react-router-dom';
import { AppShell } from './AppShell';
import { AppErrorBoundary } from '../components/ErrorBoundary';
import { DashboardPage } from '../features/dashboard/DashboardPage';
import { CalendarPage } from '../features/calendar/CalendarPage';
import { TasksPage } from '../features/tasks/TasksPage';
import { AgendaPage } from '../features/agenda/AgendaPage';
import { SettingsPage } from '../features/settings/SettingsPage';
import { ToolsPage } from '../features/tools/ToolsPage';

/**
 * Hash Router — phù hợp GitHub Pages project site (ADR-004):
 * không cần server rewrite, reload đúng mọi URL con.
 */
export function AppRouter(): React.JSX.Element {
  return (
    <HashRouter>
      <AppErrorBoundary>
        <Routes>
          <Route element={<AppShell />}>
            <Route path="/" element={<DashboardPage />} />
            <Route path="/calendar" element={<CalendarPage />} />
            <Route path="/tasks" element={<TasksPage />} />
            <Route path="/agenda" element={<AgendaPage />} />
            <Route path="/tools" element={<ToolsPage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="*" element={<DashboardPage />} />
          </Route>
        </Routes>
      </AppErrorBoundary>
    </HashRouter>
  );
}
