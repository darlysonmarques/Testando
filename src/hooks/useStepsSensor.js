import { ecoThrottle } from '../utils/ecoMode.js';
import { useState, useRef, useEffect } from 'react';
import { logSoft } from '../log.js';
import { getTodayKey } from '../utils/dates.js';
import { applyNativeSteps } from '../utils/steps.js';
import { NativeAlarm } from '../native.js';
import { isNativeAndroid } from '../utils/device.js';
import { THEME_EVENT, loadTheme } from '../theme/theme.js';

/**
 * Passos: contagem pelo sensor do aparelho (nativo e acelerômetro), estados do módulo de passos e rascunhos de meta/entrada manual.
 */
export function useStepsSensor({ awardDailyXp, latestStateRef, setState, state }) {
  const [stepsModuleOpen, setStepsModuleOpen] = useState(false);

  const [stepsSubTab, setStepsSubTab] = useState('overview');

  // 'overview' | 'history' | 'goals'
  const [stepsGoalDraft, setStepsGoalDraft] = useState(() => String(state.stepsGoal || 8000));

  const [stepsManualAddDraft, setStepsManualAddDraft] = useState('500');

  const [stepsManualMode, setStepsManualMode] = useState('steps');

  const [stepsManualKmDraft, setStepsManualKmDraft] = useState('1.0');

  const [stepsPerKmAvgDraft, setStepsPerKmAvgDraft] = useState(() => {
    try {
      const saved = Number(localStorage.getItem('axion_steps_per_km_v1'));
      if (saved >= 500 && saved <= 3000) return String(Math.round(saved));
    } catch {}
    return '1300';
  });

  const [stepsHistoryMonth, setStepsHistoryMonth] = useState(() => {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() };
  });

  const [stepsSelectedDayKey, setStepsSelectedDayKey] = useState(() => getTodayKey());

  const requestStepsPermissionRef = useRef(null);

  // Abrir o módulo de Passos é o uso explícito que justifica pedir a permissão de atividade física.
  useEffect(() => {
    if (stepsModuleOpen && requestStepsPermissionRef.current) requestStepsPermissionRef.current();
  }, [stepsModuleOpen]);

  // Toque no widget: abre direto o módulo de Passos.
  useEffect(() => {
    if (!isNativeAndroid()) return undefined;
    const openFromWidget = async () => {
      if (document.visibilityState !== 'visible') return;
      try {
        const res = await NativeAlarm.consumeOpenTarget();
        if (res && res.target === 'steps') {
          setStepsSubTab('overview');
          setStepsModuleOpen(true);
        } else if (res && res.target) {
          window.dispatchEvent(new CustomEvent('axion-open-target', { detail: res.target }));
        }
      } catch (e) { logSoft('widget-open', e); }
    };
    openFromWidget();
    document.addEventListener('visibilitychange', openFromWidget);
    window.addEventListener('focus', openFromWidget);
    return () => {
      document.removeEventListener('visibilitychange', openFromWidget);
      window.removeEventListener('focus', openFromWidget);
    };
  }, []);

  // O serviço nativo é a única fonte da contagem; o app só exibe e soma os passos manuais.
  useEffect(() => {
    let pollTimer = null;
    let active = false;

    const applySnapshot = (snap) => {
      if (!snap || typeof snap.nativeTodaySteps !== 'number') return;
      setState((prev) => applyNativeSteps(prev, snap, getTodayKey(), () => awardDailyXp('steps', 120, 'Meta diária de passos!')));
    };

    const isPaused = () => Boolean(latestStateRef.current.activeCardioSession?.active);

    const poll = async () => {
      if (document.visibilityState !== 'visible') return;
      try {
        applySnapshot(await NativeAlarm.getSensorSteps({ paused: isPaused() }));
      } catch (e) { logSoft('sensor-steps', e); }
    };

    // A permissão só é solicitada quando askPermission = true (uso explícito do módulo de Passos).
    const start = async (askPermission = false) => {
      if (active || !isNativeAndroid()) return;
      try {
        const status = await NativeAlarm.startStepSensor({ paused: isPaused(), requestPermission: askPermission });
        if (!status || !status.available || active) return;
        active = true;
        applySnapshot(status);
        const skip = ecoThrottle(15000);
        pollTimer = setInterval(() => { if (!skip()) poll(); }, 2000);
      } catch (e) { logSoft('sensor-status', e); }
    };

    const onResume = () => {
      if (document.visibilityState !== 'visible') return;
      if (active) poll();
      else start(false);
    };

    requestStepsPermissionRef.current = () => start(true);
    document.addEventListener('visibilitychange', onResume);
    window.addEventListener('focus', onResume);
    start(false);

    return () => {
      requestStepsPermissionRef.current = null;
      if (pollTimer) clearInterval(pollTimer);
      document.removeEventListener('visibilitychange', onResume);
      window.removeEventListener('focus', onResume);
    };
  }, []);

  // Início/fim do cárdio: avisa o serviço na hora.
  const cardioActive = Boolean(state.activeCardioSession?.active);
  useEffect(() => {
    if (!isNativeAndroid()) return;
    Promise.resolve(NativeAlarm.getSensorSteps({ paused: cardioActive })).catch((e) => logSoft('steps-pause', e));
  }, [cardioActive]);

  // Envia ao widget de passos da tela inicial a meta, os passos e a média dos 7 dias anteriores.
  const pushWidgetNow = (src) => {
    if (!isNativeAndroid()) return;
    try {
      const st = src || latestStateRef.current || {};
      const now = new Date();
      const hist = st.stepsHistory && typeof st.stepsHistory === 'object' ? st.stepsHistory : {};
      let sum = 0;
      let days = 0;
      for (let i = 1; i <= 7; i += 1) {
        const key = getTodayKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() - i));
        const v = Number(hist[key]) || 0;
        if (v > 0) {
          sum += v;
          days += 1;
        }
      }
      const todayKey = getTodayKey();
      const p = NativeAlarm.syncStepsWidget({
        goal: Math.max(500, Math.round(Number(st.stepsGoal) || 8000)),
        steps: st.lastStepDate === todayKey ? Math.max(0, Math.round(Number(st.steps) || 0)) : 0,
        dateKey: todayKey,
        avgPrev: days > 0 ? sum / days : 0,
        theme: loadTheme()
      });
      if (p && typeof p.catch === 'function') p.catch((e) => logSoft('steps-widget-sync', e));
    } catch (e) {
      logSoft('steps-widget-sync', e);
    }
  };

  // Ao trocar o estilo, o widget é redesenhado na hora.
  useEffect(() => {
    const onTheme = () => pushWidgetNow();
    window.addEventListener(THEME_EVENT, onTheme);
    return () => window.removeEventListener(THEME_EVENT, onTheme);
  }, []);

  // Debounce curto (250 ms): o widget acompanha o app quase em tempo real.
  useEffect(() => {
    if (!isNativeAndroid()) return undefined;
    const timer = setTimeout(() => pushWidgetNow(state), 250);
    return () => clearTimeout(timer);
  }, [state.steps, state.stepsGoal, state.stepsHistory, state.lastStepDate]);

  // Ao sair do app (home, trocar de app, tela apagada) envia o valor final na hora, sem esperar o debounce.
  useEffect(() => {
    if (!isNativeAndroid()) return undefined;
    const flush = () => pushWidgetNow();
    const onVis = () => {
      if (document.visibilityState === 'hidden') flush();
    };
    document.addEventListener('visibilitychange', onVis);
    window.addEventListener('pagehide', flush);
    window.addEventListener('blur', flush);
    return () => {
      document.removeEventListener('visibilitychange', onVis);
      window.removeEventListener('pagehide', flush);
      window.removeEventListener('blur', flush);
    };
  }, []);

  return { stepsModuleOpen, setStepsModuleOpen, stepsSubTab, setStepsSubTab, stepsGoalDraft, setStepsGoalDraft, stepsManualAddDraft, setStepsManualAddDraft, stepsManualMode, setStepsManualMode, stepsManualKmDraft, setStepsManualKmDraft, stepsPerKmAvgDraft, setStepsPerKmAvgDraft, stepsHistoryMonth, setStepsHistoryMonth, stepsSelectedDayKey, setStepsSelectedDayKey };
}
