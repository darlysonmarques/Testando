// Proteção da miniatura do app na lista de apps recentes.
// - Android: a MainActivity borra a janela ao sair do app (lê a preferência enviada por setPrivacyBlur).
// - Camada web: ao ficar oculto, o app ganha a classe "axion-bg-blur" (ver index.css) como reforço.
import { NativeAlarm } from '../native.js';
import { isNativeAndroid } from './device.js';

export const PRIVACY_BLUR_KEY = 'axion_privacy_blur_v1';

export function isPrivacyBlurEnabled() {
  try {
    return localStorage.getItem(PRIVACY_BLUR_KEY) !== '0';
  } catch (_) {
    return true;
  }
}

function syncNative(enabled) {
  if (!isNativeAndroid()) return;
  try {
    const p = NativeAlarm.setPrivacyBlur && NativeAlarm.setPrivacyBlur({ enabled });
    if (p && typeof p.catch === 'function') p.catch(() => {});
  } catch (_) {
    /* APK antigo sem o método: só a camada web funciona */
  }
}

export function setPrivacyBlurEnabled(enabled) {
  try {
    localStorage.setItem(PRIVACY_BLUR_KEY, enabled ? '1' : '0');
  } catch (_) {
    /* sem espaço: a preferência vale só até fechar o app */
  }
  syncNative(Boolean(enabled));
  if (!enabled && typeof document !== 'undefined') document.documentElement.classList.remove('axion-bg-blur');
}

let started = false;

export function initPrivacyShield() {
  if (started || typeof document === 'undefined') return;
  started = true;
  syncNative(isPrivacyBlurEnabled());
  const root = document.documentElement;
  const hide = () => {
    if (isPrivacyBlurEnabled()) root.classList.add('axion-bg-blur');
  };
  const show = () => root.classList.remove('axion-bg-blur');
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') hide();
    else show();
  });
  window.addEventListener('pagehide', hide);
  window.addEventListener('pageshow', show);
  window.addEventListener('focus', show);
}
