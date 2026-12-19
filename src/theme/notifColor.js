// Cor do ícone das notificações agendadas pelo app: no tema dourado vira dourado.
// No tema padrão nada é enviado e vale o verde de capacitor.config.json.
import { LocalNotifications } from '@capacitor/local-notifications';
import { loadTheme } from './theme.js';

export const ICON_COLOR_DOURADO = '#E2A646';

export function comCorDoTema(payload, tema = loadTheme()) {
  if (tema !== 'dourado' || !payload || !Array.isArray(payload.notifications)) return payload;
  return {
    ...payload,
    notifications: payload.notifications.map((n) => (n && n.iconColor ? n : { ...n, iconColor: ICON_COLOR_DOURADO }))
  };
}

export const agendarNotificacoes = (payload) => LocalNotifications.schedule(comCorDoTema(payload));
