import { useState } from 'react';
import { Plus, Target, Trash2, Link, X, Calendar, ChevronDown, ChevronUp } from 'lucide-react';
import { useTaskStore } from '../../../store';
import { cn } from '../../../utils';
import type { Goal, Task } from '../../../types';

// ─── Helpers ─────────────────────────────────────────────────────────────────

const GOAL_COLORS = [
  '#8b5cf6', '#3b82f6', '#10b981', '#f59e0b',
  '#ef4444', '#ec4899', '#06b6d4', '#84cc16',
];

function getAutoProgress(goal: Goal, allTasks: Task[]): number {
  if (goal.linkedTaskIds.length === 0) return goal.progress;
  const linked = allTasks.filter((t) => goal.linkedTaskIds.includes(t.id));
  if (linked.length === 0) return goal.progress;
  const done = linked.filter((t) => t.status === 'completed').length;
  return Math.round((done / linked.length) * 100);
}

function ProgressRing({ progress, color }: { progress: number; color: string }) {
  const r = 28;
  const circ = 2 * Math.PI * r;
  const offset = circ * (1 - progress / 100);
  return (
    <svg width="72" height="72" className="-rotate-90">
      <circle cx="36" cy="36" r={r} fill="none" stroke="currentColor" strokeWidth="6" className="text-neutral-200 dark:text-neutral-700" />
      <circle
        cx="36" cy="36" r={r}
        fill="none"
        stroke={color}
        strokeWidth="6"
        strokeDasharray={circ}
        strokeDashoffset={offset}
        strokeLinecap="round"
        className="transition-all duration-700"
      />
      <text
        x="36" y="36"
        textAnchor="middle"
        dominantBaseline="central"
        className="rotate-90 text-[11px] font-bold fill-neutral-700 dark:fill-neutral-200"
        transform="rotate(90, 36, 36)"
        style={{ fontSize: 12 }}
      >
        {progress}%
      </text>
    </svg>
  );
}

// ─── GoalCard ─────────────────────────────────────────────────────────────────

function GoalCard({ goal }: { goal: Goal }) {
  const tasks             = useTaskStore((s) => s.tasks);
  const updateGoal        = useTaskStore((s) => s.updateGoal);
  const deleteGoal        = useTaskStore((s) => s.deleteGoal);
  const linkTaskToGoal    = useTaskStore((s) => s.linkTaskToGoal);
  const unlinkTaskFromGoal = useTaskStore((s) => s.unlinkTaskFromGoal);

  const [expanded, setExpanded]         = useState(false);
  const [showTaskPicker, setShowTaskPicker] = useState(false);

  const progress     = getAutoProgress(goal, tasks);
  const linkedTasks  = tasks.filter((t) => goal.linkedTaskIds.includes(t.id));
  const unlinkdTasks = tasks.filter((t) => !goal.linkedTaskIds.includes(t.id));

  const statusColor =
    progress >= 100 ? 'text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-900/20' :
    progress >= 60  ? 'text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/20' :
    progress >= 30  ? 'text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-900/20' :
                      'text-neutral-500 dark:text-neutral-400 bg-neutral-100 dark:bg-neutral-800';

  const statusLabel =
    progress >= 100 ? '✓ Completado' :
    progress >= 60  ? 'En camino' :
    progress >= 30  ? 'En riesgo' :
                      'Sin comenzar';

  return (
    <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4 space-y-3">
      {/* Header */}
      <div className="flex items-start gap-4">
        <ProgressRing progress={progress} color={goal.color} />
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <h3 className="font-semibold text-neutral-800 dark:text-neutral-100 leading-snug">
              {goal.title}
            </h3>
            <button
              onClick={() => deleteGoal(goal.id)}
              className="shrink-0 text-neutral-300 hover:text-red-400 transition-colors"
            >
              <Trash2 size={14} />
            </button>
          </div>
          {goal.description && (
            <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5 line-clamp-2">
              {goal.description}
            </p>
          )}
          <div className="flex items-center gap-2 mt-2 flex-wrap">
            <span className={cn('text-[11px] font-medium px-2 py-0.5 rounded-full', statusColor)}>
              {statusLabel}
            </span>
            {goal.targetDate && (
              <span className="flex items-center gap-1 text-[11px] text-neutral-400">
                <Calendar size={10} />
                {new Date(goal.targetDate).toLocaleDateString('es', { day: 'numeric', month: 'short', year: 'numeric' })}
              </span>
            )}
            <span className="text-[11px] text-neutral-400">
              {linkedTasks.length} tarea{linkedTasks.length !== 1 && 's'}
            </span>
          </div>
        </div>
      </div>

      {/* Progress bar (manual when no linked tasks) */}
      {goal.linkedTaskIds.length === 0 && (
        <div className="space-y-1">
          <div className="flex justify-between text-[11px] text-neutral-400">
            <span>Progreso manual</span>
            <span>{goal.progress}%</span>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            value={goal.progress}
            onChange={(e) => updateGoal(goal.id, { progress: Number(e.target.value) })}
            className="w-full accent-violet-600 cursor-pointer"
          />
        </div>
      )}

      {/* Linked tasks toggle */}
      <button
        onClick={() => setExpanded((v) => !v)}
        className="flex items-center gap-1.5 text-xs text-neutral-500 hover:text-violet-500 transition-colors"
      >
        {expanded ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
        {expanded ? 'Ocultar tareas' : 'Ver tareas vinculadas'}
      </button>

      {expanded && (
        <div className="space-y-1.5 pl-2 border-l-2 border-neutral-100 dark:border-neutral-800">
          {linkedTasks.length === 0 && (
            <p className="text-xs text-neutral-400">Sin tareas vinculadas aún.</p>
          )}
          {linkedTasks.map((t) => (
            <div key={t.id} className="flex items-center gap-2">
              <span
                className={cn(
                  'w-1.5 h-1.5 rounded-full shrink-0',
                  t.status === 'completed' ? 'bg-emerald-500' :
                  t.status === 'in-progress' ? 'bg-blue-500' :
                  t.status === 'review' ? 'bg-amber-500' : 'bg-neutral-400',
                )}
              />
              <span className={cn('flex-1 text-xs text-neutral-600 dark:text-neutral-400 truncate', t.status === 'completed' && 'line-through opacity-60')}>
                {t.title}
              </span>
              <button
                onClick={() => unlinkTaskFromGoal(goal.id, t.id)}
                className="text-neutral-300 hover:text-red-400 transition-colors shrink-0"
              >
                <X size={11} />
              </button>
            </div>
          ))}

          {/* Link task button */}
          <div className="relative mt-1">
            <button
              onClick={() => setShowTaskPicker((v) => !v)}
              className="flex items-center gap-1 text-xs text-violet-500 hover:text-violet-700 transition-colors"
            >
              <Link size={11} />
              Vincular tarea
            </button>
            {showTaskPicker && unlinkdTasks.length > 0 && (
              <div className="absolute top-full left-0 z-50 mt-1 min-w-[220px] max-h-48 overflow-y-auto rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 shadow-xl py-1">
                {unlinkdTasks.map((t) => (
                  <button
                    key={t.id}
                    onClick={() => { linkTaskToGoal(goal.id, t.id); setShowTaskPicker(false); }}
                    className="flex w-full items-center gap-2 px-3 py-1.5 text-xs hover:bg-neutral-50 dark:hover:bg-neutral-700 transition-colors text-left"
                  >
                    <span className="truncate text-neutral-700 dark:text-neutral-300">{t.title}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── GoalsView ────────────────────────────────────────────────────────────────

export function GoalsView() {
  const goals   = useTaskStore((s) => s.goals);
  const tasks   = useTaskStore((s) => s.tasks);
  const addGoal = useTaskStore((s) => s.addGoal);

  const [showForm, setShowForm]     = useState(false);
  const [title, setTitle]           = useState('');
  const [desc, setDesc]             = useState('');
  const [targetDate, setTargetDate] = useState('');
  const [color, setColor]           = useState(GOAL_COLORS[0]);

  const handleSubmit = () => {
    const trimmed = title.trim();
    if (!trimmed) return;
    addGoal({
      title: trimmed,
      description: desc.trim() || undefined,
      targetDate: targetDate ? new Date(targetDate).getTime() : undefined,
      color,
    });
    setTitle(''); setDesc(''); setTargetDate(''); setColor(GOAL_COLORS[0]);
    setShowForm(false);
  };

  const completed = goals.filter((g) => getAutoProgress(g, tasks) >= 100).length;

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-neutral-800 dark:text-neutral-100">
            Metas y Objetivos
          </h2>
          <p className="text-sm text-neutral-500 dark:text-neutral-400 mt-0.5">
            {goals.length} meta{goals.length !== 1 && 's'} · {completed} completada{completed !== 1 && 's'}
          </p>
        </div>
        <button
          onClick={() => setShowForm((v) => !v)}
          className="flex items-center gap-1.5 rounded-lg bg-violet-600 hover:bg-violet-700 text-white px-3 py-2 text-sm font-medium transition-colors"
        >
          <Plus size={15} />
          Nueva meta
        </button>
      </div>

      {/* Create form */}
      {showForm && (
        <div className="rounded-xl border border-violet-200 dark:border-violet-900/40 bg-violet-50/50 dark:bg-violet-900/10 p-4 space-y-3">
          <h3 className="text-sm font-semibold text-violet-700 dark:text-violet-300 flex items-center gap-1.5">
            <Target size={14} />
            Nueva meta
          </h3>
          <input
            autoFocus
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Nombre de la meta…"
            className="w-full text-sm bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-violet-500/40 text-neutral-800 dark:text-neutral-200"
          />
          <textarea
            value={desc}
            onChange={(e) => setDesc(e.target.value)}
            placeholder="Descripción (opcional)…"
            rows={2}
            className="w-full text-sm bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-violet-500/40 text-neutral-800 dark:text-neutral-200 resize-none"
          />
          <div className="flex items-center gap-3 flex-wrap">
            <div className="flex items-center gap-1.5 text-xs text-neutral-500">
              <Calendar size={12} />
              <input
                type="date"
                value={targetDate}
                onChange={(e) => setTargetDate(e.target.value)}
                className="bg-transparent text-xs text-neutral-600 dark:text-neutral-400 focus:outline-none"
              />
            </div>
            <div className="flex items-center gap-1.5">
              {GOAL_COLORS.map((c) => (
                <button
                  key={c}
                  onClick={() => setColor(c)}
                  className={cn(
                    'w-5 h-5 rounded-full transition-transform',
                    color === c && 'ring-2 ring-offset-2 ring-neutral-400 scale-110',
                  )}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
          </div>
          <div className="flex gap-2">
            <button
              onClick={handleSubmit}
              disabled={!title.trim()}
              className="rounded-lg bg-violet-600 hover:bg-violet-700 disabled:opacity-40 text-white px-4 py-1.5 text-sm font-medium transition-colors"
            >
              Crear meta
            </button>
            <button
              onClick={() => setShowForm(false)}
              className="rounded-lg border border-neutral-200 dark:border-neutral-700 text-neutral-600 dark:text-neutral-400 hover:bg-neutral-50 dark:hover:bg-neutral-800 px-4 py-1.5 text-sm transition-colors"
            >
              Cancelar
            </button>
          </div>
        </div>
      )}

      {/* Goals grid */}
      {goals.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-neutral-400 space-y-2">
          <Target size={36} className="opacity-30" />
          <p className="text-sm">Sin metas todavía.</p>
          <p className="text-xs">Crea tu primera meta para hacer seguimiento de tu progreso.</p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {goals.map((goal) => (
            <GoalCard key={goal.id} goal={goal} />
          ))}
        </div>
      )}
    </div>
  );
}
