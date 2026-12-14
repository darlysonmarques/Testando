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
  Wallet
} from 'lucide-react';
import { getTodayKey } from '../utils/dates.js';
import { buildSmartSummaryByMode } from '../utils/weeklySummary.js';

const PERIOD_TABS = [
  { id: '7d', label: '7 dias' },
  { id: '30d', label: '30 dias' }
];

const VISIBLE_ROWS = 4;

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

const HEADLINE_TONE_CLASS = {
  good: 'text-emerald-300',
  warn: 'text-amber-300',
  neutral: 'text-zinc-200'
};

const BADGE_TONE_CLASS = {
  good: 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300',
  warn: 'bg-amber-500/15 border-amber-500/30 text-amber-300',
  sky: 'bg-sky-500/15 border-sky-500/30 text-sky-300',
  neutral: 'bg-zinc-900 border-zinc-800 text-zinc-300'
};

const formatDiffBadge = (ind) => {
  const d = ind?.delta;
  if (!d || d.direction === 'none') return null;
  if (d.direction === 'new') return { text: 'Novo', tone: 'sky', icon: ArrowUpRight };
  if (d.direction === 'flat' || d.diff === 0) return { text: 'Igual', tone: 'neutral', icon: Minus };

  const absDiff = Math.abs(d.diff);
  let diffStr;
  if (ind.id === 'expense' || ind.id === 'income') {
    diffStr = `R$ ${absDiff.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  } else if (Number.isInteger(absDiff)) {
    diffStr = absDiff.toLocaleString('pt-BR');
  } else {
    diffStr = absDiff.toFixed(1).replace('.', ',');
  }
  if (ind.id === 'weight') diffStr += ' kg';

  const sign = d.diff > 0 ? '+' : '−';
  const showPct = typeof d.pct === 'number' && d.pct !== 0 && ind.id !== 'weight';
  const pctStr = showPct ? ` (${d.pct > 0 ? '+' : ''}${String(d.pct).replace('.', ',')}%)` : '';
  const icon = d.direction === 'up' ? ArrowUpRight : ArrowDownRight;
  const tone = d.favorable === true ? 'good' : d.favorable === false ? 'warn' : 'neutral';

  return { text: `${sign}${diffStr}${pctStr}`, tone, icon };
};

export default function WeeklySummaryCard({ state, open, onToggle }) {
  const [periodMode, setPeriodMode] = useState('7d');
  const [expandedId, setExpandedId] = useState(null);
  const [showAll, setShowAll] = useState(false);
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
      state.diaryEntries,
      state.caloriePhase,
      periodMode,
      todayKey
    ]
  );

  const periodText = summary.periodLabel.replace(' a ', ' – ');
  const previousText = summary.previousPeriodLabel.replace(' a ', ' – ');
  const subtitle =
    summary.isSunday && periodMode === '7d'
      ? `Fechamento de domingo • ${periodText}`
      : `${summary.modeLabel} • ${periodText}`;

  const rows = showAll ? summary.indicators : summary.indicators.slice(0, VISIBLE_ROWS);
  const hiddenCount = Math.max(0, summary.indicators.length - VISIBLE_ROWS);

  return (
    <section className="bg-zinc-900/75 border border-zinc-800 rounded-3xl p-4 space-y-3 min-w-0">
      <div className="flex items-center justify-between gap-2.5 min-w-0">
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          <div className="w-10 h-10 rounded-2xl bg-amber-500/15 border border-amber-500/35 text-amber-300 flex items-center justify-center shrink-0">
            <BarChart3 className="w-5 h-5" strokeWidth={2} />
          </div>
          <div className="min-w-0 flex-1">
            <h3 className="text-sm font-bold text-zinc-100 leading-snug">Sua evolução</h3>
            <span className="text-[11px] text-zinc-400 block leading-snug break-words tabular-nums">{subtitle}</span>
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

      {/* Resumo em uma frase: visível mesmo com o card fechado */}
      <div className="min-w-0 space-y-0.5">
        <p className={'text-xs font-semibold ' + (HEADLINE_TONE_CLASS[summary.headlineTone] || HEADLINE_TONE_CLASS.neutral)}>
          {summary.headline}
        </p>
        {summary.facts.length > 0 && (
          <p className="text-[11px] text-zinc-400 break-words">{summary.facts.join(' • ')}</p>
        )}
      </div>

      {open && (
        <div className="pt-2.5 border-t border-zinc-800/80 space-y-2.5 min-w-0">
          <div className="grid grid-cols-2 gap-1 bg-zinc-950 p-1 rounded-xl border border-zinc-800/80">
            {PERIOD_TABS.map((tab) => {
              const active = periodMode === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setPeriodMode(tab.id);
                    setExpandedId(null);
                    setShowAll(false);
                  }}
                  className={
                    'py-1.5 px-2 rounded-lg text-[11px] font-bold transition truncate ' +
                    (active ? 'bg-emerald-500 text-zinc-950' : 'text-zinc-400 hover:text-zinc-200')
                  }
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <p className="px-1 text-[10px] text-zinc-500 leading-snug break-words tabular-nums">
            Comparando com {previousText}
          </p>

          {summary.indicators.length === 0 ? (
            <div className="bg-zinc-950/80 border border-zinc-800/80 rounded-2xl px-3 py-4 text-center">
              <p className="text-xs text-zinc-400">
                Sem registros suficientes neste período para comparação.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5 min-w-0">
              <div className="space-y-1.5">
                {rows.map((ind) => {
                  const Icon = CATEGORY_ICONS[ind.category] || Activity;
                  const badge = formatDiffBadge(ind);
                  const BadgeIcon = badge?.icon || Minus;
                  const isExpanded = expandedId === ind.id;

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
                                  BADGE_TONE_CLASS[badge.tone]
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
                              antes: {ind.formattedPrevious}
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
                              Agora: {ind.formattedCurrent} • Antes: {ind.formattedPrevious}
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {hiddenCount > 0 && (
                <button
                  type="button"
                  onClick={() => setShowAll((v) => !v)}
                  className="w-full py-1.5 rounded-xl bg-zinc-950/70 border border-zinc-800/80 text-[11px] font-semibold text-zinc-300 hover:text-zinc-100 transition"
                >
                  {showAll ? 'Mostrar menos' : `Ver mais ${hiddenCount}`}
                </button>
              )}

              {summary.highlights.length > 0 && (
                <div className="bg-zinc-950/85 border border-zinc-800/85 rounded-2xl p-3 space-y-2 min-w-0">
                  <div className="flex items-center gap-1.5">
                    <Award className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    <span className="text-[11px] font-bold text-zinc-200 truncate">Destaques</span>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {summary.highlights.map((hl) => (
                      <div
                        key={hl.id}
                        className="bg-zinc-900/90 border border-zinc-800/80 rounded-xl px-2.5 py-1.5 min-w-0"
                      >
                        <span className="text-[10px] text-zinc-400 block leading-snug break-words">{hl.label}</span>
                        <strong className="text-xs font-bold text-zinc-100 tabular-nums block leading-snug break-words">
                          {hl.value}
                        </strong>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <p className="px-1 text-[10px] leading-snug text-zinc-500">
                Verde = melhorou • Âmbar = piorou • Cinza = neutro.
                {summary.todayExcluded ? ' Médias não contam o dia de hoje, que ainda está em andamento.' : ''}
              </p>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
