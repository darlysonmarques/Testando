import { useEffect } from 'react';
import { logSoft } from '../log.js';
import { randSuffix } from '../ids.js';
import { getTodayKey } from '../utils/dates.js';
import { NativeAlarm } from '../native.js';
import { buildLinkedAlarmForTodo, getNextRecurringDateKey } from '../utils/todoHelpers.js';
import { isNativeAndroid } from '../utils/device.js';

/**
 * Alarme tocando: sirene/vibração no web, leitura do alarme ativo vindo do nativo, silenciar e dispensar o alarme.
 */
export function useAlarmRinging({ addXp, alarmIntervalRef, dismissedAlarmKeyRef, latestStateRef, playBeepPattern, ringingAlarm, setDismissedAlarmKey, setRingingAlarm, setSoundMuted, setState, soundMuted, stopWebAudioLoop }) {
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

  return { dismissAlarmCompletely, applyMuteState };
}
