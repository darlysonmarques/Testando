import { formatIsoDateKey, parseLocalDateKey } from '../utils/dates.js';

// Revisão espaçada (SM-2 simplificado) e fila diária dos flashcards.
// Funções puras: a tela e o hook usam as mesmas regras (e o teste também).

export const DEFAULT_NEW_PER_DAY = 20;
export const NEW_PER_DAY_OPTIONS = [5, 10, 20, 50, 0]; // 0 = sem limite

const QUALITY = { again: 1, hard: 3, good: 4, easy: 5 };

export const addDaysToDateKey = (dateKey, deltaDays) => {
  const dt = parseLocalDateKey(dateKey) || new Date();
  const next = new Date(dt.getFullYear(), dt.getMonth(), dt.getDate() + Math.round(deltaDays));
  return formatIsoDateKey(next.getFullYear(), next.getMonth(), next.getDate());
};

// Cartão que ainda nunca foi revisado.
export const isNewCard = (card) => !card || !card.lastReviewedAt;

const adjustEase = (ease, q) =>
  Math.min(3.5, Math.max(1.3, Number((ease + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02))).toFixed(2))));

/**
 * Próximo estado do cartão para uma nota.
 * "De novo" mantém o cartão na fila de hoje (learning) até ele ser lembrado; a penalidade de
 * facilidade e de lapso só conta na primeira vez, para apertar "De novo" várias vezes não zerar o cartão.
 * Devolve { easeFactor, repetitions, intervalDays, lapses, learning, dueInDays }.
 */
export function nextFlashcardState(card, rating) {
  const q = QUALITY[rating] || QUALITY.good;
  let ease = Number(card.easeFactor) || 2.5;
  let reps = Number(card.repetitions) || 0;
  let interval = Number(card.intervalDays) || 0;
  let lapses = Number(card.lapses) || 0;

  if (rating === 'again') {
    if (!card.learning) {
      lapses += 1;
      ease = adjustEase(ease, q);
    }
    return { easeFactor: ease, repetitions: 0, intervalDays: 1, lapses, learning: true, dueInDays: 0 };
  }

  if (reps === 0) interval = 1;
  else if (reps === 1) interval = 6;
  else interval = Math.max(1, Math.round(interval * ease));

  if (rating === 'hard') interval = Math.max(1, Math.round(interval * 0.8));
  if (rating === 'easy') interval = Math.max(2, Math.round(interval * 1.3));
  reps += 1;
  ease = adjustEase(ease, q);

  return { easeFactor: ease, repetitions: reps, intervalDays: interval, lapses, learning: false, dueInDays: interval };
}

// Aplica a nota ao cartão e devolve o cartão atualizado.
export function reviewFlashcardState(card, rating, todayKey, now = Date.now()) {
  const st = nextFlashcardState(card, rating);
  return {
    ...card,
    easeFactor: st.easeFactor,
    repetitions: st.repetitions,
    intervalDays: st.intervalDays,
    lapses: st.lapses,
    learning: st.learning,
    dueDateKey: addDaysToDateKey(todayKey, st.dueInDays),
    lastReviewedAt: now,
    introducedDateKey: isNewCard(card) ? todayKey : card.introducedDateKey || ''
  };
}

// "1d", "12d", "2 meses", "1,5 ano" — o que o botão mostra como próximo intervalo.
export function formatIntervalLabel(days) {
  const d = Math.max(0, Math.round(Number(days) || 0));
  if (d === 0) return 'Hoje';
  if (d < 30) return `${d}d`;
  if (d < 365) {
    const m = Math.round(d / 30);
    return m === 1 ? '1 mês' : `${m} meses`;
  }
  const y = Math.round((d / 365) * 10) / 10;
  return y === 1 ? '1 ano' : `${String(y).replace('.', ',')} anos`;
}

export function previewIntervalLabels(card) {
  const out = {};
  ['again', 'hard', 'good', 'easy'].forEach((r) => {
    out[r] = formatIntervalLabel(nextFlashcardState(card, r).dueInDays);
  });
  return out;
}

/**
 * Fila de revisão de hoje: revisões atrasadas (mais antigas primeiro), depois os cartões novos
 * (respeitando o limite diário) e, por último, os que voltaram com "De novo".
 * `heldBackNew` = quantos novos vencidos ficaram de fora pelo limite.
 */
export function getReviewQueueInfo(cards, { todayKey, newPerDay = DEFAULT_NEW_PER_DAY, subjectId = 'all' } = {}) {
  const all = Array.isArray(cards) ? cards : [];
  const inScope = all.filter((c) => subjectId === 'all' || c.subjectId === subjectId);
  const due = inScope.filter((c) => (c.dueDateKey || todayKey) <= todayKey);

  const review = due
    .filter((c) => !isNewCard(c) && !c.learning)
    .sort((a, b) => String(a.dueDateKey).localeCompare(String(b.dueDateKey)) || (a.lastReviewedAt || 0) - (b.lastReviewedAt || 0));
  const learning = due.filter((c) => !isNewCard(c) && c.learning).sort((a, b) => (a.lastReviewedAt || 0) - (b.lastReviewedAt || 0));
  const freshAll = due.filter(isNewCard).sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));

  const limit = Number(newPerDay) > 0 ? Number(newPerDay) : Infinity;
  const introducedToday = all.filter((c) => c.introducedDateKey === todayKey).length;
  const slots = Math.max(0, limit - introducedToday);
  const fresh = freshAll.slice(0, slots === Infinity ? freshAll.length : slots);

  return { queue: [...review, ...fresh, ...learning], heldBackNew: freshAll.length - fresh.length };
}
