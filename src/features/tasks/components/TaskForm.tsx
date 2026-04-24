import { useState } from 'react';
import type { FormEvent } from 'react';
import { Calendar, Plus } from 'lucide-react';
import { useTaskStore } from '../../../store';
import { Button } from '../../../shared/components';
import { PriorityBadge } from './PriorityBadge';
import { cn } from '../../../utils';
import type { Priority } from '../../../types';

const MAX_LENGTH = 200;

export function TaskForm() {
  const [title, setTitle]           = useState('');
  const [priority, setPriority]     = useState<Priority>('none');
  const [dueDate, setDueDate]       = useState('');
  const [showOptions, setShowOptions] = useState(false);
  const addTask    = useTaskStore((s) => s.addTask);
  const lists      = useTaskStore((s) => s.lists);
  const activeListId = useTaskStore((s) => s.activeListId);
  const [listId, setListId]         = useState<string>('');

  // Sync listId with activeListId when it changes
  const effectiveListId = listId || activeListId || undefined;

  const remaining  = MAX_LENGTH - title.length;
  const isNearLimit = remaining <= 20;
  const isEmpty    = title.trim().length === 0;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) return;
    addTask({
      title: trimmed,
      priority,
      dueDate: dueDate ? new Date(dueDate).getTime() : undefined,
      listId: effectiveListId,
    });
    setTitle('');
    setPriority('none');
    setDueDate('');
    setListId('');
    setShowOptions(false);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-2">
      <div className="flex gap-2">
        <div className="relative flex-1">
          <input
            type="text"
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              if (e.target.value) setShowOptions(true);
            }}
            onFocus={() => setShowOptions(true)}
            placeholder="Nueva tarea..."
            maxLength={MAX_LENGTH}
            className={cn(
              'w-full rounded-xl border bg-white dark:bg-neutral-800/90 px-4 py-2.5 pr-12',
              'text-sm text-neutral-900 dark:text-neutral-100',
              'placeholder:text-neutral-400 dark:placeholder:text-neutral-500',
              'transition-all duration-150 focus:outline-none focus:ring-2 focus:ring-violet-500/50 focus:border-violet-400',
              isEmpty
                ? 'border-neutral-200 dark:border-neutral-700'
                : 'border-neutral-300 dark:border-neutral-600',
            )}
          />
          {title.length > 0 && (
            <span
              className={cn(
                'absolute right-3 top-1/2 -translate-y-1/2 text-xs tabular-nums transition-colors',
                isNearLimit ? 'text-amber-500 dark:text-amber-400' : 'text-neutral-400',
              )}
            >
              {remaining}
            </span>
          )}
        </div>

        <Button type="submit" disabled={isEmpty} className="shrink-0">
          <Plus size={16} />
          <span className="hidden sm:inline">Añadir</span>
        </Button>
      </div>

      {showOptions && (
        <div className="flex items-center gap-4 pl-1 flex-wrap">
          <div className="flex items-center gap-1.5 text-xs text-neutral-500 dark:text-neutral-400">
            <PriorityBadge priority={priority} onChange={setPriority} />
            <span>Prioridad</span>
          </div>
          <div className="flex items-center gap-1.5 text-xs text-neutral-500 dark:text-neutral-400">
            <Calendar size={12} className="shrink-0" />
            <input
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="bg-transparent text-xs text-neutral-700 dark:text-neutral-300 focus:outline-none"
            />
          </div>
          {lists.length > 0 && (
            <div className="flex items-center gap-1.5 text-xs text-neutral-500 dark:text-neutral-400">
              <select
                value={listId || activeListId || ''}
                onChange={(e) => setListId(e.target.value)}
                className="bg-transparent text-xs text-neutral-700 dark:text-neutral-300 focus:outline-none border-none cursor-pointer"
              >
                <option value="">Sin lista</option>
                {lists.map((l) => (
                  <option key={l.id} value={l.id}>{l.name}</option>
                ))}
              </select>
            </div>
          )}
        </div>
      )}

      <p className="pl-1 text-xs text-neutral-400 dark:text-neutral-600 select-none">
        Pulsa{' '}
        <kbd className="rounded border border-neutral-200 dark:border-neutral-700 bg-neutral-100 dark:bg-neutral-800 px-1 py-0.5 font-mono text-[10px]">
          Enter
        </kbd>{' '}
        para guardar
      </p>
    </form>
  );
}
