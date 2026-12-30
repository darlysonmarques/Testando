import SharedTextSheet from './components/SharedTextSheet.jsx';
import QuickAddButton from './components/overlays/QuickAddButton.jsx';
import { getStateRaw } from './stateStore.js';
import React, { useState, useRef, useEffect } from 'react';

import { LocalNotifications } from '@capacitor/local-notifications';

import { subscribeBackground } from './utils/backgroundCollapse.js';
import { pullIncomingBackup } from './incomingBackup.js';
import { randSuffix } from './ids.js';
import {
  addWeightEntry, archiveDayTotals, normalizeWeightLog, pruneDayTotals, summarizeCalorieLogs,
  summarizeWaterLogs, upsertDayTotals
} from './utils/history.js';
import { quarantineCorruptState } from './storage.js';
import { Sparkles } from 'lucide-react';
import {
  AMBIENT_SOUNDS, CALORIE_PHASES, CARDIO_FREQUENCY_OPTIONS, DEFAULT_DRINK_PRESETS,
  DEFAULT_REST_PRESETS, MAX_REMINDER_MIN, MAX_REST_SEC, MIN_REMINDER_MIN,
  MIN_REST_SEC, STORAGE_KEY
} from './data/constants.js';
import {
  calculateAgeFromBirthDate, clampAge, clampCalorieGoal, clampHeightCm, clampRange,
  clampWaterGoal, clampWeightKg, formatIntervalLabel, getTodayKey, normalizeProfileGender
} from './utils/dates.js';
import { DEFAULT_ALARMS, DEFAULT_STATE } from './data/defaultState.js';
import { computeCalculatedPhaseTargets, getBmiCalorieGuidance, recommendedWaterForWeight, sanitizeMacroOverrides } from './utils/nutrition.js';
import { Capacitor } from '@capacitor/core';
import { logSoft } from './log.js';
import { normalizeMeasures } from './utils/bodyMeasures.js';
import { cycleWidgetWeek, isCycle, rollCycle } from './utils/cycle.js';
import { rollRotationWeek } from './utils/rotation.js';
import { NativeAlarm } from './native.js';

import ProfileTab from './tabs/ProfileTab.jsx';
import { useFinance } from './hooks/useFinance.js';
import { useBillReminders, BILL_REMINDER_CHANNEL_ID } from './hooks/useBillReminders.js';
import { useBudgetAlerts } from './hooks/useBudgetAlerts.js';
import { useFreeMealReminders } from './hooks/useFreeMealReminders.js';
import { FREE_MEAL_CHANNEL_ID, sanitizeFreeMeal } from './utils/freeMeal.js';
import { useTodos } from './hooks/useTodos.js';
import { useSelfCare } from './hooks/useSelfCare.js';
import { normalizeSelfCareGroomItems, normalizeSelfCareGroomLogs } from './utils/selfcare.js';
import { useAlarms } from './hooks/useAlarms.js';
import { useNotes } from './hooks/useNotes.js';
import { useDiary } from './hooks/useDiary.js';
import { useNutrition } from './hooks/useNutrition.js';
import { DEFAULT_MEAL_PRESETS } from './data/defaultMealPresets.js';
import { useProfile } from './hooks/useProfile.js';
import { useSystemSettings } from './hooks/useSystemSettings.js';
import { useWorkoutSession } from './hooks/useWorkoutSession.js';
import { useHydrationReminders } from './hooks/useHydrationReminders.js';
import { useAlarmBeep } from './hooks/useAlarmBeep.js';
import { useFxAudio } from './hooks/useFxAudio.js';
import { useAmbientSound } from './hooks/useAmbientSound.js';
import { useClockTimers } from './hooks/useClockTimers.js';
import { useXpLevel } from './hooks/useXpLevel.js';
import { celebrar } from './theme/conquista.js';
import { useSleepLogs } from './hooks/useSleepLogs.js';
import { useStudies } from './hooks/useStudies.js';
import { usePersistence } from './hooks/usePersistence.js';
import { useStepsSensor } from './hooks/useStepsSensor.js';
import { useHealthAutoImport } from './hooks/useHealthAutoImport.js';
import { useAlarmRinging } from './hooks/useAlarmRinging.js';
import { useProfilePhoto } from './hooks/useProfilePhoto.js';
import { useNotificationsCenter } from './hooks/useNotificationsCenter.js';
import { useGlobalSearch } from './hooks/useGlobalSearch.js';
import { useWorkoutShare } from './hooks/useWorkoutShare.js';
import { useWorkoutTemplates } from './hooks/useWorkoutTemplates.js';
import {
  formatBytesReadable, formatDurationCompact, formatDurationMMSS, formatDurationSummary,
  formatFinanceMonthLabel, formatFinishClock, formatNoteDate, formatSleepMinutes
} from './utils/formatters.js';
import {
  MAX_FINANCE_BALANCE, MAX_SUBSCRIPTION_AMOUNT, sanitizeDayOfMonth, sanitizeIntMax,
  sanitizeMoneyInput
} from './utils/sanitizers.js';
import {
  computeSleepMinutes, computeSleepScore, getTomorrowKey, subtractMinutesHHMM, toggleDateInList
} from './utils/timeMath.js';
import {
  CUSTOM_CATEGORY_PALETTE, FINANCE_PRIORITIES, getFinanceAlarmTriggerDateKey,
  getFinanceCategoriesList
} from './utils/financeHelpers.js';
import { TODO_AREAS, TODO_PRIORITIES, TODO_REPEAT_OPTIONS, isTodoOverdue, isTodoForToday } from './utils/todoHelpers.js';
import { buildWidgetAlarms } from './utils/widgetAlarms.js';
import { buildWidgetWeek } from './utils/trainingDays.js';
import { useWorkoutReminders } from './hooks/useWorkoutReminders.js';
import { startFromAlarm, workoutKeyFromTarget } from './utils/workoutAlarmStart.js';

import { CARDIO_MODALITIES, estimateCardioCalories } from './utils/cardioHelpers.js';
import { computeActiveBurnBonus } from './utils/activeBurn.js';
import {
  calcKcalFromGrams, getBmiLabel, recalcAutomaticPhaseTargets, ringRadius
} from './utils/nutritionCalc.js';
import { getEntryAudioList, isNativeAndroid, triggerHaptic } from './utils/device.js';
import { buildPending } from './utils/pending.js';
import { applyNotificationActions, consumeNotificationActions } from './utils/notifActions.js';
import { renderRedConflictCard } from './components/RedConflictCard.jsx';
import PhaseTargetsAndActivityBlock from './components/PhaseTargetsAndActivityBlock.jsx';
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
import OnboardingScreen from './components/overlays/OnboardingScreen.jsx';
import AlarmRingingOverlay from './components/overlays/AlarmRingingOverlay.jsx';
import NotificationsCenterModal from './components/overlays/NotificationsCenterModal.jsx';
import GlobalSearchModal from './components/overlays/GlobalSearchModal.jsx';
import AppLockScreen from './components/overlays/AppLockScreen.jsx';
import { closeTopBottomSheet, closeScreenBack } from './components/BottomSheet.jsx';
import PermissionsScreen from './components/overlays/PermissionsScreen.jsx';
import ActivityCalibratorScreen from './components/overlays/ActivityCalibratorScreen.jsx';
import AppHeader from './components/overlays/AppHeader.jsx';
import BottomNav from './components/overlays/BottomNav.jsx';
import { cleanupInflatedSteps } from './utils/steps.js';

export default function App() {
  const [state, setState] = useState(() => {
    try {
      const saved = getStateRaw();
      if (saved) {
        const parsed = cleanupInflatedSteps(JSON.parse(saved));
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
          bodyMeasures: normalizeMeasures(parsed.bodyMeasures),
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
          selfCareGroomItems: normalizeSelfCareGroomItems(parsed.selfCareGroomItems),
          selfCareGroomLogs: normalizeSelfCareGroomLogs(parsed.selfCareGroomLogs),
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
          macroTargetOverrides: sanitizeMacroOverrides(parsed.macroTargetOverrides),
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
          freeMeal: sanitizeFreeMeal(parsed.freeMeal, DEFAULT_STATE.freeMeal),
          // Refeições rápidas: mantém as do usuário e, uma única vez, acrescenta as novas (com alimentos do banco).
          mealPresets:
            Array.isArray(parsed.mealPresets) && parsed.mealPresets.length > 0
              ? parsed.mealPresetsSeedV2
                ? parsed.mealPresets
                : [...parsed.mealPresets, ...DEFAULT_MEAL_PRESETS]
              : DEFAULT_MEAL_PRESETS,
          mealPresetsSeedV2: true,
          mealUsage: Array.isArray(parsed.mealUsage) ? parsed.mealUsage : [],
          // Guarda as refeições do último dia salvo para "Repetir ontem" antes de zerar a lista no novo dia.
          lastDayMeals:
            isNewCalorieDay && Array.isArray(parsed.calorieLogs) && parsed.calorieLogs.length > 0
              ? {
                  dateKey: parsed.calorieDate,
                  logs: parsed.calorieLogs.map((l) => ({
                    name: l.name,
                    kcal: l.kcal,
                    protein: l.protein,
                    carbs: l.carbs,
                    fat: l.fat,
                    icon: l.icon,
                    color: l.color,
                    time: l.time,
                    ...(Array.isArray(l.items) && l.items.length ? { items: l.items } : {})
                  }))
                }
              : parsed.lastDayMeals && typeof parsed.lastDayMeals === 'object'
              ? parsed.lastDayMeals
              : null,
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
            weight: cleanWeight,
            // Dados salvos antes deste campo existir: quem já passou do início mantém o peso.
            weightUserSet: parsed.profile?.weightUserSet ?? Boolean(parsed.onboardingCompleted)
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
  const [showCardioFormCard, setShowCardioFormCard] = useState(false);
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
  const [toastAction, setToastAction] = useState(null);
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

  const [showBiometricsSection, setShowBiometricsSection] = useState(false);
  const [showNewEntryCard, setShowNewEntryCard] = useState(false);

  const [showNewTaskCard, setShowNewTaskCard] = useState(false);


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
    if (typeof target === 'string' && target.startsWith('item-todo-')) setTodoLayout('list');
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
              if (target.startsWith('item-')) {
                el.classList.add('apx-flash');
                setTimeout(() => el.classList.remove('apx-flash'), 1800);
              }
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
      if (!prev.profile.weightUserSet || !Number.isFinite(w) || w <= 0) return prev;
      const log = normalizeWeightLog(prev.weightLog);
      const last = log.length ? log[log.length - 1] : null;
      if (last && Math.abs(last.kg - w) < 0.05) return prev;
      return { ...prev, weightLog: addWeightEntry(log, getTodayKey(), w) };
    });
  }, [state.profile.weight, state.profile.weightUserSet]);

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

  const toastTimerRef = React.useRef(null);
  // opts.action = { label, onClick } mostra um botão no aviso (ex.: "Desfazer") e estende a duração.
  const triggerToast = (msg, opts = null) => {
    setToast(msg);
    const action = opts && opts.action && typeof opts.action.onClick === 'function' ? opts.action : null;
    setToastAction(action);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => {
      setToast(null);
      setToastAction(null);
    }, action ? 6500 : 2800);
  };

  const { sharingWorkoutId, workoutSharePreviewLog, setWorkoutSharePreviewLog, workoutShareAnimTick, sharingAnimatedVideo, openWorkoutShareModal, handleShareWorkoutLog, handleShareAnimatedWorkoutVideo } = useWorkoutShare({ triggerToast });
const { financePrivacy, setFinancePrivacy, editingFinanceBalance, setEditingFinanceBalance, financeMonthFilter, setFinanceMonthFilter, financeTypeFilter, setFinanceTypeFilter, financePriorityFilter, setFinancePriorityFilter, financeKind, setFinanceKind, financeAmount, setFinanceAmount, financeTitle, setFinanceTitle, financeExpenseType, setFinanceExpenseType, financePriority, setFinancePriority, financeRecurring, setFinanceRecurring, financeDueDate, setFinanceDueDate, financeAlarmEnabled, setFinanceAlarmEnabled, financeAlarmTime, setFinanceAlarmTime, financeAlarmAdvance, setFinanceAlarmAdvance, financeIncomeDate, setFinanceIncomeDate, financeIncomeTime, setFinanceIncomeTime, financeStatusFilter, setFinanceStatusFilter, editingFinanceId, setEditingFinanceId, editFinanceTitle, setEditFinanceTitle, editFinanceAmount, setEditFinanceAmount, editFinanceExpenseType, setEditFinanceExpenseType, editFinancePriority, setEditFinancePriority, editFinanceDueDate, setEditFinanceDueDate, editFinanceRecurring, setEditFinanceRecurring, editFinanceAlarmEnabled, setEditFinanceAlarmEnabled, editFinanceAlarmTime, setEditFinanceAlarmTime, editFinanceAlarmAdvance, setEditFinanceAlarmAdvance, showSubscriptionsCard, setShowSubscriptionsCard, showNewSubscriptionForm, setShowNewSubscriptionForm, subCategoryTab, setSubCategoryTab, subPresetId, setSubPresetId, subNameDraft, setSubNameDraft, subAmountDraft, setSubAmountDraft, subDayDraft, setSubDayDraft, subColorDraft, setSubColorDraft, handleSelectSubPreset, handleAddSubscription, handleToggleSubscriptionActive, handleDeleteSubscription, editingSubId, setEditingSubId, editSubNameDraft, setEditSubNameDraft, editSubAmountDraft, setEditSubAmountDraft, editSubDayDraft, setEditSubDayDraft, financeQuickListKind, setFinanceQuickListKind, handleStartEditSubscription, handleSaveEditSubscription, handleMarkSubscriptionPaid, shiftFinanceMonth, handleUpdateFinanceTotal, handleCreateCustomFinanceCategory, handleDeleteCustomFinanceCategory, handleUpdateCustomFinanceCategory, handleAddFinanceEntry, handleToggleFinancePaid, handleDeleteFinanceEntry, startEditingFinanceEntry, cancelEditingFinanceEntry, saveEditedFinanceEntry } = useFinance({ findAlarmSlotConflict, setShowNewEntryCard, newCategoryColor, newCategoryName, setDismissedAlarmKey, setNewCategoryName, setNewCategoryOpen, setRedConflictCard, setState, state, triggerToast });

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
    refreshPermissionsStatus,
    handleToggleSecurityLock,
    handleChangeLockTimeout,
    handleOpenPermissionTarget,
    setScheduleDraft
  } = useSystemSettings({ setState, state, triggerToast });

  // Backup aberto pelo Android: só é lido com o app desbloqueado.
  useEffect(() => {
    if (appLocked) return undefined;
    const check = async () => {
      if (!(await pullIncomingBackup())) return;
      setActiveGame(null);
      setGamesOpen(false);
      setActiveTab('profile');
    };
    check();
    window.addEventListener('axionBackupFile', check);
    return () => window.removeEventListener('axionBackupFile', check);
  }, [appLocked]);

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
    todoImportant,
    setTodoImportant,
    todoUrgent,
    setTodoUrgent,
    todoSubtaskDraft,
    setTodoSubtaskDraft,
    todoDraftSubtasks,
    setTodoDraftSubtasks,
    todoLayout,
    setTodoLayout,
    todoMatrixSort,
    setTodoMatrixSort,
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
    editTodoImportant,
    setEditTodoImportant,
    editTodoUrgent,
    setEditTodoUrgent,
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
    handleSetTodoClassification,
    handleToggleTodoAlarm,
    handleToggleTodoMyDay,
    handleToggleSubtask,
    handleAddSubtaskToTodo,
    handleDeleteTodo,
    handleClearCompletedTodos,
    startEditingTodo,
    handleSaveEditedTodo
  } = useTodos({ findAlarmSlotConflict, setAlarmConflictWarning, setDismissedAlarmKey, setShowNewTaskCard, setState, state, triggerToast });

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
    selfCareTriggerDraft,
    setSelfCareTriggerDraft,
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
    handleSaveSelfCareGroomItem,
    handleDeleteSelfCareGroomItem,
    handleToggleSelfCareGroomDoneToday,
    handleOpenNewSelfCareRoutine,
    handleToggleSelfCareDoneToday,
    handleToggleSelfCareStepToday
  } = useSelfCare({ setState, soundMuted, state, triggerToast });

  const {
    newAlarmChallenge, setNewAlarmChallenge, editAlarmChallenge, setEditAlarmChallenge, newAlarmRamp, setNewAlarmRamp, editAlarmRamp, setEditAlarmRamp,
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
    editAlarmRotative,
    setEditAlarmRotative,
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
    handleTogglePinRecording,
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
    handleTogglePinDiaryEntry,
    handleUpdateDiaryEntry,
    handleSendWorkoutToDiary
  } = useDiary({ activeAudioRecId, audioPlayerRef, ensureAudioPlayerBound, isRecordingVoice, playingRecId, setActiveAudioRecId, setActiveTab, setAudioCurrentSec, setAudioDurationSec, setPendingScrollTarget, setPlayingRecId, setState, setTasksSectionMode, setTodaySubTab, setWorkoutCelebration, state, triggerToast });

  useWorkoutReminders({ state, setState });
  const { hydrationPopup, setHydrationPopup, openHydrationPopup, snoozeHydrationReminder } = useHydrationReminders({ setState, state, triggerToast });

  const { ambientNotifWasShownRef, handleSetAmbientStopTime, handleToggleAmbientWithTimer } = useAmbientSound({ setState, state, triggerToast });

  const studiesApi = useStudies({ setState, state, triggerToast });

  const {
    handleSyncSleepWithAlarms,
    handleFillWakeTimeFromAlarm,
    handleOpenSleepDayInCalendar,
    handleEditSleepLog,
    handleSaveSleepLog,
    handleDeleteSleepLog
  } = useSleepLogs({ findAlarmSlotConflict, setRedConflictCard, setSleepAlarmPickerOpen, setSleepBedTimeDraft, setSleepCalendarMonth, setSleepDateDraft, setSleepHygieneDraft, setSleepNoteDraft, setSleepQualityDraft, setSleepSelectedDateKey, setSleepSubTab, setSleepWakeTimeDraft, setState, sleepBedTimeDraft, sleepDateDraft, sleepHygieneDraft, sleepNoteDraft, sleepQualityDraft, sleepWakeTimeDraft, state, triggerToast });

  const addXp = (_amount, _reason) => {};

  // Chamado quando uma meta diária é batida (o XP foi removido; fica o efeito visual).
  const awardDailyXp = (kind) => celebrar('meta-' + kind);

  const { stepsModuleOpen, setStepsModuleOpen, stepsSubTab, setStepsSubTab, stepsGoalDraft, setStepsGoalDraft, stepsManualAddDraft, setStepsManualAddDraft, stepsManualMode, setStepsManualMode, stepsManualKmDraft, setStepsManualKmDraft, stepsPerKmAvgDraft, setStepsPerKmAvgDraft, stepsHistoryMonth, setStepsHistoryMonth, stepsSelectedDayKey, setStepsSelectedDayKey } = useStepsSensor({ awardDailyXp, latestStateRef, setState, state });

  const { dismissAlarmCompletely, applyMuteState } = useAlarmRinging({ addXp, alarmIntervalRef, dismissedAlarmKeyRef, latestStateRef, playBeepPattern, ringingAlarm, setDismissedAlarmKey, setRingingAlarm, setSoundMuted, setState, soundMuted, stopWebAudioLoop });

  useEffect(() => {
    const setupNativeNotifications = async () => {
      try {
        if (!isNativeAndroid()) return;
        await LocalNotifications.createChannel({
          id: 'axion_alarms',
          name: 'Alarmes Axion',
          description: 'Alertas sonoros e notificações dos alarmes rotativos',
          importance: 5,
          visibility: 1,
          vibration: true
        });
        // Canais não podem ser alterados depois de criados: o antigo (flutuante) é removido.
        await LocalNotifications.deleteChannel({ id: 'axion_hydration' }).catch(() => {});
        await LocalNotifications.createChannel({
          id: 'axion_hydration_v2',
          name: 'Lembretes de água e peso',
          description: 'Avisos na barra de notificações, sem abrir por cima de outros apps',
          importance: 3,
          visibility: 0,
          vibration: true
        });
        await LocalNotifications.createChannel({
          id: BILL_REMINDER_CHANNEL_ID,
          name: 'Contas e assinaturas',
          description: 'Avisos no dia anterior ao vencimento de contas e assinaturas',
          importance: 4,
          visibility: 1,
          vibration: true
        });
        await LocalNotifications.createChannel({
          id: FREE_MEAL_CHANNEL_ID,
          name: 'Refeição livre',
          description: 'Lembretes dos dias de refeição livre',
          importance: 4,
          visibility: 1,
          vibration: true
        });
        if (typeof LocalNotifications?.checkPermissions === 'function') {
          await LocalNotifications.checkPermissions().catch(() => {});
        }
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
      } else if (notif?.extra?.type === 'bill_reminder') {
        const ref = notif.extra.ref;
        openTargetRef.current?.({ type: ref?.kind, refId: ref?.id });
      } else if (notif?.extra?.type === 'selfcare_reminder' || notif?.extra?.type === 'birthday_reminder') {
        setActiveTab('today');
        setSelfCareSubTab('routines');
        setSelfCareModuleOpen(true);
      } else if (['timer_active', 'timer_done', 'stopwatch_active'].includes(notif?.extra?.type)) {
        setActiveTab('alarms');
        setAlarmSubTab(notif.extra.type === 'stopwatch_active' ? 'stopwatch' : 'timer');
      } else if (notif?.extra?.type === 'free_meal') {
        setActiveTab('nutrition');
        setNutritionSubTab('calories');
        setPendingScrollTarget({ target: 'section-free-meal', ts: Date.now() });
      } else if (notif?.extra?.type === 'selfcare_groom_reminder') {
        setActiveTab('today');
        setSelfCareSubTab('routines');
        setSelfCareModuleOpen(true);
      } else if (notif?.extra?.type === 'workout') {
        openTargetRef.current?.({ targetRoute: 'workout' });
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

  usePersistence({ setState, state, triggerToast });
  useBillReminders({ state });
  useBudgetAlerts({ state, setState, triggerToast });
  useFreeMealReminders({ state });

  const { level, xpInCurrentLevel, levelProgress } = useXpLevel({ state });
  const nivelAnterior = React.useRef(level);
  useEffect(() => {
    if (level > nivelAnterior.current) celebrar('nivel-' + level);
    nivelAnterior.current = level;
  }, [level]);

  const heightMeters = (state.profile.height || 170) / 100;
  const bmi = heightMeters > 0 ? (state.profile.weight / (heightMeters * heightMeters)).toFixed(1) : '0.0';
  const recommendedWater = recommendedWaterForWeight(state.profile.weight);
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

  // Mesmo cálculo do histórico e do XP (utils/activeBurn.js): meta base + bônus do dia, sem dupla contagem.
  const todayActiveBurn = computeActiveBurnBonus(state, todayKeyForCardio);
  const todayStepsBonusKcal = todayActiveBurn.stepsKcal;
  const todayCardioCreditKcal = todayActiveBurn.cardioCredit;
  const todayCardioInGoalKcal = todayActiveBurn.alreadyInGoal;
  const activeBurnBonusKcal = state.adjustCalorieWithActiveBurn ? todayActiveBurn.total : 0;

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
    repeatLastDayMeals,
    saveMealPreset,
    saveLogAsMealPreset,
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

  const { activeSession, setActiveSession, swipedSessionSetId, setSwipedSessionSetId, showSessionSetLegend, setShowSessionSetLegend, sessionSetSwipeRef, inlineRestEditingSetId, setInlineRestEditingSetId, inlineRestDraft, setInlineRestDraft, restSeconds, setRestSeconds, restDuration, setRestDuration, restActive, setRestActive, showRestEditor, setShowRestEditor, addRestPreset, removeRestPreset, detachRestFromSet, startRestCountdown, skipRestCountdown, commitSessionRirDraft, startActiveWorkoutSession, updateSessionSetField, toggleSessionSetDone, addSetToSessionExercise, cycleSessionSetType, saveSessionRest, moveSessionExercise, removeSetFromSessionExercise, cancelActiveWorkoutSession, completeActiveWorkoutSession, scheduleHoldNotice, cancelHoldNotice } = useWorkoutSession({ playWorkoutSoundFx, rirDrafts, setRirDrafts, setState, setWorkoutCelebration, state, triggerToast });

  const { globalSearchOpen, setGlobalSearchOpen, globalSearchQuery, setGlobalSearchQuery, globalSearchCategory, setGlobalSearchCategory, filteredGlobalSearch, handleOpenGlobalSearchResult, handleStartRoutineFromSearch, handleEditRoutineFromSearch } = useGlobalSearch({ startEditingAlarm, setShowFastingPanel, setAlarmSubTab, setTodoViewFilter, setTodoAreaFilter, setTodoPriorityFilter, setTodoSearchQuery, setNoteAreaFilter, setNoteSearchQuery, setRecAreaFilter, setRecSearchQuery, handleOpenSleepDayInCalendar, openEditRoutineTemplate, setActiveTab, setDiarySubTab, setFinanceMonthFilter, setNutritionSubTab, setPendingScrollTarget, setSelfCareModuleOpen, setShowDiaryPanel, setShowSleepPanel, setState, setStepsModuleOpen, setTasksSectionMode, setTodaySubTab, setWorkoutSubTab, startActiveWorkoutSession, startEditingNote, startEditingTodo, state });
  const { notificationsCenterOpen, setNotificationsCenterOpen, handleOpenNotificationItem } = useNotificationsCenter({ setAlarmSubTab, setSelfCareSubTab, setSelfCareCategoryFilter, state, setActiveTab, setNutritionSubTab, setPendingScrollTarget, setSelfCareModuleOpen, setShowAmbientPanel, setShowDiaryPanel, setShowFastingPanel, setShowSleepPanel, setStepsModuleOpen, setTasksSectionMode, setTodaySubTab, setState, setWorkoutSubTab, setTodoViewFilter, setTodoAreaFilter, setTodoPriorityFilter, setTodoSearchQuery });

  const hydrationBlocked = Boolean(
    activeSession || state.activeCardioSession?.active || appLocked || gamesOpen || calendarOpen ||
    activeNoteId || editingRoutineTemplateId || !state.onboardingCompleted ||
    (activeTab !== 'today' && activeTab !== 'nutrition') || (activeTab === 'today' && todaySubTab === 'studies')
  );
  // Fora dessas telas o aviso é descartado (a notificação do sistema continua registrando o lembrete).
  useEffect(() => {
    if (hydrationBlocked && hydrationPopup) setHydrationPopup(null);
  }, [hydrationBlocked, hydrationPopup]);

  const pending = buildPending(state, { hasActiveSession: Boolean(activeSession) });

  // Botões das notificações: aplica os toques feitos com o app fora da tela.
  const notifActionsRef = useRef(null);
  notifActionsRef.current = (actions) => {
    const n = applyNotificationActions(actions, { state: latestStateRef.current, setState, handleMarkSubscriptionPaid, handleToggleSelfCareDoneToday, handleToggleTodo });
    if (n) triggerToast(n === 1 ? '1 ação da notificação registrada' : `${n} ações das notificações registradas`);
  };
  useEffect(() => {
    const pull = async () => {
      if (document.hidden) return;
      const actions = await consumeNotificationActions();
      if (actions.length) notifActionsRef.current(actions);
    };
    pull();
    document.addEventListener('visibilitychange', pull);
    return () => document.removeEventListener('visibilitychange', pull);
  }, []);

  // Toque no widget alternável: usa os mesmos destinos da central de notificações.
  const openTargetRef = useRef(null);
  openTargetRef.current = (target) => {
    if (typeof target === 'object' && target) {
      handleOpenNotificationItem({ targetRoute: 'finance', ...target });
      return;
    }
    if (target === 'hydration_popup') {
      openHydrationPopup('');
      return;
    }
    const key = workoutKeyFromTarget(target);
    if (key === null) {
      handleOpenNotificationItem({ targetRoute: target });
      return;
    }
    // Botão "Iniciar treino / cárdio" da tela do alarme.
    setStepsModuleOpen(false);
    setSelfCareModuleOpen(false);
    setCalendarOpen(false);
    setNotificationsCenterOpen(false);
    setGlobalSearchOpen(false);
    setActiveTab('workout');
    startFromAlarm(key, { state, activeSession, setActiveSession, setState, setWorkoutSubTab, startActiveWorkoutSession, triggerToast });
  };
  useEffect(() => {
    const onOpen = (e) => openTargetRef.current(e.detail);
    window.addEventListener('axion-open-target', onOpen);
    return () => window.removeEventListener('axion-open-target', onOpen);
  }, []);

  useEffect(() => {
    if (!isNativeAndroid()) return;
    const today = getTodayKey();
    const list = (Array.isArray(state.todos) ? state.todos : []).filter((t) => isTodoForToday(t, today));
    const lastLog = (state.workoutLogs || [])[0];
    const lastTime = Number(String(lastLog?.id || '').replace('wlog-', ''));
    NativeAlarm.syncPagerWidget({
      alarms: JSON.stringify(buildWidgetAlarms(state.alarms, state.currentRotationWeek)),
      routine: JSON.stringify(isCycle(state) ? cycleWidgetWeek(state) : buildWidgetWeek(state.routines, state.selectedRoutineId, state.cardioDays)),
      routineInfo: '',
      doneName: lastLog?.routineName || '',
      doneDate: lastTime ? getTodayKey(new Date(lastTime)) : '',
      waterMl: Math.round(totalWaterMl),
      waterGoal: Math.round(Number(state.waterGoal) || 2000),
      kcal: Math.round(totalCaloriesToday),
      kcalGoal: Math.round(baseCalorieGoalSafe),
      kcalBonus: Math.round(activeBurnBonusKcal),
      tasks: JSON.stringify(list.filter((t) => !t.completed).map((t) => ({ t: t.title || 'Tarefa', d: t.dueDate || '', h: t.dueTime || '' }))),
      tasksDone: list.filter((t) => t.completed).length,
      dateKey: today
    }).catch(() => {});
  }, [totalWaterMl, state.waterGoal, totalCaloriesToday, baseCalorieGoalSafe, activeBurnBonusKcal, state.todos, state.alarms, state.currentRotationWeek, state.workoutPlan, state.workoutLogs, state.routines, state.selectedRoutineId, state.cardioDays, state.workoutLogs]);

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
    activeGame: null,
    showPermissionsDrawer: false,
    showActivityCalibrator: false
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
    activeGame,
    showPermissionsDrawer,
    activeSession,
    activeNoteId,
    activeTab,
    todaySubTab
  };

  React.useEffect(() => {
    const processBackNavigation = (e) => {
      if (e && typeof e.preventDefault === 'function') {
        e.preventDefault();
      }

      const cur = backStateRef.current;

      if (cur.showPermissionsDrawer) {
        setShowPermissionsDrawer(false);
        return 'closed_modal';
      }
      if (cur.showActivityCalibrator) {
        setShowActivityCalibrator(false);
        return 'closed_modal';
      }
      if (cur.diaryPhotoViewerSrc) {
        setDiaryPhotoViewerSrc('');
        return 'closed_modal';
      }
      if (closeTopBottomSheet()) {
        return 'closed_modal';
      }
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
      if (cur.activeNoteId) {
        setActiveNoteId(null);
        return 'closed_modal';
      }
      if (cur.editingTodoId) {
        setEditingTodoId(null);
        return 'closed_modal';
      }
      // Treino aberto: só minimiza (segue rodando) e fica na aba de onde foi aberto.
      if (cur.activeSession && !cur.activeSession.minimized) {
        setActiveSession((prev) => (prev ? { ...prev, minimized: true } : null));
        return 'closed_modal';
      }
      // Tela interna de uma aba (ex.: Cronômetro em Estudos): volta para o painel dela.
      if (closeScreenBack()) {
        window.scrollTo({ top: 0 });
        return 'closed_modal';
      }
      // Fora da tela inicial: volta para ela.
      if (cur.activeTab !== 'today' || cur.todaySubTab !== 'overview') {
        setActiveTab('today');
        setTodaySubTab('overview');
        window.scrollTo({ top: 0 });
        return 'closed_modal';
      }

      return 'at_root';
    };

    try {
      window.__axionHandleBack = processBackNavigation;
    } catch (err) {
      // ignore
    }

    document.addEventListener('backbutton', processBackNavigation, true);
    return () => {
      document.removeEventListener('backbutton', processBackNavigation, true);
      try {
        if (window.__axionHandleBack === processBackNavigation) {
          delete window.__axionHandleBack;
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
  // showActivityCalibrator vem do useProfile (declarado depois de backStateRef): atualiza aqui para não ler antes da inicialização.
  backStateRef.current.showActivityCalibrator = showActivityCalibrator;

  useHealthAutoImport({ stateRef: latestStateRef, setState, saveWeightDraft, onStepsGoal: () => awardDailyXp('steps') });

  const { swRunning, setSwRunning, swElapsedMs, setSwElapsedMs, swStartedAt, setSwStartedAt, swLaps, setSwLaps, cdDurationSec, setCdDurationSec, cdRemainingMs, setCdRemainingMs, cdRunning, setCdRunning, cdEndsAt, setCdEndsAt, cdCustomMin, setCdCustomMin, cdCustomSec, setCdCustomSec, cdSoundEnabled, setCdSoundEnabled, syncStopwatchSystemNotification, syncCountdownSystemNotifications } = useClockTimers({ playWorkoutSoundFx, triggerToast });

  // Vira a semana A/B e avança o ciclo de treino ao abrir, ao voltar ao app e na virada do dia.
  useEffect(() => {
    const roll = () => setState((prev) => rollCycle(rollRotationWeek(prev)));
    roll();
    const id = setInterval(roll, 60000);
    document.addEventListener('visibilitychange', roll);
    return () => {
      clearInterval(id);
      document.removeEventListener('visibilitychange', roll);
    };
  }, []);

  const keepScreenOn = Boolean(activeSession || state.activeCardioSession?.active || swRunning || cdRunning);
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    NativeAlarm.setKeepScreenOn({ on: keepScreenOn }).catch((e) => logSoft('keep-screen-on', e));
  }, [keepScreenOn]);

  const { showAvatarViewer, setShowAvatarViewer, handleSaveAvatarPhoto, handleAvatarUpload, avatarCrop, handleAvatarReadjust, handleAvatarCropClose, handleAvatarCropConfirm, handleAvatarCropLoadError } = useProfilePhoto({ setState, state, triggerToast });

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
    <PhaseTargetsAndActivityBlock ctx={{ activeCardioFreqObj, bulkingTargetDraft, cuttingTargetDraft, editingPhaseTargets, maintenanceTargetDraft, openPhaseEditor, resetPhaseOverridesToFormula, saveCustomPhaseTargetsDrafts, selectCaloriePhase, setBulkingTargetDraft, setCuttingTargetDraft, setEditingPhaseTargets, setMaintenanceTargetDraft, setShowActivityCalibrator, setShowMetabolismHelp, showActivityCalibrator, showMetabolismHelp, state, updateActivityAndMetabolism }} />
  );

  return (
    <div data-orn="app" className={'min-h-screen text-zinc-100 pb-28 max-w-md md:max-w-2xl lg:max-w-4xl mx-auto relative sm:border-x sm:border-zinc-900 select-none transition-colors ' + "bg-fundo-oled"}>
      <OnboardingScreen ctx={{ onboardingAge, handleCompleteOnboarding, handleSkipOnboarding, onboardingBirthDate, onboardingBirthDateText, onboardingCardioFreq, onboardingGender, onboardingHeight, onboardingMetabolism, onboardingStep, onboardingWeight, onboardingWorkoutFreq, setOnboardingAge, setOnboardingBirthDate, setOnboardingBirthDateText, setOnboardingCardioFreq, setOnboardingGender, setOnboardingHeight, setOnboardingMetabolism, setOnboardingStep, setOnboardingWeight, setOnboardingWorkoutFreq, setShowMetabolismHelp, showMetabolismHelp, state }} />
      {toast && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-[90] max-w-[92vw] bg-zinc-900/95 border border-emerald-500/40 text-emerald-300 px-4 py-2.5 rounded-full shadow-2xl flex items-center gap-2 text-xs font-medium backdrop-blur-md">
          <Sparkles className="w-4 h-4 text-emerald-400 shrink-0" />
          <span className="min-w-0">{toast}</span>
          {toastAction && (
            <button
              type="button"
              onClick={() => {
                const fn = toastAction.onClick;
                setToast(null);
                setToastAction(null);
                if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
                try { fn(); } catch {}
              }}
              className="ml-1 px-2.5 py-1 rounded-full bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/40 text-[11px] font-bold text-emerald-200 shrink-0 transition"
            >
              {toastAction.label || 'Desfazer'}
            </button>
          )}
        </div>
      )}

      <HydrationPopup ctx={{ blocked: hydrationBlocked, consumeDrink, hydrationPopup, playWorkoutSoundFx, ringingAlarm, setHydrationPopup, snoozeHydrationReminder, state, totalWaterMl }} />

      <AlarmRingingOverlay ctx={{ addXp, applyMuteState, dismissAlarmCompletely, formatBRL, handleToggleTodo, ringingAlarm, setDismissedAlarmKey, setRingingAlarm, setState, soundMuted, state, triggerToast }} />

      <EditRoutineTemplateModal ctx={{ addCustomExerciseToEditTemplate, addEditTemplateSet, addSavedExerciseToEditTemplate, closeEditRoutineTemplate, editTemplateExercises, editTemplateFocus, editTemplateName, editTplCustomMuscleIds, editTplNewExMuscle, editTplNewExMuscleCustomMode, editTplNewExName, editTplNewExReps, editTplNewExWeight, editingRoutineTemplateId, getAvailableMuscleGroups, moveEditTemplateExercise, removeEditTemplateExercise, removeEditTemplateSet, saveEditedRoutineTemplate, setEditTemplateFocus, setEditTemplateName, setEditTplCustomMuscleIds, setEditTplNewExMuscle, setEditTplNewExMuscleCustomMode, setEditTplNewExName, setEditTplNewExReps, setEditTplNewExWeight, state, updateEditTemplateExerciseField, updateEditTemplateSetField }} />

      <ExerciseManagerModal ctx={{ beginEditSavedExercise, cancelEditSavedExercise, createExMuscle, createExMuscleCustomMode, createExName, createExReps, createExRir, createExWarmup, createExWeight, createExWorking, createSavedExercise, deleteSavedExercise, editSavedMuscle, editSavedName, editSavedReps, editSavedRir, editSavedWarmup, editSavedWeight, editSavedWorking, editingSavedExId, getAvailableMuscleGroups, saveEditedSavedExercise, setCreateExMuscle, setCreateExMuscleCustomMode, setCreateExName, setCreateExReps, setCreateExRir, setCreateExWarmup, setCreateExWeight, setCreateExWorking, setEditSavedMuscle, setEditSavedName, setEditSavedReps, setEditSavedRir, setEditSavedWarmup, setEditSavedWeight, setEditSavedWorking, setShowExerciseManagerModal, showExerciseManagerModal, state }} />

      <FoodSearchModal ctx={{ foodSearchOpen, foodSearchQuery, handleDeleteCustomFood100g, handleSelectFoodFromSearch, newFoodName, setFoodCreatorOpen, setFoodSearchOpen, setFoodSearchQuery, setNewFoodName, state }} />

      <GamesModal ctx={{ activeGame, gamesOpen, setActiveGame, setGamesOpen }} />

      <CalendarModal ctx={{ calendarEventFormOpen, calendarEventNote, calendarEventTime, calendarEventTitle, calendarFilter, calendarMonthYearPickerOpen, calendarOpen, calendarPickerDraft, calendarSelectedDate, calendarViewMonth, calendarYearGridRef, handleToggleTodo, setActiveTab, setAlarmSubTab, setCalendarEventFormOpen, setCalendarEventNote, setCalendarEventTime, setCalendarEventTitle, setCalendarFilter, setCalendarMonthYearPickerOpen, setCalendarOpen, setCalendarPickerDraft, setCalendarSelectedDate, setCalendarViewMonth, setNewAlarmDates, setNewAlarmMode, setShowAddAlarm, setState, setTodaySubTab, setTodoCustomDate, setTodoDueMode, setTasksSectionMode, setShowNewTaskCard, handleOpenGlobalSearchResult, state, toggleAlarm, triggerToast }} />

      <StepsModal ctx={{ awardDailyXp, setState, setStepsGoalDraft, setStepsHistoryMonth, setStepsManualAddDraft, setStepsManualKmDraft, setStepsManualMode, setStepsModuleOpen, setStepsPerKmAvgDraft, setStepsSelectedDayKey, setStepsSubTab, state, stepsGoalDraft, stepsHistoryMonth, stepsManualAddDraft, stepsManualKmDraft, stepsManualMode, stepsModuleOpen, stepsPerKmAvgDraft, stepsSelectedDayKey, stepsSubTab, triggerToast }} />

      <SelfCareModal ctx={{ editingSelfCareId, editingSelfCareProductId, handleDeleteSelfCareGroomItem, handleDeleteSelfCareItem, handleDeleteSelfCareProduct, handleEditSelfCareItem, handleEditSelfCareProduct, handleSaveSelfCareGroomItem, handleSaveSelfCareItem, handleSaveSelfCareProduct, handleToggleSelfCareDoneToday, handleToggleSelfCareGroomDoneToday, handleToggleSelfCareStepToday, resetSelfCareDraftForm, resetSelfCareProductForm, scProdAddToFinanceDraft, scProdBrandDraft, scProdCatDraft, scProdExpiryDraft, scProdFinanceRecurringDraft, scProdIconTypeDraft, scProdMinQtyDraft, scProdNameDraft, scProdNoteDraft, scProdOpenedDraft, scProdPaoDraft, scProdPriceDraft, scProdQtyDraft, scProdUnitDraft, selfCareCategoryDraft, selfCareCategoryFilter, selfCareConsistencyMonth, selfCareConsistencySelectedDay, selfCareCustomStepDraft, selfCareCycleOffDraft, selfCareCycleOnDraft, selfCareCycleStartDraft, selfCareFreqTypeDraft, selfCareMenuOpenId, selfCareModuleOpen, selfCareNoteDraft, selfCareNoteFilter, selfCarePausedDraft, selfCarePeriodDraft, selfCareReminderDraft, selfCareStepsListDraft, selfCareSubTab, selfCareTimeDraft, selfCareTitleDraft, selfCareTriggerDraft, setSelfCareTriggerDraft, selfCareWeekDaysDraft, setEditingSelfCareProductId, setScProdAddToFinanceDraft, setScProdBrandDraft, setScProdCatDraft, setScProdExpiryDraft, setScProdFinanceRecurringDraft, setScProdIconTypeDraft, setScProdMinQtyDraft, setScProdNameDraft, setScProdNoteDraft, setScProdOpenedDraft, setScProdPaoDraft, setScProdPriceDraft, setScProdQtyDraft, setScProdUnitDraft, setSelfCareCategoryDraft, setSelfCareCategoryFilter, setSelfCareConsistencyMonth, setSelfCareConsistencySelectedDay, setSelfCareCustomStepDraft, setSelfCareCycleOffDraft, setSelfCareCycleOnDraft, setSelfCareCycleStartDraft, setSelfCareFreqTypeDraft, setSelfCareMenuOpenId, setSelfCareModuleOpen, setSelfCareNoteDraft, setSelfCareNoteFilter, setSelfCarePausedDraft, setSelfCarePeriodDraft, setSelfCareReminderDraft, setSelfCareStepsListDraft, setSelfCareSubTab, setSelfCareTimeDraft, setSelfCareTitleDraft, setSelfCareWeekDaysDraft, setShowSelfCareManager, setShowSelfCareProductForm, setShowUpcomingSelfCare, showSelfCareManager, showSelfCareProductForm, showUpcomingSelfCare, state, triggerToast }} />

      <NoteDetailModal ctx={{ activeNoteId, editNoteArea, editNoteContent, editNoteTitle, editingNoteId, handleConvertNoteToTodo, handleDeleteNote, handleSaveEditedNote, handleTogglePinNote, setActiveNoteId, setEditNoteArea, setEditNoteContent, setEditNoteTitle, setEditingNoteId, startEditingNote, state }} />

      <FoodCreatorModal ctx={{ foodCreatorOpen, handleCreateCustomFood100g, newFoodGrams, newFoodKcal100, newFoodName, setFoodCreatorOpen, setNewFoodGrams, setNewFoodKcal100, setNewFoodName }} />

      <DiaryPhotoViewer ctx={{ diaryPhotoViewerSrc, setDiaryPhotoViewerSrc }} />

      <NotificationsCenterModal ctx={{ consumeDrink, handleMarkSubscriptionPaid, handleOpenNotificationItem, handleToggleFinancePaid, handleToggleSelfCareDoneToday, handleToggleSelfCareGroomDoneToday, handleToggleTodo, notificationsCenterOpen, pending, setActiveTab, setNotificationsCenterOpen, setShowBiometricsSection, setState, startActiveWorkoutSession, state }} />

      <GlobalSearchModal ctx={{ filteredGlobalSearch, globalSearchCategory, globalSearchOpen, globalSearchQuery, handleEditRoutineFromSearch, handleOpenGlobalSearchResult, handleStartRoutineFromSearch, setGlobalSearchCategory, setGlobalSearchOpen, setGlobalSearchQuery }} />

      <WorkoutSharePreviewModal ctx={{ handleShareAnimatedWorkoutVideo, handleShareWorkoutLog, setWorkoutSharePreviewLog, sharingAnimatedVideo, sharingWorkoutId, workoutShareAnimTick, workoutSharePreviewLog }} />

      <PermissionsScreen ctx={{ handleOpenPermissionTarget, permStatus, refreshPermissionsStatus, refreshingPerms, setShowPermissionsDrawer, showPermissionsDrawer }} />

      <ActivityCalibratorScreen ctx={{ activeCardioFreqObj, resetPhaseOverridesToFormula, setShowActivityCalibrator, setShowMetabolismHelp, showActivityCalibrator, showMetabolismHelp, state, updateActivityAndMetabolism }} />

      <AppLockScreen ctx={{ appLocked, setAppLocked, setUnlockErrorMsg, unlockErrorMsg }} />
      {/* Tarefas, Finanças e Estudos abrem em tela própria, sem o cabeçalho do perfil. */}
      {!(activeTab === 'today' && todaySubTab !== 'overview') && (
        <AppHeader ctx={{ pendingCount: pending.count, level, levelProgress, setActiveTab, setCalendarOpen, setCalendarSelectedDate, setCalendarViewMonth, setGlobalSearchOpen, setNotificationsCenterOpen, state, xpInCurrentLevel }} />
      )}

      <main className="px-5 md:px-8 pt-5 md:pt-7 space-y-5 md:space-y-6">
        {activeTab === 'today' && <TodayTab ctx={{ handleOpenNewSelfCareRoutine, setCalendarOpen, setCalendarSelectedDate, setCalendarViewMonth,
            studiesApi,
            handleOpenGlobalSearchResult, setPendingScrollTarget, setWorkoutSubTab, CUSTOM_CATEGORY_PALETTE, FINANCE_PRIORITIES, MAX_FINANCE_BALANCE, MAX_SUBSCRIPTION_AMOUNT, TODO_AREAS, TODO_PRIORITIES, TODO_REPEAT_OPTIONS, activeAmbientObj, activeAudioRecId, activePhaseObj, activeRoutine, alarmConflictWarning, ambientNotifWasShownRef, audioCurrentSec, audioDurationSec, audioPlayerRef, calorieGoalSafe, cancelEditingFinanceEntry, commitTodoCreation, computeSleepMinutes, computeSleepScore, diaryAudioDrafts, diaryAudioPickerOpen, diaryDateDraft, diaryMilestoneDraft, diaryMoodDraft, diaryPhotoDraft, diaryRecordingSec, diaryRetroPeriod, diarySubTab, diaryTextDraft, diaryTitleDraft, dismissedBirthdayDateKey, doneSets, editFinanceAlarmAdvance, editFinanceAlarmEnabled, editFinanceAlarmTime, editFinanceAmount, editFinanceDueDate, editFinanceExpenseType, editFinancePriority, editFinanceRecurring, editFinanceTitle, editSubAmountDraft, editSubDayDraft, editSubNameDraft, editTodoAlarmEnabled, editTodoArea, editTodoCustomDate, editTodoDueMode, editTodoDueTime, editTodoPriority, editTodoRepeat, editTodoImportant, editTodoUrgent, editTodoSubtaskDraft, editTodoSubtasks, editTodoTitle, editingDiaryId, editingFinanceBalance, editingFinanceId, editingRecId, editingRecTitleText, editingSubId, editingTodoId, expandedTodoId, fastingCardRef, fastingNowMs, financeAlarmAdvance, financeAlarmEnabled, financeAlarmTime, financeAmount, financeDueDate, financeExpenseType, financeIncomeDate, financeIncomeTime, financeKind, financeMonthFilter, financePriority, financePriorityFilter, financePrivacy, financeQuickListKind, financeRecurring, financeStatusFilter, financeTitle, financeTypeFilter, formatBRL, formatDurationMMSS, formatFinanceMonthLabel, formatFinishClock, formatNoteDate, formatSleepMinutes, getEntryAudioList, getFinanceCategoriesList, getTomorrowKey, handleAddDraftSubtask, handleAddFinanceEntry, handleAddNote, handleAddSubscription, handleAddSubtaskToTodo, handleAddTodo, handleClearCompletedTodos, handleConvertRecordingToNote, handleConvertRecordingToTodo, handleCreateCustomFinanceCategory, handleDeleteCustomFinanceCategory, handleUpdateCustomFinanceCategory, handleDeleteDiaryEntry, handleTogglePinDiaryEntry, handleUpdateDiaryEntry, handleDeleteFinanceEntry, handleDeleteNote, handleDeleteRecording, handleDeleteSleepLog, handleDeleteSubscription, handleDeleteTodo, handleDiaryPhotoSelect, handleEditDiaryEntry, handleEditSleepLog, handleFillWakeTimeFromAlarm, handleOpenSleepDayInCalendar, handlePlayDiaryAudio, handleSaveDiaryEntry, handleSaveEditSubscription, handleSaveEditedTodo, handleSaveRecordingTitle, handleSaveSleepLog, handleSeekRecording, handleSelectSubPreset, handleSendRecordingToDiary, handleSetAmbientStopTime, handleShareRecording, handleSkipRecording, handleStartEditSubscription, handleSyncSleepWithAlarms, handleToggleAmbientWithTimer, handleToggleFinancePaid, handleToggleIncludeSubsInMonth,
      handleMarkSubscriptionPaid,
      handleTogglePinNote, handleTogglePinRecording, handleTogglePlayRecording, handleToggleSubscriptionActive, handleToggleSubtask, handleToggleTodo, handleSetTodoClassification, handleToggleTodoAlarm, handleToggleTodoMyDay, handleUpdateFinanceTotal, inlineSubtaskInput, isPausedVoice, isRecordingDiaryVoice, isRecordingVoice, isTodoOverdue, lastDrinkColor, lastMealColor, newCategoryColor, newCategoryName, newCategoryOpen, noteArea, noteAreaFilter, noteContent, noteSearchQuery, noteTitle, playbackRate, playingRecId, recArea, recAreaFilter, recSearchQuery, recTitle, recordingSeconds, redConflictCard, renderRedConflictCard, sanitizeDayOfMonth, sanitizeMoneyInput, saveEditedFinanceEntry, selfCareCategoryFilter, setActiveNoteId, setActiveTab, setAlarmConflictWarning, setDiaryAudioDrafts, setDiaryAudioPickerOpen, setDiaryDateDraft, setDiaryMilestoneDraft, setDiaryMoodDraft, setDiaryPhotoDraft, setDiaryPhotoViewerSrc, setDiaryRetroPeriod, setDiarySubTab, setDiaryTextDraft, setDiaryTitleDraft, setDismissedBirthdayDateKey, setEditFinanceAlarmAdvance, setEditFinanceAlarmEnabled, setEditFinanceAlarmTime, setEditFinanceAmount, setEditFinanceDueDate, setEditFinanceExpenseType, setEditFinancePriority, setEditFinanceRecurring, setEditFinanceTitle, setEditSubAmountDraft, setEditSubDayDraft, setEditSubNameDraft, setEditTodoAlarmEnabled, setEditTodoArea, setEditTodoCustomDate, setEditTodoDueMode, setEditTodoDueTime, setEditTodoPriority, setEditTodoRepeat, setEditTodoImportant, setEditTodoUrgent, setEditTodoSubtaskDraft, setEditTodoSubtasks, setEditTodoTitle, setEditingDiaryId, setEditingFinanceBalance, setEditingNoteId, setEditingRecId, setEditingRecTitleText, setEditingSubId, setEditingTodoId, setExpandedTodoId, setFinanceAlarmAdvance, setFinanceAlarmEnabled, setFinanceAlarmTime, setFinanceAmount, setFinanceDueDate, setFinanceExpenseType, setFinanceIncomeDate, setFinanceIncomeTime, setFinanceMonthFilter, setFinanceKind, setFinancePriority, setFinancePriorityFilter, setFinancePrivacy, setFinanceQuickListKind, setFinanceRecurring, setFinanceStatusFilter, setFinanceTitle, setFinanceTypeFilter, setInlineSubtaskInput, setNewCategoryColor, setNewCategoryName, setNewCategoryOpen, setNoteArea, setNoteAreaFilter, setNoteContent, setNoteSearchQuery, setNoteTitle, setNutritionSubTab, setPlaybackRate, setRecArea, setRecAreaFilter, setRecSearchQuery, setRecTitle, setRedConflictCard, setSelfCareModuleOpen, setSelfCareSubTab, setShowAmbientPanel, setShowDiaryPanel, setShowFastingPanel, setShowNewEntryCard, setShowNewNoteCard, setShowNewSubscriptionForm, setShowNewTaskCard, setShowSleepLegend, setShowSleepPanel, setShowSubscriptionsCard, setSleepAlarmPickerOpen, setSleepBedTimeDraft, setSleepCalendarMonth, setSleepDateDraft, setSleepHygieneDraft, setSleepQualityDraft, setSleepSelectedDateKey, setSleepSubTab, setSleepWakeTimeDraft, setState, setStepsGoalDraft, setStepsModuleOpen, setStepsSubTab, setSubAmountDraft, setSubCategoryTab, setSubColorDraft, setSubDayDraft, setSubNameDraft, setSubPresetId, setTasksSectionMode, setTodaySubTab, setTodoAlarmEnabled, setTodoAreaFilter, setTodoCategory, setTodoCustomDate, setTodoDraftSubtasks, setTodoDueMode, setTodoDueTime, setTodoPriority, setTodoPriorityFilter, setTodoRepeat, setTodoImportant, setTodoUrgent, setTodoSearchQuery, setTodoSubtaskDraft, setTodoTitle, setTodoViewFilter, setTodoLayout, setTodoMatrixSort, shiftFinanceMonth, showAmbientPanel, showDiaryPanel, showNewEntryCard, showNewNoteCard, showNewSubscriptionForm, showNewTaskCard, showSelfCareManager, showSelfCarePanel, showSleepLegend, showSleepPanel, showSubscriptionsCard, sleepAlarmPickerOpen, sleepBedTimeDraft, sleepCalendarMonth, sleepDateDraft, sleepHygieneDraft, sleepQualityDraft, sleepSelectedDateKey, sleepSubTab, sleepWakeTimeDraft, startDiaryVoiceRecording, startEditingFinanceEntry, startEditingNote, startEditingTodo, startVoiceRecording, state, stepsPercent, stopDiaryVoiceRecording, stopVoiceRecording, subAmountDraft, subCategoryTab, subColorDraft, subDayDraft, subNameDraft, subPresetId, subtractMinutesHHMM, tasksSectionMode, todaySubTab, todoAlarmEnabled, todoAreaFilter, todoCategory, todoCustomDate, todoDraftSubtasks, todoDueMode, todoDueTime, todoPriority, todoPriorityFilter, todoRepeat, todoImportant, todoUrgent, todoSearchQuery, todoSubtaskDraft, todoTitle, todoLayout, todoMatrixSort, todoViewFilter, togglePauseVoiceRecording, totalCaloriesToday, totalSets, totalWaterMl, triggerToast, waterPercent }} />}

        {activeTab === 'nutrition' && <NutritionTab ctx={{ playWorkoutSoundFx, repeatLastDayMeals, saveMealPreset, saveLogAsMealPreset, addCustomReminderTime, adjustMealPresetDirect, adjustPresetAmountDirect, baseCalorieGoalSafe, bmi, bmiGuidance, calcKcalFromGrams, calorieGoalSafe, caloriePercent, calorieRingSegments, consumeCalories, consumeDrink, createCustomDrinkPreset, createCustomMealPreset, customDrinkColor, customDrinkIcon, customDrinkMlDraft, customDrinkName, customIntervalDraft, customMealColor, customMealGramsDraft, customMealIcon, customMealInputMode, customMealKcal100Draft, customMealKcalDraft, customMealName, deleteMealPreset, deletePreset, editMealColor, editMealIcon, editMealKcalDraft, editMealName, editPresetColor, editPresetIcon, editPresetMlDraft, editPresetName, editingMealPresetId, editingPresetId, fastingCardRef, fastingCustomHoursDraft, fastingNowMs, formatFinishClock, handleQuickFoodSubmit, lastDrinkColor, lastMealColor, newReminderTime, nutritionSubTab, onlyFavoriteMeals, onlyFavorites, quickFoodGramsDraft, quickFoodKcal100Draft, quickFoodKcalDraft, quickFoodMode, quickFoodName, reminderSummaryText, removeCalorieLog, removeCustomReminderTime, removeWaterLog, renderPhaseTargetsAndActivityBlock, ringCircumference, ringRadius, ringSegments, sanitizeIntMax, saveCustomIntervalDraft, saveEditedMealPreset, saveEditedPreset, setCustomDrinkColor, setCustomDrinkIcon, setCustomDrinkMlDraft, setCustomDrinkName, setCustomIntervalDraft, setCustomMealColor, setCustomMealGramsDraft, setCustomMealIcon, setCustomMealInputMode, setCustomMealKcal100Draft, setCustomMealKcalDraft, setCustomMealName, setEditMealColor, setEditMealIcon, setEditMealKcalDraft, setEditMealName, setEditPresetColor, setEditPresetIcon, setEditPresetMlDraft, setEditPresetName, setEditingMealPresetId, setEditingPresetId, setFastingCustomHoursDraft, setFastingNowMs, setFoodSearchOpen, setNewReminderTime, setNutritionSubTab, setOnlyFavoriteMeals, setOnlyFavorites, setQuickFoodGramsDraft, setQuickFoodKcal100Draft, setQuickFoodKcalDraft, setQuickFoodMode, setQuickFoodName, setShowCustomDrinkForm, setShowCustomMealForm, setShowFastingPanel, setShowReminderConfig, setState, showCustomDrinkForm, showCustomMealForm, showFastingPanel, showReminderConfig, startEditingMealPreset, startEditingPreset, state, todayCalorieLogs, todayCardioBurnKcal, todayCardioCreditKcal, todayCardioInGoalKcal, todayLogs, todayStepsBonusKcal, toggleFavoriteMealPreset, toggleFavoritePreset, totalCaloriesToday, totalWaterMl, triggerHaptic, triggerToast, visibleMealPresets, visiblePresets, waterPercent }} />}

        {activeTab === 'workout' && <WorkoutTab ctx={{ CARDIO_MODALITIES, activeRoutine, activeSession, addCustomExerciseToActiveRoutine, addSavedExerciseToActiveRoutine, addXp, cardioCustomKcalDraft, cardioDistanceKmDraft, cardioDurationMinDraft, cardioIntensityDraft, cardioLiveNowTs, cardioTemplateLabelDraft, cardioTypeDraft, compareBaseLogId, compareTargetLogId, createCompleteWorkoutRoutine, createExMuscle, createExMuscleCustomMode, createExName, createExReps, createExWeight, createSavedExercise, customExMuscle, customExMuscleCustomMode, customExName, customExReps, customExWeight, customRestSecDraft, deleteRoutine, deleteSavedExercise, detachRestFromSet, editingCardioTemplateId, estimateCardioCalories, formatDurationCompact, formatDurationSummary, getAvailableMuscleGroups, historyFilterType, historySelectedDateKey, newRoutineCategory, newRoutineFocus, newRoutineName, newRoutineVisibleBankIds, openEditRoutineTemplate, openWorkoutShareModal, removeRestPreset, restActive, restDuration, restSeconds, safeCardioLogs, saveCustomRestDraft, selectedUserExerciseIds, setCardioCustomKcalDraft, setCardioDistanceKmDraft, setCardioDurationMinDraft, setCardioIntensityDraft, setCardioLiveNowTs, setCardioTemplateLabelDraft, setCardioTypeDraft, setCompareBaseLogId, setCompareTargetLogId, setCreateExMuscle, setCreateExMuscleCustomMode, setCreateExName, setCreateExReps, setCreateExWeight, setCustomExMuscle, setCustomExMuscleCustomMode, setCustomExName, setCustomExReps, setCustomExWeight, setCustomRestSecDraft, setEditingCardioTemplateId, setHistoryFilterType, setHistorySelectedDateKey, setNewRoutineCategory, setNewRoutineFocus, setNewRoutineName, setNewRoutineVisibleBankIds, setRestActive, setRestDuration, setRestSeconds, setSelectedUserExerciseIds, setShowCardioFormCard, setShowCardioHistoryCard, setShowExerciseManagerModal, setShowExercisePicker, setShowNewRoutineModal, setShowRestEditor, setShowWorkoutCompare, setState, setWorkoutSubTab, showCardioFormCard, showCardioHistoryCard, showExercisePicker, showNewRoutineModal, showRestEditor, showWorkoutCompare, startActiveWorkoutSession, state, todayCardioBurnKcal, todayCardioDistanceKm, todayCardioLogs, todayCardioMinutes, triggerHaptic, triggerToast, workoutSubTab }} />}

        {activeTab === 'alarms' && <AlarmsTab ctx={{ newAlarmChallenge, setNewAlarmChallenge, editAlarmChallenge, setEditAlarmChallenge, newAlarmRamp, setNewAlarmRamp, editAlarmRamp, setEditAlarmRamp, alarmSubTab, cdCustomMin, cdCustomSec, cdDurationSec, cdEndsAt, cdRemainingMs, cdRunning, cdSoundEnabled, createNewAlarm, deleteAlarm, editAlarmDates, editAlarmLabel, editAlarmMode, editAlarmRotative, editAlarmTime, editingAlarmId, findAlarmSlotConflict, formatBRL, getFinanceCategoriesList, getOrUnlockFxAudioCtx, newAlarmDates, newAlarmLabel, newAlarmMode, newAlarmRotative, newAlarmTime, newAlarmWeekA, newAlarmWeekB, redConflictCard, renderRedConflictCard, saveEditedAlarm, setActiveTab, setAlarmSubTab, setCdCustomMin, setCdCustomSec, setCdDurationSec, setCdEndsAt, setCdRemainingMs, setCdRunning, setCdSoundEnabled, setEditAlarmDates, setEditAlarmLabel, setEditAlarmMode, setEditAlarmRotative, setEditAlarmTime, setEditingAlarmId, setFinanceMonthFilter, setNewAlarmDates, setNewAlarmLabel, setNewAlarmMode, setNewAlarmRotative, setNewAlarmTime, setNewAlarmWeekA, setNewAlarmWeekB, setRedConflictCard, setShowAddAlarm, setShowRotativeAlarmHelp, setState, setSwElapsedMs, setSwLaps, setSwRunning, setSwStartedAt, setTasksSectionMode, setTodaySubTab, setTodoAreaFilter, setTodoPriorityFilter, setTodoSearchQuery, setTodoViewFilter, showAddAlarm, showRotativeAlarmHelp, startEditingAlarm, startEditingFinanceEntry, startEditingTodo, state, swElapsedMs, swLaps, swRunning, swStartedAt, syncCountdownSystemNotifications, syncStopwatchSystemNotification, toggleAlarm, toggleAlarmDay, toggleAlarmRotativeDirect, toggleDateInList, triggerHaptic, triggerToast }} />}

        {activeTab === 'profile' && <ProfileTab ctx={{ birthDateTextDraft, bmi, bmiGuidance, calorieGoalDraft, baseCalorieGoalSafe, fileInputRef, formatBytesReadable, getBmiLabel, handleAvatarUpload, avatarCrop, handleAvatarReadjust, handleAvatarCropClose, handleAvatarCropConfirm, handleAvatarCropLoadError, handleChangeLockTimeout, handleOpenPermissionTarget, handleSaveAvatarPhoto, handleToggleSecurityLock,
    handleToggleWeightReminder7d, heightDraft, level, permStatus, recalcAutomaticPhaseTargets, recommendedWater, refreshPermissionsStatus, refreshStorageUsage, refreshingPerms, renderPhaseTargetsAndActivityBlock, saveBirthDate, saveCalorieGoalDraft, saveHeightDraft, saveProfileGender, saveWaterGoalDraft, saveWeightDraft, setActiveGame, setBirthDateTextDraft, setCalorieGoalDraft, setGamesOpen, setHeightDraft, setShowAppSettingsPanel, setShowAvatarViewer, setShowBiometricsSection, setShowMacrosHelp, setShowPermissionsDrawer, setState, setWaterGoalDraft, setWeightDraft, showAppSettingsPanel, showAvatarViewer, showBiometricsSection, showMacrosHelp, showPermissionsDrawer, state, storageInfo, storageJustUpdated, triggerToast, waterGoalDraft, weightDraft }} />}
      </main>

      <ActiveSessionMiniBar ctx={{ activeSession, setActiveSession, restActive, restSeconds }} />

      <SharedTextSheet
        onPick={(kind, text) => {
          const title = text.split('\n')[0].slice(0, 80);
          setSelfCareModuleOpen(false);
          setStepsModuleOpen(false);
          setActiveTab('today');
          setTodaySubTab('tasks');
          setTasksSectionMode(kind === 'note' ? 'notes' : 'tasks');
          setTimeout(() => {
            if (kind === 'note') {
              setNoteTitle(title);
              setNoteContent(text);
              setShowNewNoteCard(true);
            } else {
              setTodoTitle(title);
              setShowNewTaskCard(true);
            }
          }, 650);
        }}
      />

      <QuickAddButton
        enabled={state.quickAddEnabled !== false && !(activeSession && !activeSession.minimized)}
        workoutActive={Boolean(activeSession)}
        onPick={(id) => {
          // Primeiro muda de tela; o painel sobe depois.
          const later = (fn) => setTimeout(fn, 650);
          setSelfCareModuleOpen(false);
          setStepsModuleOpen(false);
          if (id === 'water') {
            openTargetRef.current?.({ targetRoute: 'water' });
            later(() => setPendingScrollTarget({ target: 'section-water-log', ts: Date.now() }));
          } else if (id === 'meal') {
            openTargetRef.current?.({ targetRoute: 'calories' });
            later(() => setPendingScrollTarget({ target: 'section-quick-meals', fallback: 'section-meals-today', ts: Date.now() }));
          } else if (id === 'weight') {
            setActiveTab('profile');
            later(() => setShowBiometricsSection(true));
          } else if (id === 'alarm') {
            setActiveTab('alarms');
            setAlarmSubTab('alarms');
            later(() => setShowAddAlarm(true));
          } else {
            setActiveTab('today');
            setTodaySubTab(id === 'finance' ? 'finance' : 'tasks');
            if (id === 'finance') later(() => setShowNewEntryCard(true));
            else {
              setTasksSectionMode(id === 'note' ? 'notes' : 'tasks');
              later(() => (id === 'note' ? setShowNewNoteCard(true) : setShowNewTaskCard(true)));
            }
          }
        }}
      />

      <ActiveSessionScreen ctx={{ state, activeSession, addSetToSessionExercise, cancelActiveWorkoutSession, commitSessionRirDraft, completeActiveWorkoutSession, cycleSessionSetType, saveSessionRest, moveSessionExercise, handleRirDraftChange, inlineRestDraft, inlineRestEditingSetId, removeSetFromSessionExercise, restActive, restDuration, restSeconds, rirDrafts, sessionSetSwipeRef, setActiveSession, setInlineRestDraft, setInlineRestEditingSetId, setRestActive, setRestDuration, setRestSeconds, setShowSessionSetLegend, setState, setSwipedSessionSetId, showSessionSetLegend, skipRestCountdown, startRestCountdown, swipedSessionSetId, toggleSessionSetDone, updateSessionSetField, playWorkoutSoundFx, scheduleHoldNotice, cancelHoldNotice }} />

      <WorkoutCelebrationModal ctx={{ openWorkoutShareModal, workoutLogs: state.workoutLogs, handleSendWorkoutToDiary, setWorkoutCelebration, workoutCelebration }} />

      <BottomNav ctx={{ activeTab, setActiveTab, setPendingScrollTarget, setSelfCareModuleOpen, setStepsModuleOpen, setTodaySubTab }} />
    </div>
  );
}
