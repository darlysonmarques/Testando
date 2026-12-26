import { useEffect } from 'react';
import { LocalNotifications } from '@capacitor/local-notifications';
import { isNativeAndroid } from '../utils/device.js';
import { agendarNotificacoes } from '../theme/notifColor.js';
import { uniqueNotiId } from '../ids.js';
import { getTodayKey } from '../utils/dates.js';
import { cycleWeekdays, isCycle } from '../utils/cycle.js';

export const WORKOUT_CHANNEL_ID = 'axion_workout';
const BASE_ID = 6200;
const ALARM_PREFIX = 'al_wk_';

// Lembretes: { enabled, time: 'HH:MM', mode: 'notification' | 'alarm' }. Dias: rotina.days / state.cardioDays.
export const buildWorkoutReminders = (state) => {
  const out = [];
  // No ciclo, os dias são os dos próximos 7 dias; são recalculados sempre que o app abre.
  const daysFor = (key, fixed) => (isCycle(state) ? cycleWeekdays(state, key) : Array.isArray(fixed) ? fixed : [0, 1, 2, 3, 4, 5, 6]);
  (Array.isArray(state.routines) ? state.routines : []).forEach((r) => {
    if (r?.reminder?.enabled) out.push({ key: r.id, label: r.name || 'Treino', days: daysFor(r.id, r.days), ...r.reminder });
  });
  const c = state.cardioReminder;
  if (c?.enabled) out.push({ key: 'cardio', label: 'Cárdio', days: daysFor('cardio', state.cardioDays), ...c });
  return out.filter((x) => /^\d{2}:\d{2}$/.test(x.time || ''));
};

const hash = (s) => String(s).split('').reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) % 1000, 0);

export function useWorkoutReminders({ state, setState }) {
  const signature = JSON.stringify([
    buildWorkoutReminders(state).map((x) => [x.key, x.label, x.days, x.time, x.mode]),
    (state.alarms || []).filter((a) => a.id?.startsWith(ALARM_PREFIX)).map((a) => a.id)
  ]);

  // Modo alarme: alarmes semanais gerenciados aqui, que o sistema de alarmes já sabe tocar.
  useEffect(() => {
    const wanted = buildWorkoutReminders(state).filter((x) => x.mode === 'alarm');
    setState((prev) => {
      const prevAlarms = Array.isArray(prev.alarms) ? prev.alarms : [];
      const kept = prevAlarms.filter((a) => !String(a.id || '').startsWith(ALARM_PREFIX));
      const next = [...kept];
      wanted.forEach((x) => {
        const old = prevAlarms.find((a) => a.id === ALARM_PREFIX + x.key);
        next.push({
          id: ALARM_PREFIX + x.key,
          notiId: old?.notiId || uniqueNotiId(next.map((a) => a.notiId), 5000, 9000),
          label: x.label,
          time: x.time,
          enabled: true,
          scheduleMode: 'weekly',
          rotative: false,
          weekADays: x.days,
          weekBDays: x.days,
          specificDates: []
        });
      });
      const same = next.length === prevAlarms.length && next.every((a, i) => JSON.stringify(a) === JSON.stringify(prevAlarms[i]));
      return same ? prev : { ...prev, alarms: next };
    });
  }, [signature]);

  // Modo notificação: repete toda semana nos dias marcados, sem precisar abrir o app.
  useEffect(() => {
    const run = async () => {
      try {
        if (!isNativeAndroid()) return;
        await LocalNotifications.createChannel({
          id: WORKOUT_CHANNEL_ID, name: 'Treino e cárdio', description: 'Lembretes dos dias de treino e cárdio',
          importance: 4, visibility: 1, vibration: true
        }).catch(() => {});
        await LocalNotifications.cancel({ notifications: Array.from({ length: 1000 }, (_, i) => ({ id: BASE_ID + i })) }).catch(() => {});
        const notifications = [];
        buildWorkoutReminders(state).filter((x) => x.mode !== 'alarm').forEach((x) => {
          const [hour, minute] = x.time.split(':').map(Number);
          x.days.forEach((d) => {
            notifications.push({
              id: BASE_ID + ((hash(x.key) * 7 + d) % 1000),
              title: 'Hora do ' + (x.key === 'cardio' ? 'cárdio' : 'treino'),
              body: x.label + ' está programado para hoje.',
              schedule: { on: { weekday: d + 1, hour, minute }, allowWhileIdle: true },
              channelId: WORKOUT_CHANNEL_ID,
              extra: { type: 'workout', targetRoute: 'workout' }
            });
          });
        });
        if (notifications.length) await agendarNotificacoes({ notifications });
      } catch (e) {
        console.error('Erro ao agendar lembretes de treino:', e);
      }
    };
    run();
  }, [signature]);

  // O treino concluído vale só para a data em que foi feito.
  useEffect(() => {
    const roll = () => {
      setState((prev) => {
        if (!prev.workoutCompletedToday) return prev;
        const last = Number(String((prev.workoutLogs || [])[0]?.id || '').replace('wlog-', ''));
        const doneKey = prev.workoutDoneDate || (last ? getTodayKey(new Date(last)) : '');
        return doneKey === getTodayKey() ? prev : { ...prev, workoutCompletedToday: false };
      });
    };
    roll();
    const timer = setInterval(roll, 60000);
    document.addEventListener('visibilitychange', roll);
    return () => { clearInterval(timer); document.removeEventListener('visibilitychange', roll); };
  }, []);
}
