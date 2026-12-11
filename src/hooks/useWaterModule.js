import { useEffect, useState } from 'react';
import { DRINK_ICONS, MAX_DRINK_ML, MAX_REMINDER_MIN, MIN_DRINK_ML, MIN_REMINDER_MIN } from '../data/constants';
import { DEFAULT_STATE } from '../data/defaultState';
import { clampRange, clampWaterGoal, getTodayKey } from '../utils/dates';
import { estimateDrinkMetrics } from '../utils/nutrition';
import { randSuffix } from '../ids';

export function useWaterModule({ state, setState, awardDailyXp }) {
  const [waterGoalDraft, setWaterGoalDraft] = useState(() => String(state.waterGoal));
  const [customIntervalDraft, setCustomIntervalDraft] = useState(() =>
    String(state.hydrationReminder.intervalMinutes)
  );
  const [customDrinkMlDraft, setCustomDrinkMlDraft] = useState('300');
  const [customDrinkName, setCustomDrinkName] = useState('');
  const [customDrinkIcon, setCustomDrinkIcon] = useState('water');
  const [customDrinkColor, setCustomDrinkColor] = useState('#38BDF8');

  useEffect(() => {
    setWaterGoalDraft(String(state.waterGoal));
  }, [state.waterGoal]);

  useEffect(() => {
    setCustomIntervalDraft(String(state.hydrationReminder.intervalMinutes));
  }, [state.hydrationReminder.intervalMinutes]);

  const saveWaterGoalDraft = (rawValue) => {
    const trimmed = String(rawValue ?? '').trim();
    if (!trimmed) {
      setWaterGoalDraft(String(state.waterGoal));
      return;
    }
    const clamped = clampWaterGoal(trimmed);
    setState((prev) => ({ ...prev, waterGoal: clamped }));
    setWaterGoalDraft(String(clamped));
  };

  const saveCustomIntervalDraft = (rawValue) => {
    const trimmed = String(rawValue ?? '').trim();
    if (!trimmed) {
      setCustomIntervalDraft(String(state.hydrationReminder.intervalMinutes));
      return;
    }
    const parsed = Math.round(parseFloat(trimmed.replace(',', '.')));
    const clamped = clampRange(parsed, MIN_REMINDER_MIN, MAX_REMINDER_MIN, MIN_REMINDER_MIN);
    setState((prev) => ({
      ...prev,
      hydrationReminder: {
        ...prev.hydrationReminder,
        intervalMinutes: clamped
      }
    }));
    setCustomIntervalDraft(String(clamped));
  };

  const todayLogs = state.waterDate === getTodayKey() ? state.waterLogs : [];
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
      const prevLogs = prev.waterDate === getTodayKey() ? prev.waterLogs : [];
      const prevSum = prevLogs.reduce((acc, i) => acc + (Number(i.amountMl) || 0), 0);
      const nextSum = prevSum + ml;
      if (prevSum < prev.waterGoal && nextSum >= prev.waterGoal) {
        awardDailyXp('water', 100, 'Meta de hidratação atingida!');
      }
      return {
        ...prev,
        waterDate: getTodayKey(),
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

  const createCustomDrinkPreset = (rawMl = customDrinkMlDraft, closeFormCb) => {
    const trimmed = String(rawMl ?? '').trim();
    const parsed = Math.round(parseFloat(trimmed.replace(',', '.')));
    const ml = clampRange(parsed, MIN_DRINK_ML, MAX_DRINK_ML, 200);
    const preset = {
      id: 'pr-' + Date.now(),
      name:
        customDrinkName.trim() ||
        DRINK_ICONS.find((i) => i.id === customDrinkIcon)?.label ||
        'Bebida',
      amountMl: ml,
      icon: customDrinkIcon,
      color: customDrinkColor,
      favorite: false
    };
    setState((prev) => ({ ...prev, drinkPresets: [...prev.drinkPresets, preset] }));
    setCustomDrinkName('');
    setCustomDrinkMlDraft('300');
    if (typeof closeFormCb === 'function') closeFormCb(false);
  };

  return {
    waterGoalDraft,
    setWaterGoalDraft,
    saveWaterGoalDraft,
    customIntervalDraft,
    setCustomIntervalDraft,
    saveCustomIntervalDraft,
    customDrinkMlDraft,
    setCustomDrinkMlDraft,
    customDrinkName,
    setCustomDrinkName,
    customDrinkIcon,
    setCustomDrinkIcon,
    customDrinkColor,
    setCustomDrinkColor,
    todayLogs,
    totalWaterMl,
    waterPercent,
    lastDrinkColor,
    consumeDrink,
    removeWaterLog,
    createCustomDrinkPreset,
    DEFAULT_STATE
  };
}
