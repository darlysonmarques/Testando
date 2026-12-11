import { useState } from 'react';
import { useCollapseOnBackground } from '../utils/backgroundCollapse.js';
import { Bell, Check, CheckCircle2, ChevronDown, Clock, Coffee, Cookie, Droplets, Flame, Heart, Minus, Palette, Pause, Pencil, Play, Plus, Search, Sparkles, Trash2, Utensils, X } from 'lucide-react';
import { clampRange, clampWaterGoal, formatIntervalLabel, formatKcalLabel, formatVolumeLabel, getTodayKey } from '../utils/dates.js';
import { estimateDrinkMetrics, estimateMacrosForEntry, getBmiMacroTargets } from '../utils/nutrition.js';
import { DRINK_COLOR_PALETTE, DRINK_ICONS, MAX_DRINK_ML, MAX_MEAL_KCAL, MEAL_COLOR_PALETTE, MEAL_ICONS, MIN_DRINK_ML, MIN_MEAL_KCAL, REMINDER_FIXED_INTERVALS, SUPPLEMENT_CATEGORIES, SUPPLEMENT_CUSTOM_COLORS, SUPPLEMENT_PRESETS } from '../data/constants.js';
import { DrinkIcon, MealIcon, SupplementBrandBadge } from '../components/icons.jsx';
import { DEFAULT_STATE } from '../data/defaultState.js';

export default function NutritionTab({ ctx }) {
  const {
    addCustomReminderTime,
    adjustMealPresetDirect,
    adjustPresetAmountDirect,
    baseCalorieGoalSafe,
    bmi,
    bmiGuidance,
    calcKcalFromGrams,
    calorieGoalSafe,
    caloriePercent,
    calorieRingSegments,
    consumeCalories,
    consumeDrink,
    createCustomDrinkPreset,
    createCustomMealPreset,
    customDrinkColor,
    customDrinkIcon,
    customDrinkMlDraft,
    customDrinkName,
    customIntervalDraft,
    customMealColor,
    customMealGramsDraft,
    customMealIcon,
    customMealInputMode,
    customMealKcal100Draft,
    customMealKcalDraft,
    customMealName,
    deleteMealPreset,
    deletePreset,
    editMealColor,
    editMealIcon,
    editMealKcalDraft,
    editMealName,
    editPresetColor,
    editPresetIcon,
    editPresetMlDraft,
    editPresetName,
    editingMealPresetId,
    editingPresetId,
    fastingCardRef,
    fastingCustomHoursDraft,
    fastingNowMs,
    formatFinishClock,
    handleQuickFoodSubmit,
    lastDrinkColor,
    lastMealColor,
    newReminderTime,
    nutritionSubTab,
    onlyFavoriteMeals,
    onlyFavorites,
    quickFoodGramsDraft,
    quickFoodKcal100Draft,
    quickFoodKcalDraft,
    quickFoodMode,
    quickFoodName,
    reminderSummaryText,
    removeCalorieLog,
    removeCustomReminderTime,
    removeWaterLog,
    renderPhaseTargetsAndActivityBlock,
    ringCircumference,
    ringRadius,
    ringSegments,
    sanitizeIntMax,
    saveCustomIntervalDraft,
    saveEditedMealPreset,
    saveEditedPreset,
    setCustomDrinkColor,
    setCustomDrinkIcon,
    setCustomDrinkMlDraft,
    setCustomDrinkName,
    setCustomIntervalDraft,
    setCustomMealColor,
    setCustomMealGramsDraft,
    setCustomMealIcon,
    setCustomMealInputMode,
    setCustomMealKcal100Draft,
    setCustomMealKcalDraft,
    setCustomMealName,
    setEditMealColor,
    setEditMealIcon,
    setEditMealKcalDraft,
    setEditMealName,
    setEditPresetColor,
    setEditPresetIcon,
    setEditPresetMlDraft,
    setEditPresetName,
    setEditingMealPresetId,
    setEditingPresetId,
    setFastingCustomHoursDraft,
    setFastingNowMs,
    setFoodSearchOpen,
    setNewReminderTime,
    setNutritionSubTab,
    setOnlyFavoriteMeals,
    setOnlyFavorites,
    setQuickFoodGramsDraft,
    setQuickFoodKcal100Draft,
    setQuickFoodKcalDraft,
    setQuickFoodMode,
    setQuickFoodName,
    setShowCustomDrinkForm,
    setShowCustomMealForm,
    setShowFastingPanel,
    setShowReminderConfig,
    setState,
    showCustomDrinkForm,
    showCustomMealForm,
    showFastingPanel,
    showReminderConfig,
    startEditingMealPreset,
    startEditingPreset,
    state,
    todayCalorieLogs,
    todayCardioBurnKcal,
    todayLogs,
    todayStepsBonusKcal,
    toggleFavoriteMealPreset,
    toggleFavoritePreset,
    totalCaloriesToday,
    totalWaterMl,
    triggerHaptic,
    triggerToast,
    visibleMealPresets,
    visiblePresets,
    waterPercent
  } = ctx;

  const [mealTimeDraft, setMealTimeDraft] = useState('12:00');
  const mealReminderCfg = {
    enabled: Boolean(state.mealReminder?.enabled),
    times: Array.isArray(state.mealReminder?.times) ? state.mealReminder.times : []
  };

  const todayKeySupp = getTodayKey();
  const supplementsList = Array.isArray(state.supplements) ? state.supplements : [];
  const activeSupplements = supplementsList.filter((s) => s.active !== false);
  const todayTakenSuppIds = Array.isArray(state.supplementLogs?.[todayKeySupp])
    ? state.supplementLogs[todayKeySupp]
    : [];
  const takenActiveCount = activeSupplements.filter((s) => todayTakenSuppIds.includes(s.id)).length;

  const [showSupplementsCard, setShowSupplementsCard] = useState(false);
  const [showNewSupplementForm, setShowNewSupplementForm] = useState(false);
  const [suppCategoryTab, setSuppCategoryTab] = useState('Básicos');
  const [suppPresetId, setSuppPresetId] = useState('whey');
  const [suppNameDraft, setSuppNameDraft] = useState('Whey Protein');
  const [suppDoseDraft, setSuppDoseDraft] = useState('30g');
  const [suppTimeDraft, setSuppTimeDraft] = useState('Pós-treino');
  const [suppColorDraft, setSuppColorDraft] = useState('#F97316');

  const [editingSuppId, setEditingSuppId] = useState(null);
  const [editSuppNameDraft, setEditSuppNameDraft] = useState('');
  const [editSuppDoseDraft, setEditSuppDoseDraft] = useState('');
  const [editSuppTimeDraft, setEditSuppTimeDraft] = useState('');

  useCollapseOnBackground(() => {
    setShowNewSupplementForm(false);
    setEditingSuppId(null);
  });

  const handleSelectSuppPreset = (preset) => {
    setSuppPresetId(preset.id);
    setSuppNameDraft(preset.name);
    setSuppDoseDraft(preset.defaultDose || '');
    setSuppTimeDraft(preset.defaultTime || '');
    setSuppColorDraft(preset.color || '#10B981');
  };

  const handleAddSupplement = (e) => {
    if (e && e.preventDefault) e.preventDefault();
    const cleanName = String(suppNameDraft || '').trim().slice(0, 26);
    if (!cleanName) return;
    const cleanDose = String(suppDoseDraft || '').trim().slice(0, 16) || '1 dose';
    const cleanTime = String(suppTimeDraft || '').trim().slice(0, 20) || 'Diário';

    const newSupp = {
      id: 'supp_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7),
      presetId: suppCategoryTab === 'Outro' ? 'custom' : suppPresetId,
      name: cleanName,
      dose: cleanDose,
      schedule: cleanTime,
      color: suppColorDraft || '#10B981',
      active: true
    };

    setState((prev) => ({
      ...prev,
      supplements: [newSupp, ...(Array.isArray(prev.supplements) ? prev.supplements : [])]
    }));
    setShowNewSupplementForm(false);
    if (typeof triggerToast === 'function') triggerToast(`${cleanName} adicionado`);
  };

  const handleToggleSupplementTakenToday = (suppId) => {
    const key = getTodayKey();
    setState((prev) => {
      const prevLogs = prev.supplementLogs && typeof prev.supplementLogs === 'object' ? prev.supplementLogs : {};
      const dayList = Array.isArray(prevLogs[key]) ? prevLogs[key] : [];
      const exists = dayList.includes(suppId);
      const nextDayList = exists ? dayList.filter((id) => id !== suppId) : [...dayList, suppId];
      return {
        ...prev,
        supplementLogs: {
          ...prevLogs,
          [key]: nextDayList
        }
      };
    });
    if (typeof triggerHaptic === 'function') triggerHaptic();
  };

  const handleToggleSupplementActive = (suppId) => {
    setState((prev) => ({
      ...prev,
      supplements: (Array.isArray(prev.supplements) ? prev.supplements : []).map((s) =>
        s.id === suppId ? { ...s, active: s.active === false } : s
      )
    }));
  };

  const handleDeleteSupplement = (suppId) => {
    setState((prev) => ({
      ...prev,
      supplements: (Array.isArray(prev.supplements) ? prev.supplements : []).filter((s) => s.id !== suppId)
    }));
    if (editingSuppId === suppId) setEditingSuppId(null);
  };

  const handleStartEditSupplement = (supp) => {
    setEditingSuppId(supp.id);
    setEditSuppNameDraft(String(supp.name || ''));
    setEditSuppDoseDraft(String(supp.dose || ''));
    setEditSuppTimeDraft(String(supp.schedule || ''));
  };

  const handleSaveEditSupplement = (suppId) => {
    const cleanDose = String(editSuppDoseDraft || '').trim().slice(0, 16) || '1 dose';
    const cleanTime = String(editSuppTimeDraft || '').trim().slice(0, 20) || 'Diário';
    setState((prev) => ({
      ...prev,
      supplements: (Array.isArray(prev.supplements) ? prev.supplements : []).map((s) => {
        if (s.id !== suppId) return s;
        const nextName =
          s.presetId === 'custom'
            ? String(editSuppNameDraft || '').trim().slice(0, 26) || s.name
            : s.name;
        return {
          ...s,
          name: nextName,
          dose: cleanDose,
          schedule: cleanTime
        };
      })
    }));
    setEditingSuppId(null);
  };

  return (
<div className="space-y-5">
            {/* Seletor rápido no topo para alternar entre Calorias e Água */}
            <section className="bg-zinc-900/80 border border-zinc-800 rounded-3xl p-3.5 space-y-3">
              <div className="grid grid-cols-2 gap-2 bg-zinc-950 p-1.5 rounded-2xl border border-zinc-800/80">
                <button
                  type="button"
                  onClick={() => setNutritionSubTab('calories')}
                  className={'py-2.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition ' + (
                    nutritionSubTab === 'calories'
                      ? 'bg-orange-400 text-zinc-950 shadow-sm'
                      : 'text-zinc-400 hover:text-zinc-200'
                  )}
                >
                  <Utensils className="w-4 h-4" />
                  <span>Calorias</span>
                </button>

                <button
                  type="button"
                  onClick={() => setNutritionSubTab('water')}
                  className={'py-2.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition ' + (
                    nutritionSubTab === 'water'
                      ? 'bg-sky-400 text-zinc-950 shadow-sm'
                      : 'text-zinc-400 hover:text-zinc-200'
                  )}
                >
                  <Droplets className="w-4 h-4" />
                  <span>Água</span>
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2 text-[11px] tabular-nums">
                <button
                  type="button"
                  onClick={() => setNutritionSubTab('calories')}
                  className={'px-3 py-2 rounded-xl border text-left transition ' + (
                    nutritionSubTab === 'calories'
                      ? 'bg-orange-500/10 border-orange-500/35 text-orange-200'
                      : 'bg-zinc-950/70 border-zinc-800/70 text-zinc-400'
                  )}
                >
                  <span className="block text-[10px] text-zinc-400">Calorias hoje</span>
                  <strong className="font-bold text-zinc-100">
                    {totalCaloriesToday.toLocaleString('pt-BR')} / {formatKcalLabel(calorieGoalSafe)}
                  </strong>
                </button>

                <button
                  type="button"
                  onClick={() => setNutritionSubTab('water')}
                  className={'px-3 py-2 rounded-xl border text-left transition ' + (
                    nutritionSubTab === 'water'
                      ? 'bg-sky-500/10 border-sky-500/35 text-sky-200'
                      : 'bg-zinc-950/70 border-zinc-800/70 text-zinc-400'
                  )}
                >
                  <span className="block text-[10px] text-zinc-400">Água hoje</span>
                  <strong className="font-bold text-zinc-100">
                    {totalWaterMl} ml / {formatVolumeLabel(state.waterGoal)}
                  </strong>
                </button>
              </div>
            </section>

            {/* Jejum Intermitente (16:8 ou Personalizado) - recolhível */}
            {(() => {
              const jf = state.intermittentFasting || DEFAULT_STATE.intermittentFasting;
              const isEnabled = Boolean(jf.enabled);
              const protocol = jf.protocol === 'custom' ? 'custom' : '16:8';
              const fastHours = protocol === 'custom'
                ? clampRange(Number(jf.customFastHours), 1, 23, 16)
                : 16;
              const eatHours = 24 - fastHours;
              const isFastingActive = Boolean(jf.isFasting && jf.startedAt && jf.targetEndAt);
              const totalFastMs = Math.max(1, fastHours * 3600000);
              const elapsedMs = isFastingActive
                ? Math.max(0, fastingNowMs - Number(jf.startedAt))
                : 0;
              const remainingMs = isFastingActive
                ? Math.max(0, Number(jf.targetEndAt) - fastingNowMs)
                : 0;
              const progressPct = isFastingActive
                ? Math.min(100, Math.round((elapsedMs / totalFastMs) * 100))
                : 0;

              const elH = Math.floor(elapsedMs / 3600000);
              const elM = Math.floor((elapsedMs % 3600000) / 60000);
              const remH = Math.floor(remainingMs / 3600000);
              const remM = Math.floor((remainingMs % 3600000) / 60000);

              const completedDates = Array.isArray(jf.completedDates) ? jf.completedDates : [];
              const todayKey = getTodayKey();
              const todayDone = completedDates.includes(todayKey);

              let doneLast7 = 0;
              for (let i = 0; i < 7; i++) {
                const d = new Date();
                d.setDate(d.getDate() - i);
                if (completedDates.includes(getTodayKey(d))) doneLast7 += 1;
              }

              const updateFastingState = (patch) => {
                setState((prev) => {
                  const cur = prev.intermittentFasting || DEFAULT_STATE.intermittentFasting;
                  return {
                    ...prev,
                    intermittentFasting: {
                      ...cur,
                      ...patch
                    }
                  };
                });
              };

              const latestMealEntry = todayCalorieLogs.length > 0 ? todayCalorieLogs[0] : null;
              const parseTodayTimeToMs = (timeStr) => {
                const m = String(timeStr || '').match(/^(\d{1,2}):(\d{2})$/);
                if (!m) return null;
                const d = new Date();
                d.setHours(Number(m[1]), Number(m[2]), 0, 0);
                let ts = d.getTime();
                if (ts > Date.now() + 60000) ts -= 86400000;
                return ts;
              };
              const lastMealStartTs = latestMealEntry
                ? Number(latestMealEntry.loggedAtTs) || parseTodayTimeToMs(latestMealEntry.time)
                : null;
              const lastMealAgoMs =
                !isFastingActive && lastMealStartTs && lastMealStartTs <= fastingNowMs
                  ? Math.max(0, fastingNowMs - lastMealStartTs)
                  : null;
              const lastMealAgoLabel =
                lastMealAgoMs !== null
                  ? `${String(Math.floor(lastMealAgoMs / 3600000)).padStart(2, '0')}h ${String(
                      Math.floor((lastMealAgoMs % 3600000) / 60000)
                    ).padStart(2, '0')}m`
                  : '';

              const handleStartFast = (customStartTs = null) => {
                const baseTs = Number.isFinite(Number(customStartTs)) && Number(customStartTs) > 0
                  ? Math.min(Date.now(), Number(customStartTs))
                  : Date.now();
                const endTs = baseTs + fastHours * 3600000;
                setFastingNowMs(Date.now());
                updateFastingState({
                  enabled: true,
                  isFasting: true,
                  startedAt: baseTs,
                  targetEndAt: endTs,
                  lastMealWhileFasting: null
                });
                triggerToast(`Jejum ${fastHours}:${eatHours} iniciado`);
              };

              const handleFinishFast = (markCompleted) => {
                const tk = getTodayKey();
                const nextDates = markCompleted
                  ? Array.from(new Set([tk, ...completedDates])).slice(0, 180)
                  : completedDates;
                updateFastingState({
                  isFasting: false,
                  startedAt: null,
                  targetEndAt: null,
                  completedDates: nextDates
                });
                triggerToast(
                  markCompleted
                    ? 'Jejum concluído e registrado!'
                    : 'Jejum encerrado • Janela alimentar aberta'
                );
              };

              const autoStartVal = jf.autoStartTime || '20:00';
              const autoEndVal = jf.autoEndTime || '12:00';
              const activeAutoDays = Array.isArray(jf.autoDays)
                ? jf.autoDays
                : [1, 2, 3, 4, 5, 6, 0];

              const computeEndFromStart = (startStr, hrs) => {
                const m = String(startStr || '').match(/^(\d{1,2}):(\d{2})$/);
                if (!m) return '12:00';
                const totalM = (Number(m[1]) * 60 + Number(m[2]) + hrs * 60) % 1440;
                const hh = String(Math.floor(totalM / 60)).padStart(2, '0');
                const mm = String(totalM % 60).padStart(2, '0');
                return `${hh}:${mm}`;
              };

              const computeHoursBetween = (startStr, endStr) => {
                const ms1 = String(startStr || '').match(/^(\d{1,2}):(\d{2})$/);
                const ms2 = String(endStr || '').match(/^(\d{1,2}):(\d{2})$/);
                if (!ms1 || !ms2) return fastHours;
                const m1 = Number(ms1[1]) * 60 + Number(ms1[2]);
                const m2 = Number(ms2[1]) * 60 + Number(ms2[2]);
                let diff = m2 - m1;
                if (diff <= 0) diff += 1440;
                return clampRange(Math.round(diff / 60), 1, 23, fastHours);
              };

              const WEEK_ROW = [
                { d: 1, label: 'Seg' },
                { d: 2, label: 'Ter' },
                { d: 3, label: 'Qua' },
                { d: 4, label: 'Qui' },
                { d: 5, label: 'Sex' },
                { d: 6, label: 'Sáb' },
                { d: 0, label: 'Dom' }
              ];

              return (
                <section
                  id="section-fasting"
                  ref={fastingCardRef}
                  className="scroll-mt-20 bg-zinc-900/60 border border-zinc-800/70 rounded-3xl p-4 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-9 h-9 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 flex items-center justify-center shrink-0">
                        <Clock className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <h3 className="text-sm font-bold text-zinc-100 truncate">
                            Jejum Intermitente
                          </h3>
                          {(isEnabled || isFastingActive || completedDates.length > 0) && (
                            <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/35 text-[10px] font-bold text-emerald-300 tabular-nums whitespace-nowrap shrink-0">
                              {fastHours}:{eatHours}
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-zinc-400 leading-snug">
                          {isFastingActive
                            ? remainingMs === 0
                              ? `Meta de ${fastHours}h concluída`
                              : `Em jejum • Restam ${String(remH).padStart(2, '0')}h ${String(remM).padStart(2, '0')}m`
                            : !isEnabled && completedDates.length === 0
                            ? 'Protocolo 16:8 ou personalizado'
                            : `Janela alimentar • ${doneLast7}/7 dias na semana`}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setShowFastingPanel((prev) => !prev)}
                      className="px-3 py-1.5 rounded-xl bg-zinc-950 border border-zinc-800 text-xs font-bold text-zinc-200 hover:border-zinc-700 whitespace-nowrap shrink-0 transition"
                    >
                      {showFastingPanel ? 'Ocultar' : 'Abrir'}
                    </button>
                  </div>

                  {showFastingPanel && (
                    <div className="pt-2 border-t border-zinc-800/80 space-y-3">
                      <button
                        type="button"
                        onClick={() => {
                          updateFastingState({ enabled: !isEnabled });
                        }}
                        className="w-full py-2.5 px-3 rounded-2xl bg-zinc-950 border border-zinc-800 flex items-center justify-between gap-2.5 text-left transition"
                      >
                        <div className="min-w-0">
                          <span className="text-xs font-bold text-zinc-100 block">
                            Exibir na aba Hoje
                          </span>
                          <span className="text-[10px] text-zinc-400 block leading-relaxed">
                            Mostra o atalho de jejum na tela inicial
                          </span>
                        </div>
                        <span
                          className={
                            'w-5 h-5 rounded-lg border flex items-center justify-center shrink-0 transition ' +
                            (isEnabled
                              ? 'bg-emerald-500 border-emerald-400 text-zinc-950'
                              : 'bg-zinc-900 border-zinc-700 text-transparent')
                          }
                        >
                          <Check className="w-3.5 h-3.5" />
                        </span>
                      </button>

                      <div className="space-y-2">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 block">
                          Protocolo
                        </span>
                        <div className="grid grid-cols-2 gap-1.5 bg-zinc-950 p-1 rounded-2xl border border-zinc-800">
                          <button
                            type="button"
                            onClick={() => {
                              const patch = { protocol: '16:8' };
                              if (isFastingActive && jf.startedAt) {
                                patch.targetEndAt = Number(jf.startedAt) + 16 * 3600000;
                              }
                              updateFastingState(patch);
                            }}
                            className={
                              'py-2 px-2 rounded-xl text-xs font-bold transition ' +
                              (protocol === '16:8'
                                ? 'bg-emerald-400 text-zinc-950'
                                : 'text-zinc-400 hover:text-zinc-200')
                            }
                          >
                            16:8 Padrão
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              const hVal = clampRange(
                                Number(fastingCustomHoursDraft || jf.customFastHours),
                                1,
                                23,
                                16
                              );
                              setFastingCustomHoursDraft(String(hVal));
                              const patch = { protocol: 'custom', customFastHours: hVal };
                              if (isFastingActive && jf.startedAt) {
                                patch.targetEndAt = Number(jf.startedAt) + hVal * 3600000;
                              }
                              updateFastingState(patch);
                            }}
                            className={
                              'py-2 px-2 rounded-xl text-xs font-bold transition ' +
                              (protocol === 'custom'
                                ? 'bg-emerald-400 text-zinc-950'
                                : 'text-zinc-400 hover:text-zinc-200')
                            }
                          >
                            Personalizar
                          </button>
                        </div>

                        {protocol === 'custom' && (
                          <div className="p-2.5 rounded-2xl bg-zinc-950/90 border border-zinc-800 flex items-center justify-between gap-2">
                            <div className="min-w-0">
                              <span className="text-xs font-bold text-zinc-200 block truncate">
                                Horas de jejum (1–23h)
                              </span>
                              <span className="text-[10px] text-zinc-400 tabular-nums">
                                Janela alimentar automática: {eatHours}h
                              </span>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                onClick={() => {
                                  const nextH = clampRange(fastHours - 1, 1, 23, 16);
                                  setFastingCustomHoursDraft(String(nextH));
                                  const patch = { customFastHours: nextH };
                                  if (isFastingActive && jf.startedAt) {
                                    patch.targetEndAt = Number(jf.startedAt) + nextH * 3600000;
                                  }
                                  updateFastingState(patch);
                                }}
                                className="w-8 h-8 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-200 flex items-center justify-center"
                              >
                                <Minus className="w-3.5 h-3.5" />
                              </button>
                              <input
                                type="text"
                                inputMode="numeric"
                                maxLength={2}
                                value={fastingCustomHoursDraft}
                                onChange={(e) => {
                                  const digits = e.target.value.replace(/\D/g, '').slice(0, 2);
                                  setFastingCustomHoursDraft(digits);
                                  if (!digits) return;
                                  const nextH = clampRange(Number(digits), 1, 23, 16);
                                  const patch = { customFastHours: nextH };
                                  if (isFastingActive && jf.startedAt) {
                                    patch.targetEndAt = Number(jf.startedAt) + nextH * 3600000;
                                  }
                                  updateFastingState(patch);
                                }}
                                onBlur={() => {
                                  const validH = clampRange(
                                    Number(fastingCustomHoursDraft),
                                    1,
                                    23,
                                    16
                                  );
                                  setFastingCustomHoursDraft(String(validH));
                                }}
                                className="w-11 h-8 rounded-xl bg-zinc-900 border border-zinc-800 text-center text-xs font-extrabold text-zinc-100 tabular-nums focus:outline-none focus:border-emerald-500/60"
                              />
                              <button
                                type="button"
                                onClick={() => {
                                  const nextH = clampRange(fastHours + 1, 1, 23, 16);
                                  setFastingCustomHoursDraft(String(nextH));
                                  const patch = { customFastHours: nextH };
                                  if (isFastingActive && jf.startedAt) {
                                    patch.targetEndAt = Number(jf.startedAt) + nextH * 3600000;
                                  }
                                  updateFastingState(patch);
                                }}
                                className="w-8 h-8 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-200 flex items-center justify-center"
                              >
                                <Plus className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Agendamento automático (Horário de início/fim + Seg a Dom) */}
                      <div className="p-3 rounded-2xl bg-zinc-950/90 border border-zinc-800 space-y-2.5">
                        <button
                          type="button"
                          onClick={() => {
                            const nextAuto = !jf.autoEnabled;
                            updateFastingState({
                              autoEnabled: nextAuto,
                              autoStartTime: jf.autoStartTime || '20:00',
                              autoEndTime: jf.autoEndTime || '12:00',
                              autoDays: Array.isArray(jf.autoDays) ? jf.autoDays : [1, 2, 3, 4, 5, 6, 0]
                            });
                          }}
                          className="w-full flex items-center justify-between gap-2.5 text-left"
                        >
                          <div className="min-w-0">
                            <span className="text-xs font-bold text-zinc-100 block">
                              Agendamento automático
                            </span>
                            <span className="text-[10px] text-zinc-400 block leading-relaxed">
                              Inicia e finaliza nos horários e dias escolhidos
                            </span>
                          </div>
                          <span
                            className={
                              'w-5 h-5 rounded-lg border flex items-center justify-center shrink-0 transition ' +
                              (jf.autoEnabled
                                ? 'bg-emerald-500 border-emerald-400 text-zinc-950'
                                : 'bg-zinc-900 border-zinc-700 text-transparent')
                            }
                          >
                            <Check className="w-3.5 h-3.5" />
                          </span>
                        </button>

                        {jf.autoEnabled && (
                          <div className="pt-2 border-t border-zinc-800/80 space-y-2.5">
                            <div className="grid grid-cols-2 gap-2">
                              <label className="bg-zinc-900 border border-zinc-800 rounded-xl px-2.5 py-1.5 block">
                                <span className="text-[10px] font-bold text-zinc-400 block">
                                  Iniciar às
                                </span>
                                <input
                                  type="time"
                                  value={autoStartVal}
                                  onChange={(e) => {
                                    const nextStart = e.target.value || '20:00';
                                    const nextEnd = computeEndFromStart(nextStart, fastHours);
                                    updateFastingState({
                                      autoStartTime: nextStart,
                                      autoEndTime: nextEnd,
                                      autoLastStartKey: '',
                                      autoLastEndKey: ''
                                    });
                                  }}
                                  className="w-full bg-transparent text-xs font-extrabold text-zinc-100 tabular-nums focus:outline-none mt-0.5"
                                />
                              </label>

                              <label className="bg-zinc-900 border border-zinc-800 rounded-xl px-2.5 py-1.5 block">
                                <span className="text-[10px] font-bold text-zinc-400 block">
                                  Finalizar às
                                </span>
                                <input
                                  type="time"
                                  value={autoEndVal}
                                  onChange={(e) => {
                                    const nextEnd = e.target.value || '12:00';
                                    const derivedH = computeHoursBetween(autoStartVal, nextEnd);
                                    setFastingCustomHoursDraft(String(derivedH));
                                    updateFastingState({
                                      autoEndTime: nextEnd,
                                      protocol: derivedH === 16 ? '16:8' : 'custom',
                                      customFastHours: derivedH,
                                      autoLastStartKey: '',
                                      autoLastEndKey: ''
                                    });
                                  }}
                                  className="w-full bg-transparent text-xs font-extrabold text-zinc-100 tabular-nums focus:outline-none mt-0.5"
                                />
                              </label>
                            </div>

                            <div className="space-y-1.5">
                              <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 block">
                                Dias da semana
                              </span>
                              <div className="grid grid-cols-7 gap-1">
                                {WEEK_ROW.map((wd) => {
                                  const active = activeAutoDays.includes(wd.d);
                                  return (
                                    <button
                                      key={'jf_wd_' + wd.d}
                                      type="button"
                                      onClick={() => {
                                        const nextDays = active
                                          ? activeAutoDays.filter((x) => x !== wd.d)
                                          : [...activeAutoDays, wd.d];
                                        updateFastingState({ autoDays: nextDays });
                                      }}
                                      className={
                                        'py-1.5 rounded-lg text-[10px] font-extrabold border text-center transition ' +
                                        (active
                                          ? 'bg-emerald-500/20 border-emerald-500/45 text-emerald-300'
                                          : 'bg-zinc-900 border-zinc-800 text-zinc-500 hover:text-zinc-300')
                                      }
                                    >
                                      {wd.label}
                                    </button>
                                  );
                                })}
                              </div>
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Notificações do jejum + lembretes de refeição (notificações locais do Android) */}
                      <div className="p-3 rounded-2xl bg-zinc-950/90 border border-zinc-800 space-y-2.5">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 block">
                          Notificações do jejum
                        </span>
                        <button
                          type="button"
                          onClick={() => updateFastingState({ notifyStart: jf.notifyStart === false })}
                          className="w-full flex items-center justify-between gap-2.5 text-left"
                        >
                          <div className="min-w-0">
                            <span className="text-xs font-bold text-zinc-100 block">Avisar ao iniciar a janela</span>
                            <span className="text-[10px] text-zinc-400 block leading-relaxed">Notificação no horário exato do agendamento automático</span>
                          </div>
                          <span
                            className={
                              'w-5 h-5 rounded-lg border flex items-center justify-center shrink-0 transition ' +
                              (jf.notifyStart !== false
                                ? 'bg-emerald-500 border-emerald-400 text-zinc-950'
                                : 'bg-zinc-900 border-zinc-700 text-transparent')
                            }
                          >
                            <Check className="w-3.5 h-3.5" />
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => updateFastingState({ notifyEnd: jf.notifyEnd === false })}
                          className="w-full flex items-center justify-between gap-2.5 text-left"
                        >
                          <div className="min-w-0">
                            <span className="text-xs font-bold text-zinc-100 block">Avisar ao concluir o jejum</span>
                            <span className="text-[10px] text-zinc-400 block leading-relaxed">Notificação quando a meta de jejum for atingida</span>
                          </div>
                          <span
                            className={
                              'w-5 h-5 rounded-lg border flex items-center justify-center shrink-0 transition ' +
                              (jf.notifyEnd !== false
                                ? 'bg-emerald-500 border-emerald-400 text-zinc-950'
                                : 'bg-zinc-900 border-zinc-700 text-transparent')
                            }
                          >
                            <Check className="w-3.5 h-3.5" />
                          </span>
                        </button>
                      </div>

                      <div className="p-3 rounded-2xl bg-zinc-950/90 border border-zinc-800 space-y-2.5">
                        <button
                          type="button"
                          onClick={() => setState((prev) => ({ ...prev, mealReminder: { ...mealReminderCfg, enabled: !mealReminderCfg.enabled } }))}
                          className="w-full flex items-center justify-between gap-2.5 text-left"
                        >
                          <div className="min-w-0">
                            <span className="text-xs font-bold text-zinc-100 block">Lembretes de refeição</span>
                            <span className="text-[10px] text-zinc-400 block leading-relaxed">Avisa nos horários abaixo; pula horários em jejum ou com refeição já registrada</span>
                          </div>
                          <span
                            className={
                              'w-5 h-5 rounded-lg border flex items-center justify-center shrink-0 transition ' +
                              (mealReminderCfg.enabled
                                ? 'bg-emerald-500 border-emerald-400 text-zinc-950'
                                : 'bg-zinc-900 border-zinc-700 text-transparent')
                            }
                          >
                            <Check className="w-3.5 h-3.5" />
                          </span>
                        </button>

                        {mealReminderCfg.enabled && (
                          <div className="pt-2 border-t border-zinc-800/80 space-y-2">
                            <div className="flex flex-wrap gap-1.5">
                              {mealReminderCfg.times.map((tStr) => (
                                <span
                                  key={'meal_rem_' + tStr}
                                  className="inline-flex items-center gap-1 pl-2.5 pr-1 py-1 rounded-lg bg-zinc-900 border border-zinc-800 text-[11px] font-extrabold text-zinc-100 tabular-nums"
                                >
                                  {tStr}
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setState((prev) => ({
                                        ...prev,
                                        mealReminder: {
                                          ...mealReminderCfg,
                                          times: mealReminderCfg.times.filter((x) => x !== tStr)
                                        }
                                      }))
                                    }
                                    aria-label={'Remover lembrete das ' + tStr}
                                    className="p-0.5 rounded-md text-zinc-400 hover:text-rose-400"
                                  >
                                    <X className="w-3 h-3" />
                                  </button>
                                </span>
                              ))}
                              {mealReminderCfg.times.length === 0 && (
                                <span className="text-[10px] text-zinc-500">Nenhum horário definido.</span>
                              )}
                            </div>
                            <div className="flex items-center gap-2">
                              <input
                                type="time"
                                value={mealTimeDraft}
                                onChange={(e) => setMealTimeDraft(e.target.value || '12:00')}
                                className="flex-1 bg-zinc-900 border border-zinc-800 rounded-xl px-2.5 py-1.5 text-xs font-extrabold text-zinc-100 tabular-nums focus:outline-none"
                              />
                              <button
                                type="button"
                                onClick={() => {
                                  if (!/^\d{1,2}:\d{2}$/.test(mealTimeDraft)) return;
                                  if (mealReminderCfg.times.includes(mealTimeDraft)) {
                                    triggerToast('Esse horário já existe');
                                    return;
                                  }
                                  if (mealReminderCfg.times.length >= 12) {
                                    triggerToast('Limite de 12 horários');
                                    return;
                                  }
                                  setState((prev) => ({
                                    ...prev,
                                    mealReminder: {
                                      ...mealReminderCfg,
                                      times: [...mealReminderCfg.times, mealTimeDraft].sort()
                                    }
                                  }));
                                }}
                                className="px-3 py-1.5 rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 text-[11px] font-extrabold flex items-center gap-1"
                              >
                                <Plus className="w-3.5 h-3.5" />
                                <span>Adicionar</span>
                              </button>
                            </div>
                          </div>
                        )}
                      </div>

                      <div className="p-3 rounded-2xl bg-zinc-950/90 border border-zinc-800 space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={
                              'text-[11px] font-extrabold px-2.5 py-0.5 rounded-full border ' +
                              (isFastingActive
                                ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                                : 'bg-orange-500/15 border-orange-500/40 text-orange-300')
                            }
                          >
                            {isFastingActive
                              ? remainingMs === 0
                                ? 'Meta atingida'
                                : 'Em jejum'
                              : 'Janela de alimentação'}
                          </span>
                          <span className="text-[11px] font-bold text-zinc-400 tabular-nums">
                            {doneLast7}/7 dias • {todayDone ? 'Hoje concluído' : 'Em aberto'}
                          </span>
                        </div>

                        {isFastingActive ? (
                          <div className="space-y-2.5">
                            <div className="grid grid-cols-2 gap-2 text-center tabular-nums">
                              <div className="p-2 rounded-xl bg-zinc-900 border border-zinc-800/80">
                                <span className="text-[10px] text-zinc-400 block">Decorrido</span>
                                <strong className="text-xs font-extrabold text-zinc-100">
                                  {String(elH).padStart(2, '0')}h {String(elM).padStart(2, '0')}m
                                </strong>
                              </div>
                              <div className="p-2 rounded-xl bg-zinc-900 border border-zinc-800/80">
                                <span className="text-[10px] text-zinc-400 block">
                                  Previsão ({formatFinishClock(jf.targetEndAt)})
                                </span>
                                <strong className="text-xs font-extrabold text-emerald-300">
                                  {remainingMs === 0
                                    ? 'Concluído'
                                    : `${String(remH).padStart(2, '0')}h ${String(remM).padStart(2, '0')}m`}
                                </strong>
                              </div>
                            </div>

                            <div className="w-full h-2 rounded-full bg-zinc-900 overflow-hidden">
                              <div
                                className="h-full bg-emerald-400 rounded-full transition-all"
                                style={{ width: `${progressPct}%` }}
                              />
                            </div>

                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => handleFinishFast(true)}
                                className="flex-1 py-2 px-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-bold text-xs whitespace-nowrap transition"
                              >
                                Concluir jejum
                              </button>
                              <button
                                type="button"
                                onClick={() => handleFinishFast(false)}
                                className="py-2 px-3 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-300 font-semibold text-xs whitespace-nowrap transition"
                              >
                                Encerrar
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div className="space-y-2.5">
                            <p className="text-[11px] text-zinc-400 leading-relaxed">
                              Protocolo <strong className="text-zinc-200">{fastHours}h</strong> de jejum por{' '}
                              <strong className="text-zinc-200">{eatHours}h</strong> de alimentação. Água e bebidas sem calorias continuam liberadas normalmente.
                            </p>
                            {latestMealEntry && lastMealStartTs && (
                              <div className="p-2 rounded-xl bg-zinc-900 border border-zinc-800/80 flex items-center justify-between gap-2 text-[11px]">
                                <span className="text-zinc-400 truncate">
                                  Última refeição: <strong className="text-zinc-200 tabular-nums">{latestMealEntry.time}</strong>
                                  {lastMealAgoLabel ? ` • há ${lastMealAgoLabel}` : ''}
                                </span>
                              </div>
                            )}
                            <button
                              type="button"
                              onClick={() => handleStartFast()}
                              className="w-full py-2.5 px-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-bold text-xs transition"
                            >
                              Iniciar jejum ({fastHours}h)
                            </button>
                            {latestMealEntry && lastMealStartTs && (
                              <button
                                type="button"
                                onClick={() => handleStartFast(lastMealStartTs)}
                                className="w-full py-2 px-3 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-emerald-500/35 text-emerald-300 font-bold text-xs transition tabular-nums"
                              >
                                Iniciar desde última refeição ({latestMealEntry.time})
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </section>
              );
            })()}

            {/* Balão recolhível de Suplementação (padrão estilo Assinaturas) */}
            <section className="bg-zinc-900/75 border border-zinc-800 rounded-3xl p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0 flex-1">
                  <div className="w-9 h-9 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 flex items-center justify-center shrink-0">
                    <Sparkles className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-semibold text-sm text-zinc-100 truncate">Suplementação</h3>
                    <span className="text-[11px] text-zinc-400 tabular-nums block mt-0.5 truncate">
                      {supplementsList.length === 0
                        ? 'Nenhum suplemento cadastrado'
                        : `${activeSupplements.length} ${activeSupplements.length === 1 ? 'ativo' : 'ativos'} • ${supplementsList.length} ${supplementsList.length === 1 ? 'cadastrado' : 'cadastrados'}`}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowSupplementsCard((prev) => !prev)}
                  className="px-3 py-1.5 rounded-xl bg-zinc-950 border border-zinc-800 text-xs font-bold text-zinc-200 hover:border-zinc-700 whitespace-nowrap shrink-0 transition"
                >
                  {showSupplementsCard ? 'Ocultar' : 'Abrir'}
                </button>
              </div>
              {showSupplementsCard && (
                <div className="pt-2.5 border-t border-zinc-800/80 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] text-zinc-400">
                      {activeSupplements.length > 0
                        ? 'Toque no check para marcar a dose de hoje'
                        : 'Escolha um template pronto ou crie o seu'}
                    </span>

                    <button
                      type="button"
                      onClick={() => setShowNewSupplementForm((prev) => !prev)}
                      className={'px-3 py-1.5 rounded-xl text-xs font-extrabold flex items-center gap-1 transition shrink-0 ' + (
                        showNewSupplementForm
                          ? 'bg-zinc-950/90 hover:bg-zinc-800 border border-zinc-700 text-zinc-300'
                          : 'bg-emerald-400 hover:bg-emerald-300 text-zinc-950'
                      )}
                    >
                      {showNewSupplementForm && <X className="w-3.5 h-3.5" />}
                      <span>{showNewSupplementForm ? 'Fechar' : 'Adicionar'}</span>
                    </button>
                  </div>

                  {showNewSupplementForm && (
                    <form
                      onSubmit={handleAddSupplement}
                      className="bg-zinc-950/90 border border-zinc-800 rounded-2xl p-3 space-y-3"
                    >
                      <div className="flex items-center justify-between gap-1">
                        {SUPPLEMENT_CATEGORIES.map((cat) => {
                          const activeCat = suppCategoryTab === cat;
                          return (
                            <button
                              key={cat}
                              type="button"
                              onClick={() => {
                                setSuppCategoryTab(cat);
                                if (cat === 'Outro') {
                                  setSuppPresetId('custom');
                                  setSuppNameDraft('');
                                  setSuppDoseDraft('');
                                  setSuppTimeDraft('Diário');
                                  setSuppColorDraft('#10B981');
                                } else {
                                  const firstInCat = SUPPLEMENT_PRESETS.find((p) => p.category === cat);
                                  if (firstInCat) handleSelectSuppPreset(firstInCat);
                                }
                              }}
                              className={'px-2 py-1 rounded-xl text-[11px] font-bold border whitespace-nowrap transition shrink-0 ' + (
                                activeCat
                                  ? 'bg-emerald-400 text-zinc-950 border-emerald-300'
                                  : 'bg-zinc-900 text-zinc-400 border-zinc-800 hover:text-zinc-200'
                              )}
                            >
                              {cat}
                            </button>
                          );
                        })}
                      </div>

                      {suppCategoryTab !== 'Outro' ? (
                        <div className="grid grid-cols-2 gap-1.5">
                          {SUPPLEMENT_PRESETS.filter((p) => p.category === suppCategoryTab).map((preset) => {
                            const selected = suppPresetId === preset.id;
                            return (
                              <button
                                key={preset.id}
                                type="button"
                                onClick={() => handleSelectSuppPreset(preset)}
                                className={'flex items-center gap-2 p-2 rounded-xl border text-left transition min-w-0 ' + (
                                  selected
                                    ? 'bg-zinc-900 border-emerald-500/60 text-zinc-100'
                                    : 'bg-zinc-900/50 border-zinc-800/80 text-zinc-300 hover:border-zinc-700'
                                )}
                              >
                                <SupplementBrandBadge
                                  presetId={preset.id}
                                  name={preset.name}
                                  color={preset.color}
                                  size="sm"
                                />
                                <span className="text-[11px] font-semibold whitespace-nowrap truncate">{preset.name}</span>
                              </button>
                            );
                          })}
                        </div>
                      ) : (
                        <div className="flex items-center gap-2">
                          <span className="text-[11px] text-zinc-400">Cor:</span>
                          <div className="flex items-center gap-1.5">
                            {SUPPLEMENT_CUSTOM_COLORS.map((hex) => (
                              <button
                                key={hex}
                                type="button"
                                onClick={() => setSuppColorDraft(hex)}
                                className={'w-5 h-5 rounded-full border-2 transition ' + (
                                  suppColorDraft === hex ? 'border-white scale-110' : 'border-transparent opacity-75'
                                )}
                                style={{ backgroundColor: hex }}
                              />
                            ))}
                          </div>
                        </div>
                      )}

                      <div className="grid grid-cols-12 gap-1.5">
                        {suppCategoryTab === 'Outro' ? (
                          <input
                            type="text"
                            value={suppNameDraft}
                            maxLength={24}
                            onChange={(e) => setSuppNameDraft(e.target.value.slice(0, 24))}
                            placeholder="Nome"
                            className="col-span-5 bg-zinc-900 border border-zinc-800 rounded-xl px-2.5 py-2 text-xs text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-emerald-500/60"
                            required
                          />
                        ) : (
                          <div
                            title="Nome do template"
                            className="col-span-5 bg-zinc-900/70 border border-zinc-800/80 rounded-xl px-2.5 py-2 text-xs font-semibold text-zinc-300 whitespace-nowrap truncate select-none flex items-center"
                          >
                            {suppNameDraft}
                          </div>
                        )}
                        <input
                          type="text"
                          value={suppDoseDraft}
                          maxLength={14}
                          onChange={(e) => setSuppDoseDraft(e.target.value.slice(0, 14))}
                          placeholder="Dose"
                          className="col-span-3 bg-zinc-900 border border-zinc-800 rounded-xl px-2 py-2 text-xs text-center text-zinc-100 placeholder:text-zinc-500 tabular-nums focus:outline-none focus:border-emerald-500/60"
                        />
                        <input
                          type="text"
                          value={suppTimeDraft}
                          maxLength={18}
                          onChange={(e) => setSuppTimeDraft(e.target.value.slice(0, 18))}
                          placeholder="Momento"
                          className="col-span-4 bg-zinc-900 border border-zinc-800 rounded-xl px-2.5 py-2 text-xs text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-emerald-500/60"
                        />
                      </div>

                      <button
                        type="submit"
                        className="w-full py-2 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-zinc-950 text-xs font-extrabold transition"
                      >
                        Salvar suplemento
                      </button>
                    </form>
                  )}

                  {supplementsList.length > 0 && (
                    <div className="divide-y divide-zinc-800/70 bg-zinc-950/85 border border-zinc-800/90 rounded-2xl overflow-hidden">
                      {supplementsList.map((supp) => {
                        const isActive = supp.active !== false;
                        const isTakenToday = todayTakenSuppIds.includes(supp.id);
                        const isEditingThis = editingSuppId === supp.id;
                        return (
                          <div key={supp.id} className="px-3 py-2 space-y-2">
                            <div
                              className={'flex items-center justify-between gap-2.5 py-0.5 transition ' + (
                                isActive ? '' : 'opacity-55'
                              )}
                            >
                              <button
                                type="button"
                                onClick={() => isActive && handleToggleSupplementTakenToday(supp.id)}
                                className="flex items-center gap-2.5 min-w-0 flex-1 text-left"
                              >
                                <SupplementBrandBadge
                                  presetId={supp.presetId}
                                  name={supp.name}
                                  color={supp.color}
                                  size="sm"
                                />
                                <div className="min-w-0 flex-1">
                                  <p className={'text-xs font-bold whitespace-nowrap truncate ' + (
                                    isTakenToday && isActive ? 'text-emerald-300' : 'text-zinc-100'
                                  )}>
                                    {supp.name}
                                  </p>
                                  <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                                    <span className="text-[11px] font-bold tabular-nums text-emerald-300/90">
                                      {supp.dose || '1 dose'}
                                    </span>
                                    <span className="text-[10.5px] text-zinc-500">•</span>
                                    <span className="text-[10.5px] text-zinc-400">
                                      {supp.schedule || 'Diário'}
                                    </span>
                                    {!isActive && (
                                      <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-zinc-800 text-zinc-400">
                                        Pausado
                                      </span>
                                    )}
                                  </div>
                                </div>
                              </button>

                              <div className="flex items-center gap-1 shrink-0">
                                {isActive && (
                                  <button
                                    type="button"
                                    onClick={() => handleToggleSupplementTakenToday(supp.id)}
                                    title={isTakenToday ? 'Desmarcar dose de hoje' : 'Marcar como tomado hoje'}
                                    className={'p-1.5 rounded-lg border transition ' + (
                                      isTakenToday
                                        ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300'
                                        : 'bg-zinc-900/70 hover:bg-zinc-800 border-zinc-800/80 text-zinc-400 hover:text-emerald-300'
                                    )}
                                  >
                                    <CheckCircle2 className="w-3.5 h-3.5" />
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() =>
                                    isEditingThis
                                      ? setEditingSuppId(null)
                                      : handleStartEditSupplement(supp)
                                  }
                                  title="Editar dose e momento"
                                  className={'p-1.5 rounded-lg border transition ' + (
                                    isEditingThis
                                      ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                                      : 'bg-zinc-900/70 hover:bg-zinc-800 border-zinc-800/80 text-zinc-400 hover:text-zinc-100'
                                  )}
                                >
                                  <Pencil className="w-3 h-3" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleToggleSupplementActive(supp.id)}
                                  title={isActive ? 'Pausar suplemento' : 'Reativar suplemento'}
                                  className="p-1.5 rounded-lg bg-zinc-900/70 hover:bg-zinc-800 border border-zinc-800/80 text-zinc-400 hover:text-emerald-300 transition"
                                >
                                  {isActive ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteSupplement(supp.id)}
                                  title="Excluir suplemento"
                                  className="p-1.5 rounded-lg bg-zinc-900/70 hover:bg-zinc-800 border border-zinc-800/80 text-zinc-400 hover:text-rose-400 transition"
                                >
                                  <Trash2 className="w-3 h-3" />
                                </button>
                              </div>
                            </div>

                            {isEditingThis && (
                              <div className="space-y-1.5 pt-1.5 border-t border-zinc-800/70">
                                {supp.presetId === 'custom' && (
                                  <input
                                    type="text"
                                    value={editSuppNameDraft}
                                    maxLength={24}
                                    onChange={(e) => setEditSuppNameDraft(e.target.value.slice(0, 24))}
                                    placeholder="Nome"
                                    className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-2.5 py-1.5 text-xs text-zinc-100 focus:outline-none focus:border-emerald-500/60"
                                  />
                                )}
                                <div className="flex items-center gap-1.5">
                                  <input
                                    type="text"
                                    value={editSuppDoseDraft}
                                    maxLength={14}
                                    onChange={(e) => setEditSuppDoseDraft(e.target.value.slice(0, 14))}
                                    placeholder="Dose"
                                    className="w-24 bg-zinc-900 border border-zinc-800 rounded-xl px-2.5 py-1.5 text-xs text-zinc-100 tabular-nums focus:outline-none focus:border-emerald-500/60"
                                  />
                                  <input
                                    type="text"
                                    value={editSuppTimeDraft}
                                    maxLength={18}
                                    onChange={(e) => setEditSuppTimeDraft(e.target.value.slice(0, 18))}
                                    placeholder="Momento"
                                    className="flex-1 min-w-0 bg-zinc-900 border border-zinc-800 rounded-xl px-2.5 py-1.5 text-xs text-zinc-100 focus:outline-none focus:border-emerald-500/60"
                                  />
                                  <button
                                    type="button"
                                    onClick={() => handleSaveEditSupplement(supp.id)}
                                    className="px-2.5 py-1.5 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-zinc-950 text-[11px] font-extrabold transition shrink-0"
                                  >
                                    Salvar
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setEditingSuppId(null)}
                                    className="p-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-400 hover:text-zinc-200 transition shrink-0"
                                  >
                                    <X className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </section>

            {nutritionSubTab === 'calories' ? (
              <div className="space-y-5">
<>
            <section className="bg-zinc-900/70 border border-zinc-800 rounded-3xl p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <span className="text-[10px] uppercase tracking-wider text-zinc-400 font-semibold block">
                    Objetivo Calórico ({state.profile.weight} kg)
                  </span>
                  <div className="flex items-center gap-1.5 mt-0.5">
                    <span className="text-xs font-bold text-zinc-100">
                      IMC {bmi}: média sugere{' '}
                      <span className="text-orange-300">{bmiGuidance.suggestedLabel}</span>
                    </span>
                  </div>
                </div>


              </div>

              {renderPhaseTargetsAndActivityBlock()}

              <div className="pt-2 border-t border-zinc-800/80 space-y-2">
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <span className="text-xs font-bold text-zinc-200 block">
                      Ajustar meta com cárdio e passos extras
                    </span>
                    <span className="text-[10px] text-zinc-400 block leading-snug">
                      Meta base ({formatKcalLabel(baseCalorieGoalSafe)}) + bônus ativo sem dupla contagem
                    </span>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={Boolean(state.adjustCalorieWithActiveBurn)}
                    onClick={() => {
                      triggerHaptic(20);
                      setState((prev) => ({
                        ...prev,
                        adjustCalorieWithActiveBurn: !prev.adjustCalorieWithActiveBurn
                      }));
                    }}
                    className={'w-10 h-6 rounded-full p-0.5 transition shrink-0 ' + (
                      state.adjustCalorieWithActiveBurn ? 'bg-emerald-500' : 'bg-zinc-800'
                    )}
                  >
                    <span
                      className={'block w-5 h-5 rounded-full bg-zinc-950 transition-transform ' + (
                        state.adjustCalorieWithActiveBurn ? 'translate-x-4' : 'translate-x-0'
                      )}
                    />
                  </button>
                </div>

                {state.adjustCalorieWithActiveBurn && (
                  <div className="bg-zinc-950/90 border border-zinc-800/80 rounded-2xl p-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px] tabular-nums">
                    <span className="text-zinc-400">
                      Base: <strong className="text-zinc-200">{baseCalorieGoalSafe} kcal</strong>
                    </span>
                    <span className="text-emerald-400">
                      Cárdio: <strong>+{todayCardioBurnKcal} kcal</strong>
                    </span>
                    <span className="text-sky-400">
                      Passos extras: <strong>+{todayStepsBonusKcal} kcal</strong>
                    </span>
                  </div>
                )}
              </div>
            </section>

            {(() => {
              const macroTargets = getBmiMacroTargets(state.profile.weight, bmi, calorieGoalSafe);
              const macroTotals = todayCalorieLogs.reduce(
                (acc, item) => {
                  const est =
                    Number.isFinite(Number(item.protein)) &&
                    Number.isFinite(Number(item.carbs)) &&
                    Number.isFinite(Number(item.fat))
                      ? {
                          protein: Number(item.protein) || 0,
                          carbs: Number(item.carbs) || 0,
                          fat: Number(item.fat) || 0
                        }
                      : estimateMacrosForEntry(item);
                  return {
                    protein: acc.protein + est.protein,
                    carbs: acc.carbs + est.carbs,
                    fat: acc.fat + est.fat
                  };
                },
                { protein: 0, carbs: 0, fat: 0 }
              );

              const macroRows = [
                {
                  id: 'protein',
                  label: 'Proteínas',
                  current: Math.round(macroTotals.protein),
                  target: macroTargets.proteinG,
                  barColor: '#38BDF8',
                  iconColor: 'text-sky-400',
                  IconComp: Utensils
                },
                {
                  id: 'carbs',
                  label: 'Carboidratos',
                  current: Math.round(macroTotals.carbs),
                  target: macroTargets.carbsG,
                  barColor: '#FB923C',
                  iconColor: 'text-orange-400',
                  IconComp: Sparkles
                },
                {
                  id: 'fat',
                  label: 'Gorduras',
                  current: Math.round(macroTotals.fat),
                  target: macroTargets.fatG,
                  barColor: '#A855F7',
                  iconColor: 'text-purple-400',
                  IconComp: Droplets
                }
              ];

              return (
                <section className="bg-zinc-900/70 border border-zinc-800 rounded-3xl p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setState((prev) => ({
                          ...prev,
                          calorieRingColorMode:
                            prev.calorieRingColorMode === 'segments' ? 'lastMeal' : 'segments'
                        }))
                      }
                      className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-zinc-950 border border-zinc-800 text-zinc-300"
                    >
                      {state.calorieRingColorMode === 'segments'
                        ? 'Anel: Cores das refeições'
                        : 'Anel: Última refeição'}
                    </button>

                    <button
                      type="button"
                      onClick={() => setShowCustomMealForm(!showCustomMealForm)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-orange-500 hover:bg-orange-400 text-zinc-950 font-extrabold text-[11px] transition active:scale-95"
                      title="Criar nova porção"
                    >
                      <span>Nova porção</span>
                    </button>
                  </div>

                  <div className="flex items-center gap-3.5">
                    <div className="relative w-36 h-36 shrink-0 flex items-center justify-center">
                      <svg className="w-full h-full -rotate-90" viewBox="0 0 208 208">
                        <circle
                          cx="104"
                          cy="104"
                          r={ringRadius}
                          fill="none"
                          stroke="#18181B"
                          strokeWidth="14"
                        />

                        {state.calorieRingColorMode === 'segments' ? (
                          calorieRingSegments.map((seg) => (
                            <circle
                              key={seg.id}
                              cx="104"
                              cy="104"
                              r={ringRadius}
                              fill="none"
                              stroke={seg.color}
                              strokeWidth="14"
                              strokeLinecap="round"
                              strokeDasharray={seg.dashArray}
                              strokeDashoffset={seg.dashOffset}
                            />
                          ))
                        ) : (
                          <circle
                            cx="104"
                            cy="104"
                            r={ringRadius}
                            fill="none"
                            stroke={lastMealColor}
                            strokeWidth="14"
                            strokeLinecap="round"
                            strokeDasharray={(caloriePercent / 100) * ringCircumference + ' ' + ringCircumference}
                          />
                        )}
                      </svg>

                      <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-2">
                        <Flame className="w-4 h-4 text-orange-400 mb-0.5" />
                        <span className="text-xl font-extrabold tabular-nums text-zinc-100 leading-none">
                          {totalCaloriesToday.toLocaleString('pt-BR')}
                        </span>
                        <span className="text-[11px] font-semibold text-zinc-300 mt-0.5 leading-none">
                          kcal
                        </span>
                        <span className="text-[10px] text-zinc-400 mt-1 tabular-nums leading-none">
                          de {formatKcalLabel(calorieGoalSafe)}
                        </span>
                      </div>
                    </div>

                    <div className="flex-1 min-w-0 pl-3 border-l border-zinc-800/80 space-y-2.5">
                      {macroRows.map((mr) => {
                        const pct = mr.target > 0 ? Math.min(100, Math.round((mr.current / mr.target) * 100)) : 0;
                        const IconEl = mr.IconComp;
                        return (
                          <div key={mr.id} className="space-y-1">
                            <div className="flex items-center justify-between gap-1 text-[11px] tabular-nums">
                              <span className="inline-flex items-center gap-1.5 font-semibold text-zinc-200 truncate">
                                <IconEl className={'w-3.5 h-3.5 shrink-0 ' + mr.iconColor} />
                                <span className="truncate">{mr.label}</span>
                              </span>
                              <span className="font-bold text-zinc-100 shrink-0">
                                {mr.current} / {mr.target} g
                              </span>
                            </div>
                            <div className="h-2 rounded-full bg-zinc-950 overflow-hidden">
                              <div
                                className="h-full rounded-full transition-all"
                                style={{ width: pct + '%', backgroundColor: mr.barColor }}
                              />
                            </div>
                            <div className="text-right text-[10px] font-semibold text-zinc-400 tabular-nums leading-none">
                              {pct}%
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </section>
              );
            })()}

            <section className="bg-zinc-900/70 border border-zinc-800 rounded-3xl p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-xs text-zinc-200 flex items-center gap-1.5">
                  <Flame className="w-3.5 h-3.5 text-orange-400" />
                  <span>Registro rápido</span>
                </h3>
                <button
                  type="button"
                  onClick={() => setFoodSearchOpen(true)}
                  title="Buscar alimentos por 100g"
                  className="p-1.5 rounded-full bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 text-zinc-200 hover:text-orange-300 transition"
                >
                  <Search className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    placeholder="Alimento (ex: Arroz, Frango, Banana)"
                    maxLength={35} value={quickFoodName}
                    onChange={(e) => setQuickFoodName(e.target.value)}
                    className="flex-1 bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-zinc-100"
                  />
                  <div className="inline-flex rounded-xl bg-zinc-950 border border-zinc-800 p-0.5 text-[10px] font-bold shrink-0">
                    <button
                      type="button"
                      onClick={() => setQuickFoodMode('grams')}
                      className={'px-2.5 py-1 rounded-lg transition ' + (
                        quickFoodMode === 'grams'
                          ? 'bg-orange-500 text-zinc-950'
                          : 'text-zinc-400 hover:text-zinc-200'
                      )}
                    >
                      gramas
                    </button>
                    <button
                      type="button"
                      onClick={() => setQuickFoodMode('kcal')}
                      className={'px-2.5 py-1 rounded-lg transition ' + (
                        quickFoodMode === 'kcal'
                          ? 'bg-orange-500 text-zinc-950'
                          : 'text-zinc-400 hover:text-zinc-200'
                      )}
                    >
                      kcal
                    </button>
                  </div>
                </div>

                {quickFoodMode === 'grams' ? (
                  <div className="flex items-center gap-2">
                    <div className="flex items-center bg-zinc-950 border border-zinc-800 focus-within:border-orange-500 rounded-xl px-2.5 flex-1 min-w-0">
                      <input
                        type="text"
                        inputMode="numeric"
                        placeholder="Peso"
                        maxLength={4} value={quickFoodGramsDraft}
                        onChange={(e) => setQuickFoodGramsDraft(sanitizeIntMax(e.target.value, 2000, 4))}
                        className="w-full min-w-0 bg-transparent py-2 text-xs font-bold tabular-nums text-zinc-100 focus:outline-none"
                      />
                      <span className="text-[11px] text-zinc-400 ml-1 shrink-0">g</span>
                    </div>
                    <div className="flex items-center bg-zinc-950 border border-zinc-800 focus-within:border-orange-500 rounded-xl px-2.5 flex-1 min-w-0">
                      <input
                        type="text"
                        inputMode="numeric"
                        placeholder="Ex: 130"
                        maxLength={4} value={quickFoodKcal100Draft}
                        onChange={(e) => setQuickFoodKcal100Draft(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            handleQuickFoodSubmit();
                            e.currentTarget.blur();
                          }
                        }}
                        className="w-full min-w-0 bg-transparent py-2 text-xs font-bold tabular-nums text-zinc-100 focus:outline-none"
                      />
                      <span className="text-[10px] text-zinc-400 ml-1 whitespace-nowrap shrink-0">kcal/100g</span>
                    </div>
                    <button
                      type="button"
                      onClick={handleQuickFoodSubmit}
                      className="px-3.5 py-2 rounded-xl bg-orange-500 hover:bg-orange-400 text-zinc-950 font-bold text-xs transition active:scale-95 shrink-0"
                    >
                      Somar
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <div className="flex items-center bg-zinc-950 border border-zinc-800 focus-within:border-orange-500 rounded-xl px-2.5 flex-1">
                      <input
                        type="text"
                        inputMode="numeric"
                        placeholder="Calorias"
                        maxLength={4} value={quickFoodKcalDraft}
                        onChange={(e) => setQuickFoodKcalDraft(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            handleQuickFoodSubmit();
                            e.currentTarget.blur();
                          }
                        }}
                        className="w-full bg-transparent py-2 text-xs font-bold tabular-nums text-zinc-100 focus:outline-none"
                      />
                      <span className="text-[11px] text-zinc-400 ml-1">kcal</span>
                    </div>
                    <button
                      type="button"
                      onClick={handleQuickFoodSubmit}
                      className="px-3.5 py-2 rounded-xl bg-orange-500 hover:bg-orange-400 text-zinc-950 font-bold text-xs transition active:scale-95 shrink-0"
                    >
                      Somar
                    </button>
                  </div>
                )}

                {quickFoodMode === 'grams' && calcKcalFromGrams(quickFoodGramsDraft, quickFoodKcal100Draft) > 0 && (
                  <p className="text-[11px] text-orange-300 font-semibold tabular-nums">
                    Equivalente no gráfico: {calcKcalFromGrams(quickFoodGramsDraft, quickFoodKcal100Draft)} kcal
                  </p>
                )}
              </div>
            </section>

            {showCustomMealForm && (
              <section className="bg-zinc-900 border border-zinc-800 rounded-3xl p-4 space-y-3.5">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-sm text-zinc-100 flex items-center gap-1.5">
                    <Palette className="w-4 h-4 text-orange-400" />
                    <span>Nova porção</span>
                  </h3>
                  <button
                    type="button"
                    onClick={() => setShowCustomMealForm(false)}
                    className="text-xs text-zinc-400"
                  >
                    Fechar
                  </button>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      placeholder="Nome (ex: Pós-treino, Frango)"
                      maxLength={35} value={customMealName}
                      onChange={(e) => setCustomMealName(e.target.value)}
                      className="flex-1 bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-zinc-100"
                    />
                    <div className="inline-flex rounded-xl bg-zinc-950 border border-zinc-800 p-0.5 text-[10px] font-bold shrink-0">
                      <button
                        type="button"
                        onClick={() => setCustomMealInputMode('grams')}
                        className={'px-2.5 py-1.5 rounded-lg transition ' + (
                          customMealInputMode === 'grams'
                            ? 'bg-orange-500 text-zinc-950'
                            : 'text-zinc-400 hover:text-zinc-200'
                        )}
                      >
                        gramas
                      </button>
                      <button
                        type="button"
                        onClick={() => setCustomMealInputMode('kcal')}
                        className={'px-2.5 py-1.5 rounded-lg transition ' + (
                          customMealInputMode === 'kcal'
                            ? 'bg-orange-500 text-zinc-950'
                            : 'text-zinc-400 hover:text-zinc-200'
                        )}
                      >
                        kcal
                      </button>
                    </div>
                  </div>

                  {customMealInputMode === 'grams' ? (
                    <div className="space-y-1.5">
                      <div className="grid grid-cols-2 gap-2">
                        <div className="flex items-center bg-zinc-950 border border-zinc-800 focus-within:border-orange-500 rounded-xl px-3 py-2">
                          <input
                            type="text"
                            inputMode="numeric"
                            maxLength={4} value={customMealGramsDraft}
                            onChange={(e) => setCustomMealGramsDraft(sanitizeIntMax(e.target.value, 2000, 4))}
                            className="w-full bg-transparent text-xs font-bold tabular-nums text-zinc-100 focus:outline-none"
                          />
                          <span className="text-[11px] text-zinc-400 ml-1">g</span>
                        </div>
                        <div className="flex items-center bg-zinc-950 border border-zinc-800 focus-within:border-orange-500 rounded-xl px-3 py-2">
                          <input
                            type="text"
                            inputMode="numeric"
                            maxLength={4} value={customMealKcal100Draft}
                            onChange={(e) => setCustomMealKcal100Draft(e.target.value)}
                            className="w-full bg-transparent text-xs font-bold tabular-nums text-zinc-100 focus:outline-none"
                          />
                          <span className="text-[10px] text-zinc-400 ml-1 whitespace-nowrap">kcal/100g</span>
                        </div>
                      </div>
                      <p className="text-[11px] text-orange-300 font-semibold tabular-nums">
                        Total calculado para o gráfico: {calcKcalFromGrams(customMealGramsDraft, customMealKcal100Draft) || 0} kcal
                      </p>
                    </div>
                  ) : (
                    <div className="flex items-center bg-zinc-950 border border-zinc-800 focus-within:border-orange-500 rounded-xl px-3 py-2">
                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={4} value={customMealKcalDraft}
                        onChange={(e) => setCustomMealKcalDraft(e.target.value)}
                        onBlur={(e) => {
                          const trimmed = e.target.value.trim();
                          if (!trimmed) {
                            setCustomMealKcalDraft('300');
                            return;
                          }
                          const parsed = Math.round(parseFloat(trimmed.replace(',', '.')));
                          setCustomMealKcalDraft(
                            String(clampRange(parsed, MIN_MEAL_KCAL, MAX_MEAL_KCAL, 300))
                          );
                        }}
                        className="w-full bg-transparent text-xs font-bold tabular-nums text-zinc-100 focus:outline-none"
                      />
                      <span className="text-[11px] text-zinc-400 ml-1">kcal</span>
                    </div>
                  )}
                </div>

                <div>
                  <span className="text-[11px] text-zinc-400 block mb-1.5">Ícone:</span>
                  <div className="grid grid-cols-4 md:grid-cols-8 gap-1.5">
                    {MEAL_ICONS.map((ic) => (
                      <button
                        key={ic.id}
                        type="button"
                        onClick={() => {
                          setCustomMealIcon(ic.id);
                          if (!customMealName.trim()) setCustomMealName(ic.label);
                        }}
                        className={'py-2 rounded-xl border flex flex-col items-center gap-1 text-[10px] font-medium ' + (
                          customMealIcon === ic.id
                            ? 'bg-zinc-800 border-orange-400 text-zinc-100'
                            : 'bg-zinc-950 border-zinc-800 text-zinc-400'
                        )}
                      >
                        <MealIcon iconId={ic.id} className="w-4 h-4" color={customMealColor} />
                        <span>{ic.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <span className="text-[11px] text-zinc-400 block mb-1.5">
                    Cor no gráfico ({MEAL_COLOR_PALETTE.find((c) => c.hex === customMealColor)?.name || customMealColor}):
                  </span>
                  <div className="grid grid-cols-6 gap-1.5">
                    {MEAL_COLOR_PALETTE.map((item) => (
                      <button
                        key={item.hex}
                        type="button"
                        title={item.name}
                        onClick={() => setCustomMealColor(item.hex)}
                        className={'h-7 rounded-lg border-2 transition ' + (
                          customMealColor === item.hex
                            ? 'border-white scale-105'
                            : 'border-transparent opacity-85'
                        )}
                        style={{ backgroundColor: item.hex }}
                      />
                    ))}
                  </div>
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const created = createCustomMealPreset(customMealKcalDraft);
                      consumeCalories(created);
                    }}
                    className="flex-1 py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-100 font-bold text-xs"
                  >
                    Salvar e registrar agora
                  </button>
                  <button
                    type="button"
                    onClick={() => createCustomMealPreset(customMealKcalDraft)}
                    className="px-4 py-2.5 rounded-xl bg-orange-500 hover:bg-orange-400 text-zinc-950 font-bold text-xs"
                  >
                    Salvar atalho
                  </button>
                </div>
              </section>
            )}

            {editingMealPresetId && (
              <section className="bg-zinc-900 border border-orange-500/40 rounded-3xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-sm text-zinc-100">Editar refeição</h3>
                  <button
                    type="button"
                    onClick={() => setEditingMealPresetId(null)}
                    className="text-xs text-zinc-400"
                  >
                    Cancelar
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    maxLength={35} value={editMealName}
                    onChange={(e) => setEditMealName(e.target.value)}
                    placeholder="Nome"
                    className="bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-zinc-100"
                  />
                  <div className="flex items-center bg-zinc-950 border border-zinc-800 focus-within:border-orange-500 rounded-xl px-3">
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={4} value={editMealKcalDraft}
                      onChange={(e) => setEditMealKcalDraft(e.target.value)}
                      onBlur={(e) => {
                        const trimmed = e.target.value.trim();
                        if (!trimmed) return;
                        const parsed = Math.round(parseFloat(trimmed.replace(',', '.')));
                        setEditMealKcalDraft(
                          String(clampRange(parsed, MIN_MEAL_KCAL, MAX_MEAL_KCAL, MIN_MEAL_KCAL))
                        );
                      }}
                      className="w-full bg-transparent text-xs font-bold tabular-nums text-zinc-100 focus:outline-none"
                    />
                    <span className="text-[11px] text-zinc-400 ml-1">kcal</span>
                  </div>
                </div>

                <div className="grid grid-cols-4 gap-1">
                  {[-100, -50, 50, 100].map((stepKcal) => (
                    <button
                      key={stepKcal}
                      type="button"
                      onClick={() =>
                        setEditMealKcalDraft((prev) => {
                          const base = Math.round(parseFloat(String(prev).replace(',', '.')));
                          const safeBase = Number.isFinite(base) ? base : 300;
                          return String(
                            clampRange(
                              safeBase + stepKcal,
                              MIN_MEAL_KCAL,
                              MAX_MEAL_KCAL,
                              MIN_MEAL_KCAL
                            )
                          );
                        })
                      }
                      className="py-1.5 rounded-lg bg-zinc-950 border border-zinc-800 text-[11px] font-bold tabular-nums text-zinc-300"
                    >
                      {stepKcal > 0 ? `+${stepKcal}` : stepKcal} kcal
                    </button>
                  ))}
                </div>

                <div>
                  <span className="text-[11px] text-zinc-400 block mb-1">Ícone:</span>
                  <div className="grid grid-cols-4 md:grid-cols-8 gap-1.5">
                    {MEAL_ICONS.map((ic) => (
                      <button
                        key={ic.id}
                        type="button"
                        onClick={() => setEditMealIcon(ic.id)}
                        className={'py-2 rounded-xl border flex flex-col items-center gap-1 text-[10px] font-medium ' + (
                          editMealIcon === ic.id
                            ? 'bg-zinc-800 border-orange-400 text-zinc-100'
                            : 'bg-zinc-950 border-zinc-800 text-zinc-400'
                        )}
                      >
                        <MealIcon iconId={ic.id} className="w-4 h-4" color={editMealColor} />
                        <span>{ic.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <span className="text-[11px] text-zinc-400 block mb-1">Cor:</span>
                  <div className="grid grid-cols-6 gap-1.5">
                    {MEAL_COLOR_PALETTE.map((item) => (
                      <button
                        key={item.hex}
                        type="button"
                        title={item.name}
                        onClick={() => setEditMealColor(item.hex)}
                        className={'h-7 rounded-lg border-2 transition ' + (
                          editMealColor === item.hex
                            ? 'border-white scale-105'
                            : 'border-transparent opacity-85'
                        )}
                        style={{ backgroundColor: item.hex }}
                      />
                    ))}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => deleteMealPreset(editingMealPresetId)}
                    className="px-3 py-2 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs font-semibold"
                  >
                    Excluir
                  </button>
                  <button
                    type="button"
                    onClick={() => saveEditedMealPreset(editingMealPresetId)}
                    className="flex-1 py-2 rounded-xl bg-orange-500 text-zinc-950 font-bold text-xs"
                  >
                    Salvar alterações
                  </button>
                </div>
              </section>
            )}

            <section className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-sm text-zinc-100">Refeições rápidas</h3>
                <button
                  type="button"
                  onClick={() => setOnlyFavoriteMeals(!onlyFavoriteMeals)}
                  className={'text-[11px] font-semibold px-2.5 py-1 rounded-full border flex items-center gap-1 ' + (
                    onlyFavoriteMeals
                      ? 'bg-rose-500/15 text-rose-300 border-rose-500/30'
                      : 'bg-zinc-900 text-zinc-400 border-zinc-800'
                  )}
                >
                  <Heart className={'w-3 h-3 ' + (onlyFavoriteMeals ? 'fill-rose-400 text-rose-400' : '')} />
                  <span>Favoritos</span>
                </button>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2.5">
                {visibleMealPresets.map((preset) => (
                  <div
                    key={preset.id}
                    className="bg-zinc-900/65 border border-zinc-800/80 rounded-2xl p-3.5 flex flex-col justify-between"
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <button
                        type="button"
                        onClick={() => toggleFavoriteMealPreset(preset.id)}
                        className="text-zinc-500 hover:text-rose-400"
                        title="Favoritar"
                      >
                        <Heart
                          className={'w-4 h-4 ' + (
                            preset.favorite ? 'fill-rose-400 text-rose-400' : ''
                          )}
                        />
                      </button>

                      <span className="text-[10px] text-zinc-400 truncate max-w-[78px]">
                        {preset.name}
                      </span>

                      <button
                        type="button"
                        onClick={() => startEditingMealPreset(preset)}
                        className="text-zinc-500 hover:text-orange-400"
                        title="Editar refeição"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        consumeCalories({
                          ...preset,
                          name:
                            Number(preset.grams) > 0 && Number(preset.kcalPer100g) > 0
                              ? `${preset.name} (${preset.grams}g)`
                              : preset.name
                        })
                      }
                      className="flex flex-col items-center py-1 active:scale-95 transition"
                    >
                      <MealIcon
                        iconId={preset.icon}
                        className="w-7 h-7 mb-1.5"
                        color={preset.color}
                      />
                      {Number(preset.grams) > 0 && Number(preset.kcalPer100g) > 0 ? (
                        <>
                          <span className="text-sm font-bold tabular-nums text-zinc-100">
                            {preset.grams} g
                          </span>
                          <span className="text-[11px] font-semibold tabular-nums text-orange-300">
                            {formatKcalLabel(preset.kcal)}
                          </span>
                        </>
                      ) : (
                        <span className="text-sm font-bold tabular-nums text-zinc-100">
                          {formatKcalLabel(preset.kcal)}
                        </span>
                      )}
                    </button>

                    <div className="flex items-center justify-between gap-1 mt-1.5 pt-1.5 border-t border-zinc-800/60">
                      <button
                        type="button"
                        onClick={() => adjustMealPresetDirect(preset.id, -50)}
                        className="flex-1 py-0.5 rounded bg-zinc-950 hover:bg-zinc-800 text-[10px] font-bold tabular-nums text-zinc-400"
                      >
                        {Number(preset.grams) > 0 && Number(preset.kcalPer100g) > 0 ? '-50 g' : '-50 kcal'}
                      </button>
                      <button
                        type="button"
                        onClick={() => adjustMealPresetDirect(preset.id, 50)}
                        className="flex-1 py-0.5 rounded bg-zinc-950 hover:bg-zinc-800 text-[10px] font-bold tabular-nums text-zinc-300"
                      >
                        {Number(preset.grams) > 0 && Number(preset.kcalPer100g) > 0 ? '+50 g' : '+50 kcal'}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <section className="bg-zinc-900/60 border border-zinc-800/80 rounded-3xl p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-sm text-zinc-100">Refeições de hoje</h3>
                <span className="text-[11px] text-zinc-400 tabular-nums">
                  {todayCalorieLogs.length} {todayCalorieLogs.length === 1 ? 'registro' : 'registros'}
                </span>
              </div>

              {isFastingActive &&
                jf.lastMealWhileFasting &&
                !jf.lastMealWhileFasting.dismissed && (
                  <div className="p-3 rounded-2xl bg-amber-500/10 border border-amber-500/35 space-y-2">
                    <div className="text-[11px] text-amber-200 leading-snug">
                      Refeição registrada durante o jejum (
                      <strong className="tabular-nums">{jf.lastMealWhileFasting.time}</strong>). Deseja encerrar o jejum para abrir a janela alimentar?
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          updateFastingState({
                            isFasting: false,
                            startedAt: null,
                            targetEndAt: null,
                            lastMealWhileFasting: null
                          });
                          triggerToast('Jejum encerrado • Janela alimentar aberta');
                        }}
                        className="px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-bold text-[11px] transition"
                      >
                        Encerrar jejum
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          updateFastingState({
                            lastMealWhileFasting: {
                              ...jf.lastMealWhileFasting,
                              dismissed: true
                            }
                          })
                        }
                        className="px-3 py-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-300 font-semibold text-[11px] transition"
                      >
                        Manter jejum
                      </button>
                    </div>
                  </div>
                )}

              {todayCalorieLogs.length > 0 ? (
                <div className="space-y-2 max-h-48 overflow-y-auto">
                  {todayCalorieLogs.map((log) => (
                    <div
                      key={log.id}
                      className="bg-zinc-950/80 border border-zinc-800/70 rounded-2xl px-3.5 py-2.5 flex items-center justify-between gap-2"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className="w-3 h-3 rounded-full shrink-0"
                          style={{ backgroundColor: log.color }}
                        />
                        <MealIcon iconId={log.icon} className="w-4 h-4 shrink-0" color={log.color} />
                        <div className="min-w-0">
                          <span className="text-xs font-semibold text-zinc-100 block truncate">
                            {log.name} • {formatKcalLabel(log.kcal)}
                          </span>
                          <div className="flex items-center gap-1.5 flex-wrap mt-0.5">
                            <span className="text-[10px] text-zinc-500 tabular-nums">{log.time}</span>
                            {log.duringFasting && (
                              <span className="text-[10px] font-semibold px-1.5 py-0.2 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-300 tabular-nums">
                                Em jejum{log.fastElapsedLabel ? ` • ${log.fastElapsedLabel}` : ''}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => removeCalorieLog(log.id)}
                        className="text-zinc-600 hover:text-rose-400 p-1 shrink-0"
                        title="Remover registro"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-zinc-500 py-2">
                  Nenhuma refeição hoje. Registre um alimento acima ou toque em um atalho.
                </p>
              )}
            </section>

          </>
              </div>
            ) : (
              <div className="space-y-5">
<>
            <section className="bg-zinc-900/70 border border-zinc-800 rounded-3xl p-4 space-y-3">
              <div className="flex items-center justify-between gap-1.5">
                <div className="flex items-center gap-1.5 min-w-0 text-xs font-semibold text-zinc-200">
                  <Bell className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                  <span className="tabular-nums truncate">{reminderSummaryText}</span>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setShowReminderConfig(!showReminderConfig)}
                    className={'px-2.5 py-1 rounded-full text-[11px] font-semibold border transition ' + (
                      showReminderConfig
                        ? 'bg-sky-500/15 text-sky-200 border-sky-500/50'
                        : 'bg-zinc-950 text-sky-300 border-sky-500/30 hover:bg-sky-500/10'
                    )}
                  >
                    Notificações
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setState((prev) => ({
                        ...prev,
                        hydrationReminder: {
                          ...prev.hydrationReminder,
                          enabled: !prev.hydrationReminder.enabled
                        }
                      }))
                    }
                    className={'px-2.5 py-1 rounded-full text-[11px] font-bold border transition ' + (
                      state.hydrationReminder.enabled
                        ? 'bg-sky-500/15 text-sky-300 border-sky-500/30'
                        : 'bg-zinc-950 text-zinc-500 border-zinc-800'
                    )}
                  >
                    {state.hydrationReminder.enabled ? 'ON' : 'OFF'}
                  </button>
                </div>
              </div>

              {showReminderConfig && (
                <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-3 space-y-3 pt-2">
                  <div className="grid grid-cols-2 gap-1.5 bg-zinc-900 p-1 rounded-xl">
                    <button
                      type="button"
                      onClick={() =>
                        setState((prev) => ({
                          ...prev,
                          hydrationReminder: { ...prev.hydrationReminder, mode: 'interval' }
                        }))
                      }
                      className={'py-1.5 rounded-lg text-[11px] font-bold ' + (
                        state.hydrationReminder.mode !== 'customTimes'
                          ? 'bg-sky-500 text-zinc-950'
                          : 'text-zinc-400'
                      )}
                    >
                      Intervalo
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setState((prev) => ({
                          ...prev,
                          hydrationReminder: { ...prev.hydrationReminder, mode: 'customTimes' }
                        }))
                      }
                      className={'py-1.5 rounded-lg text-[11px] font-bold ' + (
                        state.hydrationReminder.mode === 'customTimes'
                          ? 'bg-sky-500 text-zinc-950'
                          : 'text-zinc-400'
                      )}
                    >
                      Horários fixos
                    </button>
                  </div>

                  {state.hydrationReminder.mode !== 'customTimes' ? (
                    <>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <span className="text-[10px] text-zinc-400 block mb-1">Início</span>
                          <div className="relative w-full">
                            <div className="w-full bg-zinc-900 border border-zinc-800 rounded-xl pl-2.5 pr-3 py-1.5 text-xs font-bold tabular-nums text-zinc-100 flex items-center justify-between pointer-events-none">
                              <span>{state.hydrationReminder.startTime || '07:00'}</span>
                              <ChevronDown className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                            </div>
                            <input
                              type="time"
                              value={state.hydrationReminder.startTime}
                              onChange={(e) =>
                                setState((prev) => ({
                                  ...prev,
                                  hydrationReminder: {
                                    ...prev.hydrationReminder,
                                    startTime: e.target.value
                                  }
                                }))
                              }
                              style={{ colorScheme: 'dark' }}
                              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                            />
                          </div>
                        </div>
                        <div>
                          <span className="text-[10px] text-zinc-400 block mb-1">Fim</span>
                          <div className="relative w-full">
                            <div className="w-full bg-zinc-900 border border-zinc-800 rounded-xl pl-2.5 pr-3 py-1.5 text-xs font-bold tabular-nums text-zinc-100 flex items-center justify-between pointer-events-none">
                              <span>{state.hydrationReminder.endTime || '21:50'}</span>
                              <ChevronDown className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                            </div>
                            <input
                              type="time"
                              value={state.hydrationReminder.endTime}
                              onChange={(e) =>
                                setState((prev) => ({
                                  ...prev,
                                  hydrationReminder: {
                                    ...prev.hydrationReminder,
                                    endTime: e.target.value
                                  }
                                }))
                              }
                              style={{ colorScheme: 'dark' }}
                              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                            />
                          </div>
                        </div>
                      </div>

                      <div>
                        <span className="text-[10px] text-zinc-400 block mb-1">
                          Tempo entre lembretes
                        </span>
                        <div className="grid grid-cols-5 gap-1 mb-2">
                          {REMINDER_FIXED_INTERVALS.map((mins) => (
                            <button
                              key={mins}
                              type="button"
                              onClick={() =>
                                setState((prev) => ({
                                  ...prev,
                                  hydrationReminder: {
                                    ...prev.hydrationReminder,
                                    intervalMinutes: mins
                                  }
                                }))
                              }
                              className={'py-1.5 rounded-lg text-[11px] font-bold border tabular-nums ' + (
                                state.hydrationReminder.intervalMinutes === mins
                                  ? 'bg-sky-500 text-zinc-950 border-sky-400'
                                  : 'bg-zinc-900 text-zinc-400 border-zinc-800'
                              )}
                            >
                              {formatIntervalLabel(mins)}
                            </button>
                          ))}
                        </div>

                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            inputMode="numeric"
                            maxLength={3}
                          value={customIntervalDraft}
                            onChange={(e) => setCustomIntervalDraft(e.target.value)}
                            onBlur={(e) => saveCustomIntervalDraft(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                saveCustomIntervalDraft(e.currentTarget.value);
                                e.currentTarget.blur();
                              }
                            }}
                            placeholder="Min"
                            className="w-24 bg-zinc-900 border border-zinc-800 focus:border-sky-500 rounded-xl px-2.5 py-1.5 text-xs font-bold tabular-nums text-zinc-100 focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => saveCustomIntervalDraft(customIntervalDraft)}
                            className="px-3 py-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-sky-300 font-bold text-xs"
                          >
                            Salvar min
                          </button>
                        </div>
                      </div>
                    </>
                  ) : (
                    <div className="space-y-2.5">
                      <div className="flex items-center gap-2">
                        <div className="relative w-24 shrink-0">
                          <div className="w-full bg-zinc-900 border border-zinc-800 rounded-xl pl-2.5 pr-3 py-1.5 text-xs font-bold tabular-nums text-zinc-100 flex items-center justify-between pointer-events-none">
                            <span>{newReminderTime || '--:--'}</span>
                            <ChevronDown className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                          </div>
                          <input
                            type="time"
                            value={newReminderTime}
                            onChange={(e) => setNewReminderTime(e.target.value)}
                            style={{ colorScheme: 'dark' }}
                            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                          />
                        </div>
                        <button
                          type="button"
                          onClick={addCustomReminderTime}
                          className="px-3 py-1.5 rounded-xl bg-sky-500 text-zinc-950 font-bold text-xs"
                        >
                          + Horário
                        </button>
                      </div>

                      <div className="flex flex-wrap gap-1.5">
                        {(state.hydrationReminder.customTimes || []).map((tStr) => (
                          <span
                            key={tStr}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-zinc-900 border border-zinc-800 text-xs font-bold tabular-nums text-zinc-200"
                          >
                            <span>{tStr}</span>
                            <button
                              type="button"
                              onClick={() => removeCustomReminderTime(tStr)}
                              className="text-zinc-500 hover:text-rose-400"
                            >
                              ×
                            </button>
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </section>

            {(() => {
              const drinkTotals = todayLogs.reduce(
                (acc, item) => {
                  const m = estimateDrinkMetrics(item);
                  const lowerName = String(item.name || '').toLowerCase();
                  const isPureWater =
                    item.icon === 'water' ||
                    item.icon === 'bottle' ||
                    ((lowerName.includes('água') || lowerName.includes('agua')) &&
                      !lowerName.includes('coco') &&
                      !lowerName.includes('tônica') &&
                      !lowerName.includes('tonica'));
                  return {
                    pureWaterMl: acc.pureWaterMl + (isPureWater ? (Number(item.amountMl) || 0) : 0),
                    sugarG: acc.sugarG + m.sugarG,
                    caffeineMg: acc.caffeineMg + m.caffeineMg
                  };
                },
                { pureWaterMl: 0, sugarG: 0, caffeineMg: 0 }
              );

              const pureWaterCurrentLabel =
                drinkTotals.pureWaterMl === 0
                  ? `0 / ${formatVolumeLabel(state.waterGoal)}`
                  : `${formatVolumeLabel(drinkTotals.pureWaterMl)} / ${formatVolumeLabel(state.waterGoal)}`;
              const sugarTargetG = Number(state.drinkTargets?.sugarG) > 0
                ? Number(state.drinkTargets.sugarG)
                : Math.max(25, Math.round((calorieGoalSafe * 0.05) / 4));
              const caffeineTargetMg = Number(state.drinkTargets?.caffeineMg) > 0
                ? Number(state.drinkTargets.caffeineMg)
                : Math.min(400, Math.max(200, Math.round((parseFloat(state.profile.weight) || 69) * 5.5)));

              const drinkMetricRows = [
                {
                  id: 'pure_water',
                  label: 'Água pura',
                  currentLabel: pureWaterCurrentLabel,
                  pct: Math.min(100, Math.round((drinkTotals.pureWaterMl / Math.max(1, state.waterGoal)) * 100)),
                  barColor: '#38BDF8',
                  iconColor: 'text-sky-400',
                  IconComp: Droplets
                },
                {
                  id: 'sugar',
                  label: 'Açúcares',
                  currentLabel: `${Math.round(drinkTotals.sugarG)} / ${sugarTargetG} g`,
                  pct: Math.min(100, Math.round((drinkTotals.sugarG / Math.max(1, sugarTargetG)) * 100)),
                  barColor: '#F43F5E',
                  iconColor: 'text-rose-400',
                  IconComp: Cookie
                },
                {
                  id: 'caffeine',
                  label: 'Cafeína',
                  currentLabel: `${Math.round(drinkTotals.caffeineMg)} / ${caffeineTargetMg} mg`,
                  pct: Math.min(100, Math.round((drinkTotals.caffeineMg / Math.max(1, caffeineTargetMg)) * 100)),
                  barColor: '#F59E0B',
                  iconColor: 'text-amber-400',
                  IconComp: Coffee
                }
              ];

              return (
                <section className="bg-zinc-900/70 border border-zinc-800 rounded-3xl p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setState((prev) => ({
                          ...prev,
                          ringColorMode:
                            prev.ringColorMode === 'segments' ? 'lastDrink' : 'segments'
                        }))
                      }
                      className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-zinc-950 border border-zinc-800 text-zinc-300"
                    >
                      {state.ringColorMode === 'segments'
                        ? 'Anel: Cores das bebidas'
                        : 'Anel: Última bebida'}
                    </button>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          setState((prev) => ({
                            ...prev,
                            waterGoal: clampWaterGoal(prev.waterGoal - 250)
                          }))
                        }
                        className="w-7 h-7 rounded-lg bg-zinc-950 border border-zinc-800 flex items-center justify-center text-zinc-300"
                        title="Reduzir meta de água"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setState((prev) => ({
                            ...prev,
                            waterGoal: clampWaterGoal(prev.waterGoal + 250)
                          }))
                        }
                        className="w-7 h-7 rounded-lg bg-zinc-950 border border-zinc-800 flex items-center justify-center text-zinc-300"
                        title="Aumentar meta de água"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowCustomDrinkForm(!showCustomDrinkForm)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-sky-500 hover:bg-sky-400 text-zinc-950 font-extrabold text-[11px] transition active:scale-95"
                        title="Criar bebida personalizada"
                      >
                        <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                        <span>Bebida</span>
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center gap-3.5">
                    <div className="relative w-36 h-36 shrink-0 flex items-center justify-center">
                      <svg className="w-full h-full -rotate-90" viewBox="0 0 208 208">
                        <circle
                          cx="104"
                          cy="104"
                          r={ringRadius}
                          fill="none"
                          stroke="#18181B"
                          strokeWidth="14"
                        />

                        {state.ringColorMode === 'segments' ? (
                          ringSegments.map((seg) => (
                            <circle
                              key={seg.id}
                              cx="104"
                              cy="104"
                              r={ringRadius}
                              fill="none"
                              stroke={seg.color}
                              strokeWidth="14"
                              strokeLinecap="round"
                              strokeDasharray={seg.dashArray}
                              strokeDashoffset={seg.dashOffset}
                            />
                          ))
                        ) : (
                          <circle
                            cx="104"
                            cy="104"
                            r={ringRadius}
                            fill="none"
                            stroke={lastDrinkColor}
                            strokeWidth="14"
                            strokeLinecap="round"
                            strokeDasharray={(waterPercent / 100) * ringCircumference + ' ' + ringCircumference}
                          />
                        )}
                      </svg>

                      <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-2">
                        <Droplets className="w-4 h-4 text-sky-400 mb-0.5" />
                        <span className="text-xl font-extrabold tabular-nums text-zinc-100 leading-none">
                          {totalWaterMl}
                        </span>
                        <span className="text-[11px] font-semibold text-sky-300 mt-0.5 leading-none">
                          ml
                        </span>
                        <span className="text-[10px] text-zinc-400 mt-1 tabular-nums leading-none">
                          de {formatVolumeLabel(state.waterGoal)}
                        </span>
                      </div>
                    </div>

                    <div className="flex-1 min-w-0 pl-3 border-l border-zinc-800/80 space-y-2.5">
                      {drinkMetricRows.map((dm) => {
                        const IconEl = dm.IconComp;
                        return (
                          <div key={dm.id} className="space-y-1">
                            <div className="flex items-center justify-between gap-1 text-[11px] tabular-nums">
                              <span className="inline-flex items-center gap-1.5 font-semibold text-zinc-200 truncate">
                                <IconEl className={'w-3.5 h-3.5 shrink-0 ' + dm.iconColor} />
                                <span className="truncate">{dm.label}</span>
                              </span>
                              <span className="font-bold text-zinc-100 shrink-0">
                                {dm.currentLabel}
                              </span>
                            </div>
                            <div className="h-2 rounded-full bg-zinc-950 overflow-hidden">
                              <div
                                className="h-full rounded-full transition-all"
                                style={{ width: dm.pct + '%', backgroundColor: dm.barColor }}
                              />
                            </div>
                            <div className="text-right text-[10px] font-semibold text-zinc-400 tabular-nums leading-none">
                              {dm.pct}%
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </section>
              );
            })()}

            <WaterGoalEditor state={state} setState={setState} triggerToast={triggerToast} calorieGoalSafe={calorieGoalSafe} />

            {showCustomDrinkForm && (
              <section className="bg-zinc-900 border border-zinc-800 rounded-3xl p-4 space-y-3.5">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-sm text-zinc-100 flex items-center gap-1.5">
                    <Palette className="w-4 h-4 text-sky-400" />
                    <span>Nova Bebida</span>
                  </h3>
                  <button
                    type="button"
                    onClick={() => setShowCustomDrinkForm(false)}
                    className="text-xs text-zinc-400"
                  >
                    Fechar
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    placeholder="Nome (ex: Café, Refri)"
                    maxLength={35} value={customDrinkName}
                    onChange={(e) => setCustomDrinkName(e.target.value)}
                    className="bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-zinc-100"
                  />
                  <div className="flex items-center bg-zinc-950 border border-zinc-800 focus-within:border-sky-500 rounded-xl px-3">
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={4} value={customDrinkMlDraft}
                      onChange={(e) => setCustomDrinkMlDraft(e.target.value)}
                      onBlur={(e) => {
                        const trimmed = e.target.value.trim();
                        if (!trimmed) {
                          setCustomDrinkMlDraft('200');
                          return;
                        }
                        const parsed = Math.round(parseFloat(trimmed.replace(',', '.')));
                        setCustomDrinkMlDraft(
                          String(clampRange(parsed, MIN_DRINK_ML, MAX_DRINK_ML, 200))
                        );
                      }}
                      className="w-full bg-transparent text-xs font-bold tabular-nums text-zinc-100 focus:outline-none"
                    />
                    <span className="text-[11px] text-zinc-400 ml-1">ml</span>
                  </div>
                </div>

                <div>
                  <span className="text-[11px] text-zinc-400 block mb-1.5">Ícone:</span>
                  <div className="grid grid-cols-4 md:grid-cols-8 gap-1.5">
                    {DRINK_ICONS.map((ic) => (
                      <button
                        key={ic.id}
                        type="button"
                        onClick={() => {
                          setCustomDrinkIcon(ic.id);
                          if (!customDrinkName.trim()) setCustomDrinkName(ic.label);
                        }}
                        className={'py-2 rounded-xl border flex flex-col items-center gap-1 text-[10px] font-medium ' + (
                          customDrinkIcon === ic.id
                            ? 'bg-zinc-800 border-sky-400 text-zinc-100'
                            : 'bg-zinc-950 border-zinc-800 text-zinc-400'
                        )}
                      >
                        <DrinkIcon iconId={ic.id} className="w-4 h-4" color={customDrinkColor} />
                        <span>{ic.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <span className="text-[11px] text-zinc-400 block mb-1.5">
                    Cor da bebida ({DRINK_COLOR_PALETTE.find((c) => c.hex === customDrinkColor)?.name || customDrinkColor}):
                  </span>
                  <div className="grid grid-cols-8 gap-1.5">
                    {DRINK_COLOR_PALETTE.map((item) => (
                      <button
                        key={item.hex}
                        type="button"
                        title={item.name}
                        onClick={() => setCustomDrinkColor(item.hex)}
                        className={'h-7 rounded-lg border-2 transition ' + (
                          customDrinkColor === item.hex
                            ? 'border-white scale-105'
                            : 'border-transparent opacity-85'
                        )}
                        style={{ backgroundColor: item.hex }}
                      />
                    ))}
                  </div>
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const created = createCustomDrinkPreset(customDrinkMlDraft);
                      consumeDrink(created);
                    }}
                    className="flex-1 py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-100 font-bold text-xs"
                  >
                    Salvar e beber agora
                  </button>
                  <button
                    type="button"
                    onClick={() => createCustomDrinkPreset(customDrinkMlDraft)}
                    className="px-4 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-zinc-950 font-bold text-xs"
                  >
                    Salvar atalho
                  </button>
                </div>
              </section>
            )}

            {editingPresetId && (
              <section className="bg-zinc-900 border border-sky-500/40 rounded-3xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-sm text-zinc-100">Editar bebida</h3>
                  <button
                    type="button"
                    onClick={() => setEditingPresetId(null)}
                    className="text-xs text-zinc-400"
                  >
                    Cancelar
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    maxLength={35} value={editPresetName}
                    onChange={(e) => setEditPresetName(e.target.value)}
                    placeholder="Nome"
                    className="bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-zinc-100"
                  />
                  <div className="flex items-center bg-zinc-950 border border-zinc-800 focus-within:border-sky-500 rounded-xl px-3">
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={4} value={editPresetMlDraft}
                      onChange={(e) => setEditPresetMlDraft(e.target.value)}
                      onBlur={(e) => {
                        const trimmed = e.target.value.trim();
                        if (!trimmed) return;
                        const parsed = Math.round(parseFloat(trimmed.replace(',', '.')));
                        setEditPresetMlDraft(
                          String(clampRange(parsed, MIN_DRINK_ML, MAX_DRINK_ML, MIN_DRINK_ML))
                        );
                      }}
                      className="w-full bg-transparent text-xs font-bold tabular-nums text-zinc-100 focus:outline-none"
                    />
                    <span className="text-[11px] text-zinc-400 ml-1">ml</span>
                  </div>
                </div>

                <div className="grid grid-cols-4 gap-1">
                  {[-100, -50, 50, 100].map((stepMl) => (
                    <button
                      key={stepMl}
                      type="button"
                      onClick={() =>
                        setEditPresetMlDraft((prev) => {
                          const base = Math.round(parseFloat(String(prev).replace(',', '.')));
                          const safeBase = Number.isFinite(base) ? base : 200;
                          return String(
                            clampRange(safeBase + stepMl, MIN_DRINK_ML, MAX_DRINK_ML, MIN_DRINK_ML)
                          );
                        })
                      }
                      className="py-1.5 rounded-lg bg-zinc-950 border border-zinc-800 text-[11px] font-bold tabular-nums text-zinc-300"
                    >
                      {stepMl > 0 ? `+${stepMl}` : stepMl} ml
                    </button>
                  ))}
                </div>

                <div>
                  <span className="text-[11px] text-zinc-400 block mb-1">Ícone:</span>
                  <div className="grid grid-cols-4 md:grid-cols-8 gap-1.5">
                    {DRINK_ICONS.map((ic) => (
                      <button
                        key={ic.id}
                        type="button"
                        onClick={() => setEditPresetIcon(ic.id)}
                        className={'py-2 rounded-xl border flex flex-col items-center gap-1 text-[10px] font-medium ' + (
                          editPresetIcon === ic.id
                            ? 'bg-zinc-800 border-sky-400 text-zinc-100'
                            : 'bg-zinc-950 border-zinc-800 text-zinc-400'
                        )}
                      >
                        <DrinkIcon iconId={ic.id} className="w-4 h-4" color={editPresetColor} />
                        <span>{ic.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <span className="text-[11px] text-zinc-400 block mb-1">Cor:</span>
                  <div className="grid grid-cols-8 gap-1.5">
                    {DRINK_COLOR_PALETTE.map((item) => (
                      <button
                        key={item.hex}
                        type="button"
                        title={item.name}
                        onClick={() => setEditPresetColor(item.hex)}
                        className={'h-7 rounded-lg border-2 transition ' + (
                          editPresetColor === item.hex
                            ? 'border-white scale-105'
                            : 'border-transparent opacity-85'
                        )}
                        style={{ backgroundColor: item.hex }}
                      />
                    ))}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => deletePreset(editingPresetId)}
                    className="px-3 py-2 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs font-semibold"
                  >
                    Excluir
                  </button>
                  <button
                    type="button"
                    onClick={() => saveEditedPreset(editingPresetId)}
                    className="flex-1 py-2 rounded-xl bg-sky-500 text-zinc-950 font-bold text-xs"
                  >
                    Salvar alterações
                  </button>
                </div>
              </section>
            )}

            <section className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-sm text-zinc-100">Adicionar bebida</h3>
                <button
                  type="button"
                  onClick={() => setOnlyFavorites(!onlyFavorites)}
                  className={'text-[11px] font-semibold px-2.5 py-1 rounded-full border flex items-center gap-1 ' + (
                    onlyFavorites
                      ? 'bg-rose-500/15 text-rose-300 border-rose-500/30'
                      : 'bg-zinc-900 text-zinc-400 border-zinc-800'
                  )}
                >
                  <Heart className={'w-3 h-3 ' + (onlyFavorites ? 'fill-rose-400 text-rose-400' : '')} />
                  <span>Favoritos</span>
                </button>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2.5">
                {visiblePresets.map((preset) => (
                  <div
                    key={preset.id}
                    className="bg-zinc-900/65 border border-zinc-800/80 rounded-2xl p-3.5 flex flex-col justify-between"
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <button
                        type="button"
                        onClick={() => toggleFavoritePreset(preset.id)}
                        className="text-zinc-500 hover:text-rose-400"
                        title="Favoritar"
                      >
                        <Heart
                          className={'w-4 h-4 ' + (
                            preset.favorite ? 'fill-rose-400 text-rose-400' : ''
                          )}
                        />
                      </button>

                      <span className="text-[10px] text-zinc-400 truncate max-w-[76px]">
                        {preset.name}
                      </span>

                      <button
                        type="button"
                        onClick={() => startEditingPreset(preset)}
                        className="text-zinc-500 hover:text-sky-400"
                        title="Editar bebida"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => consumeDrink(preset)}
                      className="flex flex-col items-center py-1 active:scale-95 transition"
                    >
                      <DrinkIcon
                        iconId={preset.icon}
                        className="w-7 h-7 mb-1.5"
                        color={preset.color}
                      />
                      <span className="text-sm font-bold tabular-nums text-zinc-100">
                        {formatVolumeLabel(preset.amountMl)}
                      </span>
                    </button>

                    <div className="flex items-center justify-between gap-1 mt-1.5 pt-1.5 border-t border-zinc-800/60">
                      <button
                        type="button"
                        onClick={() => adjustPresetAmountDirect(preset.id, -50)}
                        className="flex-1 py-0.5 rounded bg-zinc-950 hover:bg-zinc-800 text-[10px] font-bold tabular-nums text-zinc-400"
                      >
                        -50ml
                      </button>
                      <button
                        type="button"
                        onClick={() => adjustPresetAmountDirect(preset.id, 50)}
                        className="flex-1 py-0.5 rounded bg-zinc-950 hover:bg-zinc-800 text-[10px] font-bold tabular-nums text-zinc-300"
                      >
                        +50ml
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <section className="bg-zinc-900/60 border border-zinc-800/80 rounded-3xl p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-sm text-zinc-100">Ingestões de hoje</h3>
                <span className="text-[11px] text-zinc-400 tabular-nums">
                  {todayLogs.length} {todayLogs.length === 1 ? 'registro' : 'registros'}
                </span>
              </div>

              {todayLogs.length > 0 ? (
                <div className="space-y-2 max-h-48 overflow-y-auto">
                  {todayLogs.map((log) => {
                    const m = estimateDrinkMetrics(log);
                    const tint = /^#[0-9a-fA-F]{6}$/.test(String(log.color || '')) ? log.color : '#38BDF8';
                    return (
                      <div
                        key={log.id}
                        className="bg-zinc-950/80 border border-zinc-800/70 rounded-2xl pl-2.5 pr-1 py-2 flex items-center gap-3"
                      >
                        <div
                          className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                          style={{ backgroundColor: tint + '22', border: '1px solid ' + tint + '44' }}
                        >
                          <DrinkIcon iconId={log.icon} className="w-5 h-5" color={tint} />
                        </div>

                        <div className="flex-1 min-w-0">
                          <span className="text-sm font-semibold text-zinc-100 truncate block leading-5">{log.name}</span>
                          <div className="flex items-center gap-1.5 flex-wrap leading-5">
                            <span className="text-xs font-extrabold text-sky-300 tabular-nums">{formatVolumeLabel(log.amountMl)}</span>
                            <span className="text-[10px] text-zinc-600">•</span>
                            <span className="text-[11px] text-zinc-500 tabular-nums">{log.time}</span>
                            {m.sugarG > 0 && (
                              <span className="text-[9px] font-bold leading-4 px-1.5 rounded-full bg-rose-500/15 text-rose-300 tabular-nums">
                                {Math.round(m.sugarG * 10) / 10} g açúcar
                              </span>
                            )}
                            {m.caffeineMg > 0 && (
                              <span className="text-[9px] font-bold leading-4 px-1.5 rounded-full bg-amber-500/15 text-amber-300 tabular-nums">
                                {Math.round(m.caffeineMg)} mg cafeína
                              </span>
                            )}
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => removeWaterLog(log.id)}
                          className="w-10 h-10 flex items-center justify-center rounded-xl text-zinc-600 hover:text-rose-400 active:bg-zinc-900 shrink-0"
                          title="Remover registro"
                          aria-label={'Remover ' + log.name}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="text-xs text-zinc-500 py-2">
                  Nenhuma ingestão hoje. Toque em uma bebida acima para registrar.
                </p>
              )}
            </section>
          </>
              </div>
            )}
          </div>
  );
}

// "Editar médias" da aba Água: meta de água, limite de açúcares e limite de cafeína.
// Açúcar e cafeína ficam em automático (calculados por calorias/peso) até o usuário definir um valor.
function WaterGoalEditor({ state, setState, triggerToast, calorieGoalSafe }) {
  const weight = parseFloat(state.profile?.weight) || 70;
  const recommendedWater = clampWaterGoal(Math.round(weight * 35));
  const autoSugar = Math.max(25, Math.round(((Number(calorieGoalSafe) || 2000) * 0.05) / 4));
  const autoCaffeine = Math.min(400, Math.max(200, Math.round((parseFloat(state.profile?.weight) || 69) * 5.5)));
  const curSugar = Number(state.drinkTargets?.sugarG) > 0 ? Number(state.drinkTargets.sugarG) : null;
  const curCaffeine = Number(state.drinkTargets?.caffeineMg) > 0 ? Number(state.drinkTargets.caffeineMg) : null;

  const [open, setOpen] = useState(false);
  useCollapseOnBackground(() => setOpen(false));
  const [waterDraft, setWaterDraft] = useState('');
  const [sugarDraft, setSugarDraft] = useState('');
  const [caffeineDraft, setCaffeineDraft] = useState('');

  const openEditor = () => {
    setWaterDraft(String(state.waterGoal));
    setSugarDraft(curSugar ? String(curSugar) : '');
    setCaffeineDraft(curCaffeine ? String(curCaffeine) : '');
    setOpen(true);
  };

  const parseOrNull = (raw, min, max) => {
    const n = Math.round(parseFloat(String(raw ?? '').trim().replace(',', '.')));
    if (!Number.isFinite(n) || n <= 0) return null; // vazio = automático
    return Math.min(max, Math.max(min, n));
  };

  const saveAll = () => {
    const water = String(waterDraft).trim() ? clampWaterGoal(waterDraft) : state.waterGoal;
    const sugar = parseOrNull(sugarDraft, 5, 300);
    const caffeine = parseOrNull(caffeineDraft, 50, 1000);
    setState((prev) => ({
      ...prev,
      waterGoal: water,
      drinkTargets: { sugarG: sugar, caffeineMg: caffeine }
    }));
    setOpen(false);
    if (typeof triggerToast === 'function') triggerToast('Médias de bebidas salvas');
  };

  const inputCls =
    'w-full bg-zinc-900 border border-zinc-800 rounded-xl px-2 py-1.5 text-xs font-bold tabular-nums text-zinc-100 focus:outline-none ';

  return (
    <section className="bg-zinc-900/70 border border-zinc-800 rounded-3xl p-4 space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <h4 className="text-xs font-extrabold text-zinc-100">Médias diárias</h4>
          <p className="text-[11px] text-zinc-400 tabular-nums truncate">
            Água {formatVolumeLabel(state.waterGoal)} • Açúcar {curSugar || autoSugar} g • Cafeína {curCaffeine || autoCaffeine} mg
          </p>
        </div>
        <button
          type="button"
          onClick={() => (open ? setOpen(false) : openEditor())}
          className={'text-[11px] font-bold px-2.5 py-1 rounded-full border flex items-center gap-1 shrink-0 ' + (
            open ? 'bg-zinc-950 text-zinc-300 border-zinc-700' : 'bg-zinc-900 text-sky-300 border-zinc-800'
          )}
        >
          <Pencil className="w-3 h-3" />
          <span>{open ? 'Fechar' : 'Editar médias'}</span>
        </button>
      </div>

      {open && (
        <div className="bg-zinc-950 border border-sky-500/40 rounded-2xl p-3 space-y-2.5">
          <div className="grid grid-cols-3 gap-1.5">
            <div>
              <span className="text-[10px] font-bold text-sky-300 block mb-1">Água (ml)</span>
              <input
                type="text"
                inputMode="decimal"
                maxLength={5}
                value={waterDraft}
                onChange={(e) => setWaterDraft(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') saveAll(); }}
                className={inputCls + 'focus:border-sky-400'}
              />
            </div>
            <div>
              <span className="text-[10px] font-bold text-rose-300 block mb-1">Açúcar (g)</span>
              <input
                type="text"
                inputMode="numeric"
                maxLength={3}
                value={sugarDraft}
                placeholder={'Auto ' + autoSugar}
                onChange={(e) => setSugarDraft(e.target.value.replace(/\D/g, ''))}
                onKeyDown={(e) => { if (e.key === 'Enter') saveAll(); }}
                className={inputCls + 'focus:border-rose-400 placeholder:text-zinc-600 placeholder:font-semibold'}
              />
            </div>
            <div>
              <span className="text-[10px] font-bold text-amber-300 block mb-1">Cafeína (mg)</span>
              <input
                type="text"
                inputMode="numeric"
                maxLength={4}
                value={caffeineDraft}
                placeholder={'Auto ' + autoCaffeine}
                onChange={(e) => setCaffeineDraft(e.target.value.replace(/\D/g, ''))}
                onKeyDown={(e) => { if (e.key === 'Enter') saveAll(); }}
                className={inputCls + 'focus:border-amber-400 placeholder:text-zinc-600 placeholder:font-semibold'}
              />
            </div>
          </div>
          <p className="text-[10px] text-zinc-500 leading-snug">
            Água: ml (2500) ou litros (2,5). Deixe açúcar e cafeína vazios para usar o cálculo automático.
          </p>
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => {
                setWaterDraft(String(recommendedWater));
                setSugarDraft('');
                setCaffeineDraft('');
              }}
              className="text-[11px] text-sky-300 hover:text-sky-200 px-1 py-1"
            >
              Usar recomendados ({recommendedWater.toLocaleString('pt-BR')} ml)
            </button>
            <button
              type="button"
              onClick={saveAll}
              className="px-3.5 py-1.5 rounded-xl bg-emerald-500 text-zinc-950 font-bold text-xs"
            >
              Salvar médias
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
