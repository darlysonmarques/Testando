import assert from 'node:assert/strict';
import { applyFinanceQuickEdit, applyTaskQuickEdit, getTaskAlarmDateKey, validateTaskQuickEdit } from '../src/utils/alarmQuickEdit.js';
import { isTodoForToday } from '../src/utils/todoHelpers.js';

const TODAY = '2026-12-19'; // sábado
const SAT = new Date(2026, 11, 19, 12, 0, 0);
const MON = new Date(2026, 11, 21, 12, 0, 0);

// ---- Regra do "Hoje" ----
assert.equal(isTodoForToday({ title: 'a', dueDate: '', repeat: 'daily' }, TODAY, SAT), true, 'diária sem data é de hoje');
assert.equal(isTodoForToday({ title: 'a', dueDate: '', repeat: 'none' }, TODAY, SAT), false, 'sem data e sem repetição não é de hoje');
assert.equal(isTodoForToday({ dueDate: '', repeat: 'weekdays' }, TODAY, SAT), false, 'Seg–Sex não cai no sábado');
assert.equal(isTodoForToday({ dueDate: '', repeat: 'weekdays' }, '2026-12-21', MON), true, 'Seg–Sex cai na segunda');
assert.equal(isTodoForToday({ dueDate: '2026-12-23', repeat: 'daily' }, TODAY, SAT), false, 'com data futura segue a data');
assert.equal(isTodoForToday({ dueDate: '', repeat: 'none', myDay: true }, TODAY, SAT), true, 'marcada em Hoje');
assert.equal(isTodoForToday({ dueDate: TODAY, repeat: 'none' }, TODAY, SAT), true, 'vence hoje');
assert.equal(isTodoForToday({ dueDate: '2020-01-01', repeat: 'none', completed: false }, TODAY, SAT), true, 'atrasada');
assert.equal(isTodoForToday(null, TODAY, SAT), false);

// ---- Edição rápida de tarefa ----
const base = {
  currentRotationWeek: 'A',
  alarms: [{ id: 'al_todo_t1', notiId: 5001, linkedTodoId: 't1', time: '15:30', enabled: true, scheduleMode: 'calendar', specificDates: [TODAY] }],
  todos: [
    { id: 't1', title: 'Comprar álcool', dueDate: '', dueTime: '15:30', alarmEnabled: true, myDay: false, repeat: 'daily', area: 'pessoal', priority: 'high', subtasks: [] },
    { id: 't2', title: 'Outra', dueDate: '', dueTime: '', alarmEnabled: false }
  ]
};

assert.equal(getTaskAlarmDateKey({ dueDate: '' }, TODAY), TODAY);
assert.equal(getTaskAlarmDateKey({ dueDate: '2026-12-23' }, TODAY), '2026-12-23');

let next = applyTaskQuickEdit(base, 't1', { time: '17:45', date: '', alarmEnabled: true }, TODAY);
assert.equal(next.todos[0].dueTime, '17:45');
assert.equal(next.todos[0].alarmEnabled, true);
assert.equal(next.todos[0].repeat, 'daily', 'não perde a repetição');
assert.equal(next.todos[1], base.todos[1], 'outras tarefas intactas');
const linked = next.alarms.filter((a) => a.linkedTodoId === 't1');
assert.equal(linked.length, 1, 'um só alarme vinculado');
assert.equal(linked[0].time, '17:45');
assert.equal(linked[0].enabled, true);
assert.deepEqual(linked[0].specificDates, [TODAY]);

// mudar a data para outro dia tira de "Meu Dia"; para hoje, coloca
next = applyTaskQuickEdit({ ...base, todos: [{ ...base.todos[0], myDay: true }, base.todos[1]] }, 't1', { time: '15:30', date: '2026-12-23', alarmEnabled: true }, TODAY);
assert.equal(next.todos[0].myDay, false);
assert.equal(next.todos[0].dueDate, '2026-12-23');
assert.deepEqual(next.alarms.find((a) => a.linkedTodoId === 't1').specificDates, ['2026-12-23']);
next = applyTaskQuickEdit(base, 't1', { time: '15:30', date: TODAY, alarmEnabled: true }, TODAY);
assert.equal(next.todos[0].myDay, true);
// data inalterada mantém o "Hoje" como estava
next = applyTaskQuickEdit({ ...base, todos: [{ ...base.todos[0], myDay: true }, base.todos[1]] }, 't1', { time: '16:00', date: '', alarmEnabled: true }, TODAY);
assert.equal(next.todos[0].myDay, true);

// desligar o alarme desativa o alarme vinculado e mantém a hora na tarefa
next = applyTaskQuickEdit(base, 't1', { time: '15:30', date: '', alarmEnabled: false }, TODAY);
assert.equal(next.todos[0].alarmEnabled, false);
assert.equal(next.todos[0].dueTime, '15:30');
assert.equal(next.alarms.find((a) => a.linkedTodoId === 't1').enabled, false);

// tarefa inexistente: state igual
assert.equal(applyTaskQuickEdit(base, 'nope', { time: '10:00', date: '', alarmEnabled: true }, TODAY), base);

// ---- Validação ----
const NOW = new Date(2026, 11, 19, 15, 0, 0).getTime();
assert.equal(validateTaskQuickEdit({ time: '16:00', date: '', alarmEnabled: true }, NOW), '');
assert.match(validateTaskQuickEdit({ time: '14:00', date: '', alarmEnabled: true }, NOW), /futura/);
assert.equal(validateTaskQuickEdit({ time: '14:00', date: '2026-12-20', alarmEnabled: true }, NOW), '');
assert.match(validateTaskQuickEdit({ time: '', date: '', alarmEnabled: true }, NOW), /hora/);
assert.equal(validateTaskQuickEdit({ time: '14:00', date: '', alarmEnabled: false }, NOW), '', 'alarme desligado não valida futuro');

// ---- Edição rápida de despesa ----
const fin = {
  finances: {
    totalBalance: 100,
    entries: [
      { id: 'f1', kind: 'expense', title: 'Aluguel', amount: 1500, dueDate: '2026-12-25', paid: false, alarmEnabled: true, alarmTime: '09:00', alarmAdvance: 'same_day', alarmLastFiredKey: 'x' },
      { id: 'f2', kind: 'expense', title: 'Luz', amount: 90, paid: false }
    ]
  }
};
let nf = applyFinanceQuickEdit(fin, 'f1', { time: '08:15', advance: '1_day_before', alarmEnabled: true });
assert.equal(nf.finances.entries[0].alarmTime, '08:15');
assert.equal(nf.finances.entries[0].alarmAdvance, '1_day_before');
assert.equal(nf.finances.entries[0].alarmLastFiredKey, '', 'reinicia o disparo');
assert.equal(nf.finances.entries[0].amount, 1500);
assert.equal(nf.finances.totalBalance, 100, 'saldo intacto');
assert.equal(nf.finances.entries[1], fin.finances.entries[1]);
nf = applyFinanceQuickEdit(fin, 'f1', { time: '', advance: 'qualquer', alarmEnabled: false });
assert.equal(nf.finances.entries[0].alarmEnabled, false);
assert.equal(nf.finances.entries[0].alarmTime, '09:00');
assert.equal(nf.finances.entries[0].alarmAdvance, 'same_day');
assert.equal(applyFinanceQuickEdit(fin, 'nope', { time: '10:00', advance: 'same_day', alarmEnabled: true }), fin);

console.log('alarm-quick-edit: ok');
