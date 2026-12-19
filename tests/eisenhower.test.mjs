import assert from 'node:assert/strict';
import {
  EISENHOWER_QUADRANTS,
  describeClassification,
  flagToSelectValue,
  getQuadrantId,
  getQuadrantInfo,
  getTodoClassification,
  getTodoQuadrantId,
  isTodoClassified,
  normalizeEisenhowerFlag,
  selectValueToFlag,
  withClassification
} from '../src/utils/eisenhower.js';

// ---- Os quatro quadrantes ----
assert.deepEqual(EISENHOWER_QUADRANTS.map((q) => q.id), ['q1', 'q2', 'q3', 'q4']);
assert.deepEqual(EISENHOWER_QUADRANTS.map((q) => q.label), ['Fazer agora', 'Planejar', 'Delegar', 'Eliminar']);

// ---- Combinação importância x urgência ----
assert.equal(getQuadrantId(true, true), 'q1');
assert.equal(getQuadrantId(true, false), 'q2');
assert.equal(getQuadrantId(false, true), 'q3');
assert.equal(getQuadrantId(false, false), 'q4');

// ---- Só há quadrante com os dois campos definidos ----
assert.equal(getQuadrantId(true, null), null);
assert.equal(getQuadrantId(null, false), null);
assert.equal(getQuadrantId(undefined, undefined), null);
assert.equal(getQuadrantId('true', 'false'), null, 'texto não vale como booleano');
assert.equal(getQuadrantId(1, 0), null, 'número não vale como booleano');
assert.equal(normalizeEisenhowerFlag(true), true);
assert.equal(normalizeEisenhowerFlag(false), false);
assert.equal(normalizeEisenhowerFlag(undefined), null);

// ---- Tarefas antigas (sem os campos) continuam válidas e sem quadrante ----
const legacy = { id: 'todo_1', title: 'Antiga', priority: 'high', area: 'estudos', dueDate: '2026-12-19', completed: false };
assert.deepEqual(getTodoClassification(legacy), { important: null, urgent: null });
assert.equal(getTodoQuadrantId(legacy), null);
assert.equal(isTodoClassified(legacy), false);
assert.equal(getTodoQuadrantId(null), null);
assert.equal(getTodoQuadrantId(undefined), null);

// ---- Prioridade alta NÃO vira urgência nem importância ----
assert.equal(getTodoQuadrantId({ priority: 'high' }), null);
assert.equal(getTodoQuadrantId({ priority: 'low', important: true, urgent: true }), 'q1', 'prioridade baixa não afeta o quadrante');
assert.equal(getTodoQuadrantId({ priority: 'high', important: false, urgent: false }), 'q4', 'prioridade alta não afeta o quadrante');

// ---- Reclassificar muda só a classificação ----
const full = {
  id: 'todo_2',
  title: 'Entregar projeto',
  area: 'projetos',
  priority: 'medium',
  dueDate: '2026-12-20',
  dueTime: '09:30',
  alarmEnabled: true,
  myDay: false,
  repeat: 'weekly',
  completed: false,
  completedDate: '',
  subtasks: [{ id: 'sub_1', text: 'Revisar', done: false }],
  createdAt: 1766000000000,
  important: true,
  urgent: false
};
const snapshot = JSON.stringify(full);
const moved = withClassification(full, { important: true, urgent: true });
assert.equal(getTodoQuadrantId(moved), 'q1');
assert.equal(JSON.stringify(full), snapshot, 'o original não pode ser alterado');
const { important: _i, urgent: _u, ...restMoved } = moved;
const { important: _i2, urgent: _u2, ...restFull } = full;
assert.deepEqual(restMoved, restFull, 'data, prioridade, subtarefas, alarme e id permanecem iguais');

// ---- Limpar a classificação volta a "sem classificação" ----
const cleared = withClassification(moved, { important: null, urgent: null });
assert.equal(getTodoQuadrantId(cleared), null);
assert.equal(cleared.dueDate, full.dueDate);

// ---- Recorrência copia a tarefa com ...target: a classificação acompanha ----
const nextOccurrence = { ...full, id: 'todo_3', dueDate: '2026-12-27', completed: false };
assert.equal(getTodoQuadrantId(nextOccurrence), 'q2');

// ---- Persistência: ida e volta por JSON (localStorage e backup) ----
const roundTrip = JSON.parse(JSON.stringify({ todos: [full, legacy, cleared] }));
assert.equal(getTodoQuadrantId(roundTrip.todos[0]), 'q2');
assert.equal(getTodoQuadrantId(roundTrip.todos[1]), null);
assert.equal(getTodoQuadrantId(roundTrip.todos[2]), null);
assert.equal(roundTrip.todos[1].priority, 'high');

// ---- Textos de apoio ----
assert.equal(getQuadrantInfo('q2').description, 'Importante, não urgente');
assert.equal(getQuadrantInfo('zz'), null);
assert.equal(describeClassification(true, false), 'Q2 · Planejar');
assert.equal(describeClassification(null, null), 'Sem classificação');
assert.equal(describeClassification(true, null), 'Falta definir a urgência');
assert.equal(describeClassification(null, false), 'Falta definir a importância');

// ---- Ponte com os seletores do formulário ----
assert.equal(flagToSelectValue(true), 'yes');
assert.equal(flagToSelectValue(false), 'no');
assert.equal(flagToSelectValue(null), '');
assert.equal(selectValueToFlag('yes'), true);
assert.equal(selectValueToFlag('no'), false);
assert.equal(selectValueToFlag(''), null);
assert.equal(selectValueToFlag(undefined), null);

console.log('OK: eisenhower (regras, tarefas antigas, reclassificação, persistência).');
