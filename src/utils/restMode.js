import { formatIsoDateKey, parseLocalDateKey } from './dates.js';

const TIME_RE = /^([01]\d|2[0-3]):([0-5]\d)$/;

export const normalizeTimeHHMM = (val, fallback = '07:00') => {
  if (typeof val === 'string' && TIME_RE.test(val.trim())) {
    return val.trim();
  }
  return fallback;
};

export const computeStopAtMillisFromRestMode = (restMode, nowMillis = Date.now()) => {
  if (!restMode || !restMode.autoStopEnabled) return 0;
  const base = new Date(nowMillis);

  if (typeof restMode.autoStopTime === 'string' && TIME_RE.test(restMode.autoStopTime.trim())) {
    const [hh, mm] = restMode.autoStopTime.trim().split(':').map(Number);
    const candidate = new Date(base);
    candidate.setHours(hh, mm, 0, 0);
    if (candidate.getTime() <= nowMillis) {
      candidate.setDate(candidate.getDate() + 1);
    }
    return candidate.getTime();
  }

  const mins = Math.max(5, Math.min(480, Number(restMode.autoStopMinutes) || 45));
  return nowMillis + mins * 60000;
};

export const buildRestModeSummary = (state, nowMillis = Date.now()) => {
  const rm = state?.restMode && typeof state.restMode === 'object' ? state.restMode : {};
  const alarms = Array.isArray(state?.alarms) ? state.alarms : [];
  const selfCareItems = Array.isArray(state?.selfCareItems) ? state.selfCareItems : [];
  const sleepTracker = state?.sleepTracker && typeof state.sleepTracker === 'object' ? state.sleepTracker : {};

  const wakeTime = normalizeTimeHHMM(
    rm.wakeTime || sleepTracker.targetWakeTime || '07:00',
    '07:00'
  );
  const targetBedtime = normalizeTimeHHMM(
    sleepTracker.targetBedtime || '23:00',
    '23:00'
  );

  const linkedAlarm =
    alarms.find((a) => a && a.id === rm.linkedAlarmId) ||
    alarms.find((a) => a && /despertar|acordar/i.test(String(a.label || ''))) ||
    alarms[0] ||
    null;

  const selectedNightRoutine =
    selfCareItems.find((it) => it && it.id === rm.nightSelfCareId) ||
    selfCareItems.find((it) => it && (it.period === 'night' || it.period === 'evening')) ||
    null;

  const stopAtMillis = Number(state?.ambientSound?.stopAtMillis || 0);
  const remainingAudioMin =
    stopAtMillis > nowMillis ? Math.max(1, Math.ceil((stopAtMillis - nowMillis) / 60000)) : 0;

  return {
    enabled: Boolean(rm.enabled),
    wakeTime,
    targetBedtime,
    alarmSyncEnabled: rm.alarmSyncEnabled !== false,
    linkedAlarm,
    bedtimeWarningEnabled: rm.bedtimeWarningEnabled !== false,
    bedtimeWarningMinutes: Math.max(5, Math.min(120, Number(rm.bedtimeWarningMinutes) || 20)),
    ambientSoundId: rm.ambientSoundId || state?.ambientSound?.soundId || 'white',
    ambientVolumeLevel: Math.max(1, Math.min(5, Number(rm.ambientVolumeLevel ?? state?.ambientSound?.volumeLevel) || 2)),
    autoStopEnabled: rm.autoStopEnabled !== false,
    autoStopMinutes: Math.max(5, Math.min(480, Number(rm.autoStopMinutes) || 45)),
    autoStopTime: typeof rm.autoStopTime === 'string' ? rm.autoStopTime : '',
    remainingAudioMin,
    nightSelfCareItems: selfCareItems,
    selectedNightRoutine,
    silentRemindersEnabled: rm.silentRemindersEnabled !== false,
    dndRequested: Boolean(rm.dndRequested)
  };
};

export const buildTodayDateKey = (nowDate = new Date()) => {
  const base = parseLocalDateKey(formatIsoDateKey(nowDate.getFullYear(), nowDate.getMonth(), nowDate.getDate()));
  if (!base) return '';
  return formatIsoDateKey(base.getFullYear(), base.getMonth(), base.getDate());
};
