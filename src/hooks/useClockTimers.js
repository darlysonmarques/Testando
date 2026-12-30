import { ecoThrottle } from '../utils/ecoMode.js';
import { useEffect, useState } from 'react';
import { NativeAlarm } from '../native.js';
import { LocalNotifications } from '@capacitor/local-notifications';
import { agendarNotificacoes } from '../theme/notifColor.js';
import { requestNotificationPermissionOnDemand } from '../utils/permissionDemand.js';
import { STOPWATCH_NOTIF_ID, TIMER_ACTIVE_NOTIF_ID, TIMER_DONE_NOTIF_ID } from '../utils/notificationHelpers.js';
import { logSoft } from '../log.js';
import { formatCompactClock, formatFinishClock } from '../utils/formatters.js';

/**
 * Cronômetro e timer regressivo (estado, notificações do sistema e tick), antes dentro do App.jsx.
 */
export function useClockTimers({ playWorkoutSoundFx, triggerToast }) {
  // Stopwatch state
  const [swRunning, setSwRunning] = useState(false);

  const [swElapsedMs, setSwElapsedMs] = useState(0);

  const [swStartedAt, setSwStartedAt] = useState(null);

  const [swLaps, setSwLaps] = useState([]);

  // Countdown timer state (persists last chosen duration)
  const initialSavedCdSec = (() => {
    try {
      const raw = localStorage.getItem('axion_cd_duration_sec');
      const parsed = Number(raw);
      if (Number.isFinite(parsed) && parsed >= 5 && parsed <= 7200) {
        return Math.round(parsed);
      }
    } catch {}
    return 300;
  })();

  const [cdDurationSec, setCdDurationSec] = useState(initialSavedCdSec);

  const [cdRemainingMs, setCdRemainingMs] = useState(initialSavedCdSec * 1000);

  const [cdRunning, setCdRunning] = useState(false);

  const [cdEndsAt, setCdEndsAt] = useState(null);

  const [cdCustomMin, setCdCustomMin] = useState(String(Math.floor(initialSavedCdSec / 60)));

  const [cdCustomSec, setCdCustomSec] = useState(String(initialSavedCdSec % 60));

  const [cdSoundEnabled, setCdSoundEnabled] = useState(() => {
    try {
      const saved = localStorage.getItem('axion_cd_sound_enabled');
      return saved === null ? true : saved === 'true';
    } catch {
      return true;
    }
  });

  const syncStopwatchSystemNotification = async (running, elapsedMsNow = 0, lapsCount = swLaps.length) => {
    try {
      if (NativeAlarm && typeof NativeAlarm.syncStopwatchLive === 'function') {
        NativeAlarm.syncStopwatchLive({
          running: Boolean(running),
          elapsedMs: Math.max(0, Math.round(Number(elapsedMsNow) || 0)),
          laps: Math.max(0, Math.round(Number(lapsCount) || 0))
        }).catch(() => {});
        LocalNotifications.cancel({ notifications: [{ id: STOPWATCH_NOTIF_ID }] }).catch(() => {});
        return;
      }
    } catch (e) { logSoft('stopwatch-live-sync', e); }
    try {
      await LocalNotifications.cancel({ notifications: [{ id: STOPWATCH_NOTIF_ID }] });
    } catch (e) { logSoft('stopwatch-notif-cancel', e); }
    if (!running) return;
    try {
      const granted = await requestNotificationPermissionOnDemand('clock_timers');
      if (!granted) return;
      const elapsedStr = formatCompactClock(elapsedMsNow);
      const lapsSuffix = lapsCount > 0 ? ` • ${lapsCount} ${lapsCount === 1 ? 'volta' : 'voltas'}` : '';
      await agendarNotificacoes({
        notifications: [
          {
            id: STOPWATCH_NOTIF_ID,
            title: `Cronômetro em execução`,
            body: `Tempo decorrido: ${elapsedStr}${lapsSuffix}`,
            schedule: { at: new Date(Date.now() + 250) },
            ongoing: true,
            autoCancel: false,
            extra: { type: 'stopwatch_active' }
          }
        ]
      });
    } catch (e) { logSoft('stopwatch-notif-schedule', e); }
  };

  const syncCountdownSystemNotifications = async (running, endsAtTs = null, remainingMsNow = cdRemainingMs, durationSecNow = cdDurationSec) => {
    try {
      if (NativeAlarm && typeof NativeAlarm.syncCountdownLive === 'function') {
        NativeAlarm.syncCountdownLive({
          running: Boolean(running),
          endWallMs: running && endsAtTs ? Math.round(Number(endsAtTs)) : 0,
          remainingMs: Math.max(0, Math.round(Number(remainingMsNow) || 0)),
          durationMs: Math.max(1000, Math.round((Number(durationSecNow) || 300) * 1000))
        }).catch(() => {});
        LocalNotifications.cancel({
          notifications: [{ id: TIMER_ACTIVE_NOTIF_ID }, { id: TIMER_DONE_NOTIF_ID }]
        }).catch(() => {});
        return;
      }
    } catch (e) { logSoft('countdown-live-sync', e); }
    try {
      await LocalNotifications.cancel({
        notifications: [{ id: TIMER_ACTIVE_NOTIF_ID }, { id: TIMER_DONE_NOTIF_ID }]
      });
    } catch (e) { logSoft('timer-notif-cancel', e); }
    if (!running || !endsAtTs || endsAtTs <= Date.now()) return;
    try {
      const granted = await requestNotificationPermissionOnDemand('clock_timers');
      if (!granted) return;
      const remMs = Math.max(0, endsAtTs - Date.now());
      const remStr = formatCompactClock(remMs);
      const finishStr = formatFinishClock(endsAtTs);
      await agendarNotificacoes({
        notifications: [
          {
            id: TIMER_ACTIVE_NOTIF_ID,
            title: `Timer em execução`,
            body: `Restam ${remStr} • Termina às ${finishStr}`,
            schedule: { at: new Date(Date.now() + 250) },
            ongoing: true,
            autoCancel: false,
            extra: { type: 'timer_active' }
          },
          {
            id: TIMER_DONE_NOTIF_ID,
            title: 'Timer concluído',
            body: `O temporizador encerrado às ${finishStr} chegou ao fim.`,
            schedule: { at: new Date(endsAtTs), allowWhileIdle: true },
            extra: { type: 'timer_done' }
          }
        ]
      });
    } catch (e) { logSoft('timer-done-schedule', e); }
  };

  useEffect(() => {
    let listenerHandle = null;
    (async () => {
      try {
        if (NativeAlarm && typeof NativeAlarm.addListener === 'function') {
          listenerHandle = await NativeAlarm.addListener('clockTimerAction', (info) => {
            if (!info) return;
            const nextSwRunning = Boolean(info.swRunning);
            const nextSwElapsed = Number(info.swElapsedMs) || 0;
            setSwRunning(nextSwRunning);
            setSwElapsedMs(nextSwElapsed);
            setSwStartedAt(nextSwRunning ? Date.now() - nextSwElapsed : null);
            if (!nextSwRunning && nextSwElapsed === 0) {
              setSwLaps([]);
            }

            const nextCdRunning = Boolean(info.cdRunning);
            const nextCdRem = Number(info.cdRemainingMs) || 0;
            const nextCdEnd = Number(info.cdEndWall) || 0;
            const rawNativeDurMs = Number(info.cdDurationMs) || 0;
            let savedLocalDurSec = 0;
            try {
              const rawSaved = localStorage.getItem('axion_cd_duration_sec');
              const parsedSaved = Number(rawSaved);
              if (Number.isFinite(parsedSaved) && parsedSaved >= 5 && parsedSaved <= 7200) {
                savedLocalDurSec = Math.round(parsedSaved);
              }
            } catch {}
            const nextCdDurSec =
              !nextCdRunning && rawNativeDurMs === 300000 && savedLocalDurSec > 0
                ? savedLocalDurSec
                : rawNativeDurMs >= 5000
                ? Math.max(5, Math.round(rawNativeDurMs / 1000))
                : savedLocalDurSec || 300;
            setCdDurationSec(nextCdDurSec);
            setCdCustomMin(String(Math.floor(nextCdDurSec / 60)));
            setCdCustomSec(String(nextCdDurSec % 60));
            setCdRemainingMs(!nextCdRunning && nextCdRem === 300000 && savedLocalDurSec > 0 ? savedLocalDurSec * 1000 : nextCdRem);
            setCdRunning(nextCdRunning);
            setCdEndsAt(nextCdRunning && nextCdEnd > 0 ? nextCdEnd : null);
          });
        }
      } catch {}
    })();
    return () => {
      try {
        if (listenerHandle && typeof listenerHandle.remove === 'function') {
          listenerHandle.remove();
        }
      } catch {}
    };
  }, []);

  useEffect(() => {
    if (!swRunning || !swStartedAt) return;
    const skip = ecoThrottle(200);
    const id = setInterval(() => {
      if (!skip()) setSwElapsedMs(Date.now() - swStartedAt);
    }, 45);
    return () => clearInterval(id);
  }, [swRunning, swStartedAt]);

  useEffect(() => {
    if (!cdRunning || !cdEndsAt) return;
    const id = setInterval(() => {
      const rem = cdEndsAt - Date.now();
      if (rem <= 0) {
        setCdRemainingMs(0);
        setCdRunning(false);
        setCdEndsAt(null);
        try {
          LocalNotifications.cancel({ notifications: [{ id: TIMER_ACTIVE_NOTIF_ID }] });
        } catch (e) { logSoft('timer-active-cancel', e); }
        if (cdSoundEnabled) {
          playWorkoutSoundFx('timer_end');
        }
        try {
          if (typeof navigator !== 'undefined' && navigator.vibrate) {
            navigator.vibrate([300, 150, 300, 150, 400]);
          }
        } catch {}
        triggerToast('Temporizador concluído!');
      } else {
        setCdRemainingMs(rem);
      }
    }, 100);
    return () => clearInterval(id);
  }, [cdRunning, cdEndsAt, cdSoundEnabled]);

  return { swRunning, setSwRunning, swElapsedMs, setSwElapsedMs, swStartedAt, setSwStartedAt, swLaps, setSwLaps, cdDurationSec, setCdDurationSec, cdRemainingMs, setCdRemainingMs, cdRunning, setCdRunning, cdEndsAt, setCdEndsAt, cdCustomMin, setCdCustomMin, cdCustomSec, setCdCustomSec, cdSoundEnabled, setCdSoundEnabled, syncStopwatchSystemNotification, syncCountdownSystemNotifications };
}
