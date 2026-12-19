import { useEffect, useRef } from 'react';
import { LocalNotifications } from '@capacitor/local-notifications';
import { agendarNotificacoes } from '../theme/notifColor.js';
import { isNativeAndroid } from '../utils/device.js';
import { BILL_REMINDER_NOTIF_BASE_ID } from '../data/constants.js';
import { buildBillReminderPlan, BILL_REMINDER_MAX } from '../utils/billReminders.js';
import { logSoft } from '../log.js';

export const BILL_REMINDER_CHANNEL_ID = 'axion_bills';

/**
 * Avisos no dia anterior ao vencimento de contas e assinaturas.
 * Cancela os avisos antigos e reagenda a lista toda sempre que
 * assinaturas, pagamentos ou lançamentos mudam.
 */
export function useBillReminders({ state }) {
  const queueRef = useRef(Promise.resolve());

  useEffect(() => {
    if (!isNativeAndroid()) return;

    const sync = async () => {
      try {
        const pending = await LocalNotifications.getPending();
        const toCancel = (Array.isArray(pending?.notifications) ? pending.notifications : [])
          .filter(
            (n) =>
              n?.extra?.type === 'bill_reminder' ||
              (Number(n?.id) >= BILL_REMINDER_NOTIF_BASE_ID &&
                Number(n?.id) < BILL_REMINDER_NOTIF_BASE_ID + BILL_REMINDER_MAX)
          )
          .map((n) => ({ id: n.id }));
        if (toCancel.length > 0) {
          await LocalNotifications.cancel({ notifications: toCancel });
        }
      } catch (e) { logSoft('bill-reminder-cancel', e); }

      const plan = buildBillReminderPlan(state, Date.now());
      if (plan.length === 0) return;

      try {
        const perm = await LocalNotifications.checkPermissions();
        if (perm?.display !== 'granted') return;
        await agendarNotificacoes({
          notifications: plan.map((item, idx) => ({
            id: BILL_REMINDER_NOTIF_BASE_ID + idx,
            title: item.title,
            body: item.body,
            schedule: { at: new Date(item.notifyAt), allowWhileIdle: true },
            channelId: BILL_REMINDER_CHANNEL_ID,
            extra: { type: 'bill_reminder', kind: item.kind, dueDate: item.dueDate }
          }))
        });
      } catch (e) { logSoft('bill-reminder-schedule', e); }
    };

    // Uma sincronização por vez, na ordem em que o estado mudou.
    queueRef.current = queueRef.current.then(sync).catch(() => {});
  }, [state.subscriptions, state.subscriptionPayments, state.finances?.entries, state.finances?.debts]);
}
