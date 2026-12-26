import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { useStudies } from '../src/hooks/useStudies.js';

let state = { todos: [], studies: {} };
const setState = (fn) => { state = fn(state); };
const hook = () => {
  let api;
  renderToString(createElement(() => { api = useStudies({ state, setState, triggerToast: () => {} }); return null; }));
  return api;
};

assert.equal(hook().setStudyGoals(90, 500), true);
assert.equal(state.studies.dailyGoalMinutes, 90);
assert.equal(state.studies.weeklyGoalMinutes, 500);
assert.equal(hook().setStudyGoals('', 0), false);

hook().addStudyTask({ title: 'A', dueDate: '2027-01-04' });
const id = state.todos[0].id;
const patch = { title: 'B', dueDate: '2027-01-05', priority: 'low', repeat: 'weekly' };
assert.equal(hook().updateStudyTask(id, patch), true);
assert.equal(state.todos[0].dueDate, '2027-01-05');
state.todos[0] = { ...state.todos[0], alarmEnabled: true, dueTime: '08:00' };
state.alarms = [{ id: 'a', linkedTodoId: id, label: 'B', enabled: false }];
hook().updateStudyTask(id, { ...patch, title: 'C' });
assert.match(state.alarms[0].label, /C/);
assert.equal(state.alarms[0].enabled, false);
assert.equal(hook().updateStudyTask(id, { ...patch, dueDate: '2020-01-01' }), false);
assert.equal(hook().updateStudyTask(id, { ...patch, dueDate: '2099-02-01' }), true);
assert.deepEqual(state.alarms[0].specificDates, ['2099-02-01']);

state.studies = { ...state.studies, sessions: [{ id: 's1', minutes: 300, dateKey: '2027-01-04', mode: 'free', completedAt: 1799000000000 }] };
assert.equal(hook().updateSession('s1', { minutes: 45 }), true);
assert.equal(state.studies.sessions[0].minutes, 45);
hook().deleteSession('s1');
assert.equal(state.studies.sessions.length, 0);
console.log('study-edit: ok');
