import { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useTaskStore } from '../../../store';
import { cn } from '../../../utils';
import type { Task } from '../../../types';

// ─── Helpers ─────────────────────────────────────────────────────────────────

function getDaysInMonth(year: number, month: number): number {
  return new Date(year, month + 1, 0).getDate();
}

function getFirstDayOfWeek(year: number, month: number): number {
  // 0 = Sunday, shift to Monday-first
  const d = new Date(year, month, 1).getDay();
  return (d + 6) % 7; // Mon=0 … Sun=6
}

const MONTH_NAMES = [
  'Enero','Febrero','Marzo','Abril','Mayo','Junio',
  'Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre',
];
const DAY_NAMES = ['Lun','Mar','Mié','Jue','Vie','Sáb','Dom'];

const STATUS_DOT: Record<string, string> = {
  pending:      'bg-neutral-400',
  'in-progress': 'bg-blue-500',
  review:       'bg-amber-500',
  completed:    'bg-emerald-500',
};

// ─── TaskChip ─────────────────────────────────────────────────────────────────

function TaskChip({ task }: { task: Task }) {
  const setActiveTask = useTaskStore((s) => s.setActiveTask);
  return (
    <button
      onClick={() => setActiveTask(task.id)}
      className={cn(
        'w-full text-left truncate flex items-center gap-1 rounded px-1.5 py-0.5',
        'text-[10px] font-medium transition-colors',
        task.status === 'completed'
          ? 'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-400 line-through opacity-60'
          : 'bg-violet-50 dark:bg-violet-900/20 text-violet-700 dark:text-violet-300 hover:bg-violet-100 dark:hover:bg-violet-900/30',
      )}
    >
      <span className={cn('w-1.5 h-1.5 rounded-full shrink-0', STATUS_DOT[task.status])} />
      <span className="truncate">{task.title}</span>
    </button>
  );
}

// ─── CalendarView ─────────────────────────────────────────────────────────────

export function CalendarView() {
  const tasks = useTaskStore((s) => s.tasks);
  const activeListId = useTaskStore((s) => s.activeListId);

  const now   = new Date();
  const [year, setYear]   = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth());

  const visibleTasks = activeListId
    ? tasks.filter((t) => t.listId === activeListId)
    : tasks;

  const tasksByDay = new Map<number, Task[]>();
  for (const task of visibleTasks) {
    if (!task.dueDate) continue;
    const d = new Date(task.dueDate);
    if (d.getFullYear() === year && d.getMonth() === month) {
      const day = d.getDate();
      if (!tasksByDay.has(day)) tasksByDay.set(day, []);
      tasksByDay.get(day)!.push(task);
    }
  }

  const daysInMonth  = getDaysInMonth(year, month);
  const startOffset  = getFirstDayOfWeek(year, month);
  const today        = now.getDate();
  const isThisMonth  = year === now.getFullYear() && month === now.getMonth();

  const prevMonth = () => {
    if (month === 0) { setMonth(11); setYear((y) => y - 1); }
    else setMonth((m) => m - 1);
  };
  const nextMonth = () => {
    if (month === 11) { setMonth(0); setYear((y) => y + 1); }
    else setMonth((m) => m + 1);
  };

  // Build grid cells: empty slots + day numbers
  const cells: (number | null)[] = [
    ...Array(startOffset).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];
  // Pad to complete the last row
  while (cells.length % 7 !== 0) cells.push(null);

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-neutral-800 dark:text-neutral-100">
          {MONTH_NAMES[month]} {year}
        </h2>
        <div className="flex gap-1">
          <button
            onClick={prevMonth}
            className="rounded-lg p-1.5 text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
          >
            <ChevronLeft size={16} />
          </button>
          <button
            onClick={() => { setYear(now.getFullYear()); setMonth(now.getMonth()); }}
            className="rounded-lg px-2.5 py-1 text-xs font-medium text-violet-600 dark:text-violet-400 hover:bg-violet-50 dark:hover:bg-violet-900/20 transition-colors"
          >
            Hoy
          </button>
          <button
            onClick={nextMonth}
            className="rounded-lg p-1.5 text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
          >
            <ChevronRight size={16} />
          </button>
        </div>
      </div>

      {/* Grid */}
      <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 overflow-hidden">
        {/* Day names */}
        <div className="grid grid-cols-7 border-b border-neutral-200 dark:border-neutral-800">
          {DAY_NAMES.map((d) => (
            <div
              key={d}
              className="py-2 text-center text-[11px] font-semibold uppercase tracking-wider text-neutral-400 dark:text-neutral-500"
            >
              {d}
            </div>
          ))}
        </div>

        {/* Cells */}
        <div className="grid grid-cols-7">
          {cells.map((day, idx) => {
            const isToday  = isThisMonth && day === today;
            const dayTasks = day ? (tasksByDay.get(day) ?? []) : [];

            return (
              <div
                key={idx}
                className={cn(
                  'min-h-[90px] p-1.5 border-r border-b border-neutral-100 dark:border-neutral-800/70',
                  idx % 7 === 6 && 'border-r-0',
                  !day && 'bg-neutral-50/50 dark:bg-neutral-900/30',
                )}
              >
                {day && (
                  <>
                    <div
                      className={cn(
                        'w-6 h-6 flex items-center justify-center rounded-full mb-1',
                        'text-xs font-medium',
                        isToday
                          ? 'bg-violet-600 text-white'
                          : 'text-neutral-600 dark:text-neutral-400',
                      )}
                    >
                      {day}
                    </div>
                    <div className="space-y-0.5">
                      {dayTasks.slice(0, 3).map((t) => (
                        <TaskChip key={t.id} task={t} />
                      ))}
                      {dayTasks.length > 3 && (
                        <p className="text-[10px] text-neutral-400 pl-1">
                          +{dayTasks.length - 3} más
                        </p>
                      )}
                    </div>
                  </>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Legend */}
      <div className="flex items-center gap-4 text-[11px] text-neutral-400">
        {Object.entries(STATUS_DOT).map(([status, dot]) => (
          <span key={status} className="flex items-center gap-1.5">
            <span className={cn('w-2 h-2 rounded-full', dot)} />
            {{ pending: 'Pendiente', 'in-progress': 'En Progreso', review: 'En Revisión', completed: 'Completado' }[status]}
          </span>
        ))}
      </div>
    </div>
  );
}
