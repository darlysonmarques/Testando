import { useMemo, useState } from 'react';
import {
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  Clock,
  Droplet,
  Dumbbell,
  Flame,
  Footprints,
  Mic,
  Moon,
  NotebookPen,
  Search,
  Sparkles,
  Timer,
  Wallet,
  X
} from 'lucide-react';
import { formatDatePt, getTodayKey } from '../utils/dates.js';
import { addDays } from '../utils/history.js';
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

const CATEGORY_COLORS = {
  workout: 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300',
  nutrition: 'bg-orange-500/15 border-orange-500/30 text-orange-300',
  hydration: 'bg-sky-500/15 border-sky-500/30 text-sky-300',
  sleep: 'bg-violet-500/15 border-violet-500/30 text-violet-300',
  selfcare: 'bg-sky-500/15 border-sky-500/30 text-sky-300',
  steps: 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300',
  fasting: 'bg-amber-500/15 border-amber-500/30 text-amber-300',
  tasks: 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300',
  finances: 'bg-amber-500/15 border-amber-500/30 text-amber-300',
  diary: 'bg-violet-500/15 border-violet-500/30 text-violet-300',
  notes: 'bg-zinc-800/80 border-zinc-700 text-zinc-200'
};

const FILTER_OPTIONS = [
  { id: 'all', label: 'Todos' },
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
  { id: 'notes', label: 'Notas' }
];

const PERIOD_MODES = [
  { id: 'day', label: 'Dia único' },
  { id: '7d', label: '7 dias' },
  { id: '30d', label: '30 dias' },
  { id: 'all', label: 'Tudo' }
];

const normalizeText = (s) =>
  String(s || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

export default function GlobalTimelineFullView({
  state,
  selectedDateKey,
  onSelectDateKey,
  onNavigateEvent,
  onPlayDiaryAudio,
  playingRecId,
  onOpenPhoto,
  formatDurationMMSS
}) {
  const todayKey = getTodayKey();
  const activeDay = selectedDateKey || todayKey;
  const [periodMode, setPeriodMode] = useState('7d');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedId, setExpandedId] = useState(null);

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

  // Map diary attachments by id for rich inline media preview
  const diaryById = useMemo(() => {
    const map = new Map();
    const list = Array.isArray(state.diaryEntries) ? state.diaryEntries : [];
    list.forEach((d) => {
      if (d && d.id) map.set('tl-diary-' + d.id, d);
    });
    return map;
  }, [state.diaryEntries]);

  const filteredGroups = useMemo(() => {
    const q = normalizeText(searchQuery.trim());
    const min7d = addDays(todayKey, -6);
    const min30d = addDays(todayKey, -29);

    return timeline.groups
      .filter((grp) => {
        if (periodMode === 'day') return grp.dateKey === activeDay;
        if (periodMode === '7d') return grp.dateKey >= min7d && grp.dateKey <= todayKey;
        if (periodMode === '30d') return grp.dateKey >= min30d && grp.dateKey <= todayKey;
        return true;
      })
      .map((grp) => {
        const items = grp.items.filter((ev) => {
          if (categoryFilter !== 'all' && ev.category !== categoryFilter) return false;
          if (!q) return true;
          const catLabel = TIMELINE_CATEGORY_META[ev.category]?.label || '';
          const hay = normalizeText(`${ev.title} ${ev.subtitle} ${ev.details} ${catLabel}`);
          return hay.includes(q);
        });
        return { ...grp, items };
      })
      .filter((grp) => grp.items.length > 0);
  }, [timeline.groups, periodMode, activeDay, todayKey, categoryFilter, searchQuery]);

  const totalFilteredCount = useMemo(
    () => filteredGroups.reduce((acc, g) => acc + g.items.length, 0),
    [filteredGroups]
  );

  const handleStepDay = (delta) => {
    const next = addDays(activeDay, delta);
    if (typeof onSelectDateKey === 'function') onSelectDateKey(next);
  };

  return (
    <div className="space-y-3">
      {/* Seletor de período */}
      <div className="grid grid-cols-4 gap-1 bg-zinc-950 p-1 rounded-2xl border border-zinc-800">
        {PERIOD_MODES.map((pm) => (
          <button
            key={'gt_period_' + pm.id}
            type="button"
            onClick={() => setPeriodMode(pm.id)}
            className={
              'py-1.5 px-2 rounded-xl text-[11px] font-bold transition whitespace-nowrap ' +
              (periodMode === pm.id
                ? 'bg-emerald-500 text-zinc-950'
                : 'text-zinc-400 hover:text-zinc-200')
            }
          >
            {pm.label}
          </button>
        ))}
      </div>

      {/* Navegação rápida entre datas quando em Dia único */}
      {periodMode === 'day' && (
        <div className="flex items-center justify-between gap-2 bg-zinc-950/90 border border-zinc-800 rounded-2xl px-2.5 py-2">
          <button
            type="button"
            onClick={() => handleStepDay(-1)}
            aria-label="Dia anterior"
            className="w-8 h-8 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 flex items-center justify-center text-zinc-200 shrink-0 transition"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <div className="flex items-center gap-2 min-w-0">
            <input
              type="date"
              value={activeDay}
              onChange={(e) => {
                if (e.target.value && typeof onSelectDateKey === 'function') {
                  onSelectDateKey(e.target.value);
                }
              }}
              className="bg-transparent text-xs font-bold text-zinc-100 tabular-nums focus:outline-none text-center"
            />
            {activeDay !== todayKey && (
              <button
                type="button"
                onClick={() => typeof onSelectDateKey === 'function' && onSelectDateKey(todayKey)}
                className="px-2 py-0.5 rounded-lg bg-sky-500/15 border border-sky-500/30 text-[10px] font-bold text-sky-300 shrink-0"
              >
                Hoje
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => handleStepDay(1)}
            aria-label="Próximo dia"
            className="w-8 h-8 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 flex items-center justify-center text-zinc-200 shrink-0 transition"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Pesquisa */}
      <div className="relative flex items-center">
        <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3 pointer-events-none" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Pesquisar acontecimentos, treinos, refeições..."
          className="w-full bg-zinc-950/90 border border-zinc-800 focus:border-sky-500/50 rounded-2xl pl-8 pr-8 py-2 text-xs text-zinc-100 placeholder-zinc-500 focus:outline-none"
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => setSearchQuery('')}
            aria-label="Limpar busca"
            className="absolute right-2.5 text-zinc-500 hover:text-zinc-200"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Filtro horizontal por categoria */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
        {FILTER_OPTIONS.map((opt) => {
          const active = categoryFilter === opt.id;
          return (
            <button
              key={'gt_cat_' + opt.id}
              type="button"
              onClick={() => setCategoryFilter(opt.id)}
              className={
                'px-2.5 py-1 rounded-xl text-[11px] font-semibold border whitespace-nowrap shrink-0 transition ' +
                (active
                  ? 'bg-sky-500/20 border-sky-500/40 text-sky-300'
                  : 'bg-zinc-950/80 border-zinc-800 text-zinc-400 hover:text-zinc-200')
              }
            >
              {opt.label}
            </button>
          );
        })}
      </div>

      {/* Contagem */}
      <div className="flex items-center justify-between text-[11px] text-zinc-500 px-0.5 tabular-nums">
        <span>
          {totalFilteredCount}{' '}
          {totalFilteredCount === 1 ? 'acontecimento encontrado' : 'acontecimentos encontrados'}
        </span>
        {periodMode === 'day' && <span>{formatDatePt(activeDay)}</span>}
      </div>

      {/* Lista agrupada por dia */}
      {filteredGroups.length === 0 ? (
        <div className="bg-zinc-950/80 border border-zinc-800/80 rounded-2xl p-4 text-center space-y-1">
          <p className="text-xs font-semibold text-zinc-300">Nenhum acontecimento neste filtro</p>
          <p className="text-[11px] text-zinc-500">
            Altere o período, limpe a busca ou registre atividades nos módulos do app.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredGroups.map((group) => (
            <div key={'gt_day_' + group.dateKey} className="space-y-1.5">
              <div className="flex items-center justify-between px-1">
                <span className="text-[11px] font-bold text-zinc-300 capitalize">
                  {group.dayLabel}
                </span>
                <span className="text-[10px] text-zinc-500 tabular-nums">
                  {group.items.length} {group.items.length === 1 ? 'evento' : 'eventos'}
                </span>
              </div>

              <div className="space-y-1.5 pl-2 border-l-2 border-zinc-800">
                {group.items.map((ev) => {
                  const Icon = CATEGORY_ICONS[ev.category] || Clock;
                  const badgeCls = CATEGORY_COLORS[ev.category] || CATEGORY_COLORS.notes;
                  const catLabel = TIMELINE_CATEGORY_META[ev.category]?.label || '';
                  const isExpanded = expandedId === ev.id;
                  const diaryOrig = diaryById.get(ev.id);

                  return (
                    <div
                      key={ev.id}
                      className="bg-zinc-950/90 border border-zinc-800 rounded-2xl p-2.5 space-y-2"
                    >
                      <button
                        type="button"
                        onClick={() => setExpandedId((cur) => (cur === ev.id ? null : ev.id))}
                        className="w-full flex items-center gap-2.5 text-left min-w-0"
                      >
                        <div className={`w-8 h-8 rounded-xl border flex items-center justify-center shrink-0 ${badgeCls}`}>
                          <Icon className="w-4 h-4" strokeWidth={1.9} />
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-xs font-bold text-zinc-100 truncate">{ev.title}</p>
                            {ev.time && (
                              <span className="text-[10px] text-zinc-400 tabular-nums shrink-0">
                                {ev.time}
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-zinc-400 truncate">
                            {catLabel ? `${catLabel} • ` : ''}
                            {ev.subtitle}
                          </p>
                        </div>
                      </button>

                      {/* Anexos de áudio e foto do diário quando presentes */}
                      {diaryOrig && Array.isArray(diaryOrig.audioAttachments) && diaryOrig.audioAttachments.length > 0 && (
                        <div className="space-y-1">
                          {diaryOrig.audioAttachments.map((att, aIdx) => {
                            const tlPlayKey = 'gt_diary_' + ev.id + '_' + aIdx;
                            return (
                              <div
                                key={tlPlayKey}
                                className="p-2 rounded-xl bg-zinc-900 border border-zinc-800 flex items-center justify-between gap-2"
                              >
                                <div className="flex items-center gap-1.5 min-w-0">
                                  <Mic className="w-3 h-3 text-rose-400 shrink-0" />
                                  <span className="text-[11px] font-bold text-zinc-200 truncate">
                                    {att.title || 'Áudio'}
                                  </span>
                                  {typeof formatDurationMMSS === 'function' && (
                                    <span className="text-[10px] text-zinc-400 tabular-nums shrink-0">
                                      ({formatDurationMMSS(att.durationSec)})
                                    </span>
                                  )}
                                </div>
                                {typeof onPlayDiaryAudio === 'function' && (
                                  <button
                                    type="button"
                                    onClick={() => onPlayDiaryAudio(att, tlPlayKey)}
                                    className="px-2 py-0.5 rounded-lg bg-emerald-500/15 border border-emerald-500/35 text-[10px] font-bold text-emerald-300 shrink-0"
                                  >
                                    {playingRecId === tlPlayKey ? 'Pausar' : 'Ouvir'}
                                  </button>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}

                      {diaryOrig && diaryOrig.photoDataUrl && typeof onOpenPhoto === 'function' && (
                        <button
                          type="button"
                          onClick={() => onOpenPhoto(diaryOrig.photoDataUrl)}
                          className="block w-full rounded-xl overflow-hidden border border-zinc-800"
                        >
                          <img
                            src={diaryOrig.photoDataUrl}
                            alt={ev.title}
                            className="w-full max-h-32 object-cover"
                          />
                        </button>
                      )}

                      {isExpanded && (
                        <div className="pt-2 border-t border-zinc-800/80 flex items-center justify-between gap-2 text-[11px]">
                          <p className="text-zinc-400 min-w-0 flex-1 break-words">
                            {ev.details || 'Sem observações adicionais registradas.'}
                          </p>
                          {typeof onNavigateEvent === 'function' && (
                            <button
                              type="button"
                              onClick={() => onNavigateEvent(ev)}
                              className="px-3 py-1 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-[11px] font-semibold text-zinc-100 shrink-0 transition"
                            >
                              Abrir registro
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
    </div>
  );
}
