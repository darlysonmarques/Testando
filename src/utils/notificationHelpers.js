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
        channelId: 'axion_hydration',
        extra: { type: 'weight_reminder_7d' }
      }))
    });
  } catch (e) {
    console.error('Erro ao agendar notificação de peso (7 dias):', e);
  }
};

export const inferNotificationMeta = (msgText) => {
  const low = String(msgText || '').toLowerCase();
  if (low.includes('alarme') || low.includes('despertador') || low.includes('soneca')) {
    return { category: 'alarm', label: 'Alarmes', targetTab: 'alarms', targetRoute: 'alarms' };
  }
  if (low.includes('jejum')) {
    return { category: 'fasting', label: 'Jejum', targetTab: 'nutrition', targetRoute: 'fasting' };
  }
  if (low.includes('água') || low.includes('hidrat') || low.includes('bebida')) {
    return { category: 'nutrition', label: 'Nutrição', targetTab: 'nutrition', targetRoute: 'water' };
  }
  if (low.includes('refeição') || low.includes('alimento') || low.includes('kcal') || low.includes('caloria') || low.includes('macro') || low.includes('dieta')) {
    return { category: 'nutrition', label: 'Nutrição', targetTab: 'nutrition', targetRoute: 'calories' };
  }
  if (low.includes('treino') || low.includes('descanso') || low.includes('série') || low.includes('exercício') || low.includes('carga') || low.includes('rir')) {
    return { category: 'workout', label: 'Treino', targetTab: 'workout', targetRoute: 'workout' };
  }
  if (low.includes('sono') || low.includes('noite') || low.includes('dormi') || low.includes('acord')) {
    return { category: 'today', label: 'Sono', targetTab: 'today', targetRoute: 'sleep' };
  }
  if (low.includes('diário') || low.includes('marco importante')) {
    return { category: 'today', label: 'Diário', targetTab: 'today', targetRoute: 'diary' };
  }
  if (low.includes('áudio') || low.includes('gravação') || low.includes('microfone')) {
    return { category: 'today', label: 'Áudio', targetTab: 'today', targetRoute: 'audio' };
  }
  if (low.includes('nota')) {
    return { category: 'today', label: 'Notas', targetTab: 'today', targetRoute: 'notes' };
  }
  if (low.includes('tarefa')) {
    return { category: 'today', label: 'Tarefas', targetTab: 'today', targetRoute: 'tasks' };
  }
  if (low.includes('finanç') || low.includes('despesa') || low.includes('receita') || low.includes('assinatura') || low.includes('gasto') || low.includes('transação')) {
    return { category: 'today', label: 'Finanças', targetTab: 'today', targetRoute: 'finance' };
  }
  if (low.includes('autocuidado') || low.includes('cuidado') || low.includes('skincare') || low.includes('capilar') || low.includes('rotina') || low.includes('produto')) {
    return { category: 'today', label: 'Autocuidado', targetTab: 'today', targetRoute: 'selfcare' };
  }
  if (low.includes('passo')) {
    return { category: 'today', label: 'Passos', targetTab: 'today', targetRoute: 'steps' };
  }
  if (low.includes('som ambiente') || low.includes('ruído')) {
    return { category: 'today', label: 'Som ambiente', targetTab: 'today', targetRoute: 'ambient' };
  }
  if (low.includes('perfil') || low.includes('backup') || low.includes('permiss') || low.includes('avatar') || low.includes('peso') || low.includes('altura')) {
    return { category: 'system', label: 'Perfil', targetTab: 'profile', targetRoute: 'profile' };
  }
  return { category: 'system', label: 'Sistema', targetTab: 'today', targetRoute: 'today' };
};

// Mensagens que NUNCA viram notificação: erros, validações, limites, remoções,
// cancelamentos e avisos transitórios.
const NOTIFY_BLOCK_RE = /(n[ãa]o\s|erro|falha|inv[aá]lid|indispon|dispon[ií]vel no|informe|digite|escreva|preencha|escolha|defina|permita|toque em|conclua|limite|m[aá]ximo|nenhum|j[aá]\s|futuro|fora da janela|em jejum|removid|exclu[ií]d|descartad|cancelad|pulad|adiad|limpas|editando|carregad|copiad|autentica|sincronizando|registrado\s+[àa]s|registrada\s+[àa]s)/i;

// Apenas criações/salvamentos relevantes com sucesso (nota, diário, alarme, tarefa...).
const NOTIFY_ALLOW_RE = /\b(adicionad[oa]s?|criad[oa]s?|salv[oa]s?|agendad[oa]s?|registrad[oa]s?|lan[cç]ad[oa]s?|gerad[oa]s?|sincronizad[oa]s?|anexad[oa]s?)\b/i;

/**
 * Decide se um toast deve virar item da Central de Notificações.
 * Só entram eventos criados/salvos com sucesso; erros e avisos ficam só no toast.
 */
export const shouldRecordNotification = (title, message = '') => {
  const text = String(title || '').trim();
  if (!text) return false;
  // Avisos de orçamento (perto do limite / estourado) sempre entram na Central.
  if (/^or[çc]amento\b/i.test(text)) return true;
  if (NOTIFY_BLOCK_RE.test(text)) return false;
  return NOTIFY_ALLOW_RE.test(text + ' ' + String(message || ''));
};
