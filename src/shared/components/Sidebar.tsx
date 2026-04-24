import { useState } from 'react';
import {
  CheckSquare, Target, Users, ChevronDown, ChevronRight,
  Plus, Trash2, X, LayoutList, LayoutDashboard,
  Calendar, GanttChartSquare, LayoutGrid, Folder,
  Home, Bell, BarChart2, Settings,
} from 'lucide-react';
import { useShallow } from 'zustand/react/shallow';
import { useTaskStore, selectUnreadCount } from '../../store';
import { cn } from '../../utils';
import type { AppPage, Space } from '../../types';

// ─── MembersPanel ─────────────────────────────────────────────────────────────

function MembersPanel() {
  const members      = useTaskStore((s) => s.members);
  const addMember    = useTaskStore((s) => s.addMember);
  const removeMember = useTaskStore((s) => s.removeMember);

  const [name, setName] = useState('');
  const [color, setColor] = useState('#8b5cf6');

  const COLORS = ['#8b5cf6','#3b82f6','#ec4899','#10b981','#f59e0b','#ef4444','#06b6d4'];

  const submit = () => {
    const n = name.trim();
    if (!n) return;
    addMember(n, color);
    setName('');
  };

  return (
    <div className="space-y-4">
      <h2 className="text-lg font-semibold text-neutral-800 dark:text-neutral-100">Equipo</h2>
      <div className="space-y-2">
        {members.map((m) => (
          <div key={m.id} className="flex items-center gap-2.5 rounded-lg bg-neutral-50 dark:bg-neutral-800/60 px-3 py-2">
            <div
              className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-white shrink-0"
              style={{ backgroundColor: m.color }}
            >
              {m.initials}
            </div>
            <span className="flex-1 text-sm font-medium text-neutral-700 dark:text-neutral-300">{m.name}</span>
            {m.id !== 'member-me' && (
              <button
                onClick={() => removeMember(m.id)}
                className="text-neutral-300 hover:text-red-400 transition-colors"
              >
                <Trash2 size={13} />
              </button>
            )}
          </div>
        ))}
      </div>
      <div className="space-y-2 pt-2 border-t border-neutral-100 dark:border-neutral-800">
        <p className="text-xs font-semibold text-neutral-400 uppercase tracking-wider">Añadir miembro</p>
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && submit()}
          placeholder="Nombre del miembro…"
          className="w-full text-sm bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-violet-500/40 text-neutral-800 dark:text-neutral-200"
        />
        <div className="flex items-center gap-1.5">
          {COLORS.map((c) => (
            <button
              key={c}
              onClick={() => setColor(c)}
              className={cn('w-5 h-5 rounded-full transition-transform', color === c && 'ring-2 ring-offset-1 ring-neutral-400 scale-110')}
              style={{ backgroundColor: c }}
            />
          ))}
        </div>
        <button
          onClick={submit}
          disabled={!name.trim()}
          className="w-full rounded-lg bg-violet-600 hover:bg-violet-700 disabled:opacity-40 text-white py-1.5 text-sm font-medium transition-colors"
        >
          Añadir
        </button>
      </div>
    </div>
  );
}

// ─── InboxBadge ───────────────────────────────────────────────────────────────

function InboxBadge() {
  const count = useTaskStore(selectUnreadCount);
  if (count === 0) return null;
  return (
    <span className="ml-auto rounded-full bg-violet-500 text-white text-[10px] font-bold px-1.5 py-0.5 leading-none">
      {count > 99 ? '99+' : count}
    </span>
  );
}

// ─── SpaceItem ────────────────────────────────────────────────────────────────

function SpaceItem({ space }: { space: Space }) {
  const lists        = useTaskStore(useShallow((s) => s.lists.filter((l) => l.spaceId === space.id)));
  const activeListId = useTaskStore((s) => s.activeListId);
  const setActiveList = useTaskStore((s) => s.setActiveList);
  const setActivePage = useTaskStore((s) => s.setActivePage);
  const addList       = useTaskStore((s) => s.addList);
  const deleteList    = useTaskStore((s) => s.deleteList);
  const deleteSpace   = useTaskStore((s) => s.deleteSpace);

  const [expanded, setExpanded] = useState(true);
  const [addingList, setAddingList] = useState(false);
  const [newListName, setNewListName] = useState('');

  const submitList = () => {
    const n = newListName.trim();
    if (!n) return;
    addList(n, space.id);
    setNewListName('');
    setAddingList(false);
  };

  return (
    <div>
      <div className="flex items-center gap-1 group/space px-2 py-1 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors">
        <button
          onClick={() => setExpanded((v) => !v)}
          className="flex items-center gap-1.5 flex-1 min-w-0"
        >
          <span className="text-base">{space.icon}</span>
          <span className="text-sm font-medium text-neutral-700 dark:text-neutral-300 truncate">{space.name}</span>
          {expanded ? <ChevronDown size={12} className="text-neutral-400 ml-auto shrink-0" /> : <ChevronRight size={12} className="text-neutral-400 ml-auto shrink-0" />}
        </button>
        <button
          onClick={() => setAddingList(true)}
          className="opacity-0 group-hover/space:opacity-100 text-neutral-400 hover:text-violet-500 transition-all p-0.5"
        >
          <Plus size={12} />
        </button>
        <button
          onClick={() => deleteSpace(space.id)}
          className="opacity-0 group-hover/space:opacity-100 text-neutral-400 hover:text-red-400 transition-all p-0.5"
        >
          <X size={12} />
        </button>
      </div>

      {expanded && (
        <div className="ml-4 mt-0.5 space-y-0.5">
          {lists.map((list) => (
            <div
              key={list.id}
              className={cn(
                'group/list flex items-center gap-1.5 px-2 py-1 rounded-lg cursor-pointer transition-colors',
                activeListId === list.id
                  ? 'bg-violet-100 dark:bg-violet-900/30 text-violet-700 dark:text-violet-300'
                  : 'text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800',
              )}
              onClick={() => { setActiveList(list.id); setActivePage('tasks'); }}
            >
              <LayoutList size={12} className="shrink-0" />
              <span className="flex-1 text-xs truncate">{list.name}</span>
              <button
                onClick={(e) => { e.stopPropagation(); deleteList(list.id); if (activeListId === list.id) setActiveList(null); }}
                className="opacity-0 group-hover/list:opacity-100 text-neutral-300 hover:text-red-400 transition-all"
              >
                <X size={10} />
              </button>
            </div>
          ))}

          {addingList && (
            <div className="flex items-center gap-1 px-1">
              <input
                autoFocus
                type="text"
                value={newListName}
                onChange={(e) => setNewListName(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') submitList(); if (e.key === 'Escape') { setAddingList(false); setNewListName(''); } }}
                onBlur={() => { if (!newListName.trim()) { setAddingList(false); } }}
                placeholder="Nombre de la lista…"
                className="flex-1 text-xs bg-white dark:bg-neutral-800 border border-violet-300 dark:border-violet-700 rounded px-2 py-1 focus:outline-none focus:ring-1 focus:ring-violet-500"
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ─── Sidebar ──────────────────────────────────────────────────────────────────

const NAV_ITEMS: { page: AppPage; icon: React.ReactNode; label: string }[] = [
  { page: 'dashboard', icon: <Home size={16} />,        label: 'Dashboard' },
  { page: 'tasks',     icon: <CheckSquare size={16} />, label: 'Tareas' },
  { page: 'goals',     icon: <Target size={16} />,      label: 'Metas' },
  { page: 'inbox',     icon: <Bell size={16} />,        label: 'Bandeja' },
  { page: 'reports',   icon: <BarChart2 size={16} />,   label: 'Reportes' },
  { page: 'members',   icon: <Users size={16} />,       label: 'Equipo' },
  { page: 'settings',  icon: <Settings size={16} />,    label: 'Ajustes' },
];

interface SidebarProps {
  isDark: boolean;
  onToggleTheme: () => void;
}

export function Sidebar({ isDark, onToggleTheme }: SidebarProps) {
  const activePage    = useTaskStore((s) => s.activePage);
  const setActivePage = useTaskStore((s) => s.setActivePage);
  const activeListId  = useTaskStore((s) => s.activeListId);
  const setActiveList = useTaskStore((s) => s.setActiveList);
  const view          = useTaskStore((s) => s.view);
  const setView       = useTaskStore((s) => s.setView);
  const spaces        = useTaskStore((s) => s.spaces);
  const addSpace      = useTaskStore((s) => s.addSpace);

  const [addingSpace, setAddingSpace] = useState(false);
  const [spaceName, setSpaceName]     = useState('');
  const [spaceColor, setSpaceColor]   = useState('#8b5cf6');

  const SPACE_ICONS = ['🏠','💼','🎯','📚','🛠️','🌟','💡','🎨'];
  const SPACE_COLORS = ['#8b5cf6','#3b82f6','#ec4899','#10b981','#f59e0b','#ef4444'];
  const [spaceIcon, setSpaceIcon]     = useState('🏠');

  const submitSpace = () => {
    const n = spaceName.trim();
    if (!n) return;
    addSpace(n, spaceColor, spaceIcon);
    setSpaceName(''); setAddingSpace(false);
  };

  return (
    <aside className="flex flex-col h-screen w-60 shrink-0 bg-white dark:bg-neutral-900 border-r border-neutral-200 dark:border-neutral-800">
      {/* Logo */}
      <div className="flex items-center gap-2.5 px-4 py-4 border-b border-neutral-100 dark:border-neutral-800 shrink-0">
        <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-violet-500 to-fuchsia-500 flex items-center justify-center">
          <CheckSquare size={14} className="text-white" />
        </div>
        <span className="font-bold text-neutral-900 dark:text-neutral-100 text-sm">TaskFlow</span>
      </div>

      <div className="flex-1 overflow-y-auto py-2 space-y-1 px-2">

        {/* Main navigation */}
        {NAV_ITEMS.map((item) => {
          const isInbox = item.page === 'inbox';
          return (
            <button
              key={item.page}
              onClick={() => { setActivePage(item.page); }}
              className={cn(
                'w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-sm font-medium transition-colors',
                activePage === item.page
                  ? 'bg-violet-100 dark:bg-violet-900/30 text-violet-700 dark:text-violet-300'
                  : 'text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800',
              )}
            >
              {item.icon}
              <span className="flex-1 text-left">{item.label}</span>
              {isInbox && <InboxBadge />}
            </button>
          );
        })}

        {/* View switcher (only on tasks page) */}
        {activePage === 'tasks' && (
          <div className="pt-1 pb-1">
            <p className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-neutral-400 dark:text-neutral-600">
              Vista
            </p>
            {[
              { id: 'list'     as const, icon: <LayoutList size={14} />,         label: 'Lista' },
              { id: 'board'    as const, icon: <LayoutDashboard size={14} />,     label: 'Kanban' },
              { id: 'calendar' as const, icon: <Calendar size={14} />,            label: 'Calendario' },
              { id: 'gantt'    as const, icon: <GanttChartSquare size={14} />,    label: 'Gantt' },
              { id: 'matrix'   as const, icon: <LayoutGrid size={14} />,          label: 'Matriz' },
            ].map((v) => (
              <button
                key={v.id}
                onClick={() => setView(v.id)}
                className={cn(
                  'w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-sm transition-colors',
                  view === v.id
                    ? 'bg-neutral-100 dark:bg-neutral-800 text-neutral-900 dark:text-neutral-100 font-medium'
                    : 'text-neutral-500 dark:text-neutral-400 hover:bg-neutral-50 dark:hover:bg-neutral-800/60',
                )}
              >
                {v.icon}
                {v.label}
              </button>
            ))}
          </div>
        )}

        {/* Spaces */}
        <div className="pt-2">
          <div className="flex items-center justify-between px-2.5 py-1">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-neutral-400 dark:text-neutral-600">
              Espacios
            </p>
            <button
              onClick={() => setAddingSpace((v) => !v)}
              className="text-neutral-400 hover:text-violet-500 transition-colors"
            >
              <Plus size={12} />
            </button>
          </div>

          {/* All tasks shortcut */}
          <button
            onClick={() => { setActiveList(null); setActivePage('tasks'); }}
            className={cn(
              'w-full flex items-center gap-2 px-2 py-1 rounded-lg text-xs transition-colors',
              activeListId === null && activePage === 'tasks'
                ? 'bg-violet-100 dark:bg-violet-900/30 text-violet-700 dark:text-violet-300'
                : 'text-neutral-500 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800',
            )}
          >
            <Folder size={12} className="shrink-0" />
            Todas las tareas
          </button>

          {spaces.map((space) => (
            <SpaceItem key={space.id} space={space} />
          ))}

          {/* Add space form */}
          {addingSpace && (
            <div className="px-2 py-2 space-y-2 bg-neutral-50 dark:bg-neutral-800/60 rounded-lg mt-1">
              <input
                autoFocus
                type="text"
                value={spaceName}
                onChange={(e) => setSpaceName(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') submitSpace(); if (e.key === 'Escape') setAddingSpace(false); }}
                placeholder="Nombre del espacio…"
                className="w-full text-xs bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded px-2 py-1 focus:outline-none focus:ring-1 focus:ring-violet-500"
              />
              <div className="flex gap-1 flex-wrap">
                {SPACE_ICONS.map((i) => (
                  <button key={i} onClick={() => setSpaceIcon(i)} className={cn('rounded p-0.5', spaceIcon === i && 'bg-violet-100 dark:bg-violet-900/30')}>
                    <span className="text-sm">{i}</span>
                  </button>
                ))}
              </div>
              <div className="flex gap-1">
                {SPACE_COLORS.map((c) => (
                  <button key={c} onClick={() => setSpaceColor(c)} className={cn('w-4 h-4 rounded-full', spaceColor === c && 'ring-2 ring-offset-1 ring-neutral-400')} style={{ backgroundColor: c }} />
                ))}
              </div>
              <button
                onClick={submitSpace}
                disabled={!spaceName.trim()}
                className="w-full rounded bg-violet-600 hover:bg-violet-700 disabled:opacity-40 text-white py-1 text-xs font-medium transition-colors"
              >
                Crear
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Footer */}
      <div className="border-t border-neutral-100 dark:border-neutral-800 px-4 py-3 flex items-center justify-between shrink-0">
        <span className="text-xs text-neutral-400">TaskFlow v2</span>
        <button
          onClick={onToggleTheme}
          className="rounded-lg p-1.5 text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
          aria-label={isDark ? 'Modo claro' : 'Modo oscuro'}
        >
          {isDark ? '☀️' : '🌙'}
        </button>
      </div>

      {/* Members panel (shown when members page active) */}
      {activePage === 'members' && (
        <></>
      )}
    </aside>
  );
}

// ─── Members view (standalone) ────────────────────────────────────────────────
export { MembersPanel };
