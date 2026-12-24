import { LocalNotifications } from '@capacitor/local-notifications';
import { agendarNotificacoes } from '../theme/notifColor.js';
import { isNativeAndroid } from './device.js';
import { requestNotificationPermissionOnDemand } from './permissionDemand.js';

export const STOPWATCH_NOTIF_ID = 9201;

export const TIMER_ACTIVE_NOTIF_ID = 9202;

export const WEIGHT_REMINDER_7D_NOTIF_ID = 5105;

export const TIMER_DONE_NOTIF_ID = 9203;

const WEEK_MS = 7 * 86400000;
// 12 semanas agendadas de uma vez; a fila é renovada sempre que o app abre.
const WEIGHT_REMINDER_IDS = Array.from({ length: 12 }, (_, i) => (i ? 510500 + i : WEIGHT_REMINDER_7D_NOTIF_ID));

// Próximos horários do ciclo de 7 dias, mesmo que os anteriores tenham sido ignorados.
export const getWeeklyReminderTimes = (baseMs, nowMs = Date.now(), count = 12) => {
  let first = Number(baseMs) || nowMs + WEEK_MS;
  if (first <= nowMs) first += (Math.floor((nowMs - first) / WEEK_MS) + 1) * WEEK_MS;
  return Array.from({ length: count }, (_, i) => first + i * WEEK_MS);
};

export const syncWeightReminderNotification = async (enabled, nextReminderAtMs = null) => {
  try {
    if (!isNativeAndroid()) return;
    await LocalNotifications.cancel({ notifications: WEIGHT_REMINDER_IDS.map((id) => ({ id })) }).catch(() => {});
    if (!enabled) return;
    const granted = await requestNotificationPermissionOnDemand('weight_reminder_7d');
    if (!granted) return;
    const times = getWeeklyReminderTimes(nextReminderAtMs);
    await agendarNotificacoes({
      notifications: WEIGHT_REMINDER_IDS.map((id, i) => ({
        id,
        title: 'Atualização de peso (7 dias)',
        body: 'Hora de conferir e atualizar seu peso corporal no Perfil',
        schedule: { at: new Date(times[i]), allowWhileIdle: true },
        channelId: 'axion_hydration_v2',
        extra: { type: 'weight_reminder_7d' }
      }))
    });
  } catch (e) {
    console.error('Erro ao agendar notificação de peso (7 dias):', e);
  }
};
