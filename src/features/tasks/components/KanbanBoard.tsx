import { useState } from 'react';
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  closestCorners,
  useSensor,
  useSensors,
  useDroppable,
} from '@dnd-kit/core';
import type { DragStartEvent, DragEndEvent } from '@dnd-kit/core';
import {
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { useShallow } from 'zustand/react/shallow';
import {
  useTaskStore,
  selectPendingTasks,
  selectInProgressTasks,
  selectReviewTasks,
  selectCompletedTasks,
} from '../../../store';
import { TaskCard } from './TaskCard';
import { cn } from '../../../utils';
import type { Task, TaskStatus } from '../../../types';

// ─── Column configuration ─────────────────────────────────────────────────────

const COLUMNS: { id: TaskStatus; label: string; dot: string; ring: string }[] = [
  { id: 'pending',      label: 'Pendiente',    dot: 'bg-neutral-400',  ring: 'border-neutral-200 dark:border-neutral-700/60' },
  { id: 'in-progress',  label: 'En Progreso',  dot: 'bg-blue-500',     ring: 'border-blue-200 dark:border-blue-800/50' },
  { id: 'review',       label: 'En Revisión',  dot: 'bg-amber-500',    ring: 'border-amber-200 dark:border-amber-800/50' },
  { id: 'completed',    label: 'Completado',   dot: 'bg-emerald-500',  ring: 'border-emerald-200 dark:border-emerald-800/50' },
];

// ─── Single column ────────────────────────────────────────────────────────────

function KanbanColumn({
  col,
  tasks,
}: {
  col: (typeof COLUMNS)[number];
  tasks: Task[];
}) {
  const { setNodeRef, isOver } = useDroppable({ id: col.id });

  return (
    <div
      className={cn(
        'flex flex-col rounded-xl border min-h-[360px] transition-colors duration-150',
        isOver
          ? 'bg-violet-50/60 dark:bg-violet-900/10 border-violet-300 dark:border-violet-700'
          : `bg-neutral-50/80 dark:bg-neutral-800/40 ${col.ring}`,
      )}
    >
      {/* Header */}
      <div className={cn('flex items-center justify-between px-3 py-2.5 border-b', col.ring)}>
        <div className="flex items-center gap-2">
          <span className={cn('w-2 h-2 rounded-full shrink-0', col.dot)} />
          <span className="text-xs font-semibold text-neutral-700 dark:text-neutral-300">
            {col.label}
          </span>
        </div>
        <span className="tabular-nums text-xs text-neutral-400">{tasks.length}</span>
      </div>

      {/* Cards */}
      <div ref={setNodeRef} className="flex flex-col gap-2 p-2 flex-1">
        <SortableContext items={tasks.map((t) => t.id)} strategy={verticalListSortingStrategy}>
          {tasks.length === 0 ? (
            <div className="flex-1 flex items-center justify-center py-10 text-xs text-neutral-400 dark:text-neutral-600 border-2 border-dashed border-neutral-200 dark:border-neutral-700/40 rounded-lg">
              Arrastra aquí
            </div>
          ) : (
            tasks.map((t) => <TaskCard key={t.id} task={t} compact />)
          )}
        </SortableContext>
      </div>
    </div>
  );
}

// ─── KanbanBoard ──────────────────────────────────────────────────────────────

export function KanbanBoard() {
  const allTasks   = useTaskStore((s) => s.tasks);
  const pending    = useTaskStore(useShallow(selectPendingTasks));
  const inProgress = useTaskStore(useShallow(selectInProgressTasks));
  const review     = useTaskStore(useShallow(selectReviewTasks));
  const completed  = useTaskStore(useShallow(selectCompletedTasks));

  const setTaskStatus = useTaskStore((s) => s.setTaskStatus);
  const reorderTasks  = useTaskStore((s) => s.reorderTasks);

  const [activeTask, setActiveTask] = useState<Task | null>(null);

  const taskMap: Record<TaskStatus, Task[]> = {
    pending,
    'in-progress': inProgress,
    review,
    completed,
  };

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const handleDragStart = ({ active }: DragStartEvent) => {
    setActiveTask(allTasks.find((t) => t.id === active.id) ?? null);
  };

  const handleDragEnd = ({ active, over }: DragEndEvent) => {
    setActiveTask(null);
    if (!over || active.id === over.id) return;

    const activeId = String(active.id);
    const overId   = String(over.id);
    const STATUSES: string[] = ['pending', 'in-progress', 'review', 'completed'];

    const sourceTask = allTasks.find((t) => t.id === activeId);
    if (!sourceTask) return;

    const targetStatus: TaskStatus = STATUSES.includes(overId)
      ? (overId as TaskStatus)
      : (allTasks.find((t) => t.id === overId)?.status ?? sourceTask.status);

    if (sourceTask.status !== targetStatus) {
      setTaskStatus(activeId, targetStatus);
    } else if (!STATUSES.includes(overId)) {
      reorderTasks(activeId, overId);
    }
  };

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
      onDragCancel={() => setActiveTask(null)}
    >
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {COLUMNS.map((col) => (
          <KanbanColumn key={col.id} col={col} tasks={taskMap[col.id]} />
        ))}
      </div>

      <DragOverlay dropAnimation={{ duration: 180, easing: 'ease' }}>
        {activeTask ? <TaskCard task={activeTask} overlay compact /> : null}
      </DragOverlay>
    </DndContext>
  );
}
