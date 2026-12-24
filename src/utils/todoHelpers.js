import { getTodayKey } from '../utils/dates.js';
import { uniqueNotiId } from '../ids.js';
import { getNowTimeHHMM } from './timeMath.js';

export const TODO_AREAS = [
  { id: 'estudos', label: 'Estudos', badge: 'bg-sky-500/15 text-sky-300 border-sky-500/30' },
  { id: 'treino', label: 'Treino', badge: 'bg-violet-500/15 text-violet-300 border-violet-500/30' },
  { id: 'pessoal', label: 'Pessoal', badge: 'bg-amber-500/15 text-amber-300 border-amber-500/30' },
  { id: 'projetos', label: 'Projetos', badge: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30' }
];

export const TODO_PRIORITIES = [
  { id: 'high', label: 'Alta', badge: 'bg-rose-500/15 text-rose-300 border-rose-500/30' },
  { id: 'medium', label: 'Média', badge: 'bg-amber-500/15 text-amber-300 border-amber-500/30' },
  { id: 'low', label: 'Baixa', badge: 'bg-zinc-700/40 text-zinc-300 border-zinc-600/40' }
];

export const TODO_REPEAT_OPTIONS = [
  { id: 'none', label: 'Não repetir' },
  { id: 'daily', label: 'Diária' },
  { id: 'weekdays', label: 'Seg–Sex' },
  { id: 'weekly', label: 'Semanal' }
];

export const isTodoOverdue = (t) => {
  if (!t || t.completed) return false;
  const todayKey = getTodayKey();
  const nowTime = getNowTimeHHMM();
  if (t.dueDate && t.dueDate < todayKey) return true;
  if (t.dueDate === todayKey && t.dueTime && /^\d{2}:\d{2}$/.test(t.dueTime)) {
    return t.dueTime < nowTime;
  }
  return false;
};

// Tarefa recorrente sem data ("Diária", "Seg–Sex") acontece todo dia: conta como de hoje
// mesmo sem estar marcada em "Hoje" e sem data de vencimento.
export const isRecurringWithoutDateToday = (t, now = new Date()) => {
  if (!t || t.dueDate) return false;
  if (t.repeat === 'daily') return true;
  if (t.repeat === 'weekdays') {
    const dow = now.getDay();
    return dow >= 1 && dow <= 5;
  }
  return false;
};

// Regra única da aba "Hoje": marcada em Hoje, vence hoje, está atrasada
// ou é recorrente sem data que cai hoje.
export const isTodoForToday = (t, todayKey = getTodayKey(), now = new Date()) =>
  Boolean(t && (t.myDay || t.dueDate === todayKey || (!t.completed && t.dueDate && t.dueDate < todayKey) || isRecurringWithoutDateToday(t, now)));

export const formatTodoWhatToDo = (title, subtasks = [], areaId = '') => {
  const cleanTitle = String(title || 'Tarefa').trim();
  return cleanTitle || 'Tarefa';
};

// `todayKey` só vale para tarefa sem data (o alarme toca "hoje"). Por padrão usa o relógio.
export const buildLinkedAlarmForTodo = ({ todoObj, existingAlarms = [], weekType = 'A', todayKey = getTodayKey() }) => {
  const targetDate = todoObj.dueDate || todayKey;
  const [y, m, d] = targetDate.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  const dayIdx = dt.getDay();
  const existing = existingAlarms.find((a) => a.linkedTodoId === todoObj.id);
  const labelText = formatTodoWhatToDo(todoObj.title, todoObj.subtasks, todoObj.area);
  const cleanSubs = Array.isArray(todoObj.subtasks)
    ? todoObj.subtasks.map((s) => ({ id: s.id, text: s.text, done: Boolean(s.done) }))
    : [];

  return {
    id: existing?.id || ('al_todo_' + todoObj.id),
    notiId: existing?.notiId || uniqueNotiId((existingAlarms || []).map((a) => a.notiId), 5000, 9000),
    linkedTodoId: todoObj.id,
    isTaskAlarm: true,
    taskPriority: todoObj.priority || 'medium',
    taskSubtasks: cleanSubs,
    label: labelText,
    time: todoObj.dueTime,
    enabled: true,
    scheduleMode: 'calendar',
    rotative: false,
    weekADays: [dayIdx],
    weekBDays: [dayIdx],
    specificDates: [targetDate],
    xpReward: 15
  };
};

export const getNextRecurringDateKey = (baseDateKey, repeatMode) => {
  const base = /^\d{4}-\d{2}-\d{2}$/.test(String(baseDateKey || ''))
    ? new Date(Number(baseDateKey.slice(0, 4)), Number(baseDateKey.slice(5, 7)) - 1, Number(baseDateKey.slice(8, 10)))
    : new Date();
  if (repeatMode === 'daily') {
    base.setDate(base.getDate() + 1);
    return getTodayKey(base);
  }
  if (repeatMode === 'weekdays') {
    base.setDate(base.getDate() + 1);
    while (base.getDay() === 0 || base.getDay() === 6) {
      base.setDate(base.getDate() + 1);
    }
    return getTodayKey(base);
  }
  if (repeatMode === 'weekly') {
    base.setDate(base.getDate() + 7);
    return getTodayKey(base);
  }
  return '';
};
