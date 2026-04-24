import { useState } from 'react';
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import type { DragStartEvent, DragEndEvent } from '@dnd-kit/core';
import {
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { Trash2, Check, X, CheckSquare, Square } from 'lucide-react';
import { useShallow } from 'zustand/react/shallow';
import {
  useTaskStore,
  selectFilteredTasks,
  selectTaskCounts,
  selectHasCompleted,
} from '../../../store';
import { Button, EmptyState } from '../../../shared/components';
import { TaskCard } from './TaskCard';
import type { Task } from '../../../types';

const EMPTY_MESSAGES: Record<string, string> = {
  all:          'No hay tareas todavia. Añade una arriba.',
  pending:      'No hay tareas pendientes. ¡Bien hecho!',
  'in-progress': 'No hay tareas en progreso.',
  completed:    'No hay tareas completadas aun.',
};

export function TaskList() {
  const filteredTasks = useTaskStore(useShallow(selectFilteredTasks));
  const counts = useTaskStore(useShallow(selectTaskCounts));
  const filter = useTaskStore((s) => s.filter);
  const reorderTasks  = useTaskStore((s) => s.reorderTasks);
  const clearCompleted = useTaskStore((s) => s.clearCompleted);
  const hasCompleted   = useTaskStore(selectHasCompleted);
  const setTaskStatus  = useTaskStore((s) => s.setTaskStatus);
  const deleteTask     = useTaskStore((s) => s.deleteTask);
  const selectionCount = useTaskStore((s) => s.selectedTaskIds.length);
  const clearSelection = useTaskStore((s) => s.clearSelection);
  const setAllSelected = useTaskStore((s) => s.setAllSelected);

  const [activeTask, setActiveTask] = useState<Task | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const handleDragStart = ({ active }: DragStartEvent) => {
    const task = filteredTasks.find((t) => t.id === active.id) ?? null;
    setActiveTask(task);
  };

  const handleDragEnd = ({ active, over }: DragEndEvent) => {
    setActiveTask(null);
    if (over && active.id !== over.id) {
      reorderTasks(String(active.id), String(over.id));
    }
  };

  const handleDragCancel = () => setActiveTask(null);

  const handleBulkComplete = () => {
    const ids = useTaskStore.getState().selectedTaskIds;
    ids.forEach((id) => setTaskStatus(id, 'completed'));
    clearSelection();
  };

  const handleBulkDelete = () => {
    const ids = useTaskStore.getState().selectedTaskIds;
    ids.forEach((id) => deleteTask(id));
    clearSelection();
  };

  const handleSelectAll = () => {
    if (selectionCount === filteredTasks.length) {
      clearSelection();
    } else {
      setAllSelected(filteredTasks.map((t) => t.id));
    }
  };

  return (
    <div className="space-y-4">
      {/* ── Progress bar + select-all ── */}
      {counts.all > 0 && (
        <div className="space-y-1.5">
          <div className="flex justify-between tabular-nums text-xs text-neutral-400 dark:text-neutral-600">
            <span>
              {counts.pending} {counts.pending === 1 ? 'pendiente' : 'pendientes'}
              {' · '}
              {counts.completed} completada{counts.completed !== 1 && 's'}
            </span>
            <div className="flex items-center gap-2">
              {selectionCount > 0 && (
                <span className="text-violet-600 dark:text-violet-400 font-medium">
                  {selectionCount} seleccionada{selectionCount !== 1 && 's'}
                </span>
              )}
              <button
                onClick={handleSelectAll}
                className="flex items-center gap-1 text-neutral-400 hover:text-violet-500 dark:hover:text-violet-400 transition-colors"
                title={selectionCount === filteredTasks.length ? 'Deseleccionar todo' : 'Seleccionar todo'}
              >
                {selectionCount === filteredTasks.length && filteredTasks.length > 0
                  ? <CheckSquare size={12} />
                  : <Square size={12} />
                }
                Seleccionar
              </button>
              <span>{Math.round((counts.completed / counts.all) * 100)}%</span>
            </div>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-neutral-200 dark:bg-neutral-700/60">
            <div
              className="h-full rounded-full bg-gradient-to-r from-violet-500 to-emerald-500 transition-[width] duration-500 ease-out"
              style={{ width: `${(counts.completed / counts.all) * 100}%` }}
            />
          </div>
        </div>
      )}

      {/* ── All-done celebration ── */}
      {counts.all > 0 && counts.completed === counts.all && (
        <div className="flex flex-col items-center gap-1 rounded-xl border border-emerald-200 dark:border-emerald-800/40 bg-emerald-50 dark:bg-emerald-900/20 py-5">
          <span className="text-2xl" role="img" aria-label="celebración">🎉</span>
          <p className="text-sm font-semibold text-emerald-700 dark:text-emerald-400">¡Todas las tareas completadas!</p>
          <p className="text-xs text-emerald-600/60 dark:text-emerald-500/50">Gran trabajo hoy</p>
        </div>
      )}

      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
        onDragCancel={handleDragCancel}
      >
        {filteredTasks.length === 0 ? (
          <EmptyState message={EMPTY_MESSAGES[filter]} />
        ) : (
          <SortableContext items={filteredTasks.map((t) => t.id)} strategy={verticalListSortingStrategy}>
            <div className="flex flex-col gap-2">
              {filteredTasks.map((task) => (
                <TaskCard key={task.id} task={task} />
              ))}
            </div>
          </SortableContext>
        )}

        <DragOverlay dropAnimation={{ duration: 180, easing: 'ease' }}>
          {activeTask ? <TaskCard task={activeTask} overlay /> : null}
        </DragOverlay>
      </DndContext>

      {hasCompleted && (
        <div className="flex justify-end">
          <Button variant="danger" size="sm" onClick={clearCompleted}>
            <Trash2 size={13} />
            Limpiar completadas
          </Button>
        </div>
      )}

      {/* ── Bulk action bar ── */}
      {selectionCount > 0 && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-neutral-900 dark:bg-neutral-100 shadow-2xl shadow-black/30 border border-neutral-700 dark:border-neutral-300 animate-slide-in-right">
          <span className="text-sm font-semibold text-white dark:text-neutral-900 tabular-nums">
            {selectionCount} seleccionada{selectionCount !== 1 && 's'}
          </span>
          <div className="w-px h-4 bg-neutral-600 dark:bg-neutral-400 mx-1" />
          <button
            onClick={handleBulkComplete}
            className="flex items-center gap-1.5 text-xs font-medium px-2.5 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-600 text-white transition-colors"
          >
            <Check size={12} /> Completar
          </button>
          <button
            onClick={handleBulkDelete}
            className="flex items-center gap-1.5 text-xs font-medium px-2.5 py-1.5 rounded-lg bg-red-500 hover:bg-red-600 text-white transition-colors"
          >
            <Trash2 size={12} /> Eliminar
          </button>
          <div className="w-px h-4 bg-neutral-600 dark:bg-neutral-400 mx-1" />
          <button
            onClick={clearSelection}
            className="flex items-center gap-1 text-xs text-neutral-300 dark:text-neutral-600 hover:text-white dark:hover:text-neutral-900 transition-colors"
          >
            <X size={12} /> Cancelar
          </button>
        </div>
      )}
    </div>
  );
}
