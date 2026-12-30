// Envia o tema ativo ao lado nativo (tela do alarme tocando). Só vale no app Android.
import { Capacitor } from '@capacitor/core';
import { NativeAlarm } from '../native.js';
import { ECO_EVENT, isEcoActive } from '../utils/ecoMode.js';
import { THEME_EVENT, completos, loadAuto, loadManualTheme } from './theme.js';

export function syncNativeTheme() {
  try {
    if (!Capacitor.isNativePlatform()) return;
    const auto = loadAuto();
    // Os horários vão junto para o Android acertar o tema com o app fechado. Ex.: "06:00=claro,18:00=padrao"
    const schedule = auto.ativo && completos(auto.periodos).length > 1 ? completos(auto.periodos).map((p) => p.inicio + '=' + p.tema).join(',') : '';
    const p = NativeAlarm.setTheme({ theme: loadManualTheme(), schedule });
    if (p && typeof p.catch === 'function') p.catch(() => {});
  } catch (_) { /* sem plugin: o alarme usa o tema padrão */ }
}

// Brilho reduzido só na janela do app; o Android volta ao normal ao sair dele.
export function syncEcoBrightness() {
  try {
    if (!Capacitor.isNativePlatform()) return;
    const p = NativeAlarm.setEcoBrightness({ enabled: isEcoActive() });
    if (p && typeof p.catch === 'function') p.catch(() => {});
  } catch (_) { /* APK antigo sem o método */ }
}

export function initNativeTheme() {
  syncEcoBrightness();
  if (typeof window !== 'undefined') {
    window.addEventListener(ECO_EVENT, syncEcoBrightness);
    // o brilho do celular pode ter mudado enquanto o app estava fora
    document.addEventListener('visibilitychange', syncEcoBrightness);
  }
  syncNativeTheme();
  if (typeof window !== 'undefined') window.addEventListener(THEME_EVENT, syncNativeTheme);
}
