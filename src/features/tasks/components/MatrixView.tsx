import { useShallow } from 'zustand/react/shallow';
import { Zap, Calendar, Users, Archive, Check, Loader2 } from 'lucide-react';
import { useTaskStore } from '../../../store';
import { DueDateBadge } from './DueDateBadge';
import { cn } from '../../../utils';
import type { Priority, Task } from '../../../types';

// ─── Quadrant definitions ─────────────────────────────────────────────────────

type Quadrant = {
  id: string;
  priorities: Priority[];
  title: string;
  subtitle: string;
  emptyHint: string;
  icon: React.ReactNode;
  styles: {
    wrapper: string;
    header: string;
    badge: string;
    label: string;
    emptyText: string;
  };
};

const QUADRANTS: Quadrant[] = [
  {
    id: 'q1',
    priorities: ['urgent'],
    title: 'Hacer ya',
    subtitle: 'Urgente · Importante',
    emptyHint: 'Sin tareas urgentes. ¡Bien!',
    icon: <Zap size={15} className="text-red-500" />,
    styles: {
      wrapper:   'border-red-200 dark:border-red-800/50 bg-red-50/50 dark:bg-red-950/10',
      header:    'bg-red-100/80 dark:bg-red-900/25',
      badge:     'bg-red-500',
      label:     'text-red-700 dark:text-red-300',
      emptyText: 'text-red-300 dark:text-red-700',
    },
  },
  {
    id: 'q2',
    priorities: ['high'],
    title: 'Planificar',
    subtitle: 'Importante · No urgente',
    emptyHint: 'Planifica tareas de alto impacto aquí',
    icon: <Calendar size={15} className="text-blue-500" />,
    styles: {
      wrapper:   'border-blue-200 dark:border-blue-800/50 bg-blue-50/50 dark:bg-blue-950/10',
      header:    'bg-blue-100/80 dark:bg-blue-900/25',
      badge:     'bg-blue-500',
      label:     'text-blue-700 dark:text-blue-300',
      emptyText: 'text-blue-300 dark:text-blue-700',
    },
  },
  {
    id: 'q3',
    priorities: ['normal'],
    title: 'Delegar',
    subtitle: 'Urgente · No importante',
    emptyHint: 'Tareas de prioridad normal irán aquí',
    icon: <Users size={15} className="text-amber-500" />,
    styles: {
      wrapper:   'border-amber-200 dark:border-amber-800/50 bg-amber-50/50 dark:bg-amber-950/10',
      header:    'bg-amber-100/80 dark:bg-amber-900/25',
      badge:     'bg-amber-500',
      label:     'text-amber-700 dark:text-amber-300',
      emptyText: 'text-amber-300 dark:text-amber-700',
    },
  },
  {
    id: 'q4',
    priorities: ['low', 'none'],
    title: 'Eliminar',
    subtitle: 'No urgente · No importante',
    emptyHint: 'Evalúa si estas tareas son necesarias',
    icon: <Archive size={15} className="text-neutral-400" />,
    styles: {
      wrapper:   'border-neutral-200 dark:border-neutral-700 bg-neutral-50/80 dark:bg-neutral-800/30',
      header:    'bg-neutral-100/80 dark:bg-neutral-800/60',
      badge:     'bg-neutral-400',
      label:     'text-neutral-600 dark:text-neutral-400',
      emptyText: 'text-neutral-300 dark:text-neutral-600',
    },
  },
];

// ─── Main component ───────────────────────────────────────────────────────────

export function MatrixView() {
  const tasks         = useTaskStore(useShallow((s) => s.tasks.filter((t) => t.status !== 'completed')));
  const setActiveTask = useTaskStore((s) => s.setActiveTask);

  return (
    <div>
      {/* Legend */}
      <div className="mb-4 flex items-center gap-2 flex-wrap text-xs text-neutral-500 dark:text-neutral-400">
        <span className="font-medium text-neutral-700 dark:text-neutral-300">Matriz de Eisenhower</span>
        <span className="text-neutral-300 dark:text-neutral-600">·</span>
        <span>Prioriza según urgencia e importancia</span>
      </div>

      {/* 2×2 grid */}
      <div className="grid grid-cols-2 gap-4">
        {QUADRANTS.map((q) => {
          const qTasks = tasks.filter((t) => q.priorities.includes(t.priority));
          return (
            <div
              key={q.id}
              className={cn('rounded-xl border-2 flex flex-col min-h-[220px] overflow-hidden', q.styles.wrapper)}
            >
              {/* Header */}
              <div className={cn('flex items-center gap-2.5 px-3.5 py-3', q.styles.header)}>
                {q.icon}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className={cn('text-sm font-bold leading-none', q.styles.label)}>
                      {q.title}
                    </h3>
                    <span className={cn('text-[10px] font-bold text-white px-1.5 py-0.5 rounded-full leading-none', q.styles.badge)}>
                      {qTasks.length}
                    </span>
                  </div>
                  <p className="text-[10px] text-neutral-400 dark:text-neutral-500 mt-0.5">
                    {q.subtitle}
                  </p>
                </div>
              </div>

              {/* Task list */}
              <div className="flex-1 overflow-y-auto px-2 py-2 space-y-1">
                {qTasks.length === 0 ? (
                  <p className={cn('text-xs text-center py-5', q.styles.emptyText)}>
                    {q.emptyHint}
                  </p>
                ) : (
                  qTasks.map((task) => (
                    <MatrixTaskRow
                      key={task.id}
                      task={task}
                      onClick={() => setActiveTask(task.id)}
                    />
                  ))
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Footer note */}
      <p className="mt-4 text-center text-xs text-neutral-400 dark:text-neutral-600">
        Solo se muestran tareas no completadas · Haz clic en una tarea para ver detalles
      </p>
    </div>
  );
}

// ─── Task row ─────────────────────────────────────────────────────────────────

function MatrixTaskRow({ task, onClick }: { task: Task; onClick: () => void }) {
  const statusIcon =
    task.status === 'completed'    ? <Check size={9} strokeWidth={3} className="text-white" />  :
    task.status === 'in-progress'  ? <Loader2 size={9} className="animate-spin text-white" />  :
    task.status === 'review'       ? <span className="text-[7px] font-bold text-white">R</span> :
    null;

  const dotStyle =
    task.status === 'completed'   ? 'bg-emerald-500 border-emerald-500' :
    task.status === 'in-progress' ? 'bg-blue-500 border-blue-500'       :
    task.status === 'review'      ? 'bg-amber-500 border-amber-500'     :
    'border-neutral-300 dark:border-neutral-600 bg-transparent';

  return (
    <button
      onClick={onClick}
      className={cn(
        'w-full text-left px-2.5 py-2 rounded-lg transition-all duration-100 group',
        'bg-white/60 dark:bg-neutral-900/50 hover:bg-white dark:hover:bg-neutral-900',
        'border border-transparent hover:border-neutral-200 dark:hover:border-neutral-700',
        'hover:shadow-sm',
      )}
    >
      <div className="flex items-start gap-2">
        <div className={cn(
          'shrink-0 mt-0.5 w-3.5 h-3.5 rounded-full border-2 flex items-center justify-center',
          dotStyle,
        )}>
          {statusIcon}
        </div>
        <span className={cn(
          'flex-1 text-xs font-medium leading-snug text-left',
          task.status === 'completed'
            ? 'line-through text-neutral-400'
            : 'text-neutral-800 dark:text-neutral-200 group-hover:text-neutral-900 dark:group-hover:text-neutral-100',
        )}>
          {task.title}
        </span>
      </div>
      {task.dueDate && (
        <div className="mt-1 ml-5.5">
          <DueDateBadge dueDate={task.dueDate} />
        </div>
      )}
    </button>
  );
}
