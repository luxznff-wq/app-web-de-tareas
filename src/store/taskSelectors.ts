import type { TaskState } from './useTaskStore';
import type { FilterType, SortType, Task } from '../types';

// ─── Sort helper ──────────────────────────────────────────────────────────────

const PRIORITY_ORDER: Record<string, number> = {
  urgent: 0, high: 1, normal: 2, low: 3, none: 4,
};

function applySort(tasks: Task[], sort: SortType): Task[] {
  const arr = [...tasks];
  switch (sort) {
    case 'priority':  return arr.sort((a, b) => PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority]);
    case 'dueDate':   return arr.sort((a, b) => (a.dueDate ?? Infinity) - (b.dueDate ?? Infinity));
    case 'title':     return arr.sort((a, b) => a.title.localeCompare(b.title));
    case 'createdAt': return arr.sort((a, b) => b.createdAt - a.createdAt);
    case 'status': {
      const S: Record<string, number> = { pending: 0, 'in-progress': 1, review: 2, completed: 3 };
      return arr.sort((a, b) => S[a.status] - S[b.status]);
    }
    default: return arr.sort((a, b) => a.order - b.order);
  }
}

export const selectAllTasks = (s: TaskState) =>
  applySort(s.tasks, s.sort);

export const selectFilteredTasks = (s: TaskState) => {
  const byList = s.activeListId
    ? s.tasks.filter((t) => t.listId === s.activeListId)
    : s.tasks;
  const byFilter = s.filter === 'all' ? byList : byList.filter((t) => t.status === s.filter);
  const bySearch = !s.search.trim()
    ? byFilter
    : byFilter.filter((t) => {
        const q = s.search.toLowerCase();
        return t.title.toLowerCase().includes(q) || (t.description ?? '').toLowerCase().includes(q);
      });
  return applySort(bySearch, s.sort);
};

export const selectTaskCounts = (s: TaskState): Record<FilterType, number> => {
  const base = s.activeListId
    ? s.tasks.filter((t) => t.listId === s.activeListId)
    : s.tasks;
  return {
    all:           base.length,
    pending:       base.filter((t) => t.status === 'pending').length,
    'in-progress': base.filter((t) => t.status === 'in-progress').length,
    review:        base.filter((t) => t.status === 'review').length,
    completed:     base.filter((t) => t.status === 'completed').length,
  };
};

export const selectHasCompleted = (s: TaskState) =>
  s.tasks.some((t) => t.status === 'completed');

// ─── Per-status selectors for KanbanBoard ────────────────────────────────────
const baseKanban = (s: TaskState) =>
  s.activeListId ? s.tasks.filter((t) => t.listId === s.activeListId) : s.tasks;

export const selectPendingTasks = (s: TaskState) =>
  baseKanban(s).filter((t) => t.status === 'pending').sort((a, b) => a.order - b.order);

export const selectInProgressTasks = (s: TaskState) =>
  baseKanban(s).filter((t) => t.status === 'in-progress').sort((a, b) => a.order - b.order);

export const selectReviewTasks = (s: TaskState) =>
  baseKanban(s).filter((t) => t.status === 'review').sort((a, b) => a.order - b.order);

export const selectCompletedTasks = (s: TaskState) =>
  baseKanban(s).filter((t) => t.status === 'completed').sort((a, b) => a.order - b.order);

// ─── Goal progress (auto-calculated from linked tasks) ───────────────────────
export const selectGoalProgress = (goalId: string) => (s: TaskState) => {
  const goal = s.goals.find((g) => g.id === goalId);
  if (!goal) return 0;
  if (goal.linkedTaskIds.length === 0) return goal.progress;
  const linked = s.tasks.filter((t) => goal.linkedTaskIds.includes(t.id));
  if (linked.length === 0) return goal.progress;
  const done = linked.filter((t) => t.status === 'completed').length;
  return Math.round((done / linked.length) * 100);
};

// ─── Dashboard selectors ──────────────────────────────────────────────────────

const DAY_MS = 86_400_000;

export const selectOverdueTasks = (s: TaskState) => {
  const now = Date.now();
  return s.tasks.filter((t) => t.dueDate && t.dueDate < now && t.status !== 'completed');
};

export const selectDueTodayTasks = (s: TaskState) => {
  const now = Date.now();
  const endOfDay = new Date();
  endOfDay.setHours(23, 59, 59, 999);
  return s.tasks.filter(
    (t) => t.dueDate && t.dueDate >= now && t.dueDate <= endOfDay.getTime() && t.status !== 'completed',
  );
};

export const selectDueSoonTasks = (s: TaskState) => {
  const days = s.settings?.dueSoonDays ?? 3;
  const now = Date.now();
  const endOfDay = new Date();
  endOfDay.setHours(23, 59, 59, 999);
  const horizon = now + days * DAY_MS;
  return s.tasks.filter(
    (t) => t.dueDate && t.dueDate > endOfDay.getTime() && t.dueDate <= horizon && t.status !== 'completed',
  );
};

export const selectRecentActivity = (s: TaskState) =>
  [...s.tasks].sort((a, b) => b.updatedAt - a.updatedAt).slice(0, 8);

export const selectUnreadCount = (s: TaskState) =>
  s.notifications.filter((n) => !n.read).length;

// ─── Time tracking helpers ────────────────────────────────────────────────────

export const selectTotalTrackedMs = (s: TaskState) =>
  s.tasks.reduce((acc, t) => {
    const completed = t.timeEntries.reduce((sum, e) => {
      if (!e.endTime) return sum;
      return sum + (e.endTime - e.startTime);
    }, 0);
    const running = t.activeTimerStart ? Date.now() - t.activeTimerStart : 0;
    return acc + completed + running;
  }, 0);
