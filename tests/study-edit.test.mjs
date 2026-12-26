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

assert.equal(hook().setDailyGoal(90), true);
assert.equal(state.studies.dailyGoalMinutes, 90);
assert.equal(hook().setDailyGoal(''), false);

hook().addStudyTask({ title: 'A', dueDate: '2027-01-04' });
const id = state.todos[0].id;
const patch = { title: 'B', dueDate: '2027-01-05', priority: 'low', repeat: 'weekly' };
assert.equal(hook().updateStudyTask(id, patch), true);
assert.equal(state.todos[0].dueDate, '2027-01-05');
state.todos[0].alarmEnabled = true;
hook().updateStudyTask(id, { ...patch, dueDate: '2027-02-01' });
assert.equal(state.todos[0].dueDate, '2027-01-05');

state.studies = { ...state.studies, sessions: [{ id: 's1', minutes: 300, dateKey: '2027-01-04', mode: 'free', completedAt: 1799000000000 }] };
assert.equal(hook().updateSession('s1', { minutes: 45 }), true);
assert.equal(state.studies.sessions[0].minutes, 45);
hook().deleteSession('s1');
assert.equal(state.studies.sessions.length, 0);
console.log('study-edit: ok');
