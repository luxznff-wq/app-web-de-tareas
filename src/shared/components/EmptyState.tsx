import { ClipboardList } from 'lucide-react';

interface EmptyStateProps {
  message?: string;
}

export function EmptyState({ message = 'No hay tareas aquí todavía.' }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center gap-3 py-16 text-neutral-300 dark:text-neutral-600">
      <ClipboardList size={48} strokeWidth={1.5} />
      <p className="text-sm">{message}</p>
    </div>
  );
}
