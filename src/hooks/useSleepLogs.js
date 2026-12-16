import { DEFAULT_STATE } from '../data/defaultState.js';
import { computeSleepMinutes, subtractMinutesHHMM } from '../utils/timeMath.js';
import { formatSleepMinutes } from '../utils/formatters.js';
import { getTodayKey } from '../utils/dates.js';
import { flashAndScroll } from '../utils/flash.js';

/**
 * Registros de sono: sincronizar com alarmes, abrir no calendário, editar, salvar e excluir.
 */
export function useSleepLogs(ctx) {
  const {
    findAlarmSlotConflict,
    setRedConflictCard,
    setSleepAlarmPickerOpen,
    setSleepBedTimeDraft,
    setSleepCalendarMonth,
    setSleepDateDraft,
    setSleepHygieneDraft,
    setSleepNoteDraft,
    setSleepQualityDraft,
    setSleepSelectedDateKey,
    setSleepSubTab,
    setSleepWakeTimeDraft,
    setState,
    sleepBedTimeDraft,
    sleepDateDraft,
    sleepHygieneDraft,
    sleepNoteDraft,
    sleepQualityDraft,
    sleepWakeTimeDraft,
    state,
    triggerToast
  } = ctx;

  const handleSyncSleepWithAlarms = (opts = {}) => {
    const quiet = Boolean(opts && opts.quiet === true);
    const sleepData = state.sleepTracker || DEFAULT_STATE.sleepTracker;
    const wakeTime = sleepData.targetWakeTime || '07:00';
    const warnMin = Math.max(5, Math.min(120, Number(sleepData.bedtimeWarningMinutes) || 30));
    const bedPrepTime = subtractMinutesHHMM(sleepData.targetBedtime || '23:00', warnMin);
    // Não mexe em alarmes seus: só avisa se existir outro alarme de acordar ativo.
    const otherWake = (Array.isArray(state.alarms) ? state.alarms : []).find(
      (a) => a && !a.sleepSyncRole && a.enabled && /despertar|acordar/i.test(String(a.label || ''))
    );
    // Mesmo aviso de conflito do resto do app: se algum dos dois horários já está
    // ocupado por outro alarme/tarefa/conta, nada é criado.
    if (typeof findAlarmSlotConflict === 'function') {
      const slots = [
        { role: 'wake', time: wakeTime },
        { role: 'bedtime', time: bedPrepTime }
      ];
      for (const slot of slots) {
        const own = (Array.isArray(state.alarms) ? state.alarms : []).find(
          (a) => a && a.sleepSyncRole === slot.role
        );
        const conflict = findAlarmSlotConflict({
          dateKey: getTodayKey(),
          timeHHMM: slot.time,
          weekType: state.currentRotationWeek,
          alarmsList: state.alarms,
          todosList: state.todos,
          financesEntries: state.finances?.entries || [],
          ignoreAlarmId: own ? own.id : null
        });
        if (conflict) {
          if (typeof setRedConflictCard === 'function') setRedConflictCard({ ...conflict, fromSleep: true });
          return null;
        }
      }
      if (typeof setRedConflictCard === 'function') setRedConflictCard(null);
    }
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
    if (!quiet) {
      const warn = otherWake ? ` Atenção: "${otherWake.label}" (${otherWake.time}) também está ativo.` : '';
      triggerToast(`Alarmes criados: dormir ${bedPrepTime} e acordar ${wakeTime}.${warn}`);
    }
    return { wakeTime, bedPrepTime, otherWake: otherWake || null };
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
    // Feedback: leva ao Histórico no dia salvo e destaca o card do dia.
    setSleepSubTab('history');
    flashAndScroll('sleep-selected-day', { delayMs: 260 });
    triggerToast(`Sono registrado (${formatSleepMinutes(durMin)})`);
  };

  const handleDeleteSleepLog = (id) => {
    const sleepLogsNow = Array.isArray((state.sleepTracker || DEFAULT_STATE.sleepTracker).logs)
      ? (state.sleepTracker || DEFAULT_STATE.sleepTracker).logs
      : [];
    const removedIdx = sleepLogsNow.findIndex((l) => l.id === id);
    const removedLog = removedIdx >= 0 ? sleepLogsNow[removedIdx] : null;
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
    if (!removedLog) {
      triggerToast('Registro de sono removido');
      return;
    }
    triggerToast('Registro de sono removido', {
      action: {
        label: 'Desfazer',
        onClick: () => {
          setState((prev) => {
            const curSleep = prev.sleepTracker || DEFAULT_STATE.sleepTracker;
            const cur = Array.isArray(curSleep.logs) ? curSleep.logs : [];
            // não restaura se já existe outro registro no mesmo dia
            if (cur.some((l) => l.id === removedLog.id || l.dateKey === removedLog.dateKey)) return prev;
            const next = [...cur];
            next.splice(Math.min(removedIdx, next.length), 0, removedLog);
            return { ...prev, sleepTracker: { ...curSleep, logs: next } };
          });
        }
      }
    });
  };


  return {
    handleSyncSleepWithAlarms,
    handleFillWakeTimeFromAlarm,
    handleOpenSleepDayInCalendar,
    handleEditSleepLog,
    handleSaveSleepLog,
    handleDeleteSleepLog
  };
}
