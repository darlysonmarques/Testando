import { getTodayKey } from '../utils/dates.js';
import { estimateDrinkMetrics } from '../utils/nutrition.js';
import { randSuffix } from '../ids.js';

export function useWater({ state, setState, awardDailyXp }) {
  const todayKey = getTodayKey();
  const todayLogs = state.waterDate === todayKey ? state.waterLogs : [];
  const totalWaterMl = todayLogs.reduce((acc, item) => acc + (Number(item.amountMl) || 0), 0);
  const waterPercent = Math.min(100, Math.round((totalWaterMl / Math.max(1, state.waterGoal)) * 100));
  const lastDrinkColor = todayLogs.length > 0 ? todayLogs[0].color : '#38BDF8';

  const consumeDrink = ({ name, amountMl, icon, color, sugarG, liquidKcal, caffeineMg }) => {
    const ml = Number(amountMl) || 0;
    if (ml <= 0) return;
    const metrics = estimateDrinkMetrics({ name, amountMl: ml, icon, sugarG, liquidKcal, caffeineMg });
    const now = new Date();
    const timeStr =
      String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0');
    const newEntry = {
      id: 'wlog-' + Date.now() + '-' + randSuffix(6),
      name: name || 'Bebida',
      amountMl: ml,
      sugarG: metrics.sugarG,
      liquidKcal: metrics.liquidKcal,
      caffeineMg: metrics.caffeineMg,
      icon: icon || 'water',
      color: color || '#38BDF8',
      time: timeStr
    };

    setState((prev) => {
      const curDayKey = getTodayKey();
      const prevLogs = prev.waterDate === curDayKey ? prev.waterLogs : [];
      const prevSum = prevLogs.reduce((acc, i) => acc + (Number(i.amountMl) || 0), 0);
      const nextSum = prevSum + ml;
      if (prevSum < prev.waterGoal && nextSum >= prev.waterGoal && typeof awardDailyXp === 'function') {
        awardDailyXp('water', 100, 'Meta de hidratação atingida!');
      }
      return {
        ...prev,
        waterDate: curDayKey,
        waterLogs: [newEntry, ...prevLogs]
      };
    });
  };

  const removeWaterLog = (logId) => {
    setState((prev) => ({
      ...prev,
      waterLogs: prev.waterLogs.filter((item) => item.id !== logId)
    }));
  };

  return {
    todayLogs,
    totalWaterMl,
    waterPercent,
    lastDrinkColor,
    consumeDrink,
    removeWaterLog
  };
}
