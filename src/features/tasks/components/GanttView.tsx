import { useTaskStore } from '../../../store';
import { cn } from '../../../utils';
import type { Task } from '../../../types';

// ─── Helpers ─────────────────────────────────────────────────────────────────

const PRIORITY_COLORS: Record<string, string> = {
  urgent: 'bg-red-500',
  high:   'bg-orange-400',
  normal: 'bg-blue-400',
  low:    'bg-neutral-300 dark:bg-neutral-600',
  none:   'bg-neutral-200 dark:bg-neutral-700',
};

const STATUS_BG: Record<string, string> = {
  pending:      'bg-neutral-100 dark:bg-neutral-800 border-neutral-200 dark:border-neutral-700',
  'in-progress': 'bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800/50',
  review:       'bg-amber-50 dark:bg-amber-900/20 border-amber-200 dark:border-amber-800/50',
  completed:    'bg-emerald-50 dark:bg-emerald-900/20 border-emerald-200 dark:border-emerald-800/50',
};

function formatShortDate(ms: number): string {
  return new Date(ms).toLocaleDateString('es', { day: 'numeric', month: 'short' });
}

// ─── GanttBar ─────────────────────────────────────────────────────────────────

function GanttBar({
  task,
  minMs,
  totalMs,
}: {
  task: Task;
  minMs: number;
  totalMs: number;
}) {
  const setActiveTask = useTaskStore((s) => s.setActiveTask);

  const start = task.createdAt;
  const end   = task.dueDate ?? (task.createdAt + 86_400_000 * 3); // default 3-day bar

  const leftPct  = ((start - minMs) / totalMs) * 100;
  const widthPct = Math.max(((end - start) / totalMs) * 100, 1.5); // at least 1.5% wide

  return (
    <div
      className="relative h-full cursor-pointer group/bar"
      onClick={() => setActiveTask(task.id)}
    >
      <div
        className={cn(
          'absolute top-1/2 -translate-y-1/2 h-7 rounded-md border flex items-center px-2 transition-opacity',
          STATUS_BG[task.status],
          'hover:opacity-90',
        )}
        style={{ left: `${leftPct}%`, width: `${widthPct}%`, minWidth: '40px' }}
      >
        <span
          className={cn('w-2 h-2 rounded-full shrink-0 mr-1.5', PRIORITY_COLORS[task.priority])}
        />
        <span className="text-xs truncate text-neutral-700 dark:text-neutral-300">
          {task.title}
        </span>
      </div>
    </div>
  );
}

// ─── GanttView ────────────────────────────────────────────────────────────────

export function GanttView() {
  const tasks        = useTaskStore((s) => s.tasks);
  const activeListId = useTaskStore((s) => s.activeListId);

  const visibleTasks = (activeListId
    ? tasks.filter((t) => t.listId === activeListId)
    : tasks
  ).sort((a, b) => a.createdAt - b.createdAt);

  if (visibleTasks.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-neutral-400">
        <p className="text-sm">No hay tareas para mostrar en el cronograma.</p>
      </div>
    );
  }

  const minMs = Math.min(...visibleTasks.map((t) => t.createdAt));
  const maxMs = Math.max(
    ...visibleTasks.map((t) => t.dueDate ?? t.createdAt + 86_400_000 * 7),
  );
  const totalMs = maxMs - minMs || 1;

  // Build time axis labels (roughly 5-7 tick marks)
  const tickCount = 6;
  const ticks = Array.from({ length: tickCount + 1 }, (_, i) => ({
    ms:    minMs + (totalMs / tickCount) * i,
    pct:   (i / tickCount) * 100,
  }));

  return (
    <div className="space-y-3">
      <div className="text-sm font-medium text-neutral-500 dark:text-neutral-400">
        Cronograma de tareas
      </div>

      {/* Time axis */}
      <div className="relative h-6 border-b border-neutral-200 dark:border-neutral-700">
        {ticks.map((tick) => (
          <div
            key={tick.ms}
            className="absolute top-0 flex flex-col items-center"
            style={{ left: `${tick.pct}%`, transform: 'translateX(-50%)' }}
          >
            <span className="text-[10px] text-neutral-400 whitespace-nowrap">
              {formatShortDate(tick.ms)}
            </span>
          </div>
        ))}
      </div>

      {/* Grid lines + bars */}
      <div className="relative space-y-1">
        {/* Vertical tick lines */}
        <div className="absolute inset-0 pointer-events-none">
          {ticks.map((tick) => (
            <div
              key={tick.ms}
              className="absolute top-0 bottom-0 w-px bg-neutral-100 dark:bg-neutral-800"
              style={{ left: `${tick.pct}%` }}
            />
          ))}
        </div>

        {/* Today line */}
        {(() => {
          const todayPct = ((Date.now() - minMs) / totalMs) * 100;
          if (todayPct < 0 || todayPct > 100) return null;
          return (
            <div
              className="absolute top-0 bottom-0 w-0.5 bg-violet-500 z-10 pointer-events-none"
              style={{ left: `${todayPct}%` }}
            >
              <span className="absolute -top-5 left-1 text-[10px] text-violet-500 font-medium whitespace-nowrap">
                Hoy
              </span>
            </div>
          );
        })()}

        {/* Task rows */}
        {visibleTasks.map((task) => (
          <div
            key={task.id}
            className="flex items-stretch gap-2 h-10"
          >
            {/* Task name column */}
            <div className="w-44 shrink-0 flex items-center">
              <span className="text-xs text-neutral-600 dark:text-neutral-400 truncate" title={task.title}>
                {task.title}
              </span>
            </div>
            {/* Bar area */}
            <div className="flex-1 relative">
              <GanttBar task={task} minMs={minMs} totalMs={totalMs} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
