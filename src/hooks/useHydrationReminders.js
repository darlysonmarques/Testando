import { ecoThrottle } from '../utils/ecoMode.js';
import { useEffect, useRef, useState } from 'react';
import { isNativeAndroid } from '../utils/device.js';
import { LocalNotifications } from '@capacitor/local-notifications';
import { syncActionNotifications, hydrationMl } from '../utils/notifActions.js';
import { logSoft } from '../log.js';
import { getTodayKey } from '../utils/dates.js';
import { NativeAlarm } from '../native.js';
import { buildHydrationTriggerTimestamps } from '../utils/alarms.js';

/**
 * Lembretes de hidratação: popup, soneca e agendamento das notificações.
 */
export function useHydrationReminders({ setState, state, triggerToast }) {
  const [hydrationPopup, setHydrationPopup] = useState(null);

  const lastHydrationPopupKeyRef = useRef('');

  const openHydrationPopup = (timeLabel = '') => {
    const now = new Date();
    const t =
      timeLabel ||
      String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0');
    setHydrationPopup({ time: t });
  };

  const snoozeHydrationReminder = async (minutes = 15) => {
    const snoozeUntil = Date.now() + minutes * 60 * 1000;
    setState((prev) => ({
      ...prev,
      hydrationReminder: {
        ...prev.hydrationReminder,
        snoozeUntilMillis: snoozeUntil
      }
    }));
    setHydrationPopup(null);
    triggerToast('Lembrete adiado por ' + minutes + ' min');

    if (isNativeAndroid()) {
      try {
        const d = new Date(snoozeUntil);
        const tLabel = String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
        await LocalNotifications.cancel({ notifications: [{ id: 5099 }] }).catch(() => {});
        await syncActionNotifications('hydration_snooze', [
          {
            id: 5099,
            title: 'Hidratação (adiado)',
            body: 'Hora de beber água e manter a meta do dia.',
            schedule: { at: d },
            channelId: 'axion_hydration_v2',
            extra: { type: 'hydration', time: tLabel, popup: true }
          }
        ], hydrationMl(state));
      } catch (e) { logSoft('hydration-snooze', e); }
    }
  };

  useEffect(() => {
    const checkHydrationPopupTrigger = () => {
      const hr = state.hydrationReminder;
      if (!hr || !hr.enabled) return;
      const now = new Date();
      if (hr.snoozeUntilMillis && now.getTime() < hr.snoozeUntilMillis) return;

      const hh = String(now.getHours()).padStart(2, '0');
      const mm = String(now.getMinutes()).padStart(2, '0');
      const currentTime = hh + ':' + mm;
      const popupKey = getTodayKey() + '@' + currentTime;
      if (lastHydrationPopupKeyRef.current === popupKey) return;

      const currentMins = now.getHours() * 60 + now.getMinutes();

      if (hr.mode === 'customTimes') {
        if ((hr.customTimes || []).includes(currentTime)) {
          lastHydrationPopupKeyRef.current = popupKey;
          openHydrationPopup(currentTime);
        }
        return;
      }

      const [sh, sm] = (hr.startTime || '07:00').split(':').map(Number);
      const [eh, em] = (hr.endTime || '21:50').split(':').map(Number);
      const startMins = sh * 60 + sm;
      const endMins = eh * 60 + em;
      const stepMins = Math.max(5, Number(hr.intervalMinutes) || 60);

      if (currentMins >= startMins && currentMins <= endMins) {
        if ((currentMins - startMins) % stepMins === 0) {
          lastHydrationPopupKeyRef.current = popupKey;
          openHydrationPopup(currentTime);
        }
      }
    };

    // 20 s ainda passa por todos os minutos do relógio
    const skip = ecoThrottle(20000);
    const timer = setInterval(() => { if (!skip()) checkHydrationPopupTrigger(); }, 1000);
    return () => clearInterval(timer);
  }, [state.hydrationReminder]);

  useEffect(() => {
    const syncHydrationNotifications = async () => {
      try {
        if (!isNativeAndroid()) return;
        const hr = state.hydrationReminder;
        const baseIds = Array.from({ length: 30 }, (_, idx) => ({ id: 5000 + idx }));
        await LocalNotifications.cancel({ notifications: baseIds }).catch(() => {});

        if (!hr.enabled) {
          await syncActionNotifications('hydration', []);
          await syncActionNotifications('hydration_snooze', []);
          await NativeAlarm.syncHydrationAlarms({ triggers: [] }).catch(() => {});
          return;
        }

        const triggerTimestamps = buildHydrationTriggerTimestamps(hr, Date.now());

        const notifications = triggerTimestamps.map((ts, idx) => {
          const d = new Date(ts);
          const tLabel =
            String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
          return {
            id: 5000 + idx,
            title: 'Hora de se hidratar',
            body: `Lembrete das ${tLabel}: beba água e registre na aba Água.`,
            schedule: { at: d },
            channelId: 'axion_hydration_v2',
            extra: { type: 'hydration', time: tLabel, popup: true }
          };
        });

        await syncActionNotifications('hydration', notifications, hydrationMl(state));

        // Só o LocalNotifications avisa. A lista nativa vazia cancela alarmes antigos, que duplicavam o aviso.
        await NativeAlarm.syncHydrationAlarms({ triggers: [] }).catch(() => {});
      } catch (e) {
        console.error('Erro ao agendar notificações flutuantes de hidratação:', e);
      }
    };

    syncHydrationNotifications();
  }, [state.hydrationReminder, hydrationMl(state)]);

  return { hydrationPopup, setHydrationPopup, openHydrationPopup, snoozeHydrationReminder };
}
