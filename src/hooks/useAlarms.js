import { useState, useEffect } from 'react';
import { isNativeAndroid } from '../utils/device.js';
import { getNextAlarmOccurrence } from '../utils/alarms.js';
import { getFinanceNextTriggerMillis } from '../utils/financeHelpers.js';
import { NativeAlarm } from '../native.js';
import { getTodayKey } from '../utils/dates.js';
import { uniqueNotiId } from '../ids.js';

/**
 * Alarmes: criar, editar, ligar/desligar, dias da semana e agendamento nativo.
 */
export function useAlarms({ findAlarmSlotConflict, formatBRL, setRedConflictCard, setState, state, triggerToast }) {
  const [showRotativeAlarmHelp, setShowRotativeAlarmHelp] = useState(false);

  const [showAddAlarm, setShowAddAlarm] = useState(false);
  const [alarmSubTab, setAlarmSubTab] = useState('alarms');

  const [newAlarmLabel, setNewAlarmLabel] = useState('');
  const [newAlarmTime, setNewAlarmTime] = useState('07:00');
  const [newAlarmMode, setNewAlarmMode] = useState('weekly');
  const [newAlarmRotative, setNewAlarmRotative] = useState(true);
  const [newAlarmWeekA, setNewAlarmWeekA] = useState([1]);
  const [newAlarmWeekB, setNewAlarmWeekB] = useState([0]);
  const [newAlarmDates, setNewAlarmDates] = useState([]);

  const [newAlarmChallenge, setNewAlarmChallenge] = useState(false);
  const [editAlarmChallenge, setEditAlarmChallenge] = useState(false);
  const [newAlarmRamp, setNewAlarmRamp] = useState(false);
  const [editAlarmRamp, setEditAlarmRamp] = useState(false);

  const [editingAlarmId, setEditingAlarmId] = useState(null);
  const [editAlarmTime, setEditAlarmTime] = useState('07:00');
  const [editAlarmLabel, setEditAlarmLabel] = useState('');
  const [editAlarmMode, setEditAlarmMode] = useState('weekly');
  const [editAlarmRotative, setEditAlarmRotative] = useState(false);
  const [editAlarmDates, setEditAlarmDates] = useState([]);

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
          alarms: scheduledList,
          // Inclui os desligados: um alarme de uma vez só ainda pode estar tocando ou adiado.
          challengeIds: state.alarms.filter((a) => a.dismissChallenge && !a.linkedTodoId).map((a) => a.id),
          rampIds: state.alarms.filter((a) => a.volumeRamp && !a.linkedTodoId).map((a) => a.id)
        });
      } catch (e) {
        console.error('Erro ao sincronizar AlarmManager nativo:', e);
      }
    };

    syncNativeAlarms();
  }, [state.alarms, state.todos, state.finances?.entries, state.currentRotationWeek]);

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

  const startEditingAlarm = (al) => {
    setEditingAlarmId(al.id);
    setEditAlarmTime(al.time);
    setEditAlarmChallenge(Boolean(al.dismissChallenge));
    setEditAlarmRamp(Boolean(al.volumeRamp));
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
              specificDates: editAlarmDates,
              dismissChallenge: editAlarmChallenge,
              volumeRamp: editAlarmRamp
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
      xpReward: 50,
      dismissChallenge: newAlarmChallenge,
      volumeRamp: newAlarmRamp
    };
    setState((prev) => ({ ...prev, alarms: [...prev.alarms, alarm] }));
    setNewAlarmLabel('');
    setNewAlarmDates([]);
    setNewAlarmChallenge(false);
    setNewAlarmRamp(false);
    setShowAddAlarm(false);
    triggerToast('Alarme criado e agendado');
  };

  const deleteAlarm = (id) => {
    setState((prev) => ({
      ...prev,
      alarms: prev.alarms.filter((a) => a.id !== id)
    }));
  };

  return {
    showRotativeAlarmHelp,
    setShowRotativeAlarmHelp,
    showAddAlarm,
    setShowAddAlarm,
    alarmSubTab,
    setAlarmSubTab,
    newAlarmChallenge,
    setNewAlarmChallenge,
    editAlarmChallenge,
    setEditAlarmChallenge,
    newAlarmRamp,
    setNewAlarmRamp,
    editAlarmRamp,
    setEditAlarmRamp,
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
  };
}
