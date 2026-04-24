import { useEffect, useRef, useState } from 'react';
import { Play, Pause, RotateCcw, SkipForward, Timer, ChevronUp, ChevronDown } from 'lucide-react';
import { cn } from '../../utils';

// ─── Config ───────────────────────────────────────────────────────────────────

type Phase = 'work' | 'short-break' | 'long-break';

const DURATIONS: Record<Phase, number> = {
  'work':        25 * 60,
  'short-break':  5 * 60,
  'long-break':  15 * 60,
};

const PHASE_LABELS: Record<Phase, string> = {
  'work':        'Trabajo',
  'short-break': 'Pausa corta',
  'long-break':  'Pausa larga',
};

const PHASE_COLORS: Record<Phase, { ring: string; bg: string; text: string; btn: string }> = {
  'work': {
    ring: 'stroke-violet-500',
    bg:   'bg-violet-500',
    text: 'text-violet-600 dark:text-violet-400',
    btn:  'bg-violet-500 hover:bg-violet-600 text-white',
  },
  'short-break': {
    ring: 'stroke-emerald-500',
    bg:   'bg-emerald-500',
    text: 'text-emerald-600 dark:text-emerald-400',
    btn:  'bg-emerald-500 hover:bg-emerald-600 text-white',
  },
  'long-break': {
    ring: 'stroke-blue-500',
    bg:   'bg-blue-500',
    text: 'text-blue-600 dark:text-blue-400',
    btn:  'bg-blue-500 hover:bg-blue-600 text-white',
  },
};

const SESSIONS_PER_ROUND = 4;

// ─── Component ────────────────────────────────────────────────────────────────

export function PomodoroTimer() {
  const [phase,     setPhase]     = useState<Phase>('work');
  const [remaining, setRemaining] = useState(DURATIONS['work']);
  const [running,   setRunning]   = useState(false);
  const [cycles,    setCycles]    = useState(0);   // completed work sessions
  const [expanded,  setExpanded]  = useState(false);

  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const colors = PHASE_COLORS[phase];

  // ── Tick ──
  useEffect(() => {
    if (!running) {
      if (intervalRef.current) clearInterval(intervalRef.current);
      return;
    }
    intervalRef.current = setInterval(() => {
      setRemaining((r) => {
        if (r <= 1) {
          clearInterval(intervalRef.current!);
          setRunning(false);
          advancePhase();
          return 0;
        }
        return r - 1;
      });
    }, 1000);
    return () => clearInterval(intervalRef.current!);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running, phase]);

  const advancePhase = () => {
    setCycles((c) => {
      const newCycles = phase === 'work' ? c + 1 : c;
      const nextPhase: Phase =
        phase !== 'work'         ? 'work' :
        newCycles % SESSIONS_PER_ROUND === 0 ? 'long-break' :
        'short-break';
      setPhase(nextPhase);
      setRemaining(DURATIONS[nextPhase]);
      return newCycles;
    });
  };

  const switchPhase = (p: Phase) => {
    setRunning(false);
    setPhase(p);
    setRemaining(DURATIONS[p]);
  };

  const reset = () => {
    setRunning(false);
    setRemaining(DURATIONS[phase]);
  };

  const skip = () => {
    setRunning(false);
    advancePhase();
  };

  const mins = String(Math.floor(remaining / 60)).padStart(2, '0');
  const secs = String(remaining % 60).padStart(2, '0');
  const total = DURATIONS[phase];
  const progress = 1 - remaining / total;
  const circumference = 2 * Math.PI * 38;
  const dashOffset = circumference * (1 - progress);

  // ── Minimized pill ──
  if (!expanded) {
    return (
      <div className="fixed bottom-5 right-5 z-40 flex items-center gap-2 px-3 py-2 rounded-full bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700 shadow-lg shadow-black/10 dark:shadow-black/30 cursor-pointer group"
        onClick={() => setExpanded(true)}
        title="Abrir timer Pomodoro"
      >
        <Timer size={14} className={cn(running ? 'animate-pulse' : '', colors.text)} />
        <span className={cn('text-sm font-mono font-bold tabular-nums', colors.text)}>
          {mins}:{secs}
        </span>
        {running && (
          <span className={cn('w-1.5 h-1.5 rounded-full animate-pulse', colors.bg)} />
        )}
        <ChevronUp size={12} className="text-neutral-400 group-hover:text-neutral-600 dark:group-hover:text-neutral-300 transition-colors" />
      </div>
    );
  }

  // ── Expanded card ──
  return (
    <div className="fixed bottom-5 right-5 z-40 w-72 bg-white dark:bg-neutral-900 rounded-2xl border border-neutral-200 dark:border-neutral-700 shadow-2xl shadow-black/15 dark:shadow-black/40 overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-4 pt-3 pb-2">
        <div className="flex items-center gap-1.5">
          <Timer size={14} className={colors.text} />
          <span className="text-xs font-semibold text-neutral-700 dark:text-neutral-300">Pomodoro</span>
        </div>
        <button onClick={() => setExpanded(false)}
          className="text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-300 transition-colors">
          <ChevronDown size={14} />
        </button>
      </div>

      {/* Phase tabs */}
      <div className="flex gap-1 px-3 pb-3">
        {(['work', 'short-break', 'long-break'] as Phase[]).map((p) => (
          <button
            key={p}
            onClick={() => switchPhase(p)}
            className={cn(
              'flex-1 text-[10px] font-medium py-1 rounded-lg transition-colors',
              phase === p
                ? cn('text-white', PHASE_COLORS[p].bg)
                : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-500 hover:bg-neutral-200 dark:hover:bg-neutral-700',
            )}
          >
            {p === 'work' ? 'Trabajo' : p === 'short-break' ? 'Pausa' : 'Descanso'}
          </button>
        ))}
      </div>

      {/* Timer ring */}
      <div className="flex flex-col items-center gap-3 px-4 pb-4">
        <div className="relative flex items-center justify-center">
          <svg width="100" height="100" className="-rotate-90">
            <circle cx="50" cy="50" r="38" fill="none" stroke="currentColor"
              className="text-neutral-100 dark:text-neutral-800" strokeWidth="5" />
            <circle cx="50" cy="50" r="38" fill="none"
              className={colors.ring}
              strokeWidth="5"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
              style={{ transition: 'stroke-dashoffset 0.9s ease' }}
            />
          </svg>
          <div className="absolute flex flex-col items-center">
            <span className={cn('text-2xl font-mono font-bold tabular-nums', colors.text)}>
              {mins}:{secs}
            </span>
            <span className="text-[9px] text-neutral-400 mt-0.5">{PHASE_LABELS[phase]}</span>
          </div>
        </div>

        {/* Cycle dots */}
        <div className="flex items-center gap-1.5">
          {Array.from({ length: SESSIONS_PER_ROUND }).map((_, i) => (
            <div
              key={i}
              className={cn(
                'w-2 h-2 rounded-full transition-colors',
                i < (cycles % SESSIONS_PER_ROUND)
                  ? colors.bg
                  : 'bg-neutral-200 dark:bg-neutral-700',
              )}
            />
          ))}
          {cycles > 0 && (
            <span className="text-[10px] text-neutral-400 ml-1">{cycles} 🍅</span>
          )}
        </div>

        {/* Controls */}
        <div className="flex items-center gap-2 w-full">
          <button onClick={reset}
            className="p-2 rounded-lg bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 text-neutral-500 transition-colors"
            title="Reiniciar">
            <RotateCcw size={14} />
          </button>

          <button
            onClick={() => setRunning((r) => !r)}
            className={cn('flex-1 flex items-center justify-center gap-2 py-2 rounded-xl font-medium text-sm transition-colors', colors.btn)}
          >
            {running ? <Pause size={16} /> : <Play size={16} />}
            {running ? 'Pausar' : 'Iniciar'}
          </button>

          <button onClick={skip}
            className="p-2 rounded-lg bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 text-neutral-500 transition-colors"
            title="Saltar fase">
            <SkipForward size={14} />
          </button>
        </div>
      </div>
    </div>
  );
}
