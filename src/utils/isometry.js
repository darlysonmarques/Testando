/** Séries por tempo (isometria): PR, rótulos e sugestão de progressão. */
export const DEFAULT_HOLD_SEC = 20;
export const HOLD_CEILING_SEC = 45;

export const isTimed = (ex) => ex?.measure === 'time';

export const holdLabel = (s) =>
  `${Number(s?.weight) > 0 ? `${s.weight} kg × ` : ''}${Number(s?.seconds) || 0} s`;

export const toHold = (s) => ({ weight: Math.max(0, Number(s.weight) || 0), seconds: Math.max(0, Number(s.seconds) || 0) });

export const pastHolds = (entry) =>
  (Array.isArray(entry?.sessions) ? entry.sessions : []).flatMap((p) => p.holds || []);

/** PR: supera alguma marca (mais tempo com carga >=, ou mais carga com tempo >=) sem já ter sido igualado. */
export const isHoldPR = (hold, history) =>
  hold.seconds > 0 &&
  history.some((p) => (hold.weight >= p.weight && hold.seconds > p.seconds) || (hold.weight > p.weight && hold.seconds >= p.seconds)) &&
  !history.some((p) => p.weight >= hold.weight && p.seconds >= hold.seconds);

export const evaluateHoldProgression = (entry) => {
  const work = (entry?.sets || []).filter((s) => s.type !== 'AQ' && Number(s.seconds) > 0);
  const min = work.length ? Math.min(...work.map((s) => Number(s.seconds))) : 0;
  return {
    lastWeightKg: null,
    suggestedWeightKg: null,
    best1RM: null,
    hasRecentPR: false,
    deloadSuggested: false,
    progressionNote: !min
      ? 'Registre uma série para calcular a progressão.'
      : min >= HOLD_CEILING_SEC
      ? `${HOLD_CEILING_SEC} s em todas as séries • Aumente a carga ou a dificuldade`
      : `Próxima meta: ${Math.min(HOLD_CEILING_SEC, min + 5)} s em todas as séries`
  };
};
