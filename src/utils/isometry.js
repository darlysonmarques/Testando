/** Séries por tempo (isometria): PR, rótulos e sugestão de progressão. */
export const DEFAULT_HOLD_SEC = 20;
export const HOLD_CEILING_SEC = 45;


export const holdLabel = (s) =>
  `${Number(s?.weight) > 0 ? `${s.weight} kg × ` : ''}${Number(s?.seconds) || 0} s`;

export const toHold = (s) => ({ weight: Math.max(0, Number(s.weight) || 0), seconds: Math.max(0, Number(s.seconds) || 0) });

export const pastHolds = (entry) =>
  (Array.isArray(entry?.isoSessions) ? entry.isoSessions : []).flatMap((p) => p.holds || []);

/** PR: supera alguma marca (mais tempo com carga >=, ou mais carga com tempo >=) sem já ter sido igualado. */
export const isHoldPR = (hold, history) =>
  hold.seconds > 0 &&
  history.some((p) => (hold.weight >= p.weight && hold.seconds > p.seconds) || (hold.weight > p.weight && hold.seconds >= p.seconds)) &&
  !history.some((p) => p.weight >= hold.weight && p.seconds >= hold.seconds);

export const evaluateHoldProgression = (entry) => {
  const work = (entry?.isoSets || []).filter((s) => Number(s.seconds) > 0);
  const { max } = holdRange(entry);
  const min = work.length ? Math.min(...work.map((s) => Number(s.seconds))) : 0;
  return {
    lastWeightKg: null,
    suggestedWeightKg: null,
    best1RM: null,
    hasRecentPR: false,
    deloadSuggested: false,
    progressionNote: !min
      ? 'Registre uma série para calcular a progressão.'
      : min >= max
      ? `${max} s em todas as séries • Aumente a carga ou a dificuldade`
      : `Próxima meta: ${Math.min(max, min + 5)} s em todas as séries`
  };
};

export const holdRange = (ex) => {
  const min = Number(ex?.holdMin) || DEFAULT_HOLD_SEC;
  return { min, max: Math.max(min, Number(ex?.holdMax) || HOLD_CEILING_SEC) };
};

/** Campos de isometria que acompanham o exercício (ficha, histórico e biblioteca). */
export const holdConfig = (ex) => ({
  perSide: Boolean(ex?.perSide),
  ...(ex?.holdMin ? { holdMin: Number(ex.holdMin) || DEFAULT_HOLD_SEC } : {}),
  ...(ex?.holdMax ? { holdMax: Number(ex.holdMax) || HOLD_CEILING_SEC } : {})
});

export const withHoldConfig = (item, saved) => ({ ...item, ...holdConfig(saved) });

export const syncHoldConfig = (library, exercises) =>
  (library || []).map((u) => {
    const match = (exercises || []).find((e) => (e.sets || []).some(isIS) && String(e.name || '').toLowerCase() === String(u?.name || '').toLowerCase());
    return match ? { ...u, ...holdConfig(match) } : u;
  });

export const isIS = (s) => s?.type === 'IS';
export const NEXT_SET_TYPE = { AQ: 'SV', SV: 'F', F: 'IS', IS: 'AQ' };

/** Troca o tipo da série. Ao entrar em IS guarda peso, reps e RIR; ao sair, devolve. */
export const changeSetType = (s, next) => {
  let out = { ...s, type: next };
  if (next === 'IS') {
    // F zera o RIR; guarda o valor de antes dele.
    out.preIso = { weight: s.weight, reps: s.reps, rir: Number(s.rir) === 0 ? s.rirBeforeF ?? s.rir : s.rir };
    out.weight = s.isoWeight ?? s.weight;
    out.seconds = s.seconds || DEFAULT_HOLD_SEC;
  } else if (isIS(s)) {
    out.isoWeight = s.weight;
    out = { ...out, ...s.preIso };
  }
  if (next === 'F') out.rirBeforeF = s.rir;
  const rir = Number(out.rir) || 0;
  out.rir = next === 'F' ? 0 : next === 'AQ' ? rir || 3 : next === 'SV' ? rir || 2 : rir || 1;
  return out;
};

/** Campos da série que precisam sobreviver a cópias e salvamentos. */
export const isoFields = (s) => ({
  ...(s.seconds ? { seconds: s.seconds } : {}),
  ...(s.isoWeight !== undefined ? { isoWeight: s.isoWeight } : {}),
  ...(s.preIso ? { preIso: s.preIso } : {})
});

/** Base de uma série nova: depois de uma IS, volta a usar o peso e as reps fora da isometria. */
export const baseForNewSet = (last, type) => (last && isIS(last) && type !== 'IS' ? changeSetType(last, type) : last);

/** Série que serve de modelo para a nova: a IS copia a última IS; as demais, a última série. */
export const modelForNewSet = (sets, type) =>
  (type === 'IS' && [...sets].reverse().find(isIS)) || baseForNewSet(sets[sets.length - 1], type);

/** Primeira IS do exercício: parte do tempo mínimo da faixa e guarda peso e reps. */
export const finishNewSet = (set, model, ex) =>
  set.type === 'IS' && !isIS(model)
    ? changeSetType({ ...set, type: 'SV', seconds: holdRange(ex).min }, 'IS')
    : set;
