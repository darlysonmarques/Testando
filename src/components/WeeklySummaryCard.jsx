import { useMemo } from 'react';
import { BarChart3, ChevronDown, ChevronUp, Droplet, Dumbbell, Flame, Footprints, Minus, Moon, TrendingDown, TrendingUp } from 'lucide-react';
import { getTodayKey } from '../utils/dates.js';
import { buildWeeklySummaryComparison } from '../utils/weeklySummary.js';

const EMPTY = 'Sem registros';

const fmtInt = (n) => Math.round(n).toLocaleString('pt-BR');
const fmtDec = (n, digits = 1) => n.toFixed(digits).replace('.', ',');
const daysLabel = (n) => (n > 0 ? `${n}/7 dias` : null);

function SummaryRow({ icon: Icon, label, value, hint, empty }) {
  return (
    <div className="bg-zinc-950/80 border border-zinc-800/80 rounded-2xl px-3 py-2 flex items-center gap-2.5">
      <div className="w-8 h-8 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-300 flex items-center justify-center shrink-0">
        <Icon className="w-4 h-4" strokeWidth={1.9} />
      </div>
      <div className="min-w-0 flex-1">
        <span className="text-[11px] text-zinc-400 block truncate">{label}</span>
        <strong className={`text-xs font-bold tabular-nums block truncate ${empty ? 'text-zinc-400' : 'text-zinc-100'}`}>
          {value}
        </strong>
      </div>
      {hint && (
        <span className="text-[10px] text-zinc-500 tabular-nums whitespace-nowrap shrink-0">
          {hint}
        </span>
      )}
    </div>
  );
}

export default function WeeklySummaryCard({ state, open, onToggle }) {
  const todayKey = getTodayKey();
  const summary = useMemo(
    () => buildWeeklySummaryComparison(state, new Date()),
    // todayKey faz o período avançar quando o dia vira
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [state.dayTotals, state.stepsHistory, state.workoutLogs, state.cardioLogs, state.sleepTracker, state.weightLog, todayKey]
  );
  const cur = summary.current;

  const periodText = summary.periodLabel.replace(' a ', ' – ');

  const weightDelta = cur.weightDeltaKg;
  const WeightIcon = weightDelta === null || weightDelta === 0 ? Minus : weightDelta > 0 ? TrendingUp : TrendingDown;
  const weightValue =
    weightDelta === null
      ? 'Sem variação registrada'
      : weightDelta === 0
        ? 'Sem variação (0,0 kg)'
        : `${weightDelta > 0 ? '+' : '−'}${fmtDec(Math.abs(weightDelta))} kg`;

  const rows = [
    {
      key: 'workouts',
      icon: Dumbbell,
      label: 'Treinos (força + cárdio)',
      value: `${cur.workoutsCount} (${cur.strengthSessions} força • ${cur.cardioSessions} cárdio)`,
      hint: cur.strengthVolumeKg > 0 ? `${fmtInt(cur.strengthVolumeKg)} kg vol.` : null
    },
    {
      key: 'kcal',
      icon: Flame,
      label: 'Média de calorias',
      value: cur.avgCalories !== null ? `${fmtInt(cur.avgCalories)} kcal/dia` : EMPTY,
      hint: daysLabel(cur.daysWithCalories),
      empty: cur.avgCalories === null
    },
    {
      key: 'water',
      icon: Droplet,
      label: 'Média de água',
      value: cur.avgWaterMl !== null ? `${fmtInt(cur.avgWaterMl)} ml/dia` : EMPTY,
      hint: daysLabel(cur.daysWithWater),
      empty: cur.avgWaterMl === null
    },
    {
      key: 'sleep',
      icon: Moon,
      label: 'Média de sono',
      value: cur.avgSleepHours !== null ? `${fmtDec(cur.avgSleepHours)} h/noite` : EMPTY,
      hint: daysLabel(cur.daysWithSleep),
      empty: cur.avgSleepHours === null
    },
    {
      key: 'steps',
      icon: Footprints,
      label: 'Média de passos',
      value: cur.avgSteps !== null ? `${fmtInt(cur.avgSteps)}/dia` : EMPTY,
      hint: daysLabel(cur.daysWithSteps),
      empty: cur.avgSteps === null
    },
    {
      key: 'weight',
      icon: WeightIcon,
      label: 'Variação de peso (7d)',
      value: weightValue,
      empty: weightDelta === null
    }
  ];

  const ToggleIcon = open ? ChevronUp : ChevronDown;

  return (
    <section className="bg-zinc-900/75 border border-zinc-800 rounded-3xl p-4 space-y-3">
      <div className="flex items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          <div className="w-9 h-9 rounded-2xl bg-zinc-950/90 border border-zinc-800 text-emerald-300 flex items-center justify-center shrink-0">
            <BarChart3 className="w-4 h-4" strokeWidth={2} />
          </div>
          <div className="min-w-0 flex-1">
            <h3 className="text-sm font-bold text-zinc-100 truncate">Resumo semanal</h3>
            <span className="text-[11px] text-zinc-400 block truncate">
              {summary.isSunday ? `Fechamento de domingo • ${periodText}` : periodText}
            </span>
          </div>
        </div>
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={open}
          className="px-3 py-1.5 rounded-xl bg-zinc-950/90 hover:bg-zinc-800 border border-zinc-800 text-xs font-semibold text-emerald-300 transition shrink-0 inline-flex items-center gap-1"
        >
          <span>{open ? 'Ocultar' : 'Abrir'}</span>
          <ToggleIcon className="w-3.5 h-3.5" strokeWidth={2.2} />
        </button>
      </div>

      {open && (
        <div className="pt-2.5 border-t border-zinc-800/80 space-y-2">
          {rows.map(({ key, ...row }) => (
            <SummaryRow key={key} {...row} />
          ))}
        </div>
      )}
    </section>
  );
}
