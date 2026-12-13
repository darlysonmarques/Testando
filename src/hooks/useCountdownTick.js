import { useEffect } from 'react';

export function useCountdownTick({
  cdRunning,
  cdEndsAt,
  cdSoundEnabled,
  setCdRemainingMs,
  setCdRunning,
  setCdEndsAt,
  LocalNotifications,
  TIMER_ACTIVE_NOTIF_ID,
  logSoft,
  playWorkoutSoundFx,
  triggerToast
}) {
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
  }, [
    cdRunning,
    cdEndsAt,
    cdSoundEnabled,
    setCdRemainingMs,
    setCdRunning,
    setCdEndsAt,
    LocalNotifications,
    TIMER_ACTIVE_NOTIF_ID,
    logSoft,
    playWorkoutSoundFx,
    triggerToast
  ]);
}
