// Sugestão de carga a partir das séries de trabalho da última sessão (history.sets).
const MAX_REPS = 12;

const fmt = (n) => String(n).replace('.', ',');

/** { weight, reps, reason, text } ou null quando não há histórico com repetições. */
export const suggestLoad = (sets) => {
  const work = (sets || []).filter((s) => s.type !== 'AQ' && s.type !== 'IS' && Number(s.reps) > 0);
  if (!work.length) return null;
  const weight = Math.max(...work.map((s) => Number(s.weight) || 0));
  const top = work.filter((s) => (Number(s.weight) || 0) === weight);
  const reps = Math.min(...top.map((s) => Number(s.reps)));
  const rir = Math.min(...top.map((s) => Number(s.rir) || 0));
  let next = { weight, reps: reps + 1, reason: rir === 0 ? 'você chegou à falha' : 'ganhe 1 repetição antes de subir' };
  if (weight > 0 && (rir >= 2 || reps >= MAX_REPS)) {
    next = {
      weight: weight + (weight < 10 ? 1 : 2.5),
      // Subindo por ter chegado ao teto de repetições, recomeça um pouco abaixo.
      reps: reps >= MAX_REPS ? 8 : reps,
      reason: reps >= MAX_REPS ? `você fez ${MAX_REPS} repetições ou mais` : 'sobraram repetições'
    };
  }
  return { ...next, text: `${fmt(next.weight)} kg × ${next.reps}` };
};
