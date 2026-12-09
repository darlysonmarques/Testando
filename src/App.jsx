import React, { useState, useRef, useEffect } from 'react';
import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import { logSoft } from './log.js';
import { randSuffix, uniqueNotiId } from './ids.js';
import { quarantineCorruptState, loadAudioMap, applyAudioMap, scheduleSave, serializeState, compressImageToDataUrl } from './storage.js';
import { SlidersHorizontal, Pencil, HelpCircle, Calendar, Sparkles, BellRing, Check, VolumeX, Volume2, X, ChevronDown, ChevronLeft, ChevronRight, Trash2, Dumbbell, Search, ArrowLeft, Footprints, Trophy, BarChart3, Settings, ListChecks, Package, History, CheckCircle2, Clock, AlertCircle, Sun, Moon, Bell, ChevronUp, MoreVertical, Repeat, Play, Share2, ShieldCheck, Flame, Utensils, AlarmClock, BookOpen, Pause, RotateCcw, Scale, Star, User } from 'lucide-react';
import { AMBIENT_SOUNDS, BIRTHDAY_NOTIF_ID, CALORIE_PHASES, CARDIO_FREQUENCY_OPTIONS, COMMON_FOODS_100G, DAYS_SHORT, DEFAULT_DRINK_PRESETS, DEFAULT_MEAL_PRESETS, DEFAULT_REST_PRESETS, DRINK_ICONS, MAX_DRINK_ML, MAX_MEAL_KCAL, MAX_REMINDER_MIN, MAX_REST_SEC, MEAL_ICONS, METABOLISM_RATE_OPTIONS, MIN_DRINK_ML, MIN_MEAL_KCAL, MIN_REMINDER_MIN, MIN_REST_SEC, MONTHS_PT, SELFCARE_CATEGORIES, SELFCARE_NOTIF_BASE_ID, SELFCARE_PERIODS, SELFCARE_PRODUCT_TYPES, STORAGE_KEY, WORKOUT_FREQUENCY_OPTIONS } from './data/constants.js';
import { applyBirthDateSlashMask, applyGenericDateMask, calculateAgeFromBirthDate, clampAge, clampCalorieGoal, clampHeightCm, clampRange, clampWaterGoal, clampWeightKg, formatIntervalLabel, formatIsoBirthDateToBr, formatIsoGenericDateToBr, formatShortDatePt, getTodayKey, normalizeProfileGender, parseBrBirthDateToIso, parseBrGenericDateToIso } from './utils/dates.js';
import { DEFAULT_ALARMS, DEFAULT_STATE } from './data/defaultState.js';
import { computeCalculatedPhaseTargets, estimateDrinkMetrics, estimateMacrosForEntry, getBmiCalorieGuidance } from './utils/nutrition.js';
import { NativeAlarm } from './native.js';
import { evaluateSelfCareItemForDate, getBirthdayInfoForDate, getProductAlertInfo, getSelfCareRoutineNotifIds, normalizeSelfCarePeriod, normalizeSelfCareSteps, playSelfCareCompleteSound, playSelfCareStepSound } from './utils/selfcare.js';
import { buildHydrationTriggerTimestamps, getNextAlarmOccurrence } from './utils/alarms.js';
import { backfillWorkoutLogDates, buildDefaultSetsFromConfig, createExerciseItem, getCardioLogsForDate, getPlannedRoutinesForDate, getEffectiveWaterGoal, getTrainingDayAdjust, getTrainingDayBonuses, getWorkoutLogsForDate, getWorkoutRoutineCategoryMeta, isRoutineDoneInLogs, isTrainingDay, normalizeRoutineWeekDays, normalizeWorkoutRoutineCategory } from './utils/workout.js';
import { FinanceCategoryIcon, PriorityEmblemIcon, renderSelfCareProductIcon } from './components/icons.jsx';
import { GamesErrorBoundary, GamesHubModal } from './games/GamesHub.jsx';
import ProfileTab from './tabs/ProfileTab.jsx';
import AlarmsTab from './tabs/AlarmsTab.jsx';
import WorkoutTab from './tabs/WorkoutTab.jsx';
import NutritionTab from './tabs/NutritionTab.jsx';
import TodayTab from './tabs/TodayTab.jsx';

export default function App() {
  const [state, setState] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        const todayKey = getTodayKey();
        const isNewStepDay = parsed.lastStepDate && parsed.lastStepDate !== todayKey;
        const isNewWaterDay = parsed.waterDate && parsed.waterDate !== todayKey;
        const isNewCalorieDay = parsed.calorieDate && parsed.calorieDate !== todayKey;
        const routines = (Array.isArray(parsed.routines) ? parsed.routines : []).map((r) =>
          r && typeof r === 'object' ? { ...r, weekDays: normalizeRoutineWeekDays(r) } : r
        );
        const selectedRoutineId = routines.some((r) => r.id === parsed.selectedRoutineId)
          ? parsed.selectedRoutineId
          : routines[0]?.id || null;
        const workoutCount = Number.isFinite(Number(parsed.workoutCount)) ? Number(parsed.workoutCount) : 0;
        const exerciseHistory =
          parsed.exerciseHistory && typeof parsed.exerciseHistory === 'object'
            ? parsed.exerciseHistory
            : {};
        // Registros antigos não tinham a data gravada: ela é recuperada uma vez do id e gravada de forma explícita.
        const workoutLogs = backfillWorkoutLogDates(parsed.workoutLogs);

        const restPresets =
          Array.isArray(parsed.restPresets) && parsed.restPresets.length > 0
            ? parsed.restPresets.map((n) => clampRange(Number(n), MIN_REST_SEC, MAX_REST_SEC, 60))
            : DEFAULT_REST_PRESETS;
        const defaultRest = clampRange(
          Number(parsed.restDefaultSeconds),
          MIN_REST_SEC,
          MAX_REST_SEC,
          restPresets[2] || 90
        );

        const rawBirthDate = String(parsed.profile?.birthDate ?? '').trim();
        const hasValidIsoBirthDate = /^\d{4}-\d{2}-\d{2}$/.test(rawBirthDate);
        const isLegacyUntouchedDefault =
          hasValidIsoBirthDate &&
          rawBirthDate === '2005-06-11' &&
          parsed.profile?.birthDateUserSet !== true;
        const cleanBirthDate =
          hasValidIsoBirthDate && !isLegacyUntouchedDefault ? rawBirthDate : '';
        const cleanBirthDateUserSet = Boolean(cleanBirthDate);
        const cleanAge = cleanBirthDate
          ? calculateAgeFromBirthDate(
              cleanBirthDate,
              parsed.profile?.age ?? 0
            )
          : parsed.profile?.birthDateUserSet === false &&
            (parsed.profile?.age === undefined || parsed.profile?.age === 0 || parsed.profile?.age === DEFAULT_STATE.profile.age)
          ? 0
          : Number(parsed.profile?.age) === 0
          ? 0
          : clampAge(parsed.profile?.age ?? 0);
        const cleanGender = normalizeProfileGender(parsed.profile?.gender);
        const cleanHeight = clampHeightCm(parsed.profile?.height ?? DEFAULT_STATE.profile.height, 171);
        const cleanWeight = clampWeightKg(parsed.profile?.weight ?? DEFAULT_STATE.profile.weight);
        const wFreq = parsed.workoutFreq || DEFAULT_STATE.workoutFreq;
        const cFreq = parsed.cardioFreq || DEFAULT_STATE.cardioFreq;
        const mRate = parsed.metabolismRate || DEFAULT_STATE.metabolismRate;
        const computedTargets = computeCalculatedPhaseTargets({
          weightKg: cleanWeight,
          heightCm: cleanHeight,
          age: cleanAge,
          gender: cleanGender,
          workoutFreq: wFreq,
          cardioFreq: cFreq,
          metabolismRate: mRate
        });
        const overrides = {
          cutting: Boolean(parsed.customPhaseOverrides?.cutting),
          maintenance: Boolean(parsed.customPhaseOverrides?.maintenance),
          bulking: Boolean(parsed.customPhaseOverrides?.bulking)
        };
        const savedTargets = parsed.phaseCalorieTargets || {};
        const mergedTargets = {
          cutting: overrides.cutting
            ? clampCalorieGoal(savedTargets.cutting ?? computedTargets.cutting)
            : computedTargets.cutting,
          maintenance: overrides.maintenance
            ? clampCalorieGoal(savedTargets.maintenance ?? computedTargets.maintenance)
            : computedTargets.maintenance,
          bulking: overrides.bulking
            ? clampCalorieGoal(savedTargets.bulking ?? computedTargets.bulking)
            : computedTargets.bulking
        };

        return {
          ...DEFAULT_STATE,
          ...parsed,
          subscriptions: Array.isArray(parsed.subscriptions) ? parsed.subscriptions : [],
          selfCareItems: Array.isArray(parsed.selfCareItems) ? parsed.selfCareItems : [],
          selfCareProducts: Array.isArray(parsed.selfCareProducts) ? parsed.selfCareProducts : [],
          selfCareLogs:
            parsed.selfCareLogs && typeof parsed.selfCareLogs === 'object'
              ? parsed.selfCareLogs
              : {},
          selfCareStepLogs:
            parsed.selfCareStepLogs && typeof parsed.selfCareStepLogs === 'object'
              ? parsed.selfCareStepLogs
              : {},
          dayHistory:
            parsed.dayHistory && typeof parsed.dayHistory === 'object' && !Array.isArray(parsed.dayHistory)
              ? parsed.dayHistory
              : {},
          trainingDayAdjust: {
            ...DEFAULT_STATE.trainingDayAdjust,
            ...(parsed.trainingDayAdjust && typeof parsed.trainingDayAdjust === 'object' ? parsed.trainingDayAdjust : {})
          },
          subscriptionsIncludeInMonth: parsed.subscriptionsIncludeInMonth === undefined ? true : Boolean(parsed.subscriptionsIncludeInMonth),
          waterGoal: clampWaterGoal(parsed.waterGoal ?? DEFAULT_STATE.waterGoal),
          waterDate: todayKey,
          waterLogs: isNewWaterDay ? [] : Array.isArray(parsed.waterLogs) ? parsed.waterLogs : [],
          drinkPresets:
            Array.isArray(parsed.drinkPresets) && parsed.drinkPresets.length > 0
              ? parsed.drinkPresets
              : DEFAULT_DRINK_PRESETS,
          calorieGoal: clampCalorieGoal(parsed.calorieGoal ?? DEFAULT_STATE.calorieGoal),
          caloriePhase: parsed.caloriePhase || 'maintenance',
          workoutFreq: wFreq,
          cardioFreq: cFreq,
          metabolismRate: mRate,
          phaseCalorieTargets: mergedTargets,
          customPhaseOverrides: overrides,
          calorieDate: todayKey,
          calorieLogs: isNewCalorieDay
            ? []
            : Array.isArray(parsed.calorieLogs)
            ? parsed.calorieLogs
            : [],
          intermittentFasting: {
            ...DEFAULT_STATE.intermittentFasting,
            ...(parsed.intermittentFasting && typeof parsed.intermittentFasting === 'object'
              ? parsed.intermittentFasting
              : {}),
            customFastHours: clampRange(
              Number(parsed.intermittentFasting?.customFastHours),
              1,
              23,
              16
            ),
            completedDates: Array.isArray(parsed.intermittentFasting?.completedDates)
              ? parsed.intermittentFasting.completedDates
              : []
          },
          mealPresets:
            Array.isArray(parsed.mealPresets) && parsed.mealPresets.length > 0
              ? parsed.mealPresets
              : DEFAULT_MEAL_PRESETS,
          hydrationReminder: {
            ...DEFAULT_STATE.hydrationReminder,
            ...(parsed.hydrationReminder || {}),
            intervalMinutes: clampRange(
              Number(parsed.hydrationReminder?.intervalMinutes),
              MIN_REMINDER_MIN,
              MAX_REMINDER_MIN,
              60
            ),
            customTimes: Array.isArray(parsed.hydrationReminder?.customTimes)
              ? parsed.hydrationReminder.customTimes
              : DEFAULT_STATE.hydrationReminder.customTimes
          },
          ambientSound: {
            ...DEFAULT_STATE.ambientSound,
            ...(parsed.ambientSound || {}),
            volumeLevel: clampRange(
              Number(parsed.ambientSound?.volumeLevel) || 2,
              1,
              5,
              2
            )
          },
          restPresets,
          restDefaultSeconds: defaultRest,
          steps: isNewStepDay ? 0 : Number(parsed.steps) || 0,
          lastStepDate: todayKey,
          stepsHistory: (() => {
            const rawHist =
              parsed.stepsHistory && typeof parsed.stepsHistory === 'object'
                ? { ...parsed.stepsHistory }
                : {};
            if (isNewStepDay && parsed.lastStepDate && Number(parsed.steps) > 0) {
              rawHist[parsed.lastStepDate] = Math.max(
                Number(rawHist[parsed.lastStepDate]) || 0,
                Number(parsed.steps) || 0
              );
            } else if (!isNewStepDay && Number(parsed.steps) > 0) {
              rawHist[todayKey] = Math.max(
                Number(rawHist[todayKey]) || 0,
                Number(parsed.steps) || 0
              );
            }
            return rawHist;
          })(),
          userExercises: Array.isArray(parsed.userExercises) ? parsed.userExercises : [],
          routines,
          selectedRoutineId,
          workoutCount,
          exerciseHistory,
          workoutLogs,
          alarms: (parsed.alarms || DEFAULT_ALARMS).map((a, idx) => ({
            ...a,
            notiId: a.notiId || 1000 + idx + 1,
            scheduleMode: a.scheduleMode || 'weekly',
            specificDates: Array.isArray(a.specificDates) ? a.specificDates : []
          })),
          profile: {
            ...DEFAULT_STATE.profile,
            ...(parsed.profile || {}),
            age: cleanAge,
            birthDate: cleanBirthDate,
            birthDateUserSet: cleanBirthDateUserSet,
            gender: cleanGender,
            height: cleanHeight,
            weight: cleanWeight
          }
        };
      }
    } catch (e) {
      console.error('Erro ao carregar dados:', e);
      // Preserva o texto original para não ser sobrescrito pelo próximo salvamento
      quarantineCorruptState(STORAGE_KEY);
    }
    return DEFAULT_STATE;
  });

  const [activeTab, setActiveTab] = useState('today');
  const [workoutSubTab, setWorkoutSubTab] = useState('workout'); // 'workout' | 'cardio' | 'history'
  const [cardioTypeDraft, setCardioTypeDraft] = useState('Corrida');
  const [cardioIntensityDraft, setCardioIntensityDraft] = useState('Moderado');
  const [cardioDurationMinDraft, setCardioDurationMinDraft] = useState('30');
  const [cardioDistanceKmDraft, setCardioDistanceKmDraft] = useState('4.5');
  const [cardioCustomKcalDraft, setCardioCustomKcalDraft] = useState('');
  const [showCardioFormCard, setShowCardioFormCard] = useState(true);
  const [showCardioHistoryCard, setShowCardioHistoryCard] = useState(true);
  const [cardioLiveNowTs, setCardioLiveNowTs] = useState(() => Date.now());
  const [editingCardioTemplateId, setEditingCardioTemplateId] = useState(null);
  const [cardioTemplateLabelDraft, setCardioTemplateLabelDraft] = useState('');
  const [historySelectedDateKey, setHistorySelectedDateKey] = useState(() => getTodayKey());
  const [historyFilterType, setHistoryFilterType] = useState('all'); // 'all' | 'workout' | 'cardio'
  const [activeSession, setActiveSession] = useState(null);
  const [swipedSessionSetId, setSwipedSessionSetId] = useState(null);
  const [showSessionSetLegend, setShowSessionSetLegend] = useState(false);
  const [showWorkoutCompare, setShowWorkoutCompare] = useState(false);
  const [compareBaseLogId, setCompareBaseLogId] = useState('');
  const [compareTargetLogId, setCompareTargetLogId] = useState('');
  const sessionSetSwipeRef = React.useRef({ setId: null, startX: 0, startY: 0 }); // { routineId, routineName, routineFocus, startedAt, elapsedSeconds, minimized, activeRestSetId, exercises }
  const [workoutCelebration, setWorkoutCelebration] = useState(null);
  const [rirDrafts, setRirDrafts] = useState({}); // { [setId]: string }
  const [inlineRestEditingSetId, setInlineRestEditingSetId] = useState(null);
  const [inlineRestDraft, setInlineRestDraft] = useState('90');
  const [nutritionSubTab, setNutritionSubTab] = useState('calories');
  const [toast, setToast] = useState(null);
  const [ringingAlarm, setRingingAlarm] = useState(null);
  const [soundMuted, setSoundMuted] = useState(false);
  const [hydrationPopup, setHydrationPopup] = useState(null);

  const [ageDraft, setAgeDraft] = useState(() => String(state.profile.age));
  const [birthDateTextDraft, setBirthDateTextDraft] = useState(() =>
    state.profile.birthDate ? formatIsoBirthDateToBr(state.profile.birthDate) : ''
  );
  const [heightDraft, setHeightDraft] = useState(() => String(state.profile.height));
  const [weightDraft, setWeightDraft] = useState(() => String(state.profile.weight));
  const [waterGoalDraft, setWaterGoalDraft] = useState(() => String(state.waterGoal));
  const [calorieGoalDraft, setCalorieGoalDraft] = useState(() => String(state.calorieGoal));
  const [customIntervalDraft, setCustomIntervalDraft] = useState(() =>
    String(state.hydrationReminder.intervalMinutes)
  );
  const [customDrinkMlDraft, setCustomDrinkMlDraft] = useState('300');
  const [editPresetMlDraft, setEditPresetMlDraft] = useState('250');
  const [customRestSecDraft, setCustomRestSecDraft] = useState('75');

  const [editingPhaseTargets, setEditingPhaseTargets] = useState(false);
  const [showActivityCalibrator, setShowActivityCalibrator] = useState(false);
  const [showMetabolismHelp, setShowMetabolismHelp] = useState(false);
  const [showRotativeAlarmHelp, setShowRotativeAlarmHelp] = useState(false);
  const [showMacrosHelp, setShowMacrosHelp] = useState(false);
  const [cuttingTargetDraft, setCuttingTargetDraft] = useState(() =>
    String(state.phaseCalorieTargets.cutting)
  );
  const [maintenanceTargetDraft, setMaintenanceTargetDraft] = useState(() =>
    String(state.phaseCalorieTargets.maintenance)
  );
  const [bulkingTargetDraft, setBulkingTargetDraft] = useState(() =>
    String(state.phaseCalorieTargets.bulking)
  );

  const [quickFoodName, setQuickFoodName] = useState('');
  const [foodSearchOpen, setFoodSearchOpen] = useState(false);
  const [foodSearchQuery, setFoodSearchQuery] = useState('');
  const [foodCreatorOpen, setFoodCreatorOpen] = useState(false);
  const [newFoodName, setNewFoodName] = useState('');
  const [newFoodKcal100, setNewFoodKcal100] = useState('');
  const [newFoodGrams, setNewFoodGrams] = useState('100');
  const [quickFoodMode, setQuickFoodMode] = useState('grams');
  const [quickFoodGramsDraft, setQuickFoodGramsDraft] = useState('');
  const [quickFoodKcal100Draft, setQuickFoodKcal100Draft] = useState('');
  const [quickFoodKcalDraft, setQuickFoodKcalDraft] = useState('');

  const [showCustomMealForm, setShowCustomMealForm] = useState(false);
  const [customMealName, setCustomMealName] = useState('');
  const [customMealInputMode, setCustomMealInputMode] = useState('grams');
  const [customMealGramsDraft, setCustomMealGramsDraft] = useState('200');
  const [customMealKcal100Draft, setCustomMealKcal100Draft] = useState('175');
  const [customMealKcalDraft, setCustomMealKcalDraft] = useState('350');
  const [customMealIcon, setCustomMealIcon] = useState('meal');
  const [customMealColor, setCustomMealColor] = useState('#FB923C');
  const [onlyFavoriteMeals, setOnlyFavoriteMeals] = useState(false);

  const [editingMealPresetId, setEditingMealPresetId] = useState(null);
  const [editMealName, setEditMealName] = useState('');
  const [editMealInputMode, setEditMealInputMode] = useState('kcal');
  const [editMealGramsDraft, setEditMealGramsDraft] = useState('200');
  const [editMealKcal100Draft, setEditMealKcal100Draft] = useState('150');
  const [editMealKcalDraft, setEditMealKcalDraft] = useState('300');
  const [editMealIcon, setEditMealIcon] = useState('meal');
  const [editMealColor, setEditMealColor] = useState('#FB923C');

  const [showAmbientPanel, setShowAmbientPanel] = useState(false);
  const [showSelfCarePanel, setShowSelfCarePanel] = useState(false);
  const [showUpcomingSelfCare, setShowUpcomingSelfCare] = useState(false);
  const [dismissedBirthdayDateKey, setDismissedBirthdayDateKey] = useState('');
  const [selfCareModuleOpen, setSelfCareModuleOpen] = useState(false);
  const [stepsModuleOpen, setStepsModuleOpen] = useState(false);
  const [stepsSubTab, setStepsSubTab] = useState('overview'); // 'overview' | 'history' | 'goals'
  const [stepsGoalDraft, setStepsGoalDraft] = useState(() => String(state.stepsGoal || 8000));
  const [stepsManualAddDraft, setStepsManualAddDraft] = useState('500');
  const [stepsManualMode, setStepsManualMode] = useState('steps');
  const [stepsManualKmDraft, setStepsManualKmDraft] = useState('1.0');
  const [stepsPerKmAvgDraft, setStepsPerKmAvgDraft] = useState(() => {
    try {
      const saved = Number(localStorage.getItem('apexpulse_steps_per_km_v1'));
      if (saved >= 500 && saved <= 3000) return String(Math.round(saved));
    } catch {}
    return '1300';
  });
  const [stepsHistoryMonth, setStepsHistoryMonth] = useState(() => {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() };
  });
  const [stepsSelectedDayKey, setStepsSelectedDayKey] = useState(() => getTodayKey());
  const [selfCareSubTab, setSelfCareSubTab] = useState('routines');
  const [selfCareConsistencyMonth, setSelfCareConsistencyMonth] = useState(() => {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() };
  });
  const [selfCareConsistencySelectedDay, setSelfCareConsistencySelectedDay] = useState(() => getTodayKey());
  const [showFastingPanel, setShowFastingPanel] = useState(false);
  const fastingCardRef = useRef(null);
  const [fastingCustomHoursDraft, setFastingCustomHoursDraft] = useState(() =>
    String(state.intermittentFasting?.customFastHours || 16)
  );
  const [fastingNowMs, setFastingNowMs] = useState(() => Date.now());
  const [selfCareTimeDraft, setSelfCareTimeDraft] = useState('');
  const [selfCareStepsListDraft, setSelfCareStepsListDraft] = useState([]);
  const [selfCareCustomStepDraft, setSelfCareCustomStepDraft] = useState('');
  const [selfCareMenuOpenId, setSelfCareMenuOpenId] = useState(null);
  const [selfCareProductIdDraft, setSelfCareProductIdDraft] = useState('');
  const [selfCareConsumeAmtDraft, setSelfCareConsumeAmtDraft] = useState('');
  const [selfCarePausedDraft, setSelfCarePausedDraft] = useState(false);
  const [selfCareReminderDraft, setSelfCareReminderDraft] = useState(false);
  const [showSelfCareProductForm, setShowSelfCareProductForm] = useState(false);
  const [editingSelfCareProductId, setEditingSelfCareProductId] = useState(null);
  const [scProdNameDraft, setScProdNameDraft] = useState('');
  const [scProdBrandDraft, setScProdBrandDraft] = useState('');
  const [scProdCatDraft, setScProdCatDraft] = useState('skincare');
  const [scProdIconTypeDraft, setScProdIconTypeDraft] = useState('serum');
  const [scProdQtyDraft, setScProdQtyDraft] = useState('100');
  const [scProdUnitDraft, setScProdUnitDraft] = useState('ml');
  const [scProdMinQtyDraft, setScProdMinQtyDraft] = useState('20');
  const [scProdPriceDraft, setScProdPriceDraft] = useState('');
  const [scProdAddToFinanceDraft, setScProdAddToFinanceDraft] = useState(false);
  const [scProdFinanceRecurringDraft, setScProdFinanceRecurringDraft] = useState(false);
  const [scProdOpenedDraft, setScProdOpenedDraft] = useState('');
  const [scProdExpiryDraft, setScProdExpiryDraft] = useState('');
  const [scProdPaoDraft, setScProdPaoDraft] = useState('');
  const [scProdNoteDraft, setScProdNoteDraft] = useState('');
  const [selfCareNoteFilter, setSelfCareNoteFilter] = useState('');
  const [showSelfCareManager, setShowSelfCareManager] = useState(false);
  const [selfCareCategoryFilter, setSelfCareCategoryFilter] = useState('all');
  const [editingSelfCareId, setEditingSelfCareId] = useState(null);
  const [selfCareTitleDraft, setSelfCareTitleDraft] = useState('');
  const [selfCareCategoryDraft, setSelfCareCategoryDraft] = useState('skincare');
  const [selfCarePeriodDraft, setSelfCarePeriodDraft] = useState('morning');
  const [selfCareNoteDraft, setSelfCareNoteDraft] = useState('');
  const [selfCareFreqTypeDraft, setSelfCareFreqTypeDraft] = useState('daily');
  const [selfCareWeekDaysDraft, setSelfCareWeekDaysDraft] = useState([1, 3, 5]);
  const [selfCareCycleOnDraft, setSelfCareCycleOnDraft] = useState('1');
  const [selfCareCycleOffDraft, setSelfCareCycleOffDraft] = useState('2');
  const [selfCareCycleStartDraft, setSelfCareCycleStartDraft] = useState(() => getTodayKey());
  const [showAppSettingsPanel, setShowAppSettingsPanel] = useState(false);
  const [storageInfo, setStorageInfo] = useState({
    webBytes: 0,
    appDataBytes: 0,
    cacheBytes: 0,
    totalBytes: 0
  });
  const [storageJustUpdated, setStorageJustUpdated] = useState(false);

  const formatBytesReadable = (bytesVal) => {
    const n = Math.max(0, Number(bytesVal) || 0);
    if (n < 1024) return `${n} B`;
    if (n < 1024 * 1024) return `${(n / 1024).toFixed(1).replace('.', ',')} KB`;
    return `${(n / (1024 * 1024)).toFixed(2).replace('.', ',')} MB`;
  };

  const refreshStorageUsage = async (showFeedback = false) => {
    let webBytes = 0;
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        for (let i = 0; i < window.localStorage.length; i++) {
          const k = window.localStorage.key(i) || '';
          const v = window.localStorage.getItem(k) || '';
          webBytes += (k.length + v.length) * 2;
        }
      }
    } catch {}

    let appDataBytes = 0;
    let cacheBytes = 0;
    try {
      if (NativeAlarm && typeof NativeAlarm.getStorageBreakdown === 'function') {
        const res = await NativeAlarm.getStorageBreakdown();
        appDataBytes = Number(res?.appDataBytes) || 0;
        cacheBytes = Number(res?.cacheBytes) || 0;
      }
    } catch (e) { logSoft('storage-breakdown', e); }

    setStorageInfo({
      webBytes,
      appDataBytes,
      cacheBytes,
      totalBytes: webBytes + appDataBytes + cacheBytes
    });

    if (showFeedback) {
      setStorageJustUpdated(true);
      setTimeout(() => setStorageJustUpdated(false), 1100);
    }
  };

  useEffect(() => {
    if (showAppSettingsPanel) {
      refreshStorageUsage();
    }
  }, [showAppSettingsPanel]);
  const [showPermissionsDrawer, setShowPermissionsDrawer] = useState(false);
  const [refreshingPerms, setRefreshingPerms] = useState(false);
  const [sharingWorkoutId, setSharingWorkoutId] = useState(null);
  const [workoutSharePreviewLog, setWorkoutSharePreviewLog] = useState(null);
  const [workoutShareAnimTick, setWorkoutShareAnimTick] = useState(0);
  const [sharingAnimatedVideo, setSharingAnimatedVideo] = useState(false);
  const [todaySubTab, setTodaySubTab] = useState('overview'); // 'overview' | 'finance'
  const [financePrivacy, setFinancePrivacy] = useState(false);
  const [editingFinanceBalance, setEditingFinanceBalance] = useState(false);
  const [todoTitle, setTodoTitle] = useState('');
  const [todoCategory, setTodoCategory] = useState('estudos'); // 'estudos' | 'treino' | 'pessoal' | 'projetos'
  const [todoPriority, setTodoPriority] = useState('high'); // 'high' | 'medium' | 'low'
  const [todoDueMode, setTodoDueMode] = useState('today'); // 'today' | 'tomorrow' | 'custom' | 'none'
  const [todoCustomDate, setTodoCustomDate] = useState(() => getTodayKey());
  const [todoRepeat, setTodoRepeat] = useState('none'); // 'none' | 'daily' | 'weekdays' | 'weekly'
  const [todoSubtaskDraft, setTodoSubtaskDraft] = useState('');
  const [todoDraftSubtasks, setTodoDraftSubtasks] = useState([]);
  const [todoViewFilter, setTodoViewFilter] = useState('today'); // 'today' | 'all' | 'pending' | 'done'
  const [todoAreaFilter, setTodoAreaFilter] = useState('all');
  const [todoPriorityFilter, setTodoPriorityFilter] = useState('all');
  const [todoSearchQuery, setTodoSearchQuery] = useState('');
  const [expandedTodoId, setExpandedTodoId] = useState(null);
  const [inlineSubtaskInput, setInlineSubtaskInput] = useState('');
  const [todoDueTime, setTodoDueTime] = useState('');
  const [todoAlarmEnabled, setTodoAlarmEnabled] = useState(false);
  const [alarmConflictWarning, setAlarmConflictWarning] = useState(null);
  const [redConflictCard, setRedConflictCard] = useState(null);
  const [editingTodoId, setEditingTodoId] = useState(null);
  const [editTodoTitle, setEditTodoTitle] = useState('');
  const [editTodoArea, setEditTodoArea] = useState('estudos');
  const [editTodoPriority, setEditTodoPriority] = useState('medium');
  const [editTodoDueMode, setEditTodoDueMode] = useState('today');
  const [editTodoCustomDate, setEditTodoCustomDate] = useState(() => getTodayKey());
  const [editTodoDueTime, setEditTodoDueTime] = useState('');
  const [editTodoRepeat, setEditTodoRepeat] = useState('none');
  const [editTodoAlarmEnabled, setEditTodoAlarmEnabled] = useState(false);
  const [editTodoSubtasks, setEditTodoSubtasks] = useState([]);
  const [editTodoSubtaskDraft, setEditTodoSubtaskDraft] = useState('');
  const [dismissedAlarmKey, setDismissedAlarmKey] = useState('');
  // Refs com o valor mais recente: efeitos que rodam só na montagem ([]) não enxergam o state atual.
  const latestStateRef = useRef(state);
  latestStateRef.current = state;
  const dismissedAlarmKeyRef = useRef(dismissedAlarmKey);
  dismissedAlarmKeyRef.current = dismissedAlarmKey;
  const [tasksSectionMode, setTasksSectionMode] = useState('tasks'); // 'tasks' | 'notes'
  const [noteTitle, setNoteTitle] = useState('');
  const [noteContent, setNoteContent] = useState('');
  const [noteArea, setNoteArea] = useState('estudos');
  const [noteSearchQuery, setNoteSearchQuery] = useState('');
  const [noteAreaFilter, setNoteAreaFilter] = useState('all');
  const [activeNoteId, setActiveNoteId] = useState(null);
  const [editingNoteId, setEditingNoteId] = useState(null);
  const [editNoteTitle, setEditNoteTitle] = useState('');
  const [editNoteContent, setEditNoteContent] = useState('');
  const [editNoteArea, setEditNoteArea] = useState('estudos');
  const [recTitle, setRecTitle] = useState('');
  const [recArea, setRecArea] = useState('estudos');
  const [isRecordingVoice, setIsRecordingVoice] = useState(false);
  const [isPausedVoice, setIsPausedVoice] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [playingRecId, setPlayingRecId] = useState(null);
  const [activeAudioRecId, setActiveAudioRecId] = useState(null);
  const [audioCurrentSec, setAudioCurrentSec] = useState(0);
  const [audioDurationSec, setAudioDurationSec] = useState(0);
  const [editingRecId, setEditingRecId] = useState(null);
  const [editingRecTitleText, setEditingRecTitleText] = useState('');
  const [playbackRate, setPlaybackRate] = useState(1);
  const [recSearchQuery, setRecSearchQuery] = useState('');
  const [recAreaFilter, setRecAreaFilter] = useState('all');
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const audioPlayerRef = useRef(null);
  const [appLocked, setAppLocked] = useState(() => {
    try {
      const raw = localStorage.getItem('apexpulse_v69_state');
      if (!raw) return false;
      const parsed = JSON.parse(raw);
      const lockCfg = parsed && parsed.securityLock ? parsed.securityLock : { enabled: false, timeoutSeconds: 60 };
      if (!lockCfg.enabled) return false;
      const pendingFlag = localStorage.getItem('apexpulse_lock_pending') === '1';
      const lastTs = Number(localStorage.getItem('apexpulse_last_bg_at') || '0');
      const elapsedSec = lastTs > 0 ? Math.floor((Date.now() - lastTs) / 1000) : Number(lockCfg.timeoutSeconds || 0);
      return pendingFlag || elapsedSec >= Number(lockCfg.timeoutSeconds || 0);
    } catch (e) {
      return false;
    }
  });
  const [unlockErrorMsg, setUnlockErrorMsg] = useState('');
  const lastBgTimeRef = useRef(Number(localStorage.getItem('apexpulse_last_bg_at') || Date.now()));
  const [onboardingStep, setOnboardingStep] = useState(1);
  const [onboardingGender, setOnboardingGender] = useState(() => normalizeProfileGender(state.profile?.gender));
  const [onboardingBirthDate, setOnboardingBirthDate] = useState(
    () => state.profile?.birthDate || ''
  );
  const [onboardingBirthDateText, setOnboardingBirthDateText] = useState(() =>
    state.profile?.birthDate ? formatIsoBirthDateToBr(state.profile.birthDate) : ''
  );
  const [onboardingHeight, setOnboardingHeight] = useState(() => String(state.profile?.height ?? 171));
  const [onboardingAge, setOnboardingAge] = useState(() => String(state.profile?.age ?? 21));
  const [onboardingWeight, setOnboardingWeight] = useState(() => String(state.profile?.weight ?? 68));
  const [onboardingMetabolism, setOnboardingMetabolism] = useState(() => state.metabolismRate || 'normal');
  const [onboardingWorkoutFreq, setOnboardingWorkoutFreq] = useState(() => state.workoutFreq || 'moderate');
  const [onboardingCardioFreq, setOnboardingCardioFreq] = useState(() => state.cardioFreq || 'none');
  const [financeMonthFilter, setFinanceMonthFilter] = useState(() => getTodayKey().slice(0, 7));
  const [financeTypeFilter, setFinanceTypeFilter] = useState('all'); // 'all' | 'expense' | 'income'
  const [financePriorityFilter, setFinancePriorityFilter] = useState('all'); // 'all' | 'high' | 'medium' | 'low'
  const [financeKind, setFinanceKind] = useState('expense'); // 'expense' | 'income'
  const [financeAmount, setFinanceAmount] = useState('');
  const [financeTitle, setFinanceTitle] = useState('');
  const [financeExpenseType, setFinanceExpenseType] = useState('essencial'); // 'essencial' | 'rotina' | 'objetivo'
  const [financePriority, setFinancePriority] = useState('high'); // 'high' | 'medium' | 'low'
  const [financeRecurring, setFinanceRecurring] = useState(false);
  const [financeDueDate, setFinanceDueDate] = useState('');
  const [financeAlarmEnabled, setFinanceAlarmEnabled] = useState(false);
  const [financeAlarmTime, setFinanceAlarmTime] = useState('09:00');
  const [financeAlarmAdvance, setFinanceAlarmAdvance] = useState('same_day'); // 'same_day' | '1_day_before'
  const [financeIncomeDate, setFinanceIncomeDate] = useState(() => getTodayKey());
  const [financeIncomeTime, setFinanceIncomeTime] = useState(() => {
    const d = new Date();
    return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
  });
  const [newCategoryOpen, setNewCategoryOpen] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [newCategoryColor, setNewCategoryColor] = useState('cyan');
  const [financeStatusFilter, setFinanceStatusFilter] = useState('all'); // 'all' | 'pending' | 'paid' | 'overdue'
  const [editingFinanceId, setEditingFinanceId] = useState(null);
  const [editFinanceTitle, setEditFinanceTitle] = useState('');
  const [editFinanceAmount, setEditFinanceAmount] = useState('');
  const [editFinanceExpenseType, setEditFinanceExpenseType] = useState('essencial');
  const [editFinancePriority, setEditFinancePriority] = useState('high');
  const [editFinanceDueDate, setEditFinanceDueDate] = useState('');
  const [editFinanceRecurring, setEditFinanceRecurring] = useState(false);
  const [editFinanceAlarmEnabled, setEditFinanceAlarmEnabled] = useState(false);
  const [editFinanceAlarmTime, setEditFinanceAlarmTime] = useState('09:00');
  const [editFinanceAlarmAdvance, setEditFinanceAlarmAdvance] = useState('same_day');
  const [permStatus, setPermStatus] = useState({
    notifications: false,
    exactAlarm: false,
    activity: false,
    overlay: false,
    battery: false,
    fullScreen: true,
    microphone: false,
    lockscreenPerms: false
  });

  const [showScheduleEditor, setShowScheduleEditor] = useState(false);
  const [showBiometricsSection, setShowBiometricsSection] = useState(false);
  const [showNewNoteCard, setShowNewNoteCard] = useState(false);
  const [showNewEntryCard, setShowNewEntryCard] = useState(false);
  const [showSubscriptionsCard, setShowSubscriptionsCard] = useState(false);
  const [showNewTaskCard, setShowNewTaskCard] = useState(false);
  const [showAvatarViewer, setShowAvatarViewer] = useState(false);

  const handleSaveAvatarPhoto = () => {
    const src = state.profile?.avatarUrl;
    if (!src) return;
    try {
      const mimeMatch = String(src).match(/^data:(image\/[a-zA-Z0-9.+-]+);/);
      const ext = mimeMatch && mimeMatch[1] ? mimeMatch[1].split('/')[1].replace('jpeg', 'jpg') : 'png';
      const link = document.createElement('a');
      link.href = src;
      link.download = `ApexPulse-Perfil.${ext}`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      triggerToast('Foto de perfil salva');
    } catch {
      triggerToast('Não foi possível salvar a foto');
    }
  };
  const [showNewSubscriptionForm, setShowNewSubscriptionForm] = useState(false);
  const [subCategoryTab, setSubCategoryTab] = useState('Streaming');
  const [subPresetId, setSubPresetId] = useState('netflix');
  const [subNameDraft, setSubNameDraft] = useState('Netflix');
  const [subAmountDraft, setSubAmountDraft] = useState('');
  const [subDayDraft, setSubDayDraft] = useState('');
  const [subColorDraft, setSubColorDraft] = useState('#E50914');

  const handleSelectSubPreset = (preset) => {
    setSubPresetId(preset.id);
    setSubNameDraft(preset.name);
    setSubColorDraft(preset.color);
  };

  const handleAddSubscription = (e) => {
    if (e && e.preventDefault) e.preventDefault();
    const cleanName = String(subNameDraft || '').trim().slice(0, 20);
    if (!cleanName) return;
    const cleanedVal = String(subAmountDraft || '').replace(',', '.').replace(/[^0-9.]/g, '');
    const parsedVal = Math.min(MAX_SUBSCRIPTION_AMOUNT, parseFloat(cleanedVal));
    if (!Number.isFinite(parsedVal) || parsedVal <= 0) return;
    const parsedDay = String(subDayDraft || '').trim() === '' ? 10 : Math.min(31, Math.max(1, parseInt(String(subDayDraft), 10) || 10));

    const newSub = {
      id: 'sub_' + Date.now() + '_' + randSuffix(6),
      presetId: subCategoryTab === 'Personalizada' ? 'custom' : subPresetId,
      name: cleanName,
      amount: Number(parsedVal.toFixed(2)),
      billingDay: parsedDay,
      color: subColorDraft || '#10B981',
      active: true
    };

    setState((prev) => ({
      ...prev,
      subscriptions: [newSub, ...(Array.isArray(prev.subscriptions) ? prev.subscriptions : [])]
    }));
    setSubAmountDraft('');
    setSubDayDraft('');
    setShowNewSubscriptionForm(false);
  };

  const handleToggleSubscriptionActive = (subId) => {
    setState((prev) => ({
      ...prev,
      subscriptions: (Array.isArray(prev.subscriptions) ? prev.subscriptions : []).map((s) =>
        s.id === subId ? { ...s, active: s.active === false } : s
      )
    }));
  };

  const handleDeleteSubscription = (subId) => {
    setState((prev) => ({
      ...prev,
      subscriptions: (Array.isArray(prev.subscriptions) ? prev.subscriptions : []).filter((s) => s.id !== subId)
    }));
  };

  const [editingSubId, setEditingSubId] = useState(null);
  const [editSubNameDraft, setEditSubNameDraft] = useState('');
  const [editSubAmountDraft, setEditSubAmountDraft] = useState('');
  const [editSubDayDraft, setEditSubDayDraft] = useState('');
  const [financeQuickListKind, setFinanceQuickListKind] = useState(null);
  const [comparedExerciseIds, setComparedExerciseIds] = useState({});

  const handleStartEditSubscription = (sub) => {
    setEditingSubId(sub.id);
    setEditSubNameDraft(String(sub.name || ''));
    setEditSubAmountDraft(String(Number(sub.amount || 0).toFixed(2)).replace('.', ','));
    setEditSubDayDraft(sub.billingDay ? String(sub.billingDay) : '');
  };

  const handleSaveEditSubscription = (subId) => {
    const cleanedVal = String(editSubAmountDraft || '').replace(',', '.').replace(/[^0-9.]/g, '');
    const parsedVal = Math.min(MAX_SUBSCRIPTION_AMOUNT, parseFloat(cleanedVal));
    if (!Number.isFinite(parsedVal) || parsedVal <= 0) return;
    const parsedDay =
      String(editSubDayDraft || '').trim() === ''
        ? 10
        : Math.min(31, Math.max(1, parseInt(String(editSubDayDraft), 10) || 10));

    setState((prev) => ({
      ...prev,
      subscriptions: (Array.isArray(prev.subscriptions) ? prev.subscriptions : []).map((s) => {
        if (s.id !== subId) return s;
        const isCustomSub = s.presetId === 'custom';
        const nextName = isCustomSub
          ? String(editSubNameDraft || '').trim().slice(0, 20) || s.name
          : s.name;
        return {
          ...s,
          name: nextName,
          amount: Number(parsedVal.toFixed(2)),
          billingDay: parsedDay
        };
      })
    }));
    setEditingSubId(null);
  };

  const handleToggleIncludeSubsInMonth = () => {
    setState((prev) => ({
      ...prev,
      subscriptionsIncludeInMonth: !prev.subscriptionsIncludeInMonth
    }));
  };

  const [themeMode, setThemeMode] = useState(() => {
    try {
      const saved = localStorage.getItem('apexpulse_theme_v24');
      if (saved && ['oled', 'soft', 'auto'].includes(saved)) return saved;
      const legacy = localStorage.getItem('apexpulse_night_mode_v1');
      return legacy === 'false' ? 'soft' : 'oled';
    } catch {
      return 'oled';
    }
  });

  const [autoSchedule, setAutoSchedule] = useState(() => {
    try {
      const raw = localStorage.getItem('apexpulse_auto_schedule_v24');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          return {
            softStart: typeof parsed.softStart === 'string' ? parsed.softStart : '06:00',
            softEnd: typeof parsed.softEnd === 'string' ? parsed.softEnd : '18:00',
            oledStart: typeof parsed.oledStart === 'string' ? parsed.oledStart : '18:00',
            oledEnd: typeof parsed.oledEnd === 'string' ? parsed.oledEnd : '06:00'
          };
        }
      }
    } catch {}
    return {
      softStart: '06:00',
      softEnd: '18:00',
      oledStart: '18:00',
      oledEnd: '06:00'
    };
  });

  const [scheduleDraft, setScheduleDraft] = useState(() => ({ ...autoSchedule }));
  const [nowMinutes, setNowMinutes] = useState(() => {
    const d = new Date();
    return d.getHours() * 60 + d.getMinutes();
  });

  useEffect(() => {
    const syncClock = () => {
      const d = new Date();
      setNowMinutes(d.getHours() * 60 + d.getMinutes());
    };
    syncClock();
    const timer = setInterval(syncClock, 15000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!activeSession) return;
    const timer = setInterval(() => {
      setActiveSession((prev) =>
        prev
          ? {
              ...prev,
              elapsedSeconds: Math.max(0, Math.floor((Date.now() - prev.startedAt) / 1000))
            }
          : null
      );
    }, 1000);
    return () => clearInterval(timer);
  }, [Boolean(activeSession)]);

  const parseTimeToMinutes = (hhmm, fallbackMin) => {
    if (typeof hhmm !== 'string') return fallbackMin;
    const parts = hhmm.split(':');
    if (parts.length !== 2) return fallbackMin;
    const h = Number(parts[0]);
    const m = Number(parts[1]);
    if (!Number.isInteger(h) || !Number.isInteger(m) || h < 0 || h > 23 || m < 0 || m > 59) {
      return fallbackMin;
    }
    return h * 60 + m;
  };

  const isMinutesInRange = (currentMin, startMin, endMin) => {
    if (startMin === endMin) return true;
    if (startMin < endMin) {
      return currentMin >= startMin && currentMin < endMin;
    }
    // Intervalo atravessando meia-noite (ex.: 18:00 às 06:00)
    return currentMin >= startMin || currentMin < endMin;
  };

  const softStartMin = parseTimeToMinutes(autoSchedule.softStart, 6 * 60);
  const softEndMin = parseTimeToMinutes(autoSchedule.softEnd, 18 * 60);
  const oledStartMin = parseTimeToMinutes(autoSchedule.oledStart, 18 * 60);
  const oledEndMin = parseTimeToMinutes(autoSchedule.oledEnd, 6 * 60);

  const autoResolvedMode = isMinutesInRange(nowMinutes, softStartMin, softEndMin)
    ? 'soft'
    : isMinutesInRange(nowMinutes, oledStartMin, oledEndMin)
    ? 'oled'
    : 'soft';

  const activeResolvedMode = themeMode === 'auto' ? autoResolvedMode : themeMode;
  const nightMode = activeResolvedMode === 'oled';

  const applyThemeChoice = (nextMode) => {
    setThemeMode(nextMode);
    if (nextMode === 'oled') {
    } else if (nextMode === 'soft') {
    } else {
    }
  };

  const handleSaveSchedule = (e) => {
    e.preventDefault();
    const cleanSchedule = {
      softStart: parseTimeToMinutes(scheduleDraft.softStart, 6 * 60) >= 0 ? scheduleDraft.softStart : '06:00',
      softEnd: parseTimeToMinutes(scheduleDraft.softEnd, 18 * 60) >= 0 ? scheduleDraft.softEnd : '18:00',
      oledStart: parseTimeToMinutes(scheduleDraft.oledStart, 18 * 60) >= 0 ? scheduleDraft.oledStart : '18:00',
      oledEnd: parseTimeToMinutes(scheduleDraft.oledEnd, 6 * 60) >= 0 ? scheduleDraft.oledEnd : '06:00'
    };
    setAutoSchedule(cleanSchedule);
    setScheduleDraft({ ...cleanSchedule });
    setShowScheduleEditor(false);
  };

  const [showCustomDrinkForm, setShowCustomDrinkForm] = useState(false);
  const [customDrinkName, setCustomDrinkName] = useState('');
  const [customDrinkIcon, setCustomDrinkIcon] = useState('water');
  const [customDrinkColor, setCustomDrinkColor] = useState('#38BDF8');

  const [editingPresetId, setEditingPresetId] = useState(null);
  const [editPresetName, setEditPresetName] = useState('');
  const [editPresetIcon, setEditPresetIcon] = useState('water');
  const [editPresetColor, setEditPresetColor] = useState('#38BDF8');

  const [showReminderConfig, setShowReminderConfig] = useState(false);
  const [newReminderTime, setNewReminderTime] = useState('15:30');
  const [onlyFavorites, setOnlyFavorites] = useState(false);

  const [restSeconds, setRestSeconds] = useState(() => state.restDefaultSeconds);
  const [restDuration, setRestDuration] = useState(() => state.restDefaultSeconds);
  const [restActive, setRestActive] = useState(false);
  const [showRestEditor, setShowRestEditor] = useState(false);
  const [editTplNewExMuscleCustomMode, setEditTplNewExMuscleCustomMode] = useState(false);
  const [editTplCustomMuscleIds, setEditTplCustomMuscleIds] = useState({});

  const [showNewRoutineModal, setShowNewRoutineModal] = useState(false);
  const [globalSearchOpen, setGlobalSearchOpen] = useState(false);
  const [globalSearchQuery, setGlobalSearchQuery] = useState('');
  const [globalSearchCategory, setGlobalSearchCategory] = useState('all');
  const [notificationsCenterOpen, setNotificationsCenterOpen] = useState(false);
  const [pendingScrollTarget, setPendingScrollTarget] = useState(null);

  useEffect(() => {
    if (!pendingScrollTarget) return;
    const target = pendingScrollTarget.target;
    const fallback = pendingScrollTarget.fallback || '';
    const runScroll = () => {
      try {
        if (target === 'TOP') {
          window.scrollTo({ top: 0, behavior: 'smooth' });
          return true;
        }
        if (typeof target === 'string') {
          const el = document.getElementById(target) || (fallback ? document.getElementById(fallback) : null);
          if (el) {
            if (target.startsWith('overlay-')) {
              el.scrollTop = 0;
            } else {
              el.scrollIntoView({
                behavior: 'smooth',
                block: target.startsWith('item-') ? 'center' : 'start'
              });
            }
            return true;
          }
        }
      } catch {}
      return false;
    };
    let retryId = null;
    const rafId = requestAnimationFrame(() => {
      setTimeout(() => {
        if (!runScroll()) {
          retryId = setTimeout(runScroll, 180);
        }
      }, 90);
    });
    const clearId = setTimeout(() => {
      setPendingScrollTarget(null);
    }, 450);
    return () => {
      cancelAnimationFrame(rafId);
      if (retryId) clearTimeout(retryId);
      clearTimeout(clearId);
    };
  }, [pendingScrollTarget]);
  const [notificationsFilter, setNotificationsFilter] = useState('all');
  const [showDiaryPanel, setShowDiaryPanel] = useState(false);
  const [diarySubTab, setDiarySubTab] = useState('today'); // 'today' | 'milestones' | 'timeline' | 'retrospective'
  const [diaryRetroPeriod, setDiaryRetroPeriod] = useState('7d'); // '7d' | '30d' | 'month'
  const [diaryDateDraft, setDiaryDateDraft] = useState(() => getTodayKey());
  const [diaryTitleDraft, setDiaryTitleDraft] = useState('');
  const [diaryTextDraft, setDiaryTextDraft] = useState('');
  const [diaryMoodDraft, setDiaryMoodDraft] = useState('focado');
  const [diaryMilestoneDraft, setDiaryMilestoneDraft] = useState(false);
  const [diaryPhotoDraft, setDiaryPhotoDraft] = useState('');
  const [diaryAudioDrafts, setDiaryAudioDrafts] = useState([]); // [{ id, title, durationSec, audioDataUrl, filePath, sourceRecId }]
  const [diaryAudioPickerOpen, setDiaryAudioPickerOpen] = useState(false);
  const [isRecordingDiaryVoice, setIsRecordingDiaryVoice] = useState(false);
  const [diaryRecordingSec, setDiaryRecordingSec] = useState(0);
  const diaryVoiceRecorderRef = useRef(null);
  const diaryVoiceChunksRef = useRef([]);
  const diaryVoiceTimerRef = useRef(null);
  const [editingDiaryId, setEditingDiaryId] = useState(null);
  const [diaryPhotoViewerSrc, setDiaryPhotoViewerSrc] = useState('');
  const [showSleepPanel, setShowSleepPanel] = useState(false);
  const [sleepSubTab, setSleepSubTab] = useState('overview'); // 'overview' | 'history' | 'stats' | 'goals'
  const [sleepDateDraft, setSleepDateDraft] = useState(() => getTodayKey());
  const [sleepBedTimeDraft, setSleepBedTimeDraft] = useState('23:00');
  const [sleepWakeTimeDraft, setSleepWakeTimeDraft] = useState('07:00');
  const [sleepQualityDraft, setSleepQualityDraft] = useState('boa'); // 'excelente' | 'boa' | 'regular' | 'ruim'
  const [sleepNoteDraft, setSleepNoteDraft] = useState('');
  const [sleepHygieneDraft, setSleepHygieneDraft] = useState({
    idealBedtime: true,
    wokeWithAlarm: true,
    consistentSchedule: true
  });
  const [showSleepLegend, setShowSleepLegend] = useState(false);
  const [sleepAlarmPickerOpen, setSleepAlarmPickerOpen] = useState(false);
  const [sleepCalendarMonth, setSleepCalendarMonth] = useState(() => {
    const d = new Date();
    return { year: d.getFullYear(), month: d.getMonth() };
  });
  const [sleepSelectedDateKey, setSleepSelectedDateKey] = useState(() => getTodayKey());
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [gamesOpen, setGamesOpen] = useState(false);
  const [activeGame, setActiveGame] = useState(null);
  const [calendarViewMonth, setCalendarViewMonth] = useState(() => {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() };
  });
  const [calendarMonthYearPickerOpen, setCalendarMonthYearPickerOpen] = useState(false);
  const [calendarPickerDraft, setCalendarPickerDraft] = useState(() => {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() };
  });
  const calendarYearGridRef = useRef(null);

  useEffect(() => {
    if (!calendarMonthYearPickerOpen) return;
    const id = requestAnimationFrame(() => {
      const container = calendarYearGridRef.current;
      if (!container) return;
      const activeEl = container.querySelector('[data-active-year="true"]');
      if (activeEl && typeof activeEl.scrollIntoView === 'function') {
        activeEl.scrollIntoView({ block: 'center', behavior: 'auto' });
      }
    });
    return () => cancelAnimationFrame(id);
  }, [calendarMonthYearPickerOpen]);
  const [calendarSelectedDate, setCalendarSelectedDate] = useState(() => getTodayKey());
  const [calendarFilter, setCalendarFilter] = useState('all');
  const [calendarSummaryOpen, setCalendarSummaryOpen] = useState(true);
  const [calendarEventFormOpen, setCalendarEventFormOpen] = useState(false);
  const [calendarEventTitle, setCalendarEventTitle] = useState('');
  const [calendarEventTime, setCalendarEventTime] = useState('09:00');
  const [calendarEventNote, setCalendarEventNote] = useState('');
  const [editingRoutineTemplateId, setEditingRoutineTemplateId] = useState(null);
  const [editTemplateName, setEditTemplateName] = useState('');
  const [editTemplateFocus, setEditTemplateFocus] = useState('');
  const [editTemplateExercises, setEditTemplateExercises] = useState([]);
  const [editTplNewExName, setEditTplNewExName] = useState('');
  const [editTplNewExMuscle, setEditTplNewExMuscle] = useState('');
  const [editTplNewExWeight, setEditTplNewExWeight] = useState('20');
  const [editTplNewExReps, setEditTplNewExReps] = useState('10');
  const [newRoutineName, setNewRoutineName] = useState('');
  const [newRoutineFocus, setNewRoutineFocus] = useState('');
  const [newRoutineCategory, setNewRoutineCategory] = useState('gym');
  const [selectedUserExerciseIds, setSelectedUserExerciseIds] = useState([]);
  const [newRoutineVisibleBankIds, setNewRoutineVisibleBankIds] = useState([]);

  const [createExName, setCreateExName] = useState('');
  const [createExMuscle, setCreateExMuscle] = useState('');
  const [createExMuscleCustomMode, setCreateExMuscleCustomMode] = useState(false);
  const [createExWeight, setCreateExWeight] = useState(20);
  const [createExReps, setCreateExReps] = useState(10);

  const [showExercisePicker, setShowExercisePicker] = useState(false);
  const [showExerciseManagerModal, setShowExerciseManagerModal] = useState(false);
  const [customExName, setCustomExName] = useState('');
  const [customExMuscle, setCustomExMuscle] = useState('');
  const [customExMuscleCustomMode, setCustomExMuscleCustomMode] = useState(false);

  const DEFAULT_MUSCLE_GROUPS = [
    'Peito',
    'Costas',
    'Pernas',
    'Ombros',
    'Bíceps',
    'Tríceps',
    'Abdômen',
    'Glúteos',
    'Panturrilha',
    'Antebraço'
  ];

  const getAvailableMuscleGroups = () => {
    const seen = new Set();
    const result = [];
    const addGroup = (raw) => {
      const clean = String(raw || '').trim().replace(/\s+/g, ' ');
      if (!clean) return;
      const lower = clean.toLowerCase();
      if (lower === 'corpo todo' || lower === 'geral' || lower === 'personalizar') return;
      if (seen.has(lower)) return;
      seen.add(lower);
      result.push(clean);
    };
    (Array.isArray(state.userExercises) ? state.userExercises : []).forEach((u) => addGroup(u?.muscle));
    (Array.isArray(state.routines) ? state.routines : []).forEach((r) => {
      (Array.isArray(r?.exercises) ? r.exercises : []).forEach((ex) => addGroup(ex?.muscle));
    });
    DEFAULT_MUSCLE_GROUPS.forEach(addGroup);
    return result;
  };
  const [customExWeight, setCustomExWeight] = useState(20);
  const [customExReps, setCustomExReps] = useState(10);

  const [showAddAlarm, setShowAddAlarm] = useState(false);
  const [alarmSubTab, setAlarmSubTab] = useState('alarms');
  // Stopwatch state
  const [swRunning, setSwRunning] = useState(false);
  const [swElapsedMs, setSwElapsedMs] = useState(0);
  const [swStartedAt, setSwStartedAt] = useState(null);
  const [swLaps, setSwLaps] = useState([]);
  // Countdown timer state (persists last chosen duration)
  const initialSavedCdSec = (() => {
    try {
      const raw = localStorage.getItem('apexpulse_cd_duration_sec');
      const parsed = Number(raw);
      if (Number.isFinite(parsed) && parsed >= 5 && parsed <= 7200) {
        return Math.round(parsed);
      }
    } catch {}
    return 300;
  })();
  const [cdDurationSec, setCdDurationSec] = useState(initialSavedCdSec);
  const [cdRemainingMs, setCdRemainingMs] = useState(initialSavedCdSec * 1000);
  const [cdRunning, setCdRunning] = useState(false);
  const [cdEndsAt, setCdEndsAt] = useState(null);
  const [cdCustomMin, setCdCustomMin] = useState(String(Math.floor(initialSavedCdSec / 60)));
  const [cdCustomSec, setCdCustomSec] = useState(String(initialSavedCdSec % 60));
  const [cdSoundEnabled, setCdSoundEnabled] = useState(() => {
    try {
      const saved = localStorage.getItem('apexpulse_cd_sound_enabled');
      return saved === null ? true : saved === 'true';
    } catch {
      return true;
    }
  });

  const STOPWATCH_NOTIF_ID = 9201;
  const TIMER_ACTIVE_NOTIF_ID = 9202;
  const TIMER_DONE_NOTIF_ID = 9203;

  const formatCompactClock = (msVal) => {
    const totalSec = Math.max(0, Math.round(msVal / 1000));
    const h = Math.floor(totalSec / 3600);
    const m = Math.floor((totalSec % 3600) / 60);
    const s = totalSec % 60;
    if (h > 0) {
      return (
        String(h).padStart(2, '0') +
        ':' +
        String(m).padStart(2, '0') +
        ':' +
        String(s).padStart(2, '0')
      );
    }
    return String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
  };

  const formatFinishClock = (ts) => {
    const d = new Date(ts);
    return (
      String(d.getHours()).padStart(2, '0') +
      ':' +
      String(d.getMinutes()).padStart(2, '0')
    );
  };

  const syncStopwatchSystemNotification = async (running, elapsedMsNow = 0, lapsCount = swLaps.length) => {
    try {
      if (NativeAlarm && typeof NativeAlarm.syncStopwatchLive === 'function') {
        NativeAlarm.syncStopwatchLive({
          running: Boolean(running),
          elapsedMs: Math.max(0, Math.round(Number(elapsedMsNow) || 0)),
          laps: Math.max(0, Math.round(Number(lapsCount) || 0))
        }).catch(() => {});
        LocalNotifications.cancel({ notifications: [{ id: STOPWATCH_NOTIF_ID }] }).catch(() => {});
        return;
      }
    } catch (e) { logSoft('stopwatch-live-sync', e); }
    try {
      await LocalNotifications.cancel({ notifications: [{ id: STOPWATCH_NOTIF_ID }] });
    } catch (e) { logSoft('stopwatch-notif-cancel', e); }
    if (!running) return;
    try {
      const perm = await LocalNotifications.checkPermissions();
      if (perm?.display !== 'granted') {
        await LocalNotifications.requestPermissions();
      }
      const elapsedStr = formatCompactClock(elapsedMsNow);
      const lapsSuffix = lapsCount > 0 ? ` • ${lapsCount} ${lapsCount === 1 ? 'volta' : 'voltas'}` : '';
      await LocalNotifications.schedule({
        notifications: [
          {
            id: STOPWATCH_NOTIF_ID,
            title: `Cronômetro em execução`,
            body: `Tempo decorrido: ${elapsedStr}${lapsSuffix}`,
            schedule: { at: new Date(Date.now() + 250) },
            ongoing: true,
            autoCancel: false,
            extra: { type: 'stopwatch_active' }
          }
        ]
      });
    } catch (e) { logSoft('stopwatch-notif-schedule', e); }
  };

  useEffect(() => {
    const syncBirthdayNotification = async () => {
      try {
        await LocalNotifications.cancel({ notifications: [{ id: BIRTHDAY_NOTIF_ID }] });
      } catch (e) { logSoft('birthday-cancel', e); }
      if (!state.profile?.birthDateUserSet) return;
      const bMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(
        String(state.profile?.birthDate || '').trim()
      );
      if (!bMatch) return;
      const bYear = Number(bMatch[1]);
      const bMonth = Number(bMatch[2]);
      const bDay = Number(bMatch[3]);

      const now = new Date();
      let target = new Date(now.getFullYear(), bMonth - 1, bDay, 11, 0, 0, 0);
      if (target.getTime() <= now.getTime()) {
        target = new Date(now.getFullYear() + 1, bMonth - 1, bDay, 11, 0, 0, 0);
      }
      const turningAge = bYear >= 1900 && target.getFullYear() >= bYear
        ? target.getFullYear() - bYear
        : null;
      const bodyText =
        turningAge !== null && turningAge > 0
          ? `Feliz aniversário! Hoje você completa ${turningAge} anos.`
          : 'Feliz aniversário! Aproveite o seu dia.';

      try {
        const perm = await LocalNotifications.checkPermissions();
        if (perm?.display !== 'granted') return;
        await LocalNotifications.schedule({
          notifications: [
            {
              id: BIRTHDAY_NOTIF_ID,
              title: 'Feliz Aniversário!',
              body: bodyText,
              schedule: { at: target },
              extra: { type: 'birthday_reminder' }
            }
          ]
        });
      } catch (e) { logSoft('birthday-schedule', e); }
    };
    syncBirthdayNotification();
  }, [state.profile?.birthDate, state.profile?.birthDateUserSet, state.profile?.name]);

  useEffect(() => {
    const syncSelfCareReminders = async () => {
      const items = Array.isArray(state.selfCareItems) ? state.selfCareItems : [];
      const products = Array.isArray(state.selfCareProducts) ? state.selfCareProducts : [];
      const logsMap =
        state.selfCareLogs && typeof state.selfCareLogs === 'object' ? state.selfCareLogs : {};

      // Cancel previously scheduled self-care notifications cleanly
      try {
        const pending = await LocalNotifications.getPending();
        const toCancel = (Array.isArray(pending?.notifications) ? pending.notifications : [])
          .filter(
            (n) =>
              n?.extra?.type === 'selfcare_reminder' ||
              (Number(n?.id) >= SELFCARE_NOTIF_BASE_ID &&
                Number(n?.id) < SELFCARE_NOTIF_BASE_ID + 10000)
          )
          .map((n) => ({ id: n.id }));
        if (toCancel.length > 0) {
          await LocalNotifications.cancel({ notifications: toCancel });
        }
      } catch (e) { logSoft('selfcare-notif-cancel', e); }

      const activeWithReminder = items.filter(
        (it) =>
          it &&
          it.active !== false &&
          it.reminderEnabled &&
          /^([01]\d|2[0-3]):[0-5]\d$/.test(String(it.time || '').trim())
      );
      if (activeWithReminder.length === 0) return;

      try {
        const perm = await LocalNotifications.checkPermissions();
        if (perm?.display !== 'granted') return;

        const now = new Date();
        const notificationsToSchedule = [];

        activeWithReminder.forEach((it) => {
          const [hh, mm] = String(it.time).split(':').map(Number);
          const notifIds = getSelfCareRoutineNotifIds(it.id);
          const steps = normalizeSelfCareSteps(it, products);
          const bodyText =
            steps.length > 0
              ? steps.map((s) => s.label).join(' • ')
              : it.note
              ? String(it.note)
              : 'Hora da sua rotina de autocuidado';

          // Schedule up to the next 7 days on active cycle/weekly/daily days
          for (let offset = 0; offset < 7; offset++) {
            const targetDt = new Date(
              now.getFullYear(),
              now.getMonth(),
              now.getDate() + offset,
              hh,
              mm,
              0,
              0
            );
            if (targetDt.getTime() <= now.getTime() + 5000) continue;
            const dk = getTodayKey(targetDt);
            const dayDone = Array.isArray(logsMap[dk]) ? logsMap[dk] : [];
            if (dayDone.includes(it.id)) continue;
            const schedInfo = evaluateSelfCareItemForDate(it, dk);
            if (!schedInfo.isScheduled) continue;

            notificationsToSchedule.push({
              id: notifIds[offset],
              title: it.title || 'Autocuidado',
              body: bodyText.slice(0, 120),
              schedule: { at: targetDt },
              extra: { type: 'selfcare_reminder', routineId: it.id }
            });
          }
        });

        if (notificationsToSchedule.length > 0) {
          await LocalNotifications.schedule({
            notifications: notificationsToSchedule.slice(0, 48)
          });
        }
      } catch (e) { logSoft('selfcare-notif-schedule', e); }
    };
    syncSelfCareReminders();
  }, [state.selfCareItems, state.selfCareProducts, state.selfCareLogs]);

  useEffect(() => {
    const jfState = state.intermittentFasting;
    if (!jfState?.enabled && !jfState?.isFasting && !jfState?.autoEnabled) return;

    const parseHm = (str, fallbackH, fallbackM) => {
      const m = String(str || '').match(/^(\d{1,2}):(\d{2})$/);
      if (!m) return { h: fallbackH, m: fallbackM };
      return {
        h: Math.max(0, Math.min(23, Number(m[1]))),
        m: Math.max(0, Math.min(59, Number(m[2])))
      };
    };

    const evaluateFastingSchedule = () => {
      const nowMs = Date.now();
      setFastingNowMs(nowMs);

      setState((prev) => {
        const cur = prev.intermittentFasting || DEFAULT_STATE.intermittentFasting;
        if (!cur.autoEnabled) return prev;

        const daysList = Array.isArray(cur.autoDays) ? cur.autoDays : [1, 2, 3, 4, 5, 6, 0];
        const st = parseHm(cur.autoStartTime, 20, 0);
        const en = parseHm(cur.autoEndTime, 12, 0);
        const startMin = st.h * 60 + st.m;
        const endMin = en.h * 60 + en.m;
        if (startMin === endMin) return prev;

        const nowDate = new Date(nowMs);
        // Check yesterday (for overnight windows like 20:00 -> 12:00) and today
        for (const dayOffset of [-1, 0]) {
          const baseDay = new Date(
            nowDate.getFullYear(),
            nowDate.getMonth(),
            nowDate.getDate() + dayOffset,
            0,
            0,
            0,
            0
          );
          if (!daysList.includes(baseDay.getDay())) continue;

          const startTs = new Date(
            baseDay.getFullYear(),
            baseDay.getMonth(),
            baseDay.getDate(),
            st.h,
            st.m,
            0,
            0
          ).getTime();

          const endDayOffset = endMin <= startMin ? 1 : 0;
          const endTs = new Date(
            baseDay.getFullYear(),
            baseDay.getMonth(),
            baseDay.getDate() + endDayOffset,
            en.h,
            en.m,
            0,
            0
          ).getTime();

          const windowKey = `${getTodayKey(baseDay)}_${String(st.h).padStart(2, '0')}:${String(st.m).padStart(2, '0')}`;

          // Em dia de treino (rotina planejada no dia em que o jejum termina) o jejum é limitado
          // a fastCapHours, para dar tempo de comer antes do treino.
          const trainAdj = getTrainingDayAdjust(prev);
          const capMs = trainAdj.fastCapHours * 3600000;
          const endsOnTrainingDay =
            trainAdj.enabled && isTrainingDay(prev, getTodayKey(new Date(endTs)), false);
          const effEndTs = endsOnTrainingDay && endTs - startTs > capMs ? startTs + capMs : endTs;

          // 1. Inside scheduled window: auto-start if not yet started for this window
          if (nowMs >= startTs && nowMs < effEndTs) {
            if (!cur.isFasting && cur.autoLastStartKey !== windowKey) {
              return {
                ...prev,
                intermittentFasting: {
                  ...cur,
                  isFasting: true,
                  startedAt: startTs,
                  targetEndAt: effEndTs,
                  autoLastStartKey: windowKey
                }
              };
            }
          }

          // 2. Window just ended: auto-complete if active for this scheduled window
          if (nowMs >= effEndTs && nowMs - effEndTs <= 12 * 3600000) {
            if (cur.isFasting && cur.autoLastStartKey === windowKey && cur.autoLastEndKey !== windowKey) {
              const tk = getTodayKey(nowDate);
              const existingDates = Array.isArray(cur.completedDates) ? cur.completedDates : [];
              const nextDates = Array.from(new Set([tk, ...existingDates])).slice(0, 180);
              return {
                ...prev,
                intermittentFasting: {
                  ...cur,
                  isFasting: false,
                  startedAt: null,
                  targetEndAt: null,
                  completedDates: nextDates,
                  autoLastEndKey: windowKey
                }
              };
            }
          }
        }
        return prev;
      });
    };

    evaluateFastingSchedule();
    const id = setInterval(evaluateFastingSchedule, 15000);
    return () => clearInterval(id);
  }, [
    state.intermittentFasting?.enabled,
    state.intermittentFasting?.isFasting,
    state.intermittentFasting?.autoEnabled,
    state.intermittentFasting?.autoStartTime,
    state.intermittentFasting?.autoEndTime,
    state.intermittentFasting?.autoDays
  ]);

  const syncCountdownSystemNotifications = async (running, endsAtTs = null, remainingMsNow = cdRemainingMs, durationSecNow = cdDurationSec) => {
    try {
      if (NativeAlarm && typeof NativeAlarm.syncCountdownLive === 'function') {
        NativeAlarm.syncCountdownLive({
          running: Boolean(running),
          endWallMs: running && endsAtTs ? Math.round(Number(endsAtTs)) : 0,
          remainingMs: Math.max(0, Math.round(Number(remainingMsNow) || 0)),
          durationMs: Math.max(1000, Math.round((Number(durationSecNow) || 300) * 1000))
        }).catch(() => {});
        LocalNotifications.cancel({
          notifications: [{ id: TIMER_ACTIVE_NOTIF_ID }, { id: TIMER_DONE_NOTIF_ID }]
        }).catch(() => {});
        return;
      }
    } catch (e) { logSoft('countdown-live-sync', e); }
    try {
      await LocalNotifications.cancel({
        notifications: [{ id: TIMER_ACTIVE_NOTIF_ID }, { id: TIMER_DONE_NOTIF_ID }]
      });
    } catch (e) { logSoft('timer-notif-cancel', e); }
    if (!running || !endsAtTs || endsAtTs <= Date.now()) return;
    try {
      const perm = await LocalNotifications.checkPermissions();
      if (perm?.display !== 'granted') {
        await LocalNotifications.requestPermissions();
      }
      const remMs = Math.max(0, endsAtTs - Date.now());
      const remStr = formatCompactClock(remMs);
      const finishStr = formatFinishClock(endsAtTs);
      await LocalNotifications.schedule({
        notifications: [
          {
            id: TIMER_ACTIVE_NOTIF_ID,
            title: `Timer em execução`,
            body: `Restam ${remStr} • Termina às ${finishStr}`,
            schedule: { at: new Date(Date.now() + 250) },
            ongoing: true,
            autoCancel: false,
            extra: { type: 'timer_active' }
          },
          {
            id: TIMER_DONE_NOTIF_ID,
            title: 'Timer concluído',
            body: `O temporizador encerrado às ${finishStr} chegou ao fim.`,
            schedule: { at: new Date(endsAtTs), allowWhileIdle: true },
            extra: { type: 'timer_done' }
          }
        ]
      });
    } catch (e) { logSoft('timer-done-schedule', e); }
  };

  useEffect(() => {
    let listenerHandle = null;
    (async () => {
      try {
        if (NativeAlarm && typeof NativeAlarm.addListener === 'function') {
          listenerHandle = await NativeAlarm.addListener('clockTimerAction', (info) => {
            if (!info) return;
            const nextSwRunning = Boolean(info.swRunning);
            const nextSwElapsed = Number(info.swElapsedMs) || 0;
            setSwRunning(nextSwRunning);
            setSwElapsedMs(nextSwElapsed);
            setSwStartedAt(nextSwRunning ? Date.now() - nextSwElapsed : null);
            if (!nextSwRunning && nextSwElapsed === 0) {
              setSwLaps([]);
            }

            const nextCdRunning = Boolean(info.cdRunning);
            const nextCdRem = Number(info.cdRemainingMs) || 0;
            const nextCdEnd = Number(info.cdEndWall) || 0;
            const rawNativeDurMs = Number(info.cdDurationMs) || 0;
            let savedLocalDurSec = 0;
            try {
              const rawSaved = localStorage.getItem('apexpulse_cd_duration_sec');
              const parsedSaved = Number(rawSaved);
              if (Number.isFinite(parsedSaved) && parsedSaved >= 5 && parsedSaved <= 7200) {
                savedLocalDurSec = Math.round(parsedSaved);
              }
            } catch {}
            const nextCdDurSec =
              !nextCdRunning && rawNativeDurMs === 300000 && savedLocalDurSec > 0
                ? savedLocalDurSec
                : rawNativeDurMs >= 5000
                ? Math.max(5, Math.round(rawNativeDurMs / 1000))
                : savedLocalDurSec || 300;
            setCdDurationSec(nextCdDurSec);
            setCdCustomMin(String(Math.floor(nextCdDurSec / 60)));
            setCdCustomSec(String(nextCdDurSec % 60));
            setCdRemainingMs(!nextCdRunning && nextCdRem === 300000 && savedLocalDurSec > 0 ? savedLocalDurSec * 1000 : nextCdRem);
            setCdRunning(nextCdRunning);
            setCdEndsAt(nextCdRunning && nextCdEnd > 0 ? nextCdEnd : null);
          });
        }
      } catch {}
    })();
    return () => {
      try {
        if (listenerHandle && typeof listenerHandle.remove === 'function') {
          listenerHandle.remove();
        }
      } catch {}
    };
  }, []);

  useEffect(() => {
    if (!swRunning || !swStartedAt) return;
    const id = setInterval(() => {
      setSwElapsedMs(Date.now() - swStartedAt);
    }, 45);
    return () => clearInterval(id);
  }, [swRunning, swStartedAt]);

  useEffect(() => {
    if (!cdRunning || !cdEndsAt) return;
    const id = setInterval(() => {
      const rem = cdEndsAt - Date.now();
      if (rem <= 0) {
        setCdRemainingMs(0);
        setCdRunning(false);
        setCdEndsAt(null);
        try {
          LocalNotifications.cancel({ notifications: [{ id: TIMER_ACTIVE_NOTIF_ID }] });
        } catch (e) { logSoft('timer-active-cancel', e); }
        if (cdSoundEnabled) {
          playWorkoutSoundFx('timer_end');
        }
        try {
          if (typeof navigator !== 'undefined' && navigator.vibrate) {
            navigator.vibrate([300, 150, 300, 150, 400]);
          }
        } catch {}
        triggerToast('Temporizador concluído!');
      } else {
        setCdRemainingMs(rem);
      }
    }, 100);
    return () => clearInterval(id);
  }, [cdRunning, cdEndsAt, cdSoundEnabled]);
  const [newAlarmLabel, setNewAlarmLabel] = useState('');
  const [newAlarmTime, setNewAlarmTime] = useState('07:00');
  const [newAlarmMode, setNewAlarmMode] = useState('weekly');
  const [newAlarmRotative, setNewAlarmRotative] = useState(true);
  const [newAlarmWeekA, setNewAlarmWeekA] = useState([1]);
  const [newAlarmWeekB, setNewAlarmWeekB] = useState([0]);
  const [newAlarmDates, setNewAlarmDates] = useState([]);

  const [editingAlarmId, setEditingAlarmId] = useState(null);
  const [editAlarmTime, setEditAlarmTime] = useState('07:00');
  const [editAlarmLabel, setEditAlarmLabel] = useState('');
  const [editAlarmMode, setEditAlarmMode] = useState('weekly');
  const [editAlarmRotative, setEditAlarmRotative] = useState(false);
  const [editAlarmDates, setEditAlarmDates] = useState([]);

  const fileInputRef = useRef(null);
  const audioCtxRef = useRef(null);
  const alarmIntervalRef = useRef(null);
  const lastAccelPeakRef = useRef(0);
  const lastHydrationPopupKeyRef = useRef('');

  const ambientCtxRef = useRef(null);
  const ambientGainRef = useRef(null);
  const ambientNotifWasShownRef = useRef(false);
  const ambientNodeRef = useRef(null);

  useEffect(() => {
    setAgeDraft(String(state.profile.age));
  }, [state.profile.age]);

  useEffect(() => {
    setBirthDateTextDraft(
      state.profile.birthDate ? formatIsoBirthDateToBr(state.profile.birthDate) : ''
    );
  }, [state.profile.birthDate]);

  useEffect(() => {
    setHeightDraft(String(state.profile.height));
  }, [state.profile.height]);

  useEffect(() => {
    setWeightDraft(String(state.profile.weight));
  }, [state.profile.weight]);

  useEffect(() => {
    setWaterGoalDraft(String(state.waterGoal));
  }, [state.waterGoal]);

  useEffect(() => {
    setCalorieGoalDraft(String(state.calorieGoal));
  }, [state.calorieGoal]);

  // Sincroniza rascunhos de Cutting/Manutenção/Bulking apenas quando não está editando no momento
  useEffect(() => {
    if (editingPhaseTargets) return;
    setCuttingTargetDraft(String(state.phaseCalorieTargets.cutting));
    setMaintenanceTargetDraft(String(state.phaseCalorieTargets.maintenance));
    setBulkingTargetDraft(String(state.phaseCalorieTargets.bulking));
  }, [state.phaseCalorieTargets, editingPhaseTargets]);

  useEffect(() => {
    setCustomIntervalDraft(String(state.hydrationReminder.intervalMinutes));
  }, [state.hydrationReminder.intervalMinutes]);

  const recalcAutomaticPhaseTargets = (prevState, nextParams = {}) => {
    const w = nextParams.weight ?? prevState.profile.weight;
    const h = nextParams.height ?? prevState.profile.height;
    const a = nextParams.age ?? prevState.profile.age;
    const g = nextParams.gender ?? prevState.profile.gender ?? 'male';
    const wf = nextParams.workoutFreq ?? prevState.workoutFreq;
    const cf = nextParams.cardioFreq ?? prevState.cardioFreq;
    const mr = nextParams.metabolismRate ?? prevState.metabolismRate;

    const auto = computeCalculatedPhaseTargets({
      weightKg: w,
      heightCm: h,
      age: a,
      gender: g,
      workoutFreq: wf,
      cardioFreq: cf,
      metabolismRate: mr
    });

    const ov = prevState.customPhaseOverrides || {};
    return {
      cutting: ov.cutting ? prevState.phaseCalorieTargets.cutting : auto.cutting,
      maintenance: ov.maintenance ? prevState.phaseCalorieTargets.maintenance : auto.maintenance,
      bulking: ov.bulking ? prevState.phaseCalorieTargets.bulking : auto.bulking
    };
  };

  const saveBirthDate = (rawDateStr) => {
    const clean = String(rawDateStr ?? '').trim();
    if (!clean) {
      setState((prev) => ({
        ...prev,
        profile: {
          ...prev.profile,
          birthDate: '',
          birthDateUserSet: false,
          age: 0
        }
      }));
      setBirthDateTextDraft('');
      setAgeDraft('0');
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(clean)) return;
    const computedAge = calculateAgeFromBirthDate(clean, state.profile.age);
    setState((prev) => {
      const nextTargets = recalcAutomaticPhaseTargets(prev, { age: computedAge });
      const activePhase = prev.caloriePhase || 'maintenance';
      return {
        ...prev,
        profile: {
          ...prev.profile,
          birthDate: clean,
          birthDateUserSet: true,
          age: computedAge
        },
        phaseCalorieTargets: nextTargets,
        calorieGoal: nextTargets[activePhase]
      };
    });
    setAgeDraft(String(computedAge));
    setBirthDateTextDraft(formatIsoBirthDateToBr(clean));
  };

  const saveProfileGender = (nextGenderRaw) => {
    const cleanGender = normalizeProfileGender(nextGenderRaw);
    setState((prev) => {
      const nextTargets = recalcAutomaticPhaseTargets(prev, { gender: cleanGender });
      const activePhase = prev.caloriePhase || 'maintenance';
      return {
        ...prev,
        profile: {
          ...prev.profile,
          gender: cleanGender
        },
        phaseCalorieTargets: nextTargets,
        calorieGoal: nextTargets[activePhase]
      };
    });
  };

  const saveHeightDraft = (rawValue) => {
    const trimmed = String(rawValue ?? '').trim();
    if (!trimmed) {
      setHeightDraft(String(state.profile.height));
      return;
    }
    const clamped = clampHeightCm(trimmed, state.profile.height || 170);
    setState((prev) => {
      const nextTargets = recalcAutomaticPhaseTargets(prev, { height: clamped });
      const activePhase = prev.caloriePhase || 'maintenance';
      return {
        ...prev,
        profile: { ...prev.profile, height: clamped },
        phaseCalorieTargets: nextTargets,
        calorieGoal: nextTargets[activePhase]
      };
    });
    setHeightDraft(String(clamped));
  };

  const saveWeightDraft = (rawValue) => {
    const trimmed = String(rawValue ?? '').trim();
    if (!trimmed) {
      setWeightDraft(String(state.profile.weight));
      return;
    }
    const clamped = clampWeightKg(trimmed);
    setState((prev) => {
      const nextTargets = recalcAutomaticPhaseTargets(prev, { weight: clamped });
      const activePhase = prev.caloriePhase || 'maintenance';
      return {
        ...prev,
        profile: { ...prev.profile, weight: clamped },
        phaseCalorieTargets: nextTargets,
        calorieGoal: nextTargets[activePhase]
      };
    });
    setWeightDraft(String(clamped));
  };

  const updateActivityAndMetabolism = ({ workoutFreq, cardioFreq, metabolismRate }) => {
    setState((prev) => {
      const nextWf = workoutFreq ?? prev.workoutFreq;
      const nextCf = cardioFreq ?? prev.cardioFreq;
      const nextMr = metabolismRate ?? prev.metabolismRate;
      const nextTargets = recalcAutomaticPhaseTargets(prev, {
        workoutFreq: nextWf,
        cardioFreq: nextCf,
        metabolismRate: nextMr
      });
      const activePhase = prev.caloriePhase || 'maintenance';
      return {
        ...prev,
        workoutFreq: nextWf,
        cardioFreq: nextCf,
        metabolismRate: nextMr,
        phaseCalorieTargets: nextTargets,
        calorieGoal: nextTargets[activePhase]
      };
    });
  };

  const resetPhaseOverridesToFormula = () => {
    setState((prev) => {
      const auto = computeCalculatedPhaseTargets({
        weightKg: prev.profile.weight,
        heightCm: prev.profile.height,
        age: prev.profile.age,
        gender: prev.profile.gender || 'male',
        workoutFreq: prev.workoutFreq,
        cardioFreq: prev.cardioFreq,
        metabolismRate: prev.metabolismRate
      });
      const activePhase = prev.caloriePhase || 'maintenance';
      return {
        ...prev,
        phaseCalorieTargets: auto,
        customPhaseOverrides: { cutting: false, maintenance: false, bulking: false },
        calorieGoal: auto[activePhase]
      };
    });
  };

  const openPhaseEditor = () => {
    setCuttingTargetDraft(String(state.phaseCalorieTargets.cutting));
    setMaintenanceTargetDraft(String(state.phaseCalorieTargets.maintenance));
    setBulkingTargetDraft(String(state.phaseCalorieTargets.bulking));
    setEditingPhaseTargets(true);
  };

  const saveCustomPhaseTargetsDrafts = () => {
    const parseDraft = (draft, fallback) => {
      const t = String(draft ?? '').trim();
      if (!t) return fallback;
      return clampCalorieGoal(t);
    };

    setState((prev) => {
      const nextCutting = parseDraft(cuttingTargetDraft, prev.phaseCalorieTargets.cutting);
      const nextMaint = parseDraft(maintenanceTargetDraft, prev.phaseCalorieTargets.maintenance);
      const nextBulk = parseDraft(bulkingTargetDraft, prev.phaseCalorieTargets.bulking);

      const nextTargets = {
        cutting: nextCutting,
        maintenance: nextMaint,
        bulking: nextBulk
      };
      const nextOverrides = {
        cutting:
          prev.customPhaseOverrides.cutting || nextCutting !== prev.phaseCalorieTargets.cutting,
        maintenance:
          prev.customPhaseOverrides.maintenance ||
          nextMaint !== prev.phaseCalorieTargets.maintenance,
        bulking:
          prev.customPhaseOverrides.bulking || nextBulk !== prev.phaseCalorieTargets.bulking
      };
      const activePhase = prev.caloriePhase || 'maintenance';
      return {
        ...prev,
        phaseCalorieTargets: nextTargets,
        customPhaseOverrides: nextOverrides,
        calorieGoal: nextTargets[activePhase]
      };
    });

    setEditingPhaseTargets(false);
  };

  // Mantém o campo do Perfil em sincronia quando a meta muda por outro lugar (±250 ml, aba Água)
  useEffect(() => {
    setWaterGoalDraft(String(state.waterGoal));
  }, [state.waterGoal]);

  const saveWaterGoalDraft = (rawValue) => {
    const trimmed = String(rawValue ?? '').trim();
    if (!trimmed) {
      setWaterGoalDraft(String(state.waterGoal));
      return;
    }
    const clamped = clampWaterGoal(trimmed);
    setState((prev) => ({ ...prev, waterGoal: clamped }));
    setWaterGoalDraft(String(clamped));
  };

  const saveCalorieGoalDraft = (rawValue) => {
    const trimmed = String(rawValue ?? '').trim();
    if (!trimmed) {
      setCalorieGoalDraft(String(state.calorieGoal));
      return;
    }
    const clamped = clampCalorieGoal(trimmed);
    setState((prev) => ({
      ...prev,
      calorieGoal: clamped,
      phaseCalorieTargets: {
        ...prev.phaseCalorieTargets,
        [prev.caloriePhase || 'maintenance']: clamped
      },
      customPhaseOverrides: {
        ...prev.customPhaseOverrides,
        [prev.caloriePhase || 'maintenance']: true
      }
    }));
    setCalorieGoalDraft(String(clamped));
  };

  const selectCaloriePhase = (phaseId) => {
    const phase = CALORIE_PHASES.find((p) => p.id === phaseId) || CALORIE_PHASES[1];
    const targetKcal = clampCalorieGoal(state.phaseCalorieTargets[phase.id]);
    setState((prev) => ({
      ...prev,
      caloriePhase: phase.id,
      calorieGoal: targetKcal
    }));
    setCalorieGoalDraft(String(targetKcal));
  };

  const saveCustomIntervalDraft = (rawValue) => {
    const trimmed = String(rawValue ?? '').trim();
    if (!trimmed) {
      setCustomIntervalDraft(String(state.hydrationReminder.intervalMinutes));
      return;
    }
    const parsed = Math.round(parseFloat(trimmed.replace(',', '.')));
    const clamped = clampRange(parsed, MIN_REMINDER_MIN, MAX_REMINDER_MIN, MIN_REMINDER_MIN);
    setState((prev) => ({
      ...prev,
      hydrationReminder: {
        ...prev.hydrationReminder,
        intervalMinutes: clamped
      }
    }));
    setCustomIntervalDraft(String(clamped));
  };

  const saveCustomRestDraft = (rawValue) => {
    const trimmed = String(rawValue ?? '').trim();
    if (!trimmed) return;
    const parsed = Math.round(parseFloat(trimmed.replace(',', '.')));
    const clamped = clampRange(parsed, MIN_REST_SEC, MAX_REST_SEC, MIN_REST_SEC);
    setCustomRestSecDraft(String(clamped));
    addRestPreset(clamped);
  };

  const stopAmbientSoundEngine = () => {
    if (ambientNodeRef.current) {
      try {
        ambientNodeRef.current.disconnect();
      } catch (e) {}
      ambientNodeRef.current = null;
    }
    if (ambientCtxRef.current) {
      try {
        ambientCtxRef.current.close();
      } catch (e) {}
      ambientCtxRef.current = null;
    }
    ambientGainRef.current = null;
  };

  const ambientInitialMountRef = useRef(true);

  useEffect(() => {
    const { enabled, soundId, volumeLevel } = state.ambientSound || {};
    const cleanVol = clampRange(Number(volumeLevel) || 2, 1, 5, 2);

    if (isNativeAndroid()) {
      if (!ambientInitialMountRef.current || enabled) {
        NativeAlarm.syncAmbientSound({
          enabled: Boolean(enabled),
          soundId: soundId || 'white',
          volumeLevel: cleanVol,
          keepPausedNotification: Boolean(enabled)
        }).catch(() => {});
      }
      ambientInitialMountRef.current = false;
      if (enabled) {
        ambientNotifWasShownRef.current = true;
      }
    }

    if (!enabled) {
      stopAmbientSoundEngine();
      return;
    }

    stopAmbientSoundEngine();

    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      ambientCtxRef.current = ctx;

      const bufferSeconds = 4;
      const sampleRate = ctx.sampleRate;
      const length = sampleRate * bufferSeconds;
      const buffer = ctx.createBuffer(1, length, sampleRate);
      const data = buffer.getChannelData(0);

      if (soundId === 'pink') {
        let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
        for (let i = 0; i < length; i++) {
          const white = Math.random() * 2 - 1;
          b0 = 0.99886 * b0 + white * 0.0555179;
          b1 = 0.99332 * b1 + white * 0.0750759;
          b2 = 0.96900 * b2 + white * 0.1538520;
          b3 = 0.86650 * b3 + white * 0.3104856;
          b4 = 0.55000 * b4 + white * 0.5329522;
          b5 = -0.7616 * b5 - white * 0.0168980;
          data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.08;
          b6 = white * 0.115926;
        }
      } else if (soundId === 'brown') {
        let lastOut = 0.0;
        for (let i = 0; i < length; i++) {
          const white = Math.random() * 2 - 1;
          data[i] = (lastOut + 0.02 * white) / 1.02;
          lastOut = data[i];
          data[i] *= 2.4;
        }
      } else if (soundId === 'rain') {
        let smooth = 0;
        for (let i = 0; i < length; i++) {
          const white = Math.random() * 2 - 1;
          const drop = Math.random() > 0.9965 ? (Math.random() * 2 - 1) * 0.7 : 0;
          smooth = 0.72 * smooth + 0.28 * white;
          data[i] = (smooth * 0.45 + drop) * 0.45;
        }
      } else {
        for (let i = 0; i < length; i++) {
          data[i] = (Math.random() * 2 - 1) * 0.18;
        }
      }

      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.loop = true;

      const filter = ctx.createBiquadFilter();
      if (soundId === 'rain') {
        filter.type = 'bandpass';
        filter.frequency.value = 1400;
        filter.Q.value = 0.65;
      } else if (soundId === 'brown') {
        filter.type = 'lowpass';
        filter.frequency.value = 420;
      } else if (soundId === 'pink') {
        filter.type = 'lowpass';
        filter.frequency.value = 1800;
      } else {
        filter.type = 'lowpass';
        filter.frequency.value = 3200;
      }

      const levelClamped = clampRange(Number(volumeLevel) || 2, 1, 5, 2);
      const relaxedGains = [0.012, 0.025, 0.042, 0.065, 0.09];
      const gainNode = ctx.createGain();
      gainNode.gain.setValueAtTime(relaxedGains[levelClamped - 1], ctx.currentTime);

      source.connect(filter);
      filter.connect(gainNode);
      gainNode.connect(ctx.destination);
      source.start();

      ambientNodeRef.current = source;
      ambientGainRef.current = gainNode;
    } catch (e) {}

    return () => {
      stopAmbientSoundEngine();
    };
  }, [state.ambientSound?.enabled, state.ambientSound?.soundId, state.ambientSound?.volumeLevel]);

  useEffect(() => {
    if (!isNativeAndroid()) return;
    const pullNativeAmbient = async () => {
      try {
        const res = await NativeAlarm.getAmbientSoundState();
        if (!res) return;
        setState((prev) => {
          const cur = prev.ambientSound || {};
          const nextEnabled = Boolean(res.enabled);
          const nextVol = clampRange(Number(res.volumeLevel) || cur.volumeLevel || 2, 1, 5, 2);
          const nextSound = res.soundId || cur.soundId || 'white';
          if (
            cur.enabled === nextEnabled &&
            cur.volumeLevel === nextVol &&
            cur.soundId === nextSound
          ) {
            return prev;
          }
          if (nextEnabled) ambientNotifWasShownRef.current = true;
          return {
            ...prev,
            ambientSound: {
              ...cur,
              enabled: nextEnabled,
              volumeLevel: nextVol,
              soundId: nextSound
            }
          };
        });
      } catch {}
    };

    const interval = setInterval(pullNativeAmbient, 2000);
    document.addEventListener('visibilitychange', pullNativeAmbient);
    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', pullNativeAmbient);
    };
  }, []);

  useEffect(() => {
    try {
      const alreadyAsked = localStorage.getItem('apexpulse_first_open_perm_v1');
      if (alreadyAsked === 'true') return;
      localStorage.setItem('apexpulse_first_open_perm_v1', 'true');
      if (typeof LocalNotifications !== 'undefined' && LocalNotifications.requestPermissions) {
        LocalNotifications.requestPermissions().catch(() => {});
      }
    } catch {}
  }, []);

  const refreshPermissionsStatus = async (showFeedback = false) => {
    if (showFeedback) setRefreshingPerms(true);
    try {
      if (isNativeAndroid()) {
        const res = await NativeAlarm.checkPermissionsStatus();
        if (res) {
          const next = {
            notifications: Boolean(res.notifications),
            exactAlarm: Boolean(res.exactAlarm),
            activity: Boolean(res.activity),
            overlay: Boolean(res.overlay),
            battery: Boolean(res.battery),
            fullScreen: res.fullScreen === undefined ? true : Boolean(res.fullScreen),
            microphone: Boolean(res.microphone),
            lockscreenPerms: Boolean(res.lockscreenPerms)
          };
          setPermStatus(next);
          if (showFeedback) {
            const activeCount = Object.values(next).filter(Boolean).length;
          }
          return next;
        }
      } else {
        const notifOk = typeof Notification !== 'undefined' && Notification.permission === 'granted';
        setPermStatus((prev) => ({ ...prev, notifications: notifOk }));
        if (showFeedback) {
        }
      }
    } catch {
      if (showFeedback) {
        triggerToast('Não foi possível consultar as permissões agora');
      }
    } finally {
      if (showFeedback) {
        setTimeout(() => setRefreshingPerms(false), 300);
      }
    }
    return null;
  };

  const drawRoundedRectCanvas = (ctx, x, y, w, h, r) => {
    const radius = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.arcTo(x + w, y, x + w, y + h, radius);
    ctx.arcTo(x + w, y + h, x, y + h, radius);
    ctx.arcTo(x, y + h, x, y, radius);
    ctx.arcTo(x, y, x + w, y, radius);
    ctx.closePath();
  };

  const truncateCanvasText = (ctx, text, maxWidth) => {
    const raw = String(text || '');
    if (ctx.measureText(raw).width <= maxWidth) return raw;
    let trimmed = raw;
    while (trimmed.length > 1 && ctx.measureText(trimmed + '…').width > maxWidth) {
      trimmed = trimmed.slice(0, -1);
    }
    return trimmed + '…';
  };

    const drawWorkoutShareFrame = (ctx, width, canvasHeight, log, progress = 1, cachedBackdrop = null) => {
    const p = Math.max(0, Math.min(1, Number(progress)));
    const easeOut = (t) => 1 - Math.pow(1 - Math.max(0, Math.min(1, t)), 3);

    const doneExercises = Array.isArray(log.exerciseSummaries)
      ? log.exerciseSummaries.filter((ex) => ex && ex.wasDone)
      : [];
    const visibleRows = doneExercises.slice(0, 8);
    const extraCount = Math.max(0, doneExercises.length - visibleRows.length);

    const cardBaseH = 760 + visibleRows.length * 76 + (extraCount > 0 ? 54 : 0);
    const height = Math.max(1080, Math.min(1620, cardBaseH));
    const offsetY = canvasHeight > height ? Math.round((canvasHeight - height) / 2) : 0;

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.clearRect(0, 0, width, canvasHeight);

    if (cachedBackdrop) {
      ctx.drawImage(cachedBackdrop, 0, 0);
    } else {
      const bgGrad = ctx.createLinearGradient(0, 0, width, canvasHeight);
      bgGrad.addColorStop(0, '#07090B');
      bgGrad.addColorStop(0.5, '#0D1318');
      bgGrad.addColorStop(1, '#07090B');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, canvasHeight);
    }

    const glowPhase = 0.78 + 0.22 * Math.sin(p * Math.PI * 2);
    const glow = ctx.createRadialGradient(Math.round(width * 0.8), offsetY + 120, 20, Math.round(width * 0.8), offsetY + 120, 560);
    glow.addColorStop(0, `rgba(52, 211, 153, ${(0.20 * glowPhase).toFixed(3)})`);
    glow.addColorStop(1, 'rgba(52, 211, 153, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, width, canvasHeight);

    if (offsetY > 0) {
      const bottomY = Math.round(canvasHeight - offsetY * 0.55);
      const bottomGlow = ctx.createRadialGradient(Math.round(width * 0.22), bottomY, 20, Math.round(width * 0.22), bottomY, 520);
      bottomGlow.addColorStop(0, `rgba(16, 185, 129, ${(0.12 * glowPhase).toFixed(3)})`);
      bottomGlow.addColorStop(1, 'rgba(16, 185, 129, 0)');
      ctx.fillStyle = bottomGlow;
      ctx.fillRect(0, 0, width, canvasHeight);
    }

    const frameP = easeOut(p / 0.22);
    ctx.save();
    ctx.globalAlpha = frameP;
    ctx.translate(0, Math.round(offsetY + (1 - frameP) * 26));

    drawRoundedRectCanvas(ctx, 44, 44, width - 88, height - 88, 44);
    ctx.fillStyle = 'rgba(24, 24, 27, 0.84)';
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = 'rgba(63, 63, 70, 0.88)';
    ctx.stroke();

    drawRoundedRectCanvas(ctx, 88, 92, 230, 50, 25);
    ctx.fillStyle = 'rgba(16, 185, 129, 0.16)';
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = 'rgba(52, 211, 153, 0.45)';
    ctx.stroke();

    ctx.fillStyle = '#34D399';
    ctx.font = '800 22px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`TREINO #${log.workoutNumber || 1}`, 203, 125);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#A1A1AA';
    ctx.font = '700 22px system-ui, -apple-system, sans-serif';
    ctx.fillText('APEXPULSE', width - 88, 125);

    const titleP = easeOut((p - 0.08) / 0.22);
    ctx.save();
    ctx.globalAlpha = frameP * titleP;
    ctx.translate(0, Math.round((1 - titleP) * 16));
    ctx.textAlign = 'left';
    ctx.fillStyle = '#F4F4F5';
    ctx.font = '800 54px system-ui, -apple-system, sans-serif';
    const titleLine = truncateCanvasText(ctx, log.routineName || 'Treino concluído', width - 176);
    ctx.fillText(titleLine, 88, 215);

    ctx.fillStyle = '#A1A1AA';
    ctx.font = '500 26px system-ui, -apple-system, sans-serif';
    const dateText = truncateCanvasText(ctx, log.dateLabel || '', width - 176);
    ctx.fillText(dateText, 88, 260);
    ctx.restore();

    const cardTop = 305;
    const cardGap = 20;
    const cardW = Math.round((width - 176 - cardGap * 2) / 3);
    const cardH = 148;
    const countP = easeOut((p - 0.18) / 0.38);

    const targetSec = Math.max(0, Number(log.elapsedSeconds) || 0);
    const animSec = Math.round(targetSec * countP);
    const targetVol = Math.max(0, Number(log.totalVolumeKg) || 0);
    const animVol = Math.round(targetVol * countP);
    const targetPrs = Math.max(0, Number(log.prsCount) || 0);
    const animPrs = Math.round(targetPrs * countP);

    const metrics = [
      {
        label: 'DURAÇÃO',
        value: formatDurationSummary(p >= 0.99 ? targetSec : animSec),
        accent: '#F4F4F5'
      },
      {
        label: 'VOLUME TOTAL',
        value: `${p >= 0.99 ? targetVol : animVol} kg`,
        accent: '#34D399'
      },
      {
        label: 'RECORDES',
        value: `${p >= 0.99 ? targetPrs : animPrs} PR${(p >= 0.99 ? targetPrs : animPrs) === 1 ? '' : 's'}`,
        accent: targetPrs > 0 ? '#FBBF24' : '#E4E4E7'
      }
    ];

    metrics.forEach((m, idx) => {
      const cardReveal = easeOut((p - (0.16 + idx * 0.05)) / 0.24);
      ctx.save();
      ctx.globalAlpha = frameP * cardReveal;
      ctx.translate(0, Math.round((1 - cardReveal) * 18));

      const cx = 88 + idx * (cardW + cardGap);
      drawRoundedRectCanvas(ctx, cx, cardTop, cardW, cardH, 28);
      ctx.fillStyle = '#09090B';
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = '#27272A';
      ctx.stroke();

      ctx.textAlign = 'left';
      ctx.fillStyle = '#71717A';
      ctx.font = '700 19px system-ui, -apple-system, sans-serif';
      ctx.fillText(m.label, cx + 24, cardTop + 48);

      ctx.fillStyle = m.accent;
      ctx.font = '800 34px system-ui, -apple-system, sans-serif';
      ctx.fillText(truncateCanvasText(ctx, m.value, cardW - 44), cx + 24, cardTop + 105);
      ctx.restore();
    });

    const listHeaderP = easeOut((p - 0.34) / 0.16);
    const listStartY = 515;
    ctx.save();
    ctx.globalAlpha = frameP * listHeaderP;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#71717A';
    ctx.font = '800 20px system-ui, -apple-system, sans-serif';
    ctx.fillText('RESUMO DOS EXERCÍCIOS', 88, listStartY);

    ctx.strokeStyle = '#27272A';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(88, listStartY + 18);
    ctx.lineTo(Math.round(88 + (width - 176) * listHeaderP), listStartY + 18);
    ctx.stroke();
    ctx.restore();

    let rowY = listStartY + 72;
    if (visibleRows.length === 0) {
      ctx.save();
      ctx.globalAlpha = frameP * listHeaderP;
      ctx.textAlign = 'left';
      ctx.fillStyle = '#A1A1AA';
      ctx.font = '500 26px system-ui, -apple-system, sans-serif';
      ctx.fillText(truncateCanvasText(ctx, 'Sessão registrada no histórico.', width - 176), 88, rowY);
      ctx.restore();
    } else {
      visibleRows.forEach((ex, i) => {
        const rowStart = 0.40 + i * 0.055;
        const rowP = easeOut((p - rowStart) / 0.18);
        ctx.save();
        ctx.globalAlpha = frameP * rowP;
        ctx.translate(Math.round((1 - rowP) * -22), 0);

        if (i > 0) {
          ctx.strokeStyle = 'rgba(39, 39, 42, 0.7)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(88, rowY - 44);
          ctx.lineTo(width - 88, rowY - 44);
          ctx.stroke();
        }

        ctx.textAlign = 'left';
        ctx.fillStyle = '#34D399';
        ctx.font = '800 25px system-ui, -apple-system, sans-serif';
        const setsPrefix = `${ex.setsCount || 1}× `;
        ctx.fillText(setsPrefix, 88, rowY);
        const prefixW = ctx.measureText(setsPrefix).width;

        ctx.fillStyle = '#E4E4E7';
        ctx.font = '600 26px system-ui, -apple-system, sans-serif';
        const exName = truncateCanvasText(ctx, ex.name || 'Exercício', 520 - prefixW);
        ctx.fillText(exName, Math.round(88 + prefixW), rowY);

        ctx.textAlign = 'right';
        ctx.fillStyle = '#F4F4F5';
        ctx.font = '700 25px system-ui, -apple-system, sans-serif';
        const bestTxt = truncateCanvasText(ctx, ex.bestSetLabel || '', 340);
        ctx.fillText(bestTxt, width - 88, rowY);

        ctx.restore();
        rowY += 76;
      });

      if (extraCount > 0) {
        const extraP = easeOut((p - 0.78) / 0.16);
        ctx.save();
        ctx.globalAlpha = frameP * extraP;
        ctx.textAlign = 'left';
        ctx.fillStyle = '#A1A1AA';
        ctx.font = '600 22px system-ui, -apple-system, sans-serif';
        ctx.fillText(`+ ${extraCount} exercício(s) concluído(s)`, 88, rowY - 12);
        ctx.restore();
      }
    }

    const footerP = easeOut((p - 0.25) / 0.25);
    ctx.save();
    ctx.globalAlpha = frameP * footerP;
    ctx.strokeStyle = '#27272A';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(88, height - 132);
    ctx.lineTo(width - 88, height - 132);
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.fillStyle = '#34D399';
    ctx.font = '800 24px system-ui, -apple-system, sans-serif';
    ctx.fillText('ApexPulse', 88, height - 84);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#71717A';
    ctx.font = '600 22px system-ui, -apple-system, sans-serif';
    ctx.fillText('Treino concluído • RIR / Heavy Duty', width - 88, height - 84);
    ctx.restore();

    ctx.restore();
  };

  const openWorkoutShareModal = (log) => {
    if (!log) return;
    setWorkoutSharePreviewLog(log);
    setWorkoutShareAnimTick((prev) => prev + 1);
  };

  const handleShareWorkoutLog = async (log) => {
    if (!log || sharingWorkoutId === log.id) return;
    setSharingWorkoutId(log.id);
    try {
      const width = 1080;
      const height = 1920;

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d', { alpha: false });
      if (ctx) {
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
      }
      drawWorkoutShareFrame(ctx, width, height, log, 1);

      const dataUrl = canvas.toDataURL('image/png');
      const filename = `apexpulse-treino-${log.workoutNumber || 'resumo'}.png`;
      const shareText = `Treino #${log.workoutNumber || ''} • ${log.routineName || 'Treino'} (${formatDurationSummary(log.elapsedSeconds)} • ${log.totalVolumeKg || 0} kg)`;

      if (isNativeAndroid()) {
        await NativeAlarm.shareWorkoutImage({
          base64: dataUrl,
          filename,
          mimeType: 'image/png',
          text: shareText
        });
      } else {
        const res = await fetch(dataUrl);
        const blob = await res.blob();
        const file = new File([blob], filename, { type: 'image/png' });
        if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
          await navigator.share({
            title: log.routineName || 'Treino ApexPulse',
            text: shareText,
            files: [file]
          });
        } else {
          const link = document.createElement('a');
          link.href = dataUrl;
          link.download = filename;
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
          triggerToast('Imagem do treino salva');
        }
      }
    } catch (err) {
      triggerToast('Não foi possível compartilhar a imagem agora');
    } finally {
      setSharingWorkoutId(null);
    }
  };

  const handleShareAnimatedWorkoutVideo = async (log) => {
    if (!log || sharingAnimatedVideo) return;
    if (typeof MediaRecorder === 'undefined') {
      triggerToast('Vídeo não suportado neste aparelho; enviando imagem');
      await handleShareWorkoutLog(log);
      return;
    }
    setSharingAnimatedVideo(true);
    try {
      const width = 1080;
      const height = 1920;

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d', { alpha: false });

      if (typeof canvas.captureStream !== 'function') {
        throw new Error('captureStream indisponível');
      }

      const backdropCanvas = document.createElement('canvas');
      backdropCanvas.width = width;
      backdropCanvas.height = height;
      const bCtx = backdropCanvas.getContext('2d', { alpha: false });
      const bgGrad = bCtx.createLinearGradient(0, 0, width, height);
      bgGrad.addColorStop(0, '#07090B');
      bgGrad.addColorStop(0.5, '#0D1318');
      bgGrad.addColorStop(1, '#07090B');
      bCtx.fillStyle = bgGrad;
      bCtx.fillRect(0, 0, width, height);

      const preferredTypes = [
        'video/mp4;codecs=avc1.640028',
        'video/mp4;codecs=avc1.4D401F',
        'video/mp4;codecs=avc1.42E01E',
        'video/mp4;codecs=avc1',
        'video/mp4',
        'video/webm;codecs=vp9',
        'video/webm;codecs=vp8',
        'video/webm'
      ];
      const chosenMime = preferredTypes.find((t) => {
        try {
          return MediaRecorder.isTypeSupported(t);
        } catch (e) {
          return false;
        }
      }) || '';

      const stream = canvas.captureStream(0);
      const videoTrack = stream.getVideoTracks && stream.getVideoTracks()[0];
      const recorderOptions = { videoBitsPerSecond: 12000000 };
      if (chosenMime) recorderOptions.mimeType = chosenMime;

      let recorder;
      try {
        recorder = new MediaRecorder(stream, recorderOptions);
      } catch (e) {
        recorder = chosenMime
          ? new MediaRecorder(stream, { mimeType: chosenMime })
          : new MediaRecorder(stream);
      }

      const chunks = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) chunks.push(ev.data);
      };

      const stoppedPromise = new Promise((resolve) => {
        recorder.onstop = () => resolve();
      });

      const pushFrame = (progressVal) => {
        drawWorkoutShareFrame(ctx, width, height, log, progressVal, backdropCanvas);
        if (videoTrack && typeof videoTrack.requestFrame === 'function') {
          try {
            videoTrack.requestFrame();
          } catch (e) {
            // ignore if manual requestFrame is unsupported
          }
        }
      };

      pushFrame(0);
      recorder.start();

      // 7.0s totais: 4.2s de animação fluida + 2.8s de leitura estável, sincronizado ao relógio real (30fps)
      const animDurationMs = 4200;
      const holdDurationMs = 2800;
      const totalDurationMs = animDurationMs + holdDurationMs;
      const targetIntervalMs = 1000 / 30;
      const startTime = performance.now();

      while (true) {
        const now = performance.now();
        const elapsed = now - startTime;
        const progress = Math.min(1, elapsed / animDurationMs);
        pushFrame(progress);
        if (elapsed >= totalDurationMs) break;
        const nextFrameTarget = startTime + Math.ceil((elapsed + 1) / targetIntervalMs) * targetIntervalMs;
        const waitMs = Math.max(4, Math.min(targetIntervalMs, nextFrameTarget - performance.now()));
        await new Promise((r) => setTimeout(r, waitMs));
      }

      pushFrame(1);
      await new Promise((r) => setTimeout(r, 120));

      recorder.stop();
      await stoppedPromise;
      stream.getTracks().forEach((tr) => tr.stop());

      const actualMime = recorder.mimeType || chosenMime || 'video/webm';
      const isMp4 = actualMime.includes('mp4');
      const ext = isMp4 ? 'mp4' : 'webm';
      const cleanMime = isMp4 ? 'video/mp4' : 'video/webm';
      const blob = new Blob(chunks, { type: cleanMime });
      if (!blob || blob.size === 0) {
        throw new Error('Clipe vazio');
      }

      const filename = `apexpulse-treino-${log.workoutNumber || 'resumo'}.${ext}`;
      const shareText = `Treino #${log.workoutNumber || ''} • ${log.routineName || 'Treino'} (${formatDurationSummary(log.elapsedSeconds)} • ${log.totalVolumeKg || 0} kg)`;

      if (isNativeAndroid()) {
        const base64DataUrl = await new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onloadend = () => resolve(String(reader.result || ''));
          reader.onerror = reject;
          reader.readAsDataURL(blob);
        });
        await NativeAlarm.shareWorkoutImage({
          base64: base64DataUrl,
          filename,
          mimeType: cleanMime,
          text: shareText
        });
      } else {
        const file = new File([blob], filename, { type: cleanMime });
        if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
          await navigator.share({
            title: log.routineName || 'Treino ApexPulse',
            text: shareText,
            files: [file]
          });
        } else {
          const url = URL.createObjectURL(blob);
          const link = document.createElement('a');
          link.href = url;
          link.download = filename;
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
          setTimeout(() => URL.revokeObjectURL(url), 4000);
          triggerToast('Clipe animado do treino salvo');
        }
      }
    } catch (err) {
      triggerToast('Não foi possível gerar o clipe animado; enviando imagem');
      await handleShareWorkoutLog(log);
    } finally {
      setSharingAnimatedVideo(false);
    }
  };

  const FINANCE_EXPENSE_TYPES = [
    { id: 'essencial', label: 'Essencial', badge: 'bg-sky-500/15 text-sky-300 border-sky-500/30', dot: '#38BDF8' },
    { id: 'rotina', label: 'Lazer', badge: 'bg-fuchsia-500/15 text-fuchsia-300 border-fuchsia-500/30', dot: '#E879F9' },
    { id: 'objetivo', label: 'Projetos', badge: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30', dot: '#34D399' }
  ];

  const CUSTOM_CATEGORY_PALETTE = [
    { id: 'cyan', label: 'Ciano', badge: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30', dot: '#22D3EE' },
    { id: 'violet', label: 'Violeta', badge: 'bg-violet-500/15 text-violet-300 border-violet-500/30', dot: '#A78BFA' },
    { id: 'amber', label: 'Âmbar', badge: 'bg-amber-500/15 text-amber-300 border-amber-500/30', dot: '#FBBF24' },
    { id: 'emerald', label: 'Verde', badge: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30', dot: '#34D399' },
    { id: 'pink', label: 'Rosa', badge: 'bg-pink-500/15 text-pink-300 border-pink-500/30', dot: '#F472B6' },
    { id: 'indigo', label: 'Índigo', badge: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30', dot: '#818CF8' }
  ];

  const getFinanceCategoriesList = (finObj) => {
    const customList = Array.isArray(finObj?.customCategories) ? finObj.customCategories : [];
    const mappedCustom = customList
      .filter((c) => c && c.id && c.label)
      .map((c) => {
        const pal = CUSTOM_CATEGORY_PALETTE.find((p) => p.id === c.colorId) || CUSTOM_CATEGORY_PALETTE[0];
        return {
          id: String(c.id),
          label: String(c.label).trim().slice(0, 22),
          badge: pal.badge,
          dot: c.dot || pal.dot,
          isCustom: true
        };
      });
    return [...FINANCE_EXPENSE_TYPES, ...mappedCustom];
  };

  const FINANCE_PRIORITIES = [
    { id: 'high', label: 'Alta', hint: 'Urgente / Não pode faltar', badge: 'bg-rose-500/15 text-rose-300 border-rose-500/30', bar: '#FB7185' },
    { id: 'medium', label: 'Média', hint: 'Planejada / Ajustável', badge: 'bg-amber-500/15 text-amber-300 border-amber-500/30', bar: '#FBBF24' },
    { id: 'low', label: 'Baixa', hint: 'Opcional / Pode esperar', badge: 'bg-zinc-700/40 text-zinc-300 border-zinc-600/40', bar: '#A1A1AA' }
  ];

  const getFinanceNextTriggerMillis = (item, nowMillis = Date.now()) => {
    if (!item || item.kind !== 'expense' || !item.alarmEnabled || item.paid) return null;
    const targetTime = /^\d{2}:\d{2}$/.test(item.alarmTime || '') ? item.alarmTime : '09:00';
    const [hh, mm] = targetTime.split(':').map(Number);
    const now = new Date(nowMillis);

    let baseDate = null;
    if (/^\d{4}-\d{2}-\d{2}$/.test(item.dueDate || '')) {
      const [y, m, d] = item.dueDate.split('-').map(Number);
      baseDate = new Date(y, m - 1, d, hh, mm, 0, 0);
      if (item.alarmAdvance === '1_day_before') {
        baseDate.setDate(baseDate.getDate() - 1);
      }
      if (baseDate.getTime() <= nowMillis && item.recurring) {
        while (baseDate.getTime() <= nowMillis) {
          baseDate.setMonth(baseDate.getMonth() + 1);
        }
      }
      return baseDate.getTime() > nowMillis ? baseDate.getTime() : null;
    }

    const candidate = new Date(now.getFullYear(), now.getMonth(), now.getDate(), hh, mm, 0, 0);
    if (candidate.getTime() <= nowMillis) {
      candidate.setDate(candidate.getDate() + 1);
    }
    return candidate.getTime();
  };

  // Aviso na véspera da cobrança de uma assinatura (09:00 do dia anterior ao dia de cobrança).
  const getSubscriptionNextReminderMillis = (sub, nowMillis = Date.now()) => {
    if (!sub || sub.active === false || !sub.remindDayBefore) return null;
    const day = Math.round(Number(sub.billingDay));
    if (!(day >= 1 && day <= 31)) return null;
    const now = new Date(nowMillis);
    for (let off = 0; off < 3; off += 1) {
      const y = now.getFullYear();
      const mo = now.getMonth() + off;
      const dim = new Date(y, mo + 1, 0).getDate();
      const due = new Date(y, mo, Math.min(day, dim));
      const trig = new Date(due.getFullYear(), due.getMonth(), due.getDate() - 1, 9, 0, 0, 0);
      if (trig.getTime() > nowMillis) return trig.getTime();
    }
    return null;
  };

  const formatFinanceMonthLabel = (ym) => {
    const clean = String(ym || getTodayKey().slice(0, 7));
    const [yStr, mStr] = clean.split('-');
    const year = Number(yStr) || new Date().getFullYear();
    const monthIdx = Math.max(0, Math.min(11, (Number(mStr) || 1) - 1));
    const monthName = MONTHS_PT[monthIdx] || 'Mês';
    const currentYear = new Date().getFullYear();
    return year === currentYear ? monthName : `${monthName.slice(0, 3)}/${String(year).slice(-2)}`;
  };

  const shiftFinanceMonth = (delta) => {
    const clean = String(financeMonthFilter || getTodayKey().slice(0, 7));
    const [yStr, mStr] = clean.split('-');
    const d = new Date(Number(yStr) || new Date().getFullYear(), ((Number(mStr) || 1) - 1) + delta, 1);
    const nextYm = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    setFinanceMonthFilter(nextYm);
  };

  const formatBRL = (val) => {
    if (financePrivacy) return 'R$ •••••';
    const num = Number(val) || 0;
    return num.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  };

  const MAX_FINANCE_BALANCE = 999999.99;
  const MAX_FINANCE_ENTRY_AMOUNT = 999999.99;
  const MAX_SUBSCRIPTION_AMOUNT = 999.99;
  const financeBalanceCommitLockRef = useRef(false);

  const sanitizeIntMax = (raw, maxVal, maxLen = 4) => {
    const digits = String(raw ?? '').replace(/[^0-9]/g, '').slice(0, maxLen);
    if (!digits) return '';
    const num = parseInt(digits, 10);
    if (!Number.isFinite(num)) return '';
    return num > maxVal ? String(maxVal) : digits;
  };

  const sanitizeDecimalMax = (raw, maxVal = 300, maxIntDigits = 3, maxDecDigits = 1) => {
    const str = String(raw ?? '').replace(/[^0-9.,]/g, '');
    const sepMatch = str.match(/[.,]/);
    let result = '';
    if (!sepMatch) {
      result = str.slice(0, maxIntDigits);
    } else {
      const idx = sepMatch.index;
      const sep = sepMatch[0];
      const intPart = str.slice(0, idx).replace(/[^0-9]/g, '').slice(0, maxIntDigits);
      const decPart = str.slice(idx + 1).replace(/[^0-9]/g, '').slice(0, maxDecDigits);
      result = `${intPart}${sep}${decPart}`;
    }
    const parsed = parseFloat(result.replace(',', '.'));
    if (Number.isFinite(parsed) && parsed > maxVal) {
      return String(maxVal);
    }
    return result;
  };

  const sanitizeDayOfMonth = (raw) => {
    const digits = String(raw ?? '').replace(/[^0-9]/g, '').slice(0, 2);
    if (!digits) return '';
    const num = parseInt(digits, 10);
    if (!Number.isFinite(num) || num <= 0) return '';
    return num > 31 ? '31' : String(num);
  };

  const sanitizeMoneyInput = (raw, maxIntDigits = 6) => {
    const str = String(raw ?? '').replace(/[^0-9.,]/g, '');
    const sepMatch = str.match(/[.,]/);
    if (!sepMatch) {
      return str.slice(0, maxIntDigits);
    }
    const idx = sepMatch.index;
    const sep = sepMatch[0];
    const intPart = str.slice(0, idx).replace(/[^0-9]/g, '').slice(0, maxIntDigits);
    const decPart = str.slice(idx + 1).replace(/[^0-9]/g, '').slice(0, 2);
    return `${intPart}${sep}${decPart}`;
  };

  const handleUpdateFinanceTotal = (rawVal) => {
    if (financeBalanceCommitLockRef.current) return;
    financeBalanceCommitLockRef.current = true;
    const savedScrollY = typeof window !== 'undefined' ? window.scrollY : 0;
    const cleaned = String(rawVal || '').replace(',', '.').replace(/[^0-9.-]/g, '');
    const parsed = parseFloat(cleaned);
    const nextTotal = Number.isFinite(parsed)
      ? Math.min(MAX_FINANCE_BALANCE, Math.max(0, Number(parsed.toFixed(2))))
      : 0;
    setState((prev) => ({
      ...prev,
      finances: {
        totalBalance: nextTotal,
        entries: Array.isArray(prev.finances?.entries) ? prev.finances.entries : []
      }
    }));
    setEditingFinanceBalance(false);
    if (typeof window !== 'undefined') {
      requestAnimationFrame(() => {
        window.scrollTo({ top: savedScrollY, behavior: 'instant' });
        setTimeout(() => {
          financeBalanceCommitLockRef.current = false;
        }, 120);
      });
    } else {
      financeBalanceCommitLockRef.current = false;
    }
  };

  const handleCreateCustomFinanceCategory = (e) => {
    if (e && e.preventDefault) e.preventDefault();
    const label = String(newCategoryName || '').trim().replace(/\s+/g, ' ').slice(0, 22);
    if (!label) {
      triggerToast('Digite o nome da categoria');
      return;
    }
    const allCats = getFinanceCategoriesList(state.finances);
    const duplicate = allCats.find((c) => c.label.toLowerCase() === label.toLowerCase());
    if (duplicate) {
      setFinanceExpenseType(duplicate.id);
      setNewCategoryName('');
      setNewCategoryOpen(false);
      triggerToast('Categoria já existia e foi selecionada');
      return;
    }
    const slug = label
      .toLowerCase()
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_|_$/g, '') || 'cat';
    const uniqueId = 'custom_' + slug + '_' + Date.now().toString(36).slice(-4);
    const pal = CUSTOM_CATEGORY_PALETTE.find((p) => p.id === newCategoryColor) || CUSTOM_CATEGORY_PALETTE[0];

    setState((prev) => {
      const currentFin = prev.finances || { totalBalance: 0, entries: [], customCategories: [] };
      const existingCustom = Array.isArray(currentFin.customCategories) ? currentFin.customCategories : [];
      return {
        ...prev,
        finances: {
          ...currentFin,
          customCategories: [
            ...existingCustom,
            { id: uniqueId, label, colorId: pal.id, dot: pal.dot }
          ]
        }
      };
    });

    setFinanceExpenseType(uniqueId);
    setNewCategoryName('');
    setNewCategoryOpen(false);
    triggerToast('Categoria criada');
  };

  const handleDeleteCustomFinanceCategory = (catId) => {
    const cleanId = String(catId || '');
    if (!cleanId) return;
    setState((prev) => {
      const currentFin = prev.finances || { totalBalance: 0, entries: [], customCategories: [] };
      const existingCustom = Array.isArray(currentFin.customCategories) ? currentFin.customCategories : [];
      const nextCustom = existingCustom.filter((c) => String(c?.id || '') !== cleanId);
      const existingEntries = Array.isArray(currentFin.entries) ? currentFin.entries : [];
      const nextEntries = existingEntries.map((item) =>
        item && item.expenseType === cleanId
          ? { ...item, expenseType: 'essencial' }
          : item
      );
      return {
        ...prev,
        finances: {
          ...currentFin,
          customCategories: nextCustom,
          entries: nextEntries
        }
      };
    });
    if (financeExpenseType === cleanId) {
      setFinanceExpenseType('essencial');
    }
    if (editFinanceExpenseType === cleanId) {
      setEditFinanceExpenseType('essencial');
    }
    triggerToast('Categoria removida');
  };

  const handleAddFinanceEntry = (e) => {
    if (e && e.preventDefault) e.preventDefault();
    const cleaned = String(financeAmount || '').replace(',', '.').replace(/[^0-9.]/g, '');
    const rawAmount = parseFloat(cleaned);
    if (!Number.isFinite(rawAmount) || rawAmount <= 0) {
      triggerToast('Informe um valor maior que zero');
      return;
    }
    if (rawAmount > MAX_FINANCE_ENTRY_AMOUNT) {
      triggerToast('Valor máximo por lançamento: R$ 999.999,99');
      return;
    }
    const amount = Number(rawAmount.toFixed(2));
    const allCategories = getFinanceCategoriesList(state.finances);
    const cleanTitle = (financeTitle || '').trim().slice(0, 40) || (
      financeKind === 'income'
        ? 'Entrada'
        : allCategories.find((t) => t.id === financeExpenseType)?.label || 'Despesa'
    );
    const now = new Date();
    const todayStr = getTodayKey(now);
    const curHHMM = String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0');

    const cleanIncomeDate = financeKind === 'income' && /^\d{4}-\d{2}-\d{2}$/.test(financeIncomeDate || '')
      ? financeIncomeDate
      : todayStr;
    const cleanIncomeTime = financeKind === 'income' && /^\d{2}:\d{2}$/.test(financeIncomeTime || '')
      ? financeIncomeTime
      : curHHMM;

    const cleanDueDate = financeKind === 'expense' && /^\d{4}-\d{2}-\d{2}$/.test(financeDueDate || '')
      ? financeDueDate
      : '';

    const targetMonth = financeKind === 'income'
      ? cleanIncomeDate.slice(0, 7)
      : (cleanDueDate
          ? cleanDueDate.slice(0, 7)
          : (financeMonthFilter || todayStr.slice(0, 7)));

    const dateKey = financeKind === 'income'
      ? cleanIncomeDate
      : (cleanDueDate || (targetMonth === todayStr.slice(0, 7) ? todayStr : `${targetMonth}-01`));

    const entryTime = financeKind === 'income' ? cleanIncomeTime : curHHMM;
    const [incH, incM] = entryTime.split(':').map((n) => parseInt(n, 10) || 0);
    const [dy, dm, dd] = dateKey.split('-').map((n) => parseInt(n, 10) || 0);
    const entryTimestamp = dy && dm && dd
      ? new Date(dy, dm - 1, dd, incH, incM, now.getSeconds()).getTime()
      : Date.now();

    const cleanAlarmTime = /^\d{2}:\d{2}$/.test(financeAlarmTime || '') ? financeAlarmTime : '09:00';
    const hasExclusiveAlarm = financeKind === 'expense' && Boolean(financeAlarmEnabled);
    if (hasExclusiveAlarm) {
      const finConflictDate = getFinanceAlarmTriggerDateKey({
        dueDate: cleanDueDate,
        alarmAdvance: financeAlarmAdvance === '1_day_before' ? '1_day_before' : 'same_day',
        date: dateKey
      }, dateKey);
      const conflict = findAlarmSlotConflict({
        dateKey: finConflictDate,
        timeHHMM: cleanAlarmTime,
        weekType: state.currentRotationWeek,
        alarmsList: state.alarms,
        todosList: state.todos,
        financesEntries: state.finances?.entries || []
      });
      if (conflict) {
        setRedConflictCard(conflict);
        return;
      }
    }
    const newEntry = {
      id: 'fin_' + Date.now() + '_' + randSuffix(6),
      kind: financeKind,
      amount: Number(amount.toFixed(2)),
      title: cleanTitle,
      expenseType: financeKind === 'expense' ? financeExpenseType : 'entrada',
      priority: financeKind === 'expense' ? financePriority : 'medium',
      recurring: Boolean(financeRecurring),
      dueDate: cleanDueDate,
      alarmEnabled: hasExclusiveAlarm,
      alarmTime: cleanAlarmTime,
      alarmAdvance: financeAlarmAdvance === '1_day_before' ? '1_day_before' : 'same_day',
      alarmLastFiredKey: '',
      paid: financeKind === 'income' ? true : !cleanDueDate,
      date: dateKey,
      time: entryTime,
      createdAt: entryTimestamp,
      monthKey: targetMonth
    };

    setState((prev) => {
      const currentFin = prev.finances || { totalBalance: 0, entries: [], customCategories: [] };
      const prevTotal = Number(currentFin.totalBalance) || 0;
      const nextTotal = financeKind === 'income'
        ? Number((prevTotal + newEntry.amount).toFixed(2))
        : Number((prevTotal - newEntry.amount).toFixed(2));
      return {
        ...prev,
        finances: {
          ...currentFin,
          totalBalance: nextTotal,
          entries: [newEntry, ...(Array.isArray(currentFin.entries) ? currentFin.entries : [])]
        }
      };
    });

    if (targetMonth && targetMonth !== financeMonthFilter) {
      setFinanceMonthFilter(targetMonth);
    }
    setFinanceAmount('');
    setFinanceTitle('');
    setFinanceRecurring(false);
    setFinanceDueDate('');
    setFinanceAlarmEnabled(false);
    setFinanceAlarmTime('09:00');
    setFinanceAlarmAdvance('same_day');
    const resetNow = new Date();
    setFinanceIncomeDate(getTodayKey(resetNow));
    setFinanceIncomeTime(
      String(resetNow.getHours()).padStart(2, '0') + ':' + String(resetNow.getMinutes()).padStart(2, '0')
    );
    triggerToast(
      financeKind === 'income'
        ? 'Entrada adicionada'
        : hasExclusiveAlarm
          ? `Despesa salva com alarme (${cleanAlarmTime})`
          : 'Despesa adicionada'
    );
  };

  const handleToggleFinancePaid = (entryId) => {
    setState((prev) => {
      const currentFin = prev.finances || { totalBalance: 0, entries: [] };
      const list = Array.isArray(currentFin.entries) ? currentFin.entries : [];
      const nextList = list.map((item) =>
        item.id === entryId ? { ...item, paid: !item.paid } : item
      );
      return {
        ...prev,
        finances: {
          ...currentFin,
          entries: nextList
        }
      };
    });
  };

  const handleDeleteFinanceEntry = (entryId) => {
    setState((prev) => {
      const currentFin = prev.finances || { totalBalance: 0, entries: [] };
      const list = Array.isArray(currentFin.entries) ? currentFin.entries : [];
      const target = list.find((item) => item.id === entryId);
      let nextTotal = Number(currentFin.totalBalance) || 0;
      if (target) {
        nextTotal = target.kind === 'income'
          ? Number((nextTotal - (Number(target.amount) || 0)).toFixed(2))
          : Number((nextTotal + (Number(target.amount) || 0)).toFixed(2));
      }
      return {
        ...prev,
        finances: {
          totalBalance: nextTotal,
          entries: list.filter((item) => item.id !== entryId)
        }
      };
    });
    triggerToast('Movimentação removida');
  };

  const startEditingFinanceEntry = (item) => {
    if (!item) return;
    setEditingFinanceId(item.id);
    setEditFinanceTitle(item.title || '');
    setEditFinanceAmount(String(item.amount ?? ''));
    setEditFinanceExpenseType(item.expenseType || 'essencial');
    setEditFinancePriority(item.priority || 'high');
    setEditFinanceDueDate(item.dueDate || '');
    setEditFinanceRecurring(Boolean(item.recurring));
    setEditFinanceAlarmEnabled(Boolean(item.alarmEnabled));
    setEditFinanceAlarmTime(/^\d{2}:\d{2}$/.test(item.alarmTime || '') ? item.alarmTime : '09:00');
    setEditFinanceAlarmAdvance(item.alarmAdvance === '1_day_before' ? '1_day_before' : 'same_day');
  };

  const cancelEditingFinanceEntry = () => {
    setEditingFinanceId(null);
    setEditFinanceTitle('');
    setEditFinanceAmount('');
    setEditFinanceDueDate('');
    setEditFinanceRecurring(false);
    setEditFinanceAlarmEnabled(false);
    setEditFinanceAlarmTime('09:00');
    setEditFinanceAlarmAdvance('same_day');
  };

  const saveEditedFinanceEntry = (entryId) => {
    const cleaned = String(editFinanceAmount || '').replace(',', '.').replace(/[^0-9.]/g, '');
    const nextAmount = parseFloat(cleaned);
    if (!Number.isFinite(nextAmount) || nextAmount <= 0) {
      triggerToast('Informe um valor maior que zero');
      return;
    }
    if (nextAmount > MAX_FINANCE_ENTRY_AMOUNT) {
      triggerToast('Valor máximo por lançamento: R$ 999.999,99');
      return;
    }
    const roundedAmount = Number(nextAmount.toFixed(2));
    const cleanTitle = (editFinanceTitle || '').trim().slice(0, 40) || 'Despesa';
    const cleanDue = /^\d{4}-\d{2}-\d{2}$/.test(editFinanceDueDate || '') ? editFinanceDueDate : '';
    const cleanTime = /^\d{2}:\d{2}$/.test(editFinanceAlarmTime || '') ? editFinanceAlarmTime : '09:00';
    const existingFinEntry = (Array.isArray(state.finances?.entries) ? state.finances.entries : []).find((it) => it.id === entryId);
    if (existingFinEntry && existingFinEntry.kind === 'expense' && editFinanceAlarmEnabled) {
      const checkDateKey = getFinanceAlarmTriggerDateKey({
        dueDate: cleanDue,
        alarmAdvance: editFinanceAlarmAdvance === '1_day_before' ? '1_day_before' : 'same_day',
        date: cleanDue || existingFinEntry.date || getTodayKey()
      }, cleanDue || existingFinEntry.date || getTodayKey());
      const conflict = findAlarmSlotConflict({
        dateKey: checkDateKey,
        timeHHMM: cleanTime,
        weekType: state.currentRotationWeek,
        alarmsList: state.alarms,
        todosList: state.todos,
        financesEntries: state.finances?.entries || [],
        ignoreFinanceId: entryId
      });
      if (conflict) {
        setRedConflictCard(conflict);
        return;
      }
    }

    setState((prev) => {
      const currentFin = prev.finances || { totalBalance: 0, entries: [] };
      const list = Array.isArray(currentFin.entries) ? currentFin.entries : [];
      const target = list.find((it) => it.id === entryId);
      if (!target) return prev;

      const oldAmount = Number(target.amount) || 0;
      const deltaSigned = target.kind === 'income'
        ? (roundedAmount - oldAmount)
        : (oldAmount - roundedAmount);
      const nextTotal = Number(((Number(currentFin.totalBalance) || 0) + deltaSigned).toFixed(2));

      const nextMonthKey = cleanDue ? cleanDue.slice(0, 7) : target.monthKey;
      const nextDateKey = cleanDue || target.date;
      const isExpense = target.kind === 'expense';

      const wantsAlarm = isExpense && Boolean(editFinanceAlarmEnabled);
      const nextList = list.map((it) => {
        if (it.id !== entryId) return it;
        return {
          ...it,
          title: cleanTitle,
          amount: roundedAmount,
          expenseType: isExpense ? editFinanceExpenseType : it.expenseType,
          priority: isExpense ? editFinancePriority : it.priority,
          dueDate: isExpense ? cleanDue : '',
          recurring: Boolean(editFinanceRecurring),
          alarmEnabled: wantsAlarm,
          alarmTime: cleanTime,
          alarmAdvance: editFinanceAlarmAdvance === '1_day_before' ? '1_day_before' : 'same_day',
          alarmLastFiredKey: '',
          paid: wantsAlarm ? false : it.paid,
          date: nextDateKey,
          monthKey: nextMonthKey
        };
      });

      return {
        ...prev,
        finances: {
          totalBalance: nextTotal,
          entries: nextList
        }
      };
    });

    if (cleanDue) {
      const editedMonth = cleanDue.slice(0, 7);
      if (editedMonth && editedMonth !== financeMonthFilter) {
        setFinanceMonthFilter(editedMonth);
      }
    }
    setDismissedAlarmKey('');
    cancelEditingFinanceEntry();
    if (editFinanceAlarmEnabled) {
      triggerToast(`Lançamento atualizado • Alarme ativo (${cleanTime})`);
    }
  };

  const handleSkipOnboarding = () => {
    setState((prev) => ({
      ...prev,
      onboardingCompleted: true
    }));
  };

  const handleCompleteOnboarding = (e) => {
    if (e && e.preventDefault) e.preventDefault();
    const cleanWeight = clampWeightKg(parseFloat(String(onboardingWeight || '').replace(',', '.')), 68);
    const cleanHeight = clampHeightCm(parseFloat(String(onboardingHeight || '').replace(',', '.')), 171);
    const cleanGender = normalizeProfileGender(onboardingGender);
    const rawOnbBd = String(onboardingBirthDate || '').trim();
    const cleanBirthDate = /^\d{4}-\d{2}-\d{2}$/.test(rawOnbBd) ? rawOnbBd : '';
    const cleanAge = cleanBirthDate
      ? calculateAgeFromBirthDate(cleanBirthDate, onboardingAge)
      : clampAge(onboardingAge);
    const metabId = METABOLISM_RATE_OPTIONS.some((o) => o.id === onboardingMetabolism)
      ? onboardingMetabolism
      : 'normal';
    const workoutId = WORKOUT_FREQUENCY_OPTIONS.some((o) => o.id === onboardingWorkoutFreq)
      ? onboardingWorkoutFreq
      : 'moderate';
    const cardioId = CARDIO_FREQUENCY_OPTIONS.some((o) => o.id === onboardingCardioFreq)
      ? onboardingCardioFreq
      : 'none';

    const calculatedTargets = computeCalculatedPhaseTargets({
      weightKg: cleanWeight,
      heightCm: cleanHeight,
      age: cleanAge,
      gender: cleanGender,
      workoutFreq: workoutId,
      cardioFreq: cardioId,
      metabolismRate: metabId
    });

    const activePhase = state.caloriePhase && calculatedTargets[state.caloriePhase]
      ? state.caloriePhase
      : 'maintenance';

    setState((prev) => ({
      ...prev,
      onboardingCompleted: true,
      metabolismRate: metabId,
      workoutFreq: workoutId,
      cardioFreq: cardioId,
      phaseCalorieTargets: calculatedTargets,
      calorieGoal: calculatedTargets[activePhase],
      customPhaseOverrides: {
        cutting: false,
        maintenance: false,
        bulking: false
      },
      profile: {
        ...prev.profile,
        gender: cleanGender,
        birthDate: cleanBirthDate,
        birthDateUserSet: Boolean(cleanBirthDate),
        weight: cleanWeight,
        height: cleanHeight,
        age: cleanAge
      }
    }));
  };

  const TODO_AREAS = [
    { id: 'estudos', label: 'Estudos', badge: 'bg-sky-500/15 text-sky-300 border-sky-500/30' },
    { id: 'treino', label: 'Treino', badge: 'bg-violet-500/15 text-violet-300 border-violet-500/30' },
    { id: 'pessoal', label: 'Pessoal', badge: 'bg-amber-500/15 text-amber-300 border-amber-500/30' },
    { id: 'projetos', label: 'Projetos', badge: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30' }
  ];

  const TODO_PRIORITIES = [
    { id: 'high', label: 'Alta', badge: 'bg-rose-500/15 text-rose-300 border-rose-500/30' },
    { id: 'medium', label: 'Média', badge: 'bg-amber-500/15 text-amber-300 border-amber-500/30' },
    { id: 'low', label: 'Baixa', badge: 'bg-zinc-700/40 text-zinc-300 border-zinc-600/40' }
  ];

  const TODO_REPEAT_OPTIONS = [
    { id: 'none', label: 'Não repetir' },
    { id: 'daily', label: 'Diária' },
    { id: 'weekdays', label: 'Seg–Sex' },
    { id: 'weekly', label: 'Semanal' }
  ];

  const getTomorrowKey = () => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return getTodayKey(d);
  };

  const getNowTimeHHMM = () => {
    const d = new Date();
    return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
  };

  const isTodoOverdue = (t) => {
    if (!t || t.completed) return false;
    const todayKey = getTodayKey();
    const nowTime = getNowTimeHHMM();
    if (t.dueDate && t.dueDate < todayKey) return true;
    if (t.dueDate === todayKey && t.dueTime && /^\d{2}:\d{2}$/.test(t.dueTime)) {
      return t.dueTime < nowTime;
    }
    return false;
  };

  const formatTodoWhatToDo = (title, subtasks = [], areaId = '') => {
    const cleanTitle = String(title || 'Tarefa').trim();
    return cleanTitle || 'Tarefa';
  };

  const getFinanceAlarmTriggerDateKey = (finEntry, fallbackDateKey = null) => {
    if (!finEntry) return fallbackDateKey || getTodayKey();
    const rawDue = /^\d{4}-\d{2}-\d{2}$/.test(finEntry.dueDate || '')
      ? finEntry.dueDate
      : (fallbackDateKey || getTodayKey());
    const [y, m, d] = rawDue.split('-').map(Number);
    const dt = new Date(y, (m || 1) - 1, d || 1);
    if (finEntry.alarmAdvance === '1_day_before') {
      dt.setDate(dt.getDate() - 1);
    }
    return getTodayKey(dt);
  };

  const findAlarmSlotConflict = ({
    dateKey,
    timeHHMM,
    weekType,
    alarmsList,
    todosList,
    financesEntries = [],
    ignoreLinkedTodoId = null,
    ignoreAlarmId = null,
    ignoreFinanceId = null
  }) => {
    if (!/^\d{2}:\d{2}$/.test(String(timeHHMM || ''))) return null;
    const targetDate = dateKey || getTodayKey();
    const [y, m, d] = targetDate.split('-').map(Number);
    const dt = new Date(y, (m || 1) - 1, d || 1);
    const dayOfWeek = dt.getDay();

    const activeAlarms = Array.isArray(alarmsList) ? alarmsList : [];
    for (const al of activeAlarms) {
      if (!al || !al.enabled || al.time !== timeHHMM) continue;
      if (ignoreAlarmId && al.id === ignoreAlarmId) continue;
      if (al.linkedTodoId && ignoreLinkedTodoId && al.linkedTodoId === ignoreLinkedTodoId) continue;
      if (al.scheduleMode === 'calendar') {
        if (Array.isArray(al.specificDates) && al.specificDates.includes(targetDate)) {
          return {
            source: 'alarm',
            originLabel: 'aba Alarmes',
            name: al.label || 'Alarme',
            dateKey: targetDate,
            timeHHMM
          };
        }
      } else {
        const days = al.rotative
          ? (weekType === 'B' ? al.weekBDays : al.weekADays)
          : al.weekADays;
        if (Array.isArray(days) && days.includes(dayOfWeek)) {
          return {
            source: 'alarm',
            originLabel: 'aba Alarmes',
            name: al.label || 'Alarme',
            dateKey: targetDate,
            timeHHMM
          };
        }
      }
    }

    const allT = Array.isArray(todosList) ? todosList : [];
    for (const td of allT) {
      if (!td || td.completed || !td.alarmEnabled || td.dueTime !== timeHHMM) continue;
      if (ignoreLinkedTodoId && td.id === ignoreLinkedTodoId) continue;
      if ((td.dueDate || getTodayKey()) === targetDate) {
        return {
          source: 'task',
          originLabel: 'Tarefas',
          name: td.title || 'Tarefa',
          dateKey: targetDate,
          timeHHMM
        };
      }
    }

    const allFin = Array.isArray(financesEntries) ? financesEntries : [];
    for (const fe of allFin) {
      if (!fe || fe.kind !== 'expense' || !fe.alarmEnabled || fe.paid) continue;
      if (ignoreFinanceId && fe.id === ignoreFinanceId) continue;
      const feTime = /^\d{2}:\d{2}$/.test(fe.alarmTime || '') ? fe.alarmTime : '09:00';
      if (feTime !== timeHHMM) continue;
      const feTriggerDate = getFinanceAlarmTriggerDateKey(fe, fe.date || targetDate);
      if (feTriggerDate === targetDate || (!fe.dueDate && !fe.recurring)) {
        const catObj = getFinanceCategoriesList(state.finances).find((t) => t.id === fe.expenseType);
        return {
          source: 'finance',
          originLabel: catObj ? `Finanças • ${catObj.label}` : 'Finanças',
          name: fe.title || 'Despesa',
          dateKey: targetDate,
          timeHHMM
        };
      }
    }

    return null;
  };


  const renderRedConflictCard = (conflictObj, onClose, extraAction = null) => {
    if (!conflictObj) return null;
    const rawOrigin = conflictObj.originLabel || (
      conflictObj.source === 'finance'
        ? 'Finanças'
        : conflictObj.source === 'task'
          ? 'Tarefas'
          : 'aba Alarmes'
    );
    const whereText = rawOrigin === 'aba Alarmes'
      ? 'na aba Alarmes'
      : `em ${rawOrigin}`;
    return (
      <section className="bg-rose-950/50 border border-rose-500/45 rounded-3xl p-4 space-y-3">
        <div className="space-y-1">
          <span className="text-[10px] font-extrabold uppercase tracking-wider text-rose-300 block">
            Horário bloqueado por conflito
          </span>
          <p className="text-xs text-zinc-100 leading-relaxed">
            Já existe um alarme às <strong className="tabular-nums text-rose-200">{conflictObj.timeHHMM}</strong>
            {conflictObj.dateKey ? (
              <>
                {' '}no dia <strong className="tabular-nums text-rose-200">{conflictObj.dateKey.split('-').reverse().join('/')}</strong>
              </>
            ) : null}{' '}
            <strong>{whereText}</strong> ({conflictObj.name}). Para evitar conflitos e toques simultâneos, o alarme neste horário está bloqueado.
          </p>
        </div>
        <div className={extraAction ? 'grid grid-cols-2 gap-2 text-xs font-bold' : 'flex justify-end text-xs font-bold'}>
          {extraAction}
          <button
            type="button"
            onClick={onClose}
            className="py-2 px-3.5 rounded-xl bg-zinc-900 border border-zinc-700 text-zinc-200 hover:bg-zinc-800 transition"
          >
            Ajustar horário
          </button>
        </div>
      </section>
    );
  };

  const formatAlarmConflictMessage = (conflict) => {
    if (!conflict) return '';
    const rawOrigin = conflict.originLabel || (
      conflict.source === 'finance'
        ? 'Finanças'
        : conflict.source === 'task'
          ? 'Tarefas'
          : 'aba Alarmes'
    );
    const whereFormatted = rawOrigin === 'aba Alarmes'
      ? 'na aba Alarmes'
      : rawOrigin.startsWith('Finanças')
        ? `em ${rawOrigin}`
        : `em ${rawOrigin}`;
    const dateFmt = /^\d{4}-\d{2}-\d{2}$/.test(conflict.dateKey || '')
      ? conflict.dateKey.split('-').reverse().join('/')
      : '';
    const datePart = dateFmt ? ` no dia ${dateFmt}` : '';
    return `Já existe um alarme às ${conflict.timeHHMM}${datePart} ${whereFormatted} ("${conflict.name}"). Escolha outro horário.`;
  };

  const buildLinkedAlarmForTodo = ({ todoObj, existingAlarms = [], weekType = 'A' }) => {
    const targetDate = todoObj.dueDate || getTodayKey();
    const [y, m, d] = targetDate.split('-').map(Number);
    const dt = new Date(y, (m || 1) - 1, d || 1);
    const dayIdx = dt.getDay();
    const existing = existingAlarms.find((a) => a.linkedTodoId === todoObj.id);
    const labelText = formatTodoWhatToDo(todoObj.title, todoObj.subtasks, todoObj.area);
    const cleanSubs = Array.isArray(todoObj.subtasks)
      ? todoObj.subtasks.map((s) => ({ id: s.id, text: s.text, done: Boolean(s.done) }))
      : [];

    return {
      id: existing?.id || ('al_todo_' + todoObj.id),
      notiId: existing?.notiId || uniqueNotiId((existingAlarms || []).map((a) => a.notiId), 5000, 9000),
      linkedTodoId: todoObj.id,
      isTaskAlarm: true,
      taskPriority: todoObj.priority || 'medium',
      taskSubtasks: cleanSubs,
      label: labelText,
      time: todoObj.dueTime,
      enabled: true,
      scheduleMode: 'calendar',
      rotative: false,
      weekADays: [dayIdx],
      weekBDays: [dayIdx],
      specificDates: [targetDate],
      xpReward: 15
    };
  };

  const getNextRecurringDateKey = (baseDateKey, repeatMode) => {
    const base = /^\d{4}-\d{2}-\d{2}$/.test(String(baseDateKey || ''))
      ? new Date(Number(baseDateKey.slice(0, 4)), Number(baseDateKey.slice(5, 7)) - 1, Number(baseDateKey.slice(8, 10)))
      : new Date();
    if (repeatMode === 'daily') {
      base.setDate(base.getDate() + 1);
      return getTodayKey(base);
    }
    if (repeatMode === 'weekdays') {
      base.setDate(base.getDate() + 1);
      while (base.getDay() === 0 || base.getDay() === 6) {
        base.setDate(base.getDate() + 1);
      }
      return getTodayKey(base);
    }
    if (repeatMode === 'weekly') {
      base.setDate(base.getDate() + 7);
      return getTodayKey(base);
    }
    return '';
  };

  const handleAddDraftSubtask = () => {
    const text = (todoSubtaskDraft || '').trim();
    if (!text) return;
    setTodoDraftSubtasks((prev) => [
      ...prev,
      { id: 'sub_' + Date.now() + '_' + randSuffix(6), text, done: false }
    ]);
    setTodoSubtaskDraft('');
  };

  const commitTodoCreation = (overrideAlarmFlag = null) => {
    const clean = (todoTitle || '').trim();
    if (!clean) {
      triggerToast('Digite o nome da tarefa');
      return;
    }
    const todayKey = getTodayKey();
    let dueDate = '';
    if (todoDueMode === 'today') dueDate = todayKey;
    else if (todoDueMode === 'tomorrow') dueDate = getTomorrowKey();
    else if (todoDueMode === 'custom') dueDate = todoCustomDate || todayKey;

    const cleanTime = /^\d{2}:\d{2}$/.test(String(todoDueTime || '').trim()) ? String(todoDueTime).trim() : '';
    const forceWithoutAlarm = overrideAlarmFlag === false;
    const wantsAlarm = forceWithoutAlarm ? false : Boolean(todoAlarmEnabled && cleanTime);

    if (wantsAlarm && !cleanTime) {
      triggerToast('Defina uma hora para ativar o alarme da tarefa');
      return;
    }

    const effectiveDate = dueDate || todayKey;
    if (wantsAlarm && !forceWithoutAlarm) {
      const conflict = findAlarmSlotConflict({
        dateKey: effectiveDate,
        timeHHMM: cleanTime,
        weekType: state.currentRotationWeek,
        alarmsList: state.alarms,
        todosList: state.todos,
        financesEntries: state.finances?.entries || []
      });
      if (conflict) {
        setAlarmConflictWarning({
          ...conflict,
          pendingPayload: { clean, dueDate, cleanTime }
        });
        return;
      }
    }

    const newTodo = {
      id: 'todo_' + Date.now() + '_' + randSuffix(6),
      title: clean,
      area: todoCategory,
      priority: todoPriority,
      dueDate,
      dueTime: cleanTime,
      alarmEnabled: wantsAlarm,
      myDay: todoDueMode === 'today' || dueDate === todayKey,
      repeat: todoRepeat,
      completed: false,
      completedDate: '',
      subtasks: todoDraftSubtasks,
      createdAt: Date.now()
    };

    setState((prev) => {
      const prevAlarms = Array.isArray(prev.alarms) ? prev.alarms : [];
      const nextAlarms = wantsAlarm
        ? [...prevAlarms.filter((a) => a.linkedTodoId !== newTodo.id), buildLinkedAlarmForTodo({
            todoObj: newTodo,
            existingAlarms: prevAlarms,
            weekType: prev.currentRotationWeek
          })]
        : prevAlarms;

      return {
        ...prev,
        alarms: nextAlarms,
        todos: [newTodo, ...(Array.isArray(prev.todos) ? prev.todos : [])]
      };
    });

    setTodoTitle('');
    setTodoDueTime('');
    setTodoAlarmEnabled(false);
    setAlarmConflictWarning(null);
    setTodoDraftSubtasks([]);
    setTodoSubtaskDraft('');
    setTodoRepeat('none');
    triggerToast(wantsAlarm ? `Tarefa e alarme (${cleanTime}) salvos` : 'Tarefa adicionada');
  };

  const handleAddTodo = (e) => {
    if (e && e.preventDefault) e.preventDefault();
    commitTodoCreation(null);
  };

  const handleToggleTodo = (todoId) => {
    const todayKey = getTodayKey();
    let xpEarned = 0;
    let spawnedNext = false;

    setState((prev) => {
      const list = Array.isArray(prev.todos) ? prev.todos : [];
      const target = list.find((t) => t.id === todoId);
      if (!target) return prev;

      const nextCompleted = !target.completed;
      if (nextCompleted && !target.xpAwarded) {
        xpEarned = 15;
      }

      let updatedList = list.map((t) =>
        t.id === todoId
          ? {
              ...t,
              completed: nextCompleted,
              completedDate: nextCompleted ? todayKey : '',
              alarmEnabled: nextCompleted ? false : t.alarmEnabled,
              xpAwarded: nextCompleted ? true : t.xpAwarded
            }
          : t
      );

      let updatedAlarms = Array.isArray(prev.alarms) ? prev.alarms : [];
      if (nextCompleted) {
        updatedAlarms = updatedAlarms.map((al) =>
          al.linkedTodoId === todoId ? { ...al, enabled: false } : al
        );
      }

      if (nextCompleted && target.repeat && target.repeat !== 'none') {
        const nextDue = getNextRecurringDateKey(target.dueDate || todayKey, target.repeat);
        const alreadyExists = updatedList.some(
          (item) => !item.completed && item.title === target.title && item.dueDate === nextDue
        );
        if (!alreadyExists && nextDue) {
          spawnedNext = true;
          const nextTodo = {
            ...target,
            id: 'todo_' + Date.now() + '_' + randSuffix(6),
            dueDate: nextDue,
            myDay: nextDue === todayKey,
            completed: false,
            completedDate: '',
            alarmEnabled: Boolean(target.alarmEnabled && target.dueTime),
            xpAwarded: false,
            subtasks: Array.isArray(target.subtasks)
              ? target.subtasks.map((s) => ({ ...s, done: false }))
              : [],
            createdAt: Date.now()
          };
          updatedList = [nextTodo, ...updatedList];
          if (nextTodo.alarmEnabled && nextTodo.dueTime) {
            updatedAlarms = [
              ...updatedAlarms,
              buildLinkedAlarmForTodo({
                todoObj: nextTodo,
                existingAlarms: updatedAlarms,
                weekType: prev.currentRotationWeek
              })
            ];
          }
        }
      }

      return {
        ...prev,
        xp: (Number(prev.xp) || 0) + xpEarned,
        alarms: updatedAlarms,
        todos: updatedList
      };
    });

    if (xpEarned > 0) {
      triggerToast(spawnedNext ? `+${xpEarned} XP • Próxima recorrência agendada` : `+${xpEarned} XP • Tarefa concluída`);
    }
  };

  const handleToggleTodoAlarm = (todoId) => {
    const targetTodo = (Array.isArray(state.todos) ? state.todos : []).find((t) => t.id === todoId);
    if (!targetTodo) return;

    if (!targetTodo.alarmEnabled) {
      if (!targetTodo.dueTime) {
        triggerToast('Essa tarefa não tem hora definida');
        return;
      }
      const conflict = findAlarmSlotConflict({
        dateKey: targetTodo.dueDate || getTodayKey(),
        timeHHMM: targetTodo.dueTime,
        weekType: state.currentRotationWeek,
        alarmsList: state.alarms,
        todosList: state.todos,
        financesEntries: state.finances?.entries || [],
        ignoreLinkedTodoId: todoId
      });
      if (conflict) {
        setAlarmConflictWarning({
          ...conflict,
          pendingPayload: null
        });
        return;
      }
    }

    setState((prev) => {
      const list = Array.isArray(prev.todos) ? prev.todos : [];
      const current = list.find((t) => t.id === todoId);
      if (!current) return prev;
      const nextEnabled = !current.alarmEnabled;
      const nextList = list.map((t) => (t.id === todoId ? { ...t, alarmEnabled: nextEnabled } : t));
      const updatedTodo = nextList.find((t) => t.id === todoId);
      const prevAlarms = Array.isArray(prev.alarms) ? prev.alarms : [];

      let nextAlarms = prevAlarms;
      if (nextEnabled && updatedTodo?.dueTime) {
        const filtered = prevAlarms.filter((a) => a.linkedTodoId !== todoId);
        nextAlarms = [
          ...filtered,
          buildLinkedAlarmForTodo({
            todoObj: updatedTodo,
            existingAlarms: prevAlarms,
            weekType: prev.currentRotationWeek
          })
        ];
      } else {
        nextAlarms = prevAlarms.map((a) => (a.linkedTodoId === todoId ? { ...a, enabled: false } : a));
      }

      return {
        ...prev,
        alarms: nextAlarms,
        todos: nextList
      };
    });
  };

  const handleToggleTodoMyDay = (todoId) => {
    const todayKey = getTodayKey();
    setState((prev) => {
      const list = Array.isArray(prev.todos) ? prev.todos : [];
      return {
        ...prev,
        todos: list.map((t) => {
          if (t.id !== todoId) return t;
          const nextMyDay = !t.myDay;
          return {
            ...t,
            myDay: nextMyDay,
            dueDate: nextMyDay && !t.dueDate ? todayKey : t.dueDate
          };
        })
      };
    });
  };

  const handleToggleSubtask = (todoId, subId) => {
    setState((prev) => {
      const list = Array.isArray(prev.todos) ? prev.todos : [];
      let updatedSubs = null;
      const nextList = list.map((t) => {
        if (t.id !== todoId) return t;
        const subs = Array.isArray(t.subtasks) ? t.subtasks : [];
        updatedSubs = subs.map((s) => (s.id === subId ? { ...s, done: !s.done } : s));
        return {
          ...t,
          subtasks: updatedSubs
        };
      });
      const nextAlarms = updatedSubs
        ? (Array.isArray(prev.alarms) ? prev.alarms : []).map((al) =>
            al.linkedTodoId === todoId ? { ...al, taskSubtasks: updatedSubs } : al
          )
        : prev.alarms;
      return {
        ...prev,
        alarms: nextAlarms,
        todos: nextList
      };
    });
  };

  const handleAddSubtaskToTodo = (todoId) => {
    const text = (inlineSubtaskInput || '').trim();
    if (!text) return;
    setState((prev) => {
      const list = Array.isArray(prev.todos) ? prev.todos : [];
      return {
        ...prev,
        todos: list.map((t) => {
          if (t.id !== todoId) return t;
          const subs = Array.isArray(t.subtasks) ? t.subtasks : [];
          return {
            ...t,
            subtasks: [
              ...subs,
              { id: 'sub_' + Date.now() + '_' + randSuffix(6), text, done: false }
            ]
          };
        })
      };
    });
    setInlineSubtaskInput('');
  };

  const handleDeleteTodo = (todoId) => {
    setState((prev) => ({
      ...prev,
      alarms: (Array.isArray(prev.alarms) ? prev.alarms : []).filter((a) => a.linkedTodoId !== todoId),
      todos: (Array.isArray(prev.todos) ? prev.todos : []).filter((t) => t.id !== todoId)
    }));
    triggerToast('Tarefa removida');
  };

  const handleClearCompletedTodos = () => {
    setState((prev) => {
      const kept = (Array.isArray(prev.todos) ? prev.todos : []).filter((t) => !t.completed);
      const keptIds = new Set(kept.map((t) => t.id));
      return {
        ...prev,
        alarms: (Array.isArray(prev.alarms) ? prev.alarms : []).filter((a) => !a.linkedTodoId || keptIds.has(a.linkedTodoId)),
        todos: kept
      };
    });
    triggerToast('Concluídas limpas');
  };

  const startEditingTodo = (todoItem) => {
    if (!todoItem) return;
    const todayKey = getTodayKey();
    const tomorrowKey = getTomorrowKey();
    let mode = 'none';
    let cDate = todayKey;
    if (todoItem.dueDate === todayKey) mode = 'today';
    else if (todoItem.dueDate === tomorrowKey) mode = 'tomorrow';
    else if (todoItem.dueDate) {
      mode = 'custom';
      cDate = todoItem.dueDate;
    }
    setEditingTodoId(todoItem.id);
    setEditTodoTitle(todoItem.title || '');
    setEditTodoArea(todoItem.area || 'estudos');
    setEditTodoPriority(todoItem.priority || 'medium');
    setEditTodoDueMode(mode);
    setEditTodoCustomDate(cDate);
    setEditTodoDueTime(todoItem.dueTime || '');
    setEditTodoRepeat(todoItem.repeat || 'none');
    setEditTodoAlarmEnabled(Boolean(todoItem.alarmEnabled && !todoItem.completed && todoItem.dueTime));
    setEditTodoSubtasks(
      Array.isArray(todoItem.subtasks)
        ? todoItem.subtasks.map((s) => ({ ...s }))
        : []
    );
    setEditTodoSubtaskDraft('');
  };

  const handleSaveEditedTodo = (e) => {
    if (e && e.preventDefault) e.preventDefault();
    if (!editingTodoId) return;
    const cleanTitle = (editTodoTitle || '').trim();
    if (!cleanTitle) {
      triggerToast('Digite o nome da tarefa');
      return;
    }
    const todayKey = getTodayKey();
    let dueDate = '';
    if (editTodoDueMode === 'today') dueDate = todayKey;
    else if (editTodoDueMode === 'tomorrow') dueDate = getTomorrowKey();
    else if (editTodoDueMode === 'custom') dueDate = editTodoCustomDate || todayKey;

    const cleanTime = /^\d{2}:\d{2}$/.test(String(editTodoDueTime || '').trim()) ? String(editTodoDueTime).trim() : '';
    const wantsAlarm = Boolean(editTodoAlarmEnabled && cleanTime);

    if (wantsAlarm) {
      const targetDate = dueDate || todayKey;
      const [hh, mm] = cleanTime.split(':').map(Number);
      const [yy, mo, dd] = targetDate.split('-').map(Number);
      const targetCandidate = new Date(yy, (mo || 1) - 1, dd || 1, hh, mm, 0, 0);
      if (targetCandidate.getTime() <= Date.now()) {
        triggerToast(`Escolha uma data/hora futura para o alarme tocar (atual: ${getNowTimeHHMM()})`);
        return;
      }

      const conflict = findAlarmSlotConflict({
        dateKey: targetDate,
        timeHHMM: cleanTime,
        weekType: state.currentRotationWeek,
        alarmsList: state.alarms,
        todosList: state.todos,
        financesEntries: state.finances?.entries || [],
        ignoreLinkedTodoId: editingTodoId
      });
      if (conflict) {
        setAlarmConflictWarning({
          ...conflict,
          pendingPayload: null
        });
        return;
      }
    }

    setDismissedAlarmKey('');

    setState((prev) => {
      const list = Array.isArray(prev.todos) ? prev.todos : [];
      let updatedTodoObj = null;
      const nextTodos = list.map((t) => {
        if (t.id !== editingTodoId) return t;
        const pendingDraft = String(editTodoSubtaskDraft || '').trim();
        const finalSubtasks = [
          ...(Array.isArray(editTodoSubtasks) ? editTodoSubtasks : [])
            .map((s) => ({ ...s, text: String(s.text || '').trim() }))
            .filter((s) => s.text.length > 0),
          ...(pendingDraft
            ? [{ id: 'sub_' + Date.now() + '_' + randSuffix(6), text: pendingDraft, done: false }]
            : [])
        ];
        updatedTodoObj = {
          ...t,
          title: cleanTitle,
          area: editTodoArea,
          priority: editTodoPriority,
          dueDate,
          dueTime: cleanTime,
          alarmEnabled: wantsAlarm,
          completed: false,
          completedDate: '',
          myDay: editTodoDueMode === 'today' || dueDate === todayKey,
          repeat: editTodoRepeat,
          subtasks: finalSubtasks
        };
        return updatedTodoObj;
      });

      const prevAlarms = Array.isArray(prev.alarms) ? prev.alarms : [];
      let nextAlarms = prevAlarms;
      if (updatedTodoObj) {
        if (wantsAlarm && cleanTime) {
          const freshNotiId = uniqueNotiId(prevAlarms.map((a) => a.notiId), 5000, 9000);
          const built = buildLinkedAlarmForTodo({
            todoObj: updatedTodoObj,
            existingAlarms: [],
            weekType: prev.currentRotationWeek
          });
          const withoutOld = prevAlarms.filter((a) => a.linkedTodoId !== editingTodoId);
          nextAlarms = [
            ...withoutOld,
            {
              ...built,
              notiId: freshNotiId,
              enabled: true
            }
          ];
        } else {
          nextAlarms = prevAlarms.map((a) =>
            a.linkedTodoId === editingTodoId ? { ...a, enabled: false } : a
          );
        }
      }

      return {
        ...prev,
        alarms: nextAlarms,
        todos: nextTodos
      };
    });

    setEditingTodoId(null);
    triggerToast(wantsAlarm ? `Tarefa e alarme (${cleanTime}) reagendados` : 'Tarefa atualizada');
  };

  const handleAddNote = (e) => {
    if (e && e.preventDefault) e.preventDefault();
    const cleanContent = (noteContent || '').trim();
    const cleanTitle = (noteTitle || '').trim();
    if (!cleanContent && !cleanTitle) {
      triggerToast('Escreva algo na nota');
      return;
    }
    const nowTs = Date.now();
    const newNote = {
      id: 'note_' + nowTs + '_' + randSuffix(6),
      title: cleanTitle || cleanContent.slice(0, 42),
      content: cleanContent,
      area: noteArea,
      pinned: false,
      createdAt: nowTs,
      updatedAt: nowTs
    };
    setState((prev) => ({
      ...prev,
      notes: [newNote, ...(Array.isArray(prev.notes) ? prev.notes : [])]
    }));
    setNoteTitle('');
    setNoteContent('');
  };

  const handleTogglePinNote = (noteId) => {
    setState((prev) => ({
      ...prev,
      notes: (Array.isArray(prev.notes) ? prev.notes : []).map((n) =>
        n.id === noteId ? { ...n, pinned: !n.pinned, updatedAt: Date.now() } : n
      )
    }));
  };

  const formatNoteDate = (ts) => {
    if (!ts) return '';
    const d = new Date(ts);
    if (Number.isNaN(d.getTime())) return '';
    return (
      String(d.getDate()).padStart(2, '0') +
      '/' +
      String(d.getMonth() + 1).padStart(2, '0') +
      ' ' +
      String(d.getHours()).padStart(2, '0') +
      ':' +
      String(d.getMinutes()).padStart(2, '0')
    );
  };

  const startEditingNote = (n) => {
    if (!n) return;
    setEditingNoteId(n.id);
    setEditNoteTitle(n.title || '');
    setEditNoteContent(n.content || '');
    setEditNoteArea(n.area || 'estudos');
  };

  const handleSaveEditedNote = (e) => {
    if (e && e.preventDefault) e.preventDefault();
    if (!editingNoteId) return;
    const cleanContent = (editNoteContent || '').trim();
    const cleanTitle = (editNoteTitle || '').trim();
    if (!cleanContent && !cleanTitle) {
      triggerToast('A nota não pode ficar vazia');
      return;
    }
    setState((prev) => ({
      ...prev,
      notes: (Array.isArray(prev.notes) ? prev.notes : []).map((n) =>
        n.id === editingNoteId
          ? {
              ...n,
              title: cleanTitle || cleanContent.slice(0, 42),
              content: cleanContent,
              area: editNoteArea,
              updatedAt: Date.now()
            }
          : n
      )
    }));
    setEditingNoteId(null);
  };

  const handleDeleteNote = (noteId) => {
    setState((prev) => ({
      ...prev,
      notes: (Array.isArray(prev.notes) ? prev.notes : []).filter((n) => n.id !== noteId)
    }));
    if (activeNoteId === noteId) setActiveNoteId(null);
    if (editingNoteId === noteId) setEditingNoteId(null);
    triggerToast('Nota excluída');
  };

  const handleConvertNoteToTodo = (noteItem) => {
    if (!noteItem) return;
    const titleText = (noteItem.title || noteItem.content || 'Nova tarefa').trim().slice(0, 90);
    const todayKey = getTodayKey();
    const newTodo = {
      id: 'todo_' + Date.now() + '_' + randSuffix(6),
      title: titleText,
      area: TODO_AREAS.some((a) => a.id === noteItem.area) ? noteItem.area : 'pessoal',
      priority: 'medium',
      dueDate: todayKey,
      dueTime: '',
      alarmEnabled: false,
      myDay: true,
      repeat: 'none',
      completed: false,
      completedDate: '',
      subtasks: [],
      createdAt: Date.now()
    };
    setState((prev) => ({
      ...prev,
      todos: [newTodo, ...(Array.isArray(prev.todos) ? prev.todos : [])]
    }));
    setTasksSectionMode('tasks');
  };

  const syncNativeRecordingState = async () => {
    if (!isNativeAndroid()) return;
    try {
      if (typeof NativeAlarm.consumeRecoveredRecording === 'function') {
        const recInfo = await NativeAlarm.consumeRecoveredRecording();
        if (recInfo && recInfo.recovered && recInfo.filePath) {
          const recId = 'rec_recovered_' + String(recInfo.savedAt || Date.now());
          setState((prev) => {
            const list = Array.isArray(prev.recordings) ? prev.recordings : [];
            if (list.some((item) => item.filePath === recInfo.filePath)) {
              return prev;
            }
            const recoveredItem = {
              id: recId,
              title: recInfo.title || 'Gravação de voz',
              area: TODO_AREAS.some((a) => a.id === recInfo.area) ? recInfo.area : 'pessoal',
              durationSec: Number(recInfo.durationSec || 1),
              filePath: recInfo.filePath,
              createdAt: Number(recInfo.savedAt || Date.now())
            };
            return {
              ...prev,
              recordings: [recoveredItem, ...list]
            };
          });
        }
      }
      if (typeof NativeAlarm.getRecordingState === 'function') {
        const st = await NativeAlarm.getRecordingState();
        if (st && st.isRecording) {
          setIsRecordingVoice(true);
          setIsPausedVoice(Boolean(st.isPaused));
          setRecordingSeconds(Number(st.elapsedSec || 0));
        } else {
          setIsRecordingVoice(false);
          setIsPausedVoice(false);
        }
      }
    } catch (e) { logSoft('recording-state', e); }
  };

  useEffect(() => {
    syncNativeRecordingState();
    const onVisSync = () => {
      if (document.visibilityState === 'visible') {
        syncNativeRecordingState();
      }
    };
    document.addEventListener('visibilitychange', onVisSync);
    return () => document.removeEventListener('visibilitychange', onVisSync);
  }, []);

  useEffect(() => {
    if (!isRecordingVoice || isPausedVoice) return;
    const id = setInterval(() => {
      setRecordingSeconds((s) => s + 1);
    }, 1000);
    return () => clearInterval(id);
  }, [isRecordingVoice, isPausedVoice]);

  const formatDurationMMSS = (totalSec = 0) => {
    const sec = Math.max(0, Number(totalSec) || 0);
    const mm = String(Math.floor(sec / 60)).padStart(2, '0');
    const ss = String(sec % 60).padStart(2, '0');
    return `${mm}:${ss}`;
  };

  const voiceStartingRef = React.useRef(false);

  const startVoiceRecording = async () => {
    if (voiceStartingRef.current || isRecordingVoice) return;
    voiceStartingRef.current = true;
    try {
      if (isNativeAndroid() && typeof NativeAlarm.startBackgroundRecording === 'function') {
        await NativeAlarm.startBackgroundRecording({
          title: (recTitle || '').trim() || 'Gravação de voz',
          area: recArea
        });
        setRecordingSeconds(0);
        setIsPausedVoice(false);
        setIsRecordingVoice(true);
        return;
      }
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        triggerToast('Microfone não disponível neste ambiente');
        return;
      }
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      audioChunksRef.current = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) audioChunksRef.current.push(ev.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        const reader = new FileReader();
        reader.onloadend = () => {
          const nowTs = Date.now();
          const newRec = {
            id: 'rec_' + nowTs + '_' + randSuffix(6),
            title: (recTitle || '').trim() || `Áudio ${new Date(nowTs).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`,
            area: recArea,
            durationSec: recordingSeconds,
            audioDataUrl: reader.result,
            createdAt: nowTs
          };
          setState((prev) => ({
            ...prev,
            recordings: [newRec, ...(Array.isArray(prev.recordings) ? prev.recordings : [])]
          }));
          setRecTitle('');
          setRecordingSeconds(0);
          triggerToast('Gravação salva no histórico');
        };
        reader.readAsDataURL(blob);
        stream.getTracks().forEach((tr) => tr.stop());
      };
      recorder.start();
      mediaRecorderRef.current = recorder;
      setRecordingSeconds(0);
      setIsPausedVoice(false);
      setIsRecordingVoice(true);
    } catch (e) {
      setIsRecordingVoice(false);
      setIsPausedVoice(false);
      setRecordingSeconds(0);
      triggerToast('Permita o uso do microfone para gravar');
    } finally {
      voiceStartingRef.current = false;
    }
  };

  const togglePauseVoiceRecording = async () => {
    if (!isRecordingVoice) return;
    if (isNativeAndroid() && typeof NativeAlarm.pauseOrResumeRecording === 'function') {
      const nextPaused = !isPausedVoice;
      await NativeAlarm.pauseOrResumeRecording({ paused: nextPaused });
      setIsPausedVoice(nextPaused);
      return;
    }
    if (mediaRecorderRef.current) {
      if (!isPausedVoice && mediaRecorderRef.current.state === 'recording') {
        mediaRecorderRef.current.pause();
        setIsPausedVoice(true);
      } else if (isPausedVoice && mediaRecorderRef.current.state === 'paused') {
        mediaRecorderRef.current.resume();
        setIsPausedVoice(false);
      }
    }
  };

  const stopVoiceRecording = async () => {
    if (!isRecordingVoice) return;
    if (isNativeAndroid() && typeof NativeAlarm.stopBackgroundRecording === 'function') {
      try {
        const res = await NativeAlarm.stopBackgroundRecording();
        const nowTs = Date.now();
        const savedRec = {
          id: 'rec_' + nowTs + '_' + randSuffix(6),
          title: (recTitle || '').trim() || `Áudio ${new Date(nowTs).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`,
          area: recArea,
          durationSec: Number(res?.durationSec || recordingSeconds || 0),
          filePath: res?.filePath || '',
          createdAt: nowTs
        };
        setState((prev) => ({
          ...prev,
          recordings: [savedRec, ...(Array.isArray(prev.recordings) ? prev.recordings : [])]
        }));
        setRecTitle('');
        triggerToast('Áudio salvo em segundo plano');
      } catch (e) {
        triggerToast('Erro ao finalizar gravação');
      }
      setIsRecordingVoice(false);
      setIsPausedVoice(false);
      setRecordingSeconds(0);
      return;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    setIsRecordingVoice(false);
    setIsPausedVoice(false);
  };

  const ensureAudioPlayerBound = (fallbackDuration = 0) => {
    if (!audioPlayerRef.current) {
      audioPlayerRef.current = new Audio();
    }
    const player = audioPlayerRef.current;
    player.ontimeupdate = () => {
      setAudioCurrentSec(Number(player.currentTime || 0));
      if (Number.isFinite(player.duration) && player.duration > 0) {
        setAudioDurationSec(player.duration);
      }
    };
    player.onloadedmetadata = () => {
      if (Number.isFinite(player.duration) && player.duration > 0) {
        setAudioDurationSec(player.duration);
      } else if (fallbackDuration > 0) {
        setAudioDurationSec(fallbackDuration);
      }
    };
    player.onended = () => {
      setPlayingRecId(null);
      setAudioCurrentSec(0);
    };
    return player;
  };

  const handleTogglePlayRecording = (rec) => {
    if (!rec) return;
    if (playingRecId === rec.id) {
      if (audioPlayerRef.current) {
        audioPlayerRef.current.pause();
      }
      setPlayingRecId(null);
      return;
    }
    const srcUrl = rec.audioDataUrl || (rec.filePath ? Capacitor.convertFileSrc(rec.filePath) : '');
    if (!srcUrl) {
      triggerToast('Arquivo de áudio indisponível');
      return;
    }
    const fallbackDur = Math.max(1, Number(rec.durationSec || 1));
    const player = ensureAudioPlayerBound(fallbackDur);
    const isResumingSameTrack = activeAudioRecId === rec.id && player.src;
    if (!isResumingSameTrack) {
      player.src = srcUrl;
      setActiveAudioRecId(rec.id);
      setAudioCurrentSec(0);
      setAudioDurationSec(fallbackDur);
    }
    player.playbackRate = playbackRate;
    player.play().then(() => {
      setPlayingRecId(rec.id);
    }).catch(() => {
      triggerToast('Não foi possível reproduzir o áudio');
    });
  };

  const handleSeekRecording = (rec, nextSec) => {
    if (!rec) return;
    const maxDur = Math.max(
      1,
      Number(
        (activeAudioRecId === rec.id && audioDurationSec > 0 ? audioDurationSec : rec.durationSec) || 1
      )
    );
    const clamped = Math.max(0, Math.min(maxDur, Number(nextSec) || 0));
    if (activeAudioRecId === rec.id && audioPlayerRef.current) {
      try {
        audioPlayerRef.current.currentTime = clamped;
      } catch (e) {}
      setAudioCurrentSec(clamped);
    } else {
      const srcUrl = rec.audioDataUrl || (rec.filePath ? Capacitor.convertFileSrc(rec.filePath) : '');
      if (!srcUrl) return;
      const player = ensureAudioPlayerBound(maxDur);
      player.src = srcUrl;
      setActiveAudioRecId(rec.id);
      setAudioDurationSec(maxDur);
      try {
        player.currentTime = clamped;
      } catch (e) {}
      setAudioCurrentSec(clamped);
    }
  };

  const handleSkipRecording = (rec, deltaSec) => {
    if (!rec) return;
    const baseCurrent = activeAudioRecId === rec.id ? audioCurrentSec : 0;
    handleSeekRecording(rec, baseCurrent + deltaSec);
  };

  const handleSaveRecordingTitle = (recId) => {
    const trimmed = (editingRecTitleText || '').trim();
    setState((prev) => ({
      ...prev,
      recordings: (Array.isArray(prev.recordings) ? prev.recordings : []).map((r) =>
        r.id === recId ? { ...r, title: trimmed || 'Gravação de voz' } : r
      )
    }));
    setEditingRecId(null);
    setEditingRecTitleText('');
  };

  const handleDeleteRecording = async (recId) => {
    const targetRec = (Array.isArray(state.recordings) ? state.recordings : []).find((r) => r.id === recId);
    if ((playingRecId === recId || activeAudioRecId === recId) && audioPlayerRef.current) {
      audioPlayerRef.current.pause();
      setPlayingRecId(null);
      setActiveAudioRecId(null);
      setAudioCurrentSec(0);
      setAudioDurationSec(0);
    }
    if (isNativeAndroid() && targetRec && targetRec.filePath && typeof NativeAlarm.deleteRecordingFile === 'function') {
      try {
        await NativeAlarm.deleteRecordingFile({ filePath: targetRec.filePath });
      } catch (e) { logSoft('recording-delete', e); }
    }
    setState((prev) => ({
      ...prev,
      recordings: (Array.isArray(prev.recordings) ? prev.recordings : []).filter((r) => r.id !== recId)
    }));
    triggerToast('Gravação removida');
  };

  const handleShareRecording = async (rec) => {
    if (!rec) return;
    const shareTitle = (rec.title || 'Gravação de voz').trim();
    if (isNativeAndroid() && rec.filePath && typeof NativeAlarm.shareRecordingFile === 'function') {
      try {
        await NativeAlarm.shareRecordingFile({
          filePath: rec.filePath,
          title: shareTitle
        });
        return;
      } catch (e) {
        return;
      }
    }
    if (rec.audioDataUrl) {
      try {
        const resp = await fetch(rec.audioDataUrl);
        const blob = await resp.blob();
        const fileName = shareTitle.replace(/[^a-zA-Z0-9À-ÿ _-]/g, '').trim().replace(/\s+/g, '_') || 'gravacao_apexpulse';
        const file = new File([blob], `${fileName}.webm`, { type: blob.type || 'audio/webm' });
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          await navigator.share({ title: shareTitle, files: [file] });
          return;
        }
        const a = document.createElement('a');
        a.href = rec.audioDataUrl;
        a.download = `${fileName}.webm`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        triggerToast('Download do áudio iniciado');
        return;
      } catch (e) {}
    }
    triggerToast('Compartilhamento disponível no app Android');
  };

  const handleConvertRecordingToNote = (rec) => {
    if (!rec) return;
    const nowTs = Date.now();
    const newNote = {
      id: 'note_' + nowTs + '_' + randSuffix(6),
      title: rec.title || 'Anotação de áudio',
      content: `Gravação de voz (${formatDurationMMSS(rec.durationSec)}) registrada em ${new Date(rec.createdAt || nowTs).toLocaleString('pt-BR')}.`,
      area: TODO_AREAS.some((a) => a.id === rec.area) ? rec.area : 'pessoal',
      pinned: false,
      createdAt: nowTs,
      updatedAt: nowTs
    };
    setState((prev) => ({
      ...prev,
      notes: [newNote, ...(Array.isArray(prev.notes) ? prev.notes : [])]
    }));
    setTasksSectionMode('notes');
  };

  const handleConvertRecordingToTodo = (rec) => {
    if (!rec) return;
    const todayKey = getTodayKey();
    const newTodo = {
      id: 'todo_' + Date.now() + '_' + randSuffix(6),
      title: rec.title || 'Revisar gravação de voz',
      area: TODO_AREAS.some((a) => a.id === rec.area) ? rec.area : 'pessoal',
      priority: 'medium',
      dueDate: todayKey,
      dueTime: '',
      alarmEnabled: false,
      myDay: true,
      repeat: 'none',
      completed: false,
      completedDate: '',
      subtasks: [],
      createdAt: Date.now()
    };
    setState((prev) => ({
      ...prev,
      todos: [newTodo, ...(Array.isArray(prev.todos) ? prev.todos : [])]
    }));
    setTasksSectionMode('tasks');
  };

  const requestDeviceAuth = async (reasonText = 'Desbloquear ApexPulse') => {
    if (!isNativeAndroid()) return true;
    try {
      if (typeof NativeAlarm.authenticateDevice === 'function') {
        const res = await NativeAlarm.authenticateDevice({ reason: reasonText });
        return Boolean(res && res.authenticated);
      }
      return true;
    } catch (e) {
      return false;
    }
  };

  useEffect(() => {
    const lockCfg = state.securityLock || { enabled: false, timeoutSeconds: 60 };
    if (lockCfg.enabled) {
      try {
        localStorage.setItem('apexpulse_lock_pending', '1');
        if (!localStorage.getItem('apexpulse_last_bg_at')) {
          localStorage.setItem('apexpulse_last_bg_at', String(Date.now()));
        }
      } catch (e) { logSoft('lock-state', e); }
    } else {
      try {
        localStorage.removeItem('apexpulse_lock_pending');
      } catch (e) { logSoft('lock-state', e); }
    }

    const handleVisibilityChange = () => {
      const cfg = state.securityLock || { enabled: false, timeoutSeconds: 60 };
      if (document.hidden) {
        const nowTs = Date.now();
        lastBgTimeRef.current = nowTs;
        try {
          localStorage.setItem('apexpulse_last_bg_at', String(nowTs));
          if (cfg.enabled) {
            localStorage.setItem('apexpulse_lock_pending', '1');
          }
        } catch (e) { logSoft('lock-state', e); }
      } else if (cfg.enabled) {
        const storedTs = Number(localStorage.getItem('apexpulse_last_bg_at') || lastBgTimeRef.current || Date.now());
        const elapsedSec = Math.floor((Date.now() - storedTs) / 1000);
        if (elapsedSec >= Number(cfg.timeoutSeconds || 0)) {
          setAppLocked(true);
          setUnlockErrorMsg('');
        }
      }
    };

    const handlePageHide = () => {
      const cfg = state.securityLock || { enabled: false, timeoutSeconds: 60 };
      const nowTs = Date.now();
      lastBgTimeRef.current = nowTs;
      try {
        localStorage.setItem('apexpulse_last_bg_at', String(nowTs));
        if (cfg.enabled) {
          localStorage.setItem('apexpulse_lock_pending', '1');
        }
      } catch (e) { logSoft('lock-state', e); }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('pagehide', handlePageHide);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('pagehide', handlePageHide);
    };
  }, [state.securityLock]);

  // Fecha automaticamente todos os blocos recolhíveis e edições inline ao trocar de aba/sub-aba ou sair/minimizar o app
  const collapseAllExpandablePanels = React.useCallback(() => {
    setShowNewTaskCard(false);
    setShowNewNoteCard(false);
    setShowNewEntryCard(false);
    setShowSubscriptionsCard(false);
    setShowNewSubscriptionForm(false);
    setExpandedTodoId(null);
    setEditingTodoId(null);
    setEditingNoteId(null);
    setEditingRecId(null);
    setEditingFinanceId(null);
    setEditingFinanceBalance(false);
    setEditingSubId(null);
    setNewCategoryOpen(false);
    setShowCustomMealForm(false);
    setEditingMealPresetId(null);
    setShowCustomDrinkForm(false);
    setEditingPresetId(null);
    setEditingPhaseTargets(false);
    setShowActivityCalibrator(false);
    setShowMetabolismHelp(false);
    setShowRotativeAlarmHelp(false);
    setShowMacrosHelp(false);
    setShowReminderConfig(false);
    setShowRestEditor(false);
    setShowNewRoutineModal(false);
    setShowExercisePicker(false);
    setShowSessionSetLegend(false);
    setShowWorkoutCompare(false);
    setInlineRestEditingSetId(null);
    setShowAddAlarm(false);
    setEditingAlarmId(null);
    setShowBiometricsSection(false);
    setShowScheduleEditor(false);
    setShowAmbientPanel(false);
    setShowSelfCarePanel(false);
    setShowFastingPanel(false);
    setShowUpcomingSelfCare(false);
    setShowSelfCareManager(false);
    setEditingSelfCareId(null);
    setShowSelfCareProductForm(false);
    setEditingSelfCareProductId(null);
    setShowAppSettingsPanel(false);
    setShowPermissionsDrawer(false);
    setShowAvatarViewer(false);
    setCalendarMonthYearPickerOpen(false);
    setCalendarEventFormOpen(false);
    setCalendarOpen(false);
  }, []);





  useEffect(() => {
    if (!appLocked) return;
    let cancelled = false;
    (async () => {
      const ok = await requestDeviceAuth('Desbloquear ApexPulse');
      if (!cancelled && ok) {
        try {
          localStorage.removeItem('apexpulse_lock_pending');
          localStorage.setItem('apexpulse_last_bg_at', String(Date.now()));
        } catch (e) { logSoft('lock-state', e); }
        setAppLocked(false);
        setUnlockErrorMsg('');
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [appLocked]);

  const handleToggleSecurityLock = async () => {
    const current = state.securityLock || { enabled: false, timeoutSeconds: 60 };
    const nextEnabled = !current.enabled;
    const verified = await requestDeviceAuth(
      nextEnabled
        ? 'Confirmar digital ou senha para ativar o bloqueio'
        : 'Confirmar digital ou senha para desativar o bloqueio'
    );
    if (!verified) {
      triggerToast('Autenticação não confirmada');
      return;
    }
    setState((prev) => ({
      ...prev,
      securityLock: {
        ...(prev.securityLock || { timeoutSeconds: 60 }),
        enabled: nextEnabled
      }
    }));
  };

  const handleChangeLockTimeout = (sec) => {
    const parsed = Number(sec);
    setState((prev) => ({
      ...prev,
      securityLock: {
        ...(prev.securityLock || { enabled: false }),
        timeoutSeconds: parsed
      }
    }));
  };

  const handleOpenPermissionTarget = async (type) => {
    if (isNativeAndroid()) {
      try {
        const res = await NativeAlarm.openPermissionSettings({ type });
        if (type === 'lockscreenPerms' && res && res.openedDirect === false) {
          triggerToast('Toque em "Outras permissões" e ative as 4 opções');
        }
      } catch (e) { logSoft('open-permission-settings', e); }
      setTimeout(() => {
        refreshPermissionsStatus(false);
      }, 900);
    } else if (type === 'notifications' && typeof Notification !== 'undefined') {
      try {
        await Notification.requestPermission();
        refreshPermissionsStatus(false);
      } catch (e) { logSoft('web-notif-permission', e); }
    } else {
      triggerToast('Disponível no aplicativo Android instalado');
    }
  };

  useEffect(() => {
    refreshPermissionsStatus(false);
    const onVisible = () => {
      if (document.visibilityState === 'visible') {
        refreshPermissionsStatus(false);
      }
    };
    window.addEventListener('focus', onVisible);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      window.removeEventListener('focus', onVisible);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, []);

  const isNativeAndroid = () => {
    try {
      return Boolean(window.Capacitor && window.Capacitor.isNativePlatform?.());
    } catch {
      return false;
    }
  };

  const stopWebAudioLoop = () => {
    if (alarmIntervalRef.current) {
      clearInterval(alarmIntervalRef.current);
      alarmIntervalRef.current = null;
    }
    if (audioCtxRef.current) {
      try {
        audioCtxRef.current.close();
      } catch (e) {}
      audioCtxRef.current = null;
    }
  };

  const dismissAlarmCompletely = async () => {
    stopWebAudioLoop();
    setSoundMuted(false);
    if (isNativeAndroid()) {
      try {
        await NativeAlarm.stopRinging();
      } catch (e) { logSoft('stop-ringing', e); }
    }
  };

  const applyMuteState = async (muted) => {
    setSoundMuted(muted);
    if (isNativeAndroid()) {
      try {
        await NativeAlarm.setMuted({ muted });
      } catch (e) { logSoft('set-muted', e); }
    } else if (muted) {
      stopWebAudioLoop();
    } else {
      playBeepPattern();
    }
  };

  const playBeepPattern = () => {
    stopWebAudioLoop();
    try {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return;
      const ctx = new AudioContextClass();
      audioCtxRef.current = ctx;

      const triggerChime = () => {
        if (!audioCtxRef.current || audioCtxRef.current.state === 'closed') return;
        const now = audioCtxRef.current.currentTime;
        [880, 1174.66].forEach((freq, idx) => {
          const osc = audioCtxRef.current.createOscillator();
          const gain = audioCtxRef.current.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, now + idx * 0.16);
          gain.gain.setValueAtTime(0.001, now + idx * 0.16);
          gain.gain.exponentialRampToValueAtTime(0.25, now + idx * 0.16 + 0.03);
          gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.16 + 0.28);
          osc.connect(gain);
          gain.connect(audioCtxRef.current.destination);
          osc.start(now + idx * 0.16);
          osc.stop(now + idx * 0.16 + 0.3);
        });
      };

      triggerChime();
      alarmIntervalRef.current = setInterval(triggerChime, 950);
    } catch (e) {
      console.error('Erro ao reproduzir áudio do alarme:', e);
    }
  };

  const inferNotificationMeta = (msgText) => {
    const low = String(msgText || '').toLowerCase();
    if (low.includes('alarme') || low.includes('despertador') || low.includes('soneca')) {
      return { category: 'alarm', label: 'Alarmes', targetTab: 'alarms', targetRoute: 'alarms' };
    }
    if (low.includes('jejum')) {
      return { category: 'fasting', label: 'Jejum', targetTab: 'nutrition', targetRoute: 'fasting' };
    }
    if (low.includes('água') || low.includes('hidrat') || low.includes('bebida')) {
      return { category: 'nutrition', label: 'Nutrição', targetTab: 'nutrition', targetRoute: 'water' };
    }
    if (low.includes('refeição') || low.includes('alimento') || low.includes('kcal') || low.includes('caloria') || low.includes('macro') || low.includes('dieta')) {
      return { category: 'nutrition', label: 'Nutrição', targetTab: 'nutrition', targetRoute: 'calories' };
    }
    if (low.includes('treino') || low.includes('descanso') || low.includes('série') || low.includes('exercício') || low.includes('carga') || low.includes('rir')) {
      return { category: 'workout', label: 'Treino', targetTab: 'workout', targetRoute: 'workout' };
    }
    if (low.includes('sono') || low.includes('noite') || low.includes('dormi') || low.includes('acord')) {
      return { category: 'today', label: 'Sono', targetTab: 'today', targetRoute: 'sleep' };
    }
    if (low.includes('diário') || low.includes('marco importante')) {
      return { category: 'today', label: 'Diário', targetTab: 'today', targetRoute: 'diary' };
    }
    if (low.includes('áudio') || low.includes('gravação') || low.includes('microfone')) {
      return { category: 'today', label: 'Áudio', targetTab: 'today', targetRoute: 'audio' };
    }
    if (low.includes('nota')) {
      return { category: 'today', label: 'Notas', targetTab: 'today', targetRoute: 'notes' };
    }
    if (low.includes('tarefa')) {
      return { category: 'today', label: 'Tarefas', targetTab: 'today', targetRoute: 'tasks' };
    }
    if (low.includes('finanç') || low.includes('despesa') || low.includes('receita') || low.includes('assinatura') || low.includes('gasto') || low.includes('transação')) {
      return { category: 'today', label: 'Finanças', targetTab: 'today', targetRoute: 'finance' };
    }
    if (low.includes('autocuidado') || low.includes('skincare') || low.includes('capilar') || low.includes('rotina') || low.includes('produto')) {
      return { category: 'today', label: 'Autocuidado', targetTab: 'today', targetRoute: 'selfcare' };
    }
    if (low.includes('passo')) {
      return { category: 'today', label: 'Passos', targetTab: 'today', targetRoute: 'steps' };
    }
    if (low.includes('som ambiente') || low.includes('ruído')) {
      return { category: 'today', label: 'Som Ambiente', targetTab: 'today', targetRoute: 'ambient' };
    }
    if (low.includes('perfil') || low.includes('backup') || low.includes('permiss') || low.includes('avatar') || low.includes('peso') || low.includes('altura')) {
      return { category: 'system', label: 'Perfil', targetTab: 'profile', targetRoute: 'profile' };
    }
    return { category: 'system', label: 'Sistema', targetTab: 'today', targetRoute: 'today' };
  };

  const handleOpenNotificationItem = (item) => {
    if (!item) return;
    setState((prev) => ({
      ...prev,
      notificationsInbox: (Array.isArray(prev.notificationsInbox) ? prev.notificationsInbox : []).map((n) =>
        n.id === item.id ? { ...n, read: true } : n
      )
    }));
    const inferred = inferNotificationMeta((item.title || '') + ' ' + (item.message || ''));
    const route = item.targetRoute || inferred.targetRoute || item.targetTab || 'today';

    setSelfCareModuleOpen(false);
    setStepsModuleOpen(false);
    let scrollTarget = 'TOP';

    switch (route) {
      case 'alarms':
        setActiveTab('alarms');
        break;
      case 'workout':
        setActiveTab('workout');
        break;
      case 'fasting':
        setActiveTab('nutrition');
        setNutritionSubTab('calories');
        setShowFastingPanel(true);
        scrollTarget = 'section-fasting';
        break;
      case 'water':
        setActiveTab('nutrition');
        setNutritionSubTab('water');
        break;
      case 'calories':
      case 'nutrition':
        setActiveTab('nutrition');
        setNutritionSubTab('calories');
        break;
      case 'sleep':
        setActiveTab('today');
        setTodaySubTab('overview');
        setShowSleepPanel(true);
        scrollTarget = 'section-sleep';
        break;
      case 'diary':
        setActiveTab('today');
        setTodaySubTab('tasks');
        setTasksSectionMode('notes');
        setShowDiaryPanel(true);
        scrollTarget = 'section-diary';
        break;
      case 'audio':
        setActiveTab('today');
        setTodaySubTab('tasks');
        setTasksSectionMode('audio');
        break;
      case 'notes':
        setActiveTab('today');
        setTodaySubTab('tasks');
        setTasksSectionMode('notes');
        break;
      case 'tasks':
        setActiveTab('today');
        setTodaySubTab('tasks');
        setTasksSectionMode('tasks');
        break;
      case 'finance':
        setActiveTab('today');
        setTodaySubTab('finance');
        break;
      case 'selfcare':
        setActiveTab('today');
        setTodaySubTab('overview');
        setSelfCareModuleOpen(true);
        scrollTarget = 'overlay-selfcare';
        break;
      case 'steps':
        setActiveTab('today');
        setTodaySubTab('overview');
        setStepsModuleOpen(true);
        scrollTarget = 'overlay-steps';
        break;
      case 'ambient':
        setActiveTab('today');
        setTodaySubTab('overview');
        setShowAmbientPanel(true);
        scrollTarget = 'section-ambient';
        break;
      case 'profile':
        setActiveTab('profile');
        break;
      default:
        setActiveTab(item.targetTab || 'today');
        if ((item.targetTab || 'today') === 'today') {
          setTodaySubTab('overview');
        }
        break;
    }
    setNotificationsCenterOpen(false);
    setPendingScrollTarget({ target: scrollTarget, ts: Date.now() });
  };

  const recordAppNotification = (title, message = '', explicitMeta = null) => {
    const cleanTitle = String(title || '').trim();
    if (!cleanTitle) return;
    const meta = explicitMeta || inferNotificationMeta(cleanTitle + ' ' + message);
    const nowTs = Date.now();
    setState((prev) => {
      const existing = Array.isArray(prev.notificationsInbox) ? prev.notificationsInbox : [];
      const latest = existing[0];
      if (latest && latest.title === cleanTitle && nowTs - Number(latest.createdAt || 0) < 4000) {
        return prev;
      }
      const nextItem = {
        id: 'notif_' + nowTs + '_' + randSuffix(6),
        title: cleanTitle,
        message: String(message || '').trim(),
        category: meta.category || 'system',
        categoryLabel: meta.label || 'Sistema',
        targetTab: meta.targetTab || 'today',
        targetRoute: meta.targetRoute || meta.targetTab || 'today',
        createdAt: nowTs,
        read: false
      };
      return {
        ...prev,
        notificationsInbox: [nextItem, ...existing].slice(0, 80)
      };
    });
  };

  const triggerHaptic = (pattern = 22) => {
    try {
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        navigator.vibrate(pattern);
      }
    } catch (e) {}
  };

  const triggerToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2800);
    if (msg && typeof msg === 'string' && !msg.startsWith('Disponível no aplicativo')) {
      recordAppNotification(msg);
    }
  };

  const handleDiaryPhotoSelect = (file) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new window.Image();
      img.onload = () => {
        try {
          const maxDim = 920;
          let w = img.width || 800;
          let h = img.height || 600;
          if (w > maxDim || h > maxDim) {
            if (w >= h) {
              h = Math.round((h * maxDim) / w);
              w = maxDim;
            } else {
              w = Math.round((w * maxDim) / h);
              h = maxDim;
            }
          }
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx2d = canvas.getContext('2d');
          ctx2d.drawImage(img, 0, 0, w, h);
          const compressed = canvas.toDataURL('image/jpeg', 0.76);
          setDiaryPhotoDraft(compressed);
        } catch {
          setDiaryPhotoDraft(typeof reader.result === 'string' ? reader.result : '');
        }
      };
      img.src = typeof reader.result === 'string' ? reader.result : '';
    };
    reader.readAsDataURL(file);
  };

  const getEntryAudioList = (entry) => {
    if (!entry) return [];
    if (Array.isArray(entry.audioAttachments) && entry.audioAttachments.length > 0) {
      return entry.audioAttachments;
    }
    if (entry.audioAttachment) {
      return [entry.audioAttachment];
    }
    return [];
  };

  const handlePlayDiaryAudio = (audioObj, playerKey) => {
    if (!audioObj) return;
    if (playingRecId === playerKey) {
      if (audioPlayerRef.current) {
        audioPlayerRef.current.pause();
      }
      setPlayingRecId(null);
      return;
    }
    const srcUrl = audioObj.audioDataUrl || (audioObj.filePath ? Capacitor.convertFileSrc(audioObj.filePath) : '');
    if (!srcUrl) {
      triggerToast('Áudio indisponível');
      return;
    }
    const fallbackDur = Math.max(1, Number(audioObj.durationSec || 1));
    const player = ensureAudioPlayerBound(fallbackDur);
    if (activeAudioRecId !== playerKey) {
      player.src = srcUrl;
      setActiveAudioRecId(playerKey);
      setAudioCurrentSec(0);
      setAudioDurationSec(fallbackDur);
    }
    player
      .play()
      .then(() => {
        setPlayingRecId(playerKey);
      })
      .catch(() => {
        triggerToast('Não foi possível reproduzir o áudio');
      });
  };

  const startDiaryVoiceRecording = async () => {
    if (isRecordingDiaryVoice || isRecordingVoice) return;
    try {
      if (isNativeAndroid() && typeof NativeAlarm.startBackgroundRecording === 'function') {
        await NativeAlarm.startBackgroundRecording({
          title: (diaryTitleDraft || '').trim() || 'Áudio do diário',
          area: 'pessoal'
        });
        setDiaryRecordingSec(0);
        setIsRecordingDiaryVoice(true);
        if (diaryVoiceTimerRef.current) clearInterval(diaryVoiceTimerRef.current);
        diaryVoiceTimerRef.current = setInterval(() => {
          setDiaryRecordingSec((prev) => prev + 1);
        }, 1000);
        return;
      }
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        triggerToast('Microfone não disponível neste ambiente');
        return;
      }
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      diaryVoiceChunksRef.current = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) diaryVoiceChunksRef.current.push(ev.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(diaryVoiceChunksRef.current, { type: 'audio/webm' });
        const reader = new FileReader();
        reader.onloadend = () => {
          const nowTs = Date.now();
          const dur = Math.max(1, diaryRecordingSec);
          const autoTitle =
            (diaryTitleDraft || '').trim() ||
            `Áudio ${new Date(nowTs).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`;
          const dataUrl = typeof reader.result === 'string' ? reader.result : '';
          const recId = 'rec_' + nowTs + '_' + randSuffix(6);
          setState((prev) => ({
            ...prev,
            recordings: [
              {
                id: recId,
                title: autoTitle,
                area: 'pessoal',
                durationSec: dur,
                audioDataUrl: dataUrl,
                source: 'diary',
                createdAt: nowTs
              },
              ...(Array.isArray(prev.recordings) ? prev.recordings : [])
            ]
          }));
          setDiaryAudioDrafts((prev) => [
            ...(Array.isArray(prev) ? prev : []),
            {
              id: 'da_' + nowTs + '_' + randSuffix(6),
              title: autoTitle,
              durationSec: dur,
              audioDataUrl: dataUrl,
              filePath: '',
              sourceRecId: recId
            }
          ]);
          setDiaryRecordingSec(0);
          triggerToast('Áudio gravado e anexado ao registro');
        };
        reader.readAsDataURL(blob);
        stream.getTracks().forEach((tr) => tr.stop());
      };
      recorder.start();
      diaryVoiceRecorderRef.current = recorder;
      setDiaryRecordingSec(0);
      setIsRecordingDiaryVoice(true);
      if (diaryVoiceTimerRef.current) clearInterval(diaryVoiceTimerRef.current);
      diaryVoiceTimerRef.current = setInterval(() => {
        setDiaryRecordingSec((prev) => prev + 1);
      }, 1000);
    } catch {
      setIsRecordingDiaryVoice(false);
      setDiaryRecordingSec(0);
      triggerToast('Permita o uso do microfone para gravar');
    }
  };

  const stopDiaryVoiceRecording = async () => {
    if (!isRecordingDiaryVoice) return;
    if (diaryVoiceTimerRef.current) {
      clearInterval(diaryVoiceTimerRef.current);
      diaryVoiceTimerRef.current = null;
    }
    if (isNativeAndroid() && typeof NativeAlarm.stopBackgroundRecording === 'function') {
      try {
        const res = await NativeAlarm.stopBackgroundRecording();
        const nowTs = Date.now();
        const autoTitle =
          (diaryTitleDraft || '').trim() ||
          `Áudio ${new Date(nowTs).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`;
        const dur = Math.max(1, Number(res?.durationSec || diaryRecordingSec || 1));
        const fPath = res?.filePath || '';
        const recId = 'rec_' + nowTs + '_' + randSuffix(6);
        setState((prev) => ({
          ...prev,
          recordings: [
            {
              id: recId,
              title: autoTitle,
              area: 'pessoal',
              durationSec: dur,
              filePath: fPath,
              source: 'diary',
              createdAt: nowTs
            },
            ...(Array.isArray(prev.recordings) ? prev.recordings : [])
          ]
        }));
        setDiaryAudioDrafts((prev) => [
          ...(Array.isArray(prev) ? prev : []),
          {
            id: 'da_' + nowTs + '_' + randSuffix(6),
            title: autoTitle,
            durationSec: dur,
            audioDataUrl: '',
            filePath: fPath,
            sourceRecId: recId
          }
        ]);
        triggerToast('Áudio gravado e anexado ao registro');
      } catch {
        triggerToast('Erro ao finalizar gravação');
      }
      setIsRecordingDiaryVoice(false);
      setDiaryRecordingSec(0);
      return;
    }
    if (diaryVoiceRecorderRef.current && diaryVoiceRecorderRef.current.state !== 'inactive') {
      diaryVoiceRecorderRef.current.stop();
    }
    setIsRecordingDiaryVoice(false);
  };

  const handleSendRecordingToDiary = (rec) => {
    if (!rec) return;
    const nowTs = Date.now();
    const recDateKey = rec.createdAt ? getTodayKey(new Date(rec.createdAt)) : getTodayKey();
    const audioPayload = {
      id: 'da_' + nowTs + '_' + randSuffix(6),
      title: rec.title || 'Gravação de voz',
      durationSec: Math.max(1, Number(rec.durationSec || 1)),
      audioDataUrl: rec.audioDataUrl || '',
      filePath: rec.filePath || '',
      sourceRecId: rec.id
    };
    setEditingDiaryId(null);
    setDiaryDateDraft(recDateKey);
    setDiaryTitleDraft(String(rec.title || 'Registro em áudio').slice(0, 60));
    setDiaryTextDraft('');
    setDiaryMoodDraft('focado');
    setDiaryMilestoneDraft(false);
    setDiaryPhotoDraft('');
    setDiaryAudioDrafts([audioPayload]);
    setDiaryAudioPickerOpen(false);
    setActiveTab('today');
    setTodaySubTab('tasks');
    setTasksSectionMode('notes');
    setDiarySubTab('today');
    setShowDiaryPanel(true);
    triggerToast('Áudio carregado no formulário do diário');
  };

  const handleSaveDiaryEntry = () => {
    const cleanText = diaryTextDraft.trim().slice(0, 2000);
    const cleanTitle = diaryTitleDraft.trim().slice(0, 60);
    const attachedAudios = Array.isArray(diaryAudioDrafts) ? diaryAudioDrafts : [];
    if (!cleanText && !cleanTitle && !diaryPhotoDraft && attachedAudios.length === 0) {
      triggerToast('Escreva um registro, anexe uma foto ou grave um áudio');
      return;
    }
    const targetDate = diaryDateDraft || getTodayKey();
    const nowTs = Date.now();
    setState((prev) => {
      const list = Array.isArray(prev.diaryEntries) ? prev.diaryEntries : [];
      if (editingDiaryId) {
        return {
          ...prev,
          diaryEntries: list.map((it) =>
            it.id === editingDiaryId
              ? {
                  ...it,
                  dateKey: targetDate,
                  title: cleanTitle,
                  text: cleanText,
                  mood: diaryMoodDraft || 'focado',
                  isMilestone: Boolean(diaryMilestoneDraft),
                  photoDataUrl: diaryPhotoDraft || '',
                  audioAttachments: attachedAudios,
                  audioAttachment: attachedAudios[0] || null,
                  updatedAt: nowTs
                }
              : it
          )
        };
      }
      const created = {
        id: 'diary_' + nowTs + '_' + randSuffix(6),
        dateKey: targetDate,
        title: cleanTitle || (attachedAudios[0] ? String(attachedAudios[0].title || 'Registro em áudio').slice(0, 60) : ''),
        text: cleanText,
        mood: diaryMoodDraft || 'focado',
        isMilestone: Boolean(diaryMilestoneDraft),
        photoDataUrl: diaryPhotoDraft || '',
        audioAttachments: attachedAudios,
        audioAttachment: attachedAudios[0] || null,
        createdAt: nowTs,
        updatedAt: nowTs
      };
      return {
        ...prev,
        diaryEntries: [created, ...list].slice(0, 300)
      };
    });
    setEditingDiaryId(null);
    setDiaryTitleDraft('');
    setDiaryTextDraft('');
    setDiaryMilestoneDraft(false);
    setDiaryPhotoDraft('');
    setDiaryAudioDrafts([]);
    setDiaryAudioPickerOpen(false);
    setDiaryDateDraft(getTodayKey());
    triggerToast(diaryMilestoneDraft ? 'Marco importante salvo no diário!' : 'Registro salvo no diário');
  };

  const handleEditDiaryEntry = (entry) => {
    if (!entry) return;
    setEditingDiaryId(entry.id);
    setDiaryDateDraft(entry.dateKey || getTodayKey());
    setDiaryTitleDraft(String(entry.title || '').slice(0, 60));
    setDiaryTextDraft(String(entry.text || '').slice(0, 2000));
    setDiaryMoodDraft(entry.mood || 'focado');
    setDiaryMilestoneDraft(Boolean(entry.isMilestone));
    setDiaryPhotoDraft(entry.photoDataUrl || '');
    setDiaryAudioDrafts(getEntryAudioList(entry));
    setDiaryAudioPickerOpen(false);
    setActiveTab('today');
    setTodaySubTab('tasks');
    setTasksSectionMode('notes');
    setDiarySubTab('today');
    setShowDiaryPanel(true);
  };

  const handleDeleteDiaryEntry = (id) => {
    setState((prev) => ({
      ...prev,
      diaryEntries: (Array.isArray(prev.diaryEntries) ? prev.diaryEntries : []).filter((it) => it.id !== id)
    }));
    if (editingDiaryId === id) {
      setEditingDiaryId(null);
      setDiaryTitleDraft('');
      setDiaryTextDraft('');
      setDiaryMilestoneDraft(false);
      setDiaryPhotoDraft('');
      setDiaryAudioDrafts([]);
      setDiaryAudioPickerOpen(false);
    }
    triggerToast('Registro removido do diário');
  };

  const computeSleepMinutes = (bedStr, wakeStr) => {
    const mb = String(bedStr || '').match(/^(\d{1,2}):(\d{2})$/);
    const mw = String(wakeStr || '').match(/^(\d{1,2}):(\d{2})$/);
    if (!mb || !mw) return 480;
    const bMin = Number(mb[1]) * 60 + Number(mb[2]);
    const wMin = Number(mw[1]) * 60 + Number(mw[2]);
    let diff = wMin - bMin;
    if (diff <= 0) diff += 1440;
    return Math.max(15, Math.min(1440, diff));
  };

  const formatSleepMinutes = (totalMin) => {
    const m = Math.max(0, Math.round(Number(totalMin) || 0));
    const h = Math.floor(m / 60);
    const rem = m % 60;
    return `${h}h${String(rem).padStart(2, '0')}m`;
  };

  const computeSleepScore = (log, targetMin = 480) => {
    if (!log) return 0;
    const safeTarget = Math.max(60, Number(targetMin) || 480);
    const mins = Math.max(0, Number(log.durationMinutes || 0));
    // 50% Duração vs. Meta
    const durationPts = Math.min(50, Math.round((mins / safeTarget) * 50));
    // 20% Qualidade registrada
    const qualityMap = { excelente: 20, boa: 15, regular: 10, ruim: 4 };
    const qualityPts = qualityMap[log.quality] ?? 15;
    // 30% Resumo da noite (+10% cada item marcado)
    const checks = log.hygieneChecks || {};
    const hygienePts =
      (checks.idealBedtime ? 10 : 0) +
      (checks.wokeWithAlarm ? 10 : 0) +
      (checks.consistentSchedule ? 10 : 0);
    return Math.max(0, Math.min(100, durationPts + qualityPts + hygienePts));
  };

  const computeNextStopAtMillis = (hhmm) => {
    const m = String(hhmm || '').match(/^(\d{2}):(\d{2})$/);
    if (!m) return 0;
    const h = Number(m[1]);
    const min = Number(m[2]);
    if (h < 0 || h > 23 || min < 0 || min > 59) return 0;
    const now = new Date();
    const target = new Date(now.getFullYear(), now.getMonth(), now.getDate(), h, min, 0, 0);
    if (target.getTime() <= now.getTime() + 15000) {
      target.setDate(target.getDate() + 1);
    }
    return target.getTime();
  };

  useEffect(() => {
    const amb = state.ambientSound || {};
    if (!amb.enabled || !amb.stopAtMillis) return;
    const checkStop = () => {
      if (Date.now() >= Number(amb.stopAtMillis)) {
        ambientNotifWasShownRef.current = false;
        setState((prev) => ({
          ...prev,
          ambientSound: {
            ...(prev.ambientSound || DEFAULT_STATE.ambientSound),
            enabled: false,
            stopAtMillis: 0
          }
        }));
        triggerToast('Som ambiente desligado no horário programado');
      }
    };
    checkStop();
    const iv = setInterval(checkStop, 10000);
    return () => clearInterval(iv);
  }, [state.ambientSound?.enabled, state.ambientSound?.stopAtMillis]);

  const handleSetAmbientStopTime = (hhmm) => {
    const clean = String(hhmm || '').trim();
    if (!clean) {
      setState((prev) => ({
        ...prev,
        ambientSound: {
          ...(prev.ambientSound || DEFAULT_STATE.ambientSound),
          stopTime: '',
          stopAtMillis: 0
        }
      }));
      return;
    }
    const stopMs = computeNextStopAtMillis(clean);
    setState((prev) => ({
      ...prev,
      ambientSound: {
        ...(prev.ambientSound || DEFAULT_STATE.ambientSound),
        stopTime: clean,
        stopAtMillis: prev.ambientSound?.enabled ? stopMs : 0
      }
    }));
  };

  const handleToggleAmbientWithTimer = (forceEnable = null) => {
    const cur = state.ambientSound || DEFAULT_STATE.ambientSound;
    const nextEnabled = forceEnable !== null ? Boolean(forceEnable) : !cur.enabled;
    if (!nextEnabled) {
      ambientNotifWasShownRef.current = false;
    } else {
      ambientNotifWasShownRef.current = true;
    }
    const nextStopMs = nextEnabled && cur.stopTime ? computeNextStopAtMillis(cur.stopTime) : 0;
    setState((prev) => ({
      ...prev,
      ambientSound: {
        ...(prev.ambientSound || DEFAULT_STATE.ambientSound),
        enabled: nextEnabled,
        stopAtMillis: nextStopMs
      }
    }));
  };

  const subtractMinutesHHMM = (hhmm, minusMin) => {
    const m = String(hhmm || '').match(/^(\d{2}):(\d{2})$/);
    if (!m) return '22:30';
    const total = ((Number(m[1]) * 60 + Number(m[2]) - minusMin) % 1440 + 1440) % 1440;
    return String(Math.floor(total / 60)).padStart(2, '0') + ':' + String(total % 60).padStart(2, '0');
  };

  const handleSyncSleepWithAlarms = () => {
    const sleepData = state.sleepTracker || DEFAULT_STATE.sleepTracker;
    const wakeTime = sleepData.targetWakeTime || '07:00';
    const bedPrepTime = subtractMinutesHHMM(sleepData.targetBedtime || '23:00', 30);
    setState((prev) => {
      const existing = Array.isArray(prev.alarms) ? [...prev.alarms] : [];
      const maxNotiId = existing.reduce((mx, a) => Math.max(mx, Number(a?.notiId) || 1000), 1000);
      let nextNoti = maxNotiId + 1;

      const upsertSleepAlarm = (role, label, timeStr) => {
        const idx = existing.findIndex((a) => a && a.sleepSyncRole === role);
        if (idx >= 0) {
          existing[idx] = {
            ...existing[idx],
            label,
            time: timeStr,
            enabled: true
          };
        } else {
          existing.push({
            id: 'al_sleep_' + role,
            notiId: nextNoti++,
            label,
            time: timeStr,
            enabled: true,
            scheduleMode: 'weekly',
            rotative: false,
            weekADays: [0, 1, 2, 3, 4, 5, 6],
            weekBDays: [0, 1, 2, 3, 4, 5, 6],
            specificDates: [],
            xpReward: 50,
            sleepSyncRole: role
          });
        }
      };

      upsertSleepAlarm('wake', 'Acordar (Sono)', wakeTime);
      upsertSleepAlarm('bedtime', 'Preparar para dormir', bedPrepTime);
      return {
        ...prev,
        alarms: existing
      };
    });
    triggerToast(`Alarmes sincronizados: dormir ${bedPrepTime} e acordar ${wakeTime}`);
  };

  const handleFillWakeTimeFromAlarm = () => {
    const list = (Array.isArray(state.alarms) ? state.alarms : []).filter(
      (a) => a && !a.linkedTodoId && !a.linkedFinanceId && a.time
    );
    if (list.length === 0) {
      triggerToast('Nenhum alarme configurado ainda');
      return;
    }
    if (list.length === 1) {
      setSleepWakeTimeDraft(list[0].time);
      setSleepAlarmPickerOpen(false);
      triggerToast(`Horário preenchido pelo alarme (${list[0].time})`);
      return;
    }
    setSleepAlarmPickerOpen((prev) => !prev);
  };

  const handleSendWorkoutToDiary = (celebration) => {
    if (!celebration) return;
    const todayK = getTodayKey();
    const title = String(celebration.routineName || 'Treino concluído').slice(0, 60);
    const durTxt = formatDurationSummary(celebration.elapsedSeconds || 0);
    const volTxt = `${celebration.totalVolumeKg || 0} kg`;
    const prTxt = celebration.prsCount > 0 ? ` • ${celebration.prsCount} PR(s)` : '';
    const exLines = (Array.isArray(celebration.exerciseSummaries) ? celebration.exerciseSummaries : [])
      .slice(0, 8)
      .map((ex) => `- ${ex.setsCount}x ${ex.name} (${ex.bestSetLabel}${ex.isPR ? ' • PR' : ''})`)
      .join('\n');
    const summaryText = `Treino #${celebration.workoutNumber || 1} • ${durTxt} • Volume: ${volTxt}${prTxt}${exLines ? '\n\n' + exLines : ''}`.slice(0, 2000);

    setEditingDiaryId(null);
    setDiaryDateDraft(todayK);
    setDiaryTitleDraft(title);
    setDiaryTextDraft(summaryText);
    setDiaryMoodDraft('focado');
    setDiaryMilestoneDraft(Boolean(celebration.prsCount > 0));
    setDiaryPhotoDraft('');
    setDiaryAudioDrafts([]);
    setDiaryAudioPickerOpen(false);
    setWorkoutCelebration(null);
    setActiveTab('today');
    setTodaySubTab('tasks');
    setTasksSectionMode('notes');
    setDiarySubTab('today');
    setShowDiaryPanel(true);
    setPendingScrollTarget({ target: 'section-diary', ts: Date.now() });
    triggerToast('Resumo do treino carregado no diário');
  };

  const handleOpenSleepDayInCalendar = (dateKey) => {
    const dk = dateKey || getTodayKey();
    setSleepSelectedDateKey(dk);
    const m = String(dk).match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (m) {
      setSleepCalendarMonth({ year: Number(m[1]), month: Number(m[2]) - 1 });
    }
    setSleepSubTab('history');
  };

  const handleEditSleepLog = (log) => {
    if (!log) return;
    setSleepDateDraft(log.dateKey || getTodayKey());
    setSleepBedTimeDraft(log.bedTime || '23:00');
    setSleepWakeTimeDraft(log.wakeTime || '07:00');
    setSleepQualityDraft(log.quality || 'boa');
    setSleepNoteDraft(log.note || '');
    setSleepHygieneDraft({
      idealBedtime: Boolean(log.hygieneChecks?.idealBedtime),
      wokeWithAlarm: Boolean(log.hygieneChecks?.wokeWithAlarm),
      consistentSchedule: Boolean(log.hygieneChecks?.consistentSchedule)
    });
    setSleepSubTab('overview');
    triggerToast('Noite carregada para edição');
  };

  const handleSaveSleepLog = () => {
    const dk = sleepDateDraft || getTodayKey();
    const bed = sleepBedTimeDraft || '23:00';
    const wake = sleepWakeTimeDraft || '07:00';
    const durMin = computeSleepMinutes(bed, wake);
    const nowTs = Date.now();
    setState((prev) => {
      const curSleep = prev.sleepTracker || DEFAULT_STATE.sleepTracker;
      const existingLogs = Array.isArray(curSleep.logs) ? curSleep.logs : [];
      const filtered = existingLogs.filter((l) => l.dateKey !== dk);
      const newLog = {
        id: 'sleep_' + nowTs,
        dateKey: dk,
        bedTime: bed,
        wakeTime: wake,
        durationMinutes: durMin,
        quality: sleepQualityDraft || 'boa',
        note: sleepNoteDraft.trim(),
        hygieneChecks: { ...sleepHygieneDraft },
        updatedAt: nowTs
      };
      return {
        ...prev,
        sleepTracker: {
          ...curSleep,
          logs: [newLog, ...filtered].slice(0, 180)
        }
      };
    });
    setSleepNoteDraft('');
    setSleepSelectedDateKey(dk);
    const dm = String(dk).match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (dm) {
      setSleepCalendarMonth({ year: Number(dm[1]), month: Number(dm[2]) - 1 });
    }
    triggerToast(`Sono registrado (${formatSleepMinutes(durMin)})`);
  };

  const handleDeleteSleepLog = (id) => {
    setState((prev) => {
      const curSleep = prev.sleepTracker || DEFAULT_STATE.sleepTracker;
      return {
        ...prev,
        sleepTracker: {
          ...curSleep,
          logs: (Array.isArray(curSleep.logs) ? curSleep.logs : []).filter((l) => l.id !== id)
        }
      };
    });
    triggerToast('Registro de sono removido');
  };

  const addXp = (amount, reason) => {
    setState((prev) => ({ ...prev, xp: prev.xp + amount }));
    triggerToast('+' + amount + ' XP • ' + reason);
  };

  const openHydrationPopup = (timeLabel = '') => {
    const now = new Date();
    const t =
      timeLabel ||
      String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0');
    setHydrationPopup({ time: t });
  };

  const snoozeHydrationReminder = async (minutes = 15) => {
    const snoozeUntil = Date.now() + minutes * 60 * 1000;
    setState((prev) => ({
      ...prev,
      hydrationReminder: {
        ...prev.hydrationReminder,
        snoozeUntilMillis: snoozeUntil
      }
    }));
    setHydrationPopup(null);
    triggerToast('Lembrete adiado por ' + minutes + ' min');

    if (isNativeAndroid()) {
      try {
        await NativeAlarm.scheduleHydrationFloating({
          triggerAtMillis: snoozeUntil,
          title: 'ApexPulse • Hidratação (Adiado)',
          body: 'Hora de beber água e manter a meta do dia.'
        });
      } catch (e) { logSoft('hydration-snooze', e); }
    }
  };

  useEffect(() => {
    let pollTimer = null;
    let stepDetectedHandle = null;
    let stepCounterHandle = null;
    let liveDetectorSinceSync = 0;

    const handleSensorDelta = (delta) => {
      if (!delta || delta <= 0) return;
      if (latestStateRef.current.activeCardioSession && latestStateRef.current.activeCardioSession.active) {
        setState((prev) => {
          if (!prev.activeCardioSession || !prev.activeCardioSession.active) return prev;
          return {
            ...prev,
            activeCardioSession: {
              ...prev.activeCardioSession,
              ignoredStepsDuringSession: (Number(prev.activeCardioSession.ignoredStepsDuringSession) || 0) + delta
            }
          };
        });
        return;
      }
      const todayKey = getTodayKey();
      setState((prev) => {
        const isSameDay = prev.lastStepDate === todayKey;
        const baseSteps = isSameDay ? prev.steps : 0;
        const nextSteps = baseSteps + delta;
        if (baseSteps < prev.stepsGoal && nextSteps >= prev.stepsGoal) {
          setTimeout(() => addXp(120, 'Meta diária de passos!'), 150);
        }
        const prevHist =
          prev.stepsHistory && typeof prev.stepsHistory === 'object' ? prev.stepsHistory : {};
        const nextHist = { ...prevHist };
        if (!isSameDay && prev.lastStepDate && Number(prev.steps) > 0) {
          nextHist[prev.lastStepDate] = Math.max(
            Number(nextHist[prev.lastStepDate]) || 0,
            Number(prev.steps) || 0
          );
        }
        nextHist[todayKey] = nextSteps;
        return {
          ...prev,
          steps: nextSteps,
          lastStepDate: todayKey,
          sensorActive: true,
          stepsHistory: nextHist
        };
      });
    };

    const reconcileHardwareCounter = (counterTotal, nativeSnapshot = null) => {
      const hasValidCounter = typeof counterTotal === 'number' && counterTotal >= 0;
      const nativeToday =
        nativeSnapshot && typeof nativeSnapshot.nativeTodaySteps === 'number'
          ? Math.max(0, Math.round(nativeSnapshot.nativeTodaySteps))
          : 0;
      const nativeHistObj =
        nativeSnapshot &&
        nativeSnapshot.nativeHistory &&
        typeof nativeSnapshot.nativeHistory === 'object'
          ? nativeSnapshot.nativeHistory
          : null;

      if (!hasValidCounter && nativeToday <= 0 && !nativeHistObj) return;

      setState((prev) => {
        const todayKey = getTodayKey();
        const isSameDay = prev.lastStepDate === todayKey;
        const currentDaySteps = isSameDay ? prev.steps : 0;
        let rawDelta = 0;

        if (hasValidCounter && prev.lastSensorStepTotal !== null) {
          if (counterTotal >= prev.lastSensorStepTotal) {
            rawDelta = counterTotal - prev.lastSensorStepTotal;
          } else if (isSameDay) {
            // Dispositivo foi reiniciado hoje: o contador de hardware voltou ao zero
            rawDelta = counterTotal;
          }
        }

        const alreadyCountedLive = Math.min(rawDelta, liveDetectorSinceSync);
        const uncountedDelta = Math.max(0, rawDelta - alreadyCountedLive);
        liveDetectorSinceSync = Math.max(0, liveDetectorSinceSync - alreadyCountedLive);

        const isCardioPausedNow = Boolean(prev.activeCardioSession && prev.activeCardioSession.active);
        const effectiveDelta = isCardioPausedNow ? 0 : uncountedDelta;
        const nextIgnoredSteps = isCardioPausedNow
          ? (Number(prev.activeCardioSession.ignoredStepsDuringSession) || 0) + uncountedDelta
          : (Number(prev.activeCardioSession?.ignoredStepsDuringSession) || 0);

        const nextSteps = isCardioPausedNow
          ? currentDaySteps
          : Math.max(currentDaySteps + effectiveDelta, nativeToday);
        if (nextSteps > currentDaySteps && currentDaySteps < prev.stepsGoal && nextSteps >= prev.stepsGoal) {
          setTimeout(() => addXp(120, 'Meta diária de passos!'), 150);
        }

        const nextHwTotal = hasValidCounter ? counterTotal : prev.lastSensorStepTotal;

        const prevHist =
          prev.stepsHistory && typeof prev.stepsHistory === 'object' ? prev.stepsHistory : {};
        const nextHist = { ...prevHist };
        let histChanged = false;

        if (nativeHistObj) {
          Object.entries(nativeHistObj).forEach(([dk, val]) => {
            const nVal = Math.max(0, Math.round(Number(val) || 0));
            if (nVal > (Number(nextHist[dk]) || 0)) {
              nextHist[dk] = nVal;
              histChanged = true;
            }
          });
        }

        if (!isSameDay && prev.lastStepDate && Number(prev.steps) > 0) {
          const prevDayBest = Math.max(
            Number(nextHist[prev.lastStepDate]) || 0,
            Number(prev.steps) || 0
          );
          if (prevDayBest !== (Number(nextHist[prev.lastStepDate]) || 0)) {
            nextHist[prev.lastStepDate] = prevDayBest;
            histChanged = true;
          }
        }
        if (nextSteps > 0 && nextSteps > (Number(nextHist[todayKey]) || 0)) {
          nextHist[todayKey] = nextSteps;
          histChanged = true;
        }

        if (
          !isCardioPausedNow &&
          !histChanged &&
          prev.steps === nextSteps &&
          prev.lastStepDate === todayKey &&
          prev.lastSensorStepTotal === nextHwTotal &&
          prev.sensorActive === true
        ) {
          return prev;
        }

        return {
          ...prev,
          steps: nextSteps,
          lastStepDate: todayKey,
          lastSensorStepTotal: nextHwTotal,
          sensorActive: true,
          stepsHistory: nextHist,
          activeCardioSession: isCardioPausedNow
            ? { ...prev.activeCardioSession, ignoredStepsDuringSession: nextIgnoredSteps }
            : prev.activeCardioSession
        };
      });
    };

    const checkNativeSteps = async () => {
      try {
        const res = await NativeAlarm.getSensorSteps();
        if (res) {
          reconcileHardwareCounter(
            typeof res.counterTotal === 'number' ? res.counterTotal : -1,
            res
          );
        }
      } catch (e) { logSoft('sensor-steps', e); }
    };

    const handleResumeSync = async () => {
      if (!isNativeAndroid()) return;
      try {
        const todayKey = getTodayKey();
        const status = await NativeAlarm.startStepSensor({
          dateKey: todayKey,
          currentSteps: latestStateRef.current.lastStepDate === todayKey ? Number(latestStateRef.current.steps) || 0 : 0
        });
        if (status) {
          reconcileHardwareCounter(
            typeof status.counterTotal === 'number' ? status.counterTotal : -1,
            status
          );
        }
      } catch (e) { logSoft('sensor-status', e); }
      checkNativeSteps();
    };

    const onVisibilityChange = () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
        handleResumeSync();
      }
    };

    const startNativeStepSensor = async () => {
      if (!isNativeAndroid()) return false;
      try {
        if (typeof NativeAlarm.addListener === 'function') {
          stepDetectedHandle = await NativeAlarm.addListener('stepDetected', (ev) => {
            const d = ev && typeof ev.delta === 'number' && ev.delta > 0 ? ev.delta : 1;
            liveDetectorSinceSync += d;
            handleSensorDelta(d);
          });
          stepCounterHandle = await NativeAlarm.addListener('stepCounterUpdate', (ev) => {
            if (ev) {
              reconcileHardwareCounter(
                typeof ev.counterTotal === 'number' ? ev.counterTotal : -1,
                ev
              );
            }
          });
        }

        const todayKeyInit = getTodayKey();
        const status = await NativeAlarm.startStepSensor({
          dateKey: todayKeyInit,
          currentSteps: latestStateRef.current.lastStepDate === todayKeyInit ? Number(latestStateRef.current.steps) || 0 : 0
        });
        if (status && status.available) {
          setState((prev) => ({ ...prev, sensorActive: true }));
          reconcileHardwareCounter(
            typeof status.counterTotal === 'number' ? status.counterTotal : -1,
            status
          );
          checkNativeSteps();
          pollTimer = setInterval(checkNativeSteps, 4000);
          if (typeof document !== 'undefined') {
            document.addEventListener('visibilitychange', onVisibilityChange);
          }
          if (typeof window !== 'undefined') {
            window.addEventListener('focus', handleResumeSync);
          }
          return true;
        }
      } catch (e) {}
      return false;
    };

    let motionListener = null;
    const startWebMotionFallback = () => {
      if (typeof window === 'undefined' || !('DeviceMotionEvent' in window)) return;
      const onMotion = (event) => {
        const acc = event.accelerationIncludingGravity;
        if (!acc) return;
        const mag = Math.sqrt((acc.x || 0) ** 2 + (acc.y || 0) ** 2 + (acc.z || 0) ** 2);
        const now = Date.now();
        if (mag > 12.6 && now - lastAccelPeakRef.current > 360) {
          lastAccelPeakRef.current = now;
          handleSensorDelta(1);
        }
      };
      window.addEventListener('devicemotion', onMotion, { passive: true });
      motionListener = () => window.removeEventListener('devicemotion', onMotion);
    };

    startNativeStepSensor().then((started) => {
      if (!started) startWebMotionFallback();
    });

    return () => {
      if (pollTimer) clearInterval(pollTimer);
      if (motionListener) motionListener();
      if (stepDetectedHandle && typeof stepDetectedHandle.remove === 'function') {
        stepDetectedHandle.remove();
      }
      if (stepCounterHandle && typeof stepCounterHandle.remove === 'function') {
        stepCounterHandle.remove();
      }
      if (typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', onVisibilityChange);
      }
      if (typeof window !== 'undefined') {
        window.removeEventListener('focus', handleResumeSync);
      }
    };
  }, []);

  useEffect(() => {
    if (!ringingAlarm) {
      stopWebAudioLoop();
      return;
    }
    if (!isNativeAndroid()) {
      if (!soundMuted) playBeepPattern();
      else stopWebAudioLoop();
    }
    if (!soundMuted && navigator.vibrate) {
      navigator.vibrate([400, 200, 400, 200, 600]);
    }
    return () => {
      if (alarmIntervalRef.current) {
        clearInterval(alarmIntervalRef.current);
        alarmIntervalRef.current = null;
      }
    };
  }, [ringingAlarm, soundMuted]);

  useEffect(() => {
    const checkRingingFromNative = async () => {
      if (!isNativeAndroid()) return;
      try {
        const res = await NativeAlarm.getActiveAlarm();
        if (res && res.checkedSubtasksTodoId) {
          const subTodoId = String(res.checkedSubtasksTodoId);
          const checkedSet = new Set(
            String(res.checkedSubtasksTexts || '')
              .split(';')
              .map((s) => s.trim())
              .filter(Boolean)
          );
          setState((prev) => ({
            ...prev,
            todos: (Array.isArray(prev.todos) ? prev.todos : []).map((td) => {
              if (td.id !== subTodoId) return td;
              const subs = Array.isArray(td.subtasks) ? td.subtasks : [];
              return {
                ...td,
                subtasks: subs.map((s) =>
                  checkedSet.has(String(s.text || '').trim()) ? { ...s, done: true } : s
                )
              };
            })
          }));
        }
        if (res && res.dismissedAlarmSig) {
          const dSig = String(res.dismissedAlarmSig);
          const dXp = Number(res.dismissedAlarmXp) || 50;
          setDismissedAlarmKey(dSig);
          setRingingAlarm(null);
          if (dXp > 0) {
            addXp(dXp, 'Despertar pontual');
          }
          return;
        }
        if (res && res.paidFinanceId) {
          const paidFinId = String(res.paidFinanceId);
          setState((prev) => {
            const curFin = prev.finances || { totalBalance: 0, entries: [] };
            return {
              ...prev,
              finances: {
                ...curFin,
                entries: (curFin.entries || []).map((en) =>
                  en.id === paidFinId ? { ...en, paid: true, alarmEnabled: false } : en
                )
              }
            };
          });
          setRingingAlarm(null);
          return;
        }
        if (res && res.completedTodoId) {
          const doneTodoId = String(res.completedTodoId);
          setState((prev) => {
            const list = Array.isArray(prev.todos) ? prev.todos : [];
            const target = list.find((t) => t.id === doneTodoId);
            if (!target || target.completed) {
              return {
                ...prev,
                alarms: (Array.isArray(prev.alarms) ? prev.alarms : []).map((al) =>
                  al.linkedTodoId === doneTodoId ? { ...al, enabled: false } : al
                )
              };
            }
            const todayKey = getTodayKey();
            const earned = target.xpAwarded ? 0 : 15;
            let updatedTodos = list.map((t) =>
              t.id === doneTodoId
                ? {
                    ...t,
                    completed: true,
                    completedDate: todayKey,
                    alarmEnabled: false,
                    xpAwarded: true
                  }
                : t
            );
            let updatedAlarms = (Array.isArray(prev.alarms) ? prev.alarms : []).map((al) =>
              al.linkedTodoId === doneTodoId ? { ...al, enabled: false } : al
            );
            if (target.repeat && target.repeat !== 'none') {
              const nextDue = getNextRecurringDateKey(target.dueDate || todayKey, target.repeat);
              const alreadyExists = updatedTodos.some(
                (item) => !item.completed && item.title === target.title && item.dueDate === nextDue
              );
              if (!alreadyExists && nextDue) {
                const nextTodo = {
                  ...target,
                  id: 'todo_' + Date.now() + '_' + randSuffix(6),
                  dueDate: nextDue,
                  myDay: nextDue === todayKey,
                  completed: false,
                  completedDate: '',
                  alarmEnabled: Boolean(target.alarmEnabled && target.dueTime),
                  xpAwarded: false,
                  subtasks: Array.isArray(target.subtasks)
                    ? target.subtasks.map((s) => ({ ...s, done: false }))
                    : [],
                  createdAt: Date.now()
                };
                updatedTodos = [nextTodo, ...updatedTodos];
                if (nextTodo.alarmEnabled && nextTodo.dueTime) {
                  updatedAlarms = [
                    ...updatedAlarms,
                    buildLinkedAlarmForTodo({
                      todoObj: nextTodo,
                      existingAlarms: updatedAlarms,
                      weekType: prev.currentRotationWeek
                    })
                  ];
                }
              }
            }
            return {
              ...prev,
              xp: (Number(prev.xp) || 0) + earned,
              alarms: updatedAlarms,
              todos: updatedTodos
            };
          });
          setRingingAlarm(null);
          return;
        }
        if (res && res.ringing) {
          if (isNativeAndroid()) return;
          const aid = res.alarmId || 'native';
          const signature = `${aid}|${res.time || ''}|${res.title || ''}`;
          if (signature === dismissedAlarmKeyRef.current) return;
          if (aid.startsWith('al_todo_')) {
            const linkedId = aid.replace(/^al_todo_/, '');
            const alreadyDone = (Array.isArray(latestStateRef.current.todos) ? latestStateRef.current.todos : []).some(
              (t) => t.id === linkedId && t.completed
            );
            if (alreadyDone) return;
          }
          if (aid.startsWith('al_fin_')) {
            const finId = aid.replace(/^al_fin_/, '');
            const alreadyPaid = (Array.isArray(latestStateRef.current.finances?.entries) ? latestStateRef.current.finances.entries : []).some(
              (en) => en.id === finId && en.paid
            );
            if (alreadyPaid) return;
          }
          const matchedAlarmObj = (Array.isArray(latestStateRef.current.alarms) ? latestStateRef.current.alarms : []).find((a) => a.id === aid);
          const resolvedTodoId = matchedAlarmObj?.linkedTodoId
            || (aid.startsWith('alarm-todo-') ? aid.replace(/^alarm-todo-/, '') : null)
            || (aid.startsWith('al_todo_') ? aid.replace(/^al_todo_/, '') : null);
          const resolvedFinId = matchedAlarmObj?.linkedFinanceId
            || (aid.startsWith('al_fin_') ? aid.replace(/^al_fin_/, '') : null);
          const matchedTodoObj = resolvedTodoId
            ? (Array.isArray(latestStateRef.current.todos) ? latestStateRef.current.todos : []).find((t) => t.id === resolvedTodoId)
            : (Array.isArray(latestStateRef.current.todos)
                ? latestStateRef.current.todos.find((t) => !t.completed && t.alarmEnabled && t.dueTime === (res.time || '') && String(res.title || '').startsWith(String(t.title || '')))
                : null);
          const finalTodoId = resolvedTodoId || matchedTodoObj?.id || null;
          setSoundMuted(Boolean(res.muted));
          setRingingAlarm({
            id: aid,
            linkedTodoId: finalTodoId,
            linkedFinanceId: resolvedFinId,
            isTaskAlarm: Boolean(finalTodoId),
            isFinanceAlarm: Boolean(resolvedFinId),
            financeCategory: resolvedFinId ? (res.priority || 'essencial') : null,
            taskPriority: matchedTodoObj?.priority || res.priority || 'medium',
            taskSubtasks: Array.isArray(matchedTodoObj?.subtasks) ? matchedTodoObj.subtasks : [],
            label: matchedTodoObj?.title || String(res.title || '').split(' — Fazer:')[0],
            time: res.time || '',
            xpReward: finalTodoId ? 15 : 50
          });
        }
      } catch (e) {}
    };

    checkRingingFromNative();
    const onFocus = () => checkRingingFromNative();
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onFocus);
    return () => {
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onFocus);
    };
  }, []);

  useEffect(() => {
    const setupNativeNotifications = async () => {
      try {
        if (!isNativeAndroid()) return;
        await LocalNotifications.createChannel({
          id: 'apexpulse_alarms',
          name: 'Alarmes ApexPulse',
          description: 'Alertas sonoros e notificações dos alarmes rotativos',
          importance: 5,
          visibility: 1,
          vibration: true
        });
        await LocalNotifications.createChannel({
          id: 'apexpulse_hydration',
          name: 'Notificação Flutuante de Água',
          description: 'Notificação flutuante heads-up para beber água na tela inicial ou em outros apps',
          importance: 5,
          visibility: 1,
          vibration: true
        });
        const perm = await LocalNotifications.checkPermissions();
        if (perm.display !== 'granted') {
          await LocalNotifications.requestPermissions();
        }
        await NativeAlarm.requestOverlayPermissionIfNeeded().catch(() => {});
      } catch (e) {
        console.error('Erro ao configurar notificações nativas:', e);
      }
    };

    setupNativeNotifications();

    const receivedListener = LocalNotifications.addListener('localNotificationReceived', (_notif) => {
      // Alarmes e notificações tocam exclusivamente fora do app via sistema nativo Android
    });

    const actionListener = LocalNotifications.addListener('localNotificationActionPerformed', (event) => {
      const notif = event.notification;
      if (notif?.extra?.type === 'hydration') {
        openHydrationPopup(notif.extra?.time || '');
      }
    });

    return () => {
      receivedListener.then((l) => l.remove()).catch(() => {});
      actionListener.then((l) => l.remove()).catch(() => {});
    };
  }, []);

  useEffect(() => {
    const checkHydrationPopupTrigger = () => {
      const hr = state.hydrationReminder;
      if (!hr || !hr.enabled) return;
      const now = new Date();
      if (hr.snoozeUntilMillis && now.getTime() < hr.snoozeUntilMillis) return;

      const hh = String(now.getHours()).padStart(2, '0');
      const mm = String(now.getMinutes()).padStart(2, '0');
      const currentTime = hh + ':' + mm;
      const popupKey = getTodayKey() + '@' + currentTime;
      if (lastHydrationPopupKeyRef.current === popupKey) return;

      const currentMins = now.getHours() * 60 + now.getMinutes();

      if (hr.mode === 'customTimes') {
        if ((hr.customTimes || []).includes(currentTime)) {
          lastHydrationPopupKeyRef.current = popupKey;
          openHydrationPopup(currentTime);
        }
        return;
      }

      const [sh, sm] = (hr.startTime || '07:00').split(':').map(Number);
      const [eh, em] = (hr.endTime || '21:50').split(':').map(Number);
      const startMins = sh * 60 + sm;
      const endMins = eh * 60 + em;
      const stepMins = Math.max(5, Number(hr.intervalMinutes) || 60);

      if (currentMins >= startMins && currentMins <= endMins) {
        if ((currentMins - startMins) % stepMins === 0) {
          lastHydrationPopupKeyRef.current = popupKey;
          openHydrationPopup(currentTime);
        }
      }
    };

    const timer = setInterval(checkHydrationPopupTrigger, 1000);
    return () => clearInterval(timer);
  }, [state.hydrationReminder]);

  useEffect(() => {
    const syncHydrationNotifications = async () => {
      try {
        if (!isNativeAndroid()) return;
        const hr = state.hydrationReminder;
        const baseIds = Array.from({ length: 30 }, (_, idx) => ({ id: 5000 + idx }));
        await LocalNotifications.cancel({ notifications: baseIds }).catch(() => {});

        if (!hr.enabled) {
          await NativeAlarm.syncHydrationAlarms({ triggers: [] }).catch(() => {});
          return;
        }

        const triggerTimestamps = buildHydrationTriggerTimestamps(hr, Date.now());

        const notifications = triggerTimestamps.map((ts, idx) => {
          const d = new Date(ts);
          const tLabel =
            String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
          return {
            id: 5000 + idx,
            title: 'ApexPulse • Hora de se hidratar',
            body: `Lembrete das ${tLabel}: beba água e registre na aba Água.`,
            schedule: { at: d },
            channelId: 'apexpulse_hydration',
            extra: { type: 'hydration', time: tLabel, popup: true }
          };
        });

        if (notifications.length > 0) {
          await LocalNotifications.schedule({ notifications });
        }

        await NativeAlarm.syncHydrationAlarms({
          triggers: triggerTimestamps.map((ts, idx) => {
            const d = new Date(ts);
            const tLabel =
              String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
            return {
              id: 8000 + idx,
              triggerAtMillis: ts,
              title: 'ApexPulse • Hora de se hidratar',
              body: `Lembrete das ${tLabel}: beba água e registre no app.`
            };
          })
        });
      } catch (e) {
        console.error('Erro ao agendar notificações flutuantes de hidratação:', e);
      }
    };

    syncHydrationNotifications();
  }, [state.hydrationReminder]);

  useEffect(() => {
    const syncNativeAlarms = async () => {
      try {
        if (!isNativeAndroid()) return;
        const scheduledList = [];
        for (const al of state.alarms) {
          if (!al.enabled) continue;
          const nextDate = getNextAlarmOccurrence(al, state.currentRotationWeek);
          if (nextDate) {
            const linkedTodoForSync = al.linkedTodoId
              ? (Array.isArray(state.todos) ? state.todos : []).find((td) => td.id === al.linkedTodoId)
              : null;
            const resolvedPriority = linkedTodoForSync?.priority || al.taskPriority || 'medium';
            const cleanBaseTitle = String(linkedTodoForSync?.title || al.label || 'Tarefa').split(' — Fazer:')[0].trim();
            const pendingSubsForNative = Array.isArray(linkedTodoForSync?.subtasks)
              ? linkedTodoForSync.subtasks.filter((s) => !s.done).map((s) => String(s.text || '').trim()).filter(Boolean)
              : (Array.isArray(al.taskSubtasks)
                  ? al.taskSubtasks.filter((s) => !s.done).map((s) => String(s.text || '').trim()).filter(Boolean)
                  : []);
            const nativeTitlePayload = (linkedTodoForSync || al.isTaskAlarm) && pendingSubsForNative.length > 0
              ? `${cleanBaseTitle} — Fazer: ${pendingSubsForNative.join('; ')}`
              : cleanBaseTitle;
            scheduledList.push({
              id: al.notiId || Math.floor(Math.random() * 100000),
              alarmId: al.id,
              priority: resolvedPriority,
              title: nativeTitlePayload,
              time: al.time,
              rotative: Boolean(al.rotative),
              triggerAtMillis: nextDate.getTime()
            });
          }
        }
        const finEntries = Array.isArray(state.finances?.entries) ? state.finances.entries : [];
        for (const fe of finEntries) {
          const trigMs = getFinanceNextTriggerMillis(fe);
          if (!trigMs) continue;
          const duePart = fe.dueDate ? ` • Venc. ${fe.dueDate}` : '';
          const cleanName = String(fe.title || '').trim() || 'Despesa';
          const numId = 70000 + Math.abs(
            String(fe.id).split('').reduce((acc, ch) => ((acc * 31) + ch.charCodeAt(0)) % 19000, 0)
          );
          scheduledList.push({
            id: numId,
            alarmId: 'al_fin_' + fe.id,
            priority: fe.expenseType || 'essencial',
            title: `${cleanName} (${formatBRL(fe.amount)})${duePart}`,
            time: fe.alarmTime || '09:00',
            triggerAtMillis: trigMs
          });
        }
        const subsForSync = Array.isArray(state.subscriptions) ? state.subscriptions : [];
        for (const sb of subsForSync) {
          const trigMs = getSubscriptionNextReminderMillis(sb);
          if (!trigMs) continue;
          const numId = 90000 + Math.abs(
            String(sb.id).split('').reduce((acc, ch) => ((acc * 31) + ch.charCodeAt(0)) % 9000, 0)
          );
          scheduledList.push({
            id: numId,
            alarmId: 'al_sub_' + sb.id,
            priority: 'essencial',
            title: `${String(sb.name || 'Assinatura').trim() || 'Assinatura'} (${formatBRL(sb.amount)}) vence amanhã`,
            time: '09:00',
            triggerAtMillis: trigMs
          });
        }
        // IDs repetidos viram o mesmo PendingIntent no AlarmManager e um alarme sobrescreve o outro.
        const usedNativeIds = new Set();
        scheduledList.forEach((item) => {
          let candidate = Number(item.id) || 0;
          while (usedNativeIds.has(candidate)) candidate += 1;
          usedNativeIds.add(candidate);
          item.id = candidate;
        });
        await NativeAlarm.syncAlarms({
          weekLabel: 'SEMANA ' + state.currentRotationWeek,
          alarms: scheduledList
        });
      } catch (e) {
        console.error('Erro ao sincronizar AlarmManager nativo:', e);
      }
    };

    syncNativeAlarms();
  }, [state.alarms, state.todos, state.finances?.entries, state.subscriptions, state.currentRotationWeek]);

  const lastSaveWarnAtRef = useRef(0);
  // Áudios grandes ficam no IndexedDB: recoloca na memória os que estão como referência "idb:..."
  useEffect(() => {
    let alive = true;
    loadAudioMap(state)
      .then((map) => {
        if (!alive || !map || Object.keys(map).length === 0) return;
        setState((prev) => applyAudioMap(prev, map));
      })
      .catch((e) => console.error('Erro ao carregar áudios salvos:', e));
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    scheduleSave(
      () => ({
        [STORAGE_KEY]: serializeState(state),
        apexpulse_theme_v24: themeMode,
        apexpulse_auto_schedule_v24: JSON.stringify(autoSchedule),
        apexpulse_night_mode_v1: String(nightMode)
      }),
      (result) => {
        if (result.ok) return;
        const now = Date.now();
        if (now - lastSaveWarnAtRef.current < 60000) return;
        lastSaveWarnAtRef.current = now;
        triggerToast(
          result.quota
            ? 'Armazenamento cheio: seus dados NÃO foram salvos. Exporte um backup em Perfil.'
            : 'Falha ao salvar seus dados. Exporte um backup em Perfil.'
        );
      }
    );
  }, [state, themeMode, autoSchedule, nightMode]);

  useEffect(() => {
    if (!restActive) return;
    if (restSeconds <= 0) {
      setRestActive(false);
      playWorkoutSoundFx('rest_end');
      triggerHaptic([220, 120, 260]);
      triggerToast('Descanso concluído! Próxima série.');
      return;
    }
    const timer = setInterval(() => {
      setRestSeconds((prev) => {
        const nextVal = prev - 1;
        if (nextVal <= 0) {
          setRestActive(false);
          playWorkoutSoundFx('rest_end');
          triggerToast('Descanso concluído! Próxima série.');
          return 0;
        }
        if (restDuration >= 4 && (nextVal === 3 || nextVal === 2)) {
          playWorkoutSoundFx('rest_tick');
        } else if (restDuration >= 4 && nextVal === 1) {
          playWorkoutSoundFx('rest_tick_last');
        }
        return nextVal;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [restActive, restSeconds]);



  const level = Math.floor(state.xp / 500) + 1;
  const xpInCurrentLevel = state.xp % 500;
  const levelProgress = Math.min(100, (xpInCurrentLevel / 500) * 100);

  const heightMeters = (state.profile.height || 170) / 100;
  const bmi = heightMeters > 0 ? (state.profile.weight / (heightMeters * heightMeters)).toFixed(1) : '0.0';
  const recommendedWater = clampWaterGoal(Math.round((state.profile.weight || 70) * 35));
  const bmiGuidance = getBmiCalorieGuidance(bmi, state.calorieGoal, state.phaseCalorieTargets);

  const getBmiLabel = (val) => {
    const n = parseFloat(val);
    if (n < 18.5) return { text: 'Abaixo do peso', color: 'text-sky-400' };
    if (n < 25) return { text: 'Peso ideal', color: 'text-emerald-400' };
    if (n < 30) return { text: 'Sobrepeso', color: 'text-amber-400' };
    return { text: 'Obesidade', color: 'text-rose-400' };
  };

  // Hidratação
  const todayLogs = state.waterDate === getTodayKey() ? state.waterLogs : [];
  const totalWaterMl = todayLogs.reduce((acc, item) => acc + (Number(item.amountMl) || 0), 0);
  const trainingDayToday = getTrainingDayBonuses(state, getTodayKey());
  const waterGoalEffective = getEffectiveWaterGoal(state, getTodayKey());
  const waterPercent = Math.min(100, Math.round((totalWaterMl / Math.max(1, waterGoalEffective)) * 100));
  const lastDrinkColor = todayLogs.length > 0 ? todayLogs[0].color : '#38BDF8';

  const consumeDrink = ({ name, amountMl, icon, color, sugarG, liquidKcal, caffeineMg }) => {
    const ml = Number(amountMl) || 0;
    if (ml <= 0) return;
    const metrics = estimateDrinkMetrics({ name, amountMl: ml, icon, sugarG, liquidKcal, caffeineMg });
    const now = new Date();
    const timeStr =
      String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0');
    const newEntry = {
      id: 'wlog-' + Date.now() + '-' + randSuffix(6),
      name: name || 'Bebida',
      amountMl: ml,
      sugarG: metrics.sugarG,
      liquidKcal: metrics.liquidKcal,
      caffeineMg: metrics.caffeineMg,
      icon: icon || 'water',
      color: color || '#38BDF8',
      time: timeStr
    };

    setState((prev) => {
      const prevLogs = prev.waterDate === getTodayKey() ? prev.waterLogs : [];
      const prevSum = prevLogs.reduce((acc, i) => acc + (Number(i.amountMl) || 0), 0);
      const nextSum = prevSum + ml;
      const effWaterGoal = getEffectiveWaterGoal(prev, getTodayKey());
      if (prevSum < effWaterGoal && nextSum >= effWaterGoal) {
        setTimeout(() => addXp(100, 'Meta de hidratação atingida!'), 150);
      }
      return {
        ...prev,
        waterDate: getTodayKey(),
        waterLogs: [newEntry, ...prevLogs]
      };
    });
  };

  const removeWaterLog = (logId) => {
    setState((prev) => ({
      ...prev,
      waterLogs: prev.waterLogs.filter((item) => item.id !== logId)
    }));
  };

  const createCustomDrinkPreset = (rawMl = customDrinkMlDraft) => {
    const trimmed = String(rawMl ?? '').trim();
    const parsed = Math.round(parseFloat(trimmed.replace(',', '.')));
    const ml = clampRange(parsed, MIN_DRINK_ML, MAX_DRINK_ML, 200);
    const preset = {
      id: 'pr-' + Date.now(),
      name: customDrinkName.trim() || DRINK_ICONS.find((i) => i.id === customDrinkIcon)?.label || 'Bebida',
      amountMl: ml,
      icon: customDrinkIcon,
      color: customDrinkColor,
      favorite: false
    };
    setState((prev) => ({ ...prev, drinkPresets: [...prev.drinkPresets, preset] }));
    setCustomDrinkName('');
    setCustomDrinkMlDraft('300');
    setShowCustomDrinkForm(false);
    return preset;
  };

  const startEditingPreset = (preset) => {
    setEditingPresetId(preset.id);
    setEditPresetName(preset.name);
    setEditPresetMlDraft(String(preset.amountMl));
    setEditPresetIcon(preset.icon);
    setEditPresetColor(preset.color);
  };

  const saveEditedPreset = (presetId) => {
    const currentPreset = state.drinkPresets.find((p) => p.id === presetId);
    const trimmed = String(editPresetMlDraft ?? '').trim();
    const parsed = Math.round(parseFloat(trimmed.replace(',', '.')));
    const cleanMl = trimmed
      ? clampRange(parsed, MIN_DRINK_ML, MAX_DRINK_ML, MIN_DRINK_ML)
      : currentPreset?.amountMl || 200;

    setState((prev) => ({
      ...prev,
      drinkPresets: prev.drinkPresets.map((p) =>
        p.id === presetId
          ? {
              ...p,
              name: editPresetName.trim() || p.name,
              amountMl: cleanMl,
              icon: editPresetIcon,
              color: editPresetColor
            }
          : p
      )
    }));
    setEditingPresetId(null);
  };

  const adjustPresetAmountDirect = (presetId, deltaMl) => {
    setState((prev) => ({
      ...prev,
      drinkPresets: prev.drinkPresets.map((p) =>
        p.id === presetId
          ? {
              ...p,
              amountMl: clampRange(
                (Number(p.amountMl) || 200) + deltaMl,
                MIN_DRINK_ML,
                MAX_DRINK_ML,
                MIN_DRINK_ML
              )
            }
          : p
      )
    }));
  };

  const deletePreset = (presetId) => {
    setState((prev) => ({
      ...prev,
      drinkPresets: prev.drinkPresets.filter((p) => p.id !== presetId)
    }));
    if (editingPresetId === presetId) setEditingPresetId(null);
  };

  const toggleFavoritePreset = (presetId) => {
    setState((prev) => ({
      ...prev,
      drinkPresets: prev.drinkPresets.map((p) =>
        p.id === presetId ? { ...p, favorite: !p.favorite } : p
      )
    }));
  };

  // Cárdio (8 modalidades)
  const CARDIO_MODALITIES = [
    { id: 'Corrida', label: 'Corrida', hasDistance: true, met: { Leve: 7.0, Moderado: 9.8, Intenso: 11.8 } },
    { id: 'Ciclismo', label: 'Ciclismo', hasDistance: true, met: { Leve: 5.8, Moderado: 8.0, Intenso: 10.5 } },
    { id: 'Bicicleta ergométrica', label: 'Bicicleta ergométrica', hasDistance: true, met: { Leve: 5.0, Moderado: 7.2, Intenso: 9.5 } },
    { id: 'Esteira', label: 'Esteira', hasDistance: true, met: { Leve: 6.5, Moderado: 9.0, Intenso: 11.2 } },
    { id: 'Pular corda', label: 'Pular corda', hasDistance: false, met: { Leve: 8.0, Moderado: 10.5, Intenso: 12.5 } },
    { id: 'HIIT', label: 'HIIT', hasDistance: false, met: { Leve: 7.5, Moderado: 10.0, Intenso: 12.8 } },
    { id: 'Natação', label: 'Natação', hasDistance: true, met: { Leve: 6.0, Moderado: 8.3, Intenso: 10.2 } },
    { id: 'Futebol', label: 'Futebol', hasDistance: false, met: { Leve: 6.5, Moderado: 8.8, Intenso: 10.8 } }
  ];

  const estimateCardioCalories = ({ modalityId, intensity, durationMin, distanceKm = 0, weightKg }) => {
    const mod = CARDIO_MODALITIES.find((m) => m.id === modalityId) || CARDIO_MODALITIES[0];
    let metVal = (mod.met && mod.met[intensity]) || 8.0;
    const w = Math.max(35, Math.min(220, parseFloat(weightKg) || 70));
    const mins = Math.max(0, Number(durationMin) || 0);
    const km = Math.max(0, Number(distanceKm) || 0);
    if (mins > 0 && km > 0 && mod.hasDistance) {
      const speedKmh = km / (mins / 60);
      if (modalityId === 'Corrida' || modalityId === 'Esteira') {
        metVal = Math.max(6.5, Math.min(15.5, speedKmh * 1.05));
      } else if (modalityId === 'Ciclismo' || modalityId === 'Bicicleta ergométrica') {
        metVal = Math.max(4.5, Math.min(13.5, speedKmh * 0.42));
      } else if (modalityId === 'Natação') {
        metVal = Math.max(5.5, Math.min(12.5, 5.5 + speedKmh * 2.2));
      }
    }
    return Math.round(metVal * w * (mins / 60));
  };

  useEffect(() => {
    if (!state.activeCardioSession || !state.activeCardioSession.active) return;
    const iv = setInterval(() => {
      setCardioLiveNowTs(Date.now());
    }, 1000);
    return () => clearInterval(iv);
  }, [state.activeCardioSession?.active]);

  const todayKeyForCardio = getTodayKey();
  const safeCardioLogs = Array.isArray(state.cardioLogs) ? state.cardioLogs : [];
  const todayCardioLogs = safeCardioLogs.filter((c) => c && c.dateKey === todayKeyForCardio);
  const todayCardioMinutes = todayCardioLogs.reduce((acc, c) => acc + (Number(c.durationMin) || 0), 0);
  const todayCardioDistanceKm = todayCardioLogs.reduce((acc, c) => acc + (Number(c.distanceKm) || 0), 0);
  const todayCardioBurnKcal = todayCardioLogs.reduce((acc, c) => acc + (Number(c.kcal) || 0), 0);

  const BASELINE_DAILY_STEPS = 5000;
  const extraStepsToday = Math.max(0, (Number(state.steps) || 0) - BASELINE_DAILY_STEPS);
  const todayStepsBonusKcal = Math.round(extraStepsToday * 0.038);
  const activeBurnBonusKcal = state.adjustCalorieWithActiveBurn
    ? todayCardioBurnKcal + todayStepsBonusKcal
    : 0;

  // Calorias
  const todayCalorieLogs = state.calorieDate === getTodayKey() ? state.calorieLogs : [];
  const totalCaloriesToday = todayCalorieLogs.reduce(
    (acc, item) => acc + (Number(item.kcal) || 0),
    0
  );
  const baseCalorieGoalSafe = Math.max(1, Number(state.calorieGoal) || 2200);
  const calorieGoalSafe = baseCalorieGoalSafe + activeBurnBonusKcal + trainingDayToday.kcalBonus;
  const caloriePercent = Math.min(100, Math.round((totalCaloriesToday / calorieGoalSafe) * 100));
  const remainingCalories = Math.max(0, calorieGoalSafe - totalCaloriesToday);
  const lastMealColor = todayCalorieLogs.length > 0 ? todayCalorieLogs[0].color : '#FB923C';

  // Água e calorias do dia são zeradas à meia-noite; este resumo preserva cada dia para o calendário.
  useEffect(() => {
    const dk = getTodayKey();
    const snap = {
      waterMl: Math.round(totalWaterMl),
      waterGoal: Math.round(waterGoalEffective),
      kcal: Math.round(totalCaloriesToday),
      kcalGoal: Math.round(calorieGoalSafe),
      trainingDay: Boolean(trainingDayToday.active)
    };
    setState((prev) => {
      const cur = prev.dayHistory && typeof prev.dayHistory === 'object' ? prev.dayHistory : {};
      const old = cur[dk];
      if (!old && snap.waterMl === 0 && snap.kcal === 0) return prev;
      if (
        old &&
        old.waterMl === snap.waterMl &&
        old.waterGoal === snap.waterGoal &&
        old.kcal === snap.kcal &&
        old.kcalGoal === snap.kcalGoal &&
        old.trainingDay === snap.trainingDay
      ) {
        return prev;
      }
      const next = { ...cur, [dk]: snap };
      const keys = Object.keys(next).sort();
      if (keys.length > 400) keys.slice(0, keys.length - 400).forEach((k) => delete next[k]);
      return { ...prev, dayHistory: next };
    });
  }, [totalWaterMl, waterGoalEffective, totalCaloriesToday, calorieGoalSafe, trainingDayToday.active]);

  const consumeCalories = ({ name, kcal, icon, color, protein, carbs, fat }) => {
    const amount = Math.round(Number(kcal) || 0);
    if (amount <= 0) return;
    const est = estimateMacrosForEntry({ name, kcal: amount, icon });
    const cleanProtein = Number.isFinite(Number(protein)) ? Math.round(Number(protein) * 10) / 10 : est.protein;
    const cleanCarbs = Number.isFinite(Number(carbs)) ? Math.round(Number(carbs) * 10) / 10 : est.carbs;
    const cleanFat = Number.isFinite(Number(fat)) ? Math.round(Number(fat) * 10) / 10 : est.fat;
    const now = new Date();
    const timeStr =
      String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0');
    const newEntry = {
      id: 'clog-' + Date.now() + '-' + randSuffix(6),
      name: name || 'Refeição',
      kcal: amount,
      protein: cleanProtein,
      carbs: cleanCarbs,
      fat: cleanFat,
      icon: icon || 'meal',
      color: color || '#FB923C',
      time: timeStr
    };

    setState((prev) => {
      const prevLogs = prev.calorieDate === getTodayKey() ? prev.calorieLogs : [];
      const prevSum = prevLogs.reduce((acc, i) => acc + (Number(i.kcal) || 0), 0);
      const nextSum = prevSum + amount;
      const effKcalGoal = (Number(prev.calorieGoal) || 0) + getTrainingDayBonuses(prev, getTodayKey()).kcalBonus;
      if (prevSum < effKcalGoal && nextSum >= effKcalGoal) {
        setTimeout(() => addXp(100, 'Meta diária de calorias atingida!'), 150);
      }
      return {
        ...prev,
        calorieDate: getTodayKey(),
        calorieLogs: [newEntry, ...prevLogs]
      };
    });

    if (
      state.intermittentFasting?.isFasting &&
      Number(state.intermittentFasting?.targetEndAt) > Date.now()
    ) {
      triggerToast('Refeição registrada • Jejum em andamento');
    }
  };

  const calcKcalFromGrams = (gramsRaw, kcal100Raw) => {
    const g = parseFloat(String(gramsRaw ?? '').replace(',', '.'));
    const k100 = parseFloat(String(kcal100Raw ?? '').replace(',', '.'));
    if (!Number.isFinite(g) || g <= 0 || !Number.isFinite(k100) || k100 <= 0) return 0;
    return clampRange(Math.round((g / 100) * k100), MIN_MEAL_KCAL, MAX_MEAL_KCAL, MIN_MEAL_KCAL);
  };

  const handleCreateCustomFood100g = () => {
    const cleanName = String(newFoodName || '').trim();
    const k100 = parseFloat(String(newFoodKcal100 || '').replace(',', '.'));
    const defG = Math.max(10, Math.min(2000, Math.round(parseFloat(String(newFoodGrams || '').replace(',', '.')) || 100)));
    if (!cleanName) {
      triggerToast('Informe o nome do alimento');
      return;
    }
    if (!Number.isFinite(k100) || k100 <= 0) {
      triggerToast('Informe as calorias por 100g');
      return;
    }
    const item = {
      id: 'cfood-' + Date.now() + '-' + randSuffix(6),
      name: cleanName,
      kcalPer100g: Math.round(k100),
      defaultGrams: defG,
      group: 'Meus alimentos'
    };
    setState((prev) => ({
      ...prev,
      customFoods100g: [item, ...(Array.isArray(prev.customFoods100g) ? prev.customFoods100g : [])]
    }));
    setNewFoodName('');
    setNewFoodKcal100('');
    setNewFoodGrams('100');
    setFoodCreatorOpen(false);
  };

  const handleDeleteCustomFood100g = (foodId) => {
    setState((prev) => ({
      ...prev,
      customFoods100g: (Array.isArray(prev.customFoods100g) ? prev.customFoods100g : []).filter((f) => f.id !== foodId)
    }));
    triggerToast('Alimento removido');
  };

  const handleSelectFoodFromSearch = (food) => {
    if (!food) return;
    setQuickFoodName(food.name);
    setQuickFoodMode('grams');
    setQuickFoodGramsDraft(String(food.defaultGrams || 100));
    setQuickFoodKcal100Draft(String(food.kcalPer100g || 100));
    setFoodSearchOpen(false);
    setFoodSearchQuery('');
  };

  const handleQuickFoodSubmit = () => {
    const baseName = quickFoodName.trim() || 'Alimento avulso';
    if (quickFoodMode === 'grams') {
      const gVal = Math.round(parseFloat(String(quickFoodGramsDraft ?? '').replace(',', '.')));
      const k100Val = parseFloat(String(quickFoodKcal100Draft ?? '').replace(',', '.'));
      if (!Number.isFinite(gVal) || gVal <= 0 || !Number.isFinite(k100Val) || k100Val <= 0) {
        triggerToast('Informe as gramas e kcal/100g');
        return;
      }
      const computedKcal = calcKcalFromGrams(gVal, k100Val);
      const matchedDbFood = [...(Array.isArray(state.customFoods100g) ? state.customFoods100g : []), ...COMMON_FOODS_100G].find(
        (f) => f.name.toLowerCase() === baseName.toLowerCase()
      );
      const macroProps = matchedDbFood && Number.isFinite(Number(matchedDbFood.protein100))
        ? {
            protein: Math.round(((gVal / 100) * matchedDbFood.protein100) * 10) / 10,
            carbs: Math.round(((gVal / 100) * matchedDbFood.carbs100) * 10) / 10,
            fat: Math.round(((gVal / 100) * matchedDbFood.fat100) * 10) / 10
          }
        : {};
      consumeCalories({
        name: `${baseName} (${gVal}g)`,
        kcal: computedKcal,
        ...macroProps,
        icon: 'fruit',
        color: '#22C55E'
      });
      setQuickFoodName('');
      setQuickFoodGramsDraft('');
      return;
    }

    const trimmed = String(quickFoodKcalDraft ?? '').trim();
    if (!trimmed) return;
    const parsed = Math.round(parseFloat(trimmed.replace(',', '.')));
    const cleanKcal = clampRange(parsed, MIN_MEAL_KCAL, MAX_MEAL_KCAL, 100);
    consumeCalories({
      name: baseName,
      kcal: cleanKcal,
      icon: 'fruit',
      color: '#22C55E'
    });
    setQuickFoodName('');
    setQuickFoodKcalDraft('');
  };

  const removeCalorieLog = (logId) => {
    setState((prev) => ({
      ...prev,
      calorieLogs: prev.calorieLogs.filter((item) => item.id !== logId)
    }));
  };

  const createCustomMealPreset = (rawKcal = customMealKcalDraft) => {
    const isGrams = customMealInputMode === 'grams';
    const gParsed = Math.max(10, Math.round(parseFloat(String(customMealGramsDraft ?? '').replace(',', '.')) || 200));
    const k100Parsed = Math.max(1, parseFloat(String(customMealKcal100Draft ?? '').replace(',', '.')) || 175);
    const trimmed = String(rawKcal ?? '').trim();
    const parsed = Math.round(parseFloat(trimmed.replace(',', '.')));
    const kcal = isGrams
      ? calcKcalFromGrams(gParsed, k100Parsed)
      : clampRange(parsed, MIN_MEAL_KCAL, MAX_MEAL_KCAL, 300);

    const preset = {
      id: 'mp-' + Date.now(),
      name:
        customMealName.trim() ||
        MEAL_ICONS.find((i) => i.id === customMealIcon)?.label ||
        'Refeição',
      kcal,
      ...(isGrams ? { grams: gParsed, kcalPer100g: k100Parsed } : {}),
      icon: customMealIcon,
      color: customMealColor,
      favorite: false
    };
    setState((prev) => ({ ...prev, mealPresets: [...prev.mealPresets, preset] }));
    setCustomMealName('');
    setCustomMealGramsDraft('200');
    setCustomMealKcal100Draft('175');
    setCustomMealKcalDraft('350');
    setShowCustomMealForm(false);
    return preset;
  };

  const startEditingMealPreset = (preset) => {
    setEditingMealPresetId(preset.id);
    setEditMealName(preset.name);
    const hasGramsBase = Number(preset.grams) > 0 && Number(preset.kcalPer100g) > 0;
    setEditMealInputMode(hasGramsBase ? 'grams' : 'kcal');
    setEditMealGramsDraft(String(hasGramsBase ? preset.grams : 200));
    setEditMealKcal100Draft(String(hasGramsBase ? preset.kcalPer100g : Math.round((Number(preset.kcal) || 300) / 2)));
    setEditMealKcalDraft(String(preset.kcal));
    setEditMealIcon(preset.icon);
    setEditMealColor(preset.color);
  };

  const saveEditedMealPreset = (presetId) => {
    const currentPreset = state.mealPresets.find((p) => p.id === presetId);
    const isGrams = editMealInputMode === 'grams';
    const gParsed = Math.max(10, Math.round(parseFloat(String(editMealGramsDraft ?? '').replace(',', '.')) || 200));
    const k100Parsed = Math.max(1, parseFloat(String(editMealKcal100Draft ?? '').replace(',', '.')) || 150);
    const trimmed = String(editMealKcalDraft ?? '').trim();
    const parsed = Math.round(parseFloat(trimmed.replace(',', '.')));
    const cleanKcal = isGrams
      ? calcKcalFromGrams(gParsed, k100Parsed)
      : trimmed
        ? clampRange(parsed, MIN_MEAL_KCAL, MAX_MEAL_KCAL, MIN_MEAL_KCAL)
        : currentPreset?.kcal || 300;

    setState((prev) => ({
      ...prev,
      mealPresets: prev.mealPresets.map((p) =>
        p.id === presetId
          ? {
              ...p,
              name: editMealName.trim() || p.name,
              kcal: cleanKcal,
              grams: isGrams ? gParsed : undefined,
              kcalPer100g: isGrams ? k100Parsed : undefined,
              icon: editMealIcon,
              color: editMealColor
            }
          : p
      )
    }));
    setEditingMealPresetId(null);
  };

  const adjustMealPresetDirect = (presetId, deltaAmount) => {
    setState((prev) => ({
      ...prev,
      mealPresets: prev.mealPresets.map((p) => {
        if (p.id !== presetId) return p;
        const hasGramsBase = Number(p.grams) > 0 && Number(p.kcalPer100g) > 0;
        if (hasGramsBase) {
          const nextGrams = Math.max(10, Math.min(3000, Math.round((Number(p.grams) || 100) + deltaAmount)));
          const nextKcal = calcKcalFromGrams(nextGrams, p.kcalPer100g);
          return {
            ...p,
            grams: nextGrams,
            kcal: nextKcal
          };
        }
        return {
          ...p,
          kcal: clampRange(
            (Number(p.kcal) || 200) + deltaAmount,
            MIN_MEAL_KCAL,
            MAX_MEAL_KCAL,
            MIN_MEAL_KCAL
          )
        };
      })
    }));
  };

  const deleteMealPreset = (presetId) => {
    setState((prev) => ({
      ...prev,
      mealPresets: prev.mealPresets.filter((p) => p.id !== presetId)
    }));
    if (editingMealPresetId === presetId) setEditingMealPresetId(null);
  };

  const toggleFavoriteMealPreset = (presetId) => {
    setState((prev) => ({
      ...prev,
      mealPresets: prev.mealPresets.map((p) =>
        p.id === presetId ? { ...p, favorite: !p.favorite } : p
      )
    }));
  };

  const addCustomReminderTime = () => {
    if (!/^\d{2}:\d{2}$/.test(newReminderTime)) return;
    setState((prev) => {
      const existing = prev.hydrationReminder.customTimes || [];
      if (existing.includes(newReminderTime)) return prev;
      const updated = [...existing, newReminderTime].sort();
      return {
        ...prev,
        hydrationReminder: {
          ...prev.hydrationReminder,
          mode: 'customTimes',
          customTimes: updated
        }
      };
    });
  };

  const removeCustomReminderTime = (tStr) => {
    setState((prev) => ({
      ...prev,
      hydrationReminder: {
        ...prev.hydrationReminder,
        customTimes: (prev.hydrationReminder.customTimes || []).filter((t) => t !== tStr)
      }
    }));
  };

  const addRestPreset = (secValue) => {
    const clean = clampRange(Number(secValue), MIN_REST_SEC, MAX_REST_SEC, 60);
    setState((prev) => {
      if (prev.restPresets.includes(clean)) return prev;
      return {
        ...prev,
        restPresets: [...prev.restPresets, clean].sort((a, b) => a - b)
      };
    });
    setRestDuration(clean);
    setRestSeconds(clean);
  };

  const removeRestPreset = (secValue) => {
    setState((prev) => {
      if (prev.restPresets.length <= 1) return prev;
      const nextList = prev.restPresets.filter((s) => s !== secValue);
      return {
        ...prev,
        restPresets: nextList,
        restDefaultSeconds:
          prev.restDefaultSeconds === secValue ? nextList[0] : prev.restDefaultSeconds
      };
    });
  };

  const addSteps = (count) => {
    setState((prev) => {
      const next = prev.steps + count;
      if (prev.steps < prev.stepsGoal && next >= prev.stepsGoal) {
        setTimeout(() => addXp(120, 'Meta diária de passos!'), 150);
      }
      return { ...prev, steps: next, lastStepDate: getTodayKey() };
    });
  };

  const activeRoutine = state.routines.find((r) => r.id === state.selectedRoutineId) || null;

  const [createExWarmup, setCreateExWarmup] = useState(1);
  const [createExWorking, setCreateExWorking] = useState(1);
  const [createExRir, setCreateExRir] = useState(0);

  const [editingSavedExId, setEditingSavedExId] = useState(null);
  const [editSavedName, setEditSavedName] = useState('');
  const [editSavedMuscle, setEditSavedMuscle] = useState('');
  const [editSavedWeight, setEditSavedWeight] = useState(20);
  const [editSavedReps, setEditSavedReps] = useState(10);
  const [editSavedWarmup, setEditSavedWarmup] = useState(1);
  const [editSavedWorking, setEditSavedWorking] = useState(1);
  const [editSavedRir, setEditSavedRir] = useState(0);

  const createSavedExercise = () => {
    if (!createExName.trim()) return;
    const w = Number(createExWeight) || 20;
    const r = Number(createExReps) || 10;
    const aq = Math.max(0, Math.min(6, Number(createExWarmup) || 0));
    const sv = Math.max(1, Math.min(10, Number(createExWorking) || 1));
    const rir = Math.max(0, Math.min(5, Number(createExRir) || 0));
    const newEx = {
      id: 'uex-' + Date.now() + '-' + randSuffix(6),
      name: createExName.trim(),
      muscle: createExMuscle.trim() || 'Geral',
      defaultWeight: w,
      defaultReps: r,
      defaultWarmupSets: aq,
      defaultWorkingSets: sv,
      defaultRir: rir
    };
    setState((prev) => ({ ...prev, userExercises: [...prev.userExercises, newEx] }));
    setSelectedUserExerciseIds((prev) => [...prev, newEx.id]);
    setNewRoutineVisibleBankIds((prev) => (prev.includes(newEx.id) ? prev : [...prev, newEx.id]));
    setCreateExName('');
    setCreateExMuscle('');
    setCreateExMuscleCustomMode(false);
  };

  const beginEditSavedExercise = (ex) => {
    if (!ex) return;
    setEditingSavedExId(ex.id);
    setEditSavedName(ex.name || '');
    setEditSavedMuscle(ex.muscle || 'Geral');
    setEditSavedWeight(Number(ex.defaultWeight) || 20);
    setEditSavedReps(Number(ex.defaultReps) || 10);
    setEditSavedWarmup(ex.defaultWarmupSets !== undefined ? Number(ex.defaultWarmupSets) : 1);
    setEditSavedWorking(ex.defaultWorkingSets !== undefined ? Number(ex.defaultWorkingSets) : 1);
    setEditSavedRir(ex.defaultRir !== undefined ? Number(ex.defaultRir) : 0);
  };

  const cancelEditSavedExercise = () => {
    setEditingSavedExId(null);
  };

  const saveEditedSavedExercise = (exId) => {
    const cleanName = String(editSavedName || '').trim();
    if (!cleanName) {
      triggerToast('Informe o nome do exercício');
      return;
    }
    const cleanMuscle = String(editSavedMuscle || '').trim() || 'Geral';
    const w = Number(editSavedWeight) || 20;
    const r = Number(editSavedReps) || 10;
    const aq = Math.max(0, Math.min(6, Number(editSavedWarmup) || 0));
    const sv = Math.max(1, Math.min(10, Number(editSavedWorking) || 1));
    const rir = Math.max(0, Math.min(5, Number(editSavedRir) || 0));

    setState((prev) => ({
      ...prev,
      userExercises: prev.userExercises.map((u) =>
        u.id === exId
          ? {
              ...u,
              name: cleanName,
              muscle: cleanMuscle,
              defaultWeight: w,
              defaultReps: r,
              defaultWarmupSets: aq,
              defaultWorkingSets: sv,
              defaultRir: rir
            }
          : u
      )
    }));
    setEditingSavedExId(null);
  };

  const deleteSavedExercise = (exId) => {
    setState((prev) => ({
      ...prev,
      userExercises: prev.userExercises.filter((e) => e.id !== exId)
    }));
    setSelectedUserExerciseIds((prev) => prev.filter((id) => id !== exId));
    triggerToast('Exercício excluído do banco');
  };

  const updateActiveRoutineExercises = (updater) => {
    if (!activeRoutine) return;
    setState((prev) => ({
      ...prev,
      routines: prev.routines.map((r) =>
        r.id === activeRoutine.id ? { ...r, exercises: updater(r.exercises) } : r
      )
    }));
  };

  const [activeRestAnchorId, setActiveRestAnchorId] = useState(null);

  const startRestCountdown = (anchorId = null, customDuration = null) => {
    const targetRest = clampRange(
      Number(customDuration ?? state.restDefaultSeconds ?? restDuration ?? 90),
      MIN_REST_SEC,
      MAX_REST_SEC,
      90
    );
    if (anchorId) setActiveRestAnchorId(anchorId);
    setRestDuration(targetRest);
    setRestSeconds(targetRest);
    setRestActive(true);
  };

  const skipRestCountdown = (fallbackDuration = null) => {
    const restoreSec = clampRange(
      Number(fallbackDuration ?? restDuration ?? state.restDefaultSeconds ?? 90),
      MIN_REST_SEC,
      MAX_REST_SEC,
      90
    );
    setRestActive(false);
    setRestSeconds(restoreSec);
    setActiveRestAnchorId(null);
    setActiveSession((prev) => (prev ? { ...prev, activeRestSetId: null } : null));
    triggerToast('Descanso pulado');
  };

  const toggleSetDone = (exId, setId) => {
    triggerHaptic(22);
    updateActiveRoutineExercises((exercises) =>
      exercises.map((ex) => {
        if (ex.id !== exId) return ex;
        const updatedSets = ex.sets.map((s) => {
          if (s.id !== setId) return s;
          const nextDone = !s.done;
          if (nextDone) {
            startRestCountdown(setId);
          }
          return { ...s, done: nextDone };
        });
        const allExerciseDone = updatedSets.length > 0 && updatedSets.every((s) => s.done);
        if (allExerciseDone) {
        }
        return {
          ...ex,
          sets: updatedSets
        };
      })
    );
  };

  const clampRirValue = (raw) => {
    const str = String(raw ?? '').trim();
    if (str === '') return 0;
    const num = Math.floor(Number(str));
    if (!Number.isFinite(num)) return 0;
    if (num < 0) return 0;
    if (num > 6) return 6;
    return num;
  };

  const handleRirDraftChange = (setId, rawInput) => {
    const cleaned = rawInput.replace(/[^0-9]/g, '').slice(0, 1);
    setRirDrafts((prev) => ({ ...prev, [setId]: cleaned }));
  };

  const commitRoutineRirDraft = (exId, setId, fallbackVal) => {
    const hasDraft = Object.prototype.hasOwnProperty.call(rirDrafts, setId);
    const raw = hasDraft ? rirDrafts[setId] : String(fallbackVal ?? 0);
    const finalVal = clampRirValue(raw);
    updateSetField(exId, setId, 'rir', finalVal);
    setRirDrafts((prev) => {
      const next = { ...prev };
      delete next[setId];
      return next;
    });
  };

  const commitSessionRirDraft = (exId, setId, fallbackVal) => {
    const hasDraft = Object.prototype.hasOwnProperty.call(rirDrafts, setId);
    const raw = hasDraft ? rirDrafts[setId] : String(fallbackVal ?? 0);
    const finalVal = clampRirValue(raw);
    updateSessionSetField(exId, setId, 'rir', finalVal);
    setRirDrafts((prev) => {
      const next = { ...prev };
      delete next[setId];
      return next;
    });
  };

  const updateSetField = (exId, setId, field, value) => {
    updateActiveRoutineExercises((exercises) =>
      exercises.map((ex) => {
        if (ex.id !== exId) return ex;
        return {
          ...ex,
          sets: ex.sets.map((s) =>
            s.id === setId ? { ...s, [field]: Number(value) || 0 } : s
          )
        };
      })
    );
  };

  const addSetToExercise = (exId, type = 'SV') => {
    updateActiveRoutineExercises((exercises) =>
      exercises.map((ex) => {
        if (ex.id !== exId) return ex;
        const lastSet = ex.sets[ex.sets.length - 1];
        return {
          ...ex,
          sets: [
            ...ex.sets,
            {
              id: 's-' + Date.now() + '-' + randSuffix(6),
              type,
              weight: lastSet ? lastSet.weight : 20,
              reps: lastSet ? lastSet.reps : 10,
              rir: type === 'AQ' ? 3 : 0,
              done: false
            }
          ]
        };
      })
    );
  };

  const addSavedExerciseToActiveRoutine = (savedEx) => {
    const w = Number(savedEx.defaultWeight) || 20;
    const r = Number(savedEx.defaultReps) || 10;
    const aq = savedEx.defaultWarmupSets !== undefined ? Number(savedEx.defaultWarmupSets) : 1;
    const sv = savedEx.defaultWorkingSets !== undefined ? Number(savedEx.defaultWorkingSets) : 1;
    const rir = savedEx.defaultRir !== undefined ? Number(savedEx.defaultRir) : 0;
    const customSets = buildDefaultSetsFromConfig(w, r, aq, sv, rir);
    updateActiveRoutineExercises((exercises) => [
      ...exercises,
      createExerciseItem(savedEx.name, savedEx.muscle, w, r, customSets)
    ]);
  };

  const addCustomExerciseToActiveRoutine = () => {
    if (!customExName.trim()) return;
    const nameTrim = customExName.trim();
    const muscleTrim = customExMuscle.trim() || 'Geral';
    const w = Number(customExWeight) || 20;
    const r = Number(customExReps) || 10;

    setState((prev) => {
      const alreadyExists = prev.userExercises.some(
        (u) => u.name.toLowerCase() === nameTrim.toLowerCase()
      );
      const nextUserExercises = alreadyExists
        ? prev.userExercises
        : [
            ...prev.userExercises,
            {
              id: 'uex-' + Date.now() + '-' + randSuffix(6),
              name: nameTrim,
              muscle: muscleTrim,
              defaultWeight: w,
              defaultReps: r
            }
          ];

      return {
        ...prev,
        userExercises: nextUserExercises,
        routines: prev.routines.map((rt) =>
          rt.id === activeRoutine?.id
            ? {
                ...rt,
                exercises: [...rt.exercises, createExerciseItem(nameTrim, muscleTrim, w, r)]
              }
            : rt
        )
      };
    });

    setCustomExName('');
    setCustomExMuscle('');
    setCustomExMuscleCustomMode(false);
    setShowExercisePicker(false);
  };

  const removeExerciseFromRoutine = (exId) => {
    updateActiveRoutineExercises((exercises) => exercises.filter((e) => e.id !== exId));
  };

  const createCompleteWorkoutRoutine = () => {
    if (!newRoutineName.trim()) return;
    const chosenExercises = state.userExercises
      .filter((item) => selectedUserExerciseIds.includes(item.id))
      .map((item) =>
        createExerciseItem(
          item.name,
          item.muscle,
          item.defaultWeight || 20,
          item.defaultReps || 10
        )
      );

    const routine = {
      id: 'routine-' + Date.now(),
      name: newRoutineName.trim(),
      focus: newRoutineFocus.trim() || 'Treino Completo',
      category: normalizeWorkoutRoutineCategory(newRoutineCategory),
      weekDays: [],
      exercises: chosenExercises
    };

    setState((prev) => ({
      ...prev,
      routines: [...prev.routines, routine],
      selectedRoutineId: routine.id
    }));
    setNewRoutineName('');
    setNewRoutineFocus('');
    setNewRoutineCategory('gym');
    setSelectedUserExerciseIds([]);
    setNewRoutineVisibleBankIds([]);
    setShowNewRoutineModal(false);
  };

  const deleteRoutine = (routineId) => {
    setState((prev) => {
      const remaining = prev.routines.filter((r) => r.id !== routineId);
      const nextSelected =
        prev.selectedRoutineId === routineId ? remaining[0]?.id || null : prev.selectedRoutineId;
      return { ...prev, routines: remaining, selectedRoutineId: nextSelected };
    });
    triggerToast('Treino removido');
  };

  const openEditRoutineTemplate = (routine) => {
    if (!routine) return;
    setEditingRoutineTemplateId(routine.id);
    setEditTemplateName(routine.name || '');
    setEditTemplateFocus(routine.focus || '');
    setEditTemplateExercises(
      (Array.isArray(routine.exercises) ? routine.exercises : []).map((ex) => ({
        ...ex,
        sets: (Array.isArray(ex.sets) ? ex.sets : []).map((s) => ({ ...s }))
      }))
    );
    setEditTplNewExName('');
    setEditTplNewExMuscle('');
    setEditTplNewExMuscleCustomMode(false);
    setEditTplCustomMuscleIds({});
    setEditTplNewExWeight('20');
    setEditTplNewExReps('10');
  };

  const closeEditRoutineTemplate = () => {
    setEditingRoutineTemplateId(null);
    setEditTemplateName('');
    setEditTemplateFocus('');
    setEditTemplateExercises([]);
  };

  const moveEditTemplateExercise = (index, direction) => {
    setEditTemplateExercises((prev) => {
      const targetIdx = index + direction;
      if (targetIdx < 0 || targetIdx >= prev.length) return prev;
      const copy = [...prev];
      const [moved] = copy.splice(index, 1);
      copy.splice(targetIdx, 0, moved);
      return copy;
    });
  };

  const removeEditTemplateExercise = (exId) => {
    setEditTemplateExercises((prev) => prev.filter((ex) => ex.id !== exId));
  };

  const updateEditTemplateExerciseField = (exId, field, val) => {
    setEditTemplateExercises((prev) =>
      prev.map((ex) => (ex.id === exId ? { ...ex, [field]: val } : ex))
    );
  };

  const updateEditTemplateSetField = (exId, setId, field, val) => {
    setEditTemplateExercises((prev) =>
      prev.map((ex) => {
        if (ex.id !== exId) return ex;
        return {
          ...ex,
          sets: ex.sets.map((s) =>
            s.id === setId ? { ...s, [field]: field === 'type' ? val : Number(val) || 0 } : s
          )
        };
      })
    );
  };

  const addEditTemplateSet = (exId, type = 'SV') => {
    setEditTemplateExercises((prev) =>
      prev.map((ex) => {
        if (ex.id !== exId) return ex;
        const last = ex.sets[ex.sets.length - 1];
        return {
          ...ex,
          sets: [
            ...ex.sets,
            {
              id: 's-' + Date.now() + '-' + randSuffix(6),
              type,
              weight: last ? last.weight : 20,
              reps: last ? last.reps : 10,
              rir: type === 'AQ' ? 3 : 0,
              done: false
            }
          ]
        };
      })
    );
  };

  const removeEditTemplateSet = (exId, setId) => {
    setEditTemplateExercises((prev) =>
      prev.map((ex) => {
        if (ex.id !== exId || ex.sets.length <= 1) return ex;
        return { ...ex, sets: ex.sets.filter((s) => s.id !== setId) };
      })
    );
  };

  const addSavedExerciseToEditTemplate = (savedEx) => {
    if (!savedEx) return;
    setEditTemplateExercises((prev) => [
      ...prev,
      createExerciseItem(
        savedEx.name,
        savedEx.muscle,
        savedEx.defaultWeight || 20,
        savedEx.defaultReps || 10
      )
    ]);
  };

  const addCustomExerciseToEditTemplate = () => {
    const cleanName = (editTplNewExName || '').trim();
    if (!cleanName) {
      triggerToast('Informe o nome do exercício');
      return;
    }
    const cleanMuscle = (editTplNewExMuscle || '').trim() || 'Geral';
    const w = Number(editTplNewExWeight) || 20;
    const r = Number(editTplNewExReps) || 10;

    setState((prev) => {
      const list = Array.isArray(prev.userExercises) ? prev.userExercises : [];
      const exists = list.some(
        (u) => u && String(u.name || '').toLowerCase() === cleanName.toLowerCase()
      );
      if (exists) return prev;
      return {
        ...prev,
        userExercises: [
          ...list,
          {
            id: 'uex-' + Date.now() + '-' + randSuffix(6),
            name: cleanName,
            muscle: cleanMuscle,
            defaultWeight: w,
            defaultReps: r
          }
        ]
      };
    });

    setEditTemplateExercises((prev) => [
      ...prev,
      createExerciseItem(cleanName, cleanMuscle, w, r)
    ]);
    setEditTplNewExName('');
    setEditTplNewExMuscle('');
    setEditTplNewExMuscleCustomMode(false);
    setEditTplNewExMuscle('');
  };

  const saveEditedRoutineTemplate = () => {
    if (!editingRoutineTemplateId) return;
    const cleanName = (editTemplateName || '').trim();
    if (!cleanName) {
      triggerToast('Informe o nome da ficha');
      return;
    }
    const cleanFocus = (editTemplateFocus || '').trim() || 'Treino Completo';
    const sanitizedExercises = (Array.isArray(editTemplateExercises) ? editTemplateExercises : []).map((ex) => ({
      id: ex.id || ('ex-' + Date.now() + '-' + randSuffix(6)),
      name: (ex.name || '').trim() || 'Exercício',
      muscle: (ex.muscle || '').trim() || 'Geral',
      sets: (Array.isArray(ex.sets) ? ex.sets : []).map((s) => ({
        id: s.id || ('s-' + Date.now() + '-' + randSuffix(6)),
        type: s.type === 'AQ' ? 'AQ' : 'SV',
        weight: Number(s.weight) || 0,
        reps: Number(s.reps) || 0,
        rir: clampRirValue(s.rir),
        done: Boolean(s.done)
      }))
    }));

    setState((prev) => ({
      ...prev,
      routines: (Array.isArray(prev.routines) ? prev.routines : []).map((r) =>
        r && r.id === editingRoutineTemplateId
          ? {
              ...r,
              name: cleanName,
              focus: cleanFocus,
              exercises: sanitizedExercises
            }
          : r
      )
    }));

    closeEditRoutineTemplate();
  };

  const normalizeSearchText = (val) => {
    try {
      return String(val ?? '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .trim();
    } catch (e) {
      return String(val ?? '').toLowerCase().trim();
    }
  };

  const globalSearchItems = React.useMemo(() => {
    const items = [];
    const seenIds = new Set();
    const pushUnique = (entry) => {
      if (!entry || !entry.id || seenIds.has(entry.id)) return;
      seenIds.add(entry.id);
      items.push(entry);
    };

    // 1. Fichas de treino completas (inclui exercícios internos na busca sem poluir com itens avulsos)
    const routinesList = Array.isArray(state.routines) ? state.routines : [];
    routinesList.forEach((rt, idx) => {
      if (!rt) return;
      const rtName = String(rt.name || 'Ficha de treino').trim();
      const rtFocus = String(rt.focus || '').trim();
      const rtExs = Array.isArray(rt.exercises) ? rt.exercises : [];
      const exNames = rtExs.map((ex) => String(ex?.name || '').trim()).filter(Boolean);
      const exMuscles = rtExs.map((ex) => String(ex?.muscle || '').trim()).filter(Boolean);
      const previewExs = exNames.slice(0, 3).join(', ');
      const extraCount = exNames.length > 3 ? ` +${exNames.length - 3}` : '';
      const metaParts = [
        rtFocus || 'Ficha completa',
        `${rtExs.length} exercício(s)`,
        previewExs ? `${previewExs}${extraCount}` : ''
      ].filter(Boolean);
      pushUnique({
        id: 'gs-routine-' + (rt.id || idx),
        category: 'exercises',
        categoryLabel: 'Treino',
        title: rtName,
        subtitle: metaParts.join(' • '),
        searchBlob: normalizeSearchText(
          `${rtName} ${rtFocus} ${exNames.join(' ')} ${exMuscles.join(' ')} ficha treino exercicio`
        ),
        targetTab: 'workout',
        targetWorkoutSubTab: 'workout',
        routineId: rt.id || null,
        routineObj: rt
      });
    });

    // 2. Notas
    const notesList = Array.isArray(state.notes) ? state.notes : [];
    notesList.forEach((n, idx) => {
      if (!n) return;
      const title = String(n.title || 'Nota sem título').trim();
      const content = String(n.content || '').trim();
      const area = String(n.area || '').trim();
      pushUnique({
        id: 'gs-note-' + (n.id || idx),
        category: 'notes',
        categoryLabel: 'Nota',
        title,
        subtitle: content ? `${area ? `[${area}] ` : ''}${content}` : (area ? `Área: ${area}` : 'Nota salva'),
        searchBlob: normalizeSearchText(`${title} ${content} ${area} nota`),
        targetTab: 'today',
        targetTodaySubTab: 'tasks',
        targetTasksSectionMode: 'notes',
        scrollTarget: n.id ? 'item-note-' + n.id : 'TOP',
        editNoteObj: n
      });
    });

    // 3. Despesas / Lançamentos financeiros
    const finEntries = Array.isArray(state.finances?.entries) ? state.finances.entries : [];
    finEntries.forEach((fe, idx) => {
      if (!fe) return;
      const title = String(fe.title || (fe.kind === 'income' ? 'Entrada' : 'Despesa')).trim();
      const amt = Number(fe.amount) || 0;
      const amtFmt = `R$ ${amt.toFixed(2).replace('.', ',')}`;
      const kindLabel = fe.kind === 'income' ? 'Entrada' : 'Despesa';
      const linkedFinAlarm = fe.id && Array.isArray(state.alarms)
        ? state.alarms.find((al) => al && al.linkedFinanceId === fe.id)
        : null;
      const finTime = linkedFinAlarm && linkedFinAlarm.time ? String(linkedFinAlarm.time).trim() : '';
      const extraMeta = [fe.expenseType, fe.dueDate, fe.dateKey, finTime].filter(Boolean).join(' • ');
      pushUnique({
        id: 'gs-fin-' + (fe.id || idx),
        category: 'expenses',
        categoryLabel: kindLabel,
        title: `${title} • ${amtFmt}`,
        subtitle: extraMeta ? `${kindLabel} • ${extraMeta}` : `${kindLabel} financeira`,
        searchBlob: normalizeSearchText(`${title} ${amt} ${amtFmt} ${kindLabel} ${fe.expenseType || ''} ${fe.dueDate || ''} ${fe.dateKey || ''} despesa financa`),
        targetTab: 'today',
        targetTodaySubTab: 'finance',
        financeMonthKey: fe.monthKey || (fe.date ? String(fe.date).slice(0, 7) : ''),
        scrollTarget: fe.id ? 'item-fin-' + fe.id : 'TOP'
      });
    });

    const alarmsList = Array.isArray(state.alarms) ? state.alarms : [];

    // 4. Tarefas
    const priorityMap = {
      high: 'Alta',
      alta: 'Alta',
      medium: 'Média',
      media: 'Média',
      média: 'Média',
      low: 'Baixa',
      baixa: 'Baixa'
    };
    const todosList = Array.isArray(state.todos) ? state.todos : [];
    todosList.forEach((td, idx) => {
      if (!td) return;
      const title = String(td.title || 'Tarefa').trim();
      const statusTxt = td.done ? 'Concluída' : 'Pendente';
      const rawPrio = String(td.priority || '').trim();
      const prioLabel = priorityMap[rawPrio.toLowerCase()] || rawPrio;
      const linkedAlarm = td.id ? alarmsList.find((al) => al && al.linkedTodoId === td.id) : null;
      const reminderTime = linkedAlarm && linkedAlarm.time ? String(linkedAlarm.time).trim() : String(td.reminderTime || '').trim();
      const meta = [statusTxt, td.area, prioLabel, td.dueDate, reminderTime].filter(Boolean).join(' • ');
      pushUnique({
        id: 'gs-todo-' + (td.id || idx),
        category: 'tasks',
        categoryLabel: 'Tarefa',
        title,
        subtitle: meta || 'Tarefa',
        searchBlob: normalizeSearchText(`${title} ${statusTxt} ${td.area || ''} ${prioLabel} ${rawPrio} ${td.dueDate || ''} ${reminderTime} tarefa lembrete`),
        targetTab: 'today',
        targetTodaySubTab: 'tasks',
        targetTasksSectionMode: 'tasks',
        scrollTarget: td.id ? 'item-todo-' + td.id : 'TOP',
        editTodoObj: td
      });
    });

    // 5. Alimentos / Refeições
    const calLogs = Array.isArray(state.calorieLogs) ? state.calorieLogs : [];
    calLogs.forEach((cl, idx) => {
      if (!cl) return;
      const name = String(cl.name || 'Alimento').trim();
      const kcal = Number(cl.kcal) || 0;
      const timeStr = cl.time ? ` às ${cl.time}` : '';
      pushUnique({
        id: 'gs-food-' + (cl.id || idx),
        category: 'foods',
        categoryLabel: 'Alimento',
        title: `${name} • ${kcal} kcal`,
        subtitle: `Registro alimentar${timeStr}`,
        searchBlob: normalizeSearchText(`${name} ${kcal} kcal ${cl.time || ''} alimento refeicao nutricao`),
        targetTab: 'nutrition',
        targetNutritionSubTab: 'calories'
      });
    });

    // 6. Gravações
    const recList = Array.isArray(state.recordings) ? state.recordings : [];
    recList.forEach((rec, idx) => {
      if (!rec) return;
      const title = String(rec.title || 'Gravação de voz').trim();
      const dur = Number(rec.durationSec) || 0;
      const meta = [rec.area, dur > 0 ? `${dur}s` : ''].filter(Boolean).join(' • ');
      pushUnique({
        id: 'gs-rec-' + (rec.id || idx),
        category: 'recordings',
        categoryLabel: 'Gravação',
        title,
        subtitle: meta ? `Gravação de áudio • ${meta}` : 'Gravação de áudio',
        searchBlob: normalizeSearchText(`${title} ${rec.area || ''} ${dur}s gravacao audio voz`),
        targetTab: 'today',
        targetTodaySubTab: 'tasks',
        targetTasksSectionMode: 'audio',
        scrollTarget: rec.id ? 'item-rec-' + rec.id : 'TOP'
      });
    });

    // 7. Alarmes (apenas alarmes próprios, ignorando lembretes vinculados a tarefas/finanças)
    alarmsList.forEach((al, idx) => {
      if (!al || al.linkedTodoId || al.linkedFinanceId) return;
      const label = String(al.label || 'Alarme').trim();
      const timeTxt = String(al.time || '').trim();
      const statusTxt = al.enabled ? 'Ativo' : 'Desativado';
      const rotativeTxt = al.rotative ? 'Semana A/B' : 'Semanal';
      const title = timeTxt ? `${label} • ${timeTxt}` : label;
      const subtitle = `Alarme • ${statusTxt} • ${rotativeTxt}`;
      pushUnique({
        id: 'gs-alarm-' + (al.id || al.notiId || idx),
        category: 'alarms',
        categoryLabel: 'Alarme',
        title,
        subtitle,
        searchBlob: normalizeSearchText(`${label} ${timeTxt} ${statusTxt} ${rotativeTxt} alarme despertar hora`),
        targetTab: 'alarms',
        scrollTarget: al.id ? 'item-alarm-' + al.id : 'TOP'
      });
    });

    // 8. Diário pessoal
    const diaryList = Array.isArray(state.diaryEntries) ? state.diaryEntries : [];
    diaryList.forEach((de, idx) => {
      if (!de) return;
      const title = String(de.title || 'Registro do diário').trim();
      const dateLbl = formatShortDatePt(de.dateKey || '');
      const excerpt = String(de.text || '').trim().slice(0, 55);
      const subtitle = [dateLbl, de.isMilestone ? 'Importante' : '', excerpt].filter(Boolean).join(' • ');
      pushUnique({
        id: 'gs-diary-' + (de.id || idx),
        category: 'diary',
        categoryLabel: 'Diário',
        title,
        subtitle: subtitle || 'Registro no diário pessoal',
        searchBlob: normalizeSearchText(`${title} ${de.text || ''} ${dateLbl} ${de.mood || ''} diario marco importante`),
        targetTab: 'today',
        targetTodaySubTab: 'tasks',
        targetTasksSectionMode: 'notes',
        openDiary: true,
        scrollTarget: de.id ? 'item-diary-' + de.id : 'section-diary',
        scrollFallback: 'section-diary'
      });
    });

    // 9. Sono
    const sleepLogsList = Array.isArray(state.sleepTracker?.logs) ? state.sleepTracker.logs : [];
    const sleepQMap = { excelente: 'Excelente', boa: 'Boa', regular: 'Regular', ruim: 'Baixa' };
    sleepLogsList.forEach((sl, idx) => {
      if (!sl) return;
      const dateLbl = formatShortDatePt(sl.dateKey || '');
      const durLbl = formatSleepMinutes(sl.durationMinutes || 0);
      const qLbl = sleepQMap[sl.quality] || 'Boa';
      const title = `Sono ${dateLbl} • ${durLbl}`;
      const subtitle = `${sl.bedTime || '23:00'} → ${sl.wakeTime || '07:00'} • Qualidade: ${qLbl}`;
      pushUnique({
        id: 'gs-sleep-' + (sl.id || sl.dateKey || idx),
        category: 'sleep',
        categoryLabel: 'Sono',
        title,
        subtitle,
        searchBlob: normalizeSearchText(`${dateLbl} ${durLbl} ${qLbl} ${sl.bedTime || ''} ${sl.wakeTime || ''} sono dormir noite`),
        targetTab: 'today',
        targetTodaySubTab: 'overview',
        openSleepDateKey: sl.dateKey || '',
        scrollTarget: 'section-sleep'
      });
    });

    return items;
  }, [
    state.routines,
    state.notes,
    state.finances,
    state.todos,
    state.calorieLogs,
    state.recordings,
    state.alarms,
    state.diaryEntries,
    state.sleepTracker
  ]);

  const filteredGlobalSearch = React.useMemo(() => {
    const q = normalizeSearchText(globalSearchQuery);
    const base = globalSearchCategory === 'all'
      ? globalSearchItems
      : globalSearchItems.filter((it) => it.category === globalSearchCategory);

    if (!q) {
      return base.slice(0, 24);
    }

    const terms = q.split(/\s+/).filter(Boolean);
    const scored = [];
    for (let i = 0; i < base.length; i++) {
      const it = base[i];
      const titleNorm = normalizeSearchText(it.title);
      const blob = it.searchBlob || titleNorm;
      const matchesAll = terms.every((t) => blob.includes(t));
      if (!matchesAll) continue;
      let score = 1;
      if (titleNorm.startsWith(q)) score = 4;
      else if (titleNorm.includes(q)) score = 3;
      else if (blob.includes(q)) score = 2;
      scored.push({ it, score, idx: i });
    }

    scored.sort((a, b) => (b.score - a.score) || (a.idx - b.idx));
    return scored.slice(0, 40).map((s) => s.it);
  }, [globalSearchItems, globalSearchQuery, globalSearchCategory]);

  const handleOpenGlobalSearchResult = (item) => {
    if (!item) return;
    if (item.targetTab) {
      setActiveTab(item.targetTab);
    }
    if (item.targetWorkoutSubTab) {
      setWorkoutSubTab(item.targetWorkoutSubTab);
    }
    if (item.routineId) {
      setState((prev) => ({ ...prev, selectedRoutineId: item.routineId }));
    }
    if (item.targetNutritionSubTab) {
      setNutritionSubTab(item.targetNutritionSubTab);
    }
    if (item.targetTodaySubTab && typeof setTodaySubTab === 'function') {
      try {
        setTodaySubTab(item.targetTodaySubTab);
      } catch (e) {
        // ignore if subtab setter differs
      }
    }
    if (item.editNoteObj && typeof startEditingNote === 'function') {
      try {
        startEditingNote(item.editNoteObj);
      } catch (e) {
        // ignore
      }
    }
    if (item.targetTasksSectionMode) {
      setTasksSectionMode(item.targetTasksSectionMode);
    }
    if (item.financeMonthKey) {
      setFinanceMonthFilter(item.financeMonthKey);
    }
    if (item.openDiary) {
      setDiarySubTab('today');
      setShowDiaryPanel(true);
    }
    if (item.openSleepDateKey) {
      setShowSleepPanel(true);
      handleOpenSleepDayInCalendar(item.openSleepDateKey);
    }
    if (item.editTodoObj && typeof startEditingTodo === 'function') {
      try {
        startEditingTodo(item.editTodoObj);
      } catch (e) {
        // ignore
      }
    }
    setSelfCareModuleOpen(false);
    setStepsModuleOpen(false);
    setGlobalSearchQuery('');
    setGlobalSearchOpen(false);
    setPendingScrollTarget({
      target: item.scrollTarget || 'TOP',
      fallback: item.scrollFallback || '',
      ts: Date.now()
    });
  };

  const handleStartRoutineFromSearch = (e, routine) => {
    if (e && typeof e.stopPropagation === 'function') {
      e.stopPropagation();
    }
    if (!routine) return;
    setActiveTab('workout');
    setWorkoutSubTab('workout');
    setState((prev) => ({ ...prev, selectedRoutineId: routine.id }));
    setGlobalSearchQuery('');
    setGlobalSearchOpen(false);
    if (typeof startActiveWorkoutSession === 'function') {
      startActiveWorkoutSession(routine);
    }
  };

  const handleEditRoutineFromSearch = (e, routine) => {
    if (e && typeof e.stopPropagation === 'function') {
      e.stopPropagation();
    }
    if (!routine) return;
    setActiveTab('workout');
    setWorkoutSubTab('workout');
    setState((prev) => ({ ...prev, selectedRoutineId: routine.id }));
    setGlobalSearchOpen(false);
    if (typeof openEditRoutineTemplate === 'function') {
      openEditRoutineTemplate(routine);
    }
  };

  const lastBackPressRef = React.useRef(0);
  const backStateRef = React.useRef({
    globalSearchOpen: false,
    foodSearchOpen: false,
    foodCreatorOpen: false,
    editingRoutineTemplateId: null,
    workoutSharePreviewLog: null,
    workoutCelebration: null,
    showNewRoutineModal: false,
    showExercisePicker: false,
    showExerciseManagerModal: false,
    editingNoteId: null,
    editingTodoId: null,
    calendarOpen: false,
    calendarEventFormOpen: false,
    calendarMonthYearPickerOpen: false,
    selfCareModuleOpen: false,
    stepsModuleOpen: false,
    notificationsCenterOpen: false,
    diaryPhotoViewerSrc: '',
    gamesOpen: false,
    activeGame: null
  });

  backStateRef.current = {
    globalSearchOpen,
    foodSearchOpen,
    foodCreatorOpen,
    editingRoutineTemplateId,
    workoutSharePreviewLog,
    workoutCelebration,
    showNewRoutineModal,
    showExercisePicker,
    showExerciseManagerModal,
    editingNoteId,
    editingTodoId,
    calendarOpen,
    calendarEventFormOpen,
    calendarMonthYearPickerOpen,
    selfCareModuleOpen,
    stepsModuleOpen,
    notificationsCenterOpen,
    diaryPhotoViewerSrc,
    gamesOpen,
    activeGame
  };

  React.useEffect(() => {
    const processBackNavigation = (e) => {
      if (e && typeof e.preventDefault === 'function') {
        e.preventDefault();
      }

      const cur = backStateRef.current;

      if (cur.foodCreatorOpen) {
        setFoodCreatorOpen(false);
        return 'closed_modal';
      }
      if (cur.foodSearchOpen) {
        setFoodSearchOpen(false);
        return 'closed_modal';
      }
      if (cur.gamesOpen) {
        if (cur.activeGame) {
          setActiveGame(null);
        } else {
          setGamesOpen(false);
        }
        return 'closed_modal';
      }
      if (cur.stepsModuleOpen) {
        setStepsModuleOpen(false);
        return 'closed_modal';
      }
      if (cur.selfCareModuleOpen) {
        setSelfCareModuleOpen(false);
        setShowSelfCareProductForm(false);
        setEditingSelfCareProductId(null);
        return 'closed_modal';
      }
      if (cur.calendarOpen) {
        if (cur.calendarMonthYearPickerOpen) {
          setCalendarMonthYearPickerOpen(false);
        } else if (cur.calendarEventFormOpen) {
          setCalendarEventFormOpen(false);
        } else {
          setCalendarOpen(false);
          setActiveTab('today');
        }
        return 'closed_modal';
      }
      if (cur.diaryPhotoViewerSrc) {
        setDiaryPhotoViewerSrc('');
        return 'closed_modal';
      }
      if (cur.notificationsCenterOpen) {
        setNotificationsCenterOpen(false);
        return 'closed_modal';
      }
      if (cur.globalSearchOpen) {
        setGlobalSearchOpen(false);
        return 'closed_modal';
      }
      if (cur.editingRoutineTemplateId) {
        closeEditRoutineTemplate();
        return 'closed_modal';
      }
      if (cur.workoutSharePreviewLog) {
        setWorkoutSharePreviewLog(null);
        return 'closed_modal';
      }
      if (cur.workoutCelebration) {
        setWorkoutCelebration(null);
        return 'closed_modal';
      }
      if (cur.showNewRoutineModal) {
        setShowNewRoutineModal(false);
        return 'closed_modal';
      }
      if (cur.showExerciseManagerModal) {
        setShowExerciseManagerModal(false);
        return 'closed_modal';
      }
      if (cur.showExercisePicker) {
        setShowExercisePicker(false);
        return 'closed_modal';
      }
      if (cur.editingNoteId) {
        setEditingNoteId(null);
        return 'closed_modal';
      }
      if (cur.editingTodoId) {
        setEditingTodoId(null);
        return 'closed_modal';
      }
      if (activeSession && !activeSession.minimized) {
        setActiveSession((prev) => (prev ? { ...prev, minimized: true } : null));
        return 'closed_modal';
      }

      return 'at_root';
    };

    try {
      window.__apexpulseHandleBack = processBackNavigation;
    } catch (err) {
      // ignore
    }

    document.addEventListener('backbutton', processBackNavigation, true);
    return () => {
      document.removeEventListener('backbutton', processBackNavigation, true);
      try {
        if (window.__apexpulseHandleBack === processBackNavigation) {
          delete window.__apexpulseHandleBack;
        }
      } catch (err) {
        // ignore
      }
    };
  }, []);

  const fxAudioCtxRef = useRef(null);

  const getOrUnlockFxAudioCtx = () => {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      if (!fxAudioCtxRef.current || fxAudioCtxRef.current.state === 'closed') {
        fxAudioCtxRef.current = new AudioCtx();
      }
      if (fxAudioCtxRef.current.state === 'suspended') {
        fxAudioCtxRef.current.resume().catch(() => {});
      }
      return fxAudioCtxRef.current;
    } catch {
      return null;
    }
  };

  const playWorkoutSoundFx = (type) => {
    try {
      const ctx = getOrUnlockFxAudioCtx();
      if (!ctx) return;

      const renderNotes = () => {
        const now = ctx.currentTime + 0.01;
        const scheduleTone = (freq, startOffset, duration, gainPeak = 0.18, wave = 'triangle') => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = wave;
          osc.frequency.setValueAtTime(freq, now + startOffset);
          gain.gain.setValueAtTime(0.0001, now + startOffset);
          gain.gain.exponentialRampToValueAtTime(gainPeak, now + startOffset + 0.018);
          gain.gain.exponentialRampToValueAtTime(0.0001, now + startOffset + duration);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now + startOffset);
          osc.stop(now + startOffset + duration + 0.03);
        };

        if (type === 'start') {
          // Arranque firme de início de treino (dupla ascendente com harmônico)
          scheduleTone(523.25, 0.0, 0.16, 0.18, 'triangle');
          scheduleTone(783.99, 0.12, 0.26, 0.21, 'triangle');
          scheduleTone(1046.5, 0.12, 0.24, 0.09, 'sine');
        } else if (type === 'set_done') {
          // Confirmação curta e limpa ao marcar série como concluída
          scheduleTone(659.25, 0.0, 0.075, 0.14, 'triangle');
          scheduleTone(987.77, 0.055, 0.11, 0.16, 'sine');
        } else if (type === 'rest_tick') {
          // Pulso curto de contagem regressiva (3, 2, 1) no fim do descanso
          scheduleTone(740.0, 0.0, 0.09, 0.16, 'sine');
        } else if (type === 'rest_tick_last') {
          // Pulso levemente mais firme no "1" antes de ir para a próxima série
          scheduleTone(880.0, 0.0, 0.11, 0.19, 'triangle');
        } else if (type === 'cancel') {
          // Tom curto descendente ao encerrar/descartar sessão
          scheduleTone(587.33, 0.0, 0.13, 0.14, 'triangle');
          scheduleTone(440.0, 0.11, 0.18, 0.14, 'triangle');
        } else if (type === 'rest_end') {
          // Som distinto estilo Strong para iniciar a próxima série/exercício
          scheduleTone(1046.5, 0.0, 0.14, 0.2, 'triangle');
          scheduleTone(1318.51, 0.13, 0.26, 0.23, 'triangle');
          scheduleTone(1567.98, 0.13, 0.24, 0.09, 'sine');
        } else if (type === 'timer_end') {
          // Toque digital rítmico de 3 pulsos duplos para o Temporizador
          [0.0, 0.36, 0.72].forEach((offset) => {
            scheduleTone(987.77, offset, 0.1, 0.2, 'sine');
            scheduleTone(1318.51, offset + 0.12, 0.14, 0.22, 'triangle');
          });
        } else if (type === 'complete') {
          // Fanfarra de conquista ao encerrar/concluir o treino
          scheduleTone(523.25, 0.0, 0.16, 0.18, 'triangle');
          scheduleTone(659.25, 0.12, 0.16, 0.18, 'triangle');
          scheduleTone(783.99, 0.24, 0.18, 0.2, 'triangle');
          scheduleTone(1046.5, 0.38, 0.44, 0.24, 'triangle');
          scheduleTone(1318.51, 0.38, 0.44, 0.1, 'sine');
        }
      };

      if (ctx.state === 'suspended') {
        ctx.resume().then(renderNotes).catch(() => {});
      } else {
        renderNotes();
      }
    } catch {}
  };

  const formatDurationCompact = (totalSec) => {
    const sec = Math.max(0, Math.floor(Number(totalSec) || 0));
    const hrs = Math.floor(sec / 3600);
    const mins = Math.floor((sec % 3600) / 60);
    const remSec = sec % 60;
    if (hrs > 0) {
      return `${hrs}:${String(mins).padStart(2, '0')}:${String(remSec).padStart(2, '0')}`;
    }
    return `${mins}:${String(remSec).padStart(2, '0')}`;
  };

  const formatDurationSummary = (totalSec) => {
    const sec = Math.max(0, Math.floor(Number(totalSec) || 0));
    const hrs = Math.floor(sec / 3600);
    const mins = Math.floor((sec % 3600) / 60);
    const remSec = sec % 60;
    if (hrs > 0) return `${hrs}h ${mins}min`;
    if (mins > 0) return `${mins}min ${remSec}s`;
    return `${remSec}s`;
  };

  const startActiveWorkoutSession = (routine) => {
    if (!routine) return;
    if (activeSession && activeSession.routineId === routine.id) {
      setActiveSession((prev) => (prev ? { ...prev, minimized: false } : null));
      return;
    }
    const clonedExercises = routine.exercises.map((ex) => {
      const historyEntry = state.exerciseHistory?.[ex.name.toLowerCase()];
      const prevSets = Array.isArray(historyEntry?.sets) ? historyEntry.sets : [];
      return {
        ...ex,
        sets: ex.sets.map((s, idx) => {
          const prevSet = prevSets[idx] || prevSets[prevSets.length - 1] || null;
          return {
            ...s,
            done: false,
            previousLabel: prevSet
              ? `${prevSet.weight} kg × ${prevSet.reps}${Number(prevSet.rir) === 0 ? ' [F]' : ''}`
              : '—'
          };
        })
      };
    });

    setActiveSession({
      routineId: routine.id,
      routineName: routine.name,
      routineFocus: routine.focus || 'Treino Completo',
      routineCategory: normalizeWorkoutRoutineCategory(routine.category),
      startedAt: Date.now(),
      elapsedSeconds: 0,
      minimized: false,
      activeRestSetId: null,
      exercises: clonedExercises
    });
    playWorkoutSoundFx('start');
  };

  const updateSessionSetField = (exId, setId, field, value) => {
    setActiveSession((prev) => {
      if (!prev) return null;
      return {
        ...prev,
        exercises: prev.exercises.map((ex) =>
          ex.id === exId
            ? {
                ...ex,
                sets: ex.sets.map((s) =>
                  s.id === setId ? { ...s, [field]: value === '' ? '' : Number(value) || 0 } : s
                )
              }
            : ex
        )
      };
    });
  };

  const toggleSessionSetDone = (exId, setId) => {
    setActiveSession((prev) => {
      if (!prev) return null;
      let triggeredRestSetId = prev.activeRestSetId;
      let completedExerciseName = null;

      const nextExercises = prev.exercises.map((ex) => {
        if (ex.id !== exId) return ex;
        const updatedSets = ex.sets.map((s) => {
          if (s.id !== setId) return s;
          const nextDone = !s.done;
          if (nextDone) {
            playWorkoutSoundFx('set_done');
            triggeredRestSetId = setId;
            startRestCountdown(setId);
          }
          return { ...s, done: nextDone };
        });
        if (updatedSets.length > 0 && updatedSets.every((s) => s.done)) {
          completedExerciseName = ex.name;
        }
        return {
          ...ex,
          sets: updatedSets
        };
      });

      if (completedExerciseName) {
      }

      return {
        ...prev,
        activeRestSetId: triggeredRestSetId,
        exercises: nextExercises
      };
    });
  };

  const addSetToSessionExercise = (exId, type = 'SV') => {
    setActiveSession((prev) => {
      if (!prev) return null;
      return {
        ...prev,
        exercises: prev.exercises.map((ex) => {
          if (ex.id !== exId) return ex;
          const lastSet = ex.sets[ex.sets.length - 1];
          return {
            ...ex,
            sets: [
              ...ex.sets,
              {
                id: 'ss-' + Date.now() + '-' + randSuffix(6),
                type,
                weight: lastSet ? Number(lastSet.weight) || 0 : 20,
                reps: lastSet ? Number(lastSet.reps) || 0 : 10,
                rir: type === 'AQ' ? 3 : 0,
                done: false,
                previousLabel: lastSet?.previousLabel || '—'
              }
            ]
          };
        })
      };
    });
  };

  const cycleSessionSetType = (exId, setId) => {
    setActiveSession((prev) => {
      if (!prev) return null;
      return {
        ...prev,
        exercises: prev.exercises.map((ex) => {
          if (ex.id !== exId) return ex;
          return {
            ...ex,
            sets: ex.sets.map((s) => {
              if (s.id !== setId) return s;
              const isCurAQ = s.type === 'AQ';
              const isCurF = !isCurAQ && (s.type === 'F' || Number(s.rir) === 0);
              if (isCurAQ) {
                // AQ -> SV
                const nextRir = Number(s.rir) === 0 ? 2 : (Number(s.rir) || 2);
                return { ...s, type: 'SV', rir: nextRir };
              }
              if (!isCurF) {
                // SV -> F
                return { ...s, type: 'F', rir: 0 };
              }
              // F -> AQ
              const nextRir = Number(s.rir) === 0 ? 3 : (Number(s.rir) || 3);
              return { ...s, type: 'AQ', rir: nextRir };
            })
          };
        })
      };
    });
  };

  const removeSetFromSessionExercise = (exId, setId) => {
    setActiveSession((prev) => {
      if (!prev) return null;
      const nextRestAnchor = prev.activeRestSetId === setId ? null : prev.activeRestSetId;
      return {
        ...prev,
        activeRestSetId: nextRestAnchor,
        exercises: prev.exercises.map((ex) =>
          ex.id === exId
            ? { ...ex, sets: ex.sets.filter((s) => s.id !== setId) }
            : ex
        )
      };
    });
    setSwipedSessionSetId((prev) => (prev === setId ? null : prev));
    setRirDrafts((prev) => {
      if (!Object.prototype.hasOwnProperty.call(prev, setId)) return prev;
      const next = { ...prev };
      delete next[setId];
      return next;
    });
  };

  const cancelActiveWorkoutSession = () => {
    playWorkoutSoundFx('cancel');
    setShowSessionSetLegend(false);
    setActiveSession(null);
    triggerToast('Treino descartado');
  };

  const completeActiveWorkoutSession = () => {
    if (!activeSession) return;
    const elapsedSeconds = Math.max(1, Math.floor((Date.now() - activeSession.startedAt) / 1000));
    let totalVolumeKg = 0;
    let prsCount = 0;
    const exerciseSummaries = [];
    const skippedExercises = [];
    const prDetails = [];
    const nextHistory = { ...(state.exerciseHistory || {}) };

    activeSession.exercises.forEach((ex) => {
      const doneSets = ex.sets.filter((s) => s.done);
      const wasDone = doneSets.length > 0;
      const consideredSets = wasDone ? doneSets : ex.sets;
      const validSets = consideredSets.filter((s) => s.type !== 'AQ');
      const setsForSummary = validSets.length > 0 ? validSets : consideredSets;

      let bestSet = null;
      let bestScore = -1;

      if (wasDone) {
        doneSets.forEach((s) => {
          const w = Math.max(0, Number(s.weight) || 0);
          const r = Math.max(0, Number(s.reps) || 0);
          totalVolumeKg += w * r;
          const score = w * (1 + r / 30);
          if (score >= bestScore && (w > 0 || r > 0)) {
            bestScore = score;
            bestSet = { weight: w, reps: r, rir: clampRirValue(s.rir) };
          }
        });
      } else {
        skippedExercises.push(ex.name);
      }

      const key = ex.name.toLowerCase();
      const prevBestScore = Number(nextHistory[key]?.bestScore || 0);
      const isPR = wasDone && bestScore > 0 && prevBestScore > 0 && bestScore > prevBestScore;
      if (isPR && bestSet) {
        prsCount += 1;
        prDetails.push({
          exerciseName: ex.name,
          bestSetLabel: `${bestSet.weight} kg × ${bestSet.reps}${bestSet.rir === 0 ? ' [F]' : ` (RIR ${bestSet.rir})`}`
        });
      }

      if (wasDone) {
        nextHistory[key] = {
          bestScore: Math.max(prevBestScore, bestScore),
          sets: doneSets.map((s) => ({
            type: s.type,
            weight: Number(s.weight) || 0,
            reps: Number(s.reps) || 0,
            rir: clampRirValue(s.rir)
          }))
        };
      }

      exerciseSummaries.push({
        id: ex.id,
        name: ex.name,
        wasDone,
        setsCount: wasDone ? setsForSummary.length : 0,
        plannedSetsCount: ex.sets.length,
        bestSetLabel: bestSet
          ? `${bestSet.weight} kg × ${bestSet.reps}${bestSet.rir === 0 ? ' [F]' : ` (RIR ${bestSet.rir})`}`
          : wasDone
          ? 'Concluído'
          : 'Não feito',
        isPR
      });
    });

    const nextWorkoutNumber = (Number(state.workoutCount) || 0) + 1;
    const earnedXp = !state.workoutCompletedToday ? 200 : 50;
    const now = new Date();
    const dateLabel = now.toLocaleDateString('pt-BR', {
      weekday: 'long',
      day: '2-digit',
      month: 'long',
      year: 'numeric'
    }) + ' às ' + String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0');

    const logEntry = {
      id: 'wlog-' + now.getTime() + '-' + randSuffix(4),
      // Data gravada de forma explícita: não depende mais do formato do id.
      dateKey: getTodayKey(now),
      createdAt: now.getTime(),
      routineId: activeSession.routineId || null,
      workoutNumber: nextWorkoutNumber,
      routineName: activeSession.routineName,
      routineFocus: activeSession.routineFocus,
      dateLabel,
      elapsedSeconds,
      totalVolumeKg: Math.round(totalVolumeKg),
      prsCount,
      prDetails,
      skippedExercises,
      exerciseSummaries
    };

    setState((prev) => ({
      ...prev,
      workoutCompletedToday: true,
      workoutCount: nextWorkoutNumber,
      exerciseHistory: nextHistory,
      workoutLogs: [logEntry, ...(prev.workoutLogs || []).slice(0, 49)],
      routines: prev.routines.map((rt) =>
        rt.id === activeSession.routineId
          ? {
              ...rt,
              exercises: rt.exercises.map((origEx) => {
                const sessEx = activeSession.exercises.find((x) => x.id === origEx.id);
                if (!sessEx) return origEx;
                return {
                  ...origEx,
                  sets: sessEx.sets.map(({ previousLabel, ...rest }) => ({
                    ...rest,
                    weight: Number(rest.weight) || 0,
                    reps: Number(rest.reps) || 0,
                    rir: clampRirValue(rest.rir)
                  }))
                };
              })
            }
          : rt
      ),
      streak: !prev.workoutCompletedToday ? prev.streak + 1 : prev.streak,
      xp: prev.xp + earnedXp
    }));

    setRestActive(false);
    playWorkoutSoundFx('complete');
    setWorkoutCelebration({
      workoutNumber: nextWorkoutNumber,
      routineName: activeSession.routineName,
      dateLabel,
      elapsedSeconds,
      totalVolumeKg: Math.round(totalVolumeKg),
      prsCount,
      prDetails,
      skippedExercises,
      xpEarned: earnedXp,
      exerciseSummaries
    });
    setActiveSession(null);
  };

  const finishWorkout = () => {
    if (!state.workoutCompletedToday) {
      const nextWorkoutNumber = (Number(state.workoutCount) || 0) + 1;
      setState((prev) => ({
        ...prev,
        workoutCompletedToday: true,
        workoutCount: nextWorkoutNumber,
        streak: prev.streak + 1,
        xp: prev.xp + 200
      }));
      triggerToast('+200 XP • Treino concluído e ofensiva aumentada!');
    } else {
      triggerToast('Treino já registrado hoje!');
    }
  };

  const resetWorkoutChecks = () => {
    if (!activeRoutine) return;
    setState((prev) => ({
      ...prev,
      workoutCompletedToday: false,
      routines: prev.routines.map((r) =>
        r.id === activeRoutine.id
          ? {
              ...r,
              exercises: r.exercises.map((ex) => ({
                ...ex,
                sets: ex.sets.map((s) => ({ ...s, done: false }))
              }))
            }
          : r
      )
    }));
  };

  const toggleAlarm = (id) => {
    const target = (Array.isArray(state.alarms) ? state.alarms : []).find((al) => al.id === id);
    if (target && !target.enabled && /^\d{2}:\d{2}$/.test(target.time || '')) {
      const checkDate = target.scheduleMode === 'calendar' && Array.isArray(target.specificDates) && target.specificDates.length > 0
        ? target.specificDates[0]
        : getTodayKey();
      const conflict = findAlarmSlotConflict({
        dateKey: checkDate,
        timeHHMM: target.time,
        weekType: state.currentRotationWeek,
        alarmsList: state.alarms,
        todosList: state.todos,
        financesEntries: state.finances?.entries || [],
        ignoreAlarmId: id,
        ignoreLinkedTodoId: target.linkedTodoId || null
      });
      if (conflict) {
        setRedConflictCard(conflict);
        return;
      }
    }
    setState((prev) => ({
      ...prev,
      alarms: prev.alarms.map((al) => (al.id === id ? { ...al, enabled: !al.enabled } : al))
    }));
  };

  const toggleAlarmRotativeDirect = (id) => {
    setState((prev) => ({
      ...prev,
      alarms: prev.alarms.map((al) =>
        al.id === id
          ? { ...al, scheduleMode: 'weekly', rotative: !al.rotative }
          : al
      )
    }));
  };

  const toggleDateInList = (list, dateKey) => {
    return list.includes(dateKey) ? list.filter((d) => d !== dateKey) : [...list, dateKey].sort();
  };

  const startEditingAlarm = (al) => {
    setEditingAlarmId(al.id);
    setEditAlarmTime(al.time);
    setEditAlarmLabel(al.label);
    setEditAlarmMode(al.scheduleMode || 'weekly');
    setEditAlarmRotative(Boolean(al.rotative));
    setEditAlarmDates(Array.isArray(al.specificDates) ? al.specificDates : []);
  };

  const saveEditedAlarm = (alarmId) => {
    const cleanTime = editAlarmTime.trim();
    if (!/^\d{2}:\d{2}$/.test(cleanTime)) return;
    const existingAlarm = (Array.isArray(state.alarms) ? state.alarms : []).find((a) => a.id === alarmId);
    if (existingAlarm && existingAlarm.enabled) {
      const checkDate = editAlarmMode === 'calendar' && editAlarmDates.length > 0 ? editAlarmDates[0] : getTodayKey();
      const conflict = findAlarmSlotConflict({
        dateKey: checkDate,
        timeHHMM: cleanTime,
        weekType: state.currentRotationWeek,
        alarmsList: state.alarms,
        todosList: state.todos,
        financesEntries: state.finances?.entries || [],
        ignoreAlarmId: alarmId,
        ignoreLinkedTodoId: existingAlarm.linkedTodoId || null
      });
      if (conflict) {
        setRedConflictCard(conflict);
        return;
      }
    }
    setState((prev) => ({
      ...prev,
      alarms: prev.alarms.map((al) =>
        al.id === alarmId
          ? {
              ...al,
              time: cleanTime,
              label: editAlarmLabel.trim(),
              scheduleMode: editAlarmMode,
              rotative: editAlarmMode === 'calendar' ? false : editAlarmRotative,
              specificDates: editAlarmDates
            }
          : al
      )
    }));
    setEditingAlarmId(null);
    triggerToast('Alarme atualizado');
  };

  const toggleAlarmDay = (alarmId, weekType, dayIndex) => {
    setState((prev) => ({
      ...prev,
      alarms: prev.alarms.map((al) => {
        if (al.id !== alarmId) return al;
        const key = weekType === 'A' ? 'weekADays' : 'weekBDays';
        const exists = al[key].includes(dayIndex);
        const updated = exists
          ? al[key].filter((d) => d !== dayIndex)
          : [...al[key], dayIndex].sort();
        return { ...al, [key]: updated };
      })
    }));
  };

  const createNewAlarm = () => {
    const checkDate = newAlarmMode === 'calendar' && newAlarmDates.length > 0 ? newAlarmDates[0] : getTodayKey();
    const conflict = findAlarmSlotConflict({
      dateKey: checkDate,
      timeHHMM: newAlarmTime,
      weekType: state.currentRotationWeek,
      alarmsList: state.alarms,
      todosList: state.todos,
      financesEntries: state.finances?.entries || []
    });
    if (conflict) {
      setRedConflictCard(conflict);
      return;
    }
    const alarm = {
      id: 'al-' + Date.now(),
      notiId: uniqueNotiId((state.alarms || []).map((a) => a.notiId), 10000, 90000),
      label: newAlarmLabel.trim(),
      time: newAlarmTime,
      enabled: true,
      scheduleMode: newAlarmMode,
      rotative: newAlarmMode === 'calendar' ? false : newAlarmRotative,
      weekADays: newAlarmWeekA,
      weekBDays: newAlarmRotative ? newAlarmWeekB : newAlarmWeekA,
      specificDates: newAlarmMode === 'calendar' ? newAlarmDates : [],
      xpReward: 50
    };
    setState((prev) => ({ ...prev, alarms: [...prev.alarms, alarm] }));
    setNewAlarmLabel('');
    setNewAlarmDates([]);
    setShowAddAlarm(false);
    triggerToast('Alarme criado e agendado');
  };

  const deleteAlarm = (id) => {
    setState((prev) => ({
      ...prev,
      alarms: prev.alarms.filter((a) => a.id !== id)
    }));
  };

  const handleAvatarUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    compressImageToDataUrl(file, 320, 0.85)
      .then((dataUrl) => {
        setState((prev) => ({
          ...prev,
          profile: { ...prev.profile, avatarUrl: dataUrl }
        }));
        triggerToast('Foto de perfil salva');
      })
      .catch(() => triggerToast('Não foi possível ler a imagem'));
  };

  const testNativeRing = async (al) => {
    setSoundMuted(false);
    if (isNativeAndroid()) {
      setRingingAlarm(null);
      try {
        await NativeAlarm.testRingNow({
          alarmId: al.id,
          title: al.label,
          time: al.time
        });
      } catch (e) { logSoft('test-ring', e); }
      return;
    }
    setRingingAlarm(al);
  };

  const testFloatingHydrationNotification = async () => {
    openHydrationPopup('');
    if (isNativeAndroid()) {
      try {
        await NativeAlarm.showHydrationFloatingNow({
          title: 'ApexPulse • Hora de se hidratar',
          body: 'Notificação flutuante ativa: beba água e registre no app.'
        });
      } catch (e) { logSoft('hydration-floating', e); }
    }
  };

  const stepsPercent = Math.min(100, Math.round((state.steps / state.stepsGoal) * 100));
  const totalSets = activeRoutine
    ? activeRoutine.exercises.reduce((acc, ex) => acc + ex.sets.length, 0)
    : 0;
  const doneSets = activeRoutine
    ? activeRoutine.exercises.reduce((acc, ex) => acc + ex.sets.filter((s) => s.done).length, 0)
    : 0;

  const ringRadius = 86;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const goalSafe = Math.max(1, Number(waterGoalEffective) || 2500);

  let cumulativeFraction = 0;
  const ringSegments = Array.from(todayLogs)
    .reverse()
    .map((log) => {
      const rawFrac = (Number(log.amountMl) || 0) / goalSafe;
      const clampedFrac = Math.min(rawFrac, Math.max(0, 1 - cumulativeFraction));
      const dashLen = clampedFrac * ringCircumference;
      const dashOffset = -cumulativeFraction * ringCircumference;
      cumulativeFraction += clampedFrac;
      return {
        id: log.id,
        color: log.color || '#38BDF8',
        dashArray: dashLen + ' ' + ringCircumference,
        dashOffset
      };
    });

  let cumulativeCalorieFraction = 0;
  const calorieRingSegments = Array.from(todayCalorieLogs)
    .reverse()
    .map((log) => {
      const rawFrac = (Number(log.kcal) || 0) / calorieGoalSafe;
      const clampedFrac = Math.min(rawFrac, Math.max(0, 1 - cumulativeCalorieFraction));
      const dashLen = clampedFrac * ringCircumference;
      const dashOffset = -cumulativeCalorieFraction * ringCircumference;
      cumulativeCalorieFraction += clampedFrac;
      return {
        id: log.id,
        color: log.color || '#FB923C',
        dashArray: dashLen + ' ' + ringCircumference,
        dashOffset
      };
    });

  const visiblePresets = onlyFavorites
    ? state.drinkPresets.filter((p) => p.favorite)
    : state.drinkPresets;

  const visibleMealPresets = onlyFavoriteMeals
    ? state.mealPresets.filter((p) => p.favorite)
    : state.mealPresets;

  const reminderSummaryText =
    state.hydrationReminder.mode === 'customTimes'
      ? `${(state.hydrationReminder.customTimes || []).length} horários fixos`
      : `${state.hydrationReminder.startTime} — ${formatIntervalLabel(state.hydrationReminder.intervalMinutes)} — ${state.hydrationReminder.endTime}`;

  const activeAmbientObj =
    AMBIENT_SOUNDS.find((s) => s.id === state.ambientSound?.soundId) || AMBIENT_SOUNDS[0];

  const activePhaseObj =
    CALORIE_PHASES.find((p) => p.id === state.caloriePhase) || CALORIE_PHASES[1];

  const activeWorkoutFreqObj =
    WORKOUT_FREQUENCY_OPTIONS.find((w) => w.id === state.workoutFreq) ||
    WORKOUT_FREQUENCY_OPTIONS[1];
  const activeCardioFreqObj =
    CARDIO_FREQUENCY_OPTIONS.find((c) => c.id === state.cardioFreq) ||
    CARDIO_FREQUENCY_OPTIONS[0];
  const activeMetabolismObj =
    METABOLISM_RATE_OPTIONS.find((m) => m.id === state.metabolismRate) ||
    METABOLISM_RATE_OPTIONS[1];

  const renderPhaseTargetsAndActivityBlock = () => (
    <div className="space-y-2.5">
<div className="flex items-center justify-between gap-2.5 pt-0.5">
        <button
          type="button"
          onClick={() => setShowActivityCalibrator(!showActivityCalibrator)}
          className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-zinc-900 border border-zinc-800 text-zinc-300 flex items-center gap-1 min-w-0"
        >
          <SlidersHorizontal className="w-3 h-3 text-orange-400 shrink-0" />
          <span className="truncate">
            Metabolismo e atividade
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            if (editingPhaseTargets) {
              saveCustomPhaseTargetsDrafts();
            } else {
              openPhaseEditor();
            }
          }}
          className={'text-[11px] font-bold px-2.5 py-1 rounded-full border flex items-center gap-1 shrink-0 ' + (
            editingPhaseTargets
              ? 'bg-emerald-500 text-zinc-950 border-emerald-400'
              : 'bg-zinc-900 text-orange-300 border-zinc-800'
          )}
        >
          <Pencil className="w-3 h-3" />
          <span>{editingPhaseTargets ? 'Salvar médias' : 'Editar médias'}</span>
        </button>
      </div>

      {/* Edição direta dos valores médios de Cutting, Manutenção e Bulking */}
      {editingPhaseTargets && (
        <div className="bg-zinc-950 border border-orange-500/40 rounded-2xl p-3 space-y-2.5">
          <span className="text-[10px] font-semibold text-zinc-400 block">
            Editar valores de Cutting, Manutenção e Bulking (kcal):
          </span>
          <div className="grid grid-cols-3 gap-1.5">
            <div>
              <span className="text-[10px] font-bold text-sky-300 block mb-1">Cutting</span>
              <input
                type="text"
                inputMode="numeric"
                maxLength={4} value={cuttingTargetDraft}
                onChange={(e) => setCuttingTargetDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') saveCustomPhaseTargetsDrafts();
                }}
                className="w-full bg-zinc-900 border border-zinc-800 focus:border-sky-400 rounded-xl px-2 py-1.5 text-xs font-bold tabular-nums text-zinc-100 focus:outline-none"
              />
            </div>

            <div>
              <span className="text-[10px] font-bold text-emerald-300 block mb-1">Manutenção</span>
              <input
                type="text"
                inputMode="numeric"
                maxLength={4} value={maintenanceTargetDraft}
                onChange={(e) => setMaintenanceTargetDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') saveCustomPhaseTargetsDrafts();
                }}
                className="w-full bg-zinc-900 border border-zinc-800 focus:border-emerald-400 rounded-xl px-2 py-1.5 text-xs font-bold tabular-nums text-zinc-100 focus:outline-none"
              />
            </div>

            <div>
              <span className="text-[10px] font-bold text-orange-300 block mb-1">Bulking</span>
              <input
                type="text"
                inputMode="numeric"
                maxLength={4} value={bulkingTargetDraft}
                onChange={(e) => setBulkingTargetDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') saveCustomPhaseTargetsDrafts();
                }}
                className="w-full bg-zinc-900 border border-zinc-800 focus:border-orange-400 rounded-xl px-2 py-1.5 text-xs font-bold tabular-nums text-zinc-100 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => {
                setCuttingTargetDraft(String(state.phaseCalorieTargets.cutting));
                setMaintenanceTargetDraft(String(state.phaseCalorieTargets.maintenance));
                setBulkingTargetDraft(String(state.phaseCalorieTargets.bulking));
                setEditingPhaseTargets(false);
              }}
              className="text-[11px] text-zinc-400 hover:text-zinc-200 px-2 py-1"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={saveCustomPhaseTargetsDrafts}
              className="px-3.5 py-1.5 rounded-xl bg-emerald-500 text-zinc-950 font-bold text-xs"
            >
              Salvar valores
            </button>
          </div>
        </div>
      )}

      {/* Calibrador de ritmo metabólico, frequência de treino e cárdio */}
      {showActivityCalibrator && (
        <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-3 space-y-3">
          <div>
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <span className="text-[10px] font-semibold text-zinc-400">
                Como você considera seu metabolismo?
              </span>
              <button
                type="button"
                onClick={() => setShowMetabolismHelp((prev) => !prev)}
                title="Entender perfis de metabolismo"
                aria-label="Entender perfis de metabolismo"
                className="p-1 rounded-lg text-zinc-400 hover:text-sky-300 hover:bg-zinc-900 transition shrink-0"
              >
                <HelpCircle className="w-3.5 h-3.5" />
              </button>
            </div>
            {showMetabolismHelp && (
              <div className="mb-2 p-2.5 rounded-xl bg-zinc-900/90 border border-zinc-800 text-[10px] text-zinc-300 space-y-1.5 leading-snug">
                <p>
                  <strong className="text-zinc-100">Lento:</strong> Facilidade em ganhar peso mesmo com porções moderadas, mais dificuldade para reduzir gordura e pouca sensação de calor após comer.
                </p>
                <p>
                  <strong className="text-zinc-100">Normal:</strong> Peso estável mantendo alimentação equilibrada e rotina regular, com resposta previsível ao ajustar calorias.
                </p>
                <p>
                  <strong className="text-zinc-100">Acelerado:</strong> Dificuldade em ganhar peso mesmo comendo bem, maior movimentação natural no dia e fome com mais frequência.
                </p>
              </div>
            )}
            <div className="grid grid-cols-3 gap-1.5">
              {METABOLISM_RATE_OPTIONS.map((opt) => {
                const selected = state.metabolismRate === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => updateActivityAndMetabolism({ metabolismRate: opt.id })}
                    className={'p-2 rounded-xl border text-center transition ' + (
                      selected
                        ? 'bg-sky-500/15 border-sky-500/50 text-zinc-100'
                        : 'bg-zinc-900 border-zinc-800 text-zinc-400'
                    )}
                  >
                    <span className="text-[11px] font-bold block text-zinc-100">{opt.label}</span>
                    <span className="text-[9px] text-zinc-400 block mt-0.5">{opt.desc}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <span className="text-[10px] font-semibold text-zinc-400 block mb-1.5">
              Frequência de treino:
            </span>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-1.5">
              {WORKOUT_FREQUENCY_OPTIONS.map((opt) => {
                const selected = state.workoutFreq === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => updateActivityAndMetabolism({ workoutFreq: opt.id })}
                    className={'p-2 rounded-xl border text-left transition ' + (
                      selected
                        ? 'bg-emerald-500/15 border-emerald-500/45 text-zinc-100'
                        : 'bg-zinc-900 border-zinc-800 text-zinc-400'
                    )}
                  >
                    <span className="text-[11px] font-bold block text-zinc-100">{opt.label}</span>
                    <span className="text-[9px] text-zinc-400 block">{opt.desc}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <span className="text-[10px] font-semibold text-zinc-400 block mb-1.5">
              Cárdio semanal:
            </span>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-1.5">
              {CARDIO_FREQUENCY_OPTIONS.map((opt) => {
                const selected = state.cardioFreq === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => updateActivityAndMetabolism({ cardioFreq: opt.id })}
                    className={'p-2 rounded-xl border text-left transition ' + (
                      selected
                        ? 'bg-orange-500/15 border-orange-500/45 text-zinc-100'
                        : 'bg-zinc-900 border-zinc-800 text-zinc-400'
                    )}
                  >
                    <span className="text-[11px] font-bold block text-zinc-100">{opt.label}</span>
                    <span className="text-[9px] text-zinc-400 block">{opt.desc}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="pt-1.5 border-t border-zinc-800/70 space-y-2">
            <span className="text-[10px] text-zinc-500 block">
              {state.profile.weight}kg • {state.profile.height}cm • {state.profile.age} anos • Cárdio: {activeCardioFreqObj.label}
            </span>

            <div className="flex items-center justify-start gap-2">
              <button
                type="button"
                onClick={resetPhaseOverridesToFormula}
                className="px-3 py-1 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-orange-500/30 text-[11px] font-semibold text-orange-300 transition"
              >
                Recalcular
              </button>

              <button
                type="button"
                onClick={() => setShowActivityCalibrator(false)}
                className="px-3 py-1 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-[11px] font-semibold text-zinc-300 transition"
              >
                Ocultar
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-3 gap-1.5">
        {CALORIE_PHASES.map((phase) => {
          const selected = state.caloriePhase === phase.id;
          const phaseKcal = state.phaseCalorieTargets[phase.id];
          return (
            <button
              key={phase.id}
              type="button"
              onClick={() => selectCaloriePhase(phase.id)}
              className={'p-2 rounded-2xl border text-center transition ' + (
                selected
                  ? phase.activeBtnClass
                  : 'bg-zinc-900 border-zinc-800 text-zinc-300 hover:border-zinc-700'
              )}
            >
              <span className="text-[10px] font-bold block">{phase.label}</span>
              <span className={'text-xs font-extrabold tabular-nums block mt-0.5 ' + (selected ? 'text-zinc-950' : 'text-zinc-100')}>
                {Number(phaseKcal).toLocaleString('pt-BR')}
              </span>
              <span className={'text-[9px] block ' + (selected ? 'text-zinc-900 font-semibold' : 'text-zinc-500')}>
                {phase.shortDesc}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );

  const resetSelfCareDraftForm = () => {
    setEditingSelfCareId(null);
    setSelfCareTitleDraft('');
    setSelfCareCategoryDraft('skincare');
    setSelfCarePeriodDraft('morning');
    setSelfCareNoteDraft('');
    setSelfCareFreqTypeDraft('daily');
    setSelfCareWeekDaysDraft([1, 3, 5]);
    setSelfCareCycleOnDraft('1');
    setSelfCareCycleOffDraft('2');
    setSelfCareCycleStartDraft(getTodayKey());
    setSelfCareTimeDraft('');
    setSelfCareStepsListDraft([]);
    setSelfCareCustomStepDraft('');
    setSelfCareProductIdDraft('');
    setSelfCareConsumeAmtDraft('');
    setSelfCarePausedDraft(false);
    setSelfCareReminderDraft(false);
  };

  const resetSelfCareProductForm = () => {
    setEditingSelfCareProductId(null);
    setScProdNameDraft('');
    setScProdBrandDraft('');
    setScProdCatDraft('skincare');
    setScProdIconTypeDraft('serum');
    setScProdQtyDraft('100');
    setScProdUnitDraft('ml');
    setScProdMinQtyDraft('20');
    setScProdPriceDraft('');
    setScProdAddToFinanceDraft(false);
    setScProdFinanceRecurringDraft(false);
    setScProdOpenedDraft('');
    setScProdExpiryDraft('');
    setScProdPaoDraft('');
    setScProdNoteDraft('');
  };

  const handleSaveSelfCareItem = (e) => {
    if (e && e.preventDefault) e.preventDefault();
    const cleanPeriod = normalizeSelfCarePeriod(selfCarePeriodDraft);
    const defaultTitle = cleanPeriod === 'night' ? 'Rotina Noturna' : 'Rotina Diurna';
    const cleanTitle = String(selfCareTitleDraft || '').trim().slice(0, 48) || defaultTitle;
    const cleanCat = SELFCARE_CATEGORIES.some((c) => c.id === selfCareCategoryDraft)
      ? selfCareCategoryDraft
      : 'skincare';
    const cleanNote = String(selfCareNoteDraft || '').trim().slice(0, 80);
    const cleanFreq = ['daily', 'weekly', 'cycle'].includes(selfCareFreqTypeDraft)
      ? selfCareFreqTypeDraft
      : 'daily';
    const cleanWeekDays =
      Array.isArray(selfCareWeekDaysDraft) && selfCareWeekDaysDraft.length > 0
        ? [...new Set(selfCareWeekDaysDraft)].sort((a, b) => a - b)
        : [1, 3, 5];
    const cleanCycleOn = clampRange(parseInt(String(selfCareCycleOnDraft || '1'), 10), 1, 30, 1);
    const cleanCycleOff = clampRange(parseInt(String(selfCareCycleOffDraft || '2'), 10), 1, 30, 2);
    const cleanCycleStart = /^\d{4}-\d{2}-\d{2}$/.test(String(selfCareCycleStartDraft || '').trim())
      ? String(selfCareCycleStartDraft).trim()
      : getTodayKey();
    const isActiveRoutine = !selfCarePausedDraft;
    const rawTime = String(selfCareTimeDraft || '').trim();
    const cleanTime = /^([01]\d|2[0-3]):[0-5]\d$/.test(rawTime) ? rawTime : '';

    const cleanSteps = (Array.isArray(selfCareStepsListDraft) ? selfCareStepsListDraft : [])
      .map((st, idx) => {
        const lbl = String(st?.label || '').trim().slice(0, 48);
        if (!lbl) return null;
        const parsedAmt = parseFloat(String(st?.consumeAmount ?? '').replace(',', '.'));
        const amt = Number.isFinite(parsedAmt) && parsedAmt > 0 ? Math.min(parsedAmt, 5000) : 0;
        return {
          id: st.id || `st_${Date.now()}_${idx}`,
          label: lbl,
          productId: String(st.productId || '').trim(),
          consumeAmount: amt
        };
      })
      .filter(Boolean)
      .slice(0, 12);

    const pendingFreeStep = String(selfCareCustomStepDraft || '').trim().slice(0, 48);
    if (pendingFreeStep && cleanSteps.length < 12) {
      cleanSteps.push({
        id: `st_${Date.now()}_free`,
        label: pendingFreeStep,
        productId: '',
        consumeAmount: 0
      });
    }

    const firstLinkedStep = cleanSteps.find((s) => s.productId);
    const cleanProductId = firstLinkedStep ? firstLinkedStep.productId : '';
    const cleanConsumeAmt = firstLinkedStep ? firstLinkedStep.consumeAmount : 0;

    if (editingSelfCareId) {
      setState((prev) => ({
        ...prev,
        selfCareItems: (Array.isArray(prev.selfCareItems) ? prev.selfCareItems : []).map((it) =>
          it.id === editingSelfCareId
            ? {
                ...it,
                title: cleanTitle,
                category: cleanCat,
                period: cleanPeriod,
                time: cleanTime,
                steps: cleanSteps,
                note: cleanNote,
                freqType: cleanFreq,
                weekDays: cleanWeekDays,
                cycleOnDays: cleanCycleOn,
                cycleOffDays: cleanCycleOff,
                cycleStartDate: cleanCycleStart,
                productId: cleanProductId,
                consumeAmount: cleanConsumeAmt,
                reminderEnabled: Boolean(cleanTime && selfCareReminderDraft),
                active: isActiveRoutine
              }
            : it
        )
      }));
      triggerToast('Rotina atualizada');
    } else {
      const newItem = {
        id: 'sc_' + Date.now() + '_' + randSuffix(6),
        title: cleanTitle,
        category: cleanCat,
        period: cleanPeriod,
        time: cleanTime,
        steps: cleanSteps,
        createdDate: getTodayKey(),
        note: cleanNote,
        freqType: cleanFreq,
        weekDays: cleanWeekDays,
        cycleOnDays: cleanCycleOn,
        cycleOffDays: cleanCycleOff,
        cycleStartDate: cleanCycleStart,
        productId: cleanProductId,
        consumeAmount: cleanConsumeAmt,
        reminderEnabled: Boolean(cleanTime && selfCareReminderDraft),
        active: isActiveRoutine
      };
      setState((prev) => ({
        ...prev,
        selfCareItems: [newItem, ...(Array.isArray(prev.selfCareItems) ? prev.selfCareItems : [])]
      }));
      triggerToast('Rotina adicionada');
    }
    resetSelfCareDraftForm();
    setShowSelfCareManager(false);
  };

  const handleEditSelfCareItem = (item) => {
    if (!item) return;
    const allProds = Array.isArray(state.selfCareProducts) ? state.selfCareProducts : [];
    const normPeriod = normalizeSelfCarePeriod(item.period);
    const normSteps = normalizeSelfCareSteps(item, allProds);
    const fallbackSteps =
      normSteps.length === 0 && item.productId
        ? (() => {
            const p = allProds.find((x) => x.id === item.productId);
            return p
              ? [
                  {
                    id: 'st_leg_' + p.id,
                    label: p.name,
                    productId: p.id,
                    consumeAmount: Number(item.consumeAmount) || 0
                  }
                ]
              : [];
          })()
        : normSteps;

    setEditingSelfCareId(item.id);
    setSelfCareTitleDraft(
      item.title === 'Rotina Diurna' || item.title === 'Rotina Noturna' ? '' : item.title || ''
    );
    setSelfCareCategoryDraft(item.category || 'skincare');
    setSelfCarePeriodDraft(normPeriod);
    setSelfCareTimeDraft(item.time || '');
    setSelfCareStepsListDraft(
      fallbackSteps.map((s) => ({
        ...s,
        consumeAmount: s.consumeAmount ? String(s.consumeAmount) : ''
      }))
    );
    setSelfCareCustomStepDraft('');
    setSelfCareNoteDraft(item.note || '');
    setSelfCareFreqTypeDraft(item.freqType || 'daily');
    setSelfCareWeekDaysDraft(
      Array.isArray(item.weekDays) && item.weekDays.length > 0 ? item.weekDays : [1, 3, 5]
    );
    setSelfCareCycleOnDraft(String(item.cycleOnDays ?? 1));
    setSelfCareCycleOffDraft(String(item.cycleOffDays ?? 2));
    setSelfCareCycleStartDraft(item.cycleStartDate || getTodayKey());
    setSelfCareProductIdDraft(item.productId || '');
    setSelfCareConsumeAmtDraft(item.consumeAmount ? String(item.consumeAmount) : '');
    setSelfCarePausedDraft(item.active === false);
    setSelfCareReminderDraft(Boolean(item.time && item.reminderEnabled));
    setSelfCareMenuOpenId(null);
    setShowSelfCareManager(true);
  };

  const handleSaveSelfCareProduct = (e) => {
    if (e && e.preventDefault) e.preventDefault();
    const cleanName = String(scProdNameDraft || '').trim().slice(0, 50);
    if (!cleanName) {
      triggerToast('Digite o nome do produto');
      return;
    }
    const cleanBrand = String(scProdBrandDraft || '').trim().slice(0, 36);
    const cleanCat = SELFCARE_CATEGORIES.some((c) => c.id === scProdCatDraft)
      ? scProdCatDraft
      : 'skincare';
    const parsedQty = parseFloat(String(scProdQtyDraft || '').replace(',', '.'));
    const cleanQty = Number.isFinite(parsedQty) && parsedQty >= 0 ? Math.min(parsedQty, 99999) : 0;
    const cleanUnit = String(scProdUnitDraft || 'ml').trim().slice(0, 12) || 'ml';
    const parsedMin = parseFloat(String(scProdMinQtyDraft || '').replace(',', '.'));
    const cleanMinQty =
      Number.isFinite(parsedMin) && parsedMin >= 0 ? Math.min(parsedMin, 99999) : 0;
    const parsedPrice = parseFloat(String(scProdPriceDraft || '').replace(',', '.'));
    const cleanPrice =
      Number.isFinite(parsedPrice) && parsedPrice >= 0 ? Math.min(parsedPrice, 999999) : 0;
    const rawOpened = String(scProdOpenedDraft || '').trim();
    const cleanOpened = /^\d{4}-\d{2}-\d{2}$/.test(rawOpened)
      ? rawOpened
      : parseBrGenericDateToIso(rawOpened);
    const rawExpiry = String(scProdExpiryDraft || '').trim();
    const cleanExpiry = /^\d{4}-\d{2}-\d{2}$/.test(rawExpiry)
      ? rawExpiry
      : parseBrGenericDateToIso(rawExpiry);
    const cleanPao = clampRange(parseInt(String(scProdPaoDraft || '0'), 10) || 0, 0, 60, 0);
    const cleanNote = String(scProdNoteDraft || '').trim().slice(0, 90);

    if (editingSelfCareProductId) {
      setState((prev) => ({
        ...prev,
        selfCareProducts: (Array.isArray(prev.selfCareProducts) ? prev.selfCareProducts : []).map(
          (p) =>
            p.id === editingSelfCareProductId
              ? {
                  ...p,
                  name: cleanName,
                  brand: cleanBrand,
                  category: cleanCat,
                  iconType: scProdIconTypeDraft || 'serum',
                  quantity: cleanQty,
                  initialQuantity: Math.max(Number(p.initialQuantity) || 0, cleanQty),
                  unit: cleanUnit,
                  lowStockThreshold: cleanMinQty,
                  price: cleanPrice,
                  openedDate: cleanOpened,
                  expiryDate: cleanExpiry,
                  paoMonths: cleanPao,
                  note: cleanNote
                }
              : p
        )
      }));
      if (scProdAddToFinanceDraft && cleanPrice > 0) {
        const nowFin = new Date();
        const todayFin = getTodayKey(nowFin);
        const hhmmFin = String(nowFin.getHours()).padStart(2, '0') + ':' + String(nowFin.getMinutes()).padStart(2, '0');
        const finAmount = Number(cleanPrice.toFixed(2));
        const scFinEntry = {
          id: 'fin_sc_' + Date.now() + '_' + randSuffix(6),
          kind: 'expense',
          amount: finAmount,
          title: cleanName.slice(0, 40),
          expenseType: 'saude',
          priority: 'medium',
          recurring: Boolean(scProdFinanceRecurringDraft),
          dueDate: '',
          alarmEnabled: false,
          alarmTime: '09:00',
          alarmAdvance: 'same_day',
          alarmLastFiredKey: '',
          paid: true,
          date: todayFin,
          time: hhmmFin,
          createdAt: Date.now(),
          monthKey: todayFin.slice(0, 7)
        };
        setState((prev) => {
          const curFin = prev.finances || { totalBalance: 0, entries: [], customCategories: [] };
          const nextTotal = Number(((Number(curFin.totalBalance) || 0) - finAmount).toFixed(2));
          return {
            ...prev,
            finances: {
              ...curFin,
              totalBalance: nextTotal,
              entries: [scFinEntry, ...(Array.isArray(curFin.entries) ? curFin.entries : [])]
            }
          };
        });
        triggerToast('Produto atualizado e gasto lançado em Finanças');
      } else {
        triggerToast('Produto atualizado');
      }
    } else {
      const newProd = {
        id: 'scp_' + Date.now() + '_' + randSuffix(6),
        name: cleanName,
        brand: cleanBrand,
        category: cleanCat,
        iconType: scProdIconTypeDraft || 'serum',
        quantity: cleanQty,
        initialQuantity: cleanQty,
        unit: cleanUnit,
        lowStockThreshold: cleanMinQty,
        price: cleanPrice,
        openedDate: cleanOpened,
        expiryDate: cleanExpiry,
        paoMonths: cleanPao,
        note: cleanNote
      };
      const shouldAddFin = Boolean(scProdAddToFinanceDraft && cleanPrice > 0);
      setState((prev) => {
        const nextProducts = [
          newProd,
          ...(Array.isArray(prev.selfCareProducts) ? prev.selfCareProducts : [])
        ];
        if (!shouldAddFin) {
          return { ...prev, selfCareProducts: nextProducts };
        }
        const nowFin = new Date();
        const todayFin = getTodayKey(nowFin);
        const hhmmFin = String(nowFin.getHours()).padStart(2, '0') + ':' + String(nowFin.getMinutes()).padStart(2, '0');
        const finAmount = Number(cleanPrice.toFixed(2));
        const scFinEntry = {
          id: 'fin_sc_' + Date.now() + '_' + randSuffix(6),
          kind: 'expense',
          amount: finAmount,
          title: cleanName.slice(0, 40),
          expenseType: 'saude',
          priority: 'medium',
          recurring: Boolean(scProdFinanceRecurringDraft),
          dueDate: '',
          alarmEnabled: false,
          alarmTime: '09:00',
          alarmAdvance: 'same_day',
          alarmLastFiredKey: '',
          paid: true,
          date: todayFin,
          time: hhmmFin,
          createdAt: Date.now(),
          monthKey: todayFin.slice(0, 7)
        };
        const curFin = prev.finances || { totalBalance: 0, entries: [], customCategories: [] };
        const nextTotal = Number(((Number(curFin.totalBalance) || 0) - finAmount).toFixed(2));
        return {
          ...prev,
          selfCareProducts: nextProducts,
          finances: {
            ...curFin,
            totalBalance: nextTotal,
            entries: [scFinEntry, ...(Array.isArray(curFin.entries) ? curFin.entries : [])]
          }
        };
      });
      triggerToast(shouldAddFin ? 'Produto salvo e gasto lançado em Finanças' : 'Produto adicionado ao inventário');
    }
    resetSelfCareProductForm();
    setShowSelfCareProductForm(false);
  };

  const handleEditSelfCareProduct = (prod) => {
    if (!prod) return;
    setEditingSelfCareProductId(prod.id);
    setScProdNameDraft(prod.name || '');
    setScProdBrandDraft(prod.brand || '');
    setScProdCatDraft(prod.category || 'skincare');
    setScProdIconTypeDraft(prod.iconType || 'serum');
    setScProdQtyDraft(String(prod.quantity ?? 0));
    setScProdUnitDraft(prod.unit || 'ml');
    setScProdMinQtyDraft(String(prod.lowStockThreshold ?? 0));
    setScProdPriceDraft(prod.price ? String(prod.price) : '');
    setScProdOpenedDraft(prod.openedDate ? formatIsoGenericDateToBr(prod.openedDate) : '');
    setScProdExpiryDraft(prod.expiryDate ? formatIsoGenericDateToBr(prod.expiryDate) : '');
    setScProdPaoDraft(prod.paoMonths ? String(prod.paoMonths) : '');
    setScProdNoteDraft(prod.note || '');
    setShowSelfCareProductForm(true);
  };

  const handleDeleteSelfCareProduct = (prodId) => {
    setState((prev) => ({
      ...prev,
      selfCareProducts: (Array.isArray(prev.selfCareProducts) ? prev.selfCareProducts : []).filter(
        (p) => p.id !== prodId
      ),
      selfCareItems: (Array.isArray(prev.selfCareItems) ? prev.selfCareItems : []).map((it) => {
        const nextSteps = Array.isArray(it.steps)
          ? it.steps.map((st) =>
              st && typeof st === 'object' && st.productId === prodId
                ? { ...st, productId: '', consumeAmount: 0 }
                : st
            )
          : it.steps;
        return {
          ...it,
          steps: nextSteps,
          productId: it.productId === prodId ? '' : it.productId,
          consumeAmount: it.productId === prodId ? 0 : it.consumeAmount
        };
      })
    }));
    if (editingSelfCareProductId === prodId) {
      resetSelfCareProductForm();
      setShowSelfCareProductForm(false);
    }
    triggerToast('Produto removido');
  };

  const handleDeleteSelfCareItem = (itemId) => {
    setState((prev) => ({
      ...prev,
      selfCareItems: (Array.isArray(prev.selfCareItems) ? prev.selfCareItems : []).filter(
        (x) => x.id !== itemId
      )
    }));
    if (editingSelfCareId === itemId) {
      resetSelfCareDraftForm();
    }
    triggerToast('Item removido');
  };

  const handleToggleSelfCareDoneToday = (itemId) => {
    const todayKey = getTodayKey();
    const curDoneList = Array.isArray(state.selfCareLogs?.[todayKey])
      ? state.selfCareLogs[todayKey]
      : [];
    if (!curDoneList.includes(itemId)) {
      playSelfCareCompleteSound(soundMuted);
    }
    setState((prev) => {
      const logs = prev.selfCareLogs && typeof prev.selfCareLogs === 'object' ? prev.selfCareLogs : {};
      const dayDoneList = Array.isArray(logs[todayKey]) ? logs[todayKey] : [];
      const alreadyDone = dayDoneList.includes(itemId);
      const nextDayList = alreadyDone
        ? dayDoneList.filter((id) => id !== itemId)
        : [...dayDoneList, itemId];

      const stepLogs =
        prev.selfCareStepLogs && typeof prev.selfCareStepLogs === 'object'
          ? prev.selfCareStepLogs
          : {};
      const dayStepMap =
        stepLogs[todayKey] && typeof stepLogs[todayKey] === 'object' ? stepLogs[todayKey] : {};
      const prevCheckedSteps = Array.isArray(dayStepMap[itemId]) ? dayStepMap[itemId] : [];

      const allProds = Array.isArray(prev.selfCareProducts) ? prev.selfCareProducts : [];
      const routineObj = (Array.isArray(prev.selfCareItems) ? prev.selfCareItems : []).find(
        (it) => it.id === itemId
      );
      const normSteps = normalizeSelfCareSteps(routineObj, allProds);

      const deltas = {};
      if (normSteps.length > 0) {
        normSteps.forEach((st, idx) => {
          if (!st.productId || !(Number(st.consumeAmount) > 0)) return;
          const wasChecked = alreadyDone || prevCheckedSteps.includes(idx);
          if (!alreadyDone && !wasChecked) {
            deltas[st.productId] = (deltas[st.productId] || 0) - Number(st.consumeAmount);
          } else if (alreadyDone && wasChecked) {
            deltas[st.productId] = (deltas[st.productId] || 0) + Number(st.consumeAmount);
          }
        });
      } else if (routineObj?.productId && Number(routineObj?.consumeAmount) > 0) {
        deltas[routineObj.productId] = alreadyDone
          ? Number(routineObj.consumeAmount)
          : -Number(routineObj.consumeAmount);
      }

      const nextProducts = allProds.map((p) => {
        const d = deltas[p.id];
        if (!d) return p;
        const curQty = Number(p.quantity) || 0;
        const updatedQty = Math.min(99999, Math.max(0, Number((curQty + d).toFixed(2))));
        return { ...p, quantity: updatedQty };
      });

      const nextDayStepMap = {
        ...dayStepMap,
        [itemId]: alreadyDone ? [] : normSteps.map((_, idx) => idx)
      };

      return {
        ...prev,
        selfCareProducts: nextProducts,
        selfCareLogs: {
          ...logs,
          [todayKey]: nextDayList
        },
        selfCareStepLogs: {
          ...stepLogs,
          [todayKey]: nextDayStepMap
        }
      };
    });
  };

  const handleToggleSelfCareStepToday = (item, stepIdx) => {
    if (!item) return;
    const todayKey = getTodayKey();
    const allProdsNow = Array.isArray(state.selfCareProducts) ? state.selfCareProducts : [];
    const normStepsNow = normalizeSelfCareSteps(item, allProdsNow);
    const wasDoneNow = Array.isArray(state.selfCareLogs?.[todayKey]) && state.selfCareLogs[todayKey].includes(item.id);
    const curStepsNow = wasDoneNow
      ? normStepsNow.map((_, idx) => idx)
      : Array.isArray(state.selfCareStepLogs?.[todayKey]?.[item.id])
      ? state.selfCareStepLogs[todayKey][item.id]
      : [];
    if (!curStepsNow.includes(stepIdx)) {
      const willCompleteAll = normStepsNow.length > 0 && curStepsNow.length + 1 >= normStepsNow.length;
      if (willCompleteAll) {
        playSelfCareCompleteSound(soundMuted);
      } else {
        playSelfCareStepSound(soundMuted);
      }
    }
    setState((prev) => {
      const allProds = Array.isArray(prev.selfCareProducts) ? prev.selfCareProducts : [];
      const normSteps = normalizeSelfCareSteps(item, allProds);
      const stepObj = normSteps[stepIdx];

      const stepLogs =
        prev.selfCareStepLogs && typeof prev.selfCareStepLogs === 'object'
          ? prev.selfCareStepLogs
          : {};
      const dayStepMap =
        stepLogs[todayKey] && typeof stepLogs[todayKey] === 'object' ? stepLogs[todayKey] : {};

      const logs = prev.selfCareLogs && typeof prev.selfCareLogs === 'object' ? prev.selfCareLogs : {};
      const dayDoneList = Array.isArray(logs[todayKey]) ? logs[todayKey] : [];
      const wasDone = dayDoneList.includes(item.id);

      const curSteps = wasDone
        ? normSteps.map((_, idx) => idx)
        : Array.isArray(dayStepMap[item.id])
        ? dayStepMap[item.id]
        : [];
      const hasStep = curSteps.includes(stepIdx);
      const nextSteps = hasStep
        ? curSteps.filter((i) => i !== stepIdx)
        : [...curSteps, stepIdx].sort((a, b) => a - b);

      const allStepsDone = normSteps.length > 0 && nextSteps.length >= normSteps.length;
      const nextDayList = allStepsDone
        ? wasDone
          ? dayDoneList
          : [...dayDoneList, item.id]
        : dayDoneList.filter((id) => id !== item.id);

      let nextProducts = allProds;
      if (stepObj?.productId && Number(stepObj.consumeAmount) > 0) {
        const delta = hasStep ? Number(stepObj.consumeAmount) : -Number(stepObj.consumeAmount);
        nextProducts = allProds.map((p) => {
          if (p.id !== stepObj.productId) return p;
          const curQty = Number(p.quantity) || 0;
          return {
            ...p,
            quantity: Math.min(99999, Math.max(0, Number((curQty + delta).toFixed(2))))
          };
        });
      }

      return {
        ...prev,
        selfCareProducts: nextProducts,
        selfCareLogs: {
          ...logs,
          [todayKey]: nextDayList
        },
        selfCareStepLogs: {
          ...stepLogs,
          [todayKey]: {
            ...dayStepMap,
            [item.id]: nextSteps
          }
        }
      };
    });
  };

  const previewOnboardingWeight = clampWeightKg(parseFloat(String(onboardingWeight || '').replace(',', '.')), 68);
  const previewOnboardingHeight = clampHeightCm(parseFloat(String(onboardingHeight || '').replace(',', '.')), 171);
  const previewOnboardingAge = calculateAgeFromBirthDate(onboardingBirthDate, onboardingAge);
  const previewHeightM = previewOnboardingHeight / 100;
  const previewOnboardingBmi = (previewOnboardingWeight / (previewHeightM * previewHeightM)).toFixed(1);
  const previewOnboardingTargets = computeCalculatedPhaseTargets({
    weightKg: previewOnboardingWeight,
    heightCm: previewOnboardingHeight,
    age: previewOnboardingAge,
    gender: onboardingGender,
    workoutFreq: onboardingWorkoutFreq,
    cardioFreq: onboardingCardioFreq,
    metabolismRate: onboardingMetabolism
  });

  return (
    <div className={'min-h-screen text-zinc-100 pb-28 max-w-md md:max-w-2xl lg:max-w-4xl mx-auto relative border-x border-zinc-900 select-none transition-colors ' + (nightMode ? 'bg-[#09090B]' : 'bg-[#12151C]')}>
      {!state.onboardingCompleted && (
        <div className={"fixed inset-0 z-50 overflow-y-auto px-4 py-6 transition-colors " + (nightMode ? "bg-[#09090B]" : "bg-[#12151C]")}>
          <div className="max-w-md mx-auto min-h-full flex flex-col justify-between gap-4">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-400 block">
                    ApexPulse • Etapa {onboardingStep} de 2
                  </span>
                  <h1 className="text-xl font-extrabold text-zinc-100 mt-0.5">
                    {onboardingStep === 1 ? 'Seus dados corporais' : 'Rotina e metabolismo'}
                  </h1>
                </div>

                <button
                  type="button"
                  onClick={handleSkipOnboarding}
                  className="px-3 py-1.5 rounded-xl bg-zinc-900 border border-zinc-800 text-xs font-semibold text-zinc-400 hover:text-zinc-200 transition"
                >
                  Pular
                </button>
              </div>

              <div className="grid grid-cols-2 gap-1.5">
                <div className={'h-1.5 rounded-full transition-colors ' + (onboardingStep >= 1 ? 'bg-emerald-400' : 'bg-zinc-800')} />
                <div className={'h-1.5 rounded-full transition-colors ' + (onboardingStep >= 2 ? 'bg-emerald-400' : 'bg-zinc-800')} />
              </div>

              <p className="text-xs text-zinc-400">
                {onboardingStep === 1
                  ? 'Informe gênero, nascimento, altura e peso para calcularmos seu IMC e metas. Se pular, você poderá ajustar tudo depois pelo Perfil.'
                  : 'Defina seu metabolismo, nível de atividade física e cárdio para calcular suas metas diárias.'}
              </p>

              {onboardingStep === 1 ? (
                <section className="bg-zinc-900/75 border border-zinc-800 rounded-3xl p-4 space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-zinc-200">Dados Biométricos</span>
                    <span className="text-xs font-extrabold tabular-nums px-2.5 py-1 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300">
                      IMC {previewOnboardingBmi}
                    </span>
                  </div>

                  <div className="space-y-3">
                    <div>
                      <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-400 block mb-1.5">
                        Gênero
                      </span>
                      <div className="grid grid-cols-2 gap-1.5 bg-zinc-950 p-1 rounded-2xl border border-zinc-800">
                        {[
                          { id: 'male', label: 'Masculino' },
                          { id: 'female', label: 'Feminino' }
                        ].map((opt) => {
                          const active = onboardingGender === opt.id;
                          return (
                            <button
                              key={'onb_gender_' + opt.id}
                              type="button"
                              onClick={() => setOnboardingGender(opt.id)}
                              className={
                                'py-2.5 px-3 rounded-xl text-xs font-bold transition ' +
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
                    </div>

                    <div>
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <label
                          htmlFor="onb-birthdate-text-input"
                          className="text-[11px] font-bold uppercase tracking-wider text-zinc-400"
                        >
                          Idade
                        </label>
                        <span className="px-2 py-0.5 rounded-md bg-emerald-500/15 border border-emerald-500/30 text-[10px] font-extrabold text-emerald-300 tabular-nums">
                          {onboardingBirthDate ? `${previewOnboardingAge} anos` : '0 anos'}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <input
                          id="onb-birthdate-text-input"
                          type="text"
                          inputMode="numeric"
                          maxLength={10}
                          value={onboardingBirthDateText}
                          onChange={(e) => {
                            const masked = applyBirthDateSlashMask(e.target.value);
                            setOnboardingBirthDateText(masked);
                            if (!masked) {
                              setOnboardingBirthDate('');
                              setOnboardingAge('0');
                              return;
                            }
                            const parsedIso = parseBrBirthDateToIso(masked);
                            if (parsedIso) {
                              setOnboardingBirthDate(parsedIso);
                              setOnboardingAge(String(calculateAgeFromBirthDate(parsedIso, previewOnboardingAge)));
                            }
                          }}
                          onBlur={() => {
                            if (!String(onboardingBirthDateText || '').trim()) {
                              setOnboardingBirthDate('');
                              setOnboardingBirthDateText('');
                              setOnboardingAge('0');
                              return;
                            }
                            const parsedIso = parseBrBirthDateToIso(onboardingBirthDateText);
                            if (parsedIso) {
                              setOnboardingBirthDate(parsedIso);
                              setOnboardingBirthDateText(formatIsoBirthDateToBr(parsedIso));
                              setOnboardingAge(String(calculateAgeFromBirthDate(parsedIso, previewOnboardingAge)));
                            } else {
                              setOnboardingBirthDateText(
                                onboardingBirthDate ? formatIsoBirthDateToBr(onboardingBirthDate) : ''
                              );
                            }
                          }}
                          placeholder="29/11/2026"
                          className="flex-1 min-w-0 bg-zinc-950 border border-zinc-800 rounded-2xl px-3.5 py-3 text-sm font-bold text-zinc-100 tabular-nums focus:outline-none focus:border-emerald-500/50"
                        />
                        <div className="relative w-12 h-12 rounded-2xl bg-zinc-950 border border-zinc-800 hover:border-emerald-500/40 flex items-center justify-center text-emerald-300 shrink-0 transition">
                          <Calendar className="w-4 h-4 pointer-events-none" />
                          <input
                            id="onb-birthdate-input"
                            type="date"
                            aria-label="Selecionar data de nascimento no calendário"
                            max={getTodayKey()}
                            min="1920-01-01"
                            value={onboardingBirthDate}
                            onChange={(e) => {
                              const val = e.target.value;
                              if (!val) return;
                              setOnboardingBirthDate(val);
                              setOnboardingBirthDateText(formatIsoBirthDateToBr(val));
                              setOnboardingAge(String(calculateAgeFromBirthDate(val, previewOnboardingAge)));
                            }}
                            style={{ colorScheme: 'dark' }}
                            className="apx-clean-date absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                          />
                        </div>
                      </div>
                    </div>

                    <div>
                      <label className="text-[11px] font-bold uppercase tracking-wider text-zinc-400 block mb-1">
                        Altura (cm)
                      </label>
                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={3}
                        value={onboardingHeight}
                        onChange={(e) => setOnboardingHeight(sanitizeIntMax(e.target.value, 250, 3))}
                        placeholder="Ex: 171"
                        className="w-full bg-zinc-950 border border-zinc-800 rounded-2xl px-3.5 py-3 text-sm font-bold text-zinc-100 tabular-nums focus:outline-none focus:border-emerald-500/50"
                      />
                    </div>

                    <div>
                      <label className="text-[11px] font-bold uppercase tracking-wider text-zinc-400 block mb-1">
                        Peso (kg)
                      </label>
                      <input
                        type="text"
                        inputMode="decimal"
                        maxLength={5}
                        value={onboardingWeight}
                        onChange={(e) => setOnboardingWeight(sanitizeDecimalMax(e.target.value, 300, 3, 1))}
                        placeholder="Ex: 68.0"
                        className="w-full bg-zinc-950 border border-zinc-800 rounded-2xl px-3.5 py-3 text-sm font-bold text-zinc-100 tabular-nums focus:outline-none focus:border-emerald-500/50"
                      />
                    </div>
                  </div>
                </section>
              ) : (
                <div className="space-y-3">
                  <section className="bg-zinc-900/75 border border-zinc-800 rounded-3xl p-4 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-zinc-200 block">Metabolismo</span>
                      <button
                        type="button"
                        onClick={() => setShowMetabolismHelp((prev) => !prev)}
                        title="Entender perfis de metabolismo"
                        aria-label="Entender perfis de metabolismo"
                        className="p-1 rounded-lg text-zinc-400 hover:text-sky-300 hover:bg-zinc-900 transition shrink-0"
                      >
                        <HelpCircle className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    {showMetabolismHelp && (
                      <div className="mb-1 p-2.5 rounded-xl bg-zinc-950/90 border border-zinc-800 text-[10px] text-zinc-300 space-y-1.5 leading-snug">
                        <p>
                          <strong className="text-zinc-100">Lento:</strong> Facilidade em ganhar peso mesmo com porções moderadas, mais dificuldade para reduzir gordura e pouca sensação de calor após comer.
                        </p>
                        <p>
                          <strong className="text-zinc-100">Normal:</strong> Peso estável mantendo alimentação equilibrada e rotina regular, com resposta previsível ao ajustar calorias.
                        </p>
                        <p>
                          <strong className="text-zinc-100">Acelerado:</strong> Dificuldade em ganhar peso mesmo comendo bem, maior movimentação natural no dia e fome com mais frequência.
                        </p>
                      </div>
                    )}
                    <div className="grid grid-cols-3 gap-1.5">
                      {METABOLISM_RATE_OPTIONS.map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => setOnboardingMetabolism(m.id)}
                          className={'py-2.5 px-2 rounded-2xl border text-xs font-bold transition ' + (
                            onboardingMetabolism === m.id
                              ? 'bg-emerald-400 text-zinc-950 border-emerald-300'
                              : 'bg-zinc-950/80 border-zinc-800 text-zinc-300'
                          )}
                        >
                          {m.label}
                        </button>
                      ))}
                    </div>
                  </section>

                  <section className="bg-zinc-900/75 border border-zinc-800 rounded-3xl p-4 space-y-2">
                    <span className="text-xs font-bold text-zinc-200 block">Nível de atividade física</span>
                    <div className="grid grid-cols-2 gap-1.5">
                      {WORKOUT_FREQUENCY_OPTIONS.map((w) => (
                        <button
                          key={w.id}
                          type="button"
                          onClick={() => setOnboardingWorkoutFreq(w.id)}
                          className={'py-2.5 px-3 rounded-2xl border text-xs font-bold text-left transition ' + (
                            onboardingWorkoutFreq === w.id
                              ? 'bg-emerald-400 text-zinc-950 border-emerald-300'
                              : 'bg-zinc-950/80 border-zinc-800 text-zinc-300'
                          )}
                        >
                          {w.label}
                        </button>
                      ))}
                    </div>
                  </section>

                  <section className="bg-zinc-900/75 border border-zinc-800 rounded-3xl p-4 space-y-2">
                    <span className="text-xs font-bold text-zinc-200 block">Cárdio</span>
                    <div className="grid grid-cols-2 gap-1.5">
                      {CARDIO_FREQUENCY_OPTIONS.map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => setOnboardingCardioFreq(c.id)}
                          className={'py-2.5 px-3 rounded-2xl border text-xs font-bold text-left transition ' + (
                            onboardingCardioFreq === c.id
                              ? 'bg-emerald-400 text-zinc-950 border-emerald-300'
                              : 'bg-zinc-950/80 border-zinc-800 text-zinc-300'
                          )}
                        >
                          {c.label}
                        </button>
                      ))}
                    </div>
                  </section>

                  <div className="bg-zinc-950/80 border border-zinc-800/80 rounded-2xl px-4 py-2.5 flex items-center justify-between text-xs tabular-nums">
                    <span className="text-zinc-400">Meta estimada (Manutenção)</span>
                    <strong className="text-emerald-300 font-extrabold">
                      {Number(previewOnboardingTargets.maintenance || 0).toLocaleString('pt-BR')} kcal
                    </strong>
                  </div>
                </div>
              )}
            </div>

            <div className="pt-2">
              {onboardingStep === 1 ? (
                <button
                  type="button"
                  onClick={() => setOnboardingStep(2)}
                  className="w-full py-3.5 rounded-2xl bg-emerald-400 hover:bg-emerald-300 text-zinc-950 font-extrabold text-sm transition active:scale-[0.99]"
                >
                  Avançar (1/2)
                </button>
              ) : (
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setOnboardingStep(1)}
                    className="py-3.5 rounded-2xl bg-zinc-900 border border-zinc-800 text-zinc-200 font-bold text-sm transition"
                  >
                    Voltar
                  </button>
                  <button
                    type="button"
                    onClick={handleCompleteOnboarding}
                    className="col-span-2 py-3.5 rounded-2xl bg-emerald-400 hover:bg-emerald-300 text-zinc-950 font-extrabold text-sm transition active:scale-[0.99]"
                  >
                    Concluir (2/2)
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
      {toast && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 bg-zinc-900/95 border border-emerald-500/40 text-emerald-300 px-4 py-2.5 rounded-full shadow-2xl flex items-center gap-2 text-xs font-medium backdrop-blur-md">
          <Sparkles className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      

      {ringingAlarm && (() => {
        const rawAlarmId = String(ringingAlarm.id || '');
        const inferredTodoId = ringingAlarm.linkedTodoId
          || (rawAlarmId.startsWith('alarm-todo-') ? rawAlarmId.replace(/^alarm-todo-/, '') : null)
          || (rawAlarmId.startsWith('al_todo_') ? rawAlarmId.replace(/^al_todo_/, '') : null);
        const cleanRingLabel = String(ringingAlarm.label || '').split(' — Fazer:')[0].trim();
        const linkedTodo = inferredTodoId
          ? (Array.isArray(state.todos) ? state.todos : []).find((t) => t.id === inferredTodoId)
          : (Array.isArray(state.todos)
              ? state.todos.find((t) => !t.completed && t.alarmEnabled && t.dueTime === ringingAlarm.time && cleanRingLabel && String(t.title || '').trim() === cleanRingLabel)
              : null);
        const linkedFinance = ringingAlarm.linkedFinanceId
          ? (Array.isArray(state.finances?.entries) ? state.finances.entries : []).find((en) => en.id === ringingAlarm.linkedFinanceId)
          : null;
        const hasAnySubtasks = (Array.isArray(linkedTodo?.subtasks) && linkedTodo.subtasks.length > 0)
          || (Array.isArray(ringingAlarm.taskSubtasks) && ringingAlarm.taskSubtasks.length > 0);
        const isTaskMode = Boolean(ringingAlarm.isTaskAlarm || inferredTodoId || linkedTodo || hasAnySubtasks);
        const isFinanceMode = Boolean(ringingAlarm.isFinanceAlarm || ringingAlarm.linkedFinanceId || linkedFinance);
        const finCatId = linkedFinance?.expenseType || ringingAlarm.financeCategory || 'essencial';
        const finCatObj = FINANCE_EXPENSE_TYPES.find((t) => t.id === finCatId) || FINANCE_EXPENSE_TYPES[0];
        const prioId = linkedTodo?.priority || ringingAlarm.taskPriority || 'medium';
        const prioVisual = {
          high: {
            label: 'Prioridade Alta',
            badge: 'bg-red-500/20 text-red-300 border-red-500/45'
          },
          medium: {
            label: 'Prioridade Média',
            badge: 'bg-amber-500/20 text-amber-300 border-amber-500/45'
          },
          low: {
            label: 'Prioridade Baixa',
            badge: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/45'
          }
        }[prioId] || {
          label: 'Prioridade Média',
          badge: 'bg-amber-500/20 text-amber-300 border-amber-500/45'
        };

        const alarmSubs = Array.isArray(linkedTodo?.subtasks) && linkedTodo.subtasks.length > 0
          ? linkedTodo.subtasks
          : (Array.isArray(ringingAlarm.taskSubtasks) ? ringingAlarm.taskSubtasks : []);

        const toggleRingingSubtask = (subId) => {
          setRingingAlarm((prev) => {
            if (!prev) return prev;
            const currentSubs = Array.isArray(prev.taskSubtasks) ? prev.taskSubtasks : [];
            return {
              ...prev,
              taskSubtasks: currentSubs.map((s) => (s.id === subId ? { ...s, done: !s.done } : s))
            };
          });
          const targetTodoId = linkedTodo?.id || ringingAlarm?.linkedTodoId || ringingAlarm?.todoId;
          if (targetTodoId) {
            setState((prev) => ({
              ...prev,
              todos: (Array.isArray(prev.todos) ? prev.todos : []).map((td) => {
                if (td.id !== targetTodoId) return td;
                const subs = Array.isArray(td.subtasks) ? td.subtasks : [];
                return {
                  ...td,
                  subtasks: subs.map((s) => (s.id === subId ? { ...s, done: !s.done } : s))
                };
              })
            }));
          }
        };

        return (
          <div className="fixed inset-0 z-50 bg-black/95 backdrop-blur-xl flex flex-col items-center justify-center p-6 text-center overflow-y-auto">
            {isFinanceMode ? (
              <>
                <div className={'w-20 h-20 rounded-3xl border flex items-center justify-center mb-3 ' + finCatObj.badge}>
                  <FinanceCategoryIcon categoryId={finCatId} className="w-10 h-10" />
                </div>
                <span className={'text-xs font-extrabold uppercase tracking-wider px-3 py-1 rounded-full border mb-2 ' + finCatObj.badge}>
                  Finanças • {finCatObj.label}
                </span>
              </>
            ) : isTaskMode ? (
              <>
                <div className="mb-3 flex items-center justify-center">
                  <PriorityEmblemIcon priority={prioId} size={76} />
                </div>
                <span className={'text-xs font-extrabold uppercase tracking-wider px-3 py-1 rounded-full border mb-2 ' + prioVisual.badge}>
                  {prioVisual.label}
                </span>
              </>
            ) : (
              <>
                <div className="w-24 h-24 rounded-full bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center mb-6 animate-bounce">
                  <BellRing className="w-12 h-12 text-emerald-400" />
                </div>
                {ringingAlarm.rotative && (
                  <span className="text-xs font-bold uppercase tracking-widest text-emerald-400 mb-2">
                    SEMANA {state.currentRotationWeek}
                  </span>
                )}
              </>
            )}

            <h2 className="text-5xl font-bold tabular-nums tracking-tight mb-3">
              {ringingAlarm.time}
            </h2>
            {isFinanceMode ? (
              <div className="w-full max-w-xs bg-zinc-900/95 border border-zinc-800 rounded-2xl p-4 mb-5 text-center space-y-1.5">
                <p className="text-zinc-100 font-bold text-base leading-snug">
                  {linkedFinance?.title || ringingAlarm.label}
                </p>
                {linkedFinance && (
                  <p className="text-xl font-extrabold tabular-nums text-emerald-300">
                    {formatBRL(linkedFinance.amount)}
                  </p>
                )}
                {linkedFinance?.dueDate && (
                  <p className="text-xs text-zinc-400 tabular-nums">
                    Vencimento: {linkedFinance.dueDate.split('-').reverse().join('/')}
                  </p>
                )}
              </div>
            ) : (
              ringingAlarm.label && (
                <p className="text-zinc-200 font-semibold text-base mb-4 max-w-xs">
                  {String(ringingAlarm.label).split(' — Fazer:')[0]}
                </p>
              )
            )}

            {isTaskMode && alarmSubs.length > 0 && (
              <div className="w-full max-w-xs bg-zinc-900/90 border border-zinc-800 rounded-2xl p-3.5 mb-5 text-left space-y-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 block">
                  Marcar o que já foi feito
                </span>
                {alarmSubs.map((sub) => (
                  <button
                    key={sub.id}
                    type="button"
                    onClick={() => toggleRingingSubtask(sub.id)}
                    className="w-full flex items-center gap-2.5 py-1 text-left"
                  >
                    <span className={'w-4 h-4 rounded border flex items-center justify-center shrink-0 transition ' + (
                      sub.done
                        ? 'bg-emerald-400 border-emerald-300 text-zinc-950'
                        : 'border-zinc-600 bg-zinc-950 text-transparent'
                    )}>
                      <Check className="w-3 h-3" />
                    </span>
                    <span className={'text-xs font-medium ' + (sub.done ? 'line-through text-zinc-500' : 'text-zinc-200')}>
                      {sub.text}
                    </span>
                  </button>
                ))}
              </div>
            )}

            <button
              onClick={() => applyMuteState(!soundMuted)}
              className="mb-5 px-4 py-2.5 rounded-xl bg-zinc-900 border border-zinc-800 text-xs font-semibold text-zinc-200 flex items-center gap-2 active:scale-95"
            >
              {soundMuted ? (
                <>
                  <VolumeX className="w-4 h-4 text-rose-400" />
                  <span>Som silenciado (toque para ativar)</span>
                </>
              ) : (
                <>
                  <Volume2 className="w-4 h-4 text-emerald-400" />
                  <span>Toque ativo (toque para silenciar)</span>
                </>
              )}
            </button>

            <button
              onClick={async () => {
                const sig = `${ringingAlarm.id || 'native'}|${ringingAlarm.time || ''}|${ringingAlarm.label || ''}`;
                setDismissedAlarmKey(sig);
                await dismissAlarmCompletely();
                if (isFinanceMode && linkedFinance) {
                  setState((prev) => {
                    const curFin = prev.finances || { totalBalance: 0, entries: [] };
                    return {
                      ...prev,
                      finances: {
                        ...curFin,
                        entries: (curFin.entries || []).map((en) =>
                          en.id === linkedFinance.id ? { ...en, paid: true, alarmEnabled: false } : en
                        )
                      }
                    };
                  });
                  triggerToast('Despesa marcada como PAGA');
                } else if (isTaskMode && linkedTodo && !linkedTodo.completed) {
                  handleToggleTodo(linkedTodo.id);
                } else {
                  addXp(ringingAlarm.xpReward || 50, isTaskMode ? 'Tarefa concluída' : 'Despertar pontual');
                }
                setRingingAlarm(null);
              }}
              className="w-full max-w-xs py-4 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-bold text-base transition active:scale-95"
            >
              {isFinanceMode
                ? 'PAGO'
                : isTaskMode
                  ? 'Tarefa concluída'
                  : `Confirmar Despertar (+${ringingAlarm.xpReward || 50} XP)`}
            </button>
            {isFinanceMode && (
              <button
                type="button"
                onClick={async () => {
                  const sig = `${ringingAlarm.id || 'native'}|${ringingAlarm.time || ''}|${ringingAlarm.label || ''}`;
                  setDismissedAlarmKey(sig);
                  await dismissAlarmCompletely();
                  if (linkedFinance) {
                    const snoozeDate = new Date(Date.now() + 30 * 60 * 1000);
                    const nextHH = String(snoozeDate.getHours()).padStart(2, '0');
                    const nextMM = String(snoozeDate.getMinutes()).padStart(2, '0');
                    const nextTimeStr = `${nextHH}:${nextMM}`;
                    setState((prev) => {
                      const curFin = prev.finances || { totalBalance: 0, entries: [] };
                      return {
                        ...prev,
                        finances: {
                          ...curFin,
                          entries: (curFin.entries || []).map((en) =>
                            en.id === linkedFinance.id
                              ? { ...en, alarmEnabled: true, alarmTime: nextTimeStr, paid: false }
                              : en
                          )
                        }
                      };
                    });
                    triggerToast(`Alarme adiado por 30 min (${nextTimeStr})`);
                  }
                  setRingingAlarm(null);
                }}
                className="w-full max-w-xs mt-3 py-4 rounded-2xl bg-zinc-900 hover:bg-zinc-800 border-2 border-amber-500/70 text-zinc-100 font-bold text-base transition active:scale-95"
              >
                Adiar 30 minutos
              </button>
            )}
          </div>
        );
      })()}

      {editingRoutineTemplateId && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-end sm:items-center justify-center p-3 overflow-y-auto">
          <div className={"w-full max-w-md " + (nightMode ? "bg-zinc-950" : "bg-[#171B24]") + " border border-zinc-800 rounded-3xl p-4 space-y-4 max-h-[90vh] overflow-y-auto shadow-2xl"}>
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-zinc-800">
              <div>
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-400 block">
                  Editor de Ficha
                </span>
                <h3 className="text-base font-extrabold text-zinc-100">Editar ficha de treino</h3>
              </div>
              <button
                type="button"
                onClick={closeEditRoutineTemplate}
                className="p-2 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-zinc-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2.5">
              <div>
                <label className="text-[11px] font-bold text-zinc-400 block mb-1">
                  Nome da ficha
                </label>
                <input
                  type="text"
                  maxLength={30} value={editTemplateName}
                  onChange={(e) => setEditTemplateName(e.target.value)}
                  placeholder="Ex: Full Body A, Push, Upper..."
                  className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-zinc-100 focus:outline-none focus:border-emerald-500/50"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold text-zinc-400 block mb-1">
                  Foco / Descrição
                </label>
                <input
                  type="text"
                  maxLength={40} value={editTemplateFocus}
                  onChange={(e) => setEditTemplateFocus(e.target.value)}
                  placeholder="Ex: Corpo todo • Heavy Duty"
                  className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-zinc-100 focus:outline-none focus:border-emerald-500/50"
                />
              </div>
            </div>

            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-zinc-200">
                  Exercícios do template ({editTemplateExercises.length})
                </span>
              </div>

              {editTemplateExercises.length === 0 ? (
                <p className="text-xs text-zinc-500 bg-zinc-900/60 border border-zinc-800/80 rounded-2xl p-3">
                  Nenhum exercício na ficha ainda. Adicione exercícios abaixo.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {editTemplateExercises.map((ex, idx) => (
                    <div
                      key={ex.id}
                      className="bg-zinc-900/90 border border-zinc-800 rounded-2xl p-3 space-y-2.5"
                    >
                      <div className="flex items-center gap-1.5">
                        <input
                          type="text"
                          maxLength={35} value={ex.name}
                          onChange={(e) =>
                            updateEditTemplateExerciseField(ex.id, 'name', e.target.value)
                          }
                          placeholder="Nome do exercício"
                          className="flex-1 min-w-0 bg-zinc-950 border border-zinc-800 rounded-lg px-2.5 py-1.5 text-xs font-bold text-zinc-100"
                        />
                        {(() => {
                          const availGroups = getAvailableMuscleGroups();
                          const isCustomGrp =
                            Boolean(editTplCustomMuscleIds[ex.id]) ||
                            (Boolean(ex.muscle) && !availGroups.includes(ex.muscle));
                          return (
                            <div className="relative w-28 shrink-0 flex items-center justify-between bg-zinc-950 border border-zinc-800 focus-within:border-emerald-500/50 rounded-lg px-2 py-1.5 text-[11px] text-zinc-200">
                              <span className={'truncate pr-1 ' + (ex.muscle || isCustomGrp ? 'text-zinc-200 font-medium' : 'text-zinc-400')}>
                                {isCustomGrp ? (ex.muscle || 'Personalizar') : (ex.muscle || 'Grupo')}
                              </span>
                              <ChevronDown className="w-3 h-3 text-zinc-400 shrink-0" />
                              <select
                                aria-label="Selecionar grupo muscular do exercício"
                                value={isCustomGrp ? '__custom__' : (ex.muscle || '')}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  if (val === '__custom__') {
                                    setEditTplCustomMuscleIds((prev) => ({ ...prev, [ex.id]: true }));
                                    updateEditTemplateExerciseField(ex.id, 'muscle', '');
                                  } else {
                                    setEditTplCustomMuscleIds((prev) => ({ ...prev, [ex.id]: false }));
                                    updateEditTemplateExerciseField(ex.id, 'muscle', val);
                                  }
                                }}
                                className="opacity-0 absolute inset-0 w-full h-full cursor-pointer"
                              >
                                <option value="" disabled hidden>Grupo muscular</option>
                                {availGroups.map((grp) => (
                                  <option key={'tpl_ex_grp_' + ex.id + '_' + grp} value={grp}>{grp}</option>
                                ))}
                                <option value="__custom__">Personalizar</option>
                              </select>
                            </div>
                          );
                        })()}
                        <button
                          type="button"
                          onClick={() => moveEditTemplateExercise(idx, -1)}
                          disabled={idx === 0}
                          title="Mover para cima"
                          className="p-1.5 rounded-lg bg-zinc-950 border border-zinc-800 text-zinc-400 hover:text-zinc-200 disabled:opacity-30"
                        >
                          <ChevronLeft className="w-3.5 h-3.5 rotate-90" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveEditTemplateExercise(idx, 1)}
                          disabled={idx === editTemplateExercises.length - 1}
                          title="Mover para baixo"
                          className="p-1.5 rounded-lg bg-zinc-950 border border-zinc-800 text-zinc-400 hover:text-zinc-200 disabled:opacity-30"
                        >
                          <ChevronRight className="w-3.5 h-3.5 rotate-90" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeEditTemplateExercise(ex.id)}
                          title="Remover exercício"
                          className="p-1.5 rounded-lg bg-zinc-950 border border-zinc-800 text-zinc-500 hover:text-rose-400"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      {(Boolean(editTplCustomMuscleIds[ex.id]) ||
                        (Boolean(ex.muscle) && !getAvailableMuscleGroups().includes(ex.muscle))) && (
                        <input
                          type="text"
                          maxLength={25}
                          value={ex.muscle}
                          onChange={(e) =>
                            updateEditTemplateExerciseField(ex.id, 'muscle', e.target.value)
                          }
                          placeholder="Digite o grupo muscular..."
                          className="w-full bg-zinc-950 border border-zinc-800 focus:border-emerald-500/50 rounded-lg px-2.5 py-1.5 text-[11px] text-zinc-200 focus:outline-none"
                        />
                      )}

                      <div className="space-y-1.5">
                        {ex.sets.map((s) => (
                          <div
                            key={s.id}
                            className="flex items-center gap-1.5 text-[11px] bg-zinc-950/90 border border-zinc-800/80 rounded-xl px-2 py-1.5"
                          >
                            <button
                              type="button"
                              onClick={() =>
                                updateEditTemplateSetField(
                                  ex.id,
                                  s.id,
                                  'type',
                                  s.type === 'AQ' ? 'SV' : 'AQ'
                                )
                              }
                              className={
                                'px-2 py-0.5 rounded-md font-extrabold text-[10px] ' +
                                (s.type === 'AQ'
                                  ? 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                                  : 'bg-indigo-500/15 text-indigo-300 border border-indigo-500/30')
                              }
                            >
                              {s.type}
                            </button>
                            <input
                              type="number"
                              min="0" max="999.9" value={s.weight}
                              onChange={(e) =>
                                updateEditTemplateSetField(ex.id, s.id, 'weight', e.target.value)
                              }
                              className="w-14 bg-zinc-900 border border-zinc-800 rounded-md px-1.5 py-0.5 text-center text-zinc-100 tabular-nums"
                            />
                            <span className="text-zinc-500">kg</span>
                            <input
                              type="number"
                              min="1" max="999" value={s.reps}
                              onChange={(e) =>
                                updateEditTemplateSetField(ex.id, s.id, 'reps', e.target.value)
                              }
                              className="w-12 bg-zinc-900 border border-zinc-800 rounded-md px-1.5 py-0.5 text-center text-zinc-100 tabular-nums"
                            />
                            <span className="text-zinc-500">reps</span>
                            <span className="text-zinc-500 ml-0.5">RIR</span>
                            <input
                              type="number"
                              min="0"
                              max="6"
                              value={s.rir}
                              onChange={(e) =>
                                updateEditTemplateSetField(ex.id, s.id, 'rir', e.target.value)
                              }
                              className="w-10 bg-zinc-900 border border-zinc-800 rounded-md px-1 py-0.5 text-center text-zinc-100 tabular-nums"
                            />
                            {ex.sets.length > 1 && (
                              <button
                                type="button"
                                onClick={() => removeEditTemplateSet(ex.id, s.id)}
                                className="ml-auto text-zinc-500 hover:text-rose-400 px-1"
                              >
                                ×
                              </button>
                            )}
                          </div>
                        ))}
                      </div>

                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => addEditTemplateSet(ex.id, 'AQ')}
                          className="flex-1 py-1 rounded-lg bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 text-[11px] font-semibold text-amber-300"
                        >
                          + Série AQ
                        </button>
                        <button
                          type="button"
                          onClick={() => addEditTemplateSet(ex.id, 'SV')}
                          className="flex-1 py-1 rounded-lg bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 text-[11px] font-semibold text-emerald-300"
                        >
                          + Série Válida
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-zinc-900/80 border border-zinc-800 rounded-2xl p-3 space-y-2.5">
              <span className="text-xs font-bold text-zinc-200 block">
                Adicionar exercícios ao template
              </span>

              {Array.isArray(state.userExercises) && state.userExercises.length > 0 && (
                <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto">
                  {state.userExercises.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => addSavedExerciseToEditTemplate(item)}
                      className="px-2.5 py-1 rounded-xl bg-zinc-950 hover:bg-emerald-500/15 border border-zinc-800 hover:border-emerald-500/40 text-[11px] text-zinc-200 font-medium transition"
                    >
                      + {item.name}
                    </button>
                  ))}
                </div>
              )}

              <div className="pt-2 border-t border-zinc-800/80 space-y-2">
                <span className="text-[11px] text-zinc-400 block">Ou criar novo exercício:</span>
                <div className="space-y-1.5">
                  <input
                    type="text"
                    placeholder="Nome do exercício"
                    maxLength={35} value={editTplNewExName}
                    onChange={(e) => setEditTplNewExName(e.target.value)}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-2.5 py-1.5 text-xs text-zinc-100"
                  />
                  <div className="relative w-full flex items-center justify-between bg-zinc-950 border border-zinc-800 focus-within:border-emerald-500/50 rounded-lg px-2.5 py-1.5 text-xs text-zinc-100">
                    <span className={'truncate pr-2 ' + ((editTplNewExMuscleCustomMode || editTplNewExMuscle) ? 'text-zinc-100 font-medium' : 'text-zinc-400')}>
                      {editTplNewExMuscleCustomMode ? 'Personalizar' : (editTplNewExMuscle || 'Selecionar grupo muscular')}
                    </span>
                    <ChevronDown className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                    <select
                      aria-label="Selecionar grupo muscular do novo exercício"
                      value={editTplNewExMuscleCustomMode ? '__custom__' : editTplNewExMuscle}
                      onChange={(e) => {
                        const val = e.target.value;
                        if (val === '__custom__') {
                          setEditTplNewExMuscleCustomMode(true);
                          setEditTplNewExMuscle('');
                        } else {
                          setEditTplNewExMuscleCustomMode(false);
                          setEditTplNewExMuscle(val);
                        }
                      }}
                      className="opacity-0 absolute inset-0 w-full h-full cursor-pointer"
                    >
                      <option value="" disabled hidden>Selecionar grupo muscular</option>
                      {getAvailableMuscleGroups().map((grp) => (
                        <option key={'tpl_new_grp_' + grp} value={grp}>{grp}</option>
                      ))}
                      <option value="__custom__">Personalizar</option>
                    </select>
                  </div>
                  {editTplNewExMuscleCustomMode && (
                    <input
                      type="text"
                      placeholder="Digite o grupo muscular..."
                      maxLength={25}
                      value={editTplNewExMuscle}
                      onChange={(e) => setEditTplNewExMuscle(e.target.value)}
                      className="w-full bg-zinc-950 border border-zinc-800 focus:border-emerald-500/50 rounded-lg px-2.5 py-1.5 text-xs text-zinc-100 focus:outline-none"
                    />
                  )}
                </div>
                <div className="flex gap-1.5 items-center">
                  <input
                    type="number"
                    min="0" max="999.9" value={editTplNewExWeight}
                    onChange={(e) => setEditTplNewExWeight(e.target.value)}
                    className="w-16 bg-zinc-950 border border-zinc-800 rounded-lg px-2 py-1 text-xs text-center text-zinc-100"
                  />
                  <span className="text-[10px] text-zinc-500">kg</span>
                  <input
                    type="number"
                    min="1" max="999" value={editTplNewExReps}
                    onChange={(e) => setEditTplNewExReps(e.target.value)}
                    className="w-16 bg-zinc-950 border border-zinc-800 rounded-lg px-2 py-1 text-xs text-center text-zinc-100"
                  />
                  <span className="text-[10px] text-zinc-500">reps</span>
                  <button
                    type="button"
                    onClick={addCustomExerciseToEditTemplate}
                    className="ml-auto px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-emerald-400 font-bold text-xs"
                  >
                    + Adicionar
                  </button>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                onClick={closeEditRoutineTemplate}
                className="py-2.5 px-3 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 font-bold text-xs transition"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={saveEditedRoutineTemplate}
                className="py-2.5 px-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-extrabold text-xs transition"
              >
                Salvar Alterações
              </button>
            </div>
          </div>
        </div>
      )}

      {showExerciseManagerModal && (
        <div
          onClick={() => setShowExerciseManagerModal(false)}
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-end sm:items-center justify-center p-3 overflow-y-auto"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={"w-full max-w-md " + (nightMode ? "bg-zinc-950" : "bg-[#171B24]") + " border border-zinc-800 rounded-3xl p-4 space-y-4 my-auto shadow-2xl"}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                  <Dumbbell className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-extrabold text-zinc-100">Banco de exercícios</h3>
                  <p className="text-[11px] text-zinc-400">
                    Crie e gerencie seu banco pessoal ({state.userExercises.length})
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowExerciseManagerModal(false)}
                title="Fechar"
                className="p-2 rounded-full bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-400 hover:text-zinc-100 transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="bg-zinc-900/80 border border-zinc-800/90 rounded-2xl p-3 space-y-2.5">
              <span className="text-xs font-bold text-zinc-200 block">
                Novo exercício no banco
              </span>
              <div className="space-y-2">
                <input
                  type="text"
                  placeholder="Nome do exercício (ex: Supino reto)"
                  maxLength={35} value={createExName}
                  onChange={(e) => setCreateExName(e.target.value)}
                  className="w-full bg-zinc-950 border border-zinc-800 focus:border-emerald-500/50 rounded-xl px-3 py-2 text-xs text-zinc-100 focus:outline-none"
                />
                <div className="relative w-full flex items-center justify-between bg-zinc-950 border border-zinc-800 focus-within:border-emerald-500/50 rounded-xl px-3 py-2 text-xs text-zinc-100">
                  <span className={'truncate pr-2 ' + ((createExMuscleCustomMode || createExMuscle) ? 'text-zinc-100 font-medium' : 'text-zinc-400')}>
                    {createExMuscleCustomMode ? 'Personalizar' : (createExMuscle || 'Selecionar grupo muscular')}
                  </span>
                  <ChevronDown className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                  <select
                    aria-label="Selecionar grupamento muscular"
                    value={createExMuscleCustomMode ? '__custom__' : createExMuscle}
                    onChange={(e) => {
                      const val = e.target.value;
                      if (val === '__custom__') {
                        setCreateExMuscleCustomMode(true);
                        setCreateExMuscle('');
                      } else {
                        setCreateExMuscleCustomMode(false);
                        setCreateExMuscle(val);
                      }
                    }}
                    className="opacity-0 absolute inset-0 w-full h-full cursor-pointer"
                  >
                    <option value="" disabled hidden>Selecionar grupo muscular</option>
                    {getAvailableMuscleGroups().map((grp) => (
                      <option key={'mgr_grp_' + grp} value={grp}>{grp}</option>
                    ))}
                    <option value="__custom__">Personalizar</option>
                  </select>
                </div>
              </div>
              {createExMuscleCustomMode && (
                <input
                  type="text"
                  placeholder="Digite o grupo ou região específica"
                  maxLength={25}
                  value={createExMuscle}
                  onChange={(e) => setCreateExMuscle(e.target.value)}
                  className="w-full bg-zinc-950 border border-emerald-500/40 rounded-xl px-3 py-2 text-xs text-zinc-100 placeholder:text-zinc-500 focus:outline-none"
                />
              )}
              <div className="flex flex-wrap gap-2 items-center">
                <input
                  type="number"
                  min="0" max="999.9" value={createExWeight}
                  onChange={(e) => setCreateExWeight(e.target.value)}
                  className="w-16 bg-zinc-950 border border-zinc-800 rounded-xl px-2 py-1.5 text-xs text-center text-zinc-100"
                />
                <span className="text-[11px] text-zinc-400">kg</span>
                <input
                  type="number"
                  min="1" max="999" value={createExReps}
                  onChange={(e) => setCreateExReps(e.target.value)}
                  className="w-16 bg-zinc-950 border border-zinc-800 rounded-xl px-2 py-1.5 text-xs text-center text-zinc-100"
                />
                <span className="text-[11px] text-zinc-400">reps</span>
              </div>
              <div className="flex flex-wrap gap-2 items-center pt-1 border-t border-zinc-800/70">
                <span className="text-[11px] text-zinc-400">Séries padrão:</span>
                <label className="inline-flex items-center gap-1 text-[11px] text-zinc-300">
                  <span>AQ</span>
                  <input
                    type="number"
                    min="0"
                    max="6"
                    value={createExWarmup}
                    onChange={(e) => setCreateExWarmup(e.target.value)}
                    className="w-12 bg-zinc-950 border border-zinc-800 rounded-lg px-1.5 py-1 text-xs text-center text-zinc-100"
                  />
                </label>
                <label className="inline-flex items-center gap-1 text-[11px] text-zinc-300">
                  <span>SV</span>
                  <input
                    type="number"
                    min="1"
                    max="10"
                    value={createExWorking}
                    onChange={(e) => setCreateExWorking(e.target.value)}
                    className="w-12 bg-zinc-950 border border-zinc-800 rounded-lg px-1.5 py-1 text-xs text-center text-zinc-100"
                  />
                </label>
                <label className="inline-flex items-center gap-1 text-[11px] text-zinc-300">
                  <span>RIR</span>
                  <input
                    type="number"
                    min="0"
                    max="5"
                    value={createExRir}
                    onChange={(e) => setCreateExRir(e.target.value)}
                    className="w-12 bg-zinc-950 border border-zinc-800 rounded-lg px-1.5 py-1 text-xs text-center text-zinc-100"
                  />
                </label>
                <button
                  type="button"
                  onClick={createSavedExercise}
                  className="ml-auto px-3.5 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-extrabold text-xs transition active:scale-95"
                >
                  + Criar
                </button>
              </div>
            </div>

            <div className="space-y-2">
              <span className="text-xs font-bold text-zinc-300 block">
                Exercícios salvos ({state.userExercises.length})
              </span>
              {state.userExercises.length > 0 ? (
                <div className="space-y-1.5 max-h-72 overflow-y-auto pr-0.5">
                  {state.userExercises.map((item) => {
                    const isEditingThis = editingSavedExId === item.id;
                    const aqCount = item.defaultWarmupSets !== undefined ? Number(item.defaultWarmupSets) : 1;
                    const svCount = item.defaultWorkingSets !== undefined ? Number(item.defaultWorkingSets) : 1;
                    const rirVal = item.defaultRir !== undefined ? Number(item.defaultRir) : 0;

                    if (isEditingThis) {
                      return (
                        <div
                          key={item.id}
                          className="bg-zinc-900 border border-emerald-500/35 rounded-2xl p-3 space-y-2.5"
                        >
                          <div className="flex gap-2">
                            <input
                              type="text"
                              maxLength={35} value={editSavedName}
                              onChange={(e) => setEditSavedName(e.target.value)}
                              placeholder="Nome do exercício"
                              className="flex-1 bg-zinc-950 border border-zinc-800 rounded-xl px-2.5 py-1.5 text-xs text-zinc-100"
                            />
                            <input
                              type="text"
                              maxLength={25} value={editSavedMuscle}
                              onChange={(e) => setEditSavedMuscle(e.target.value)}
                              placeholder="Grupo"
                              className="w-24 bg-zinc-950 border border-zinc-800 rounded-xl px-2 py-1.5 text-xs text-zinc-100"
                            />
                          </div>
                          <div className="flex flex-wrap gap-2 items-center">
                            <input
                              type="number"
                              min="0" max="999.9" value={editSavedWeight}
                              onChange={(e) => setEditSavedWeight(e.target.value)}
                              className="w-16 bg-zinc-950 border border-zinc-800 rounded-lg px-2 py-1 text-xs text-center text-zinc-100"
                            />
                            <span className="text-[11px] text-zinc-400">kg</span>
                            <input
                              type="number"
                              min="1" max="999" value={editSavedReps}
                              onChange={(e) => setEditSavedReps(e.target.value)}
                              className="w-16 bg-zinc-950 border border-zinc-800 rounded-lg px-2 py-1 text-xs text-center text-zinc-100"
                            />
                            <span className="text-[11px] text-zinc-400">reps</span>
                          </div>
                          <div className="flex flex-wrap gap-2 items-center pt-1 border-t border-zinc-800/80">
                            <label className="inline-flex items-center gap-1 text-[11px] text-zinc-300">
                              <span>AQ</span>
                              <input
                                type="number"
                                min="0"
                                max="6"
                                value={editSavedWarmup}
                                onChange={(e) => setEditSavedWarmup(e.target.value)}
                                className="w-11 bg-zinc-950 border border-zinc-800 rounded-lg px-1.5 py-1 text-xs text-center text-zinc-100"
                              />
                            </label>
                            <label className="inline-flex items-center gap-1 text-[11px] text-zinc-300">
                              <span>SV</span>
                              <input
                                type="number"
                                min="1"
                                max="10"
                                value={editSavedWorking}
                                onChange={(e) => setEditSavedWorking(e.target.value)}
                                className="w-11 bg-zinc-950 border border-zinc-800 rounded-lg px-1.5 py-1 text-xs text-center text-zinc-100"
                              />
                            </label>
                            <label className="inline-flex items-center gap-1 text-[11px] text-zinc-300">
                              <span>RIR</span>
                              <input
                                type="number"
                                min="0"
                                max="5"
                                value={editSavedRir}
                                onChange={(e) => setEditSavedRir(e.target.value)}
                                className="w-11 bg-zinc-950 border border-zinc-800 rounded-lg px-1.5 py-1 text-xs text-center text-zinc-100"
                              />
                            </label>
                            <div className="ml-auto flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={cancelEditSavedExercise}
                                className="px-2.5 py-1 rounded-xl bg-zinc-950 border border-zinc-800 text-zinc-300 text-xs font-semibold"
                              >
                                Cancelar
                              </button>
                              <button
                                type="button"
                                onClick={() => saveEditedSavedExercise(item.id)}
                                className="px-3 py-1 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 text-xs font-extrabold"
                              >
                                Salvar
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    }

                    return (
                      <div
                        key={item.id}
                        className="flex items-center justify-between gap-2 bg-zinc-900/75 border border-zinc-800/90 rounded-2xl px-3 py-2.5"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-bold text-zinc-100 truncate">{item.name}</p>
                          <p className="text-[11px] text-zinc-400">
                            {item.muscle || 'Geral'} • {Number(item.defaultWeight) || 0} kg × {Number(item.defaultReps) || 0} reps • {aqCount} AQ + {svCount} SV (RIR {rirVal})
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => beginEditSavedExercise(item)}
                            title={`Editar ${item.name}`}
                            className="p-2 rounded-xl bg-zinc-950 hover:bg-emerald-500/15 border border-zinc-800 hover:border-emerald-500/40 text-zinc-400 hover:text-emerald-300 transition active:scale-95"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteSavedExercise(item.id)}
                            title={`Apagar ${item.name}`}
                            className="p-2 rounded-xl bg-zinc-950 hover:bg-rose-500/15 border border-zinc-800 hover:border-rose-500/40 text-zinc-400 hover:text-rose-400 transition active:scale-95"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="text-xs text-zinc-500 bg-zinc-900/40 border border-zinc-800/60 rounded-2xl p-3 text-center">
                  Nenhum exercício criado ainda. Use o formulário acima para cadastrar seus exercícios.
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {foodSearchOpen && (() => {
        const userFoods = Array.isArray(state.customFoods100g) ? state.customFoods100g : [];
        const allFoods = [...userFoods, ...COMMON_FOODS_100G];
        const qNorm = normalizeSearchText(foodSearchQuery);
        const filteredFoods = qNorm
          ? allFoods.filter((f) => normalizeSearchText(`${f.name} ${f.group || ''} ${f.kcalPer100g}`).includes(qNorm))
          : allFoods;

        return (
          <div
            onClick={() => setFoodSearchOpen(false)}
            className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-start sm:items-center justify-center p-3 pt-6 overflow-y-auto"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className={"w-full max-w-md " + (nightMode ? "bg-zinc-950" : "bg-[#171B24]") + " border border-zinc-800 rounded-3xl p-4 space-y-3 my-auto shadow-2xl"}
            >
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-extrabold text-zinc-100">Buscar alimentos (por 100g)</h3>
                  <p className="text-[11px] text-zinc-400">
                    Toque para preencher peso e kcal/100g no registro rápido
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setFoodSearchOpen(false)}
                  title="Fechar"
                  className="p-2 rounded-full bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-400 hover:text-zinc-100 transition"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="flex items-center gap-2">
                <div className="flex-1 min-w-0 flex items-center gap-2 bg-zinc-900 border border-zinc-800 focus-within:border-orange-500/60 rounded-2xl px-3 py-2">
                  <Search className="w-4 h-4 text-orange-400 shrink-0" />
                  <input
                    type="text"
                    autoFocus
                    placeholder="Ex: arroz, frango, aveia..."
                    maxLength={35}
                    value={foodSearchQuery}
                    onChange={(e) => setFoodSearchQuery(e.target.value.slice(0, 35))}
                    className="w-full min-w-0 bg-transparent text-xs text-zinc-100 focus:outline-none"
                  />
                  {foodSearchQuery && (
                    <button
                      type="button"
                      onClick={() => setFoodSearchQuery('')}
                      className="text-[10px] font-bold text-zinc-400 hover:text-zinc-200 shrink-0"
                    >
                      Limpar
                    </button>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (foodSearchQuery.trim() && !newFoodName.trim()) {
                      setNewFoodName(foodSearchQuery.trim());
                    }
                    setFoodCreatorOpen(true);
                  }}
                  className="px-3 py-2 rounded-2xl bg-orange-500 hover:bg-orange-400 text-zinc-950 font-extrabold text-xs transition active:scale-95 shrink-0"
                >
                  Novo alimento
                </button>
              </div>

              <div className="space-y-1.5 max-h-80 overflow-y-auto pr-0.5">
                {filteredFoods.length > 0 ? (
                  filteredFoods.map((fd) => (
                    <div
                      key={fd.id}
                      onClick={() => handleSelectFoodFromSearch(fd)}
                      className="flex items-center justify-between gap-2 bg-zinc-900/80 hover:bg-zinc-900 border border-zinc-800 hover:border-orange-500/40 rounded-2xl px-3 py-2.5 cursor-pointer transition"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-bold text-zinc-100 truncate">{fd.name}</p>
                        <p className="text-[10px] text-zinc-400 tabular-nums">
                          {fd.group || 'Alimento'} • Padrão {fd.defaultGrams || 100} g
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className="px-2.5 py-1 rounded-full bg-orange-500/15 border border-orange-500/35 text-orange-300 text-[11px] font-extrabold tabular-nums">
                          {fd.kcalPer100g} kcal/100g
                        </span>
                        {String(fd.id).startsWith('cfood-') && (
                          <button
                            type="button"
                            onClick={(ev) => {
                              ev.stopPropagation();
                              handleDeleteCustomFood100g(fd.id);
                            }}
                            title="Apagar alimento criado"
                            className="p-1.5 rounded-full bg-zinc-950 hover:bg-rose-500/15 border border-zinc-800 text-zinc-400 hover:text-rose-400 transition"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="text-xs text-zinc-500 text-center py-4 break-words px-2">
                    Nenhum alimento encontrado para "{foodSearchQuery}".
                  </p>
                )}
              </div>
            </div>
          </div>
        );
      })()}

      {gamesOpen && (
        <GamesErrorBoundary nightMode={nightMode} onClose={() => { setActiveGame(null); setGamesOpen(false); }}>
          <GamesHubModal
            activeGame={activeGame}
            onSelectGame={setActiveGame}
            onClose={() => { setActiveGame(null); setGamesOpen(false); }}
            nightMode={nightMode}
          />
        </GamesErrorBoundary>
      )}

      {calendarOpen && (() => {
        const MONTH_NAMES = [
          'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
          'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
        ];
        const WEEKDAYS_MINI = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];
        const { year, month } = calendarViewMonth;
        const firstDayOfWeek = new Date(year, month, 1).getDay();
        const daysInMonth = new Date(year, month + 1, 0).getDate();
        const todayStr = getTodayKey();

        const pad2 = (n) => String(n).padStart(2, '0');
        const makeDateKey = (y, m, d) => `${y}-${pad2(m + 1)}-${pad2(d)}`;

        const todosList = Array.isArray(state.todos) ? state.todos : [];
        const alarmsList = Array.isArray(state.alarms) ? state.alarms : [];
        const finEntries = Array.isArray(state.finances?.entries) ? state.finances.entries : [];
        const subsList = Array.isArray(state.subscriptions) ? state.subscriptions : [];
        const wLogs = Array.isArray(state.workoutLogs) ? state.workoutLogs : [];
        const calEventsList = Array.isArray(state.calendarEvents) ? state.calendarEvents : [];
        const routinesList = Array.isArray(state.routines) ? state.routines : [];
        const cardioList = Array.isArray(state.cardioLogs) ? state.cardioLogs : [];
        const rotWeek = state.currentRotationWeek || 'A';

        const getDayData = (dateKey) => {
          const parts = dateKey.split('-');
          const dNum = parseInt(parts[2], 10) || 1;
          const dObj = new Date(parseInt(parts[0], 10), (parseInt(parts[1], 10) || 1) - 1, dNum);
          const dow = dObj.getDay();

          const bdayInfo = getBirthdayInfoForDate(state.profile, dateKey);
          const birthdayVirtualEvents = bdayInfo
            ? [
                {
                  id: 'bday_' + dateKey,
                  date: dateKey,
                  title: bdayInfo.title,
                  time: '11:00',
                  note:
                    bdayInfo.turningAge !== null && bdayInfo.turningAge > 0
                      ? `Completando ${bdayInfo.turningAge} anos • Sincronizado do Perfil`
                      : 'Sincronizado automaticamente do Perfil',
                  isBirthdayAuto: true
                }
              ]
            : [];
          const dayEvents = [
            ...birthdayVirtualEvents,
            ...calEventsList.filter((ev) => ev && ev.date === dateKey)
          ];
          const dayTodos = todosList.filter((t) => t && t.dueDate === dateKey);

          const dayAlarms = alarmsList.filter((al) => {
            if (!al) return false;
            if (al.linkedEventId) return false; // o lembrete aparece no próprio evento
            if (al.scheduleMode === 'calendar') {
              return Array.isArray(al.specificDates) && al.specificDates.includes(dateKey);
            }
            if (al.rotative) {
              const targetDays = rotWeek === 'B' ? al.weekBDays : al.weekADays;
              return Array.isArray(targetDays) && targetDays.includes(dow);
            }
            return Array.isArray(al.weekADays) && al.weekADays.includes(dow);
          });

          const dayFinances = finEntries.filter((f) => {
            if (!f) return false;
            if (f.dueDate === dateKey) return true;
            if (f.date === dateKey) return true;
            if (f.createdAt) {
              try {
                return getTodayKey(new Date(f.createdAt)) === dateKey;
              } catch (e) {
                return false;
              }
            }
            return false;
          });

          const daysInThisMonth = new Date(dObj.getFullYear(), dObj.getMonth() + 1, 0).getDate();
          const daySubs = subsList.filter(
            (s) => s && s.active !== false && Math.min(Number(s.billingDay) || 0, daysInThisMonth) === dNum
          );
          const dayWorkouts = getWorkoutLogsForDate(wLogs, dateKey);
          const dayCardio = getCardioLogsForDate(cardioList, dateKey);
          // Treino planejado que ainda não foi feito (os feitos já aparecem em dayWorkouts).
          const dayPlanned = getPlannedRoutinesForDate(routinesList, dateKey)
            .filter((rt) => !isRoutineDoneInLogs(rt, dayWorkouts))
            .map((rt) => ({
              routine: rt,
              status: dateKey < todayStr ? 'missed' : dateKey === todayStr ? 'today' : 'planned'
            }));

          return { dayEvents, dayTodos, dayAlarms, dayFinances, daySubs, dayWorkouts, dayCardio, dayPlanned };
        };

        const handleCreateCalendarEvent = (e) => {
          if (e && e.preventDefault) e.preventDefault();
          const cleanTitle = String(calendarEventTitle || '').trim().slice(0, 40);
          if (!cleanTitle) {
            triggerToast('Digite um título para o evento');
            return;
          }
          const rawTime = String(calendarEventTime || '').trim().slice(0, 5);
          const validTime = /^([01]\d|2[0-3]):[0-5]\d$/.test(rawTime) ? rawTime : '';
          const cleanNote = String(calendarEventNote || '').trim().slice(0, 90);

          const newEvent = {
            id: 'cev_' + Date.now() + '_' + randSuffix(6),
            date: calendarSelectedDate,
            title: cleanTitle,
            time: validTime,
            note: cleanNote
          };

          setState((prev) => ({
            ...prev,
            calendarEvents: [newEvent, ...(Array.isArray(prev.calendarEvents) ? prev.calendarEvents : [])]
          }));
          setCalendarEventTitle('');
          setCalendarEventTime('09:00');
          setCalendarEventNote('');
          setCalendarEventFormOpen(false);
          triggerToast('Evento adicionado ao calendário');
        };

        const handleDeleteCalendarEvent = (evId) => {
          setState((prev) => ({
            ...prev,
            calendarEvents: (Array.isArray(prev.calendarEvents) ? prev.calendarEvents : []).filter((x) => x.id !== evId),
            // o lembrete vinculado some junto com o evento
            alarms: (Array.isArray(prev.alarms) ? prev.alarms : []).filter((a) => !a || a.linkedEventId !== evId)
          }));
          triggerToast('Evento removido');
        };

        const getEventReminder = (evId) => alarmsList.find((a) => a && a.linkedEventId === evId) || null;

        // Evento com horário → alarme de data específica (mesmo mecanismo das tarefas).
        const handleToggleEventReminder = (ev) => {
          if (!ev || ev.isBirthdayAuto) return;
          if (getEventReminder(ev.id)) {
            setState((prev) => ({
              ...prev,
              alarms: (Array.isArray(prev.alarms) ? prev.alarms : []).filter((a) => !a || a.linkedEventId !== ev.id)
            }));
            triggerToast('Lembrete removido');
            return;
          }
          if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(String(ev.time || ''))) {
            triggerToast('Defina um horário no evento para criar o lembrete');
            return;
          }
          const [ey, em, ed] = String(ev.date).split('-').map(Number);
          const [eh, emin] = String(ev.time).split(':').map(Number);
          if (new Date(ey, em - 1, ed, eh, emin, 0, 0).getTime() <= Date.now()) {
            triggerToast('Esse horário já passou');
            return;
          }
          const conflict = findAlarmSlotConflict({
            dateKey: ev.date,
            timeHHMM: ev.time,
            weekType: rotWeek,
            alarmsList,
            todosList,
            financesEntries: finEntries
          });
          if (conflict) {
            triggerToast(formatAlarmConflictMessage(conflict));
            return;
          }
          const evDow = new Date(ey, em - 1, ed).getDay();
          setState((prev) => {
            const cur = Array.isArray(prev.alarms) ? prev.alarms : [];
            return {
              ...prev,
              alarms: [
                ...cur,
                {
                  id: 'al_ev_' + ev.id,
                  notiId: uniqueNotiId(cur.map((a) => a.notiId), 5000, 9000),
                  linkedEventId: ev.id,
                  label: String(ev.title || 'Evento').slice(0, 40),
                  time: ev.time,
                  enabled: true,
                  scheduleMode: 'calendar',
                  rotative: false,
                  weekADays: [evDow],
                  weekBDays: [evDow],
                  specificDates: [ev.date],
                  xpReward: 10
                }
              ]
            };
          });
          triggerToast('Lembrete criado para ' + ev.time);
        };

        // Primeiro horário livre (de 5 em 5 min) a partir de startHHMM, respeitando o bloqueio de conflitos.
        const findFreeReminderTime = (dateKey, startHHMM, ignoreFinanceId = null) => {
          let [h, m] = String(startHHMM).split(':').map(Number);
          for (let i = 0; i < 24; i += 1) {
            const t = pad2(h) + ':' + pad2(m);
            const c = findAlarmSlotConflict({
              dateKey,
              timeHHMM: t,
              weekType: rotWeek,
              alarmsList,
              todosList,
              financesEntries: finEntries,
              ignoreFinanceId
            });
            if (!c) return t;
            m += 5;
            if (m >= 60) {
              m -= 60;
              h = (h + 1) % 24;
            }
          }
          return null;
        };

        const isFinanceDayBefore = (f) => Boolean(f && f.alarmEnabled && f.alarmAdvance === '1_day_before');

        // Despesa com vencimento → aviso na véspera (usa o alarme que a própria despesa já suporta).
        const handleToggleFinanceReminder = (f) => {
          if (!f) return;
          if (isFinanceDayBefore(f)) {
            setState((prev) => ({
              ...prev,
              finances: {
                ...prev.finances,
                entries: (prev.finances?.entries || []).map((en) =>
                  en.id === f.id ? { ...en, alarmEnabled: false } : en
                )
              }
            }));
            triggerToast('Aviso removido');
            return;
          }
          if (!/^\d{4}-\d{2}-\d{2}$/.test(String(f.dueDate || ''))) {
            triggerToast('Defina um vencimento na despesa para criar o aviso');
            return;
          }
          const trigKey = getFinanceAlarmTriggerDateKey({ ...f, alarmAdvance: '1_day_before' });
          const startAt = /^\d{2}:\d{2}$/.test(String(f.alarmTime || '')) ? f.alarmTime : '09:00';
          const freeTime = findFreeReminderTime(trigKey, startAt, f.id);
          if (!freeTime) {
            triggerToast('Sem horário livre para o aviso nesse dia');
            return;
          }
          const [ty, tm, td] = trigKey.split('-').map(Number);
          const [th, tmin] = freeTime.split(':').map(Number);
          if (new Date(ty, tm - 1, td, th, tmin, 0, 0).getTime() <= Date.now() && !f.recurring) {
            triggerToast('O horário do aviso na véspera já passou');
            return;
          }
          setState((prev) => ({
            ...prev,
            finances: {
              ...prev.finances,
              entries: (prev.finances?.entries || []).map((en) =>
                en.id === f.id ? { ...en, alarmEnabled: true, alarmAdvance: '1_day_before', alarmTime: freeTime } : en
              )
            }
          }));
          triggerToast(`Aviso na véspera: ${trigKey.split('-').reverse().slice(0, 2).join('/')} às ${freeTime}`);
        };

        // Assinatura → aviso às 09:00 do dia anterior à cobrança.
        const handleToggleSubReminder = (sb) => {
          if (!sb) return;
          const next = !sb.remindDayBefore;
          setState((prev) => ({
            ...prev,
            subscriptions: (Array.isArray(prev.subscriptions) ? prev.subscriptions : []).map((x) =>
              x && x.id === sb.id ? { ...x, remindDayBefore: next } : x
            )
          }));
          triggerToast(next ? 'Aviso na véspera ativado (09:00)' : 'Aviso removido');
        };

        const handleToggleTrainingAdjust = () => {
          setState((prev) => {
            const cur = getTrainingDayAdjust(prev);
            return { ...prev, trainingDayAdjust: { ...cur, enabled: !cur.enabled } };
          });
        };

        // Resumo do dia: tudo que o app guarda sobre a data, num só lugar.
        const buildDaySummary = (dk, data) => {
          const isToday = dk === todayStr;
          const hist = state.dayHistory && typeof state.dayHistory === 'object' ? state.dayHistory[dk] : null;
          const tiles = [];

          const sleepLog = (Array.isArray(state.sleepTracker?.logs) ? state.sleepTracker.logs : []).find(
            (l) => l && l.dateKey === dk
          );
          const sleepQ = { excelente: 'Excelente', boa: 'Boa', regular: 'Regular', ruim: 'Baixa' };
          tiles.push({
            key: 'sleep',
            label: 'Sono',
            value: sleepLog ? formatSleepMinutes(sleepLog.durationMinutes || 0) : '—',
            sub: sleepLog ? `${sleepLog.bedTime || ''} → ${sleepLog.wakeTime || ''} • ${sleepQ[sleepLog.quality] || 'Boa'}` : 'sem registro',
            action: 'sleep'
          });

          const doneNames = data.dayWorkouts.map((w) => w.routineName || 'Treino');
          const cardioMin = data.dayCardio.reduce((a, c) => a + (Number(c.durationMin) || 0), 0);
          let trainValue = 'Descanso';
          let trainSub = 'nada planejado';
          if (doneNames.length > 0 || data.dayCardio.length > 0) {
            trainValue = 'Feito';
            trainSub = [doneNames.join(', '), cardioMin > 0 ? `cárdio ${cardioMin} min` : ''].filter(Boolean).join(' • ');
          } else if (data.dayPlanned.length > 0) {
            const names = data.dayPlanned.map((p) => p.routine.name).join(', ');
            trainValue = dk < todayStr ? 'Não feito' : 'Planejado';
            trainSub = names;
          }
          tiles.push({ key: 'train', label: 'Treino', value: trainValue, sub: trainSub });

          const diaryCount = (Array.isArray(state.diaryEntries) ? state.diaryEntries : []).filter(
            (d) => d && d.dateKey === dk
          ).length;
          tiles.push({
            key: 'diary',
            label: 'Diário',
            value: diaryCount > 0 ? `${diaryCount} ${diaryCount === 1 ? 'registro' : 'registros'}` : '—',
            sub: diaryCount > 0 ? 'escrito neste dia' : 'sem registro'
          });

          const waterMl = isToday ? totalWaterMl : hist ? Number(hist.waterMl) || 0 : null;
          const waterGoalDay = isToday ? waterGoalEffective : hist ? Number(hist.waterGoal) || 0 : 0;
          tiles.push({
            key: 'water',
            label: 'Água',
            value: waterMl === null ? '—' : `${waterMl} ml`,
            sub: waterMl === null ? 'sem registro' : `meta ${waterGoalDay} ml • ${Math.min(999, Math.round((waterMl / Math.max(1, waterGoalDay)) * 100))}%`
          });

          const kcalDay = isToday ? totalCaloriesToday : hist ? Number(hist.kcal) || 0 : null;
          const kcalGoalDay = isToday ? calorieGoalSafe : hist ? Number(hist.kcalGoal) || 0 : 0;
          tiles.push({
            key: 'kcal',
            label: 'Calorias',
            value: kcalDay === null ? '—' : `${kcalDay} kcal`,
            sub: kcalDay === null ? 'sem registro' : `meta ${kcalGoalDay} kcal • ${Math.min(999, Math.round((kcalDay / Math.max(1, kcalGoalDay)) * 100))}%`
          });

          const jf = state.intermittentFasting || {};
          const fastDone = Array.isArray(jf.completedDates) && jf.completedDates.includes(dk);
          const fastingNow = isToday && jf.isFasting;
          tiles.push({
            key: 'fast',
            label: 'Jejum',
            value: fastingNow ? 'Em andamento' : fastDone ? 'Concluído' : '—',
            sub: fastingNow || fastDone ? 'jejum intermitente' : 'sem registro'
          });

          const stepsHist = state.stepsHistory && typeof state.stepsHistory === 'object' ? state.stepsHistory : {};
          const stepsDay = isToday ? Number(state.steps) || 0 : Number(stepsHist[dk]) || 0;
          const stepsGoalDay = Math.max(1, Number(state.stepsGoal) || 8000);
          tiles.push({
            key: 'steps',
            label: 'Passos',
            value: stepsDay > 0 ? stepsDay.toLocaleString('pt-BR') : '—',
            sub: stepsDay > 0 ? `meta ${stepsGoalDay.toLocaleString('pt-BR')} • ${Math.round((stepsDay / stepsGoalDay) * 100)}%` : 'sem registro'
          });
          return tiles;
        };

        const selectedData = getDayData(calendarSelectedDate);
        const selParts = calendarSelectedDate.split('-');
        const selLabel = selParts.length === 3
          ? `${selParts[2]}/${selParts[1]}/${selParts[0]}`
          : calendarSelectedDate;

        const showEvents = calendarFilter === 'all' || calendarFilter === 'events';
        const showTodos = calendarFilter === 'all' || calendarFilter === 'todos';
        const showAlarms = calendarFilter === 'all' || calendarFilter === 'alarms';
        const showFinances = calendarFilter === 'all' || calendarFilter === 'finances';
        const showWorkouts = calendarFilter === 'all' || calendarFilter === 'workouts';

        const visibleCount =
          (showEvents ? selectedData.dayEvents.length : 0) +
          (showTodos ? selectedData.dayTodos.length : 0) +
          (showAlarms ? selectedData.dayAlarms.length : 0) +
          (showFinances ? selectedData.dayFinances.length + selectedData.daySubs.length : 0) +
          (showWorkouts ? selectedData.dayWorkouts.length + selectedData.dayCardio.length + selectedData.dayPlanned.length : 0);

        const cells = [];
        for (let i = 0; i < firstDayOfWeek; i++) cells.push(null);
        for (let d = 1; d <= daysInMonth; d++) cells.push(d);

        const changeMonth = (delta) => {
          const next = new Date(year, month + delta, 1);
          setCalendarViewMonth({ year: next.getFullYear(), month: next.getMonth() });
        };

        return (
          <div className={"fixed inset-0 z-50 flex flex-col transition-colors " + (nightMode ? "bg-[#09090B]" : "bg-[#12151C]")}>
            <div className={"w-full max-w-md mx-auto h-full flex flex-col sm:border-x sm:border-zinc-900 overflow-hidden transition-colors " + (nightMode ? "bg-[#09090B]" : "bg-[#12151C]")}>
              <div className="flex items-center justify-between gap-2 px-4 py-3 border-b border-zinc-800/80 bg-zinc-900/60 shrink-0">
                <div className="flex items-center gap-2 min-w-0">
                  <div className="w-8 h-8 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 flex items-center justify-center shrink-0">
                    <Calendar className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm font-extrabold text-zinc-100 leading-tight">Calendário</h3>
                    <p className="text-[10px] text-zinc-400 truncate">
                      Eventos, tarefas, alarmes, finanças e treinos
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      const now = new Date();
                      setCalendarSelectedDate(todayStr);
                      setCalendarViewMonth({ year: now.getFullYear(), month: now.getMonth() });
                      setCalendarMonthYearPickerOpen(false);
                      setCalendarEventFormOpen(false);
                    }}
                    className="px-2.5 py-1.5 rounded-xl bg-zinc-900 border border-zinc-800 text-[11px] font-bold text-emerald-400 hover:border-emerald-500/40 transition whitespace-nowrap shrink-0"
                  >
                    Hoje
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setCalendarMonthYearPickerOpen(false);
                      setCalendarEventFormOpen(false);
                      setCalendarOpen(false);
                    }}
                    title="Fechar calendário"
                    className="p-1.5 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-zinc-100 transition shrink-0"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="px-4 pt-3 pb-2 flex items-center gap-1.5 overflow-x-auto shrink-0">
                {[
                  { id: 'all', label: 'Tudo' },
                  { id: 'events', label: 'Eventos' },
                  { id: 'todos', label: 'Tarefas' },
                  { id: 'alarms', label: 'Alarmes' },
                  { id: 'finances', label: 'Finanças' },
                  { id: 'workouts', label: 'Treinos' }
                ].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setCalendarFilter(f.id)}
                    className={'px-2.5 py-1.5 rounded-full text-[11px] font-bold border whitespace-nowrap shrink-0 transition ' + (
                      calendarFilter === f.id
                        ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                        : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-zinc-200'
                    )}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              <div className="flex-1 overflow-y-auto px-4 pb-6 space-y-4">
                <div className="bg-zinc-900/60 border border-zinc-800/80 rounded-3xl p-3.5 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setCalendarMonthYearPickerOpen(false);
                        changeMonth(-1);
                      }}
                      title="Mês anterior"
                      className="p-1.5 rounded-xl bg-zinc-950 border border-zinc-800 text-zinc-300 hover:text-emerald-400 transition shrink-0"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setCalendarMonthYearPickerOpen((prev) => {
                          const nextOpen = !prev;
                          if (nextOpen) {
                            setCalendarPickerDraft({ year, month });
                          }
                          return nextOpen;
                        });
                      }}
                      title="Escolher mês e ano rapidamente"
                      className={
                        'px-3 py-1.5 rounded-xl border text-xs font-extrabold tracking-wide flex items-center gap-1.5 transition ' +
                        (calendarMonthYearPickerOpen
                          ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                          : 'bg-zinc-950/70 border-zinc-800/80 text-zinc-100 hover:border-emerald-500/40 hover:text-emerald-300')
                      }
                    >
                      <span>
                        {calendarMonthYearPickerOpen
                          ? `${MONTH_NAMES[calendarPickerDraft.month]} ${calendarPickerDraft.year}`
                          : `${MONTH_NAMES[month]} ${year}`}
                      </span>
                      <ChevronDown
                        className={
                          'w-3.5 h-3.5 text-zinc-400 transition-transform ' +
                          (calendarMonthYearPickerOpen ? 'rotate-180 text-emerald-300' : '')
                        }
                      />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setCalendarMonthYearPickerOpen(false);
                        changeMonth(1);
                      }}
                      title="Próximo mês"
                      className="p-1.5 rounded-xl bg-zinc-950 border border-zinc-800 text-zinc-300 hover:text-emerald-400 transition shrink-0"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>

                  {calendarMonthYearPickerOpen ? (() => {
                    const currentYear = new Date().getFullYear();
                    const maxYear = currentYear + 74;
                    const minYear = currentYear - 76;
                    const yearsList = [];
                    for (let y = maxYear; y >= minYear; y--) {
                      yearsList.push(y);
                    }
                    const SHORT_MONTHS = [
                      'Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun',
                      'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'
                    ];
                    return (
                      <div className="space-y-3 pt-1">
                        <div>
                          <div className="flex items-center justify-between gap-2 mb-1.5">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                              Ano ({minYear}–{maxYear})
                            </span>
                            <div className="flex items-center gap-1.5">
                              {calendarPickerDraft.year !== currentYear && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setCalendarPickerDraft((prev) => ({ ...prev, year: currentYear }));
                                    requestAnimationFrame(() => {
                                      const container = calendarYearGridRef.current;
                                      const targetBtn = container?.querySelector(`[data-year-val="${currentYear}"]`);
                                      if (targetBtn && typeof targetBtn.scrollIntoView === 'function') {
                                        targetBtn.scrollIntoView({ block: 'center', behavior: 'smooth' });
                                      }
                                    });
                                  }}
                                  className="px-2 py-0.5 rounded-lg bg-zinc-900 border border-zinc-700 text-[10px] font-bold text-emerald-300 hover:border-emerald-500/40 transition"
                                >
                                  Ano atual ({currentYear})
                                </button>
                              )}
                              <span className="text-[11px] font-extrabold text-emerald-300 tabular-nums">
                                {calendarPickerDraft.year}
                              </span>
                            </div>
                          </div>
                          <div
                            ref={calendarYearGridRef}
                            className="max-h-36 overflow-y-auto grid grid-cols-4 gap-1.5 pr-0.5"
                          >
                            {yearsList.map((yr) => {
                              const activeYr = yr === calendarPickerDraft.year;
                              return (
                                <button
                                  key={'cal_yr_' + yr}
                                  type="button"
                                  data-year-val={yr}
                                  data-active-year={activeYr ? 'true' : undefined}
                                  onClick={() =>
                                    setCalendarPickerDraft((prev) => ({ ...prev, year: yr }))
                                  }
                                  className={
                                    'py-2 rounded-xl text-xs font-bold tabular-nums border transition ' +
                                    (activeYr
                                      ? 'bg-emerald-500 text-zinc-950 border-emerald-400 font-extrabold'
                                      : 'bg-zinc-950/70 border-zinc-800/80 text-zinc-300 hover:border-zinc-700')
                                  }
                                >
                                  {yr}
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        <div className="pt-2 border-t border-zinc-800/70">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 block mb-1.5">
                            Mês
                          </span>
                          <div className="grid grid-cols-4 gap-1.5">
                            {SHORT_MONTHS.map((mLabel, mIdx) => {
                              const activeM = mIdx === calendarPickerDraft.month;
                              return (
                                <button
                                  key={'cal_mo_' + mIdx}
                                  type="button"
                                  onClick={() =>
                                    setCalendarPickerDraft((prev) => ({ ...prev, month: mIdx }))
                                  }
                                  className={
                                    'py-2 rounded-xl text-xs font-bold border transition ' +
                                    (activeM
                                      ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300 font-extrabold'
                                      : 'bg-zinc-950/70 border-zinc-800/80 text-zinc-300 hover:border-zinc-700')
                                  }
                                >
                                  {mLabel}
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        <div className="flex items-center justify-between gap-2 pt-2 border-t border-zinc-800/70">
                          <span className="text-[10px] text-zinc-400 truncate tabular-nums">
                            {SHORT_MONTHS[month]}/{year} →{' '}
                            <strong className="text-emerald-300 font-bold">
                              {SHORT_MONTHS[calendarPickerDraft.month]}/{calendarPickerDraft.year}
                            </strong>
                          </span>
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => setCalendarMonthYearPickerOpen(false)}
                              className="px-3 py-1.5 rounded-xl bg-zinc-950 border border-zinc-800 text-xs font-semibold text-zinc-400 hover:text-zinc-200 transition"
                            >
                              Cancelar
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setCalendarViewMonth({
                                  year: calendarPickerDraft.year,
                                  month: calendarPickerDraft.month
                                });
                                setCalendarMonthYearPickerOpen(false);
                              }}
                              className="px-4 py-1.5 rounded-xl bg-emerald-500 text-zinc-950 text-xs font-extrabold transition active:scale-95"
                            >
                              Confirmar
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })() : (
                  <div className="grid grid-cols-7 gap-1 text-center">
                    {WEEKDAYS_MINI.map((w, idx) => (
                      <span key={idx} className="text-[10px] font-bold text-zinc-500 py-1">
                        {w}
                      </span>
                    ))}
                    {cells.map((dayNum, idx) => {
                      if (!dayNum) return <div key={'e-' + idx} className="h-10" />;
                      const dk = makeDateKey(year, month, dayNum);
                      const isSel = dk === calendarSelectedDate;
                      const isToday = dk === todayStr;
                      const info = getDayData(dk);
                      const hasE = showEvents && info.dayEvents.length > 0;
                      const hasT = showTodos && info.dayTodos.length > 0;
                      const hasA = showAlarms && info.dayAlarms.length > 0;
                      const hasF = showFinances && (info.dayFinances.length > 0 || info.daySubs.length > 0);
                      const hasW = showWorkouts && (info.dayWorkouts.length > 0 || info.dayCardio.length > 0);
                      const hasP = showWorkouts && !hasW && info.dayPlanned.length > 0;

                      return (
                        <button
                          key={dk}
                          type="button"
                          onClick={() => {
                            setCalendarSelectedDate(dk);
                            setCalendarEventFormOpen(false);
                          }}
                          className={'h-10 rounded-xl flex flex-col items-center justify-center gap-0.5 border transition ' + (
                            isSel
                              ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-200 font-extrabold'
                              : isToday
                                ? 'bg-zinc-800/80 border-zinc-700 text-zinc-100 font-bold'
                                : 'bg-zinc-950/40 border-transparent text-zinc-300 hover:bg-zinc-900'
                          )}
                        >
                          <span className="text-xs tabular-nums leading-none">{dayNum}</span>
                          <div className="flex items-center gap-0.5 h-1.5">
                            {hasE && <span className="w-1 h-1 rounded-full bg-amber-400" />}
                            {hasT && <span className="w-1 h-1 rounded-full bg-emerald-400" />}
                            {hasA && <span className="w-1 h-1 rounded-full bg-violet-400" />}
                            {hasF && <span className="w-1 h-1 rounded-full bg-orange-400" />}
                            {hasW && <span className="w-1 h-1 rounded-full bg-sky-400" />}
                            {hasP && <span className="w-1 h-1 rounded-full border border-sky-400" />}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                  )}
                </div>

                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <h4 className="text-xs font-extrabold text-zinc-100 truncate">
                        {calendarSelectedDate === todayStr ? 'Hoje' : selLabel}
                      </h4>
                      <p className="text-[10px] text-zinc-500 tabular-nums">
                        {calendarSelectedDate === todayStr ? selLabel + ' • ' : ''}{visibleCount} {visibleCount === 1 ? 'item' : 'itens'}
                      </p>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setCalendarEventTime((prev) => prev || '09:00');
                          setCalendarEventFormOpen((prev) => !prev);
                        }}
                        className={'px-2 py-1.5 rounded-xl border text-[10px] font-bold whitespace-nowrap shrink-0 transition ' + (
                          calendarEventFormOpen
                            ? 'bg-amber-500/20 border-amber-500/40 text-amber-200'
                            : 'bg-zinc-900 border-zinc-800 hover:border-amber-500/40 text-amber-300'
                        )}
                      >
                        Novo evento
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setTodoDueMode('custom');
                          setTodoCustomDate(calendarSelectedDate);
                          setActiveTab('today');
                          if (typeof setTodaySubTab === 'function') setTodaySubTab('tasks');
                          setCalendarEventFormOpen(false);
                          setCalendarOpen(false);
                        }}
                        className="px-2 py-1.5 rounded-xl bg-zinc-900 border border-zinc-800 hover:border-emerald-500/40 text-[10px] font-bold text-emerald-300 whitespace-nowrap shrink-0 transition"
                      >
                        Nova tarefa
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setNewAlarmMode('calendar');
                          setNewAlarmDates([calendarSelectedDate]);
                          setShowAddAlarm(true);
                          setAlarmSubTab('alarms');
                          setActiveTab('alarms');
                          setCalendarEventFormOpen(false);
                          setCalendarOpen(false);
                        }}
                        className="px-2 py-1.5 rounded-xl bg-zinc-900 border border-zinc-800 hover:border-violet-500/40 text-[10px] font-bold text-violet-300 whitespace-nowrap shrink-0 transition"
                      >
                        Novo alarme
                      </button>
                    </div>
                  </div>

                  {calendarEventFormOpen && (
                    <form
                      onSubmit={handleCreateCalendarEvent}
                      className="bg-zinc-900/80 border border-zinc-800 rounded-2xl p-3 space-y-2.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-extrabold text-amber-300">
                          Evento em {selLabel}
                        </span>
                        <span className="text-[10px] text-zinc-500 tabular-nums">
                          {calendarEventTitle.length}/40
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          maxLength={40}
                          value={calendarEventTitle}
                          onChange={(e) => setCalendarEventTitle(e.target.value.slice(0, 40))}
                          placeholder="Título do evento"
                          className="flex-1 min-w-0 bg-zinc-950 border border-zinc-800 focus:border-amber-500/50 rounded-xl px-3 py-2 text-xs text-zinc-100 focus:outline-none"
                        />
                        <div className="relative w-24 shrink-0">
                          <div className="w-full bg-zinc-950 border border-zinc-800 rounded-xl pl-2.5 pr-3 py-2 text-xs text-zinc-200 tabular-nums flex items-center justify-between pointer-events-none">
                            <span>{calendarEventTime || '--:--'}</span>
                            <ChevronDown className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                          </div>
                          <input
                            type="time"
                            value={calendarEventTime}
                            onChange={(e) => setCalendarEventTime(e.target.value)}
                            aria-label="Horário do evento"
                            style={{ colorScheme: 'dark' }}
                            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                          />
                        </div>
                      </div>
                      <div>
                        <input
                          type="text"
                          maxLength={90}
                          value={calendarEventNote}
                          onChange={(e) => setCalendarEventNote(e.target.value.slice(0, 90))}
                          placeholder="Observação curta (opcional)"
                          className="w-full bg-zinc-950 border border-zinc-800 focus:border-amber-500/50 rounded-xl px-3 py-2 text-xs text-zinc-200 focus:outline-none"
                        />
                      </div>
                      <div className="flex items-center justify-end gap-2 pt-0.5">
                        <button
                          type="button"
                          onClick={() => {
                            setCalendarEventFormOpen(false);
                            setCalendarEventTitle('');
                            setCalendarEventTime('09:00');
                            setCalendarEventNote('');
                          }}
                          className="px-3 py-1.5 rounded-xl bg-zinc-950 border border-zinc-800 text-[11px] font-bold text-zinc-400 whitespace-nowrap shrink-0"
                        >
                          Cancelar
                        </button>
                        <button
                          type="submit"
                          className="px-3.5 py-1.5 rounded-xl bg-amber-400 text-zinc-950 text-[11px] font-extrabold whitespace-nowrap shrink-0"
                        >
                          Salvar
                        </button>
                      </div>
                    </form>
                  )}

                  {(() => {
                    const tiles = buildDaySummary(calendarSelectedDate, selectedData);
                    const adj = getTrainingDayAdjust(state);
                    const isTrainDay = isTrainingDay(state, calendarSelectedDate, true);
                    return (
                      <div className="bg-zinc-900/60 border border-zinc-800/80 rounded-2xl p-3 space-y-2.5">
                        <button
                          type="button"
                          onClick={() => setCalendarSummaryOpen((prev) => !prev)}
                          className="w-full flex items-center justify-between gap-2"
                        >
                          <span className="text-xs font-extrabold text-zinc-100">
                            Resumo do dia
                            {isTrainDay && (
                              <span className="ml-2 px-1.5 py-0.5 rounded-md bg-sky-500/15 border border-sky-500/35 text-[9px] font-bold text-sky-300 align-middle">
                                dia de treino
                              </span>
                            )}
                          </span>
                          <ChevronDown className={'w-4 h-4 text-zinc-500 transition-transform ' + (calendarSummaryOpen ? 'rotate-180' : '')} />
                        </button>
                        {calendarSummaryOpen && (
                          <>
                            <div className="grid grid-cols-2 gap-2">
                              {tiles.map((t) => {
                                const Tag = t.action ? 'button' : 'div';
                                return (
                                  <Tag
                                    key={t.key}
                                    {...(t.action
                                      ? {
                                          type: 'button',
                                          onClick: () => {
                                            handleOpenSleepDayInCalendar(calendarSelectedDate);
                                            setCalendarOpen(false);
                                            setActiveTab('today');
                                            setTodaySubTab('overview');
                                            setPendingScrollTarget({ target: 'section-sleep', ts: Date.now() });
                                          }
                                        }
                                      : {})}
                                    className={'text-left bg-zinc-950/60 border border-zinc-800/80 rounded-xl p-2.5 min-w-0 ' + (t.action ? 'hover:border-emerald-500/40 transition' : '')}
                                  >
                                    <span className="text-[9px] font-extrabold uppercase tracking-wider text-zinc-500 block">{t.label}</span>
                                    <span className="text-xs font-extrabold text-zinc-100 block truncate">{t.value}</span>
                                    <span className="text-[10px] text-zinc-400 block truncate">{t.sub}</span>
                                  </Tag>
                                );
                              })}
                            </div>
                            <div className="flex items-center justify-between gap-2 pt-1">
                              <div className="min-w-0">
                                <p className="text-[11px] font-bold text-zinc-200">Ajustar metas em dias de treino</p>
                                <p className="text-[10px] text-zinc-500 leading-snug">
                                  +{adj.waterBonusMl} ml de água • +{adj.kcalBonus} kcal • jejum até {adj.fastCapHours}h
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={handleToggleTrainingAdjust}
                                className={'w-10 h-6 rounded-full p-0.5 transition shrink-0 ' + (adj.enabled ? 'bg-emerald-500' : 'bg-zinc-800')}
                              >
                                <div className={'w-5 h-5 rounded-full bg-zinc-950 transition-transform ' + (adj.enabled ? 'translate-x-4' : 'translate-x-0')} />
                              </button>
                            </div>
                          </>
                        )}
                      </div>
                    );
                  })()}

                  {visibleCount === 0 ? (
                    <div className="bg-zinc-900/40 border border-zinc-800/70 rounded-2xl p-5 text-center">
                      <p className="text-xs text-zinc-500">Nada agendado para esta data.</p>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {showEvents && selectedData.dayEvents.map((ev) => (
                        <div
                          key={'cal-ev-' + ev.id}
                          className="bg-zinc-900/70 border border-zinc-800/80 rounded-2xl p-3 flex items-start justify-between gap-2.5"
                        >
                          <div className="min-w-0 flex-1 space-y-0.5">
                            <div className="flex items-center gap-1.5 min-w-0">
                              {ev.time && (
                                <span className="text-[11px] font-extrabold text-amber-300 tabular-nums whitespace-nowrap shrink-0">
                                  {ev.time} •
                                </span>
                              )}
                              <p className="text-xs font-bold text-zinc-100 truncate">
                                {String(ev.title || '').slice(0, 40)}
                              </p>
                            </div>
                            {ev.note ? (
                              <p className="text-[11px] text-zinc-400 leading-snug line-clamp-2 [overflow-wrap:anywhere] break-words">
                                {String(ev.note).slice(0, 90)}
                              </p>
                            ) : (
                              <p className="text-[10px] text-amber-300/80">Evento</p>
                            )}
                          </div>
                          {ev.isBirthdayAuto ? (
                            <span className="px-2 py-1 rounded-xl bg-emerald-500/15 border border-emerald-500/35 text-[10px] font-bold text-emerald-300 shrink-0">
                              Aniversário
                            </span>
                          ) : (
                            <div className="flex items-center gap-1.5 shrink-0">
                              {ev.time && (
                                <button
                                  type="button"
                                  onClick={() => handleToggleEventReminder(ev)}
                                  title={getEventReminder(ev.id) ? 'Remover lembrete' : 'Lembrar no horário do evento'}
                                  className={'px-2 py-1.5 rounded-lg border text-[10px] font-bold flex items-center gap-1 transition ' + (
                                    getEventReminder(ev.id)
                                      ? 'bg-violet-500/20 border-violet-500/45 text-violet-200'
                                      : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-violet-300'
                                  )}
                                >
                                  <Bell className="w-3 h-3" />
                                  {getEventReminder(ev.id) ? 'Lembrando' : 'Lembrar'}
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => handleDeleteCalendarEvent(ev.id)}
                                title="Excluir evento"
                                className="p-1.5 rounded-lg bg-zinc-950 border border-zinc-800 text-zinc-400 hover:text-rose-300 transition"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          )}
                        </div>
                      ))}

                      {showTodos && selectedData.dayTodos.map((t) => (
                        <div
                          key={'cal-todo-' + t.id}
                          className="bg-zinc-900/70 border border-zinc-800/80 rounded-2xl p-3 flex items-center justify-between gap-2.5"
                        >
                          <button
                            type="button"
                            onClick={() => handleToggleTodo(t.id)}
                            className={'w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition ' + (
                              t.completed
                                ? 'bg-emerald-500 border-emerald-500 text-zinc-950'
                                : 'border-zinc-600 bg-zinc-950'
                            )}
                          >
                            {t.completed && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                          </button>
                          <div className="min-w-0 flex-1">
                            <p className={'text-xs font-bold truncate ' + (t.completed ? 'line-through text-zinc-500' : 'text-zinc-100')}>
                              {t.title}
                            </p>
                            <p className="text-[10px] text-emerald-400">
                              Tarefa{t.dueTime ? ' • ' + t.dueTime : ''}
                            </p>
                          </div>
                        </div>
                      ))}

                      {showAlarms && selectedData.dayAlarms.map((al) => (
                        <div
                          key={'cal-al-' + al.id}
                          className="bg-zinc-900/70 border border-zinc-800/80 rounded-2xl p-3 flex items-center justify-between gap-2.5"
                        >
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-extrabold text-zinc-100 tabular-nums">
                              {al.time} <span className="font-semibold text-zinc-300">• {al.label || 'Alarme'}</span>
                            </p>
                            <p className="text-[10px] text-violet-300">
                              {al.scheduleMode === 'calendar' ? 'Alarme de data específica' : 'Alarme recorrente'}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => toggleAlarm(al.id)}
                            className={'w-10 h-6 rounded-full p-0.5 transition shrink-0 ' + (
                              al.enabled ? 'bg-emerald-500' : 'bg-zinc-800'
                            )}
                          >
                            <div
                              className={'w-5 h-5 rounded-full bg-zinc-950 transition-transform ' + (
                                al.enabled ? 'translate-x-4' : 'translate-x-0'
                              )}
                            />
                          </button>
                        </div>
                      ))}

                      {showFinances && selectedData.daySubs.map((s) => (
                        <div
                          key={'cal-sub-' + s.id}
                          className="bg-zinc-900/70 border border-zinc-800/80 rounded-2xl p-3 flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-bold text-zinc-100 truncate">{s.name}</p>
                            <p className="text-[10px] text-orange-300">Assinatura • vence dia {s.billingDay}</p>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleToggleSubReminder(s)}
                            title="Avisar às 09:00 do dia anterior"
                            className={'px-2 py-1.5 rounded-lg border text-[10px] font-bold flex items-center gap-1 shrink-0 transition ' + (
                              s.remindDayBefore
                                ? 'bg-orange-500/20 border-orange-500/45 text-orange-200'
                                : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-orange-300'
                            )}
                          >
                            <Bell className="w-3 h-3" />
                            {s.remindDayBefore ? 'Avisando' : 'Avisar'}
                          </button>
                          <span className="text-xs font-extrabold text-orange-300 tabular-nums shrink-0">
                            R$ {Number(s.amount || 0).toFixed(2).replace('.', ',')}
                          </span>
                        </div>
                      ))}

                      {showFinances && selectedData.dayFinances.map((f) => (
                        <div
                          key={'cal-fin-' + f.id}
                          className="bg-zinc-900/70 border border-zinc-800/80 rounded-2xl p-3 flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-bold text-zinc-100 truncate">{f.title}</p>
                            <p className="text-[10px] text-orange-300">
                              {f.kind === 'income' ? 'Entrada financeira' : 'Despesa'}
                              {f.kind === 'expense' && f.dueDate === calendarSelectedDate && !f.paid ? ' • vence hoje' : ''}
                            </p>
                          </div>
                          {f.kind === 'expense' && !f.paid && f.dueDate === calendarSelectedDate && (
                            <button
                              type="button"
                              onClick={() => handleToggleFinanceReminder(f)}
                              title="Avisar no dia anterior ao vencimento"
                              className={'px-2 py-1.5 rounded-lg border text-[10px] font-bold flex items-center gap-1 shrink-0 transition ' + (
                                isFinanceDayBefore(f)
                                  ? 'bg-orange-500/20 border-orange-500/45 text-orange-200'
                                  : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-orange-300'
                              )}
                            >
                              <Bell className="w-3 h-3" />
                              {isFinanceDayBefore(f) ? 'Avisando' : 'Avisar'}
                            </button>
                          )}
                          <span className={'text-xs font-extrabold tabular-nums shrink-0 ' + (
                            f.kind === 'income' ? 'text-emerald-400' : 'text-rose-400'
                          )}>
                            {f.kind === 'income' ? '+' : '-'}R$ {Number(f.amount || 0).toFixed(2).replace('.', ',')}
                          </span>
                        </div>
                      ))}

                      {showWorkouts && selectedData.dayWorkouts.map((wl) => (
                        <div
                          key={'cal-wl-' + wl.id}
                          className="bg-zinc-900/70 border border-zinc-800/80 rounded-2xl p-3 flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-bold text-zinc-100 truncate">{wl.routineName || 'Treino concluído'}</p>
                            <p className="text-[10px] text-sky-300">
                              Treino concluído{wl.totalVolumeKg ? ' • ' + wl.totalVolumeKg + ' kg' : ''}
                            </p>
                          </div>
                        </div>
                      ))}

                      {showWorkouts && selectedData.dayCardio.map((c) => {
                        const modLabel = (CARDIO_MODALITIES.find((m) => m.id === c.modality) || {}).label || c.modality || 'Cárdio';
                        return (
                          <div
                            key={'cal-cardio-' + c.id}
                            className="bg-zinc-900/70 border border-zinc-800/80 rounded-2xl p-3 flex items-center justify-between gap-2"
                          >
                            <div className="min-w-0 flex-1">
                              <p className="text-xs font-bold text-zinc-100 truncate">{modLabel}</p>
                              <p className="text-[10px] text-sky-300">
                                Cárdio concluído • {Number(c.durationMin) || 0} min
                                {Number(c.distanceKm) > 0 ? ' • ' + Number(c.distanceKm).toFixed(1).replace('.', ',') + ' km' : ''}
                              </p>
                            </div>
                          </div>
                        );
                      })}

                      {showWorkouts && selectedData.dayPlanned.map((p) => (
                        <div
                          key={'cal-plan-' + p.routine.id}
                          className="bg-zinc-900/40 border border-dashed border-sky-500/30 rounded-2xl p-3 flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-bold text-zinc-100 truncate">{p.routine.name}</p>
                            <p className={'text-[10px] ' + (p.status === 'missed' ? 'text-rose-300' : 'text-sky-300')}>
                              {p.status === 'missed'
                                ? 'Treino planejado • não feito'
                                : p.status === 'today'
                                  ? 'Treino planejado para hoje • pendente'
                                  : 'Treino planejado'}
                            </p>
                          </div>
                          {p.status === 'today' && (
                            <button
                              type="button"
                              onClick={() => {
                                setState((prev) => ({ ...prev, selectedRoutineId: p.routine.id }));
                                setWorkoutSubTab('workout');
                                setActiveTab('workout');
                                setCalendarOpen(false);
                              }}
                              className="px-2 py-1.5 rounded-lg bg-sky-400 text-zinc-950 text-[10px] font-extrabold shrink-0"
                            >
                              Ir ao treino
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        );
      })()}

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
              setTimeout(() => addXp(120, 'Meta diária de passos!'), 150);
            }
            const prevH =
              prev.stepsHistory && typeof prev.stepsHistory === 'object' ? prev.stepsHistory : {};
            return {
              ...prev,
              steps: next,
              lastStepDate: tk,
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
          <div id="overlay-steps" className={"fixed inset-0 z-50 flex flex-col transition-colors " + (nightMode ? "bg-[#09090B]" : "bg-[#12151C]")}>
            <div className={"w-full max-w-md mx-auto h-full flex flex-col sm:border-x sm:border-zinc-900 overflow-hidden transition-colors " + (nightMode ? "bg-[#09090B]" : "bg-[#12151C]")}>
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

                  <div className="w-10 h-10 rounded-full bg-emerald-500/15 border border-emerald-500/35 text-emerald-400 flex items-center justify-center shrink-0 shadow-[0_0_20px_rgba(16,185,129,0.2)]">
                    <Footprints className="w-5 h-5" />
                  </div>

                  <div className="min-w-0">
                    <h3 className="text-base font-extrabold text-zinc-100 leading-tight truncate">
                      Passos
                    </h3>
                    <p className="text-[11px] text-zinc-400 truncate">
                      Passos e metas diárias
                    </p>
                  </div>
                </div>
              </div>

              {/* Subtabs Navigation */}
              <div className="px-4 pb-3 shrink-0">
                <div className="grid grid-cols-3 gap-1.5 bg-zinc-900/90 p-1 rounded-2xl border border-zinc-800/80">
                  {[
                    { id: 'overview', label: 'Visão Geral', Icon: Footprints },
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
                        <span className="truncate">{label}</span>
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
                              stroke="#18181B"
                              strokeWidth="10"
                            />
                            <circle
                              cx="56"
                              cy="56"
                              r={ringRadius}
                              fill="none"
                              stroke="#10B981"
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
                          <p className="text-[11px] text-zinc-400 tabular-nums truncate">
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
                          <span className="text-xs font-bold text-zinc-200 truncate">Recorde</span>
                        </div>
                        <p className="text-lg font-extrabold text-zinc-100 tabular-nums pt-1">
                          {recordSteps.toLocaleString('pt-BR')}
                        </p>
                        <p className="text-[10px] text-zinc-400 truncate">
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
                          <span className="text-xs font-bold text-zinc-200 truncate">
                            Média 7 dias
                          </span>
                        </div>
                        <p className="text-lg font-extrabold text-zinc-100 tabular-nums pt-1">
                          {avg7d.toLocaleString('pt-BR')}
                        </p>
                        <p className="text-[10px] text-zinc-400 tabular-nums truncate">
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
                                  try { localStorage.setItem('apexpulse_steps_per_km_v1', String(num)); } catch {}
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
                          <h4 className="text-xs font-extrabold text-zinc-100 truncate">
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

      {selfCareModuleOpen && (() => {
        const todayKey = getTodayKey();
        const nowObj = new Date();
        const nowMinutes = nowObj.getHours() * 60 + nowObj.getMinutes();
        const allRoutines = Array.isArray(state.selfCareItems) ? state.selfCareItems : [];
        const allProducts = Array.isArray(state.selfCareProducts) ? state.selfCareProducts : [];
        const logsMap =
          state.selfCareLogs && typeof state.selfCareLogs === 'object' ? state.selfCareLogs : {};
        const stepLogsMap =
          state.selfCareStepLogs && typeof state.selfCareStepLogs === 'object'
            ? state.selfCareStepLogs
            : {};
        const dayDoneIds = Array.isArray(logsMap[todayKey]) ? logsMap[todayKey] : [];
        const dayStepMap =
          stepLogsMap[todayKey] && typeof stepLogsMap[todayKey] === 'object'
            ? stepLogsMap[todayKey]
            : {};

        const isRoutineLateToday = (item) => {
          if (!item || dayDoneIds.includes(item.id)) return false;
          if (!/^\d{2}:\d{2}$/.test(String(item.time || ''))) return false;
          const [hh, mm] = item.time.split(':').map(Number);
          return hh * 60 + mm < nowMinutes;
        };

        const evaluatedToday = allRoutines.map((it) => ({
          item: it,
          evalInfo: evaluateSelfCareItemForDate(it, todayKey),
          isDone: dayDoneIds.includes(it.id),
          isLate: isRoutineLateToday(it)
        }));
        const todayScheduled = evaluatedToday.filter((x) => x.evalInfo.isScheduled);
        const todayPausedOrOff = evaluatedToday.filter((x) => !x.evalInfo.isScheduled);
        const doneTodayCount = todayScheduled.filter((x) => x.isDone).length;
        const lateTodayCount = todayScheduled.filter((x) => !x.isDone && x.isLate).length;
        const pendingNotLateCount = Math.max(0, todayScheduled.length - doneTodayCount - lateTodayCount);

        // Compute granular completion percentage (counts checked steps when available)
        let totalUnitsToday = 0;
        let doneUnitsToday = 0;
        todayScheduled.forEach(({ item, isDone }) => {
          const st = Array.isArray(item.steps) ? item.steps : [];
          if (st.length > 0) {
            totalUnitsToday += st.length;
            const checkedSteps = Array.isArray(dayStepMap[item.id]) ? dayStepMap[item.id].length : 0;
            doneUnitsToday += isDone ? st.length : Math.min(st.length, checkedSteps);
          } else {
            totalUnitsToday += 1;
            doneUnitsToday += isDone ? 1 : 0;
          }
        });
        const todayCompletionPct =
          totalUnitsToday > 0 ? Math.round((doneUnitsToday / totalUnitsToday) * 100) : 0;
        const ringRadius = 38;
        const ringCirc = 2 * Math.PI * ringRadius;
        const ringOffset = ringCirc * (1 - todayCompletionPct / 100);

        const periodOrder = { morning: 0, night: 1, any: 2 };
        const filteredRoutines = evaluatedToday
          .filter(
            (x) =>
              x.evalInfo.isScheduled &&
              (selfCareCategoryFilter === 'all' || x.item.category === selfCareCategoryFilter)
          )
          .sort((a, b) => (periodOrder[a.item.period] ?? 2) - (periodOrder[b.item.period] ?? 2));

        const upcomingPending = [...todayScheduled]
          .filter((x) => !x.isDone)
          .sort((a, b) => {
            const ta = /^\d{2}:\d{2}$/.test(a.item.time || '') ? a.item.time : '99:99';
            const tb = /^\d{2}:\d{2}$/.test(b.item.time || '') ? b.item.time : '99:99';
            return ta.localeCompare(tb);
          });
        const nextUpcoming = upcomingPending[0] || null;

        // Linked products for "Produtos Associados" (fallback to first 4 inventory products)
        const linkedProdIds = new Set();
        allRoutines.forEach((r) => {
          if (r.productId) linkedProdIds.add(r.productId);
          normalizeSelfCareSteps(r, allProducts).forEach((st) => {
            if (st.productId) linkedProdIds.add(st.productId);
          });
        });
        const associatedProducts =
          linkedProdIds.size > 0
            ? allProducts.filter((p) => linkedProdIds.has(p.id)).slice(0, 4)
            : allProducts.slice(0, 4);

        // Stats (last 7 days + streak + spend)
        const last7Keys = [];
        for (let offset = 6; offset >= 0; offset--) {
          const d = new Date();
          d.setDate(d.getDate() - offset);
          last7Keys.push(getTodayKey(d));
        }
        let totalScheduled7d = 0;
        let totalDone7d = 0;
        last7Keys.forEach((dk) => {
          const sched = allRoutines.filter((it) => evaluateSelfCareItemForDate(it, dk).isScheduled);
          const doneArr = Array.isArray(logsMap[dk]) ? logsMap[dk] : [];
          totalScheduled7d += sched.length;
          totalDone7d += sched.filter((it) => doneArr.includes(it.id)).length;
        });
        const rate7dPct =
          totalScheduled7d > 0 ? Math.round((totalDone7d / totalScheduled7d) * 100) : 0;

        let streakDays = 0;
        for (let back = 0; back < 365; back++) {
          const d = new Date();
          d.setDate(d.getDate() - back);
          const dk = getTodayKey(d);
          const sched = allRoutines.filter((it) => evaluateSelfCareItemForDate(it, dk).isScheduled);
          const doneArr = Array.isArray(logsMap[dk]) ? logsMap[dk] : [];
          if (sched.length === 0) {
            if (doneArr.length > 0) streakDays += 1;
            else if (back > 0) break;
          } else {
            if (sched.every((it) => doneArr.includes(it.id))) {
              streakDays += 1;
            } else if (back > 0) {
              break;
            }
          }
        }

        const totalSpend = allProducts.reduce((acc, p) => acc + (Number(p.price) || 0), 0);
        const notesList = allRoutines.filter((it) => String(it.note || '').trim().length > 0);
        const filteredNotes = notesList.filter((it) => {
          const q = String(selfCareNoteFilter || '').trim().toLowerCase();
          if (!q) return true;
          return (
            String(it.title || '').toLowerCase().includes(q) ||
            String(it.note || '').toLowerCase().includes(q)
          );
        });

        // Last 14 days history
        const historyDays = [];
        for (let back = 0; back < 14; back++) {
          const d = new Date();
          d.setDate(d.getDate() - back);
          const dk = getTodayKey(d);
          const sched = allRoutines.filter((it) => evaluateSelfCareItemForDate(it, dk).isScheduled);
          const doneArr = Array.isArray(logsMap[dk]) ? logsMap[dk] : [];
          const doneItems = allRoutines.filter((it) => doneArr.includes(it.id));
          historyDays.push({
            dateKey: dk,
            label:
              back === 0
                ? 'Hoje'
                : back === 1
                ? 'Ontem'
                : `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`,
            scheduledCount: sched.length,
            doneItems
          });
        }

        const formatShortBrDate = (isoKey) => {
          const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(isoKey || ''));
          return m ? `${m[3]}/${m[2]}` : '';
        };

        return (
          <div id="overlay-selfcare" className={"fixed inset-0 z-50 flex flex-col transition-colors " + (nightMode ? "bg-[#09090B]" : "bg-[#12151C]")}>
            <div className={"w-full max-w-md mx-auto h-full flex flex-col sm:border-x sm:border-zinc-900 overflow-hidden transition-colors " + (nightMode ? "bg-[#09090B]" : "bg-[#12151C]")}>
              {/* Top Header */}
              <div className="flex items-center justify-between gap-2 px-4 pt-3.5 pb-2.5 shrink-0">
                <div className="flex items-center gap-2.5 min-w-0">
                  <button
                    type="button"
                    onClick={() => {
                      setSelfCareModuleOpen(false);
                      setShowSelfCareProductForm(false);
                      setEditingSelfCareProductId(null);
                      setSelfCareMenuOpenId(null);
                    }}
                    title="Voltar"
                    className="w-9 h-9 rounded-full bg-zinc-900/90 border border-zinc-800 text-zinc-300 hover:text-zinc-100 flex items-center justify-center shrink-0 transition"
                  >
                    <ArrowLeft className="w-4 h-4" />
                  </button>

                  <div className="w-10 h-10 rounded-full bg-emerald-500/15 border border-emerald-500/35 text-emerald-400 flex items-center justify-center shrink-0 shadow-[0_0_20px_rgba(16,185,129,0.2)]">
                    <Sparkles className="w-5 h-5" />
                  </div>

                  <div className="min-w-0">
                    <h3 className="text-base font-extrabold text-zinc-100 leading-tight">
                      Autocuidado
                    </h3>
                    <p className="text-[11px] text-zinc-400 truncate">
                      Rotinas, produtos e bem-estar
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setSelfCareSubTab('routines');
                    if (showSelfCareManager) {
                      setShowSelfCareManager(false);
                      resetSelfCareDraftForm();
                    } else {
                      resetSelfCareDraftForm();
                      setShowSelfCareManager(true);
                    }
                  }}
                  title="Gerenciar rotinas"
                  className={
                    'w-9 h-9 rounded-full border flex items-center justify-center shrink-0 transition ' +
                    (showSelfCareManager
                      ? 'bg-emerald-500/20 border-emerald-500/45 text-emerald-300'
                      : 'bg-zinc-900/90 border-zinc-800 text-sky-300 hover:border-sky-500/40')
                  }
                >
                  <Settings className="w-4 h-4" />
                </button>
              </div>

              {/* 4 Icon Pill Tabs */}
              <div className="px-4 pb-3 grid grid-cols-4 gap-1.5 shrink-0">
                {[
                  { id: 'routines', label: 'Rotinas', Icon: ListChecks },
                  { id: 'products', label: 'Produtos', Icon: Package },
                  { id: 'stats', label: 'Estatísticas', Icon: BarChart3 },
                  { id: 'history', label: 'Histórico', Icon: History }
                ].map(({ id, label, Icon }) => {
                  const active = selfCareSubTab === id;
                  return (
                    <button
                      key={'sc_tab_' + id}
                      type="button"
                      onClick={() => {
                        setSelfCareMenuOpenId(null);
                        setSelfCareSubTab(id);
                      }}
                      className={
                        'py-2 px-1.5 rounded-full text-[10px] font-bold border flex items-center justify-center gap-1 truncate transition ' +
                        (active
                          ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-300 shadow-[0_0_14px_rgba(16,185,129,0.16)]'
                          : 'bg-zinc-900/80 border-zinc-800 text-zinc-400 hover:text-zinc-200')
                      }
                    >
                      <Icon className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Scrollable Content */}
              <div className="flex-1 overflow-y-auto px-4 pb-8 space-y-4">
                {selfCareSubTab === 'routines' && (
                  <>
                    {/* Hero Card: Hoje (SVG Ring + Counters) */}
                    <section className="bg-gradient-to-br from-zinc-900/95 via-zinc-900/80 to-emerald-950/25 border border-emerald-500/20 rounded-3xl p-4 flex items-center gap-4 shadow-[0_0_24px_rgba(16,185,129,0.06)]">
                      <div className="relative w-24 h-24 shrink-0 flex items-center justify-center">
                        <svg className="w-24 h-24 -rotate-90" viewBox="0 0 96 96">
                          <defs>
                            <linearGradient id="scRingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                              <stop offset="0%" stopColor="#10b981" />
                              <stop offset="100%" stopColor="#34d399" />
                            </linearGradient>
                          </defs>
                          <circle
                            cx="48"
                            cy="48"
                            r={ringRadius}
                            fill="none"
                            stroke="rgba(39,39,42,0.9)"
                            strokeWidth="7"
                          />
                          <circle
                            cx="48"
                            cy="48"
                            r={ringRadius}
                            fill="none"
                            stroke="url(#scRingGrad)"
                            strokeWidth="7"
                            strokeLinecap="round"
                            strokeDasharray={ringCirc}
                            strokeDashoffset={ringOffset}
                            style={{ transition: 'stroke-dashoffset 0.5s ease' }}
                          />
                        </svg>
                        <div className="absolute inset-0 flex flex-col items-center justify-center">
                          <Sparkles className="w-3.5 h-3.5 text-emerald-400 mb-0.5" />
                          <span className="text-base font-extrabold text-zinc-100 tabular-nums leading-none">
                            {todayCompletionPct}%
                          </span>
                          <span className="text-[9px] text-zinc-400 mt-0.5">da rotina</span>
                        </div>
                      </div>

                      <div className="flex-1 min-w-0 border-l border-zinc-800/80 pl-3.5 space-y-2.5">
                        <div>
                          <h4 className="text-sm font-extrabold text-zinc-100 leading-tight">
                            Hoje
                          </h4>
                          <p className="text-[11px] text-zinc-400 tabular-nums mt-0.5">
                            {doneTodayCount} de {todayScheduled.length} rotinas concluídas
                          </p>
                        </div>

                        <div className="w-full h-1.5 bg-zinc-950 rounded-full overflow-hidden border border-zinc-800/70">
                          <div
                            className="h-full bg-gradient-to-r from-emerald-500 to-teal-300 rounded-full transition-all duration-500"
                            style={{ width: todayCompletionPct + '%' }}
                          />
                        </div>

                        <div className="grid grid-cols-3 gap-1.5 pt-1">
                          <div className="flex flex-col items-center text-center bg-zinc-950/60 border border-zinc-800/60 rounded-xl py-1.5 px-1">
                            <div className="flex items-center gap-1">
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                              <span className="text-xs font-extrabold text-zinc-100 tabular-nums leading-none">
                                {doneTodayCount}
                              </span>
                            </div>
                            <span className="text-[9px] text-zinc-400 mt-1 leading-none">
                              Concluída
                            </span>
                          </div>

                          <div className="flex flex-col items-center text-center bg-zinc-950/60 border border-zinc-800/60 rounded-xl py-1.5 px-1">
                            <div className="flex items-center gap-1">
                              <Clock className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                              <span className="text-xs font-extrabold text-zinc-100 tabular-nums leading-none">
                                {pendingNotLateCount}
                              </span>
                            </div>
                            <span className="text-[9px] text-zinc-400 mt-1 leading-none">
                              Pendente
                            </span>
                          </div>

                          <div className="flex flex-col items-center text-center bg-zinc-950/60 border border-zinc-800/60 rounded-xl py-1.5 px-1">
                            <div className="flex items-center gap-1">
                              <AlertCircle className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                              <span className="text-xs font-extrabold text-zinc-100 tabular-nums leading-none">
                                {lateTodayCount}
                              </span>
                            </div>
                            <span className="text-[9px] text-zinc-400 mt-1 leading-none">
                              Atrasada
                            </span>
                          </div>
                        </div>
                      </div>
                    </section>

                    {/* Section: Minhas Rotinas */}
                    <section className="bg-zinc-900/60 border border-zinc-800/80 rounded-3xl p-4 space-y-3.5">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <Calendar className="w-4 h-4 text-emerald-400 shrink-0" />
                          <h4 className="text-sm font-extrabold text-zinc-100 truncate">
                            Minhas Rotinas
                          </h4>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            if (showSelfCareManager) {
                              setShowSelfCareManager(false);
                              resetSelfCareDraftForm();
                            } else {
                              resetSelfCareDraftForm();
                              setShowSelfCareManager(true);
                            }
                          }}
                          className={
                            'px-3 py-1.5 rounded-full text-xs font-bold border transition shrink-0 ' +
                            (showSelfCareManager
                              ? 'bg-zinc-950 border-zinc-700 text-zinc-300 hover:text-zinc-100'
                              : 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300 hover:bg-emerald-500/25')
                          }
                        >
                          {showSelfCareManager ? 'Ocultar' : 'Nova rotina'}
                        </button>
                      </div>

                      {showSelfCareManager && (
                        <form
                          onSubmit={handleSaveSelfCareItem}
                          className="p-3.5 rounded-2xl bg-zinc-950/95 border border-zinc-800 space-y-3.5"
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-zinc-200">
                              {editingSelfCareId ? 'Editar rotina' : 'Criar rotina'}
                            </span>
                            {editingSelfCareId && (
                              <button
                                type="button"
                                onClick={() => {
                                  resetSelfCareDraftForm();
                                  setShowSelfCareManager(false);
                                }}
                                className="text-[11px] text-zinc-400 hover:text-zinc-200"
                              >
                                Cancelar
                              </button>
                            )}
                          </div>

                          <div>
                            <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 block mb-1.5">
                              Tipo de rotina
                            </span>
                            <div className="grid grid-cols-2 gap-1.5 bg-zinc-900 p-1 rounded-xl border border-zinc-800">
                              <button
                                type="button"
                                onClick={() => setSelfCarePeriodDraft('morning')}
                                className={
                                  'py-2 px-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition ' +
                                  (normalizeSelfCarePeriod(selfCarePeriodDraft) === 'morning'
                                    ? 'bg-amber-400/20 border border-amber-400/45 text-amber-300'
                                    : 'text-zinc-400 hover:text-zinc-200 border border-transparent')
                                }
                              >
                                <Sun className="w-3.5 h-3.5 shrink-0" />
                                <span>Rotina diurna</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => setSelfCarePeriodDraft('night')}
                                className={
                                  'py-2 px-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition ' +
                                  (normalizeSelfCarePeriod(selfCarePeriodDraft) === 'night'
                                    ? 'bg-violet-500/20 border border-violet-400/45 text-violet-300'
                                    : 'text-zinc-400 hover:text-zinc-200 border border-transparent')
                                }
                              >
                                <Moon className="w-3.5 h-3.5 shrink-0" />
                                <span>Rotina noturna</span>
                              </button>
                            </div>
                          </div>

                          <input
                            type="text"
                            maxLength={48}
                            value={selfCareTitleDraft}
                            onChange={(e) => setSelfCareTitleDraft(e.target.value)}
                            placeholder="Nome personalizado (opcional)" 
                            className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-xs font-medium text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-emerald-500/60"
                          />

                          <div>
                            <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 block mb-1.5">
                              Categoria
                            </span>
                            <div className="grid grid-cols-4 gap-1 bg-zinc-900 p-1 rounded-xl border border-zinc-800">
                              {SELFCARE_CATEGORIES.map((cat) => (
                                <button
                                  key={'mod_cat_' + cat.id}
                                  type="button"
                                  onClick={() => setSelfCareCategoryDraft(cat.id)}
                                  className={
                                    'py-1.5 px-1 rounded-lg text-[10px] font-bold truncate transition ' +
                                    (selfCareCategoryDraft === cat.id
                                      ? 'bg-emerald-500 text-zinc-950'
                                      : 'text-zinc-400 hover:text-zinc-200')
                                  }
                                >
                                  {cat.label}
                                </button>
                              ))}
                            </div>
                          </div>

                          <div className="p-3 rounded-2xl bg-zinc-900/75 border border-zinc-800/80 space-y-2.5">
                            {(() => {
                              const validTime = /^([01]\d|2[0-3]):[0-5]\d$/.test(
                                String(selfCareTimeDraft || '').trim()
                              );
                              return (
                                <>
                                  <div className="flex items-center justify-between gap-2">
                                    <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                                      Horário (opcional)
                                    </span>
                                    {selfCareTimeDraft && (
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setSelfCareTimeDraft('');
                                          setSelfCareReminderDraft(false);
                                        }}
                                        className="text-[10px] font-semibold text-zinc-400 hover:text-zinc-200 transition"
                                      >
                                        Limpar
                                      </button>
                                    )}
                                  </div>

                                  <div className="relative w-full">
                                    <div className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2.5 text-xs font-bold text-zinc-100 tabular-nums flex items-center justify-between pointer-events-none">
                                      <div className="flex items-center gap-2">
                                        <Clock className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                                        <span className={validTime ? 'text-zinc-100' : 'text-zinc-400'}>
                                          {selfCareTimeDraft || '00:00'}
                                        </span>
                                      </div>
                                      <ChevronDown className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                                    </div>
                                    <input
                                      type="time"
                                      value={selfCareTimeDraft}
                                      onChange={(e) => {
                                        const val = e.target.value;
                                        setSelfCareTimeDraft(val);
                                        if (val) {
                                          setSelfCareReminderDraft(true);
                                        } else {
                                          setSelfCareReminderDraft(false);
                                        }
                                      }}
                                      style={{ colorScheme: 'dark' }}
                                      className="apx-time-input absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                                    />
                                  </div>

                                  <button
                                    type="button"
                                    onClick={async () => {
                                      if (!validTime) {
                                        triggerToast('Defina um horário para ativar o lembrete');
                                        return;
                                      }
                                      const nextVal = !selfCareReminderDraft;
                                      setSelfCareReminderDraft(nextVal);
                                      if (nextVal) {
                                        try {
                                          const perm = await LocalNotifications.checkPermissions();
                                          if (perm?.display !== 'granted') {
                                            await LocalNotifications.requestPermissions();
                                          }
                                        } catch (e) { logSoft('notif-permission', e); }
                                      }
                                    }}
                                    className="w-full py-2 px-3 rounded-xl bg-zinc-950 border border-zinc-800 flex items-center justify-between gap-2 text-left transition"
                                  >
                                    <div className="flex items-center gap-2 min-w-0">
                                      <Bell
                                        className={
                                          'w-3.5 h-3.5 shrink-0 ' +
                                          (selfCareReminderDraft && validTime
                                            ? 'text-emerald-400'
                                            : 'text-zinc-500')
                                        }
                                      />
                                      <span className="text-xs font-medium text-zinc-200 truncate">
                                        Notificar no horário
                                      </span>
                                    </div>
                                    <span
                                      className={
                                        'w-5 h-5 rounded-lg border flex items-center justify-center shrink-0 transition ' +
                                        (selfCareReminderDraft && validTime
                                          ? 'bg-emerald-500 border-emerald-400 text-zinc-950'
                                          : 'bg-zinc-900 border-zinc-700 text-transparent')
                                      }
                                    >
                                      <Check className="w-3.5 h-3.5" />
                                    </span>
                                  </button>
                                </>
                              );
                            })()}
                          </div>

                          {/* Multi-product & steps builder */}
                          <div className="space-y-2.5 p-3 rounded-2xl bg-zinc-900/70 border border-zinc-800/80">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-300 whitespace-nowrap">
                                Produtos e etapas ({selfCareStepsListDraft.length})
                              </span>
                              <button
                                type="button"
                                onClick={() => {
                                  setSelfCareSubTab('products');
                                  setShowSelfCareProductForm(true);
                                }}
                                className="w-[88px] py-1.5 rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-xs font-bold text-emerald-300 hover:bg-emerald-500/25 text-center whitespace-nowrap shrink-0 transition"
                              >
                                Cadastrar
                              </button>
                            </div>

                            {selfCareStepsListDraft.length > 0 && (
                              <div className="space-y-1.5">
                                {selfCareStepsListDraft.map((st, idx) => {
                                  const linkedP = st.productId
                                    ? allProducts.find((p) => p.id === st.productId)
                                    : null;
                                  const typeObj =
                                    SELFCARE_PRODUCT_TYPES.find(
                                      (t) => t.id === (linkedP?.iconType || 'other')
                                    ) || SELFCARE_PRODUCT_TYPES[5];
                                  return (
                                    <div
                                      key={'draft_st_' + st.id + '_' + idx}
                                      className="p-2 rounded-xl bg-zinc-950 border border-zinc-800 flex items-center justify-between gap-2"
                                    >
                                      <div className="flex items-center gap-2 min-w-0 flex-1">
                                        <span className="text-[10px] font-extrabold text-zinc-500 tabular-nums w-3.5 shrink-0">
                                          {idx + 1}.
                                        </span>
                                        {linkedP ? (
                                          <span
                                            className={
                                              'w-6 h-6 rounded-lg border flex items-center justify-center shrink-0 ' +
                                              typeObj.badge
                                            }
                                          >
                                            {renderSelfCareProductIcon(linkedP.iconType, 'w-3.5 h-3.5')}
                                          </span>
                                        ) : (
                                          <span className="w-6 h-6 rounded-lg bg-zinc-900 border border-zinc-800 text-zinc-400 flex items-center justify-center shrink-0">
                                            <Check className="w-3 h-3" />
                                          </span>
                                        )}
                                        <span className="text-xs font-semibold text-zinc-100 truncate">
                                          {st.label}
                                        </span>
                                      </div>

                                      <div className="flex items-center gap-1 shrink-0">
                                        {linkedP && (
                                          <input
                                            type="text"
                                            inputMode="decimal"
                                            maxLength={6}
                                          value={st.consumeAmount ?? ''}
                                            onChange={(e) => {
                                              const val = e.target.value;
                                              setSelfCareStepsListDraft((prev) =>
                                                prev.map((x, i2) =>
                                                  i2 === idx ? { ...x, consumeAmount: val } : x
                                                )
                                              );
                                            }}
                                            placeholder={linkedP.unit || 'ml'}
                                            title="Consumo por uso (opcional)"
                                            className="w-12 bg-zinc-900 border border-zinc-800 rounded-lg px-1.5 py-1 text-[10px] font-bold text-zinc-200 placeholder:text-zinc-500 text-center tabular-nums focus:outline-none focus:border-emerald-500"
                                          />
                                        )}
                                        <button
                                          type="button"
                                          disabled={idx === 0}
                                          onClick={() => {
                                            if (idx === 0) return;
                                            setSelfCareStepsListDraft((prev) => {
                                              const copy = [...prev];
                                              [copy[idx - 1], copy[idx]] = [copy[idx], copy[idx - 1]];
                                              return copy;
                                            });
                                          }}
                                          className="p-1 rounded-lg bg-zinc-900 border border-zinc-800 text-zinc-400 disabled:opacity-30"
                                          title="Subir etapa"
                                        >
                                          <ChevronUp className="w-3 h-3" />
                                        </button>
                                        <button
                                          type="button"
                                          disabled={idx === selfCareStepsListDraft.length - 1}
                                          onClick={() => {
                                            if (idx === selfCareStepsListDraft.length - 1) return;
                                            setSelfCareStepsListDraft((prev) => {
                                              const copy = [...prev];
                                              [copy[idx], copy[idx + 1]] = [copy[idx + 1], copy[idx]];
                                              return copy;
                                            });
                                          }}
                                          className="p-1 rounded-lg bg-zinc-900 border border-zinc-800 text-zinc-400 disabled:opacity-30"
                                          title="Descer etapa"
                                        >
                                          <ChevronDown className="w-3 h-3" />
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() =>
                                            setSelfCareStepsListDraft((prev) =>
                                              prev.filter((_, i2) => i2 !== idx)
                                            )
                                          }
                                          className="p-1 rounded-lg bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-rose-400"
                                          title="Remover etapa"
                                        >
                                          <X className="w-3 h-3" />
                                        </button>
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            )}

                            {allProducts.length > 0 && (
                              <div className="space-y-1.5">
                                <span className="text-[10px] text-zinc-400 block">
                                  Toque para adicionar produtos do inventário:
                                </span>
                                <div className="flex flex-wrap gap-1.5">
                                  {allProducts.map((prod) => {
                                    const alreadyAdded = selfCareStepsListDraft.some(
                                      (s) => s.productId === prod.id
                                    );
                                    const typeObj =
                                      SELFCARE_PRODUCT_TYPES.find(
                                        (t) => t.id === (prod.iconType || 'other')
                                      ) || SELFCARE_PRODUCT_TYPES[5];
                                    return (
                                      <button
                                        key={'pick_prod_' + prod.id}
                                        type="button"
                                        onClick={() => {
                                          if (selfCareStepsListDraft.length >= 12) {
                                            triggerToast('Limite de 12 etapas por rotina');
                                            return;
                                          }
                                          setSelfCareStepsListDraft((prev) => [
                                            ...prev,
                                            {
                                              id:
                                                'st_' +
                                                Date.now() +
                                                '_' +
                                                randSuffix(6),
                                              label: prod.name,
                                              productId: prod.id,
                                              consumeAmount: ''
                                            }
                                          ]);
                                        }}
                                        className={
                                          'px-2.5 py-1.5 rounded-xl border text-[11px] font-semibold flex items-center gap-1.5 transition ' +
                                          (alreadyAdded
                                            ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                                            : 'bg-zinc-950 border-zinc-800 text-zinc-200 hover:border-zinc-700')
                                        }
                                      >
                                        <span className={typeObj.badge.split(' ')[0]}>
                                          {renderSelfCareProductIcon(prod.iconType, 'w-3.5 h-3.5')}
                                        </span>
                                        <span className="truncate max-w-[130px]">{prod.name}</span>
                                      </button>
                                    );
                                  })}
                                </div>
                              </div>
                            )}

                            <div className="flex items-center justify-between gap-2">
                              <input
                                type="text"
                                maxLength={48}
                                value={selfCareCustomStepDraft}
                                onChange={(e) => setSelfCareCustomStepDraft(e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') {
                                    e.preventDefault();
                                    const clean = String(selfCareCustomStepDraft || '').trim();
                                    if (!clean) return;
                                    if (selfCareStepsListDraft.length >= 12) {
                                      triggerToast('Limite de 12 etapas por rotina');
                                      return;
                                    }
                                    setSelfCareStepsListDraft((prev) => [
                                      ...prev,
                                      {
                                        id: 'st_' + Date.now() + '_c',
                                        label: clean,
                                        productId: '',
                                        consumeAmount: ''
                                      }
                                    ]);
                                    setSelfCareCustomStepDraft('');
                                  }
                                }}
                                placeholder="Etapa livre (ex: Lavar rosto)"
                                className="flex-1 min-w-0 bg-zinc-950 border border-zinc-800 rounded-xl px-2.5 py-1.5 text-xs text-zinc-200 placeholder:text-zinc-500 focus:outline-none focus:border-emerald-500/60"
                              />
                              <button
                                type="button"
                                onClick={() => {
                                  const clean = String(selfCareCustomStepDraft || '').trim();
                                  if (!clean) return;
                                  if (selfCareStepsListDraft.length >= 12) {
                                    triggerToast('Limite de 12 etapas por rotina');
                                    return;
                                  }
                                  setSelfCareStepsListDraft((prev) => [
                                    ...prev,
                                    {
                                      id: 'st_' + Date.now() + '_c',
                                      label: clean,
                                      productId: '',
                                      consumeAmount: ''
                                    }
                                  ]);
                                  setSelfCareCustomStepDraft('');
                                }}
                                className="w-[88px] py-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 border border-zinc-700/60 text-xs font-bold text-zinc-100 text-center whitespace-nowrap shrink-0 transition"
                              >
                                Adicionar
                              </button>
                            </div>
                          </div>

                          <div>
                            <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 block mb-1.5">
                              Frequência
                            </span>
                            <div className="grid grid-cols-3 gap-1.5 bg-zinc-900 p-1 rounded-xl border border-zinc-800">
                              {[
                                { id: 'daily', label: 'Diário' },
                                { id: 'weekly', label: 'Dias semana' },
                                { id: 'cycle', label: 'Ciclo ON/OFF' }
                              ].map((fq) => (
                                <button
                                  key={'mod_fq_' + fq.id}
                                  type="button"
                                  onClick={() => setSelfCareFreqTypeDraft(fq.id)}
                                  className={
                                    'py-1.5 rounded-lg text-[10px] font-bold transition ' +
                                    (selfCareFreqTypeDraft === fq.id
                                      ? 'bg-emerald-500 text-zinc-950'
                                      : 'text-zinc-400 hover:text-zinc-200')
                                  }
                                >
                                  {fq.label}
                                </button>
                              ))}
                            </div>
                          </div>

                          {selfCareFreqTypeDraft === 'weekly' && (
                            <div className="grid grid-cols-7 gap-1">
                              {DAYS_SHORT.map((dLabel, dIdx) => {
                                const activeDay = selfCareWeekDaysDraft.includes(dIdx);
                                return (
                                  <button
                                    key={'mod_wk_' + dIdx}
                                    type="button"
                                    onClick={() =>
                                      setSelfCareWeekDaysDraft((prev) =>
                                        prev.includes(dIdx)
                                          ? prev.filter((x) => x !== dIdx)
                                          : [...prev, dIdx]
                                      )
                                    }
                                    className={
                                      'py-1.5 rounded-lg text-[10px] font-bold border transition ' +
                                      (activeDay
                                        ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300'
                                        : 'bg-zinc-900 border-zinc-800 text-zinc-400')
                                    }
                                  >
                                    {dLabel}
                                  </button>
                                );
                              })}
                            </div>
                          )}

                          {selfCareFreqTypeDraft === 'cycle' && (
                            <div className="grid grid-cols-3 gap-2 bg-zinc-900/90 border border-zinc-800 rounded-2xl p-2.5">
                              <div>
                                <label className="text-[10px] text-zinc-400 block mb-1">Dias ON</label>
                                <input
                                  type="text"
                                  inputMode="numeric"
                                  maxLength={2}
                                  value={selfCareCycleOnDraft}
                                  onChange={(e) =>
                                    setSelfCareCycleOnDraft(sanitizeIntMax(e.target.value, 30, 2))
                                  }
                                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-2.5 py-1.5 text-xs font-bold text-zinc-100 tabular-nums"
                                />
                              </div>
                              <div>
                                <label className="text-[10px] text-zinc-400 block mb-1">Dias OFF</label>
                                <input
                                  type="text"
                                  inputMode="numeric"
                                  maxLength={2}
                                  value={selfCareCycleOffDraft}
                                  onChange={(e) =>
                                    setSelfCareCycleOffDraft(sanitizeIntMax(e.target.value, 30, 2))
                                  }
                                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-2.5 py-1.5 text-xs font-bold text-zinc-100 tabular-nums"
                                />
                              </div>
                              <div>
                                <label className="text-[10px] text-zinc-400 block mb-1">Início</label>
                                <input
                                  type="date"
                                  value={selfCareCycleStartDraft}
                                  onChange={(e) => setSelfCareCycleStartDraft(e.target.value)}
                                  style={{ colorScheme: 'dark' }}
                                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-2 py-1.5 text-[11px] font-bold text-zinc-100 tabular-nums"
                                />
                              </div>
                              <div className="col-span-3 pt-1.5 border-t border-zinc-800/70 flex flex-wrap items-center gap-1.5">
                                <span className="text-[10px] font-semibold text-zinc-400">Prévia:</span>
                                {[0, 1, 2, 3].map((offset) => {
                                  const d = new Date();
                                  d.setDate(d.getDate() + offset);
                                  const dk = getTodayKey(d);
                                  const dayLabel =
                                    offset === 0 ? 'Hoje' : offset === 1 ? 'Amanhã' : `+${offset}d`;
                                  const sim = evaluateSelfCareItemForDate(
                                    {
                                      active: true,
                                      freqType: 'cycle',
                                      cycleOnDays: selfCareCycleOnDraft,
                                      cycleOffDays: selfCareCycleOffDraft,
                                      cycleStartDate: selfCareCycleStartDraft
                                    },
                                    dk
                                  );
                                  return (
                                    <span
                                      key={'mod_sim_' + offset}
                                      className={
                                        'px-2 py-0.5 rounded-md border text-[10px] font-bold tabular-nums ' +
                                        (sim.isScheduled
                                          ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300'
                                          : 'bg-zinc-950 border-zinc-800 text-zinc-400')
                                      }
                                    >
                                      {dayLabel}: {sim.isScheduled ? 'ON' : 'OFF'}
                                    </span>
                                  );
                                })}
                              </div>
                            </div>
                          )}

                          <input
                            type="text"
                            maxLength={80}
                            value={selfCareNoteDraft}
                            onChange={(e) => setSelfCareNoteDraft(e.target.value)}
                            placeholder="Observação rápida (opcional)"
                            className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-zinc-200 placeholder:text-zinc-500"
                          />

                          <button
                            type="button"
                            onClick={() => setSelfCarePausedDraft((prev) => !prev)}
                            className="w-full py-2 px-3 rounded-xl bg-zinc-900 border border-zinc-800 flex items-center justify-between gap-2 text-left transition"
                          >
                            <span className="text-xs font-medium text-zinc-200">
                              Pausar rotina temporariamente
                            </span>
                            <span
                              className={
                                'w-5 h-5 rounded-lg border flex items-center justify-center shrink-0 transition ' +
                                (selfCarePausedDraft
                                  ? 'bg-emerald-500 border-emerald-400 text-zinc-950'
                                  : 'bg-zinc-950 border-zinc-700 text-transparent')
                              }
                            >
                              <Check className="w-3.5 h-3.5" />
                            </span>
                          </button>

                          <button
                            type="submit"
                            className="w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-extrabold text-xs transition"
                          >
                            {editingSelfCareId ? 'Salvar alterações' : 'Salvar rotina'}
                          </button>
                        </form>
                      )}

                      {!showSelfCareManager && allRoutines.length > 0 && (
                        <div className="grid grid-cols-5 gap-1">
                          {[
                            { id: 'all', label: 'Tudo' },
                            ...SELFCARE_CATEGORIES.map((c) => ({ id: c.id, label: c.label }))
                          ].map((cat) => (
                            <button
                              key={'sc_mod_cat_' + cat.id}
                              type="button"
                              onClick={() => setSelfCareCategoryFilter(cat.id)}
                              className={
                                'py-1.5 px-1 rounded-full text-[10px] font-bold border truncate text-center transition ' +
                                (selfCareCategoryFilter === cat.id
                                  ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                                  : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-zinc-200')
                              }
                            >
                              {cat.label}
                            </button>
                          ))}
                        </div>
                      )}

                      {filteredRoutines.length === 0 ? (
                        !showSelfCareManager && (
                          <div className="p-4 rounded-2xl bg-zinc-950/70 border border-zinc-800/70 text-center space-y-1.5">
                            <p className="text-xs font-semibold text-zinc-300">
                              {allRoutines.length === 0
                                ? 'Nenhuma rotina cadastrada'
                                : 'Nenhuma rotina ativa hoje neste filtro'}
                            </p>
                            <p className="text-[11px] text-zinc-500">
                              {allRoutines.length === 0
                                ? 'Toque em "Nova rotina" para criar sua rotina diurna ou noturna.'
                                : 'Altere o filtro acima ou adicione uma nova rotina.'}
                            </p>
                          </div>
                        )
                      ) : (
                        <div className="space-y-3">
                          {filteredRoutines.map(({ item, evalInfo, isDone, isLate }) => {
                            const catObj =
                              SELFCARE_CATEGORIES.find((c) => c.id === item.category) ||
                              SELFCARE_CATEGORIES[0];
                            const normPer = normalizeSelfCarePeriod(item.period);
                            const periodObj =
                              SELFCARE_PERIODS.find((p) => p.id === normPer) ||
                              SELFCARE_PERIODS[0];
                            const steps = normalizeSelfCareSteps(item, allProducts);
                            const checkedSteps = Array.isArray(dayStepMap[item.id])
                              ? dayStepMap[item.id]
                              : [];
                            const freqLabel =
                              item.freqType === 'daily'
                                ? 'Diariamente'
                                : item.freqType === 'weekly'
                                ? (Array.isArray(item.weekDays) ? item.weekDays : [])
                                    .map((d) => DAYS_SHORT[d])
                                    .join(', ')
                                : `Ciclo ${item.cycleOnDays || 1}d ON / ${item.cycleOffDays || 2}d OFF`;
                            const startShort = formatShortBrDate(
                              item.cycleStartDate || item.createdDate || todayKey
                            );
                            const isMenuOpen = selfCareMenuOpenId === item.id;

                            return (
                              <div
                                key={'sc_rcard_' + item.id}
                                className={
                                  'p-3.5 rounded-2xl border space-y-3 transition ' +
                                  (isDone
                                    ? 'bg-zinc-950/90 border-emerald-500/30'
                                    : 'bg-zinc-950/80 border-zinc-800/80')
                                }
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <div className="flex items-center gap-2.5 min-w-0">
                                    <div
                                      className={
                                        'w-10 h-10 rounded-full border flex items-center justify-center shrink-0 ' +
                                        (item.period === 'morning'
                                          ? 'bg-amber-500/15 border-amber-500/35 text-amber-400'
                                          : item.period === 'night'
                                          ? 'bg-violet-500/15 border-violet-500/35 text-violet-400'
                                          : 'bg-emerald-500/15 border-emerald-500/35 text-emerald-400')
                                      }
                                    >
                                      {item.period === 'morning' ? (
                                        <Sun className="w-5 h-5" />
                                      ) : item.period === 'night' ? (
                                        <Moon className="w-5 h-5" />
                                      ) : (
                                        <Sparkles className="w-5 h-5" />
                                      )}
                                    </div>
                                    <div className="min-w-0">
                                      <p className="text-sm font-bold text-zinc-100 truncate">
                                        {item.title}
                                      </p>
                                      <p className="text-[11px] text-zinc-400 truncate">
                                        {catObj.label} • {periodObj.label}
                                        {item.freqType === 'cycle' ? ` • ${evalInfo.statusLabel}` : ''}
                                      </p>
                                    </div>
                                  </div>

                                  <div className="flex items-center gap-1.5 shrink-0">
                                    <button
                                      type="button"
                                      onClick={() => handleToggleSelfCareDoneToday(item.id)}
                                      className={
                                        'px-2.5 py-1 rounded-full text-[11px] font-bold border flex items-center gap-1.5 transition ' +
                                        (isDone
                                          ? 'bg-emerald-500/15 border-emerald-500/45 text-emerald-300'
                                          : isLate
                                          ? 'bg-rose-500/15 border-rose-500/40 text-rose-300'
                                          : 'bg-zinc-900 border-zinc-700 text-zinc-200 hover:border-emerald-500/40')
                                      }
                                    >
                                      <span
                                        className={
                                          'w-4 h-4 rounded-full border flex items-center justify-center shrink-0 transition ' +
                                          (isDone
                                            ? 'bg-emerald-500 border-emerald-400 text-zinc-950'
                                            : 'bg-zinc-950 border-zinc-600 text-transparent')
                                        }
                                      >
                                        <Check className="w-2.5 h-2.5" />
                                      </span>
                                      <span>
                                        {isDone ? 'Concluída' : isLate ? 'Atrasada' : 'Concluir'}
                                      </span>
                                    </button>

                                    <button
                                      type="button"
                                      onClick={() =>
                                        setSelfCareMenuOpenId(isMenuOpen ? null : item.id)
                                      }
                                      className="p-1 rounded-lg text-zinc-400 hover:text-zinc-100 transition"
                                      title="Opções"
                                    >
                                      <MoreVertical className="w-4 h-4" />
                                    </button>
                                  </div>
                                </div>

                                {isMenuOpen && (
                                  <div className="flex items-center justify-end gap-2 pt-1">
                                    <button
                                      type="button"
                                      onClick={() => handleEditSelfCareItem(item)}
                                      className="px-2.5 py-1 rounded-lg bg-zinc-900 border border-zinc-800 text-[11px] font-semibold text-emerald-400"
                                    >
                                      Editar
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setSelfCareMenuOpenId(null);
                                        handleDeleteSelfCareItem(item.id);
                                      }}
                                      className="px-2.5 py-1 rounded-lg bg-zinc-900 border border-zinc-800 text-[11px] font-semibold text-rose-400"
                                    >
                                      Remover
                                    </button>
                                  </div>
                                )}

                                {steps.length === 0 && allProducts.length > 0 && (
                                  <div className="pt-2 border-t border-zinc-800/70 flex items-center justify-between gap-2">
                                    <span className="text-[11px] text-zinc-500">
                                      Nenhum produto vinculado a esta rotina
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() => handleEditSelfCareItem(item)}
                                      className="px-2.5 py-1 rounded-full bg-zinc-900 border border-zinc-700 text-[10px] font-bold text-emerald-300 hover:border-emerald-500/40 whitespace-nowrap shrink-0 transition"
                                    >
                                      Vincular produtos
                                    </button>
                                  </div>
                                )}

                                {steps.length > 0 && (
                                  <div className="flex flex-wrap gap-2 pt-2 border-t border-zinc-800/70">
                                    {steps.map((stObj, sIdx) => {
                                      const stDone = isDone || checkedSteps.includes(sIdx);
                                      const linkedProd = stObj.productId
                                        ? allProducts.find((p) => p.id === stObj.productId)
                                        : null;
                                      const typeObj = linkedProd
                                        ? SELFCARE_PRODUCT_TYPES.find(
                                            (t) => t.id === (linkedProd.iconType || 'other')
                                          ) || SELFCARE_PRODUCT_TYPES[5]
                                        : null;
                                      return (
                                        <button
                                          key={'st_' + item.id + '_' + sIdx}
                                          type="button"
                                          onClick={() => handleToggleSelfCareStepToday(item, sIdx)}
                                          className={
                                            'flex items-center gap-1.5 text-left py-1 px-2 rounded-full border transition ' +
                                            (stDone
                                              ? 'bg-emerald-500/10 border-emerald-500/35'
                                              : 'bg-zinc-900/70 border-zinc-800 hover:border-zinc-700')
                                          }
                                        >
                                          <span
                                            className={
                                              'w-4 h-4 rounded-full border flex items-center justify-center shrink-0 transition ' +
                                              (stDone
                                                ? 'bg-emerald-500/25 border-emerald-400 text-emerald-300'
                                                : 'bg-zinc-950 border-zinc-700 text-transparent')
                                            }
                                          >
                                            <Check className="w-2.5 h-2.5" />
                                          </span>
                                          {linkedProd && typeObj && (
                                            <span className={typeObj.badge.split(' ')[0] + ' shrink-0'}>
                                              {renderSelfCareProductIcon(linkedProd.iconType, 'w-3 h-3')}
                                            </span>
                                          )}
                                          <span
                                            className={
                                              'text-[11px] font-medium ' +
                                              (stDone ? 'text-zinc-100' : 'text-zinc-400')
                                            }
                                          >
                                            {stObj.label}
                                          </span>
                                        </button>
                                      );
                                    })}
                                  </div>
                                )}

                                <div className="flex items-center justify-between gap-2 pt-2 border-t border-zinc-800/70 text-[10px] text-zinc-400">
                                  <span className="flex items-center gap-1 tabular-nums">
                                    {item.time && item.reminderEnabled ? (
                                      <Bell className="w-3 h-3 text-emerald-400" />
                                    ) : (
                                      <Clock className="w-3 h-3 text-zinc-500" />
                                    )}
                                    <span>{item.time || periodObj.label}</span>
                                  </span>
                                  <span className="flex items-center gap-1 truncate">
                                    <Repeat className="w-3 h-3 text-zinc-500 shrink-0" />
                                    <span className="truncate">{freqLabel}</span>
                                  </span>
                                  {startShort && (
                                    <span className="flex items-center gap-1 tabular-nums shrink-0">
                                      <Calendar className="w-3 h-3 text-zinc-500" />
                                      <span>Início: {startShort}</span>
                                    </span>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}

                      {todayPausedOrOff.length > 0 && (
                        <div className="pt-1 flex flex-wrap items-center gap-1.5">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                            Pausa hoje:
                          </span>
                          {todayPausedOrOff.map(({ item, evalInfo }) => (
                            <button
                              key={'mod_rest_' + item.id}
                              type="button"
                              onClick={() => handleEditSelfCareItem(item)}
                              className="px-2 py-0.5 rounded-lg bg-zinc-950 border border-zinc-800 text-[10px] text-zinc-400 hover:text-zinc-200"
                            >
                              {item.title} ({evalInfo.statusLabel})
                            </button>
                          ))}
                        </div>
                      )}
                    </section>

                    {/* Section: Próximas Rotinas */}
                    {nextUpcoming && (() => {
                      const uItem = nextUpcoming.item;
                      const uCat =
                        SELFCARE_CATEGORIES.find((c) => c.id === uItem.category) ||
                        SELFCARE_CATEGORIES[0];
                      const uPeriod =
                        SELFCARE_PERIODS.find((p) => p.id === uItem.period) ||
                        SELFCARE_PERIODS[0];
                      const uNorm = normalizeSelfCareSteps(uItem, allProducts);
                      const uSteps = uNorm.length > 0 ? uNorm : [{ id: 'u0', label: uItem.title }];
                      const uChecked = Array.isArray(dayStepMap[uItem.id]) ? dayStepMap[uItem.id] : [];

                      return (
                        <section className="bg-zinc-900/60 border border-zinc-800/80 rounded-3xl p-4 space-y-3">
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2 min-w-0">
                              <Bell className="w-4 h-4 text-emerald-400 shrink-0" />
                              <h4 className="text-sm font-extrabold text-zinc-100 truncate">
                                Próximas Rotinas
                              </h4>
                              <span className="px-2 py-0.5 rounded-full bg-sky-500/15 border border-sky-500/30 text-[10px] font-bold text-sky-300 tabular-nums shrink-0">
                                {upcomingPending.length}
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() => setShowUpcomingSelfCare((prev) => !prev)}
                              className="px-3 py-1 rounded-full bg-zinc-950 border border-zinc-800 text-[11px] font-bold text-zinc-300 hover:text-zinc-100 transition shrink-0"
                            >
                              {showUpcomingSelfCare ? 'Ocultar' : 'Ver'}
                            </button>
                          </div>

                          {showUpcomingSelfCare && (
                          <div className="p-3.5 rounded-2xl bg-zinc-950/85 border border-zinc-800/80 space-y-3">
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex items-center gap-2.5 min-w-0">
                                <div
                                  className={
                                    'w-10 h-10 rounded-full border flex items-center justify-center shrink-0 ' +
                                    (uItem.period === 'night'
                                      ? 'bg-violet-500/15 border-violet-500/35 text-violet-400'
                                      : uItem.period === 'morning'
                                      ? 'bg-amber-500/15 border-amber-500/35 text-amber-400'
                                      : 'bg-emerald-500/15 border-emerald-500/35 text-emerald-400')
                                  }
                                >
                                  {uItem.period === 'night' ? (
                                    <Moon className="w-5 h-5" />
                                  ) : uItem.period === 'morning' ? (
                                    <Sun className="w-5 h-5" />
                                  ) : (
                                    <Sparkles className="w-5 h-5" />
                                  )}
                                </div>
                                <div className="min-w-0">
                                  <p className="text-sm font-bold text-zinc-100 truncate">
                                    {uItem.title}
                                  </p>
                                  <p className="text-[11px] text-zinc-400 truncate">
                                    {uCat.label} • {uPeriod.label}
                                  </p>
                                </div>
                              </div>

                              <div className="text-right shrink-0">
                                <p className="text-[11px] font-semibold text-zinc-200 tabular-nums">
                                  Hoje{uItem.time ? ` • ${uItem.time}` : ''}
                                </p>
                                <span className="inline-block mt-1 px-2 py-0.5 rounded-full bg-violet-500/15 border border-violet-500/35 text-[10px] font-bold text-violet-300">
                                  {nextUpcoming.isLate ? 'Atrasada' : 'Em breve'}
                                </span>
                              </div>
                            </div>

                            <div className="flex items-center justify-between gap-2 pt-1">
                              <div className="flex items-center gap-1 flex-1 min-w-0 overflow-hidden">
                                {uSteps.slice(0, 4).map((_, idx) => {
                                  const stepDone = uChecked.includes(idx);
                                  return (
                                    <React.Fragment key={'up_trk_' + idx}>
                                      <span
                                        className={
                                          'w-6 h-6 rounded-full border text-[10px] font-bold flex items-center justify-center shrink-0 tabular-nums ' +
                                          (stepDone
                                            ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300'
                                            : 'bg-zinc-900 border-zinc-700 text-zinc-400')
                                        }
                                      >
                                        {idx + 1}
                                      </span>
                                      {idx < Math.min(uSteps.length, 4) - 1 && (
                                        <span className="h-[1px] flex-1 bg-zinc-800 min-w-[8px]" />
                                      )}
                                    </React.Fragment>
                                  );
                                })}
                              </div>

                              <button
                                type="button"
                                onClick={() => handleToggleSelfCareDoneToday(uItem.id)}
                                className="px-3 py-1.5 rounded-full bg-violet-500/15 hover:bg-violet-500/25 border border-violet-500/35 text-violet-200 text-[11px] font-bold flex items-center gap-1 shrink-0 transition"
                              >
                                <Play className="w-3 h-3" />
                                <span>Concluir</span>
                              </button>
                            </div>
                          </div>
                          )}
                        </section>
                      );
                    })()}

                    {/* Section: Produtos Associados (2-column grid) */}
                    <section className="bg-zinc-900/60 border border-zinc-800/80 rounded-3xl p-4 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <Package className="w-4 h-4 text-sky-400" />
                          <h4 className="text-sm font-extrabold text-zinc-100">
                            Produtos Associados
                          </h4>
                        </div>
                        <button
                          type="button"
                          onClick={() => setSelfCareSubTab('products')}
                          className="text-xs font-bold text-sky-300 hover:underline"
                        >
                          Ver todos
                        </button>
                      </div>

                      {associatedProducts.length === 0 ? (
                        <button
                          type="button"
                          onClick={() => {
                            setSelfCareSubTab('products');
                            setShowSelfCareProductForm(true);
                          }}
                          className="w-full p-3.5 rounded-2xl bg-zinc-950/70 border border-dashed border-zinc-800 text-xs text-zinc-400 hover:text-zinc-200 hover:border-zinc-700 transition"
                        >
                          Cadastre seus produtos de skincare ou capilar para acompanhar estoque e validade.
                        </button>
                      ) : (
                        <div className="grid grid-cols-2 gap-2.5">
                          {associatedProducts.map((prod) => {
                            const info = getProductAlertInfo(prod, todayKey);
                            const initQty = Math.max(Number(prod.initialQuantity) || 0, Number(prod.quantity) || 0, 1);
                            const stockPct = Math.min(100, Math.max(8, Math.round(((Number(prod.quantity) || 0) / initQty) * 100)));
                            const hasRose = info.alerts.some((a) => a.tone === 'rose');
                            const hasAmber = info.alerts.some((a) => a.tone === 'amber');
                            const barColor = hasRose
                              ? 'bg-rose-500'
                              : hasAmber
                              ? 'bg-amber-400'
                              : 'bg-emerald-400';
                            const subText =
                              info.alerts[0]?.label ||
                              `${Number(prod.quantity) || 0} ${prod.unit || 'ml'}`;

                            return (
                              <button
                                key={'assoc_p_' + prod.id}
                                type="button"
                                onClick={() => setSelfCareSubTab('products')}
                                className="p-3 rounded-2xl bg-zinc-950/85 border border-zinc-800/80 hover:border-zinc-700 text-left space-y-2 transition"
                              >
                                <div className="flex items-center gap-2 min-w-0">
                                  <div
                                    className={
                                      'w-8 h-8 rounded-xl border flex items-center justify-center shrink-0 ' +
                                      (
                                        SELFCARE_PRODUCT_TYPES.find(
                                          (t) => t.id === (prod.iconType || 'other')
                                        ) || SELFCARE_PRODUCT_TYPES[5]
                                      ).badge
                                    }
                                  >
                                    {renderSelfCareProductIcon(prod.iconType, 'w-4 h-4')}
                                  </div>
                                  <div className="min-w-0">
                                    <p className="text-xs font-bold text-zinc-100 truncate">
                                      {prod.name}
                                    </p>
                                    <p className="text-[10px] text-zinc-400 truncate tabular-nums">
                                      {subText}
                                    </p>
                                  </div>
                                </div>
                                <div className="w-full h-1.5 bg-zinc-900 rounded-full overflow-hidden">
                                  <div
                                    className={'h-full rounded-full ' + barColor}
                                    style={{ width: stockPct + '%' }}
                                  />
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </section>
                  </>
                )}

                {selfCareSubTab === 'products' && (
                  <div className="space-y-4">
                    <div className="grid grid-cols-5 gap-1">
                      {[
                        { id: 'all', label: 'Tudo' },
                        ...SELFCARE_CATEGORIES.map((c) => ({ id: c.id, label: c.label }))
                      ].map((cat) => (
                        <button
                          key={'sc_p_cat_' + cat.id}
                          type="button"
                          onClick={() => setSelfCareCategoryFilter(cat.id)}
                          className={
                            'py-1.5 px-1 rounded-full text-[10px] font-bold border truncate text-center transition ' +
                            (selfCareCategoryFilter === cat.id
                              ? 'bg-sky-500/15 border-sky-500/40 text-sky-300'
                              : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-zinc-200')
                          }
                        >
                          {cat.label}
                        </button>
                      ))}
                    </div>

                    <section className="bg-zinc-900/60 border border-zinc-800/70 rounded-3xl p-4 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <h4 className="text-xs font-extrabold text-zinc-100">
                            Inventário de produtos ({allProducts.length})
                          </h4>
                          <p className="text-[10px] text-zinc-400">
                            Estoque, validade/PAO e vínculo com rotinas
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            if (showSelfCareProductForm) {
                              resetSelfCareProductForm();
                              setShowSelfCareProductForm(false);
                            } else {
                              resetSelfCareProductForm();
                              setShowSelfCareProductForm(true);
                            }
                          }}
                          className="px-3 py-1.5 rounded-full bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 text-xs font-bold transition"
                        >
                          {showSelfCareProductForm ? 'Ocultar' : 'Novo produto'}
                        </button>
                      </div>

                      {showSelfCareProductForm && (
                        <form
                          onSubmit={handleSaveSelfCareProduct}
                          className="pt-3 border-t border-zinc-800/80 space-y-2.5"
                        >
                          <input
                            type="text"
                            maxLength={50}
                            value={scProdNameDraft}
                            onChange={(e) => setScProdNameDraft(e.target.value)}
                            placeholder="Nome do produto (ex: Protetor Solar FPS 60)"
                            className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-xs font-semibold text-zinc-100 focus:outline-none focus:border-emerald-500"
                          />
                          <input
                            type="text"
                            maxLength={36}
                            value={scProdBrandDraft}
                            onChange={(e) => setScProdBrandDraft(e.target.value)}
                            placeholder="Marca (opcional)"
                            className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-zinc-200 focus:outline-none focus:border-emerald-500"
                          />

                          <div>
                            <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 block mb-1.5">
                              Categoria
                            </span>
                            <div className="grid grid-cols-4 gap-1 bg-zinc-950 p-1 rounded-xl border border-zinc-800">
                              {SELFCARE_CATEGORIES.map((c) => (
                                <button
                                  key={'pcat_' + c.id}
                                  type="button"
                                  onClick={() => setScProdCatDraft(c.id)}
                                  className={
                                    'py-1.5 px-1 rounded-lg text-[10px] font-bold truncate transition ' +
                                    (scProdCatDraft === c.id
                                      ? 'bg-emerald-500 text-zinc-950'
                                      : 'text-zinc-400 hover:text-zinc-200')
                                  }
                                >
                                  {c.label}
                                </button>
                              ))}
                            </div>
                          </div>

                          <div>
                            <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 block mb-1.5">
                              Símbolo do produto
                            </span>
                            <div className="grid grid-cols-3 gap-1.5">
                              {SELFCARE_PRODUCT_TYPES.map((tp) => {
                                const selected = scProdIconTypeDraft === tp.id;
                                return (
                                  <button
                                    key={'ptype_' + tp.id}
                                    type="button"
                                    onClick={() => setScProdIconTypeDraft(tp.id)}
                                    className={
                                      'py-2 px-2 rounded-xl border text-[11px] font-bold flex items-center justify-center gap-1.5 transition ' +
                                      (selected
                                        ? tp.badge
                                        : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-zinc-200')
                                    }
                                  >
                                    {renderSelfCareProductIcon(tp.id, 'w-3.5 h-3.5 shrink-0')}
                                    <span className="truncate">{tp.label}</span>
                                  </button>
                                );
                              })}
                            </div>
                          </div>

                          <div className="grid grid-cols-3 gap-2">
                            <div>
                              <label className="text-[10px] text-zinc-400 block mb-1">Quantidade</label>
                              <input
                                type="text"
                                inputMode="decimal"
                                maxLength={6}
                          value={scProdQtyDraft}
                                onChange={(e) => setScProdQtyDraft(e.target.value)}
                                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-2.5 py-1.5 text-xs font-bold text-zinc-100 tabular-nums"
                              />
                            </div>
                            <div>
                              <label className="text-[10px] text-zinc-400 block mb-1">Unidade</label>
                              <input
                                type="text"
                                maxLength={10}
                                value={scProdUnitDraft}
                                onChange={(e) => setScProdUnitDraft(e.target.value)}
                                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-2.5 py-1.5 text-xs text-zinc-200"
                              />
                            </div>
                            <div>
                              <label className="text-[10px] text-zinc-400 block mb-1">Alerta baixo</label>
                              <input
                                type="text"
                                inputMode="decimal"
                                maxLength={6}
                          value={scProdMinQtyDraft}
                                onChange={(e) => setScProdMinQtyDraft(e.target.value)}
                                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-2.5 py-1.5 text-xs font-bold text-zinc-100 tabular-nums"
                              />
                            </div>
                          </div>

                          <div className="grid grid-cols-3 gap-2">
                            <div>
                              <label className="text-[10px] text-zinc-400 block mb-1">Abertura</label>
                              <div className="bg-zinc-950 border border-zinc-800 focus-within:border-emerald-500 rounded-xl px-2 py-1.5 flex items-center gap-1">
                                <input
                                  type="text"
                                  inputMode="numeric"
                                  maxLength={10}
                                  value={scProdOpenedDraft}
                                  onChange={(e) =>
                                    setScProdOpenedDraft(applyGenericDateMask(e.target.value))
                                  }
                                  placeholder="DD/MM/AAAA"
                                  className="w-full bg-transparent text-[11px] font-semibold text-zinc-100 placeholder:text-zinc-600 tabular-nums focus:outline-none"
                                />
                              </div>
                            </div>
                            <div>
                              <label className="text-[10px] text-zinc-400 block mb-1">Validade</label>
                              <div className="bg-zinc-950 border border-zinc-800 focus-within:border-emerald-500 rounded-xl px-2 py-1.5 flex items-center gap-1">
                                <input
                                  type="text"
                                  inputMode="numeric"
                                  maxLength={10}
                                  value={scProdExpiryDraft}
                                  onChange={(e) =>
                                    setScProdExpiryDraft(applyGenericDateMask(e.target.value))
                                  }
                                  placeholder="DD/MM/AAAA"
                                  className="w-full bg-transparent text-[11px] font-semibold text-zinc-100 placeholder:text-zinc-600 tabular-nums focus:outline-none"
                                />
                              </div>
                            </div>
                            <div>
                              <label className="text-[10px] text-zinc-400 block mb-1">PAO (meses)</label>
                              <input
                                type="text"
                                inputMode="numeric"
                                maxLength={2}
                                value={scProdPaoDraft}
                                onChange={(e) =>
                                  setScProdPaoDraft(sanitizeIntMax(e.target.value, 60, 2))
                                }
                                placeholder="Ex: 6"
                                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-2.5 py-1.5 text-xs font-bold text-zinc-100 tabular-nums focus:outline-none focus:border-emerald-500"
                              />
                            </div>
                          </div>

                          <div className="grid grid-cols-2 gap-2">
                            <input
                              type="text"
                              inputMode="decimal"
                              maxLength={10}
                        value={scProdPriceDraft}
                              onChange={(e) => setScProdPriceDraft(e.target.value)}
                              placeholder="Preço pago (R$)"
                              className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-zinc-200 tabular-nums"
                            />
                            <input
                              type="text"
                              maxLength={90}
                              value={scProdNoteDraft}
                              onChange={(e) => setScProdNoteDraft(e.target.value)}
                              placeholder="Observação"
                              className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-zinc-200"
                            />
                          </div>

                          <div className="space-y-1.5">
                            <button
                              type="button"
                              onClick={() => setScProdAddToFinanceDraft((prev) => !prev)}
                              className={
                                'w-full px-3 py-2 rounded-xl border flex items-center justify-between gap-2 text-left transition ' +
                                (scProdAddToFinanceDraft
                                  ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-200'
                                  : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-zinc-200')
                              }
                            >
                              <div className="min-w-0">
                                <span className="text-[11px] font-bold block">Lançar gasto em Finanças</span>
                                <span className="text-[10px] text-zinc-500 block">
                                  {scProdAddToFinanceDraft
                                    ? scProdFinanceRecurringDraft
                                      ? 'Despesa mensal recorrente'
                                      : 'Despesa avulsa na data de hoje'
                                    : 'Opcional: escolha avulsa ou mensal ao ativar'}
                                </span>
                              </div>
                              <span
                                className={
                                  'w-4 h-4 rounded-md border flex items-center justify-center shrink-0 ' +
                                  (scProdAddToFinanceDraft
                                    ? 'bg-emerald-400 border-emerald-300 text-zinc-950'
                                    : 'bg-zinc-900 border-zinc-700 text-transparent')
                                }
                              >
                                <Check className="w-3 h-3" />
                              </span>
                            </button>

                            {scProdAddToFinanceDraft && (
                              <div className="grid grid-cols-2 gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => setScProdFinanceRecurringDraft(false)}
                                  className={
                                    'py-1.5 px-2.5 rounded-xl border text-[11px] font-bold transition ' +
                                    (!scProdFinanceRecurringDraft
                                      ? 'bg-emerald-500/20 border-emerald-500/45 text-emerald-300'
                                      : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-zinc-200')
                                  }
                                >
                                  Avulsa (hoje)
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setScProdFinanceRecurringDraft(true)}
                                  className={
                                    'py-1.5 px-2.5 rounded-xl border text-[11px] font-bold transition ' +
                                    (scProdFinanceRecurringDraft
                                      ? 'bg-emerald-500/20 border-emerald-500/45 text-emerald-300'
                                      : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-zinc-200')
                                  }
                                >
                                  Mensal
                                </button>
                              </div>
                            )}
                          </div>

                          <button
                            type="submit"
                            className="w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-extrabold text-xs transition"
                          >
                            {editingSelfCareProductId ? 'Salvar produto' : 'Salvar no inventário'}
                          </button>
                        </form>
                      )}

                      {allProducts.length === 0 ? (
                        !showSelfCareProductForm && (
                          <p className="text-xs text-zinc-400 py-3 text-center">
                            Nenhum produto cadastrado. Toque em "Novo produto" para registrar seu estoque.
                          </p>
                        )
                      ) : (
                        <div className="space-y-2 pt-1">
                          {allProducts
                            .filter(
                              (p) =>
                                selfCareCategoryFilter === 'all' ||
                                p.category === selfCareCategoryFilter
                            )
                            .map((prod) => {
                              const info = getProductAlertInfo(prod, todayKey);
                              return (
                                <div
                                  key={'sc_prod_card_' + prod.id}
                                  className="p-3 rounded-2xl bg-zinc-950/90 border border-zinc-800/80 space-y-1.5"
                                >
                                  <div className="flex items-start justify-between gap-2">
                                    <div className="flex items-center gap-2.5 min-w-0">
                                      <div
                                        className={
                                          'w-8 h-8 rounded-xl border flex items-center justify-center shrink-0 ' +
                                          (
                                            SELFCARE_PRODUCT_TYPES.find(
                                              (t) => t.id === (prod.iconType || 'other')
                                            ) || SELFCARE_PRODUCT_TYPES[5]
                                          ).badge
                                        }
                                      >
                                        {renderSelfCareProductIcon(prod.iconType, 'w-4 h-4')}
                                      </div>
                                      <div className="min-w-0">
                                      <p className="text-xs font-bold text-zinc-100 truncate">
                                        {prod.name}
                                        {prod.brand ? ` • ${prod.brand}` : ''}
                                      </p>
                                      <p className="text-[10px] text-zinc-400 tabular-nums">
                                        Estoque: {Number(prod.quantity) || 0} {prod.unit || 'ml'}
                                        {Number(prod.price) > 0
                                          ? ` • R$ ${Number(prod.price).toFixed(2)}`
                                          : ''}
                                      </p>
                                      </div>
                                    </div>
                                    <div className="flex items-center gap-2 shrink-0">
                                      <button
                                        type="button"
                                        onClick={() => handleEditSelfCareProduct(prod)}
                                        className="text-xs font-semibold text-emerald-400 hover:underline"
                                      >
                                        Editar
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => handleDeleteSelfCareProduct(prod.id)}
                                        className="text-xs text-zinc-500 hover:text-rose-400"
                                      >
                                        Remover
                                      </button>
                                    </div>
                                  </div>

                                  {info.alerts.length > 0 && (
                                    <div className="flex flex-wrap gap-1">
                                      {info.alerts.map((al, i2) => (
                                        <span
                                          key={'p_al_' + i2}
                                          className={
                                            'px-2 py-0.5 rounded-full text-[10px] font-bold border ' +
                                            (al.tone === 'rose'
                                              ? 'bg-rose-500/15 border-rose-500/40 text-rose-300'
                                              : 'bg-amber-500/15 border-amber-500/40 text-amber-300')
                                          }
                                        >
                                          {al.label}
                                        </span>
                                      ))}
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                        </div>
                      )}
                    </section>
                  </div>
                )}

                {selfCareSubTab === 'stats' && (() => {
                  const cYear = selfCareConsistencyMonth.year;
                  const cMonth = selfCareConsistencyMonth.month;
                  const daysInCMonth = new Date(cYear, cMonth + 1, 0).getDate();
                  // Monday-first grid (Seg=0 .. Dom=6)
                  const firstRawDow = new Date(cYear, cMonth, 1).getDay();
                  const leadingEmpty = (firstRawDow + 6) % 7;
                  const monthLabel = `${MONTHS_PT[cMonth]} de ${cYear}`;

                  const evaluateDayConsistency = (dk) => {
                    const schedItems = allRoutines.filter(
                      (it) => evaluateSelfCareItemForDate(it, dk).isScheduled
                    );
                    const doneIds = Array.isArray(logsMap[dk]) ? logsMap[dk] : [];
                    const dayStepsObj =
                      stepLogsMap[dk] && typeof stepLogsMap[dk] === 'object' ? stepLogsMap[dk] : {};

                    const doneSchedCount = schedItems.filter((it) => doneIds.includes(it.id)).length;
                    const extraDoneCount = allRoutines.filter(
                      (it) => !schedItems.some((s) => s.id === it.id) && doneIds.includes(it.id)
                    ).length;

                    let hasPartialSteps = false;
                    schedItems.forEach((it) => {
                      if (doneIds.includes(it.id)) return;
                      const stArr = Array.isArray(dayStepsObj[it.id]) ? dayStepsObj[it.id] : [];
                      if (stArr.length > 0) hasPartialSteps = true;
                    });

                    const totalScheduled = schedItems.length;
                    const totalCompleted = doneSchedCount + extraDoneCount;

                    let status = 'neutral'; // 'done' | 'partial' | 'missed' | 'neutral'
                    if (totalScheduled > 0) {
                      if (doneSchedCount >= totalScheduled) {
                        status = 'done';
                      } else if (doneSchedCount > 0 || hasPartialSteps || extraDoneCount > 0) {
                        status = 'partial';
                      } else if (dk <= todayKey) {
                        status = 'missed';
                      }
                    } else if (extraDoneCount > 0) {
                      status = 'done';
                    }

                    const completedTitles = allRoutines
                      .filter((it) => doneIds.includes(it.id))
                      .map((it) => it.title);

                    return {
                      dateKey: dk,
                      status,
                      totalScheduled,
                      doneSchedCount,
                      totalCompleted,
                      completedTitles
                    };
                  };

                  const monthDaysInfo = [];
                  let monthDoneDays = 0;
                  let monthPartialDays = 0;
                  let monthActiveDays = 0;

                  for (let d = 1; d <= daysInCMonth; d++) {
                    const dk = `${cYear}-${String(cMonth + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
                    const info = evaluateDayConsistency(dk);
                    monthDaysInfo.push({ dayNum: d, ...info });
                    if (dk <= todayKey && (info.totalScheduled > 0 || info.totalCompleted > 0)) {
                      monthActiveDays += 1;
                      if (info.status === 'done') monthDoneDays += 1;
                      else if (info.status === 'partial') monthPartialDays += 1;
                    }
                  }

                  const monthConsistencyPct =
                    monthActiveDays > 0
                      ? Math.round(((monthDoneDays + monthPartialDays * 0.5) / monthActiveDays) * 100)
                      : 0;

                  const gridCells = [];
                  for (let i = 0; i < leadingEmpty; i++) gridCells.push(null);
                  monthDaysInfo.forEach((item) => gridCells.push(item));

                  const selectedDayInfo = evaluateDayConsistency(
                    selfCareConsistencySelectedDay || todayKey
                  );
                  const selParts = String(selectedDayInfo.dateKey || todayKey).split('-');
                  const selBrLabel =
                    selParts.length === 3 ? `${selParts[2]}/${selParts[1]}/${selParts[0]}` : '';

                  return (
                  <div className="space-y-4">
                    <section className="bg-zinc-900/60 border border-zinc-800/70 rounded-3xl p-4 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <h4 className="text-xs font-extrabold text-zinc-100">
                          Consistência e resumo
                        </h4>
                        <span className="text-[10px] font-bold text-emerald-300 tabular-nums">
                          {monthConsistencyPct}% no mês
                        </span>
                      </div>
                      <div className="grid grid-cols-3 gap-2 text-center">
                        <div className="p-2.5 rounded-2xl bg-zinc-950/80 border border-zinc-800/70">
                          <span className="text-sm font-extrabold text-emerald-300 tabular-nums block">
                            {rate7dPct}%
                          </span>
                          <span className="text-[10px] text-zinc-400">7 dias</span>
                        </div>
                        <div className="p-2.5 rounded-2xl bg-zinc-950/80 border border-zinc-800/70">
                          <span className="text-sm font-extrabold text-sky-300 tabular-nums block">
                            {streakDays}d
                          </span>
                          <span className="text-[10px] text-zinc-400">Sequência</span>
                        </div>
                        <div className="p-2.5 rounded-2xl bg-zinc-950/80 border border-zinc-800/70">
                          <span className="text-sm font-extrabold text-zinc-100 tabular-nums block">
                            R$ {totalSpend.toFixed(0)}
                          </span>
                          <span className="text-[10px] text-zinc-400">Produtos</span>
                        </div>
                      </div>
                    </section>

                    {/* Calendário de Consistência Mensal */}
                    <section className="bg-zinc-900/60 border border-zinc-800/70 rounded-3xl p-4 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <Calendar className="w-4 h-4 text-emerald-400 shrink-0" />
                          <h4 className="text-xs font-extrabold text-zinc-100 truncate">
                            Calendário de Consistência
                          </h4>
                        </div>
                        <div className="flex items-center gap-2 text-[10px] font-semibold text-zinc-400 shrink-0">
                          <span className="flex items-center gap-1">
                            <span className="w-2 h-2 rounded-full bg-emerald-400 inline-block" />
                            Feito
                          </span>
                          <span className="flex items-center gap-1">
                            <span className="w-2 h-2 rounded-full bg-amber-400 inline-block" />
                            Parcial
                          </span>
                          <span className="flex items-center gap-1">
                            <span className="w-2 h-2 rounded-full bg-zinc-600 inline-block" />
                            Não
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-2 bg-zinc-950/80 border border-zinc-800/80 rounded-2xl px-2.5 py-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            const prevDt = new Date(cYear, cMonth - 1, 1);
                            setSelfCareConsistencyMonth({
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
                            const nextDt = new Date(cYear, cMonth + 1, 1);
                            setSelfCareConsistencyMonth({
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
                            key={'sc_cc_wd_' + wd}
                            className="text-[10px] font-bold text-zinc-500 py-0.5"
                          >
                            {wd}
                          </span>
                        ))}

                        {gridCells.map((cell, idx) => {
                          if (!cell) {
                            return <div key={'sc_cc_empty_' + idx} className="h-8" />;
                          }
                          const isSelected = selectedDayInfo.dateKey === cell.dateKey;
                          const isTodayCell = cell.dateKey === todayKey;

                          let circleClass =
                            'bg-zinc-950/90 border-zinc-800/80 text-zinc-400';
                          if (cell.status === 'done') {
                            circleClass =
                              'bg-emerald-500/20 border-emerald-400/70 text-emerald-200 font-extrabold';
                          } else if (cell.status === 'partial') {
                            circleClass =
                              'bg-amber-500/20 border-amber-400/70 text-amber-200 font-extrabold';
                          } else if (cell.status === 'missed') {
                            circleClass =
                              'bg-zinc-900 border-zinc-700/80 text-zinc-300';
                          }

                          return (
                            <button
                              key={'sc_cc_day_' + cell.dateKey}
                              type="button"
                              onClick={() => setSelfCareConsistencySelectedDay(cell.dateKey)}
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

                      <div className="p-2.5 rounded-2xl bg-zinc-950/85 border border-zinc-800/80 space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-bold text-zinc-200 tabular-nums">
                            {selectedDayInfo.dateKey === todayKey ? `Hoje (${selBrLabel})` : selBrLabel}
                          </span>
                          <span
                            className={
                              'text-[10px] font-bold px-2 py-0.5 rounded-full border tabular-nums ' +
                              (selectedDayInfo.status === 'done'
                                ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                                : selectedDayInfo.status === 'partial'
                                ? 'bg-amber-500/15 border-amber-500/40 text-amber-300'
                                : selectedDayInfo.status === 'missed'
                                ? 'bg-zinc-900 border-zinc-700 text-zinc-300'
                                : 'bg-zinc-900 border-zinc-800 text-zinc-500')
                            }
                          >
                            {selectedDayInfo.status === 'done'
                              ? `Feito (${selectedDayInfo.doneSchedCount}/${Math.max(selectedDayInfo.totalScheduled, selectedDayInfo.totalCompleted)})`
                              : selectedDayInfo.status === 'partial'
                              ? `Parcial (${selectedDayInfo.doneSchedCount}/${selectedDayInfo.totalScheduled})`
                              : selectedDayInfo.status === 'missed'
                              ? `Não feito (0/${selectedDayInfo.totalScheduled})`
                              : 'Sem rotina agendada'}
                          </span>
                        </div>
                        {selectedDayInfo.completedTitles.length > 0 && (
                          <p className="text-[10px] text-zinc-400 truncate">
                            Concluídas: {selectedDayInfo.completedTitles.join(' • ')}
                          </p>
                        )}
                      </div>
                    </section>

                    <section className="bg-zinc-900/60 border border-zinc-800/70 rounded-3xl p-4 space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <h4 className="text-xs font-extrabold text-zinc-100">
                          Observações e notas
                        </h4>
                        <span className="text-[10px] text-zinc-400 tabular-nums">
                          {filteredNotes.length} nota(s)
                        </span>
                      </div>
                      <input
                        type="text"
                        maxLength={40}
                        value={selfCareNoteFilter}
                        onChange={(e) => setSelfCareNoteFilter(e.target.value)}
                        placeholder="Filtrar observações..."
                        className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-zinc-200 focus:outline-none focus:border-emerald-500"
                      />
                      {filteredNotes.length === 0 ? (
                        <p className="text-xs text-zinc-400 py-2">
                          Nenhuma observação registrada nas rotinas.
                        </p>
                      ) : (
                        <div className="space-y-2">
                          {filteredNotes.map((it) => (
                            <div
                              key={'sc_note_' + it.id}
                              className="p-2.5 rounded-2xl bg-zinc-950/90 border border-zinc-800/80"
                            >
                              <p className="text-xs font-bold text-zinc-100">{it.title}</p>
                              <p className="text-[11px] text-zinc-400 mt-0.5">{it.note}</p>
                            </div>
                          ))}
                        </div>
                      )}
                    </section>
                  </div>
                  );
                })()}

                {selfCareSubTab === 'history' && (
                  <section className="bg-zinc-900/60 border border-zinc-800/70 rounded-3xl p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <h4 className="text-xs font-extrabold text-zinc-100">
                        Últimos 14 dias
                      </h4>
                      <span className="text-[10px] text-zinc-400">
                        Registros concluídos
                      </span>
                    </div>

                    <div className="space-y-2">
                      {historyDays.map((day) => (
                        <div
                          key={'sc_hist_' + day.dateKey}
                          className="p-3 rounded-2xl bg-zinc-950/85 border border-zinc-800/80 space-y-1.5"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold text-zinc-100 tabular-nums">
                              {day.label}
                            </span>
                            <span
                              className={
                                'text-[10px] font-bold px-2 py-0.5 rounded-full border tabular-nums ' +
                                (day.doneItems.length > 0 &&
                                day.doneItems.length >= day.scheduledCount
                                  ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                                  : day.doneItems.length > 0
                                  ? 'bg-amber-500/15 border-amber-500/40 text-amber-300'
                                  : 'bg-zinc-900 border-zinc-800 text-zinc-500')
                              }
                            >
                              {day.doneItems.length}/{day.scheduledCount} concluída(s)
                            </span>
                          </div>
                          {day.doneItems.length > 0 && (
                            <div className="flex flex-wrap gap-1">
                              {day.doneItems.map((it) => (
                                <span
                                  key={'hd_' + day.dateKey + '_' + it.id}
                                  className="px-2 py-0.5 rounded-md bg-emerald-500/10 border border-emerald-500/25 text-[10px] text-emerald-300"
                                >
                                  {it.title}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </section>
                )}
              </div>
            </div>
          </div>
        );
      })()}

      {activeNoteId && (() => {
        const activeNote = (Array.isArray(state.notes) ? state.notes : []).find((x) => x.id === activeNoteId);
        if (!activeNote) return null;
        const activeAreaObj = TODO_AREAS.find((a) => a.id === activeNote.area);
        const activeDateLabel = formatNoteDate(activeNote.updatedAt || activeNote.createdAt);
        const isEditingActive = editingNoteId === activeNote.id;

        return (
          <div
            className={"fixed inset-0 z-50 flex flex-col transition-colors " + (nightMode ? "bg-[#09090B]" : "bg-[#12151C]")}
          >
            <div
              className={"w-full max-w-md mx-auto h-full flex flex-col sm:border-x sm:border-zinc-900 overflow-hidden transition-colors " + (nightMode ? "bg-[#09090B]" : "bg-[#12151C]")}
            >
              <div className="flex items-center justify-between gap-2 px-4 py-3 border-b border-zinc-800/80 bg-zinc-900/60 shrink-0">
                <div className="flex items-center gap-1.5 min-w-0">
                  {activeAreaObj && (
                    <span className={'px-2 py-0.5 rounded-lg border text-[10px] font-bold shrink-0 ' + activeAreaObj.badge}>
                      {activeAreaObj.label}
                    </span>
                  )}
                  {activeDateLabel && (
                    <span className="text-[10px] text-zinc-400 tabular-nums truncate">
                      {activeDateLabel}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleTogglePinNote(activeNote.id)}
                    className={'px-2 py-1 rounded-lg text-[10px] font-bold border transition ' + (
                      activeNote.pinned
                        ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300'
                        : 'bg-zinc-900 border-zinc-800 text-zinc-400'
                    )}
                  >
                    {activeNote.pinned ? 'Fixada' : 'Fixar'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveNoteId(null);
                      setEditingNoteId(null);
                    }}
                    title="Fechar nota"
                    className="p-1.5 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-zinc-100 transition"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {isEditingActive ? (
                <form onSubmit={handleSaveEditedNote} className="flex flex-col flex-1 min-h-0 p-4 space-y-3">
                  <input
                    type="text"
                    maxLength={50}
                    value={editNoteTitle}
                    onChange={(e) => setEditNoteTitle(e.target.value.slice(0, 50))}
                    placeholder="Título da nota"
                    className="w-full bg-zinc-900 border border-zinc-800 focus:border-emerald-500/50 rounded-2xl px-3.5 py-2.5 text-sm font-bold text-zinc-100 focus:outline-none"
                  />
                  <textarea
                    rows={10}
                    maxLength={2000}
                    value={editNoteContent}
                    onChange={(e) => setEditNoteContent(e.target.value.slice(0, 2000))}
                    placeholder="Escreva sua nota..."
                    className="w-full flex-1 min-h-[200px] bg-zinc-900 border border-zinc-800 focus:border-emerald-500/50 rounded-2xl px-3.5 py-3 text-xs text-zinc-200 leading-relaxed focus:outline-none resize-none"
                  />
                  <div className="flex items-center justify-between gap-2 pt-1">
                    <div className="relative">
                      <select
                        value={editNoteArea}
                        onChange={(e) => setEditNoteArea(e.target.value)}
                        className="appearance-none bg-zinc-900 border border-zinc-800 focus:border-emerald-500/50 rounded-xl pl-3 pr-8 py-2 text-[11px] font-medium text-zinc-200 focus:outline-none"
                      >
                        {TODO_AREAS.map((a) => (
                          <option key={a.id} value={a.id}>{a.label}</option>
                        ))}
                      </select>
                      <ChevronDown className="w-3.5 h-3.5 text-zinc-400 pointer-events-none absolute right-3 top-1/2 -translate-y-1/2" />
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingNoteId(null)}
                        className="px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-xs font-bold text-zinc-300"
                      >
                        Cancelar
                      </button>
                      <button
                        type="submit"
                        className="px-4 py-2 rounded-xl bg-emerald-400 text-zinc-950 text-xs font-extrabold"
                      >
                        Salvar
                      </button>
                    </div>
                  </div>
                </form>
              ) : (
                <>
                  <div className="flex-1 overflow-y-auto p-4 space-y-3">
                    <h3 className="text-base font-extrabold text-zinc-100 leading-snug [overflow-wrap:anywhere] break-words">
                      {activeNote.title || 'Sem título'}
                    </h3>
                    {activeNote.content ? (
                      <p className="text-xs text-zinc-300 whitespace-pre-line leading-relaxed [overflow-wrap:anywhere] break-words">
                        {activeNote.content}
                      </p>
                    ) : (
                      <p className="text-xs text-zinc-500 italic">Nota sem conteúdo.</p>
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-2 px-4 py-3 border-t border-zinc-800/80 bg-zinc-900/50 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        handleConvertNoteToTodo(activeNote);
                        setActiveNoteId(null);
                      }}
                      className="px-3 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-[11px] font-bold text-emerald-300 transition"
                    >
                      Virar tarefa de hoje
                    </button>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleDeleteNote(activeNote.id)}
                        className="px-3 py-2 rounded-xl bg-zinc-900 hover:bg-rose-500/15 border border-zinc-800 text-[11px] font-bold text-zinc-400 hover:text-rose-300 transition"
                      >
                        Excluir
                      </button>
                      <button
                        type="button"
                        onClick={() => startEditingNote(activeNote)}
                        className="px-3.5 py-2 rounded-xl bg-emerald-400 text-zinc-950 text-[11px] font-extrabold transition"
                      >
                        Editar
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        );
      })()}

      {foodCreatorOpen && (
        <div
          onClick={() => setFoodCreatorOpen(false)}
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-end sm:items-center justify-center p-3 overflow-y-auto"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={"w-full max-w-md " + (nightMode ? "bg-zinc-950" : "bg-[#171B24]") + " border border-zinc-800 rounded-3xl p-4 space-y-3 my-auto shadow-2xl"}
          >
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-extrabold text-zinc-100">Criar alimento por 100g</h3>
                <p className="text-[11px] text-zinc-400">
                  Defina quantas calorias o alimento tem a cada 100 g
                </p>
              </div>
              <button
                type="button"
                onClick={() => setFoodCreatorOpen(false)}
                title="Fechar"
                className="p-2 rounded-full bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-400 hover:text-zinc-100 transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2.5">
              <input
                type="text"
                placeholder="Nome do alimento (ex: Cuscuz temperado)"
                maxLength={35} value={newFoodName}
                onChange={(e) => setNewFoodName(e.target.value)}
                className="w-full bg-zinc-900 border border-zinc-800 focus:border-orange-500 rounded-xl px-3 py-2 text-xs text-zinc-100 focus:outline-none"
              />
              <div className="grid grid-cols-2 gap-2">
                <div className="flex items-center bg-zinc-900 border border-zinc-800 focus-within:border-orange-500 rounded-xl px-3 py-2">
                  <input
                    type="text"
                    inputMode="numeric"
                    placeholder="Ex: 150"
                    maxLength={4} value={newFoodKcal100}
                    onChange={(e) => setNewFoodKcal100(e.target.value)}
                    className="w-full min-w-0 bg-transparent text-xs font-bold tabular-nums text-zinc-100 focus:outline-none"
                  />
                  <span className="text-[10px] text-zinc-400 ml-1 whitespace-nowrap">kcal/100g</span>
                </div>
                <div className="flex items-center bg-zinc-900 border border-zinc-800 focus-within:border-orange-500 rounded-xl px-3 py-2">
                  <input
                    type="text"
                    inputMode="numeric"
                    placeholder="100"
                    maxLength={4} value={newFoodGrams}
                    onChange={(e) => setNewFoodGrams(sanitizeIntMax(e.target.value, 2000, 4))}
                    className="w-full min-w-0 bg-transparent text-xs font-bold tabular-nums text-zinc-100 focus:outline-none"
                  />
                  <span className="text-[11px] text-zinc-400 ml-1">g padrão</span>
                </div>
              </div>
              <button
                type="button"
                onClick={handleCreateCustomFood100g}
                className="w-full py-2.5 rounded-xl bg-orange-500 hover:bg-orange-400 text-zinc-950 font-extrabold text-xs transition active:scale-95"
              >
                Salvar alimento por 100g
              </button>
            </div>
          </div>
        </div>
      )}

      {diaryPhotoViewerSrc && (
        <div
          onClick={() => setDiaryPhotoViewerSrc('')}
          className="fixed inset-0 z-[60] bg-black/90 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={"relative max-w-md w-full " + (nightMode ? "bg-zinc-950" : "bg-[#171B24]") + " border border-zinc-800 rounded-3xl p-3 space-y-2.5 shadow-2xl"}
          >
            <div className="flex items-center justify-between px-1">
              <span className="text-xs font-bold text-zinc-200">Fotografia do diário</span>
              <button
                type="button"
                onClick={() => setDiaryPhotoViewerSrc('')}
                className="p-1.5 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-zinc-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <img
              src={diaryPhotoViewerSrc}
              alt="Registro do diário"
              className="w-full max-h-[72vh] object-contain rounded-2xl bg-zinc-900"
            />
          </div>
        </div>
      )}

      {notificationsCenterOpen && (() => {
        const inboxList = Array.isArray(state.notificationsInbox) ? state.notificationsInbox : [];
        const unreadTotal = inboxList.filter((n) => !n.read).length;
        const filteredInbox = inboxList.filter((n) => {
          if (notificationsFilter === 'unread') return !n.read;
          if (notificationsFilter === 'all') return true;
          return n.category === notificationsFilter;
        });

        const markAllNotificationsRead = () => {
          setState((prev) => ({
            ...prev,
            notificationsInbox: (Array.isArray(prev.notificationsInbox) ? prev.notificationsInbox : []).map((n) => ({
              ...n,
              read: true
            }))
          }));
        };

        const clearNotificationsInbox = () => {
          setState((prev) => ({ ...prev, notificationsInbox: [] }));
        };

        return (
          <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-start sm:items-center justify-center p-3 pt-6 overflow-y-auto">
            <div className={"w-full max-w-md " + (nightMode ? "bg-zinc-950" : "bg-[#171B24]") + " border border-zinc-800 rounded-3xl p-4 space-y-3.5 max-h-[88vh] flex flex-col shadow-2xl"}>
              <div className="flex items-center justify-between gap-2 pb-2 border-b border-zinc-800">
                <div className="flex items-center gap-2 min-w-0">
                  <div className="w-8 h-8 rounded-xl bg-emerald-500/15 border border-emerald-500/35 text-emerald-400 flex items-center justify-center shrink-0">
                    <Bell className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm font-extrabold text-zinc-100 truncate">
                      Central de notificações
                    </h3>
                    <p className="text-[11px] text-zinc-400 tabular-nums">
                      {unreadTotal > 0 ? `${unreadTotal} não lida(s) • ${inboxList.length} no histórico` : `${inboxList.length} aviso(s) reunido(s)`}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setNotificationsCenterOpen(false)}
                  aria-label="Fechar central de notificações"
                  className="p-2 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-zinc-100 shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-3 gap-1.5">
                {[
                  { id: 'all', label: 'Todas' },
                  { id: 'unread', label: 'Não lidas' },
                  { id: 'alarm', label: 'Alarmes' },
                  { id: 'fasting', label: 'Jejum' },
                  { id: 'workout', label: 'Treino' },
                  { id: 'nutrition', label: 'Nutrição' }
                ].map((flt) => (
                  <button
                    key={'nf_' + flt.id}
                    type="button"
                    onClick={() => setNotificationsFilter(flt.id)}
                    className={
                      'py-1.5 px-2 rounded-xl text-[11px] font-bold border text-center whitespace-nowrap transition ' +
                      (notificationsFilter === flt.id
                        ? 'bg-emerald-400 text-zinc-950 border-emerald-300'
                        : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-zinc-200')
                    }
                  >
                    {flt.label}
                  </button>
                ))}
              </div>

              {inboxList.length > 0 && (
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={markAllNotificationsRead}
                    className="px-2.5 py-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-[11px] font-bold text-emerald-300 transition"
                  >
                    Marcar tudo como lido
                  </button>
                  <button
                    type="button"
                    onClick={clearNotificationsInbox}
                    className="px-2.5 py-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-[11px] font-bold text-zinc-400 hover:text-rose-300 transition"
                  >
                    Limpar histórico
                  </button>
                </div>
              )}

              <div className="flex-1 overflow-y-auto space-y-2 pr-0.5">
                {filteredInbox.length === 0 ? (
                  <div className="py-10 text-center space-y-1">
                    <p className="text-xs font-bold text-zinc-300">Nenhum aviso nesta categoria</p>
                    <p className="text-[11px] text-zinc-500">
                      Os alertas de alarmes, jejum, treino, nutrição e sistema aparecem reunidos aqui.
                    </p>
                  </div>
                ) : (
                  filteredInbox.map((item) => {
                    const dt = new Date(Number(item.createdAt || Date.now()));
                    const hhmm =
                      String(dt.getHours()).padStart(2, '0') + ':' + String(dt.getMinutes()).padStart(2, '0');
                    const ddmm =
                      String(dt.getDate()).padStart(2, '0') + '/' + String(dt.getMonth() + 1).padStart(2, '0');
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleOpenNotificationItem(item)}
                        className={
                          'w-full text-left p-3 rounded-2xl border transition flex items-start justify-between gap-2.5 ' +
                          (!item.read
                            ? 'bg-emerald-500/10 border-emerald-500/35'
                            : 'bg-zinc-900/80 border-zinc-800 hover:border-zinc-700')
                        }
                      >
                        <div className="min-w-0 space-y-0.5">
                          <div className="flex items-center gap-1.5">
                            <span className="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full bg-zinc-950 border border-zinc-800 text-zinc-300">
                              {item.categoryLabel || 'Sistema'}
                            </span>
                            {!item.read && (
                              <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0" />
                            )}
                          </div>
                          <p className="text-xs font-bold text-zinc-100 leading-snug">
                            {item.title}
                          </p>
                          {item.message && (
                            <p className="text-[11px] text-zinc-400 leading-snug">
                              {item.message}
                            </p>
                          )}
                        </div>
                        <div className="flex items-center gap-1 shrink-0 pt-0.5">
                          <span className="text-[10px] text-zinc-500 tabular-nums whitespace-nowrap">
                            {ddmm} • {hhmm}
                          </span>
                          <ChevronRight className="w-3.5 h-3.5 text-zinc-500" />
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        );
      })()}

      {globalSearchOpen && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-start sm:items-center justify-center p-3 pt-6 overflow-y-auto">
          <div className={"w-full max-w-md " + (nightMode ? "bg-zinc-950" : "bg-[#171B24]") + " border border-zinc-800 rounded-3xl p-4 space-y-3.5 max-h-[88vh] flex flex-col shadow-2xl"}>
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-zinc-800">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-emerald-500/15 border border-emerald-500/35 text-emerald-400 flex items-center justify-center">
                  <Search className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-extrabold text-zinc-100">Busca</h3>
                  <p className="text-[11px] text-zinc-400">
                    Exercícios, diário, sono, notas, despesas, tarefas, áudios e alarmes
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setGlobalSearchQuery('');
                  setGlobalSearchOpen(false);
                }}
                className="p-2 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-zinc-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="relative flex items-center">
              <Search className="w-4 h-4 text-zinc-500 absolute left-3 pointer-events-none" />
              <input
                type="text"
                autoFocus
                maxLength={40}
                value={globalSearchQuery}
                onChange={(e) => setGlobalSearchQuery(e.target.value.slice(0, 40))}
                placeholder="Digite o que deseja encontrar..."
                className="w-full bg-zinc-900 border border-zinc-800 focus:border-emerald-500/50 rounded-xl pl-9 pr-9 py-2.5 text-xs text-zinc-100 focus:outline-none"
              />
              {globalSearchQuery && (
                <button
                  type="button"
                  onClick={() => setGlobalSearchQuery('')}
                  aria-label="Limpar busca"
                  className="absolute right-2.5 p-1 rounded-lg text-zinc-400 hover:text-zinc-200"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="flex gap-1.5 overflow-x-auto pb-1 no-scrollbar">
              {[
                { id: 'all', label: 'Tudo' },
                { id: 'exercises', label: 'Exercícios' },
                { id: 'notes', label: 'Notas' },
                { id: 'expenses', label: 'Despesas' },
                { id: 'tasks', label: 'Tarefas' },
                { id: 'foods', label: 'Alimentos' },
                { id: 'diary', label: 'Diário' },
                { id: 'sleep', label: 'Sono' },
                { id: 'recordings', label: 'Gravações' },
                { id: 'alarms', label: 'Alarmes' }
              ].map((cat) => {
                const active = globalSearchCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setGlobalSearchCategory(cat.id)}
                    className={
                      'px-2.5 py-1.5 rounded-xl text-[11px] font-bold whitespace-nowrap border transition ' +
                      (active
                        ? 'bg-emerald-500/15 border-emerald-500/45 text-emerald-300'
                        : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-zinc-200')
                    }
                  >
                    {cat.label}
                  </button>
                );
              })}
            </div>

            <div className="flex-1 overflow-y-auto space-y-2 pr-0.5 min-h-[180px]">
              {filteredGlobalSearch.length === 0 ? (
                <div className="bg-zinc-900/60 border border-zinc-800/80 rounded-2xl p-6 text-center space-y-1">
                  <p className="text-xs font-bold text-zinc-300">Nenhum resultado encontrado</p>
                  <p className="text-[11px] text-zinc-500">
                    Tente outro termo ou altere a categoria selecionada.
                  </p>
                </div>
              ) : (
                filteredGlobalSearch.map((res) => (
                  <div
                    key={res.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => handleOpenGlobalSearchResult(res)}
                    onKeyDown={(ev) => {
                      if (ev.key === 'Enter' || ev.key === ' ') {
                        ev.preventDefault();
                        handleOpenGlobalSearchResult(res);
                      }
                    }}
                    className="w-full text-left bg-zinc-900/85 hover:bg-zinc-900 border border-zinc-800 hover:border-emerald-500/35 rounded-2xl p-3 transition flex flex-col gap-2.5 cursor-pointer"
                  >
                    <div className="flex items-start justify-between gap-2.5">
                      <div className="min-w-0 flex-1 space-y-0.5">
                        <div className="flex items-center gap-1.5">
                          <span className="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-md bg-emerald-500/10 text-emerald-400 border border-emerald-500/25 shrink-0">
                            {res.categoryLabel}
                          </span>
                          <span className="text-xs font-bold text-zinc-100 truncate">
                            {res.title}
                          </span>
                        </div>
                        <p className="text-[11px] text-zinc-400 line-clamp-2 break-words">
                          {res.subtitle}
                        </p>
                      </div>
                      <ChevronRight className="w-4 h-4 text-zinc-500 shrink-0 mt-1 mr-0.5" />
                    </div>

                    {res.routineObj && (
                      <div className="flex items-center gap-2 pt-0.5">
                        <button
                          type="button"
                          onClick={(ev) => handleStartRoutineFromSearch(ev, res.routineObj)}
                          className="px-3 py-1 rounded-full bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-emerald-300 text-[11px] font-bold transition active:scale-95"
                        >
                          Iniciar
                        </button>
                        <button
                          type="button"
                          onClick={(ev) => handleEditRoutineFromSearch(ev, res.routineObj)}
                          className="px-3 py-1 rounded-full bg-zinc-800/90 hover:bg-zinc-800 border border-zinc-700/80 text-zinc-200 text-[11px] font-bold transition active:scale-95"
                        >
                          Editar
                        </button>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {workoutSharePreviewLog && (() => {
        const wLog = workoutSharePreviewLog;
        const doneExercises = Array.isArray(wLog.exerciseSummaries)
          ? wLog.exerciseSummaries.filter((ex) => ex && ex.wasDone)
          : [];
        const visibleRows = doneExercises.slice(0, 8);
        const extraCount = Math.max(0, doneExercises.length - visibleRows.length);

        return (
          <div className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex flex-col items-center justify-center p-4 overflow-y-auto">
            <div
              key={workoutShareAnimTick}
              className="w-full max-w-sm bg-gradient-to-br from-zinc-950 via-[#0D1117] to-zinc-950 border border-zinc-700/80 rounded-3xl p-5 shadow-2xl space-y-4 relative overflow-hidden"
              style={{ animation: 'apxFadeSlideUp 0.45s cubic-bezier(0.16, 1, 0.3, 1) both' }}
            >
              <div className="pointer-events-none absolute -top-12 -right-12 w-40 h-40 rounded-full bg-emerald-500/15 blur-2xl animate-pulse" />

              <div className="flex items-center justify-between gap-2 relative">
                <span className="px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 text-[11px] font-extrabold tracking-wide">
                  TREINO #{wLog.workoutNumber || 1}
                </span>
                <span className="text-[11px] font-bold tracking-wider text-zinc-400">
                  APEXPULSE
                </span>
              </div>

              <div
                className="space-y-0.5 relative"
                style={{ animation: 'apxFadeSlideUp 0.5s cubic-bezier(0.16, 1, 0.3, 1) 0.08s both' }}
              >
                <h3 className="text-xl font-extrabold text-zinc-100 leading-tight break-words">
                  {wLog.routineName || 'Treino concluído'}
                </h3>
                {wLog.dateLabel && (
                  <p className="text-xs text-zinc-400">{wLog.dateLabel}</p>
                )}
              </div>

              <div className="grid grid-cols-3 gap-2 relative">
                {[
                  {
                    label: 'DURAÇÃO',
                    value: formatDurationSummary(wLog.elapsedSeconds),
                    colorClass: 'text-zinc-100',
                    delay: '0.14s'
                  },
                  {
                    label: 'VOLUME TOTAL',
                    value: `${wLog.totalVolumeKg || 0} kg`,
                    colorClass: 'text-emerald-400',
                    delay: '0.21s'
                  },
                  {
                    label: 'RECORDES',
                    value: `${wLog.prsCount || 0} PR${Number(wLog.prsCount) === 1 ? '' : 's'}`,
                    colorClass: Number(wLog.prsCount) > 0 ? 'text-amber-300' : 'text-zinc-200',
                    delay: '0.28s'
                  }
                ].map((m) => (
                  <div
                    key={m.label}
                    className="bg-zinc-950/90 border border-zinc-800 rounded-2xl p-2.5 space-y-1"
                    style={{ animation: `apxFadeSlideUp 0.5s cubic-bezier(0.16, 1, 0.3, 1) ${m.delay} both` }}
                  >
                    <span className="text-[9px] font-bold uppercase tracking-wider text-zinc-500 block">
                      {m.label}
                    </span>
                    <span className={'text-sm font-extrabold tabular-nums block truncate ' + m.colorClass}>
                      {m.value}
                    </span>
                  </div>
                ))}
              </div>

              <div className="space-y-2 pt-1 relative">
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-zinc-500 block pb-1 border-b border-zinc-800">
                  Resumo dos exercícios
                </span>
                {visibleRows.length === 0 ? (
                  <p className="text-xs text-zinc-400 py-1">Sessão registrada no histórico.</p>
                ) : (
                  <div className="divide-y divide-zinc-800/70">
                    {visibleRows.map((ex, idx) => (
                      <div
                        key={ex.id || idx}
                        className="py-1.5 flex items-center justify-between gap-2 text-xs"
                        style={{
                          animation: `apxFadeSlideRight 0.45s cubic-bezier(0.16, 1, 0.3, 1) ${(0.32 + idx * 0.06).toFixed(2)}s both`
                        }}
                      >
                        <div className="min-w-0 truncate">
                          <span className="font-extrabold text-emerald-400 tabular-nums">
                            {ex.setsCount || 1}×{' '}
                          </span>
                          <span className="font-semibold text-zinc-200">{ex.name || 'Exercício'}</span>
                        </div>
                        <span className="font-bold text-zinc-100 tabular-nums shrink-0">
                          {ex.bestSetLabel || ''}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
                {extraCount > 0 && (
                  <p className="text-[11px] font-semibold text-zinc-400">
                    + {extraCount} exercício(s) concluído(s)
                  </p>
                )}
              </div>

              <div className="pt-2 border-t border-zinc-800 flex items-center justify-between text-[11px]">
                <span className="font-extrabold text-emerald-400">ApexPulse</span>
                <span className="text-zinc-500 font-semibold">Treino concluído • RIR / Heavy Duty</span>
              </div>
            </div>

            <div className="w-full max-w-sm mt-3 space-y-2">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => handleShareAnimatedWorkoutVideo(wLog)}
                  disabled={sharingAnimatedVideo || sharingWorkoutId === wLog.id}
                  className="py-3 px-3 rounded-2xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700/90 text-emerald-300 font-bold text-xs flex items-center justify-center gap-1.5 transition active:scale-95 disabled:opacity-50"
                >
                  <Play className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>{sharingAnimatedVideo ? 'Gravando vídeo...' : 'Compartilhar vídeo'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleShareWorkoutLog(wLog)}
                  disabled={sharingAnimatedVideo || sharingWorkoutId === wLog.id}
                  className="py-3 px-3 rounded-2xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700/90 text-emerald-300 font-bold text-xs flex items-center justify-center gap-1.5 transition active:scale-95 disabled:opacity-50"
                >
                  <Share2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>{sharingWorkoutId === wLog.id ? 'Gerando...' : 'Compartilhar imagem'}</span>
                </button>
              </div>

                            <button
                type="button"
                onClick={() => setWorkoutSharePreviewLog(null)}
                className="w-full py-2.5 px-3 rounded-xl bg-zinc-900/90 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 font-bold text-xs flex items-center justify-center gap-1.5 transition"
              >
                <span>Fechar</span>
              </button>
            </div>
          </div>
        );
      })()}

      {appLocked && (
        <div className="fixed inset-0 z-[60] bg-zinc-950/98 backdrop-blur-2xl flex flex-col items-center justify-center p-6 text-center space-y-5">
          <div className="w-16 h-16 rounded-2xl bg-emerald-500/15 border border-emerald-500/35 flex items-center justify-center text-emerald-300">
            <ShieldCheck className="w-8 h-8" />
          </div>
          <div className="space-y-1 max-w-xs">
            <h2 className="text-lg font-extrabold text-zinc-100">ApexPulse bloqueado</h2>
            <p className="text-xs text-zinc-400">
              Confirme sua impressão digital ou a senha do sistema para continuar.
            </p>
            {unlockErrorMsg && (
              <p className="text-xs text-rose-300 font-semibold pt-1">{unlockErrorMsg}</p>
            )}
          </div>
          <button
            type="button"
            onClick={async () => {
              const ok = await requestDeviceAuth('Desbloquear ApexPulse');
              if (ok) {
                try {
                  localStorage.removeItem('apexpulse_lock_pending');
                  localStorage.setItem('apexpulse_last_bg_at', String(Date.now()));
                } catch (e) { logSoft('lock-state', e); }
                setAppLocked(false);
                setUnlockErrorMsg('');
              } else {
                setUnlockErrorMsg('Não foi possível autenticar. Tente novamente.');
              }
            }}
            className="w-full max-w-xs py-3.5 rounded-2xl bg-emerald-400 hover:bg-emerald-300 text-zinc-950 font-extrabold text-sm transition"
          >
            Desbloquear com digital ou senha
          </button>
        </div>
      )}

      <header className={"sticky top-0 z-30 backdrop-blur-xl border-b border-zinc-900 px-5 pt-5 pb-4 transition-colors " + (nightMode ? "bg-[#09090B]/85" : "bg-[#12151C]/85")}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setActiveTab('profile')}
              className={"relative w-12 h-12 rounded-full p-0.5 bg-gradient-to-tr " + (state.profile.avatarGradient || "from-emerald-500 to-teal-700") + " shrink-0"}
            >
              <div className="w-full h-full rounded-full bg-zinc-950 overflow-hidden flex items-center justify-center">
                {state.profile.avatarUrl ? (
                  <img
                    src={state.profile.avatarUrl}
                    alt="Perfil"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div
                    className={'w-full h-full bg-gradient-to-br ' + state.profile.avatarGradient + ' flex items-center justify-center text-white font-bold text-base'}
                  >
                    {(state.profile.name || 'A')[0].toUpperCase()}
                  </div>
                )}
              </div>
              <span className="absolute -bottom-1 -right-1 bg-zinc-950 border border-emerald-500/50 text-emerald-400 text-[10px] font-bold px-1.5 py-0.2 rounded-full tabular-nums">
                Nv.{level}
              </span>
            </button>

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 min-w-0">
                <h1 className="font-semibold text-[13px] text-zinc-100 whitespace-nowrap truncate leading-tight">
                  {(state.profile.name || 'Atleta').slice(0, 20)}
                </h1>
              </div>
              <div className="flex items-center gap-1.5 mt-1">
                <div className="w-20 h-1.5 bg-zinc-900 rounded-full overflow-hidden shrink-0">
                  <div
                    className="h-full bg-emerald-500 rounded-full transition-all duration-500"
                    style={{ width: levelProgress + '%' }}
                  />
                </div>
                <span className="text-[10px] text-zinc-400 tabular-nums whitespace-nowrap shrink-0 leading-none">
                  {xpInCurrentLevel}/500 XP
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {(() => {
              const inbox = Array.isArray(state.notificationsInbox) ? state.notificationsInbox : [];
              const unreadCount = inbox.filter((n) => !n.read).length;
              return (
                <button
                  type="button"
                  onClick={() => setNotificationsCenterOpen(true)}
                  aria-label="Central de notificações"
                  title="Central de notificações"
                  className="relative w-8 h-8 rounded-full bg-zinc-900/95 hover:bg-zinc-800 border border-zinc-800 hover:border-emerald-500/40 text-zinc-200 hover:text-emerald-400 flex items-center justify-center transition active:scale-95"
                >
                  <Bell className="w-4 h-4" />
                  {unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-emerald-400 text-zinc-950 text-[9px] font-extrabold flex items-center justify-center tabular-nums">
                      {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                  )}
                </button>
              );
            })()}
            <button
              type="button"
              onClick={() => {
                const todayStr = getTodayKey();
                const now = new Date();
                setCalendarSelectedDate(todayStr);
                setCalendarViewMonth({ year: now.getFullYear(), month: now.getMonth() });
                setCalendarOpen(true);
              }}
              aria-label="Calendário"
              title="Calendário"
              className="w-8 h-8 rounded-full bg-zinc-900/95 hover:bg-zinc-800 border border-zinc-800 hover:border-emerald-500/40 text-zinc-200 hover:text-emerald-400 flex items-center justify-center transition active:scale-95"
            >
              <Calendar className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setGlobalSearchOpen(true)}
              aria-label="Busca"
              title="Busca"
              className="w-8 h-8 rounded-full bg-zinc-900/95 hover:bg-zinc-800 border border-zinc-800 hover:border-emerald-500/40 text-zinc-200 hover:text-emerald-400 flex items-center justify-center transition active:scale-95"
            >
              <Search className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      <main className="px-5 md:px-8 pt-5 md:pt-7 space-y-5 md:space-y-6">
        {activeTab === 'today' && <TodayTab ctx={{ CUSTOM_CATEGORY_PALETTE, FINANCE_PRIORITIES, MAX_FINANCE_BALANCE, MAX_SUBSCRIPTION_AMOUNT, TODO_AREAS, TODO_PRIORITIES, TODO_REPEAT_OPTIONS, activeAmbientObj, activeAudioRecId, activePhaseObj, activeRoutine, alarmConflictWarning, ambientNotifWasShownRef, audioCurrentSec, audioDurationSec, audioPlayerRef, calorieGoalSafe, cancelEditingFinanceEntry, commitTodoCreation, computeSleepMinutes, computeSleepScore, diaryAudioDrafts, diaryAudioPickerOpen, diaryDateDraft, diaryMilestoneDraft, diaryMoodDraft, diaryPhotoDraft, diaryRecordingSec, diaryRetroPeriod, diarySubTab, diaryTextDraft, diaryTitleDraft, dismissedBirthdayDateKey, doneSets, editFinanceAlarmAdvance, editFinanceAlarmEnabled, editFinanceAlarmTime, editFinanceAmount, editFinanceDueDate, editFinanceExpenseType, editFinancePriority, editFinanceRecurring, editFinanceTitle, editSubAmountDraft, editSubDayDraft, editSubNameDraft, editTodoAlarmEnabled, editTodoArea, editTodoCustomDate, editTodoDueMode, editTodoDueTime, editTodoPriority, editTodoRepeat, editTodoSubtaskDraft, editTodoSubtasks, editTodoTitle, editingDiaryId, editingFinanceBalance, editingFinanceId, editingRecId, editingRecTitleText, editingSubId, editingTodoId, expandedTodoId, fastingCardRef, fastingNowMs, financeAlarmAdvance, financeAlarmEnabled, financeAlarmTime, financeAmount, financeDueDate, financeExpenseType, financeIncomeDate, financeIncomeTime, financeKind, financeMonthFilter, financePriority, financePriorityFilter, financePrivacy, financeQuickListKind, financeRecurring, financeStatusFilter, financeTitle, financeTypeFilter, formatBRL, formatDurationMMSS, formatFinanceMonthLabel, formatFinishClock, formatNoteDate, formatSleepMinutes, getEntryAudioList, getFinanceCategoriesList, getTomorrowKey, handleAddDraftSubtask, handleAddFinanceEntry, handleAddNote, handleAddSubscription, handleAddSubtaskToTodo, handleAddTodo, handleClearCompletedTodos, handleConvertRecordingToNote, handleConvertRecordingToTodo, handleCreateCustomFinanceCategory, handleDeleteCustomFinanceCategory, handleDeleteDiaryEntry, handleDeleteFinanceEntry, handleDeleteNote, handleDeleteRecording, handleDeleteSleepLog, handleDeleteSubscription, handleDeleteTodo, handleDiaryPhotoSelect, handleEditDiaryEntry, handleEditSleepLog, handleFillWakeTimeFromAlarm, handleOpenSleepDayInCalendar, handlePlayDiaryAudio, handleSaveDiaryEntry, handleSaveEditSubscription, handleSaveEditedTodo, handleSaveRecordingTitle, handleSaveSleepLog, handleSeekRecording, handleSelectSubPreset, handleSendRecordingToDiary, handleSetAmbientStopTime, handleShareRecording, handleSkipRecording, handleStartEditSubscription, handleSyncSleepWithAlarms, handleToggleAmbientWithTimer, handleToggleFinancePaid, handleToggleIncludeSubsInMonth, handleTogglePinNote, handleTogglePlayRecording, handleToggleSubscriptionActive, handleToggleSubtask, handleToggleTodo, handleToggleTodoAlarm, handleToggleTodoMyDay, handleUpdateFinanceTotal, inlineSubtaskInput, isPausedVoice, isRecordingDiaryVoice, isRecordingVoice, isTodoOverdue, lastDrinkColor, lastMealColor, newCategoryColor, newCategoryName, newCategoryOpen, nightMode, noteArea, noteAreaFilter, noteContent, noteSearchQuery, noteTitle, playbackRate, playingRecId, recArea, recAreaFilter, recSearchQuery, recTitle, recordingSeconds, redConflictCard, renderRedConflictCard, sanitizeDayOfMonth, sanitizeMoneyInput, saveEditedFinanceEntry, selfCareCategoryFilter, setActiveNoteId, setActiveTab, setAlarmConflictWarning, setDiaryAudioDrafts, setDiaryAudioPickerOpen, setDiaryDateDraft, setDiaryMilestoneDraft, setDiaryMoodDraft, setDiaryPhotoDraft, setDiaryPhotoViewerSrc, setDiaryRetroPeriod, setDiarySubTab, setDiaryTextDraft, setDiaryTitleDraft, setDismissedBirthdayDateKey, setEditFinanceAlarmAdvance, setEditFinanceAlarmEnabled, setEditFinanceAlarmTime, setEditFinanceAmount, setEditFinanceDueDate, setEditFinanceExpenseType, setEditFinancePriority, setEditFinanceRecurring, setEditFinanceTitle, setEditSubAmountDraft, setEditSubDayDraft, setEditSubNameDraft, setEditTodoAlarmEnabled, setEditTodoArea, setEditTodoCustomDate, setEditTodoDueMode, setEditTodoDueTime, setEditTodoPriority, setEditTodoRepeat, setEditTodoSubtaskDraft, setEditTodoSubtasks, setEditTodoTitle, setEditingDiaryId, setEditingFinanceBalance, setEditingNoteId, setEditingRecId, setEditingRecTitleText, setEditingSubId, setEditingTodoId, setExpandedTodoId, setFinanceAlarmAdvance, setFinanceAlarmEnabled, setFinanceAlarmTime, setFinanceAmount, setFinanceDueDate, setFinanceExpenseType, setFinanceIncomeDate, setFinanceIncomeTime, setFinanceKind, setFinancePriority, setFinancePriorityFilter, setFinancePrivacy, setFinanceQuickListKind, setFinanceRecurring, setFinanceStatusFilter, setFinanceTitle, setFinanceTypeFilter, setInlineSubtaskInput, setNewCategoryColor, setNewCategoryName, setNewCategoryOpen, setNoteArea, setNoteAreaFilter, setNoteContent, setNoteSearchQuery, setNoteTitle, setNutritionSubTab, setPlaybackRate, setRecArea, setRecAreaFilter, setRecSearchQuery, setRecTitle, setRedConflictCard, setSelfCareModuleOpen, setSelfCareSubTab, setShowAmbientPanel, setShowDiaryPanel, setShowFastingPanel, setShowNewEntryCard, setShowNewNoteCard, setShowNewSubscriptionForm, setShowNewTaskCard, setShowSleepLegend, setShowSleepPanel, setShowSubscriptionsCard, setSleepAlarmPickerOpen, setSleepBedTimeDraft, setSleepCalendarMonth, setSleepDateDraft, setSleepHygieneDraft, setSleepQualityDraft, setSleepSelectedDateKey, setSleepSubTab, setSleepWakeTimeDraft, setState, setStepsGoalDraft, setStepsModuleOpen, setStepsSubTab, setSubAmountDraft, setSubCategoryTab, setSubColorDraft, setSubDayDraft, setSubNameDraft, setSubPresetId, setTasksSectionMode, setTodaySubTab, setTodoAlarmEnabled, setTodoAreaFilter, setTodoCategory, setTodoCustomDate, setTodoDraftSubtasks, setTodoDueMode, setTodoDueTime, setTodoPriority, setTodoPriorityFilter, setTodoRepeat, setTodoSearchQuery, setTodoSubtaskDraft, setTodoTitle, setTodoViewFilter, shiftFinanceMonth, showAmbientPanel, showDiaryPanel, showNewEntryCard, showNewNoteCard, showNewSubscriptionForm, showNewTaskCard, showSelfCareManager, showSelfCarePanel, showSleepLegend, showSleepPanel, showSubscriptionsCard, sleepAlarmPickerOpen, sleepBedTimeDraft, sleepCalendarMonth, sleepDateDraft, sleepHygieneDraft, sleepQualityDraft, sleepSelectedDateKey, sleepSubTab, sleepWakeTimeDraft, startDiaryVoiceRecording, startEditingFinanceEntry, startEditingNote, startEditingTodo, startVoiceRecording, state, stepsPercent, stopDiaryVoiceRecording, stopVoiceRecording, subAmountDraft, subCategoryTab, subColorDraft, subDayDraft, subNameDraft, subPresetId, subtractMinutesHHMM, tasksSectionMode, todaySubTab, todoAlarmEnabled, todoAreaFilter, todoCategory, todoCustomDate, todoDraftSubtasks, todoDueMode, todoDueTime, todoPriority, todoPriorityFilter, todoRepeat, todoSearchQuery, todoSubtaskDraft, todoTitle, todoViewFilter, togglePauseVoiceRecording, totalCaloriesToday, totalSets, totalWaterMl, triggerToast, trainingDayToday, waterGoalEffective, waterPercent }} />}

        {activeTab === 'nutrition' && <NutritionTab ctx={{ addCustomReminderTime, adjustMealPresetDirect, adjustPresetAmountDirect, baseCalorieGoalSafe, bmi, bmiGuidance, calcKcalFromGrams, calorieGoalSafe, caloriePercent, calorieRingSegments, consumeCalories, consumeDrink, createCustomDrinkPreset, createCustomMealPreset, customDrinkColor, customDrinkIcon, customDrinkMlDraft, customDrinkName, customIntervalDraft, customMealColor, customMealGramsDraft, customMealIcon, customMealInputMode, customMealKcal100Draft, customMealKcalDraft, customMealName, deleteMealPreset, deletePreset, editMealColor, editMealIcon, editMealKcalDraft, editMealName, editPresetColor, editPresetIcon, editPresetMlDraft, editPresetName, editingMealPresetId, editingPresetId, fastingCardRef, fastingCustomHoursDraft, fastingNowMs, formatFinishClock, handleQuickFoodSubmit, lastDrinkColor, lastMealColor, newReminderTime, nutritionSubTab, onlyFavoriteMeals, onlyFavorites, quickFoodGramsDraft, quickFoodKcal100Draft, quickFoodKcalDraft, quickFoodMode, quickFoodName, reminderSummaryText, removeCalorieLog, removeCustomReminderTime, removeWaterLog, renderPhaseTargetsAndActivityBlock, ringCircumference, ringRadius, ringSegments, sanitizeIntMax, saveCustomIntervalDraft, saveEditedMealPreset, saveEditedPreset, setCustomDrinkColor, setCustomDrinkIcon, setCustomDrinkMlDraft, setCustomDrinkName, setCustomIntervalDraft, setCustomMealColor, setCustomMealGramsDraft, setCustomMealIcon, setCustomMealInputMode, setCustomMealKcal100Draft, setCustomMealKcalDraft, setCustomMealName, setEditMealColor, setEditMealIcon, setEditMealKcalDraft, setEditMealName, setEditPresetColor, setEditPresetIcon, setEditPresetMlDraft, setEditPresetName, setEditingMealPresetId, setEditingPresetId, setFastingCustomHoursDraft, setFastingNowMs, setFoodSearchOpen, setNewReminderTime, setNutritionSubTab, setOnlyFavoriteMeals, setOnlyFavorites, setQuickFoodGramsDraft, setQuickFoodKcal100Draft, setQuickFoodKcalDraft, setQuickFoodMode, setQuickFoodName, setShowCustomDrinkForm, setShowCustomMealForm, setShowFastingPanel, setShowReminderConfig, setState, showCustomDrinkForm, showCustomMealForm, showFastingPanel, showReminderConfig, startEditingMealPreset, startEditingPreset, state, testFloatingHydrationNotification, todayCalorieLogs, todayCardioBurnKcal, todayLogs, todayStepsBonusKcal, toggleFavoriteMealPreset, toggleFavoritePreset, totalCaloriesToday, totalWaterMl, triggerHaptic, triggerToast, visibleMealPresets, visiblePresets, trainingDayToday, waterGoalEffective, waterPercent }} />}

        {activeTab === 'workout' && <WorkoutTab ctx={{ CARDIO_MODALITIES, activeRoutine, activeSession, addCustomExerciseToActiveRoutine, addSavedExerciseToActiveRoutine, addXp, cardioCustomKcalDraft, cardioDistanceKmDraft, cardioDurationMinDraft, cardioIntensityDraft, cardioLiveNowTs, cardioTemplateLabelDraft, cardioTypeDraft, compareBaseLogId, compareTargetLogId, createCompleteWorkoutRoutine, createExMuscle, createExMuscleCustomMode, createExName, createExReps, createExWeight, createSavedExercise, customExMuscle, customExMuscleCustomMode, customExName, customExReps, customExWeight, customRestSecDraft, deleteRoutine, deleteSavedExercise, editingCardioTemplateId, estimateCardioCalories, formatDurationCompact, formatDurationSummary, getAvailableMuscleGroups, historyFilterType, historySelectedDateKey, newRoutineCategory, newRoutineFocus, newRoutineName, newRoutineVisibleBankIds, openEditRoutineTemplate, openWorkoutShareModal, removeRestPreset, restActive, restDuration, restSeconds, safeCardioLogs, saveCustomRestDraft, selectedUserExerciseIds, setCardioCustomKcalDraft, setCardioDistanceKmDraft, setCardioDurationMinDraft, setCardioIntensityDraft, setCardioLiveNowTs, setCardioTemplateLabelDraft, setCardioTypeDraft, setCompareBaseLogId, setCompareTargetLogId, setCreateExMuscle, setCreateExMuscleCustomMode, setCreateExName, setCreateExReps, setCreateExWeight, setCustomExMuscle, setCustomExMuscleCustomMode, setCustomExName, setCustomExReps, setCustomExWeight, setCustomRestSecDraft, setEditingCardioTemplateId, setHistoryFilterType, setHistorySelectedDateKey, setNewRoutineCategory, setNewRoutineFocus, setNewRoutineName, setNewRoutineVisibleBankIds, setRestActive, setRestDuration, setRestSeconds, setSelectedUserExerciseIds, setShowCardioFormCard, setShowCardioHistoryCard, setShowExerciseManagerModal, setShowExercisePicker, setShowNewRoutineModal, setShowRestEditor, setShowWorkoutCompare, setState, setWorkoutSubTab, showCardioFormCard, showCardioHistoryCard, showExercisePicker, showNewRoutineModal, showRestEditor, showWorkoutCompare, startActiveWorkoutSession, state, todayCardioBurnKcal, todayCardioDistanceKm, todayCardioLogs, todayCardioMinutes, triggerHaptic, triggerToast, workoutSubTab }} />}

        {activeTab === 'alarms' && <AlarmsTab ctx={{ alarmSubTab, cdCustomMin, cdCustomSec, cdDurationSec, cdEndsAt, cdRemainingMs, cdRunning, cdSoundEnabled, createNewAlarm, deleteAlarm, editAlarmDates, editAlarmLabel, editAlarmMode, editAlarmTime, editingAlarmId, formatBRL, getFinanceCategoriesList, getOrUnlockFxAudioCtx, newAlarmDates, newAlarmLabel, newAlarmMode, newAlarmRotative, newAlarmTime, newAlarmWeekA, newAlarmWeekB, redConflictCard, renderRedConflictCard, saveEditedAlarm, setActiveTab, setAlarmSubTab, setCdCustomMin, setCdCustomSec, setCdDurationSec, setCdEndsAt, setCdRemainingMs, setCdRunning, setCdSoundEnabled, setEditAlarmDates, setEditAlarmLabel, setEditAlarmMode, setEditAlarmTime, setEditingAlarmId, setFinanceMonthFilter, setNewAlarmDates, setNewAlarmLabel, setNewAlarmMode, setNewAlarmRotative, setNewAlarmTime, setNewAlarmWeekA, setNewAlarmWeekB, setRedConflictCard, setShowAddAlarm, setShowRotativeAlarmHelp, setState, setSwElapsedMs, setSwLaps, setSwRunning, setSwStartedAt, setTasksSectionMode, setTodaySubTab, showAddAlarm, showRotativeAlarmHelp, startEditingAlarm, startEditingFinanceEntry, startEditingTodo, state, swElapsedMs, swLaps, swRunning, swStartedAt, syncCountdownSystemNotifications, syncStopwatchSystemNotification, toggleAlarm, toggleAlarmDay, toggleAlarmRotativeDirect, toggleDateInList, triggerHaptic }} />}

        {activeTab === 'profile' && <ProfileTab ctx={{ applyThemeChoice, autoResolvedMode, autoSchedule, birthDateTextDraft, bmi, bmiGuidance, calorieGoalDraft, calorieGoalSafe, fileInputRef, formatBytesReadable, getBmiLabel, handleAvatarUpload, handleChangeLockTimeout, handleOpenPermissionTarget, handleSaveAvatarPhoto, handleSaveSchedule, handleToggleSecurityLock, heightDraft, level, nightMode, permStatus, recalcAutomaticPhaseTargets, recommendedWater, refreshPermissionsStatus, refreshStorageUsage, refreshingPerms, renderPhaseTargetsAndActivityBlock, saveBirthDate, saveCalorieGoalDraft, saveHeightDraft, saveProfileGender, saveWaterGoalDraft, saveWeightDraft, scheduleDraft, setActiveGame, setAutoSchedule, setBirthDateTextDraft, setCalorieGoalDraft, setGamesOpen, setHeightDraft, setScheduleDraft, setShowAppSettingsPanel, setShowAvatarViewer, setShowBiometricsSection, setShowMacrosHelp, setShowPermissionsDrawer, setShowScheduleEditor, setState, setWaterGoalDraft, setWeightDraft, showAppSettingsPanel, showAvatarViewer, showBiometricsSection, showMacrosHelp, showPermissionsDrawer, showScheduleEditor, state, storageInfo, storageJustUpdated, themeMode, triggerToast, waterGoalDraft, weightDraft }} />}
      </main>

      {/* Barra flutuante quando a sessão de treino está minimizada */}
      {activeSession && activeSession.minimized && (
        <div className="fixed bottom-24 left-1/2 -translate-x-1/2 w-[calc(100%-1.5rem)] max-w-md md:max-w-2xl lg:max-w-4xl z-40">
          <button
            type="button"
            onClick={() => setActiveSession((prev) => (prev ? { ...prev, minimized: false } : null))}
            className="w-full bg-zinc-900/95 backdrop-blur-xl border border-emerald-500/40 rounded-2xl px-4 py-3 flex items-center justify-between shadow-xl"
          >
            <div className="flex items-center gap-2.5 text-left">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
              <div>
                <span className="text-xs font-bold text-zinc-100 block">
                  {activeSession.routineName}
                </span>
                <span className="text-[11px] text-emerald-400 font-semibold tabular-nums">
                  Treino em andamento • {formatDurationCompact(activeSession.elapsedSeconds)}
                </span>
              </div>
            </div>
            <span className="px-3 py-1 rounded-xl bg-emerald-500 text-zinc-950 font-bold text-xs">
              Continuar
            </span>
          </button>
        </div>
      )}

      {/* Tela de Sessão Ativa de Treino (estilo Strong) */}
      {activeSession && !activeSession.minimized && (
        <div
          className={
            'fixed inset-0 z-50 overflow-y-auto pb-28 ' +
            (nightMode ? 'bg-[#09090B] text-zinc-100' : 'bg-[#12151C] text-zinc-100')
          }
        >
          <div className="max-w-md md:max-w-2xl lg:max-w-4xl mx-auto min-h-screen flex flex-col">
            {/* Barra superior fixa estilo Strong */}
            <div className={"sticky top-0 z-20 backdrop-blur-xl border-b border-zinc-800/90 px-4 py-3 flex items-center justify-between gap-2 transition-colors " + (nightMode ? "bg-zinc-950/95" : "bg-[#12151C]/95")}>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setActiveSession((prev) => (prev ? { ...prev, minimized: true } : null))
                  }
                  title="Minimizar treino"
                  className="p-2 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-300 hover:text-white"
                >
                  <ChevronDown className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    if (restSeconds === 0) setRestSeconds(restDuration);
                    setRestActive((prev) => !prev);
                  }}
                  className={
                    'px-2.5 py-1.5 rounded-xl border text-xs font-bold tabular-nums flex items-center gap-1.5 ' +
                    (restActive
                      ? 'bg-amber-500/20 border-amber-500/40 text-amber-300'
                      : 'bg-zinc-900 border-zinc-800 text-zinc-300')
                  }
                >
                  <Clock className="w-3.5 h-3.5 text-amber-400" />
                  <span>
                    {String(Math.floor(restSeconds / 60)).padStart(2, '0')}:
                    {String(restSeconds % 60).padStart(2, '0')}
                  </span>
                </button>
                {restActive && (
                  <button
                    type="button"
                    onClick={() => skipRestCountdown(restDuration)}
                    title="Pular descanso"
                    className="px-2 py-1.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/35 text-[11px] font-bold text-amber-300 whitespace-nowrap transition active:scale-95"
                  >
                    Pular
                  </button>
                )}
              </div>

              <div className="text-center">
                <span className="text-[10px] uppercase tracking-wider text-zinc-400 block">
                  Duração
                </span>
                <span className="text-sm font-extrabold tabular-nums text-zinc-100">
                  {formatDurationCompact(activeSession.elapsedSeconds)}
                </span>
              </div>

              <button
                type="button"
                onClick={completeActiveWorkoutSession}
                className="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-extrabold text-xs tracking-wide transition active:scale-95"
              >
                TERMINAR
              </button>
            </div>

            {/* Corpo da sessão */}
            <div className="p-4 space-y-5 flex-1">
              <div className="space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 min-w-0">
                      <h2 className="text-xl font-extrabold text-zinc-100 truncate">
                        {activeSession.routineName}
                      </h2>
                      <span
                        className={
                          'px-2 py-0.5 rounded-full border text-[10px] font-bold whitespace-nowrap shrink-0 ' +
                          getWorkoutRoutineCategoryMeta(activeSession.routineCategory).badgeClass
                        }
                      >
                        {getWorkoutRoutineCategoryMeta(activeSession.routineCategory).label}
                      </span>
                    </div>
                    {activeSession.routineFocus && (
                      <p className="text-xs text-zinc-400 mt-0.5 truncate">
                        {activeSession.routineFocus}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => setShowSessionSetLegend((prev) => !prev)}
                      title="O que significa AQ, SV e F"
                      aria-label="Explicação de AQ, SV e F"
                      className={
                        'p-1.5 rounded-xl border transition ' +
                        (showSessionSetLegend
                          ? 'bg-sky-500/20 border-sky-500/40 text-sky-300'
                          : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-zinc-200')
                      }
                    >
                      <HelpCircle className="w-4 h-4" />
                    </button>

                    <button
                      type="button"
                      onClick={cancelActiveWorkoutSession}
                      className="px-2.5 py-1.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-[11px] font-semibold"
                    >
                      Cancelar
                    </button>
                  </div>
                </div>

                {showSessionSetLegend && (
                  <div className="bg-zinc-900/95 border border-zinc-800 rounded-2xl p-3 space-y-2 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-300">
                        Tipos de série
                      </span>
                      <button
                        type="button"
                        onClick={() => setShowSessionSetLegend(false)}
                        aria-label="Fechar legenda"
                        className="p-1 rounded-lg text-zinc-400 hover:text-zinc-200"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="space-y-1.5 text-[11px] text-zinc-300">
                      <div className="flex items-start gap-2">
                        <span className="px-1.5 py-0.5 rounded bg-amber-500/15 border border-amber-500/30 text-amber-400 font-extrabold text-[10px] shrink-0">
                          AQ
                        </span>
                        <span>
                          <strong className="text-zinc-100">Aquecimento:</strong> série preparatória para ativar articulação e musculatura.
                        </span>
                      </div>

                      <div className="flex items-start gap-2">
                        <span className="px-1.5 py-0.5 rounded bg-violet-500/15 border border-violet-500/30 text-violet-300 font-extrabold text-[10px] shrink-0">
                          SV
                        </span>
                        <span>
                          <strong className="text-zinc-100">Série válida:</strong> série principal de trabalho considerada no volume.
                        </span>
                      </div>

                      <div className="flex items-start gap-2">
                        <span className="px-1.5 py-0.5 rounded bg-rose-500/15 border border-rose-500/30 text-rose-400 font-extrabold text-[10px] shrink-0">
                          F
                        </span>
                        <span className="min-w-0">
                          <strong className="text-zinc-100">Falha:</strong> série levada até a falha muscular (RIR 0).
                        </span>
                      </div>

                      <div className="flex items-start gap-2 pt-1 border-t border-zinc-800/70">
                        <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 font-extrabold text-[10px] tabular-nums shrink-0">
                          RIR
                        </span>
                        <span className="min-w-0">
                          <strong className="text-zinc-100">Repetições na reserva:</strong> quantas repetições ainda restariam antes da falha (<span className="tabular-nums text-zinc-200">0</span> = falha total, <span className="tabular-nums text-zinc-200">1–2</span> = margem curta, <span className="tabular-nums text-zinc-200">3+</span> = maior reserva).
                        </span>
                      </div>
                    </div>

                    <p className="text-[10px] text-zinc-400 pt-1 border-t border-zinc-800/80">
                      Toque na sigla da série para alternar entre AQ, SV e F.
                    </p>
                  </div>
                )}
              </div>

              {activeSession.exercises.map((ex) => (
                <div
                  key={ex.id}
                  className="bg-zinc-900/70 border border-zinc-800 rounded-3xl p-4 space-y-3"
                >
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-violet-400">
                      {ex.muscle}
                    </span>
                    <h3 className="text-base font-bold text-sky-400">{ex.name}</h3>
                  </div>

                  {/* Cabeçalho estilo Strong com RIR editável (0 a 6) */}
                  <div className="grid grid-cols-12 gap-1 text-[10px] font-bold uppercase tracking-wider text-zinc-400 px-1">
                    <span className="col-span-2">Série</span>
                    <span className="col-span-3">Anterior</span>
                    <span className="col-span-2 text-center">KG</span>
                    <span className="col-span-2 text-center">Reps</span>
                    <span className="col-span-1 text-center">RIR</span>
                    <span className="col-span-2 text-right">Ok</span>
                  </div>

                  <div className="space-y-2.5">
                    {ex.sets.map((s) => {
                      const rirDisplay = Object.prototype.hasOwnProperty.call(rirDrafts, s.id)
                        ? rirDrafts[s.id]
                        : String(s.rir ?? 0);
                      const isSessionRestAnchor = activeSession.activeRestSetId === s.id;
                      const isAQ = s.type === 'AQ';
                      const isFailure = !isAQ && (s.type === 'F' || Number(s.rir) === 0);
                      const setBadgeLabel = isAQ ? 'AQ' : isFailure ? 'F' : 'SV';
                      const isSwiped = swipedSessionSetId === s.id;
                      return (
                        <div key={s.id} className="space-y-1.5">
                          <div
                            className="relative overflow-hidden rounded-xl touch-pan-y"
                            onTouchStart={(e) => {
                              const t = e.touches && e.touches[0];
                              if (!t) return;
                              sessionSetSwipeRef.current = {
                                setId: s.id,
                                startX: t.clientX,
                                startY: t.clientY
                              };
                            }}
                            onTouchMove={(e) => {
                              const t = e.touches && e.touches[0];
                              const st = sessionSetSwipeRef.current;
                              if (!t || st.setId !== s.id) return;
                              const dx = t.clientX - st.startX;
                              const dy = t.clientY - st.startY;
                              if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > 18) {
                                if (dx < -36 && swipedSessionSetId !== s.id) {
                                  setSwipedSessionSetId(s.id);
                                } else if (dx > 28 && swipedSessionSetId === s.id) {
                                  setSwipedSessionSetId(null);
                                }
                              }
                            }}
                            onTouchEnd={() => {
                              sessionSetSwipeRef.current = { setId: null, startX: 0, startY: 0 };
                            }}
                          >
                            <div
                              className={
                                'absolute inset-y-0 right-0 w-14 flex items-center justify-center bg-rose-500/20 border border-rose-500/40 rounded-r-xl transition-opacity duration-200 ' +
                                (isSwiped ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none')
                              }
                            >
                              <button
                                type="button"
                                onClick={() => removeSetFromSessionExercise(ex.id, s.id)}
                                title="Excluir série"
                                aria-label="Excluir série"
                                className="w-9 h-9 rounded-lg bg-rose-500 hover:bg-rose-400 text-white flex items-center justify-center transition active:scale-95"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>

                            <div
                              onClick={() => {
                                if (isSwiped) setSwipedSessionSetId(null);
                              }}
                              style={{
                                transform: isSwiped ? 'translate3d(-3.5rem, 0, 0)' : 'translate3d(0, 0, 0)'
                              }}
                              className={
                                'relative z-10 grid grid-cols-12 gap-1 items-center p-1.5 rounded-xl border transition-transform duration-200 ' +
                                (s.done
                                  ? 'bg-[#0c261d] border-emerald-500/40'
                                  : 'bg-[#0d0d10] border-zinc-800/80')
                              }
                            >
                              <div className="col-span-2">
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    if (isSwiped) {
                                      setSwipedSessionSetId(null);
                                      return;
                                    }
                                    cycleSessionSetType(ex.id, s.id);
                                  }}
                                  title="Toque para alternar entre AQ, SV e F"
                                  className={
                                    'text-[11px] font-extrabold px-2 py-1 rounded-md inline-flex items-center justify-center min-w-[2rem] border transition active:scale-95 ' +
                                    (isAQ
                                      ? 'bg-amber-500/15 text-amber-400 border-amber-500/30'
                                      : isFailure
                                      ? 'bg-rose-500/15 text-rose-400 border-rose-500/30'
                                      : 'bg-violet-500/15 text-violet-300 border-violet-500/30')
                                  }
                                >
                                  {setBadgeLabel}
                                </button>
                              </div>

                              <div className="col-span-3 text-[10px] text-zinc-400 tabular-nums truncate">
                                {s.previousLabel || '—'}
                              </div>

                              <div className="col-span-2">
                                <input
                                  type="number"
                                  min="0" max="999.9" value={s.weight}
                                  onChange={(e) =>
                                    updateSessionSetField(ex.id, s.id, 'weight', e.target.value)
                                  }
                                  className="w-full bg-zinc-900 border border-zinc-700/80 rounded-lg py-1.5 text-center text-xs font-bold tabular-nums text-zinc-100"
                                />
                              </div>

                              <div className="col-span-2">
                                <input
                                  type="number"
                                  min="1" max="999" value={s.reps}
                                  onChange={(e) =>
                                    updateSessionSetField(ex.id, s.id, 'reps', e.target.value)
                                  }
                                  className="w-full bg-zinc-900 border border-zinc-700/80 rounded-lg py-1.5 text-center text-xs font-bold tabular-nums text-zinc-100"
                                />
                              </div>

                              <div className="col-span-1">
                                <input
                                  type="text"
                                  inputMode="numeric"
                                  placeholder="0"
                                  maxLength={2}
                                        value={rirDisplay}
                                  onChange={(e) => handleRirDraftChange(s.id, e.target.value)}
                                  onBlur={() => commitSessionRirDraft(ex.id, s.id, s.rir)}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                      commitSessionRirDraft(ex.id, s.id, s.rir);
                                      e.currentTarget.blur();
                                    }
                                  }}
                                  className="w-full bg-zinc-900 border border-zinc-700/80 focus:border-sky-400 rounded-lg py-1.5 text-center text-xs font-bold tabular-nums text-zinc-100 focus:outline-none"
                                />
                              </div>

                              <div className="col-span-2 flex justify-end">
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (isSwiped) {
                                      setSwipedSessionSetId(null);
                                      return;
                                    }
                                    toggleSessionSetDone(ex.id, s.id);
                                  }}
                                  className={
                                    'w-8 h-8 rounded-lg flex items-center justify-center transition ' +
                                    (s.done
                                      ? 'bg-emerald-500 text-zinc-950'
                                      : 'bg-zinc-800 text-zinc-400 hover:text-zinc-200')
                                  }
                                >
                                  <Check className="w-4 h-4 stroke-[2.5]" />
                                </button>
                              </div>
                            </div>
                          </div>

                          {/* Barra de descanso logo abaixo da série com Play/Pause, Reiniciar e Editar */}
                          <div className="flex items-center justify-between gap-2 px-2.5 py-1 rounded-xl bg-zinc-950/70 border border-zinc-800/70 text-[11px] tabular-nums">
                            <span className={'font-semibold ' + (isSessionRestAnchor && restActive ? 'text-amber-300' : 'text-sky-400')}>
                              Descanso: {formatDurationCompact(isSessionRestAnchor ? restSeconds : restDuration)}
                            </span>

                            <div className="flex items-center gap-1">
                              {isSessionRestAnchor && (restActive || (restSeconds > 0 && restSeconds < restDuration)) && (
                                <button
                                  type="button"
                                  onClick={() => skipRestCountdown(restDuration)}
                                  title="Pular descanso"
                                  className="px-2 py-0.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/35 text-[10px] font-bold whitespace-nowrap transition"
                                >
                                  Pular
                                </button>
                              )}

                              <button
                                type="button"
                                onClick={() => {
                                  if (isSessionRestAnchor && restActive) {
                                    setRestActive(false);
                                  } else if (isSessionRestAnchor && restSeconds > 0) {
                                    setRestActive(true);
                                  } else {
                                    setActiveSession((prev) => (prev ? { ...prev, activeRestSetId: s.id } : null));
                                    startRestCountdown(s.id, restDuration);
                                  }
                                }}
                                title={isSessionRestAnchor && restActive ? 'Pausar descanso' : 'Iniciar descanso'}
                                className="p-1 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-emerald-400 border border-zinc-800"
                              >
                                {isSessionRestAnchor && restActive ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                              </button>

                              <button
                                type="button"
                                onClick={() => {
                                  setActiveSession((prev) => (prev ? { ...prev, activeRestSetId: s.id } : null));
                                  setRestActive(false);
                                  setRestSeconds(restDuration);
                                }}
                                title="Reiniciar descanso"
                                className="p-1 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-zinc-300 border border-zinc-800"
                              >
                                <RotateCcw className="w-3 h-3" />
                              </button>

                              <button
                                type="button"
                                onClick={() => {
                                  if (inlineRestEditingSetId === s.id) {
                                    setInlineRestEditingSetId(null);
                                  } else {
                                    setInlineRestEditingSetId(s.id);
                                    setInlineRestDraft(String(restDuration));
                                  }
                                }}
                                title="Editar descanso"
                                className="p-1 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-amber-300 border border-zinc-800"
                              >
                                <Pencil className="w-3 h-3" />
                              </button>
                            </div>
                          </div>

                          {inlineRestEditingSetId === s.id && (
                            <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-zinc-950 border border-amber-500/30">
                              <span className="text-[10px] text-zinc-400">Segundos:</span>
                              <input
                                type="text"
                                inputMode="numeric"
                                maxLength={3} value={inlineRestDraft}
                                onChange={(e) => setInlineRestDraft(e.target.value.replace(/[^0-9]/g, ''))}
                                className="w-16 bg-zinc-900 border border-zinc-700 rounded-lg px-2 py-1 text-xs font-bold text-center text-zinc-100"
                              />
                              <button
                                type="button"
                                onClick={() => {
                                  const nextSec = clampRange(Number(inlineRestDraft) || 90, MIN_REST_SEC, MAX_REST_SEC, 90);
                                  setRestDuration(nextSec);
                                  setRestSeconds(nextSec);
                                  setState((prev) => ({ ...prev, restDefaultSeconds: nextSec }));
                                  setInlineRestEditingSetId(null);
                                }}
                                className="ml-auto px-2.5 py-1 rounded-lg bg-amber-400 text-zinc-950 font-bold text-[11px]"
                              >
                                Salvar
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => addSetToSessionExercise(ex.id, 'AQ')}
                      className="py-2 rounded-xl bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 text-xs font-bold text-amber-400"
                    >
                      + Série AQ
                    </button>
                    <button
                      type="button"
                      onClick={() => addSetToSessionExercise(ex.id, 'SV')}
                      className="py-2 rounded-xl bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 text-xs font-bold text-sky-400"
                    >
                      + Adicionar Série
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Tela de Parabéns ao encerrar o treino (estilo Strong adaptado ao ApexPulse) */}
      {workoutCelebration && (
        <div className={"fixed inset-0 z-50 backdrop-blur-xl overflow-y-auto p-5 flex flex-col justify-between transition-colors " + (nightMode ? "bg-[#09090B]/95" : "bg-[#12151C]/95")}>
          <div className="max-w-md md:max-w-xl mx-auto w-full space-y-6 my-auto">
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => setWorkoutCelebration(null)}
                className="p-2.5 rounded-2xl bg-zinc-900 border border-zinc-800 text-zinc-300 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
              <span className="px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 text-xs font-bold">
                +{workoutCelebration.xpEarned} XP
              </span>
            </div>

            {/* Animação de estrelas e troféu */}
            <div className="text-center space-y-3 pt-2">
              <div className="relative inline-flex items-center justify-center gap-3 py-2">
                <Sparkles className="w-5 h-5 text-amber-300 animate-ping" />
                <Star className="w-8 h-8 text-amber-400 fill-amber-400 -rotate-12 animate-bounce" />
                <div className="w-16 h-16 rounded-3xl bg-amber-500/15 border border-amber-400/40 flex items-center justify-center shadow-lg shadow-amber-500/20 animate-pulse">
                  <Trophy className="w-9 h-9 text-amber-300" />
                </div>
                <Star className="w-8 h-8 text-amber-400 fill-amber-400 rotate-12 animate-bounce" />
                <Sparkles className="w-5 h-5 text-emerald-300 animate-ping" />
              </div>

              <h2 className="text-3xl font-extrabold tracking-tight text-zinc-100">
                Parabéns!
              </h2>
              <p className="text-sm text-zinc-300">
                Este é o treino número <strong className="text-emerald-400">{workoutCelebration.workoutNumber}</strong>!
              </p>
            </div>

            {/* Cartão de resumo do treino */}
            <div className="bg-zinc-900/90 border border-zinc-800 rounded-3xl p-5 space-y-4 shadow-2xl">
              <div>
                <h3 className="text-lg font-extrabold text-zinc-100">
                  {workoutCelebration.routineName}
                </h3>
                <p className="text-xs text-zinc-400 capitalize mt-0.5">
                  {workoutCelebration.dateLabel}
                </p>
              </div>

              <div className="space-y-2 pt-1">
                <div className="flex items-center justify-between text-xs font-bold text-zinc-300 pb-1 border-b border-zinc-800">
                  <span>Séries</span>
                  <span>Melhor série</span>
                </div>

                {workoutCelebration.exerciseSummaries.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-3 text-xs py-1"
                  >
                    <span className="text-zinc-300 truncate">
                      <strong className="text-zinc-100">{item.setsCount} ×</strong> {item.name}
                    </span>
                    <span className="text-zinc-200 font-semibold tabular-nums shrink-0 flex items-center gap-1.5">
                      <span>{item.bestSetLabel}</span>
                      {item.isPR && (
                        <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 text-[10px] font-extrabold">
                          PR
                        </span>
                      )}
                    </span>
                  </div>
                ))}
              </div>

              <div className="pt-3 border-t border-zinc-800 grid grid-cols-3 gap-2 text-xs tabular-nums">
                <div className="flex items-center gap-1.5 text-zinc-300">
                  <Clock className="w-4 h-4 text-zinc-400" />
                  <span className="font-bold">
                    {formatDurationSummary(workoutCelebration.elapsedSeconds)}
                  </span>
                </div>

                <div className="flex items-center justify-center gap-1.5 text-zinc-300">
                  <Scale className="w-4 h-4 text-zinc-400" />
                  <span className="font-bold">{workoutCelebration.totalVolumeKg} kg</span>
                </div>

                <div className="flex items-center justify-end gap-1.5 text-zinc-300">
                  <Trophy className="w-4 h-4 text-amber-400" />
                  <span className="font-bold">{workoutCelebration.prsCount} PRs</span>
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <button
                type="button"
                onClick={() => setWorkoutCelebration(null)}
                className="w-full py-3.5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-extrabold text-sm transition active:scale-95"
              >
                Concluir e Voltar
              </button>
              <button
                type="button"
                onClick={() => handleSendWorkoutToDiary(workoutCelebration)}
                className="w-full py-2.5 rounded-2xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-amber-300 font-bold text-xs flex items-center justify-center gap-1.5 transition"
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>Salvar no diário</span>
              </button>
            </div>
          </div>
        </div>
      )}

      <nav className={"fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-md md:max-w-2xl lg:max-w-4xl backdrop-blur-xl border-t border-zinc-800/90 px-3 md:px-6 py-3.5 z-40 transition-colors " + (nightMode ? "bg-[#09090B]/95" : "bg-[#12151C]/95")}>
        <div className="grid grid-cols-5 gap-1.5">
          {[
            { id: 'today', label: 'Hoje', icon: Flame },
            { id: 'nutrition', label: 'Nutrição', icon: Utensils },
            { id: 'workout', label: 'Treino', icon: Dumbbell },
            { id: 'alarms', label: 'Alarmes', icon: AlarmClock },
            { id: 'profile', label: 'Perfil', icon: User }
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => {
                  if (tab.id === 'today') {
                    setActiveTab('today');
                    setTodaySubTab('overview');
                    setSelfCareModuleOpen(false);
                    setStepsModuleOpen(false);
                    setPendingScrollTarget({ target: 'TOP', ts: Date.now() });
                  } else {
                    setActiveTab(tab.id);
                    setPendingScrollTarget({ target: 'TOP', ts: Date.now() });
                  }
                }}
                className={'flex flex-col items-center justify-center py-2.5 px-1 rounded-2xl transition ' + (
                  active
                    ? 'text-emerald-300 bg-emerald-500/15 border border-emerald-500/35'
                    : 'text-zinc-400 hover:text-zinc-200 border border-transparent'
                )}
              >
                <Icon className="w-5 h-5 mb-1.5" />
                <span className="text-[12px] font-semibold tracking-tight leading-none">
                  {tab.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
