// Envia o tema ativo ao lado nativo (tela do alarme tocando). Só vale no app Android.
import { Capacitor } from '@capacitor/core';
import { NativeAlarm } from '../native.js';
import { THEME_EVENT, loadTheme } from './theme.js';

export function syncNativeTheme() {
  try {
    if (!Capacitor.isNativePlatform()) return;
    const p = NativeAlarm.setTheme({ theme: loadTheme() });
    if (p && typeof p.catch === 'function') p.catch(() => {});
  } catch (_) { /* sem plugin: o alarme usa o tema padrão */ }
}

export function initNativeTheme() {
  syncNativeTheme();
  if (typeof window !== 'undefined') window.addEventListener(THEME_EVENT, syncNativeTheme);
}
