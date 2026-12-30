import { PickerInput } from '../components/Themed.jsx';
import { SCREEN_CARDS } from '../utils/homeCards.js';
import HomeCardsEditor from '../components/HomeCardsEditor.jsx';
import HomeCard from '../components/HomeCard.jsx';
import { useEffect, useRef, useState } from 'react';
import { useCollapseOnBackground } from '../utils/backgroundCollapse.js';
import HelpButton from '../components/HelpButton.jsx';
import { Bell, Bookmark, Check, CheckCircle2, ChevronDown, Clock, Coffee, Cookie, Droplets, Flame, Minus, Pause, Pencil, Play, Plus, ScanBarcode, Search, Sparkles, Trash2, Utensils, X } from 'lucide-react';
import QuickMealsSection from '../components/QuickMealsSection.jsx';
import QuickDrinksSection, { QuickWaterLog } from '../components/QuickDrinksSection.jsx';
import { clampRange, clampWaterGoal, formatIntervalLabel, formatKcalLabel, formatVolumeLabel, getTodayKey } from '../utils/dates.js';
import { estimateDrinkMetrics, estimateMacrosForEntry, recommendedWaterForWeight, resolveMacroTargets } from '../utils/nutrition.js';
import { MAX_MEAL_KCAL, MEAL_COLOR_PALETTE, MEAL_ICONS, MIN_MEAL_KCAL, REMINDER_FIXED_INTERVALS, SUPPLEMENT_CATEGORIES, SUPPLEMENT_CUSTOM_COLORS, SUPPLEMENT_PRESETS } from '../data/constants.js';
import { DrinkIcon, MealIcon, SupplementBrandBadge } from '../components/icons.jsx';
import { DEFAULT_STATE } from '../data/defaultState.js';
import { evaluateAdaptiveTdee, evaluateFastingSupplementWorkout, evaluateSupplementStock } from '../utils/nutritionInsights.js';
import BottomSheet from '../components/BottomSheet.jsx';
import BarcodeSheet from '../components/BarcodeSheet.jsx';
import { corDeRegistro, useTema } from '../theme/corAtalho.js';
import { buildFreeMealSummary, countDoneThisWeek, FREE_MEAL_TYPES, FREE_MEAL_WEEK_ROW, getFreeMealType, isFreeMealDay, patchFreeMeal, toggleFreeMealDone } from '../utils/freeMeal.js';

export default function NutritionTab({ ctx }) {
  const tema = useTema();
  const [showFreeMealPanel, setShowFreeMealPanel] = useState(false);
  const [showBarcode, setShowBarcode] = useState(false);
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
    saveLogAsMealPreset,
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
    todayCardioCreditKcal,
    todayCardioInGoalKcal,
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
    playWorkoutSoundFx,
    waterPercent
  } = ctx;

  // Feedback na hidratação: "+X ml" flutuando no contador quando um registro é adicionado.
  const prevWaterRef = useRef(null);
  const [waterDeltaChip, setWaterDeltaChip] = useState(null);
  useEffect(() => {
    const prev = prevWaterRef.current;
    prevWaterRef.current = totalWaterMl;
    if (prev === null || totalWaterMl <= prev) return undefined;
    setWaterDeltaChip({ id: Date.now(), ml: totalWaterMl - prev });
    const t = setTimeout(() => setWaterDeltaChip(null), 1900);
    return () => clearTimeout(t);
  }, [totalWaterMl]);

  const todayKeySupp = getTodayKey();
  const supplementsList = Array.isArray(state.supplements) ? state.supplements : [];
  const activeSupplements = supplementsList.filter((s) => s.active !== false);
  const todayTakenSuppIds = Array.isArray(state.supplementLogs?.[todayKeySupp])
    ? state.supplementLogs[todayKeySupp]
    : [];
  const takenActiveCount = activeSupplements.filter((s) => todayTakenSuppIds.includes(s.id)).length;

  const [showSupplementsCard, setShowSupplementsCard] = useState(false);
  const [showCalorieGoalCard, setShowCalorieGoalCard] = useState(false);
  const [showWaterGoalCard, setShowWaterGoalCard] = useState(false);
  const [showTdeeHelp, setShowTdeeHelp] = useState(false);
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
    const list = Array.isArray(state.supplements) ? state.supplements : [];
    const idx = list.findIndex((s) => s.id === suppId);
    const removed = list[idx];
    setState((prev) => ({
      ...prev,
      supplements: (Array.isArray(prev.supplements) ? prev.supplements : []).filter((s) => s.id !== suppId)
    }));
    if (removed) {
      triggerToast('Suplemento removido', {
        action: {
          label: 'Desfazer',
          onClick: () => {
            setState((prev) => {
              const cur = Array.isArray(prev.supplements) ? prev.supplements : [];
              if (cur.some((s) => s.id === removed.id)) return prev;
              const next = [...cur];
              next.splice(Math.min(idx, next.length), 0, removed);
              return { ...prev, supplements: next };
            });
            triggerToast('Suplemento restaurado');
          }
        }
      });
    }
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



            {nutritionSubTab === 'calories' ? (
              <div className="space-y-5">
            {!state.profile.weightUserSet && (
              <p className="text-xs text-amber-300 bg-amber-500/10 border border-amber-500/30 rounded-2xl px-3 py-2">
                A meta usa dados de exemplo ({state.profile.weight} kg). Informe seu peso em Perfil para calcular a sua.
              </p>
            )}

            {(() => {
              const macroTargets = resolveMacroTargets(state, bmi, calorieGoalSafe);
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
                  barColor: 'rgb(var(--c-sky-400, 56 189 248))',
                  iconColor: 'text-sky-400',
                  IconComp: Utensils
                },
                {
                  id: 'carbs',
                  label: 'Carboidratos',
                  current: Math.round(macroTotals.carbs),
                  target: macroTargets.carbsG,
                  barColor: 'rgb(var(--c-orange-400, 251 146 60))',
                  iconColor: 'text-orange-400',
                  IconComp: Sparkles
                },
                {
                  id: 'fat',
                  label: 'Gorduras',
                  current: Math.round(macroTotals.fat),
                  target: macroTargets.fatG,
                  barColor: 'rgb(var(--c-purple-500, 168 85 247))',
                  iconColor: 'text-purple-400',
                  IconComp: Droplets
                }
              ];

              return (
                <section className="bg-gradient-to-b from-zinc-900/90 to-zinc-950 border border-zinc-800/80 rounded-[2rem] p-4 space-y-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]">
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
                      className="text-[11px] font-semibold px-3 py-1 rounded-full bg-black/70 border border-zinc-800/80 text-zinc-200 shadow-[inset_0_1px_2px_rgba(0,0,0,0.8)]"
                    >
                      {state.calorieRingColorMode === 'segments'
                        ? 'Anel: Cores das refeições'
                        : 'Anel: Última refeição'}
                    </button>

                    <button
                      type="button"
                      onClick={() => setShowCustomMealForm(!showCustomMealForm)}
                      className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-gradient-to-b from-amber-400 to-orange-500 hover:from-amber-300 hover:to-orange-400 text-zinc-950 font-extrabold text-[11px] shadow-[0_4px_14px_rgb(var(--c-orange-400,251_146_60)/0.28)] transition active:scale-95"
                      title="Criar nova porção"
                    >
                      <span>Nova porção</span>
                    </button>
                  </div>

                  <div className="flex items-center gap-3.5">
                    <div className="relative w-36 h-36 shrink-0 flex items-center justify-center">
                      <svg className="w-full h-full -rotate-90" viewBox="0 0 208 208">
                        <circle cx="104" cy="104" r={ringRadius - 7} fill="rgb(var(--c-anel-fundo, 12 12 14))" />
                        <circle
                          cx="104"
                          cy="104"
                          r={ringRadius}
                          fill="none"
                          stroke="rgb(var(--c-anel-trilho, 27 27 30))"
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
                            stroke={corDeRegistro(lastMealColor, tema)}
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

                    <div className="flex-1 min-w-0 pl-3 border-l border-zinc-800 space-y-2.5">
                      {macroRows.map((mr) => {
                        const pct = mr.target > 0 ? Math.min(100, Math.round((mr.current / mr.target) * 100)) : 0;
                        const IconEl = mr.IconComp;
                        return (
                          <div key={mr.id} className="space-y-1">
                            <div className="flex items-center justify-between gap-1 text-[11px] tabular-nums">
                              <span className="inline-flex items-center gap-1.5 font-semibold text-zinc-200 apx-wrap">
                                <IconEl className={'w-3.5 h-3.5 shrink-0 ' + mr.iconColor} />
                                <span className="apx-wrap">{mr.label}</span>
                              </span>
                              <span className="font-extrabold text-zinc-100 shrink-0">
                                {mr.current} / {mr.target} g
                              </span>
                            </div>
                            <div className="h-2 rounded-full bg-black border border-zinc-900 shadow-[inset_0_1px_3px_rgba(0,0,0,0.9)] overflow-hidden">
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

            <section className="bg-gradient-to-b from-zinc-900/90 to-zinc-950 border border-zinc-800/80 rounded-[2rem] p-4 space-y-2.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-xs text-zinc-200 flex items-center gap-1.5">
                  <Flame className="w-3.5 h-3.5 text-orange-400" />
                  <span>Registro rápido</span>
                </h3>
                <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setShowBarcode(true)}
                  title="Ler código de barras"
                  aria-label="Ler código de barras"
                  className="p-1.5 rounded-full bg-black hover:bg-zinc-900 border border-zinc-800/80 text-zinc-100 hover:text-orange-300 transition"
                >
                  <ScanBarcode className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setFoodSearchOpen(true)}
                  title="Buscar alimentos por 100g"
                  className="p-1.5 rounded-full bg-black hover:bg-zinc-900 border border-zinc-800/80 text-zinc-100 hover:text-orange-300 shadow-[0_2px_8px_rgba(0,0,0,0.6)] transition"
                >
                  <Search className="w-3.5 h-3.5" />
                </button>
                </div>
              </div>

              <BarcodeSheet
                open={showBarcode}
                onClose={() => setShowBarcode(false)}
                state={state}
                setState={setState}
                onUse={(food) => {
                  setQuickFoodName(food.name);
                  setQuickFoodMode('grams');
                  setQuickFoodGramsDraft(String(food.defaultGrams || 100));
                  setQuickFoodKcal100Draft(String(food.kcalPer100g));
                }}
              />

              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    placeholder="Alimento (ex: Arroz)"
                    maxLength={35} value={quickFoodName}
                    onChange={(e) => setQuickFoodName(e.target.value)}
                    className="flex-1 min-w-0 bg-zinc-950 border border-zinc-800/80 rounded-full px-4 py-2 text-xs text-zinc-100 shadow-[inset_0_1px_3px_rgba(0,0,0,0.7)] focus:outline-none focus:border-orange-500/60"
                  />
                  <div className="inline-flex rounded-full bg-zinc-950 border border-zinc-800/80 p-0.5 text-[10px] font-bold shrink-0 shadow-[inset_0_1px_3px_rgba(0,0,0,0.7)]">
                    <button
                      type="button"
                      onClick={() => setQuickFoodMode('grams')}
                      className={'px-2.5 py-1 rounded-full transition ' + (
                        quickFoodMode === 'grams'
                          ? 'bg-gradient-to-b from-amber-400 to-orange-500 text-zinc-950 shadow-[0_2px_8px_rgb(var(--c-orange-400,251_146_60)/0.3)]'
                          : 'text-zinc-400 hover:text-zinc-200'
                      )}
                    >
                      gramas
                    </button>
                    <button
                      type="button"
                      onClick={() => setQuickFoodMode('kcal')}
                      className={'px-2.5 py-1 rounded-full transition ' + (
                        quickFoodMode === 'kcal'
                          ? 'bg-gradient-to-b from-amber-400 to-orange-500 text-zinc-950 shadow-[0_2px_8px_rgb(var(--c-orange-400,251_146_60)/0.3)]'
                          : 'text-zinc-400 hover:text-zinc-200'
                      )}
                    >
                      kcal
                    </button>
                  </div>
                </div>

                {quickFoodMode === 'grams' ? (
                  <div className="flex items-center gap-2">
                    <div className="flex items-center bg-zinc-950 border border-zinc-800/80 focus-within:border-orange-500 rounded-full px-3.5 flex-1 min-w-0 shadow-[inset_0_1px_3px_rgba(0,0,0,0.7)]">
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
                    <div className="flex items-center bg-zinc-950 border border-zinc-800/80 focus-within:border-orange-500 rounded-full px-3.5 flex-1 min-w-0 shadow-[inset_0_1px_3px_rgba(0,0,0,0.7)]">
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
                      className="px-4 py-2 rounded-full bg-gradient-to-b from-amber-400 to-orange-500 hover:from-amber-300 hover:to-orange-400 text-zinc-950 font-extrabold text-xs shadow-[0_4px_14px_rgb(var(--c-orange-400,251_146_60)/0.28)] transition active:scale-95 shrink-0"
                    >
                      Somar
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <div className="flex items-center bg-zinc-950 border border-zinc-800/80 focus-within:border-orange-500 rounded-full px-3.5 flex-1 shadow-[inset_0_1px_3px_rgba(0,0,0,0.7)]">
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
                      className="px-4 py-2 rounded-full bg-gradient-to-b from-amber-400 to-orange-500 hover:from-amber-300 hover:to-orange-400 text-zinc-950 font-extrabold text-xs shadow-[0_4px_14px_rgb(var(--c-orange-400,251_146_60)/0.28)] transition active:scale-95 shrink-0"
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

<div className="flex flex-col gap-5">
<HomeCard id="summary" cards={state.screenCards?.calories} defs={SCREEN_CARDS.calories}>
            <section className="bg-zinc-900/70 border border-zinc-800 rounded-3xl p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0 flex-1">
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

                <button data-abrir
                  type="button"
                  onClick={() => setShowCalorieGoalCard((prev) => !prev)}
                  className="px-3 py-1.5 min-h-[32px] rounded-xl bg-zinc-950/90 hover:bg-zinc-800/90 border border-zinc-800 text-xs font-semibold text-zinc-200 whitespace-nowrap shrink-0 transition inline-flex items-center justify-center"
                >
                  Abrir
                </button>
              </div>

              <BottomSheet open={showCalorieGoalCard} onClose={() => setShowCalorieGoalCard(false)} title="Meta de calorias">
<div className="space-y-3 pt-2.5 border-t border-zinc-800/80">
              {renderPhaseTargetsAndActivityBlock()}

              <div className="pt-2 border-t border-zinc-800/80 space-y-2">
                <div className="flex items-center justify-between gap-3 bg-zinc-950 border border-zinc-800 rounded-2xl p-3">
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
                      Cárdio: <strong>+{todayCardioCreditKcal} kcal</strong>
                    </span>
                    <span className="text-sky-400">
                      Passos extras: <strong>+{todayStepsBonusKcal} kcal</strong>
                    </span>
                    {todayCardioInGoalKcal > 0 && (
                      <span className="w-full text-[10px] text-zinc-500 leading-snug">
                        Hoje: {todayCardioBurnKcal} kcal de cárdio, dos quais {todayCardioInGoalKcal} kcal já estão na sua meta base (frequência semanal). Só o que passa disso soma.
                      </span>
                    )}
                  </div>
                )}
              </div>
              </div>
</BottomSheet>
            </section>
</HomeCard>

<HomeCard id="quick" cards={state.screenCards?.calories} defs={SCREEN_CARDS.calories}>
            <div id="section-quick-meals" className="scroll-mt-20"><QuickMealsSection ctx={ctx} /></div>

            {(() => {
              const tdeeInfo = evaluateAdaptiveTdee(state);
              const fswInfo = evaluateFastingSupplementWorkout(state, fastingNowMs);
              const stockInfo = evaluateSupplementStock(state, fastingNowMs);

              return (
                <section className="bg-zinc-900/60 border border-zinc-800/80 rounded-3xl p-3.5 space-y-2 text-[11px] min-w-0">
                  <div className="flex items-center justify-between gap-2 min-w-0">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="font-semibold text-zinc-200 apx-wrap">TDEE adaptativo</span>
                      <HelpButton onClick={() => setShowTdeeHelp((prev) => !prev)} label="O que é o TDEE adaptativo" active={!!showTdeeHelp} />
                    </div>
                    <span className="px-2.5 py-0.5 rounded-full bg-zinc-950/90 border border-zinc-800 text-zinc-300 font-semibold shrink-0">
                      {tdeeInfo.label}
                    </span>
                  </div>

                  {showTdeeHelp && (
                    <div className="p-3 rounded-2xl bg-zinc-950/90 border border-orange-500/25 text-[11px] leading-relaxed text-zinc-300 space-y-1.5">
                      <p>
                        <span className="font-bold text-orange-300">TDEE</span> é o seu gasto calórico total por dia:
                        metabolismo, treino e atividades somados.
                      </p>
                      <p>
                        O <span className="font-semibold text-zinc-100">adaptativo</span> não usa fórmula genérica.
                        Ele compara quanto você realmente comeu com o quanto seu peso mudou nos últimos dias para
                        estimar o seu gasto de verdade e sugerir um ajuste na meta.
                      </p>
                      <p className="text-zinc-400">
                        Precisa de 14 dias com calorias registradas e 4 pesagens ao longo de 14 dias. Quanto mais constante o
                        registro, mais confiável a estimativa.
                      </p>
                    </div>
                  )}

                  <p className="text-zinc-400 leading-relaxed">{tdeeInfo.summary}</p>

                  {fswInfo.conflicts.length > 0 && (
                    <div className="pt-1 border-t border-zinc-800/70 text-amber-300">
                      Jejum × Suplemento: possível quebra de janela em {fswInfo.conflicts.join(', ')}.
                    </div>
                  )}

                  {fswInfo.trainedInFasting && (
                    <div className="pt-1 border-t border-zinc-800/70 text-emerald-300">
                      Treino registrado em janela de jejum hoje.
                    </div>
                  )}

                  {stockInfo.hasRestockAlert && (
                    <div className="pt-1 border-t border-zinc-800/70 text-amber-300">
                      Reposição de suplementos: {stockInfo.restockAlerts.map((r) => `${r.name} (${r.label})`).join(' • ')}.
                    </div>
                  )}
                </section>
              );
            })()}
</HomeCard>


            {/* Balão recolhível de Suplementação (padrão estilo Assinaturas) */}
<HomeCard id="supps" cards={state.screenCards?.calories} defs={SCREEN_CARDS.calories}>
            <section className="bg-zinc-900/75 border border-zinc-800 rounded-3xl p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0 flex-1">
                  <div className="w-10 h-10 rounded-2xl bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 flex items-center justify-center shrink-0">
                    <Sparkles className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-semibold text-sm text-zinc-100 apx-wrap">Suplementação</h3>
                    <span className="text-[11px] text-zinc-400 tabular-nums block mt-0.5 apx-wrap">
                      {supplementsList.length === 0
                        ? 'Nenhum suplemento cadastrado'
                        : `${activeSupplements.length} ${activeSupplements.length === 1 ? 'ativo' : 'ativos'} • ${supplementsList.length} ${supplementsList.length === 1 ? 'cadastrado' : 'cadastrados'}`}
                    </span>
                  </div>
                </div>
                <button data-abrir
                  type="button"
                  onClick={() => setShowSupplementsCard((prev) => !prev)}
                  className="px-3 py-1.5 min-h-[32px] rounded-xl bg-zinc-950/90 hover:bg-zinc-800/90 border border-zinc-800 text-xs font-semibold text-zinc-200 whitespace-nowrap shrink-0 transition inline-flex items-center justify-center"
                >
                  Abrir
                </button>
              </div>
              <BottomSheet open={showSupplementsCard} onClose={() => setShowSupplementsCard(false)} title="Suplementação">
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
                      <span>Adicionar</span>
                      <ChevronDown className={'w-3.5 h-3.5 transition-transform ' + (showNewSupplementForm ? 'rotate-180' : '')} />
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
                                <span className="text-[11px] font-semibold apx-wrap">{preset.name}</span>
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
                            className="col-span-5 bg-zinc-900/70 border border-zinc-800/80 rounded-xl px-2.5 py-2 text-xs font-semibold text-zinc-300 apx-wrap select-none flex items-center"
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
                                  <p className={'text-xs font-bold apx-wrap ' + (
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
</BottomSheet>
            </section>
</HomeCard>


            {/* Jejum Intermitente (16:8 ou Personalizado) - recolhível */}
<HomeCard id="fasting" cards={state.screenCards?.calories} defs={SCREEN_CARDS.calories}>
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

              const handleStartFast = () => {
                const nowTs = Date.now();
                const endTs = nowTs + fastHours * 3600000;
                setFastingNowMs(nowTs);
                updateFastingState({
                  enabled: true,
                  isFasting: true,
                  startedAt: nowTs,
                  targetEndAt: endTs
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

              // Mantém o "Finalizar às" do agendamento automático acompanhando as horas de jejum.
              const syncAuto = (patch, hrs) => {
                if (jf.autoEnabled) {
                  patch.autoEndTime = computeEndFromStart(autoStartVal, hrs);
                  patch.autoLastEndKey = '';
                }
                return patch;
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
                      <div className="w-10 h-10 rounded-2xl bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 flex items-center justify-center shrink-0">
                        <Clock className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <h3 className="text-sm font-bold text-zinc-100 apx-wrap">
                            Jejum intermitente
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

                    <button data-abrir
                      type="button"
                      onClick={() => setShowFastingPanel((prev) => !prev)}
                      className="px-3 py-1.5 min-h-[32px] rounded-xl bg-zinc-950/90 hover:bg-zinc-800/90 border border-zinc-800 text-xs font-semibold text-zinc-200 whitespace-nowrap shrink-0 transition inline-flex items-center justify-center"
                    >
                      Abrir
                    </button>
                  </div>

                  <BottomSheet open={showFastingPanel} onClose={() => setShowFastingPanel(false)} title="Jejum">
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
                              syncAuto(patch, 16);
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
                              syncAuto(patch, hVal);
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
                              <span className="text-xs font-bold text-zinc-200 block apx-wrap">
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
                                  syncAuto(patch, nextH);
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
                                  syncAuto(patch, nextH);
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
                                  syncAuto(patch, nextH);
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
                              autoEndTime: nextAuto
                                ? computeEndFromStart(autoStartVal, fastHours)
                                : jf.autoEndTime || '12:00',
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
                                <PickerInput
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
                                <PickerInput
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
                            <button
                              type="button"
                              onClick={handleStartFast}
                              className="w-full py-2.5 px-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-bold text-xs transition"
                            >
                              Iniciar jejum ({fastHours}h)
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
</BottomSheet>
                </section>
              );
            })()}
</HomeCard>

<HomeCard id="free" cards={state.screenCards?.calories} defs={SCREEN_CARDS.calories}>
            {(() => {
              const fm = state.freeMeal || DEFAULT_STATE.freeMeal;
              const fmDays = Array.isArray(fm.days) ? fm.days : [];
              const fmTodayKey = getTodayKey();
              const fmDoneToday = (fm.doneDates || []).includes(fmTodayKey);
              const fmWeekDone = countDoneThisWeek(fm);
              // O limite semanal acompanha a quantidade de dias escolhidos.
              const fmLimit = Math.max(1, fmDays.length);
              const fmIsToday = isFreeMealDay(fm);
              const fmType = getFreeMealType(fm.mealType);
              const fmUpdate = (patch) => patchFreeMeal(setState, patch);

              return (
                <section
                  id="section-free-meal"
                  className="scroll-mt-20 bg-zinc-900/60 border border-zinc-800/70 rounded-3xl p-4 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-10 h-10 rounded-2xl bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 flex items-center justify-center shrink-0">
                        <Cookie className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <h3 className="text-sm font-bold text-zinc-100 apx-wrap">
                            Refeição livre
                          </h3>
                          {fm.enabled && (
                            <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/35 text-[10px] font-bold text-emerald-300 tabular-nums whitespace-nowrap shrink-0">
                              {fmWeekDone}/{fmLimit}
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-zinc-400 leading-snug apx-wrap">
                          {buildFreeMealSummary(fm)}
                        </p>
                      </div>
                    </div>

                    <button data-abrir
                      type="button"
                      onClick={() => setShowFreeMealPanel((prev) => !prev)}
                      className="px-3 py-1.5 min-h-[32px] rounded-xl bg-zinc-950/90 hover:bg-zinc-800/90 border border-zinc-800 text-xs font-semibold text-zinc-200 whitespace-nowrap shrink-0 transition inline-flex items-center justify-center"
                    >
                      Abrir
                    </button>
                  </div>

                  <BottomSheet open={showFreeMealPanel} onClose={() => setShowFreeMealPanel(false)} title="Refeição livre">
<div className="pt-2 border-t border-zinc-800/80 space-y-3">
                      <button
                        type="button"
                        onClick={() => fmUpdate({ enabled: !fm.enabled })}
                        className="w-full py-2.5 px-3 rounded-2xl bg-zinc-950 border border-zinc-800 flex items-center justify-between gap-2.5 text-left transition"
                      >
                        <div className="min-w-0">
                          <span className="text-xs font-bold text-zinc-100 block">
                            Ativar refeição livre
                          </span>
                          <span className="text-[10px] text-zinc-400 block leading-relaxed">
                            Reserva dias da semana para comer sem culpa
                          </span>
                        </div>
                        <span
                          className={
                            'w-5 h-5 rounded-lg border flex items-center justify-center shrink-0 transition ' +
                            (fm.enabled
                              ? 'bg-emerald-500 border-emerald-400 text-zinc-950'
                              : 'bg-zinc-900 border-zinc-700 text-transparent')
                          }
                        >
                          <Check className="w-3.5 h-3.5" />
                        </span>
                      </button>

                      {fm.enabled && (
                        <>
                          <div className="p-3 rounded-2xl bg-zinc-950/90 border border-zinc-800 space-y-2.5">
                            <div className="space-y-1.5">
                              <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 block">
                                Dias da semana
                              </span>
                              <div className="grid grid-cols-7 gap-1">
                                {FREE_MEAL_WEEK_ROW.map((wd) => {
                                  const active = fmDays.includes(wd.d);
                                  return (
                                    <button
                                      key={'fm_wd_' + wd.d}
                                      type="button"
                                      onClick={() =>
                                        fmUpdate({
                                          days: active ? fmDays.filter((x) => x !== wd.d) : [...fmDays, wd.d]
                                        })
                                      }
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

                            <div className="space-y-1.5">
                              <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 block">
                                Refeição
                              </span>
                              <div className="grid grid-cols-4 gap-1.5 bg-zinc-950 p-1 rounded-2xl border border-zinc-800">
                                {FREE_MEAL_TYPES.map((t) => (
                                  <button
                                    key={'fm_type_' + t.id}
                                    type="button"
                                    onClick={() => fmUpdate({ mealType: t.id })}
                                    className={
                                      'py-2 px-1 rounded-xl text-xs font-bold transition ' +
                                      (fm.mealType === t.id
                                        ? 'bg-emerald-400 text-zinc-950'
                                        : 'text-zinc-400 hover:text-zinc-200')
                                    }
                                  >
                                    {t.label}
                                  </button>
                                ))}
                              </div>
                            </div>

                            <label className="bg-zinc-900 border border-zinc-800 rounded-xl px-2.5 py-1.5 block">
                              <span className="text-[10px] font-bold text-zinc-400 block">
                                Horário do lembrete
                              </span>
                              <PickerInput
                                type="time"
                                value={fm.time || '19:00'}
                                onChange={(e) => fmUpdate({ time: e.target.value || '19:00' })}
                                className="w-full bg-transparent text-xs font-extrabold text-zinc-100 tabular-nums focus:outline-none mt-0.5"
                              />
                            </label>
                          </div>

                          <div className="p-3 rounded-2xl bg-zinc-950/90 border border-zinc-800 space-y-2.5">
                            <button
                              type="button"
                              onClick={() => fmUpdate({ notify: !fm.notify })}
                              className="w-full flex items-center justify-between gap-2.5 text-left transition"
                            >
                              <div className="min-w-0">
                                <span className="text-xs font-bold text-zinc-100 block">
                                  Lembrar no horário
                                </span>
                                <span className="text-[10px] text-zinc-400 block leading-relaxed">
                                  Aviso nos dias escolhidos
                                </span>
                              </div>
                              <span
                                className={
                                  'w-5 h-5 rounded-lg border flex items-center justify-center shrink-0 transition ' +
                                  (fm.notify
                                    ? 'bg-emerald-500 border-emerald-400 text-zinc-950'
                                    : 'bg-zinc-900 border-zinc-700 text-transparent')
                                }
                              >
                                <Check className="w-3.5 h-3.5" />
                              </span>
                            </button>

                            {fm.notify && (
                              <>
                                <div className="grid grid-cols-2 gap-1.5 bg-zinc-950 p-1 rounded-2xl border border-zinc-800">
                                  {[
                                    { id: 'notification', label: 'Notificação' },
                                    { id: 'alarm', label: 'Alarme' }
                                  ].map((m) => (
                                    <button
                                      key={'fm_mode_' + m.id}
                                      type="button"
                                      onClick={() => fmUpdate({ notifyMode: m.id })}
                                      className={
                                        'py-2 px-2 rounded-xl text-xs font-bold transition ' +
                                        (fm.notifyMode === m.id
                                          ? 'bg-emerald-400 text-zinc-950'
                                          : 'text-zinc-400 hover:text-zinc-200')
                                      }
                                    >
                                      {m.label}
                                    </button>
                                  ))}
                                </div>

                                <button
                                  type="button"
                                  onClick={() => fmUpdate({ remindEve: !fm.remindEve })}
                                  className="w-full flex items-center justify-between gap-2.5 text-left transition"
                                >
                                  <div className="min-w-0">
                                    <span className="text-xs font-bold text-zinc-100 block">
                                      Avisar na véspera
                                    </span>
                                    <span className="text-[10px] text-zinc-400 block leading-relaxed">
                                      Lembrete às 20h do dia anterior
                                    </span>
                                  </div>
                                  <span
                                    className={
                                      'w-5 h-5 rounded-lg border flex items-center justify-center shrink-0 transition ' +
                                      (fm.remindEve
                                        ? 'bg-emerald-500 border-emerald-400 text-zinc-950'
                                        : 'bg-zinc-900 border-zinc-700 text-transparent')
                                    }
                                  >
                                    <Check className="w-3.5 h-3.5" />
                                  </span>
                                </button>
                              </>
                            )}
                          </div>

                          <div className="p-3 rounded-2xl bg-zinc-950/90 border border-zinc-800 space-y-2.5">
                            <div className="flex items-center justify-between gap-2">
                              <div className="min-w-0">
                                <span className="text-xs font-bold text-zinc-100 block">
                                  Limite por semana
                                </span>
                                <span className="text-[10px] text-zinc-400 block tabular-nums">
                                  {fmWeekDone} de {fmLimit} usadas nesta semana • acompanha os dias escolhidos
                                </span>
                              </div>
                              <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/40 text-[11px] font-extrabold text-emerald-300 tabular-nums whitespace-nowrap shrink-0">
                                {fmLimit} {fmLimit === 1 ? 'refeição' : 'refeições'}
                              </span>
                            </div>

                            <button
                              type="button"
                              onClick={() => {
                                const nowDone = toggleFreeMealDone(setState, fmTodayKey);
                                triggerToast(nowDone ? 'Refeição livre registrada!' : 'Registro de hoje desfeito');
                              }}
                              className={
                                'w-full py-2.5 rounded-2xl text-xs font-bold transition border ' +
                                (fmDoneToday
                                  ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                                  : 'bg-emerald-400 border-emerald-400 text-zinc-950')
                              }
                            >
                              {fmDoneToday ? 'Feita hoje • Desfazer' : 'Marcar como feita hoje'}
                            </button>
                            {!fmDoneToday && fmWeekDone >= fmLimit && (
                              <p className="text-[10px] text-amber-300 text-center leading-snug">
                                Limite da semana atingido.
                              </p>
                            )}
                            {fmIsToday && !fmDoneToday && (
                              <p className="text-[10px] text-zinc-400 text-center leading-snug">
                                Hoje é dia {fmType.phrase}.
                              </p>
                            )}
                          </div>
                        </>
                      )}
                    </div>
</BottomSheet>
                </section>
              );
            })()}
</HomeCard>

<HomeCard id="today" cards={state.screenCards?.calories} defs={SCREEN_CARDS.calories}>
            {(() => {
              const jf = state.intermittentFasting || DEFAULT_STATE.intermittentFasting;
              const isFastingActive = Boolean(jf.isFasting && jf.startedAt && jf.targetEndAt);
              const protocol = jf.protocol === 'custom' ? 'custom' : '16:8';
              const fastHours = protocol === 'custom'
                ? clampRange(Number(jf.customFastHours), 1, 23, 16)
                : 16;
              const eatHours = 24 - fastHours;
              const remMs = isFastingActive ? Math.max(0, Number(jf.targetEndAt) - fastingNowMs) : 0;
              const goalReached = isFastingActive && remMs === 0;

              let outsideWindowNow = false;
              if (!isFastingActive && jf.enabled && jf.autoEnabled && jf.autoStartTime && jf.autoEndTime) {
                const [sh, sm] = String(jf.autoStartTime).split(':').map(Number);
                const [eh, em] = String(jf.autoEndTime).split(':').map(Number);
                if (Number.isFinite(sh) && Number.isFinite(sm) && Number.isFinite(eh) && Number.isFinite(em)) {
                  const d = new Date(fastingNowMs);
                  const nowMin = d.getHours() * 60 + d.getMinutes();
                  const startMin = sh * 60 + sm;
                  const endMin = eh * 60 + em;
                  const activeDays = Array.isArray(jf.autoDays) ? jf.autoDays : [1, 2, 3, 4, 5, 6, 0];
                  const todayDay = d.getDay();
                  const yestDay = (todayDay + 6) % 7;
                  if (startMin < endMin) {
                    outsideWindowNow = activeDays.includes(todayDay) && nowMin >= startMin && nowMin < endMin;
                  } else if (startMin > endMin) {
                    outsideWindowNow =
                      (activeDays.includes(todayDay) && nowMin >= startMin) ||
                      (activeDays.includes(yestDay) && nowMin < endMin);
                  }
                }
              }

              const fastingMealsCount = todayCalorieLogs.filter(
                (item) => item.fastingWindowStatus === 'fasting' || item.fastingWindowStatus === 'outside_window'
              ).length;

              const handleQuickCloseFastFromMeals = () => {
                const tk = getTodayKey();
                const prevDates = Array.isArray(jf.completedDates) ? jf.completedDates : [];
                const nextDates = goalReached
                  ? Array.from(new Set([tk, ...prevDates])).slice(0, 180)
                  : prevDates;
                setState((prev) => {
                  const cur = prev.intermittentFasting || DEFAULT_STATE.intermittentFasting;
                  return {
                    ...prev,
                    intermittentFasting: {
                      ...cur,
                      isFasting: false,
                      startedAt: null,
                      targetEndAt: null,
                      completedDates: nextDates
                    }
                  };
                });
                triggerToast(
                  goalReached
                    ? 'Jejum concluído e janela alimentar aberta!'
                    : 'Jejum encerrado • Janela alimentar aberta'
                );
              };

              const handleQuickStartFastFromMeals = () => {
                const nowTs = Date.now();
                const endTs = nowTs + fastHours * 3600000;
                setFastingNowMs(nowTs);
                setState((prev) => {
                  const cur = prev.intermittentFasting || DEFAULT_STATE.intermittentFasting;
                  return {
                    ...prev,
                    intermittentFasting: {
                      ...cur,
                      enabled: true,
                      isFasting: true,
                      startedAt: nowTs,
                      targetEndAt: endTs
                    }
                  };
                });
                triggerToast(`Jejum ${fastHours}:${eatHours} iniciado após refeição`);
              };

              return (
                <section id="section-meals-today" className="scroll-mt-20 bg-zinc-900/60 border border-zinc-800/80 rounded-3xl p-4 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <h3 className="font-bold text-sm text-zinc-100">Refeições de hoje</h3>
                      {fastingMealsCount > 0 && (
                        <span className="px-2 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/30 text-[10px] font-semibold text-amber-300 tabular-nums shrink-0">
                          {fastingMealsCount} em jejum
                        </span>
                      )}
                    </div>
                    <span className="text-[11px] text-zinc-400 tabular-nums shrink-0">
                      {todayCalorieLogs.length} {todayCalorieLogs.length === 1 ? 'registro' : 'registros'}
                    </span>
                  </div>

                  {isFreeMealDay(state.freeMeal) && (
                    <div className="bg-emerald-500/10 border border-emerald-500/25 rounded-2xl px-3 py-2 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-[11px] font-semibold text-emerald-200 apx-wrap">
                          Hoje é dia de refeição livre
                        </p>
                        <p className="text-[10px] text-emerald-300/80 leading-snug">
                          {(state.freeMeal.doneDates || []).includes(getTodayKey())
                            ? 'Já registrada hoje. Aproveite!'
                            : `Horário do lembrete: ${state.freeMeal.time}.`}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          const nowDone = toggleFreeMealDone(setState, getTodayKey());
                          triggerToast(nowDone ? 'Refeição livre registrada!' : 'Registro de hoje desfeito');
                        }}
                        className="px-2.5 py-1.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/40 text-[10px] font-bold text-emerald-200 whitespace-nowrap shrink-0 transition"
                      >
                        {(state.freeMeal.doneDates || []).includes(getTodayKey()) ? 'Desfazer' : 'Marcar feita'}
                      </button>
                    </div>
                  )}

                  {(isFastingActive || outsideWindowNow) && (
                    <div className="bg-amber-500/10 border border-amber-500/25 rounded-2xl px-3 py-2 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-[11px] font-semibold text-amber-200 apx-wrap">
                          {goalReached
                            ? `Meta de jejum (${fastHours}h) concluída`
                            : isFastingActive
                            ? 'Janela de jejum ativa agora'
                            : 'Fora da janela alimentar programada'}
                        </p>
                        <p className="text-[10px] text-amber-300/80 leading-snug">
                          {isFastingActive
                            ? 'Registrar refeição não bloqueia calorias, mas conta fora da janela.'
                            : `Horário programado: ${jf.autoEndTime} às ${jf.autoStartTime}.`}
                        </p>
                      </div>
                      {isFastingActive && (
                        <button
                          type="button"
                          onClick={handleQuickCloseFastFromMeals}
                          className="px-2.5 py-1.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-[10px] font-bold text-amber-200 whitespace-nowrap shrink-0 transition"
                        >
                          {goalReached ? 'Concluir jejum' : 'Abrir janela'}
                        </button>
                      )}
                    </div>
                  )}

                  {!isFastingActive && jf.enabled && todayCalorieLogs.length > 0 && (
                    <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-2xl px-3 py-2 flex items-center justify-between gap-2">
                      <span className="text-[11px] text-emerald-300 apx-wrap">
                        Janela alimentar aberta • Última refeição às {todayCalorieLogs[0].time}
                      </span>
                      <button
                        type="button"
                        onClick={handleQuickStartFastFromMeals}
                        className="px-2.5 py-1 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/35 text-[10px] font-bold text-emerald-200 whitespace-nowrap shrink-0 transition"
                      >
                        Iniciar jejum
                      </button>
                    </div>
                  )}

                  {todayCalorieLogs.length > 0 ? (
                    <div className="space-y-2 max-h-48 overflow-y-auto">
                      {todayCalorieLogs.map((log) => {
                        const isFastLog =
                          log.fastingWindowStatus === 'fasting' ||
                          log.fastingWindowStatus === 'outside_window';
                        const isEatLog =
                          log.fastingWindowStatus === 'eating_window' ||
                          log.fastingWindowStatus === 'goal_reached';
                        return (
<div key={log.id}
                            
                            id={'item-meal-' + log.id}
                            className="bg-zinc-950/80 border border-zinc-800/70 rounded-2xl px-3.5 py-2.5 flex items-center justify-between gap-2"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <span
                                className="w-3 h-3 rounded-full shrink-0"
                                style={{ backgroundColor: corDeRegistro(log.color, tema) }}
                              />
                              <MealIcon iconId={log.icon} className="w-4 h-4 shrink-0" color={corDeRegistro(log.color, tema)} />
                              <div className="min-w-0">
                                <span className="text-xs font-semibold text-zinc-100 block apx-wrap">
                                  {log.name} • {formatKcalLabel(log.kcal)}
                                </span>
                                <div className="flex items-center gap-1.5 mt-0.5">
                                  <span className="text-[10px] text-zinc-500 tabular-nums">{log.time}</span>
                                  {isFastLog && (
                                    <span className="px-1.5 py-0.2 rounded-md bg-amber-500/15 border border-amber-500/30 text-[9px] font-semibold text-amber-300">
                                      Em jejum
                                    </span>
                                  )}
                                  {isEatLog && (
                                    <span className="px-1.5 py-0.2 rounded-md bg-emerald-500/10 border border-emerald-500/25 text-[9px] font-semibold text-emerald-300">
                                      Janela alimentar
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>

                            <div className="flex items-center shrink-0">
                              <button
                                type="button"
                                onClick={() => saveLogAsMealPreset(log)}
                                className="text-zinc-600 hover:text-orange-400 p-1"
                                title="Salvar como refeição rápida"
                                aria-label="Salvar como refeição rápida"
                              >
                                <Bookmark className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => removeCalorieLog(log.id)}
                                className="text-zinc-600 hover:text-rose-400 p-1"
                                title="Remover registro"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="text-xs text-zinc-500 py-2">
                      Nenhuma refeição hoje. Registre um alimento acima ou toque em um atalho.
                    </p>
                  )}
                </section>
              );
            })()}
</HomeCard>

<HomeCardsEditor key="calories" screen="calories" title="Alimentação" defs={SCREEN_CARDS.calories} state={state} setState={setState} />
</div>
              </div>
            ) : (
              <div className="space-y-5">
<>
            <section className="bg-zinc-900/70 border border-zinc-800 rounded-3xl p-4 space-y-3">
              <div className="flex items-center justify-between gap-1.5">
                <div className="flex items-center gap-1.5 min-w-0 text-xs font-semibold text-zinc-200">
                  <Bell className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                  <span className="tabular-nums apx-wrap">{reminderSummaryText}</span>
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
                            <PickerInput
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
                            <PickerInput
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
                            className="border border-zinc-700 px-3 py-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-sky-300 font-bold text-xs"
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
                          <PickerInput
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
                          Adicionar horário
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
                  barColor: 'rgb(var(--c-sky-400, 56 189 248))',
                  iconColor: 'text-sky-400',
                  IconComp: Droplets
                },
                {
                  id: 'sugar',
                  label: 'Açúcares',
                  currentLabel: `${Math.round(drinkTotals.sugarG)} / ${sugarTargetG} g`,
                  pct: Math.min(100, Math.round((drinkTotals.sugarG / Math.max(1, sugarTargetG)) * 100)),
                  ouro: true,
                  barColor: 'rgb(var(--c-rose-500, 244 63 94))',
                  iconColor: 'text-rose-400',
                  IconComp: Cookie
                },
                {
                  id: 'caffeine',
                  label: 'Cafeína',
                  currentLabel: `${Math.round(drinkTotals.caffeineMg)} / ${caffeineTargetMg} mg`,
                  pct: Math.min(100, Math.round((drinkTotals.caffeineMg / Math.max(1, caffeineTargetMg)) * 100)),
                  barColor: 'rgb(var(--c-amber-500, 245 158 11))',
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

                    <button data-abrir
                      type="button"
                      onClick={() => setShowWaterGoalCard((prev) => !prev)}
                      className="px-3 py-1.5 min-h-[32px] rounded-xl bg-zinc-950/90 hover:bg-zinc-800/90 border border-zinc-800 text-xs font-semibold text-zinc-200 whitespace-nowrap shrink-0 transition inline-flex items-center justify-center"
                    >
                      Abrir
                    </button>
<BottomSheet open={showWaterGoalCard} onClose={() => setShowWaterGoalCard(false)} title="Meta de hidratação">
<div className="pt-3 border-t border-zinc-800/80 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-zinc-200">Meta diária de hidratação</span>
                        <span className="text-xs font-extrabold tabular-nums text-sky-300">
                          {formatVolumeLabel(state.waterGoal)}
                        </span>
                      </div>
                      <div className="grid grid-cols-4 gap-1.5">
                        {[2000, 2500, 3000, 3500].map((targetMl) => {
                          const activeTarget = Number(state.waterGoal) === targetMl;
                          return (
                            <button
                              key={targetMl}
                              type="button"
                              onClick={() =>
                                setState((prev) => ({
                                  ...prev,
                                  waterGoal: targetMl
                                }))
                              }
                              className={
                                'py-1.5 px-2 rounded-xl text-[11px] font-bold tabular-nums border transition ' +
                                (activeTarget
                                  ? 'bg-sky-500/20 border-sky-400/50 text-sky-200'
                                  : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-zinc-200')
                              }
                            >
                              {(targetMl / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} L
                            </button>
                          );
                        })}
                      </div>
                      <div className="space-y-1.5">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 block">
                          Registrar água rápido
                        </span>
                        <div className="grid grid-cols-3 gap-1.5">
                          {[200, 300, 500].map((ml) => (
                            <button
                              key={'water_card_' + ml}
                              type="button"
                              onClick={() => {
                                triggerHaptic?.(15);
                                playWorkoutSoundFx?.('water');
                                consumeDrink({ name: 'Água', amountMl: ml, icon: 'water', color: '#38BDF8' });
                              }}
                              className="py-1.5 px-2 rounded-xl bg-sky-500/15 border border-sky-400/40 text-sky-200 text-[11px] font-extrabold tabular-nums active:scale-95 transition"
                            >
                              +{ml} ml
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
</BottomSheet>
                  </div>

                  <div className="flex items-center gap-3.5">
                    <div id="water-ring-card" className="scroll-mt-24 relative w-36 h-36 shrink-0 flex items-center justify-center">
                      <svg className="w-full h-full -rotate-90" viewBox="0 0 208 208">
                        <circle
                          cx="104"
                          cy="104"
                          r={ringRadius}
                          fill="none"
                          stroke="rgb(var(--c-anel-trilho, var(--c-zinc-900, 24 24 27)))"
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
                            stroke={corDeRegistro(lastDrinkColor, tema)}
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
                        {waterDeltaChip && (
                          <span
                            key={waterDeltaChip.id}
                            className="apx-float-chip absolute top-3 px-2 py-0.5 rounded-full bg-sky-500/20 border border-sky-400/50 text-[11px] font-extrabold text-sky-200 tabular-nums pointer-events-none"
                          >
                            +{waterDeltaChip.ml} ml
                          </span>
                        )}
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
                          <div key={dm.id} data-ouro={dm.ouro || undefined} className="space-y-1">
                            <div className="flex items-center justify-between gap-1 text-[11px] tabular-nums">
                              <span className="inline-flex items-center gap-1.5 font-semibold text-zinc-200 apx-wrap">
                                <IconEl className={'w-3.5 h-3.5 shrink-0 ' + dm.iconColor} />
                                <span className="apx-wrap">{dm.label}</span>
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

            <QuickWaterLog ctx={ctx} />

            <WaterGoalEditor state={state} setState={setState} triggerToast={triggerToast} calorieGoalSafe={calorieGoalSafe} />

            <div id="section-water-log" className="scroll-mt-20"><QuickDrinksSection ctx={ctx} /></div>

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
                    const tint = /^#[0-9a-fA-F]{6}$/.test(String(log.color || '')) ? corDeRegistro(log.color, tema) : corDeRegistro('#38BDF8', tema);
                    return (
                      <div
                        key={log.id}
                        id={'item-water-' + log.id}
                        className="bg-zinc-950/80 border border-zinc-800/70 rounded-2xl pl-2.5 pr-1 py-2 flex items-center gap-3"
                      >
                        <div
                          className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                          style={{ backgroundColor: tint + '22', border: '1px solid ' + tint + '44' }}
                        >
                          <DrinkIcon iconId={log.icon} className="w-5 h-5" color={tint} />
                        </div>

                        <div className="flex-1 min-w-0">
                          <span className="text-sm font-semibold text-zinc-100 apx-wrap block leading-5">{log.name}</span>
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
  const recommendedWater = recommendedWaterForWeight(weight);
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
          <p className="text-[11px] text-zinc-400 tabular-nums apx-wrap">
            Água {formatVolumeLabel(state.waterGoal)} • Açúcar {curSugar || autoSugar} g • Cafeína {curCaffeine || autoCaffeine} mg
          </p>
        </div>
        <button
          type="button"
          onClick={openEditor}
          className="text-[11px] font-bold px-2.5 py-1 rounded-full border flex items-center gap-1 shrink-0 bg-zinc-900 text-sky-300 border-zinc-800"
        >
          <Pencil className="w-3 h-3" />
          <span>Editar médias</span>
        </button>
      </div>

      <BottomSheet open={open} onClose={() => setOpen(false)} title="Editar médias" subtitle="Meta de água e limites de açúcar e cafeína" maxWidthClass="max-w-sm">
        <div className="space-y-2.5">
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
              <span data-ouro className="text-[10px] font-bold text-rose-300 block mb-1">Açúcar (g)</span>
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
      </BottomSheet>
    </section>
  );
}
