// Converte os dados do Health Connect para o formato do app. Registro manual sempre prevalece.
import { addWeightEntry, normalizeWeightLog } from './history.js';

const SLEEP_LIMIT = 180; // mesmo limite do registro manual
const pad = (n) => String(n).padStart(2, '0');
const dayKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const clock = (d) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;

// seen: datas já importadas, para não recriar o que a pessoa apagou.
// Passos: vale o maior entre o Health Connect e o contador do app (nunca a soma).
// O que foi digitado à mão continua sendo acrescentado.
function mergeSteps(state, data, now) {
  const today = dayKey(new Date(now));
  const manual = state.stepsManual || {};
  const health = { ...(state.stepsHealth || {}) };
  const history = { ...(state.stepsHistory || {}) };
  let steps = state.lastStepDate === today ? Number(state.steps) || 0 : 0;
  let days = 0;
  (data?.steps || []).forEach((s) => {
    const key = String(s?.date || '');
    const count = Math.round(Number(s?.count));
    if (!/^\d{4}-\d{2}-\d{2}$/.test(key) || key > today || !(count > 0)) return;
    health[key] = count;
    const total = Math.max(0, count + (Number(manual[key]) || 0));
    const before = key === today ? steps : Number(history[key]) || 0;
    if (total <= before) return;
    days += 1;
    history[key] = total;
    if (key === today) steps = total;
  });
  if (!days && !(data?.steps || []).length) return { days: 0, patch: {} };
  // Virada de dia: guarda o total de ontem antes de trocar a data.
  const last = state.lastStepDate;
  if (last && last !== today && Number(state.steps) > (Number(history[last]) || 0)) history[last] = Number(state.steps);
  return {
    days,
    patch: {
      stepsHealth: Object.fromEntries(Object.entries(health).sort().slice(-400)),
      stepsHistory: history,
      steps,
      lastStepDate: today
    }
  };
}

// Treinos importados ficam numa lista própria: não mexem nos treinos registrados no app.
function mergeWorkouts(state, data, seen, now) {
  const seenIds = new Set(seen.workouts || []);
  const list = new Map((state.healthWorkouts || []).map((w) => [w.id, w]));
  let added = 0;
  (data?.exercise || []).forEach((e) => {
    const id = String(e?.id || '');
    const start = Number(e?.start);
    const end = Number(e?.end);
    const minutes = Math.round((end - start) / 60000);
    if (!id || !(minutes >= 1 && minutes <= 1440) || end > now) return;
    const known = list.has(id);
    if (!known && seenIds.has(id)) return;
    if (!known) added += 1;
    seenIds.add(id);
    list.set(id, { id, start, minutes, dateKey: dayKey(new Date(start)), kind: e.kind || 'other', title: String(e.title || '').slice(0, 80), source: 'health' });
  });
  return {
    added,
    workouts: [...list.values()].sort((a, b) => b.start - a.start).slice(0, 200),
    seen: [...seenIds].slice(-1000)
  };
}

export function mergeHealthData(state, data, seen = {}, now = Date.now()) {
  const seenSleep = new Set(seen.sleep || []);
  const seenWeight = new Set(seen.weight || []);

  // Uma noite por dia (o dia em que acordou): fica a sessão mais longa.
  const nights = new Map();
  (data?.sleep || []).forEach((s) => {
    const start = new Date(Number(s?.start));
    const end = new Date(Number(s?.end));
    const minutes = Math.round((end - start) / 60000 - (Number(s?.awakeMinutes) || 0));
    if (!(minutes >= 15 && minutes <= 1440) || end > now) return;
    const key = dayKey(end);
    if (!nights.has(key) || nights.get(key).minutes < minutes) nights.set(key, { start, end, minutes });
  });

  const tracker = state.sleepTracker || {};
  const logs = Array.isArray(tracker.logs) ? tracker.logs : [];
  const taken = new Set(logs.map((l) => l.dateKey));
  const newLogs = [];
  nights.forEach((n, key) => {
    if (taken.has(key) || seenSleep.has(key)) return;
    newLogs.push({
      id: 'sleep_hc_' + key,
      dateKey: key,
      bedTime: clock(n.start),
      wakeTime: clock(n.end),
      durationMinutes: n.minutes,
      quality: '',
      note: '',
      hygieneChecks: {},
      source: 'health',
      updatedAt: now
    });
  });

  // Um peso por dia: a medição mais recente.
  const weights = new Map();
  [...(data?.weight || [])]
    .sort((a, b) => a.time - b.time)
    .forEach((w) => {
      const kg = Number(w?.kg);
      const at = new Date(Number(w?.time));
      if (kg >= 20 && kg <= 400 && at <= now) weights.set(dayKey(at), kg);
    });

  let weightLog = normalizeWeightLog(state.weightLog);
  const hadDates = new Set(weightLog.map((e) => e.date));
  const addedWeights = [];
  weights.forEach((kg, key) => {
    if (hadDates.has(key) || seenWeight.has(key)) return;
    weightLog = addWeightEntry(weightLog, key, kg);
    addedWeights.push(key);
  });

  const merged = [...newLogs, ...logs].sort((a, b) => String(b.dateKey).localeCompare(String(a.dateKey))).slice(0, SLEEP_LIMIT);
  const newest = weightLog[weightLog.length - 1];

  const steps = mergeSteps(state, data, now);
  const workouts = mergeWorkouts(state, data, seen, now);

  return {
    stepsPatch: steps.patch,
    stepDays: steps.days,
    healthWorkouts: workouts.workouts,
    workoutsAdded: workouts.added,
    sleepLogs: newLogs.length ? merged : logs,
    weightLog,
    // Só muda o peso do perfil se o registro mais recente veio desta importação.
    latestKg: newest && addedWeights.includes(newest.date) ? newest.kg : null,
    sleepAdded: newLogs.length,
    weightAdded: addedWeights.length,
    seen: {
      sleep: [...new Set([...seenSleep, ...nights.keys()])].sort().slice(-400),
      weight: [...new Set([...seenWeight, ...weights.keys()])].sort().slice(-400),
      workouts: workouts.seen
    }
  };
}
