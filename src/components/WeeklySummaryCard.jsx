import { useMemo, useState } from 'react';
import {
  Activity,
  ArrowDownRight,
  ArrowUpRight,
  Award,
  BarChart3,
  CheckSquare,
  ChevronDown,
  Droplet,
  Dumbbell,
  Flame,
  Footprints,
  Minus,
  Moon,
  Scale,
  Sparkles,
  TrendingDown,
  TrendingUp,
  Wallet
} from 'lucide-react';
import { getTodayKey } from '../utils/dates.js';
import { buildSmartSummaryByMode } from '../utils/weeklySummary.js';

const PERIOD_TABS = [
  { id: 'week', label: 'Semana' },
  { id: '7d', label: '7 dias' },
  { id: '30d', label: '30 dias' }
];

const CATEGORY_ICONS = {
  workout: Dumbbell,
  nutrition: Flame,
  hydration: Droplet,
  sleep: Moon,
  steps: Footprints,
  body: Scale,
  selfcare: Sparkles,
  tasks: CheckSquare,
  finance: Wallet
};

const formatDiffBadge = (ind) => {
  const d = ind?.delta;
  if (!d) return null;
  if (d.direction === 'new') return { text: 'Novo', tone: 'sky', icon: ArrowUpRight };
  if (d.direction === 'flat' || d.diff === 0) return { text: '0', tone: 'neutral', icon: Minus };

  const absDiff = Math.abs(d.diff);
  const diffStr =
    ind.id === 'finance' || ind.id === 'expense' || ind.id === 'income'
      ? `R$ ${absDiff.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
      : Number.isInteger(absDiff)
        ? absDiff.toLocaleString('pt-BR')
        : absDiff.toFixed(1).replace('.', ',');

  const sign = d.diff > 0 ? '+' : '−';
  const pctStr = typeof d.pct === 'number' && d.pct !== 0 ? ` (${d.pct > 0 ? '+' : ''}${String(d.pct).replace('.', ',')}%)` : '';
  const icon = d.direction === 'up' ? ArrowUpRight : ArrowDownRight;
  const tone = d.favorable ? 'emerald' : 'neutral';

  return {
    text: `${sign}${diffStr}${pctStr}`,
    tone,
    icon
  };
};

function ComparativeBars({ indicators }) {
  const chartable = useMemo(
    () =>
      (indicators || [])
        .filter(
          (ind) =>
            typeof ind.currentValue === 'number' &&
            Number.isFinite(ind.currentValue) &&
            ind.currentValue > 0 &&
            ind.id !== 'weight'
        )
        .slice(0, 5),
    [indicators]
  );

  if (chartable.length === 0) return null;

  return (
    <div className="bg-zinc-950/85 border border-zinc-800/85 rounded-2xl p-3 space-y-2.5 min-w-0">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-bold text-zinc-200 truncate">Comparativo visual</span>
        <div className="flex items-center gap-3 text-[10px] text-zinc-400 shrink-0">
          <span className="inline-flex items-center gap-1">
            <span className="w-2 h-2 rounded-sm bg-emerald-400 inline-block" />
            <span>Atual</span>
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2 h-2 rounded-sm bg-sky-400/70 inline-block" />
            <span>Anterior</span>
          </span>
        </div>
      </div>

      <div className="space-y-2">
        {chartable.map((ind) => {
          const cur = Math.max(0, Number(ind.currentValue) || 0);
          const prev = Math.max(0, Number(ind.previousValue) || 0);
          const maxVal = Math.max(cur, prev, 1);
          const curPct = Math.min(100, Math.round((cur / maxVal) * 100));
          const prevPct = Math.min(100, Math.round((prev / maxVal) * 100));

          return (
            <div key={ind.id} className="space-y-1 min-w-0">
              <div className="flex items-center justify-between gap-2 text-[10px] text-zinc-400 tabular-nums">
                <span className="truncate text-zinc-300">{ind.label}</span>
                <span className="shrink-0">
                  {ind.formattedCurrent} • Ant: {ind.formattedPrevious}
                </span>
              </div>
              <div className="space-y-1">
                <div className="h-1.5 w-full rounded-full bg-zinc-900 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-emerald-400 transition-all duration-300"
                    style={{ width: `${curPct}%` }}
                  />
                </div>
                <div className="h-1.5 w-full rounded-full bg-zinc-900 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-sky-400/70 transition-all duration-300"
                    style={{ width: `${prevPct}%` }}
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function WeeklySummaryCard({ state, open, onToggle }) {
  const [periodMode, setPeriodMode] = useState('7d');
  const [expandedId, setExpandedId] = useState(null);
  const todayKey = getTodayKey();

  const summary = useMemo(
    () => buildSmartSummaryByMode(state, periodMode, new Date()),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [
      state.dayTotals,
      state.stepsHistory,
      state.workoutLogs,
      state.cardioLogs,
      state.sleepTracker,
      state.weightLog,
      state.selfCareLogs,
      state.todos,
      state.finances,
      state.streak,
      state.diaryEntries,
      periodMode,
      todayKey
    ]
  );

  const periodText = summary.periodLabel.replace(' a ', ' – ');

  return (
    <section className="bg-zinc-900/75 border border-zinc-800 rounded-3xl p-4 space-y-3 min-w-0">
      <div className="flex items-center justify-between gap-2.5 min-w-0">
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          <div className="w-10 h-10 rounded-2xl bg-amber-500/15 border border-amber-500/35 text-amber-300 flex items-center justify-center shrink-0">
            <BarChart3 className="w-5 h-5" strokeWidth={2} />
          </div>
          <div className="min-w-0 flex-1">
            <h3 className="text-sm font-bold text-zinc-100 truncate">Resumo semanal</h3>
            <span className="text-[11px] text-zinc-400 block truncate tabular-nums">
              {summary.isSunday && periodMode !== '30d'
                ? `Fechamento de domingo • ${periodText}`
                : `${summary.modeLabel} • ${periodText}`}
            </span>
          </div>
        </div>
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={open}
          className="px-3 py-1.5 rounded-xl bg-zinc-950/90 hover:bg-zinc-800/90 border border-zinc-800 text-xs font-semibold text-zinc-200 transition shrink-0"
        >
          {open ? 'Ocultar' : 'Abrir'}
        </button>
      </div>

      {open && (
        <div className="pt-2.5 border-t border-zinc-800/80 space-y-2.5 min-w-0">
          {/* Seletor de período comparativo */}
          <div className="grid grid-cols-3 gap-1 bg-zinc-950 p-1 rounded-xl border border-zinc-800/80">
            {PERIOD_TABS.map((tab) => {
              const active = periodMode === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setPeriodMode(tab.id)}
                  className={
                    'py-1.5 px-2 rounded-lg text-[11px] font-bold transition truncate ' +
                    (active
                      ? 'bg-emerald-500 text-zinc-950'
                      : 'text-zinc-400 hover:text-zinc-200')
                  }
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-between gap-2 px-1 text-[10px] text-zinc-500 tabular-nums">
            <span className="truncate">Atual: {summary.periodLabel}</span>
            <span className="truncate shrink-0">Anterior: {summary.previousPeriodLabel}</span>
          </div>

          {summary.indicators.length === 0 ? (
            <div className="bg-zinc-950/80 border border-zinc-800/80 rounded-2xl px-3 py-4 text-center">
              <p className="text-xs text-zinc-400">
                Sem registros suficientes neste período para comparação.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5 min-w-0">
              {/* Indicadores comparativos expansíveis */}
              <div className="space-y-1.5">
                {summary.indicators.map((ind) => {
                  const Icon = CATEGORY_ICONS[ind.category] || Activity;
                  const badge = formatDiffBadge(ind);
                  const BadgeIcon = badge?.icon || Minus;
                  const isExpanded = expandedId === ind.id;

                  const badgeClass =
                    badge?.tone === 'emerald'
                      ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300'
                      : badge?.tone === 'sky'
                        ? 'bg-sky-500/15 border-sky-500/30 text-sky-300'
                        : 'bg-zinc-900 border-zinc-800 text-zinc-300';

                  return (
                    <div
                      key={ind.id}
                      className="bg-zinc-950/85 border border-zinc-800/85 rounded-2xl px-3 py-2 space-y-1.5 min-w-0"
                    >
                      <button
                        type="button"
                        onClick={() => setExpandedId((cur) => (cur === ind.id ? null : ind.id))}
                        aria-expanded={isExpanded}
                        className="w-full flex items-center gap-2.5 text-left min-w-0"
                      >
                        <div className="w-8 h-8 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-300 flex items-center justify-center shrink-0">
                          <Icon className="w-4 h-4" strokeWidth={1.9} />
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] text-zinc-400 truncate">{ind.label}</span>
                            {badge && (
                              <span
                                className={
                                  'px-1.5 py-0.5 rounded-md border text-[10px] font-bold tabular-nums inline-flex items-center gap-0.5 shrink-0 ' +
                                  badgeClass
                                }
                              >
                                <BadgeIcon className="w-3 h-3 shrink-0" />
                                <span className="truncate">{badge.text}</span>
                              </span>
                            )}
                          </div>

                          <div className="flex items-baseline justify-between gap-2 mt-0.5">
                            <strong className="text-xs font-bold text-zinc-100 tabular-nums truncate">
                              {ind.formattedCurrent}
                            </strong>
                            <span className="text-[10px] text-zinc-500 tabular-nums shrink-0">
                              Ant: {ind.formattedPrevious}
                            </span>
                          </div>
                        </div>

                        <ChevronDown
                          className={
                            'w-3.5 h-3.5 text-zinc-500 shrink-0 transition-transform ' +
                            (isExpanded ? 'rotate-180' : '')
                          }
                        />
                      </button>

                      {isExpanded && (
                        <div className="pt-1.5 border-t border-zinc-800/70 space-y-1 text-[11px] text-zinc-400">
                          {ind.details && ind.details.length > 0 ? (
                            ind.details.map((line, i) => (
                              <p key={i} className="tabular-nums break-words">
                                {line}
                              </p>
                            ))
                          ) : (
                            <p className="tabular-nums">
                              Atual: {ind.formattedCurrent} • Anterior: {ind.formattedPrevious}
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Gráfico comparativo minimalista */}
              <ComparativeBars indicators={summary.indicators} />

              {/* Análise de evolução / tendências baseada exclusivamente nos dados registrados */}
              {summary.trends && summary.trends.length > 0 && (
                <div className="bg-zinc-950/85 border border-zinc-800/85 rounded-2xl p-3 space-y-2 min-w-0">
                  <span className="text-[11px] font-bold text-zinc-200 block">
                    Análise de evolução
                  </span>
                  <div className="space-y-1.5">
                    {summary.trends.map((tr) => {
                      const TrendIcon = tr.direction === 'up' ? TrendingUp : TrendingDown;
                      const iconColor = tr.favorable ? 'text-emerald-400' : 'text-sky-400';
                      return (
                        <div
                          key={tr.id}
                          className="flex items-start gap-2 text-[11px] text-zinc-300 min-w-0"
                        >
                          <TrendIcon className={`w-3.5 h-3.5 mt-0.5 shrink-0 ${iconColor}`} />
                          <p className="min-w-0 flex-1 break-words">
                            <strong className="font-semibold text-zinc-100">{tr.label}:</strong>{' '}
                            <span className="text-zinc-400">{tr.summary}</span>
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Recordes e destaques */}
              {summary.highlights && summary.highlights.length > 0 && (
                <div className="bg-zinc-950/85 border border-zinc-800/85 rounded-2xl p-3 space-y-2 min-w-0">
                  <div className="flex items-center gap-1.5">
                    <Award className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    <span className="text-[11px] font-bold text-zinc-200 truncate">
                      Recordes e destaques
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {summary.highlights.map((hl) => (
                      <div
                        key={hl.id}
                        className="bg-zinc-900/90 border border-zinc-800/80 rounded-xl px-2.5 py-1.5 min-w-0"
                      >
                        <span className="text-[10px] text-zinc-400 block truncate">
                          {hl.label}
                        </span>
                        <strong className="text-xs font-bold text-zinc-100 tabular-nums block truncate">
                          {hl.value}
                        </strong>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
