import { useState, useEffect, useRef } from 'react';
import { DEFAULT_STATE } from '../data/defaultState.js';
import { clampRange, getTodayKey } from '../utils/dates.js';
import { estimateMacrosForEntry, estimateDrinkMetrics } from '../utils/nutrition.js';
import { randSuffix } from '../ids.js';
import { MEAL_ICONS, MAX_MEAL_KCAL, MIN_MEAL_KCAL, COMMON_FOODS_100G, DRINK_ICONS, MAX_DRINK_ML, MIN_DRINK_ML } from '../data/constants.js';
import { calcKcalFromGrams, getFastingMealContext } from '../utils/nutritionCalc.js';
import { findFoodByName, foodToMealItem, sumMealItems } from '../utils/mealItems.js';
import { flashAndScroll } from '../utils/flash.js';
import { getDailyCalorieGoal, reachedCalorieGoal } from '../utils/activeBurn.js';

const MAX_MEAL_USAGE = 30;
const pad2 = (n) => String(n).padStart(2, '0');
const slimItem = (it) => ({
  id: it.id,
  foodId: it.foodId ?? null,
  name: it.name,
  grams: it.grams,
  kcalPer100g: it.kcalPer100g,
  protein100: it.protein100 ?? null,
  carbs100: it.carbs100 ?? null,
  fat100: it.fat100 ?? null
});
const slimLog = (l) => ({
  name: l.name,
  kcal: l.kcal,
  protein: l.protein,
  carbs: l.carbs,
  fat: l.fat,
  icon: l.icon,
  color: l.color,
  time: l.time,
  ...(Array.isArray(l.items) && l.items.length ? { items: l.items.map(slimItem) } : {})
});

/**
 * Nutrição: bebidas, refeições, presets, calorias, lembretes e jejum intermitente.
 */
export function useNutrition({ awardDailyXp, setState, state, triggerToast }) {
  const [nutritionSubTab, setNutritionSubTab] = useState('calories');

  const [customDrinkMlDraft, setCustomDrinkMlDraft] = useState('300');
  const [editPresetMlDraft, setEditPresetMlDraft] = useState('250');

  const [quickFoodName, setQuickFoodName] = useState('');
  const [foodSearchOpen, setFoodSearchOpen] = useState(false);
  const [foodSearchQuery, setFoodSearchQuery] = useState('');
  const [foodCreatorOpen, setFoodCreatorOpen] = useState(false);
  const [newFoodName, setNewFoodName] = useState('');
  const [newFoodKcal100, setNewFoodKcal100] = useState('');
  const [newFoodGrams, setNewFoodGrams] = useState('100');
  const [quickFoodMode, setQuickFoodMode] = useState('grams');
  const [quickFoodGramsDraft, setQuickFoodGramsDraft] = useState('');
  const [quickFoodKcal100Draft, setQuickFoodKcal100Draft] = useState('');
  const [quickFoodKcalDraft, setQuickFoodKcalDraft] = useState('');

  const [showCustomMealForm, setShowCustomMealForm] = useState(false);
  const [customMealName, setCustomMealName] = useState('');
  const [customMealInputMode, setCustomMealInputMode] = useState('grams');
  const [customMealGramsDraft, setCustomMealGramsDraft] = useState('200');
  const [customMealKcal100Draft, setCustomMealKcal100Draft] = useState('175');
  const [customMealKcalDraft, setCustomMealKcalDraft] = useState('350');
  const [customMealIcon, setCustomMealIcon] = useState('meal');
  const [customMealColor, setCustomMealColor] = useState('#FB923C');
  const [onlyFavoriteMeals, setOnlyFavoriteMeals] = useState(false);

  const [editingMealPresetId, setEditingMealPresetId] = useState(null);
  const [editMealName, setEditMealName] = useState('');
  const [editMealInputMode, setEditMealInputMode] = useState('kcal');
  const [editMealGramsDraft, setEditMealGramsDraft] = useState('200');
  const [editMealKcal100Draft, setEditMealKcal100Draft] = useState('150');
  const [editMealKcalDraft, setEditMealKcalDraft] = useState('300');
  const [editMealIcon, setEditMealIcon] = useState('meal');
  const [editMealColor, setEditMealColor] = useState('#FB923C');

  const [showFastingPanel, setShowFastingPanel] = useState(false);
  const [showWaterGoalCard, setShowWaterGoalCard] = useState(false);
  const fastingCardRef = useRef(null);
  const [fastingCustomHoursDraft, setFastingCustomHoursDraft] = useState(() =>
    String(state.intermittentFasting?.customFastHours || 16)
  );
  const [fastingNowMs, setFastingNowMs] = useState(() => Date.now());

  const [showCustomDrinkForm, setShowCustomDrinkForm] = useState(false);
  const [customDrinkName, setCustomDrinkName] = useState('');
  const [customDrinkIcon, setCustomDrinkIcon] = useState('water');
  const [customDrinkColor, setCustomDrinkColor] = useState('#38BDF8');

  const [editingPresetId, setEditingPresetId] = useState(null);
  const [editPresetName, setEditPresetName] = useState('');
  const [editPresetIcon, setEditPresetIcon] = useState('water');
  const [editPresetColor, setEditPresetColor] = useState('#38BDF8');

  const [showReminderConfig, setShowReminderConfig] = useState(false);
  const [newReminderTime, setNewReminderTime] = useState('15:30');
  const [onlyFavorites, setOnlyFavorites] = useState(false);

  useEffect(() => {
    const jfState = state.intermittentFasting;
    if (!jfState?.enabled && !jfState?.isFasting && !jfState?.autoEnabled) return;

    const parseHm = (str, fallbackH, fallbackM) => {
      const m = String(str || '').match(/^(\d{1,2}):(\d{2})$/);
      if (!m) return { h: fallbackH, m: fallbackM };
      return {
        h: Math.max(0, Math.min(23, Number(m[1]))),
        m: Math.max(0, Math.min(59, Number(m[2])))
      };
    };

    const evaluateFastingSchedule = () => {
      const nowMs = Date.now();
      setFastingNowMs(nowMs);

      setState((prev) => {
        const cur = prev.intermittentFasting || DEFAULT_STATE.intermittentFasting;
        if (!cur.autoEnabled) return prev;

        const daysList = Array.isArray(cur.autoDays) ? cur.autoDays : [1, 2, 3, 4, 5, 6, 0];
        const st = parseHm(cur.autoStartTime, 20, 0);
        const en = parseHm(cur.autoEndTime, 12, 0);
        const startMin = st.h * 60 + st.m;
        const endMin = en.h * 60 + en.m;
        if (startMin === endMin) return prev;

        const nowDate = new Date(nowMs);
        // Check yesterday (for overnight windows like 20:00 -> 12:00) and today
        for (const dayOffset of [-1, 0]) {
          const baseDay = new Date(
            nowDate.getFullYear(),
            nowDate.getMonth(),
            nowDate.getDate() + dayOffset,
            0,
            0,
            0,
            0
          );
          if (!daysList.includes(baseDay.getDay())) continue;

          const startTs = new Date(
            baseDay.getFullYear(),
            baseDay.getMonth(),
            baseDay.getDate(),
            st.h,
            st.m,
            0,
            0
          ).getTime();

          const endDayOffset = endMin <= startMin ? 1 : 0;
          const endTs = new Date(
            baseDay.getFullYear(),
            baseDay.getMonth(),
            baseDay.getDate() + endDayOffset,
            en.h,
            en.m,
            0,
            0
          ).getTime();

          const windowKey = `${getTodayKey(baseDay)}_${String(st.h).padStart(2, '0')}:${String(st.m).padStart(2, '0')}`;

          // 1. Inside scheduled window: auto-start if not yet started for this window
          if (nowMs >= startTs && nowMs < endTs) {
            if (!cur.isFasting && cur.autoLastStartKey !== windowKey) {
              return {
                ...prev,
                intermittentFasting: {
                  ...cur,
                  isFasting: true,
                  startedAt: startTs,
                  targetEndAt: endTs,
                  autoLastStartKey: windowKey
                }
              };
            }
          }

          // 2. Window just ended: auto-complete if active for this scheduled window
          if (nowMs >= endTs && nowMs - endTs <= 12 * 3600000) {
            if (cur.isFasting && cur.autoLastStartKey === windowKey && cur.autoLastEndKey !== windowKey) {
              const tk = getTodayKey(nowDate);
              const existingDates = Array.isArray(cur.completedDates) ? cur.completedDates : [];
              const nextDates = Array.from(new Set([tk, ...existingDates])).slice(0, 180);
              return {
                ...prev,
                intermittentFasting: {
                  ...cur,
                  isFasting: false,
                  startedAt: null,
                  targetEndAt: null,
                  completedDates: nextDates,
                  autoLastEndKey: windowKey
                }
              };
            }
          }
        }
        return prev;
      });
    };

    evaluateFastingSchedule();
    const id = setInterval(evaluateFastingSchedule, 15000);
    return () => clearInterval(id);
  }, [
    state.intermittentFasting?.enabled,
    state.intermittentFasting?.isFasting,
    state.intermittentFasting?.autoEnabled,
    state.intermittentFasting?.autoStartTime,
    state.intermittentFasting?.autoEndTime,
    state.intermittentFasting?.autoDays
  ]);

  const consumeDrink = ({ name, amountMl, icon, color, sugarG, liquidKcal, caffeineMg, time }) => {
    const ml = Number(amountMl) || 0;
    if (ml <= 0) return;
    const metrics = estimateDrinkMetrics({ name, amountMl: ml, icon, sugarG, liquidKcal, caffeineMg });
    const now = new Date();
    const nowHm =
      String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0');
    // Horário opcional (HH:MM, nunca no futuro). Sem ele, vale o horário atual.
    const tm = /^(\d{1,2}):(\d{2})$/.exec(String(time || ''));
    const timeCandidate = tm && Number(tm[1]) < 24 && Number(tm[2]) < 60
      ? String(tm[1]).padStart(2, '0') + ':' + tm[2]
      : '';
    const customTime = Boolean(timeCandidate) && timeCandidate <= nowHm;
    const timeStr = customTime ? timeCandidate : nowHm;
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
        waterLogs: customTime
          ? [newEntry, ...prevLogs].sort((a, b) => String(b.time || '').localeCompare(String(a.time || '')))
          : [newEntry, ...prevLogs]
      };
    });
    // Feedback: rola até o gráfico (para ver o "+X ml" e o anel enchendo) e destaca o registro novo na lista.
    flashAndScroll('water-ring-card', { flash: false, block: 'center', delayMs: 40 });
    flashAndScroll('item-water-' + newEntry.id, { scroll: false, delayMs: 60 });
  };

  const removeWaterLog = (logId) => {
    const list = Array.isArray(state.waterLogs) ? state.waterLogs : [];
    const idx = list.findIndex((item) => item.id === logId);
    const removed = idx >= 0 ? list[idx] : null;
    const removedDate = state.waterDate;
    setState((prev) => ({
      ...prev,
      waterLogs: prev.waterLogs.filter((item) => item.id !== logId)
    }));
    if (!removed) return;
    triggerToast(`${Number(removed.amountMl) || 0} ml removidos`, {
      action: {
        label: 'Desfazer',
        onClick: () => {
          setState((prev) => {
            if (prev.waterDate !== removedDate) return prev;
            const cur = Array.isArray(prev.waterLogs) ? prev.waterLogs : [];
            if (cur.some((l) => l.id === removed.id)) return prev;
            const next = [...cur];
            next.splice(Math.min(idx, next.length), 0, removed);
            return { ...prev, waterLogs: next };
          });
        }
      }
    });
  };

  const createCustomDrinkPreset = (rawMl = customDrinkMlDraft) => {
    const trimmed = String(rawMl ?? '').trim();
    const parsed = Math.round(parseFloat(trimmed.replace(',', '.')));
    const ml = clampRange(parsed, MIN_DRINK_ML, MAX_DRINK_ML, 200);
    const preset = {
      id: 'pr-' + Date.now(),
      name: customDrinkName.trim() || DRINK_ICONS.find((i) => i.id === customDrinkIcon)?.label || 'Bebida',
      amountMl: ml,
      icon: customDrinkIcon,
      color: customDrinkColor,
      favorite: false
    };
    setState((prev) => ({ ...prev, drinkPresets: [...prev.drinkPresets, preset] }));
    setCustomDrinkName('');
    setCustomDrinkMlDraft('300');
    setShowCustomDrinkForm(false);
    return preset;
  };

  const startEditingPreset = (preset) => {
    setEditingPresetId(preset.id);
    setEditPresetName(preset.name);
    setEditPresetMlDraft(String(preset.amountMl));
    setEditPresetIcon(preset.icon);
    setEditPresetColor(preset.color);
  };

  const saveEditedPreset = (presetId) => {
    const currentPreset = state.drinkPresets.find((p) => p.id === presetId);
    const trimmed = String(editPresetMlDraft ?? '').trim();
    const parsed = Math.round(parseFloat(trimmed.replace(',', '.')));
    const cleanMl = trimmed
      ? clampRange(parsed, MIN_DRINK_ML, MAX_DRINK_ML, MIN_DRINK_ML)
      : currentPreset?.amountMl || 200;

    setState((prev) => ({
      ...prev,
      drinkPresets: prev.drinkPresets.map((p) =>
        p.id === presetId
          ? {
              ...p,
              name: editPresetName.trim() || p.name,
              amountMl: cleanMl,
              icon: editPresetIcon,
              color: editPresetColor
            }
          : p
      )
    }));
    setEditingPresetId(null);
  };

  const adjustPresetAmountDirect = (presetId, deltaMl) => {
    setState((prev) => ({
      ...prev,
      drinkPresets: prev.drinkPresets.map((p) =>
        p.id === presetId
          ? {
              ...p,
              amountMl: clampRange(
                (Number(p.amountMl) || 200) + deltaMl,
                MIN_DRINK_ML,
                MAX_DRINK_ML,
                MIN_DRINK_ML
              )
            }
          : p
      )
    }));
  };

  const deletePreset = (presetId) => {
    setState((prev) => ({
      ...prev,
      drinkPresets: prev.drinkPresets.filter((p) => p.id !== presetId)
    }));
    if (editingPresetId === presetId) setEditingPresetId(null);
  };

  const toggleFavoritePreset = (presetId) => {
    setState((prev) => ({
      ...prev,
      drinkPresets: prev.drinkPresets.map((p) =>
        p.id === presetId ? { ...p, favorite: !p.favorite } : p
      )
    }));
  };

  const consumeCalories = ({ name, kcal, icon, color, protein, carbs, fat, items, time, source }) => {
    const amount = Math.round(Number(kcal) || 0);
    if (amount <= 0) return;
    const est = estimateMacrosForEntry({ name, kcal: amount, icon });
    const cleanProtein = Number.isFinite(Number(protein)) ? Math.round(Number(protein) * 10) / 10 : est.protein;
    const cleanCarbs = Number.isFinite(Number(carbs)) ? Math.round(Number(carbs) * 10) / 10 : est.carbs;
    const cleanFat = Number.isFinite(Number(fat)) ? Math.round(Number(fat) * 10) / 10 : est.fat;
    const now = new Date();
    let when = now;
    let customTime = false;
    const tm = /^(\d{1,2}):(\d{2})$/.exec(String(time || ''));
    if (tm && Number(tm[1]) < 24 && Number(tm[2]) < 60) {
      const t = new Date(now.getFullYear(), now.getMonth(), now.getDate(), Number(tm[1]), Number(tm[2]), 0, 0);
      if (t.getTime() <= now.getTime()) {
        when = t;
        customTime = true;
      }
    }
    const nowMs = when.getTime();
    const timeStr = pad2(when.getHours()) + ':' + pad2(when.getMinutes());
    const fastingCtx = getFastingMealContext(state.intermittentFasting, nowMs);
    const cleanItems = Array.isArray(items) && items.length > 0 ? items.map(slimItem) : null;
    const newEntry = {
      id: 'clog-' + nowMs + '-' + randSuffix(6),
      name: name || 'Refeição',
      kcal: amount,
      protein: cleanProtein,
      carbs: cleanCarbs,
      fat: cleanFat,
      icon: icon || 'meal',
      color: color || '#FB923C',
      time: timeStr,
      loggedAt: nowMs,
      fastingWindowStatus: fastingCtx.status,
      ...(cleanItems ? { items: cleanItems } : {})
    };

    setState((prev) => {
      const todayKey = getTodayKey();
      const sameDay = prev.calorieDate === todayKey;
      const prevLogs = sameDay ? prev.calorieLogs : [];
      const prevSum = prevLogs.reduce((acc, i) => acc + (Number(i.kcal) || 0), 0);
      const nextSum = prevSum + amount;
      const dayGoal = getDailyCalorieGoal(prev, todayKey).goal;
      if (!reachedCalorieGoal(prevSum, dayGoal) && reachedCalorieGoal(nextSum, dayGoal)) {
        awardDailyXp('calories', 100, 'Meta diária de calorias atingida!');
      }

      // Guarda o último dia com registros para "Repetir ontem" antes de zerar a lista.
      const stash =
        !sameDay && Array.isArray(prev.calorieLogs) && prev.calorieLogs.length > 0 && prev.calorieDate
          ? { lastDayMeals: { dateKey: prev.calorieDate, logs: prev.calorieLogs.map(slimLog) } }
          : {};

      let nextLogs;
      if (customTime) {
        const idx = prevLogs.findIndex((l) => (Number(l.loggedAt) || 0) <= nowMs);
        nextLogs = idx === -1 ? [...prevLogs, newEntry] : [...prevLogs.slice(0, idx), newEntry, ...prevLogs.slice(idx)];
      } else {
        nextLogs = [newEntry, ...prevLogs];
      }

      // "Mais usados": conta registros avulsos (não os feitos pelos cartões de refeição rápida).
      let usageNext = prev.mealUsage;
      if (source !== 'preset' && source !== 'repeat') {
        const baseName = String(name || 'Refeição').trim();
        const key = baseName.toLowerCase() + '|' + amount;
        const list = Array.isArray(prev.mealUsage) ? prev.mealUsage : [];
        const found = list.find((u) => u.key === key);
        const entry = {
          key,
          name: baseName,
          kcal: amount,
          protein: cleanProtein,
          carbs: cleanCarbs,
          fat: cleanFat,
          icon: newEntry.icon,
          color: newEntry.color,
          ...(cleanItems ? { items: cleanItems } : {}),
          count: (found?.count || 0) + 1,
          lastAt: Date.now()
        };
        usageNext = [entry, ...list.filter((u) => u.key !== key)]
          .sort((a, b) => (b.count || 0) - (a.count || 0) || (b.lastAt || 0) - (a.lastAt || 0))
          .slice(0, MAX_MEAL_USAGE);
      }

      return {
        ...prev,
        ...stash,
        mealUsage: usageNext,
        calorieDate: todayKey,
        calorieLogs: nextLogs
      };
    });

    flashAndScroll('item-meal-' + newEntry.id, { delayMs: 200 });
    if (fastingCtx.status === 'fasting') {
      const elH = Math.floor(fastingCtx.elapsedMs / 3600000);
      const elM = Math.floor((fastingCtx.elapsedMs % 3600000) / 60000);
      const remH = Math.floor(fastingCtx.remainingMs / 3600000);
      const remM = Math.floor((fastingCtx.remainingMs % 3600000) / 60000);
      const elTxt = elH > 0 ? `${elH}h${String(elM).padStart(2, '0')}` : `${elM}min`;
      const remTxt = remH > 0 ? `${remH}h${String(remM).padStart(2, '0')}` : `${remM}min`;
      triggerToast(`Refeição registrada em jejum (${elTxt} decorridos • faltam ${remTxt})`);
    } else if (fastingCtx.status === 'outside_window') {
      const remH = Math.floor(fastingCtx.remainingMs / 3600000);
      const remM = Math.floor((fastingCtx.remainingMs % 3600000) / 60000);
      const remTxt = remH > 0 ? `${remH}h${String(remM).padStart(2, '0')}` : `${remM}min`;
      triggerToast(`Refeição fora da janela alimentar (janela abre em ${remTxt})`);
    }
  };

  /** Repete no dia de hoje as refeições do último dia com registros. */
  const repeatLastDayMeals = () => {
    const src = state.lastDayMeals;
    const logs = Array.isArray(src?.logs) ? src.logs : [];
    if (logs.length === 0) {
      triggerToast('Nenhuma refeição anterior para repetir');
      return;
    }
    const now = new Date();
    const nowMs = now.getTime();
    setState((prev) => {
      const todayKey = getTodayKey();
      const sameDay = prev.calorieDate === todayKey;
      const prevLogs = sameDay ? prev.calorieLogs : [];
      const stash =
        !sameDay && Array.isArray(prev.calorieLogs) && prev.calorieLogs.length > 0 && prev.calorieDate
          ? { lastDayMeals: { dateKey: prev.calorieDate, logs: prev.calorieLogs.map(slimLog) } }
          : {};
      const added = logs.map((l, idx) => {
        const m = /^(\d{1,2}):(\d{2})$/.exec(String(l.time || ''));
        let ms = nowMs - (logs.length - idx);
        let timeStr = pad2(now.getHours()) + ':' + pad2(now.getMinutes());
        if (m && Number(m[1]) < 24 && Number(m[2]) < 60) {
          const t = new Date(now.getFullYear(), now.getMonth(), now.getDate(), Number(m[1]), Number(m[2]), 0, 0).getTime();
          ms = Math.min(t, nowMs - (logs.length - idx));
          timeStr = pad2(Number(m[1])) + ':' + m[2];
        }
        return {
          id: 'clog-' + ms + '-' + randSuffix(6),
          name: l.name || 'Refeição',
          kcal: Math.round(Number(l.kcal) || 0),
          protein: l.protein,
          carbs: l.carbs,
          fat: l.fat,
          icon: l.icon || 'meal',
          color: l.color || '#FB923C',
          time: timeStr,
          loggedAt: ms,
          ...(Array.isArray(l.items) && l.items.length ? { items: l.items.map(slimItem) } : {})
        };
      });
      const prevSum = prevLogs.reduce((acc, i) => acc + (Number(i.kcal) || 0), 0);
      const addedSum = added.reduce((acc, i) => acc + i.kcal, 0);
      const dayGoal = getDailyCalorieGoal(prev, todayKey).goal;
      if (!reachedCalorieGoal(prevSum, dayGoal) && reachedCalorieGoal(prevSum + addedSum, dayGoal)) {
        awardDailyXp('calories', 100, 'Meta diária de calorias atingida!');
      }
      const merged = [...added, ...prevLogs].sort((a, b) => (Number(b.loggedAt) || 0) - (Number(a.loggedAt) || 0));
      return { ...prev, ...stash, calorieDate: todayKey, calorieLogs: merged };
    });
    flashAndScroll('section-meals-today', { block: 'start', delayMs: 200 });
    triggerToast(`${logs.length} ${logs.length === 1 ? 'refeição repetida' : 'refeições repetidas'}`);
  };

  /** Cria ou atualiza (por id) uma refeição rápida. */
  const saveMealPreset = (preset) => {
    if (!preset?.id) return;
    setState((prev) => {
      const list = Array.isArray(prev.mealPresets) ? prev.mealPresets : [];
      const exists = list.some((p) => p.id === preset.id);
      return {
        ...prev,
        mealPresets: exists ? list.map((p) => (p.id === preset.id ? preset : p)) : [...list, preset]
      };
    });
    triggerToast('Refeição salva');
  };

  /** Transforma um registro de "Refeições de hoje" em refeição rápida. */
  const saveLogAsMealPreset = (log) => {
    if (!log) return;
    const gramsMatch = /\((\d+(?:[.,]\d+)?)\s*g\)\s*$/.exec(String(log.name || ''));
    const baseName = String(log.name || 'Refeição').replace(/\s*\(\d+(?:[.,]\d+)?\s*g\)\s*$/, '').trim() || 'Refeição';
    const kcal = Math.round(Number(log.kcal) || 0);
    if (kcal <= 0) return;

    let items = Array.isArray(log.items) && log.items.length > 0 ? log.items.map(slimItem) : [];
    if (items.length === 0 && gramsMatch) {
      const food = findFoodByName(baseName, state.customFoods100g);
      if (food) items = [foodToMealItem(food, Number(gramsMatch[1].replace(',', '.')))];
    }

    const exists = (Array.isArray(state.mealPresets) ? state.mealPresets : []).some(
      (p) => String(p.name).toLowerCase() === baseName.toLowerCase() && Math.round(Number(p.kcal) || 0) === kcal
    );
    if (exists) {
      triggerToast('Essa refeição já está nas rápidas');
      return;
    }

    const sum = items.length > 0 ? sumMealItems(items).kcal : 0;
    const preset = {
      id: 'mp-' + Date.now() + '-' + randSuffix(4),
      name: baseName.slice(0, 35),
      kcal,
      icon: log.icon || 'meal',
      color: log.color || '#FB923C',
      favorite: false,
      items,
      manualKcal: items.length === 0 ? false : Math.abs(sum - kcal) > 2,
      protein: Number.isFinite(Number(log.protein)) ? Number(log.protein) : undefined,
      carbs: Number.isFinite(Number(log.carbs)) ? Number(log.carbs) : undefined,
      fat: Number.isFinite(Number(log.fat)) ? Number(log.fat) : undefined
    };
    setState((prev) => ({ ...prev, mealPresets: [...(Array.isArray(prev.mealPresets) ? prev.mealPresets : []), preset] }));
    triggerToast('Salvo em Refeições rápidas');
  };

  const handleCreateCustomFood100g = () => {
    const cleanName = String(newFoodName || '').trim();
    const k100 = parseFloat(String(newFoodKcal100 || '').replace(',', '.'));
    const defG = Math.max(10, Math.min(2000, Math.round(parseFloat(String(newFoodGrams || '').replace(',', '.')) || 100)));
    if (!cleanName) {
      triggerToast('Informe o nome do alimento');
      return;
    }
    if (!Number.isFinite(k100) || k100 <= 0) {
      triggerToast('Informe as calorias por 100g');
      return;
    }
    const item = {
      id: 'cfood-' + Date.now() + '-' + randSuffix(6),
      name: cleanName,
      kcalPer100g: Math.round(k100),
      defaultGrams: defG,
      group: 'Meus alimentos'
    };
    setState((prev) => ({
      ...prev,
      customFoods100g: [item, ...(Array.isArray(prev.customFoods100g) ? prev.customFoods100g : [])]
    }));
    setNewFoodName('');
    setNewFoodKcal100('');
    setNewFoodGrams('100');
    setFoodCreatorOpen(false);
  };

  const handleDeleteCustomFood100g = (foodId) => {
    setState((prev) => ({
      ...prev,
      customFoods100g: (Array.isArray(prev.customFoods100g) ? prev.customFoods100g : []).filter((f) => f.id !== foodId)
    }));
    triggerToast('Alimento removido');
  };

  // Edita um alimento criado; refeições já registradas não mudam.
  // Vai anexada à função de apagar, que já chega até a busca de alimentos.
  handleDeleteCustomFood100g.update = (foodId, draft) => {
    const name = String(draft.name || '').trim();
    const kcal = Math.round(parseFloat(String(draft.kcal || '').replace(',', '.')));
    const grams = Math.round(parseFloat(String(draft.grams || '').replace(',', '.')) || 100);
    if (!name || !(kcal > 0)) {
      triggerToast('Informe o nome e as calorias por 100g');
      return false;
    }
    setState((prev) => ({
      ...prev,
      customFoods100g: (Array.isArray(prev.customFoods100g) ? prev.customFoods100g : []).map((f) =>
        f.id === foodId
          ? { ...f, name, kcalPer100g: kcal, defaultGrams: Math.max(10, Math.min(2000, grams)) }
          : f
      )
    }));
    triggerToast('Alimento atualizado');
    return true;
  };

  const handleSelectFoodFromSearch = (food) => {
    if (!food) return;
    setQuickFoodName(food.name);
    setQuickFoodMode('grams');
    setQuickFoodGramsDraft(String(food.defaultGrams || 100));
    setQuickFoodKcal100Draft(String(food.kcalPer100g || 100));
    setFoodSearchOpen(false);
    setFoodSearchQuery('');
  };

  const handleQuickFoodSubmit = () => {
    const baseName = quickFoodName.trim() || 'Alimento avulso';
    if (quickFoodMode === 'grams') {
      const gVal = Math.round(parseFloat(String(quickFoodGramsDraft ?? '').replace(',', '.')));
      const k100Val = parseFloat(String(quickFoodKcal100Draft ?? '').replace(',', '.'));
      if (!Number.isFinite(gVal) || gVal <= 0 || !Number.isFinite(k100Val) || k100Val <= 0) {
        triggerToast('Informe as gramas e kcal/100g');
        return;
      }
      const computedKcal = calcKcalFromGrams(gVal, k100Val);
      const matchedDbFood = [...(Array.isArray(state.customFoods100g) ? state.customFoods100g : []), ...COMMON_FOODS_100G].find(
        (f) => f.name.toLowerCase() === baseName.toLowerCase()
      );
      const macroProps = matchedDbFood && Number.isFinite(Number(matchedDbFood.protein100))
        ? {
            protein: Math.round(((gVal / 100) * matchedDbFood.protein100) * 10) / 10,
            carbs: Math.round(((gVal / 100) * matchedDbFood.carbs100) * 10) / 10,
            fat: Math.round(((gVal / 100) * matchedDbFood.fat100) * 10) / 10
          }
        : {};
      consumeCalories({
        name: `${baseName} (${gVal}g)`,
        kcal: computedKcal,
        ...macroProps,
        icon: 'fruit',
        color: '#22C55E'
      });
      setQuickFoodName('');
      setQuickFoodGramsDraft('');
      return;
    }

    const trimmed = String(quickFoodKcalDraft ?? '').trim();
    if (!trimmed) return;
    const parsed = Math.round(parseFloat(trimmed.replace(',', '.')));
    const cleanKcal = clampRange(parsed, MIN_MEAL_KCAL, MAX_MEAL_KCAL, 100);
    consumeCalories({
      name: baseName,
      kcal: cleanKcal,
      icon: 'fruit',
      color: '#22C55E'
    });
    setQuickFoodName('');
    setQuickFoodKcalDraft('');
  };

  const removeCalorieLog = (logId) => {
    const list = Array.isArray(state.calorieLogs) ? state.calorieLogs : [];
    const idx = list.findIndex((item) => item.id === logId);
    const removed = idx >= 0 ? list[idx] : null;
    const removedDate = state.calorieDate;
    setState((prev) => ({
      ...prev,
      calorieLogs: prev.calorieLogs.filter((item) => item.id !== logId)
    }));
    if (!removed) return;
    triggerToast(`${removed.name || 'Refeição'} removida`, {
      action: {
        label: 'Desfazer',
        onClick: () => {
          setState((prev) => {
            if (prev.calorieDate !== removedDate) return prev;
            const cur = Array.isArray(prev.calorieLogs) ? prev.calorieLogs : [];
            if (cur.some((l) => l.id === removed.id)) return prev;
            const next = [...cur];
            next.splice(Math.min(idx, next.length), 0, removed);
            return { ...prev, calorieLogs: next };
          });
        }
      }
    });
  };

  const createCustomMealPreset = (rawKcal = customMealKcalDraft) => {
    const isGrams = customMealInputMode === 'grams';
    const gParsed = Math.max(10, Math.round(parseFloat(String(customMealGramsDraft ?? '').replace(',', '.')) || 200));
    const k100Parsed = Math.max(1, parseFloat(String(customMealKcal100Draft ?? '').replace(',', '.')) || 175);
    const trimmed = String(rawKcal ?? '').trim();
    const parsed = Math.round(parseFloat(trimmed.replace(',', '.')));
    const kcal = isGrams
      ? calcKcalFromGrams(gParsed, k100Parsed)
      : clampRange(parsed, MIN_MEAL_KCAL, MAX_MEAL_KCAL, 300);

    const preset = {
      id: 'mp-' + Date.now(),
      name:
        customMealName.trim() ||
        MEAL_ICONS.find((i) => i.id === customMealIcon)?.label ||
        'Refeição',
      kcal,
      ...(isGrams ? { grams: gParsed, kcalPer100g: k100Parsed } : {}),
      icon: customMealIcon,
      color: customMealColor,
      favorite: false
    };
    setState((prev) => ({ ...prev, mealPresets: [...prev.mealPresets, preset] }));
    setCustomMealName('');
    setCustomMealGramsDraft('200');
    setCustomMealKcal100Draft('175');
    setCustomMealKcalDraft('350');
    setShowCustomMealForm(false);
    return preset;
  };

  const startEditingMealPreset = (preset) => {
    setEditingMealPresetId(preset.id);
    setEditMealName(preset.name);
    const hasGramsBase = Number(preset.grams) > 0 && Number(preset.kcalPer100g) > 0;
    setEditMealInputMode(hasGramsBase ? 'grams' : 'kcal');
    setEditMealGramsDraft(String(hasGramsBase ? preset.grams : 200));
    setEditMealKcal100Draft(String(hasGramsBase ? preset.kcalPer100g : Math.round((Number(preset.kcal) || 300) / 2)));
    setEditMealKcalDraft(String(preset.kcal));
    setEditMealIcon(preset.icon);
    setEditMealColor(preset.color);
  };

  const saveEditedMealPreset = (presetId) => {
    const currentPreset = state.mealPresets.find((p) => p.id === presetId);
    const isGrams = editMealInputMode === 'grams';
    const gParsed = Math.max(10, Math.round(parseFloat(String(editMealGramsDraft ?? '').replace(',', '.')) || 200));
    const k100Parsed = Math.max(1, parseFloat(String(editMealKcal100Draft ?? '').replace(',', '.')) || 150);
    const trimmed = String(editMealKcalDraft ?? '').trim();
    const parsed = Math.round(parseFloat(trimmed.replace(',', '.')));
    const cleanKcal = isGrams
      ? calcKcalFromGrams(gParsed, k100Parsed)
      : trimmed
        ? clampRange(parsed, MIN_MEAL_KCAL, MAX_MEAL_KCAL, MIN_MEAL_KCAL)
        : currentPreset?.kcal || 300;

    setState((prev) => ({
      ...prev,
      mealPresets: prev.mealPresets.map((p) =>
        p.id === presetId
          ? {
              ...p,
              name: editMealName.trim() || p.name,
              kcal: cleanKcal,
              grams: isGrams ? gParsed : undefined,
              kcalPer100g: isGrams ? k100Parsed : undefined,
              icon: editMealIcon,
              color: editMealColor
            }
          : p
      )
    }));
    setEditingMealPresetId(null);
  };

  const adjustMealPresetDirect = (presetId, deltaAmount) => {
    setState((prev) => ({
      ...prev,
      mealPresets: prev.mealPresets.map((p) => {
        if (p.id !== presetId) return p;
        const hasGramsBase = Number(p.grams) > 0 && Number(p.kcalPer100g) > 0;
        if (hasGramsBase) {
          const nextGrams = Math.max(10, Math.min(3000, Math.round((Number(p.grams) || 100) + deltaAmount)));
          const nextKcal = calcKcalFromGrams(nextGrams, p.kcalPer100g);
          return {
            ...p,
            grams: nextGrams,
            kcal: nextKcal
          };
        }
        return {
          ...p,
          kcal: clampRange(
            (Number(p.kcal) || 200) + deltaAmount,
            MIN_MEAL_KCAL,
            MAX_MEAL_KCAL,
            MIN_MEAL_KCAL
          )
        };
      })
    }));
  };

  const deleteMealPreset = (presetId) => {
    setState((prev) => ({
      ...prev,
      mealPresets: prev.mealPresets.filter((p) => p.id !== presetId)
    }));
    if (editingMealPresetId === presetId) setEditingMealPresetId(null);
  };

  const toggleFavoriteMealPreset = (presetId) => {
    setState((prev) => ({
      ...prev,
      mealPresets: prev.mealPresets.map((p) =>
        p.id === presetId ? { ...p, favorite: !p.favorite } : p
      )
    }));
  };

  const addCustomReminderTime = () => {
    if (!/^\d{2}:\d{2}$/.test(newReminderTime)) return;
    setState((prev) => {
      const existing = prev.hydrationReminder.customTimes || [];
      if (existing.includes(newReminderTime)) return prev;
      const updated = [...existing, newReminderTime].sort();
      return {
        ...prev,
        hydrationReminder: {
          ...prev.hydrationReminder,
          mode: 'customTimes',
          customTimes: updated
        }
      };
    });
  };

  const removeCustomReminderTime = (tStr) => {
    setState((prev) => ({
      ...prev,
      hydrationReminder: {
        ...prev.hydrationReminder,
        customTimes: (prev.hydrationReminder.customTimes || []).filter((t) => t !== tStr)
      }
    }));
  };

  return {
    nutritionSubTab,
    setNutritionSubTab,
    customDrinkMlDraft,
    setCustomDrinkMlDraft,
    editPresetMlDraft,
    setEditPresetMlDraft,
    quickFoodName,
    setQuickFoodName,
    foodSearchOpen,
    setFoodSearchOpen,
    foodSearchQuery,
    setFoodSearchQuery,
    foodCreatorOpen,
    setFoodCreatorOpen,
    newFoodName,
    setNewFoodName,
    newFoodKcal100,
    setNewFoodKcal100,
    newFoodGrams,
    setNewFoodGrams,
    quickFoodMode,
    setQuickFoodMode,
    quickFoodGramsDraft,
    setQuickFoodGramsDraft,
    quickFoodKcal100Draft,
    setQuickFoodKcal100Draft,
    quickFoodKcalDraft,
    setQuickFoodKcalDraft,
    showCustomMealForm,
    setShowCustomMealForm,
    customMealName,
    setCustomMealName,
    customMealInputMode,
    setCustomMealInputMode,
    customMealGramsDraft,
    setCustomMealGramsDraft,
    customMealKcal100Draft,
    setCustomMealKcal100Draft,
    customMealKcalDraft,
    setCustomMealKcalDraft,
    customMealIcon,
    setCustomMealIcon,
    customMealColor,
    setCustomMealColor,
    onlyFavoriteMeals,
    setOnlyFavoriteMeals,
    editingMealPresetId,
    setEditingMealPresetId,
    editMealName,
    setEditMealName,
    editMealKcalDraft,
    setEditMealKcalDraft,
    editMealIcon,
    setEditMealIcon,
    editMealColor,
    setEditMealColor,
    showFastingPanel,
    setShowFastingPanel,
    fastingCustomHoursDraft,
    setFastingCustomHoursDraft,
    fastingNowMs,
    setFastingNowMs,
    showCustomDrinkForm,
    setShowCustomDrinkForm,
    customDrinkName,
    setCustomDrinkName,
    customDrinkIcon,
    setCustomDrinkIcon,
    customDrinkColor,
    setCustomDrinkColor,
    editingPresetId,
    setEditingPresetId,
    editPresetName,
    setEditPresetName,
    editPresetIcon,
    setEditPresetIcon,
    editPresetColor,
    setEditPresetColor,
    showReminderConfig,
    setShowReminderConfig,
    newReminderTime,
    setNewReminderTime,
    onlyFavorites,
    setOnlyFavorites,
    fastingCardRef,
    consumeDrink,
    removeWaterLog,
    createCustomDrinkPreset,
    startEditingPreset,
    saveEditedPreset,
    adjustPresetAmountDirect,
    deletePreset,
    toggleFavoritePreset,
    consumeCalories,
    repeatLastDayMeals,
    saveMealPreset,
    saveLogAsMealPreset,
    handleCreateCustomFood100g,
    handleDeleteCustomFood100g,
    handleSelectFoodFromSearch,
    handleQuickFoodSubmit,
    removeCalorieLog,
    createCustomMealPreset,
    startEditingMealPreset,
    saveEditedMealPreset,
    adjustMealPresetDirect,
    deleteMealPreset,
    toggleFavoriteMealPreset,
    addCustomReminderTime,
    removeCustomReminderTime
  };
}
