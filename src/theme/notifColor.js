// Cor do ícone das notificações agendadas pelo app: nos temas dourado e crimson usa a cor do tema.
// No tema padrão nada é enviado e vale o verde de capacitor.config.json.
import { LocalNotifications } from '@capacitor/local-notifications';
import { acentoDoTema, loadTheme } from './theme.js';

export function comCorDoTema(payload, tema = loadTheme()) {
  const cor = acentoDoTema(tema);
  if (!cor || !payload || !Array.isArray(payload.notifications)) return payload;
  return {
    ...payload,
    notifications: payload.notifications.map((n) => (n && n.iconColor ? n : { ...n, iconColor: cor }))
  };
}

export const agendarNotificacoes = (payload) => LocalNotifications.schedule(comCorDoTema(payload));
