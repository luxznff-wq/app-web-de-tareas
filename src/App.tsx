import { TaskForm }       from './features/tasks/components/TaskForm';
import { FilterBar }      from './features/tasks/components/TaskFilters';
import { TaskList }       from './features/tasks/components/TaskList';
import { KanbanBoard }    from './features/tasks/components/KanbanBoard';
import { CalendarView }   from './features/tasks/components/CalendarView';
import { GanttView }      from './features/tasks/components/GanttView';
import { TaskDetail }     from './features/tasks/components/TaskDetail';
import { GoalsView }      from './features/goals/components/GoalsView';
import { MatrixView }     from './features/tasks/components/MatrixView';
import { DashboardView }  from './features/dashboard/components/DashboardView';
import { ReportsView }    from './features/reports/components/ReportsView';
import { InboxView }      from './features/inbox/components/InboxView';
import { SettingsView }   from './features/settings/components/SettingsView';
import { Sidebar, MembersPanel } from './shared/components/Sidebar';
import { CommandPalette } from './shared/components/CommandPalette';
import { PomodoroTimer }  from './shared/components/PomodoroTimer';
import { useTheme }       from './shared/hooks/useTheme';
import { useKeyboardShortcuts } from './shared/hooks/useKeyboardShortcuts';
import { useShallow }     from 'zustand/react/shallow';
import { useTaskStore, selectTaskCounts } from './store';
import { cn }             from './utils';
import { Search, Menu }   from 'lucide-react';

export default function App() {
  const { isDark, toggleTheme } = useTheme();
  useKeyboardShortcuts();

  const counts         = useTaskStore(useShallow(selectTaskCounts));
  const view           = useTaskStore((s) => s.view);
  const activePage     = useTaskStore((s) => s.activePage);
  const activeListId   = useTaskStore((s) => s.activeListId);
  const search         = useTaskStore((s) => s.search);
  const setSearch      = useTaskStore((s) => s.setSearch);
  const sidebarOpen    = useTaskStore((s) => s.sidebarOpen);
  const setSidebarOpen = useTaskStore((s) => s.setSidebarOpen);
  const activeTaskId   = useTaskStore((s) => s.activeTaskId);
  const lists          = useTaskStore((s) => s.lists);

  const activeListName = lists.find((l) => l.id === activeListId)?.name;

  const PAGE_TITLES: Record<string, string> = {
    dashboard: 'Dashboard',
    tasks:     activeListName ?? 'Todas las tareas',
    goals:     'Metas y Objetivos',
    inbox:     'Bandeja de entrada',
    reports:   'Reportes',
    members:   'Equipo',
    settings:  'Configuración',
  };
  const pageTitle = PAGE_TITLES[activePage] ?? activePage;

  return (
    <div className="flex h-screen bg-neutral-50 dark:bg-neutral-900 transition-colors duration-200 overflow-hidden">
      {/* Sidebar */}
      <div className={cn('transition-all duration-200 shrink-0', sidebarOpen ? 'w-60' : 'w-0 overflow-hidden')}>
        <Sidebar isDark={isDark} onToggleTheme={toggleTheme} />
      </div>

      {/* Main content */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top accent stripe */}
        <div className="h-0.5 w-full bg-gradient-to-r from-violet-500 via-fuchsia-500 to-pink-500 shrink-0" />

        {/* Top bar */}
        <header className="flex items-center gap-3 px-5 py-3 border-b border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 shrink-0">
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="rounded-lg p-1.5 text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
            aria-label="Toggle sidebar"
          >
            <Menu size={18} />
          </button>

          <div>
            <h1 className="text-base font-bold text-neutral-900 dark:text-neutral-100 leading-tight">
              {pageTitle}
            </h1>
            {activePage === 'tasks' && counts.all > 0 && (
              <p className="text-xs text-neutral-400 dark:text-neutral-500">
                {counts.pending} pendiente{counts.pending !== 1 && 's'}
                {' · '}
                {counts.completed} completada{counts.completed !== 1 && 's'}
              </p>
            )}
          </div>

          {activePage === 'tasks' && (
            <div className="relative flex-1 max-w-sm ml-auto">
              <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar tareas…"
                className="w-full rounded-xl border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 pl-8 pr-4 py-1.5 text-sm text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-violet-500/50 focus:border-violet-400 transition-all"
              />
            </div>
          )}
        </header>

        {/* Scrollable content */}
        <main className="flex-1 overflow-y-auto">
          <div className="px-5 py-5 max-w-6xl mx-auto">

            {activePage === 'dashboard' && <DashboardView />}

            {activePage === 'tasks' && (
              <>
                <div className="mb-5">
                  <TaskForm />
                </div>
                {view === 'list' && (
                  <div className="mb-4">
                    <FilterBar />
                  </div>
                )}                {view === 'list'     && <TaskList />}
                {view === 'board'    && <KanbanBoard />}
                {view === 'calendar' && <CalendarView />}
                {view === 'gantt'    && <GanttView />}
                {view === 'matrix'   && <MatrixView />}
              </>
            )}

            {activePage === 'goals'   && <GoalsView />}
            {activePage === 'inbox'   && <InboxView />}
            {activePage === 'reports' && <ReportsView />}
            {activePage === 'settings' && <SettingsView />}
            {activePage === 'members' && (
              <div className="max-w-md">
                <MembersPanel />
              </div>
            )}
          </div>
        </main>

        {/* Footer */}
        <footer className="py-2 text-center text-[11px] text-neutral-400 dark:text-neutral-700 border-t border-neutral-100 dark:border-neutral-800 shrink-0">
          TaskFlow · React + Zustand + Tailwind
        </footer>
      </div>

      {/* Task Detail Drawer */}
      {activeTaskId && <TaskDetail />}

      {/* Command Palette */}
      <CommandPalette />

      {/* Pomodoro Timer */}
      <PomodoroTimer />
    </div>
  );
}
