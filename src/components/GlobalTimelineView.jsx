import { useMemo, useState } from 'react';
import {
  Calendar as CalendarIcon,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  Clock,
  Droplet,
  Dumbbell,
  ExternalLink,
  Flame,
  Footprints,
  Moon,
  NotebookPen,
  Search,
  Sparkles,
  Timer,
  Wallet,
  X
} from 'lucide-react';
import { formatIsoDateKey, getTodayKey, parseLocalDateKey } from '../utils/dates.js';
import { addDays } from '../utils/history.js';
import BottomSheet from './BottomSheet.jsx';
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

const FILTER_OPTIONS = [
  { id: 'all', label: 'Tudo' },
  { id: 'workout', label: 'Treino' },
  { id: 'nutrition', label: 'Nutrição' },
  { id: 'hydration', label: 'Água' },
  { id: 'sleep', label: 'Sono' },
  { id: 'selfcare', label: 'Autocuidado' },
  { id: 'steps', label: 'Passos' },
  { id: 'fasting', label: 'Jejum' },
  { id: 'tasks', label: 'Tarefas' },
  { id: 'finances', label: 'Finanças' },
  { id: 'diary', label: 'Diário' },
  { id: 'notes', label: 'Notas & Áudio' }
];

const PERIOD_OPTIONS = [
  { id: 'day', label: 'Dia único' },
  { id: '7d', label: '7 dias' },
  { id: '30d', label: '30 dias' },
  { id: 'all', label: 'Tudo' }
];

const WEEKDAYS_SHORT = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];

const normalizeStr = (v) =>
  String(v || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();

const parseYearMonth = (dateKey) => {
  const dt = parseLocalDateKey(dateKey) || new Date();
  return { year: dt.getFullYear(), month: dt.getMonth() };
};

export default function GlobalTimelineView({
  state,
  selectedDateKey: externalDateKey,
  onSelectDateKey: externalSetDateKey,
  onNavigateEvent
}) {
  const todayKey = getTodayKey();
  const [internalDateKey, setInternalDateKey] = useState(todayKey);
  const [periodMode, setPeriodMode] = useState('day'); // 'day' | '7d' | '30d' | 'all'
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedId, setExpandedId] = useState(null);
  const [detailEvent, setDetailEvent] = useState(null);
  const [calendarOpen, setCalendarOpen] = useState(false);

  const activeDateKey = externalDateKey || internalDateKey || todayKey;
  const initialYm = parseYearMonth(activeDateKey);
  const [calYear, setCalYear] = useState(initialYm.year);
  const [calMonth, setCalMonth] = useState(initialYm.month);

  const setActiveDateKey = (dk) => {
    if (!dk) return;
    setInternalDateKey(dk);
    if (typeof externalSetDateKey === 'function') {
      externalSetDateKey(dk);
    }
    const ym = parseYearMonth(dk);
    setCalYear(ym.year);
    setCalMonth(ym.month);
  };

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

  // Mapa de dias ativos considerando apenas o filtro de categoria (sem inventar dados)
  const activeDayCounts = useMemo(() => {
    const map = new Map();
    (timeline.groups || []).forEach((grp) => {
      if (!grp || !grp.dateKey) return;
      const count = (grp.items || []).filter(
        (ev) => ev && (categoryFilter === 'all' || ev.category === categoryFilter)
      ).length;
      if (count > 0) {
        map.set(grp.dateKey, count);
      }
    });
    return map;
  }, [timeline.groups, categoryFilter]);

  const calendarCells = useMemo(() => {
    const firstOfMonth = new Date(calYear, calMonth, 1);
    const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();
    // Segunda = 0 ... Domingo = 6
    const startOffset = (firstOfMonth.getDay() + 6) % 7;
    const cells = [];
    for (let i = 0; i < startOffset; i += 1) {
      cells.push({ type: 'pad', key: `pad-${i}` });
    }
    for (let day = 1; day <= daysInMonth; day += 1) {
      const dk = formatIsoDateKey(calYear, calMonth, day);
      cells.push({
        type: 'day',
        key: dk,
        day,
        dateKey: dk,
        count: activeDayCounts.get(dk) || 0
      });
    }
    return cells;
  }, [calYear, calMonth, activeDayCounts]);

  const monthLabel = useMemo(() => {
    const dt = new Date(calYear, calMonth, 1);
    const raw = dt.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
    return raw.charAt(0).toUpperCase() + raw.slice(1);
  }, [calYear, calMonth]);

  const shiftMonth = (delta) => {
    const dt = new Date(calYear, calMonth + delta, 1);
    setCalYear(dt.getFullYear());
    setCalMonth(dt.getMonth());
  };

  const filteredGroups = useMemo(() => {
    const q = normalizeStr(searchQuery);
    const min7d = addDays(todayKey, -6);
    const min30d = addDays(todayKey, -29);

    return (timeline.groups || [])
      .filter((grp) => {
        if (!grp || !grp.dateKey) return false;
        if (periodMode === 'day') return grp.dateKey === activeDateKey;
        if (periodMode === '7d') return grp.dateKey >= min7d && grp.dateKey <= todayKey;
        if (periodMode === '30d') return grp.dateKey >= min30d && grp.dateKey <= todayKey;
        return true;
      })
      .map((grp) => {
        const items = (grp.items || []).filter((ev) => {
          if (!ev) return false;
          if (categoryFilter !== 'all' && ev.category !== categoryFilter) return false;
          if (!q) return true;
          const catLabel = TIMELINE_CATEGORY_META[ev.category]?.label || '';
          const hay = normalizeStr(
            `${ev.title || ''} ${ev.subtitle || ''} ${ev.details || ''} ${ev.time || ''} ${catLabel}`
          );
          return hay.includes(q);
        });
        return {
          ...grp,
          items
        };
      })
      .filter((grp) => grp.items.length > 0);
  }, [timeline.groups, periodMode, activeDateKey, todayKey, categoryFilter, searchQuery]);

  const totalFilteredEvents = useMemo(
    () => filteredGroups.reduce((acc, g) => acc + g.items.length, 0),
    [filteredGroups]
  );

  return (
    <div className="space-y-3 min-w-0">
      {/* Seletor de período e data */}
      <div className="bg-zinc-950/90 border border-zinc-800 rounded-2xl p-2.5 space-y-2.5 min-w-0">
        <div className="grid grid-cols-4 gap-1 bg-zinc-900 p-1 rounded-xl border border-zinc-800/80">
          {PERIOD_OPTIONS.map((opt) => {
            const active = periodMode === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setPeriodMode(opt.id)}
                className={
                  'py-1.5 px-2 rounded-lg text-[11px] font-bold transition truncate ' +
                  (active
                    ? 'bg-emerald-500 text-zinc-950'
                    : 'text-zinc-400 hover:text-zinc-200')
                }
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        {periodMode === 'day' && (
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-1.5 min-w-0">
              <button
                type="button"
                onClick={() => setActiveDateKey(addDays(activeDateKey, -1))}
                aria-label="Dia anterior"
                className="p-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-200 transition shrink-0"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => setCalendarOpen((v) => !v)}
                aria-expanded={calendarOpen}
                className="flex-1 min-w-0 px-2.5 py-1.5 rounded-xl bg-zinc-900/90 hover:bg-zinc-800 border border-zinc-800 flex items-center justify-center gap-1.5 text-xs font-bold text-zinc-100 tabular-nums transition"
              >
                <CalendarIcon className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                <span className="truncate">
                  {activeDateKey === todayKey ? `Hoje • ${activeDateKey}` : activeDateKey}
                </span>
              </button>

              {activeDateKey !== todayKey && (
                <button
                  type="button"
                  onClick={() => setActiveDateKey(todayKey)}
                  className="px-2 py-1.5 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/30 text-[11px] font-semibold text-sky-300 transition shrink-0"
                >
                  Hoje
                </button>
              )}

              <button
                type="button"
                onClick={() => setActiveDateKey(addDays(activeDateKey, 1))}
                aria-label="Próximo dia"
                className="p-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-200 transition shrink-0"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            {calendarOpen && (
              <div className="bg-zinc-900/90 border border-zinc-800 rounded-2xl p-2.5 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => shiftMonth(-1)}
                    aria-label="Mês anterior"
                    className="p-1 rounded-lg bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 transition shrink-0"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                  </button>
                  <span className="text-xs font-bold text-zinc-100 truncate">
                    {monthLabel}
                  </span>
                  <button
                    type="button"
                    onClick={() => shiftMonth(1)}
                    aria-label="Próximo mês"
                    className="p-1 rounded-lg bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 transition shrink-0"
                  >
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="grid grid-cols-7 gap-1 text-center">
                  {WEEKDAYS_SHORT.map((wd) => (
                    <span key={wd} className="text-[10px] font-semibold text-zinc-500 py-0.5">
                      {wd}
                    </span>
                  ))}
                </div>

                <div className="grid grid-cols-7 gap-1">
                  {calendarCells.map((cell) => {
                    if (cell.type === 'pad') {
                      return <div key={cell.key} className="h-8" />;
                    }
                    const isSelected = cell.dateKey === activeDateKey;
                    const isToday = cell.dateKey === todayKey;
                    const hasActivity = cell.count > 0;

                    return (
                      <button
                        key={cell.key}
                        type="button"
                        onClick={() => {
                          setActiveDateKey(cell.dateKey);
                          setCalendarOpen(false);
                        }}
                        title={
                          hasActivity
                            ? `${cell.dateKey} • ${cell.count} ${cell.count === 1 ? 'registro' : 'registros'}`
                            : `${cell.dateKey} • Sem registros`
                        }
                        className={
                          'h-8 rounded-xl flex flex-col items-center justify-center relative text-[11px] font-bold tabular-nums transition border ' +
                          (isSelected
                            ? 'bg-emerald-500 text-zinc-950 border-emerald-400'
                            : isToday
                            ? 'bg-sky-500/15 text-sky-300 border-sky-500/35'
                            : hasActivity
                            ? 'bg-zinc-950 text-zinc-100 border-zinc-800 hover:bg-zinc-800'
                            : 'bg-zinc-950/50 text-zinc-500 border-transparent hover:border-zinc-800')
                        }
                      >
                        <span>{cell.day}</span>
                        {hasActivity && (
                          <span
                            className={
                              'w-1 h-1 rounded-full mt-0.5 ' +
                              (isSelected ? 'bg-zinc-950' : 'bg-emerald-400')
                            }
                          />
                        )}
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center justify-between gap-2 pt-1 border-t border-zinc-800/80 text-[10px] text-zinc-400">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 inline-block" />
                    <span>Dia com registros</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveDateKey(todayKey);
                      setCalendarOpen(false);
                    }}
                    className="text-sky-300 hover:underline font-semibold"
                  >
                    Ir para hoje
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Campo de pesquisa */}
        <div className="relative flex items-center">
          <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3 pointer-events-none" />
          <input
            type="text"
            maxLength={60}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value.slice(0, 60))}
            placeholder="Buscar evento, treino, refeição, nota..."
            className="w-full bg-zinc-900 border border-zinc-800 rounded-xl pl-8 pr-8 py-1.5 text-xs text-zinc-100 placeholder-zinc-500 outline-none focus:border-emerald-500/50"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Limpar busca"
              className="text-zinc-400 hover:text-zinc-200 absolute right-2.5 p-0.5"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Filtro por categoria */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {FILTER_OPTIONS.map((f) => {
            const active = categoryFilter === f.id;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => setCategoryFilter(f.id)}
                className={
                  'px-2.5 py-1 rounded-xl text-[11px] font-semibold whitespace-nowrap shrink-0 border transition ' +
                  (active
                    ? 'bg-sky-500/20 border-sky-500/40 text-sky-300'
                    : 'bg-zinc-900/90 border-zinc-800 text-zinc-400 hover:text-zinc-200')
                }
              >
                {f.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Contador de resultados */}
      <div className="flex items-center justify-between gap-2 px-1 text-[11px] text-zinc-400 tabular-nums">
        <span>
          {totalFilteredEvents} {totalFilteredEvents === 1 ? 'acontecimento' : 'acontecimentos'}
        </span>
        {(categoryFilter !== 'all' || searchQuery) && (
          <button
            type="button"
            onClick={() => {
              setCategoryFilter('all');
              setSearchQuery('');
            }}
            className="text-sky-300 hover:underline font-semibold shrink-0"
          >
            Limpar filtros
          </button>
        )}
      </div>

      {/* Lista agrupada por dia ou estado vazio */}
      {filteredGroups.length === 0 ? (
        <div className="bg-zinc-950/80 border border-zinc-800/80 rounded-2xl px-4 py-6 text-center space-y-1">
          <p className="text-xs font-semibold text-zinc-300">Nenhum acontecimento encontrado</p>
          <p className="text-[11px] text-zinc-500">
            Altere o período, categoria ou termo de busca para visualizar outros registros.
          </p>
        </div>
      ) : (
        <div className="space-y-3 min-w-0">
          {filteredGroups.map((grp) => (
            <div key={grp.dateKey} className="space-y-1.5 min-w-0">
              <div className="flex items-center justify-between gap-2 px-1">
                <span className="text-[11px] font-bold text-zinc-300 capitalize truncate">
                  {grp.dayLabel}
                </span>
                <span className="text-[10px] text-zinc-500 tabular-nums shrink-0">
                  {grp.items.length} {grp.items.length === 1 ? 'item' : 'itens'}
                </span>
              </div>

              <div className="space-y-1.5 pl-2 border-l-2 border-zinc-800 min-w-0">
                {grp.items.map((ev) => {
                  const Icon = CATEGORY_ICONS[ev.category] || Clock;
                  const catMeta = TIMELINE_CATEGORY_META[ev.category];
                  const isExpanded = expandedId === ev.id;

                  return (
                    <div
                      key={ev.id}
                      className="bg-zinc-950/90 border border-zinc-800/90 rounded-2xl px-3 py-2 space-y-1.5 min-w-0"
                    >
                      <button
                        type="button"
                        onClick={() => setExpandedId((cur) => (cur === ev.id ? null : ev.id))}
                        className="w-full flex items-center gap-2.5 text-left min-w-0"
                      >
                        <div className="w-7 h-7 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-200 flex items-center justify-center shrink-0">
                          <Icon className="w-3.5 h-3.5" strokeWidth={1.9} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <strong className="text-xs font-bold text-zinc-100 truncate">
                              {ev.title}
                            </strong>
                            {ev.time && (
                              <span className="text-[10px] text-zinc-400 tabular-nums shrink-0">
                                {ev.time}
                              </span>
                            )}
                          </div>
                          <span className="text-[11px] text-zinc-400 block truncate">
                            {catMeta ? `${catMeta.label} • ` : ''}
                            {ev.subtitle}
                          </span>
                        </div>
                      </button>

                      {isExpanded && (
                        <div className="pt-1.5 border-t border-zinc-800/70 flex items-center justify-between gap-2 text-[11px]">
                          <p className="text-zinc-400 min-w-0 flex-1 break-words">
                            {ev.details || 'Sem detalhes adicionais para este registro.'}
                          </p>
                          {typeof onNavigateEvent === 'function' && (
                            <button data-abrir
                              type="button"
                              onClick={() => setDetailEvent(ev)}
                              className="px-2.5 py-1 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-[11px] font-semibold text-zinc-100 inline-flex items-center gap-1 shrink-0 transition"
                            >
                              <span>Abrir</span>
                              <ExternalLink className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      <BottomSheet
        open={Boolean(detailEvent)}
        onClose={() => setDetailEvent(null)}
        title={detailEvent ? detailEvent.title : 'Registro'}
        subtitle={
          detailEvent
            ? [TIMELINE_CATEGORY_META[detailEvent.category]?.label, detailEvent.time].filter(Boolean).join(' • ')
            : undefined
        }
      >
        {detailEvent && (
          <div className="space-y-3">
            {detailEvent.subtitle && (
              <p className="text-xs font-semibold text-zinc-200 break-words">{detailEvent.subtitle}</p>
            )}
            <p className="text-xs text-zinc-400 leading-relaxed break-words">
              {detailEvent.details || 'Sem detalhes adicionais para este registro.'}
            </p>
            {typeof onNavigateEvent === 'function' && (
              <button
                type="button"
                onClick={() => {
                  const ev = detailEvent;
                  setDetailEvent(null);
                  onNavigateEvent(ev);
                }}
                className="w-full py-2.5 rounded-xl bg-emerald-500 text-zinc-950 font-bold text-xs inline-flex items-center justify-center gap-1.5"
              >
                <span>Ir para o registro</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        )}
      </BottomSheet>
    </div>
  );
}
