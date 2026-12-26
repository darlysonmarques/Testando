import assert from 'node:assert/strict';
import { weeklyMuscleSets } from '../src/utils/muscleVolume.js';

const sets = (...types) => types.map((type) => ({ type }));
const state = {
  routines: [{ exercises: [{ name: 'Supino', muscle: 'Peito + Tríceps' }, { name: 'Remada', muscle: 'Costas' }] }],
  workoutLogs: [
    { id: 'a', dateKey: '2026-12-21', exerciseSummaries: [{ name: 'supino', sets: sets('AQ', 'SV', 'SV') }] },
    { id: 'b', dateKey: '2026-12-19', exerciseSummaries: [{ name: 'Remada', sets: sets('SV') }] }
  ]
};
assert.deepEqual(weeklyMuscleSets(state, '2026-12-26').map((r) => [r.muscle, r.sets]), [['Peito', 2], ['Tríceps', 2], ['Costas', 0]]);
console.log('muscle-volume: ok');
