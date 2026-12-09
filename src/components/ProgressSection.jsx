import { useState } from 'react';
import { Scale, TrendingUp, Trash2 } from 'lucide-react';
import TrendChart from './TrendChart.jsx';
import { clampWeightKg, getTodayKey } from '../utils/dates.js';
import {
  TREND_METRICS,
  addWeightEntry,
  buildTrendSeries,
  daysBetween,
  formatDayLabel,
  formatKg,
  normalizeWeightLog,
  phaseWeightFeedback,
  removeWeightEntry,
  weightTrend
} from '../utils/history.js';

const fmtInt = (v) => Math.round(v).toLocaleString('pt-BR');

// Lembra se o cartão estava aberto (conveniência por aparelho; falha silenciosa se não houver storage).
function useStoredOpen(key) {
  const [open, setOpen] = useState(() => {
    try {
      return localStorage.getItem(key) === '1';
    } catch (_) {
      return false;
    }
  });
  const toggle = () =>
    setOpen((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(key, next ? '1' : '0');
      } catch (_) {
        /* sem storage: só não lembra */
      }
      return next;
    });
  return [open, toggle];
}

function CardHeader({ icon: Icon, title, summary, open, onToggle }) {
  return (
    <div className="flex items-center justify-between gap-2">
      <div className="min-w-0">
        <div className="flex items-center gap-2">
          <Icon className="w-4 h-4 text-emerald-400 shrink-0" />
          <h3 className="font-semibold text-sm text-zinc-100">{title}</h3>
        </div>
        {!open && summary && <p className="text-[11px] text-zinc-400 truncate mt-0.5 tabular-nums">{summary}</p>}
      </div>
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className="px-3 py-1 rounded-xl bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 text-[11px] font-bold text-emerald-300 transition shrink-0"
      >
        {open ? 'Ocultar' : 'Expandir'}
      </button>
    </div>
  );
}

const METRIC_FORMAT = {
  water: (v) => `${fmtInt(v)} ml`,
  kcal: (v) => `${fmtInt(v)} kcal`,
  steps: (v) => `${fmtInt(v)} passos`,
  sleep: (v) => `${formatKg(v)} h`,
  cardio: (v) => `${fmtInt(v)} min`
};

export default function ProgressSection({ state, setState, nightMode = true, triggerToast = () => {}, saveWeightDraft }) {
  const today = getTodayKey();
  const [weightInput, setWeightInput] = useState('');
  const [showEntries, setShowEntries] = useState(false);
  const [weightOpen, toggleWeight] = useStoredOpen('apexpulse_ui_weight_open');
  const [trendsOpen, toggleTrends] = useStoredOpen('apexpulse_ui_trends_open');
  const [metric, setMetric] = useState('water');
  const [days, setDays] = useState(7);

  const cardCls =
    'border rounded-3xl p-5 space-y-4 mt-4 ' + (nightMode ? 'bg-zinc-900/60 border-zinc-800' : 'bg-[#181C26]/85 border-slate-700/70');
  const chipBase = 'w-full px-1 py-1.5 rounded-full border text-[11px] font-bold text-center truncate transition ';
  const chipOn = chipBase + 'bg-emerald-500 text-zinc-950 border-emerald-400';
  const chipOff = chipBase + 'bg-zinc-950/70 text-zinc-300 border-zinc-700';

  // ---------------- Peso ----------------
  const log = normalizeWeightLog(state.weightLog);
  const latest = log.length ? log[log.length - 1] : null;
  const currentKg = latest ? latest.kg : Number(state.profile && state.profile.weight) || 0;
  const trend = weightTrend(log, today, 28);
  const feedback = phaseWeightFeedback(state.caloriePhase || 'maintenance', trend, currentKg);
  const first90 = log.filter((e) => daysBetween(e.date, today) <= 90);
  const weightData = first90.map((e) => ({
    key: e.date,
    label: formatDayLabel(e.date),
    value: e.kg,
    x: -daysBetween(e.date, today)
  }));
  const delta = first90.length >= 2 ? first90[first90.length - 1].kg - first90[0].kg : null;

  const registerWeight = () => {
    const raw = String(weightInput || '').trim().replace(',', '.');
    if (!raw) return;
    const kg = clampWeightKg(raw);
    setState((prev) => ({ ...prev, weightLog: addWeightEntry(prev.weightLog, today, kg) }));
    if (typeof saveWeightDraft === 'function' && kg !== Number(state.profile && state.profile.weight)) saveWeightDraft(String(kg));
    setWeightInput('');
    triggerToast('Peso registrado');
  };

  const deleteEntry = (date) => {
    const next = removeWeightEntry(log, date);
    setState((prev) => ({ ...prev, weightLog: removeWeightEntry(prev.weightLog, date) }));
    // Se apagou o registro mais recente, o peso do perfil volta ao registro anterior.
    if (latest && latest.date === date && next.length && typeof saveWeightDraft === 'function') saveWeightDraft(String(next[next.length - 1].kg));
  };

  // ---------------- Tendências ----------------
  const meta = TREND_METRICS.find((m) => m.id === metric) || TREND_METRICS[0];
  const series = buildTrendSeries(metric, state, days, today);
  const fmt = METRIC_FORMAT[metric];

  const toneCls =
    feedback.tone === 'good'
      ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
      : feedback.tone === 'warn'
      ? 'border-amber-500/40 bg-amber-500/10 text-amber-200'
      : 'border-zinc-700 bg-zinc-950/60 text-zinc-300';

  return (
    <>
      <section className={cardCls}>
        <CardHeader
          icon={Scale}
          title="Evolução do peso"
          summary={
            (currentKg ? `${formatKg(currentKg)} kg` : 'Sem peso registrado') +
            (trend ? ` • ${trend.kgPerWeek >= 0 ? '+' : '−'}${formatKg(Math.abs(trend.kgPerWeek))} kg/sem` : ' • sem tendência ainda')
          }
          open={weightOpen}
          onToggle={toggleWeight}
        />

        {weightOpen && (
        <>
        <div className="flex items-end justify-between gap-3">
          <div>
            <p className="text-3xl font-black tabular-nums text-zinc-50 leading-none">
              {currentKg ? formatKg(currentKg) : '—'}
              <span className="text-sm font-bold text-zinc-400 ml-1">kg</span>
            </p>
            {delta !== null && (
              <p className="text-[11px] text-zinc-400 mt-1 tabular-nums">
                {delta >= 0 ? '+' : '−'}
                {formatKg(Math.abs(delta))} kg em {Math.max(1, daysBetween(first90[0].date, today))} dias
              </p>
            )}
          </div>
          <div className="flex items-center gap-2">
            <input
              type="text"
              inputMode="decimal"
              value={weightInput}
              onChange={(e) => setWeightInput(e.target.value.replace(/[^0-9.,]/g, '').slice(0, 6))}
              onKeyDown={(e) => {
                if (e.key === 'Enter') registerWeight();
              }}
              placeholder="kg hoje"
              className="w-20 bg-zinc-950 border border-zinc-800 rounded-xl px-2.5 py-2 text-xs font-bold tabular-nums text-zinc-100 outline-none focus:border-emerald-500/60"
            />
            <button
              type="button"
              onClick={registerWeight}
              disabled={!weightInput.trim()}
              className="px-3 py-2 rounded-xl bg-emerald-500 text-zinc-950 text-xs font-extrabold disabled:opacity-40 active:scale-95 transition"
            >
              Registrar
            </button>
          </div>
        </div>

        <TrendChart
          type="line"
          data={weightData}
          color="#34D399"
          formatValue={(v) => `${formatKg(v)} kg`}
          ariaLabel="Gráfico do peso corporal"
        />

        <div className={'rounded-2xl border p-3 text-[11px] leading-relaxed ' + toneCls}>
          {feedback.text}
          <span className="block mt-1 text-[10px] opacity-70">
            Estimativa baseada nos seus registros. O peso oscila de um dia para o outro; olhe a tendência de semanas, não de um dia.
          </span>
        </div>

        {log.length > 0 && (
          <div>
            <button type="button" onClick={() => setShowEntries((v) => !v)} className="text-[11px] font-bold text-zinc-400 underline underline-offset-2">
              {showEntries ? 'Ocultar registros' : `Ver registros (${log.length})`}
            </button>
            {showEntries && (
              <ul className="mt-2 divide-y divide-zinc-800 rounded-xl border border-zinc-800 overflow-hidden">
                {log
                  .slice(-10)
                  .reverse()
                  .map((e) => (
                    <li key={e.date} className="flex items-center justify-between px-3 py-2 text-xs bg-zinc-950/50">
                      <span className="text-zinc-400 tabular-nums">{e.date.split('-').reverse().join('/')}</span>
                      <span className="font-bold text-zinc-100 tabular-nums">{formatKg(e.kg)} kg</span>
                      <button type="button" onClick={() => deleteEntry(e.date)} aria-label="Apagar registro" className="p-1 text-zinc-500 active:text-red-400">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </li>
                  ))}
              </ul>
            )}
          </div>
        )}
        </>
        )}
      </section>

      <section className={cardCls}>
        <CardHeader
          icon={TrendingUp}
          title="Tendências"
          summary={`${meta.label} • ${days} dias • média ${series.avg === null ? '—' : fmt(series.avg)}`}
          open={trendsOpen}
          onToggle={toggleTrends}
        />

        {trendsOpen && (
        <>
        <div className="grid grid-cols-5 gap-1.5">
          {TREND_METRICS.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setMetric(m.id)}
              className={metric === m.id ? chipOn : chipOff}
            >
              {m.label}
            </button>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {[7, 30].map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => setDays(d)}
              className={days === d ? chipOn : chipOff}
            >
              {d} dias
            </button>
          ))}
        </div>

        <TrendChart
          key={metric + days}
          type="bar"
          data={series.points}
          goal={series.goal}
          color={meta.color}
          formatValue={fmt}
          ariaLabel={`Gráfico de ${meta.label} nos últimos ${days} dias`}
        />

        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="rounded-xl bg-zinc-950/60 border border-zinc-800 py-2">
            <p className="text-[10px] text-zinc-500">Média</p>
            <p className="text-xs font-extrabold text-zinc-100 tabular-nums">{series.avg === null ? '—' : fmt(series.avg)}</p>
          </div>
          <div className="rounded-xl bg-zinc-950/60 border border-zinc-800 py-2">
            <p className="text-[10px] text-zinc-500">{metric === 'kcal' ? 'Dias perto da meta' : 'Dias na meta'}</p>
            <p className="text-xs font-extrabold text-zinc-100 tabular-nums">
              {series.hitDays === null ? '—' : `${series.hitDays} de ${series.daysWithData}`}
            </p>
          </div>
          <div className="rounded-xl bg-zinc-950/60 border border-zinc-800 py-2">
            <p className="text-[10px] text-zinc-500">Melhor dia</p>
            <p className="text-xs font-extrabold text-zinc-100 tabular-nums">{series.best ? `${series.best.label}` : '—'}</p>
          </div>
        </div>
        <p className="text-[10px] text-zinc-500 leading-relaxed">
          Água e calorias passam a ser guardadas dia a dia a partir desta versão; os dias anteriores não podem ser recuperados. A média considera só os dias com registro.
        </p>
        </>
        )}
      </section>
    </>
  );
}
