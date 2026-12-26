import assert from 'node:assert/strict';
import { todayTraining } from '../src/utils/todayTraining.js';

const routines = [{ id: 'l', name: 'Legs', days: [1] }];
const saturday = new Date(2026, 11, 26, 13, 0);
const cycle = { mode: 'cycle', steps: [{ id: 'a', routineId: null }], pos: 0, date: '2026-12-26' };
assert.equal(todayTraining({ routines, selectedRoutineId: 'l', workoutPlan: cycle }, saturday).label, 'Folga');
assert.equal(todayTraining({ routines, selectedRoutineId: 'l' }, saturday).label, 'Folga');
assert.equal(todayTraining({ routines, selectedRoutineId: 'l' }, new Date(2026, 11, 28)).label, 'Legs');
console.log('today-training: ok');
