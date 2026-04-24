import { useShallow } from 'zustand/react/shallow';
import { useTaskStore, selectTaskCounts, selectTotalTrackedMs } from '../../../store';
import { cn } from '../../../utils';

// ─── Helpers ──────────────────────────────────────────────────────────────────

function fmtMs(ms: number) {
  const h = Math.floor(ms / 3_600_000);
  const m = Math.floor((ms % 3_600_000) / 60_000);
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

// ─── Donut chart (SVG) ────────────────────────────────────────────────────────

function DonutChart({
  segments,
  size = 140,
  thickness = 26,
}: {
  segments: { value: number; color: string; label: string }[];
  size?: number;
  thickness?: number;
}) {
  const r = (size - thickness) / 2;
  const cx = size / 2;
  const cy = size / 2;
  const circumference = 2 * Math.PI * r;
  const total = segments.reduce((s, seg) => s + seg.value, 0);

  if (total === 0) {
    return (
      <svg width={size} height={size}>
        <circle cx={cx} cy={cy} r={r} fill="none" stroke="#e5e7eb" strokeWidth={thickness} />
      </svg>
    );
  }

  let offset = 0;
  const slices = segments.map((seg) => {
    const pct = seg.value / total;
    const len = pct * circumference;
    const gap = total > 1 ? 3 : 0;
    const slice = {
      ...seg,
      dashArray: `${Math.max(0, len - gap)} ${circumference - Math.max(0, len - gap)}`,
      dashOffset: -offset,
    };
    offset += len;
    return slice;
  });

  return (
    <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
      <circle cx={cx} cy={cy} r={r} fill="none" stroke="currentColor" strokeWidth={thickness} className="text-neutral-100 dark:text-neutral-700" />
      {slices.map((s, i) => (
        <circle
          key={i}
          cx={cx} cy={cy} r={r}
          fill="none"
          stroke={s.color}
          strokeWidth={thickness}
          strokeDasharray={s.dashArray}
          strokeDashoffset={s.dashOffset}
          strokeLinecap="round"
        />
      ))}
    </svg>
  );
}

// ─── Horizontal bar chart ─────────────────────────────────────────────────────

function HBar({ label, value, max, color }: { label: string; value: number; max: number; color: string }) {
  const pct = max > 0 ? (value / max) * 100 : 0;
  return (
    <div className="space-y-1">
      <div className="flex justify-between text-xs text-neutral-500 dark:text-neutral-400">
        <span className="capitalize">{label}</span>
        <span className="font-semibold text-neutral-700 dark:text-neutral-300">{value}</span>
      </div>
      <div className="h-2.5 rounded-full bg-neutral-100 dark:bg-neutral-700 overflow-hidden">
        <div
          className="h-full rounded-full transition-all duration-700"
          style={{ width: `${pct}%`, backgroundColor: color }}
        />
      </div>
    </div>
  );
}

// ─── Mini sparkline ───────────────────────────────────────────────────────────

function Sparkline({ data, color }: { data: number[]; color: string }) {
  if (data.length < 2) return null;
  const max = Math.max(...data, 1);
  const W = 120, H = 36;
  const step = W / (data.length - 1);
  const pts = data.map((v, i) => `${i * step},${H - (v / max) * H}`).join(' ');
  return (
    <svg width={W} height={H} className="overflow-visible">
      <polyline points={pts} fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
      {data.map((v, i) => (
        <circle key={i} cx={i * step} cy={H - (v / max) * H} r={3} fill={color} />
      ))}
    </svg>
  );
}

// ─── ReportsView ──────────────────────────────────────────────────────────────

export function ReportsView() {
  const counts    = useTaskStore(useShallow(selectTaskCounts));
  const trackedMs = useTaskStore(selectTotalTrackedMs);
  const tasks     = useTaskStore((s) => s.tasks);
  const members   = useTaskStore((s) => s.members);

  const total = counts.all;
  const completionRate = total > 0 ? Math.round((counts.completed / total) * 100) : 0;

  // Tasks by priority
  const byPriority = [
    { label: 'Urgente', key: 'urgent', color: '#ef4444' },
    { label: 'Alta',    key: 'high',   color: '#f97316' },
    { label: 'Normal',  key: 'normal', color: '#8b5cf6' },
    { label: 'Baja',    key: 'low',    color: '#6b7280' },
  ].map(({ label, key, color }) => ({
    label, color,
    value: tasks.filter((t) => t.priority === key).length,
  }));

  // Donut segments
  const donutSegments = [
    { label: 'Completadas', value: counts.completed,     color: '#10b981' },
    { label: 'En progreso', value: counts['in-progress'], color: '#3b82f6' },
    { label: 'En revisión', value: counts.review,        color: '#f59e0b' },
    { label: 'Pendientes',  value: counts.pending,       color: '#d1d5db' },
  ];

  // Tasks by list (top 5)
  const byListMap: Record<string, number> = {};
  tasks.forEach((t) => {
    const k = t.listId ?? '(sin lista)';
    byListMap[k] = (byListMap[k] ?? 0) + 1;
  });
  const byList = Object.entries(byListMap)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);

  // Tasks by member
  const memberCounts = members.map((m) => ({
    name: m.name,
    color: m.color,
    initials: m.initials,
    count: tasks.filter((t) => t.assignees?.includes(m.id)).length,
  }));

  // Tasks created last 7 days (sparkline)
  const last7: number[] = Array.from({ length: 7 }, (_, i) => {
    const day = new Date();
    day.setDate(day.getDate() - (6 - i));
    day.setHours(0, 0, 0, 0);
    const nextDay = new Date(day); nextDay.setDate(nextDay.getDate() + 1);
    return tasks.filter((t) => t.createdAt >= day.getTime() && t.createdAt < nextDay.getTime()).length;
  });

  // Completed last 7 days
  const completedLast7: number[] = Array.from({ length: 7 }, (_, i) => {
    const day = new Date();
    day.setDate(day.getDate() - (6 - i));
    day.setHours(0, 0, 0, 0);
    const nextDay = new Date(day); nextDay.setDate(nextDay.getDate() + 1);
    return tasks.filter((t) => t.status === 'completed' && t.updatedAt >= day.getTime() && t.updatedAt < nextDay.getTime()).length;
  });

  const maxList = Math.max(...byList.map((e) => e[1]), 1);

  return (
    <div className="space-y-6">
      {/* Summary cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Tasa de completado', value: `${completionRate}%`, sub: `${counts.completed} de ${total}`, color: 'text-emerald-600 dark:text-emerald-400' },
          { label: 'Tiempo total',       value: fmtMs(trackedMs),    sub: 'registrado',                       color: 'text-fuchsia-600 dark:text-fuchsia-400' },
          { label: 'En revisión',        value: counts.review,        sub: 'esperando aprobación',             color: 'text-amber-600 dark:text-amber-400' },
          { label: 'Tareas vencidas',    value: tasks.filter((t) => t.dueDate && t.dueDate < Date.now() && t.status !== 'completed').length, sub: 'con fecha pasada', color: 'text-red-600 dark:text-red-400' },
        ].map(({ label, value, sub, color }) => (
          <div key={label} className="rounded-2xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800/60 p-5">
            <p className="text-xs text-neutral-500 dark:text-neutral-400 mb-1">{label}</p>
            <p className={cn('text-3xl font-bold', color)}>{value}</p>
            <p className="text-xs text-neutral-400 mt-0.5">{sub}</p>
          </div>
        ))}
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* Donut - status */}
        <div className="rounded-2xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800/60 p-6">
          <h3 className="font-semibold text-neutral-800 dark:text-neutral-200 mb-4">Por estado</h3>
          <div className="flex items-center gap-6">
            <div className="relative shrink-0">
              <DonutChart segments={donutSegments} />
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-xl font-bold text-neutral-800 dark:text-neutral-200">{total}</span>
                <span className="text-[10px] text-neutral-400">tareas</span>
              </div>
            </div>
            <div className="space-y-2 min-w-0">
              {donutSegments.map((s) => (
                <div key={s.label} className="flex items-center gap-2 text-xs">
                  <span className="h-2.5 w-2.5 rounded-full shrink-0" style={{ backgroundColor: s.color }} />
                  <span className="flex-1 truncate text-neutral-600 dark:text-neutral-400">{s.label}</span>
                  <span className="font-semibold text-neutral-700 dark:text-neutral-300">{s.value}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Bar chart - priority */}
        <div className="rounded-2xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800/60 p-6">
          <h3 className="font-semibold text-neutral-800 dark:text-neutral-200 mb-4">Por prioridad</h3>
          <div className="space-y-4 mt-2">
            {byPriority.map(({ label, value, color }) => (
              <HBar key={label} label={label} value={value} max={Math.max(...byPriority.map(b => b.value), 1)} color={color} />
            ))}
          </div>
        </div>

        {/* Sparklines */}
        <div className="rounded-2xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800/60 p-6 space-y-5">
          <h3 className="font-semibold text-neutral-800 dark:text-neutral-200">Últimos 7 días</h3>
          <div>
            <p className="text-xs text-neutral-500 mb-2">Tareas creadas</p>
            <Sparkline data={last7} color="#8b5cf6" />
            <div className="flex justify-between text-[10px] text-neutral-400 mt-1">
              {['L','M','X','J','V','S','D'].map((d, i) => <span key={i}>{d}</span>)}
            </div>
          </div>
          <div>
            <p className="text-xs text-neutral-500 mb-2">Completadas</p>
            <Sparkline data={completedLast7} color="#10b981" />
          </div>
        </div>
      </div>

      {/* Bottom row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

        {/* Tasks by list */}
        <div className="rounded-2xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800/60 p-6">
          <h3 className="font-semibold text-neutral-800 dark:text-neutral-200 mb-4">Tareas por lista</h3>
          {byList.length === 0 ? (
            <p className="text-sm text-neutral-400">Sin datos</p>
          ) : (
            <div className="space-y-3">
              {byList.map(([key, val]) => (
                <HBar key={key} label={key} value={val} max={maxList} color="#6366f1" />
              ))}
            </div>
          )}
        </div>

        {/* Tasks by member */}
        <div className="rounded-2xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800/60 p-6">
          <h3 className="font-semibold text-neutral-800 dark:text-neutral-200 mb-4">Tareas por miembro</h3>
          <div className="space-y-3">
            {memberCounts.map((m) => (
              <div key={m.name} className="flex items-center gap-3">
                <div
                  className="h-7 w-7 rounded-full flex items-center justify-center text-[10px] font-bold text-white shrink-0"
                  style={{ backgroundColor: m.color }}
                >
                  {m.initials}
                </div>
                <div className="flex-1 space-y-1">
                  <div className="flex justify-between text-xs text-neutral-500">
                    <span>{m.name}</span>
                    <span className="font-semibold text-neutral-700 dark:text-neutral-300">{m.count}</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-neutral-100 dark:bg-neutral-700 overflow-hidden">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${Math.max(...memberCounts.map(mc => mc.count), 1) > 0 ? (m.count / Math.max(...memberCounts.map(mc => mc.count))) * 100 : 0}%`,
                        backgroundColor: m.color,
                      }}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
