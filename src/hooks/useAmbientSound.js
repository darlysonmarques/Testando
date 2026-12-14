import { useEffect, useRef } from 'react';
import { clampRange } from '../utils/dates.js';
import { isNativeAndroid } from '../utils/device.js';
import { NativeAlarm } from '../native.js';
import { DEFAULT_STATE } from '../data/defaultState.js';
import { computeNextStopAtMillis } from '../utils/timeMath.js';

/**
 * Som ambiente com timer de parada (engine de áudio, efeitos e handlers).
 */
export function useAmbientSound({ setState, state, triggerToast }) {
  const ambientCtxRef = useRef(null);

  const ambientGainRef = useRef(null);

  const ambientNotifWasShownRef = useRef(false);

  const ambientNodeRef = useRef(null);

  const stopAmbientSoundEngine = () => {
    if (ambientNodeRef.current) {
      try {
        ambientNodeRef.current.disconnect();
      } catch (e) {}
      ambientNodeRef.current = null;
    }
    if (ambientCtxRef.current) {
      try {
        ambientCtxRef.current.close();
      } catch (e) {}
      ambientCtxRef.current = null;
    }
    ambientGainRef.current = null;
  };

  const ambientInitialMountRef = useRef(true);

  useEffect(() => {
    const { enabled, soundId, volumeLevel } = state.ambientSound || {};
    const cleanVol = clampRange(Number(volumeLevel) || 2, 1, 5, 2);

    if (isNativeAndroid()) {
      if (!ambientInitialMountRef.current || enabled) {
        NativeAlarm.syncAmbientSound({
          enabled: Boolean(enabled),
          soundId: soundId || 'white',
          volumeLevel: cleanVol,
          keepPausedNotification: Boolean(enabled)
        }).catch(() => {});
      }
      ambientInitialMountRef.current = false;
      if (enabled) {
        ambientNotifWasShownRef.current = true;
      }
    }

    if (!enabled) {
      stopAmbientSoundEngine();
      return;
    }

    stopAmbientSoundEngine();

    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      ambientCtxRef.current = ctx;

      const bufferSeconds = 4;
      const sampleRate = ctx.sampleRate;
      const length = sampleRate * bufferSeconds;
      const buffer = ctx.createBuffer(1, length, sampleRate);
      const data = buffer.getChannelData(0);

      if (soundId === 'pink') {
        let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
        for (let i = 0; i < length; i++) {
          const white = Math.random() * 2 - 1;
          b0 = 0.99886 * b0 + white * 0.0555179;
          b1 = 0.99332 * b1 + white * 0.0750759;
          b2 = 0.96900 * b2 + white * 0.1538520;
          b3 = 0.86650 * b3 + white * 0.3104856;
          b4 = 0.55000 * b4 + white * 0.5329522;
          b5 = -0.7616 * b5 - white * 0.0168980;
          data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.08;
          b6 = white * 0.115926;
        }
      } else if (soundId === 'brown') {
        let lastOut = 0.0;
        for (let i = 0; i < length; i++) {
          const white = Math.random() * 2 - 1;
          data[i] = (lastOut + 0.02 * white) / 1.02;
          lastOut = data[i];
          data[i] *= 2.4;
        }
      } else if (soundId === 'rain') {
        let smooth = 0;
        for (let i = 0; i < length; i++) {
          const white = Math.random() * 2 - 1;
          const drop = Math.random() > 0.9965 ? (Math.random() * 2 - 1) * 0.7 : 0;
          smooth = 0.72 * smooth + 0.28 * white;
          data[i] = (smooth * 0.45 + drop) * 0.45;
        }
      } else {
        for (let i = 0; i < length; i++) {
          data[i] = (Math.random() * 2 - 1) * 0.18;
        }
      }

      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.loop = true;

      const filter = ctx.createBiquadFilter();
      if (soundId === 'rain') {
        filter.type = 'bandpass';
        filter.frequency.value = 1400;
        filter.Q.value = 0.65;
      } else if (soundId === 'brown') {
        filter.type = 'lowpass';
        filter.frequency.value = 420;
      } else if (soundId === 'pink') {
        filter.type = 'lowpass';
        filter.frequency.value = 1800;
      } else {
        filter.type = 'lowpass';
        filter.frequency.value = 3200;
      }

      const levelClamped = clampRange(Number(volumeLevel) || 2, 1, 5, 2);
      const relaxedGains = [0.012, 0.025, 0.042, 0.065, 0.09];
      const gainNode = ctx.createGain();
      gainNode.gain.setValueAtTime(relaxedGains[levelClamped - 1], ctx.currentTime);

      source.connect(filter);
      filter.connect(gainNode);
      gainNode.connect(ctx.destination);
      source.start();

      ambientNodeRef.current = source;
      ambientGainRef.current = gainNode;
    } catch (e) {}

    return () => {
      stopAmbientSoundEngine();
    };
  }, [state.ambientSound?.enabled, state.ambientSound?.soundId, state.ambientSound?.volumeLevel]);

  useEffect(() => {
    const amb = state.ambientSound || {};
    if (!amb.enabled || !amb.stopAtMillis) return;
    const checkStop = () => {
      if (Date.now() >= Number(amb.stopAtMillis)) {
        ambientNotifWasShownRef.current = false;
        setState((prev) => ({
          ...prev,
          ambientSound: {
            ...(prev.ambientSound || DEFAULT_STATE.ambientSound),
            enabled: false,
            stopAtMillis: 0
          }
        }));
        triggerToast('Som ambiente desligado no horário programado');
      }
    };
    checkStop();
    const iv = setInterval(checkStop, 10000);
    return () => clearInterval(iv);
  }, [state.ambientSound?.enabled, state.ambientSound?.stopAtMillis]);

  const handleSetAmbientStopTime = (hhmm) => {
    const clean = String(hhmm || '').trim();
    if (!clean) {
      setState((prev) => ({
        ...prev,
        ambientSound: {
          ...(prev.ambientSound || DEFAULT_STATE.ambientSound),
          stopTime: '',
          stopAtMillis: 0
        }
      }));
      return;
    }
    const stopMs = computeNextStopAtMillis(clean);
    setState((prev) => ({
      ...prev,
      ambientSound: {
        ...(prev.ambientSound || DEFAULT_STATE.ambientSound),
        stopTime: clean,
        stopAtMillis: prev.ambientSound?.enabled ? stopMs : 0
      }
    }));
  };

  const handleToggleAmbientWithTimer = (forceEnable = null) => {
    const cur = state.ambientSound || DEFAULT_STATE.ambientSound;
    const nextEnabled = forceEnable !== null ? Boolean(forceEnable) : !cur.enabled;
    if (!nextEnabled) {
      ambientNotifWasShownRef.current = false;
    } else {
      ambientNotifWasShownRef.current = true;
    }
    const nextStopMs = nextEnabled && cur.stopTime ? computeNextStopAtMillis(cur.stopTime) : 0;
    setState((prev) => ({
      ...prev,
      ambientSound: {
        ...(prev.ambientSound || DEFAULT_STATE.ambientSound),
        enabled: nextEnabled,
        stopAtMillis: nextStopMs
      }
    }));
  };

  // Liga o som e agenda o desligamento daqui a N minutos (atalhos 15/30/45/60/90).
  const handleSetAmbientStopInMinutes = (mins) => {
    const m = Math.max(1, Math.min(480, Math.round(Number(mins) || 0)));
    if (!m) return;
    ambientNotifWasShownRef.current = true;
    setState((prev) => ({
      ...prev,
      ambientSound: {
        ...(prev.ambientSound || DEFAULT_STATE.ambientSound),
        enabled: true,
        stopTime: '',
        stopAtMillis: Date.now() + m * 60000
      }
    }));
    triggerToast(`Som ambiente ligado por ${m} min`);
  };

  return {
    ambientNotifWasShownRef,
    handleSetAmbientStopTime,
    handleSetAmbientStopInMinutes,
    handleToggleAmbientWithTimer
  };
}
