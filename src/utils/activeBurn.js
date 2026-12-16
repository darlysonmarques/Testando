// Meta diária de calorias com o bônus de gasto ativo (passos extras + cárdio).
// Funções puras: o anel de Hoje/Nutrição, o histórico e o XP usam ESTE cálculo,
// para que "meta atingida" signifique a mesma coisa em todo lugar.
import { BASELINE_DAILY_STEPS } from './cardioHelpers.js';
import { CARDIO_FREQUENCY_OPTIONS, METABOLISM_RATE_OPTIONS } from '../data/constants.js';

export const KCAL_PER_EXTRA_STEP = 0.038;

// Multiplicador que a fase aplica sobre a manutenção (ver computeCalculatedPhaseTargets).
const PHASE_MULTIPLIER = { cutting: 0.86, maintenance: 1, bulking: 1.12 };

const num = (v) => Number(v) || 0;

export function cardioLogsForDay(cardioLogs, dateKey) {
  const list = Array.isArray(cardioLogs) ? cardioLogs : [];
  return list.filter((c) => c && c.dateKey === dateKey);
}

// Passos de um dia: o histórico guarda o melhor valor; hoje o contador ao vivo pode estar à frente.
export function stepsForDay(state, dateKey) {
  const hist = state && state.stepsHistory && typeof state.stepsHistory === 'object' ? state.stepsHistory : {};
  const live = state && state.lastStepDate === dateKey ? num(state.steps) : 0;
  return Math.max(num(hist[dateKey]), live);
}

// Cárdio que a meta base já traz embutido (frequência semanal escolhida em "Metabolismo e atividade").
// Se o usuário digitou a meta da fase à mão, a frequência não entra na fórmula: nada embutido.
export function cardioKcalAlreadyInGoal(state) {
  const phase = (state && state.caloriePhase) || 'maintenance';
  const overridden = Boolean(state && state.customPhaseOverrides && state.customPhaseOverrides[phase]);
  if (overridden) return 0;
  const cardioOpt = CARDIO_FREQUENCY_OPTIONS.find((o) => o.id === (state && state.cardioFreq)) || CARDIO_FREQUENCY_OPTIONS[0];
  const metabOpt = METABOLISM_RATE_OPTIONS.find((o) => o.id === (state && state.metabolismRate)) || METABOLISM_RATE_OPTIONS[1];
  return Math.round(cardioOpt.extraKcal * metabOpt.factor * (PHASE_MULTIPLIER[phase] || 1));
}

// Bônus de um dia (independe do ajuste estar ligado; quem decide é getDailyCalorieGoal).
export function computeActiveBurnBonus(state, dateKey) {
  const logs = cardioLogsForDay(state && state.cardioLogs, dateKey);
  const cardioKcal = logs.reduce((a, c) => a + num(c.kcal), 0);
  const alreadyInGoal = cardioKcalAlreadyInGoal(state);
  // Só o que passa do cárdio médio já embutido na meta vira bônus.
  const cardioCredit = Math.max(0, cardioKcal - alreadyInGoal);

  // Passos dados durante uma sessão de cárdio ao vivo voltam ao contador depois (o sensor nativo
  // continua contando) e o cárdio já é pago pelas kcal da sessão.
  const ignoredSteps = logs.reduce((a, c) => a + num(c.ignoredSteps), 0);
  const totalSteps = stepsForDay(state, dateKey);
  const walkingSteps = Math.max(0, totalSteps - ignoredSteps);
  const extraSteps = Math.max(0, walkingSteps - BASELINE_DAILY_STEPS);
  const stepsKcal = Math.round(extraSteps * KCAL_PER_EXTRA_STEP);

  return { cardioKcal, alreadyInGoal, cardioCredit, ignoredSteps, extraSteps, stepsKcal, total: cardioCredit + stepsKcal };
}

export function getDailyCalorieGoal(state, dateKey) {
  const base = Math.max(1, num(state && state.calorieGoal) || 2200);
  const bonus = state && state.adjustCalorieWithActiveBurn ? computeActiveBurnBonus(state, dateKey).total : 0;
  return { base, bonus, goal: base + bonus };
}

// Critério único de "meta de calorias atingida" (usado no XP): comeu pelo menos a meta do dia.
export const reachedCalorieGoal = (kcal, goal) => num(kcal) >= goal;

// Critério do histórico ("dia perto da meta"): dentro de ±10% da meta do dia.
export const isNearCalorieGoal = (kcal, goal) => num(kcal) >= goal * 0.9 && num(kcal) <= goal * 1.1;
