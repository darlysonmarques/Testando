import { computeStopAtMillisFromRestMode, normalizeTimeHHMM } from '../utils/restMode.js';
import { uniqueNotiId } from '../ids.js';

/**
 * Modo descanso: atualiza a configuração e liga/desliga, sincronizando alarme de despertar, sono e som ambiente.
 */
export function useRestMode({ setState }) {
  const handleUpdateRestModeConfig = (patch) => {
    if (!patch || typeof patch !== 'object') return;
    const nowMs = Date.now();

    setState((prev) => {
      const prevRm = prev.restMode && typeof prev.restMode === 'object' ? prev.restMode : {};
      const nextRm = { ...prevRm, ...patch };
      const nextWake = normalizeTimeHHMM(nextRm.wakeTime || prev.sleepTracker?.targetWakeTime || '07:00', '07:00');
      nextRm.wakeTime = nextWake;

      const nextSleepTracker = {
        ...(prev.sleepTracker && typeof prev.sleepTracker === 'object' ? prev.sleepTracker : {}),
        targetWakeTime: nextWake
      };

      let nextAlarms = Array.isArray(prev.alarms) ? prev.alarms : [];
      if (nextRm.alarmSyncEnabled !== false) {
        const targetIdx = nextAlarms.findIndex(
          (a) => a && (a.id === nextRm.linkedAlarmId || /despertar|acordar/i.test(String(a.label || '')))
        );
        if (targetIdx >= 0) {
          nextAlarms = nextAlarms.map((a, idx) =>
            idx === targetIdx
              ? {
                  ...a,
                  time: nextWake,
                  enabled: nextRm.enabled ? true : a.enabled
                }
              : a
          );
          if (!nextRm.linkedAlarmId) {
            nextRm.linkedAlarmId = nextAlarms[targetIdx].id;
          }
        } else if (nextRm.enabled) {
          const createdId = 'al-rest-wake';
          nextRm.linkedAlarmId = createdId;
          nextAlarms = [
            ...nextAlarms,
            {
              id: createdId,
              notiId: uniqueNotiId(),
              label: 'Despertar (Modo Descanso)',
              time: nextWake,
              enabled: true,
              scheduleMode: 'weekly',
              rotative: false,
              weekADays: [0, 1, 2, 3, 4, 5, 6],
              weekBDays: [0, 1, 2, 3, 4, 5, 6],
              specificDates: [],
              xpReward: 50
            }
          ];
        }
      }

      const prevAmbient = prev.ambientSound && typeof prev.ambientSound === 'object' ? prev.ambientSound : {};
      const shouldEnableAudio =
        Boolean(nextRm.enabled) &&
        Boolean(
          patch.activateAmbientSound ||
            nextRm.autoStopEnabled ||
            'ambientSoundId' in patch ||
            'ambientVolumeLevel' in patch ||
            'enabled' in patch
        );
      const nextStopAt =
        nextRm.enabled && nextRm.autoStopEnabled
          ? computeStopAtMillisFromRestMode(nextRm, nowMs)
          : 0;

      const nextAmbientSound = nextRm.enabled
        ? {
            ...prevAmbient,
            soundId: nextRm.ambientSoundId || prevAmbient.soundId || 'white',
            volumeLevel: nextRm.ambientVolumeLevel || prevAmbient.volumeLevel || 2,
            stopTime: nextRm.autoStopTime || '',
            stopAtMillis: nextRm.autoStopEnabled ? nextStopAt : 0,
            enabled: shouldEnableAudio ? true : prevAmbient.enabled
          }
        : {
            ...prevAmbient,
            stopAtMillis: 0
          };

      return {
        ...prev,
        restMode: nextRm,
        sleepTracker: nextSleepTracker,
        alarms: nextAlarms,
        ambientSound: nextAmbientSound
      };
    });
  };

  const handleToggleRestModeActive = (forceState) => {
    setState((prev) => {
      const prevRm = prev.restMode && typeof prev.restMode === 'object' ? prev.restMode : {};
      const nextEnabled = typeof forceState === 'boolean' ? forceState : !prevRm.enabled;
      const nowMs = Date.now();
      const nextWake = normalizeTimeHHMM(prevRm.wakeTime || prev.sleepTracker?.targetWakeTime || '07:00', '07:00');
      const nextRm = {
        ...prevRm,
        enabled: nextEnabled,
        wakeTime: nextWake
      };

      const nextSleepTracker = {
        ...(prev.sleepTracker && typeof prev.sleepTracker === 'object' ? prev.sleepTracker : {}),
        targetWakeTime: nextWake
      };

      let nextAlarms = Array.isArray(prev.alarms) ? prev.alarms : [];
      if (nextRm.alarmSyncEnabled !== false) {
        const targetIdx = nextAlarms.findIndex(
          (a) => a && (a.id === nextRm.linkedAlarmId || /despertar|acordar/i.test(String(a.label || '')))
        );
        if (targetIdx >= 0) {
          nextAlarms = nextAlarms.map((a, idx) =>
            idx === targetIdx
              ? {
                  ...a,
                  time: nextWake,
                  enabled: nextEnabled ? true : a.enabled
                }
              : a
          );
        }
      }

      const prevAmbient = prev.ambientSound && typeof prev.ambientSound === 'object' ? prev.ambientSound : {};
      const nextStopAt =
        nextEnabled && nextRm.autoStopEnabled !== false
          ? computeStopAtMillisFromRestMode(nextRm, nowMs)
          : 0;

      const nextAmbientSound = nextEnabled
        ? {
            ...prevAmbient,
            soundId: nextRm.ambientSoundId || prevAmbient.soundId || 'white',
            volumeLevel: nextRm.ambientVolumeLevel || prevAmbient.volumeLevel || 2,
            stopTime: nextRm.autoStopTime || '',
            stopAtMillis: nextRm.autoStopEnabled !== false ? nextStopAt : 0
          }
        : {
            ...prevAmbient,
            enabled: false,
            stopAtMillis: 0
          };

      return {
        ...prev,
        restMode: nextRm,
        sleepTracker: nextSleepTracker,
        alarms: nextAlarms,
        ambientSound: nextAmbientSound
      };
    });
  };

  return { handleUpdateRestModeConfig, handleToggleRestModeActive };
}
