import { useEffect, useRef, useState } from 'react';
import {
  Search, X, Home, CheckSquare, Target, Bell, BarChart2,
  Settings, Users, Check, Loader2, Zap, Trash2, ArrowRight,
} from 'lucide-react';
import { useShallow } from 'zustand/react/shallow';
import { useTaskStore } from '../../store';
import { cn } from '../../utils';
import type { AppPage, Priority, TaskStatus } from '../../types';

// ─── Config ───────────────────────────────────────────────────────────────────

const PAGES: { page: AppPage; label: string; icon: React.ReactNode; shortcut: string }[] = [
  { page: 'dashboard', label: 'Dashboard',           icon: <Home size={15} />,        shortcut: 'D' },
  { page: 'tasks',     label: 'Tareas',               icon: <CheckSquare size={15} />, shortcut: 'T' },
  { page: 'goals',     label: 'Metas y Objetivos',    icon: <Target size={15} />,      shortcut: 'G' },
  { page: 'inbox',     label: 'Bandeja de entrada',   icon: <Bell size={15} />,        shortcut: 'I' },
  { page: 'reports',   label: 'Reportes',             icon: <BarChart2 size={15} />,   shortcut: 'R' },
  { page: 'members',   label: 'Equipo',               icon: <Users size={15} />,       shortcut: 'M' },
  { page: 'settings',  label: 'Ajustes',              icon: <Settings size={15} />,    shortcut: 'S' },
];

const QUICK_ACTIONS = [
  { id: 'new-task',        label: 'Ir a Tareas y crear una nueva', icon: <Zap size={15} />       },
  { id: 'clear-completed', label: 'Eliminar tareas completadas',   icon: <Trash2 size={15} />    },
];

// ─── Types ────────────────────────────────────────────────────────────────────

type PageItem   = { kind: 'page';   data: typeof PAGES[0] };
type TaskItem   = { kind: 'task';   id: string; title: string; status: TaskStatus; priority: Priority };
type ActionItem = { kind: 'action'; data: typeof QUICK_ACTIONS[0] };
type AnyItem    = PageItem | TaskItem | ActionItem;

// ─── Component ────────────────────────────────────────────────────────────────

export function CommandPalette() {
  const isOpen              = useTaskStore((s) => s.commandPaletteOpen);
  const close               = useTaskStore((s) => s.setCommandPaletteOpen);
  const setActivePage       = useTaskStore((s) => s.setActivePage);
  const setActiveTask       = useTaskStore((s) => s.setActiveTask);
  const clearCompleted      = useTaskStore((s) => s.clearCompleted);
  const tasks               = useTaskStore(useShallow((s) => s.tasks));

  const [query, setQuery]     = useState('');
  const [selected, setSelected] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setSelected(0);
      // slight delay so the DOM is visible before focus
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const q = query.toLowerCase().trim();

  const filteredPages   = PAGES.filter((p) => !q || p.label.toLowerCase().includes(q));
  const filteredTasks   = q
    ? tasks.filter((t) => t.title.toLowerCase().includes(q)).slice(0, 7)
    : [];
  const filteredActions = QUICK_ACTIONS.filter((a) => !q || a.label.toLowerCase().includes(q));

  const items: AnyItem[] = [
    ...filteredPages.map((p) => ({ kind: 'page' as const, data: p })),
    ...filteredTasks.map((t) => ({ kind: 'task' as const, id: t.id, title: t.title, status: t.status, priority: t.priority })),
    ...filteredActions.map((a) => ({ kind: 'action' as const, data: a })),
  ];

  const clamp = (n: number) => Math.max(0, Math.min(n, items.length - 1));

  const activate = (item: AnyItem) => {
    if (item.kind === 'page') {
      setActivePage(item.data.page);
    } else if (item.kind === 'task') {
      setActiveTask(item.id);
    } else {
      if (item.data.id === 'clear-completed') clearCompleted();
      if (item.data.id === 'new-task') {
        setActivePage('tasks');
        setTimeout(() => document.getElementById('task-input')?.focus(), 100);
      }
    }
    close(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown')  { e.preventDefault(); setSelected((s) => clamp(s + 1)); }
    else if (e.key === 'ArrowUp')   { e.preventDefault(); setSelected((s) => clamp(s - 1)); }
    else if (e.key === 'Enter')     { e.preventDefault(); const item = items[clamp(selected)]; if (item) activate(item); }
    else if (e.key === 'Escape')    { close(false); }
  };

  const pageEnd   = filteredPages.length;
  const taskEnd   = pageEnd + filteredTasks.length;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-[14vh] bg-black/50 backdrop-blur-sm"
      onMouseDown={(e) => { if (e.target === e.currentTarget) close(false); }}
    >
      <div
        className="w-full max-w-[580px] mx-4 bg-white dark:bg-neutral-900 rounded-2xl shadow-2xl shadow-black/25 dark:shadow-black/60 border border-neutral-200 dark:border-neutral-700 overflow-hidden animate-slide-in-right"
        style={{ animationName: 'fade-scale-in' }}
      >
        {/* Search bar */}
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-neutral-200 dark:border-neutral-700">
          <Search size={16} className="text-neutral-400 shrink-0" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => { setQuery(e.target.value); setSelected(0); }}
            onKeyDown={handleKeyDown}
            placeholder="Buscar tareas, páginas, acciones…"
            className="flex-1 bg-transparent text-sm text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 focus:outline-none"
          />
          {query && (
            <button onClick={() => { setQuery(''); setSelected(0); inputRef.current?.focus(); }}
              className="text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-300 transition-colors">
              <X size={14} />
            </button>
          )}
          <kbd className="hidden sm:flex items-center text-[10px] px-1.5 py-0.5 rounded border border-neutral-300 dark:border-neutral-600 text-neutral-400">Esc</kbd>
        </div>

        {/* Results */}
        <div className="max-h-[55vh] overflow-y-auto py-1.5">
          {items.length === 0 && (
            <p className="px-4 py-8 text-sm text-neutral-400 dark:text-neutral-600 text-center">
              Sin resultados para "<span className="font-medium">{query}</span>"
            </p>
          )}

          {filteredPages.length > 0 && (
            <PaletteSection title="Páginas">
              {filteredPages.map((p, i) => (
                <PaletteRow
                  key={p.page}
                  icon={p.icon}
                  label={p.label}
                  badge={p.shortcut}
                  badgeStyle="shortcut"
                  isActive={i === clamp(selected)}
                  onClick={() => activate({ kind: 'page', data: p })}
                  onMouseEnter={() => setSelected(i)}
                />
              ))}
            </PaletteSection>
          )}

          {filteredTasks.length > 0 && (
            <PaletteSection title="Tareas">
              {filteredTasks.map((t, i) => {
                const idx = pageEnd + i;
                const StatusIcon =
                  t.status === 'completed'   ? <Check size={10} strokeWidth={3} className="text-emerald-500" /> :
                  t.status === 'in-progress' ? <Loader2 size={10} className="animate-spin text-blue-500" />    :
                  t.status === 'review'      ? <span className="text-[8px] font-bold text-amber-500">R</span>  :
                  null;
                const dot = (
                  <div className={cn('w-3.5 h-3.5 rounded-full border-2 flex items-center justify-center shrink-0',
                    t.status === 'completed'   ? 'border-emerald-500 bg-emerald-500' :
                    t.status === 'in-progress' ? 'border-blue-500 bg-blue-500'       :
                    t.status === 'review'      ? 'border-amber-500 bg-amber-500'     :
                    'border-neutral-300 dark:border-neutral-600',
                  )}>
                    {StatusIcon}
                  </div>
                );
                return (
                  <PaletteRow
                    key={t.id}
                    icon={dot}
                    label={t.title}
                    badge={t.priority !== 'none' ? t.priority : undefined}
                    badgeStyle="priority"
                    isActive={idx === clamp(selected)}
                    onClick={() => activate({ kind: 'task', id: t.id, title: t.title, status: t.status, priority: t.priority })}
                    onMouseEnter={() => setSelected(idx)}
                  />
                );
              })}
            </PaletteSection>
          )}

          {filteredActions.length > 0 && (
            <PaletteSection title="Acciones rápidas">
              {filteredActions.map((a, i) => {
                const idx = taskEnd + i;
                return (
                  <PaletteRow
                    key={a.id}
                    icon={a.icon}
                    label={a.label}
                    trailingIcon={<ArrowRight size={12} />}
                    isActive={idx === clamp(selected)}
                    onClick={() => activate({ kind: 'action', data: a })}
                    onMouseEnter={() => setSelected(idx)}
                  />
                );
              })}
            </PaletteSection>
          )}
        </div>

        {/* Footer shortcuts hint */}
        <div className="px-4 py-2 border-t border-neutral-100 dark:border-neutral-800 flex items-center gap-4 text-[10px] text-neutral-400">
          {[['↑↓', 'navegar'], ['↵', 'abrir'], ['Esc', 'cerrar']].map(([k, l]) => (
            <span key={k} className="flex items-center gap-1">
              <kbd className="px-1.5 py-0.5 rounded border border-neutral-200 dark:border-neutral-700 font-mono">{k}</kbd>
              {l}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function PaletteSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mb-1">
      <p className="px-4 py-1 text-[10px] font-semibold uppercase tracking-wider text-neutral-400 dark:text-neutral-600">
        {title}
      </p>
      {children}
    </div>
  );
}

function PaletteRow({
  icon, label, badge, badgeStyle, trailingIcon, isActive, onClick, onMouseEnter,
}: {
  icon: React.ReactNode;
  label: string;
  badge?: string;
  badgeStyle?: 'shortcut' | 'priority';
  trailingIcon?: React.ReactNode;
  isActive: boolean;
  onClick: () => void;
  onMouseEnter: () => void;
}) {
  const PRIORITY_COLORS: Record<string, string> = {
    urgent: 'bg-red-100 dark:bg-red-900/40 text-red-600 dark:text-red-400',
    high:   'bg-orange-100 dark:bg-orange-900/40 text-orange-600 dark:text-orange-400',
    normal: 'bg-blue-100 dark:bg-blue-900/40 text-blue-600 dark:text-blue-400',
    low:    'bg-neutral-100 dark:bg-neutral-800 text-neutral-500',
  };

  return (
    <button
      onClick={onClick}
      onMouseEnter={onMouseEnter}
      className={cn(
        'w-full flex items-center gap-3 px-4 py-2.5 text-left text-sm transition-colors duration-100',
        isActive
          ? 'bg-violet-50 dark:bg-violet-900/20 text-violet-700 dark:text-violet-300'
          : 'text-neutral-700 dark:text-neutral-300 hover:bg-neutral-50 dark:hover:bg-neutral-800/50',
      )}
    >
      <span className="shrink-0 w-5 flex justify-center text-neutral-500 dark:text-neutral-400">{icon}</span>
      <span className="flex-1 truncate">{label}</span>
      {badge && badgeStyle === 'shortcut' && (
        <kbd className="text-[10px] px-1.5 py-0.5 rounded border border-neutral-300 dark:border-neutral-600 text-neutral-400 font-mono">
          {badge}
        </kbd>
      )}
      {badge && badgeStyle === 'priority' && (
        <span className={cn('text-[10px] px-1.5 py-0.5 rounded font-medium capitalize', PRIORITY_COLORS[badge] ?? PRIORITY_COLORS.low)}>
          {badge}
        </span>
      )}
      {trailingIcon && <span className="text-neutral-400">{trailingIcon}</span>}
    </button>
  );
}
