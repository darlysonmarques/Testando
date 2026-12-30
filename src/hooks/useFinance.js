import { useRef, useState } from 'react';
import { getTodayKey } from '../utils/dates.js';
import { MAX_FINANCE_BALANCE, MAX_FINANCE_ENTRY_AMOUNT, MAX_SUBSCRIPTION_AMOUNT } from '../utils/sanitizers.js';
import { randSuffix } from '../ids.js';
import { flashAndScroll } from '../utils/flash.js';
import { buildOccurrenceId, findMatchingFinanceEntry } from '../utils/subscriptions.js';
import { CUSTOM_CATEGORY_PALETTE, getFinanceAlarmTriggerDateKey, getFinanceCategoriesList } from '../utils/financeHelpers.js';

/**
 * Finanças e assinaturas: filtros, formulários, lançamentos, categorias e pagamentos.
 */
import { syncDebtPayment } from '../utils/debtHelpers.js';

export function useFinance({ findAlarmSlotConflict, newCategoryColor, newCategoryName, setDismissedAlarmKey, setNewCategoryName, setNewCategoryOpen, setRedConflictCard, setShowNewEntryCard, setState, state, triggerToast }) {
  // 'overview' | 'tasks' | 'finance' | 'studies'
  const [financePrivacy, setFinancePrivacy] = useState(false);

  const [editingFinanceBalance, setEditingFinanceBalance] = useState(false);

  const [financeMonthFilter, setFinanceMonthFilter] = useState(() => getTodayKey().slice(0, 7));

  const [financeTypeFilter, setFinanceTypeFilter] = useState('all');

  // 'all' | 'expense' | 'income'
  const [financePriorityFilter, setFinancePriorityFilter] = useState('all');

  // 'all' | 'high' | 'medium' | 'low'
  const [financeKind, setFinanceKind] = useState('expense');

  // 'expense' | 'income'
  const [financeAmount, setFinanceAmount] = useState('');

  const [financeTitle, setFinanceTitle] = useState('');

  const [financeExpenseType, setFinanceExpenseType] = useState('essencial');

  // 'essencial' | 'rotina' | 'objetivo'
  const [financePriority, setFinancePriority] = useState('high');

  // 'high' | 'medium' | 'low'
  const [financeRecurring, setFinanceRecurring] = useState(false);

  const [financeDueDate, setFinanceDueDate] = useState('');

  const [financeAlarmEnabled, setFinanceAlarmEnabled] = useState(false);

  const [financeAlarmTime, setFinanceAlarmTime] = useState('09:00');

  const [financeAlarmAdvance, setFinanceAlarmAdvance] = useState('same_day');

  // 'same_day' | '1_day_before'
  const [financeIncomeDate, setFinanceIncomeDate] = useState(() => getTodayKey());

  const [financeIncomeTime, setFinanceIncomeTime] = useState(() => {
    const d = new Date();
    return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
  });

  const [financeStatusFilter, setFinanceStatusFilter] = useState('all');

  // 'all' | 'pending' | 'paid' | 'overdue'
  const [editingFinanceId, setEditingFinanceId] = useState(null);

  const [editFinanceTitle, setEditFinanceTitle] = useState('');

  const [editFinanceAmount, setEditFinanceAmount] = useState('');

  const [editFinanceExpenseType, setEditFinanceExpenseType] = useState('essencial');

  const [editFinancePriority, setEditFinancePriority] = useState('high');

  const [editFinanceDueDate, setEditFinanceDueDate] = useState('');

  const [editFinanceRecurring, setEditFinanceRecurring] = useState(false);

  const [editFinanceAlarmEnabled, setEditFinanceAlarmEnabled] = useState(false);

  const [editFinanceAlarmTime, setEditFinanceAlarmTime] = useState('09:00');

  const [editFinanceAlarmAdvance, setEditFinanceAlarmAdvance] = useState('same_day');

  const [showSubscriptionsCard, setShowSubscriptionsCard] = useState(false);

  const [showNewSubscriptionForm, setShowNewSubscriptionForm] = useState(false);

  const [subCategoryTab, setSubCategoryTab] = useState('Streaming');

  const [subPresetId, setSubPresetId] = useState('netflix');

  const [subNameDraft, setSubNameDraft] = useState('Netflix');

  const [subAmountDraft, setSubAmountDraft] = useState('');

  const [subDayDraft, setSubDayDraft] = useState('');

  const [subColorDraft, setSubColorDraft] = useState('#E50914');

  const handleSelectSubPreset = (preset) => {
    setSubPresetId(preset.id);
    setSubNameDraft(preset.name);
    setSubColorDraft(preset.color);
  };

  const handleAddSubscription = (e) => {
    if (e && e.preventDefault) e.preventDefault();
    const cleanName = String(subNameDraft || '').trim().slice(0, 20);
    if (!cleanName) return;
    const cleanedVal = String(subAmountDraft || '').replace(',', '.').replace(/[^0-9.]/g, '');
    const parsedVal = Math.min(MAX_SUBSCRIPTION_AMOUNT, parseFloat(cleanedVal));
    if (!Number.isFinite(parsedVal) || parsedVal <= 0) return;
    const parsedDay = String(subDayDraft || '').trim() === '' ? 10 : Math.min(31, Math.max(1, parseInt(String(subDayDraft), 10) || 10));

    const newSub = {
      id: 'sub_' + Date.now() + '_' + randSuffix(6),
      presetId: subCategoryTab === 'Personalizada' ? 'custom' : subPresetId,
      name: cleanName,
      amount: Number(parsedVal.toFixed(2)),
      billingDay: parsedDay,
      color: subColorDraft || '#10B981',
      active: true
    };

    setState((prev) => ({
      ...prev,
      subscriptions: [newSub, ...(Array.isArray(prev.subscriptions) ? prev.subscriptions : [])]
    }));
    setSubAmountDraft('');
    setSubDayDraft('');
    setShowNewSubscriptionForm(false);
  };

  const handleToggleSubscriptionActive = (subId) => {
    setState((prev) => ({
      ...prev,
      subscriptions: (Array.isArray(prev.subscriptions) ? prev.subscriptions : []).map((s) =>
        s.id === subId ? { ...s, active: s.active === false } : s
      )
    }));
  };

  const handleDeleteSubscription = (subId) => {
    const list = Array.isArray(state.subscriptions) ? state.subscriptions : [];
    const idx = list.findIndex((s) => s.id === subId);
    const removed = list[idx];
    setState((prev) => ({
      ...prev,
      subscriptions: (Array.isArray(prev.subscriptions) ? prev.subscriptions : []).filter((s) => s.id !== subId)
    }));
    if (removed) {
      triggerToast('Assinatura removida', {
        action: {
          label: 'Desfazer',
          onClick: () => {
            setState((prev) => {
              const cur = Array.isArray(prev.subscriptions) ? prev.subscriptions : [];
              if (cur.some((s) => s.id === removed.id)) return prev;
              const next = [...cur];
              next.splice(Math.min(idx, next.length), 0, removed);
              return { ...prev, subscriptions: next };
            });
            triggerToast('Assinatura restaurada');
          }
        }
      });
    }
  };

  const [editingSubId, setEditingSubId] = useState(null);

  const [editSubNameDraft, setEditSubNameDraft] = useState('');

  const [editSubAmountDraft, setEditSubAmountDraft] = useState('');

  const [editSubDayDraft, setEditSubDayDraft] = useState('');

  const [financeQuickListKind, setFinanceQuickListKind] = useState(null);

  const handleStartEditSubscription = (sub) => {
    setEditingSubId(sub.id);
    setEditSubNameDraft(String(sub.name || ''));
    setEditSubAmountDraft(String(Number(sub.amount || 0).toFixed(2)).replace('.', ','));
    setEditSubDayDraft(sub.billingDay ? String(sub.billingDay) : '');
  };

  const handleSaveEditSubscription = (subId) => {
    const cleanedVal = String(editSubAmountDraft || '').replace(',', '.').replace(/[^0-9.]/g, '');
    const parsedVal = Math.min(MAX_SUBSCRIPTION_AMOUNT, parseFloat(cleanedVal));
    if (!Number.isFinite(parsedVal) || parsedVal <= 0) return;
    const parsedDay =
      String(editSubDayDraft || '').trim() === ''
        ? 10
        : Math.min(31, Math.max(1, parseInt(String(editSubDayDraft), 10) || 10));

    setState((prev) => ({
      ...prev,
      subscriptions: (Array.isArray(prev.subscriptions) ? prev.subscriptions : []).map((s) => {
        if (s.id !== subId) return s;
        const isCustomSub = s.presetId === 'custom';
        const nextName = isCustomSub
          ? String(editSubNameDraft || '').trim().slice(0, 20) || s.name
          : s.name;
        return {
          ...s,
          name: nextName,
          amount: Number(parsedVal.toFixed(2)),
          billingDay: parsedDay
        };
      })
    }));
    setEditingSubId(null);
  };

  const handleMarkSubscriptionPaid = (subId, periodKey, dueDate, linkFinanceEntry = true) => {
    const cleanPeriod = String(periodKey || '').trim();
    const occId = buildOccurrenceId(subId, cleanPeriod);
    if (!subId || !cleanPeriod || !occId) return;

    const todayStr = getTodayKey();
    const isValidIso = typeof dueDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(dueDate);
    const entryDate = isValidIso ? dueDate : `${cleanPeriod}-01`;

    setState((prev) => {
      const subs = Array.isArray(prev.subscriptions) ? prev.subscriptions : [];
      const sub = subs.find((s) => s.id === subId);
      if (!sub) return prev;

      const amt = Math.max(0, Number(sub.amount) || 0);
      const prevPayments =
        prev.subscriptionPayments && typeof prev.subscriptionPayments === 'object'
          ? prev.subscriptionPayments
          : {};
      const alreadyPaid = Boolean(prevPayments[occId]?.paid);

      const nextPayments = {
        ...prevPayments,
        [occId]: alreadyPaid
          ? { paid: false, periodKey: cleanPeriod, subscriptionId: subId, updatedAt: todayStr }
          : {
              paid: true,
              periodKey: cleanPeriod,
              subscriptionId: subId,
              dueDate: entryDate,
              paidDate: todayStr,
              amount: amt
            }
      };

      const fin = prev.finances && typeof prev.finances === 'object'
        ? prev.finances
        : { totalBalance: 0, entries: [] };
      const entries = Array.isArray(fin.entries) ? fin.entries : [];

      let nextEntries = entries;
      if (!alreadyPaid && linkFinanceEntry && amt > 0) {
        const existing = findMatchingFinanceEntry(entries, sub, occId, cleanPeriod);
        if (existing) {
          nextEntries = entries.map((it) =>
            it.id === existing.id
              ? {
                  ...it,
                  paid: true,
                  subscriptionId: it.subscriptionId || subId,
                  occurrenceId: it.occurrenceId || occId
                }
              : it
          );
        } else {
          const newEntry = {
            id: 'fin_sub_' + occId.replace(/[^a-zA-Z0-9_-]/g, '_'),
            kind: 'expense',
            title: sub.name,
            amount: amt,
            date: entryDate,
            dueDate: entryDate,
            monthKey: cleanPeriod,
            expenseType: 'assinaturas',
            priority: 'medium',
            paid: true,
            subscriptionId: subId,
            occurrenceId: occId
          };
          nextEntries = [newEntry, ...entries];
        }
      } else if (alreadyPaid) {
        nextEntries = entries.map((it) =>
          it.occurrenceId === occId ? { ...it, paid: false } : it
        );
      }

      return {
        ...prev,
        subscriptionPayments: nextPayments,
        finances: {
          ...fin,
          entries: nextEntries
        }
      };
    });
  };

  const shiftFinanceMonth = (delta) => {
    const clean = String(financeMonthFilter || getTodayKey().slice(0, 7));
    const [yStr, mStr] = clean.split('-');
    const d = new Date(Number(yStr) || new Date().getFullYear(), ((Number(mStr) || 1) - 1) + delta, 1);
    const nextYm = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    setFinanceMonthFilter(nextYm);
  };

  const financeBalanceCommitLockRef = useRef(false);

  const handleUpdateFinanceTotal = (rawVal) => {
    if (financeBalanceCommitLockRef.current) return;
    financeBalanceCommitLockRef.current = true;
    const savedScrollY = typeof window !== 'undefined' ? window.scrollY : 0;
    const cleaned = String(rawVal || '').replace(',', '.').replace(/[^0-9.-]/g, '');
    const parsed = parseFloat(cleaned);
    const nextTotal = Number.isFinite(parsed)
      ? Math.min(MAX_FINANCE_BALANCE, Math.max(0, Number(parsed.toFixed(2))))
      : 0;
    setState((prev) => ({
      ...prev,
      finances: {
        ...(prev.finances && typeof prev.finances === 'object' ? prev.finances : {}),
        totalBalance: nextTotal,
        entries: Array.isArray(prev.finances?.entries) ? prev.finances.entries : []
      }
    }));
    setEditingFinanceBalance(false);
    if (typeof window !== 'undefined') {
      requestAnimationFrame(() => {
        window.scrollTo({ top: savedScrollY, behavior: 'instant' });
        setTimeout(() => {
          financeBalanceCommitLockRef.current = false;
        }, 120);
      });
    } else {
      financeBalanceCommitLockRef.current = false;
    }
  };

  const handleCreateCustomFinanceCategory = (e) => {
    if (e && e.preventDefault) e.preventDefault();
    const label = String(newCategoryName || '').trim().replace(/\s+/g, ' ').slice(0, 22);
    if (!label) {
      triggerToast('Digite o nome da categoria');
      return;
    }
    const allCats = getFinanceCategoriesList(state.finances);
    const duplicate = allCats.find((c) => c.label.toLowerCase() === label.toLowerCase());
    if (duplicate) {
      setFinanceExpenseType(duplicate.id);
      setNewCategoryName('');
      setNewCategoryOpen(false);
      triggerToast('Categoria já existia e foi selecionada');
      return;
    }
    const slug = label
      .toLowerCase()
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_|_$/g, '') || 'cat';
    const uniqueId = 'custom_' + slug + '_' + Date.now().toString(36).slice(-4);
    const pal = CUSTOM_CATEGORY_PALETTE.find((p) => p.id === newCategoryColor) || CUSTOM_CATEGORY_PALETTE[0];

    setState((prev) => {
      const currentFin = prev.finances || { totalBalance: 0, entries: [], customCategories: [] };
      const existingCustom = Array.isArray(currentFin.customCategories) ? currentFin.customCategories : [];
      return {
        ...prev,
        finances: {
          ...currentFin,
          customCategories: [
            ...existingCustom,
            { id: uniqueId, label, colorId: pal.id, dot: pal.dot }
          ]
        }
      };
    });

    setFinanceExpenseType(uniqueId);
    setNewCategoryName('');
    setNewCategoryOpen(false);
    triggerToast('Categoria criada');
  };

  const handleUpdateCustomFinanceCategory = (catId, name, colorId) => {
    const label = String(name || '').trim().replace(/\s+/g, ' ').slice(0, 22);
    if (!label) {
      triggerToast('Digite o nome da categoria');
      return false;
    }
    const lower = label.toLowerCase();
    if (getFinanceCategoriesList(state.finances).some((c) => c.id !== catId && c.label.toLowerCase() === lower)) {
      triggerToast('Já existe uma categoria com esse nome');
      return false;
    }
    const pal = CUSTOM_CATEGORY_PALETTE.find((p) => p.id === colorId) || CUSTOM_CATEGORY_PALETTE[0];
    setState((prev) => ({
      ...prev,
      finances: {
        ...prev.finances,
        customCategories: (prev.finances?.customCategories || []).map((c) =>
          c.id === catId ? { ...c, label, colorId: pal.id, dot: pal.dot } : c
        )
      }
    }));
    triggerToast('Categoria atualizada');
    return true;
  };

  const handleDeleteCustomFinanceCategory = (catId) => {
    const cleanId = String(catId || '');
    if (!cleanId) return;
    setState((prev) => {
      const currentFin = prev.finances || { totalBalance: 0, entries: [], customCategories: [] };
      const existingCustom = Array.isArray(currentFin.customCategories) ? currentFin.customCategories : [];
      const nextCustom = existingCustom.filter((c) => String(c?.id || '') !== cleanId);
      const existingEntries = Array.isArray(currentFin.entries) ? currentFin.entries : [];
      const nextEntries = existingEntries.map((item) =>
        item && item.expenseType === cleanId
          ? { ...item, expenseType: 'essencial' }
          : item
      );
      return {
        ...prev,
        finances: {
          ...currentFin,
          customCategories: nextCustom,
          entries: nextEntries
        }
      };
    });
    if (financeExpenseType === cleanId) {
      setFinanceExpenseType('essencial');
    }
    if (editFinanceExpenseType === cleanId) {
      setEditFinanceExpenseType('essencial');
    }
    triggerToast('Categoria removida');
  };

  const handleAddFinanceEntry = (e) => {
    if (e && e.preventDefault) e.preventDefault();
    const cleaned = String(financeAmount || '').replace(',', '.').replace(/[^0-9.]/g, '');
    const rawAmount = parseFloat(cleaned);
    if (!Number.isFinite(rawAmount) || rawAmount <= 0) {
      triggerToast('Informe um valor maior que zero');
      return;
    }
    if (rawAmount > MAX_FINANCE_ENTRY_AMOUNT) {
      triggerToast('Valor máximo por lançamento: R$ 999.999,99');
      return;
    }
    const amount = Number(rawAmount.toFixed(2));
    const allCategories = getFinanceCategoriesList(state.finances);
    const cleanTitle = (financeTitle || '').trim().slice(0, 40) || (
      financeKind === 'income'
        ? 'Entrada'
        : allCategories.find((t) => t.id === financeExpenseType)?.label || 'Despesa'
    );
    const now = new Date();
    const todayStr = getTodayKey(now);
    const curHHMM = String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0');

    const cleanIncomeDate = financeKind === 'income' && /^\d{4}-\d{2}-\d{2}$/.test(financeIncomeDate || '')
      ? financeIncomeDate
      : todayStr;
    const cleanIncomeTime = financeKind === 'income' && /^\d{2}:\d{2}$/.test(financeIncomeTime || '')
      ? financeIncomeTime
      : curHHMM;

    const cleanDueDate = financeKind === 'expense' && /^\d{4}-\d{2}-\d{2}$/.test(financeDueDate || '')
      ? financeDueDate
      : '';

    const targetMonth = financeKind === 'income'
      ? cleanIncomeDate.slice(0, 7)
      : (cleanDueDate
          ? cleanDueDate.slice(0, 7)
          : (financeMonthFilter || todayStr.slice(0, 7)));

    const dateKey = financeKind === 'income'
      ? cleanIncomeDate
      : (cleanDueDate || (targetMonth === todayStr.slice(0, 7) ? todayStr : `${targetMonth}-01`));

    const entryTime = financeKind === 'income' ? cleanIncomeTime : curHHMM;
    const [incH, incM] = entryTime.split(':').map((n) => parseInt(n, 10) || 0);
    const [dy, dm, dd] = dateKey.split('-').map((n) => parseInt(n, 10) || 0);
    const entryTimestamp = dy && dm && dd
      ? new Date(dy, dm - 1, dd, incH, incM, now.getSeconds()).getTime()
      : Date.now();

    const cleanAlarmTime = /^\d{2}:\d{2}$/.test(financeAlarmTime || '') ? financeAlarmTime : '09:00';
    const hasExclusiveAlarm = financeKind === 'expense' && Boolean(financeAlarmEnabled);
    if (hasExclusiveAlarm) {
      const finConflictDate = getFinanceAlarmTriggerDateKey({
        dueDate: cleanDueDate,
        alarmAdvance: financeAlarmAdvance === '1_day_before' ? '1_day_before' : 'same_day',
        date: dateKey
      }, dateKey);
      const conflict = findAlarmSlotConflict({
        dateKey: finConflictDate,
        timeHHMM: cleanAlarmTime,
        weekType: state.currentRotationWeek,
        alarmsList: state.alarms,
        todosList: state.todos,
        financesEntries: state.finances?.entries || []
      });
      if (conflict) {
        setRedConflictCard(conflict);
        return;
      }
    }
    const newEntry = {
      id: 'fin_' + Date.now() + '_' + randSuffix(6),
      kind: financeKind,
      amount: Number(amount.toFixed(2)),
      title: cleanTitle,
      expenseType: financeKind === 'expense' ? financeExpenseType : 'entrada',
      priority: financeKind === 'expense' ? financePriority : 'medium',
      recurring: Boolean(financeRecurring),
      dueDate: cleanDueDate,
      alarmEnabled: hasExclusiveAlarm,
      alarmTime: cleanAlarmTime,
      alarmAdvance: financeAlarmAdvance === '1_day_before' ? '1_day_before' : 'same_day',
      alarmLastFiredKey: '',
      paid: financeKind === 'income' ? true : !cleanDueDate,
      date: dateKey,
      time: entryTime,
      createdAt: entryTimestamp,
      monthKey: targetMonth
    };

    setState((prev) => {
      const currentFin = prev.finances || { totalBalance: 0, entries: [], customCategories: [] };
      const prevTotal = Number(currentFin.totalBalance) || 0;
      const nextTotal = financeKind === 'income'
        ? Number((prevTotal + newEntry.amount).toFixed(2))
        : Number((prevTotal - newEntry.amount).toFixed(2));
      return {
        ...prev,
        finances: {
          ...currentFin,
          totalBalance: nextTotal,
          entries: [newEntry, ...(Array.isArray(currentFin.entries) ? currentFin.entries : [])]
        }
      };
    });

    if (targetMonth && targetMonth !== financeMonthFilter) {
      setFinanceMonthFilter(targetMonth);
    }
    // Feedback: fecha o Sheet, limpa filtros que esconderiam o lançamento e o destaca na lista.
    if (typeof setShowNewEntryCard === 'function') setShowNewEntryCard(false);
    setFinanceTypeFilter('all');
    setFinanceStatusFilter('all');
    setFinancePriorityFilter('all');
    flashAndScroll('item-fin-' + newEntry.id, { delayMs: 300 });
    setFinanceAmount('');
    setFinanceTitle('');
    setFinanceRecurring(false);
    setFinanceDueDate('');
    setFinanceAlarmEnabled(false);
    setFinanceAlarmTime('09:00');
    setFinanceAlarmAdvance('same_day');
    const resetNow = new Date();
    setFinanceIncomeDate(getTodayKey(resetNow));
    setFinanceIncomeTime(
      String(resetNow.getHours()).padStart(2, '0') + ':' + String(resetNow.getMinutes()).padStart(2, '0')
    );
    triggerToast(
      financeKind === 'income'
        ? 'Entrada adicionada'
        : hasExclusiveAlarm
          ? `Despesa salva com alarme (${cleanAlarmTime})`
          : 'Despesa adicionada'
    );
  };

  const handleToggleFinancePaid = (entryId) => {
    setState((prev) => {
      const currentFin = prev.finances || { totalBalance: 0, entries: [] };
      const list = Array.isArray(currentFin.entries) ? currentFin.entries : [];
      const nextList = list.map((item) =>
        item.id === entryId ? { ...item, paid: !item.paid } : item
      );
      return {
        ...prev,
        finances: {
          ...currentFin,
          entries: nextList
        }
      };
    });
  };

  const handleDeleteFinanceEntry = (entryId) => {
    const entryList = Array.isArray(state.finances?.entries) ? state.finances.entries : [];
    const removedIdx = entryList.findIndex((item) => item.id === entryId);
    const removedEntry = removedIdx >= 0 ? entryList[removedIdx] : null;
    setState((prev) => {
      const currentFin = prev.finances || { totalBalance: 0, entries: [] };
      const list = Array.isArray(currentFin.entries) ? currentFin.entries : [];
      const target = list.find((item) => item.id === entryId);
      let nextTotal = Number(currentFin.totalBalance) || 0;
      if (target) {
        nextTotal = target.kind === 'income'
          ? Number((nextTotal - (Number(target.amount) || 0)).toFixed(2))
          : Number((nextTotal + (Number(target.amount) || 0)).toFixed(2));
      }
      return {
        ...prev,
        finances: {
          ...currentFin,
          totalBalance: nextTotal,
          entries: list.filter((item) => item.id !== entryId),
          ...(target?.debtPaymentId ? { debts: syncDebtPayment(currentFin.debts, target) } : {})
        }
      };
    });
    if (!removedEntry) {
      triggerToast('Movimentação removida');
      return;
    }
    triggerToast('Movimentação removida', {
      action: {
        label: 'Desfazer',
        onClick: () => {
          setState((prev) => {
            const curFin = prev.finances || { totalBalance: 0, entries: [] };
            const curList = Array.isArray(curFin.entries) ? curFin.entries : [];
            if (curList.some((item) => item.id === removedEntry.id)) return prev;
            const amt = Number(removedEntry.amount) || 0;
            const base = Number(curFin.totalBalance) || 0;
            const nextTotal = removedEntry.kind === 'income'
              ? Number((base + amt).toFixed(2))
              : Number((base - amt).toFixed(2));
            const nextList = [...curList];
            nextList.splice(Math.min(removedIdx, nextList.length), 0, removedEntry);
            // Devolve também o pagamento à dívida, se ela ainda existir.
            const debts = removedEntry.debtPaymentId
              ? (curFin.debts || []).map((d) =>
                  d.id !== removedEntry.debtId || (d.payments || []).some((p) => p.id === removedEntry.debtPaymentId)
                    ? d
                    : {
                        ...d,
                        payments: [
                          ...(d.payments || []),
                          { id: removedEntry.debtPaymentId, amount: amt, date: removedEntry.date, entryId: removedEntry.id }
                        ]
                      }
                )
              : curFin.debts;
            return { ...prev, finances: { ...curFin, totalBalance: nextTotal, entries: nextList, ...(debts ? { debts } : {}) } };
          });
        }
      }
    });
  };

  const startEditingFinanceEntry = (item) => {
    if (!item) return;
    setEditingFinanceId(item.id);
    setEditFinanceTitle(item.title || '');
    setEditFinanceAmount(String(item.amount ?? ''));
    setEditFinanceExpenseType(item.expenseType || 'essencial');
    setEditFinancePriority(item.priority || 'high');
    setEditFinanceDueDate(item.dueDate || '');
    setEditFinanceRecurring(Boolean(item.recurring));
    setEditFinanceAlarmEnabled(Boolean(item.alarmEnabled));
    setEditFinanceAlarmTime(/^\d{2}:\d{2}$/.test(item.alarmTime || '') ? item.alarmTime : '09:00');
    setEditFinanceAlarmAdvance(item.alarmAdvance === '1_day_before' ? '1_day_before' : 'same_day');
  };

  const cancelEditingFinanceEntry = () => {
    setEditingFinanceId(null);
    setEditFinanceTitle('');
    setEditFinanceAmount('');
    setEditFinanceDueDate('');
    setEditFinanceRecurring(false);
    setEditFinanceAlarmEnabled(false);
    setEditFinanceAlarmTime('09:00');
    setEditFinanceAlarmAdvance('same_day');
  };

  const saveEditedFinanceEntry = (entryId) => {
    const cleaned = String(editFinanceAmount || '').replace(',', '.').replace(/[^0-9.]/g, '');
    const nextAmount = parseFloat(cleaned);
    if (!Number.isFinite(nextAmount) || nextAmount <= 0) {
      triggerToast('Informe um valor maior que zero');
      return;
    }
    if (nextAmount > MAX_FINANCE_ENTRY_AMOUNT) {
      triggerToast('Valor máximo por lançamento: R$ 999.999,99');
      return;
    }
    const roundedAmount = Number(nextAmount.toFixed(2));
    const cleanTitle = (editFinanceTitle || '').trim().slice(0, 40) || 'Despesa';
    const cleanDue = /^\d{4}-\d{2}-\d{2}$/.test(editFinanceDueDate || '') ? editFinanceDueDate : '';
    const cleanTime = /^\d{2}:\d{2}$/.test(editFinanceAlarmTime || '') ? editFinanceAlarmTime : '09:00';
    const existingFinEntry = (Array.isArray(state.finances?.entries) ? state.finances.entries : []).find((it) => it.id === entryId);
    if (existingFinEntry && existingFinEntry.kind === 'expense' && editFinanceAlarmEnabled) {
      const checkDateKey = getFinanceAlarmTriggerDateKey({
        dueDate: cleanDue,
        alarmAdvance: editFinanceAlarmAdvance === '1_day_before' ? '1_day_before' : 'same_day',
        date: cleanDue || existingFinEntry.date || getTodayKey()
      }, cleanDue || existingFinEntry.date || getTodayKey());
      const conflict = findAlarmSlotConflict({
        dateKey: checkDateKey,
        timeHHMM: cleanTime,
        weekType: state.currentRotationWeek,
        alarmsList: state.alarms,
        todosList: state.todos,
        financesEntries: state.finances?.entries || [],
        ignoreFinanceId: entryId
      });
      if (conflict) {
        setRedConflictCard(conflict);
        return;
      }
    }

    setState((prev) => {
      const currentFin = prev.finances || { totalBalance: 0, entries: [] };
      const list = Array.isArray(currentFin.entries) ? currentFin.entries : [];
      const target = list.find((it) => it.id === entryId);
      if (!target) return prev;

      const oldAmount = Number(target.amount) || 0;
      const deltaSigned = target.kind === 'income'
        ? (roundedAmount - oldAmount)
        : (oldAmount - roundedAmount);
      const nextTotal = Number(((Number(currentFin.totalBalance) || 0) + deltaSigned).toFixed(2));

      const nextMonthKey = cleanDue ? cleanDue.slice(0, 7) : target.monthKey;
      const nextDateKey = cleanDue || target.date;
      const isExpense = target.kind === 'expense';

      const wantsAlarm = isExpense && Boolean(editFinanceAlarmEnabled);
      const nextList = list.map((it) => {
        if (it.id !== entryId) return it;
        return {
          ...it,
          title: cleanTitle,
          amount: roundedAmount,
          expenseType: isExpense ? editFinanceExpenseType : it.expenseType,
          priority: isExpense ? editFinancePriority : it.priority,
          dueDate: isExpense ? cleanDue : '',
          recurring: Boolean(editFinanceRecurring),
          alarmEnabled: wantsAlarm,
          alarmTime: cleanTime,
          alarmAdvance: editFinanceAlarmAdvance === '1_day_before' ? '1_day_before' : 'same_day',
          alarmLastFiredKey: '',
          paid: wantsAlarm ? false : it.paid,
          date: nextDateKey,
          monthKey: nextMonthKey
        };
      });

      return {
        ...prev,
        finances: {
          ...currentFin,
          totalBalance: nextTotal,
          entries: nextList,
          ...(target.debtPaymentId
            ? { debts: syncDebtPayment(currentFin.debts, target, { amount: roundedAmount, date: nextDateKey }) }
            : {})
        }
      };
    });

    if (cleanDue) {
      const editedMonth = cleanDue.slice(0, 7);
      if (editedMonth && editedMonth !== financeMonthFilter) {
        setFinanceMonthFilter(editedMonth);
      }
    }
    setDismissedAlarmKey('');
    cancelEditingFinanceEntry();
    if (editFinanceAlarmEnabled) {
      triggerToast(`Lançamento atualizado • Alarme ativo (${cleanTime})`);
    }
  };

  return { financePrivacy, setFinancePrivacy, editingFinanceBalance, setEditingFinanceBalance, financeMonthFilter, setFinanceMonthFilter, financeTypeFilter, setFinanceTypeFilter, financePriorityFilter, setFinancePriorityFilter, financeKind, setFinanceKind, financeAmount, setFinanceAmount, financeTitle, setFinanceTitle, financeExpenseType, setFinanceExpenseType, financePriority, setFinancePriority, financeRecurring, setFinanceRecurring, financeDueDate, setFinanceDueDate, financeAlarmEnabled, setFinanceAlarmEnabled, financeAlarmTime, setFinanceAlarmTime, financeAlarmAdvance, setFinanceAlarmAdvance, financeIncomeDate, setFinanceIncomeDate, financeIncomeTime, setFinanceIncomeTime, financeStatusFilter, setFinanceStatusFilter, editingFinanceId, setEditingFinanceId, editFinanceTitle, setEditFinanceTitle, editFinanceAmount, setEditFinanceAmount, editFinanceExpenseType, setEditFinanceExpenseType, editFinancePriority, setEditFinancePriority, editFinanceDueDate, setEditFinanceDueDate, editFinanceRecurring, setEditFinanceRecurring, editFinanceAlarmEnabled, setEditFinanceAlarmEnabled, editFinanceAlarmTime, setEditFinanceAlarmTime, editFinanceAlarmAdvance, setEditFinanceAlarmAdvance, showSubscriptionsCard, setShowSubscriptionsCard, showNewSubscriptionForm, setShowNewSubscriptionForm, subCategoryTab, setSubCategoryTab, subPresetId, setSubPresetId, subNameDraft, setSubNameDraft, subAmountDraft, setSubAmountDraft, subDayDraft, setSubDayDraft, subColorDraft, setSubColorDraft, handleSelectSubPreset, handleAddSubscription, handleToggleSubscriptionActive, handleDeleteSubscription, editingSubId, setEditingSubId, editSubNameDraft, setEditSubNameDraft, editSubAmountDraft, setEditSubAmountDraft, editSubDayDraft, setEditSubDayDraft, financeQuickListKind, setFinanceQuickListKind, handleStartEditSubscription, handleSaveEditSubscription, handleMarkSubscriptionPaid, shiftFinanceMonth, handleUpdateFinanceTotal, handleCreateCustomFinanceCategory, handleDeleteCustomFinanceCategory, handleUpdateCustomFinanceCategory, handleAddFinanceEntry, handleToggleFinancePaid, handleDeleteFinanceEntry, startEditingFinanceEntry, cancelEditingFinanceEntry, saveEditedFinanceEntry };
}
