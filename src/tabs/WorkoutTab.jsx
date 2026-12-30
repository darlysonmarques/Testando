import { ThemedSelect } from '../components/Themed.jsx';
import ConfirmButton from '../components/ConfirmButton.jsx';
import { SCREEN_CARDS } from '../utils/homeCards.js';
import HomeCardsEditor from '../components/HomeCardsEditor.jsx';
import HomeCard from '../components/HomeCard.jsx';
import { linkedInfo } from '../utils/superset.js';
import RunCard from '../components/RunCard.jsx';
import HealthWorkouts from '../components/HealthWorkouts.jsx';
import MusclePicker from '../components/MusclePicker.jsx';
import { useState } from 'react';
import { ChevronDown, Clock, Dumbbell, Flame, History, Layers, Pause, Pencil, Play, RotateCcw, Share2, SlidersHorizontal, Trash2, Trophy } from 'lucide-react';
import { randSuffix } from '../ids.js';
import { clampRange, getTodayKey } from '../utils/dates.js';
import { MAX_REST_SEC, MIN_REST_SEC, WORKOUT_ROUTINE_CATEGORIES } from '../data/constants.js';
import { estimateOneRepMaxEpley, evaluateExerciseProgression, normalizeWorkoutRoutineCategory } from '../utils/workout.js';
import TrendChart from '../components/TrendChart.jsx';
import { useCollapseOnBackground } from '../utils/backgroundCollapse.js';
import { resolveCardioModalityId } from '../utils/cardioHelpers.js';
import BottomSheet from '../components/BottomSheet.jsx';
import { getWorkoutLogDateKey, removeWorkoutLog } from '../utils/workoutDelete.js';
import MuscleVolumeCard from '../components/MuscleVolumeCard.jsx';
import CyclePlanner from '../components/CyclePlanner.jsx';
import WeekdayPicker, { ReminderEditor } from '../components/WeekdayPicker.jsx';

export default function WorkoutTab({ ctx }) {
  const {
    CARDIO_MODALITIES,
    activeRoutine,
    activeSession,
    addCustomExerciseToActiveRoutine,
    addSavedExerciseToActiveRoutine,
    addXp,
    cardioCustomKcalDraft,
    cardioDistanceKmDraft,
    cardioDurationMinDraft,
    cardioIntensityDraft,
    cardioLiveNowTs,
    cardioTemplateLabelDraft,
    cardioTypeDraft,
    compareBaseLogId,
    compareTargetLogId,
    createCompleteWorkoutRoutine,
    createExMuscle,
    createExMuscleCustomMode,
    createExName,
    createExReps,
    createExWeight,
    createSavedExercise,
    customExMuscle,
    customExMuscleCustomMode,
    customExName,
    customExReps,
    customExWeight,
    customRestSecDraft,
    deleteRoutine,
    deleteSavedExercise,
    editingCardioTemplateId,
    estimateCardioCalories,
    formatDurationCompact,
    formatDurationSummary,
    getAvailableMuscleGroups,
    historyFilterType,
    historySelectedDateKey,
    newRoutineCategory,
    newRoutineFocus,
    newRoutineName,
    newRoutineVisibleBankIds,
    openEditRoutineTemplate,
    openWorkoutShareModal,
    removeRestPreset,
    restActive,
    restDuration,
    restSeconds,
    safeCardioLogs,
    saveCustomRestDraft,
    selectedUserExerciseIds,
    setCardioCustomKcalDraft,
    setCardioDistanceKmDraft,
    setCardioDurationMinDraft,
    setCardioIntensityDraft,
    setCardioLiveNowTs,
    setCardioTemplateLabelDraft,
    setCardioTypeDraft,
    setCompareBaseLogId,
    setCompareTargetLogId,
    setCreateExMuscle,
    setCreateExMuscleCustomMode,
    setCreateExName,
    setCreateExReps,
    setCreateExWeight,
    setCustomExMuscle,
    setCustomExMuscleCustomMode,
    setCustomExName,
    setCustomExReps,
    setCustomExWeight,
    setCustomRestSecDraft,
    setEditingCardioTemplateId,
    setHistoryFilterType,
    setHistorySelectedDateKey,
    setNewRoutineCategory,
    setNewRoutineFocus,
    setNewRoutineName,
    setNewRoutineVisibleBankIds,
    setRestActive,
    detachRestFromSet,
    setRestDuration,
    setRestSeconds,
    setSelectedUserExerciseIds,
    setShowCardioFormCard,
    setShowCardioHistoryCard,
    setShowExerciseManagerModal,
    setShowExercisePicker,
    setShowNewRoutineModal,
    setShowRestEditor,
    setShowWorkoutCompare,
    setState,
    setWorkoutSubTab,
    showCardioFormCard,
    showCardioHistoryCard,
    showExercisePicker,
    showNewRoutineModal,
    showRestEditor,
    showWorkoutCompare,
    startActiveWorkoutSession,
    state,
    todayCardioBurnKcal,
    todayCardioDistanceKm,
    todayCardioLogs,
    todayCardioMinutes,
    triggerHaptic,
    triggerToast,
    workoutSubTab
  } = ctx;
  const toggleLinkNext = (exId) => setState((prev) => ({
    ...prev,
    routines: prev.routines.map((r) => (r.id === activeRoutine?.id
      ? { ...r, exercises: r.exercises.map((e) => (e.id === exId ? { ...e, linkNext: !e.linkNext } : e)) }
      : r))
  }));
  const [logToDelete, setLogToDelete] = useState(null);

  const [showExercisePrCard, setShowExercisePrCard] = useState(false);
  const [selectedPrExerciseKey, setSelectedPrExerciseKey] = useState('');
  const [prChartMetric, setPrChartMetric] = useState('1rm');

  useCollapseOnBackground(() => {
    setShowExercisePrCard(false);
  });

  return (
<div className="space-y-5">
            {/* Seletor rápido no topo para alternar entre Treino, Cárdio e Histórico */}
            <section className="bg-zinc-900/80 border border-zinc-800 rounded-3xl p-3.5 space-y-3">
              <div className="grid grid-cols-3 gap-1.5 bg-zinc-950 p-1.5 rounded-2xl border border-zinc-800/80">
                <button
                  type="button"
                  onClick={() => setWorkoutSubTab('workout')}
                  className={'py-2.5 px-2 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1 transition whitespace-nowrap ' + (
                    workoutSubTab === 'workout'
                      ? 'bg-emerald-400 text-zinc-950 shadow-sm'
                      : 'text-zinc-400 hover:text-zinc-200'
                  )}
                >
                  <Dumbbell className="w-3.5 h-3.5 shrink-0" />
                  <span>Treino</span>
                </button>

                <button
                  type="button"
                  onClick={() => setWorkoutSubTab('cardio')}
                  className={'py-2.5 px-2 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1 transition whitespace-nowrap ' + (
                    workoutSubTab === 'cardio'
                      ? 'bg-amber-400 text-zinc-950 shadow-sm'
                      : 'text-zinc-400 hover:text-zinc-200'
                  )}
                >
                  <Flame className="w-3.5 h-3.5 shrink-0" />
                  <span>Cárdio</span>
                </button>

                <button
                  type="button"
                  onClick={() => setWorkoutSubTab('history')}
                  className={'py-2.5 px-2 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1 transition whitespace-nowrap ' + (
                    workoutSubTab === 'history'
                      ? 'bg-violet-400 text-zinc-950 shadow-sm'
                      : 'text-zinc-400 hover:text-zinc-200'
                  )}
                >
                  <History className="w-3.5 h-3.5 shrink-0" />
                  <span>Histórico</span>
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2 text-[11px] tabular-nums">
                <button
                  type="button"
                  onClick={() => setWorkoutSubTab('workout')}
                  className={'px-3 py-2 rounded-xl border text-left transition ' + (
                    workoutSubTab === 'workout'
                      ? 'bg-emerald-500/10 border-emerald-500/35 text-emerald-200'
                      : 'bg-zinc-950/70 border-zinc-800/70 text-zinc-400'
                  )}
                >
                  <span className="block text-[10px] text-zinc-400">Ficha selecionada</span>
                  <strong className="font-bold text-zinc-100 apx-wrap block">
                    {activeRoutine ? activeRoutine.name : 'Nenhum treino'}
                  </strong>
                </button>

                <button
                  type="button"
                  onClick={() => setWorkoutSubTab('history')}
                  className={'px-3 py-2 rounded-xl border text-left transition ' + (
                    workoutSubTab === 'history'
                      ? 'bg-violet-500/10 border-violet-500/35 text-violet-200'
                      : 'bg-zinc-950/70 border-zinc-800/70 text-zinc-400'
                  )}
                >
                  <span className="block text-[10px] text-zinc-400">Treinos concluídos</span>
                  <strong className="font-bold text-zinc-100">
                    {(state.workoutLogs || []).length} registrados
                  </strong>
                </button>
              </div>
            </section>

            {workoutSubTab === 'cardio' ? (() => {
              const selectedModalityObj =
                CARDIO_MODALITIES.find((m) => m.id === cardioTypeDraft) || CARDIO_MODALITIES[0];
              const rawDurVal = parseInt(cardioDurationMinDraft, 10) || 0;
              const durVal = Math.max(1, Math.min(600, rawDurVal));
              const distVal = selectedModalityObj.hasDistance
                ? Math.max(0, Math.min(300, parseFloat(cardioDistanceKmDraft) || 0))
                : 0;
              const autoEstKcal = estimateCardioCalories({
                modalityId: selectedModalityObj.id,
                intensity: cardioIntensityDraft,
                durationMin: durVal,
                distanceKm: distVal,
                weightKg: state.profile?.weight
              });
              const finalKcalPreview =
                cardioCustomKcalDraft.trim() !== ''
                  ? Math.max(0, Math.round(Number(cardioCustomKcalDraft) || 0))
                  : autoEstKcal;
              const liveSession = state.activeCardioSession && state.activeCardioSession.active
                ? state.activeCardioSession
                : null;
              const liveElapsedSec = liveSession
                ? Math.max(0, Math.floor((cardioLiveNowTs - Number(liveSession.startedAt || cardioLiveNowTs)) / 1000))
                : 0;

              const finishLiveCardioSession = () => {
                if (!liveSession) return;
                triggerHaptic([24, 40, 24]);
                const elapsedMins = Math.max(1, Math.round(liveElapsedSec / 60));
                const modForSession = liveSession.modality || selectedModalityObj.id;
                const intForSession = liveSession.intensity || cardioIntensityDraft;
                const modInfo = CARDIO_MODALITIES.find((m) => m.id === modForSession) || selectedModalityObj;
                // A distância vem do template iniciado (o formulário é só o editor de templates e
                // traz um valor padrão que não deve sobrescrever a sessão em andamento).
                const sessionPlannedKm = Math.max(0, Number(liveSession.distanceKm) || 0);
                const liveDistKm = modInfo.hasDistance
                  ? Math.round(sessionPlannedKm * 100) / 100
                  : 0;
                const estKcal = estimateCardioCalories({
                  modalityId: modForSession,
                  intensity: intForSession,
                  durationMin: elapsedMins,
                  distanceKm: liveDistKm,
                  weightKg: state.profile?.weight
                });
                const newEntry = {
                  id: 'cardio_' + Date.now() + '_' + randSuffix(6),
                  dateKey: getTodayKey(),
                  createdAt: Date.now(),
                  modality: modForSession,
                  intensity: intForSession,
                  durationMin: elapsedMins,
                  distanceKm: liveDistKm,
                  kcal: estKcal,
                  ignoredSteps: Number(liveSession.ignoredStepsDuringSession) || 0
                };
                setState((prev) => ({
                  ...prev,
                  cardioLogs: [newEntry, ...(Array.isArray(prev.cardioLogs) ? prev.cardioLogs : [])],
                  activeCardioSession: null
                }));
                addXp(35, 'Sessão de cárdio concluída');
                triggerToast(`Cárdio salvo (${elapsedMins} min • ~${estKcal} kcal) • Passos reativados`);
              };

              const buildStableTemplateId = (rawStr) => {
                let h = 2166136261;
                for (let i = 0; i < rawStr.length; i += 1) {
                  h ^= rawStr.charCodeAt(i);
                  h = Math.imul(h, 16777619);
                }
                return 'tpl_' + (h >>> 0).toString(36);
              };

              const saveCardioTemplateOnly = () => {
                if (rawDurVal <= 0) {
                  triggerToast('Informe a duração em minutos');
                  return;
                }
                triggerHaptic(24);
                const cleanDist = selectedModalityObj.hasDistance ? Math.round(distVal * 100) / 100 : 0;
                const cleanLabel = String(cardioTemplateLabelDraft || '').trim().slice(0, 32);
                const tplId =
                  editingCardioTemplateId ||
                  buildStableTemplateId(`${selectedModalityObj.id}|${cardioIntensityDraft}|${durVal}|${cleanDist}|${cleanLabel}`);

                const nextTemplate = {
                  id: tplId,
                  label: cleanLabel,
                  modality: selectedModalityObj.id,
                  intensity: cardioIntensityDraft,
                  durationMin: durVal,
                  distanceKm: cleanDist,
                  kcal: finalKcalPreview
                };

                const existingTpls = Array.isArray(state.cardioTemplates) ? state.cardioTemplates : [];
                const willDropOldest = !existingTpls.some((t) => t.id === tplId) && existingTpls.length >= 16;
                setState((prev) => {
                  const prevTpls = Array.isArray(prev.cardioTemplates) ? prev.cardioTemplates : [];
                  const remaining = prevTpls.filter((t) => t.id !== tplId);
                  return {
                    ...prev,
                    cardioTemplates: [nextTemplate, ...remaining].slice(0, 16)
                  };
                });

                setEditingCardioTemplateId(null);
                setCardioTemplateLabelDraft('');
                setCardioCustomKcalDraft('');
                setShowCardioFormCard(false);
                triggerToast(
                  willDropOldest
                    ? 'Template salvo • limite de 16: o mais antigo foi removido'
                    : editingCardioTemplateId
                    ? 'Template atualizado'
                    : 'Template salvo'
                );
              };

              return (
                <div className="flex flex-col gap-4">
<HomeCard id="run" cards={state.screenCards?.cardio} defs={SCREEN_CARDS.cardio}>
                  <RunCard />
</HomeCard>
<HomeCard id="reminder" cards={state.screenCards?.cardio} defs={SCREEN_CARDS.cardio}>
                  <section className="bg-zinc-900/75 border border-zinc-800/80 rounded-3xl p-4 space-y-3">
                    <div>
                      <h3 className="text-sm font-extrabold text-zinc-100">Lembrete de cárdio</h3>
                      {state.workoutPlan?.mode === 'cycle' && (
                        <p className="text-[11px] text-zinc-400">Os dias seguem o ciclo definido na aba Treino.</p>
                      )}
                    </div>
                    {state.workoutPlan?.mode !== 'cycle' && (
                      <WeekdayPicker
                        label="Dias do cárdio"
                        days={state.cardioDays}
                        onChange={(days) => setState((prev) => ({ ...prev, cardioDays: days }))}
                      />
                    )}
                    <ReminderEditor
                      reminder={state.cardioReminder}
                      onChange={(cardioReminder) => setState((prev) => ({ ...prev, cardioReminder }))}
                    />
                  </section>
</HomeCard>
                  {/* Resumo de hoje */}
<HomeCard id="today" cards={state.screenCards?.cardio} defs={SCREEN_CARDS.cardio}>
                  <section className="bg-zinc-900/75 border border-zinc-800/80 rounded-3xl p-4 flex items-center justify-between gap-2">
                    <div>
                      <span className="text-[10px] uppercase tracking-wider text-amber-400 font-bold block">
                        Resumo de hoje
                      </span>
                      <h3 className="text-sm font-extrabold text-zinc-100 tabular-nums">
                        {todayCardioMinutes} min • ~{todayCardioBurnKcal} kcal
                      </h3>
                    </div>
                    <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-zinc-950 border border-zinc-800 text-zinc-300 tabular-nums">
                      {todayCardioLogs.length} {todayCardioLogs.length === 1 ? 'sessão' : 'sessões'}
                      {todayCardioDistanceKm > 0 ? ` • ${todayCardioDistanceKm.toFixed(1)} km` : ''}
                    </span>
                  </section>
</HomeCard>

                  {/* Card recolhível: Detalhes do template de cárdio */}
<HomeCard id="form" cards={state.screenCards?.cardio} defs={SCREEN_CARDS.cardio}>
                  <section className="bg-zinc-900/75 border border-zinc-800/80 rounded-3xl p-4 space-y-3">
                    <button
                      type="button"
                      onClick={() => setShowCardioFormCard(true)}
                      className="w-full flex items-center justify-between gap-2 text-left"
                    >
                      <div>
                        <h4 className="text-xs font-extrabold text-zinc-100">
                          {editingCardioTemplateId ? 'Editar cárdio' : 'Configurar cárdio'}
                        </h4>
                      </div>
                      <ChevronDown
                        className="w-4 h-4 text-zinc-400 -rotate-90"
                      />
                    </button>

                    <BottomSheet open={Boolean(showCardioFormCard)} onClose={() => setShowCardioFormCard(false)} title={editingCardioTemplateId ? 'Editar cárdio' : 'Configurar cárdio'}>
                      <div className="space-y-3">
                        <div>
                          <label className="text-[11px] font-semibold text-zinc-400 block mb-1">
                            Nome (opcional)
                          </label>
                          <input
                            type="text"
                            maxLength={32}
                            value={cardioTemplateLabelDraft}
                            onChange={(e) => setCardioTemplateLabelDraft(e.target.value)}
                            placeholder="Ex: Treino de tiros ou sparring 3 rounds"
                            className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-xs font-semibold text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-amber-400/50"
                          />
                        </div>
                        <div>
                          <span className="text-[11px] font-semibold text-zinc-400 block mb-1.5">
                            Modalidade
                          </span>
                          <div className="grid grid-cols-2 gap-1.5">
                            {CARDIO_MODALITIES.map((mod) => {
                              const active = cardioTypeDraft === mod.id;
                              return (
                                <button
                                  key={mod.id}
                                  type="button"
                                  onClick={() => {
                                    triggerHaptic(14);
                                    setCardioTypeDraft(mod.id);
                                  }}
                                  className={'px-3 py-2 rounded-xl border text-left text-xs font-bold transition ' + (
                                    active
                                      ? 'bg-amber-400/15 border-amber-400/50 text-amber-200'
                                      : 'bg-zinc-950 border-zinc-800 text-zinc-300 hover:border-zinc-700'
                                  )}
                                >
                                  {mod.label}
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        <div>
                          <span className="text-[11px] font-semibold text-zinc-400 block mb-1.5">
                            Intensidade
                          </span>
                          <div className="grid grid-cols-3 gap-1.5 bg-zinc-950 p-1 rounded-xl border border-zinc-800">
                            {['Leve', 'Moderado', 'Intenso'].map((lvl) => (
                              <button
                                key={lvl}
                                type="button"
                                onClick={() => {
                                  triggerHaptic(14);
                                  setCardioIntensityDraft(lvl);
                                }}
                                className={'py-1.5 rounded-lg text-xs font-bold transition ' + (
                                  cardioIntensityDraft === lvl
                                    ? 'bg-emerald-500 text-zinc-950'
                                    : 'text-zinc-400 hover:text-zinc-200'
                                )}
                              >
                                {lvl}
                              </button>
                            ))}
                          </div>
                        </div>

                        <div className={'grid gap-2 ' + (selectedModalityObj.hasDistance ? 'grid-cols-2' : 'grid-cols-1')}>
                          <div>
                            <label className="text-[11px] font-semibold text-zinc-400 block mb-1">
                              Duração (min)
                            </label>
                            <input
                              type="text"
                              inputMode="numeric"
                              maxLength={3}
                              value={cardioDurationMinDraft}
                              onChange={(e) =>
                                setCardioDurationMinDraft(e.target.value.replace(/\D/g, '').slice(0, 3))
                              }
                              className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-xs font-bold text-zinc-100 tabular-nums focus:outline-none focus:border-amber-400/50"
                            />
                          </div>

                          {selectedModalityObj.hasDistance && (
                            <div>
                              <label className="text-[11px] font-semibold text-zinc-400 block mb-1">
                                Distância (km)
                              </label>
                              <input
                                type="text"
                                inputMode="decimal"
                                maxLength={6}
                                value={cardioDistanceKmDraft}
                                onChange={(e) => {
                                  const raw = e.target.value.replace(',', '.').replace(/[^0-9.]/g, '');
                                  const parts = raw.split('.');
                                  const clean = parts.length > 2 ? parts[0] + '.' + parts.slice(1).join('') : raw;
                                  setCardioDistanceKmDraft(clean.slice(0, 6));
                                }}
                                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-xs font-bold text-zinc-100 tabular-nums focus:outline-none focus:border-amber-400/50"
                              />
                            </div>
                          )}
                        </div>

                        <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-3 flex items-center justify-between gap-2">
                          <div>
                            <span className="text-[10px] uppercase tracking-wider text-zinc-400 block">
                              Gasto estimado
                            </span>
                            <strong className="text-sm font-extrabold text-amber-300 tabular-nums">
                              ~{finalKcalPreview} kcal
                            </strong>
                          </div>
                          <input
                            type="text"
                            inputMode="numeric"
                            maxLength={4}
                            value={cardioCustomKcalDraft}
                            onChange={(e) =>
                              setCardioCustomKcalDraft(e.target.value.replace(/\D/g, '').slice(0, 4))
                            }
                            placeholder={`Auto (${autoEstKcal})`}
                            className="w-28 bg-zinc-900 border border-zinc-800 rounded-xl px-2.5 py-1.5 text-xs font-bold text-zinc-100 tabular-nums text-right focus:outline-none focus:border-amber-400/50"
                          />
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={saveCardioTemplateOnly}
                            className="flex-1 py-3 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-extrabold text-xs transition active:scale-95"
                          >
                            {editingCardioTemplateId ? 'Salvar alterações do template' : 'Salvar template'}
                          </button>
                          {editingCardioTemplateId && (
                            <button
                              type="button"
                              onClick={() => {
                                triggerHaptic(14);
                                setEditingCardioTemplateId(null);
                                setCardioTemplateLabelDraft('');
                                setCardioCustomKcalDraft('');
                                setShowCardioFormCard(false);
                              }}
                              className="px-3.5 py-3 rounded-2xl bg-zinc-950 border border-zinc-800 text-zinc-300 font-bold text-xs"
                            >
                              Cancelar
                            </button>
                          )}
                        </div>
                      </div>
                    </BottomSheet>
                  </section>
</HomeCard>

                  {/* Templates salvos com botão Iniciar direto no template */}
<HomeCard id="templates" cards={state.screenCards?.cardio} defs={SCREEN_CARDS.cardio}>
                  {(() => {
                    const savedTemplates = Array.isArray(state.cardioTemplates) ? state.cardioTemplates : [];
                    const startTemplateSession = (tpl) => {
                      if (!tpl) return;
                      if (liveSession) {
                        triggerToast('Conclua ou cancele a sessão em andamento antes de iniciar outra');
                        return;
                      }
                      triggerHaptic(28);
                      const nowTs = Date.now();
                      setCardioLiveNowTs(nowTs);
                      setState((prev) => ({
                        ...prev,
                        activeCardioSession: {
                          active: true,
                          modality: tpl.modality,
                          intensity: tpl.intensity,
                          distanceKm: Number(tpl.distanceKm) || 0,
                          targetMinutes: Number(tpl.durationMin) || 0,
                          startedAt: nowTs,
                          ignoredStepsDuringSession: 0
                        }
                      }));
                      triggerToast(`${tpl.modality} iniciado • Passos pausados`);
                    };

                    const applyTemplateToForm = (tpl) => {
                      if (!tpl) return;
                      triggerHaptic(14);
                      setCardioTypeDraft(resolveCardioModalityId(tpl.modality) || 'Corrida');
                      setCardioIntensityDraft(tpl.intensity || 'Moderado');
                      setCardioDurationMinDraft(String(tpl.durationMin || 30));
                      setCardioDistanceKmDraft(String(tpl.distanceKm || 0));
                      setCardioCustomKcalDraft('');
                      setShowCardioFormCard(true);
                      triggerToast('Template carregado');
                    };

                    return (
                      <section className="bg-zinc-900/75 border border-zinc-800/80 rounded-3xl p-4 space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <div>
                            <h4 className="text-xs font-extrabold text-zinc-100">
                              Templates ({savedTemplates.length})
                            </h4>
                            <p className="text-[11px] text-zinc-400">
                              Inicie direto ou edite para reutilizar
                            </p>
                          </div>
                        </div>

                        {liveSession && (
                          <div className="bg-amber-500/10 border border-amber-500/35 rounded-2xl p-3.5 space-y-2.5">
                            <div className="flex items-center justify-between gap-2">
                              <div>
                                <span className="text-[10px] font-extrabold uppercase tracking-wider text-amber-300 block">
                                  Em andamento • Passos pausados
                                </span>
                                <strong className="text-sm font-bold text-zinc-100">
                                  {liveSession.modality} ({liveSession.intensity})
                                </strong>
                              </div>
                              <span className="text-xl font-extrabold tabular-nums text-amber-300">
                                {String(Math.floor(liveElapsedSec / 60)).padStart(2, '0')}:
                                {String(liveElapsedSec % 60).padStart(2, '0')}
                              </span>
                            </div>
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={finishLiveCardioSession}
                                className="flex-1 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-extrabold text-xs transition active:scale-95"
                              >
                                Concluir e salvar
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  triggerHaptic([18, 35, 18]);
                                  setState((prev) => ({ ...prev, activeCardioSession: null }));
                                  triggerToast('Sessão cancelada');
                                }}
                                className="px-3 py-2.5 rounded-xl bg-zinc-950 border border-zinc-800 text-zinc-300 font-bold text-xs"
                              >
                                Cancelar
                              </button>
                            </div>
                          </div>
                        )}

                        {savedTemplates.length === 0 ? (
                          <p className="text-xs text-zinc-500 py-1">
                            Toque em Salvar template acima para criar um template reutilizável.
                          </p>
                        ) : (
                          <div className="space-y-2">
                            {savedTemplates.map((tpl) => (
                              <div
                                key={tpl.id}
                                className="bg-zinc-950 border border-zinc-800/90 rounded-2xl p-3 flex items-center justify-between gap-2"
                              >
                                <button
                                  type="button"
                                  onClick={() => applyTemplateToForm(tpl)}
                                  className="min-w-0 flex-1 text-left"
                                >
                                  <div className="flex items-center gap-1.5 flex-wrap">
                                    <strong className="text-xs font-bold text-zinc-100 apx-wrap">
                                      {tpl.label ? tpl.label : tpl.modality}
                                    </strong>
                                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-300">
                                      {tpl.label ? `${tpl.modality} • ${tpl.intensity}` : tpl.intensity}
                                    </span>
                                  </div>
                                  <span className="text-[11px] text-zinc-400 tabular-nums block mt-0.5">
                                    {tpl.durationMin} min
                                    {Number(tpl.distanceKm) > 0 ? ` • ${Number(tpl.distanceKm).toFixed(1)} km` : ''}
                                    {Number(tpl.kcal) > 0 ? ` • ~${tpl.kcal} kcal` : ''}
                                  </span>
                                </button>

                                <div className="flex items-center gap-1.5 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() => startTemplateSession(tpl)}
                                    className="px-3 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-zinc-950 font-extrabold text-xs transition active:scale-95"
                                  >
                                    Iniciar
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      triggerHaptic(14);
                                      setEditingCardioTemplateId(tpl.id);
                                      setCardioTemplateLabelDraft(tpl.label || '');
                                      setCardioTypeDraft(resolveCardioModalityId(tpl.modality) || 'Corrida');
                                      setCardioIntensityDraft(tpl.intensity || 'Moderado');
                                      setCardioDurationMinDraft(String(tpl.durationMin || 30));
                                      setCardioDistanceKmDraft(String(tpl.distanceKm || 0));
                                      setCardioCustomKcalDraft(tpl.kcal ? String(tpl.kcal) : '');
                                      setShowCardioFormCard(true);
                                      triggerToast('Editando template');
                                    }}
                                    className="px-2.5 py-2 rounded-xl bg-zinc-900 border border-zinc-800 hover:border-zinc-700 text-zinc-200 font-bold text-xs transition"
                                  >
                                    Editar
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      triggerHaptic(18);
                                      setState((prev) => ({
                                        ...prev,
                                        cardioTemplates: (Array.isArray(prev.cardioTemplates) ? prev.cardioTemplates : []).filter(
                                          (t) => t.id !== tpl.id
                                        )
                                      }));
                                      triggerToast('Template removido');
                                    }}
                                    className="p-2 rounded-xl text-zinc-400 hover:text-rose-400 hover:bg-zinc-900 transition"
                                    title="Remover template"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </section>
                    );
                  })()}
</HomeCard>

                                    {/* Card recolhível: Sessões recentes de cárdio */}
<HomeCard id="sessions" cards={state.screenCards?.cardio} defs={SCREEN_CARDS.cardio}>
                  <section className="bg-zinc-900/75 border border-zinc-800/80 rounded-3xl p-4 space-y-3">
                    <button
                      type="button"
                      onClick={() => setShowCardioHistoryCard((prev) => !prev)}
                      className="w-full flex items-center justify-between gap-2 text-left"
                    >
                      <div>
                        <h4 className="text-xs font-extrabold text-zinc-100">
                          Sessões de cárdio ({safeCardioLogs.length})
                        </h4>
                        <p className="text-[11px] text-zinc-400">
                          Registros recentes desta modalidade e outras
                        </p>
                      </div>
                      <ChevronDown
                        className={'w-4 h-4 text-zinc-400 transition-transform ' + (
                          showCardioHistoryCard ? 'rotate-180' : ''
                        )}
                      />
                    </button>

                    {showCardioHistoryCard && (
                      safeCardioLogs.length === 0 ? (
                        <p className="text-xs text-zinc-500 py-2">
                          Nenhuma sessão registrada ainda.
                        </p>
                      ) : (
                        <div className="space-y-2 pt-1">
                          {safeCardioLogs.slice(0, 15).map((item) => (
                            <div
                              key={item.id}
                              className="bg-zinc-950 border border-zinc-800/90 rounded-2xl p-3 flex items-center justify-between gap-2"
                            >
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <strong className="text-xs font-bold text-zinc-100">
                                    {item.modality}
                                  </strong>
                                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-300">
                                    {item.intensity}
                                  </span>
                                </div>
                                <span className="text-[11px] text-zinc-400 tabular-nums block mt-0.5">
                                  {item.durationMin} min
                                  {Number(item.distanceKm) > 0 ? ` • ${Number(item.distanceKm).toFixed(1)} km` : ''}
                                  {' • '}~{item.kcal} kcal
                                </span>
                              </div>
                              <button
                                type="button"
                                onClick={() => {
                                  triggerHaptic(18);
                                  setState((prev) => ({
                                    ...prev,
                                    cardioLogs: (Array.isArray(prev.cardioLogs) ? prev.cardioLogs : []).filter(
                                      (c) => c.id !== item.id
                                    )
                                  }));
                                  triggerToast('Registro removido');
                                }}
                                className="p-2 rounded-xl text-zinc-400 hover:text-rose-400 hover:bg-zinc-900 transition"
                                title="Remover"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          ))}
                        </div>
                      )
                    )}
                  </section>
</HomeCard>
<HomeCardsEditor key="cardio" screen="cardio" title="Cárdio" defs={SCREEN_CARDS.cardio} state={state} setState={setState} />
</div>
              );
            })() : workoutSubTab === 'history' ? (
              <div className="flex flex-col gap-4">
<HomeCard id="muscle" cards={state.screenCards?.history} defs={SCREEN_CARDS.history}>
                <MuscleVolumeCard state={state} />
</HomeCard>
<HomeCard id="calendar" cards={state.screenCards?.history} defs={SCREEN_CARDS.history}>
                {(() => {
                  const allWLogs = Array.isArray(state.workoutLogs) ? state.workoutLogs : [];
                  const allCLogs = Array.isArray(state.cardioLogs) ? state.cardioLogs : [];
                  const getLogDateKey = (entry) => {
                    if (String(entry?.id || '').startsWith('wlog-')) return getWorkoutLogDateKey(entry) || getTodayKey();
                    if (entry && typeof entry.dateKey === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(entry.dateKey)) {
                      return entry.dateKey;
                    }
                    const ts = Number(entry?.completedAt || entry?.createdAt || entry?.date || Date.now());
                    const d = new Date(ts);
                    if (Number.isNaN(d.getTime())) return getTodayKey();
                    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
                  };

                  const dayActivityMap = {};
                  allWLogs.forEach((w) => {
                    const dk = getLogDateKey(w);
                    if (!dayActivityMap[dk]) dayActivityMap[dk] = { workouts: [], cardios: [] };
                    dayActivityMap[dk].workouts.push(w);
                  });
                  allCLogs.forEach((c) => {
                    const dk = getLogDateKey(c);
                    if (!dayActivityMap[dk]) dayActivityMap[dk] = { workouts: [], cardios: [] };
                    dayActivityMap[dk].cardios.push(c);
                  });

                  const activeCalKey = /^\d{4}-\d{2}-\d{2}$/.test(historySelectedDateKey || '')
                    ? historySelectedDateKey
                    : getTodayKey();
  const [calY, calM] = activeCalKey.split('-').map((n) => parseInt(n, 10));
                  const safeY = Number.isFinite(calY) ? calY : 2026;
                  const safeM = Number.isFinite(calM) ? calM : 12;
                  const firstWeekday = new Date(safeY, safeM - 1, 1).getDay();
                  const daysInMonth = new Date(safeY, safeM, 0).getDate();
                  const monthNamePt = new Date(safeY, safeM - 1, 1).toLocaleDateString('pt-BR', {
                    month: 'long',
                    year: 'numeric'
                  });

                  const shiftMonth = (deltaMonths) => {
                    triggerHaptic(14);
                    const d = new Date(safeY, safeM - 1 + deltaMonths, 1);
                    const nextKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`;
                    setHistorySelectedDateKey(nextKey);
                  };

                  const selectedDayData = dayActivityMap[activeCalKey] || { workouts: [], cardios: [] };
                  const filteredDayWorkouts =
                    historyFilterType === 'cardio' ? [] : selectedDayData.workouts;
                  const filteredDayCardios =
                    historyFilterType === 'workout' ? [] : selectedDayData.cardios;

                  return (
                    <section className="bg-zinc-900/75 border border-zinc-800/80 rounded-3xl p-4 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <span className="text-[10px] uppercase tracking-wider text-violet-400 font-bold block">
                            Calendário unificado
                          </span>
                          <h3 className="text-sm font-extrabold text-zinc-100 first-letter:uppercase">
                            {monthNamePt}
                          </h3>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => shiftMonth(-1)}
                            className="px-2.5 py-1 rounded-xl bg-zinc-950 border border-zinc-800 text-xs font-bold text-zinc-300 hover:text-zinc-100"
                          >
                            ‹
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              triggerHaptic(14);
                              setHistorySelectedDateKey(getTodayKey());
                            }}
                            className="px-2.5 py-1 rounded-xl bg-zinc-950 border border-zinc-800 text-[11px] font-bold text-emerald-300"
                          >
                            Hoje
                          </button>
                          <button
                            type="button"
                            onClick={() => shiftMonth(1)}
                            className="px-2.5 py-1 rounded-xl bg-zinc-950 border border-zinc-800 text-xs font-bold text-zinc-300 hover:text-zinc-100"
                          >
                            ›
                          </button>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 text-[10px] text-zinc-400">
                        <span className="inline-flex items-center gap-1">
                          <span className="w-2 h-2 rounded-full bg-emerald-400 inline-block" />
                          Treino
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <span className="w-2 h-2 rounded-full bg-amber-400 inline-block" />
                          Cárdio
                        </span>
                      </div>

                      <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-bold text-zinc-500">
                        {['D', 'S', 'T', 'Q', 'Q', 'S', 'S'].map((wd, idx) => (
                          <span key={idx} className="py-1">{wd}</span>
                        ))}
                      </div>

                      <div className="grid grid-cols-7 gap-1">
                        {Array.from({ length: firstWeekday }).map((_, idx) => (
                          <div key={'empty_' + idx} className="h-9" />
                        ))}
                        {Array.from({ length: daysInMonth }).map((_, idx) => {
                          const dayNum = idx + 1;
                          const dk = `${safeY}-${String(safeM).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;
                          const info = dayActivityMap[dk];
                          const hasW = Boolean(info && info.workouts.length > 0);
                          const hasC = Boolean(info && info.cardios.length > 0);
                          const isSel = dk === activeCalKey;
                          return (
                            <button
                              key={dk}
                              type="button"
                              onClick={() => {
                                triggerHaptic(14);
                                setHistorySelectedDateKey(dk);
                              }}
                              className={'h-9 rounded-xl border flex flex-col items-center justify-center text-xs font-bold tabular-nums transition ' + (
                                isSel
                                  ? 'bg-violet-500/20 border-violet-400 text-zinc-100'
                                  : hasW || hasC
                                  ? 'bg-zinc-950 border-zinc-700/80 text-zinc-200'
                                  : 'bg-zinc-950/50 border-zinc-800/50 text-zinc-500'
                              )}
                            >
                              <span>{dayNum}</span>
                              <div className="flex items-center gap-1 mt-0.5 h-1.5">
                                {hasW && <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />}
                                {hasC && <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />}
                              </div>
                            </button>
                          );
                        })}
                      </div>

                      <div className="pt-2 border-t border-zinc-800/80 space-y-2.5">
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <span className="text-xs font-extrabold text-zinc-100 tabular-nums">
                            Dia {activeCalKey.split('-').reverse().join('/')}
                          </span>
                          <div className="flex items-center gap-1 bg-zinc-950 p-1 rounded-xl border border-zinc-800 text-[10px] font-bold">
                            {[
                              { id: 'all', label: 'Tudo' },
                              { id: 'workout', label: 'Treino' },
                              { id: 'cardio', label: 'Cárdio' }
                            ].map((ft) => (
                              <button
                                key={ft.id}
                                type="button"
                                onClick={() => setHistoryFilterType(ft.id)}
                                className={'px-2 py-0.5 rounded-lg transition ' + (
                                  historyFilterType === ft.id
                                    ? 'bg-violet-400 text-zinc-950'
                                    : 'text-zinc-400 hover:text-zinc-200'
                                )}
                              >
                                {ft.label}
                              </button>
                            ))}
                          </div>
                        </div>

                        {filteredDayWorkouts.length === 0 && filteredDayCardios.length === 0 ? (
                          <p className="text-[11px] text-zinc-500 py-1">
                            Sem treino ou cárdio registrado neste dia.
                          </p>
                        ) : (
                          <div className="space-y-2">
                            {filteredDayWorkouts.map((w) => (
                              <div
                                key={w.id}
                                className="bg-zinc-950 border border-emerald-500/25 rounded-2xl p-2.5 flex items-center justify-between gap-2"
                              >
                                <div className="min-w-0">
                                  <span className="text-[10px] font-extrabold uppercase text-emerald-400 block">
                                    Treino de força
                                  </span>
                                  <strong className="text-xs font-bold text-zinc-100 apx-wrap block">
                                    {w.routineName || 'Treino'}
                                  </strong>
                                  <span className="text-[11px] text-zinc-400 tabular-nums">
                                    {Math.round(Number(w.totalVolumeKg) || 0)} kg volume
                                    {Number(w.prsCount) > 0 ? ` • ${w.prsCount} PR(s)` : ''}
                                  </span>
                                </div>
                              </div>
                            ))}

                            {filteredDayCardios.map((c) => (
                              <div
                                key={c.id}
                                className="bg-zinc-950 border border-amber-500/25 rounded-2xl p-2.5 flex items-center justify-between gap-2"
                              >
                                <div className="min-w-0">
                                  <span className="text-[10px] font-extrabold uppercase text-amber-400 block">
                                    Cárdio • {c.intensity}
                                  </span>
                                  <strong className="text-xs font-bold text-zinc-100 apx-wrap block">
                                    {c.modality}
                                  </strong>
                                  <span className="text-[11px] text-zinc-400 tabular-nums">
                                    {c.durationMin} min
                                    {Number(c.distanceKm) > 0 ? ` • ${Number(c.distanceKm).toFixed(1)} km` : ''}
                                    {' • '}~{c.kcal} kcal
                                  </span>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </section>
                  );
                })()}
</HomeCard>
<HomeCard id="compare" cards={state.screenCards?.history} defs={SCREEN_CARDS.history}>
                {(state.workoutLogs || []).length >= 2 && (() => {
                  const logs = state.workoutLogs || [];
                  const targetLog = logs.find((l) => l.id === compareTargetLogId) || logs[0];
                  const fallbackBase =
                    logs.find((l) => l.id !== targetLog?.id && l.routineName === targetLog?.routineName) ||
                    logs.find((l) => l.id !== targetLog?.id) ||
                    logs[1];
                  const baseLog =
                    logs.find((l) => l.id === compareBaseLogId && l.id !== targetLog?.id) || fallbackBase;

                  const volDiff = (Number(targetLog?.totalVolumeKg) || 0) - (Number(baseLog?.totalVolumeKg) || 0);
                  const prDiff = (Number(targetLog?.prsCount) || 0) - (Number(baseLog?.prsCount) || 0);

                  const exerciseNamesSet = new Set();
                  (baseLog?.exerciseSummaries || []).forEach((e) => exerciseNamesSet.add(e.name));
                  (targetLog?.exerciseSummaries || []).forEach((e) => exerciseNamesSet.add(e.name));
                  const comparedExerciseNames = Array.from(exerciseNamesSet);

                  const formatSigned = (num, suffix = '') => {
                    if (num > 0) return `+${num}${suffix}`;
                    if (num < 0) return `${num}${suffix}`;
                    return `0${suffix}`;
                  };

                  return (
                    <div className="bg-zinc-900/75 border border-zinc-800 rounded-3xl p-4 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <SlidersHorizontal className="w-4 h-4 text-sky-400" />
                          <div>
                            <h3 className="text-xs font-bold text-zinc-100">Comparar treinos</h3>
                            <p className="text-[10px] text-zinc-400">
                              Evolução de carga, volume e duração entre sessões
                            </p>
                          </div>
                        </div>
                        <button data-abrir
                          type="button"
                          onClick={() => {
                            if (!showWorkoutCompare && logs.length >= 2) {
                              const defaultTarget = logs[0];
                              const defaultBase =
                                logs.find((l) => l.id !== defaultTarget.id && l.routineName === defaultTarget.routineName) ||
                                logs[1];
                              setCompareTargetLogId(defaultTarget.id);
                              setCompareBaseLogId(defaultBase.id);
                            }
                            setShowWorkoutCompare(true);
                          }}
                          className={
                            'px-3 py-1.5 min-h-[40px] min-w-[6rem] rounded-xl text-xs font-semibold border shrink-0 inline-flex items-center justify-center transition ' +
                            (showWorkoutCompare
                              ? 'bg-sky-500/20 border-sky-500/40 text-sky-300'
                              : 'bg-zinc-950 border-zinc-800 text-zinc-300 hover:text-white')
                          }
                        >
                          Comparar
                        </button>
                      </div>

                      <BottomSheet open={Boolean(showWorkoutCompare && targetLog && baseLog)} onClose={() => setShowWorkoutCompare(false)} title="Comparar treinos" subtitle="Evolução de carga, volume e duração entre sessões">
                        <div className="space-y-3">
                          <div className="grid grid-cols-2 gap-2">
                            <div className="space-y-1">
                              <span className="text-[10px] font-semibold text-zinc-400 block">
                                Treino anterior (base)
                              </span>
                              <div className="relative flex items-center justify-between bg-zinc-950 border border-zinc-800 rounded-xl px-2.5 py-2 text-[11px] text-zinc-200">
                                <span className="apx-wrap pr-1 font-semibold">
                                  #{baseLog.workoutNumber} • {baseLog.routineName}
                                </span>
                                <ChevronDown className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                                <ThemedSelect
                                  aria-label="Selecionar treino base"
                                  value={baseLog.id}
                                  onChange={(e) => setCompareBaseLogId(e.target.value)}
                                  className="opacity-0 absolute inset-0 w-full h-full cursor-pointer"
                                >
                                  {logs
                                    .filter((l) => l.id !== targetLog.id)
                                    .map((l) => (
                                      <option key={'cmp_base_' + l.id} value={l.id}>
                                        #{l.workoutNumber} - {l.routineName} ({l.totalVolumeKg} kg)
                                      </option>
                                    ))}
                                </ThemedSelect>
                              </div>
                            </div>

                            <div className="space-y-1">
                              <span className="text-[10px] font-semibold text-zinc-400 block">
                                Treino comparado
                              </span>
                              <div className="relative flex items-center justify-between bg-zinc-950 border border-zinc-800 rounded-xl px-2.5 py-2 text-[11px] text-zinc-200">
                                <span className="apx-wrap pr-1 font-semibold">
                                  #{targetLog.workoutNumber} • {targetLog.routineName}
                                </span>
                                <ChevronDown className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                                <ThemedSelect
                                  aria-label="Selecionar treino comparado"
                                  value={targetLog.id}
                                  onChange={(e) => setCompareTargetLogId(e.target.value)}
                                  className="opacity-0 absolute inset-0 w-full h-full cursor-pointer"
                                >
                                  {logs
                                    .filter((l) => l.id !== baseLog.id)
                                    .map((l) => (
                                      <option key={'cmp_tgt_' + l.id} value={l.id}>
                                        #{l.workoutNumber} - {l.routineName} ({l.totalVolumeKg} kg)
                                      </option>
                                    ))}
                                </ThemedSelect>
                              </div>
                            </div>
                          </div>

                          <div className="grid grid-cols-3 gap-2 bg-zinc-950/90 border border-zinc-800/80 rounded-2xl p-2.5 text-xs tabular-nums">
                            <div>
                              <span className="text-[10px] text-zinc-400 block">Volume total</span>
                              <strong className="text-zinc-100 font-bold block">
                                {targetLog.totalVolumeKg} kg
                              </strong>
                              <span
                                className={
                                  'text-[10px] font-bold ' +
                                  (volDiff > 0
                                    ? 'text-emerald-400'
                                    : volDiff < 0
                                    ? 'text-rose-400'
                                    : 'text-zinc-500')
                                }
                              >
                                {formatSigned(volDiff, ' kg')}
                              </span>
                            </div>

                            <div>
                              <span className="text-[10px] text-zinc-400 block">Duração</span>
                              <strong className="text-zinc-100 font-bold block">
                                {formatDurationSummary(targetLog.elapsedSeconds)}
                              </strong>
                              <span className="text-[10px] font-semibold text-zinc-400">
                                vs {formatDurationSummary(baseLog.elapsedSeconds)}
                              </span>
                            </div>

                            <div>
                              <span className="text-[10px] text-zinc-400 block">Recordes</span>
                              <strong className="text-amber-300 font-bold block">
                                {targetLog.prsCount || 0} PRs
                              </strong>
                              <span
                                className={
                                  'text-[10px] font-bold ' +
                                  (prDiff > 0 ? 'text-emerald-400' : 'text-zinc-500')
                                }
                              >
                                {formatSigned(prDiff, ' PR')}
                              </span>
                            </div>
                          </div>

                          {comparedExerciseNames.length > 0 && (
                            <div className="space-y-1.5">
                              <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 block">
                                Comparativo por exercício
                              </span>
                              <div className="space-y-1.5">
                                {comparedExerciseNames.map((exName) => {
                                  const bEx = (baseLog.exerciseSummaries || []).find((e) => e.name === exName);
                                  const tEx = (targetLog.exerciseSummaries || []).find((e) => e.name === exName);
                                  return (
                                    <div
                                      key={'cmp_ex_' + exName}
                                      className="bg-zinc-950/75 border border-zinc-800/70 rounded-xl px-3 py-2 text-xs space-y-1"
                                    >
                                      <div className="flex items-center justify-between gap-2">
                                        <span className="font-semibold text-zinc-100 apx-wrap">{exName}</span>
                                        {tEx?.isPR && (
                                          <span className="px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-300 text-[9px] font-extrabold shrink-0">
                                            PR
                                          </span>
                                        )}
                                      </div>
                                      <div className="grid grid-cols-2 gap-2 text-[11px] tabular-nums">
                                        <div className="text-zinc-400 apx-wrap">
                                          <span className="text-zinc-500">#{baseLog.workoutNumber}: </span>
                                          <span>{bEx && bEx.wasDone ? `${bEx.setsCount}× (${bEx.bestSetLabel})` : '—'}</span>
                                        </div>
                                        <div className="text-zinc-200 font-semibold apx-wrap text-right">
                                          <span className="text-zinc-500 font-normal">#{targetLog.workoutNumber}: </span>
                                          <span>{tEx && tEx.wasDone ? `${tEx.setsCount}× (${tEx.bestSetLabel})` : '—'}</span>
                                        </div>
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          )}
                        </div>
                      </BottomSheet>
                    </div>
                  );
                })()}
</HomeCard>

<HomeCard id="records" cards={state.screenCards?.history} defs={SCREEN_CARDS.history}>
                {(() => {
                  const histMap = state.exerciseHistory && typeof state.exerciseHistory === 'object'
                    ? state.exerciseHistory
                    : {};
                  const exerciseKeys = Object.keys(histMap).filter((k) => {
                    const item = histMap[k];
                    const hasSessions = Array.isArray(item?.sessions) && item.sessions.length > 0;
                    const hasSets = Array.isArray(item?.sets) && item.sets.length > 0;
                    return hasSessions || hasSets || item?.isoSessions?.length > 0 || Number(item?.best1RM || item?.bestScore || 0) > 0;
                  });

                  if (exerciseKeys.length === 0) return null;

                  const activeKey = exerciseKeys.includes(selectedPrExerciseKey)
                    ? selectedPrExerciseKey
                    : exerciseKeys[0];
                  const activeEntry = histMap[activeKey] || {};
                  const displayName = activeEntry.exerciseName || activeKey;

                  let points = Array.isArray(activeEntry.sessions) ? [...activeEntry.sessions] : [];
                  const hasIso = activeEntry.isoSessions?.length > 0;
                  const hasReps = points.length > 0;
                  const timed = hasIso && (!hasReps || prChartMetric === 'time');
                  if (timed) points = [...activeEntry.isoSessions];
                  if (!timed && points.length === 0) {
                    const logsArr = Array.isArray(state.workoutLogs) ? [...state.workoutLogs].reverse() : [];
                    logsArr.forEach((wLog, idx) => {
                      const exSum = (wLog.exerciseSummaries || []).find(
                        (e) => String(e.name || '').toLowerCase() === activeKey && e.wasDone
                      );
                      if (exSum) {
                        const fallback1rm = Number(activeEntry.best1RM || activeEntry.bestScore || 0) || null;
                        const fallbackW = Number(activeEntry.bestWeight || 0) || null;
                        points.push({
                          id: `${wLog.id}-${idx}`,
                          dateKey: wLog.id,
                          label: `#${wLog.workoutNumber || idx + 1}`,
                          weightKg: fallbackW,
                          volumeKg: Number(wLog.totalVolumeKg || 0) || null,
                          est1RM: fallback1rm,
                          isPR: Boolean(exSum.isPR)
                        });
                      }
                    });
                  }

                  const set1rmFallback = (() => {
                    const setsArr = Array.isArray(activeEntry.sets) ? activeEntry.sets : [];
                    let best = 0;
                    setsArr.forEach((s) => {
                      if (s.type !== 'AQ') {
                        const v = estimateOneRepMaxEpley(s.weight, s.reps);
                        if (v > best) best = v;
                      }
                    });
                    return best;
                  })();

                  const pr1RM = Math.max(
                    Number(activeEntry.best1RM || 0),
                    Number(activeEntry.bestScore || 0),
                    set1rmFallback,
                    ...points.map((p) => Number(p.est1RM || 0))
                  );
                  const prWeight = Math.max(
                    Number(activeEntry.bestWeight || 0),
                    ...points.map((p) => Number(p.weightKg || 0))
                  );

                  const bestSeconds = Math.max(0, ...points.map((p) => Number(p.seconds || 0)));
                  const metric = timed ? (prChartMetric === 'weight' && !hasReps ? 'weight' : 'time') : prChartMetric === 'time' ? '1rm' : prChartMetric;

                  const chartData = points.map((pt, i) => {
                    let val = null;
                    if (metric === 'time') {
                      val = Number(pt.seconds) || null;
                    } else if (metric === '1rm') {
                      val = pt.est1RM !== null && pt.est1RM !== undefined ? Number(pt.est1RM) : null;
                    } else if (metric === 'weight') {
                      val = pt.weightKg !== null && pt.weightKg !== undefined ? Number(pt.weightKg) : null;
                    } else {
                      val = pt.volumeKg !== null && pt.volumeKg !== undefined ? Number(pt.volumeKg) : null;
                    }
                    return {
                      key: pt.id || `${activeKey}-${i}`,
                      label: pt.label || `#${i + 1}`,
                      value: val && val > 0 ? val : null
                    };
                  });

                  const metricMeta =
                    metric === 'time'
                      ? { label: 'Tempo', color: 'rgb(var(--c-emerald-400, 52 211 153))', fmt: (v) => `${Math.round(Number(v))} s` }
                      : metric === '1rm'
                      ? { label: '1RM estimado', color: 'rgb(var(--c-emerald-400, 52 211 153))', fmt: (v) => `${String(Number(v).toFixed(1)).replace('.', ',')} kg` }
                      : metric === 'weight'
                      ? { label: 'Carga máxima', color: 'rgb(var(--c-sky-400, 56 189 248))', fmt: (v) => `${String(Number(v).toFixed(1)).replace('.', ',')} kg` }
                      : { label: 'Volume total', color: 'rgb(var(--c-violet-400, 167 139 250))', fmt: (v) => `${Math.round(Number(v))} kg` };

                  return (
                    <section className="bg-zinc-900/75 border border-zinc-800 rounded-3xl p-4 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <Trophy className="w-4 h-4 text-amber-400 shrink-0" />
                          <div className="min-w-0">
                            <h3 className="text-xs font-bold text-zinc-100 apx-wrap">Recordes (PR) e 1RM estimado</h3>
                            <p className="text-[10px] text-zinc-400 apx-wrap">
                              {displayName} • {timed ? `Melhor ${bestSeconds} s` : '1RM'} {!timed && (pr1RM > 0 ? `${String(pr1RM).replace('.', ',')} kg` : '—')}
                            </p>
                          </div>
                        </div>

                        <button data-abrir
                          type="button"
                          onClick={() => setShowExercisePrCard((prev) => !prev)}
                          className="px-3 py-1.5 min-h-[40px] min-w-[6rem] rounded-xl bg-zinc-950/90 hover:bg-zinc-800/90 border border-zinc-800 text-xs font-semibold text-zinc-200 whitespace-nowrap shrink-0 transition inline-flex items-center justify-center"
                        >
                          Abrir
                        </button>
                      </div>

                      <BottomSheet open={showExercisePrCard} onClose={() => setShowExercisePrCard(false)} title="Recordes (PR) e 1RM estimado">
<div className="space-y-3 pt-1 border-t border-zinc-800/80">
                          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                            {exerciseKeys.map((k) => {
                              const labelName = histMap[k]?.exerciseName || k;
                              const isSel = k === activeKey;
                              return (
                                <button
                                  key={k}
                                  type="button"
                                  onClick={() => setSelectedPrExerciseKey(k)}
                                  className={
                                    'px-2.5 py-1 rounded-xl text-[11px] font-semibold whitespace-nowrap shrink-0 border transition ' +
                                    (isSel
                                      ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200'
                                      : 'bg-zinc-950/80 border-zinc-800 text-zinc-400 hover:text-zinc-200')
                                  }
                                >
                                  {labelName}
                                </button>
                              );
                            })}
                          </div>

                          {(() => {
                            const prog = evaluateExerciseProgression(activeEntry, state.workoutLogs);
                            return (
                              <div className="bg-zinc-950/80 border border-zinc-800/80 rounded-2xl p-2.5 text-[11px] flex items-center justify-between gap-2 min-w-0">
                                <span className="text-zinc-300 font-medium apx-wrap">
                                  {prog.progressionNote}
                                </span>
                                {prog.deloadSuggested && (
                                  <span className="px-2 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/35 text-amber-300 font-semibold shrink-0">
                                    Deload
                                  </span>
                                )}
                              </div>
                            );
                          })()}

                          <div className="grid grid-cols-2 gap-2 bg-zinc-950/80 border border-zinc-800/80 rounded-2xl p-2.5 text-xs tabular-nums">
                            <div className="min-w-0">
                              <span className="text-[10px] text-zinc-400 block">{timed ? 'Maior tempo (PR)' : '1RM estimado (PR)'}</span>
                              <strong className="text-emerald-300 font-bold apx-wrap block">
                                {timed ? `${bestSeconds} s` : pr1RM > 0 ? `${String(pr1RM).replace('.', ',')} kg` : 'Sem dados'}
                              </strong>
                            </div>
                            <div className="min-w-0">
                              <span className="text-[10px] text-zinc-400 block">Maior carga</span>
                              <strong className="text-sky-300 font-bold apx-wrap block">
                                {prWeight > 0 ? `${String(prWeight).replace('.', ',')} kg` : 'Sem dados'}
                              </strong>
                            </div>
                          </div>

                          <div className="grid grid-flow-col auto-cols-fr gap-1.5 bg-zinc-950/80 border border-zinc-800/80 rounded-2xl p-1 text-[11px] font-semibold">
                            {(hasIso && !hasReps
                              ? [{ id: 'time', label: 'Tempo' }, { id: 'weight', label: 'Carga' }]
                              : [{ id: '1rm', label: '1RM' }, { id: 'weight', label: 'Carga' }, { id: 'volume', label: 'Volume' }, ...(hasIso ? [{ id: 'time', label: 'Tempo' }] : [])]
                            ).map((m) => (
                              <button
                                key={m.id}
                                type="button"
                                data-sel
                                aria-pressed={metric === m.id}
                                onClick={() => setPrChartMetric(m.id)}
                                className={
                                  'py-1.5 rounded-xl transition apx-wrap ' +
                                  (metric === m.id
                                    ? 'bg-zinc-800 text-zinc-100 font-bold'
                                    : 'text-zinc-400 hover:text-zinc-200')
                                }
                              >
                                {m.label}
                              </button>
                            ))}
                          </div>

                          <div className="bg-zinc-950/80 border border-zinc-800/80 rounded-2xl p-3">
                            <TrendChart
                              data={chartData}
                              type="line"
                              color={metricMeta.color}
                              formatValue={metricMeta.fmt}
                              ariaLabel={`Evolução de ${metricMeta.label} em ${displayName}`}
                            />
                          </div>
                        </div>
</BottomSheet>
                    </section>
                  );
                })()}
</HomeCard>

<HomeCard id="list" cards={state.screenCards?.history} defs={SCREEN_CARDS.history}>
                {(state.workoutLogs || []).length > 0 ? (
                  (state.workoutLogs || []).map((log) => (
                    <div
                      key={log.id}
                      id={'item-log-' + log.id}
                      className="bg-zinc-900/70 border border-zinc-800 rounded-3xl p-4 space-y-3"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <div className="min-w-0 flex items-center gap-2">
                            <span className="px-2 py-0.5 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-[10px] font-extrabold tabular-nums">
                              Treino #{log.workoutNumber}
                            </span>
                            <h3 className="font-bold text-sm text-zinc-100">{log.routineName}</h3>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => openWorkoutShareModal(log)}
                              title="Visualizar cartão animado e compartilhar treino"
                              className="px-2.5 py-1.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/35 text-emerald-300 text-[11px] font-bold flex items-center gap-1.5 transition active:scale-95"
                            >
                              <Share2 className="w-3.5 h-3.5" />
                              <span>Compartilhar</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setLogToDelete(log)}
                              title="Excluir treino do histórico"
                              aria-label="Excluir treino do histórico"
                              className="p-2 rounded-xl bg-rose-500/10 border border-rose-500/25 text-rose-300 transition active:scale-95"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                        <p className="text-[11px] text-zinc-400 first-letter:uppercase mt-1.5">{log.dateLabel}</p>
                      </div>

                      <div className="grid grid-cols-3 gap-2 bg-zinc-950/80 border border-zinc-800/80 rounded-2xl p-2.5 text-xs tabular-nums">
                        <div>
                          <span className="text-[10px] text-zinc-400 block">Duração</span>
                          <strong className="text-zinc-100 font-bold">
                            {formatDurationSummary(log.elapsedSeconds)}
                          </strong>
                        </div>
                        <div>
                          <span className="text-[10px] text-zinc-400 block">Volume total</span>
                          <strong className="text-zinc-100 font-bold">{log.totalVolumeKg} kg</strong>
                        </div>
                        <div>
                          <span className="text-[10px] text-zinc-400 block">Recordes</span>
                          <strong className="text-amber-300 font-bold">{log.prsCount || 0} PRs</strong>
                        </div>
                      </div>

                      {Array.isArray(log.prDetails) && log.prDetails.length > 0 && (
                        <div className="bg-amber-500/10 border border-amber-500/30 rounded-2xl p-3 space-y-1">
                          <span className="text-[11px] font-bold text-amber-300 flex items-center gap-1.5">
                            <Trophy className="w-3.5 h-3.5" />
                            <span>PRs batidos neste treino:</span>
                          </span>
                          {log.prDetails.map((pr, idx) => (
                            <div key={idx} className="text-xs text-zinc-200 flex items-center justify-between">
                              <span>{pr.exerciseName}</span>
                              <strong className="text-amber-300 tabular-nums">{pr.bestSetLabel}</strong>
                            </div>
                          ))}
                        </div>
                      )}

                      {Array.isArray(log.exerciseSummaries) && log.exerciseSummaries.length > 0 && (
                        <div className="space-y-1.5 pt-1">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 block">
                            Resumo dos exercícios
                          </span>
                          {log.exerciseSummaries.map((exSum) => (
                            <div
                              key={exSum.id}
                              className="flex items-center justify-between gap-2 text-xs py-1 border-b border-zinc-800/60 last:border-b-0"
                            >
                              <span className={exSum.wasDone ? 'text-zinc-200 apx-wrap' : 'text-zinc-500 line-through apx-wrap'}>
                                {exSum.wasDone ? `${exSum.setsCount} × ` : '0 × '}
                                {exSum.name}
                              </span>
                              <span className={
                                'font-semibold tabular-nums shrink-0 ' +
                                (exSum.wasDone ? 'text-zinc-300' : 'text-rose-400 text-[11px]')
                              }>
                                {exSum.bestSetLabel}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}

                      {Array.isArray(log.skippedExercises) && log.skippedExercises.length > 0 && (
                        <div className="bg-rose-500/10 border border-rose-500/25 rounded-2xl p-2.5 text-[11px] text-rose-300">
                          <strong>Exercícios não feitos:</strong> {log.skippedExercises.join(', ')}
                        </div>
                      )}
                    </div>
                  ))
                ) : (
                  <div className="bg-zinc-900/60 border border-zinc-800 rounded-3xl p-6 text-center space-y-2">
                    <History className="w-7 h-7 text-zinc-500 mx-auto" />
                    <p className="text-sm font-bold text-zinc-200">Nenhum treino concluído ainda</p>
                    <p className="text-xs text-zinc-400">
                      Inicie um treino e toque em TERMINAR para registrar seu histórico, volume e PRs.
                    </p>
                  </div>
                )}
</HomeCard>

<HomeCard id="health" cards={state.screenCards?.history} defs={SCREEN_CARDS.history}>
                <HealthWorkouts workouts={state.healthWorkouts} setState={setState} />
</HomeCard>

                <BottomSheet
                  open={Boolean(logToDelete)}
                  onClose={() => setLogToDelete(null)}
                  title="Excluir este treino?"
                  subtitle={logToDelete ? `${logToDelete.routineName} • ${logToDelete.dateLabel}` : ''}
                >
                  <div className="space-y-3">
                    <p className="text-xs text-zinc-300">
                      O XP, a contagem, os recordes e os gráficos deste treino também serão desfeitos. Não dá para recuperar depois.
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setLogToDelete(null)}
                        className="py-2.5 rounded-xl bg-zinc-950 border border-zinc-800 text-xs font-bold text-zinc-300"
                      >
                        Cancelar
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const id = logToDelete.id;
                          setState((prev) => removeWorkoutLog(prev, id));
                          setLogToDelete(null);
                          triggerToast('Treino excluído');
                        }}
                        className="py-2.5 rounded-xl bg-rose-500/20 border border-rose-500/40 text-xs font-extrabold text-rose-300"
                      >
                        Excluir
                      </button>
                    </div>
                  </div>
                </BottomSheet>
<HomeCardsEditor key="history" screen="history" title="Histórico" defs={SCREEN_CARDS.history} state={state} setState={setState} />
</div>
            ) : (
              <>
            <section className="bg-zinc-900/80 border border-zinc-800 rounded-3xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center">
                    <Clock className="w-5 h-5 text-amber-400" />
                  </div>
                  <div>
                    <span className="text-[11px] text-zinc-400 block">Descanso</span>
                    <span className="text-2xl font-bold tabular-nums text-zinc-100">
                      {String(Math.floor(restSeconds / 60)).padStart(2, '0')}:
                      {String(restSeconds % 60).padStart(2, '0')}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setShowRestEditor(true)}
                    className="px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-xs font-semibold text-amber-300 whitespace-nowrap shrink-0 transition hover:border-zinc-700"
                  >
                    Editar
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      if (restSeconds === 0) {
                        triggerHaptic(28);
                        detachRestFromSet();
                        setRestSeconds(restDuration);
                        setRestActive(true);
                      } else {
                        if (restActive) {
                          triggerHaptic([18, 35, 18]);
                        } else {
                          triggerHaptic(28);
                        }
                        setRestActive((prev) => !prev);
                      }
                    }}
                    className={'px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition active:scale-95 ' + (
                      restActive
                        ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                        : 'bg-emerald-500 text-zinc-950'
                    )}
                  >
                    {restActive ? (
                      <>
                        <Pause className="w-4 h-4" />
                        <span>Pausar</span>
                      </>
                    ) : (
                      <>
                        <Play className="w-4 h-4" />
                        <span>Iniciar</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      triggerHaptic([24, 40, 24]);
                      detachRestFromSet();
                      setRestActive(false);
                      setRestSeconds(restDuration);
                    }}
                    title="Resetar cronômetro"
                    className="border border-zinc-700 p-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 transition active:scale-95"
                  >
                    <RotateCcw className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {state.restPresets.map((sec) => (
                  <button
                    key={sec}
                    type="button"
                    onClick={() => {
                      detachRestFromSet();
                      setRestDuration(sec);
                      setRestSeconds(sec);
                      setRestActive(true);
                      setState((prev) => ({ ...prev, restDefaultSeconds: sec }));
                    }}
                    className={'px-3 py-1.5 rounded-lg text-xs font-semibold tabular-nums border transition ' + (
                      restDuration === sec
                        ? 'bg-amber-500/15 text-amber-300 border-amber-500/40'
                        : 'bg-zinc-950 text-zinc-400 border-zinc-800 hover:text-zinc-200'
                    )}
                  >
                    {sec}s
                  </button>
                ))}
              </div>

              <BottomSheet open={Boolean(showRestEditor)} onClose={() => setShowRestEditor(false)} title="Tempo de descanso" subtitle="Ajuste o tempo e gerencie os atalhos" maxWidthClass="max-w-sm">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold text-zinc-300">
                      Ajustar tempo atual
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          const next = clampRange(restSeconds - 15, MIN_REST_SEC, MAX_REST_SEC, MIN_REST_SEC);
                          setRestSeconds(next);
                          setRestDuration(next);
                        }}
                        className="px-2.5 py-1 rounded-lg bg-zinc-900 border border-zinc-800 text-xs font-bold tabular-nums text-zinc-200"
                      >
                        -15s
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const next = clampRange(restSeconds + 15, MIN_REST_SEC, MAX_REST_SEC, MIN_REST_SEC);
                          setRestSeconds(next);
                          setRestDuration(next);
                        }}
                        className="px-2.5 py-1 rounded-lg bg-zinc-900 border border-zinc-800 text-xs font-bold tabular-nums text-zinc-200"
                      >
                        +15s
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={3} value={customRestSecDraft}
                      onChange={(e) => setCustomRestSecDraft(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          const value = e.currentTarget.value;
                          e.currentTarget.blur();
                          saveCustomRestDraft(value);
                          if (value.trim()) setShowRestEditor(false);
                        }
                      }}
                      className="w-24 bg-zinc-900 border border-zinc-800 focus:border-amber-500 rounded-xl px-3 py-1.5 text-xs font-bold tabular-nums text-zinc-100 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        saveCustomRestDraft(customRestSecDraft);
                        if (String(customRestSecDraft).trim()) setShowRestEditor(false);
                      }}
                      className="px-3 py-1.5 rounded-xl bg-amber-500 text-zinc-950 font-bold text-xs"
                    >
                      Salvar tempo
                    </button>
                  </div>

                  {state.restPresets.length > 1 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {state.restPresets.map((sec) => (
                        <span
                          key={sec}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-zinc-900 border border-zinc-800 text-[11px] tabular-nums text-zinc-300"
                        >
                          <span>{sec}s</span>
                          <button
                            type="button"
                            onClick={() => removeRestPreset(sec)}
                            className="text-zinc-500 hover:text-rose-400"
                          >
                            ×
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </BottomSheet>
            </section>

            <section className="bg-zinc-900/60 border border-zinc-800/80 rounded-3xl p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 min-w-0">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-10 h-10 rounded-2xl bg-violet-500/15 border border-violet-500/35 flex items-center justify-center shrink-0">
                    <Layers className="w-5 h-5 text-violet-300" />
                  </div>
                  <h2 className="font-bold text-sm text-zinc-100 whitespace-nowrap">Treinos</h2>
                </div>
                <div className="flex items-center gap-1.5 min-w-0">
                  <button
                    type="button"
                    onClick={() => setShowExerciseManagerModal(true)}
                    className="px-2.5 py-1.5 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 text-emerald-300 text-[11px] font-semibold flex items-center gap-1 whitespace-nowrap shrink-0 transition"
                  >
                    <Dumbbell className="w-3.5 h-3.5 shrink-0" />
                    <span>Catálogo</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedUserExerciseIds([]);
                      setNewRoutineVisibleBankIds([]);
                      setShowNewRoutineModal(true);
                    }}
                    className="px-3 py-1.5 rounded-xl bg-violet-500/15 hover:bg-violet-500/25 border border-violet-500/30 text-violet-300 text-xs font-semibold flex items-center gap-1 whitespace-nowrap shrink-0 transition"
                  >
                    <span>Novo treino</span>
                  </button>
                </div>
              </div>

              {state.routines.length > 0 ? (
                <div className="flex gap-2 overflow-x-auto pb-1">
                  {state.routines.map((routine) => {
                    const selected = routine.id === activeRoutine?.id;
                    return (
                      <button
                        key={routine.id}
                        onClick={() =>
                          setState((prev) => ({ ...prev, selectedRoutineId: routine.id }))
                        }
                        className={'px-3.5 py-2 rounded-2xl text-xs font-bold whitespace-nowrap border transition ' + (
                          selected
                            ? 'bg-emerald-500 text-zinc-950 border-emerald-400'
                            : 'bg-zinc-950 text-zinc-300 border-zinc-800 hover:border-zinc-700'
                        )}
                      >
                        {routine.name}
                      </button>
                    );
                  })}
                </div>
              ) : (
                <p className="text-xs text-zinc-500">
                  Nenhum treino criado ainda. Toque em "Novo treino" para montar o seu.
                </p>
              )}

              <CyclePlanner state={state} setState={setState} />

              <BottomSheet open={Boolean(showNewRoutineModal)} onClose={() => setShowNewRoutineModal(false)} title="Novo treino" subtitle="Monte o treino completo com seus exercícios">
                <div className="space-y-3">
                  <input
                    type="text"
                    placeholder="Nome do treino completo"
                    maxLength={30} value={newRoutineName}
                    onChange={(e) => setNewRoutineName(e.target.value)}
                    className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-zinc-100"
                  />
                  <input
                    type="text"
                    placeholder="Observação (opcional)"
                    maxLength={40} value={newRoutineFocus}
                    onChange={(e) => setNewRoutineFocus(e.target.value)}
                    className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-zinc-100"
                  />

                  <div className="space-y-1.5">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 block">
                      Categoria do treino
                    </span>
                    <div className="grid grid-cols-3 gap-1.5 bg-zinc-900 p-1 rounded-xl border border-zinc-800">
                      {WORKOUT_ROUTINE_CATEGORIES.map((cat) => {
                        const isSel = normalizeWorkoutRoutineCategory(newRoutineCategory) === cat.id;
                        return (
                          <button
                            key={'wk_cat_' + cat.id}
                            type="button"
                            onClick={() => setNewRoutineCategory(cat.id)}
                            className={
                              'py-1.5 px-2 rounded-lg text-[11px] font-bold whitespace-nowrap border transition ' +
                              (isSel
                                ? cat.activeBtnClass
                                : 'bg-transparent border-transparent text-zinc-400 hover:text-zinc-200')
                            }
                          >
                            {cat.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="bg-zinc-900/70 border border-zinc-800/80 rounded-xl p-2.5 space-y-2 overflow-hidden">
                    <span className="text-[11px] text-zinc-400 block">Criar exercício:</span>
                    <div className="space-y-1.5">
                      <input
                        type="text"
                        placeholder="Nome do exercício"
                        maxLength={35} value={createExName}
                        onChange={(e) => setCreateExName(e.target.value)}
                        className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-2.5 py-1.5 text-xs text-zinc-100"
                      />
                      <MusclePicker
                        value={createExMuscle}
                        onChange={setCreateExMuscle}
                        options={getAvailableMuscleGroups()}
                        className="w-full rounded-lg px-2.5 py-1.5 text-xs"
                      />
                    </div>
                    <div className="flex gap-1.5 items-center">
                      <input
                        type="number"
                        min="0" max="999.9" value={createExWeight}
                        onChange={(e) => setCreateExWeight(e.target.value)}
                        className="w-16 bg-zinc-950 border border-zinc-800 rounded-lg px-2 py-1 text-xs text-center text-zinc-100"
                      />
                      <span className="text-[10px] text-zinc-500">kg</span>
                      <input
                        type="number"
                        min="1" max="999" value={createExReps}
                        onChange={(e) => setCreateExReps(e.target.value)}
                        className="w-16 bg-zinc-950 border border-zinc-800 rounded-lg px-2 py-1 text-xs text-center text-zinc-100"
                      />
                      <span className="text-[10px] text-zinc-500">reps</span>
                      <button
                        type="button"
                        onClick={createSavedExercise}
                        className="border border-zinc-700 ml-auto px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-emerald-400 font-bold text-xs"
                      >
                        Criar
                      </button>
                    </div>
                  </div>

                  {(() => {
                    const draftExercises = state.userExercises.filter(
                      (item) =>
                        selectedUserExerciseIds.includes(item.id) ||
                        newRoutineVisibleBankIds.includes(item.id)
                    );
                    const availableBankExercises = state.userExercises.filter(
                      (item) =>
                        !selectedUserExerciseIds.includes(item.id) &&
                        !newRoutineVisibleBankIds.includes(item.id)
                    );

                    return (
                      <div className="space-y-2.5">
                        <div>
                          <span className="text-[11px] text-zinc-400 block mb-1.5">
                            Exercícios deste novo treino ({selectedUserExerciseIds.length} selecionado{selectedUserExerciseIds.length === 1 ? '' : 's'}):
                          </span>
                          {draftExercises.length > 0 ? (
                            <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto">
                              {draftExercises.map((item) => {
                                const checked = selectedUserExerciseIds.includes(item.id);
                                return (
                                  <div
                                    key={item.id}
                                    className={'inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-medium border transition ' + (
                                      checked
                                        ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                                        : 'bg-zinc-900 text-zinc-400 border-zinc-800'
                                    )}
                                  >
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setSelectedUserExerciseIds((prev) =>
                                          prev.includes(item.id)
                                            ? prev.filter((x) => x !== item.id)
                                            : [...prev, item.id]
                                        )
                                      }
                                    >
                                      {item.name}
                                    </button>
                                    <button
                                      type="button"
                                      title="Remover apenas deste treino"
                                      onClick={() => {
                                        setSelectedUserExerciseIds((prev) =>
                                          prev.filter((x) => x !== item.id)
                                        );
                                        setNewRoutineVisibleBankIds((prev) =>
                                          prev.filter((x) => x !== item.id)
                                        );
                                      }}
                                      className="text-zinc-500 hover:text-rose-400 ml-0.5"
                                    >
                                      ×
                                    </button>
                                  </div>
                                );
                              })}
                            </div>
                          ) : (
                            <p className="text-[11px] text-zinc-500">
                              Nenhum exercício adicionado a este treino ainda. Crie acima ou escolha do seu catálogo abaixo.
                            </p>
                          )}
                        </div>

                        {availableBankExercises.length > 0 && (
                          <div className="pt-2 border-t border-zinc-800/80">
                            <span className="text-[11px] text-zinc-400 block mb-1.5">
                              Adicionar do catálogo de exercícios ({availableBankExercises.length}):
                            </span>
                            <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto">
                              {availableBankExercises.map((item) => (
                                <button
                                  key={'nr_bank_' + item.id}
                                  type="button"
                                  onClick={() => {
                                    setNewRoutineVisibleBankIds((prev) =>
                                      prev.includes(item.id) ? prev : [...prev, item.id]
                                    );
                                    setSelectedUserExerciseIds((prev) =>
                                      prev.includes(item.id) ? prev : [...prev, item.id]
                                    );
                                  }}
                                  className="px-2.5 py-1 rounded-lg bg-zinc-900 hover:bg-emerald-500/15 border border-zinc-800 hover:border-emerald-500/40 text-[11px] text-zinc-300 font-medium transition"
                                >
                                  + {item.name}
                                </button>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })()}

                  <button
                    onClick={createCompleteWorkoutRoutine}
                    className="w-full py-2.5 rounded-xl bg-emerald-500 text-zinc-950 font-bold text-xs"
                  >
                    Salvar treino
                  </button>
                </div>
              </BottomSheet>
            </section>

            {activeRoutine && (
              <>
                <button
                  type="button"
                  onClick={() => startActiveWorkoutSession(activeRoutine)}
                  className="w-full py-3.5 px-4 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-extrabold text-sm flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/15 transition active:scale-[0.99]"
                >
                  <Play className="w-4 h-4 fill-zinc-950" />
                  <span>
                    {activeSession && activeSession.routineId === activeRoutine.id
                      ? 'Voltar ao treino ativo (' + formatDurationCompact(activeSession.elapsedSeconds) + ')'
                      : 'Iniciar treino (' + activeRoutine.name + ')'}
                  </span>
                </button>

                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-bold text-base text-zinc-100">{activeRoutine.name}</h3>
                    {activeRoutine.focus && (
                      <p className="text-xs text-zinc-400">
                        {activeRoutine.focus}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 flex-wrap justify-end">
                    <button
                      type="button"
                      onClick={() => openEditRoutineTemplate(activeRoutine)}
                      title="Editar template da ficha"
                      className="px-2.5 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-200 text-xs font-semibold flex items-center gap-1 transition"
                    >
                      <Pencil className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Editar</span>
                    </button>
                    <button
                      onClick={() => setShowExercisePicker(!showExercisePicker)}
                      className="px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-emerald-400 text-xs font-semibold flex items-center gap-1"
                    >
                      <span>Exercícios</span>
                    </button>
                    <ConfirmButton
                      question="Excluir treino?"
                      detail="A ficha e os exercícios configurados nela serão apagados. Não dá para desfazer."
                      onConfirm={() => deleteRoutine(activeRoutine.id)}
                      title="Excluir treino"
                      className="p-2 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-500 hover:text-rose-400"
                    >
                      <Trash2 className="w-4 h-4" />
                    </ConfirmButton>
                  </div>
                </div>

                {showExercisePicker && (
                  <div className="bg-zinc-900 border border-zinc-800 rounded-3xl p-4 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-zinc-200">
                        Seus exercícios criados:
                      </span>
                      <button
                        type="button"
                        onClick={() => setShowExerciseManagerModal(true)}
                        className="px-2.5 py-1 rounded-lg bg-zinc-900 border border-zinc-800 text-[11px] font-semibold text-emerald-400"
                      >
                        Gerenciar catálogo ({state.userExercises.length})
                      </button>
                    </div>
                    {state.userExercises.length > 0 ? (
                      <div className="flex flex-wrap gap-1.5 max-h-40 overflow-y-auto">
                        {state.userExercises.map((item) => (
                          <div
                            key={item.id}
                            className="inline-flex items-center rounded-xl bg-zinc-950 border border-zinc-800 overflow-hidden"
                          >
                            <button
                              type="button"
                              onClick={() => addSavedExerciseToActiveRoutine(item)}
                              className="px-2.5 py-1.5 hover:bg-emerald-500/15 text-[11px] text-zinc-200 font-medium transition"
                            >
                              + {item.name}
                            </button>
                            <button
                              type="button"
                              onClick={() => deleteSavedExercise(item.id)}
                              title={`Apagar ${item.name}`}
                              className="px-2 py-1.5 text-zinc-500 hover:text-rose-400 hover:bg-rose-500/10 border-l border-zinc-800/80 transition"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-[11px] text-zinc-500">
                        Nenhum exercício salvo ainda. Adicione um novo abaixo:
                      </p>
                    )}

                    <div className="pt-2 border-t border-zinc-800/80 space-y-2">
                      <span className="text-[11px] text-zinc-400 block">
                        Novo exercício neste treino:
                      </span>
                      <div className="space-y-2">
                        <input
                          type="text"
                          placeholder="Nome do exercício"
                          maxLength={35} value={customExName}
                          onChange={(e) => setCustomExName(e.target.value)}
                          className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-zinc-100"
                        />
                        <MusclePicker
                        value={customExMuscle}
                        onChange={setCustomExMuscle}
                        options={getAvailableMuscleGroups()}
                        className="w-full rounded-xl px-3 py-2 text-xs"
                      />
                      </div>
                      <div className="flex gap-2 items-center">
                        <input
                          type="number"
                          min="0" max="999.9" value={customExWeight}
                          onChange={(e) => setCustomExWeight(e.target.value)}
                          className="w-20 bg-zinc-950 border border-zinc-800 rounded-xl px-2.5 py-1.5 text-xs text-center text-zinc-100"
                        />
                        <span className="text-[11px] text-zinc-400">kg</span>
                        <input
                          type="number"
                          min="1" max="999" value={customExReps}
                          onChange={(e) => setCustomExReps(e.target.value)}
                          className="w-20 bg-zinc-950 border border-zinc-800 rounded-xl px-2.5 py-1.5 text-xs text-center text-zinc-100"
                        />
                        <span className="text-[11px] text-zinc-400">reps</span>
                        <button
                          onClick={addCustomExerciseToActiveRoutine}
                          className="ml-auto px-3.5 py-1.5 rounded-xl bg-emerald-500 text-zinc-950 font-bold text-xs"
                        >
                          Adicionar
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                <div className="bg-zinc-900/60 border border-zinc-800/80 rounded-3xl p-4 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                      Exercícios da ficha ({(activeRoutine.exercises || []).length})
                    </span>
                    {(activeRoutine.exercises || []).length > 0 && (
                      <button
                        type="button"
                        onClick={() => openEditRoutineTemplate(activeRoutine)}
                        className="px-2.5 py-1 rounded-lg bg-zinc-900 border border-zinc-800 text-[11px] font-semibold text-emerald-400"
                      >
                        Ajustar séries
                      </button>
                    )}
                  </div>

                  {(activeRoutine.exercises || []).length > 0 ? (
                    <div className="divide-y divide-zinc-800/70">
                      {activeRoutine.exercises.map((ex, idx) => {
                        const setsArr = Array.isArray(ex.sets) ? ex.sets : [];
                        const isCount = setsArr.filter((s) => s.type === 'IS').length;
                        const aqCount = setsArr.filter((s) => s.type === 'AQ').length;
                        const svCount = setsArr.length - aqCount - isCount;
                        const topSet = setsArr.reduce((best, s) => {
                          const w = Number(s.weight) || 0;
                          return w > (Number(best?.weight) || 0) ? s : best;
                        }, setsArr[0]);
                        return (
                          <div key={ex.id} className="py-2.5 first:pt-1 last:pb-1 space-y-2">
                          <div className="flex items-center justify-between gap-2.5">
                            <div className="min-w-0">
                              <span className="text-[10px] font-semibold uppercase tracking-wider text-violet-400 block">
                                {idx + 1}. {ex.muscle || 'Geral'}
                              </span>
                              <p className="text-xs font-bold text-zinc-100 apx-wrap">
                                {ex.name}
                              </p>
                            </div>

                            <div className="text-right shrink-0 tabular-nums">
                              <span className="text-[11px] font-bold text-zinc-200 block">
                                {[svCount && `${svCount} SV`, isCount && `${isCount} IS`, aqCount && `${aqCount} AQ`].filter(Boolean).join(' • ') || '0 séries'}
                              </span>
                              {topSet && (
                                <span className="text-[10px] text-zinc-400 block">
                                  {topSet.type === 'IS' ? `${Number(topSet.weight) || 0} kg × ${Number(topSet.seconds) || 0} s` : `${Number(topSet.weight) || 0} kg × ${Number(topSet.reps) || 0}`}
                                </span>
                              )}
                            </div>
                          </div>
                          {idx < activeRoutine.exercises.length - 1 && (
                            <button
                              type="button"
                              aria-pressed={Boolean(ex.linkNext)}
                              onClick={() => toggleLinkNext(ex.id)}
                              className={'px-3 py-1 rounded-full border text-[10px] font-bold transition ' + (ex.linkNext ? 'bg-violet-500/15 border-violet-500/35 text-violet-300' : 'bg-zinc-950 border-zinc-800 text-zinc-400')}
                            >
                              {ex.linkNext ? `${linkedInfo(activeRoutine.exercises, idx).name} com o próximo` : 'Unir ao próximo (bi-set/superset)'}
                            </button>
                          )}
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="text-xs text-zinc-500 py-2">
                      Nenhum exercício nesta ficha. Toque em Exercícios para adicionar.
                    </p>
                  )}
                </div>

              </>
            )}
              </>
            )}
          </div>
  );
}
