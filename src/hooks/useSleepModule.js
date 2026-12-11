import { useState } from 'react';
import { DEFAULT_STATE } from '../data/defaultState';
import { getTodayKey } from '../utils/dates';

export function computeSleepMinutes(bedStr, wakeStr) {
  const mb = String(bedStr || '').match(/^(\d{1,2}):(\d{2})$/);
  const mw = String(wakeStr || '').match(/^(\d{1,2}):(\d{2})$/);
  if (!mb || !mw) return 480;
  const bMin = Number(mb[1]) * 60 + Number(mb[2]);
  const wMin = Number(mw[1]) * 60 + Number(mw[2]);
  let diff = wMin - bMin;
  if (diff <= 0) diff += 1440;
  return Math.max(15, Math.min(1440, diff));
}

export function formatSleepMinutes(totalMin) {
  const m = Math.max(0, Math.round(Number(totalMin) || 0));
  const h = Math.floor(m / 60);
  const rem = m % 60;
  return `${h}h${String(rem).padStart(2, '0')}m`;
}

export function computeSleepScore(log, targetMin = 480) {
  if (!log) return 0;
  const safeTarget = Math.max(60, Number(targetMin) || 480);
  const mins = Math.max(0, Number(log.durationMinutes || 0));
  const durationPts = Math.min(50, Math.round((mins / safeTarget) * 50));
  const qualityMap = { excelente: 20, boa: 15, regular: 10, ruim: 4 };
  const qualityPts = qualityMap[log.quality] ?? 15;
  const checks = log.hygieneChecks || {};
  const hygienePts =
    (checks.idealBedtime ? 10 : 0) +
    (checks.wokeWithAlarm ? 10 : 0) +
    (checks.consistentSchedule ? 10 : 0);
  return Math.max(0, Math.min(100, durationPts + qualityPts + hygienePts));
}

export function subtractMinutesHHMM(hhmm, minusMin) {
  const m = String(hhmm || '').match(/^(\d{2}):(\d{2})$/);
  if (!m) return '22:30';
  const total = (((Number(m[1]) * 60 + Number(m[2]) - minusMin) % 1440) + 1440) % 1440;
  return String(Math.floor(total / 60)).padStart(2, '0') + ':' + String(total % 60).padStart(2, '0');
}

export function useSleepModule({ state, setState, triggerToast }) {
  const [showSleepPanel, setShowSleepPanel] = useState(false);
  const [sleepSubTab, setSleepSubTab] = useState('overview');
  const [sleepDateDraft, setSleepDateDraft] = useState(() => getTodayKey());
  const [sleepBedTimeDraft, setSleepBedTimeDraft] = useState('23:00');
  const [sleepWakeTimeDraft, setSleepWakeTimeDraft] = useState('07:00');
  const [sleepQualityDraft, setSleepQualityDraft] = useState('boa');
  const [sleepNoteDraft, setSleepNoteDraft] = useState('');
  const [sleepHygieneDraft, setSleepHygieneDraft] = useState({
    idealBedtime: true,
    wokeWithAlarm: true,
    consistentSchedule: true
  });
  const [showSleepLegend, setShowSleepLegend] = useState(false);
  const [sleepAlarmPickerOpen, setSleepAlarmPickerOpen] = useState(false);
  const [sleepCalendarMonth, setSleepCalendarMonth] = useState(() => {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() };
  });
  const [sleepSelectedDateKey, setSleepSelectedDateKey] = useState(() => getTodayKey());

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

  return {
    showSleepPanel,
    setShowSleepPanel,
    sleepSubTab,
    setSleepSubTab,
    sleepDateDraft,
    setSleepDateDraft,
    sleepBedTimeDraft,
    setSleepBedTimeDraft,
    sleepWakeTimeDraft,
    setSleepWakeTimeDraft,
    sleepQualityDraft,
    setSleepQualityDraft,
    sleepNoteDraft,
    setSleepNoteDraft,
    sleepHygieneDraft,
    setSleepHygieneDraft,
    showSleepLegend,
    setShowSleepLegend,
    sleepAlarmPickerOpen,
    setSleepAlarmPickerOpen,
    sleepCalendarMonth,
    setSleepCalendarMonth,
    sleepSelectedDateKey,
    setSleepSelectedDateKey,
    computeSleepMinutes,
    formatSleepMinutes,
    computeSleepScore,
    subtractMinutesHHMM,
    handleSyncSleepWithAlarms,
    handleFillWakeTimeFromAlarm,
    handleOpenSleepDayInCalendar,
    handleEditSleepLog,
    handleSaveSleepLog,
    handleDeleteSleepLog
  };
}
