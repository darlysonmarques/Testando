// Converte os dados do Health Connect para o formato do app. Registro manual sempre prevalece.
import { addWeightEntry, normalizeWeightLog } from './history.js';

const SLEEP_LIMIT = 180; // mesmo limite do registro manual
const pad = (n) => String(n).padStart(2, '0');
const dayKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const clock = (d) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;

// seen: datas já importadas, para não recriar o que a pessoa apagou.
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

  return {
    sleepLogs: newLogs.length ? merged : logs,
    weightLog,
    // Só muda o peso do perfil se o registro mais recente veio desta importação.
    latestKg: newest && addedWeights.includes(newest.date) ? newest.kg : null,
    sleepAdded: newLogs.length,
    weightAdded: addedWeights.length,
    seen: {
      sleep: [...new Set([...seenSleep, ...nights.keys()])].sort().slice(-400),
      weight: [...new Set([...seenWeight, ...weights.keys()])].sort().slice(-400)
    }
  };
}
