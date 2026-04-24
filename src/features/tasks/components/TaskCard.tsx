import { useEffect, useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
import {
  Check,
  GripVertical,
  Loader2,
  Pencil,
  Trash2,
  X,
  Calendar,
  Tag as TagIcon,
  ExternalLink,
  Timer,
} from 'lucide-react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { useTaskStore } from '../../../store';
import { Button } from '../../../shared/components';
import { PriorityBadge } from './PriorityBadge';
import { DueDateBadge } from './DueDateBadge';
import { SubtaskList } from './SubtaskList';
import { cn } from '../../../utils';
import type { Task } from '../../../types';

function relativeTime(ms: number): string {
  const diff = Date.now() - ms;
  const mins = Math.floor(diff / 60_000);
  if (mins < 1) return 'ahora';
  if (mins < 60) return `hace ${mins} min`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `hace ${hours} h`;
  const days = Math.floor(hours / 24);
  return `hace ${days} d`;
}

interface TaskCardProps {
  task: Task;
  overlay?: boolean;
  compact?: boolean;
}

export function TaskCard({ task, overlay = false, compact = false }: TaskCardProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: task.id });

  const toggleTask      = useTaskStore((s) => s.toggleTask);
  const updateTask      = useTaskStore((s) => s.updateTask);
  const deleteTask      = useTaskStore((s) => s.deleteTask);
  const clearDueDate    = useTaskStore((s) => s.clearDueDate);
  const addTagToTask    = useTaskStore((s) => s.addTagToTask);
  const removeTagFromTask = useTaskStore((s) => s.removeTagFromTask);
  const allTags         = useTaskStore((s) => s.tags);
  const allMembers      = useTaskStore((s) => s.members);
  const setActiveTask   = useTaskStore((s) => s.setActiveTask);

  const isSelected          = useTaskStore((s) => s.selectedTaskIds.includes(task.id));
  const hasSelection        = useTaskStore((s) => s.selectedTaskIds.length > 0);
  const toggleTaskSelection = useTaskStore((s) => s.toggleTaskSelection);

  const [isEditing, setIsEditing] = useState(false);
  const [editValue, setEditValue] = useState(task.title);
  const [showDateInput, setShowDateInput] = useState(false);
  const [showTagPicker, setShowTagPicker] = useState(false);
  const inputRef    = useRef<HTMLInputElement>(null);
  const tagPickerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isEditing) inputRef.current?.focus();
  }, [isEditing]);

  useEffect(() => {
    if (!showTagPicker) return;
    const close = (e: MouseEvent) => {
      if (tagPickerRef.current && !tagPickerRef.current.contains(e.target as Node)) {
        setShowTagPicker(false);
      }
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [showTagPicker]);

  const style = overlay
    ? undefined
    : { transform: CSS.Transform.toString(transform), transition };

  const commitEdit = () => {
    const trimmed = editValue.trim();
    if (trimmed && trimmed !== task.title) {
      updateTask(task.id, { title: trimmed });
    } else {
      setEditValue(task.title);
    }
    setIsEditing(false);
  };

  const cancelEdit = () => {
    setEditValue(task.title);
    setIsEditing(false);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') commitEdit();
    if (e.key === 'Escape') cancelEdit();
  };

  const statusIcon =
    task.status === 'completed' ? (
      <Check size={10} strokeWidth={3} />
    ) : task.status === 'in-progress' ? (
      <Loader2 size={10} className="animate-spin" />
    ) : task.status === 'review' ? (
      <span className="text-[8px] font-bold">R</span>
    ) : null;

  const assignees = (task.assignees ?? []).map((id) => allMembers.find((m) => m.id === id)).filter(Boolean);

  const checkboxStyle =
    task.status === 'completed'
      ? 'bg-emerald-500 border-emerald-500 text-white'
      : task.status === 'in-progress'
      ? 'bg-blue-500 border-blue-500 text-white'
      : task.status === 'review'
      ? 'bg-amber-500 border-amber-500 text-white'
      : 'border-neutral-300 dark:border-neutral-600 hover:border-violet-500 dark:hover:border-violet-400 hover:scale-110';

  return (
    <div
      ref={overlay ? undefined : setNodeRef}
      style={style}
      className={cn(
        'group rounded-xl border px-4 py-3.5 transition-all duration-150',
        'bg-white dark:bg-neutral-800/90 backdrop-blur-sm',
        isDragging && !overlay
          ? 'opacity-30 border-dashed border-neutral-300 dark:border-neutral-600'
          : isSelected
          ? 'border-violet-400 dark:border-violet-600 ring-2 ring-violet-500/20 shadow-sm'
          : 'border-neutral-200/80 dark:border-neutral-700/50 hover:border-neutral-300 dark:hover:border-neutral-600 hover:shadow-sm',
        overlay &&
          'shadow-2xl shadow-black/10 dark:shadow-black/40 rotate-[0.6deg] border-violet-300/60 dark:border-violet-600/40 cursor-grabbing',
      )}
    >
      {/* ── Main row ── */}
      <div className="flex items-center gap-3">
        {/* Drag handle / selection checkbox */}
        {!compact && (
          <div className="shrink-0 w-5 flex items-center justify-center">
            {hasSelection ? (
              <button
                onClick={(e) => { e.stopPropagation(); toggleTaskSelection(task.id); }}
                className={cn(
                  'w-4 h-4 rounded border-2 flex items-center justify-center transition-all duration-150 focus:outline-none',
                  isSelected
                    ? 'bg-violet-500 border-violet-500 text-white'
                    : 'border-neutral-300 dark:border-neutral-600 hover:border-violet-400 dark:hover:border-violet-500',
                )}
                aria-label={isSelected ? 'Deseleccionar' : 'Seleccionar'}
              >
                {isSelected && <Check size={9} strokeWidth={3} />}
              </button>
            ) : (
              <button
                {...(overlay ? {} : { ...attributes, ...listeners })}
                tabIndex={overlay ? -1 : 0}
                aria-label="Arrastrar para reordenar"
                className={cn(
                  'shrink-0 transition-colors duration-150 focus:outline-none',
                  overlay
                    ? 'text-neutral-400 dark:text-neutral-500 cursor-grabbing'
                    : 'cursor-grab active:cursor-grabbing text-neutral-300 dark:text-neutral-600 hover:text-violet-400 dark:hover:text-violet-500',
                )}
              >
                <GripVertical size={16} />
              </button>
            )}
          </div>
        )}

        {/* Checkbox */}
        <button
          onClick={() => !overlay && toggleTask(task.id)}
          disabled={overlay}
          aria-label={
            task.status === 'completed'
              ? 'Marcar como pendiente'
              : task.status === 'in-progress'
              ? 'Marcar como completada'
              : 'Iniciar tarea'
          }
          className={cn(
            'shrink-0 w-5 h-5 rounded-full border-2 flex items-center justify-center',
            'transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-500',
            checkboxStyle,
          )}
        >
          {statusIcon}
        </button>

        {/* Title */}
        <div className="flex-1 min-w-0">
          {isEditing && !overlay ? (
            <input
              ref={inputRef}
              value={editValue}
              onChange={(e) => setEditValue(e.target.value)}
              onBlur={commitEdit}
              onKeyDown={handleKeyDown}
              maxLength={200}
              className={cn(
                'w-full bg-transparent text-sm font-medium pb-0.5',
                'text-neutral-900 dark:text-neutral-100',
                'border-b-2 border-violet-500 focus:outline-none',
              )}
            />
          ) : (
            <p
              className={cn(
                'truncate text-sm font-medium leading-snug transition-colors duration-150',
                task.status === 'completed'
                  ? 'line-through text-neutral-400 dark:text-neutral-500'
                  : 'text-neutral-800 dark:text-neutral-200',
              )}
            >
              {task.title}
            </p>
          )}
        </div>

        {/* Priority + Due date + timer badges */}
        <div className="flex items-center gap-1.5 shrink-0">
          {task.activeTimerStart && (
            <span className="flex items-center gap-0.5 text-[10px] text-emerald-600 dark:text-emerald-400">
              <Timer size={10} className="animate-pulse" />
            </span>
          )}
          {/* Assignee avatars */}
          {assignees.length > 0 && (
            <div className="flex -space-x-1.5">
              {assignees.slice(0, 3).map((m) => m && (
                <div
                  key={m.id}
                  className="w-5 h-5 rounded-full border-2 border-white dark:border-neutral-800 flex items-center justify-center text-[8px] font-bold text-white"
                  style={{ backgroundColor: m.color }}
                  title={m.name}
                >
                  {m.initials.slice(0, 1)}
                </div>
              ))}
            </div>
          )}
          <PriorityBadge
            priority={task.priority}
            onChange={overlay ? undefined : (p) => updateTask(task.id, { priority: p })}
          />
          {task.dueDate && (
            <DueDateBadge
              dueDate={task.dueDate}
              onClear={overlay ? undefined : () => clearDueDate(task.id)}
            />
          )}
        </div>

        {/* Action buttons */}
        {!overlay && (
          <div
            className={cn(
              'flex items-center gap-0.5 shrink-0',
              'opacity-0 group-hover:opacity-100 translate-x-1 group-hover:translate-x-0',
              'transition-all duration-150',
            )}
          >
            {isEditing ? (
              <Button variant="ghost" size="sm" onMouseDown={cancelEdit} aria-label="Cancelar edicion">
                <X size={14} />
              </Button>
            ) : (
              <Button variant="ghost" size="sm" onClick={() => setIsEditing(true)} aria-label="Editar tarea">
                <Pencil size={14} />
              </Button>
            )}
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowDateInput((v) => !v)}
              aria-label="Establecer fecha"
            >
              <Calendar size={13} />
            </Button>
            <div className="relative" ref={tagPickerRef}>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowTagPicker((v) => !v)}
                aria-label="Etiquetas"
              >
                <TagIcon size={13} />
              </Button>
              {showTagPicker && (
                <div className="absolute right-0 top-full mt-1 z-50 min-w-[160px] rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 shadow-xl py-1 text-xs">
                  {allTags.map((tag) => {
                    const active = task.tags.includes(tag.id);
                    return (
                      <button
                        key={tag.id}
                        onClick={() =>
                          active
                            ? removeTagFromTask(task.id, tag.id)
                            : addTagToTask(task.id, tag.id)
                        }
                        className={cn(
                          'w-full flex items-center gap-2 px-3 py-1.5 hover:bg-neutral-50 dark:hover:bg-neutral-700/60 transition-colors',
                          active && 'font-semibold',
                        )}
                      >
                        <span
                          className="w-2 h-2 rounded-full shrink-0"
                          style={{ background: tag.color }}
                        />
                        {tag.label}
                        {active && <Check size={10} className="ml-auto text-emerald-500" />}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setActiveTask(task.id)}
              aria-label="Ver detalle"
            >
              <ExternalLink size={13} />
            </Button>
            <Button
              variant="danger"
              size="sm"
              onClick={() => deleteTask(task.id)}
              aria-label="Eliminar tarea"
            >
              <Trash2 size={13} />
            </Button>
          </div>
        )}
      </div>

      {/* ── Inline date input ── */}
      {showDateInput && !overlay && (
        <div className="mt-2 pl-8 flex items-center gap-2">
          <Calendar size={12} className="text-neutral-400 shrink-0" />
          <input
            type="date"
            defaultValue={
              task.dueDate ? new Date(task.dueDate).toISOString().slice(0, 10) : ''
            }
            onChange={(e) => {
              const val = e.target.value;
              updateTask(task.id, {
                dueDate: val ? new Date(val).getTime() : undefined,
              });
              setShowDateInput(false);
            }}
            className="bg-transparent text-xs text-neutral-700 dark:text-neutral-300 focus:outline-none"
          />
        </div>
      )}

      {/* ── Tag chips ── */}
      {task.tags.length > 0 && !compact && !overlay && (
        <div className="mt-2 pl-8 flex flex-wrap gap-1">
          {task.tags.map((tagId) => {
            const tag = allTags.find((t) => t.id === tagId);
            if (!tag) return null;
            return (
              <span
                key={tagId}
                className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium"
                style={{ background: tag.color + '22', color: tag.color }}
              >
                {tag.label}
              </span>
            );
          })}
        </div>
      )}

      {/* ── Subtasks ── */}
      {!compact && !overlay && <SubtaskList taskId={task.id} subtasks={task.subtasks} />}

      {/* ── Timestamp ── */}
      {!compact && !overlay && (
        <time className="mt-1 block pl-8 text-[11px] tabular-nums text-neutral-400 dark:text-neutral-600">
          {relativeTime(task.createdAt)}
        </time>
      )}
    </div>
  );
}
