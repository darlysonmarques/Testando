import { getTodayKey } from '../utils/dates.js';

export const FINANCE_EXPENSE_TYPES = [
  { id: 'essencial', label: 'Essencial', badge: 'bg-sky-500/15 text-sky-300 border-sky-500/30', dot: '#38BDF8' },
  { id: 'rotina', label: 'Lazer', badge: 'bg-fuchsia-500/15 text-fuchsia-300 border-fuchsia-500/30', dot: '#E879F9' },
  { id: 'objetivo', label: 'Projetos', badge: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30', dot: '#34D399' }
];

export const CUSTOM_CATEGORY_PALETTE = [
  { id: 'cyan', label: 'Ciano', badge: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30', dot: '#22D3EE' },
  { id: 'violet', label: 'Violeta', badge: 'bg-violet-500/15 text-violet-300 border-violet-500/30', dot: '#A78BFA' },
  { id: 'amber', label: 'Âmbar', badge: 'bg-amber-500/15 text-amber-300 border-amber-500/30', dot: '#FBBF24' },
  { id: 'emerald', label: 'Verde', badge: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30', dot: '#34D399' },
  { id: 'pink', label: 'Rosa', badge: 'bg-pink-500/15 text-pink-300 border-pink-500/30', dot: '#F472B6' },
  { id: 'indigo', label: 'Índigo', badge: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30', dot: '#818CF8' }
];

export const FINANCE_PRIORITIES = [
  { id: 'high', label: 'Alta', hint: 'Urgente / Não pode faltar', badge: 'bg-rose-500/15 text-rose-300 border-rose-500/30', bar: '#FB7185' },
  { id: 'medium', label: 'Média', hint: 'Planejada / Ajustável', badge: 'bg-amber-500/15 text-amber-300 border-amber-500/30', bar: '#FBBF24' },
  { id: 'low', label: 'Baixa', hint: 'Opcional / Pode esperar', badge: 'bg-zinc-700/40 text-zinc-300 border-zinc-600/40', bar: '#A1A1AA' }
];

export const getFinanceCategoriesList = (finObj) => {
  const customList = Array.isArray(finObj?.customCategories) ? finObj.customCategories : [];
  const mappedCustom = customList
    .filter((c) => c && c.id && c.label)
    .map((c) => {
      const pal = CUSTOM_CATEGORY_PALETTE.find((p) => p.id === c.colorId) || CUSTOM_CATEGORY_PALETTE[0];
      return {
        id: String(c.id),
        label: String(c.label).trim().slice(0, 22),
        badge: pal.badge,
        dot: c.dot || pal.dot,
        isCustom: true
      };
    });
  return [...FINANCE_EXPENSE_TYPES, ...mappedCustom];
};

export const getFinanceNextTriggerMillis = (item, nowMillis = Date.now()) => {
  if (!item || item.kind !== 'expense' || !item.alarmEnabled || item.paid) return null;
  const targetTime = /^\d{2}:\d{2}$/.test(item.alarmTime || '') ? item.alarmTime : '09:00';
  const [hh, mm] = targetTime.split(':').map(Number);
  const now = new Date(nowMillis);

  let baseDate = null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(item.dueDate || '')) {
    const [y, m, d] = item.dueDate.split('-').map(Number);
    baseDate = new Date(y, m - 1, d, hh, mm, 0, 0);
    if (item.alarmAdvance === '1_day_before') {
      baseDate.setDate(baseDate.getDate() - 1);
    }
    if (baseDate.getTime() <= nowMillis && item.recurring) {
      while (baseDate.getTime() <= nowMillis) {
        baseDate.setMonth(baseDate.getMonth() + 1);
      }
    }
    return baseDate.getTime() > nowMillis ? baseDate.getTime() : null;
  }

  const candidate = new Date(now.getFullYear(), now.getMonth(), now.getDate(), hh, mm, 0, 0);
  if (candidate.getTime() <= nowMillis) {
    candidate.setDate(candidate.getDate() + 1);
  }
  return candidate.getTime();
};

export const getFinanceAlarmTriggerDateKey = (finEntry, fallbackDateKey = null) => {
  if (!finEntry) return fallbackDateKey || getTodayKey();
  const rawDue = /^\d{4}-\d{2}-\d{2}$/.test(finEntry.dueDate || '')
    ? finEntry.dueDate
    : (fallbackDateKey || getTodayKey());
  const [y, m, d] = rawDue.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  if (finEntry.alarmAdvance === '1_day_before') {
    dt.setDate(dt.getDate() - 1);
  }
  return getTodayKey(dt);
};
