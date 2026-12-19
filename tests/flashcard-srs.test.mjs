import assert from 'node:assert/strict';
import {
  formatIntervalLabel,
  getReviewQueueInfo,
  nextFlashcardState,
  previewIntervalLabels,
  reviewFlashcardState
} from '../src/studies/flashcardSrs.js';
import { normalizeFlashcardItem, normalizeStudiesState } from '../src/studies/studyMigration.js';

const TODAY = '2026-12-19';
const mk = (o = {}) => ({
  id: 'c' + Math.random(), subjectId: '', front: 'f', back: 'b', intervalDays: 0, easeFactor: 2.5,
  repetitions: 0, lapses: 0, learning: false, introducedDateKey: '', dueDateKey: TODAY, lastReviewedAt: null, createdAt: 1, ...o
});

// ---- Agendamento ----
let c = mk();
assert.equal(nextFlashcardState(c, 'good').dueInDays, 1, 'novo + Bom = 1 dia');
assert.equal(nextFlashcardState(c, 'easy').dueInDays, 2, 'novo + Fácil = 2 dias');
c = reviewFlashcardState(c, 'good', TODAY, 1000);
assert.equal(c.dueDateKey, '2026-12-20');
assert.equal(c.introducedDateKey, TODAY, 'primeira revisão marca o dia em que o novo foi introduzido');
c = reviewFlashcardState(c, 'good', '2026-12-20', 2000);
assert.equal(c.intervalDays, 6, 'segunda vez = 6 dias');
assert.equal(c.introducedDateKey, TODAY, 'não reintroduz');

// "De novo": fica na fila de hoje e a penalidade só conta uma vez
let a = reviewFlashcardState(mk({ repetitions: 4, intervalDays: 20, lastReviewedAt: 1 }), 'again', TODAY, 3000);
assert.equal(a.dueDateKey, TODAY, 'De novo volta hoje');
assert.equal(a.learning, true);
assert.equal(a.lapses, 1);
assert.equal(a.repetitions, 0);
const easeAfterFirst = a.easeFactor;
assert.ok(easeAfterFirst < 2.5);
a = reviewFlashcardState(a, 'again', TODAY, 4000);
assert.equal(a.lapses, 1, 'De novo repetido não soma lapso');
assert.equal(a.easeFactor, easeAfterFirst, 'De novo repetido não derruba a facilidade');
a = reviewFlashcardState(a, 'good', TODAY, 5000);
assert.equal(a.learning, false, 'lembrou: sai do aprendizado');
assert.equal(a.dueDateKey, '2026-12-20');

// ---- Rótulos dos botões ----
assert.equal(formatIntervalLabel(0), 'Hoje');
assert.equal(formatIntervalLabel(1), '1d');
assert.equal(formatIntervalLabel(29), '29d');
assert.equal(formatIntervalLabel(30), '1 mês');
assert.equal(formatIntervalLabel(90), '3 meses');
assert.equal(formatIntervalLabel(365), '1 ano');
assert.equal(formatIntervalLabel(400), '1,1 anos');
assert.deepEqual(previewIntervalLabels(mk()), { again: 'Hoje', hard: '1d', good: '1d', easy: '2d' });
const mature = mk({ repetitions: 3, intervalDays: 10, easeFactor: 2.5, lastReviewedAt: 1 });
assert.equal(previewIntervalLabels(mature).good, '25d');

// ---- Fila e limite de novos ----
const news = Array.from({ length: 30 }, (_, i) => mk({ id: 'n' + i, createdAt: i + 1 }));
let info = getReviewQueueInfo(news, { todayKey: TODAY, newPerDay: 20 });
assert.equal(info.queue.length, 20);
assert.equal(info.heldBackNew, 10);
assert.equal(info.queue[0].id, 'n0', 'novos na ordem de criação');
info = getReviewQueueInfo(news, { todayKey: TODAY, newPerDay: 0 });
assert.equal(info.queue.length, 30, '0 = sem limite');
assert.equal(info.heldBackNew, 0);

// 5 novos já introduzidos hoje consomem o limite
const withIntro = [
  ...Array.from({ length: 5 }, (_, i) => mk({ id: 'i' + i, introducedDateKey: TODAY, lastReviewedAt: 9, dueDateKey: '2026-12-20' })),
  ...news
];
info = getReviewQueueInfo(withIntro, { todayKey: TODAY, newPerDay: 10 });
assert.equal(info.queue.length, 5, 'limite 10 - 5 já introduzidos = 5 novos');
assert.equal(info.heldBackNew, 25);

// Ordem: atrasadas, novos, depois os que voltaram com "De novo"
const mixed = [
  mk({ id: 'learn', learning: true, repetitions: 0, lastReviewedAt: 5 }),
  mk({ id: 'new', createdAt: 1 }),
  mk({ id: 'old', dueDateKey: '2026-12-10', repetitions: 2, lastReviewedAt: 1 }),
  mk({ id: 'recent', dueDateKey: '2026-12-18', repetitions: 2, lastReviewedAt: 2 }),
  mk({ id: 'future', dueDateKey: '2026-12-25', repetitions: 2, lastReviewedAt: 3 })
];
assert.deepEqual(getReviewQueueInfo(mixed, { todayKey: TODAY }).queue.map((x) => x.id), ['old', 'recent', 'new', 'learn']);

// Filtro por matéria (o limite de novos continua global)
const subj = [mk({ id: 'a', subjectId: 'S1' }), mk({ id: 'b', subjectId: 'S2' })];
assert.deepEqual(getReviewQueueInfo(subj, { todayKey: TODAY, subjectId: 'S2' }).queue.map((x) => x.id), ['b']);

// ---- Normalização (salvar/restaurar backup) ----
const norm = normalizeFlashcardItem({ id: 'x', front: 'f', back: 'b', learning: true, introducedDateKey: TODAY });
assert.equal(norm.learning, true);
assert.equal(norm.introducedDateKey, TODAY);
assert.equal(normalizeFlashcardItem({ id: 'y', front: 'f', back: 'b', introducedDateKey: 'lixo' }).introducedDateKey, '');
assert.equal(normalizeFlashcardItem({ id: 'y', front: 'f', back: 'b' }).learning, false);
assert.equal(normalizeStudiesState({}).cardNewPerDay, 20, 'padrão para quem já tinha dados');
assert.equal(normalizeStudiesState({ cardNewPerDay: 0 }).cardNewPerDay, 0, '0 (sem limite) é preservado');
assert.equal(normalizeStudiesState({ cardNewPerDay: 50 }).cardNewPerDay, 50);

console.log('flashcard-srs: ok');
