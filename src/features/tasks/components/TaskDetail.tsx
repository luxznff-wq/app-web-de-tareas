import { useEffect, useRef, useState } from 'react';
import {
  X, Flag, Calendar, Tag as TagIcon, Users, Timer,
  Play, Square, Trash2, MessageSquare, Send, Clock,
  ChevronDown,
} from 'lucide-react';
import { useTaskStore } from '../../../store';
import { PriorityBadge, PRIORITY_CONFIG } from './PriorityBadge';
import { DueDateBadge } from './DueDateBadge';
import { SubtaskList } from './SubtaskList';
import { cn } from '../../../utils';
import type { Task, TaskStatus, Member } from '../../../types';

// ─── Helpers ─────────────────────────────────────────────────────────────────

function formatDuration(ms: number): string {
  const totalMin = Math.floor(ms / 60_000);
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  if (h > 0) return `${h}h ${m}m`;
  return `${m}m`;
}

function getTotalTracked(task: Task): number {
  const fromEntries = (task.timeEntries ?? []).reduce((acc, e) => {
    return acc + ((e.endTime ?? Date.now()) - e.startTime);
  }, 0);
  const fromTimer = task.activeTimerStart ? Date.now() - task.activeTimerStart : 0;
  return fromEntries + fromTimer;
}

const STATUS_OPTIONS: { value: TaskStatus; label: string; color: string }[] = [
  { value: 'pending',     label: 'Pendiente',   color: 'text-neutral-500' },
  { value: 'in-progress', label: 'En Progreso', color: 'text-blue-500' },
  { value: 'review',      label: 'En Revisión', color: 'text-amber-500' },
  { value: 'completed',   label: 'Completado',  color: 'text-emerald-500' },
];

function MemberAvatar({ member, size = 'sm' }: { member: Member; size?: 'sm' | 'md' }) {
  const s = size === 'sm' ? 'w-6 h-6 text-[9px]' : 'w-8 h-8 text-xs';
  return (
    <div
      className={cn('rounded-full flex items-center justify-center font-bold text-white shrink-0', s)}
      style={{ backgroundColor: member.color }}
      title={member.name}
    >
      {member.initials}
    </div>
  );
}

// ─── Live timer display ───────────────────────────────────────────────────────

function LiveTimer({ task }: { task: Task }) {
  const [, setTick] = useState(0);
  useEffect(() => {
    if (!task.activeTimerStart) return;
    const id = setInterval(() => setTick((t) => t + 1), 1000);
    return () => clearInterval(id);
  }, [task.activeTimerStart]);
  return <span>{formatDuration(getTotalTracked(task))}</span>;
}

// ─── TaskDetail ───────────────────────────────────────────────────────────────

export function TaskDetail() {
  const activeTaskId  = useTaskStore((s) => s.activeTaskId);
  const setActiveTask = useTaskStore((s) => s.setActiveTask);
  const tasks         = useTaskStore((s) => s.tasks);
  const members       = useTaskStore((s) => s.members);
  const tags          = useTaskStore((s) => s.tags);
  const lists         = useTaskStore((s) => s.lists);

  const updateTask        = useTaskStore((s) => s.updateTask);
  const deleteTask        = useTaskStore((s) => s.deleteTask);
  const clearDueDate      = useTaskStore((s) => s.clearDueDate);
  const addTagToTask      = useTaskStore((s) => s.addTagToTask);
  const removeTagFromTask = useTaskStore((s) => s.removeTagFromTask);
  const addComment        = useTaskStore((s) => s.addComment);
  const deleteComment     = useTaskStore((s) => s.deleteComment);
  const startTimer        = useTaskStore((s) => s.startTimer);
  const stopTimer         = useTaskStore((s) => s.stopTimer);

  const task = tasks.find((t) => t.id === activeTaskId) ?? null;

  const [editTitle, setEditTitle]       = useState('');
  const [editDesc, setEditDesc]         = useState('');
  const [commentText, setCommentText]   = useState('');
  const [showTagPicker, setShowTagPicker] = useState(false);
  const [showAssigneePicker, setShowAssigneePicker] = useState(false);
  const [showStatusDrop, setShowStatusDrop] = useState(false);
  const tagPickerRef       = useRef<HTMLDivElement>(null);
  const assigneePickerRef  = useRef<HTMLDivElement>(null);
  const statusDropRef      = useRef<HTMLDivElement>(null);
  const titleRef           = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (task) {
      setEditTitle(task.title);
      setEditDesc(task.description ?? '');
    }
  }, [task?.id]);

  // Close pickers on outside click
  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (tagPickerRef.current && !tagPickerRef.current.contains(e.target as Node))
        setShowTagPicker(false);
      if (assigneePickerRef.current && !assigneePickerRef.current.contains(e.target as Node))
        setShowAssigneePicker(false);
      if (statusDropRef.current && !statusDropRef.current.contains(e.target as Node))
        setShowStatusDrop(false);
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  // Keyboard shortcut to close
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActiveTask(null);
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [setActiveTask]);

  if (!task) return null;

  const taskAssignees  = members.filter((m) => (task.assignees ?? []).includes(m.id));
  const taskTags       = tags.filter((t) => task.tags.includes(t.id));
  const currentStatus  = STATUS_OPTIONS.find((s) => s.value === task.status)!;
  const taskList       = lists.find((l) => l.id === task.listId);

  const commitTitle = () => {
    const v = editTitle.trim();
    if (v && v !== task.title) updateTask(task.id, { title: v });
    else setEditTitle(task.title);
  };

  const commitDesc = () => {
    if (editDesc !== (task.description ?? ''))
      updateTask(task.id, { description: editDesc });
  };

  const sendComment = () => {
    const text = commentText.trim();
    if (!text) return;
    addComment(task.id, 'member-me', text);
    setCommentText('');
  };

  const toggleAssignee = (memberId: string) => {
    const current = task.assignees ?? [];
    if (current.includes(memberId)) {
      updateTask(task.id, { assignees: current.filter((a) => a !== memberId) });
    } else {
      updateTask(task.id, { assignees: [...current, memberId] });
    }
  };

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 z-40 bg-black/30 backdrop-blur-[2px]"
        onClick={() => setActiveTask(null)}
      />

      {/* Drawer */}
      <div
        className={cn(
          'fixed right-0 top-0 bottom-0 z-50 w-full max-w-[520px]',
          'bg-white dark:bg-neutral-900 shadow-2xl',
          'flex flex-col overflow-hidden',
          'animate-slide-in-right',
        )}
      >
        {/* ── Header ── */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-neutral-200 dark:border-neutral-800 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            {taskList && (
              <span className="text-xs text-neutral-400 dark:text-neutral-500 truncate">
                {taskList.name}
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => { deleteTask(task.id); setActiveTask(null); }}
              className="rounded-lg p-1.5 text-neutral-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
              aria-label="Eliminar tarea"
            >
              <Trash2 size={15} />
            </button>
            <button
              onClick={() => setActiveTask(null)}
              className="rounded-lg p-1.5 text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
              aria-label="Cerrar"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        {/* ── Scrollable body ── */}
        <div className="flex-1 overflow-y-auto">
          <div className="p-5 space-y-5">

            {/* Title */}
            <textarea
              ref={titleRef}
              value={editTitle}
              onChange={(e) => setEditTitle(e.target.value)}
              onBlur={commitTitle}
              onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); commitTitle(); titleRef.current?.blur(); } }}
              rows={2}
              className="w-full resize-none text-xl font-semibold text-neutral-900 dark:text-neutral-100 bg-transparent border-none outline-none focus:ring-0 leading-snug placeholder:text-neutral-300"
              placeholder="Título de la tarea…"
            />

            {/* Status + Priority row */}
            <div className="flex items-center gap-3 flex-wrap">
              {/* Status */}
              <div ref={statusDropRef} className="relative">
                <button
                  onClick={() => setShowStatusDrop((v) => !v)}
                  className={cn(
                    'flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium border transition-colors',
                    'border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800',
                    currentStatus.color,
                  )}
                >
                  <span className="w-2 h-2 rounded-full bg-current" />
                  {currentStatus.label}
                  <ChevronDown size={11} />
                </button>
                {showStatusDrop && (
                  <div className="absolute top-full left-0 mt-1 z-50 min-w-[160px] rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 shadow-xl py-1">
                    {STATUS_OPTIONS.map((opt) => (
                      <button
                        key={opt.value}
                        onClick={() => { updateTask(task.id, { status: opt.value as TaskStatus }); setShowStatusDrop(false); }}
                        className={cn('flex w-full items-center gap-2 px-3 py-1.5 text-xs hover:bg-neutral-50 dark:hover:bg-neutral-700 transition-colors', opt.color)}
                      >
                        <span className="w-2 h-2 rounded-full bg-current" />
                        {opt.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Priority */}
              <div className="flex items-center gap-1.5 text-xs text-neutral-500">
                <PriorityBadge
                  priority={task.priority}
                  onChange={(p) => updateTask(task.id, { priority: p })}
                />
                <span>{PRIORITY_CONFIG[task.priority].label}</span>
              </div>

              {/* Due date */}
              {task.dueDate ? (
                <DueDateBadge dueDate={task.dueDate} onClear={() => clearDueDate(task.id)} />
              ) : (
                <label className="flex items-center gap-1.5 text-xs text-neutral-400 hover:text-violet-500 cursor-pointer transition-colors">
                  <Calendar size={12} />
                  <input
                    type="date"
                    className="opacity-0 absolute w-0 h-0"
                    onChange={(e) => {
                      if (e.target.value)
                        updateTask(task.id, { dueDate: new Date(e.target.value).getTime() });
                    }}
                  />
                  Fecha límite
                </label>
              )}
            </div>

            {/* Description */}
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400 dark:text-neutral-500 mb-1.5">
                Descripción
              </p>
              <textarea
                value={editDesc}
                onChange={(e) => setEditDesc(e.target.value)}
                onBlur={commitDesc}
                rows={3}
                placeholder="Añade una descripción…"
                className="w-full resize-none text-sm text-neutral-700 dark:text-neutral-300 bg-neutral-50 dark:bg-neutral-800/60 rounded-lg border border-neutral-200 dark:border-neutral-700 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-violet-500/40 placeholder:text-neutral-300 dark:placeholder:text-neutral-600"
              />
            </div>

            {/* Assignees */}
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400 dark:text-neutral-500 mb-2">
                Asignados
              </p>
              <div className="flex items-center gap-2 flex-wrap">
                {taskAssignees.map((m) => (
                  <div key={m.id} className="flex items-center gap-1.5 rounded-full pr-2 bg-neutral-100 dark:bg-neutral-800">
                    <MemberAvatar member={m} />
                    <span className="text-xs text-neutral-700 dark:text-neutral-300">{m.name}</span>
                    <button
                      onClick={() => toggleAssignee(m.id)}
                      className="text-neutral-400 hover:text-red-500 transition-colors"
                    >
                      <X size={11} />
                    </button>
                  </div>
                ))}
                <div ref={assigneePickerRef} className="relative">
                  <button
                    onClick={() => setShowAssigneePicker((v) => !v)}
                    className="flex items-center gap-1 rounded-full border border-dashed border-neutral-300 dark:border-neutral-600 px-2 py-1 text-xs text-neutral-500 hover:border-violet-400 hover:text-violet-500 transition-colors"
                  >
                    <Users size={11} />
                    Asignar
                  </button>
                  {showAssigneePicker && (
                    <div className="absolute top-full left-0 mt-1 z-50 min-w-[180px] rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 shadow-xl py-1">
                      {members.map((m) => {
                        const isAssigned = (task.assignees ?? []).includes(m.id);
                        return (
                          <button
                            key={m.id}
                            onClick={() => toggleAssignee(m.id)}
                            className="flex w-full items-center gap-2.5 px-3 py-1.5 text-xs hover:bg-neutral-50 dark:hover:bg-neutral-700 transition-colors"
                          >
                            <MemberAvatar member={m} />
                            <span className="flex-1 text-left text-neutral-700 dark:text-neutral-300">{m.name}</span>
                            {isAssigned && <span className="text-violet-500 font-bold">✓</span>}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Tags */}
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400 dark:text-neutral-500 mb-2">
                Etiquetas
              </p>
              <div className="flex items-center gap-2 flex-wrap">
                {taskTags.map((tag) => (
                  <span
                    key={tag.id}
                    className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium"
                    style={{ backgroundColor: tag.color + '22', color: tag.color }}
                  >
                    {tag.label}
                    <button
                      onClick={() => removeTagFromTask(task.id, tag.id)}
                      className="hover:opacity-70 transition-opacity"
                    >
                      <X size={9} />
                    </button>
                  </span>
                ))}
                <div ref={tagPickerRef} className="relative">
                  <button
                    onClick={() => setShowTagPicker((v) => !v)}
                    className="flex items-center gap-1 rounded-full border border-dashed border-neutral-300 dark:border-neutral-600 px-2 py-0.5 text-xs text-neutral-500 hover:border-violet-400 hover:text-violet-500 transition-colors"
                  >
                    <TagIcon size={10} />
                    Añadir
                  </button>
                  {showTagPicker && (
                    <div className="absolute top-full left-0 mt-1 z-50 min-w-[160px] rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 shadow-xl py-1">
                      {tags.map((tag) => {
                        const has = task.tags.includes(tag.id);
                        return (
                          <button
                            key={tag.id}
                            onClick={() => has ? removeTagFromTask(task.id, tag.id) : addTagToTask(task.id, tag.id)}
                            className="flex w-full items-center gap-2 px-3 py-1.5 text-xs hover:bg-neutral-50 dark:hover:bg-neutral-700 transition-colors"
                          >
                            <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: tag.color }} />
                            <span className="flex-1 text-left text-neutral-700 dark:text-neutral-300">{tag.label}</span>
                            {has && <span className="text-violet-500 font-bold">✓</span>}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Subtasks */}
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400 dark:text-neutral-500 mb-2">
                Subtareas
              </p>
              <SubtaskList taskId={task.id} subtasks={task.subtasks} />
            </div>

            {/* Time tracking */}
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400 dark:text-neutral-500 mb-2">
                Tiempo
              </p>
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-1.5 text-sm font-mono text-neutral-700 dark:text-neutral-300">
                  <Clock size={14} className="text-violet-500" />
                  <LiveTimer task={task} />
                </div>
                {task.activeTimerStart ? (
                  <button
                    onClick={() => stopTimer(task.id)}
                    className="flex items-center gap-1.5 rounded-lg bg-red-50 dark:bg-red-900/20 text-red-500 px-3 py-1.5 text-xs font-medium hover:bg-red-100 dark:hover:bg-red-900/30 transition-colors"
                  >
                    <Square size={11} />
                    Detener
                  </button>
                ) : (
                  <button
                    onClick={() => startTimer(task.id)}
                    className="flex items-center gap-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400 px-3 py-1.5 text-xs font-medium hover:bg-emerald-100 dark:hover:bg-emerald-900/30 transition-colors"
                  >
                    <Play size={11} />
                    Iniciar
                  </button>
                )}
              </div>
              {(task.timeEntries ?? []).length > 0 && (
                <div className="mt-2 space-y-1">
                  {(task.timeEntries ?? []).map((e) => (
                    <div key={e.id} className="flex items-center gap-2 text-[11px] text-neutral-400 dark:text-neutral-600">
                      <Timer size={10} />
                      <span>{new Date(e.startTime).toLocaleDateString('es', { day: 'numeric', month: 'short' })}</span>
                      <span>—</span>
                      <span>{formatDuration((e.endTime ?? Date.now()) - e.startTime)}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Comments */}
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400 dark:text-neutral-500 mb-2 flex items-center gap-1.5">
                <MessageSquare size={11} />
                Comentarios ({(task.comments ?? []).length})
              </p>
              <div className="space-y-3">
                {(task.comments ?? []).map((c) => {
                  const author = members.find((m) => m.id === c.authorId);
                  return (
                    <div key={c.id} className="flex gap-2.5">
                      {author && <MemberAvatar member={author} />}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-0.5">
                          <span className="text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                            {author?.name ?? 'Desconocido'}
                          </span>
                          <span className="text-[10px] text-neutral-400">
                            {new Date(c.createdAt).toLocaleDateString('es', {
                              day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit',
                            })}
                          </span>
                          <button
                            onClick={() => deleteComment(task.id, c.id)}
                            className="ml-auto text-neutral-300 hover:text-red-400 transition-colors"
                          >
                            <Trash2 size={11} />
                          </button>
                        </div>
                        <p className="text-sm text-neutral-600 dark:text-neutral-400 leading-relaxed break-words">
                          {c.content}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Comment input */}
              <div className="mt-3 flex gap-2">
                {members.find((m) => m.id === 'member-me') && (
                  <MemberAvatar member={members.find((m) => m.id === 'member-me')!} />
                )}
                <div className="flex-1 flex gap-2">
                  <input
                    type="text"
                    value={commentText}
                    onChange={(e) => setCommentText(e.target.value)}
                    onKeyDown={(e) => { if (e.key === 'Enter') sendComment(); }}
                    placeholder="Añade un comentario…"
                    className="flex-1 text-sm bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-violet-500/40 text-neutral-800 dark:text-neutral-200 placeholder:text-neutral-400"
                  />
                  <button
                    onClick={sendComment}
                    disabled={!commentText.trim()}
                    className="rounded-lg bg-violet-600 hover:bg-violet-700 disabled:opacity-40 text-white p-2 transition-colors"
                  >
                    <Send size={13} />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* ── Footer metadata ── */}
        <div className="px-5 py-3 border-t border-neutral-200 dark:border-neutral-800 bg-neutral-50/50 dark:bg-neutral-800/30 shrink-0">
          <p className="text-[10px] text-neutral-400">
            Creada {new Date(task.createdAt).toLocaleDateString('es', { day: 'numeric', month: 'short', year: 'numeric' })}
            {' · '}
            Actualizada {new Date(task.updatedAt).toLocaleDateString('es', { day: 'numeric', month: 'short' })}
          </p>
        </div>
      </div>
    </>
  );
}
