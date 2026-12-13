import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';

const fixturePath = path.resolve('tests/fixtures/sample-backup.json');
const rawFixture = fs.readFileSync(fixturePath, 'utf-8');
const parsed = JSON.parse(rawFixture);

assert.equal(parsed.format, 'apexpulse-backup-v1');
assert.ok(parsed.state && typeof parsed.state === 'object', 'Fixture deve conter objeto state');

const memoryStore = new Map();
const STATE_KEY = 'apexpulse_v69_state';

function saveState(nextState) {
  memoryStore.set(STATE_KEY, JSON.stringify(nextState));
}

function loadState() {
  const raw = memoryStore.get(STATE_KEY);
  return raw ? JSON.parse(raw) : null;
}

function restoreFromBackup(payload) {
  assert.ok(payload && payload.state && typeof payload.state === 'object', 'Backup inválido');
  return JSON.parse(JSON.stringify(payload.state));
}

const restored = restoreFromBackup(parsed);
saveState(restored);
const reloaded = loadState();

assert.equal(reloaded.profile.weight, 66.4);
assert.equal(reloaded.waterGoal, 2380);
assert.equal(reloaded.calorieGoal, 2450);
assert.equal(reloaded.weightLog.length, 2);
assert.equal(reloaded.supplements[0].name, 'Creatina');

console.log('OK: teste de carregar, salvar e restaurar backup concluído.');
