import { useShallow } from 'zustand/react/shallow';
import { CheckCircle2, Clock, AlertTriangle, Target, Timer, TrendingUp, Plus, ArrowRight, Circle, Zap } from 'lucide-react';
import { useTaskStore, selectTaskCounts, selectOverdueTasks, selectDueTodayTasks, selectDueSoonTasks, selectRecentActivity, selectTotalTrackedMs } from '../../../store';
import { cn } from '../../../utils';
import type { Task } from '../../../types';

// ─── Helpers ──────────────────────────────────────────────────────────────────

function fmtMs(ms: number) {
  const h = Math.floor(ms / 3_600_000);
  const m = Math.floor((ms % 3_600_000) / 60_000);
  if (h > 0) return `${h}h ${m}m`;
  return `${m}m`;
}

function fmtDate(ts: number) {
  const d = new Date(ts);
  return d.toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });
}

function relativeTime(ts: number) {
  const diff = Date.now() - ts;
  const min = Math.floor(diff / 60_000);
  if (min < 1) return 'ahora mismo';
  if (min < 60) return `hace ${min}m`;
  const h = Math.floor(min / 60);
  if (h < 24) return `hace ${h}h`;
  return `hace ${Math.floor(h / 24)}d`;
}

// ─── Stat card ────────────────────────────────────────────────────────────────

function StatCard({
  label, value, sub, icon: Icon, color, onClick,
}: {
  label: string; value: number | string; sub?: string;
  icon: React.ElementType; color: string; onClick?: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        'group flex flex-col gap-3 rounded-2xl border p-5 text-left transition-all hover:shadow-md',
        'bg-white dark:bg-neutral-800/60 border-neutral-200 dark:border-neutral-700',
        onClick && 'cursor-pointer hover:-translate-y-0.5',
      )}
    >
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-neutral-500 dark:text-neutral-400">{label}</span>
        <span className={cn('rounded-xl p-2', color)}>
          <Icon size={16} className="text-white" />
        </span>
      </div>
      <div>
        <span className="text-3xl font-bold text-neutral-900 dark:text-neutral-100">{value}</span>
        {sub && <p className="mt-0.5 text-xs text-neutral-400">{sub}</p>}
      </div>
    </button>
  );
}

// ─── Mini task row ────────────────────────────────────────────────────────────

const STATUS_DOT: Record<string, string> = {
  pending: 'bg-neutral-300 dark:bg-neutral-600',
  'in-progress': 'bg-blue-500',
  review: 'bg-amber-500',
  completed: 'bg-emerald-500',
};
const PRIORITY_COLOR: Record<string, string> = {
  urgent: 'text-red-500', high: 'text-orange-500', normal: 'text-neutral-400', low: 'text-neutral-300', none: 'text-neutral-300',
};

function MiniTask({ task, onClick }: { task: Task; onClick: () => void }) {
  const overdue = task.dueDate && task.dueDate < Date.now() && task.status !== 'completed';
  return (
    <button
      onClick={onClick}
      className="group flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left hover:bg-neutral-50 dark:hover:bg-neutral-800/60 transition-colors"
    >
      <span className={cn('h-2 w-2 rounded-full shrink-0', STATUS_DOT[task.status])} />
      <span className={cn(
        'flex-1 truncate text-sm',
        task.status === 'completed' ? 'line-through text-neutral-400' : 'text-neutral-700 dark:text-neutral-300',
      )}>
        {task.title}
      </span>
      {task.dueDate && (
        <span className={cn('text-xs shrink-0', overdue ? 'text-red-500 font-semibold' : 'text-neutral-400')}>
          {overdue ? '⚠ ' : ''}{fmtDate(task.dueDate)}
        </span>
      )}
      <span className={cn('text-xs font-bold shrink-0 uppercase', PRIORITY_COLOR[task.priority])}>
        {task.priority !== 'none' ? task.priority[0] : ''}
      </span>
    </button>
  );
}

// ─── Progress bar ─────────────────────────────────────────────────────────────

function MiniBar({ value, color }: { value: number; color: string }) {
  return (
    <div className="h-1.5 w-full rounded-full bg-neutral-100 dark:bg-neutral-700 overflow-hidden">
      <div
        className={cn('h-full rounded-full transition-all duration-500', color)}
        style={{ width: `${Math.min(100, value)}%` }}
      />
    </div>
  );
}

// ─── DashboardView ────────────────────────────────────────────────────────────

export function DashboardView() {
  const counts      = useTaskStore(useShallow(selectTaskCounts));
  const overdue     = useTaskStore(useShallow(selectOverdueTasks));
  const dueToday    = useTaskStore(useShallow(selectDueTodayTasks));
  const dueSoon     = useTaskStore(useShallow(selectDueSoonTasks));
  const recent      = useTaskStore(useShallow(selectRecentActivity));
  const trackedMs   = useTaskStore(selectTotalTrackedMs);
  const goals       = useTaskStore((s) => s.goals);
  const setActivePage  = useTaskStore((s) => s.setActivePage);
  const setActiveTask  = useTaskStore((s) => s.setActiveTask);
  const setFilter      = useTaskStore((s) => s.setFilter);

  const completionRate = counts.all > 0
    ? Math.round((counts.completed / counts.all) * 100) : 0;

  const activeGoals = goals.slice(0, 3);

  return (
    <div className="space-y-8">
      {/* Greeting */}
      <div className="flex items-end justify-between">
        <div>
          <h2 className="text-2xl font-bold text-neutral-900 dark:text-neutral-100">
            ¡Bienvenido de nuevo! 👋
          </h2>
          <p className="text-sm text-neutral-500 mt-1">
            {new Date().toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
          </p>
        </div>
        <button
          onClick={() => { setActivePage('tasks'); }}
          className="flex items-center gap-2 rounded-xl bg-violet-600 hover:bg-violet-700 text-white px-4 py-2 text-sm font-semibold transition-colors shadow-sm"
        >
          <Plus size={15} /> Nueva tarea
        </button>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Total tareas" value={counts.all}
          sub={`${counts.pending} pendientes`}
          icon={Circle} color="bg-violet-500"
          onClick={() => { setActivePage('tasks'); setFilter('all'); }}
        />
        <StatCard
          label="En progreso" value={counts['in-progress']}
          sub="activas ahora"
          icon={Zap} color="bg-blue-500"
          onClick={() => { setActivePage('tasks'); setFilter('in-progress'); }}
        />
        <StatCard
          label="Completadas" value={counts.completed}
          sub={`${completionRate}% del total`}
          icon={CheckCircle2} color="bg-emerald-500"
          onClick={() => { setActivePage('tasks'); setFilter('completed'); }}
        />
        <StatCard
          label="Tiempo registrado" value={fmtMs(trackedMs)}
          sub="en todas las tareas"
          icon={Timer} color="bg-fuchsia-500"
          onClick={() => setActivePage('reports')}
        />
      </div>

      {/* Alerts row */}
      {(overdue.length > 0 || dueToday.length > 0) && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {overdue.length > 0 && (
            <div className="flex items-start gap-3 rounded-2xl border border-red-200 dark:border-red-900/40 bg-red-50 dark:bg-red-900/10 p-4">
              <AlertTriangle size={18} className="text-red-500 mt-0.5 shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-red-700 dark:text-red-400">
                  {overdue.length} tarea{overdue.length > 1 ? 's' : ''} vencida{overdue.length > 1 ? 's' : ''}
                </p>
                <p className="text-xs text-red-500 mt-0.5 truncate">
                  {overdue.map(t => t.title).join(', ')}
                </p>
              </div>
              <button onClick={() => { setActivePage('inbox'); }} className="text-xs text-red-500 hover:text-red-700 shrink-0">
                Ver →
              </button>
            </div>
          )}
          {dueToday.length > 0 && (
            <div className="flex items-start gap-3 rounded-2xl border border-amber-200 dark:border-amber-900/40 bg-amber-50 dark:bg-amber-900/10 p-4">
              <Clock size={18} className="text-amber-500 mt-0.5 shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-amber-700 dark:text-amber-400">
                  {dueToday.length} tarea{dueToday.length > 1 ? 's' : ''} vence{dueToday.length > 1 ? 'n' : ''} hoy
                </p>
                <p className="text-xs text-amber-500 mt-0.5 truncate">
                  {dueToday.map(t => t.title).join(', ')}
                </p>
              </div>
              <button onClick={() => { setActivePage('inbox'); }} className="text-xs text-amber-500 hover:text-amber-700 shrink-0">
                Ver →
              </button>
            </div>
          )}
        </div>
      )}

      {/* Main grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* Recent activity */}
        <div className="lg:col-span-2 rounded-2xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800/60 overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-neutral-100 dark:border-neutral-700">
            <h3 className="font-semibold text-neutral-800 dark:text-neutral-200">Actividad reciente</h3>
            <button
              onClick={() => setActivePage('tasks')}
              className="flex items-center gap-1 text-xs text-violet-600 dark:text-violet-400 hover:underline"
            >
              Ver todas <ArrowRight size={12} />
            </button>
          </div>
          <div className="p-2">
            {recent.length === 0 ? (
              <p className="py-8 text-center text-sm text-neutral-400">No hay tareas aún. ¡Crea una!</p>
            ) : (
              recent.map((t) => (
                <MiniTask key={t.id} task={t} onClick={() => setActiveTask(t.id)} />
              ))
            )}
          </div>
        </div>

        {/* Right column */}
        <div className="space-y-4">
          {/* Completion progress */}
          <div className="rounded-2xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800/60 p-5 space-y-4">
            <div className="flex items-center gap-2">
              <TrendingUp size={16} className="text-violet-500" />
              <h3 className="font-semibold text-neutral-800 dark:text-neutral-200">Progreso general</h3>
            </div>
            <div className="space-y-3">
              {[
                { label: 'Completadas', count: counts.completed, total: counts.all, color: 'bg-emerald-500' },
                { label: 'En progreso', count: counts['in-progress'], total: counts.all, color: 'bg-blue-500' },
                { label: 'En revisión', count: counts.review, total: counts.all, color: 'bg-amber-500' },
                { label: 'Pendientes',  count: counts.pending,  total: counts.all, color: 'bg-neutral-300 dark:bg-neutral-600' },
              ].map(({ label, count, total, color }) => (
                <div key={label} className="space-y-1">
                  <div className="flex justify-between text-xs text-neutral-500">
                    <span>{label}</span>
                    <span>{count}</span>
                  </div>
                  <MiniBar value={total > 0 ? (count / total) * 100 : 0} color={color} />
                </div>
              ))}
            </div>
          </div>

          {/* Goals summary */}
          <div className="rounded-2xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800/60 p-5 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Target size={16} className="text-fuchsia-500" />
                <h3 className="font-semibold text-neutral-800 dark:text-neutral-200">Metas activas</h3>
              </div>
              <button
                onClick={() => setActivePage('goals')}
                className="text-xs text-violet-600 dark:text-violet-400 hover:underline"
              >
                Ver todas
              </button>
            </div>
            {activeGoals.length === 0 ? (
              <p className="text-xs text-neutral-400">Sin metas definidas.</p>
            ) : (
              activeGoals.map((g) => {
                const linked = g.linkedTaskIds.length;
                const done = linked === 0 ? g.progress : Math.round(
                  (useTaskStore.getState().tasks.filter(t => g.linkedTaskIds.includes(t.id) && t.status === 'completed').length / linked) * 100
                );
                return (
                  <div key={g.id} className="space-y-1.5">
                    <div className="flex items-center gap-2">
                      <span className="h-2.5 w-2.5 rounded-full shrink-0" style={{ backgroundColor: g.color }} />
                      <span className="flex-1 text-sm truncate text-neutral-700 dark:text-neutral-300">{g.title}</span>
                      <span className="text-xs text-neutral-400">{done}%</span>
                    </div>
                    <MiniBar value={done} color="bg-violet-500" />
                  </div>
                );
              })
            )}
          </div>

          {/* Upcoming */}
          {dueSoon.length > 0 && (
            <div className="rounded-2xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800/60 p-5 space-y-3">
              <div className="flex items-center gap-2">
                <Clock size={16} className="text-blue-500" />
                <h3 className="font-semibold text-neutral-800 dark:text-neutral-200">Próximamente</h3>
              </div>
              {dueSoon.slice(0, 4).map((t) => (
                <div key={t.id} className="flex items-center gap-2 text-sm">
                  <span className="flex-1 truncate text-neutral-600 dark:text-neutral-400">{t.title}</span>
                  <span className="text-xs text-neutral-400 shrink-0">{fmtDate(t.dueDate!)}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
