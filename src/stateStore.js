// Estado principal no IndexedDB, com cache em memória para as leituras síncronas.
// Sem IndexedDB (ou antes de iniciar), tudo continua no localStorage.
const DB = 'axion_state';
const STORE = 'kv';
const KEY = 'axion_v69_state';
const FLAG = 'axstate_in_idb'; // sem prefixo axion_: não entra no backup

let db = null;
let cache = null;

const run = (mode, fn) => new Promise((resolve, reject) => {
  const tx = db.transaction(STORE, mode);
  const req = fn(tx.objectStore(STORE));
  tx.oncomplete = () => resolve(req.result);
  tx.onerror = tx.onabort = () => reject(tx.error || new Error('Falha no IndexedDB'));
});

const open = () => new Promise((resolve, reject) => {
  const req = indexedDB.open(DB, 1);
  req.onupgradeneeded = () => req.result.createObjectStore(STORE);
  req.onsuccess = () => resolve(req.result);
  req.onerror = () => reject(req.error);
});

// Só lança erro se os dados já moraram no IndexedDB e não puderam ser lidos:
// nesse caso o app não pode abrir, para não gravar padrões por cima.
export async function initStateStore() {
  if (typeof indexedDB === 'undefined' && !localStorage.getItem(FLAG)) return;
  try {
    db = await open();
    let saved = await run('readonly', (s) => s.get(KEY));
    const old = localStorage.getItem(KEY);
    // O que sobrou no localStorage só vale antes da migração ou depois de voltar de um APK antigo.
    if (old !== null) {
      await run('readwrite', (s) => s.put(old, KEY));
      saved = await run('readonly', (s) => s.get(KEY));
      if (saved !== old) throw new Error('Cópia não confirmada');
    }
    localStorage.setItem(FLAG, '1');
    localStorage.removeItem(KEY);
    cache = saved ?? null;
    globalThis.navigator?.storage?.persist?.().catch(() => {});
  } catch (e) {
    db = null;
    if (localStorage.getItem(FLAG)) throw e;
    console.error('IndexedDB indisponível, usando localStorage:', e);
  }
}

export const usingIdb = () => Boolean(db);
export const getStateRaw = () => (db ? cache : localStorage.getItem(KEY));
export const cachedChars = () => (db && cache ? cache.length : 0);

export function setStateRaw(value) {
  if (!db) {
    localStorage.setItem(KEY, value);
    return Promise.resolve();
  }
  cache = value;
  return run('readwrite', (s) => s.put(value, KEY));
}

export function removeStateRaw() {
  if (!db) {
    localStorage.removeItem(KEY);
    return Promise.resolve();
  }
  cache = null;
  return run('readwrite', (s) => s.delete(KEY));
}

export function readCopy(name) {
  if (db) return run('readonly', (s) => s.get(name)).then((v) => v ?? null);
  return Promise.resolve(localStorage.getItem(name));
}

// Cópias grandes (pré-importação e quarentena) também vão para o IndexedDB.
export function keepCopy(name, value) {
  if (db) return run('readwrite', (s) => s.put(value, name));
  localStorage.setItem(name, value);
  return Promise.resolve();
}
