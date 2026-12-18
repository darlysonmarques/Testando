import { getTodayKey } from './dates.js';

export const FREE_MEAL_NOTIF_BASE_ID = 996500;
export const FREE_MEAL_MAX_NOTIFS = 56;
export const FREE_MEAL_CHANNEL_ID = 'axion_freemeal';

export const FREE_MEAL_TYPES = [
  { id: 'cafe', label: 'Café', phrase: 'do café livre' },
  { id: 'almoco', label: 'Almoço', phrase: 'do almoço livre' },
  { id: 'jantar', label: 'Jantar', phrase: 'do jantar livre' },
  { id: 'qualquer', label: 'Qualquer', phrase: 'de refeição livre' }
];

// Segunda a domingo (mesmo padrão do agendamento do Jejum).
export const FREE_MEAL_WEEK_ROW = [
  { d: 1, label: 'Seg' },
  { d: 2, label: 'Ter' },
  { d: 3, label: 'Qua' },
  { d: 4, label: 'Qui' },
  { d: 5, label: 'Sex' },
  { d: 6, label: 'Sáb' },
  { d: 0, label: 'Dom' }
];

const DAY_SHORT = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
const TIME_RE = /^([01]?\d|2[0-3]):([0-5]\d)$/;

export const sanitizeFreeMeal = (raw, defaults) => {
  const base = defaults || {};
  const src = raw && typeof raw === 'object' ? raw : {};
  const days = Array.isArray(src.days)
    ? Array.from(new Set(src.days.map(Number).filter((n) => Number.isInteger(n) && n >= 0 && n <= 6)))
    : base.days || [];
  const limit = Number(src.weeklyLimit);
  return {
    ...base,
    enabled: Boolean(src.enabled),
    days,
    mealType: FREE_MEAL_TYPES.some((t) => t.id === src.mealType) ? src.mealType : base.mealType || 'jantar',
    time: typeof src.time === 'string' && TIME_RE.test(src.time) ? src.time.padStart(5, '0') : base.time || '19:00',
    notify: src.notify === undefined ? Boolean(base.notify) : Boolean(src.notify),
    notifyMode: src.notifyMode === 'alarm' ? 'alarm' : 'notification',
    remindEve: Boolean(src.remindEve),
    weeklyLimit: Number.isFinite(limit) ? Math.min(7, Math.max(1, Math.round(limit))) : base.weeklyLimit || 2,
    doneDates: Array.isArray(src.doneDates)
      ? src.doneDates.filter((k) => typeof k === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(k)).slice(-120)
      : []
  };
};

export const getFreeMealType = (id) => FREE_MEAL_TYPES.find((t) => t.id === id) || FREE_MEAL_TYPES[2];

export const isFreeMealDay = (fm, date = new Date()) =>
  Boolean(fm?.enabled) && Array.isArray(fm.days) && fm.days.includes(date.getDay());

// Semana de segunda a domingo: chaves de data (YYYY-MM-DD) dos 7 dias.
export const getWeekKeys = (date = new Date()) => {
  const ref = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const offset = (ref.getDay() + 6) % 7;
  ref.setDate(ref.getDate() - offset);
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(ref);
    d.setDate(ref.getDate() + i);
    return getTodayKey(d);
  });
};

export const countDoneThisWeek = (fm, date = new Date()) => {
  const week = new Set(getWeekKeys(date));
  return (Array.isArray(fm?.doneDates) ? fm.doneDates : []).filter((k) => week.has(k)).length;
};

export const buildFreeMealSummary = (fm) => {
  if (!fm?.enabled) return 'Escolha dias e horário do lembrete';
  const days = FREE_MEAL_WEEK_ROW.filter((w) => (fm.days || []).includes(w.d)).map((w) => w.label);
  if (days.length === 0) return 'Nenhum dia escolhido';
  const type = getFreeMealType(fm.mealType).label;
  return `${days.join(', ')} • ${type} • ${fm.time}`;
};

/**
 * Próximos lembretes (4 semanas). A fila é renovada sempre que o app abre
 * ou que a configuração muda.
 */
export const buildFreeMealPlan = (fm, nowMs = Date.now(), weeks = 4) => {
  if (!fm?.enabled || !fm.notify || !Array.isArray(fm.days) || fm.days.length === 0) return [];
  const m = String(fm.time || '').match(TIME_RE);
  if (!m) return [];
  const hh = Number(m[1]);
  const mm = Number(m[2]);
  const type = getFreeMealType(fm.mealType);
  const doneSet = new Set(Array.isArray(fm.doneDates) ? fm.doneDates : []);
  const plan = [];
  const start = new Date(nowMs);
  start.setHours(0, 0, 0, 0);
  for (let i = 0; i < weeks * 7; i += 1) {
    const day = new Date(start);
    day.setDate(start.getDate() + i);
    if (!fm.days.includes(day.getDay())) continue;
    const at = new Date(day);
    at.setHours(hh, mm, 0, 0);
    if (at.getTime() > nowMs && !doneSet.has(getTodayKey(day))) {
      plan.push({
        at: at.getTime(),
        kind: 'day',
        title: 'Refeição livre',
        body: `Hoje é dia ${type.phrase}. Aproveite sem culpa!`
      });
    }
    if (fm.remindEve) {
      const eve = new Date(day);
      eve.setDate(day.getDate() - 1);
      eve.setHours(20, 0, 0, 0);
      if (eve.getTime() > nowMs) {
        plan.push({
          at: eve.getTime(),
          kind: 'eve',
          title: 'Refeição livre amanhã',
          body: `Amanhã (${DAY_SHORT[day.getDay()]}) é dia ${type.phrase}.`
        });
      }
    }
  }
  return plan.sort((a, b) => a.at - b.at).slice(0, FREE_MEAL_MAX_NOTIFS);
};

export const patchFreeMeal = (setState, patch) =>
  setState((prev) => ({ ...prev, freeMeal: { ...(prev.freeMeal || {}), ...patch } }));

export const toggleFreeMealDone = (setState, dateKey) => {
  let nowDone = false;
  setState((prev) => {
    const cur = prev.freeMeal || {};
    const list = Array.isArray(cur.doneDates) ? cur.doneDates : [];
    nowDone = !list.includes(dateKey);
    return {
      ...prev,
      freeMeal: {
        ...cur,
        doneDates: nowDone ? [...list, dateKey].slice(-120) : list.filter((k) => k !== dateKey)
      }
    };
  });
  return nowDone;
};
