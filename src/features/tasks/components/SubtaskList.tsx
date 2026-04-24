import { useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
import { Check, ChevronDown, Plus, Trash2 } from 'lucide-react';
import { useTaskStore } from '../../../store';
import { cn } from '../../../utils';
import type { Subtask } from '../../../types';

interface SubtaskListProps {
  taskId: string;
  subtasks: Subtask[];
}

export function SubtaskList({ taskId, subtasks }: SubtaskListProps) {
  const [expanded, setExpanded] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  const addSubtask    = useTaskStore((s) => s.addSubtask);
  const toggleSubtask = useTaskStore((s) => s.toggleSubtask);
  const deleteSubtask = useTaskStore((s) => s.deleteSubtask);

  const done  = subtasks.filter((s) => s.completed).length;
  const total = subtasks.length;

  const handleAdd = () => {
    const t = newTitle.trim();
    if (!t) return;
    addSubtask(taskId, t);
    setNewTitle('');
    inputRef.current?.focus();
  };

  const handleKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') handleAdd();
    if (e.key === 'Escape') { setNewTitle(''); setExpanded(false); }
  };

  const toggle = () =>
    setExpanded((v) => {
      if (!v) setTimeout(() => inputRef.current?.focus(), 80);
      return !v;
    });

  return (
    <div className="mt-2 space-y-1" onClick={(e) => e.stopPropagation()}>
      {/* Trigger */}
      <button
        type="button"
        onClick={toggle}
        className="flex items-center gap-1.5 text-[11px] text-neutral-400 dark:text-neutral-500 hover:text-violet-500 dark:hover:text-violet-400 transition-colors focus:outline-none"
      >
        <ChevronDown size={11} className={cn('shrink-0 transition-transform duration-150', expanded && 'rotate-180')} />
        {total > 0 ? (
          <>
            <span>{done}/{total} subtareas</span>
            <span className="inline-block h-1 w-10 rounded-full bg-neutral-200 dark:bg-neutral-700 overflow-hidden">
              <span
                className="block h-full rounded-full bg-emerald-500 transition-[width] duration-300"
                style={{ width: `${(done / total) * 100}%` }}
              />
            </span>
          </>
        ) : (
          <span>Añadir subtareas</span>
        )}
      </button>

      {/* List */}
      {expanded && (
        <div className="ml-2 border-l-2 border-neutral-100 dark:border-neutral-700 pl-3 space-y-1">
          {subtasks.map((sub) => (
            <div key={sub.id} className="group/sub flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => toggleSubtask(taskId, sub.id)}
                className={cn(
                  'shrink-0 w-3.5 h-3.5 rounded border flex items-center justify-center transition-all',
                  sub.completed
                    ? 'bg-emerald-500 border-emerald-500 text-white'
                    : 'border-neutral-300 dark:border-neutral-600 hover:border-emerald-400',
                )}
              >
                {sub.completed && <Check size={8} strokeWidth={3} />}
              </button>
              <span className={cn(
                'flex-1 truncate text-xs',
                sub.completed
                  ? 'line-through text-neutral-400 dark:text-neutral-600'
                  : 'text-neutral-700 dark:text-neutral-300',
              )}>
                {sub.title}
              </span>
              <button
                type="button"
                onClick={() => deleteSubtask(taskId, sub.id)}
                className="opacity-0 group-hover/sub:opacity-100 text-neutral-300 hover:text-red-400 transition-all focus:outline-none"
              >
                <Trash2 size={10} />
              </button>
            </div>
          ))}

          {/* New subtask */}
          <div className="flex items-center gap-1.5 pt-0.5">
            <Plus size={11} className="shrink-0 text-neutral-400" />
            <input
              ref={inputRef}
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              onKeyDown={handleKey}
              placeholder="Nueva subtarea... (Enter)"
              maxLength={100}
              className="flex-1 text-xs bg-transparent text-neutral-700 dark:text-neutral-300 placeholder:text-neutral-400 focus:outline-none"
            />
          </div>
        </div>
      )}
    </div>
  );
}
