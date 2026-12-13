import { formatIsoDateKey, parseLocalDateKey } from './dates.js';

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const MONTH_RE = /^\d{4}-\d{2}$/;

export const clampDayToMonth = (year, monthIndex, billingDay) => {
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const safeDay = Math.min(Math.max(1, Number(billingDay) || 10), daysInMonth);
  return formatIsoDateKey(year, monthIndex, safeDay);
};

export const buildSubscriptionPeriodKey = (dateKey) => {
  if (typeof dateKey === 'string' && DATE_RE.test(dateKey)) {
    return dateKey.slice(0, 7);
  }
  return '';
};

export const buildOccurrenceId = (subscriptionId, periodKey) => {
  const sid = String(subscriptionId || '').trim();
  const pk = String(periodKey || '').trim();
  if (!sid || !pk) return '';
  return `${sid}:${pk}`;
};

const diffCalendarDays = (fromDateKey, toDateKey) => {
  const a = parseLocalDateKey(fromDateKey);
  const b = parseLocalDateKey(toDateKey);
  if (!a || !b) return 0;
  const utcA = Date.UTC(a.getFullYear(), a.getMonth(), a.getDate());
  const utcB = Date.UTC(b.getFullYear(), b.getMonth(), b.getDate());
  return Math.round((utcB - utcA) / 86400000);
};

const getEntryDateKey = (entry) => {
  if (!entry || typeof entry !== 'object') return '';
  if (typeof entry.date === 'string' && DATE_RE.test(entry.date)) return entry.date;
  if (typeof entry.dueDate === 'string' && DATE_RE.test(entry.dueDate)) return entry.dueDate;
  if (typeof entry.monthKey === 'string' && MONTH_RE.test(entry.monthKey)) {
    return `${entry.monthKey}-01`;
  }
  return '';
};

const normalizeNameToken = (v) =>
  String(v || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]/g, '')
    .trim();

export const findMatchingFinanceEntry = (entries, sub, occurrenceId, periodKey) => {
  const list = Array.isArray(entries) ? entries : [];
  if (!sub || !sub.id) return null;

  const direct = list.find((it) => {
    if (!it || typeof it !== 'object') return false;
    if (occurrenceId && it.occurrenceId === occurrenceId) return true;
    if (it.subscriptionId === sub.id && periodKey) {
      const ek = getEntryDateKey(it);
      if (ek.startsWith(periodKey) || it.monthKey === periodKey) return true;
    }
    return false;
  });
  if (direct) return direct;

  const subAmount = Math.abs(Number(sub.amount) || 0);
  const subNorm = normalizeNameToken(sub.name);
  const manualMatch = list.find((it) => {
    if (!it || typeof it !== 'object') return false;
    if (it.subscriptionId && it.subscriptionId !== sub.id) return false;
    const ek = getEntryDateKey(it);
    const samePeriod = periodKey && ek.startsWith(periodKey);
    if (!samePeriod) return false;
    const amt = Math.abs(Number(it.amount) || 0);
    const sameAmt = subAmount > 0 && Math.abs(amt - subAmount) < 0.02;
    const titleNorm = normalizeNameToken(it.title || it.label || it.description || '');
    const sameName = subNorm.length >= 3 && titleNorm.includes(subNorm);
    return sameAmt || sameName;
  });
  return manualMatch || null;
};

export const computeSubscriptionCycleInfo = (sub, state, todayKey, reminderWindowDays = 5) => {
  const baseDate = parseLocalDateKey(todayKey) || new Date();
  const y = baseDate.getFullYear();
  const m = baseDate.getMonth();
  const billingDay = Math.min(31, Math.max(1, Number(sub?.billingDay) || 10));

  const thisMonthDueDate = clampDayToMonth(y, m, billingDay);
  const thisMonthPeriod = thisMonthDueDate.slice(0, 7);
  const thisOccId = buildOccurrenceId(sub.id, thisMonthPeriod);

  const paidMap = state?.subscriptionPayments && typeof state.subscriptionPayments === 'object'
    ? state.subscriptionPayments
    : {};
  const entries = Array.isArray(state?.finances?.entries) ? state.finances.entries : [];

  const matchedEntryThisMonth = findMatchingFinanceEntry(entries, sub, thisOccId, thisMonthPeriod);
  const isThisMonthPaid = Boolean(
    paidMap[thisOccId]?.paid ||
      matchedEntryThisMonth?.paid ||
      matchedEntryThisMonth?.occurrenceId === thisOccId ||
      matchedEntryThisMonth?.subscriptionId === sub.id
  );

  let nextDueDate = thisMonthDueDate;
  if (isThisMonthPaid) {
    const nextMonthDate = new Date(y, m + 1, 1);
    nextDueDate = clampDayToMonth(nextMonthDate.getFullYear(), nextMonthDate.getMonth(), billingDay);
  }

  const nextPeriodKey = nextDueDate.slice(0, 7);
  const nextOccurrenceId = buildOccurrenceId(sub.id, nextPeriodKey);
  const matchedEntryNext = findMatchingFinanceEntry(entries, sub, nextOccurrenceId, nextPeriodKey);
  const isNextPaid = Boolean(
    paidMap[nextOccurrenceId]?.paid ||
      matchedEntryNext?.paid ||
      matchedEntryNext?.occurrenceId === nextOccurrenceId
  );

  const daysUntilDue = diffCalendarDays(todayKey, nextDueDate);
  const isActive = sub.active !== false;

  let reminderStatus = 'scheduled';
  let reminderLabel = daysUntilDue === 1 ? 'Vence amanhã' : `Em ${daysUntilDue} dias`;

  if (!isActive) {
    reminderStatus = 'paused';
    reminderLabel = 'Pausada';
  } else if (isNextPaid) {
    reminderStatus = 'paid';
    reminderLabel = 'Paga';
  } else if (daysUntilDue < 0) {
    reminderStatus = 'overdue';
    const overdueDays = Math.abs(daysUntilDue);
    reminderLabel = `Vencida há ${overdueDays} ${overdueDays === 1 ? 'dia' : 'dias'}`;
  } else if (daysUntilDue === 0) {
    reminderStatus = 'due_today';
    reminderLabel = 'Vence hoje';
  } else if (daysUntilDue <= reminderWindowDays) {
    reminderStatus = 'upcoming';
    reminderLabel = `Renova em ${daysUntilDue} ${daysUntilDue === 1 ? 'dia' : 'dias'}`;
  }

  return {
    nextDueDate,
    nextPeriodKey,
    nextOccurrenceId,
    daysUntilDue,
    isPaidForNextPeriod: isNextPaid,
    linkedEntryId: matchedEntryNext?.id || matchedEntryThisMonth?.id || null,
    reminderStatus,
    reminderLabel
  };
};

export const buildSubscriptionsOverview = (state, todayKey, reminderWindowDays = 5) => {
  const subs = Array.isArray(state?.subscriptions) ? state.subscriptions : [];
  const entries = Array.isArray(state?.finances?.entries) ? state.finances.entries : [];
  const paidMap = state?.subscriptionPayments && typeof state.subscriptionPayments === 'object'
    ? state.subscriptionPayments
    : {};

  const currentYear = String(todayKey || '').slice(0, 4) || String(new Date().getFullYear());
  const subById = new Map(subs.map((s) => [s.id, s]));

  const accountedAnnualKeys = new Set();
  let annualPaidTotal = 0;

  entries.forEach((entry) => {
    if (!entry || typeof entry !== 'object') return;
    const ek = getEntryDateKey(entry);
    if (!ek.startsWith(currentYear)) return;

    const linkedSub = entry.subscriptionId ? subById.get(entry.subscriptionId) : null;
    const occId = entry.occurrenceId || (linkedSub ? buildOccurrenceId(linkedSub.id, ek.slice(0, 7)) : '');
    const isSubRelated = Boolean(linkedSub || entry.subscriptionId || entry.occurrenceId);

    if (isSubRelated) {
      const dedupeKey = occId || `entry:${entry.id}`;
      if (!accountedAnnualKeys.has(dedupeKey)) {
        accountedAnnualKeys.add(dedupeKey);
        annualPaidTotal += Math.abs(Number(entry.amount) || 0);
      }
    }
  });

  Object.entries(paidMap).forEach(([occId, rec]) => {
    if (!rec || !rec.paid) return;
    const periodKey = rec.periodKey || String(occId).split(':')[1] || '';
    if (!periodKey.startsWith(currentYear)) return;
    if (accountedAnnualKeys.has(occId)) return;

    const subId = rec.subscriptionId || String(occId).split(':')[0] || '';
    const sub = subById.get(subId);
    const amt = Number(rec.amount ?? sub?.amount ?? 0);
    if (amt > 0) {
      accountedAnnualKeys.add(occId);
      annualPaidTotal += Math.abs(amt);
    }
  });

  const enrichedSubs = subs.map((sub) => ({
    ...sub,
    cycle: computeSubscriptionCycleInfo(sub, state, todayKey, reminderWindowDays)
  }));

  const activeSubs = enrichedSubs.filter((s) => s.active !== false);
  const monthlyActiveTotal = activeSubs.reduce((acc, s) => acc + (Number(s.amount) || 0), 0);
  const annualProjectedTotal = monthlyActiveTotal * 12;

  const reminders = enrichedSubs.filter(
    (s) =>
      s.active !== false &&
      !s.cycle.isPaidForNextPeriod &&
      (s.cycle.reminderStatus === 'due_today' ||
        s.cycle.reminderStatus === 'upcoming' ||
        s.cycle.reminderStatus === 'overdue')
  );

  return {
    year: currentYear,
    items: enrichedSubs,
    activeCount: activeSubs.length,
    monthlyActiveTotal: Math.round(monthlyActiveTotal * 100) / 100,
    annualPaidTotal: Math.round(annualPaidTotal * 100) / 100,
    annualProjectedTotal: Math.round(annualProjectedTotal * 100) / 100,
    reminders
  };
};
