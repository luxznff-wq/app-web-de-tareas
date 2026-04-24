import { useState } from 'react';
import { Settings, Palette, Bell, Layout, Database, ChevronRight, Trash2, Download, Upload } from 'lucide-react';
import { useTaskStore } from '../../../store';
import { cn } from '../../../utils';
import type { ViewType, Priority } from '../../../types';

// ─── Section wrapper ──────────────────────────────────────────────────────────

function Section({ title, icon: Icon, children }: { title: string; icon: React.ElementType; children: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800/60 overflow-hidden">
      <div className="flex items-center gap-2 px-5 py-4 border-b border-neutral-100 dark:border-neutral-700">
        <Icon size={16} className="text-violet-500" />
        <h3 className="font-semibold text-neutral-800 dark:text-neutral-200">{title}</h3>
      </div>
      <div className="divide-y divide-neutral-100 dark:divide-neutral-700">
        {children}
      </div>
    </div>
  );
}

// ─── Setting row ──────────────────────────────────────────────────────────────

function SettingRow({ label, sub, children }: { label: string; sub?: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 px-5 py-3.5">
      <div>
        <p className="text-sm font-medium text-neutral-700 dark:text-neutral-300">{label}</p>
        {sub && <p className="text-xs text-neutral-400 mt-0.5">{sub}</p>}
      </div>
      {children}
    </div>
  );
}

// ─── Toggle ───────────────────────────────────────────────────────────────────

function Toggle({ value, onChange }: { value: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      role="switch"
      aria-checked={value}
      onClick={() => onChange(!value)}
      className={cn(
        'relative inline-flex h-6 w-11 shrink-0 rounded-full border-2 border-transparent transition-colors duration-200',
        value ? 'bg-violet-500' : 'bg-neutral-200 dark:bg-neutral-600',
      )}
    >
      <span
        className={cn(
          'pointer-events-none inline-block h-5 w-5 rounded-full bg-white shadow-md ring-0 transition-transform duration-200',
          value ? 'translate-x-5' : 'translate-x-0',
        )}
      />
    </button>
  );
}

// ─── Accent color picker ──────────────────────────────────────────────────────

const ACCENT_COLORS = [
  { label: 'Violeta',  color: '#8b5cf6' },
  { label: 'Azul',     color: '#3b82f6' },
  { label: 'Rosa',     color: '#ec4899' },
  { label: 'Verde',    color: '#10b981' },
  { label: 'Naranja',  color: '#f97316' },
  { label: 'Rojo',     color: '#ef4444' },
  { label: 'Cian',     color: '#06b6d4' },
  { label: 'Lima',     color: '#84cc16' },
];

// ─── SettingsView ─────────────────────────────────────────────────────────────

export function SettingsView() {
  const settings       = useTaskStore((s) => s.settings);
  const updateSettings = useTaskStore((s) => s.updateSettings);
  const tasks          = useTaskStore((s) => s.tasks);
  const clearCompleted = useTaskStore((s) => s.clearCompleted);

  const [imported, setImported] = useState(false);

  const handleExport = () => {
    const data = JSON.stringify({ tasks, exportedAt: new Date().toISOString() }, null, 2);
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `taskflow-export-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <div className="flex items-center gap-2">
        <Settings size={20} className="text-violet-500" />
        <h2 className="text-lg font-bold text-neutral-900 dark:text-neutral-100">Configuración</h2>
      </div>

      {/* Appearance */}
      <Section title="Apariencia" icon={Palette}>
        <SettingRow label="Color de acento" sub="Color principal de la interfaz">
          <div className="flex items-center gap-1.5">
            {ACCENT_COLORS.map(({ color }) => (
              <button
                key={color}
                title={color}
                onClick={() => updateSettings({ accentColor: color })}
                className={cn(
                  'h-6 w-6 rounded-full border-2 transition-transform hover:scale-110',
                  settings.accentColor === color
                    ? 'border-neutral-900 dark:border-white scale-110'
                    : 'border-transparent',
                )}
                style={{ backgroundColor: color }}
              />
            ))}
          </div>
        </SettingRow>
        <SettingRow label="Modo compacto" sub="Reduce el espaciado de las tarjetas de tarea">
          <Toggle value={settings.compactMode} onChange={(v) => updateSettings({ compactMode: v })} />
        </SettingRow>
        <SettingRow label="Semana comienza en lunes">
          <Toggle value={settings.weekStartsMonday} onChange={(v) => updateSettings({ weekStartsMonday: v })} />
        </SettingRow>
      </Section>

      {/* Tasks */}
      <Section title="Tareas" icon={Layout}>
        <SettingRow label="Vista predeterminada" sub="La vista que se abre al entrar a Tareas">
          <select
            value={settings.defaultView}
            onChange={(e) => updateSettings({ defaultView: e.target.value as ViewType })}
            className="rounded-lg border border-neutral-200 dark:border-neutral-600 bg-neutral-50 dark:bg-neutral-700 px-3 py-1.5 text-sm text-neutral-800 dark:text-neutral-200 focus:outline-none focus:ring-2 focus:ring-violet-500/50"
          >
            <option value="list">Lista</option>
            <option value="board">Kanban</option>
            <option value="calendar">Calendario</option>
            <option value="gantt">Gantt</option>
          </select>
        </SettingRow>
        <SettingRow label="Prioridad predeterminada" sub="Prioridad al crear una nueva tarea">
          <select
            value={settings.defaultPriority}
            onChange={(e) => updateSettings({ defaultPriority: e.target.value as Priority })}
            className="rounded-lg border border-neutral-200 dark:border-neutral-600 bg-neutral-50 dark:bg-neutral-700 px-3 py-1.5 text-sm text-neutral-800 dark:text-neutral-200 focus:outline-none focus:ring-2 focus:ring-violet-500/50"
          >
            <option value="urgent">Urgente</option>
            <option value="high">Alta</option>
            <option value="normal">Normal</option>
            <option value="low">Baja</option>
            <option value="none">Sin prioridad</option>
          </select>
        </SettingRow>
        <SettingRow label="Mostrar tareas completadas" sub="Incluye completadas en la vista lista">
          <Toggle value={settings.showCompletedTasks} onChange={(v) => updateSettings({ showCompletedTasks: v })} />
        </SettingRow>
      </Section>

      {/* Notifications */}
      <Section title="Notificaciones" icon={Bell}>
        <SettingRow label="Días de aviso previo" sub="Avisar N días antes de la fecha de vencimiento">
          <div className="flex items-center gap-2">
            <button
              onClick={() => updateSettings({ dueSoonDays: Math.max(1, settings.dueSoonDays - 1) })}
              className="h-7 w-7 rounded-lg border border-neutral-200 dark:border-neutral-600 flex items-center justify-center text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-700 transition-colors"
            >−</button>
            <span className="w-6 text-center text-sm font-semibold text-neutral-800 dark:text-neutral-200">
              {settings.dueSoonDays}
            </span>
            <button
              onClick={() => updateSettings({ dueSoonDays: Math.min(14, settings.dueSoonDays + 1) })}
              className="h-7 w-7 rounded-lg border border-neutral-200 dark:border-neutral-600 flex items-center justify-center text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-700 transition-colors"
            >+</button>
          </div>
        </SettingRow>
      </Section>

      {/* Data */}
      <Section title="Datos" icon={Database}>
        <SettingRow label="Exportar tareas" sub={`${tasks.length} tarea${tasks.length !== 1 ? 's' : ''} guardadas`}>
          <button
            onClick={handleExport}
            className="flex items-center gap-1.5 rounded-lg border border-neutral-200 dark:border-neutral-600 px-3 py-1.5 text-sm text-neutral-700 dark:text-neutral-300 hover:bg-neutral-50 dark:hover:bg-neutral-700 transition-colors"
          >
            <Download size={13} /> Exportar JSON
          </button>
        </SettingRow>
        <SettingRow label="Eliminar completadas" sub="Borra permanentemente las tareas completadas">
          <button
            onClick={() => { clearCompleted(); }}
            className="flex items-center gap-1.5 rounded-lg border border-red-200 dark:border-red-900/40 px-3 py-1.5 text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
          >
            <Trash2 size={13} /> Eliminar
          </button>
        </SettingRow>
        <SettingRow label="Versión" sub="TaskFlow">
          <span className="text-xs text-neutral-400 flex items-center gap-1">
            v2.0.0 <ChevronRight size={12} />
          </span>
        </SettingRow>
      </Section>

      {/* Keyboard shortcuts */}
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800/60 p-6">
        <h3 className="font-semibold text-neutral-800 dark:text-neutral-200 mb-4 flex items-center gap-2">
          <span>⌨</span> Atajos de teclado
        </h3>
        <div className="grid grid-cols-2 gap-2 text-sm">
          {[
            ['N', 'Nueva tarea'],
            ['D', 'Dashboard'],
            ['T', 'Tareas'],
            ['G', 'Metas'],
            ['I', 'Bandeja de entrada'],
            ['R', 'Reportes'],
            ['L', 'Vista lista'],
            ['K', 'Vista kanban'],
            ['C', 'Vista calendario'],
            ['/', 'Buscar'],
            ['Esc', 'Cerrar panel'],
            ['?', 'Mostrar atajos'],
          ].map(([key, desc]) => (
            <div key={key} className="flex items-center gap-2">
              <kbd className="rounded-md border border-neutral-200 dark:border-neutral-600 bg-neutral-50 dark:bg-neutral-700 px-2 py-0.5 text-xs font-mono text-neutral-600 dark:text-neutral-300 shadow-sm">
                {key}
              </kbd>
              <span className="text-neutral-500 dark:text-neutral-400 text-xs">{desc}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
