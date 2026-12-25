// Cruza áreas do app (sono, treino, calorias, passos e água). São indícios, não provas de causa.
import { getTodayKey } from './dates.js';
import { lastNDays } from './history.js';

export const MIN_DAYS_PER_GROUP = 5;
const WINDOW_DAYS = 60;

const mean = (list) => list.reduce((a, b) => a + b, 0) / list.length;
const nextDayKey = (key) => {
  const [y, m, d] = key.split('-').map(Number);
  return getTodayKey(new Date(y, m - 1, d + 1));
};
const fmt = (v) => Math.round(v).toLocaleString('pt-BR');

function collect(state, todayKey) {
  // Hoje fica de fora: o dia ainda não terminou.
  const keys = lastNDays(WINDOW_DAYS + 1, todayKey).filter((k) => k !== todayKey);
  const sleep = {};
  ((state.sleepTracker && state.sleepTracker.logs) || []).forEach((l) => {
    if (l && l.dateKey && Number(l.durationMinutes) > 0) sleep[l.dateKey] = Number(l.durationMinutes) / 60;
  });
  const volume = {};
  const trained = new Set();
  (state.workoutLogs || []).forEach((w) => {
    if (!w) return;
    const ts = Number(w.completedAt) || Number(String(w.id || '').replace('wlog-', ''));
    const key = w.dateKey || (ts > 0 ? getTodayKey(new Date(ts)) : '');
    if (!key) return;
    trained.add(key);
    if (Number(w.totalVolumeKg) > 0) volume[key] = (volume[key] || 0) + Number(w.totalVolumeKg);
  });
  const totals = state.dayTotals || {};
  const pick = (source) => (k) => (Number(source(k)) > 0 ? Number(source(k)) : null);
  return {
    keys,
    sleep,
    trained,
    volume: pick((k) => volume[k]),
    kcal: pick((k) => totals[k] && totals[k].kcal),
    water: pick((k) => totals[k] && totals[k].waterMl),
    steps: pick((k) => (state.stepsHistory || {})[k]),
    nextSleep: pick((k) => sleep[nextDayKey(k)])
  };
}

export function buildCrossInsights(state = {}, todayKey = getTodayKey()) {
  const d = collect(state, todayKey);
  const out = [];

  const compare = ({ id, groupA, groupB, value, minShare = 0.1, minDiff = 0, text }) => {
    const a = d.keys.filter(groupA).map(value).filter((v) => v !== null);
    const b = d.keys.filter(groupB).map(value).filter((v) => v !== null);
    if (a.length < MIN_DAYS_PER_GROUP || b.length < MIN_DAYS_PER_GROUP) return;
    const x = mean(a);
    const y = mean(b);
    const diff = x - y;
    const share = y > 0 ? Math.abs(diff) / y : 0;
    if (share < minShare || Math.abs(diff) < minDiff) return;
    out.push({ id, share, text: text(x, y, diff, Math.round(share * 100)), sample: `${a.length} e ${b.length} dias comparados` });
  };

  const short = (k) => d.sleep[k] !== undefined && d.sleep[k] < 6;
  const rested = (k) => d.sleep[k] !== undefined && d.sleep[k] >= 7;
  const word = (diff) => (diff < 0 ? 'menor' : 'maior');

  compare({
    id: 'sleep-volume', groupA: short, groupB: rested, value: d.volume,
    text: (x, y, diff, pct) => `Depois de noites com menos de 6h, seu volume de treino foi ${pct}% ${word(diff)} (${fmt(x)} contra ${fmt(y)} kg).`
  });
  compare({
    id: 'sleep-kcal', groupA: short, groupB: rested, value: d.kcal, minDiff: 100,
    text: (x, y, diff) => `Depois de noites com menos de 6h, você registrou ${fmt(Math.abs(diff))} kcal a ${diff < 0 ? 'menos' : 'mais'} por dia.`
  });
  compare({
    id: 'sleep-steps', groupA: short, groupB: rested, value: d.steps, minDiff: 500,
    text: (x, y, diff, pct) => `Depois de noites com menos de 6h, seus passos foram ${pct}% ${diff < 0 ? 'menos' : 'mais'} (${fmt(x)} contra ${fmt(y)}).`
  });
  const gym = (k) => d.trained.has(k);
  const off = (k) => !d.trained.has(k);
  compare({
    id: 'workout-water', groupA: gym, groupB: off, value: d.water, minDiff: 200,
    text: (x, y, diff) => `Em dias de treino, você bebeu ${fmt(Math.abs(diff))} ml a ${diff < 0 ? 'menos' : 'mais'} que nos outros.`
  });
  compare({
    id: 'workout-sleep', groupA: gym, groupB: off, value: d.nextSleep, minShare: 0.05, minDiff: 0.5,
    text: (x, y, diff) => `Nas noites após treinar, você dormiu ${fmt(Math.abs(diff) * 60)} min a ${diff < 0 ? 'menos' : 'mais'}.`
  });

  return out.sort((p, q) => q.share - p.share).slice(0, 3);
}
