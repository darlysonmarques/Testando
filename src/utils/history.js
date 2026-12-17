// Histórico diário (água/calorias), peso corporal e séries para gráficos.
// Tudo aqui é função pura: recebe dados e devolve dados, sem tocar no estado do app.

import { getDailyCalorieGoal, isNearCalorieGoal } from './activeBurn.js';

export const MAX_HISTORY_DAYS = 400;
export const MAX_WEIGHT_ENTRIES = 730;

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
export const isDateKey = (s) => typeof s === 'string' && DATE_RE.test(s);

function pad(n) {
  return String(n).padStart(2, '0');
}

export function addDays(dateKey, delta) {
  const [y, m, d] = String(dateKey).split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, (d || 1) + delta);
  return `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}`;
}

export function daysBetween(fromKey, toKey) {
  const [y1, m1, d1] = String(fromKey).split('-').map(Number);
  const [y2, m2, d2] = String(toKey).split('-').map(Number);
  const a = Date.UTC(y1, (m1 || 1) - 1, d1 || 1);
  const b = Date.UTC(y2, (m2 || 1) - 1, d2 || 1);
  return Math.round((b - a) / 86400000);
}

// Lista de chaves de data, da mais antiga até `todayKey`, com `n` dias.
export function lastNDays(n, todayKey) {
  const out = [];
  for (let i = n - 1; i >= 0; i -= 1) out.push(addDays(todayKey, -i));
  return out;
}

export function formatDayLabel(dateKey) {
  if (!isDateKey(dateKey)) return '';
  return `${dateKey.slice(8, 10)}/${dateKey.slice(5, 7)}`;
}

export function formatKg(n) {
  return (Math.round(Number(n) * 10) / 10).toFixed(1).replace('.', ',');
}

// ---------------------------------------------------------------------------
// Totais diários (água e nutrição)
// ---------------------------------------------------------------------------
export function summarizeWaterLogs(logs) {
  const list = Array.isArray(logs) ? logs : [];
  return Math.round(list.reduce((acc, it) => acc + (Number(it && it.amountMl) || 0), 0));
}

export function summarizeCalorieLogs(logs) {
  const list = Array.isArray(logs) ? logs : [];
  const sum = (k) => list.reduce((acc, it) => acc + (Number(it && it[k]) || 0), 0);
  return {
    kcal: Math.round(sum('kcal')),
    protein: Math.round(sum('protein') * 10) / 10,
    carbs: Math.round(sum('carbs') * 10) / 10,
    fat: Math.round(sum('fat') * 10) / 10
  };
}

// Atualiza (ou cria) o resumo de um dia. Devolve o MESMO objeto se nada mudou,
// para que o chamador possa evitar um setState desnecessário.
export function upsertDayTotals(totals, dateKey, patch) {
  const base = totals && typeof totals === 'object' && !Array.isArray(totals) ? totals : {};
  if (!isDateKey(dateKey)) return base;
  const existing = base[dateKey];
  const keys = Object.keys(patch);
  const allZero = keys.every((k) => !Number(patch[k]));
  if (!existing && allZero) return base; // não cria dia vazio
  const merged = { ...(existing || {}), ...patch };
  const same = existing && keys.every((k) => existing[k] === merged[k]);
  if (same) return base;
  return { ...base, [dateKey]: merged };
}

export function pruneDayTotals(totals, max = MAX_HISTORY_DAYS) {
  const keys = Object.keys(totals || {}).filter(isDateKey).sort();
  if (keys.length <= max) return totals;
  const keep = new Set(keys.slice(keys.length - max));
  const out = {};
  keep.forEach((k) => {
    out[k] = totals[k];
  });
  return out;
}

// Usado na inicialização: arquiva os logs salvos ANTES de o app zerá-los num novo dia.
export function archiveDayTotals(saved) {
  let totals = saved && saved.dayTotals && typeof saved.dayTotals === 'object' && !Array.isArray(saved.dayTotals) ? saved.dayTotals : {};
  if (saved && saved.waterDate) {
    totals = upsertDayTotals(totals, saved.waterDate, { waterMl: summarizeWaterLogs(saved.waterLogs) });
  }
  if (saved && saved.calorieDate) {
    totals = upsertDayTotals(totals, saved.calorieDate, summarizeCalorieLogs(saved.calorieLogs));
  }
  return pruneDayTotals(totals);
}

// ---------------------------------------------------------------------------
// Peso corporal
// ---------------------------------------------------------------------------
export function normalizeWeightLog(raw) {
  const list = Array.isArray(raw) ? raw : [];
  const byDate = new Map();
  list.forEach((e) => {
    const kg = Number(e && e.kg);
    if (e && isDateKey(e.date) && Number.isFinite(kg) && kg > 0) byDate.set(e.date, { date: e.date, kg: Math.round(kg * 10) / 10 });
  });
  return Array.from(byDate.values())
    .sort((a, b) => (a.date < b.date ? -1 : 1))
    .slice(-MAX_WEIGHT_ENTRIES);
}

export function addWeightEntry(log, dateKey, kg) {
  const value = Math.round(Number(kg) * 10) / 10;
  if (!isDateKey(dateKey) || !Number.isFinite(value) || value <= 0) return normalizeWeightLog(log);
  const rest = (Array.isArray(log) ? log : []).filter((e) => e && e.date !== dateKey);
  return normalizeWeightLog([...rest, { date: dateKey, kg: value }]);
}

export function removeWeightEntry(log, dateKey) {
  return normalizeWeightLog((Array.isArray(log) ? log : []).filter((e) => e && e.date !== dateKey));
}

// Tendência (kg por semana) por regressão linear nos últimos `windowDays` dias.
// Exige pelo menos 3 registros espalhados por 7+ dias, senão devolve null.
export function weightTrend(log, todayKey, windowDays = 28) {
  const entries = normalizeWeightLog(log).filter((e) => {
    const ago = daysBetween(e.date, todayKey);
    return ago >= 0 && ago <= windowDays;
  });
  if (entries.length < 3) return null;
  const t0 = entries[0].date;
  const xs = entries.map((e) => daysBetween(t0, e.date));
  const ys = entries.map((e) => e.kg);
  const span = xs[xs.length - 1] - xs[0];
  if (span < 7) return null;
  const n = xs.length;
  const mx = xs.reduce((a, b) => a + b, 0) / n;
  const my = ys.reduce((a, b) => a + b, 0) / n;
  let num = 0;
  let den = 0;
  for (let i = 0; i < n; i += 1) {
    num += (xs[i] - mx) * (ys[i] - my);
    den += (xs[i] - mx) ** 2;
  }
  if (den === 0) return null;
  return { kgPerWeek: (num / den) * 7, points: n, spanDays: span };
}

// Compara o ritmo real com o objetivo da fase calórica atual.
// Faixas gerais (% do peso corporal por semana); são estimativas, não orientação médica.
export function phaseWeightFeedback(phase, trend, currentKg) {
  if (!trend) {
    return { tone: 'neutral', text: 'Registre seu peso algumas vezes ao longo de 1–2 semanas para ver a tendência.' };
  }
  const kg = Number(currentKg) > 0 ? Number(currentKg) : 70;
  const pct = (trend.kgPerWeek / kg) * 100; // % do peso por semana
  const rate = `${trend.kgPerWeek >= 0 ? '+' : '−'}${formatKg(Math.abs(trend.kgPerWeek))} kg/sem`;
  if (phase === 'cutting') {
    if (pct > -0.1) return { tone: 'warn', text: `Ritmo ${rate}: o peso quase não está caindo. Se o objetivo é secar, o déficit pode estar pequeno.` };
    if (pct < -1) return { tone: 'warn', text: `Ritmo ${rate}: queda rápida demais. Perder devagar ajuda a preservar massa magra.` };
    return { tone: 'good', text: `Ritmo ${rate}: dentro do esperado para o cutting.` };
  }
  if (phase === 'bulking') {
    if (pct < 0.05) return { tone: 'warn', text: `Ritmo ${rate}: o peso não está subindo. Se o objetivo é ganhar massa, pode faltar superávit.` };
    if (pct > 0.6) return { tone: 'warn', text: `Ritmo ${rate}: ganho rápido, com mais chance de acumular gordura.` };
    return { tone: 'good', text: `Ritmo ${rate}: dentro do esperado para o bulking.` };
  }
  if (Math.abs(pct) > 0.3) return { tone: 'warn', text: `Ritmo ${rate}: o peso está variando mais do que o esperado na manutenção.` };
  return { tone: 'good', text: `Ritmo ${rate}: peso estável, como esperado na manutenção.` };
}

// ---------------------------------------------------------------------------
// Séries para os gráficos de tendência
// ---------------------------------------------------------------------------
export const TREND_METRICS = [
  { id: 'water', label: 'Água', unit: 'ml', color: 'rgb(var(--c-sky-400, 56 189 248))' },
  { id: 'kcal', label: 'Calorias', unit: 'kcal', color: 'rgb(var(--c-orange-400, 251 146 60))' },
  { id: 'steps', label: 'Passos', unit: '', color: 'rgb(var(--c-emerald-400, 52 211 153))' },
  { id: 'sleep', label: 'Sono', unit: 'h', color: 'rgb(var(--c-violet-400, 167 139 250))' },
  { id: 'cardio', label: 'Cardio', unit: 'min', color: 'rgb(var(--c-pink-400, 244 114 182))' }
];

export function buildTrendSeries(metric, state, days, todayKey) {
  const keys = lastNDays(days, todayKey);
  const dayTotals = state.dayTotals || {};
  const stepsHistory = state.stepsHistory || {};
  const sleepLogs = Array.isArray(state.sleepTracker && state.sleepTracker.logs) ? state.sleepTracker.logs : [];
  const cardioLogs = Array.isArray(state.cardioLogs) ? state.cardioLogs : [];
  let goal = null;
  const valueFor = {
    water: (k) => (dayTotals[k] && Number(dayTotals[k].waterMl) > 0 ? Number(dayTotals[k].waterMl) : null),
    kcal: (k) => (dayTotals[k] && Number(dayTotals[k].kcal) > 0 ? Number(dayTotals[k].kcal) : null),
    steps: (k) => (Number(stepsHistory[k]) > 0 ? Number(stepsHistory[k]) : null),
    sleep: (k) => {
      const mins = sleepLogs.filter((l) => l && l.dateKey === k).reduce((a, l) => a + (Number(l.durationMinutes) || 0), 0);
      return mins > 0 ? Math.round((mins / 60) * 10) / 10 : null;
    },
    cardio: (k) => {
      const mins = cardioLogs.filter((l) => l && l.dateKey === k).reduce((a, l) => a + (Number(l.durationMin) || 0), 0);
      return mins > 0 ? mins : cardioLogs.length > 0 ? 0 : null;
    }
  }[metric];
  if (metric === 'water') goal = Number(state.waterGoal) || null;
  if (metric === 'kcal') goal = Number(state.calorieGoal) || null;
  if (metric === 'steps') goal = Number(state.stepsGoal) || null;
  if (metric === 'sleep') goal = Number(state.sleepTracker && state.sleepTracker.targetHours) || null;

  const points = keys.map((k) => ({ key: k, label: formatDayLabel(k), value: valueFor ? valueFor(k) : null }));
  const filled = points.filter((p) => p.value !== null);
  const sum = filled.reduce((a, p) => a + p.value, 0);
  const avg = filled.length ? sum / filled.length : null;
  let hitDays = null;
  let goalAdjusted = false;
  if (metric === 'kcal' && goal) {
    // Cada dia é medido pela meta daquele dia (base + bônus de passos e cárdio, se o ajuste estiver ligado),
    // a mesma que o anel de Hoje/Nutrição usa.
    const goalByKey = {};
    filled.forEach((p) => {
      goalByKey[p.key] = getDailyCalorieGoal(state, p.key).goal;
    });
    goalAdjusted = Boolean(state.adjustCalorieWithActiveBurn);
    hitDays = filled.filter((p) => isNearCalorieGoal(p.value, goalByKey[p.key])).length; // perto da meta (±10%)
    if (goalAdjusted && filled.length) {
      goal = Math.round(filled.reduce((a, p) => a + goalByKey[p.key], 0) / filled.length); // linha do gráfico: média das metas
    }
  } else if (goal) {
    hitDays = filled.filter((p) => p.value >= goal).length;
  }
  const best = filled.length ? filled.reduce((m, p) => (p.value > m.value ? p : m), filled[0]) : null;
  return { points, goal, goalAdjusted, avg, daysWithData: filled.length, hitDays, best, total: sum };
}
