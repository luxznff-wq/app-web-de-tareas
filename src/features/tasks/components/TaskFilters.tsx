import { useShallow } from 'zustand/react/shallow';
import { ArrowUpDown } from 'lucide-react';
import { useTaskStore, selectTaskCounts } from '../../../store';
import { cn } from '../../../utils';
import type { FilterType, SortType } from '../../../types';

const FILTERS: { label: string; value: FilterType; dot?: string }[] = [
  { label: 'Todas',       value: 'all' },
  { label: 'Pendientes',  value: 'pending',     dot: 'bg-neutral-400' },
  { label: 'En Progreso', value: 'in-progress', dot: 'bg-blue-500' },
  { label: 'En Revisión', value: 'review',      dot: 'bg-amber-500' },
  { label: 'Completadas', value: 'completed',   dot: 'bg-emerald-500' },
];

const SORTS: { label: string; value: SortType }[] = [
  { label: 'Orden manual',  value: 'order' },
  { label: 'Prioridad',     value: 'priority' },
  { label: 'Fecha límite',  value: 'dueDate' },
  { label: 'Nombre (A-Z)',  value: 'title' },
  { label: 'Más recientes', value: 'createdAt' },
  { label: 'Estado',        value: 'status' },
];

export function TaskFilters() {
  const filter    = useTaskStore((s) => s.filter);
  const setFilter = useTaskStore((s) => s.setFilter);
  const sort      = useTaskStore((s) => s.sort);
  const setSort   = useTaskStore((s) => s.setSort);
  const counts    = useTaskStore(useShallow(selectTaskCounts));

  return (
    <div className="flex items-center gap-3 flex-wrap">
      {/* Filter tabs */}
      <div
        role="tablist"
        aria-label="Filtrar tareas"
        className="flex gap-1 rounded-xl bg-neutral-100/80 dark:bg-neutral-800/50 p-1 border border-neutral-200/50 dark:border-neutral-700/30 flex-1 min-w-0"
      >
        {FILTERS.map(({ label, value, dot }) => {
          const isActive = filter === value;
          const count    = counts[value];
          return (
            <button
              key={value}
              role="tab"
              aria-selected={isActive}
              onClick={() => setFilter(value)}
              className={cn(
                'relative flex-1 flex items-center justify-center gap-1.5 rounded-lg px-2 py-1.5',
                'text-xs font-medium transition-all duration-150 focus:outline-none',
                'focus-visible:ring-2 focus-visible:ring-violet-500',
                isActive
                  ? 'bg-white dark:bg-neutral-700 text-neutral-900 dark:text-neutral-100 shadow-sm'
                  : 'text-neutral-500 dark:text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 hover:bg-white/50 dark:hover:bg-neutral-700/40',
              )}
            >
              {dot && count > 0 && (
                <span className={cn('w-1.5 h-1.5 rounded-full shrink-0', dot)} />
              )}
              {label}
              <span className={cn('tabular-nums', isActive ? 'text-violet-600 dark:text-violet-400' : 'text-neutral-400 dark:text-neutral-600')}>
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Sort dropdown */}
      <div className="flex items-center gap-1.5 shrink-0">
        <ArrowUpDown size={13} className="text-neutral-400" />
        <select
          value={sort}
          onChange={(e) => setSort(e.target.value as SortType)}
          className="rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 px-2 py-1.5 text-xs text-neutral-700 dark:text-neutral-300 focus:outline-none focus:ring-2 focus:ring-violet-500/50 cursor-pointer"
        >
          {SORTS.map(({ label, value }) => (
            <option key={value} value={value}>{label}</option>
          ))}
        </select>
      </div>
    </div>
  );
}

export { TaskFilters as FilterBar };
