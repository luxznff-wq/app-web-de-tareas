import { useEffect, useRef, useState } from 'react';
import { Flag } from 'lucide-react';
import type { Priority } from '../../../types';
import { cn } from '../../../utils';

export const PRIORITY_CONFIG: Record<Priority, { label: string; color: string; hover: string }> = {
  urgent: { label: 'Urgente', color: 'text-red-500',                              hover: 'hover:bg-red-50 dark:hover:bg-red-900/20' },
  high:   { label: 'Alta',    color: 'text-orange-500',                            hover: 'hover:bg-orange-50 dark:hover:bg-orange-900/20' },
  normal: { label: 'Normal',  color: 'text-blue-500',                              hover: 'hover:bg-blue-50 dark:hover:bg-blue-900/20' },
  low:    { label: 'Baja',    color: 'text-neutral-400 dark:text-neutral-500',     hover: 'hover:bg-neutral-100 dark:hover:bg-neutral-700' },
  none:   { label: 'Sin prior.', color: 'text-neutral-300 dark:text-neutral-700', hover: 'hover:bg-neutral-100 dark:hover:bg-neutral-700' },
};

const ORDER: Priority[] = ['urgent', 'high', 'normal', 'low', 'none'];

interface PriorityBadgeProps {
  priority: Priority;
  onChange?: (p: Priority) => void;
}

export function PriorityBadge({ priority, onChange }: PriorityBadgeProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const cfg = PRIORITY_CONFIG[priority];

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [open]);

  if (!onChange) {
    return (
      <span className={cn('shrink-0', cfg.color)} title={cfg.label}>
        <Flag size={12} strokeWidth={2} />
      </span>
    );
  }

  return (
    <div ref={ref} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={cn('rounded p-0.5 transition-colors focus:outline-none', cfg.color, cfg.hover)}
        aria-label={`Prioridad: ${cfg.label}`}
      >
        <Flag size={12} strokeWidth={2} />
      </button>

      {open && (
        <div className="absolute left-0 top-full mt-1 z-50 min-w-[140px] rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 shadow-xl py-1 text-xs">
          {ORDER.map((p) => {
            const c = PRIORITY_CONFIG[p];
            return (
              <button
                key={p}
                type="button"
                onClick={() => { onChange(p); setOpen(false); }}
                className={cn(
                  'flex w-full items-center gap-2 px-3 py-1.5 transition-colors',
                  c.hover,
                  priority === p && 'font-semibold',
                )}
              >
                <Flag size={11} className={c.color} strokeWidth={2} />
                <span className={c.color}>{c.label}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
