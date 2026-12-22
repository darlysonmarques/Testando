import { Calendar, ChevronLeft, ChevronRight, ArrowLeft, Footprints, Trophy, BarChart3 } from 'lucide-react';
import { MONTHS_PT } from '../../data/constants.js';
import { clampRange, getTodayKey } from '../../utils/dates.js';
import { triggerHaptic } from '../../utils/device.js';

/** Módulo de passos: visão geral, histórico e metas. */
export default function StepsModal({ ctx }) {
  const {
    awardDailyXp,
    nightMode,
    setState,
    setStepsGoalDraft,
    setStepsHistoryMonth,
    setStepsManualAddDraft,
    setStepsManualKmDraft,
    setStepsManualMode,
    setStepsModuleOpen,
    setStepsPerKmAvgDraft,
    setStepsSelectedDayKey,
    setStepsSubTab,
    state,
    stepsGoalDraft,
    stepsHistoryMonth,
    stepsManualAddDraft,
    stepsManualKmDraft,
    stepsManualMode,
    stepsModuleOpen,
    stepsPerKmAvgDraft,
    stepsSelectedDayKey,
    stepsSubTab,
    triggerToast
  } = ctx;

  return (
    <>
      {stepsModuleOpen && (() => {
        const todayKey = getTodayKey();
        const currentSteps = Number(state.steps) || 0;
        const dailyGoal = Math.max(500, Number(state.stepsGoal) || 8000);
        const pctRaw = (currentSteps / dailyGoal) * 100;
        const pctDisplay = Math.min(100, Math.round(pctRaw));
        const distKm = (currentSteps * 0.00075).toFixed(2);
        const burnedKcal = Math.round(currentSteps * 0.04);
        const activeMinutes = Math.round(currentSteps / 105);

        const rawHist =
          state.stepsHistory && typeof state.stepsHistory === 'object' ? state.stepsHistory : {};
        const mergedHistory = { ...rawHist };
        if (currentSteps > 0 || mergedHistory[todayKey] !== undefined) {
          mergedHistory[todayKey] = Math.max(Number(mergedHistory[todayKey]) || 0, currentSteps);
        }

        // Daily record across all recorded days
        let recordSteps = currentSteps;
        let recordDateKey = currentSteps > 0 ? todayKey : '';
        Object.entries(mergedHistory).forEach(([dk, val]) => {
          const n = Number(val) || 0;
          if (n > recordSteps) {
            recordSteps = n;
            recordDateKey = dk;
          }
        });

        const formatBrShort = (dk) => {
          const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(dk || ''));
          return m ? `${m[3]}/${m[2]}/${m[1]}` : '';
        };

        // Last 7 days average & goal adherence
        let sum7d = 0;
        let activeDays7d = 0;
        let goalDays7d = 0;
        for (let i = 0; i < 7; i++) {
          const d = new Date();
          d.setDate(d.getDate() - i);
          const dk = getTodayKey(d);
          const v = Number(mergedHistory[dk]) || 0;
          sum7d += v;
          if (v > 0) activeDays7d += 1;
          if (v >= dailyGoal) goalDays7d += 1;
        }
        const avg7d = Math.round(sum7d / 7);

        // Current goal streak (consecutive days >= dailyGoal)
        let goalStreak = 0;
        for (let i = 0; i < 365; i++) {
          const d = new Date();
          d.setDate(d.getDate() - i);
          const dk = getTodayKey(d);
          const v = Number(mergedHistory[dk]) || 0;
          if (v >= dailyGoal) {
            goalStreak += 1;
          } else if (i === 0) {
            // Today still in progress doesn't break yesterday's streak
            continue;
          } else {
            break;
          }
        }

        const handleAdjustManualSteps = (delta) => {
          const dVal = Math.round(Number(delta) || 0);
          if (!dVal) return;
          const tk = getTodayKey();
          setState((prev) => {
            const base = prev.lastStepDate === tk ? Number(prev.steps) || 0 : 0;
            const next = Math.max(0, base + dVal);
            if (base < prev.stepsGoal && next >= prev.stepsGoal) {
              awardDailyXp('steps', 120, 'Meta diária de passos!');
            }
            const prevH =
              prev.stepsHistory && typeof prev.stepsHistory === 'object' ? prev.stepsHistory : {};
            return {
              ...prev,
              steps: next,
              lastStepDate: tk,
              stepsManual: { ...prev.stepsManual, [tk]: (Number(prev.stepsManual?.[tk]) || 0) + (next - base) },
              stepsHistory: {
                ...prevH,
                [tk]: next
              }
            };
          });
          triggerToast(dVal > 0 ? `+${dVal.toLocaleString('pt-BR')} passos` : `${dVal.toLocaleString('pt-BR')} passos`);
        };

        const handleApplyStepsGoal = (rawVal) => {
          const cleaned = clampRange(Math.round(Number(rawVal) || 8000), 500, 100000, 8000);
          setStepsGoalDraft(String(cleaned));
          setState((prev) => ({
            ...prev,
            stepsGoal: cleaned
          }));
          triggerToast(`Meta atualizada para ${cleaned.toLocaleString('pt-BR')} passos`);
        };

        const ringRadius = 46;
        const ringCirc = 2 * Math.PI * ringRadius;
        const ringOffset = ringCirc * (1 - pctDisplay / 100);

        return (
          <div id="overlay-steps" className={"fixed inset-0 z-50 flex flex-col transition-colors " + (nightMode ? "bg-fundo-oled" : "bg-fundo-suave")}>
            <div className={"w-full max-w-md mx-auto h-full flex flex-col sm:border-x sm:border-zinc-900 overflow-hidden transition-colors " + (nightMode ? "bg-fundo-oled" : "bg-fundo-suave")}>
              {/* Top Header */}
              <div className="flex items-center justify-between gap-2 px-4 pt-3.5 pb-2.5 shrink-0">
                <div className="flex items-center gap-2.5 min-w-0">
                  <button
                    type="button"
                    onClick={() => setStepsModuleOpen(false)}
                    title="Voltar"
                    className="w-9 h-9 rounded-full bg-zinc-900/90 border border-zinc-800 text-zinc-300 hover:text-zinc-100 flex items-center justify-center shrink-0 transition"
                  >
                    <ArrowLeft className="w-4 h-4" />
                  </button>

                  <div className="w-10 h-10 rounded-full bg-emerald-500/15 border border-emerald-500/35 text-emerald-400 flex items-center justify-center shrink-0 shadow-[0_0_20px_rgb(var(--c-emerald-500,16_185_129)/0.2)]">
                    <Footprints className="w-5 h-5" />
                  </div>

                  <div className="min-w-0">
                    <h3 className="text-base font-extrabold text-zinc-100 leading-tight apx-wrap">
                      Passos
                    </h3>
                    <p className="text-[11px] text-zinc-400 apx-wrap">
                      Passos e metas diárias
                    </p>
                  </div>
                </div>
              </div>

              {/* Subtabs Navigation */}
              <div className="px-4 pb-3 shrink-0">
                <div className="grid grid-cols-3 gap-1.5 bg-zinc-900/90 p-1 rounded-2xl border border-zinc-800/80">
                  {[
                    { id: 'overview', label: 'Visão geral', Icon: Footprints },
                    { id: 'history', label: 'Histórico', Icon: Calendar },
                    { id: 'goals', label: 'Metas', Icon: Trophy }
                  ].map(({ id, label, Icon }) => {
                    const active = stepsSubTab === id;
                    return (
                      <button
                        key={'steps_tab_' + id}
                        type="button"
                        onClick={() => setStepsSubTab(id)}
                        className={
                          'py-2 px-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 whitespace-nowrap transition ' +
                          (active
                            ? 'bg-emerald-400 text-zinc-950 shadow-sm'
                            : 'text-zinc-400 hover:text-zinc-200')
                        }
                      >
                        <Icon className="w-3.5 h-3.5 shrink-0" />
                        <span className="apx-wrap">{label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Scrollable Content */}
              <div className="flex-1 overflow-y-auto px-4 pb-8 space-y-4">
                {stepsSubTab === 'overview' && (
                  <>
                    {/* Ring + Daily Goal Summary */}
                    <section className="bg-zinc-900/70 border border-zinc-800/80 rounded-3xl p-4 space-y-4">
                      <div className="flex items-center gap-4">
                        <div className="relative w-28 h-28 flex items-center justify-center shrink-0">
                          <svg className="w-28 h-28 -rotate-90" viewBox="0 0 112 112">
                            <circle
                              cx="56"
                              cy="56"
                              r={ringRadius}
                              fill="none"
                              stroke="rgb(var(--c-zinc-900, 24 24 27))"
                              strokeWidth="10"
                            />
                            <circle
                              cx="56"
                              cy="56"
                              r={ringRadius}
                              fill="none"
                              stroke="rgb(var(--c-emerald-500, 16 185 129))"
                              strokeWidth="10"
                              strokeLinecap="round"
                              strokeDasharray={ringCirc}
                              strokeDashoffset={ringOffset}
                              className="transition-all duration-500"
                            />
                          </svg>
                          <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                            <span className="text-base font-extrabold text-zinc-100 tabular-nums leading-tight">
                              {currentSteps.toLocaleString('pt-BR')}
                            </span>
                            <span className="text-[10px] text-zinc-400">passos</span>
                          </div>
                        </div>

                        <div className="flex-1 min-w-0 space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] font-bold text-zinc-400">Meta diária</span>
                            <span className="text-xs font-extrabold text-emerald-300 tabular-nums">
                              {pctDisplay}%
                            </span>
                          </div>
                          <p className="text-base font-extrabold text-zinc-100 tabular-nums">
                            {dailyGoal.toLocaleString('pt-BR')} passos
                          </p>
                          <div className="w-full h-2 rounded-full bg-zinc-950 border border-zinc-800/80 overflow-hidden">
                            <div
                              className="h-full bg-gradient-to-r from-emerald-500 to-teal-400 rounded-full transition-all duration-500"
                              style={{ width: `${pctDisplay}%` }}
                            />
                          </div>
                          <p className="text-[11px] text-zinc-400 tabular-nums apx-wrap">
                            {currentSteps >= dailyGoal
                              ? 'Meta diária concluída!'
                              : `Faltam ${(dailyGoal - currentSteps).toLocaleString('pt-BR')} passos`}
                          </p>
                        </div>
                      </div>

                      {/* Derived metrics: Distance, Time, Calories */}
                      <div className="grid grid-cols-3 gap-2 pt-3 border-t border-zinc-800/80 text-center tabular-nums">
                        <div className="p-2.5 rounded-2xl bg-zinc-950/80 border border-zinc-800/70">
                          <span className="text-xs font-extrabold text-sky-300 block">
                            {distKm} km
                          </span>
                          <span className="text-[10px] text-zinc-400">Distância</span>
                        </div>
                        <div className="p-2.5 rounded-2xl bg-zinc-950/80 border border-zinc-800/70">
                          <span className="text-xs font-extrabold text-emerald-300 block">
                            {activeMinutes} min
                          </span>
                          <span className="text-[10px] text-zinc-400">Atividade</span>
                        </div>
                        <div className="p-2.5 rounded-2xl bg-zinc-950/80 border border-zinc-800/70">
                          <span className="text-xs font-extrabold text-amber-300 block">
                            {burnedKcal} kcal
                          </span>
                          <span className="text-[10px] text-zinc-400">Calorias</span>
                        </div>
                      </div>
                    </section>

                    {/* Records & Weekly Average */}
                    <div className="grid grid-cols-2 gap-3">
                      <section className="bg-zinc-900/60 border border-zinc-800/70 rounded-3xl p-4 space-y-1.5">
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-400 flex items-center justify-center shrink-0">
                            <Trophy className="w-4 h-4" />
                          </div>
                          <span className="text-xs font-bold text-zinc-200 apx-wrap">Recorde</span>
                        </div>
                        <p className="text-lg font-extrabold text-zinc-100 tabular-nums pt-1">
                          {recordSteps.toLocaleString('pt-BR')}
                        </p>
                        <p className="text-[10px] text-zinc-400 apx-wrap">
                          {recordDateKey
                            ? recordDateKey === todayKey
                              ? 'Maior marca (hoje)'
                              : `Em ${formatBrShort(recordDateKey)}`
                            : 'Sem registro ainda'}
                        </p>
                      </section>

                      <section className="bg-zinc-900/60 border border-zinc-800/70 rounded-3xl p-4 space-y-1.5">
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 flex items-center justify-center shrink-0">
                            <BarChart3 className="w-4 h-4" />
                          </div>
                          <span className="text-xs font-bold text-zinc-200 apx-wrap">
                            Média 7 dias
                          </span>
                        </div>
                        <p className="text-lg font-extrabold text-zinc-100 tabular-nums pt-1">
                          {avg7d.toLocaleString('pt-BR')}
                        </p>
                        <p className="text-[10px] text-zinc-400 tabular-nums apx-wrap">
                          {goalDays7d}/7 metas • Sequência {goalStreak}d
                        </p>
                      </section>
                    </div>

                    {/* Quick Manual Adjustment */}
                    <section className="bg-zinc-900/60 border border-zinc-800/70 rounded-3xl p-4 space-y-3">
                      <div className="min-w-0">
                        <h4 className="text-xs font-extrabold text-zinc-100">
                          Adicionar passos manualmente
                        </h4>
                        <p className="text-[11px] text-zinc-400 leading-snug mt-0.5">
                          Some caminhadas feitas sem o celular no bolso
                        </p>
                      </div>

                      <div className="flex items-center justify-between gap-2">
                        <div className="grid grid-cols-2 gap-1 bg-zinc-950 p-1 rounded-xl border border-zinc-800 w-36 shrink-0">
                          <button
                            type="button"
                            onClick={() => setStepsManualMode('steps')}
                            className={'py-1 rounded-lg text-[11px] font-bold transition ' + (
                              stepsManualMode === 'steps'
                                ? 'bg-emerald-500 text-zinc-950'
                                : 'text-zinc-400 hover:text-zinc-200'
                            )}
                          >
                            Passos
                          </button>
                          <button
                            type="button"
                            onClick={() => setStepsManualMode('km')}
                            className={'py-1 rounded-lg text-[11px] font-bold transition ' + (
                              stepsManualMode === 'km'
                                ? 'bg-emerald-500 text-zinc-950'
                                : 'text-zinc-400 hover:text-zinc-200'
                            )}
                          >
                            km
                          </button>
                        </div>

                        {stepsManualMode === 'km' && (
                          <div className="flex items-center gap-1.5 text-[11px] text-zinc-400">
                            <span className="whitespace-nowrap">Média:</span>
                            <input
                              type="text"
                              inputMode="numeric"
                              maxLength={4}
                              value={stepsPerKmAvgDraft}
                              onChange={(e) => {
                                const clean = e.target.value.replace(/\D/g, '').slice(0, 4);
                                setStepsPerKmAvgDraft(clean);
                                const num = Number(clean);
                                if (num >= 500 && num <= 3000) {
                                  try { localStorage.setItem('axion_steps_per_km_v1', String(num)); } catch {}
                                }
                              }}
                              className="w-16 bg-zinc-950 border border-zinc-800 rounded-lg px-2 py-1 text-center text-[11px] font-bold text-zinc-100 tabular-nums focus:outline-none focus:border-emerald-500/50"
                            />
                            <span className="whitespace-nowrap">p/km</span>
                          </div>
                        )}
                      </div>

                      {stepsManualMode === 'km' ? (
                        <div className="space-y-2">
                          <div className="flex items-center gap-2">
                            <input
                              type="text"
                              inputMode="decimal"
                              maxLength={6}
                              value={stepsManualKmDraft}
                              onChange={(e) => {
                                const raw = e.target.value.replace(',', '.').replace(/[^0-9.]/g, '');
                                const parts = raw.split('.');
                                const formatted = parts.length > 2 ? parts[0] + '.' + parts.slice(1).join('') : raw;
                                setStepsManualKmDraft(formatted.slice(0, 6));
                              }}
                              placeholder="Distância em km (ex: 1.5)"
                              className="flex-1 min-w-0 bg-zinc-950 border border-zinc-800 focus:border-emerald-500/50 rounded-xl px-3 py-2 text-xs font-bold text-zinc-100 tabular-nums focus:outline-none"
                            />
                            <button
                              type="button"
                              onClick={() => {
                                const kmVal = parseFloat(stepsManualKmDraft) || 0;
                                const avgVal = clampRange(Number(stepsPerKmAvgDraft) || 1300, 500, 3000, 1300);
                                const calcSteps = Math.round(kmVal * avgVal);
                                if (calcSteps > 0) {
                                  triggerHaptic(22);
                                  handleAdjustManualSteps(calcSteps);
                                }
                              }}
                              className="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-bold text-xs whitespace-nowrap shrink-0 transition"
                            >
                              Adicionar
                            </button>
                          </div>
                          <p className="text-[11px] text-zinc-400 tabular-nums">
                            Equivale a{' '}
                            <span className="font-bold text-emerald-400">
                              {Math.max(0, Math.round((parseFloat(stepsManualKmDraft) || 0) * clampRange(Number(stepsPerKmAvgDraft) || 1300, 500, 3000, 1300))).toLocaleString('pt-BR')}
                            </span>{' '}
                            passos estimados
                          </p>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            inputMode="numeric"
                            maxLength={6}
                            value={stepsManualAddDraft}
                            onChange={(e) =>
                              setStepsManualAddDraft(e.target.value.replace(/\D/g, '').slice(0, 6))
                            }
                            placeholder="Quantidade de passos"
                            className="flex-1 min-w-0 bg-zinc-950 border border-zinc-800 focus:border-emerald-500/50 rounded-xl px-3 py-2 text-xs font-bold text-zinc-100 tabular-nums focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              const v = Number(stepsManualAddDraft) || 0;
                              if (v > 0) {
                                triggerHaptic(22);
                                handleAdjustManualSteps(v);
                              }
                            }}
                            className="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-bold text-xs whitespace-nowrap shrink-0 transition"
                          >
                            Adicionar
                          </button>
                        </div>
                      )}
                    </section>
                  </>
                )}

                {stepsSubTab === 'history' && (() => {
                  const sYear = stepsHistoryMonth.year;
                  const sMonth = stepsHistoryMonth.month;
                  const daysInMonth = new Date(sYear, sMonth + 1, 0).getDate();
                  const firstRawDow = new Date(sYear, sMonth, 1).getDay();
                  const leadingEmpty = (firstRawDow + 6) % 7;
                  const monthLabel = `${MONTHS_PT[sMonth]} de ${sYear}`;

                  const monthCells = [];
                  for (let i = 0; i < leadingEmpty; i++) monthCells.push(null);

                  let monthGoalHitDays = 0;
                  let monthTotalSteps = 0;

                  for (let d = 1; d <= daysInMonth; d++) {
                    const dk = `${sYear}-${String(sMonth + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
                    const stepsVal = Number(mergedHistory[dk]) || 0;
                    monthTotalSteps += stepsVal;
                    let level = 'none';
                    if (stepsVal >= dailyGoal) {
                      level = 'goal';
                      monthGoalHitDays += 1;
                    } else if (stepsVal > 0) {
                      level = 'partial';
                    }
                    monthCells.push({
                      dayNum: d,
                      dateKey: dk,
                      stepsVal,
                      level
                    });
                  }

                  const selKey = stepsSelectedDayKey || todayKey;
                  const selSteps = Number(mergedHistory[selKey]) || 0;
                  const selPct = Math.min(100, Math.round((selSteps / dailyGoal) * 100));
                  const selKm = (selSteps * 0.00075).toFixed(2);
                  const selKcal = Math.round(selSteps * 0.04);

                  return (
                    <section className="bg-zinc-900/60 border border-zinc-800/70 rounded-3xl p-4 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <Calendar className="w-4 h-4 text-emerald-400 shrink-0" />
                          <h4 className="text-xs font-extrabold text-zinc-100 apx-wrap">
                            Calendário de passos
                          </h4>
                        </div>
                        <div className="flex items-center gap-2 text-[10px] font-semibold text-zinc-400 shrink-0">
                          <span className="flex items-center gap-1">
                            <span className="w-2 h-2 rounded-full bg-emerald-400 inline-block" />
                            Meta
                          </span>
                          <span className="flex items-center gap-1">
                            <span className="w-2 h-2 rounded-full bg-sky-400 inline-block" />
                            Parcial
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-2 bg-zinc-950/80 border border-zinc-800/80 rounded-2xl px-2.5 py-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            const prevDt = new Date(sYear, sMonth - 1, 1);
                            setStepsHistoryMonth({
                              year: prevDt.getFullYear(),
                              month: prevDt.getMonth()
                            });
                          }}
                          className="w-7 h-7 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-300 hover:text-zinc-100 flex items-center justify-center shrink-0 transition"
                          title="Mês anterior"
                        >
                          <ChevronLeft className="w-3.5 h-3.5" />
                        </button>
                        <span className="text-xs font-bold text-zinc-100 whitespace-nowrap">
                          {monthLabel}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            const nextDt = new Date(sYear, sMonth + 1, 1);
                            setStepsHistoryMonth({
                              year: nextDt.getFullYear(),
                              month: nextDt.getMonth()
                            });
                          }}
                          className="w-7 h-7 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-300 hover:text-zinc-100 flex items-center justify-center shrink-0 transition"
                          title="Próximo mês"
                        >
                          <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="grid grid-cols-7 gap-1 text-center">
                        {['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'].map((wd) => (
                          <span
                            key={'steps_wd_' + wd}
                            className="text-[10px] font-bold text-zinc-500 py-0.5"
                          >
                            {wd}
                          </span>
                        ))}

                        {monthCells.map((cell, idx) => {
                          if (!cell) {
                            return <div key={'steps_empty_' + idx} className="h-8" />;
                          }
                          const isSelected = selKey === cell.dateKey;
                          const isTodayCell = cell.dateKey === todayKey;

                          let circleClass = 'bg-zinc-950/90 border-zinc-800/80 text-zinc-500';
                          if (cell.level === 'goal') {
                            circleClass =
                              'bg-emerald-500/20 border-emerald-400/70 text-emerald-200 font-extrabold';
                          } else if (cell.level === 'partial') {
                            circleClass =
                              'bg-sky-500/20 border-sky-400/70 text-sky-200 font-extrabold';
                          }

                          return (
                            <button
                              key={'steps_day_' + cell.dateKey}
                              type="button"
                              onClick={() => setStepsSelectedDayKey(cell.dateKey)}
                              className="h-8 flex items-center justify-center"
                            >
                              <span
                                className={
                                  'w-7 h-7 rounded-full border text-[11px] tabular-nums flex items-center justify-center transition ' +
                                  circleClass +
                                  (isSelected
                                    ? ' ring-2 ring-emerald-400/70 scale-105'
                                    : isTodayCell
                                    ? ' ring-1 ring-sky-400/60'
                                    : '')
                                }
                              >
                                {cell.dayNum}
                              </span>
                            </button>
                          );
                        })}
                      </div>

                      <div className="p-3 rounded-2xl bg-zinc-950/85 border border-zinc-800/80 space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-bold text-zinc-200 tabular-nums">
                            {selKey === todayKey ? `Hoje (${formatBrShort(selKey)})` : formatBrShort(selKey)}
                          </span>
                          <span
                            className={
                              'text-[10px] font-bold px-2 py-0.5 rounded-full border tabular-nums ' +
                              (selSteps >= dailyGoal
                                ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                                : selSteps > 0
                                ? 'bg-sky-500/15 border-sky-500/40 text-sky-300'
                                : 'bg-zinc-900 border-zinc-800 text-zinc-500')
                            }
                          >
                            {selSteps.toLocaleString('pt-BR')} passos ({selPct}%)
                          </span>
                        </div>
                        <p className="text-[10px] text-zinc-400 tabular-nums">
                          ≈ {selKm} km • {selKcal} kcal • {monthGoalHitDays} dia(s) com meta batida no mês ({monthTotalSteps.toLocaleString('pt-BR')} passos)
                        </p>
                      </div>
                    </section>
                  );
                })()}

                {stepsSubTab === 'goals' && (
                  <section className="bg-zinc-900/60 border border-zinc-800/70 rounded-3xl p-4 space-y-4">
                    <div>
                      <h4 className="text-xs font-extrabold text-zinc-100">
                        Meta diária de passos
                      </h4>
                      <p className="text-[11px] text-zinc-400 mt-0.5">
                        Escolha um alvo rápido ou defina a quantidade ideal para sua rotina.
                      </p>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      {[6000, 8000, 10000, 12000].map((presetGoal) => {
                        const isCurrent = dailyGoal === presetGoal;
                        return (
                          <button
                            key={'goal_preset_' + presetGoal}
                            type="button"
                            onClick={() => handleApplyStepsGoal(presetGoal)}
                            className={
                              'py-2.5 px-3 rounded-2xl border text-left transition ' +
                              (isCurrent
                                ? 'bg-emerald-500/15 border-emerald-400/60 text-emerald-200'
                                : 'bg-zinc-950 border-zinc-800 text-zinc-300 hover:border-zinc-700')
                            }
                          >
                            <span className="text-xs font-extrabold tabular-nums block">
                              {presetGoal.toLocaleString('pt-BR')} passos
                            </span>
                            <span className="text-[10px] text-zinc-400 tabular-nums">
                              ≈ {(presetGoal * 0.00075).toFixed(1)} km / dia
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    <div className="pt-2 border-t border-zinc-800/80 space-y-2">
                      <label className="text-[11px] font-bold text-zinc-300 block">
                        Meta personalizada (500 a 100.000)
                      </label>
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          inputMode="numeric"
                          maxLength={6}
                          value={stepsGoalDraft}
                          onChange={(e) =>
                            setStepsGoalDraft(e.target.value.replace(/\D/g, '').slice(0, 6))
                          }
                          placeholder="8000"
                          className="flex-1 min-w-0 bg-zinc-950 border border-zinc-800 focus:border-emerald-500/50 rounded-xl px-3 py-2 text-xs font-bold text-zinc-100 tabular-nums focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => handleApplyStepsGoal(stepsGoalDraft)}
                          className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-bold text-xs whitespace-nowrap shrink-0 transition"
                        >
                          Salvar meta
                        </button>
                      </div>
                    </div>
                  </section>
                )}
              </div>
            </div>
          </div>
        );
      })()}
    </>
  );
}
