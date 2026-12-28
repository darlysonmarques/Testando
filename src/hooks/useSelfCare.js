import { useState, useEffect } from 'react';
import { formatIsoGenericDateToBr, parseBrGenericDateToIso, clampRange, getTodayKey } from '../utils/dates.js';
import { LocalNotifications } from '@capacitor/local-notifications';
import { agendarNotificacoes } from '../theme/notifColor.js';
import { syncActionNotifications } from '../utils/notifActions.js';
import { SELFCARE_CATEGORIES, SELFCARE_NOTIF_BASE_ID, BIRTHDAY_NOTIF_ID, SELFCARE_GROOM_MAX_ITEMS, SELFCARE_GROOM_NOTIF_BASE_ID, SELFCARE_GROOM_NOTIF_RANGE, getSelfCareProductType } from '../data/constants.js';
import { logSoft } from '../log.js';
import { playSelfCareStepSound, playSelfCareCompleteSound, normalizeSelfCarePeriod, evaluateSelfCareItemForDate, normalizeSelfCareSteps, getSelfCareRoutineNotifIds, normalizeSelfCareGroomItem, normalizeSelfCareGroomItems, normalizeSelfCareGroomLogs, getGroomStatus, buildSelfCareGroomReminderPlan } from '../utils/selfcare.js';
import { randSuffix } from '../ids.js';

/**
 * Autocuidado: rotinas, produtos, estoque, lembretes e notificação de aniversário.
 */
export function useSelfCare({ setState, soundMuted, state, triggerToast }) {
  const [showSelfCarePanel, setShowSelfCarePanel] = useState(false);
  const [showUpcomingSelfCare, setShowUpcomingSelfCare] = useState(false);
  const [dismissedBirthdayDateKey, setDismissedBirthdayDateKey] = useState('');
  const [selfCareModuleOpen, setSelfCareModuleOpen] = useState(false);

  const [selfCareSubTab, setSelfCareSubTab] = useState('routines');
  const [selfCareConsistencyMonth, setSelfCareConsistencyMonth] = useState(() => {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() };
  });
  const [selfCareConsistencySelectedDay, setSelfCareConsistencySelectedDay] = useState(() => getTodayKey());

  const [selfCareTimeDraft, setSelfCareTimeDraft] = useState('');
  const [selfCareStepsListDraft, setSelfCareStepsListDraft] = useState([]);
  const [selfCareCustomStepDraft, setSelfCareCustomStepDraft] = useState('');
  const [selfCareMenuOpenId, setSelfCareMenuOpenId] = useState(null);
  const [, setSelfCareProductIdDraft] = useState('');
  const [, setSelfCareConsumeAmtDraft] = useState('');
  const [selfCarePausedDraft, setSelfCarePausedDraft] = useState(false);
  const [selfCareReminderDraft, setSelfCareReminderDraft] = useState(false);
  const [showSelfCareProductForm, setShowSelfCareProductForm] = useState(false);
  const [editingSelfCareProductId, setEditingSelfCareProductId] = useState(null);
  const [scProdNameDraft, setScProdNameDraft] = useState('');
  const [scProdBrandDraft, setScProdBrandDraft] = useState('');
  const [scProdCatDraft, setScProdCatDraft] = useState('skincare');
  const [scProdIconTypeDraft, setScProdIconTypeDraft] = useState('serum');
  const [scProdQtyDraft, setScProdQtyDraft] = useState('100');
  const [scProdUnitDraft, setScProdUnitDraft] = useState('ml');
  const [scProdMinQtyDraft, setScProdMinQtyDraft] = useState('20');
  const [scProdPriceDraft, setScProdPriceDraft] = useState('');
  const [scProdAddToFinanceDraft, setScProdAddToFinanceDraft] = useState(false);
  const [scProdFinanceRecurringDraft, setScProdFinanceRecurringDraft] = useState(false);
  const [scProdOpenedDraft, setScProdOpenedDraft] = useState('');
  const [scProdExpiryDraft, setScProdExpiryDraft] = useState('');
  const [scProdPaoDraft, setScProdPaoDraft] = useState('');
  const [scProdNoteDraft, setScProdNoteDraft] = useState('');
  const [selfCareNoteFilter, setSelfCareNoteFilter] = useState('');
  const [showSelfCareManager, setShowSelfCareManager] = useState(false);
  const [selfCareCategoryFilter, setSelfCareCategoryFilter] = useState('all');
  const [editingSelfCareId, setEditingSelfCareId] = useState(null);
  const [selfCareTitleDraft, setSelfCareTitleDraft] = useState('');
  const [selfCareTriggerDraft, setSelfCareTriggerDraft] = useState('');
  const [selfCareCategoryDraft, setSelfCareCategoryDraft] = useState('skincare');
  const [selfCarePeriodDraft, setSelfCarePeriodDraft] = useState('morning');
  const [selfCareNoteDraft, setSelfCareNoteDraft] = useState('');
  const [selfCareFreqTypeDraft, setSelfCareFreqTypeDraft] = useState('daily');
  const [selfCareWeekDaysDraft, setSelfCareWeekDaysDraft] = useState([1, 3, 5]);
  const [selfCareCycleOnDraft, setSelfCareCycleOnDraft] = useState('1');
  const [selfCareCycleOffDraft, setSelfCareCycleOffDraft] = useState('2');
  const [selfCareCycleStartDraft, setSelfCareCycleStartDraft] = useState(() => getTodayKey());

  useEffect(() => {
    const syncBirthdayNotification = async () => {
      try {
        await LocalNotifications.cancel({ notifications: [{ id: BIRTHDAY_NOTIF_ID }] });
      } catch (e) { logSoft('birthday-cancel', e); }
      if (!state.profile?.birthDateUserSet) return;
      const bMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(
        String(state.profile?.birthDate || '').trim()
      );
      if (!bMatch) return;
      const bYear = Number(bMatch[1]);
      const bMonth = Number(bMatch[2]);
      const bDay = Number(bMatch[3]);

      const now = new Date();
      let target = new Date(now.getFullYear(), bMonth - 1, bDay, 11, 0, 0, 0);
      if (target.getTime() <= now.getTime()) {
        target = new Date(now.getFullYear() + 1, bMonth - 1, bDay, 11, 0, 0, 0);
      }
      const turningAge = bYear >= 1900 && target.getFullYear() >= bYear
        ? target.getFullYear() - bYear
        : null;
      const bodyText =
        turningAge !== null && turningAge > 0
          ? `Feliz aniversário! Hoje você completa ${turningAge} anos.`
          : 'Feliz aniversário! Aproveite o seu dia.';

      try {
        const perm = await LocalNotifications.checkPermissions();
        if (perm?.display !== 'granted') return;
        await agendarNotificacoes({
          notifications: [
            {
              id: BIRTHDAY_NOTIF_ID,
              title: 'Feliz aniversário!',
              body: bodyText,
              schedule: { at: target },
              extra: { type: 'birthday_reminder' }
            }
          ]
        });
      } catch (e) { logSoft('birthday-schedule', e); }
    };
    syncBirthdayNotification();
  }, [state.profile?.birthDate, state.profile?.birthDateUserSet, state.profile?.name]);

  useEffect(() => {
    const syncSelfCareReminders = async () => {
      const items = Array.isArray(state.selfCareItems) ? state.selfCareItems : [];
      const products = Array.isArray(state.selfCareProducts) ? state.selfCareProducts : [];
      const logsMap =
        state.selfCareLogs && typeof state.selfCareLogs === 'object' ? state.selfCareLogs : {};

      // Cancel previously scheduled self-care notifications cleanly
      try {
        const pending = await LocalNotifications.getPending();
        const toCancel = (Array.isArray(pending?.notifications) ? pending.notifications : [])
          .filter(
            (n) =>
              n?.extra?.type === 'selfcare_reminder' ||
              (Number(n?.id) >= SELFCARE_NOTIF_BASE_ID &&
                Number(n?.id) < SELFCARE_NOTIF_BASE_ID + 10000)
          )
          .map((n) => ({ id: n.id }));
        if (toCancel.length > 0) {
          await LocalNotifications.cancel({ notifications: toCancel });
        }
      } catch (e) { logSoft('selfcare-notif-cancel', e); }

      const activeWithReminder = items.filter(
        (it) =>
          it &&
          it.active !== false &&
          it.reminderEnabled &&
          /^([01]\d|2[0-3]):[0-5]\d$/.test(String(it.time || '').trim())
      );
      if (activeWithReminder.length === 0) {
        await syncActionNotifications('selfcare', []);
        return;
      }

      try {
        const perm = await LocalNotifications.checkPermissions();
        if (perm?.display !== 'granted') return;

        const now = new Date();
        const notificationsToSchedule = [];

        activeWithReminder.forEach((it) => {
          const [hh, mm] = String(it.time).split(':').map(Number);
          const notifIds = getSelfCareRoutineNotifIds(it.id);
          const steps = normalizeSelfCareSteps(it, products);
          const bodyText =
            steps.length > 0
              ? steps.map((s) => s.label).join(' • ')
              : it.note
              ? String(it.note)
              : 'Hora da sua rotina de autocuidado';

          // Schedule up to the next 7 days on active cycle/weekly/daily days
          for (let offset = 0; offset < 7; offset++) {
            const targetDt = new Date(
              now.getFullYear(),
              now.getMonth(),
              now.getDate() + offset,
              hh,
              mm,
              0,
              0
            );
            if (targetDt.getTime() <= now.getTime() + 5000) continue;
            const dk = getTodayKey(targetDt);
            const dayDone = Array.isArray(logsMap[dk]) ? logsMap[dk] : [];
            if (dayDone.includes(it.id)) continue;
            const schedInfo = evaluateSelfCareItemForDate(it, dk);
            if (!schedInfo.isScheduled) continue;
            const cue = it.trigger ? `Depois de ${it.trigger}: ` : '';

            notificationsToSchedule.push({
              id: notifIds[offset],
              title: it.title || 'Autocuidado',
              body: (cue + bodyText).slice(0, 120),
              schedule: { at: targetDt },
              extra: { type: 'selfcare_reminder', routineId: it.id }
            });
          }
        });

        await syncActionNotifications('selfcare', notificationsToSchedule.slice(0, 48));
      } catch (e) { logSoft('selfcare-notif-schedule', e); }
    };
    syncSelfCareReminders();
  }, [state.selfCareItems, state.selfCareProducts, state.selfCareLogs]);

  // Lembretes dos cuidados pessoais (cabelo, barba, sobrancelha...): recalcula a cada mudança de itens/marcações.
  useEffect(() => {
    let cancelled = false;
    const syncGroomReminders = async () => {
      try {
        const pending = await LocalNotifications.getPending();
        const toCancel = (Array.isArray(pending?.notifications) ? pending.notifications : [])
          .filter(
            (n) =>
              n?.extra?.type === 'selfcare_groom_reminder' ||
              (Number(n?.id) >= SELFCARE_GROOM_NOTIF_BASE_ID &&
                Number(n?.id) < SELFCARE_GROOM_NOTIF_BASE_ID + SELFCARE_GROOM_NOTIF_RANGE)
          )
          .map((n) => ({ id: n.id }));
        if (toCancel.length > 0) {
          await LocalNotifications.cancel({ notifications: toCancel });
        }
      } catch (e) { logSoft('selfcare-groom-cancel', e); }
      if (cancelled) return;

      const items = normalizeSelfCareGroomItems(state.selfCareGroomItems);
      const logs = normalizeSelfCareGroomLogs(state.selfCareGroomLogs);
      const plan = buildSelfCareGroomReminderPlan(items, logs, new Date());
      if (plan.length === 0) return;
      try {
        const perm = await LocalNotifications.checkPermissions();
        if (perm?.display !== 'granted' || cancelled) return;
        await agendarNotificacoes({ notifications: plan });
      } catch (e) { logSoft('selfcare-groom-schedule', e); }
    };
    syncGroomReminders();
    return () => {
      cancelled = true;
    };
  }, [state.selfCareGroomItems, state.selfCareGroomLogs]);

  const resetSelfCareDraftForm = () => {
    setEditingSelfCareId(null);
    setSelfCareTitleDraft('');
    setSelfCareTriggerDraft('');
    setSelfCareCategoryDraft('skincare');
    setSelfCarePeriodDraft('morning');
    setSelfCareNoteDraft('');
    setSelfCareFreqTypeDraft('daily');
    setSelfCareWeekDaysDraft([1, 3, 5]);
    setSelfCareCycleOnDraft('1');
    setSelfCareCycleOffDraft('2');
    setSelfCareCycleStartDraft(getTodayKey());
    setSelfCareTimeDraft('');
    setSelfCareStepsListDraft([]);
    setSelfCareCustomStepDraft('');
    setSelfCareProductIdDraft('');
    setSelfCareConsumeAmtDraft('');
    setSelfCarePausedDraft(false);
    setSelfCareReminderDraft(false);
  };

  const resetSelfCareProductForm = () => {
    setEditingSelfCareProductId(null);
    setScProdNameDraft('');
    setScProdBrandDraft('');
    setScProdCatDraft('skincare');
    setScProdIconTypeDraft('serum');
    setScProdQtyDraft('100');
    setScProdUnitDraft('ml');
    setScProdMinQtyDraft('20');
    setScProdPriceDraft('');
    setScProdAddToFinanceDraft(false);
    setScProdFinanceRecurringDraft(false);
    setScProdOpenedDraft('');
    setScProdExpiryDraft('');
    setScProdPaoDraft('');
    setScProdNoteDraft('');
  };

  const handleSaveSelfCareItem = (e) => {
    if (e && e.preventDefault) e.preventDefault();
    const cleanPeriod = normalizeSelfCarePeriod(selfCarePeriodDraft);
    const defaultTitle = cleanPeriod === 'night' ? 'Rotina Noturna' : 'Rotina Diurna';
    const cleanTitle = String(selfCareTitleDraft || '').trim().slice(0, 48) || defaultTitle;
    const cleanCat = SELFCARE_CATEGORIES.some((c) => c.id === selfCareCategoryDraft)
      ? selfCareCategoryDraft
      : 'skincare';
    const cleanNote = String(selfCareNoteDraft || '').trim().slice(0, 80);
    const cleanFreq = ['daily', 'weekly', 'cycle'].includes(selfCareFreqTypeDraft)
      ? selfCareFreqTypeDraft
      : 'daily';
    const cleanWeekDays =
      Array.isArray(selfCareWeekDaysDraft) && selfCareWeekDaysDraft.length > 0
        ? [...new Set(selfCareWeekDaysDraft)].sort((a, b) => a - b)
        : [1, 3, 5];
    const cleanCycleOn = clampRange(parseInt(String(selfCareCycleOnDraft || '1'), 10), 1, 30, 1);
    const cleanCycleOff = clampRange(parseInt(String(selfCareCycleOffDraft || '2'), 10), 1, 30, 2);
    const cleanCycleStart = /^\d{4}-\d{2}-\d{2}$/.test(String(selfCareCycleStartDraft || '').trim())
      ? String(selfCareCycleStartDraft).trim()
      : getTodayKey();
    const isActiveRoutine = !selfCarePausedDraft;
    const cleanTrigger = String(selfCareTriggerDraft || '').trim().slice(0, 48);
    const rawTime = String(selfCareTimeDraft || '').trim();
    const cleanTime = /^([01]\d|2[0-3]):[0-5]\d$/.test(rawTime) ? rawTime : '';

    const cleanSteps = (Array.isArray(selfCareStepsListDraft) ? selfCareStepsListDraft : [])
      .map((st, idx) => {
        const lbl = String(st?.label || '').trim().slice(0, 48);
        if (!lbl) return null;
        const parsedAmt = parseFloat(String(st?.consumeAmount ?? '').replace(',', '.'));
        const amt = Number.isFinite(parsedAmt) && parsedAmt > 0 ? Math.min(parsedAmt, 5000) : 0;
        return {
          id: st.id || `st_${Date.now()}_${idx}`,
          label: lbl,
          productId: String(st.productId || '').trim(),
          consumeAmount: amt
        };
      })
      .filter(Boolean)
      .slice(0, 12);

    const pendingFreeStep = String(selfCareCustomStepDraft || '').trim().slice(0, 48);
    if (pendingFreeStep && cleanSteps.length < 12) {
      cleanSteps.push({
        id: `st_${Date.now()}_free`,
        label: pendingFreeStep,
        productId: '',
        consumeAmount: 0
      });
    }

    const firstLinkedStep = cleanSteps.find((s) => s.productId);
    const cleanProductId = firstLinkedStep ? firstLinkedStep.productId : '';
    const cleanConsumeAmt = firstLinkedStep ? firstLinkedStep.consumeAmount : 0;

    if (editingSelfCareId) {
      setState((prev) => ({
        ...prev,
        selfCareItems: (Array.isArray(prev.selfCareItems) ? prev.selfCareItems : []).map((it) =>
          it.id === editingSelfCareId
            ? {
                ...it,
                title: cleanTitle,
                trigger: cleanTrigger,
                category: cleanCat,
                period: cleanPeriod,
                time: cleanTime,
                steps: cleanSteps,
                note: cleanNote,
                freqType: cleanFreq,
                weekDays: cleanWeekDays,
                cycleOnDays: cleanCycleOn,
                cycleOffDays: cleanCycleOff,
                cycleStartDate: cleanCycleStart,
                productId: cleanProductId,
                consumeAmount: cleanConsumeAmt,
                reminderEnabled: Boolean(cleanTime && selfCareReminderDraft),
                active: isActiveRoutine
              }
            : it
        )
      }));
      triggerToast('Rotina atualizada');
    } else {
      const newItem = {
        id: 'sc_' + Date.now() + '_' + randSuffix(6),
        title: cleanTitle,
        trigger: cleanTrigger,
        category: cleanCat,
        period: cleanPeriod,
        time: cleanTime,
        steps: cleanSteps,
        createdDate: getTodayKey(),
        note: cleanNote,
        freqType: cleanFreq,
        weekDays: cleanWeekDays,
        cycleOnDays: cleanCycleOn,
        cycleOffDays: cleanCycleOff,
        cycleStartDate: cleanCycleStart,
        productId: cleanProductId,
        consumeAmount: cleanConsumeAmt,
        reminderEnabled: Boolean(cleanTime && selfCareReminderDraft),
        active: isActiveRoutine
      };
      setState((prev) => ({
        ...prev,
        selfCareItems: [newItem, ...(Array.isArray(prev.selfCareItems) ? prev.selfCareItems : [])]
      }));
      triggerToast('Rotina adicionada');
    }
    resetSelfCareDraftForm();
    setShowSelfCareManager(false);
  };

  const handleEditSelfCareItem = (item) => {
    if (!item) return;
    const allProds = Array.isArray(state.selfCareProducts) ? state.selfCareProducts : [];
    const normPeriod = normalizeSelfCarePeriod(item.period);
    const normSteps = normalizeSelfCareSteps(item, allProds);
    const fallbackSteps =
      normSteps.length === 0 && item.productId
        ? (() => {
            const p = allProds.find((x) => x.id === item.productId);
            return p
              ? [
                  {
                    id: 'st_leg_' + p.id,
                    label: p.name,
                    productId: p.id,
                    consumeAmount: Number(item.consumeAmount) || 0
                  }
                ]
              : [];
          })()
        : normSteps;

    setEditingSelfCareId(item.id);
    setSelfCareTriggerDraft(item.trigger || '');
    setSelfCareTitleDraft(
      item.title === 'Rotina Diurna' || item.title === 'Rotina Noturna' ? '' : item.title || ''
    );
    setSelfCareCategoryDraft(item.category || 'skincare');
    setSelfCarePeriodDraft(normPeriod);
    setSelfCareTimeDraft(item.time || '');
    setSelfCareStepsListDraft(
      fallbackSteps.map((s) => ({
        ...s,
        consumeAmount: s.consumeAmount ? String(s.consumeAmount) : ''
      }))
    );
    setSelfCareCustomStepDraft('');
    setSelfCareNoteDraft(item.note || '');
    setSelfCareFreqTypeDraft(item.freqType || 'daily');
    setSelfCareWeekDaysDraft(
      Array.isArray(item.weekDays) && item.weekDays.length > 0 ? item.weekDays : [1, 3, 5]
    );
    setSelfCareCycleOnDraft(String(item.cycleOnDays ?? 1));
    setSelfCareCycleOffDraft(String(item.cycleOffDays ?? 2));
    setSelfCareCycleStartDraft(item.cycleStartDate || getTodayKey());
    setSelfCareProductIdDraft(item.productId || '');
    setSelfCareConsumeAmtDraft(item.consumeAmount ? String(item.consumeAmount) : '');
    setSelfCarePausedDraft(item.active === false);
    setSelfCareReminderDraft(Boolean(item.time && item.reminderEnabled));
    setSelfCareMenuOpenId(null);
    setShowSelfCareManager(true);
  };

  // Abre o Autocuidado direto no formulário de uma nova rotina do período informado (ex.: atalho do Sono).
  const handleOpenNewSelfCareRoutine = (period = 'morning') => {
    resetSelfCareDraftForm();
    setSelfCarePeriodDraft(normalizeSelfCarePeriod(period));
    setSelfCareSubTab('routines');
    setShowSelfCareManager(true);
    setSelfCareModuleOpen(true);
  };

  const handleSaveSelfCareProduct = (e) => {
    if (e && e.preventDefault) e.preventDefault();
    const cleanName = String(scProdNameDraft || '').trim().slice(0, 50);
    if (!cleanName) {
      triggerToast('Digite o nome do produto');
      return;
    }
    const cleanBrand = String(scProdBrandDraft || '').trim().slice(0, 36);
    const cleanCat = SELFCARE_CATEGORIES.some((c) => c.id === scProdCatDraft)
      ? scProdCatDraft
      : 'skincare';
    const parsedQty = parseFloat(String(scProdQtyDraft || '').replace(',', '.'));
    const cleanQty = Number.isFinite(parsedQty) && parsedQty >= 0 ? Math.min(parsedQty, 99999) : 0;
    const cleanUnit = String(scProdUnitDraft || 'ml').trim().slice(0, 12) || 'ml';
    const parsedMin = parseFloat(String(scProdMinQtyDraft || '').replace(',', '.'));
    const cleanMinQty =
      Number.isFinite(parsedMin) && parsedMin >= 0 ? Math.min(parsedMin, 99999) : 0;
    const parsedPrice = parseFloat(String(scProdPriceDraft || '').replace(',', '.'));
    const cleanPrice =
      Number.isFinite(parsedPrice) && parsedPrice >= 0 ? Math.min(parsedPrice, 999999) : 0;
    const rawOpened = String(scProdOpenedDraft || '').trim();
    const cleanOpened = /^\d{4}-\d{2}-\d{2}$/.test(rawOpened)
      ? rawOpened
      : parseBrGenericDateToIso(rawOpened);
    const rawExpiry = String(scProdExpiryDraft || '').trim();
    const cleanExpiry = /^\d{4}-\d{2}-\d{2}$/.test(rawExpiry)
      ? rawExpiry
      : parseBrGenericDateToIso(rawExpiry);
    const cleanPao = clampRange(parseInt(String(scProdPaoDraft || '0'), 10) || 0, 0, 60, 0);
    const cleanNote = String(scProdNoteDraft || '').trim().slice(0, 90);

    if (editingSelfCareProductId) {
      setState((prev) => ({
        ...prev,
        selfCareProducts: (Array.isArray(prev.selfCareProducts) ? prev.selfCareProducts : []).map(
          (p) =>
            p.id === editingSelfCareProductId
              ? {
                  ...p,
                  name: cleanName,
                  brand: cleanBrand,
                  category: cleanCat,
                  iconType: getSelfCareProductType(scProdIconTypeDraft || 'serum').id,
                  quantity: cleanQty,
                  initialQuantity: Math.max(Number(p.initialQuantity) || 0, cleanQty),
                  unit: cleanUnit,
                  lowStockThreshold: cleanMinQty,
                  price: cleanPrice,
                  openedDate: cleanOpened,
                  expiryDate: cleanExpiry,
                  paoMonths: cleanPao,
                  note: cleanNote
                }
              : p
        )
      }));
      if (scProdAddToFinanceDraft && cleanPrice > 0) {
        const nowFin = new Date();
        const todayFin = getTodayKey(nowFin);
        const hhmmFin = String(nowFin.getHours()).padStart(2, '0') + ':' + String(nowFin.getMinutes()).padStart(2, '0');
        const finAmount = Number(cleanPrice.toFixed(2));
        const scFinEntry = {
          id: 'fin_sc_' + Date.now() + '_' + randSuffix(6),
          kind: 'expense',
          amount: finAmount,
          title: cleanName.slice(0, 40),
          expenseType: 'saude',
          priority: 'medium',
          recurring: Boolean(scProdFinanceRecurringDraft),
          dueDate: '',
          alarmEnabled: false,
          alarmTime: '09:00',
          alarmAdvance: 'same_day',
          alarmLastFiredKey: '',
          paid: true,
          date: todayFin,
          time: hhmmFin,
          createdAt: Date.now(),
          monthKey: todayFin.slice(0, 7)
        };
        setState((prev) => {
          const curFin = prev.finances || { totalBalance: 0, entries: [], customCategories: [] };
          const nextTotal = Number(((Number(curFin.totalBalance) || 0) - finAmount).toFixed(2));
          return {
            ...prev,
            finances: {
              ...curFin,
              totalBalance: nextTotal,
              entries: [scFinEntry, ...(Array.isArray(curFin.entries) ? curFin.entries : [])]
            }
          };
        });
        triggerToast('Produto atualizado e gasto lançado em Finanças');
      } else {
        triggerToast('Produto atualizado');
      }
    } else {
      const newProd = {
        id: 'scp_' + Date.now() + '_' + randSuffix(6),
        name: cleanName,
        brand: cleanBrand,
        category: cleanCat,
        iconType: getSelfCareProductType(scProdIconTypeDraft || 'serum').id,
        quantity: cleanQty,
        initialQuantity: cleanQty,
        unit: cleanUnit,
        lowStockThreshold: cleanMinQty,
        price: cleanPrice,
        openedDate: cleanOpened,
        expiryDate: cleanExpiry,
        paoMonths: cleanPao,
        note: cleanNote
      };
      const shouldAddFin = Boolean(scProdAddToFinanceDraft && cleanPrice > 0);
      setState((prev) => {
        const nextProducts = [
          newProd,
          ...(Array.isArray(prev.selfCareProducts) ? prev.selfCareProducts : [])
        ];
        if (!shouldAddFin) {
          return { ...prev, selfCareProducts: nextProducts };
        }
        const nowFin = new Date();
        const todayFin = getTodayKey(nowFin);
        const hhmmFin = String(nowFin.getHours()).padStart(2, '0') + ':' + String(nowFin.getMinutes()).padStart(2, '0');
        const finAmount = Number(cleanPrice.toFixed(2));
        const scFinEntry = {
          id: 'fin_sc_' + Date.now() + '_' + randSuffix(6),
          kind: 'expense',
          amount: finAmount,
          title: cleanName.slice(0, 40),
          expenseType: 'saude',
          priority: 'medium',
          recurring: Boolean(scProdFinanceRecurringDraft),
          dueDate: '',
          alarmEnabled: false,
          alarmTime: '09:00',
          alarmAdvance: 'same_day',
          alarmLastFiredKey: '',
          paid: true,
          date: todayFin,
          time: hhmmFin,
          createdAt: Date.now(),
          monthKey: todayFin.slice(0, 7)
        };
        const curFin = prev.finances || { totalBalance: 0, entries: [], customCategories: [] };
        const nextTotal = Number(((Number(curFin.totalBalance) || 0) - finAmount).toFixed(2));
        return {
          ...prev,
          selfCareProducts: nextProducts,
          finances: {
            ...curFin,
            totalBalance: nextTotal,
            entries: [scFinEntry, ...(Array.isArray(curFin.entries) ? curFin.entries : [])]
          }
        };
      });
      triggerToast(shouldAddFin ? 'Produto salvo e gasto lançado em Finanças' : 'Produto adicionado ao inventário');
    }
    resetSelfCareProductForm();
    setShowSelfCareProductForm(false);
  };

  const handleEditSelfCareProduct = (prod) => {
    if (!prod) return;
    setEditingSelfCareProductId(prod.id);
    setScProdNameDraft(prod.name || '');
    setScProdBrandDraft(prod.brand || '');
    setScProdCatDraft(prod.category || 'skincare');
    setScProdIconTypeDraft(prod.iconType || 'serum');
    setScProdQtyDraft(String(prod.quantity ?? 0));
    setScProdUnitDraft(prod.unit || 'ml');
    setScProdMinQtyDraft(String(prod.lowStockThreshold ?? 0));
    setScProdPriceDraft(prod.price ? String(prod.price) : '');
    setScProdOpenedDraft(prod.openedDate ? formatIsoGenericDateToBr(prod.openedDate) : '');
    setScProdExpiryDraft(prod.expiryDate ? formatIsoGenericDateToBr(prod.expiryDate) : '');
    setScProdPaoDraft(prod.paoMonths ? String(prod.paoMonths) : '');
    setScProdNoteDraft(prod.note || '');
    setShowSelfCareProductForm(true);
  };

  const handleDeleteSelfCareProduct = (prodId) => {
    setState((prev) => ({
      ...prev,
      selfCareProducts: (Array.isArray(prev.selfCareProducts) ? prev.selfCareProducts : []).filter(
        (p) => p.id !== prodId
      ),
      selfCareItems: (Array.isArray(prev.selfCareItems) ? prev.selfCareItems : []).map((it) => {
        const nextSteps = Array.isArray(it.steps)
          ? it.steps.map((st) =>
              st && typeof st === 'object' && st.productId === prodId
                ? { ...st, productId: '', consumeAmount: 0 }
                : st
            )
          : it.steps;
        return {
          ...it,
          steps: nextSteps,
          productId: it.productId === prodId ? '' : it.productId,
          consumeAmount: it.productId === prodId ? 0 : it.consumeAmount
        };
      })
    }));
    if (editingSelfCareProductId === prodId) {
      resetSelfCareProductForm();
      setShowSelfCareProductForm(false);
    }
    triggerToast('Produto removido');
  };

  const handleDeleteSelfCareItem = (itemId) => {
    setState((prev) => ({
      ...prev,
      selfCareItems: (Array.isArray(prev.selfCareItems) ? prev.selfCareItems : []).filter(
        (x) => x.id !== itemId
      )
    }));
    if (editingSelfCareId === itemId) {
      resetSelfCareDraftForm();
    }
    triggerToast('Item removido');
  };

  // ---- Cuidados pessoais recorrentes (cabelo, barba, sobrancelha...) ----
  // payload: { title, icon, intervalDays, lastDoneDate, reminderEnabled, time, remindDayBefore, active }
  // Devolve true se salvou.
  const handleSaveSelfCareGroomItem = (payload, editingId = null) => {
    const currentCount = Array.isArray(state.selfCareGroomItems) ? state.selfCareGroomItems.length : 0;
    if (!editingId && currentCount >= SELFCARE_GROOM_MAX_ITEMS) {
      triggerToast('Limite de cuidados atingido');
      return false;
    }
    const todayKey = getTodayKey();
    const draft = normalizeSelfCareGroomItem({
      ...payload,
      id: editingId || 'groom_' + Date.now().toString(36) + randSuffix(4),
      createdDate: todayKey
    });
    if (!draft) {
      triggerToast('Informe um nome para o cuidado');
      return false;
    }
    // Não aceita "última vez" no futuro.
    if (draft.lastDoneDate && draft.lastDoneDate > todayKey) draft.lastDoneDate = todayKey;

    setState((prev) => {
      const list = normalizeSelfCareGroomItems(prev.selfCareGroomItems);
      if (editingId) {
        const exists = list.some((it) => it.id === editingId);
        if (!exists) return prev;
        return {
          ...prev,
          selfCareGroomItems: list.map((it) =>
            it.id === editingId ? { ...draft, createdDate: it.createdDate || draft.createdDate } : it
          )
        };
      }
      return { ...prev, selfCareGroomItems: [...list, draft] };
    });
    triggerToast(editingId ? 'Cuidado atualizado' : 'Cuidado adicionado');
    return true;
  };

  const handleDeleteSelfCareGroomItem = (itemId) => {
    setState((prev) => {
      const logs = normalizeSelfCareGroomLogs(prev.selfCareGroomLogs);
      delete logs[itemId];
      return {
        ...prev,
        selfCareGroomItems: normalizeSelfCareGroomItems(prev.selfCareGroomItems).filter(
          (it) => it.id !== itemId
        ),
        selfCareGroomLogs: logs
      };
    });
    triggerToast('Cuidado removido');
  };

  // Checkbox: marca "feito hoje" (reinicia a contagem) ou desfaz a marcação de hoje.
  const handleToggleSelfCareGroomDoneToday = (itemId) => {
    const todayKey = getTodayKey();
    const items = normalizeSelfCareGroomItems(state.selfCareGroomItems);
    const item = items.find((it) => it.id === itemId);
    if (!item) return;
    const logsNow = normalizeSelfCareGroomLogs(state.selfCareGroomLogs);
    const wasDone = Array.isArray(logsNow[itemId]) && logsNow[itemId].includes(todayKey);
    if (wasDone) {
      triggerToast('Marcação desfeita');
    } else {
      playSelfCareCompleteSound(soundMuted);
      const nextLogs = { ...logsNow, [itemId]: [...(logsNow[itemId] || []), todayKey] };
      const next = getGroomStatus(item, nextLogs, todayKey);
      triggerToast(`${item.title}: feito! Próximo em ${next ? next.interval : item.intervalDays} dias`);
    }
    setState((prev) => {
      const logs = normalizeSelfCareGroomLogs(prev.selfCareGroomLogs);
      const dates = Array.isArray(logs[itemId]) ? logs[itemId] : [];
      const nextDates = dates.includes(todayKey)
        ? dates.filter((d) => d !== todayKey)
        : [...dates, todayKey].sort();
      const merged = { ...logs };
      if (nextDates.length > 0) merged[itemId] = nextDates.slice(-120);
      else delete merged[itemId];
      return { ...prev, selfCareGroomLogs: merged };
    });
  };

  // Encadeamento: ao concluir uma rotina, lembra a que vem "depois de" ela.
  const announceNextRoutine = (doneId, todayKey) => {
    const items = Array.isArray(state.selfCareItems) ? state.selfCareItems : [];
    const done = items.find((it) => it.id === doneId);
    if (!done) return;
    const key = String(done.title || '').trim().toLowerCase();
    const doneIds = Array.isArray(state.selfCareLogs?.[todayKey]) ? state.selfCareLogs[todayKey] : [];
    const next = items.find(
      (it) =>
        it.id !== doneId &&
        !doneIds.includes(it.id) &&
        String(it.trigger || '').trim().toLowerCase() === key &&
        evaluateSelfCareItemForDate(it, todayKey).isScheduled
    );
    if (next) triggerToast(`Agora: ${next.title}`);
  };

  // `dateKey` só muda quando o toque veio de uma notificação de outro dia.
  const handleToggleSelfCareDoneToday = (itemId, dateKey) => {
    const todayKey = typeof dateKey === 'string' ? dateKey : getTodayKey();
    const curDoneList = Array.isArray(state.selfCareLogs?.[todayKey])
      ? state.selfCareLogs[todayKey]
      : [];
    if (!curDoneList.includes(itemId)) {
      playSelfCareCompleteSound(soundMuted);
      announceNextRoutine(itemId, todayKey);
    }
    setState((prev) => {
      const logs = prev.selfCareLogs && typeof prev.selfCareLogs === 'object' ? prev.selfCareLogs : {};
      const dayDoneList = Array.isArray(logs[todayKey]) ? logs[todayKey] : [];
      const alreadyDone = dayDoneList.includes(itemId);
      const nextDayList = alreadyDone
        ? dayDoneList.filter((id) => id !== itemId)
        : [...dayDoneList, itemId];

      const stepLogs =
        prev.selfCareStepLogs && typeof prev.selfCareStepLogs === 'object'
          ? prev.selfCareStepLogs
          : {};
      const dayStepMap =
        stepLogs[todayKey] && typeof stepLogs[todayKey] === 'object' ? stepLogs[todayKey] : {};
      const prevCheckedSteps = Array.isArray(dayStepMap[itemId]) ? dayStepMap[itemId] : [];

      const allProds = Array.isArray(prev.selfCareProducts) ? prev.selfCareProducts : [];
      const routineObj = (Array.isArray(prev.selfCareItems) ? prev.selfCareItems : []).find(
        (it) => it.id === itemId
      );
      const normSteps = normalizeSelfCareSteps(routineObj, allProds);

      const deltas = {};
      if (normSteps.length > 0) {
        normSteps.forEach((st, idx) => {
          if (!st.productId || !(Number(st.consumeAmount) > 0)) return;
          const wasChecked = alreadyDone || prevCheckedSteps.includes(idx);
          if (!alreadyDone && !wasChecked) {
            deltas[st.productId] = (deltas[st.productId] || 0) - Number(st.consumeAmount);
          } else if (alreadyDone && wasChecked) {
            deltas[st.productId] = (deltas[st.productId] || 0) + Number(st.consumeAmount);
          }
        });
      } else if (routineObj?.productId && Number(routineObj?.consumeAmount) > 0) {
        deltas[routineObj.productId] = alreadyDone
          ? Number(routineObj.consumeAmount)
          : -Number(routineObj.consumeAmount);
      }

      const nextProducts = allProds.map((p) => {
        const d = deltas[p.id];
        if (!d) return p;
        const curQty = Number(p.quantity) || 0;
        const updatedQty = Math.min(99999, Math.max(0, Number((curQty + d).toFixed(2))));
        return { ...p, quantity: updatedQty };
      });

      const nextDayStepMap = {
        ...dayStepMap,
        [itemId]: alreadyDone ? [] : normSteps.map((_, idx) => idx)
      };

      return {
        ...prev,
        selfCareProducts: nextProducts,
        selfCareLogs: {
          ...logs,
          [todayKey]: nextDayList
        },
        selfCareStepLogs: {
          ...stepLogs,
          [todayKey]: nextDayStepMap
        }
      };
    });
  };

  const handleToggleSelfCareStepToday = (item, stepIdx) => {
    if (!item) return;
    const todayKey = getTodayKey();
    const allProdsNow = Array.isArray(state.selfCareProducts) ? state.selfCareProducts : [];
    const normStepsNow = normalizeSelfCareSteps(item, allProdsNow);
    const wasDoneNow = Array.isArray(state.selfCareLogs?.[todayKey]) && state.selfCareLogs[todayKey].includes(item.id);
    const curStepsNow = wasDoneNow
      ? normStepsNow.map((_, idx) => idx)
      : Array.isArray(state.selfCareStepLogs?.[todayKey]?.[item.id])
      ? state.selfCareStepLogs[todayKey][item.id]
      : [];
    if (!curStepsNow.includes(stepIdx)) {
      const willCompleteAll = normStepsNow.length > 0 && curStepsNow.length + 1 >= normStepsNow.length;
      if (willCompleteAll) {
        playSelfCareCompleteSound(soundMuted);
        announceNextRoutine(item.id, todayKey);
      } else {
        playSelfCareStepSound(soundMuted);
      }
    }
    setState((prev) => {
      const allProds = Array.isArray(prev.selfCareProducts) ? prev.selfCareProducts : [];
      const normSteps = normalizeSelfCareSteps(item, allProds);
      const stepObj = normSteps[stepIdx];

      const stepLogs =
        prev.selfCareStepLogs && typeof prev.selfCareStepLogs === 'object'
          ? prev.selfCareStepLogs
          : {};
      const dayStepMap =
        stepLogs[todayKey] && typeof stepLogs[todayKey] === 'object' ? stepLogs[todayKey] : {};

      const logs = prev.selfCareLogs && typeof prev.selfCareLogs === 'object' ? prev.selfCareLogs : {};
      const dayDoneList = Array.isArray(logs[todayKey]) ? logs[todayKey] : [];
      const wasDone = dayDoneList.includes(item.id);

      const curSteps = wasDone
        ? normSteps.map((_, idx) => idx)
        : Array.isArray(dayStepMap[item.id])
        ? dayStepMap[item.id]
        : [];
      const hasStep = curSteps.includes(stepIdx);
      const nextSteps = hasStep
        ? curSteps.filter((i) => i !== stepIdx)
        : [...curSteps, stepIdx].sort((a, b) => a - b);

      const allStepsDone = normSteps.length > 0 && nextSteps.length >= normSteps.length;
      const nextDayList = allStepsDone
        ? wasDone
          ? dayDoneList
          : [...dayDoneList, item.id]
        : dayDoneList.filter((id) => id !== item.id);

      let nextProducts = allProds;
      if (stepObj?.productId && Number(stepObj.consumeAmount) > 0) {
        const delta = hasStep ? Number(stepObj.consumeAmount) : -Number(stepObj.consumeAmount);
        nextProducts = allProds.map((p) => {
          if (p.id !== stepObj.productId) return p;
          const curQty = Number(p.quantity) || 0;
          return {
            ...p,
            quantity: Math.min(99999, Math.max(0, Number((curQty + delta).toFixed(2))))
          };
        });
      }

      return {
        ...prev,
        selfCareProducts: nextProducts,
        selfCareLogs: {
          ...logs,
          [todayKey]: nextDayList
        },
        selfCareStepLogs: {
          ...stepLogs,
          [todayKey]: {
            ...dayStepMap,
            [item.id]: nextSteps
          }
        }
      };
    });
  };

  return {
    showSelfCarePanel,
    setShowSelfCarePanel,
    showUpcomingSelfCare,
    setShowUpcomingSelfCare,
    dismissedBirthdayDateKey,
    setDismissedBirthdayDateKey,
    selfCareModuleOpen,
    setSelfCareModuleOpen,
    selfCareSubTab,
    setSelfCareSubTab,
    selfCareConsistencyMonth,
    setSelfCareConsistencyMonth,
    selfCareConsistencySelectedDay,
    setSelfCareConsistencySelectedDay,
    selfCareTimeDraft,
    setSelfCareTimeDraft,
    selfCareStepsListDraft,
    setSelfCareStepsListDraft,
    selfCareCustomStepDraft,
    setSelfCareCustomStepDraft,
    selfCareMenuOpenId,
    setSelfCareMenuOpenId,
    selfCarePausedDraft,
    setSelfCarePausedDraft,
    selfCareReminderDraft,
    setSelfCareReminderDraft,
    showSelfCareProductForm,
    setShowSelfCareProductForm,
    editingSelfCareProductId,
    setEditingSelfCareProductId,
    scProdNameDraft,
    setScProdNameDraft,
    scProdBrandDraft,
    setScProdBrandDraft,
    scProdCatDraft,
    setScProdCatDraft,
    scProdIconTypeDraft,
    setScProdIconTypeDraft,
    scProdQtyDraft,
    setScProdQtyDraft,
    scProdUnitDraft,
    setScProdUnitDraft,
    scProdMinQtyDraft,
    setScProdMinQtyDraft,
    scProdPriceDraft,
    setScProdPriceDraft,
    scProdAddToFinanceDraft,
    setScProdAddToFinanceDraft,
    scProdFinanceRecurringDraft,
    setScProdFinanceRecurringDraft,
    scProdOpenedDraft,
    setScProdOpenedDraft,
    scProdExpiryDraft,
    setScProdExpiryDraft,
    scProdPaoDraft,
    setScProdPaoDraft,
    scProdNoteDraft,
    setScProdNoteDraft,
    selfCareNoteFilter,
    setSelfCareNoteFilter,
    showSelfCareManager,
    setShowSelfCareManager,
    selfCareCategoryFilter,
    setSelfCareCategoryFilter,
    editingSelfCareId,
    setEditingSelfCareId,
    selfCareTitleDraft,
    selfCareTriggerDraft,
    setSelfCareTriggerDraft,
    setSelfCareTitleDraft,
    selfCareCategoryDraft,
    setSelfCareCategoryDraft,
    selfCarePeriodDraft,
    setSelfCarePeriodDraft,
    selfCareNoteDraft,
    setSelfCareNoteDraft,
    selfCareFreqTypeDraft,
    setSelfCareFreqTypeDraft,
    selfCareWeekDaysDraft,
    setSelfCareWeekDaysDraft,
    selfCareCycleOnDraft,
    setSelfCareCycleOnDraft,
    selfCareCycleOffDraft,
    setSelfCareCycleOffDraft,
    selfCareCycleStartDraft,
    setSelfCareCycleStartDraft,
    resetSelfCareDraftForm,
    resetSelfCareProductForm,
    handleSaveSelfCareItem,
    handleEditSelfCareItem,
    handleSaveSelfCareProduct,
    handleEditSelfCareProduct,
    handleDeleteSelfCareProduct,
    handleDeleteSelfCareItem,
    handleToggleSelfCareDoneToday,
    handleToggleSelfCareStepToday,
    handleSaveSelfCareGroomItem,
    handleDeleteSelfCareGroomItem,
    handleToggleSelfCareGroomDoneToday,
    handleOpenNewSelfCareRoutine
  };
}
