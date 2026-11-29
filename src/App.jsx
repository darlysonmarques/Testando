import React, { useState, useEffect, useRef } from 'react';
import { registerPlugin } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import {
  Dumbbell,
  Droplets,
  Footprints,
  AlarmClock,
  User,
  Flame,
  Plus,
  Minus,
  Check,
  RotateCcw,
  Bell,
  BellRing,
  Calendar,
  Camera,
  Sparkles,
  Pause,
  Play,
  Trash2,
  ChevronRight,
  Scale,
  Ruler,
  Clock,
  Zap,
  CheckCircle2,
  Volume2,
  VolumeX,
  Layers,
  Repeat,
  Coffee,
  CupSoda,
  GlassWater,
  Heart,
  Palette
} from 'lucide-react';

const NativeAlarm = registerPlugin('NativeAlarm');

const STORAGE_KEY = 'apexpulse_v4_state';

const DRINK_ICONS = [
  { id: 'water', label: 'Copo de água' },
  { id: 'coffee', label: 'Xícara de café' },
  { id: 'soda', label: 'Refrigerante' },
  { id: 'bottle', label: 'Garrafa' }
];

const COLOR_PALETTE = [
  '#38BDF8',
  '#0284C7',
  '#2DD4BF',
  '#10B981',
  '#A3E635',
  '#FACC15',
  '#FB923C',
  '#F87171',
  '#F472B6',
  '#C084FC',
  '#818CF8',
  '#D97706'
];

const DEFAULT_DRINK_PRESETS = [
  { id: 'pr-1', name: 'Água', amountMl: 200, icon: 'water', color: '#38BDF8', favorite: true },
  { id: 'pr-2', name: 'Água', amountMl: 250, icon: 'water', color: '#0284C7', favorite: true },
  { id: 'pr-3', name: 'Garrafa', amountMl: 500, icon: 'bottle', color: '#2DD4BF', favorite: false },
  { id: 'pr-4', name: 'Café', amountMl: 150, icon: 'coffee', color: '#D97706', favorite: false },
  { id: 'pr-5', name: 'Refrigerante', amountMl: 350, icon: 'soda', color: '#FB7185', favorite: false },
  { id: 'pr-6', name: 'Garrafa Grande', amountMl: 750, icon: 'bottle', color: '#34D399', favorite: false }
];

const DrinkIcon = ({ iconId, className = 'w-5 h-5', color }) => {
  const style = color ? { color } : undefined;
  if (iconId === 'coffee') return <Coffee className={className} style={style} />;
  if (iconId === 'soda') return <CupSoda className={className} style={style} />;
  if (iconId === 'bottle') return <Droplets className={className} style={style} />;
  return <GlassWater className={className} style={style} />;
};

const formatVolumeLabel = (ml) => {
  const n = Number(ml) || 0;
  if (n >= 1000) {
    const liters = n / 1000;
    return (Number.isInteger(liters) ? liters.toFixed(0) : liters.toFixed(1).replace('.', ',')) + ' L';
  }
  return n + ' ml';
};

const createExerciseItem = (name, muscle = 'Geral', weight = 20, reps = 10) => ({
  id: 'ex-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6),
  name,
  muscle,
  sets: [
    {
      id: 's-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6) + '-1',
      type: 'AQ',
      weight: Math.max(5, Math.round(weight * 0.6)),
      reps: 12,
      rir: 3,
      done: false
    },
    {
      id: 's-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6) + '-2',
      type: 'SV',
      weight,
      reps,
      rir: 0,
      done: false
    }
  ]
});

const DEFAULT_ALARMS = [
  {
    id: 'al-1',
    notiId: 1001,
    label: 'Despertar',
    time: '06:30',
    enabled: true,
    rotative: true,
    weekADays: [1],
    weekBDays: [0],
    xpReward: 50
  }
];

const getTodayKey = () => {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return y + '-' + m + '-' + d;
};

const DEFAULT_STATE = {
  xp: 420,
  streak: 5,
  waterGoal: 2500,
  waterDate: getTodayKey(),
  waterLogs: [],
  drinkPresets: DEFAULT_DRINK_PRESETS,
  ringColorMode: 'segments',
  hydrationReminder: {
    enabled: true,
    startTime: '07:00',
    endTime: '21:50',
    intervalHours: 1
  },
  steps: 0,
  stepsGoal: 8000,
  lastStepDate: getTodayKey(),
  lastSensorStepTotal: null,
  sensorActive: false,
  workoutCompletedToday: false,
  userExercises: [],
  routines: [],
  selectedRoutineId: null,
  currentRotationWeek: 'A',
  alarms: DEFAULT_ALARMS,
  profile: {
    name: 'Atleta',
    age: 24,
    height: 170,
    weight: 71.0,
    avatarUrl: '',
    avatarGradient: 'from-emerald-500 to-teal-700'
  }
};

const DAYS_SHORT = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

const AVATAR_GRADIENTS = [
  'from-emerald-500 to-teal-700',
  'from-sky-500 to-indigo-700',
  'from-amber-500 to-orange-700',
  'from-rose-500 to-pink-700',
  'from-violet-500 to-purple-700'
];

const getNextOccurrence = (timeStr, activeDays) => {
  if (!activeDays || activeDays.length === 0) return null;
  const [hours, minutes] = timeStr.split(':').map(Number);
  const now = new Date();

  for (let offset = 0; offset <= 7; offset++) {
    const candidate = new Date(now);
    candidate.setDate(now.getDate() + offset);
    candidate.setHours(hours, minutes, 0, 0);

    if (candidate <= now) continue;
    if (activeDays.includes(candidate.getDay())) {
      return candidate;
    }
  }
  return null;
};

export default function App() {
  const [state, setState] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        const todayKey = getTodayKey();
        const isNewStepDay = parsed.lastStepDate && parsed.lastStepDate !== todayKey;
        const isNewWaterDay = parsed.waterDate && parsed.waterDate !== todayKey;
        const routines = Array.isArray(parsed.routines) ? parsed.routines : [];
        const selectedRoutineId = routines.some((r) => r.id === parsed.selectedRoutineId)
          ? parsed.selectedRoutineId
          : routines[0]?.id || null;

        return {
          ...DEFAULT_STATE,
          ...parsed,
          waterDate: todayKey,
          waterLogs: isNewWaterDay ? [] : Array.isArray(parsed.waterLogs) ? parsed.waterLogs : [],
          drinkPresets:
            Array.isArray(parsed.drinkPresets) && parsed.drinkPresets.length > 0
              ? parsed.drinkPresets
              : DEFAULT_DRINK_PRESETS,
          hydrationReminder: {
            ...DEFAULT_STATE.hydrationReminder,
            ...(parsed.hydrationReminder || {})
          },
          steps: isNewStepDay ? 0 : Number(parsed.steps) || 0,
          lastStepDate: todayKey,
          userExercises: Array.isArray(parsed.userExercises) ? parsed.userExercises : [],
          routines,
          selectedRoutineId,
          alarms: (parsed.alarms || DEFAULT_ALARMS).map((a, idx) => ({
            ...a,
            notiId: a.notiId || 1000 + idx + 1
          }))
        };
      }
    } catch (e) {
      console.error('Erro ao carregar dados:', e);
    }
    return DEFAULT_STATE;
  });

  const [activeTab, setActiveTab] = useState('today');
  const [toast, setToast] = useState(null);
  const [ringingAlarm, setRingingAlarm] = useState(null);
  const [soundMuted, setSoundMuted] = useState(false);

  // Estados da aba Água
  const [showCustomDrinkForm, setShowCustomDrinkForm] = useState(false);
  const [customDrinkName, setCustomDrinkName] = useState('');
  const [customDrinkMl, setCustomDrinkMl] = useState(300);
  const [customDrinkIcon, setCustomDrinkIcon] = useState('water');
  const [customDrinkColor, setCustomDrinkColor] = useState('#38BDF8');
  const [showReminderConfig, setShowReminderConfig] = useState(false);
  const [onlyFavorites, setOnlyFavorites] = useState(false);

  const [restSeconds, setRestSeconds] = useState(90);
  const [restDuration, setRestDuration] = useState(90);
  const [restActive, setRestActive] = useState(false);

  const [showNewRoutineModal, setShowNewRoutineModal] = useState(false);
  const [newRoutineName, setNewRoutineName] = useState('');
  const [newRoutineFocus, setNewRoutineFocus] = useState('');
  const [selectedUserExerciseIds, setSelectedUserExerciseIds] = useState([]);

  const [createExName, setCreateExName] = useState('');
  const [createExMuscle, setCreateExMuscle] = useState('');
  const [createExWeight, setCreateExWeight] = useState(20);
  const [createExReps, setCreateExReps] = useState(10);

  const [showExercisePicker, setShowExercisePicker] = useState(false);
  const [customExName, setCustomExName] = useState('');
  const [customExMuscle, setCustomExMuscle] = useState('');
  const [customExWeight, setCustomExWeight] = useState(20);
  const [customExReps, setCustomExReps] = useState(10);

  const [showAddAlarm, setShowAddAlarm] = useState(false);
  const [newAlarmLabel, setNewAlarmLabel] = useState('');
  const [newAlarmTime, setNewAlarmTime] = useState('07:00');
  const [newAlarmRotative, setNewAlarmRotative] = useState(true);
  const [newAlarmWeekA, setNewAlarmWeekA] = useState([1]);
  const [newAlarmWeekB, setNewAlarmWeekB] = useState([0]);
  const [editingAlarmId, setEditingAlarmId] = useState(null);
  const [editAlarmTime, setEditAlarmTime] = useState('07:00');
  const [editAlarmLabel, setEditAlarmLabel] = useState('');
  const [editAlarmRotative, setEditAlarmRotative] = useState(false);

  const fileInputRef = useRef(null);
  const audioCtxRef = useRef(null);
  const alarmIntervalRef = useRef(null);
  const lastAccelPeakRef = useRef(0);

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
      } catch (e) {}
    }
  };

  const applyMuteState = async (muted) => {
    setSoundMuted(muted);
    if (isNativeAndroid()) {
      try {
        await NativeAlarm.setMuted({ muted });
      } catch (e) {}
    } else {
      if (muted) {
        stopWebAudioLoop();
      } else {
        playBeepPattern();
      }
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
        const freqs = [880, 1174.66];
        freqs.forEach((freq, idx) => {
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

  const triggerToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2800);
  };

  const addXp = (amount, reason) => {
    setState((prev) => ({ ...prev, xp: prev.xp + amount }));
    triggerToast('+' + amount + ' XP • ' + reason);
  };

  // Sensor de passos offline e econômico
  useEffect(() => {
    let pollTimer = null;

    const handleSensorDelta = (delta) => {
      if (!delta || delta <= 0) return;
      const todayKey = getTodayKey();
      setState((prev) => {
        const baseSteps = prev.lastStepDate === todayKey ? prev.steps : 0;
        const nextSteps = baseSteps + delta;
        const hitGoalNow = baseSteps < prev.stepsGoal && nextSteps >= prev.stepsGoal;
        if (hitGoalNow) {
          setTimeout(() => addXp(120, 'Meta diária de passos!'), 150);
        }
        return {
          ...prev,
          steps: nextSteps,
          lastStepDate: todayKey,
          sensorActive: true
        };
      });
    };

    const startNativeStepSensor = async () => {
      if (!isNativeAndroid()) return false;
      try {
        const status = await NativeAlarm.startStepSensor();
        if (status && status.available) {
          setState((prev) => ({ ...prev, sensorActive: true }));
          const checkNativeSteps = async () => {
            try {
              const res = await NativeAlarm.getSensorSteps();
              if (res && typeof res.counterTotal === 'number' && res.counterTotal >= 0) {
                setState((prev) => {
                  const todayKey = getTodayKey();
                  const currentDaySteps = prev.lastStepDate === todayKey ? prev.steps : 0;
                  let added = 0;
                  if (prev.lastSensorStepTotal !== null && res.counterTotal >= prev.lastSensorStepTotal) {
                    added = res.counterTotal - prev.lastSensorStepTotal;
                  }
                  const nextSteps = currentDaySteps + added;
                  const hitGoalNow =
                    added > 0 && currentDaySteps < prev.stepsGoal && nextSteps >= prev.stepsGoal;
                  if (hitGoalNow) {
                    setTimeout(() => addXp(120, 'Meta diária de passos!'), 150);
                  }
                  return {
                    ...prev,
                    steps: nextSteps,
                    lastStepDate: todayKey,
                    lastSensorStepTotal: res.counterTotal,
                    sensorActive: true
                  };
                });
              }
            } catch (e) {}
          };
          checkNativeSteps();
          pollTimer = setInterval(checkNativeSteps, 4000);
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
        const mag = Math.sqrt(
          (acc.x || 0) * (acc.x || 0) +
            (acc.y || 0) * (acc.y || 0) +
            (acc.z || 0) * (acc.z || 0)
        );
        const now = Date.now();
        if (mag > 12.6 && now - lastAccelPeakRef.current > 360) {
          lastAccelPeakRef.current = now;
          handleSensorDelta(1);
        }
      };
      window.addEventListener('devicemotion', onMotion, { passive: true });
      motionListener = () => window.removeEventListener('devicemotion', onMotion);
    };

    startNativeStepSensor().then((nativeStarted) => {
      if (!nativeStarted) {
        startWebMotionFallback();
      }
    });

    return () => {
      if (pollTimer) clearInterval(pollTimer);
      if (motionListener) motionListener();
    };
  }, []);

  useEffect(() => {
    if (!ringingAlarm) {
      stopWebAudioLoop();
      return;
    }
    if (!isNativeAndroid()) {
      if (!soundMuted) {
        playBeepPattern();
      } else {
        stopWebAudioLoop();
      }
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
        if (res && res.ringing) {
          setSoundMuted(Boolean(res.muted));
          setRingingAlarm({
            id: res.alarmId || 'native',
            label: res.title || '',
            time: res.time || '',
            xpReward: 50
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
          name: 'Lembretes de Hidratação',
          description: 'Lembretes periódicos para beber água ao longo do dia',
          importance: 4,
          visibility: 1,
          vibration: true
        });

        const perm = await LocalNotifications.checkPermissions();
        if (perm.display !== 'granted') {
          await LocalNotifications.requestPermissions();
        }
      } catch (e) {
        console.error('Erro ao configurar notificações nativas:', e);
      }
    };

    setupNativeNotifications();

    const listenerPromise = LocalNotifications.addListener('localNotificationReceived', (notif) => {
      if (notif.extra?.type === 'hydration') {
        triggerToast('Hora de se hidratar! Registre sua bebida na aba Água.');
        return;
      }
      const alarmId = notif.extra?.alarmId;
      const found = state.alarms.find((a) => a.id === alarmId);
      setSoundMuted(false);
      setRingingAlarm(
        found || {
          id: alarmId || 'native',
          label: notif.body || '',
          time: notif.extra?.time || '',
          xpReward: 50
        }
      );
    });

    return () => {
      listenerPromise.then((l) => l.remove()).catch(() => {});
    };
  }, []);

  // Agenda notificações de lembrete de hidratação no intervalo configurado
  useEffect(() => {
    const syncHydrationNotifications = async () => {
      try {
        if (!isNativeAndroid()) return;
        const { enabled, startTime, endTime, intervalHours } = state.hydrationReminder;
        const baseIds = Array.from({ length: 24 }, (_, idx) => ({ id: 5000 + idx }));
        await LocalNotifications.cancel({ notifications: baseIds }).catch(() => {});

        if (!enabled) return;

        const [sh, sm] = (startTime || '07:00').split(':').map(Number);
        const [eh, em] = (endTime || '21:50').split(':').map(Number);
        const stepMinutes = Math.max(30, Math.round((Number(intervalHours) || 1) * 60));

        const startMins = sh * 60 + sm;
        const endMins = eh * 60 + em;
        if (endMins < startMins) return;

        const now = new Date();
        const notifications = [];
        let index = 0;

        for (let m = startMins; m <= endMins && index < 24; m += stepMinutes) {
          const candidate = new Date(now);
          candidate.setHours(Math.floor(m / 60), m % 60, 0, 0);
          if (candidate <= now) {
            candidate.setDate(candidate.getDate() + 1);
          }
          notifications.push({
            id: 5000 + index,
            title: 'ApexPulse • Hidratação',
            body: 'Hora de beber água e manter a meta do dia.',
            schedule: { at: candidate },
            channelId: 'apexpulse_hydration',
            extra: { type: 'hydration' }
          });
          index += 1;
        }

        if (notifications.length > 0) {
          await LocalNotifications.schedule({ notifications });
        }
      } catch (e) {
        console.error('Erro ao agendar lembretes de hidratação:', e);
      }
    };

    syncHydrationNotifications();
  }, [state.hydrationReminder]);

  useEffect(
