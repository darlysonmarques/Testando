import { DEFAULT_STATE } from '../data/defaultState.js';
import { getTodayKey } from '../utils/dates.js';

export function useSleep({
  setState,
  sleepDateDraft,
  sleepBedTimeDraft,
  sleepWakeTimeDraft,
  sleepQualityDraft,
  sleepNoteDraft,
  sleepHygieneDraft,
  setSleepNoteDraft,
  setSleepSelectedDateKey,
  setSleepCalendarMonth,
  computeSleepMinutes,
  formatSleepMinutes,
  triggerToast
}) {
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
    handleSaveSleepLog,
    handleDeleteSleepLog
  };
}
