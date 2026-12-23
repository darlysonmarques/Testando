// Arquivo de backup aberto por fora do app ("Abrir com" ou "Compartilhar" no Android).
import { Capacitor } from '@capacitor/core';
import { NativeAlarm } from './native.js';

export const INCOMING_EVENT = 'axion:backup-recebido';
let pending = null;

export async function pullIncomingBackup() {
  if (!Capacitor.isNativePlatform()) return false;
  try {
    const res = await NativeAlarm.consumeBackupFile();
    if (!res || (!res.text && !res.error)) return false;
    pending = { text: res.text || '', error: res.error || '' };
    window.dispatchEvent(new Event(INCOMING_EVENT));
    return true;
  } catch (_) {
    return false;
  }
}

export function takeIncomingBackup() {
  const value = pending;
  pending = null;
  return value;
}
