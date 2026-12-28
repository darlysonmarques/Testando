// Notificações com botões (Bebi, Concluir, Paguei, Adiar). No Android elas são nativas: o toque
// no botão fica numa fila e o app aplica na próxima vez que estiver na tela.
import { NativeAlarm } from '../native.js';
import { agendarNotificacoes, comCorDoTema } from '../theme/notifColor.js';
import { isNativeAndroid } from './device.js';
import { getTodayKey } from './dates.js';
import { summarizeWaterLogs, upsertDayTotals } from './history.js';
import { getDebtSummary, normalizeDebts, applyDebtPayment } from './debtHelpers.js';
import { buildOccurrenceId } from './subscriptions.js';
import { logSoft } from '../log.js';

const OPEN_BY_TYPE = { hydration: 'hydration_popup', bill_reminder: 'finance', selfcare_reminder: 'selfcare' };

export const hydrationMl = (state) => {
  const water = (state?.drinkPresets || []).filter((p) => p.icon === 'water' || p.icon === 'bottle');
  return Number((water.find((p) => p.favorite) || water[0])?.amountMl) || 250;
};

const actionsFor = (n, ml) => {
  const x = n.extra || {};
  if (x.type === 'hydration') {
    return [
      { key: 'done', label: `Bebi ${ml} ml`, data: { type: 'water', ml } },
      { key: 'snooze', label: 'Adiar 15 min', minutes: 15 }
    ];
  }
  if (x.type === 'bill_reminder') {
    const snooze = { key: 'snooze', label: 'Adiar 3 h', minutes: 180 };
    return x.ref ? [{ key: 'done', label: 'Paguei', data: { type: 'bill', ...x.ref } }, snooze] : [snooze];
  }
  if (x.type === 'selfcare_reminder') {
    return [
      { key: 'done', label: 'Concluir', data: { type: 'routine', id: x.routineId, date: getTodayKey(n.schedule.at) } },
      { key: 'snooze', label: 'Adiar 30 min', minutes: 30 }
    ];
  }
  return [];
};

export const toNativeItems = (notifications, ml = 250) =>
  comCorDoTema({ notifications }).notifications.map((n) => ({
    id: n.id,
    at: n.schedule.at.getTime(),
    title: n.title,
    body: n.body,
    channel: n.channelId || 'axion_selfcare',
    color: n.iconColor || '#10B981',
    open: OPEN_BY_TYPE[n.extra?.type] || 'today',
    actions: actionsFor(n, ml)
  }));

/** Substitui todos os avisos do grupo. Fora do Android (ou em APK antigo) usa o aviso simples. */
export async function syncActionNotifications(group, notifications, ml) {
  if (!isNativeAndroid()) return;
  try {
    await NativeAlarm.scheduleActionNotifications({ group, items: JSON.stringify(toNativeItems(notifications, ml)) });
  } catch (e) {
    logSoft('notif-actions-schedule', e);
    if (notifications.length) await agendarNotificacoes({ notifications });
  }
}

/** Toques em botões ainda não aplicados (cada um é entregue uma única vez). */
export async function consumeNotificationActions() {
  if (!isNativeAndroid()) return [];
  try {
    const res = await NativeAlarm.consumeNotificationActions();
    return JSON.parse(res?.actions || '[]');
  } catch (e) {
    logSoft('notif-actions-consume', e);
    return [];
  }
}

/** Grava a água no dia em que o botão foi tocado, mesmo que o app só abra depois. */
export const applyWater = (state, { ml, at }, todayKey = getTodayKey()) => {
  const when = new Date(at);
  const dateKey = getTodayKey(when);
  const entry = {
    id: 'wlog-notif-' + at,
    name: 'Copo d’água',
    amountMl: ml,
    sugarG: 0,
    liquidKcal: 0,
    caffeineMg: 0,
    icon: 'water',
    color: '#38BDF8',
    time: String(when.getHours()).padStart(2, '0') + ':' + String(when.getMinutes()).padStart(2, '0')
  };
  if (dateKey === todayKey) {
    const logs = state.waterDate === todayKey ? state.waterLogs || [] : [];
    if (logs.some((l) => l.id === entry.id)) return state;
    return { ...state, waterDate: todayKey, waterLogs: [entry, ...logs] };
  }
  const before = state.waterDate === dateKey
    ? summarizeWaterLogs(state.waterLogs)
    : Number(state.dayTotals?.[dateKey]?.waterMl) || 0;
  const next = { ...state, dayTotals: upsertDayTotals(state.dayTotals, dateKey, { waterMl: before + ml }) };
  if (state.waterDate === dateKey) next.waterLogs = [entry, ...(state.waterLogs || [])];
  return next;
};

/** Aplica cada toque usando as mesmas funções dos botões de dentro do app. */
export function applyNotificationActions(actions, { state, setState, handleMarkSubscriptionPaid, handleToggleSelfCareDoneToday, handleToggleTodo }) {
  const seen = new Set();
  let applied = 0;
  actions.forEach((a) => {
    const d = a?.data || {};
    const key = d.type === 'water' ? `w:${a.at}` : JSON.stringify(d);
    if (seen.has(key)) return;
    seen.add(key);
    if (d.type === 'water') {
      setState((prev) => applyWater(prev, { ml: d.ml, at: a.at }));
    } else if (d.type === 'routine') {
      if ((state.selfCareLogs?.[d.date] || []).includes(d.id)) return;
      handleToggleSelfCareDoneToday(d.id, d.date);
    } else if (d.type === 'todo') {
      const todo = (state.todos || []).find((t) => t.id === d.id);
      if (!todo || todo.completed) return;
      handleToggleTodo(d.id);
    } else if (d.type === 'bill' && d.kind === 'subscription') {
      const period = String(d.dueDate).slice(0, 7);
      if (state.subscriptionPayments?.[buildOccurrenceId(d.id, period)]?.paid) return;
      handleMarkSubscriptionPaid(d.id, period, d.dueDate);
    } else if (d.type === 'bill' && d.kind === 'debt') {
      const debt = normalizeDebts(state.finances).find((x) => x.id === d.id);
      if (!debt || getDebtSummary(debt).paidInstallments >= d.installment) return;
      setState((prev) => applyDebtPayment(prev, d.id, { date: getTodayKey(new Date(a.at)), paymentId: 'pay_notif_' + a.at }));
    } else if (d.type === 'bill' && d.kind === 'bill') {
      setState((prev) => ({
        ...prev,
        finances: {
          ...prev.finances,
          entries: (prev.finances?.entries || []).map((e) => (e.id === d.id ? { ...e, paid: true } : e))
        }
      }));
    } else return;
    applied += 1;
  });
  return applied;
}
