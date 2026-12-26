import assert from 'node:assert/strict';
import { suggestLoad } from '../src/utils/progression.js';
import { linkedInfo, skipsRest } from '../src/utils/superset.js';

const set = (weight, reps, rir, type = 'SV') => ({ weight, reps, rir, type });
assert.equal(suggestLoad([set(20, 8, 2)]).text, '22,5 kg × 8');
assert.equal(suggestLoad([set(20, 8, 0)]).text, '20 kg × 9');
assert.equal(suggestLoad([set(8, 12, 0)]).text, '9 kg × 8');
assert.equal(suggestLoad([set(10, 5, 3, 'AQ')]), null);

const list = [
  { id: 'a', muscle: 'Peito', linkNext: true, sets: [{}] },
  { id: 'b', muscle: 'Costas', sets: [{}] },
  { id: 'c', muscle: 'Peito', sets: [{}] }
];
assert.equal(linkedInfo(list, 1).name, 'Superset');
assert.equal(linkedInfo(list, 2), null);
assert.equal(skipsRest(list, 'a'), true);
assert.equal(skipsRest(list, 'b'), false);
console.log('progression-superset: ok');
