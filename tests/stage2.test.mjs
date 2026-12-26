import assert from 'node:assert';
import { calcPlates } from '../src/utils/plates.js';
import { normalizeMeasures } from '../src/utils/bodyMeasures.js';
import { buildMeasuresCsv, buildWorkoutCsv } from '../src/utils/csv.js';

assert.deepStrictEqual(calcPlates(100, 20), { perSide: [{ kg: 25, count: 1 }, { kg: 15, count: 1 }], missing: 0 });
assert.strictEqual(calcPlates('61', 20).missing, 1);
assert.strictEqual(calcPlates(10, 20), null);
assert.deepStrictEqual(normalizeMeasures([{ date: '2026-01-01', waist: '80,5' }, { date: '2026-01-01', arm: 35 }]), [{ date: '2026-01-01', waist: 80.5, arm: 35 }]);
const csv = buildWorkoutCsv({ workoutLogs: [{ dateKey: '2026-01-02', routineName: '=A;B', exerciseSummaries: [{ name: 'Supino', wasDone: true, sets: [{ type: 'SV', weight: 62.5, reps: 8, rir: 2 }] }] }] });
assert.ok(csv.includes(`02/01/2026;"'=A;B";Supino;1;SV;62,5;8;;2;`), csv);
assert.ok(buildMeasuresCsv({ weightLog: [{ date: '2026-01-02', kg: 68 }] }).includes('02/01/2026;68;'));
assert.strictEqual(buildWorkoutCsv({}), '');
console.log('stage2: ok');
