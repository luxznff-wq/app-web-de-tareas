# App de Tareas

Aplicación de gestión de tareas completa construida con React, TypeScript y Tailwind CSS.

## Características

- **Múltiples vistas** — Lista, Tablero Kanban, Calendario, Gantt y Matriz de Eisenhower
- **Dashboard** — Estadísticas en tiempo real: tareas pendientes, vencidas, tiempo total trabajado y actividad reciente
- **Gestión de tareas** — Prioridades, fechas límite, subtareas, etiquetas, asignados y comentarios
- **Bandeja de entrada** — Captura rápida de tareas sin clasificar
- **Metas y objetivos** — Seguimiento de metas con progreso visual
- **Reportes** — Análisis de productividad y tiempo
- **Temporizador Pomodoro** — Sesiones de trabajo con pausas automáticas (25/5/15 min)
- **Temporizador por tarea** — Registro de tiempo trabajado por tarea
- **Modo oscuro / claro** — Tema persistente
- **Paleta de comandos** — Navegación rápida con `Ctrl+K`
- **Atajos de teclado** — Acciones comunes desde el teclado
- **Equipos** — Gestión de miembros y asignación de tareas
- **Persistencia local** — Los datos se guardan en `localStorage`

## Tecnologías

- [React 19](https://react.dev/) + [TypeScript](https://www.typescriptlang.org/)
- [Vite](https://vitejs.dev/) — bundler y servidor de desarrollo
- [Zustand](https://zustand-demo.pmnd.rs/) — gestión de estado global
- [Tailwind CSS](https://tailwindcss.com/) — estilos utilitarios
- [dnd-kit](https://dndkit.com/) — drag & drop para Kanban y listas
- [Lucide React](https://lucide.dev/) — iconos

## Instalación y uso

```bash
# Instalar dependencias
npm install

# Iniciar servidor de desarrollo
npm run dev

# Compilar para producción
npm run build

# Vista previa del build
npm run preview
```
