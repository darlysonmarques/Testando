import { useEffect, useRef } from 'react';
import { LocalNotifications } from '@capacitor/local-notifications';
import { agendarNotificacoes } from '../theme/notifColor.js';
import { isNativeAndroid } from '../utils/device.js';
import { requestNotificationPermissionOnDemand } from '../utils/permissionDemand.js';
import {
  buildFreeMealPlan,
  FREE_MEAL_CHANNEL_ID,
  FREE_MEAL_MAX_NOTIFS,
  FREE_MEAL_NOTIF_BASE_ID
} from '../utils/freeMeal.js';
import { logSoft } from '../log.js';

/**
 * Lembretes da refeição livre: cancela a fila antiga e reagenda as próximas
 * 4 semanas sempre que a configuração muda. No modo "Alarme" usa o canal de
 * alarmes (prioridade máxima, aparece na tela mesmo em outros apps).
 */
export function useFreeMealReminders({ state }) {
  const queueRef = useRef(Promise.resolve());
  const fm = state.freeMeal;

  useEffect(() => {
    if (!isNativeAndroid()) return;

    const sync = async () => {
      try {
        const ids = Array.from({ length: FREE_MEAL_MAX_NOTIFS }, (_, i) => ({
          id: FREE_MEAL_NOTIF_BASE_ID + i
        }));
        await LocalNotifications.cancel({ notifications: ids }).catch(() => {});

        const plan = buildFreeMealPlan(fm, Date.now());
        if (plan.length === 0) return;

        const granted = await requestNotificationPermissionOnDemand('free_meal');
        if (!granted) return;

        const channelId = fm.notifyMode === 'alarm' ? 'axion_alarms' : FREE_MEAL_CHANNEL_ID;
        await agendarNotificacoes({
          notifications: plan.map((item, idx) => ({
            id: FREE_MEAL_NOTIF_BASE_ID + idx,
            title: item.title,
            body: item.body,
            schedule: { at: new Date(item.at), allowWhileIdle: true },
            channelId,
            extra: { type: 'free_meal', kind: item.kind }
          }))
        });
      } catch (e) { logSoft('free-meal-reminders', e); }
    };

    queueRef.current = queueRef.current.then(sync).catch(() => {});
  }, [
    fm?.enabled,
    fm?.notify,
    fm?.notifyMode,
    fm?.remindEve,
    fm?.time,
    fm?.mealType,
    (fm?.days || []).join(','),
    (fm?.doneDates || []).slice(-3).join(',')
  ]);
}
