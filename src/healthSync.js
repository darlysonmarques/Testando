// Ponte com o Health Connect, usada pelo botão do Perfil e pela importação ao abrir o app.
import { registerPlugin } from '@capacitor/core';
import { mergeHealthData } from './utils/healthImport.js';
import { applyWeightChange } from './utils/nutritionCalc.js';
import { logSoft } from './log.js';

export const HealthConnect = registerPlugin('HealthConnect');
const SEEN_KEY = 'axion_health_seen_v1';

const readSeen = () => {
  try {
    return JSON.parse(localStorage.getItem(SEEN_KEY) || '{}') || {};
  } catch (_) {
    return {};
  }
};

export const hasAnyAccess = (a) => Boolean(a && (a.sleep || a.weight || a.steps || a.exercise));

let queue = Promise.resolve();

// Uma importação por vez, para o botão e a abertura do app não se atropelarem.
export function importHealth(options) {
  const run = queue.then(() => doImport(options));
  queue = run.catch(() => {});
  return run;
}

async function doImport({ stateRef, setState, saveWeightDraft, onStepsGoal }) {
  const data = await HealthConnect.read({ days: 30 });
  const seen = readSeen();
  const now = Date.now();
  const current = stateRef.current;
  const result = mergeHealthData(current, data, seen, now);
  setState((prev) => {
    const next = mergeHealthData(prev, data, seen, now);
    const merged = {
      ...prev,
      ...next.stepsPatch,
      healthWorkouts: next.healthWorkouts,
      weightLog: next.weightLog,
      sleepTracker: { ...prev.sleepTracker, logs: next.sleepLogs }
    };
    return next.latestKg ? applyWeightChange(merged, next.latestKg, now) : merged;
  });
  if (result.latestKg && typeof saveWeightDraft === 'function') saveWeightDraft(String(result.latestKg));
  const after = result.stepsPatch.steps;
  const today = result.stepsPatch.lastStepDate;
  const before = current.lastStepDate === today ? Number(current.steps) || 0 : 0;
  if (before < current.stepsGoal && after >= current.stepsGoal && onStepsGoal) onStepsGoal();
  // grava só depois de o React aplicar a atualização acima
  setTimeout(() => {
    try {
      localStorage.setItem(SEEN_KEY, JSON.stringify(result.seen));
    } catch (e) {
      logSoft('health-seen', e);
    }
  }, 1000);
  return { data, result };
}
