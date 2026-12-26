import { computeCalculatedPhaseTargets } from '../utils/nutrition.js';
import { getTodayKey } from '../utils/dates.js';
import { DEFAULT_STUDIES_STATE } from '../studies/studyMigration.js';
import { DEFAULT_DRINK_PRESETS, DEFAULT_REST_PRESETS } from './constants.js';
import { DEFAULT_MEAL_PRESETS } from './defaultMealPresets.js';

export const DEFAULT_ALARMS = [
  {
    id: 'al-1',
    notiId: 1001,
    label: 'Despertar',
    time: '06:30',
    enabled: false,
    scheduleMode: 'weekly',
    rotative: true,
    weekADays: [1],
    weekBDays: [0],
    specificDates: [],
    xpReward: 50
  }
];

export const INITIAL_PHASE_TARGETS = computeCalculatedPhaseTargets({
  weightKg: 68.0,
  heightCm: 171,
  age: 21,
  workoutFreq: 'high',
  cardioFreq: 'light',
  metabolismRate: 'normal'
});

export const DEFAULT_STATE = {
  xp: 0,
  streak: 0,
  waterGoal: 2380,
  waterDate: getTodayKey(),
  waterLogs: [],
  drinkPresets: DEFAULT_DRINK_PRESETS,
  ringColorMode: 'segments',
  calorieGoal: INITIAL_PHASE_TARGETS.maintenance,
  caloriePhase: 'maintenance',
  workoutFreq: 'high',
  cardioFreq: 'light',
  metabolismRate: 'normal',
  phaseCalorieTargets: INITIAL_PHASE_TARGETS,
  customPhaseOverrides: {
    cutting: false,
    maintenance: false,
    bulking: false
  },
  calorieDate: getTodayKey(),
  calorieLogs: [],
  mealPresets: DEFAULT_MEAL_PRESETS,
  mealPresetsSeedV2: true,
  mealUsage: [],
  lastDayMeals: null,
  customFoods100g: [],
  calorieRingColorMode: 'segments',
  hydrationReminder: {
    enabled: true,
    mode: 'interval',
    startTime: '07:00',
    endTime: '21:50',
    intervalMinutes: 60,
    customTimes: ['08:00', '11:00', '14:30', '18:00', '21:00'],
    snoozeUntilMillis: 0
  },
  ambientSound: {
    enabled: false,
    soundId: 'white',
    volumeLevel: 2,
    stopTime: '',
    stopAtMillis: 0
  },
  restPresets: DEFAULT_REST_PRESETS,
  restDefaultSeconds: 90,
  steps: 0,
  stepsGoal: 8000,
  lastStepDate: getTodayKey(),
  lastSensorStepTotal: null,
  sensorActive: false,
  stepsHistory: {},
  stepsManual: {},
  stepsHealth: {},
  healthWorkouts: [],
  stepsCleanupV1: true,
  workoutCompletedToday: false,
  workoutCount: 0,
  exerciseHistory: {},
  workoutLogs: [],
  cardioLogs: [],
  cardioTemplates: [],
  activeCardioSession: null,
  adjustCalorieWithActiveBurn: false,
  macroTargetOverrides: { protein: null, carbs: null, fat: null },
  userExercises: [],
  routines: [],
  selectedRoutineId: null,
  currentRotationWeek: 'A',
  rotationAnchor: '',
  workoutPlan: { mode: 'week', steps: [], pos: 0 },
  alarms: DEFAULT_ALARMS,
  onboardingCompleted: false,
  todos: [],
  notes: [],
  recordings: [],
  securityLock: {
    enabled: false,
    timeoutSeconds: 60
  },
  finances: {
    totalBalance: 0,
    entries: []
  },
  subscriptions: [],
  subscriptionsIncludeInMonth: true,
  supplements: [],
  supplementLogs: {},
  calendarEvents: [],
  selfCareItems: [],
  selfCareProducts: [],
  selfCareLogs: {},
  selfCareStepLogs: {},
  selfCareGroomItems: [],
  selfCareGroomLogs: {},
  intermittentFasting: {
    enabled: false,
    protocol: '16:8',
    customFastHours: 16,
    isFasting: false,
    startedAt: null,
    targetEndAt: null,
    completedDates: [],
    autoEnabled: false,
    autoStartTime: '20:00',
    autoEndTime: '12:00',
    autoDays: [1, 2, 3, 4, 5, 6, 0],
    autoLastStartKey: '',
    autoLastEndKey: ''
  },
  freeMeal: {
    enabled: false,
    days: [6],
    mealType: 'jantar',
    time: '19:00',
    notify: true,
    notifyMode: 'notification',
    remindEve: false,
    weeklyLimit: 2,
    doneDates: []
  },
  pendingSnoozes: {},
  diaryEntries: [],
  dayTotals: {},
  weightLog: [],
  bodyMeasures: [],
  weightReminder7d: {
    enabled: false,
    lastUpdatedAt: null,
    nextReminderAt: null
  },
  sleepTracker: {
    targetHours: 8,
    targetBedtime: '23:00',
    targetWakeTime: '07:00',
    bedtimeWarningMinutes: 30,
    logs: []
  },
  // Legado: o Modo Descanso foi removido da interface. O campo é mantido apenas
  // para não quebrar a restauração de backups antigos.
  restMode: {
    enabled: false,
    wakeTime: '07:00',
    alarmSyncEnabled: true,
    linkedAlarmId: 'al-1',
    bedtimeWarningEnabled: true,
    bedtimeWarningMinutes: 20,
    ambientSoundId: 'white',
    ambientVolumeLevel: 2,
    autoStopEnabled: true,
    autoStopMinutes: 45,
    autoStopTime: '',
    nightSelfCareId: '',
    silentRemindersEnabled: true,
    dndRequested: false
  },
  profile: {
    name: 'Atleta',
    age: 21,
    birthDate: '',
    birthDateUserSet: false,
    gender: 'male',
    height: 171,
    weight: 68.0,
    weightUserSet: false, // 68 kg é só exemplo até a pessoa informar o peso
    avatarUrl: '',
    avatarOriginalUrl: '',
    avatarGradient: 'from-emerald-500 to-teal-700'
  },
  studies: DEFAULT_STUDIES_STATE
};
