import { uniqueNotiId } from '../ids.js';
import { getTodayKey } from './dates.js';
import { buildLinkedAlarmForTodo } from './todoHelpers.js';
import { getFinanceAlarmTriggerDateKey } from './financeHelpers.js';

const TIME_RE = /^\d{2}:\d{2}$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

// Data (AAAA-MM-DD) em que o alarme da tarefa vai tocar. Sem data, é hoje.
export const getTaskAlarmDateKey = (todo, todayKey = getTodayKey()) =>
  DATE_RE.test(String(todo?.dueDate || '')) ? todo.dueDate : todayKey;

// Data em que o alarme da despesa vai tocar (considera "1 dia antes").
export const getFinanceAlarmDateKey = (entry, todayKey = getTodayKey()) =>
  getFinanceAlarmTriggerDateKey(entry, entry?.dueDate || entry?.date || todayKey);

// Valida o horário digitado. Devolve '' se estiver ok, ou a mensagem de erro.
export const validateTaskQuickEdit = ({ time, date, alarmEnabled }, nowMillis = Date.now()) => {
  const cleanTime = String(time || '').trim();
  if (alarmEnabled && !TIME_RE.test(cleanTime)) return 'Defina uma hora para ativar o alarme';
  if (alarmEnabled) {
    const key = DATE_RE.test(String(date || '')) ? date : getTodayKey(new Date(nowMillis));
    const [y, m, d] = key.split('-').map(Number);
    const [hh, mm] = cleanTime.split(':').map(Number);
    if (new Date(y, m - 1, d, hh, mm, 0, 0).getTime() <= nowMillis) {
      return 'Escolha uma data/hora futura para o alarme tocar';
    }
  }
  return '';
};

/**
 * Aplica a edição rápida de uma tarefa (horário, data e alarme) e devolve o novo state.
 * Mantém o alarme vinculado (linkedTodoId) em sincronia, igual à edição completa.
 */
export const applyTaskQuickEdit = (prev, todoId, { time, date, alarmEnabled }, todayKey = getTodayKey()) => {
  const todos = Array.isArray(prev.todos) ? prev.todos : [];
  const current = todos.find((t) => t.id === todoId);
  if (!current) return prev;

  const dueTime = TIME_RE.test(String(time || '').trim()) ? String(time).trim() : '';
  const dueDate = DATE_RE.test(String(date || '')) ? date : '';
  const wantsAlarm = Boolean(alarmEnabled && dueTime);
  // Se a data não mudou, mantém "Hoje" como estava; se mudou, vale a nova data.
  const myDay = dueDate !== (current.dueDate || '') ? dueDate === todayKey : Boolean(current.myDay) || dueDate === todayKey;

  const updated = { ...current, dueTime, dueDate, alarmEnabled: wantsAlarm, myDay };
  const nextTodos = todos.map((t) => (t.id === todoId ? updated : t));

  const prevAlarms = Array.isArray(prev.alarms) ? prev.alarms : [];
  let nextAlarms;
  if (wantsAlarm) {
    const built = buildLinkedAlarmForTodo({ todoObj: updated, existingAlarms: [], weekType: prev.currentRotationWeek, todayKey });
    const withoutOld = prevAlarms.filter((a) => a.linkedTodoId !== todoId);
    nextAlarms = [
      ...withoutOld,
      { ...built, notiId: uniqueNotiId(prevAlarms.map((a) => a.notiId), 5000, 9000), enabled: true }
    ];
  } else {
    nextAlarms = prevAlarms.map((a) => (a.linkedTodoId === todoId ? { ...a, enabled: false } : a));
  }
  return { ...prev, todos: nextTodos, alarms: nextAlarms };
};

/** Edição rápida do alarme de uma despesa (horário, antecedência e liga/desliga). */
export const applyFinanceQuickEdit = (prev, entryId, { time, advance, alarmEnabled }) => {
  const fin = prev.finances || { totalBalance: 0, entries: [] };
  const entries = Array.isArray(fin.entries) ? fin.entries : [];
  if (!entries.some((e) => e.id === entryId)) return prev;
  const alarmTime = TIME_RE.test(String(time || '').trim()) ? String(time).trim() : '09:00';
  const alarmAdvance = advance === '1_day_before' ? '1_day_before' : 'same_day';
  return {
    ...prev,
    finances: {
      ...fin,
      entries: entries.map((e) =>
        e.id === entryId
          ? { ...e, alarmEnabled: Boolean(alarmEnabled), alarmTime, alarmAdvance, alarmLastFiredKey: '' }
          : e
      )
    }
  };
};
