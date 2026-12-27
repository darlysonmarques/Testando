import assert from 'node:assert/strict';
const ls = new Map([['axion_v69_state', '{"a":1}']]);
globalThis.localStorage = { getItem: (k) => ls.get(k) ?? null, setItem: (k, v) => ls.set(k, String(v)), removeItem: (k) => ls.delete(k) };
const data = new Map();
const later = (o, result) => { o.result = result; return o; };
const db = {
  createObjectStore() {},
  transaction() {
    const tx = { objectStore: () => ({
      get: (k) => later({}, data.get(k)),
      put: (v, k) => later({}, data.set(k, v) && k),
      delete: (k) => later({}, data.delete(k))
    }) };
    setTimeout(() => tx.oncomplete());
    return tx;
  }
};
globalThis.indexedDB = { open: () => { const r = later({}, db); setTimeout(() => r.onsuccess()); return r; } };

const s = await import('../src/stateStore.js');
await s.initStateStore();
assert.equal(s.getStateRaw(), '{"a":1}');
assert.equal(ls.has('axion_v69_state'), false);
await s.setStateRaw('{"a":2}');
assert.equal(data.get('axion_v69_state'), '{"a":2}');

// Depois de migrado, falha de leitura não pode virar app vazio.
globalThis.indexedDB = { open: () => { const r = {}; setTimeout(() => r.onerror()); return r; } };
const again = await import('../src/stateStore.js?2');
await assert.rejects(() => again.initStateStore());
console.log('state-store: ok');
