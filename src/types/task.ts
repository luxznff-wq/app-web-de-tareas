// ─── Domain types ──────────────────────────────────────────────────────────

export type TaskStatus = 'pending' | 'in-progress' | 'review' | 'completed';
export type Priority   = 'urgent' | 'high' | 'normal' | 'low' | 'none';
export type FilterType = 'all' | 'pending' | 'in-progress' | 'review' | 'completed';
export type ViewType      = 'list' | 'board' | 'calendar' | 'gantt' | 'matrix';
export type PomodoroPhase = 'work' | 'short-break' | 'long-break';
export type AppPage    = 'dashboard' | 'tasks' | 'goals' | 'members' | 'reports' | 'inbox' | 'settings';
export type SortType   = 'order' | 'priority' | 'dueDate' | 'title' | 'createdAt' | 'status';

export interface Tag {
  id: string;
  label: string;
  color: string; // hex color string
}

export interface Member {
  id: string;
  name: string;
  color: string;   // background hex for avatar
  initials: string;
}

export interface Subtask {
  id: string;
  title: string;
  completed: boolean;
}

export interface Comment {
  id: string;
  authorId: string; // Member ID
  content: string;
  createdAt: number;
}

export interface TimeEntry {
  id: string;
  startTime: number;
  endTime?: number; // undefined = currently running
}

export interface Task {
  id: string;
  title: string;
  description?: string;
  status: TaskStatus;
  priority: Priority;
  dueDate?: number;         // unix ms
  tags: string[];           // Tag IDs
  subtasks: Subtask[];
  assignees: string[];      // Member IDs
  comments: Comment[];
  timeEntries: TimeEntry[];
  activeTimerStart?: number; // timestamp when timer is running
  listId?: string;
  createdAt: number;
  updatedAt: number;
  order: number;
}

// ─── Hierarchy ────────────────────────────────────────────────────────────────

export interface Space {
  id: string;
  name: string;
  color: string;
  icon: string; // emoji
}

export interface TaskList {
  id: string;
  name: string;
  spaceId: string;
}

// ─── Goals ────────────────────────────────────────────────────────────────────

export interface Goal {
  id: string;
  title: string;
  description?: string;
  targetDate?: number;
  progress: number; // 0–100
  color: string;
  linkedTaskIds: string[];
  createdAt: number;
}

// ─── Notifications ───────────────────────────────────────────────────────────

export type NotificationKind = 'overdue' | 'due-today' | 'due-soon' | 'comment' | 'status-change';

export interface AppNotification {
  id: string;
  kind: NotificationKind;
  taskId?: string;
  taskTitle?: string;
  message: string;
  read: boolean;
  createdAt: number;
}

// ─── Settings ────────────────────────────────────────────────────────────────

export interface AppSettings {
  dueSoonDays: number;        // warn N days before due
  defaultPriority: Priority;
  defaultView: ViewType;
  weekStartsMonday: boolean;
  compactMode: boolean;
  showCompletedTasks: boolean;
  accentColor: string;        // hex
}

// ─── Input types ──────────────────────────────────────────────────────────────

export interface CreateTaskInput {
  title: string;
  description?: string;
  priority?: Priority;
  dueDate?: number;
  assignees?: string[];
  listId?: string;
}

export interface UpdateTaskInput {
  title?: string;
  description?: string;
  status?: TaskStatus;
  priority?: Priority;
  dueDate?: number;
  assignees?: string[];
  listId?: string;
}
