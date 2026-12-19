import { useEffect, useRef, useState } from 'react';
import { isNativeAndroid } from '../utils/device.js';
import { LocalNotifications } from '@capacitor/local-notifications';
import { agendarNotificacoes } from '../theme/notifColor.js';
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
        await agendarNotificacoes({
          notifications: [
            {
              id: 5099,
              title: 'Axion • Hidratação (adiado)',
              body: 'Hora de beber água e manter a meta do dia.',
              schedule: { at: d },
              channelId: 'axion_hydration',
              extra: { type: 'hydration', time: tLabel, popup: true }
            }
          ]
        });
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

    const timer = setInterval(checkHydrationPopupTrigger, 1000);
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
            title: 'Axion • Hora de se hidratar',
            body: `Lembrete das ${tLabel}: beba água e registre na aba Água.`,
            schedule: { at: d },
            channelId: 'axion_hydration',
            extra: { type: 'hydration', time: tLabel, popup: true }
          };
        });

        if (notifications.length > 0) {
          await agendarNotificacoes({ notifications });
        }

        await NativeAlarm.syncHydrationAlarms({
          triggers: triggerTimestamps.map((ts, idx) => {
            const d = new Date(ts);
            const tLabel =
              String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
            return {
              id: 8000 + idx,
              triggerAtMillis: ts,
              title: 'Axion • Hora de se hidratar',
              body: `Lembrete das ${tLabel}: beba água e registre no app.`
            };
          })
        });
      } catch (e) {
        console.error('Erro ao agendar notificações flutuantes de hidratação:', e);
      }
    };

    syncHydrationNotifications();
  }, [state.hydrationReminder]);

  return { hydrationPopup, setHydrationPopup, openHydrationPopup, snoozeHydrationReminder };
}
