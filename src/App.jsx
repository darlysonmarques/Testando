import React, { useState, useRef, useEffect } from 'react';
import { buildRestModeSummary, computeStopAtMillisFromRestMode, normalizeTimeHHMM } from './utils/restMode.js';
import { buildOccurrenceId, findMatchingFinanceEntry } from './utils/subscriptions.js';
import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import { logSoft } from './log.js';
import { subscribeBackground } from './utils/backgroundCollapse.js';
import { randSuffix, uniqueNotiId } from './ids.js';
import { addWeightEntry, archiveDayTotals, normalizeWeightLog, pruneDayTotals, summarizeCalorieLogs, summarizeWaterLogs, upsertDayTotals } from './utils/history.js';
import { quarantineCorruptState, loadAudioMap, applyAudioMap, scheduleSave, serializeState, compressImageToDataUrl } from './storage.js';
import { Droplets, SlidersHorizontal, Pencil, HelpCircle, Calendar, Sparkles, BellRing, Check, VolumeX, Volume2, X, ChevronDown, ChevronLeft, ChevronRight, Trash2, Dumbbell, Search, ArrowLeft, Footprints, Trophy, BarChart3, Settings, ListChecks, Package, History, CheckCircle2, Clock, AlertCircle, Sun, Moon, Bell, ChevronUp, MoreVertical, Repeat, Play, Share2, ShieldCheck, Flame, Utensils, AlarmClock, BookOpen, Pause, RotateCcw, Scale, Star, User } from 'lucide-react';
import { AMBIENT_SOUNDS, BIRTHDAY_NOTIF_ID, CALORIE_PHASES, CARDIO_FREQUENCY_OPTIONS, COMMON_FOODS_100G, DAYS_SHORT, DEFAULT_DRINK_PRESETS, DEFAULT_MEAL_PRESETS, DEFAULT_REST_PRESETS, DRINK_ICONS, MAX_DRINK_ML, MAX_MEAL_KCAL, MAX_REMINDER_MIN, MAX_REST_SEC, MEAL_ICONS, METABOLISM_RATE_OPTIONS, MIN_DRINK_ML, MIN_MEAL_KCAL, MIN_REMINDER_MIN, MIN_REST_SEC, MONTHS_PT, SELFCARE_CATEGORIES, SELFCARE_NOTIF_BASE_ID, SELFCARE_PERIODS, SELFCARE_PRODUCT_TYPES, STORAGE_KEY, WORKOUT_FREQUENCY_OPTIONS } from './data/constants.js';
import { applyBirthDateSlashMask, applyGenericDateMask, calculateAgeFromBirthDate, clampAge, clampCalorieGoal, clampHeightCm, clampRange, clampWaterGoal, clampWeightKg, formatIntervalLabel, formatIsoBirthDateToBr, formatIsoGenericDateToBr, formatShortDatePt, formatVolumeLabel, getTodayKey, normalizeProfileGender, parseBrBirthDateToIso, parseBrGenericDateToIso } from './utils/dates.js';
import { DEFAULT_ALARMS, DEFAULT_STATE } from './data/defaultState.js';
import { computeCalculatedPhaseTargets, estimateDrinkMetrics, estimateMacrosForEntry, getBmiCalorieGuidance } from './utils/nutrition.js';
import { NativeAlarm } from './native.js';
import { evaluateSelfCareItemForDate, getBirthdayInfoForDate, getProductAlertInfo, getSelfCareRoutineNotifIds, normalizeSelfCarePeriod, normalizeSelfCareSteps, playSelfCareCompleteSound, playSelfCareStepSound } from './utils/selfcare.js';
import { buildHydrationTriggerTimestamps, getNextAlarmOccurrence } from './utils/alarms.js';
import { buildDefaultSetsFromConfig, createExerciseItem, getWorkoutRoutineCategoryMeta, computeSetVolumeKg, estimateOneRepMaxEpley, normalizeWorkoutRoutineCategory } from './utils/workout.js';
import { FinanceCategoryIcon, PriorityEmblemIcon, renderSelfCareProductIcon } from './components/icons.jsx';
import { GamesErrorBoundary, GamesHubModal } from './games/GamesHub.jsx';
import ProfileTab from './tabs/ProfileTab.jsx';
import { useFinance } from './hooks/useFinance.js';
import { useTodos } from './hooks/useTodos.js';
import { useSelfCare } from './hooks/useSelfCare.js';
import { useAlarms } from './hooks/useAlarms.js';
import { useNotes } from './hooks/useNotes.js';
import { useDiary } from './hooks/useDiary.js';
import { useNutrition } from './hooks/useNutrition.js';
import { useProfile } from './hooks/useProfile.js';
import { useSystemSettings } from './hooks/useSystemSettings.js';
import { useWorkoutSession } from './hooks/useWorkoutSession.js';
import { useHydrationReminders } from './hooks/useHydrationReminders.js';
import { useAlarmBeep } from './hooks/useAlarmBeep.js';
import { useFxAudio } from './hooks/useFxAudio.js';
import { useAmbientSound } from './hooks/useAmbientSound.js';
import { useClockTimers } from './hooks/useClockTimers.js';
import { useXpLevel } from './hooks/useXpLevel.js';
import { usePersistence } from './hooks/usePersistence.js';
import { useStepsSensor } from './hooks/useStepsSensor.js';
import { useAlarmRinging } from './hooks/useAlarmRinging.js';
import { useProfilePhoto } from './hooks/useProfilePhoto.js';
import { useRestMode } from './hooks/useRestMode.js';
import { useNotificationsCenter } from './hooks/useNotificationsCenter.js';
import { useGlobalSearch } from './hooks/useGlobalSearch.js';
import { useWorkoutShare } from './hooks/useWorkoutShare.js';
import { useWorkoutTemplates } from './hooks/useWorkoutTemplates.js';
import { formatBytesReadable, formatCompactClock, formatDurationCompact, formatDurationMMSS, formatDurationSummary, formatFinanceMonthLabel, formatFinishClock, formatNoteDate, formatSleepMinutes, normalizeSearchText } from './utils/formatters.js';
import { MAX_FINANCE_BALANCE, MAX_FINANCE_ENTRY_AMOUNT, MAX_SUBSCRIPTION_AMOUNT, clampRirValue, sanitizeDayOfMonth, sanitizeDecimalMax, sanitizeIntMax, sanitizeMoneyInput } from './utils/sanitizers.js';
import { computeNextStopAtMillis, computeSleepMinutes, computeSleepScore, getNowTimeHHMM, getTomorrowKey, isMinutesInRange, parseTimeToMinutes, subtractMinutesHHMM, toggleDateInList } from './utils/timeMath.js';
import { CUSTOM_CATEGORY_PALETTE, FINANCE_EXPENSE_TYPES, FINANCE_PRIORITIES, getFinanceAlarmTriggerDateKey, getFinanceCategoriesList, getFinanceNextTriggerMillis } from './utils/financeHelpers.js';
import { TODO_AREAS, TODO_PRIORITIES, TODO_REPEAT_OPTIONS, buildLinkedAlarmForTodo, getNextRecurringDateKey, isTodoOverdue } from './utils/todoHelpers.js';
import { drawWorkoutShareFrame } from './utils/workoutShareCanvas.js';
import { BASELINE_DAILY_STEPS, CARDIO_MODALITIES, DEFAULT_MUSCLE_GROUPS, estimateCardioCalories } from './utils/cardioHelpers.js';
import { calcKcalFromGrams, getBmiLabel, getFastingMealContext, recalcAutomaticPhaseTargets, ringRadius } from './utils/nutritionCalc.js';
import { getEntryAudioList, isNativeAndroid, requestDeviceAuth, triggerHaptic } from './utils/device.js';
import { STOPWATCH_NOTIF_ID, TIMER_ACTIVE_NOTIF_ID, TIMER_DONE_NOTIF_ID, inferNotificationMeta, syncWeightReminderNotification } from './utils/notificationHelpers.js';
import { renderRedConflictCard } from './components/RedConflictCard.jsx';
import AlarmsTab from './tabs/AlarmsTab.jsx';
import WorkoutTab from './tabs/WorkoutTab.jsx';
import NutritionTab from './tabs/NutritionTab.jsx';
import TodayTab from './tabs/TodayTab.jsx';
import NoteDetailModal from './components/overlays/NoteDetailModal.jsx';
import DiaryPhotoViewer from './components/overlays/DiaryPhotoViewer.jsx';
import StepsModal from './components/overlays/StepsModal.jsx';
import HydrationPopup from './components/overlays/HydrationPopup.jsx';
import FoodSearchModal from './components/overlays/FoodSearchModal.jsx';
import FoodCreatorModal from './components/overlays/FoodCreatorModal.jsx';
import SelfCareModal from './components/overlays/SelfCareModal.jsx';
import CalendarModal from './components/overlays/CalendarModal.jsx';
import GamesModal from './components/overlays/GamesModal.jsx';
import EditRoutineTemplateModal from './components/overlays/EditRoutineTemplateModal.jsx';
import ExerciseManagerModal from './components/overlays/ExerciseManagerModal.jsx';
import WorkoutSharePreviewModal from './components/overlays/WorkoutSharePreviewModal.jsx';
import ActiveSessionMiniBar from './components/overlays/ActiveSessionMiniBar.jsx';
import ActiveSessionScreen from './components/overlays/ActiveSessionScreen.jsx';
import WorkoutCelebrationModal from './components/overlays/WorkoutCelebrationModal.jsx';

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
        const routines = Array.isArray(parsed.routines) ? parsed.routines : [];
        const selectedRoutineId = routines.some((r) => r.id === parsed.selectedRoutineId)
          ? parsed.selectedRoutineId
          : routines[0]?.id || null;
        const workoutCount = Number.isFinite(Number(parsed.workoutCount)) ? Number(parsed.workoutCount) : 0;
        const exerciseHistory =
          parsed.exerciseHistory && typeof parsed.exerciseHistory === 'object'
            ? parsed.exerciseHistory
            : {};
        const workoutLogs = Array.isArray(parsed.workoutLogs) ? parsed.workoutLogs : [];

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
          // Arquiva água/calorias do último dia salvo ANTES de zerá-las num novo dia
          dayTotals: archiveDayTotals(parsed),
          weightLog: normalizeWeightLog(parsed.weightLog),
          subscriptions: Array.isArray(parsed.subscriptions) ? parsed.subscriptions : [],
          supplements: Array.isArray(parsed.supplements) ? parsed.supplements : [],
          supplementLogs:
            parsed.supplementLogs && typeof parsed.supplementLogs === 'object'
              ? parsed.supplementLogs
              : {},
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
  const [historyFilterType, setHistoryFilterType] = useState('all');

  const [showWorkoutCompare, setShowWorkoutCompare] = useState(false);
  const [compareBaseLogId, setCompareBaseLogId] = useState('');
  const [compareTargetLogId, setCompareTargetLogId] = useState('');
   // { routineId, routineName, routineFocus, startedAt, elapsedSeconds, minimized, activeRestSetId, exercises }
  const [workoutCelebration, setWorkoutCelebration] = useState(null);
  const [rirDrafts, setRirDrafts] = useState({});

  const [toast, setToast] = useState(null);
  const [ringingAlarm, setRingingAlarm] = useState(null);
  const [soundMuted, setSoundMuted] = useState(false);

  const [showAmbientPanel, setShowAmbientPanel] = useState(false);

  const [todaySubTab, setTodaySubTab] = useState('overview');

  const [alarmConflictWarning, setAlarmConflictWarning] = useState(null);
  const [redConflictCard, setRedConflictCard] = useState(null);
  const [dismissedAlarmKey, setDismissedAlarmKey] = useState('');
  // Refs com o valor mais recente: efeitos que rodam só na montagem ([]) não enxergam o state atual.
  const latestStateRef = useRef(state);
  latestStateRef.current = state;
  const dismissedAlarmKeyRef = useRef(dismissedAlarmKey);
  dismissedAlarmKeyRef.current = dismissedAlarmKey;

  const [newCategoryOpen, setNewCategoryOpen] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [newCategoryColor, setNewCategoryColor] = useState('cyan');

  const [showScheduleEditor, setShowScheduleEditor] = useState(false);
  const [showBiometricsSection, setShowBiometricsSection] = useState(false);
  const [showNewEntryCard, setShowNewEntryCard] = useState(false);

  const [showNewTaskCard, setShowNewTaskCard] = useState(false);

  const { handleUpdateRestModeConfig, handleToggleRestModeActive } = useRestMode({ setState });

  const handleToggleIncludeSubsInMonth = () => {
    setState((prev) => ({
      ...prev,
      subscriptionsIncludeInMonth: !prev.subscriptionsIncludeInMonth
    }));
  };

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
  const [calendarEventFormOpen, setCalendarEventFormOpen] = useState(false);
  const [calendarEventTitle, setCalendarEventTitle] = useState('');
  const [calendarEventTime, setCalendarEventTime] = useState('09:00');
  const [calendarEventNote, setCalendarEventNote] = useState('');

  const fileInputRef = useRef(null);
  const { alarmIntervalRef, stopWebAudioLoop, playBeepPattern } = useAlarmBeep();

  // Histórico diário: espelha os logs do dia (água/calorias) em state.dayTotals, usando a data
  // do próprio log. Assim, adicionar/remover itens atualiza o dia e a virada de dia não perde nada.
  useEffect(() => {
    setState((prev) => {
      const current = prev.dayTotals && typeof prev.dayTotals === 'object' ? prev.dayTotals : {};
      let next = current;
      if (prev.waterDate) next = upsertDayTotals(next, prev.waterDate, { waterMl: summarizeWaterLogs(prev.waterLogs) });
      if (prev.calorieDate) next = upsertDayTotals(next, prev.calorieDate, summarizeCalorieLogs(prev.calorieLogs));
      return next === current ? prev : { ...prev, dayTotals: pruneDayTotals(next) };
    });
  }, [state.waterLogs, state.waterDate, state.calorieLogs, state.calorieDate]);

  // Histórico de peso: qualquer mudança no peso do perfil (onboarding, edição) vira um registro de hoje.
  useEffect(() => {
    setState((prev) => {
      const w = Number(prev.profile && prev.profile.weight);
      if (!Number.isFinite(w) || w <= 0) return prev;
      const log = normalizeWeightLog(prev.weightLog);
      const last = log.length ? log[log.length - 1] : null;
      if (last && Math.abs(last.kg - w) < 0.05) return prev;
      return { ...prev, weightLog: addWeightEntry(log, getTodayKey(), w) };
    });
  }, [state.profile.weight]);

  // Mantém o campo do Perfil em sincronia quando a meta muda por outro lugar (±250 ml, aba Água)
  useEffect(() => {
    setWaterGoalDraft(String(state.waterGoal));
  }, [state.waterGoal]);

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

  const formatBRL = (val) => {
    if (financePrivacy) return 'R$ •••••';
    const num = Number(val) || 0;
    return num.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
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
    setSelfCareModuleOpen(false);
    setStepsModuleOpen(false);
    setShowDiaryPanel(false);
    setDiaryAudioPickerOpen(false);
    setShowSleepPanel(false);
    setShowSleepLegend(false);
    setSleepAlarmPickerOpen(false);
    setFoodSearchOpen(false);
    setFoodCreatorOpen(false);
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
    setShowAvatarViewer(false);
    setCalendarMonthYearPickerOpen(false);
    setCalendarEventFormOpen(false);
    setCalendarOpen(false);
  }, []);

  // Recolhe todos os painéis expansíveis apenas quando o app é encerrado.
  useEffect(() => subscribeBackground(collapseAllExpandablePanels), [collapseAllExpandablePanels]);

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

  const triggerToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2800);
    if (msg && typeof msg === 'string' && !msg.startsWith('Disponível no aplicativo')) {
      recordAppNotification(msg);
    }
  };

  const { sharingWorkoutId, workoutSharePreviewLog, setWorkoutSharePreviewLog, workoutShareAnimTick, sharingAnimatedVideo, openWorkoutShareModal, handleShareWorkoutLog, handleShareAnimatedWorkoutVideo } = useWorkoutShare({ triggerToast });
const { financePrivacy, setFinancePrivacy, editingFinanceBalance, setEditingFinanceBalance, financeMonthFilter, setFinanceMonthFilter, financeTypeFilter, setFinanceTypeFilter, financePriorityFilter, setFinancePriorityFilter, financeKind, setFinanceKind, financeAmount, setFinanceAmount, financeTitle, setFinanceTitle, financeExpenseType, setFinanceExpenseType, financePriority, setFinancePriority, financeRecurring, setFinanceRecurring, financeDueDate, setFinanceDueDate, financeAlarmEnabled, setFinanceAlarmEnabled, financeAlarmTime, setFinanceAlarmTime, financeAlarmAdvance, setFinanceAlarmAdvance, financeIncomeDate, setFinanceIncomeDate, financeIncomeTime, setFinanceIncomeTime, financeStatusFilter, setFinanceStatusFilter, editingFinanceId, setEditingFinanceId, editFinanceTitle, setEditFinanceTitle, editFinanceAmount, setEditFinanceAmount, editFinanceExpenseType, setEditFinanceExpenseType, editFinancePriority, setEditFinancePriority, editFinanceDueDate, setEditFinanceDueDate, editFinanceRecurring, setEditFinanceRecurring, editFinanceAlarmEnabled, setEditFinanceAlarmEnabled, editFinanceAlarmTime, setEditFinanceAlarmTime, editFinanceAlarmAdvance, setEditFinanceAlarmAdvance, showSubscriptionsCard, setShowSubscriptionsCard, showNewSubscriptionForm, setShowNewSubscriptionForm, subCategoryTab, setSubCategoryTab, subPresetId, setSubPresetId, subNameDraft, setSubNameDraft, subAmountDraft, setSubAmountDraft, subDayDraft, setSubDayDraft, subColorDraft, setSubColorDraft, handleSelectSubPreset, handleAddSubscription, handleToggleSubscriptionActive, handleDeleteSubscription, editingSubId, setEditingSubId, editSubNameDraft, setEditSubNameDraft, editSubAmountDraft, setEditSubAmountDraft, editSubDayDraft, setEditSubDayDraft, financeQuickListKind, setFinanceQuickListKind, handleStartEditSubscription, handleSaveEditSubscription, handleMarkSubscriptionPaid, shiftFinanceMonth, handleUpdateFinanceTotal, handleCreateCustomFinanceCategory, handleDeleteCustomFinanceCategory, handleAddFinanceEntry, handleToggleFinancePaid, handleDeleteFinanceEntry, startEditingFinanceEntry, cancelEditingFinanceEntry, saveEditedFinanceEntry } = useFinance({ findAlarmSlotConflict, newCategoryColor, newCategoryName, setDismissedAlarmKey, setNewCategoryName, setNewCategoryOpen, setRedConflictCard, setState, state, triggerToast });

  const {
    showAppSettingsPanel,
    setShowAppSettingsPanel,
    storageInfo,
    storageJustUpdated,
    showPermissionsDrawer,
    setShowPermissionsDrawer,
    refreshingPerms,
    appLocked,
    setAppLocked,
    unlockErrorMsg,
    setUnlockErrorMsg,
    permStatus,
    refreshStorageUsage,
    handleRequestAndroidSilentPolicy,
    autoResolvedMode,
    nightMode,
    applyThemeChoice,
    handleSaveSchedule,
    refreshPermissionsStatus,
    handleToggleSecurityLock,
    handleChangeLockTimeout,
    handleOpenPermissionTarget,
    themeMode,
    autoSchedule,
    setAutoSchedule,
    scheduleDraft,
    setScheduleDraft,
    nowMinutes
  } = useSystemSettings({ setShowScheduleEditor, setState, state, triggerToast });

  const {
    todoTitle,
    setTodoTitle,
    todoCategory,
    setTodoCategory,
    todoPriority,
    setTodoPriority,
    todoDueMode,
    setTodoDueMode,
    todoCustomDate,
    setTodoCustomDate,
    todoRepeat,
    setTodoRepeat,
    todoSubtaskDraft,
    setTodoSubtaskDraft,
    todoDraftSubtasks,
    setTodoDraftSubtasks,
    todoViewFilter,
    setTodoViewFilter,
    todoAreaFilter,
    setTodoAreaFilter,
    todoPriorityFilter,
    setTodoPriorityFilter,
    todoSearchQuery,
    setTodoSearchQuery,
    expandedTodoId,
    setExpandedTodoId,
    inlineSubtaskInput,
    setInlineSubtaskInput,
    todoDueTime,
    setTodoDueTime,
    todoAlarmEnabled,
    setTodoAlarmEnabled,
    editingTodoId,
    setEditingTodoId,
    editTodoTitle,
    setEditTodoTitle,
    editTodoArea,
    setEditTodoArea,
    editTodoPriority,
    setEditTodoPriority,
    editTodoDueMode,
    setEditTodoDueMode,
    editTodoCustomDate,
    setEditTodoCustomDate,
    editTodoDueTime,
    setEditTodoDueTime,
    editTodoRepeat,
    setEditTodoRepeat,
    editTodoAlarmEnabled,
    setEditTodoAlarmEnabled,
    editTodoSubtasks,
    setEditTodoSubtasks,
    editTodoSubtaskDraft,
    setEditTodoSubtaskDraft,
    handleAddDraftSubtask,
    commitTodoCreation,
    handleAddTodo,
    handleToggleTodo,
    handleToggleTodoAlarm,
    handleToggleTodoMyDay,
    handleToggleSubtask,
    handleAddSubtaskToTodo,
    handleDeleteTodo,
    handleClearCompletedTodos,
    startEditingTodo,
    handleSaveEditedTodo
  } = useTodos({ findAlarmSlotConflict, setAlarmConflictWarning, setDismissedAlarmKey, setState, state, triggerToast });

  const {
    showSelfCarePanel,
    setShowSelfCarePanel,
    showUpcomingSelfCare,
    setShowUpcomingSelfCare,
    dismissedBirthdayDateKey,
    setDismissedBirthdayDateKey,
    selfCareModuleOpen,
    setSelfCareModuleOpen,
    selfCareSubTab,
    setSelfCareSubTab,
    selfCareConsistencyMonth,
    setSelfCareConsistencyMonth,
    selfCareConsistencySelectedDay,
    setSelfCareConsistencySelectedDay,
    selfCareTimeDraft,
    setSelfCareTimeDraft,
    selfCareStepsListDraft,
    setSelfCareStepsListDraft,
    selfCareCustomStepDraft,
    setSelfCareCustomStepDraft,
    selfCareMenuOpenId,
    setSelfCareMenuOpenId,
    selfCarePausedDraft,
    setSelfCarePausedDraft,
    selfCareReminderDraft,
    setSelfCareReminderDraft,
    showSelfCareProductForm,
    setShowSelfCareProductForm,
    editingSelfCareProductId,
    setEditingSelfCareProductId,
    scProdNameDraft,
    setScProdNameDraft,
    scProdBrandDraft,
    setScProdBrandDraft,
    scProdCatDraft,
    setScProdCatDraft,
    scProdIconTypeDraft,
    setScProdIconTypeDraft,
    scProdQtyDraft,
    setScProdQtyDraft,
    scProdUnitDraft,
    setScProdUnitDraft,
    scProdMinQtyDraft,
    setScProdMinQtyDraft,
    scProdPriceDraft,
    setScProdPriceDraft,
    scProdAddToFinanceDraft,
    setScProdAddToFinanceDraft,
    scProdFinanceRecurringDraft,
    setScProdFinanceRecurringDraft,
    scProdOpenedDraft,
    setScProdOpenedDraft,
    scProdExpiryDraft,
    setScProdExpiryDraft,
    scProdPaoDraft,
    setScProdPaoDraft,
    scProdNoteDraft,
    setScProdNoteDraft,
    selfCareNoteFilter,
    setSelfCareNoteFilter,
    showSelfCareManager,
    setShowSelfCareManager,
    selfCareCategoryFilter,
    setSelfCareCategoryFilter,
    editingSelfCareId,
    setEditingSelfCareId,
    selfCareTitleDraft,
    setSelfCareTitleDraft,
    selfCareCategoryDraft,
    setSelfCareCategoryDraft,
    selfCarePeriodDraft,
    setSelfCarePeriodDraft,
    selfCareNoteDraft,
    setSelfCareNoteDraft,
    selfCareFreqTypeDraft,
    setSelfCareFreqTypeDraft,
    selfCareWeekDaysDraft,
    setSelfCareWeekDaysDraft,
    selfCareCycleOnDraft,
    setSelfCareCycleOnDraft,
    selfCareCycleOffDraft,
    setSelfCareCycleOffDraft,
    selfCareCycleStartDraft,
    setSelfCareCycleStartDraft,
    resetSelfCareDraftForm,
    resetSelfCareProductForm,
    handleSaveSelfCareItem,
    handleEditSelfCareItem,
    handleSaveSelfCareProduct,
    handleEditSelfCareProduct,
    handleDeleteSelfCareProduct,
    handleDeleteSelfCareItem,
    handleToggleSelfCareDoneToday,
    handleToggleSelfCareStepToday
  } = useSelfCare({ setState, soundMuted, state, triggerToast });

  const {
    showRotativeAlarmHelp,
    setShowRotativeAlarmHelp,
    showAddAlarm,
    setShowAddAlarm,
    alarmSubTab,
    setAlarmSubTab,
    newAlarmLabel,
    setNewAlarmLabel,
    newAlarmTime,
    setNewAlarmTime,
    newAlarmMode,
    setNewAlarmMode,
    newAlarmRotative,
    setNewAlarmRotative,
    newAlarmWeekA,
    setNewAlarmWeekA,
    newAlarmWeekB,
    setNewAlarmWeekB,
    newAlarmDates,
    setNewAlarmDates,
    editingAlarmId,
    setEditingAlarmId,
    editAlarmTime,
    setEditAlarmTime,
    editAlarmLabel,
    setEditAlarmLabel,
    editAlarmMode,
    setEditAlarmMode,
    editAlarmDates,
    setEditAlarmDates,
    toggleAlarm,
    toggleAlarmRotativeDirect,
    startEditingAlarm,
    saveEditedAlarm,
    toggleAlarmDay,
    createNewAlarm,
    deleteAlarm
  } = useAlarms({ findAlarmSlotConflict, formatBRL, setRedConflictCard, setState, state, triggerToast });

  const {
    tasksSectionMode,
    setTasksSectionMode,
    noteTitle,
    setNoteTitle,
    noteContent,
    setNoteContent,
    noteArea,
    setNoteArea,
    noteSearchQuery,
    setNoteSearchQuery,
    noteAreaFilter,
    setNoteAreaFilter,
    activeNoteId,
    setActiveNoteId,
    editingNoteId,
    setEditingNoteId,
    editNoteTitle,
    setEditNoteTitle,
    editNoteContent,
    setEditNoteContent,
    editNoteArea,
    setEditNoteArea,
    recTitle,
    setRecTitle,
    recArea,
    setRecArea,
    isRecordingVoice,
    isPausedVoice,
    recordingSeconds,
    playingRecId,
    setPlayingRecId,
    activeAudioRecId,
    setActiveAudioRecId,
    audioCurrentSec,
    setAudioCurrentSec,
    audioDurationSec,
    setAudioDurationSec,
    editingRecId,
    setEditingRecId,
    editingRecTitleText,
    setEditingRecTitleText,
    playbackRate,
    setPlaybackRate,
    recSearchQuery,
    setRecSearchQuery,
    recAreaFilter,
    setRecAreaFilter,
    showNewNoteCard,
    setShowNewNoteCard,
    audioPlayerRef,
    handleAddNote,
    handleTogglePinNote,
    startEditingNote,
    handleSaveEditedNote,
    handleDeleteNote,
    handleConvertNoteToTodo,
    startVoiceRecording,
    togglePauseVoiceRecording,
    stopVoiceRecording,
    ensureAudioPlayerBound,
    handleTogglePlayRecording,
    handleSeekRecording,
    handleSkipRecording,
    handleSaveRecordingTitle,
    handleDeleteRecording,
    handleShareRecording,
    handleConvertRecordingToNote,
    handleConvertRecordingToTodo
  } = useNotes({ setState, state, triggerToast });

  const {
    showDiaryPanel,
    setShowDiaryPanel,
    diarySubTab,
    setDiarySubTab,
    diaryRetroPeriod,
    setDiaryRetroPeriod,
    diaryDateDraft,
    setDiaryDateDraft,
    diaryTitleDraft,
    setDiaryTitleDraft,
    diaryTextDraft,
    setDiaryTextDraft,
    diaryMoodDraft,
    setDiaryMoodDraft,
    diaryMilestoneDraft,
    setDiaryMilestoneDraft,
    diaryPhotoDraft,
    setDiaryPhotoDraft,
    diaryAudioDrafts,
    setDiaryAudioDrafts,
    diaryAudioPickerOpen,
    setDiaryAudioPickerOpen,
    isRecordingDiaryVoice,
    diaryRecordingSec,
    editingDiaryId,
    setEditingDiaryId,
    diaryPhotoViewerSrc,
    setDiaryPhotoViewerSrc,
    handleDiaryPhotoSelect,
    handlePlayDiaryAudio,
    startDiaryVoiceRecording,
    stopDiaryVoiceRecording,
    handleSendRecordingToDiary,
    handleSaveDiaryEntry,
    handleEditDiaryEntry,
    handleDeleteDiaryEntry,
    handleSendWorkoutToDiary
  } = useDiary({ activeAudioRecId, audioPlayerRef, ensureAudioPlayerBound, isRecordingVoice, playingRecId, setActiveAudioRecId, setActiveTab, setAudioCurrentSec, setAudioDurationSec, setPendingScrollTarget, setPlayingRecId, setState, setTasksSectionMode, setTodaySubTab, setWorkoutCelebration, triggerToast });

  const { hydrationPopup, setHydrationPopup, openHydrationPopup, snoozeHydrationReminder } = useHydrationReminders({ setState, state, triggerToast });

  const { ambientNotifWasShownRef, handleSetAmbientStopTime, handleToggleAmbientWithTimer } = useAmbientSound({ setState, state, triggerToast });

  useEffect(() => {
    if (!state?.restMode?.enabled || !state?.restMode?.autoStopEnabled) return undefined;
    const stopAt = Number(state?.ambientSound?.stopAtMillis || 0);
    if (!stopAt || !state?.ambientSound?.enabled) return undefined;
    const msLeft = stopAt - Date.now();
    if (msLeft <= 0) {
      setState((prev) => ({
        ...prev,
        ambientSound: {
          ...(prev.ambientSound || DEFAULT_STATE.ambientSound),
          enabled: false,
          stopAtMillis: 0
        }
      }));
      return undefined;
    }
    const timerId = window.setTimeout(() => {
      setState((prev) => ({
        ...prev,
        ambientSound: {
          ...(prev.ambientSound || DEFAULT_STATE.ambientSound),
          enabled: false,
          stopAtMillis: 0
        }
      }));
    }, Math.min(msLeft, 2147483647));
    return () => window.clearTimeout(timerId);
  }, [state?.restMode?.enabled, state?.restMode?.autoStopEnabled, state?.ambientSound?.stopAtMillis, state?.ambientSound?.enabled]);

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

  const addXp = (_amount, _reason) => {};

  const awardDailyXp = (_kind, _amount, _reason) => {};

  const { stepsModuleOpen, setStepsModuleOpen, stepsSubTab, setStepsSubTab, stepsGoalDraft, setStepsGoalDraft, stepsManualAddDraft, setStepsManualAddDraft, stepsManualMode, setStepsManualMode, stepsManualKmDraft, setStepsManualKmDraft, stepsPerKmAvgDraft, setStepsPerKmAvgDraft, stepsHistoryMonth, setStepsHistoryMonth, stepsSelectedDayKey, setStepsSelectedDayKey } = useStepsSensor({ awardDailyXp, latestStateRef, setState, state });

  const { dismissAlarmCompletely, applyMuteState } = useAlarmRinging({ addXp, alarmIntervalRef, dismissedAlarmKeyRef, latestStateRef, playBeepPattern, ringingAlarm, setDismissedAlarmKey, setRingingAlarm, setSoundMuted, setState, soundMuted, stopWebAudioLoop });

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
      } else if (notif?.extra?.type === 'weight_reminder_7d') {
        setActiveTab('profile');
        setShowBiometricsSection(true);
      }
    });

    return () => {
      receivedListener.then((l) => l.remove()).catch(() => {});
      actionListener.then((l) => l.remove()).catch(() => {});
    };
  }, []);

  usePersistence({ autoSchedule, nightMode, setState, state, themeMode, triggerToast });

  const { level, xpInCurrentLevel, levelProgress } = useXpLevel({ state });

  const heightMeters = (state.profile.height || 170) / 100;
  const bmi = heightMeters > 0 ? (state.profile.weight / (heightMeters * heightMeters)).toFixed(1) : '0.0';
  const recommendedWater = clampWaterGoal(Math.round((state.profile.weight || 70) * 35));
  const bmiGuidance = getBmiCalorieGuidance(bmi, state.calorieGoal, state.phaseCalorieTargets);

  // Hidratação
  const todayLogs = state.waterDate === getTodayKey() ? state.waterLogs : [];
  const totalWaterMl = todayLogs.reduce((acc, item) => acc + (Number(item.amountMl) || 0), 0);
  const waterPercent = Math.min(100, Math.round((totalWaterMl / Math.max(1, state.waterGoal)) * 100));
  const lastDrinkColor = todayLogs.length > 0 ? todayLogs[0].color : '#38BDF8';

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
  const calorieGoalSafe = baseCalorieGoalSafe + activeBurnBonusKcal;
  const caloriePercent = Math.min(100, Math.round((totalCaloriesToday / calorieGoalSafe) * 100));

  const lastMealColor = todayCalorieLogs.length > 0 ? todayCalorieLogs[0].color : '#FB923C';

  const {
    nutritionSubTab,
    setNutritionSubTab,
    customDrinkMlDraft,
    setCustomDrinkMlDraft,
    editPresetMlDraft,
    setEditPresetMlDraft,
    quickFoodName,
    setQuickFoodName,
    foodSearchOpen,
    setFoodSearchOpen,
    foodSearchQuery,
    setFoodSearchQuery,
    foodCreatorOpen,
    setFoodCreatorOpen,
    newFoodName,
    setNewFoodName,
    newFoodKcal100,
    setNewFoodKcal100,
    newFoodGrams,
    setNewFoodGrams,
    quickFoodMode,
    setQuickFoodMode,
    quickFoodGramsDraft,
    setQuickFoodGramsDraft,
    quickFoodKcal100Draft,
    setQuickFoodKcal100Draft,
    quickFoodKcalDraft,
    setQuickFoodKcalDraft,
    showCustomMealForm,
    setShowCustomMealForm,
    customMealName,
    setCustomMealName,
    customMealInputMode,
    setCustomMealInputMode,
    customMealGramsDraft,
    setCustomMealGramsDraft,
    customMealKcal100Draft,
    setCustomMealKcal100Draft,
    customMealKcalDraft,
    setCustomMealKcalDraft,
    customMealIcon,
    setCustomMealIcon,
    customMealColor,
    setCustomMealColor,
    onlyFavoriteMeals,
    setOnlyFavoriteMeals,
    editingMealPresetId,
    setEditingMealPresetId,
    editMealName,
    setEditMealName,
    editMealKcalDraft,
    setEditMealKcalDraft,
    editMealIcon,
    setEditMealIcon,
    editMealColor,
    setEditMealColor,
    showFastingPanel,
    setShowFastingPanel,
    fastingCustomHoursDraft,
    setFastingCustomHoursDraft,
    fastingNowMs,
    setFastingNowMs,
    showCustomDrinkForm,
    setShowCustomDrinkForm,
    customDrinkName,
    setCustomDrinkName,
    customDrinkIcon,
    setCustomDrinkIcon,
    customDrinkColor,
    setCustomDrinkColor,
    editingPresetId,
    setEditingPresetId,
    editPresetName,
    setEditPresetName,
    editPresetIcon,
    setEditPresetIcon,
    editPresetColor,
    setEditPresetColor,
    showReminderConfig,
    setShowReminderConfig,
    newReminderTime,
    setNewReminderTime,
    onlyFavorites,
    setOnlyFavorites,
    fastingCardRef,
    consumeDrink,
    removeWaterLog,
    createCustomDrinkPreset,
    startEditingPreset,
    saveEditedPreset,
    adjustPresetAmountDirect,
    deletePreset,
    toggleFavoritePreset,
    consumeCalories,
    handleCreateCustomFood100g,
    handleDeleteCustomFood100g,
    handleSelectFoodFromSearch,
    handleQuickFoodSubmit,
    removeCalorieLog,
    createCustomMealPreset,
    startEditingMealPreset,
    saveEditedMealPreset,
    adjustMealPresetDirect,
    deleteMealPreset,
    toggleFavoriteMealPreset,
    addCustomReminderTime,
    removeCustomReminderTime
  } = useNutrition({ awardDailyXp, setState, state, triggerToast });

  const activeRoutine = state.routines.find((r) => r.id === state.selectedRoutineId) || null;

  const { editTplNewExMuscleCustomMode, setEditTplNewExMuscleCustomMode, editTplCustomMuscleIds, setEditTplCustomMuscleIds, showNewRoutineModal, setShowNewRoutineModal, editingRoutineTemplateId, editTemplateName, setEditTemplateName, editTemplateFocus, setEditTemplateFocus, editTemplateExercises, editTplNewExName, setEditTplNewExName, editTplNewExMuscle, setEditTplNewExMuscle, editTplNewExWeight, setEditTplNewExWeight, editTplNewExReps, setEditTplNewExReps, newRoutineName, setNewRoutineName, newRoutineFocus, setNewRoutineFocus, newRoutineCategory, setNewRoutineCategory, selectedUserExerciseIds, setSelectedUserExerciseIds, newRoutineVisibleBankIds, setNewRoutineVisibleBankIds, createExName, setCreateExName, createExMuscle, setCreateExMuscle, createExMuscleCustomMode, setCreateExMuscleCustomMode, createExWeight, setCreateExWeight, createExReps, setCreateExReps, showExercisePicker, setShowExercisePicker, showExerciseManagerModal, setShowExerciseManagerModal, customExName, setCustomExName, customExMuscle, setCustomExMuscle, customExMuscleCustomMode, setCustomExMuscleCustomMode, getAvailableMuscleGroups, customExWeight, setCustomExWeight, customExReps, setCustomExReps, createExWarmup, setCreateExWarmup, createExWorking, setCreateExWorking, createExRir, setCreateExRir, editingSavedExId, editSavedName, setEditSavedName, editSavedMuscle, setEditSavedMuscle, editSavedWeight, setEditSavedWeight, editSavedReps, setEditSavedReps, editSavedWarmup, setEditSavedWarmup, editSavedWorking, setEditSavedWorking, editSavedRir, setEditSavedRir, createSavedExercise, beginEditSavedExercise, cancelEditSavedExercise, saveEditedSavedExercise, deleteSavedExercise, addSavedExerciseToActiveRoutine, addCustomExerciseToActiveRoutine, createCompleteWorkoutRoutine, deleteRoutine, openEditRoutineTemplate, closeEditRoutineTemplate, moveEditTemplateExercise, removeEditTemplateExercise, updateEditTemplateExerciseField, updateEditTemplateSetField, addEditTemplateSet, removeEditTemplateSet, addSavedExerciseToEditTemplate, addCustomExerciseToEditTemplate, saveEditedRoutineTemplate } = useWorkoutTemplates({ activeRoutine, setState, state, triggerToast });

  const handleRirDraftChange = (setId, rawInput) => {
    const cleaned = rawInput.replace(/[^0-9]/g, '').slice(0, 1);
    setRirDrafts((prev) => ({ ...prev, [setId]: cleaned }));
  };

  const { getOrUnlockFxAudioCtx, playWorkoutSoundFx } = useFxAudio();

  const { activeSession, setActiveSession, swipedSessionSetId, setSwipedSessionSetId, showSessionSetLegend, setShowSessionSetLegend, sessionSetSwipeRef, inlineRestEditingSetId, setInlineRestEditingSetId, inlineRestDraft, setInlineRestDraft, restSeconds, setRestSeconds, restDuration, setRestDuration, restActive, setRestActive, showRestEditor, setShowRestEditor, addRestPreset, removeRestPreset, startRestCountdown, skipRestCountdown, commitSessionRirDraft, startActiveWorkoutSession, updateSessionSetField, toggleSessionSetDone, addSetToSessionExercise, cycleSessionSetType, removeSetFromSessionExercise, cancelActiveWorkoutSession, completeActiveWorkoutSession } = useWorkoutSession({ playWorkoutSoundFx, rirDrafts, setRirDrafts, setState, setWorkoutCelebration, state, triggerToast });

  const { globalSearchOpen, setGlobalSearchOpen, globalSearchQuery, setGlobalSearchQuery, globalSearchCategory, setGlobalSearchCategory, filteredGlobalSearch, handleOpenGlobalSearchResult, handleStartRoutineFromSearch, handleEditRoutineFromSearch } = useGlobalSearch({ handleOpenSleepDayInCalendar, openEditRoutineTemplate, setActiveTab, setDiarySubTab, setFinanceMonthFilter, setNutritionSubTab, setPendingScrollTarget, setSelfCareModuleOpen, setShowDiaryPanel, setShowSleepPanel, setState, setStepsModuleOpen, setTasksSectionMode, setTodaySubTab, setWorkoutSubTab, startActiveWorkoutSession, startEditingNote, startEditingTodo, state });
  const { notificationsCenterOpen, setNotificationsCenterOpen, notificationsFilter, setNotificationsFilter, handleOpenNotificationItem } = useNotificationsCenter({ setActiveTab, setNutritionSubTab, setPendingScrollTarget, setSelfCareModuleOpen, setShowAmbientPanel, setShowDiaryPanel, setShowFastingPanel, setShowSleepPanel, setState, setStepsModuleOpen, setTasksSectionMode, setTodaySubTab });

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

  const {
    birthDateTextDraft,
    setBirthDateTextDraft,
    heightDraft,
    setHeightDraft,
    weightDraft,
    setWeightDraft,
    waterGoalDraft,
    setWaterGoalDraft,
    calorieGoalDraft,
    setCalorieGoalDraft,
    customIntervalDraft,
    setCustomIntervalDraft,
    customRestSecDraft,
    setCustomRestSecDraft,
    editingPhaseTargets,
    setEditingPhaseTargets,
    showActivityCalibrator,
    setShowActivityCalibrator,
    showMetabolismHelp,
    setShowMetabolismHelp,
    showMacrosHelp,
    setShowMacrosHelp,
    cuttingTargetDraft,
    setCuttingTargetDraft,
    maintenanceTargetDraft,
    setMaintenanceTargetDraft,
    bulkingTargetDraft,
    setBulkingTargetDraft,
    onboardingStep,
    setOnboardingStep,
    onboardingGender,
    setOnboardingGender,
    onboardingBirthDate,
    setOnboardingBirthDate,
    onboardingBirthDateText,
    setOnboardingBirthDateText,
    onboardingHeight,
    setOnboardingHeight,
    onboardingAge,
    setOnboardingAge,
    onboardingWeight,
    setOnboardingWeight,
    onboardingMetabolism,
    setOnboardingMetabolism,
    onboardingWorkoutFreq,
    setOnboardingWorkoutFreq,
    onboardingCardioFreq,
    setOnboardingCardioFreq,
    saveBirthDate,
    saveProfileGender,
    saveHeightDraft,
    saveWeightDraft,
    handleToggleWeightReminder7d,
    updateActivityAndMetabolism,
    resetPhaseOverridesToFormula,
    openPhaseEditor,
    saveCustomPhaseTargetsDrafts,
    saveWaterGoalDraft,
    saveCalorieGoalDraft,
    selectCaloriePhase,
    saveCustomIntervalDraft,
    saveCustomRestDraft,
    handleSkipOnboarding,
    handleCompleteOnboarding
  } = useProfile({ addRestPreset, setState, state, triggerToast });

  const { swRunning, setSwRunning, swElapsedMs, setSwElapsedMs, swStartedAt, setSwStartedAt, swLaps, setSwLaps, cdDurationSec, setCdDurationSec, cdRemainingMs, setCdRemainingMs, cdRunning, setCdRunning, cdEndsAt, setCdEndsAt, cdCustomMin, setCdCustomMin, cdCustomSec, setCdCustomSec, cdSoundEnabled, setCdSoundEnabled, syncStopwatchSystemNotification, syncCountdownSystemNotifications } = useClockTimers({ playWorkoutSoundFx, triggerToast });

  const { showAvatarViewer, setShowAvatarViewer, handleSaveAvatarPhoto, handleAvatarUpload } = useProfilePhoto({ setState, state, triggerToast });

  const stepsPercent = Math.min(100, Math.round((state.steps / state.stepsGoal) * 100));
  const totalSets = activeRoutine
    ? activeRoutine.exercises.reduce((acc, ex) => acc + ex.sets.length, 0)
    : 0;
  const doneSets = activeRoutine
    ? activeRoutine.exercises.reduce((acc, ex) => acc + ex.sets.filter((s) => s.done).length, 0)
    : 0;

  const ringCircumference = 2 * Math.PI * ringRadius;
  const goalSafe = Math.max(1, Number(state.waterGoal) || 2500);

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

  const activeCardioFreqObj =
    CARDIO_FREQUENCY_OPTIONS.find((c) => c.id === state.cardioFreq) ||
    CARDIO_FREQUENCY_OPTIONS[0];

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

      <HydrationPopup ctx={{ consumeDrink, hydrationPopup, ringingAlarm, setHydrationPopup, snoozeHydrationReminder, state, totalWaterMl }} />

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

      <EditRoutineTemplateModal ctx={{ addCustomExerciseToEditTemplate, addEditTemplateSet, addSavedExerciseToEditTemplate, closeEditRoutineTemplate, editTemplateExercises, editTemplateFocus, editTemplateName, editTplCustomMuscleIds, editTplNewExMuscle, editTplNewExMuscleCustomMode, editTplNewExName, editTplNewExReps, editTplNewExWeight, editingRoutineTemplateId, getAvailableMuscleGroups, moveEditTemplateExercise, nightMode, removeEditTemplateExercise, removeEditTemplateSet, saveEditedRoutineTemplate, setEditTemplateFocus, setEditTemplateName, setEditTplCustomMuscleIds, setEditTplNewExMuscle, setEditTplNewExMuscleCustomMode, setEditTplNewExName, setEditTplNewExReps, setEditTplNewExWeight, state, updateEditTemplateExerciseField, updateEditTemplateSetField }} />

      <ExerciseManagerModal ctx={{ beginEditSavedExercise, cancelEditSavedExercise, createExMuscle, createExMuscleCustomMode, createExName, createExReps, createExRir, createExWarmup, createExWeight, createExWorking, createSavedExercise, deleteSavedExercise, editSavedMuscle, editSavedName, editSavedReps, editSavedRir, editSavedWarmup, editSavedWeight, editSavedWorking, editingSavedExId, getAvailableMuscleGroups, nightMode, saveEditedSavedExercise, setCreateExMuscle, setCreateExMuscleCustomMode, setCreateExName, setCreateExReps, setCreateExRir, setCreateExWarmup, setCreateExWeight, setCreateExWorking, setEditSavedMuscle, setEditSavedName, setEditSavedReps, setEditSavedRir, setEditSavedWarmup, setEditSavedWeight, setEditSavedWorking, setShowExerciseManagerModal, showExerciseManagerModal, state }} />

      <FoodSearchModal ctx={{ foodSearchOpen, foodSearchQuery, handleDeleteCustomFood100g, handleSelectFoodFromSearch, newFoodName, nightMode, setFoodCreatorOpen, setFoodSearchOpen, setFoodSearchQuery, setNewFoodName, state }} />

      <GamesModal ctx={{ activeGame, gamesOpen, nightMode, setActiveGame, setGamesOpen }} />

      <CalendarModal ctx={{ calendarEventFormOpen, calendarEventNote, calendarEventTime, calendarEventTitle, calendarFilter, calendarMonthYearPickerOpen, calendarOpen, calendarPickerDraft, calendarSelectedDate, calendarViewMonth, calendarYearGridRef, handleToggleTodo, nightMode, setActiveTab, setAlarmSubTab, setCalendarEventFormOpen, setCalendarEventNote, setCalendarEventTime, setCalendarEventTitle, setCalendarFilter, setCalendarMonthYearPickerOpen, setCalendarOpen, setCalendarPickerDraft, setCalendarSelectedDate, setCalendarViewMonth, setNewAlarmDates, setNewAlarmMode, setShowAddAlarm, setState, setTodaySubTab, setTodoCustomDate, setTodoDueMode, state, toggleAlarm, triggerToast }} />

      <StepsModal ctx={{ awardDailyXp, nightMode, setState, setStepsGoalDraft, setStepsHistoryMonth, setStepsManualAddDraft, setStepsManualKmDraft, setStepsManualMode, setStepsModuleOpen, setStepsPerKmAvgDraft, setStepsSelectedDayKey, setStepsSubTab, state, stepsGoalDraft, stepsHistoryMonth, stepsManualAddDraft, stepsManualKmDraft, stepsManualMode, stepsModuleOpen, stepsPerKmAvgDraft, stepsSelectedDayKey, stepsSubTab, triggerToast }} />

      <SelfCareModal ctx={{ editingSelfCareId, editingSelfCareProductId, handleDeleteSelfCareItem, handleDeleteSelfCareProduct, handleEditSelfCareItem, handleEditSelfCareProduct, handleSaveSelfCareItem, handleSaveSelfCareProduct, handleToggleSelfCareDoneToday, handleToggleSelfCareStepToday, nightMode, resetSelfCareDraftForm, resetSelfCareProductForm, scProdAddToFinanceDraft, scProdBrandDraft, scProdCatDraft, scProdExpiryDraft, scProdFinanceRecurringDraft, scProdIconTypeDraft, scProdMinQtyDraft, scProdNameDraft, scProdNoteDraft, scProdOpenedDraft, scProdPaoDraft, scProdPriceDraft, scProdQtyDraft, scProdUnitDraft, selfCareCategoryDraft, selfCareCategoryFilter, selfCareConsistencyMonth, selfCareConsistencySelectedDay, selfCareCustomStepDraft, selfCareCycleOffDraft, selfCareCycleOnDraft, selfCareCycleStartDraft, selfCareFreqTypeDraft, selfCareMenuOpenId, selfCareModuleOpen, selfCareNoteDraft, selfCareNoteFilter, selfCarePausedDraft, selfCarePeriodDraft, selfCareReminderDraft, selfCareStepsListDraft, selfCareSubTab, selfCareTimeDraft, selfCareTitleDraft, selfCareWeekDaysDraft, setEditingSelfCareProductId, setScProdAddToFinanceDraft, setScProdBrandDraft, setScProdCatDraft, setScProdExpiryDraft, setScProdFinanceRecurringDraft, setScProdIconTypeDraft, setScProdMinQtyDraft, setScProdNameDraft, setScProdNoteDraft, setScProdOpenedDraft, setScProdPaoDraft, setScProdPriceDraft, setScProdQtyDraft, setScProdUnitDraft, setSelfCareCategoryDraft, setSelfCareCategoryFilter, setSelfCareConsistencyMonth, setSelfCareConsistencySelectedDay, setSelfCareCustomStepDraft, setSelfCareCycleOffDraft, setSelfCareCycleOnDraft, setSelfCareCycleStartDraft, setSelfCareFreqTypeDraft, setSelfCareMenuOpenId, setSelfCareModuleOpen, setSelfCareNoteDraft, setSelfCareNoteFilter, setSelfCarePausedDraft, setSelfCarePeriodDraft, setSelfCareReminderDraft, setSelfCareStepsListDraft, setSelfCareSubTab, setSelfCareTimeDraft, setSelfCareTitleDraft, setSelfCareWeekDaysDraft, setShowSelfCareManager, setShowSelfCareProductForm, setShowUpcomingSelfCare, showSelfCareManager, showSelfCareProductForm, showUpcomingSelfCare, state, triggerToast }} />

      <NoteDetailModal ctx={{ activeNoteId, editNoteArea, editNoteContent, editNoteTitle, editingNoteId, handleConvertNoteToTodo, handleDeleteNote, handleSaveEditedNote, handleTogglePinNote, nightMode, setActiveNoteId, setEditNoteArea, setEditNoteContent, setEditNoteTitle, setEditingNoteId, startEditingNote, state }} />

      <FoodCreatorModal ctx={{ foodCreatorOpen, handleCreateCustomFood100g, newFoodGrams, newFoodKcal100, newFoodName, nightMode, setFoodCreatorOpen, setNewFoodGrams, setNewFoodKcal100, setNewFoodName }} />

      <DiaryPhotoViewer ctx={{ diaryPhotoViewerSrc, nightMode, setDiaryPhotoViewerSrc }} />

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

      <WorkoutSharePreviewModal ctx={{ handleShareAnimatedWorkoutVideo, handleShareWorkoutLog, setWorkoutSharePreviewLog, sharingAnimatedVideo, sharingWorkoutId, workoutShareAnimTick, workoutSharePreviewLog }} />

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
        {activeTab === 'today' && <TodayTab ctx={{
            handleOpenGlobalSearchResult, setWorkoutSubTab, CUSTOM_CATEGORY_PALETTE, FINANCE_PRIORITIES, MAX_FINANCE_BALANCE, MAX_SUBSCRIPTION_AMOUNT, TODO_AREAS, TODO_PRIORITIES, TODO_REPEAT_OPTIONS, activeAmbientObj, activeAudioRecId, activePhaseObj, activeRoutine, alarmConflictWarning, ambientNotifWasShownRef, audioCurrentSec, audioDurationSec, audioPlayerRef, calorieGoalSafe, cancelEditingFinanceEntry, commitTodoCreation, computeSleepMinutes, computeSleepScore, diaryAudioDrafts, diaryAudioPickerOpen, diaryDateDraft, diaryMilestoneDraft, diaryMoodDraft, diaryPhotoDraft, diaryRecordingSec, diaryRetroPeriod, diarySubTab, diaryTextDraft, diaryTitleDraft, dismissedBirthdayDateKey, doneSets, editFinanceAlarmAdvance, editFinanceAlarmEnabled, editFinanceAlarmTime, editFinanceAmount, editFinanceDueDate, editFinanceExpenseType, editFinancePriority, editFinanceRecurring, editFinanceTitle, editSubAmountDraft, editSubDayDraft, editSubNameDraft, editTodoAlarmEnabled, editTodoArea, editTodoCustomDate, editTodoDueMode, editTodoDueTime, editTodoPriority, editTodoRepeat, editTodoSubtaskDraft, editTodoSubtasks, editTodoTitle, editingDiaryId, editingFinanceBalance, editingFinanceId, editingRecId, editingRecTitleText, editingSubId, editingTodoId, expandedTodoId, fastingCardRef, fastingNowMs, financeAlarmAdvance, financeAlarmEnabled, financeAlarmTime, financeAmount, financeDueDate, financeExpenseType, financeIncomeDate, financeIncomeTime, financeKind, financeMonthFilter, financePriority, financePriorityFilter, financePrivacy, financeQuickListKind, financeRecurring, financeStatusFilter, financeTitle, financeTypeFilter, formatBRL, formatDurationMMSS, formatFinanceMonthLabel, formatFinishClock, formatNoteDate, formatSleepMinutes, getEntryAudioList, getFinanceCategoriesList, getTomorrowKey, handleAddDraftSubtask, handleAddFinanceEntry, handleAddNote, handleAddSubscription, handleAddSubtaskToTodo, handleAddTodo, handleClearCompletedTodos, handleConvertRecordingToNote, handleConvertRecordingToTodo, handleCreateCustomFinanceCategory, handleDeleteCustomFinanceCategory, handleDeleteDiaryEntry, handleDeleteFinanceEntry, handleDeleteNote, handleDeleteRecording, handleDeleteSleepLog, handleDeleteSubscription, handleDeleteTodo, handleDiaryPhotoSelect, handleEditDiaryEntry, handleEditSleepLog, handleFillWakeTimeFromAlarm, handleOpenSleepDayInCalendar, handlePlayDiaryAudio, handleSaveDiaryEntry, handleSaveEditSubscription, handleSaveEditedTodo, handleSaveRecordingTitle, handleSaveSleepLog, handleSeekRecording, handleSelectSubPreset, handleSendRecordingToDiary, handleSetAmbientStopTime, handleShareRecording, handleSkipRecording, handleStartEditSubscription, handleSyncSleepWithAlarms, handleToggleAmbientWithTimer, handleToggleFinancePaid, handleToggleIncludeSubsInMonth,
      handleMarkSubscriptionPaid,
      restModeSummary: buildRestModeSummary(state, Date.now()),
      handleUpdateRestModeConfig,
      handleToggleRestModeActive,
      handleRequestAndroidSilentPolicy, handleTogglePinNote, handleTogglePlayRecording, handleToggleSubscriptionActive, handleToggleSubtask, handleToggleTodo, handleToggleTodoAlarm, handleToggleTodoMyDay, handleUpdateFinanceTotal, inlineSubtaskInput, isPausedVoice, isRecordingDiaryVoice, isRecordingVoice, isTodoOverdue, lastDrinkColor, lastMealColor, newCategoryColor, newCategoryName, newCategoryOpen, nightMode, noteArea, noteAreaFilter, noteContent, noteSearchQuery, noteTitle, playbackRate, playingRecId, recArea, recAreaFilter, recSearchQuery, recTitle, recordingSeconds, redConflictCard, renderRedConflictCard, sanitizeDayOfMonth, sanitizeMoneyInput, saveEditedFinanceEntry, selfCareCategoryFilter, setActiveNoteId, setActiveTab, setAlarmConflictWarning, setDiaryAudioDrafts, setDiaryAudioPickerOpen, setDiaryDateDraft, setDiaryMilestoneDraft, setDiaryMoodDraft, setDiaryPhotoDraft, setDiaryPhotoViewerSrc, setDiaryRetroPeriod, setDiarySubTab, setDiaryTextDraft, setDiaryTitleDraft, setDismissedBirthdayDateKey, setEditFinanceAlarmAdvance, setEditFinanceAlarmEnabled, setEditFinanceAlarmTime, setEditFinanceAmount, setEditFinanceDueDate, setEditFinanceExpenseType, setEditFinancePriority, setEditFinanceRecurring, setEditFinanceTitle, setEditSubAmountDraft, setEditSubDayDraft, setEditSubNameDraft, setEditTodoAlarmEnabled, setEditTodoArea, setEditTodoCustomDate, setEditTodoDueMode, setEditTodoDueTime, setEditTodoPriority, setEditTodoRepeat, setEditTodoSubtaskDraft, setEditTodoSubtasks, setEditTodoTitle, setEditingDiaryId, setEditingFinanceBalance, setEditingNoteId, setEditingRecId, setEditingRecTitleText, setEditingSubId, setEditingTodoId, setExpandedTodoId, setFinanceAlarmAdvance, setFinanceAlarmEnabled, setFinanceAlarmTime, setFinanceAmount, setFinanceDueDate, setFinanceExpenseType, setFinanceIncomeDate, setFinanceIncomeTime, setFinanceKind, setFinancePriority, setFinancePriorityFilter, setFinancePrivacy, setFinanceQuickListKind, setFinanceRecurring, setFinanceStatusFilter, setFinanceTitle, setFinanceTypeFilter, setInlineSubtaskInput, setNewCategoryColor, setNewCategoryName, setNewCategoryOpen, setNoteArea, setNoteAreaFilter, setNoteContent, setNoteSearchQuery, setNoteTitle, setNutritionSubTab, setPlaybackRate, setRecArea, setRecAreaFilter, setRecSearchQuery, setRecTitle, setRedConflictCard, setSelfCareModuleOpen, setSelfCareSubTab, setShowAmbientPanel, setShowDiaryPanel, setShowFastingPanel, setShowNewEntryCard, setShowNewNoteCard, setShowNewSubscriptionForm, setShowNewTaskCard, setShowSleepLegend, setShowSleepPanel, setShowSubscriptionsCard, setSleepAlarmPickerOpen, setSleepBedTimeDraft, setSleepCalendarMonth, setSleepDateDraft, setSleepHygieneDraft, setSleepQualityDraft, setSleepSelectedDateKey, setSleepSubTab, setSleepWakeTimeDraft, setState, setStepsGoalDraft, setStepsModuleOpen, setStepsSubTab, setSubAmountDraft, setSubCategoryTab, setSubColorDraft, setSubDayDraft, setSubNameDraft, setSubPresetId, setTasksSectionMode, setTodaySubTab, setTodoAlarmEnabled, setTodoAreaFilter, setTodoCategory, setTodoCustomDate, setTodoDraftSubtasks, setTodoDueMode, setTodoDueTime, setTodoPriority, setTodoPriorityFilter, setTodoRepeat, setTodoSearchQuery, setTodoSubtaskDraft, setTodoTitle, setTodoViewFilter, shiftFinanceMonth, showAmbientPanel, showDiaryPanel, showNewEntryCard, showNewNoteCard, showNewSubscriptionForm, showNewTaskCard, showSelfCareManager, showSelfCarePanel, showSleepLegend, showSleepPanel, showSubscriptionsCard, sleepAlarmPickerOpen, sleepBedTimeDraft, sleepCalendarMonth, sleepDateDraft, sleepHygieneDraft, sleepQualityDraft, sleepSelectedDateKey, sleepSubTab, sleepWakeTimeDraft, startDiaryVoiceRecording, startEditingFinanceEntry, startEditingNote, startEditingTodo, startVoiceRecording, state, stepsPercent, stopDiaryVoiceRecording, stopVoiceRecording, subAmountDraft, subCategoryTab, subColorDraft, subDayDraft, subNameDraft, subPresetId, subtractMinutesHHMM, tasksSectionMode, todaySubTab, todoAlarmEnabled, todoAreaFilter, todoCategory, todoCustomDate, todoDraftSubtasks, todoDueMode, todoDueTime, todoPriority, todoPriorityFilter, todoRepeat, todoSearchQuery, todoSubtaskDraft, todoTitle, todoViewFilter, togglePauseVoiceRecording, totalCaloriesToday, totalSets, totalWaterMl, triggerToast, waterPercent }} />}

        {activeTab === 'nutrition' && <NutritionTab ctx={{ addCustomReminderTime, adjustMealPresetDirect, adjustPresetAmountDirect, baseCalorieGoalSafe, bmi, bmiGuidance, calcKcalFromGrams, calorieGoalSafe, caloriePercent, calorieRingSegments, consumeCalories, consumeDrink, createCustomDrinkPreset, createCustomMealPreset, customDrinkColor, customDrinkIcon, customDrinkMlDraft, customDrinkName, customIntervalDraft, customMealColor, customMealGramsDraft, customMealIcon, customMealInputMode, customMealKcal100Draft, customMealKcalDraft, customMealName, deleteMealPreset, deletePreset, editMealColor, editMealIcon, editMealKcalDraft, editMealName, editPresetColor, editPresetIcon, editPresetMlDraft, editPresetName, editingMealPresetId, editingPresetId, fastingCardRef, fastingCustomHoursDraft, fastingNowMs, formatFinishClock, handleQuickFoodSubmit, lastDrinkColor, lastMealColor, newReminderTime, nutritionSubTab, onlyFavoriteMeals, onlyFavorites, quickFoodGramsDraft, quickFoodKcal100Draft, quickFoodKcalDraft, quickFoodMode, quickFoodName, reminderSummaryText, removeCalorieLog, removeCustomReminderTime, removeWaterLog, renderPhaseTargetsAndActivityBlock, ringCircumference, ringRadius, ringSegments, sanitizeIntMax, saveCustomIntervalDraft, saveEditedMealPreset, saveEditedPreset, setCustomDrinkColor, setCustomDrinkIcon, setCustomDrinkMlDraft, setCustomDrinkName, setCustomIntervalDraft, setCustomMealColor, setCustomMealGramsDraft, setCustomMealIcon, setCustomMealInputMode, setCustomMealKcal100Draft, setCustomMealKcalDraft, setCustomMealName, setEditMealColor, setEditMealIcon, setEditMealKcalDraft, setEditMealName, setEditPresetColor, setEditPresetIcon, setEditPresetMlDraft, setEditPresetName, setEditingMealPresetId, setEditingPresetId, setFastingCustomHoursDraft, setFastingNowMs, setFoodSearchOpen, setNewReminderTime, setNutritionSubTab, setOnlyFavoriteMeals, setOnlyFavorites, setQuickFoodGramsDraft, setQuickFoodKcal100Draft, setQuickFoodKcalDraft, setQuickFoodMode, setQuickFoodName, setShowCustomDrinkForm, setShowCustomMealForm, setShowFastingPanel, setShowReminderConfig, setState, showCustomDrinkForm, showCustomMealForm, showFastingPanel, showReminderConfig, startEditingMealPreset, startEditingPreset, state, todayCalorieLogs, todayCardioBurnKcal, todayLogs, todayStepsBonusKcal, toggleFavoriteMealPreset, toggleFavoritePreset, totalCaloriesToday, totalWaterMl, triggerHaptic, triggerToast, visibleMealPresets, visiblePresets, waterPercent }} />}

        {activeTab === 'workout' && <WorkoutTab ctx={{ CARDIO_MODALITIES, activeRoutine, activeSession, addCustomExerciseToActiveRoutine, addSavedExerciseToActiveRoutine, addXp, cardioCustomKcalDraft, cardioDistanceKmDraft, cardioDurationMinDraft, cardioIntensityDraft, cardioLiveNowTs, cardioTemplateLabelDraft, cardioTypeDraft, compareBaseLogId, compareTargetLogId, createCompleteWorkoutRoutine, createExMuscle, createExMuscleCustomMode, createExName, createExReps, createExWeight, createSavedExercise, customExMuscle, customExMuscleCustomMode, customExName, customExReps, customExWeight, customRestSecDraft, deleteRoutine, deleteSavedExercise, editingCardioTemplateId, estimateCardioCalories, formatDurationCompact, formatDurationSummary, getAvailableMuscleGroups, historyFilterType, historySelectedDateKey, newRoutineCategory, newRoutineFocus, newRoutineName, newRoutineVisibleBankIds, openEditRoutineTemplate, openWorkoutShareModal, removeRestPreset, restActive, restDuration, restSeconds, safeCardioLogs, saveCustomRestDraft, selectedUserExerciseIds, setCardioCustomKcalDraft, setCardioDistanceKmDraft, setCardioDurationMinDraft, setCardioIntensityDraft, setCardioLiveNowTs, setCardioTemplateLabelDraft, setCardioTypeDraft, setCompareBaseLogId, setCompareTargetLogId, setCreateExMuscle, setCreateExMuscleCustomMode, setCreateExName, setCreateExReps, setCreateExWeight, setCustomExMuscle, setCustomExMuscleCustomMode, setCustomExName, setCustomExReps, setCustomExWeight, setCustomRestSecDraft, setEditingCardioTemplateId, setHistoryFilterType, setHistorySelectedDateKey, setNewRoutineCategory, setNewRoutineFocus, setNewRoutineName, setNewRoutineVisibleBankIds, setRestActive, setRestDuration, setRestSeconds, setSelectedUserExerciseIds, setShowCardioFormCard, setShowCardioHistoryCard, setShowExerciseManagerModal, setShowExercisePicker, setShowNewRoutineModal, setShowRestEditor, setShowWorkoutCompare, setState, setWorkoutSubTab, showCardioFormCard, showCardioHistoryCard, showExercisePicker, showNewRoutineModal, showRestEditor, showWorkoutCompare, startActiveWorkoutSession, state, todayCardioBurnKcal, todayCardioDistanceKm, todayCardioLogs, todayCardioMinutes, triggerHaptic, triggerToast, workoutSubTab }} />}

        {activeTab === 'alarms' && <AlarmsTab ctx={{ alarmSubTab, cdCustomMin, cdCustomSec, cdDurationSec, cdEndsAt, cdRemainingMs, cdRunning, cdSoundEnabled, createNewAlarm, deleteAlarm, editAlarmDates, editAlarmLabel, editAlarmMode, editAlarmTime, editingAlarmId, formatBRL, getFinanceCategoriesList, getOrUnlockFxAudioCtx, newAlarmDates, newAlarmLabel, newAlarmMode, newAlarmRotative, newAlarmTime, newAlarmWeekA, newAlarmWeekB, redConflictCard, renderRedConflictCard, saveEditedAlarm, setActiveTab, setAlarmSubTab, setCdCustomMin, setCdCustomSec, setCdDurationSec, setCdEndsAt, setCdRemainingMs, setCdRunning, setCdSoundEnabled, setEditAlarmDates, setEditAlarmLabel, setEditAlarmMode, setEditAlarmTime, setEditingAlarmId, setFinanceMonthFilter, setNewAlarmDates, setNewAlarmLabel, setNewAlarmMode, setNewAlarmRotative, setNewAlarmTime, setNewAlarmWeekA, setNewAlarmWeekB, setRedConflictCard, setShowAddAlarm, setShowRotativeAlarmHelp, setState, setSwElapsedMs, setSwLaps, setSwRunning, setSwStartedAt, setTasksSectionMode, setTodaySubTab, showAddAlarm, showRotativeAlarmHelp, startEditingAlarm, startEditingFinanceEntry, startEditingTodo, state, swElapsedMs, swLaps, swRunning, swStartedAt, syncCountdownSystemNotifications, syncStopwatchSystemNotification, toggleAlarm, toggleAlarmDay, toggleAlarmRotativeDirect, toggleDateInList, triggerHaptic }} />}

        {activeTab === 'profile' && <ProfileTab ctx={{ applyThemeChoice, autoResolvedMode, autoSchedule, birthDateTextDraft, bmi, bmiGuidance, calorieGoalDraft, calorieGoalSafe, fileInputRef, formatBytesReadable, getBmiLabel, handleAvatarUpload, handleChangeLockTimeout, handleOpenPermissionTarget, handleSaveAvatarPhoto, handleSaveSchedule, handleToggleSecurityLock,
    handleToggleWeightReminder7d, heightDraft, level, nightMode, permStatus, recalcAutomaticPhaseTargets, recommendedWater, refreshPermissionsStatus, refreshStorageUsage, refreshingPerms, renderPhaseTargetsAndActivityBlock, saveBirthDate, saveCalorieGoalDraft, saveHeightDraft, saveProfileGender, saveWaterGoalDraft, saveWeightDraft, scheduleDraft, setActiveGame, setAutoSchedule, setBirthDateTextDraft, setCalorieGoalDraft, setGamesOpen, setHeightDraft, setScheduleDraft, setShowAppSettingsPanel, setShowAvatarViewer, setShowBiometricsSection, setShowMacrosHelp, setShowPermissionsDrawer, setShowScheduleEditor, setState, setWaterGoalDraft, setWeightDraft, showAppSettingsPanel, showAvatarViewer, showBiometricsSection, showMacrosHelp, showPermissionsDrawer, showScheduleEditor, state, storageInfo, storageJustUpdated, themeMode, triggerToast, waterGoalDraft, weightDraft }} />}
      </main>

      <ActiveSessionMiniBar ctx={{ activeSession, setActiveSession }} />

      <ActiveSessionScreen ctx={{ activeSession, addSetToSessionExercise, cancelActiveWorkoutSession, commitSessionRirDraft, completeActiveWorkoutSession, cycleSessionSetType, handleRirDraftChange, inlineRestDraft, inlineRestEditingSetId, nightMode, removeSetFromSessionExercise, restActive, restDuration, restSeconds, rirDrafts, sessionSetSwipeRef, setActiveSession, setInlineRestDraft, setInlineRestEditingSetId, setRestActive, setRestDuration, setRestSeconds, setShowSessionSetLegend, setState, setSwipedSessionSetId, showSessionSetLegend, skipRestCountdown, startRestCountdown, swipedSessionSetId, toggleSessionSetDone, updateSessionSetField }} />

      <WorkoutCelebrationModal ctx={{ handleSendWorkoutToDiary, nightMode, setWorkoutCelebration, workoutCelebration }} />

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
