// Backup com senha e aviso de cópia atrasada.
import assert from 'node:assert/strict';
import path from 'node:path';
import { encryptBackup, decryptBackup, isEncryptedBackup } from '../src/utils/backupCrypto.js';

const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) };
const s = await import('../src/utils/backupStatus.js');

const payload = { app: 'axion', exportedAt: '2026-12-25T12:00:00.000Z', state: { profile: { name: 'João' }, big: 'ç'.repeat(200000) } };
const locked = await encryptBackup(payload, 'senha-forte-1');
assert.ok(isEncryptedBackup(locked));
assert.ok(!JSON.stringify(locked).includes('João'), 'o conteúdo não pode ficar legível');
assert.deepEqual(await decryptBackup(JSON.parse(JSON.stringify(locked)), 'senha-forte-1'), payload);
await assert.rejects(decryptBackup(locked, 'errada-123'), /Senha incorreta/);
await assert.rejects(decryptBackup({ ...locked, iterations: 1e9 }, 'senha-forte-1'), /inválido/);
await assert.rejects(encryptBackup(payload, '123'), /pelo menos/);
assert.ok(!isEncryptedBackup(payload));

const D = 86400000;
const t = Date.UTC(2026, 11, 1);
assert.equal(s.getBackupWarning(t).show, false); // recém-instalado
assert.equal(s.getBackupWarning(t + 3 * D).show, true);
s.markExternalBackup(t + 3 * D);
assert.equal(s.getBackupWarning(t + 10 * D).show, false);
assert.deepEqual(s.getBackupWarning(t + 11 * D), { show: true, days: 8 });
s.snoozeBackupWarning(t + 11 * D);
assert.equal(s.getBackupWarning(t + 12 * D).show, false);
assert.equal(s.getBackupWarning(t + 15 * D).show, true);
console.log('external-backup: ok');
