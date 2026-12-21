import { useState, useRef, useEffect } from 'react';
import { logSoft } from '../log.js';
import { getTodayKey } from '../utils/dates.js';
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

  const lastAccelPeakRef = useRef(0);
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

  useEffect(() => {
    let pollTimer = null;
    let stepDetectedHandle = null;
    let stepCounterHandle = null;
    let liveDetectorSinceSync = 0;

    const handleSensorDelta = (delta) => {
      if (!delta || delta <= 0) return;
      if (latestStateRef.current.activeCardioSession && latestStateRef.current.activeCardioSession.active) {
        setState((prev) => {
          if (!prev.activeCardioSession || !prev.activeCardioSession.active) return prev;
          return {
            ...prev,
            activeCardioSession: {
              ...prev.activeCardioSession,
              ignoredStepsDuringSession: (Number(prev.activeCardioSession.ignoredStepsDuringSession) || 0) + delta
            }
          };
        });
        return;
      }
      const todayKey = getTodayKey();
      setState((prev) => {
        const isSameDay = prev.lastStepDate === todayKey;
        const baseSteps = isSameDay ? prev.steps : 0;
        const nextSteps = baseSteps + delta;
        if (baseSteps < prev.stepsGoal && nextSteps >= prev.stepsGoal) {
          awardDailyXp('steps', 120, 'Meta diária de passos!');
        }
        const prevHist =
          prev.stepsHistory && typeof prev.stepsHistory === 'object' ? prev.stepsHistory : {};
        const nextHist = { ...prevHist };
        if (!isSameDay && prev.lastStepDate && Number(prev.steps) > 0) {
          nextHist[prev.lastStepDate] = Math.max(
            Number(nextHist[prev.lastStepDate]) || 0,
            Number(prev.steps) || 0
          );
        }
        nextHist[todayKey] = nextSteps;
        return {
          ...prev,
          steps: nextSteps,
          lastStepDate: todayKey,
          sensorActive: true,
          stepsHistory: nextHist
        };
      });
    };

    const reconcileHardwareCounter = (counterTotal, nativeSnapshot = null) => {
      const hasValidCounter = typeof counterTotal === 'number' && counterTotal >= 0;
      const nativeToday =
        nativeSnapshot && typeof nativeSnapshot.nativeTodaySteps === 'number'
          ? Math.max(0, Math.round(nativeSnapshot.nativeTodaySteps))
          : 0;
      const nativeHistObj =
        nativeSnapshot &&
        nativeSnapshot.nativeHistory &&
        typeof nativeSnapshot.nativeHistory === 'object'
          ? nativeSnapshot.nativeHistory
          : null;

      if (!hasValidCounter && nativeToday <= 0 && !nativeHistObj) return;

      setState((prev) => {
        const todayKey = getTodayKey();
        const isSameDay = prev.lastStepDate === todayKey;
        const currentDaySteps = isSameDay ? prev.steps : 0;
        let rawDelta = 0;

        if (hasValidCounter && prev.lastSensorStepTotal !== null) {
          if (counterTotal >= prev.lastSensorStepTotal) {
            rawDelta = counterTotal - prev.lastSensorStepTotal;
          } else if (isSameDay) {
            // Dispositivo foi reiniciado hoje: o contador de hardware voltou ao zero
            rawDelta = counterTotal;
          }
        }

        const alreadyCountedLive = Math.min(rawDelta, liveDetectorSinceSync);
        const uncountedDelta = Math.max(0, rawDelta - alreadyCountedLive);
        liveDetectorSinceSync = Math.max(0, liveDetectorSinceSync - alreadyCountedLive);

        const isCardioPausedNow = Boolean(prev.activeCardioSession && prev.activeCardioSession.active);
        const effectiveDelta = isCardioPausedNow ? 0 : uncountedDelta;
        const nextIgnoredSteps = isCardioPausedNow
          ? (Number(prev.activeCardioSession.ignoredStepsDuringSession) || 0) + uncountedDelta
          : (Number(prev.activeCardioSession?.ignoredStepsDuringSession) || 0);

        const nextSteps = isCardioPausedNow
          ? currentDaySteps
          : Math.max(currentDaySteps + effectiveDelta, nativeToday);
        if (nextSteps > currentDaySteps && currentDaySteps < prev.stepsGoal && nextSteps >= prev.stepsGoal) {
          awardDailyXp('steps', 120, 'Meta diária de passos!');
        }

        const nextHwTotal = hasValidCounter ? counterTotal : prev.lastSensorStepTotal;

        const prevHist =
          prev.stepsHistory && typeof prev.stepsHistory === 'object' ? prev.stepsHistory : {};
        const nextHist = { ...prevHist };
        let histChanged = false;

        if (nativeHistObj) {
          Object.entries(nativeHistObj).forEach(([dk, val]) => {
            const nVal = Math.max(0, Math.round(Number(val) || 0));
            if (nVal > (Number(nextHist[dk]) || 0)) {
              nextHist[dk] = nVal;
              histChanged = true;
            }
          });
        }

        if (!isSameDay && prev.lastStepDate && Number(prev.steps) > 0) {
          const prevDayBest = Math.max(
            Number(nextHist[prev.lastStepDate]) || 0,
            Number(prev.steps) || 0
          );
          if (prevDayBest !== (Number(nextHist[prev.lastStepDate]) || 0)) {
            nextHist[prev.lastStepDate] = prevDayBest;
            histChanged = true;
          }
        }
        if (nextSteps > 0 && nextSteps > (Number(nextHist[todayKey]) || 0)) {
          nextHist[todayKey] = nextSteps;
          histChanged = true;
        }

        if (
          !isCardioPausedNow &&
          !histChanged &&
          prev.steps === nextSteps &&
          prev.lastStepDate === todayKey &&
          prev.lastSensorStepTotal === nextHwTotal &&
          prev.sensorActive === true
        ) {
          return prev;
        }

        return {
          ...prev,
          steps: nextSteps,
          lastStepDate: todayKey,
          lastSensorStepTotal: nextHwTotal,
          sensorActive: true,
          stepsHistory: nextHist,
          activeCardioSession: isCardioPausedNow
            ? { ...prev.activeCardioSession, ignoredStepsDuringSession: nextIgnoredSteps }
            : prev.activeCardioSession
        };
      });
    };

    const checkNativeSteps = async () => {
      try {
        const res = await NativeAlarm.getSensorSteps();
        if (res) {
          reconcileHardwareCounter(
            typeof res.counterTotal === 'number' ? res.counterTotal : -1,
            res
          );
        }
      } catch (e) { logSoft('sensor-steps', e); }
    };

    const handleResumeSync = async () => {
      if (!isNativeAndroid()) return;
      try {
        const todayKey = getTodayKey();
        const status = await NativeAlarm.startStepSensor({
          dateKey: todayKey,
          currentSteps: latestStateRef.current.lastStepDate === todayKey ? Number(latestStateRef.current.steps) || 0 : 0
        });
        if (status) {
          reconcileHardwareCounter(
            typeof status.counterTotal === 'number' ? status.counterTotal : -1,
            status
          );
        }
      } catch (e) { logSoft('sensor-status', e); }
      checkNativeSteps();
    };

    const onVisibilityChange = () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
        handleResumeSync();
      }
    };

    // Retorna true (sensor ativo), 'needs_permission' (falta atividade física) ou false.
    // A permissão só é solicitada quando askPermission = true (uso explícito do módulo de Passos).
    const startNativeStepSensor = async (askPermission = false) => {
      if (!isNativeAndroid()) return false;
      try {
        if (typeof NativeAlarm.addListener === 'function' && !stepDetectedHandle) {
          stepDetectedHandle = await NativeAlarm.addListener('stepDetected', (ev) => {
            const d = ev && typeof ev.delta === 'number' && ev.delta > 0 ? ev.delta : 1;
            liveDetectorSinceSync += d;
            handleSensorDelta(d);
          });
          stepCounterHandle = await NativeAlarm.addListener('stepCounterUpdate', (ev) => {
            if (ev) {
              reconcileHardwareCounter(
                typeof ev.counterTotal === 'number' ? ev.counterTotal : -1,
                ev
              );
            }
          });
        }

        const todayKeyInit = getTodayKey();
        const status = await NativeAlarm.startStepSensor({
          dateKey: todayKeyInit,
          currentSteps: latestStateRef.current.lastStepDate === todayKeyInit ? Number(latestStateRef.current.steps) || 0 : 0,
          requestPermission: Boolean(askPermission)
        });
        if (status && status.permissionNeeded) return 'needs_permission';
        if (status && status.available) {
          setState((prev) => ({ ...prev, sensorActive: true }));
          reconcileHardwareCounter(
            typeof status.counterTotal === 'number' ? status.counterTotal : -1,
            status
          );
          checkNativeSteps();
          pollTimer = setInterval(checkNativeSteps, 4000);
          if (typeof document !== 'undefined') {
            document.addEventListener('visibilitychange', onVisibilityChange);
          }
          if (typeof window !== 'undefined') {
            window.addEventListener('focus', handleResumeSync);
          }
          return true;
        }
      } catch (e) {}
      return false;
    };

    let motionListener = null;
    const startWebMotionFallback = () => {
      if (typeof window === 'undefined' || !('DeviceMotionEvent' in window)) return;
      const onMotion = (event) => {
        const acc = event.accelerationIncludingGravity;
        if (!acc) return;
        const mag = Math.sqrt((acc.x || 0) ** 2 + (acc.y || 0) ** 2 + (acc.z || 0) ** 2);
        const now = Date.now();
        if (mag > 12.6 && now - lastAccelPeakRef.current > 360) {
          lastAccelPeakRef.current = now;
          handleSensorDelta(1);
        }
      };
      window.addEventListener('devicemotion', onMotion, { passive: true });
      motionListener = () => window.removeEventListener('devicemotion', onMotion);
    };

    let nativeStarted = false;
    let awaitingPermission = false;

    const applyStartResult = (result) => {
      if (result === true) {
        nativeStarted = true;
        awaitingPermission = false;
        if (motionListener) { motionListener(); motionListener = null; }
      } else if (result === 'needs_permission') {
        awaitingPermission = true;
      } else if (!nativeStarted && !motionListener) {
        startWebMotionFallback();
      }
    };

    // Chamado pelo módulo de Passos (pedido explícito do usuário): aqui sim aparece o diálogo.
    requestStepsPermissionRef.current = async () => {
      if (nativeStarted) return;
      applyStartResult(await startNativeStepSensor(true));
    };

    // Ao voltar para o app (ex.: depois do diálogo ou das configurações) tenta ativar, sem pedir nada.
    const retryAfterPermission = async () => {
      if (!awaitingPermission || nativeStarted) return;
      if (typeof document !== 'undefined' && document.visibilityState !== 'visible') return;
      applyStartResult(await startNativeStepSensor(false));
    };
    if (typeof window !== 'undefined') window.addEventListener('focus', retryAfterPermission);
    if (typeof document !== 'undefined') document.addEventListener('visibilitychange', retryAfterPermission);

    startNativeStepSensor(false).then(applyStartResult);

    return () => {
      requestStepsPermissionRef.current = null;
      if (typeof window !== 'undefined') window.removeEventListener('focus', retryAfterPermission);
      if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', retryAfterPermission);
      if (pollTimer) clearInterval(pollTimer);
      if (motionListener) motionListener();
      if (stepDetectedHandle && typeof stepDetectedHandle.remove === 'function') {
        stepDetectedHandle.remove();
      }
      if (stepCounterHandle && typeof stepCounterHandle.remove === 'function') {
        stepCounterHandle.remove();
      }
      if (typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', onVisibilityChange);
      }
      if (typeof window !== 'undefined') {
        window.removeEventListener('focus', handleResumeSync);
      }
    };
  }, []);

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
