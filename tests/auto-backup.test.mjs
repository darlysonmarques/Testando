// Backup automático diário: cria no máximo 1 por dia, guarda só os 3 mais recentes,
// ignora arquivo corrompido ao procurar o último e restaura de verdade.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { ROOT, bundle, createDom, sleep } from './helpers/dom.mjs';

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'axion-autobackup-'));
const entry = path.join(tmp, 'entry.js');
fs.writeFileSync(
  entry,
  `import * as ab from ${JSON.stringify(path.join(ROOT, 'src/autoBackup.js'))};
window.__ab = ab;`
);

try {
  const code = await bundle(entry);
  const { window: w, errors } = createDom();
  w.eval(code);
  await sleep(100);
  const ab = w.__ab;
  const STATE_KEY = 'axion_v69_state';

  const mem = new Map();
  ab.__setAutoBackupAdapter({
    list: async () => [...mem.keys()],
    read: async (n) => mem.get(n) || '',
    write: async (n, t) => { mem.set(n, t); },
    remove: async (n) => { mem.delete(n); }
  });
  const day = (d) => new Date(2026, 11, d, 12, 0, 0); // dezembro/2026, horário local

  // 1) Sem dados ainda: não cria nada
  assert.equal((w.localStorage.setItem('axion_auto_backup_enabled_v1', '1'), await ab.runAutoBackupIfDue({ now: day(14) })).status, 'nodata');
  assert.equal(mem.size, 0);

  // 2) Com dados: cria o backup do dia, sem áudio inline e com a referência idb preservada
  const state = {
    profile: { name: 'Teste', weight: 70 },
    notes: [
      { id: 'a', audioDataUrl: 'data:audio/mp4;base64,' + 'A'.repeat(3000) },
      { id: 'b', audioDataUrl: 'idb:abc123' }
    ]
  };
  w.localStorage.setItem(STATE_KEY, JSON.stringify(state));
  w.localStorage.setItem('axion_theme', 'claro');
  const created = await ab.runAutoBackupIfDue({ now: day(14) });
  assert.equal(created.status, 'created');
  assert.deepEqual([...mem.keys()], ['backup-2026-12-14.json']);
  const saved = JSON.parse(mem.get('backup-2026-12-14.json'));
  assert.equal(saved.app, 'axion');
  assert.equal(saved.auto, true);
  assert.equal(saved.state.profile.weight, 70);
  assert.equal(saved.state.notes[0].audioDataUrl, '', 'áudio inline não deve entrar no backup automático');
  assert.equal(saved.state.notes[1].audioDataUrl, 'idb:abc123');
  assert.equal(saved.settings.axion_theme, 'claro');

  // 3) No mesmo dia não duplica
  assert.equal((await ab.runAutoBackupIfDue({ now: day(14) })).status, 'exists');

  // 4) Guarda só os 3 mais recentes
  for (const d of [15, 16, 17]) assert.equal((await ab.runAutoBackupIfDue({ now: day(d) })).status, 'created');
  assert.deepEqual(
    (await ab.listAutoBackups()).map((b) => b.day),
    ['2026-12-17', '2026-12-16', '2026-12-15']
  );
  assert.equal(mem.size, 3, 'o backup mais antigo deveria ter sido apagado');

  // 5) Sobra de gravação interrompida é limpa
  mem.set('backup-2026-12-18.json.tmp', '{');
  assert.equal((await ab.runAutoBackupIfDue({ now: day(18) })).status, 'created');
  assert.ok(![...mem.keys()].some((k) => k.endsWith('.tmp')), 'arquivo .tmp deveria ser removido');

  // 6) Desativado: não cria
  w.localStorage.setItem('axion_auto_backup_enabled_v1', '0');
  assert.equal((await ab.runAutoBackupIfDue({ now: day(19) })).status, 'disabled');
  w.localStorage.setItem('axion_auto_backup_enabled_v1', '1');

  // 7) Se o mais novo estiver corrompido, usa o anterior
  assert.equal((await ab.getLatestAutoBackup()).day, '2026-12-18');
  mem.set('backup-2026-12-18.json', '{corrompido');
  const latest = await ab.getLatestAutoBackup();
  assert.equal(latest.day, '2026-12-17');

  // 8) Restaurar: o estado volta ao do backup e o estado atual vira cópia de segurança
  w.localStorage.setItem(STATE_KEY, JSON.stringify({ profile: { name: 'Outro', weight: 99 } }));
  await ab.restoreAutoBackup(latest.payload);
  assert.equal(JSON.parse(w.localStorage.getItem(STATE_KEY)).profile.weight, 70);
  assert.equal(JSON.parse(w.localStorage.getItem('axion_pre_import_backup')).state.profile.weight, 99);

  // 9) Restaurar um backup específico e atualizar o de hoje quando algo mudou
  assert.equal((await ab.getAutoBackup('backup-2026-12-16.json')).state.profile.weight, 70);
  assert.equal((await ab.runAutoBackupIfDue({ now: day(20), refresh: true })).status, 'created');
  assert.equal((await ab.runAutoBackupIfDue({ now: day(20), refresh: true })).status, 'exists');
  w.localStorage.setItem(STATE_KEY, JSON.stringify({ profile: { name: 'Novo', weight: 81 } }));
  assert.equal((await ab.runAutoBackupIfDue({ now: day(20), refresh: true })).status, 'created');
  assert.equal(JSON.parse(mem.get('backup-2026-12-20.json')).state.profile.weight, 81);

  assert.deepEqual(errors, []);
  console.log('auto-backup: ok');
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
}
process.exit(0);
