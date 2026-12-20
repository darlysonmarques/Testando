import { MAX_FINANCE_ENTRY_AMOUNT } from './sanitizers.js';
import { getTodayKey, parseLocalDateKey } from './dates.js';

export const MAX_GOALS = 30;

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const AVG_DAYS_PER_MONTH = 30.4375;
const DAY_MS = 86400000;

const cleanMoney = (v) => {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? Number(Math.min(MAX_FINANCE_ENTRY_AMOUNT, n).toFixed(2)) : 0;
};

const round2 = (n) => Number(Number(n).toFixed(2));

const normalizeContribution = (c) => {
  if (!c || typeof c !== 'object' || !c.id) return null;
  const amount = cleanMoney(c.amount);
  if (amount <= 0) return null;
  return {
    id: String(c.id),
    amount,
    date: ISO_DATE.test(String(c.date || '')) ? c.date : '',
    fromBalance: Boolean(c.fromBalance)
  };
};

/** Lê finances.goals com segurança (dados antigos, backups importados, valores corrompidos). */
export const normalizeGoals = (finObj) => {
  const list = Array.isArray(finObj?.goals) ? finObj.goals : [];
  const out = [];
  for (const g of list) {
    if (!g || typeof g !== 'object' || !g.id) continue;
    const targetAmount = cleanMoney(g.targetAmount);
    if (targetAmount <= 0) continue;
    out.push({
      id: String(g.id),
      name: String(g.name || 'Meta').trim().slice(0, 40) || 'Meta',
      targetAmount,
      deadline: ISO_DATE.test(String(g.deadline || '')) ? g.deadline : '',
      createdAt: ISO_DATE.test(String(g.createdAt || '')) ? g.createdAt : '',
      contributions: (Array.isArray(g.contributions) ? g.contributions : [])
        .map(normalizeContribution)
        .filter(Boolean)
    });
    if (out.length >= MAX_GOALS) break;
  }
  return out;
};

/**
 * Situação de uma meta no dia `todayKey`:
 * { saved, remaining, pct, done, hasDeadline, overdue, daysLeft, monthsLeft, monthlyNeeded }.
 * - monthlyNeeded: quanto guardar por mês para chegar no prazo (null sem prazo ou com meta concluída).
 * - Se o prazo já passou e a meta não foi concluída, `overdue` é true e monthlyNeeded é o que falta (de uma vez).
 */
export const getGoalSummary = (goal, todayKey = getTodayKey()) => {
  const saved = round2((goal.contributions || []).reduce((acc, c) => acc + (Number(c.amount) || 0), 0));
  const remaining = round2(Math.max(0, goal.targetAmount - saved));
  const pct = goal.targetAmount > 0 ? Math.min(100, Math.floor((saved / goal.targetAmount) * 100)) : 0;
  const done = saved >= goal.targetAmount;

  const deadlineDate = parseLocalDateKey(goal.deadline);
  const todayDate = parseLocalDateKey(todayKey);
  const hasDeadline = Boolean(deadlineDate && todayDate);

  let daysLeft = null;
  let monthsLeft = null;
  let overdue = false;
  let monthlyNeeded = null;

  if (hasDeadline && !done) {
    daysLeft = Math.round((deadlineDate.getTime() - todayDate.getTime()) / DAY_MS);
    if (daysLeft < 0) {
      overdue = true;
      monthlyNeeded = remaining;
    } else {
      monthsLeft = Math.max(1, Math.ceil(daysLeft / AVG_DAYS_PER_MONTH));
      monthlyNeeded = round2(remaining / monthsLeft);
    }
  }

  return { saved, remaining, pct, done, hasDeadline, overdue, daysLeft, monthsLeft, monthlyNeeded };
};

export const getGoalsOverview = (finObj, todayKey = getTodayKey()) => {
  const goals = normalizeGoals(finObj);
  let active = 0;
  let completed = 0;
  let overdue = 0;
  let totalSaved = 0;
  goals.forEach((g) => {
    const s = getGoalSummary(g, todayKey);
    totalSaved += s.saved;
    if (s.done) completed += 1;
    else {
      active += 1;
      if (s.overdue) overdue += 1;
    }
  });
  return { goals, active, completed, overdue, totalSaved: round2(totalSaved) };
};

const withGoals = (fin, nextGoals, balance) => ({
  ...fin,
  goals: nextGoals,
  ...(balance !== undefined ? { totalBalance: balance } : {})
});

/**
 * Registra um aporte. Com `fromBalance`, também desconta o valor do saldo total
 * (sem criar despesa, para não inflar os relatórios nem o orçamento).
 * Devolve o novo objeto `finances`, ou o mesmo se a meta ou o valor forem inválidos.
 */
export const applyGoalContribution = (fin, goalId, { id, amount, date, fromBalance }) => {
  const value = cleanMoney(amount);
  const goals = normalizeGoals(fin);
  if (!value || !goals.some((g) => g.id === goalId)) return fin;
  const contribution = {
    id: String(id),
    amount: value,
    date: ISO_DATE.test(String(date || '')) ? date : '',
    fromBalance: Boolean(fromBalance)
  };
  const nextGoals = goals.map((g) =>
    g.id === goalId ? { ...g, contributions: [...g.contributions, contribution] } : g
  );
  const balance = contribution.fromBalance ? round2((Number(fin?.totalBalance) || 0) - value) : undefined;
  return withGoals(fin, nextGoals, balance);
};

/** Remove um aporte. Se ele tinha saído do saldo, o valor volta para o saldo. */
export const removeGoalContribution = (fin, goalId, contributionId) => {
  const goals = normalizeGoals(fin);
  const goal = goals.find((g) => g.id === goalId);
  const contribution = goal?.contributions.find((c) => c.id === contributionId);
  if (!goal || !contribution) return fin;
  const nextGoals = goals.map((g) =>
    g.id === goalId ? { ...g, contributions: g.contributions.filter((c) => c.id !== contributionId) } : g
  );
  const balance = contribution.fromBalance ? round2((Number(fin?.totalBalance) || 0) + contribution.amount) : undefined;
  return withGoals(fin, nextGoals, balance);
};

/** Exclui a meta. O que tinha saído do saldo nos aportes volta para o saldo. */
export const removeGoal = (fin, goalId) => {
  const goals = normalizeGoals(fin);
  const goal = goals.find((g) => g.id === goalId);
  if (!goal) return fin;
  const refund = round2(goal.contributions.filter((c) => c.fromBalance).reduce((acc, c) => acc + c.amount, 0));
  const nextGoals = goals.filter((g) => g.id !== goalId);
  return withGoals(fin, nextGoals, refund > 0 ? round2((Number(fin?.totalBalance) || 0) + refund) : undefined);
};
