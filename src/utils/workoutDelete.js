// Exclusão de um treino do histórico, desfazendo o que a conclusão dele somou.
// Funções puras: recebem o estado e devolvem um novo estado.
import { getTodayKey } from './dates.js';

export const DAY_FIRST_XP = 200;
export const DAY_EXTRA_XP = 50;

const num = (v) => Number(v) || 0;
const round1 = (v) => Math.round(v * 10) / 10;
const maxOf = (list, field) => round1(list.reduce((acc, p) => Math.max(acc, num(p[field])), 0));

export const getWorkoutLogTs = (log) =>
  num(log?.completedAt) || num(String(log?.id || '').replace('wlog-', ''));

export const getWorkoutLogDateKey = (log) => {
  if (log?.dateKey) return log.dateKey;
  const ts = getWorkoutLogTs(log);
  return ts ? getTodayKey(new Date(ts)) : '';
};

// Registros antigos não guardam os pontos que criaram: eles são achados pelo horário,
// pois o ponto e o registro são gerados no mesmo instante.
const legacyRefs = (log, history) => {
  const logTs = getWorkoutLogTs(log);
  if (!logTs) return [];
  const born = (p) => {
    const ts = num(String(p?.id || '').split('-')[1]);
    return ts && logTs - ts >= 0 && logTs - ts <= 2000;
  };
  const keys = new Set((log.exerciseSummaries || []).map((s) => String(s.name || '').toLowerCase()));
  return [...keys].map((key) => ({
    key,
    pointId: (history[key]?.sessions || []).find(born)?.id || null,
    isoPointId: (history[key]?.isoSessions || []).find(born)?.id || null
  }));
};

const removeFromEntry = (entry, ref) => {
  const next = { ...entry };
  const sessions = entry.sessions || [];
  const isoSessions = entry.isoSessions || [];
  const point = ref.pointId && sessions.find((p) => p.id === ref.pointId);
  const isoPoint = ref.isoPointId && isoSessions.find((p) => p.id === ref.isoPointId);
  if (!point && !isoPoint) return entry;

  if (point) {
    const rest = sessions.filter((p) => p !== point);
    next.sessions = rest;
    // Recordes só mudam se o treino excluído era o dono deles.
    if (num(point.est1RM) >= num(entry.best1RM)) next.best1RM = maxOf(rest, 'est1RM');
    if (num(point.est1RM) >= num(entry.bestScore)) next.bestScore = maxOf(rest, 'est1RM');
    if (num(point.weightKg) >= num(entry.bestWeight)) next.bestWeight = maxOf(rest, 'weightKg');
    if (sessions[sessions.length - 1] === point) next.sets = ref.prevSets || [];
  }

  if (isoPoint) {
    const rest = isoSessions.filter((p) => p !== isoPoint);
    next.isoSessions = rest;
    if (isoSessions[isoSessions.length - 1] === isoPoint) {
      const last = rest[rest.length - 1];
      next.isoSets = ref.prevIsoSets || (last?.holds || []).map((h) => ({ type: 'IS', ...h }));
    }
  }
  return next;
};

export function removeWorkoutLog(state, logId, todayKey = getTodayKey()) {
  const logs = state.workoutLogs || [];
  const index = logs.findIndex((l) => l.id === logId);
  if (index < 0) return state;
  const log = logs[index];
  const history = { ...(state.exerciseHistory || {}) };
  const refs = log.historyRefs || legacyRefs(log, history);

  refs.forEach((ref) => {
    const entry = history[ref.key];
    if (!entry) return;
    const next = removeFromEntry(entry, ref);
    if (next === entry) return;
    const empty = !next.sessions?.length && !next.isoSessions?.length;
    if (empty && !num(next.best1RM) && !num(next.bestWeight)) delete history[ref.key];
    else history[ref.key] = next;
  });

  // A lista vai do mais novo para o mais antigo.
  let remaining = logs
    .filter((l) => l !== log)
    .map((l) =>
      num(l.workoutNumber) > num(log.workoutNumber) ? { ...l, workoutNumber: l.workoutNumber - 1 } : l
    );

  // O treino seguinte do mesmo exercício herda as "séries anteriores" do excluído.
  refs.forEach((ref) => {
    if (ref.prevSets === undefined && ref.prevIsoSets === undefined) return;
    for (let i = index - 1; i >= 0; i -= 1) {
      const newer = remaining[i];
      if (!newer.historyRefs?.some((r) => r.key === ref.key)) continue;
      remaining[i] = {
        ...newer,
        historyRefs: newer.historyRefs.map((r) =>
          r.key === ref.key ? { ...r, prevSets: ref.prevSets, prevIsoSets: ref.prevIsoSets } : r
        )
      };
      break;
    }
  });

  const dateKey = getWorkoutLogDateKey(log);
  const sameDay = remaining.filter((l) => getWorkoutLogDateKey(l) === dateKey);
  const hasSameDay = sameDay.length > 0;
  // Registro antigo não guarda o XP: o primeiro do dia deu 200 e os seguintes, 50.
  const wasDayFirst = !logs.slice(index + 1).some((l) => getWorkoutLogDateKey(l) === dateKey);
  const earned = num(log.xpEarned) || (wasDayFirst ? DAY_FIRST_XP : DAY_EXTRA_XP);
  // Se sobrou outro treino no dia, ele passa a ser o "primeiro do dia".
  const xpRemoved = hasSameDay ? DAY_EXTRA_XP : earned;
  if (hasSameDay && earned === DAY_FIRST_XP) {
    const heir = sameDay[sameDay.length - 1];
    remaining = remaining.map((l) => (l.id === heir.id ? { ...l, xpEarned: DAY_FIRST_XP } : l));
  }
  const reopensToday = !hasSameDay && dateKey === todayKey;

  return {
    ...state,
    workoutLogs: remaining,
    exerciseHistory: history,
    workoutCount: Math.max(0, num(state.workoutCount) - 1),
    xp: Math.max(0, num(state.xp) - xpRemoved),
    streak: hasSameDay ? state.streak : Math.max(0, num(state.streak) - 1),
    ...(reopensToday ? { workoutCompletedToday: false, workoutDoneDate: '' } : {})
  };
}
