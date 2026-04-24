import { useEffect } from 'react';
import { useTaskStore } from '../../store';

export function useKeyboardShortcuts() {
  const setActivePage          = useTaskStore((s) => s.setActivePage);
  const setView                = useTaskStore((s) => s.setView);
  const setActiveTask          = useTaskStore((s) => s.setActiveTask);
  const setCommandPaletteOpen  = useTaskStore((s) => s.setCommandPaletteOpen);
  const clearSelection         = useTaskStore((s) => s.clearSelection);
  const activeTaskId           = useTaskStore((s) => s.activeTaskId);
  const activePage             = useTaskStore((s) => s.activePage);
  const commandPaletteOpen     = useTaskStore((s) => s.commandPaletteOpen);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      // Ctrl+K / Cmd+K → command palette (always intercept)
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        setCommandPaletteOpen(!commandPaletteOpen);
        return;
      }

      const tag = (e.target as HTMLElement).tagName;
      const isTyping = tag === 'INPUT' || tag === 'TEXTAREA' || (e.target as HTMLElement).isContentEditable;

      // Esc always works
      if (e.key === 'Escape') {
        if (commandPaletteOpen) { setCommandPaletteOpen(false); return; }
        if (activeTaskId) setActiveTask(null);
        clearSelection();
        return;
      }

      if (isTyping) return;

      switch (e.key) {
        case 'd': case 'D': setActivePage('dashboard'); break;
        case 't': case 'T': setActivePage('tasks'); break;
        case 'g': case 'G': setActivePage('goals'); break;
        case 'i': case 'I': setActivePage('inbox'); break;
        case 'r': case 'R': setActivePage('reports'); break;
        case 's': case 'S': setActivePage('settings'); break;
        case 'l': case 'L':
          if (activePage === 'tasks') setView('list');
          break;
        case 'k': case 'K':
          if (activePage === 'tasks') setView('board');
          break;
        case 'c': case 'C':
          if (activePage === 'tasks') setView('calendar');
          break;
        case 'n': case 'N': {
          // Focus the new task input
          const input = document.querySelector<HTMLInputElement>('input[placeholder="Nueva tarea..."]');
          input?.focus();
          break;
        }
        case '/': {
          e.preventDefault();
          const search = document.querySelector<HTMLInputElement>('input[placeholder="Buscar tareas…"]');
          search?.focus();
          break;
        }
      }
    };

    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [activeTaskId, activePage, commandPaletteOpen, setActivePage, setView, setActiveTask, setCommandPaletteOpen, clearSelection]);
}
