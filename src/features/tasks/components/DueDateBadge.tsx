import { Calendar, X } from 'lucide-react';
import { cn } from '../../../utils';

function formatDate(ms: number): string {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(ms);
  target.setHours(0, 0, 0, 0);
  const diff = Math.round((target.getTime() - today.getTime()) / 86_400_000);
  if (diff === 0) return 'Hoy';
  if (diff === 1) return 'Mañana';
  if (diff === -1) return 'Ayer';
  if (diff < 0) return `Venció hace ${-diff}d`;
  if (diff <= 7) return `En ${diff}d`;
  return target.toLocaleDateString('es', { day: 'numeric', month: 'short' });
}

interface DueDateBadgeProps {
  dueDate: number;
  onClear?: () => void;
}

export function DueDateBadge({ dueDate, onClear }: DueDateBadgeProps) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(dueDate);
  target.setHours(0, 0, 0, 0);
  const isOverdue = target < today;
  const isToday = target.getTime() === today.getTime();

  return (
    <span
      className={cn(
        'group/date inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-medium',
        isOverdue
          ? 'bg-red-50 dark:bg-red-900/20 text-red-500 dark:text-red-400'
          : isToday
          ? 'bg-amber-50 dark:bg-amber-900/20 text-amber-600 dark:text-amber-400'
          : 'bg-neutral-100 dark:bg-neutral-700/50 text-neutral-500 dark:text-neutral-400',
      )}
    >
      <Calendar size={9} />
      {formatDate(dueDate)}
      {onClear && (
        <button
          type="button"
          onClick={onClear}
          className="opacity-0 group-hover/date:opacity-100 -mr-0.5 transition-opacity focus:outline-none"
          aria-label="Quitar fecha"
        >
          <X size={8} />
        </button>
      )}
    </span>
  );
}
