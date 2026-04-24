import { Bell, AlertTriangle, Clock, CheckCircle2, MessageSquare, Trash2, CheckCheck } from 'lucide-react';
import { useShallow } from 'zustand/react/shallow';
import { useTaskStore, selectOverdueTasks, selectDueTodayTasks, selectDueSoonTasks } from '../../../store';
import { cn } from '../../../utils';
import type { AppNotification } from '../../../types';

// ─── Helpers ──────────────────────────────────────────────────────────────────

function relTime(ts: number) {
  const diff = Date.now() - ts;
  const min = Math.floor(diff / 60_000);
  if (min < 1) return 'ahora';
  if (min < 60) return `${min}m`;
  const h = Math.floor(min / 60);
  if (h < 24) return `${h}h`;
  return `${Math.floor(h / 24)}d`;
}

function fmtDate(ts: number) {
  return new Date(ts).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });
}

const KIND_ICON: Record<AppNotification['kind'], React.ElementType> = {
  overdue: AlertTriangle,
  'due-today': Clock,
  'due-soon': Clock,
  comment: MessageSquare,
  'status-change': CheckCircle2,
};

const KIND_COLOR: Record<AppNotification['kind'], string> = {
  overdue: 'bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400',
  'due-today': 'bg-amber-100 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400',
  'due-soon': 'bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400',
  comment: 'bg-violet-100 dark:bg-violet-900/30 text-violet-600 dark:text-violet-400',
  'status-change': 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400',
};

// ─── TaskAlert row ────────────────────────────────────────────────────────────

function TaskAlert({
  kind, title, date, onClick,
}: { kind: 'overdue' | 'due-today' | 'due-soon'; title: string; date: number; onClick: () => void }) {
  const Icon = KIND_ICON[kind];
  return (
    <button
      onClick={onClick}
      className="group flex w-full items-start gap-3 rounded-xl p-3 hover:bg-neutral-50 dark:hover:bg-neutral-800/50 transition-colors text-left"
    >
      <span className={cn('rounded-lg p-1.5 shrink-0', KIND_COLOR[kind])}>
        <Icon size={14} />
      </span>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-neutral-800 dark:text-neutral-200 truncate">{title}</p>
        <p className="text-xs text-neutral-400 mt-0.5">
          {kind === 'overdue' ? 'Venció el ' : kind === 'due-today' ? 'Vence hoy · ' : 'Vence el '}
          {fmtDate(date)}
        </p>
      </div>
    </button>
  );
}

// ─── NotificationRow ──────────────────────────────────────────────────────────

function NotifRow({ n, onRead, onOpen }: {
  n: AppNotification;
  onRead: () => void;
  onOpen: () => void;
}) {
  const Icon = KIND_ICON[n.kind];
  return (
    <div
      className={cn(
        'group flex items-start gap-3 rounded-xl p-3 transition-colors',
        n.read ? 'opacity-60' : 'bg-violet-50/50 dark:bg-violet-900/10',
      )}
    >
      <span className={cn('rounded-lg p-1.5 shrink-0 mt-0.5', KIND_COLOR[n.kind])}>
        <Icon size={14} />
      </span>
      <div className="flex-1 min-w-0">
        <p className="text-sm text-neutral-700 dark:text-neutral-300">{n.message}</p>
        <p className="text-xs text-neutral-400 mt-0.5">{relTime(n.createdAt)}</p>
      </div>
      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
        {!n.read && (
          <button onClick={onRead} title="Marcar leída" className="p-1 rounded text-neutral-400 hover:text-violet-500 transition-colors">
            <CheckCheck size={14} />
          </button>
        )}
        {n.taskId && (
          <button onClick={onOpen} title="Abrir tarea" className="p-1 rounded text-neutral-400 hover:text-violet-500 transition-colors">
            ↗
          </button>
        )}
      </div>
      {!n.read && <span className="h-2 w-2 rounded-full bg-violet-500 shrink-0 mt-1.5" />}
    </div>
  );
}

// ─── InboxView ────────────────────────────────────────────────────────────────

export function InboxView() {
  const notifications    = useTaskStore((s) => s.notifications);
  const markRead         = useTaskStore((s) => s.markNotificationRead);
  const markAllRead      = useTaskStore((s) => s.markAllNotificationsRead);
  const clearAll         = useTaskStore((s) => s.clearNotifications);
  const setActiveTask    = useTaskStore((s) => s.setActiveTask);

  const overdue  = useTaskStore(useShallow(selectOverdueTasks));
  const dueToday = useTaskStore(useShallow(selectDueTodayTasks));
  const dueSoon  = useTaskStore(useShallow(selectDueSoonTasks));

  const unread = notifications.filter((n) => !n.read).length;

  const totalAlerts = overdue.length + dueToday.length + dueSoon.length;

  return (
    <div className="space-y-6 max-w-2xl">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Bell size={20} className="text-violet-500" />
          <h2 className="text-lg font-bold text-neutral-900 dark:text-neutral-100">Bandeja de entrada</h2>
          {unread > 0 && (
            <span className="rounded-full bg-violet-500 text-white text-xs font-bold px-2 py-0.5">{unread}</span>
          )}
        </div>
        <div className="flex items-center gap-2">
          {unread > 0 && (
            <button
              onClick={markAllRead}
              className="text-xs text-violet-600 dark:text-violet-400 hover:underline"
            >
              Marcar todo leído
            </button>
          )}
          {notifications.length > 0 && (
            <button
              onClick={clearAll}
              className="flex items-center gap-1 text-xs text-neutral-400 hover:text-red-500 transition-colors"
            >
              <Trash2 size={12} /> Limpiar
            </button>
          )}
        </div>
      </div>

      {/* Task alerts (derived from tasks) */}
      {totalAlerts > 0 && (
        <div className="rounded-2xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800/60 overflow-hidden">
          <div className="px-5 py-3 border-b border-neutral-100 dark:border-neutral-700">
            <h3 className="text-sm font-semibold text-neutral-700 dark:text-neutral-300">
              Alertas de fechas
              <span className="ml-2 rounded-full bg-neutral-100 dark:bg-neutral-700 text-neutral-600 dark:text-neutral-400 text-xs px-2 py-0.5">{totalAlerts}</span>
            </h3>
          </div>
          <div className="p-2 space-y-0.5">
            {overdue.map((t) => (
              <TaskAlert key={t.id} kind="overdue" title={t.title} date={t.dueDate!} onClick={() => setActiveTask(t.id)} />
            ))}
            {dueToday.map((t) => (
              <TaskAlert key={t.id} kind="due-today" title={t.title} date={t.dueDate!} onClick={() => setActiveTask(t.id)} />
            ))}
            {dueSoon.map((t) => (
              <TaskAlert key={t.id} kind="due-soon" title={t.title} date={t.dueDate!} onClick={() => setActiveTask(t.id)} />
            ))}
          </div>
        </div>
      )}

      {/* Stored notifications */}
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800/60 overflow-hidden">
        <div className="px-5 py-3 border-b border-neutral-100 dark:border-neutral-700">
          <h3 className="text-sm font-semibold text-neutral-700 dark:text-neutral-300">
            Notificaciones
            {unread > 0 && (
              <span className="ml-2 rounded-full bg-violet-500 text-white text-xs px-2 py-0.5">{unread} nueva{unread > 1 ? 's' : ''}</span>
            )}
          </h3>
        </div>
        <div className="p-2">
          {notifications.length === 0 ? (
            <div className="py-12 text-center">
              <Bell size={32} className="mx-auto text-neutral-200 dark:text-neutral-700 mb-2" />
              <p className="text-sm text-neutral-400">Todo al día — no hay notificaciones</p>
            </div>
          ) : (
            <div className="space-y-0.5">
              {notifications.map((n) => (
                <NotifRow
                  key={n.id}
                  n={n}
                  onRead={() => markRead(n.id)}
                  onOpen={() => n.taskId && setActiveTask(n.taskId)}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
