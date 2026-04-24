import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { arrayMove } from '@dnd-kit/sortable';
import { storageService } from '../services/storage.service';
import type {
  Task, Tag, Member, Space, TaskList, Goal,
  TaskStatus, FilterType, ViewType, AppPage, SortType,
  AppNotification, AppSettings,
  CreateTaskInput, UpdateTaskInput,
} from '../types';

// ─── Default data ─────────────────────────────────────────────────────────────

const DEFAULT_TAGS: Tag[] = [
  { id: 'tag-personal', label: 'Personal',    color: '#8b5cf6' },
  { id: 'tag-trabajo',  label: 'Trabajo',     color: '#3b82f6' },
  { id: 'tag-revision', label: 'En Revisión', color: '#f59e0b' },
  { id: 'tag-idea',     label: 'Idea',        color: '#10b981' },
  { id: 'tag-bug',      label: 'Bug',         color: '#ef4444' },
];

const DEFAULT_MEMBERS: Member[] = [
  { id: 'member-me', name: 'Yo',      color: '#8b5cf6', initials: 'YO' },
  { id: 'member-a',  name: 'Ana',     color: '#ec4899', initials: 'AN' },
  { id: 'member-b',  name: 'Bruno',   color: '#3b82f6', initials: 'BR' },
];

const DEFAULT_SPACES: Space[] = [
  { id: 'space-default', name: 'Mi Espacio', color: '#8b5cf6', icon: '🏠' },
  { id: 'space-work',    name: 'Trabajo',    color: '#3b82f6', icon: '💼' },
];

const DEFAULT_LISTS: TaskList[] = [
  { id: 'list-default', name: 'Mis Tareas',   spaceId: 'space-default' },
  { id: 'list-ideas',   name: 'Ideas',        spaceId: 'space-default' },
  { id: 'list-work',    name: 'Proyectos',    spaceId: 'space-work' },
  { id: 'list-bugs',    name: 'Bugs',         spaceId: 'space-work' },
];

const DEFAULT_SETTINGS: AppSettings = {
  dueSoonDays: 3,
  defaultPriority: 'normal',
  defaultView: 'list',
  weekStartsMonday: true,
  compactMode: false,
  showCompletedTasks: true,
  accentColor: '#8b5cf6',
};

// ─── State shape ──────────────────────────────────────────────────────────────

interface TaskSlice {
  tasks: Task[];
  addTask: (input: CreateTaskInput) => void;
  updateTask: (id: string, input: UpdateTaskInput) => void;
  deleteTask: (id: string) => void;
  toggleTask: (id: string) => void;
  setTaskStatus: (id: string, status: TaskStatus) => void;
  clearDueDate: (id: string) => void;
  reorderTasks: (activeId: string, overId: string) => void;
  clearCompleted: () => void;
  addSubtask: (taskId: string, title: string) => void;
  toggleSubtask: (taskId: string, subtaskId: string) => void;
  deleteSubtask: (taskId: string, subtaskId: string) => void;
  addComment: (taskId: string, authorId: string, content: string) => void;
  deleteComment: (taskId: string, commentId: string) => void;
  startTimer: (taskId: string) => void;
  stopTimer: (taskId: string) => void;
}

interface TagSlice {
  tags: Tag[];
  addTag: (label: string, color: string) => void;
  addTagToTask: (taskId: string, tagId: string) => void;
  removeTagFromTask: (taskId: string, tagId: string) => void;
}

interface MembersSlice {
  members: Member[];
  addMember: (name: string, color: string) => void;
  removeMember: (id: string) => void;
}

interface SpacesSlice {
  spaces: Space[];
  lists: TaskList[];
  addSpace: (name: string, color: string, icon: string) => void;
  deleteSpace: (id: string) => void;
  addList: (name: string, spaceId: string) => void;
  deleteList: (id: string) => void;
}

interface GoalsSlice {
  goals: Goal[];
  addGoal: (input: { title: string; description?: string; targetDate?: number; color: string }) => void;
  updateGoal: (id: string, updates: Partial<Omit<Goal, 'id' | 'createdAt'>>) => void;
  deleteGoal: (id: string) => void;
  linkTaskToGoal: (goalId: string, taskId: string) => void;
  unlinkTaskFromGoal: (goalId: string, taskId: string) => void;
}

interface UISlice {
  filter: FilterType;
  view: ViewType;
  sort: SortType;
  search: string;
  activeTaskId: string | null;
  activeSpaceId: string | null;
  activeListId: string | null;
  activePage: AppPage;
  sidebarOpen: boolean;
  setFilter: (filter: FilterType) => void;
  setView: (view: ViewType) => void;
  setSort: (sort: SortType) => void;
  setSearch: (search: string) => void;
  setActiveTask: (id: string | null) => void;
  setActiveSpace: (id: string | null) => void;
  setActiveList: (id: string | null) => void;
  setActivePage: (page: AppPage) => void;
  setSidebarOpen: (open: boolean) => void;
  commandPaletteOpen: boolean;
  setCommandPaletteOpen: (open: boolean) => void;
  selectedTaskIds: string[];
  toggleTaskSelection: (id: string) => void;
  clearSelection: () => void;
  setAllSelected: (ids: string[]) => void;
}

interface NotificationsSlice {
  notifications: AppNotification[];
  addNotification: (n: Omit<AppNotification, 'id' | 'createdAt' | 'read'>) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  clearNotifications: () => void;
}

interface SettingsSlice {
  settings: AppSettings;
  updateSettings: (updates: Partial<AppSettings>) => void;
}

export type TaskState = TaskSlice & TagSlice & MembersSlice & SpacesSlice & GoalsSlice & UISlice & NotificationsSlice & SettingsSlice;

// ─── Custom storage adapter ───────────────────────────────────────────────────

const zustandStorage = createJSONStorage(() => ({
  getItem: (key: string) => {
    const value = storageService.getItem(key);
    return value !== null ? JSON.stringify(value) : null;
  },
  setItem: (key: string, value: string) => {
    storageService.setItem(key, JSON.parse(value));
  },
  removeItem: (key: string) => {
    storageService.removeItem(key);
  },
}));

// ─── Store ────────────────────────────────────────────────────────────────────

export const useTaskStore = create<TaskState>()(
  persist(
    (set) => ({
      // ── Tasks ──

      tasks: [],

      addTask: ({ title, description, priority = 'none', dueDate, assignees = [], listId }) =>
        set((state) => ({
          tasks: [
            ...state.tasks,
            {
              id: crypto.randomUUID(),
              title,
              description,
              status: 'pending',
              priority,
              dueDate,
              tags: [],
              subtasks: [],
              assignees,
              comments: [],
              timeEntries: [],
              listId,
              createdAt: Date.now(),
              updatedAt: Date.now(),
              order: state.tasks.length,
            } satisfies Task,
          ],
        })),

      updateTask: (id, input) =>
        set((state) => ({
          tasks: state.tasks.map((t) =>
            t.id === id ? { ...t, ...input, updatedAt: Date.now() } : t,
          ),
        })),

      deleteTask: (id) =>
        set((state) => ({
          tasks: state.tasks
            .filter((t) => t.id !== id)
            .map((t, i) => ({ ...t, order: i })),
        })),

      // Cycles: pending → in-progress → review → completed → pending
      toggleTask: (id) =>
        set((state) => {
          const cycle: Record<TaskStatus, TaskStatus> = {
            pending:      'in-progress',
            'in-progress': 'review',
            review:        'completed',
            completed:    'pending',
          };
          return {
            tasks: state.tasks.map((t) =>
              t.id === id ? { ...t, status: cycle[t.status], updatedAt: Date.now() } : t,
            ),
          };
        }),

      setTaskStatus: (id, status) =>
        set((state) => ({
          tasks: state.tasks.map((t) =>
            t.id === id ? { ...t, status, updatedAt: Date.now() } : t,
          ),
        })),

      clearDueDate: (id) =>
        set((state) => ({
          tasks: state.tasks.map((t) => {
            if (t.id !== id) return t;
            const { dueDate: _removed, ...rest } = t;
            return { ...rest, updatedAt: Date.now() } as Task;
          }),
        })),

      reorderTasks: (activeId, overId) =>
        set((state) => {
          const oldIndex = state.tasks.findIndex((t) => t.id === activeId);
          const newIndex = state.tasks.findIndex((t) => t.id === overId);
          if (oldIndex === -1 || newIndex === -1) return state;
          const reordered = arrayMove(state.tasks, oldIndex, newIndex);
          return { tasks: reordered.map((t, i) => ({ ...t, order: i })) };
        }),

      clearCompleted: () =>
        set((state) => ({
          tasks: state.tasks
            .filter((t) => t.status !== 'completed')
            .map((t, i) => ({ ...t, order: i })),
        })),

      addSubtask: (taskId, title) =>
        set((state) => ({
          tasks: state.tasks.map((t) =>
            t.id === taskId
              ? {
                  ...t,
                  subtasks: [...t.subtasks, { id: crypto.randomUUID(), title, completed: false }],
                  updatedAt: Date.now(),
                }
              : t,
          ),
        })),

      toggleSubtask: (taskId, subtaskId) =>
        set((state) => ({
          tasks: state.tasks.map((t) =>
            t.id === taskId
              ? {
                  ...t,
                  subtasks: t.subtasks.map((s) =>
                    s.id === subtaskId ? { ...s, completed: !s.completed } : s,
                  ),
                  updatedAt: Date.now(),
                }
              : t,
          ),
        })),

      deleteSubtask: (taskId, subtaskId) =>
        set((state) => ({
          tasks: state.tasks.map((t) =>
            t.id === taskId
              ? {
                  ...t,
                  subtasks: t.subtasks.filter((s) => s.id !== subtaskId),
                  updatedAt: Date.now(),
                }
              : t,
          ),
        })),

      addComment: (taskId, authorId, content) =>
        set((state) => ({
          tasks: state.tasks.map((t) =>
            t.id === taskId
              ? {
                  ...t,
                  comments: [
                    ...(t.comments ?? []),
                    { id: crypto.randomUUID(), authorId, content, createdAt: Date.now() },
                  ],
                  updatedAt: Date.now(),
                }
              : t,
          ),
        })),

      deleteComment: (taskId, commentId) =>
        set((state) => ({
          tasks: state.tasks.map((t) =>
            t.id === taskId
              ? {
                  ...t,
                  comments: (t.comments ?? []).filter((c) => c.id !== commentId),
                  updatedAt: Date.now(),
                }
              : t,
          ),
        })),

      startTimer: (taskId) =>
        set((state) => ({
          tasks: state.tasks.map((t) =>
            t.id === taskId && !t.activeTimerStart
              ? { ...t, activeTimerStart: Date.now(), updatedAt: Date.now() }
              : t,
          ),
        })),

      stopTimer: (taskId) =>
        set((state) => ({
          tasks: state.tasks.map((t) => {
            if (t.id !== taskId || !t.activeTimerStart) return t;
            const entry = {
              id: crypto.randomUUID(),
              startTime: t.activeTimerStart,
              endTime: Date.now(),
            };
            const { activeTimerStart: _removed, ...rest } = t;
            return {
              ...rest,
              timeEntries: [...(rest.timeEntries ?? []), entry],
              updatedAt: Date.now(),
            } as Task;
          }),
        })),

      // ── Tags ──

      tags: DEFAULT_TAGS,

      addTag: (label, color) =>
        set((state) => ({
          tags: [...state.tags, { id: crypto.randomUUID(), label, color }],
        })),

      addTagToTask: (taskId, tagId) =>
        set((state) => ({
          tasks: state.tasks.map((t) =>
            t.id === taskId && !t.tags.includes(tagId)
              ? { ...t, tags: [...t.tags, tagId], updatedAt: Date.now() }
              : t,
          ),
        })),

      removeTagFromTask: (taskId, tagId) =>
        set((state) => ({
          tasks: state.tasks.map((t) =>
            t.id === taskId
              ? { ...t, tags: t.tags.filter((id) => id !== tagId), updatedAt: Date.now() }
              : t,
          ),
        })),

      // ── Members ──

      members: DEFAULT_MEMBERS,

      addMember: (name, color) =>
        set((state) => {
          const initials = name
            .split(' ')
            .slice(0, 2)
            .map((w) => w[0]?.toUpperCase() ?? '')
            .join('');
          return {
            members: [...state.members, { id: crypto.randomUUID(), name, color, initials }],
          };
        }),

      removeMember: (id) =>
        set((state) => ({
          members: state.members.filter((m) => m.id !== id),
          tasks: state.tasks.map((t) => ({
            ...t,
            assignees: (t.assignees ?? []).filter((a) => a !== id),
          })),
        })),

      // ── Spaces ──

      spaces: DEFAULT_SPACES,
      lists: DEFAULT_LISTS,

      addSpace: (name, color, icon) =>
        set((state) => ({
          spaces: [...state.spaces, { id: crypto.randomUUID(), name, color, icon }],
        })),

      deleteSpace: (id) =>
        set((state) => ({
          spaces: state.spaces.filter((s) => s.id !== id),
          lists: state.lists.filter((l) => l.spaceId !== id),
        })),

      addList: (name, spaceId) =>
        set((state) => ({
          lists: [...state.lists, { id: crypto.randomUUID(), name, spaceId }],
        })),

      deleteList: (id) =>
        set((state) => ({
          lists: state.lists.filter((l) => l.id !== id),
        })),

      // ── Goals ──

      goals: [],

      addGoal: ({ title, description, targetDate, color }) =>
        set((state) => ({
          goals: [
            ...state.goals,
            {
              id: crypto.randomUUID(),
              title,
              description,
              targetDate,
              progress: 0,
              color,
              linkedTaskIds: [],
              createdAt: Date.now(),
            },
          ],
        })),

      updateGoal: (id, updates) =>
        set((state) => ({
          goals: state.goals.map((g) => (g.id === id ? { ...g, ...updates } : g)),
        })),

      deleteGoal: (id) =>
        set((state) => ({
          goals: state.goals.filter((g) => g.id !== id),
        })),

      linkTaskToGoal: (goalId, taskId) =>
        set((state) => ({
          goals: state.goals.map((g) =>
            g.id === goalId && !g.linkedTaskIds.includes(taskId)
              ? { ...g, linkedTaskIds: [...g.linkedTaskIds, taskId] }
              : g,
          ),
        })),

      unlinkTaskFromGoal: (goalId, taskId) =>
        set((state) => ({
          goals: state.goals.map((g) =>
            g.id === goalId
              ? { ...g, linkedTaskIds: g.linkedTaskIds.filter((id) => id !== taskId) }
              : g,
          ),
        })),

      // ── UI ──

      filter: 'all',
      view: 'list',
      sort: 'order',
      search: '',
      activeTaskId: null,
      activeSpaceId: null,
      activeListId: null,
      activePage: 'dashboard',
      sidebarOpen: true,

      setFilter: (filter) => set({ filter }),
      setView: (view) => set({ view }),
      setSort: (sort) => set({ sort }),
      setSearch: (search) => set({ search }),
      setActiveTask: (activeTaskId) => set({ activeTaskId }),
      setActiveSpace: (activeSpaceId) => set({ activeSpaceId }),
      setActiveList: (activeListId) => set({ activeListId }),
      setActivePage: (activePage) => set({ activePage }),
      setSidebarOpen: (sidebarOpen) => set({ sidebarOpen }),

      commandPaletteOpen: false,
      setCommandPaletteOpen: (commandPaletteOpen) => set({ commandPaletteOpen }),

      selectedTaskIds: [],
      toggleTaskSelection: (id) =>
        set((state) => ({
          selectedTaskIds: state.selectedTaskIds.includes(id)
            ? state.selectedTaskIds.filter((s) => s !== id)
            : [...state.selectedTaskIds, id],
        })),
      clearSelection: () => set({ selectedTaskIds: [] }),
      setAllSelected: (selectedTaskIds) => set({ selectedTaskIds }),

      // ── Notifications ──

      notifications: [],

      addNotification: (n) =>
        set((state) => ({
          notifications: [
            { ...n, id: crypto.randomUUID(), createdAt: Date.now(), read: false },
            ...state.notifications,
          ].slice(0, 100),
        })),

      markNotificationRead: (id) =>
        set((state) => ({
          notifications: state.notifications.map((n) =>
            n.id === id ? { ...n, read: true } : n,
          ),
        })),

      markAllNotificationsRead: () =>
        set((state) => ({
          notifications: state.notifications.map((n) => ({ ...n, read: true })),
        })),

      clearNotifications: () => set({ notifications: [] }),

      // ── Settings ──

      settings: DEFAULT_SETTINGS,

      updateSettings: (updates) =>
        set((state) => ({ settings: { ...state.settings, ...updates } })),
    }),
    {
      name: 'tasks-store-v3',
      storage: zustandStorage,
      version: 3,
      migrate: (persistedState: unknown, version: number) => {
        const s = persistedState as Partial<TaskState>;
        const base = {
          ...s,
          notifications: s.notifications ?? [],
          settings:      s.settings ?? DEFAULT_SETTINGS,
          sort:          s.sort ?? 'order',
        };
        if (version < 2) {
          return {
            ...base,
            tasks: (s.tasks ?? []).map((t) => ({
              ...t,
              assignees:    (t as Task & { assignees?: string[] }).assignees    ?? [],
              comments:     (t as Task & { comments?: unknown[]  }).comments    ?? [],
              timeEntries:  (t as Task & { timeEntries?: unknown[] }).timeEntries ?? [],
            })),
            members:        DEFAULT_MEMBERS,
            spaces:         DEFAULT_SPACES,
            lists:          DEFAULT_LISTS,
            goals:          [],
            activeTaskId:   null,
            activeSpaceId:  null,
            activeListId:   null,
            activePage:     'dashboard' as AppPage,
            sidebarOpen:    true,
          };
        }
        return { ...base, activePage: (base.activePage ?? 'dashboard') as AppPage };
      },
    },
  ),
);


