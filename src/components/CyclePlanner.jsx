import { useEffect, useState } from 'react';
import { ChevronDown, ChevronRight, ChevronUp, X } from 'lucide-react';
import BottomSheet from './BottomSheet.jsx';
import WeekdayPicker, { ReminderEditor } from './WeekdayPicker.jsx';
import { cycleForecast, isCycle, isRest, isStepDone, rollCycle, stepLabel } from '../utils/cycle.js';
import { getTodayKey } from '../utils/dates.js';
import { randSuffix } from '../ids.js';

const chip = 'px-3 py-1.5 rounded-xl border text-[11px] font-bold ';
const off = chip + 'bg-zinc-950 text-zinc-300 border-zinc-800';
const on = chip + 'bg-emerald-500 text-zinc-950 border-emerald-400';

// Três semanas de passos (treino, cárdio e folga somados).
const MAX_STEPS = 21;
const seg = 'py-2 rounded-xl text-xs font-bold transition ';
const DAY_NAMES = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];

const EMPTY = 'Montar agenda: dias fixos ou ciclo';

const weekSummary = (routines) => {
  const days = new Set(routines.flatMap((r) => (Array.isArray(r.days) ? r.days : [0, 1, 2, 3, 4, 5, 6])));
  if (!days.size) return EMPTY;
  if (days.size === 7) return 'todos os dias';
  return [...days].sort().map((d) => DAY_NAMES[d]).join(', ');
};

/** Linha-resumo da agenda no card; a edição (dias fixos, ciclo e lembretes) fica no sheet. */
export default function CyclePlanner({ state, setState }) {
  const [open, setOpen] = useState(false);
  const today = getTodayKey();
  const plan = state.workoutPlan || { mode: 'week', steps: [], pos: 0 };
  const steps = plan.steps || [];
  const cycleMode = plan.mode === 'cycle';
  const update = (change) => setState((prev) => {
    const rolled = rollCycle(prev, today);
    const cur = rolled.workoutPlan || { mode: 'week', steps: [], pos: 0 };
    return { ...rolled, workoutPlan: { ...cur, date: today, ...change(cur) } };
  });
  // Mantém "hoje" apontando para o mesmo passo quando a lista muda de ordem ou tamanho.
  const setSteps = (make) => update((cur) => {
    const list = cur.steps || [];
    const currentId = list[cur.pos || 0]?.id;
    const next = make(list);
    const found = next.findIndex((s) => s.id === currentId);
    return { steps: next, pos: found >= 0 ? found : Math.min(cur.pos || 0, Math.max(0, next.length - 1)) };
  });
  const add = (routineId, cardio) => setSteps((list) => (list.length >= MAX_STEPS ? list : [...list, { id: `cy-${Date.now()}-${randSuffix(4)}`, routineId, cardio }]));
  const move = (i, delta) => setSteps((list) => {
    const next = [...list];
    [next[i], next[i + delta]] = [next[i + delta], next[i]];
    return next;
  });

  const full = steps.length >= MAX_STEPS;
  const active = isCycle(state);
  const [now, tomorrow] = active ? cycleForecast(state, 2, today) : [];
  const resting = active && isRest(now);
  const done = active && isStepDone(state, now, today);
  const pos = active ? rollCycle(state, today).workoutPlan.pos : 0;

  const routines = state.routines || [];
  // Seleciona o treino de hoje só quando o dia ou o passo mudam, para não desfazer a escolha manual.
  const todayRoutineId = active && routines.some((r) => r.id === now.routineId) ? now.routineId : '';
  const autoKey = active ? `${today}|${todayRoutineId}` : '';
  useEffect(() => {
    if (!autoKey || plan.autoKey === autoKey) return;
    setState((prev) => ({
      ...prev,
      selectedRoutineId: todayRoutineId || prev.selectedRoutineId,
      workoutPlan: { ...prev.workoutPlan, autoKey }
    }));
  }, [autoKey, plan.autoKey]);

  const days = weekSummary(routines);
  const summary = cycleMode
    ? (active ? `Ciclo atual: ${steps.map((st) => stepLabel(st, routines)).join(' - ')}` : EMPTY)
    : (days === EMPTY ? EMPTY : `Dias fixos: ${days}`);

  const setRoutine = (id, patch) => setState((prev) => ({
    ...prev,
    routines: prev.routines.map((r) => (r.id === id ? { ...r, ...patch } : r))
  }));

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="w-full flex items-center justify-between gap-2 rounded-2xl border border-zinc-800 bg-zinc-950 px-3 py-2.5 text-left">
        <span className="min-w-0 apx-wrap">
          <span className="block text-xs font-bold text-zinc-200">{summary}</span>
          {active && <span className="block text-[11px] text-zinc-400">Hoje: {stepLabel(now, routines)}{done ? ' ✓' : ''}</span>}
        </span>
        <ChevronRight className="w-4 h-4 shrink-0 text-zinc-500" />
      </button>
      <BottomSheet open={open} onClose={() => setOpen(false)} title="Agenda de treino">
      <div className="space-y-3">
      <div className="grid grid-cols-2 gap-2 p-1 bg-zinc-950 rounded-2xl border border-zinc-800/80">
        <button type="button" aria-pressed={!cycleMode} className={seg + (cycleMode ? 'text-zinc-400' : 'bg-emerald-500 text-zinc-950')} onClick={() => update(() => ({ mode: 'week' }))}>Dias fixos</button>
        <button type="button" aria-pressed={cycleMode} className={seg + (cycleMode ? 'bg-emerald-500 text-zinc-950' : 'text-zinc-400')} onClick={() => update(() => ({ mode: 'cycle' }))}>Ciclo</button>
      </div>
      {cycleMode && (
        <div className="space-y-2 rounded-2xl border border-zinc-800 bg-zinc-950/60 p-3">
          {active ? (
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-sm font-bold text-zinc-100">Hoje: {stepLabel(now, state.routines)}{done ? ' ✓' : ''}</p>
                <p className="text-[11px] text-zinc-400">Amanhã: {stepLabel(tomorrow, state.routines)}</p>
              </div>
              <div className="flex flex-col gap-1.5 shrink-0">
                {resting ? (
                  <button type="button" className={off} onClick={() => update((cur) => {
                    if (cur.restDate === today) return { restDate: '' };
                    let p = cur.pos || 0;
                    for (let i = 0; i < cur.steps.length && isRest(cur.steps[p]); i += 1) p = (p + 1) % cur.steps.length;
                    return { pos: p };
                  })}>Treinar hoje</button>
                ) : !done && (
                  <button type="button" className={off} onClick={() => update(() => ({ restDate: today }))}>Descansar hoje</button>
                )}
              </div>
            </div>
          ) : (
            <p className="text-[11px] text-zinc-400">Monte o ciclo na ordem, incluindo as folgas. Ele se repete sozinho.</p>
          )}
          {steps.map((s, i) => (
            <div key={s.id} className={'flex items-center gap-1.5 rounded-xl border px-2 py-1.5 text-xs ' + (active && i === pos ? 'border-emerald-500/50' : 'border-zinc-800')}>
              <button type="button" title="Começar daqui" onClick={() => update(() => ({ pos: i, restDate: '' }))} className="flex-1 text-left font-bold text-zinc-200 min-w-0 apx-wrap">
                {i + 1}. {stepLabel(s, state.routines)}
              </button>
              <button type="button" aria-label="Subir" disabled={i === 0} onClick={() => move(i, -1)} className="p-1 text-zinc-400 disabled:opacity-30"><ChevronUp className="w-4 h-4" /></button>
              <button type="button" aria-label="Descer" disabled={i === steps.length - 1} onClick={() => move(i, 1)} className="p-1 text-zinc-400 disabled:opacity-30"><ChevronDown className="w-4 h-4" /></button>
              <button type="button" aria-label="Remover" onClick={() => setSteps((list) => list.filter((x) => x.id !== s.id))} className="p-1 text-zinc-500"><X className="w-4 h-4" /></button>
            </div>
          ))}
          <div className="flex flex-wrap gap-1.5">
            {(state.routines || []).map((r) => <button key={r.id} type="button" disabled={full} className={off + ' disabled:opacity-30'} onClick={() => add(r.id, false)}>+ {r.name}</button>)}
            <button type="button" disabled={full} className={off + ' disabled:opacity-30'} onClick={() => add(null, true)}>+ Cárdio</button>
            <button type="button" disabled={full} className={off + ' disabled:opacity-30'} onClick={() => add(null, false)}>+ Folga</button>
          </div>
          {active && <p className="text-[10px] text-zinc-500">Toque em um passo para começar dele.</p>}
          {full && <p className="text-[11px] text-zinc-400">Limite de {MAX_STEPS} passos atingido.</p>}
        </div>
      )}
      {routines.map((r) => (
        <div key={r.id} className="space-y-2 rounded-2xl border border-zinc-800 bg-zinc-950/60 p-3">
          <p className="text-sm font-bold text-zinc-100 apx-wrap">{r.name}</p>
          {!cycleMode && <WeekdayPicker label="Dias do treino" days={r.days} onChange={(days) => setRoutine(r.id, { days })} />}
          <ReminderEditor reminder={r.reminder} onChange={(reminder) => setRoutine(r.id, { reminder })} />
        </div>
      ))}
      </div>
      </BottomSheet>
    </>
  );
}
