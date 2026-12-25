// Controle da última cópia exportada para fora do app (não entra no backup).
import { logSoft } from '../log.js';

export const LAST_EXTERNAL_KEY = 'axion_last_external_backup_v1';
export const FIRST_SEEN_KEY = 'axion_backup_first_seen_v1';
export const SNOOZE_KEY = 'axion_backup_warning_snooze_v1';
export const EXTERNAL_EVENT = 'axion:backup-exportado';

export const MAX_AGE_DAYS = 7;
export const GRACE_DAYS = 3; // quem acabou de instalar não é avisado de imediato
export const SNOOZE_DAYS = 3;
const DAY = 86400000;

const read = (key) => {
  try {
    return Number(localStorage.getItem(key)) || 0;
  } catch (_) {
    return 0;
  }
};

const write = (key, value) => {
  try {
    localStorage.setItem(key, String(value));
  } catch (e) {
    logSoft('backup-status', e);
  }
};

// { show, days } — days = null quando nunca houve exportação
export function getBackupWarning(now = Date.now()) {
  let firstSeen = read(FIRST_SEEN_KEY);
  if (!firstSeen || firstSeen > now) {
    firstSeen = now;
    write(FIRST_SEEN_KEY, now);
  }
  const last = read(LAST_EXTERNAL_KEY);
  const valid = last > 0 && last <= now;
  const days = valid ? Math.floor((now - last) / DAY) : null;
  const overdue = valid ? now - last > MAX_AGE_DAYS * DAY : now - firstSeen >= GRACE_DAYS * DAY;
  const until = read(SNOOZE_KEY);
  const snoozed = until > now && until - now <= SNOOZE_DAYS * DAY;
  return { show: overdue && !snoozed, days };
}

export function markExternalBackup(now = Date.now()) {
  write(LAST_EXTERNAL_KEY, now);
  if (typeof window !== 'undefined') window.dispatchEvent(new Event(EXTERNAL_EVENT));
}

export function snoozeBackupWarning(now = Date.now()) {
  write(SNOOZE_KEY, now + SNOOZE_DAYS * DAY);
}

// O aviso fica em Hoje e o backup em Perfil: o pedido de abrir espera o card montar.
let openRequested = false;
export function requestOpenBackup() {
  openRequested = true;
}
export function takeOpenBackupRequest() {
  const value = openRequested;
  openRequested = false;
  return value;
}
