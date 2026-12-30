// Backup automático diário do Axion.
// - No máximo 1 backup por dia, criado quando o app abre ou volta ao primeiro plano.
// - Guarda os 3 mais recentes no armazenamento privado do app (Android: pasta files/auto-backups;
//   navegador: IndexedDB). Nada sai do aparelho.
// - Não inclui áudios gravados (ver buildLightBackupPayload em storage.js).
// - Se o app não abrir, a tela de Recuperação (main.jsx) oferece restaurar o último backup válido.

import { Capacitor } from '@capacitor/core';
import { Filesystem, Directory, Encoding } from '@capacitor/filesystem';
import { applyBackupPayload, buildBackupWithReport, buildLightBackupPayload, inlineBackupPhotos, isValidBackupApp } from './storage.js';
import { logSoft } from './log.js';
import { getStateRaw } from './stateStore.js';

export const AUTO_BACKUP_KEEP = 3;
export const AUTO_BACKUP_ENABLED_KEY = 'axion_auto_backup_enabled_v1';
const DIR = 'auto-backups';
const TMP_SUFFIX = '.tmp';
const NAME_RE = /^backup-(\d{4}-\d{2}-\d{2})\.json$/;
const FIRST_RUN_DELAY_MS = 6000;

// ---------------------------------------------------------------------------
// Armazenamento (adaptadores). Todos expõem: list(), read(nome), write(nome, texto), remove(nome)
// ---------------------------------------------------------------------------
function nativeAdapter() {
  return {
    async list() {
      try {
        const r = await Filesystem.readdir({ path: DIR, directory: Directory.Data });
        return (r.files || []).map((f) => (typeof f === 'string' ? f : f.name));
      } catch (_) {
        return []; // a pasta ainda não existe
      }
    },
    async read(name) {
      const r = await Filesystem.readFile({ path: `${DIR}/${name}`, directory: Directory.Data, encoding: Encoding.UTF8 });
      return typeof r.data === 'string' ? r.data : '';
    },
    async size(name) {
      return (await Filesystem.stat({ path: `${DIR}/${name}`, directory: Directory.Data })).size || 0;
    },
    async write(name, text) {
      // Grava em arquivo temporário e renomeia: um backup pela metade nunca vira "o último backup".
      const tmp = name + TMP_SUFFIX;
      await Filesystem.writeFile({
        path: `${DIR}/${tmp}`,
        data: text,
        directory: Directory.Data,
        encoding: Encoding.UTF8,
        recursive: true
      });
      await Filesystem.rename({
        from: `${DIR}/${tmp}`,
        to: `${DIR}/${name}`,
        directory: Directory.Data,
        toDirectory: Directory.Data
      });
    },
    async remove(name) {
      await Filesystem.deleteFile({ path: `${DIR}/${name}`, directory: Directory.Data });
    }
  };
}

function idbAdapter() {
  const open = () =>
    new Promise((resolve, reject) => {
      if (typeof indexedDB === 'undefined') {
        reject(new Error('IndexedDB indisponível'));
        return;
      }
      const req = indexedDB.open('axion_autobackup', 1);
      req.onupgradeneeded = () => req.result.createObjectStore('files');
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  const run = async (mode, fn) => {
    const db = await open();
    try {
      return await new Promise((resolve, reject) => {
        const tx = db.transaction('files', mode);
        const req = fn(tx.objectStore('files'));
        tx.oncomplete = () => resolve(req ? req.result : undefined);
        tx.onerror = () => reject(tx.error);
        tx.onabort = () => reject(tx.error || new Error('Transação abortada'));
      });
    } finally {
      db.close();
    }
  };
  return {
    list: () => run('readonly', (st) => st.getAllKeys()).then((k) => k || []).catch(() => []),
    read: (name) => run('readonly', (st) => st.get(name)).then((v) => (typeof v === 'string' ? v : '')),
    write: (name, text) => run('readwrite', (st) => st.put(text, name)),
    remove: (name) => run('readwrite', (st) => st.delete(name))
  };
}

let adapterOverride = null;
// Só para testes: troca o armazenamento por um em memória.
export function __setAutoBackupAdapter(adapter) {
  adapterOverride = adapter;
}

function getAdapter() {
  if (adapterOverride) return adapterOverride;
  return Capacitor.isNativePlatform() ? nativeAdapter() : idbAdapter();
}

// ---------------------------------------------------------------------------
// Configuração
// ---------------------------------------------------------------------------
export function isAutoBackupEnabled() {
  try {
    return localStorage.getItem(AUTO_BACKUP_ENABLED_KEY) === '1';
  } catch (_) {
    return false;
  }
}

export function setAutoBackupEnabled(enabled) {
  try {
    localStorage.setItem(AUTO_BACKUP_ENABLED_KEY, enabled ? '1' : '0');
  } catch (e) {
    logSoft('auto-backup-config', e);
  }
}

export const TIME_KEY = 'axion_auto_backup_time_v1';
export const AUDIO_KEY = 'axion_auto_backup_audio_v1';
export const PUBLIC_KEY = 'axion_auto_backup_public_v1';
export const PUBLIC_DIR = 'Axion';

export function getPref(key, fallback = '') {
  try {
    return localStorage.getItem(key) ?? fallback;
  } catch (_) {
    return fallback;
  }
}

export function setPref(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch (e) {
    logSoft('auto-backup-config', e);
  }
}

// Quem já tinha backups (antes o padrão era ligado) continua com o automático ativo.
export async function keepEnabledForExistingUsers() {
  if (getPref(AUTO_BACKUP_ENABLED_KEY, null) === null && (await listAutoBackups()).length) {
    setAutoBackupEnabled(true);
  }
}

// Cópia visível em Documentos/Axion (só Android). Mantém as mais recentes que o app consegue apagar.
async function writePublicCopy(day, text) {
  const save = (file) =>
    Filesystem.writeFile({ path: `${PUBLIC_DIR}/${file}`, data: text, directory: Directory.Documents, encoding: Encoding.UTF8, recursive: true });
  try {
    await save(`axion-backup-${day}.json`);
  } catch (_) {
    // arquivo de uma instalação anterior não pode ser sobrescrito: usa outro nome
    await save(`axion-backup-${day}-${Date.now()}.json`);
  }
  try {
    const r = await Filesystem.readdir({ path: PUBLIC_DIR, directory: Directory.Documents });
    const names = (r.files || []).map((x) => x.name || x).filter((n) => /^axion-backup-\d{4}-\d{2}-\d{2}(-\d+)?\.json$/.test(n));
    for (const n of names.sort().reverse().slice(AUTO_BACKUP_KEEP)) {
      await Filesystem.deleteFile({ path: `${PUBLIC_DIR}/${n}`, directory: Directory.Documents });
    }
  } catch (e) {
    logSoft('auto-backup-public-prune', e);
  }
}

export function localDay(date = new Date()) {
  const p = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${p(date.getMonth() + 1)}-${p(date.getDate())}`;
}

// "2026-12-16" -> "16/12/2026"
export function formatBackupDay(day) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(day || ''));
  return m ? `${m[3]}/${m[2]}/${m[1]}` : String(day || '');
}

// ---------------------------------------------------------------------------
// Operações
// ---------------------------------------------------------------------------
// Backups existentes, do mais novo para o mais antigo.
export async function listAutoBackups() {
  const names = await getAdapter().list();
  return names
    .map((name) => ({ name, m: NAME_RE.exec(String(name)) }))
    .filter((x) => x.m)
    .map((x) => ({ name: x.name, day: x.m[1] }))
    .sort((a, b) => (a.day < b.day ? 1 : a.day > b.day ? -1 : 0));
}

function isRestorablePayload(p) {
  return Boolean(
    p &&
      isValidBackupApp(p.app) &&
      p.state &&
      typeof p.state === 'object' &&
      !Array.isArray(p.state) &&
      p.state.profile &&
      typeof p.state.profile === 'object'
  );
}

// Lê o backup válido mais recente. Se o mais novo estiver ilegível, cai para o anterior.
export async function getLatestAutoBackup() {
  const adapter = getAdapter();
  const items = await listAutoBackups();
  for (const item of items) {
    try {
      const payload = JSON.parse(await adapter.read(item.name));
      if (isRestorablePayload(payload)) return { name: item.name, day: item.day, exportedAt: payload.exportedAt || '', payload };
    } catch (_) {
      /* arquivo ilegível: tenta o anterior */
    }
  }
  return null;
}

export async function restoreAutoBackup(payload) {
  if (!isRestorablePayload(payload)) throw new Error('Backup automático inválido.');
  await applyBackupPayload(payload);
}

// Um backup específico da lista (null se estiver ilegível).
export async function getAutoBackup(name) {
  try {
    const payload = JSON.parse(await getAdapter().read(name));
    return isRestorablePayload(payload) ? payload : null;
  } catch (_) {
    return null;
  }
}

export async function getAutoBackupsBytes() {
  const adapter = getAdapter();
  let total = 0;
  for (const item of await listAutoBackups()) {
    try {
      total += adapter.size ? await adapter.size(item.name) : (await adapter.read(item.name)).length;
    } catch (_) {
      /* ignora o que não der para medir */
    }
  }
  return total;
}

// O que mudaria o conteúdo do backup: evita regravar sem necessidade ao minimizar.
const signature = () =>
  [getStateRaw(), ...['axion_runs_v1', 'axion_chess_v1', 'axion_theme', AUDIO_KEY, PUBLIC_KEY].map((k) => getPref(k))].join('|');
let savedSignature = null;

let running = null;

// Cria o backup de hoje, se ainda não existir, e mantém só os AUTO_BACKUP_KEEP mais recentes.
// status: 'created' | 'exists' | 'disabled' | 'nodata' | 'error'
// refresh: atualiza o backup de hoje com o que mudou desde a última gravação.
export function runAutoBackupIfDue({ now = new Date(), force = false, refresh = false } = {}) {
  if (running) return running;
  running = (async () => {
    try {
      await keepEnabledForExistingUsers();
      if (!isAutoBackupEnabled()) return { status: 'disabled' };
      const hhmm = now.toTimeString().slice(0, 5);
      if (!force && hhmm < getPref(TIME_KEY, '00:00')) return { status: 'waiting' };
      const adapter = getAdapter();
      const today = localDay(now);
      const name = `backup-${today}.json`;
      const names = await adapter.list();
      // Sobras de gravações interrompidas
      for (const n of names) {
        if (String(n).endsWith(TMP_SUFFIX)) {
          try {
            await adapter.remove(n);
          } catch (_) {
            /* best-effort */
          }
        }
      }
      const current = signature();
      if (!force && names.includes(name) && (!refresh || current === savedSignature)) return { status: 'exists', name };
      let payload = buildLightBackupPayload();
      if (!payload) return { status: 'nodata' };
      await inlineBackupPhotos(payload);
      if (getPref(AUDIO_KEY) === '1') {
        payload = { ...(await buildBackupWithReport({ includeNativeAudio: true })).payload, auto: true };
      }
      const text = JSON.stringify(payload);
      await adapter.write(name, text);
      savedSignature = current;
      // Só apaga os antigos depois de confirmar que o novo está na lista.
      const after = await listAutoBackups();
      if (!after.some((b) => b.name === name)) throw new Error('Backup não apareceu na lista após gravar');
      for (const old of after.slice(AUTO_BACKUP_KEEP)) {
        try {
          await adapter.remove(old.name);
        } catch (e) {
          logSoft('auto-backup-prune', e);
        }
      }
      let publicError = false;
      if (getPref(PUBLIC_KEY) === '1' && Capacitor.isNativePlatform()) {
        try {
          await writePublicCopy(today, text);
        } catch (e) {
          publicError = true;
          logSoft('auto-backup-public', e);
        }
      }
      return { status: 'created', name, bytes: text.length, publicError };
    } catch (e) {
      logSoft('auto-backup', e);
      return { status: 'error', error: e };
    }
  })().finally(() => {
    running = null;
  });
  return running;
}

let started = false;
let lastCheckedDay = '';

// Chamado uma vez no início do app (main.jsx).
export function initAutoBackup() {
  if (started || typeof window === 'undefined') return;
  started = true;
  const check = async () => {
    const today = localDay();
    if (lastCheckedDay === today) return;
    const res = await runAutoBackupIfDue();
    // 'nodata' e 'error' tentam de novo na próxima vez que o app voltar ao primeiro plano
    if (res.status === 'created' || res.status === 'exists') lastCheckedDay = today;
  };
  setTimeout(check, FIRST_RUN_DELAY_MS);
  // cobre o caso de o app ficar aberto até passar do horário escolhido
  setInterval(() => {
    if (document.visibilityState === 'visible') check();
  }, 60000);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') check();
    else runAutoBackupIfDue({ refresh: true });
  });
}
