// Camada de persistência segura do Axion.
// - Salva com debounce (evita JSON.stringify do estado inteiro a cada alteração)
// - Descarrega (flush) quando o app vai para segundo plano ou fecha
// - Detecta falha/cota cheia e devolve o resultado para a UI avisar o usuário
// - Preserva dados corrompidos em vez de sobrescrevê-los silenciosamente

import { Capacitor } from '@capacitor/core';
import { Filesystem } from '@capacitor/filesystem';
import { setPrivacyBlurEnabled } from './utils/privacyShield.js';
import { loadAvatarVideo, saveAvatarVideo } from './utils/avatarVideo.js';
import { cachedChars, getStateRaw, keepCopy, readCopy, setStateRaw, usingIdb } from './stateStore.js';

export const STATE_KEY = 'axion_v69_state';
export const APP_KEYS_PREFIX = 'axion_';
// Limite típico do localStorage em WebViews (~5 MB). Em UTF-16 ≈ 2,5 M caracteres.
export const STORAGE_SOFT_LIMIT_BYTES = 50 * 1024 * 1024;

let pending = null;
let timer = null;
let lastScheduled = null;
// Depois de restaurar um backup o app recarrega a página. Até lá, o estado antigo que ainda está
// na memória NÃO pode ser gravado por cima do backup (salvamento com debounce, pagehide, visibilitychange).
let savesLocked = false;

function isQuotaError(e) {
  if (!e) return false;
  return (
    e.name === 'QuotaExceededError' ||
    e.name === 'NS_ERROR_DOM_QUOTA_REACHED' ||
    e.code === 22 ||
    e.code === 1014
  );
}

export function flushSave() {
  if (timer) {
    clearTimeout(timer);
    timer = null;
  }
  if (savesLocked) {
    pending = null;
    return null;
  }
  if (!pending) return null;
  const { getEntries, onResult } = pending;
  pending = null;
  let result = { ok: true };
  let entries = {};
  const prevValues = {};
  try {
    entries = getEntries();
    if (usingIdb() && STATE_KEY in entries) {
      const report = (r) => { try { onResult?.(r); } catch (_) { /* a UI não quebra a gravação */ } };
      setStateRaw(entries[STATE_KEY]).then(
        () => report({ ok: true }),
        (e) => { console.error('Erro ao salvar dados:', e); report({ ok: false, quota: isQuotaError(e), error: e }); }
      );
      return result;
    }
    const keys = Object.keys(entries);
    // Guarda os valores anteriores para desfazer se a gravação falhar no meio (ex.: cota cheia).
    keys.forEach((k) => {
      prevValues[k] = localStorage.getItem(k);
    });
    keys.forEach((k) => {
      localStorage.setItem(k, entries[k]);
    });
  } catch (e) {
    result = { ok: false, quota: isQuotaError(e), error: e };
    console.error('Erro ao salvar dados:', e);
    // Evita estado parcialmente salvo: volta cada chave ao valor que tinha antes deste flush.
    Object.keys(prevValues).forEach((k) => {
      try {
        if (prevValues[k] === null) localStorage.removeItem(k);
        else localStorage.setItem(k, prevValues[k]);
      } catch (_) {
        /* se não der para restaurar essa chave, segue com as demais */
      }
    });
  }
  if (typeof onResult === 'function') {
    try {
      onResult(result);
    } catch (_) {
      /* callback da UI não pode quebrar a persistência */
    }
  }
  return result;
}

// getEntries: () => ({ chave: stringJson, ... }) — só é executado no momento do flush.
export function scheduleSave(getEntries, onResult, delayMs = 350) {
  if (savesLocked) return;
  pending = { getEntries, onResult };
  lastScheduled = pending;
  if (timer) clearTimeout(timer);
  timer = setTimeout(flushSave, delayMs);
}

export function cancelPendingSave() {
  pending = null;
  if (timer) {
    clearTimeout(timer);
    timer = null;
  }
}

if (typeof window !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') flushSave();
  });
  window.addEventListener('pagehide', () => {
    flushSave();
  });
}

// Chamado quando o estado salvo não pôde ser lido (JSON inválido etc.).
// Copia o texto bruto para uma chave de quarentena para que o próximo save não o apague.
export function quarantineCorruptState(key = STATE_KEY) {
  try {
    const raw = key === STATE_KEY ? getStateRaw() : localStorage.getItem(key);
    if (!raw) return false;
    keepCopy(`axion_corrupt_${Date.now()}`, raw).catch((e) => console.error(e));
    // Mantém apenas as 2 quarentenas mais recentes
    const keys = [];
    for (let i = 0; i < localStorage.length; i += 1) {
      const k = localStorage.key(i);
      if (k && k.startsWith('axion_corrupt_')) keys.push(k);
    }
    keys.sort().slice(0, Math.max(0, keys.length - 2)).forEach((k) => localStorage.removeItem(k));
    return true;
  } catch (e) {
    console.error('Falha ao preservar dados corrompidos:', e);
    return false;
  }
}

// Estimativa do espaço usado pelo app (UTF-16 → 2 bytes por caractere).
export function getStorageUsageBytes() {
  let chars = cachedChars();
  try {
    for (let i = 0; i < localStorage.length; i += 1) {
      const k = localStorage.key(i);
      if (!k || !k.startsWith(APP_KEYS_PREFIX)) continue;
      chars += k.length + (localStorage.getItem(k) || '').length;
    }
  } catch (_) {
    /* ignora */
  }
  return chars * 2;
}

// Redimensiona e comprime uma imagem (recorte quadrado) para data URL JPEG.
// Mantém o avatar em dezenas de KB em vez de vários MB dentro do localStorage.
// Lê o arquivo exatamente como veio (bytes originais, sem recompressão) como data URL.
export function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(reader.error || new Error('Falha ao ler imagem'));
    reader.onload = () => resolve(String(reader.result || ''));
    reader.readAsDataURL(file);
  });
}

export function compressImageToDataUrl(file, size = 320, quality = 0.85) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(reader.error || new Error('Falha ao ler imagem'));
    reader.onload = () => {
      const original = String(reader.result || '');
      const img = new Image();
      img.onerror = () => resolve(original); // formato que o canvas não decodifica: mantém o original
      img.onload = () => {
        try {
          const side = Math.min(img.width, img.height);
          const sx = Math.floor((img.width - side) / 2);
          const sy = Math.floor((img.height - side) / 2);
          const outSize = Math.max(1, Math.min(size, side)); // nunca amplia a imagem
          const canvas = document.createElement('canvas');
          canvas.width = outSize;
          canvas.height = outSize;
          const ctx = canvas.getContext('2d');
          ctx.imageSmoothingQuality = 'high';
          ctx.drawImage(img, sx, sy, side, side, 0, 0, outSize, outSize);
          const out = canvas.toDataURL('image/jpeg', quality);
          resolve(out && out.length < original.length ? out : original);
        } catch (_) {
          resolve(original);
        }
      };
      img.src = original;
    };
    reader.readAsDataURL(file);
  });
}

// ---------------------------------------------------------------------------
// Áudios e fotos fora do localStorage
// Gravações antigas/web guardam o áudio inteiro em base64 no campo `audioDataUrl`.
// Ao salvar, esses textos grandes vão para o IndexedDB (indexado por hash do conteúdo)
// e o localStorage guarda só uma referência "idb:<hash>". Na memória o app continua
// vendo o data URL completo, então reprodução/compartilhamento não mudam.
// ---------------------------------------------------------------------------
const IDB_NAME = 'axion_media';
const IDB_STORE = 'audio';
const AUDIO_MIN_CHARS = 2000;
const REF_RE = /idb:[0-9a-f]+/g;

const idbConfirmed = new Set(); // refs com cópia confirmada no IndexedDB
const idbInflight = new Set();
const idbFailed = new Set();
const refCache = new Map();

function openDb() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB indisponível'));
      return;
    }
    const req = indexedDB.open(IDB_NAME, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(IDB_STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function idbRun(mode, fn) {
  const db = await openDb();
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, mode);
      const store = tx.objectStore(IDB_STORE);
      const req = fn(store);
      tx.oncomplete = () => resolve(req ? req.result : undefined);
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error || new Error('Transação abortada'));
    });
  } finally {
    db.close();
  }
}

const idbPut = (key, value) => idbRun('readwrite', (st) => st.put(value, key));
const idbGet = (key) => idbRun('readonly', (st) => st.get(key));
const idbKeys = () => idbRun('readonly', (st) => st.getAllKeys());
const idbDelete = (key) => idbRun('readwrite', (st) => st.delete(key));

function fnv(str, seed) {
  let h = seed >>> 0;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}

function refFor(data) {
  let ref = refCache.get(data);
  if (!ref) {
    ref = `idb:${fnv(data, 2166136261)}${fnv(data, 3339675911)}${data.length.toString(16)}`;
    if (refCache.size > 5000) refCache.clear();
    refCache.set(data, ref);
  }
  return ref;
}

// Campos de mídia pesada que vão para o IndexedDB: áudios, fotos do diário e a foto de perfil original.
const MEDIA_KEYS = ['audioDataUrl', 'avatarOriginalUrl', 'photoDataUrl'];
const isMediaKey = (k) => MEDIA_KEYS.includes(k);

function isInlineAudio(k, v) {
  return isMediaKey(k) && typeof v === 'string' && v.length > AUDIO_MIN_CHARS && v.startsWith('data:');
}

function queueAudioPut(ref, data) {
  if (idbInflight.has(ref) || idbFailed.has(ref)) return;
  idbInflight.add(ref);
  idbPut(ref, data)
    .then(() => {
      idbConfirmed.add(ref);
      idbInflight.delete(ref);
      // Regrava o estado já com a referência no lugar do texto grande
      if (lastScheduled) scheduleSave(lastScheduled.getEntries, lastScheduled.onResult, 50);
    })
    .catch((e) => {
      idbInflight.delete(ref);
      idbFailed.add(ref); // não tenta de novo nesta sessão; o dado continua inline
      console.error('Falha ao mover áudio para o IndexedDB:', e);
    });
}

// Substitui JSON.stringify(state) no salvamento principal.
// Só troca o áudio pela referência depois que a cópia no IndexedDB foi confirmada.
export function serializeState(state) {
  return JSON.stringify(state, (k, v) => {
    if (isInlineAudio(k, v)) {
      const ref = refFor(v);
      if (idbConfirmed.has(ref)) return ref;
      queueAudioPut(ref, v);
    }
    return v;
  });
}

function findRefs(text) {
  return new Set(String(text || '').match(REF_RE) || []);
}

// Lê do IndexedDB os áudios referenciados em `root`. Também remove áudios órfãos
// (que nenhum estado salvo referencia mais), mas só se todas as leituras deram certo.
export async function loadAudioMap(root) {
  const refs = findRefs(JSON.stringify(root));
  const map = {};
  let allOk = true;
  await Promise.all(
    Array.from(refs).map(async (r) => {
      try {
        const d = await idbGet(r);
        if (typeof d === 'string' && d) {
          map[r] = d;
          idbConfirmed.add(r);
        } else {
          allOk = false;
        }
      } catch (_) {
        allOk = false;
      }
    })
  );
  if (allOk) {
    try {
      const keep = new Set(refs);
      // A cópia de antes da última restauração também precisa das suas mídias
      findRefs(await readCopy(PRE_IMPORT_KEY)).forEach((r) => keep.add(r));
      for (let i = 0; i < localStorage.length; i += 1) {
        const k = localStorage.key(i);
        if (k && k.startsWith(APP_KEYS_PREFIX) && k !== STATE_KEY) {
          findRefs(localStorage.getItem(k)).forEach((r) => keep.add(r));
        }
      }
      const all = await idbKeys();
      // Não apaga o que foi gravado nesta sessão: a referência pode ainda não estar no localStorage.
      const orphan = (k) => !keep.has(k) && !idbConfirmed.has(k) && !idbInflight.has(k);
      await Promise.all(all.filter(orphan).map((k) => idbDelete(k)));
    } catch (_) {
      /* limpeza é best-effort */
    }
  }
  return map;
}

// Devolve `node` com as referências "idb:..." trocadas pelo data URL (preserva a referência se não achou).
export function applyAudioMap(node, map) {
  if (Array.isArray(node)) {
    let changed = false;
    const out = node.map((x) => {
      const y = applyAudioMap(x, map);
      if (y !== x) changed = true;
      return y;
    });
    return changed ? out : node;
  }
  if (node && typeof node === 'object') {
    let out = null;
    Object.keys(node).forEach((k) => {
      const v = node[k];
      const nv = isMediaKey(k) && typeof v === 'string' && v.startsWith('idb:') && map[v] ? map[v] : applyAudioMap(v, map);
      if (nv !== v) {
        if (!out) out = { ...node };
        out[k] = nv;
      }
    });
    return out || node;
  }
  return node;
}

// Usado ao importar backup: move áudios inline para o IndexedDB e devolve o estado com referências.
async function externalizeAudio(node) {
  if (Array.isArray(node)) return Promise.all(node.map(externalizeAudio));
  if (node && typeof node === 'object') {
    const out = {};
    for (const k of Object.keys(node)) {
      const v = node[k];
      if (isInlineAudio(k, v)) {
        const ref = refFor(v);
        await idbPut(ref, v);
        idbConfirmed.add(ref);
        out[k] = ref;
      } else {
        out[k] = await externalizeAudio(v);
      }
    }
    return out;
  }
  return node;
}

export const BACKUP_SETTING_KEYS = [
  'axion_games_match_history',
  'axion_games_last_session_v1',
  'axion_ttt_session_v1',
  'axion_checkers_start_mode',
  'axion_checkers_variant',
  'axion_checkers_fun',
  'axion_ttt_size',
  'axion_theme',
  'axion_runs_v1',
  'axion_theme_auto',
  'axion_steps_per_km_v1',
  'axion_cd_duration_sec',
  'axion_cd_sound_enabled',
  'axion_chess_v1',
  'axion_conquistas',
  'axion_eco_v1',
  'axion_privacy_blur_v1'
];

export const PRE_IMPORT_KEY = 'axion_pre_import_backup';
export const MAX_BACKUP_VIDEO_BYTES = 30 * 1024 * 1024;

function readSettings() {
  const settings = {};
  BACKUP_SETTING_KEYS.forEach((k) => {
    const v = localStorage.getItem(k);
    if (v !== null) settings[k] = v;
  });
  return settings;
}

// O vídeo do avatar fica em um banco próprio: vai no backup como data URL (até 30 MB).
async function attachAvatarVideo(payload) {
  const id = payload?.state?.profile?.avatarVideo?.id;
  if (!id) return '';
  try {
    const blob = await loadAvatarVideo(id);
    if (!blob) return 'missing';
    if (blob.size > MAX_BACKUP_VIDEO_BYTES) return 'big';
    const dataUrl = await blobToDataUrl(blob);
    payload.avatarVideo = { id, type: blob.type || 'video/mp4', dataUrl };
    return '';
  } catch (_) {
    return 'missing';
  }
}

async function restoreAvatarVideo(video) {
  if (!video || typeof video.id !== 'string' || !String(video.dataUrl).startsWith('data:')) return;
  try {
    const bin = atob(video.dataUrl.slice(video.dataUrl.indexOf(',') + 1));
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i += 1) bytes[i] = bin.charCodeAt(i);
    await saveAvatarVideo(video.id, new Blob([bytes], { type: video.type || 'video/mp4' }));
  } catch (e) {
    console.error('Vídeo do avatar não restaurado:', e);
  }
}

// Cópia do estado que existia antes da última restauração (para desfazer).
export async function getPreImportBackup() {
  try {
    const data = JSON.parse((await readCopy(PRE_IMPORT_KEY)) || 'null');
    if (!data) return null;
    // formato antigo: só o estado
    const payload = data.state ? data : { app: 'axion', state: data, settings: {} };
    return payload.state?.profile ? payload : null;
  } catch (_) {
    return null;
  }
}

// Espaço ocupado por fotos/áudios no IndexedDB e pelo vídeo do avatar.
export async function getMediaUsage() {
  let media = 0;
  let video = 0;
  try {
    for (const k of await idbKeys()) media += String((await idbGet(k)) || '').length;
  } catch (_) {
    /* sem IndexedDB */
  }
  try {
    const id = JSON.parse(getStateRaw() || 'null')?.profile?.avatarVideo?.id;
    if (id) video = (await loadAvatarVideo(id))?.size || 0;
  } catch (_) {
    /* sem vídeo */
  }
  return { media, video };
}

// Compatibilidade: backups gerados pelo app com o nome antigo continuam podendo ser restaurados.
// É o único ponto do projeto que ainda cita o nome antigo; pode ser removido quando não houver mais backups antigos.
const LEGACY_BACKUP_APP_ID = 'apexpulse';
const LEGACY_SETTING_PREFIX = 'apexpulse_';

export function isValidBackupApp(app) {
  return app === 'axion' || app === LEGACY_BACKUP_APP_ID;
}

function readBackupSetting(settings, key) {
  if (typeof settings[key] === 'string') return settings[key];
  const legacy = LEGACY_SETTING_PREFIX + key.slice(APP_KEYS_PREFIX.length);
  return typeof settings[legacy] === 'string' ? settings[legacy] : null;
}

// ---- Áudios gravados pelo app Android (arquivos .m4a em files/recordings) ----
// No estado só fica o caminho (filePath). Para o backup ser completo, o conteúdo do arquivo é lido
// e guardado em payload.nativeAudio { caminho: dataUrl } (uma vez por arquivo, mesmo que o áudio
// apareça nas gravações e no diário).
const AUDIO_PATH_RE = /(\/recordings\/|\.(m4a|mp4|aac|3gp|webm|ogg|mp3)$)/i;

function isNativeAudioPath(p) {
  return typeof p === 'string' && p.length > 0 && AUDIO_PATH_RE.test(p);
}

function walkObjects(node, fn) {
  if (Array.isArray(node)) {
    node.forEach((x) => walkObjects(x, fn));
  } else if (node && typeof node === 'object') {
    fn(node);
    Object.keys(node).forEach((k) => walkObjects(node[k], fn));
  }
}

// Caminhos de áudio que só existem como arquivo no aparelho (sem cópia em audioDataUrl).
export function collectNativeAudioPaths(stateObj) {
  const paths = new Set();
  walkObjects(stateObj, (o) => {
    if (isNativeAudioPath(o.filePath) && !(typeof o.audioDataUrl === 'string' && o.audioDataUrl)) {
      paths.add(o.filePath);
    }
  });
  return Array.from(paths);
}

function fileUri(path) {
  return path.startsWith('file://') ? path : 'file://' + path;
}

async function statNativeFile(path) {
  try {
    const st = await Filesystem.stat({ path: fileUri(path) });
    return Number(st && st.size) || 0;
  } catch (_) {
    return -1; // arquivo não encontrado ou ilegível
  }
}

function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onerror = () => reject(r.error || new Error('Falha ao ler áudio'));
    r.onloadend = () => resolve(typeof r.result === 'string' ? r.result : '');
    r.readAsDataURL(blob);
  });
}

async function readNativeAudioAsDataUrl(path) {
  // 1) mesmo caminho que o player do app já usa (convertFileSrc)
  try {
    const resp = await fetch(Capacitor.convertFileSrc(path));
    if (resp.ok) {
      const blob = await resp.blob();
      if (blob.size > 0) {
        const type = blob.type && blob.type.startsWith('audio') ? blob.type : 'audio/mp4';
        const url = await blobToDataUrl(new Blob([blob], { type }));
        if (url.startsWith('data:')) return url;
      }
    }
  } catch (_) {
    /* tenta o plugin de arquivos */
  }
  // 2) plugin Filesystem (base64)
  try {
    const r = await Filesystem.readFile({ path: fileUri(path) });
    if (r && typeof r.data === 'string' && r.data) return 'data:audio/mp4;base64,' + r.data;
  } catch (_) {
    /* sem leitura */
  }
  return '';
}

// Quantos áudios nativos há e quanto espaço ocupam (para a tela de backup avisar o tamanho).
export async function inspectNativeAudio() {
  if (!Capacitor.isNativePlatform()) return { count: 0, totalBytes: 0, missing: 0 };
  let stateObj = null;
  try {
    stateObj = JSON.parse(getStateRaw() || 'null');
  } catch (_) {
    stateObj = null;
  }
  const paths = collectNativeAudioPaths(stateObj);
  let totalBytes = 0;
  let missing = 0;
  for (const p of paths) {
    const size = await statNativeFile(p);
    if (size < 0) missing += 1;
    else totalBytes += size;
  }
  return { count: paths.length - missing, totalBytes, missing };
}

// Devolve o estado com os áudios nativos embutidos (filePath trocado por audioDataUrl).
function inlineNativeAudio(node, audioMap) {
  if (Array.isArray(node)) return node.map((x) => inlineNativeAudio(x, audioMap));
  if (node && typeof node === 'object') {
    const out = {};
    Object.keys(node).forEach((k) => {
      out[k] = inlineNativeAudio(node[k], audioMap);
    });
    const fp = node.filePath;
    const hasData = typeof node.audioDataUrl === 'string' && node.audioDataUrl;
    if (!hasData && typeof fp === 'string' && audioMap[fp]) {
      out.audioDataUrl = audioMap[fp];
      out.filePath = '';
    }
    return out;
  }
  return node;
}

export async function buildBackupWithReport({ includeNativeAudio = false } = {}) {
  flushSave(); // garante que o backup contém o estado mais recente
  const settings = readSettings();
  let stateObj = null;
  try {
    stateObj = JSON.parse(getStateRaw() || 'null');
  } catch (_) {
    stateObj = null;
  }
  const report = { nativeEmbedded: 0, nativeMissing: 0, nativeSkipped: 0, unresolvedAudio: 0 };
  let nativeAudio = null;
  if (stateObj) {
    // Reinsere os áudios guardados no IndexedDB para o backup ser autossuficiente
    stateObj = applyAudioMap(stateObj, await loadAudioMap(stateObj));
    // Referências que não puderam ser lidas continuariam como "idb:..." no arquivo: conta para avisar
    walkObjects(stateObj, (o) => {
      if (typeof o.audioDataUrl === 'string' && o.audioDataUrl.startsWith('idb:')) report.unresolvedAudio += 1;
      if (typeof o.avatarOriginalUrl === 'string' && o.avatarOriginalUrl.startsWith('idb:')) report.unresolvedAudio += 1;
      if (typeof o.photoDataUrl === 'string' && o.photoDataUrl.startsWith('idb:')) report.unresolvedAudio += 1;
    });
    const paths = Capacitor.isNativePlatform() ? collectNativeAudioPaths(stateObj) : [];
    if (includeNativeAudio) {
      nativeAudio = {};
      for (const p of paths) {
        const data = await readNativeAudioAsDataUrl(p);
        if (data) {
          nativeAudio[p] = data;
          report.nativeEmbedded += 1;
        } else {
          report.nativeMissing += 1;
        }
      }
      if (report.nativeEmbedded === 0) nativeAudio = null;
    } else {
      report.nativeSkipped = paths.length;
    }
  }
  const payload = {
    app: 'axion',
    backupVersion: nativeAudio ? 3 : 2,
    exportedAt: new Date().toISOString(),
    state: stateObj,
    settings
  };
  if (nativeAudio) payload.nativeAudio = nativeAudio;
  report.video = await attachAvatarVideo(payload);
  return { payload, report };
}

export async function buildBackupPayload(opts) {
  return (await buildBackupWithReport(opts)).payload;
}

// Backup leve para o backup automático diário: estado + configurações, sem embutir áudios.
// Referências "idb:..." são mantidas como estão; áudios inline (data:) são removidos para o arquivo não crescer.
// Devolve null se ainda não há dados válidos para guardar (ex.: app recém-instalado).
export function buildLightBackupPayload() {
  flushSave();
  let stateObj = null;
  try {
    stateObj = JSON.parse(getStateRaw() || 'null');
  } catch (_) {
    stateObj = null;
  }
  if (!stateObj || typeof stateObj !== 'object' || Array.isArray(stateObj) || !stateObj.profile) return null;
  walkObjects(stateObj, (o) => {
    if (typeof o.audioDataUrl === 'string' && o.audioDataUrl.startsWith('data:')) o.audioDataUrl = '';
  });
  const settings = readSettings();
  return { app: 'axion', backupVersion: 2, auto: true, exportedAt: new Date().toISOString(), state: stateObj, settings };
}

// As fotos do diário entram no backup automático (os áudios não): troca "idb:..." pela imagem.
// Sem isso, a cópia em Documentos perderia as fotos ao reinstalar o app.
export async function inlineBackupPhotos(payload) {
  await attachAvatarVideo(payload);
  const found = [];
  walkObjects(payload && payload.state, (o) => {
    for (const k of ['photoDataUrl', 'avatarOriginalUrl']) {
      if (typeof o[k] === 'string' && o[k].startsWith('idb:')) found.push([o, k]);
    }
  });
  for (const [o, k] of found) {
    try {
      const data = await idbGet(o[k]);
      if (typeof data === 'string' && data) o[k] = data;
    } catch (_) {
      /* mantém a referência: ainda vale neste aparelho */
    }
  }
  return payload;
}

// Valida um backup e, se válido, grava no localStorage. O chamador deve recarregar a página
// em seguida para que o saneamento de inicialização do App rode sobre os dados importados.
export async function applyBackupPayload(payload) {
  if (!payload || !isValidBackupApp(payload.app) || !payload.state || typeof payload.state !== 'object' || Array.isArray(payload.state)) {
    throw new Error('Arquivo não é um backup válido do Axion.');
  }
  if (!payload.state.profile || typeof payload.state.profile !== 'object') {
    throw new Error('Backup incompleto: perfil ausente.');
  }
  // Trava o salvamento automático: sem isso o estado antigo, ainda em memória, sobrescreve o backup
  // restaurado (um save agendado, o pagehide do reload ou qualquer setState no intervalo de 600 ms).
  savesLocked = true;
  cancelPendingSave();
  try {
    let stateToStore = payload.state;
    if (payload.nativeAudio && typeof payload.nativeAudio === 'object') {
      const audioMap = {};
      Object.keys(payload.nativeAudio).forEach((p) => {
        const d = payload.nativeAudio[p];
        if (typeof d === 'string' && d.startsWith('data:')) audioMap[p] = d;
      });
      if (Object.keys(audioMap).length) stateToStore = inlineNativeAudio(stateToStore, audioMap);
    }
    try {
      stateToStore = await externalizeAudio(stateToStore);
    } catch (e) {
      console.error('Áudios do backup mantidos inline:', e);
    }
    // Cópia de segurança do estado atual antes de sobrescrever (best-effort)
    try {
      const current = getStateRaw();
      if (current) {
        const copy = { app: 'axion', exportedAt: new Date().toISOString(), state: JSON.parse(current), settings: readSettings() };
        await attachAvatarVideo(copy);
        await keepCopy(PRE_IMPORT_KEY, JSON.stringify(copy));
      }
    } catch (_) {
      /* sem espaço: segue sem a cópia */
    }
    await restoreAvatarVideo(payload.avatarVideo);
    const serialized = JSON.stringify(stateToStore);
    try {
      await setStateRaw(serialized);
    } catch (e) {
      // Sem espaço: libera a cópia de segurança e tenta de novo antes de desistir
      try {
        localStorage.removeItem('axion_pre_import_backup');
        await setStateRaw(serialized);
      } catch (e2) {
        throw new Error('Sem espaço para restaurar o backup neste aparelho.');
      }
    }
    const settings = payload.settings && typeof payload.settings === 'object' ? payload.settings : {};
    BACKUP_SETTING_KEYS.forEach((k) => {
      const v = readBackupSetting(settings, k);
      if (v !== null) localStorage.setItem(k, v);
    });
    // o desfoque de privacidade também precisa chegar ao lado nativo
    const blur = readBackupSetting(settings, 'axion_privacy_blur_v1');
    if (blur !== null) setPrivacyBlurEnabled(blur !== '0');
  } catch (err) {
    savesLocked = false; // nada foi restaurado: o app continua salvando normalmente
    throw err;
  }
}
