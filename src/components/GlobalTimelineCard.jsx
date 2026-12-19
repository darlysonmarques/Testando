import { useMemo, useState } from 'react';
import { Clock, Droplet, Dumbbell, Flame, Footprints, Moon, NotebookPen, Sparkles, Wallet, CheckSquare, Timer, ChevronRight } from 'lucide-react';
import BottomSheet from './BottomSheet.jsx';
import { getTodayKey } from '../utils/dates.js';
import { buildGlobalTimelineEvents, TIMELINE_CATEGORY_META } from '../utils/globalTimeline.js';

const CATEGORY_ICONS = {
  workout: Dumbbell,
  nutrition: Flame,
  hydration: Droplet,
  sleep: Moon,
  selfcare: Sparkles,
  steps: Footprints,
  fasting: Timer,
  tasks: CheckSquare,
  finances: Wallet,
  diary: NotebookPen,
  notes: NotebookPen
};

export default function GlobalTimelineCard({ state, open, onToggle, onOpenFullTimeline, onNavigateEvent }) {
  const [expandedId, setExpandedId] = useState(null);
  const todayKey = getTodayKey();

  const timeline = useMemo(
    () => buildGlobalTimelineEvents(state, { todayKey }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [
      state.workoutLogs,
      state.cardioLogs,
      state.calorieLogs,
      state.waterLogs,
      state.sleepTracker,
      state.selfCareLogs,
      state.steps,
      state.lastStepDate,
      state.intermittentFasting,
      state.todos,
      state.finances,
      state.diaryEntries,
      state.notes,
      state.recordings,
      todayKey
    ]
  );

  const recentItems = timeline.todayEvents.slice(0, 5);
  const totalToday = timeline.todayEvents.length;

  return (
    <section className="bg-zinc-900/75 border border-zinc-800/80 px-4 py-2.5 min-w-0 rounded-full">
      <div className="flex items-center justify-between gap-3 min-w-0">
        <button
          type="button"
          onClick={onToggle}
          aria-haspopup="dialog"
          className="flex items-center gap-2.5 min-w-0 flex-1 text-left"
        >
          <Clock className="w-4 h-4 text-cyan-400 shrink-0" strokeWidth={2} />
          <span className="text-sm font-semibold text-zinc-100 apx-wrap">Linha do tempo</span>
        </button>

        <button
          type="button"
          onClick={onToggle}
          aria-haspopup="dialog"
          className="inline-flex items-center gap-1 text-xs font-medium text-zinc-400 hover:text-zinc-200 transition shrink-0 whitespace-nowrap tabular-nums"
        >
          <span>
            {totalToday > 0
              ? `${totalToday} ${totalToday === 1 ? 'registro hoje' : 'registros hoje'}`
              : 'Sem registros hoje'}
          </span>
          <ChevronRight className="w-3.5 h-3.5 text-zinc-500" strokeWidth={2} />
        </button>
      </div>

      <BottomSheet
        open={Boolean(open)}
        onClose={() => onToggle?.()}
        title="Linha do tempo"
        subtitle={totalToday > 0 ? `${totalToday} ${totalToday === 1 ? 'registro hoje' : 'registros hoje'}` : 'Sem registros hoje'}
      >
        <div className="space-y-2">
          {recentItems.length === 0 ? (
            <div className="bg-zinc-950/80 border border-zinc-800/80 rounded-2xl px-3 py-2.5 text-center">
              <p className="text-xs text-zinc-400">Nenhum acontecimento registrado hoje ainda.</p>
            </div>
          ) : (
            <div className="space-y-1.5">
              {recentItems.map((ev) => {
                const Icon = CATEGORY_ICONS[ev.category] || Clock;
                const catMeta = TIMELINE_CATEGORY_META[ev.category];
                const isExpanded = expandedId === ev.id;
                return (
                  <div
                    key={ev.id}
                    className="bg-zinc-950/80 border border-zinc-800/80 rounded-2xl px-3 py-2 space-y-1.5"
                  >
                    <button
                      type="button"
                      onClick={() => setExpandedId((cur) => (cur === ev.id ? null : ev.id))}
                      className="w-full flex items-center gap-2.5 text-left min-w-0"
                    >
                      <div className="w-7 h-7 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-300 flex items-center justify-center shrink-0">
                        <Icon className="w-3.5 h-3.5" strokeWidth={1.9} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <strong className="text-xs font-bold text-zinc-100 apx-wrap">
                            {ev.title}
                          </strong>
                          {ev.time && (
                            <span className="text-[10px] text-zinc-500 tabular-nums shrink-0">
                              {ev.time}
                            </span>
                          )}
                        </div>
                        <span className="text-[11px] text-zinc-400 block apx-wrap">
                          {catMeta ? `${catMeta.label} • ` : ''}
                          {ev.subtitle}
                        </span>
                      </div>
                    </button>

                    {isExpanded && (
                      <div className="pt-1.5 border-t border-zinc-800/70 flex items-center justify-between gap-2 text-[11px]">
                        <p className="text-zinc-400 min-w-0 flex-1 break-words">
                          {ev.details || 'Sem detalhes adicionais.'}
                        </p>
                        {typeof onNavigateEvent === 'function' && (
                          <button
                            type="button"
                            onClick={() => {
                              onToggle?.();
                              onNavigateEvent(ev);
                            }}
                            className="px-2.5 py-1 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-[11px] font-semibold text-zinc-200 shrink-0 transition"
                          >
                            Ir
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {typeof onOpenFullTimeline === 'function' && (
            <div className="pt-1 flex items-center justify-between gap-2">
              <span className="text-[10px] text-zinc-500 tabular-nums apx-wrap">
                {timeline.events.length} no histórico total
              </span>
              <button
                type="button"
                onClick={() => {
                  onToggle?.();
                  onOpenFullTimeline();
                }}
                className="px-3 py-1 rounded-full bg-zinc-950/90 hover:bg-zinc-800 border border-zinc-800 text-[11px] font-semibold text-zinc-200 transition shrink-0"
              >
                Histórico
              </button>
            </div>
          )}
        </div>
      </BottomSheet>
    </section>
  );
}
