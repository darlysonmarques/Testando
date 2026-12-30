import { PickerInput } from '../Themed.jsx';
import React from 'react';
import BottomSheet from '../BottomSheet.jsx';
import SelfCareGroomCard from './SelfCareGroomCard.jsx';
import { LocalNotifications } from '@capacitor/local-notifications';
import { requestNotificationPermissionOnDemand } from '../../utils/permissionDemand.js';
import { logSoft } from '../../log.js';
import { randSuffix } from '../../ids.js';
import { Calendar, Sparkles, Check, X, ChevronDown, ChevronLeft, ChevronRight, ArrowLeft, BarChart3, Settings, ListChecks, Package, History, CheckCircle2, Clock, AlertCircle, Sun, Moon, Bell, ChevronUp, MoreVertical, Pencil, Play, Repeat, Trash2 } from 'lucide-react';
import { DAYS_SHORT, MONTHS_PT, SELFCARE_CATEGORIES, SELFCARE_PERIODS, getSelfCareProductType, getSelfCareProductTypesForCategory } from '../../data/constants.js';
import { applyGenericDateMask, getTodayKey } from '../../utils/dates.js';
import { evaluateSelfCareItemForDate, getProductAlertInfo, normalizeSelfCarePeriod, normalizeSelfCareSteps } from '../../utils/selfcare.js';
import { renderSelfCareProductIcon } from '../../components/icons.jsx';
import { sanitizeIntMax } from '../../utils/sanitizers.js';

/** Módulo de autocuidado: rotinas, produtos e aniversários. */
export default function SelfCareModal({ ctx }) {
  const {
    editingSelfCareId,
    editingSelfCareProductId,
    handleDeleteSelfCareGroomItem,
    handleDeleteSelfCareItem,
    handleDeleteSelfCareProduct,
    handleEditSelfCareItem,
    handleEditSelfCareProduct,
    handleSaveSelfCareGroomItem,
    handleSaveSelfCareItem,
    handleSaveSelfCareProduct,
    handleToggleSelfCareDoneToday,
    handleToggleSelfCareGroomDoneToday,
    handleToggleSelfCareStepToday,
    resetSelfCareDraftForm,
    resetSelfCareProductForm,
    scProdAddToFinanceDraft,
    scProdBrandDraft,
    scProdCatDraft,
    scProdExpiryDraft,
    scProdFinanceRecurringDraft,
    scProdIconTypeDraft,
    scProdMinQtyDraft,
    scProdNameDraft,
    scProdNoteDraft,
    scProdOpenedDraft,
    scProdPaoDraft,
    scProdPriceDraft,
    scProdQtyDraft,
    scProdUnitDraft,
    selfCareCategoryDraft,
    selfCareCategoryFilter,
    selfCareConsistencyMonth,
    selfCareConsistencySelectedDay,
    selfCareCustomStepDraft,
    selfCareCycleOffDraft,
    selfCareCycleOnDraft,
    selfCareCycleStartDraft,
    selfCareFreqTypeDraft,
    selfCareMenuOpenId,
    selfCareModuleOpen,
    selfCareNoteDraft,
    selfCareNoteFilter,
    selfCarePausedDraft,
    selfCarePeriodDraft,
    selfCareReminderDraft,
    selfCareStepsListDraft,
    selfCareSubTab,
    selfCareTimeDraft,
    selfCareTitleDraft,
    selfCareWeekDaysDraft,
    setEditingSelfCareProductId,
    setScProdAddToFinanceDraft,
    setScProdBrandDraft,
    setScProdCatDraft,
    setScProdExpiryDraft,
    setScProdFinanceRecurringDraft,
    setScProdIconTypeDraft,
    setScProdMinQtyDraft,
    setScProdNameDraft,
    setScProdNoteDraft,
    setScProdOpenedDraft,
    setScProdPaoDraft,
    setScProdPriceDraft,
    setScProdQtyDraft,
    setScProdUnitDraft,
    setSelfCareCategoryDraft,
    setSelfCareCategoryFilter,
    setSelfCareConsistencyMonth,
    setSelfCareConsistencySelectedDay,
    setSelfCareCustomStepDraft,
    setSelfCareCycleOffDraft,
    setSelfCareCycleOnDraft,
    setSelfCareCycleStartDraft,
    setSelfCareFreqTypeDraft,
    setSelfCareMenuOpenId,
    setSelfCareModuleOpen,
    setSelfCareNoteDraft,
    setSelfCareNoteFilter,
    setSelfCarePausedDraft,
    setSelfCarePeriodDraft,
    setSelfCareReminderDraft,
    setSelfCareStepsListDraft,
    setSelfCareSubTab,
    setSelfCareTimeDraft,
    setSelfCareTitleDraft,
    selfCareTriggerDraft,
    setSelfCareTriggerDraft,
    setSelfCareWeekDaysDraft,
    setShowSelfCareManager,
    setShowSelfCareProductForm,
    setShowUpcomingSelfCare,
    showSelfCareManager,
    showSelfCareProductForm,
    showUpcomingSelfCare,
    state,
    triggerToast
  } = ctx;

  return (
    <>
      {selfCareModuleOpen && (() => {
        const todayKey = getTodayKey();
        const nowObj = new Date();
        const nowMinutes = nowObj.getHours() * 60 + nowObj.getMinutes();
        const allRoutines = Array.isArray(state.selfCareItems) ? state.selfCareItems : [];
        const allProducts = Array.isArray(state.selfCareProducts) ? state.selfCareProducts : [];
        const logsMap =
          state.selfCareLogs && typeof state.selfCareLogs === 'object' ? state.selfCareLogs : {};
        const stepLogsMap =
          state.selfCareStepLogs && typeof state.selfCareStepLogs === 'object'
            ? state.selfCareStepLogs
            : {};
        const dayDoneIds = Array.isArray(logsMap[todayKey]) ? logsMap[todayKey] : [];
        const dayStepMap =
          stepLogsMap[todayKey] && typeof stepLogsMap[todayKey] === 'object'
            ? stepLogsMap[todayKey]
            : {};

        const isRoutineLateToday = (item) => {
          if (!item || dayDoneIds.includes(item.id)) return false;
          if (!/^\d{2}:\d{2}$/.test(String(item.time || ''))) return false;
          const [hh, mm] = item.time.split(':').map(Number);
          return hh * 60 + mm < nowMinutes;
        };

        const evaluatedToday = allRoutines.map((it) => ({
          item: it,
          evalInfo: evaluateSelfCareItemForDate(it, todayKey),
          isDone: dayDoneIds.includes(it.id),
          isLate: isRoutineLateToday(it)
        }));
        const todayScheduled = evaluatedToday.filter((x) => x.evalInfo.isScheduled);
        const todayPausedOrOff = evaluatedToday.filter((x) => !x.evalInfo.isScheduled);
        const doneTodayCount = todayScheduled.filter((x) => x.isDone).length;
        const lateTodayCount = todayScheduled.filter((x) => !x.isDone && x.isLate).length;
        const pendingNotLateCount = Math.max(0, todayScheduled.length - doneTodayCount - lateTodayCount);

        // Compute granular completion percentage (counts checked steps when available)
        let totalUnitsToday = 0;
        let doneUnitsToday = 0;
        todayScheduled.forEach(({ item, isDone }) => {
          const st = Array.isArray(item.steps) ? item.steps : [];
          if (st.length > 0) {
            totalUnitsToday += st.length;
            const checkedSteps = Array.isArray(dayStepMap[item.id]) ? dayStepMap[item.id].length : 0;
            doneUnitsToday += isDone ? st.length : Math.min(st.length, checkedSteps);
          } else {
            totalUnitsToday += 1;
            doneUnitsToday += isDone ? 1 : 0;
          }
        });
        const todayCompletionPct =
          totalUnitsToday > 0 ? Math.round((doneUnitsToday / totalUnitsToday) * 100) : 0;
        const ringRadius = 38;
        const ringCirc = 2 * Math.PI * ringRadius;
        const ringOffset = ringCirc * (1 - todayCompletionPct / 100);

        const periodOrder = { morning: 0, night: 1, any: 2 };
        const filteredRoutines = evaluatedToday
          .filter(
            (x) =>
              x.evalInfo.isScheduled &&
              (selfCareCategoryFilter === 'all' || x.item.category === selfCareCategoryFilter)
          )
          .sort((a, b) => (periodOrder[a.item.period] ?? 2) - (periodOrder[b.item.period] ?? 2));

        const upcomingPending = [...todayScheduled]
          .filter((x) => !x.isDone)
          .sort((a, b) => {
            const ta = /^\d{2}:\d{2}$/.test(a.item.time || '') ? a.item.time : '99:99';
            const tb = /^\d{2}:\d{2}$/.test(b.item.time || '') ? b.item.time : '99:99';
            return ta.localeCompare(tb);
          });
        const nextUpcoming = upcomingPending[0] || null;

        // Linked products for "Produtos Associados" (fallback to first 4 inventory products)
        const linkedProdIds = new Set();
        allRoutines.forEach((r) => {
          if (r.productId) linkedProdIds.add(r.productId);
          normalizeSelfCareSteps(r, allProducts).forEach((st) => {
            if (st.productId) linkedProdIds.add(st.productId);
          });
        });
        const associatedProducts =
          linkedProdIds.size > 0
            ? allProducts.filter((p) => linkedProdIds.has(p.id)).slice(0, 4)
            : allProducts.slice(0, 4);

        // Stats (last 7 days + streak + spend)
        const last7Keys = [];
        for (let offset = 6; offset >= 0; offset--) {
          const d = new Date();
          d.setDate(d.getDate() - offset);
          last7Keys.push(getTodayKey(d));
        }
        let totalScheduled7d = 0;
        let totalDone7d = 0;
        last7Keys.forEach((dk) => {
          const sched = allRoutines.filter((it) => evaluateSelfCareItemForDate(it, dk).isScheduled);
          const doneArr = Array.isArray(logsMap[dk]) ? logsMap[dk] : [];
          totalScheduled7d += sched.length;
          totalDone7d += sched.filter((it) => doneArr.includes(it.id)).length;
        });
        const rate7dPct =
          totalScheduled7d > 0 ? Math.round((totalDone7d / totalScheduled7d) * 100) : 0;

        let streakDays = 0;
        for (let back = 0; back < 365; back++) {
          const d = new Date();
          d.setDate(d.getDate() - back);
          const dk = getTodayKey(d);
          const sched = allRoutines.filter((it) => evaluateSelfCareItemForDate(it, dk).isScheduled);
          const doneArr = Array.isArray(logsMap[dk]) ? logsMap[dk] : [];
          if (sched.length === 0) {
            if (doneArr.length > 0) streakDays += 1;
            else if (back > 0) break;
          } else {
            if (sched.every((it) => doneArr.includes(it.id))) {
              streakDays += 1;
            } else if (back > 0) {
              break;
            }
          }
        }

        const totalSpend = allProducts.reduce((acc, p) => acc + (Number(p.price) || 0), 0);
        const notesList = allRoutines.filter((it) => String(it.note || '').trim().length > 0);
        const filteredNotes = notesList.filter((it) => {
          const q = String(selfCareNoteFilter || '').trim().toLowerCase();
          if (!q) return true;
          return (
            String(it.title || '').toLowerCase().includes(q) ||
            String(it.note || '').toLowerCase().includes(q)
          );
        });

        // Last 14 days history
        const historyDays = [];
        for (let back = 0; back < 14; back++) {
          const d = new Date();
          d.setDate(d.getDate() - back);
          const dk = getTodayKey(d);
          const sched = allRoutines.filter((it) => evaluateSelfCareItemForDate(it, dk).isScheduled);
          const doneArr = Array.isArray(logsMap[dk]) ? logsMap[dk] : [];
          const doneItems = allRoutines.filter((it) => doneArr.includes(it.id));
          historyDays.push({
            dateKey: dk,
            label:
              back === 0
                ? 'Hoje'
                : back === 1
                ? 'Ontem'
                : `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`,
            scheduledCount: sched.length,
            doneItems
          });
        }

        const formatShortBrDate = (isoKey) => {
          const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(isoKey || ''));
          return m ? `${m[3]}/${m[2]}` : '';
        };

        return (
          <div id="overlay-selfcare" className={"fixed inset-0 z-50 flex flex-col transition-colors " + "bg-fundo-oled"}>
            <div className={"w-full max-w-md mx-auto h-full flex flex-col sm:border-x sm:border-zinc-900 overflow-hidden transition-colors " + "bg-fundo-oled"}>
              {/* Top Header */}
              <div className="flex items-center justify-between gap-2 px-4 pt-3.5 pb-2.5 shrink-0">
                <div className="flex items-center gap-2.5 min-w-0">
                  <button
                    type="button"
                    onClick={() => {
                      setSelfCareModuleOpen(false);
                      setShowSelfCareProductForm(false);
                      setEditingSelfCareProductId(null);
                      setSelfCareMenuOpenId(null);
                    }}
                    title="Voltar"
                    className="w-9 h-9 rounded-full bg-zinc-900/90 border border-zinc-800 text-zinc-300 hover:text-zinc-100 flex items-center justify-center shrink-0 transition"
                  >
                    <ArrowLeft className="w-4 h-4" />
                  </button>

                  <div className="w-10 h-10 rounded-full bg-emerald-500/15 border border-emerald-500/35 text-emerald-400 flex items-center justify-center shrink-0 shadow-[0_0_20px_rgb(var(--c-emerald-500,16_185_129)/0.2)]">
                    <Sparkles className="w-5 h-5" />
                  </div>

                  <div className="min-w-0">
                    <h3 className="text-base font-extrabold text-zinc-100 leading-tight">
                      Autocuidado
                    </h3>
                    <p className="text-[11px] text-zinc-400 apx-wrap">
                      Rotinas, produtos e bem-estar
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setSelfCareSubTab('routines');
                    if (showSelfCareManager) {
                      setShowSelfCareManager(false);
                      resetSelfCareDraftForm();
                    } else {
                      resetSelfCareDraftForm();
                      setShowSelfCareManager(true);
                    }
                  }}
                  title="Gerenciar rotinas"
                  className={
                    'w-9 h-9 rounded-full border flex items-center justify-center shrink-0 transition ' +
                    (showSelfCareManager
                      ? 'bg-emerald-500/20 border-emerald-500/45 text-emerald-300'
                      : 'bg-zinc-900/90 border-zinc-800 text-sky-300 hover:border-sky-500/40')
                  }
                >
                  <Settings className="w-4 h-4" />
                </button>
              </div>

              {/* 4 Icon Pill Tabs */}
              <div className="px-4 pb-3 grid grid-cols-4 gap-1.5 shrink-0">
                {[
                  { id: 'routines', label: 'Rotinas', Icon: ListChecks },
                  { id: 'products', label: 'Produtos', Icon: Package },
                  { id: 'stats', label: 'Estatísticas', Icon: BarChart3 },
                  { id: 'history', label: 'Histórico', Icon: History }
                ].map(({ id, label, Icon }) => {
                  const active = selfCareSubTab === id;
                  return (
                    <button
                      key={'sc_tab_' + id}
                      type="button"
                      onClick={() => {
                        setSelfCareMenuOpenId(null);
                        setSelfCareSubTab(id);
                      }}
                      className={
                        'py-2 px-1.5 rounded-full text-[10px] font-bold border flex items-center justify-center gap-1 apx-wrap leading-tight transition ' +
                        (active
                          ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-300 shadow-[0_0_14px_rgb(var(--c-emerald-500,16_185_129)/0.16)]'
                          : 'bg-zinc-900/80 border-zinc-800 text-zinc-400 hover:text-zinc-200')
                      }
                    >
                      <Icon className="w-3.5 h-3.5 shrink-0" />
                      <span className="apx-wrap leading-tight">{label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Scrollable Content */}
              <div className="flex-1 overflow-y-auto px-4 pb-8 space-y-4">
                {selfCareSubTab === 'routines' && (
                  <>
                    {/* Hero Card: Hoje (SVG Ring + Counters) */}
                    <section className="bg-gradient-to-br from-zinc-900/95 via-zinc-900/80 to-emerald-950/25 border border-emerald-500/20 rounded-3xl p-4 flex items-center gap-4 shadow-[0_0_24px_rgb(var(--c-emerald-500,16_185_129)/0.06)]">
                      <div className="relative w-24 h-24 shrink-0 flex items-center justify-center">
                        <svg className="w-24 h-24 -rotate-90" viewBox="0 0 96 96">
                          <defs>
                            <linearGradient id="scRingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                              <stop offset="0%" stopColor="rgb(var(--c-emerald-500, 16 185 129))" />
                              <stop offset="100%" stopColor="rgb(var(--c-emerald-400, 52 211 153))" />
                            </linearGradient>
                          </defs>
                          <circle
                            cx="48"
                            cy="48"
                            r={ringRadius}
                            fill="none"
                            stroke="rgb(var(--c-zinc-800, 39 39 42) / 0.9)"
                            strokeWidth="7"
                          />
                          <circle
                            cx="48"
                            cy="48"
                            r={ringRadius}
                            fill="none"
                            stroke="url(#scRingGrad)"
                            strokeWidth="7"
                            strokeLinecap="round"
                            strokeDasharray={ringCirc}
                            strokeDashoffset={ringOffset}
                            style={{ transition: 'stroke-dashoffset 0.5s ease' }}
                          />
                        </svg>
                        <div className="absolute inset-0 flex flex-col items-center justify-center">
                          <Sparkles className="w-3.5 h-3.5 text-emerald-400 mb-0.5" />
                          <span className="text-base font-extrabold text-zinc-100 tabular-nums leading-none">
                            {todayCompletionPct}%
                          </span>
                          <span className="text-[9px] text-zinc-400 mt-0.5">da rotina</span>
                        </div>
                      </div>

                      <div className="flex-1 min-w-0 border-l border-zinc-800/80 pl-3.5 space-y-2.5">
                        <div>
                          <h4 className="text-sm font-extrabold text-zinc-100 leading-tight">
                            Hoje
                          </h4>
                          <p className="text-[11px] text-zinc-400 tabular-nums mt-0.5">
                            {doneTodayCount} de {todayScheduled.length} rotinas concluídas
                          </p>
                        </div>

                        <div className="w-full h-1.5 bg-zinc-950 rounded-full overflow-hidden border border-zinc-800/70">
                          <div
                            className="h-full bg-gradient-to-r from-emerald-500 to-teal-300 rounded-full transition-all duration-500"
                            style={{ width: todayCompletionPct + '%' }}
                          />
                        </div>

                        <div className="grid grid-cols-3 gap-1.5 pt-1">
                          <div className="flex flex-col items-center text-center bg-zinc-950/60 border border-zinc-800/60 rounded-xl py-1.5 px-1">
                            <div className="flex items-center gap-1">
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                              <span className="text-xs font-extrabold text-zinc-100 tabular-nums leading-none">
                                {doneTodayCount}
                              </span>
                            </div>
                            <span className="text-[9px] text-zinc-400 mt-1 leading-none">
                              Concluída
                            </span>
                          </div>

                          <div className="flex flex-col items-center text-center bg-zinc-950/60 border border-zinc-800/60 rounded-xl py-1.5 px-1">
                            <div className="flex items-center gap-1">
                              <Clock className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                              <span className="text-xs font-extrabold text-zinc-100 tabular-nums leading-none">
                                {pendingNotLateCount}
                              </span>
                            </div>
                            <span className="text-[9px] text-zinc-400 mt-1 leading-none">
                              Pendente
                            </span>
                          </div>

                          <div className="flex flex-col items-center text-center bg-zinc-950/60 border border-zinc-800/60 rounded-xl py-1.5 px-1">
                            <div className="flex items-center gap-1">
                              <AlertCircle data-ouro className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                              <span className="text-xs font-extrabold text-zinc-100 tabular-nums leading-none">
                                {lateTodayCount}
                              </span>
                            </div>
                            <span className="text-[9px] text-zinc-400 mt-1 leading-none">
                              Atrasada
                            </span>
                          </div>
                        </div>
                      </div>
                    </section>

                    {/* Section: Minhas Rotinas */}
                    <section className="bg-zinc-900/60 border border-zinc-800/80 rounded-3xl p-4 space-y-3.5">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <Calendar className="w-4 h-4 text-emerald-400 shrink-0" />
                          <h4 className="text-sm font-extrabold text-zinc-100 apx-wrap">
                            Minhas rotinas
                          </h4>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            resetSelfCareDraftForm();
                            setShowSelfCareManager(true);
                          }}
                          className={
                            'px-3 py-1.5 rounded-full text-xs font-bold border transition shrink-0 ' +
                            (showSelfCareManager
                              ? 'bg-zinc-950 border-zinc-700 text-zinc-300 hover:text-zinc-100'
                              : 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300 hover:bg-emerald-500/25')
                          }
                        >
                          Nova rotina
                        </button>
                      </div>

                      <BottomSheet open={Boolean(showSelfCareManager)} onClose={() => { resetSelfCareDraftForm(); setShowSelfCareManager(false); }} title={editingSelfCareId ? 'Editar rotina' : 'Criar rotina'} zIndexClass="z-[70]">
                        <form
                          onSubmit={handleSaveSelfCareItem}
                          className="space-y-3.5"
                        >
                          <div>
                            <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 block mb-1.5">
                              Tipo de rotina
                            </span>
                            <div className="grid grid-cols-2 gap-1.5 bg-zinc-900 p-1 rounded-xl border border-zinc-800">
                              <button
                                type="button"
                                onClick={() => setSelfCarePeriodDraft('morning')}
                                className={
                                  'py-2 px-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition ' +
                                  (normalizeSelfCarePeriod(selfCarePeriodDraft) === 'morning'
                                    ? 'bg-amber-400/20 border border-amber-400/45 text-amber-300'
                                    : 'text-zinc-400 hover:text-zinc-200 border border-transparent')
                                }
                              >
                                <Sun className="w-3.5 h-3.5 shrink-0" />
                                <span>Rotina diurna</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => setSelfCarePeriodDraft('night')}
                                className={
                                  'py-2 px-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition ' +
                                  (normalizeSelfCarePeriod(selfCarePeriodDraft) === 'night'
                                    ? 'bg-violet-500/20 border border-violet-400/45 text-violet-300'
                                    : 'text-zinc-400 hover:text-zinc-200 border border-transparent')
                                }
                              >
                                <Moon className="w-3.5 h-3.5 shrink-0" />
                                <span>Rotina noturna</span>
                              </button>
                            </div>
                          </div>

                          <input
                            type="text"
                            maxLength={48}
                            value={selfCareTitleDraft}
                            onChange={(e) => setSelfCareTitleDraft(e.target.value)}
                            placeholder="Nome personalizado (opcional)"
                            className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-xs font-medium text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-emerald-500/60"
                          />

                          <div className="space-y-1.5">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 block">
                              Depois de quê? (opcional)
                            </span>
                            <input
                              type="text"
                              maxLength={48}
                              value={selfCareTriggerDraft}
                              onChange={(e) => setSelfCareTriggerDraft(e.target.value)}
                              placeholder="Ex: tomar café"
                              aria-label="Depois de quê"
                              className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-xs font-medium text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-emerald-500/60"
                            />
                            <div className="flex flex-wrap gap-1.5">
                              {[
                                'acordar',
                                'tomar café',
                                'almoçar',
                                'treinar',
                                'tomar banho',
                                'jantar',
                                ...(state.selfCareItems || []).filter((r) => r.id !== editingSelfCareId).map((r) => r.title)
                              ]
                                .filter((v, idx, all) => v && all.indexOf(v) === idx)
                                .slice(0, 10)
                                .map((cue) => (
                                  <button
                                    key={cue}
                                    type="button"
                                    onClick={() => setSelfCareTriggerDraft(cue)}
                                    className={
                                      'px-2.5 py-1 rounded-full border text-[11px] font-semibold ' +
                                      (selfCareTriggerDraft === cue
                                        ? 'bg-emerald-500 border-emerald-400 text-zinc-950'
                                        : 'bg-zinc-950 border-zinc-800 text-zinc-300')
                                    }
                                  >
                                    {cue}
                                  </button>
                                ))}
                            </div>
                          </div>

                          <div>
                            <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 block mb-1.5">
                              Categoria
                            </span>
                            <div className="grid grid-cols-4 gap-1 bg-zinc-900 p-1 rounded-xl border border-zinc-800">
                              {SELFCARE_CATEGORIES.map((cat) => (
                                <button
                                  key={'mod_cat_' + cat.id}
                                  type="button"
                                  onClick={() => setSelfCareCategoryDraft(cat.id)}
                                  className={
                                    'py-1.5 px-1 rounded-lg text-[10px] font-bold apx-wrap leading-tight transition ' +
                                    (selfCareCategoryDraft === cat.id
                                      ? 'bg-emerald-500 text-zinc-950'
                                      : 'text-zinc-400 hover:text-zinc-200')
                                  }
                                >
                                  {cat.label}
                                </button>
                              ))}
                            </div>
                          </div>

                          <div className="p-3 rounded-2xl bg-zinc-900/75 border border-zinc-800/80 space-y-2.5">
                            {(() => {
                              const validTime = /^([01]\d|2[0-3]):[0-5]\d$/.test(
                                String(selfCareTimeDraft || '').trim()
                              );
                              return (
                                <>
                                  <div className="flex items-center justify-between gap-2">
                                    <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                                      Horário (opcional)
                                    </span>
                                    {selfCareTimeDraft && (
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setSelfCareTimeDraft('');
                                          setSelfCareReminderDraft(false);
                                        }}
                                        className="text-[10px] font-semibold text-zinc-400 hover:text-zinc-200 transition"
                                      >
                                        Limpar
                                      </button>
                                    )}
                                  </div>

                                  <div className="relative w-full">
                                    <div className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2.5 text-xs font-bold text-zinc-100 tabular-nums flex items-center justify-between pointer-events-none">
                                      <div className="flex items-center gap-2">
                                        <Clock className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                                        <span className={validTime ? 'text-zinc-100' : 'text-zinc-400'}>
                                          {selfCareTimeDraft || '00:00'}
                                        </span>
                                      </div>
                                      <ChevronDown className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                                    </div>
                                    <PickerInput
                                      type="time"
                                      value={selfCareTimeDraft}
                                      onChange={(e) => {
                                        const val = e.target.value;
                                        setSelfCareTimeDraft(val);
                                        if (val) {
                                          setSelfCareReminderDraft(true);
                                        } else {
                                          setSelfCareReminderDraft(false);
                                        }
                                      }}
                                      style={{ colorScheme: 'dark' }}
                                      className="apx-time-input absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                                    />
                                  </div>

                                  <button
                                    type="button"
                                    onClick={async () => {
                                      if (!validTime) {
                                        triggerToast('Defina um horário para ativar o lembrete');
                                        return;
                                      }
                                      const nextVal = !selfCareReminderDraft;
                                      setSelfCareReminderDraft(nextVal);
                                      if (nextVal) {
                                        try {
                                          await requestNotificationPermissionOnDemand('selfcare_reminder');
                                        } catch (e) { logSoft('notif-permission', e); }
                                      }
                                    }}
                                    className="w-full py-2 px-3 rounded-xl bg-zinc-950 border border-zinc-800 flex items-center justify-between gap-2 text-left transition"
                                  >
                                    <div className="flex items-center gap-2 min-w-0">
                                      <Bell
                                        className={
                                          'w-3.5 h-3.5 shrink-0 ' +
                                          (selfCareReminderDraft && validTime
                                            ? 'text-emerald-400'
                                            : 'text-zinc-500')
                                        }
                                      />
                                      <span className="text-xs font-medium text-zinc-200 apx-wrap">
                                        Notificar no horário
                                      </span>
                                    </div>
                                    <span
                                      className={
                                        'w-5 h-5 rounded-lg border flex items-center justify-center shrink-0 transition ' +
                                        (selfCareReminderDraft && validTime
                                          ? 'bg-emerald-500 border-emerald-400 text-zinc-950'
                                          : 'bg-zinc-900 border-zinc-700 text-transparent')
                                      }
                                    >
                                      <Check className="w-3.5 h-3.5" />
                                    </span>
                                  </button>
                                </>
                              );
                            })()}
                          </div>

                          {/* Multi-product & steps builder */}
                          <div className="space-y-2.5 p-3 rounded-2xl bg-zinc-900/70 border border-zinc-800/80">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-300 whitespace-nowrap">
                                Produtos e etapas ({selfCareStepsListDraft.length})
                              </span>
                              <button
                                type="button"
                                onClick={() => {
                                  setSelfCareSubTab('products');
                                  setShowSelfCareProductForm(true);
                                }}
                                className="w-[88px] py-1.5 rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-xs font-bold text-emerald-300 hover:bg-emerald-500/25 text-center whitespace-nowrap shrink-0 transition"
                              >
                                Cadastrar
                              </button>
                            </div>

                            {selfCareStepsListDraft.length > 0 && (
                              <div className="space-y-1.5">
                                {selfCareStepsListDraft.map((st, idx) => {
                                  const linkedP = st.productId
                                    ? allProducts.find((p) => p.id === st.productId)
                                    : null;
                                  const typeObj =
                                    getSelfCareProductType(linkedP?.iconType || 'other');
                                  return (
                                    <div
                                      key={'draft_st_' + st.id + '_' + idx}
                                      className="p-2 rounded-xl bg-zinc-950 border border-zinc-800 flex items-center justify-between gap-2"
                                    >
                                      <div className="flex items-center gap-2 min-w-0 flex-1">
                                        <span className="text-[10px] font-extrabold text-zinc-500 tabular-nums w-3.5 shrink-0">
                                          {idx + 1}.
                                        </span>
                                        {linkedP ? (
                                          <span
                                            className={
                                              'w-6 h-6 rounded-lg border flex items-center justify-center shrink-0 ' +
                                              typeObj.badge
                                            }
                                          >
                                            {renderSelfCareProductIcon(linkedP.iconType, 'w-3.5 h-3.5')}
                                          </span>
                                        ) : (
                                          <span className="w-6 h-6 rounded-lg bg-zinc-900 border border-zinc-800 text-zinc-400 flex items-center justify-center shrink-0">
                                            <Check className="w-3 h-3" />
                                          </span>
                                        )}
                                        <span className="text-xs font-semibold text-zinc-100 apx-wrap">
                                          {st.label}
                                        </span>
                                      </div>

                                      <div className="flex items-center gap-1 shrink-0">
                                        {linkedP && (
                                          <input
                                            type="text"
                                            inputMode="decimal"
                                            maxLength={6}
                                          value={st.consumeAmount ?? ''}
                                            onChange={(e) => {
                                              const val = e.target.value;
                                              setSelfCareStepsListDraft((prev) =>
                                                prev.map((x, i2) =>
                                                  i2 === idx ? { ...x, consumeAmount: val } : x
                                                )
                                              );
                                            }}
                                            placeholder={linkedP.unit || 'ml'}
                                            title="Consumo por uso (opcional)"
                                            className="w-12 bg-zinc-900 border border-zinc-800 rounded-lg px-1.5 py-1 text-[10px] font-bold text-zinc-200 placeholder:text-zinc-500 text-center tabular-nums focus:outline-none focus:border-emerald-500"
                                          />
                                        )}
                                        <button
                                          type="button"
                                          disabled={idx === 0}
                                          onClick={() => {
                                            if (idx === 0) return;
                                            setSelfCareStepsListDraft((prev) => {
                                              const copy = [...prev];
                                              [copy[idx - 1], copy[idx]] = [copy[idx], copy[idx - 1]];
                                              return copy;
                                            });
                                          }}
                                          className="p-1 rounded-lg bg-zinc-900 border border-zinc-800 text-zinc-400 disabled:opacity-30"
                                          title="Subir etapa"
                                        >
                                          <ChevronUp className="w-3 h-3" />
                                        </button>
                                        <button
                                          type="button"
                                          disabled={idx === selfCareStepsListDraft.length - 1}
                                          onClick={() => {
                                            if (idx === selfCareStepsListDraft.length - 1) return;
                                            setSelfCareStepsListDraft((prev) => {
                                              const copy = [...prev];
                                              [copy[idx], copy[idx + 1]] = [copy[idx + 1], copy[idx]];
                                              return copy;
                                            });
                                          }}
                                          className="p-1 rounded-lg bg-zinc-900 border border-zinc-800 text-zinc-400 disabled:opacity-30"
                                          title="Descer etapa"
                                        >
                                          <ChevronDown className="w-3 h-3" />
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() =>
                                            setSelfCareStepsListDraft((prev) =>
                                              prev.filter((_, i2) => i2 !== idx)
                                            )
                                          }
                                          className="p-1 rounded-lg bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-rose-400"
                                          title="Remover etapa"
                                        >
                                          <X className="w-3 h-3" />
                                        </button>
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            )}

                            {allProducts.length > 0 && (
                              <div className="space-y-1.5">
                                <span className="text-[10px] text-zinc-400 block">
                                  Toque para adicionar produtos do inventário:
                                </span>
                                <div className="flex flex-wrap gap-1.5">
                                  {allProducts.map((prod) => {
                                    const alreadyAdded = selfCareStepsListDraft.some(
                                      (s) => s.productId === prod.id
                                    );
                                    const typeObj =
                                      getSelfCareProductType(prod.iconType || 'other');
                                    return (
                                      <button
                                        key={'pick_prod_' + prod.id}
                                        type="button"
                                        onClick={() => {
                                          if (selfCareStepsListDraft.length >= 12) {
                                            triggerToast('Limite de 12 etapas por rotina');
                                            return;
                                          }
                                          setSelfCareStepsListDraft((prev) => [
                                            ...prev,
                                            {
                                              id:
                                                'st_' +
                                                Date.now() +
                                                '_' +
                                                randSuffix(6),
                                              label: prod.name,
                                              productId: prod.id,
                                              consumeAmount: ''
                                            }
                                          ]);
                                        }}
                                        className={
                                          'px-2.5 py-1.5 rounded-xl border text-[11px] font-semibold flex items-center gap-1.5 transition ' +
                                          (alreadyAdded
                                            ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                                            : 'bg-zinc-950 border-zinc-800 text-zinc-200 hover:border-zinc-700')
                                        }
                                      >
                                        <span className={typeObj.badge.split(' ')[0]}>
                                          {renderSelfCareProductIcon(prod.iconType, 'w-3.5 h-3.5')}
                                        </span>
                                        <span className="apx-wrap max-w-[170px] text-left leading-tight">{prod.name}</span>
                                      </button>
                                    );
                                  })}
                                </div>
                              </div>
                            )}

                            <div className="flex items-center justify-between gap-2">
                              <input
                                type="text"
                                maxLength={48}
                                value={selfCareCustomStepDraft}
                                onChange={(e) => setSelfCareCustomStepDraft(e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') {
                                    e.preventDefault();
                                    const clean = String(selfCareCustomStepDraft || '').trim();
                                    if (!clean) return;
                                    if (selfCareStepsListDraft.length >= 12) {
                                      triggerToast('Limite de 12 etapas por rotina');
                                      return;
                                    }
                                    setSelfCareStepsListDraft((prev) => [
                                      ...prev,
                                      {
                                        id: 'st_' + Date.now() + '_c',
                                        label: clean,
                                        productId: '',
                                        consumeAmount: ''
                                      }
                                    ]);
                                    setSelfCareCustomStepDraft('');
                                  }
                                }}
                                placeholder="Etapa livre (ex: Lavar rosto)"
                                className="flex-1 min-w-0 bg-zinc-950 border border-zinc-800 rounded-xl px-2.5 py-1.5 text-xs text-zinc-200 placeholder:text-zinc-500 focus:outline-none focus:border-emerald-500/60"
                              />
                              <button
                                type="button"
                                onClick={() => {
                                  const clean = String(selfCareCustomStepDraft || '').trim();
                                  if (!clean) return;
                                  if (selfCareStepsListDraft.length >= 12) {
                                    triggerToast('Limite de 12 etapas por rotina');
                                    return;
                                  }
                                  setSelfCareStepsListDraft((prev) => [
                                    ...prev,
                                    {
                                      id: 'st_' + Date.now() + '_c',
                                      label: clean,
                                      productId: '',
                                      consumeAmount: ''
                                    }
                                  ]);
                                  setSelfCareCustomStepDraft('');
                                }}
                                className="w-[88px] py-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 border border-zinc-700/60 text-xs font-bold text-zinc-100 text-center whitespace-nowrap shrink-0 transition"
                              >
                                Adicionar
                              </button>
                            </div>
                          </div>

                          <div>
                            <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 block mb-1.5">
                              Frequência
                            </span>
                            <div className="grid grid-cols-3 gap-1.5 bg-zinc-900 p-1 rounded-xl border border-zinc-800">
                              {[
                                { id: 'daily', label: 'Diário' },
                                { id: 'weekly', label: 'Dias semana' },
                                { id: 'cycle', label: 'Ciclo ON/OFF' }
                              ].map((fq) => (
                                <button
                                  key={'mod_fq_' + fq.id}
                                  type="button"
                                  onClick={() => setSelfCareFreqTypeDraft(fq.id)}
                                  className={
                                    'py-1.5 rounded-lg text-[10px] font-bold transition ' +
                                    (selfCareFreqTypeDraft === fq.id
                                      ? 'bg-emerald-500 text-zinc-950'
                                      : 'text-zinc-400 hover:text-zinc-200')
                                  }
                                >
                                  {fq.label}
                                </button>
                              ))}
                            </div>
                          </div>

                          {selfCareFreqTypeDraft === 'weekly' && (
                            <div className="grid grid-cols-7 gap-1">
                              {DAYS_SHORT.map((dLabel, dIdx) => {
                                const activeDay = selfCareWeekDaysDraft.includes(dIdx);
                                return (
                                  <button
                                    key={'mod_wk_' + dIdx}
                                    type="button"
                                    onClick={() =>
                                      setSelfCareWeekDaysDraft((prev) =>
                                        prev.includes(dIdx)
                                          ? prev.filter((x) => x !== dIdx)
                                          : [...prev, dIdx]
                                      )
                                    }
                                    className={
                                      'py-1.5 rounded-lg text-[10px] font-bold border transition ' +
                                      (activeDay
                                        ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300'
                                        : 'bg-zinc-900 border-zinc-800 text-zinc-400')
                                    }
                                  >
                                    {dLabel}
                                  </button>
                                );
                              })}
                            </div>
                          )}

                          {selfCareFreqTypeDraft === 'cycle' && (
                            <div className="grid grid-cols-2 gap-2 bg-zinc-900/90 border border-zinc-800 rounded-2xl p-2.5">
                              <div>
                                <label className="text-[10px] text-zinc-400 block mb-1">Dias ON</label>
                                <input
                                  type="text"
                                  inputMode="numeric"
                                  maxLength={2}
                                  value={selfCareCycleOnDraft}
                                  onChange={(e) =>
                                    setSelfCareCycleOnDraft(sanitizeIntMax(e.target.value, 30, 2))
                                  }
                                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-2.5 py-1.5 text-xs font-bold text-zinc-100 tabular-nums"
                                />
                              </div>
                              <div>
                                <label className="text-[10px] text-zinc-400 block mb-1">Dias OFF</label>
                                <input
                                  type="text"
                                  inputMode="numeric"
                                  maxLength={2}
                                  value={selfCareCycleOffDraft}
                                  onChange={(e) =>
                                    setSelfCareCycleOffDraft(sanitizeIntMax(e.target.value, 30, 2))
                                  }
                                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-2.5 py-1.5 text-xs font-bold text-zinc-100 tabular-nums"
                                />
                              </div>
                              <div className="col-span-2">
                                <label className="text-[10px] text-zinc-400 block mb-1">Início</label>
                                <div className="relative flex items-center justify-between gap-2 w-full bg-zinc-950 border border-zinc-800 rounded-xl px-2.5 py-1.5">
                                  <span className={'text-xs font-bold tabular-nums ' + (selfCareCycleStartDraft ? 'text-zinc-100' : 'text-zinc-400')}>
                                    {selfCareCycleStartDraft ? selfCareCycleStartDraft.split('-').reverse().join('/') : 'Selecionar data'}
                                  </span>
                                  <Calendar className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                                  <PickerInput
                                    type="date"
                                    value={selfCareCycleStartDraft}
                                    onChange={(e) => setSelfCareCycleStartDraft(e.target.value)}
                                    aria-label="Início do ciclo"
                                    style={{ colorScheme: 'dark' }}
                                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                                  />
                                </div>
                              </div>
                              <div className="col-span-2 pt-1.5 border-t border-zinc-800/70">
                                <span className="text-[10px] font-semibold text-zinc-400 block mb-1.5">Prévia</span>
                                <div className="grid grid-cols-4 gap-1.5">
                                  {[0, 1, 2, 3].map((offset) => {
                                    const d = new Date();
                                    d.setDate(d.getDate() + offset);
                                    const dk = getTodayKey(d);
                                    const dayLabel =
                                      offset === 0 ? 'Hoje' : offset === 1 ? 'Amanhã' : `+${offset}d`;
                                    const sim = evaluateSelfCareItemForDate(
                                      {
                                        active: true,
                                        freqType: 'cycle',
                                        cycleOnDays: selfCareCycleOnDraft,
                                        cycleOffDays: selfCareCycleOffDraft,
                                        cycleStartDate: selfCareCycleStartDraft
                                      },
                                      dk
                                    );
                                    return (
                                      <div
                                        key={'mod_sim_' + offset}
                                        className={
                                          'flex flex-col items-center justify-center py-1 rounded-lg border text-center whitespace-nowrap ' +
                                          (sim.isScheduled
                                            ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300'
                                            : 'bg-zinc-950 border-zinc-800 text-zinc-400')
                                        }
                                      >
                                        <span className="text-[9px] font-semibold leading-tight opacity-80">{dayLabel}</span>
                                        <span className="text-[11px] font-bold leading-tight tabular-nums">{sim.isScheduled ? 'ON' : 'OFF'}</span>
                                      </div>
                                    );
                                  })}
                                </div>
                              </div>
                            </div>
                          )}

                          <input
                            type="text"
                            maxLength={80}
                            value={selfCareNoteDraft}
                            onChange={(e) => setSelfCareNoteDraft(e.target.value)}
                            placeholder="Observação rápida (opcional)"
                            className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-zinc-200 placeholder:text-zinc-500"
                          />

                          <button
                            type="button"
                            onClick={() => setSelfCarePausedDraft((prev) => !prev)}
                            className="w-full py-2 px-3 rounded-xl bg-zinc-900 border border-zinc-800 flex items-center justify-between gap-2 text-left transition"
                          >
                            <span className="text-xs font-medium text-zinc-200">
                              Pausar rotina temporariamente
                            </span>
                            <span
                              className={
                                'w-5 h-5 rounded-lg border flex items-center justify-center shrink-0 transition ' +
                                (selfCarePausedDraft
                                  ? 'bg-emerald-500 border-emerald-400 text-zinc-950'
                                  : 'bg-zinc-950 border-zinc-700 text-transparent')
                              }
                            >
                              <Check className="w-3.5 h-3.5" />
                            </span>
                          </button>

                          <button
                            type="submit"
                            className="w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-extrabold text-xs transition"
                          >
                            {editingSelfCareId ? 'Salvar alterações' : 'Salvar rotina'}
                          </button>
                        </form>
                      </BottomSheet>

                      {!showSelfCareManager && allRoutines.length > 0 && (
                        <div className="grid grid-cols-5 gap-1">
                          {[
                            { id: 'all', label: 'Tudo' },
                            ...SELFCARE_CATEGORIES.map((c) => ({ id: c.id, label: c.label }))
                          ].map((cat) => (
                            <button
                              key={'sc_mod_cat_' + cat.id}
                              type="button"
                              onClick={() => setSelfCareCategoryFilter(cat.id)}
                              className={
                                'py-1.5 px-1 rounded-full text-[10px] font-bold border apx-wrap leading-tight text-center transition ' +
                                (selfCareCategoryFilter === cat.id
                                  ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                                  : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-zinc-200')
                              }
                            >
                              {cat.label}
                            </button>
                          ))}
                        </div>
                      )}

                      {filteredRoutines.length === 0 ? (
                        !showSelfCareManager && (
                          <div className="p-4 rounded-2xl bg-zinc-950/70 border border-zinc-800/70 text-center space-y-1.5">
                            <p className="text-xs font-semibold text-zinc-300">
                              {allRoutines.length === 0
                                ? 'Nenhuma rotina cadastrada'
                                : 'Nenhuma rotina ativa hoje neste filtro'}
                            </p>
                            <p className="text-[11px] text-zinc-500">
                              {allRoutines.length === 0
                                ? 'Toque em "Nova rotina" para criar sua rotina diurna ou noturna.'
                                : 'Altere o filtro acima ou adicione uma nova rotina.'}
                            </p>
                          </div>
                        )
                      ) : (
                        <div className="space-y-3">
                          {filteredRoutines.map(({ item, evalInfo, isDone, isLate }) => {
                            const catObj =
                              SELFCARE_CATEGORIES.find((c) => c.id === item.category) ||
                              SELFCARE_CATEGORIES[0];
                            const normPer = normalizeSelfCarePeriod(item.period);
                            const periodObj =
                              SELFCARE_PERIODS.find((p) => p.id === normPer) ||
                              SELFCARE_PERIODS[0];
                            const steps = normalizeSelfCareSteps(item, allProducts);
                            const checkedSteps = Array.isArray(dayStepMap[item.id])
                              ? dayStepMap[item.id]
                              : [];
                            const freqLabel =
                              item.freqType === 'daily'
                                ? 'Diariamente'
                                : item.freqType === 'weekly'
                                ? (Array.isArray(item.weekDays) ? item.weekDays : [])
                                    .map((d) => DAYS_SHORT[d])
                                    .join(', ')
                                : `Ciclo ${item.cycleOnDays || 1}d ON / ${item.cycleOffDays || 2}d OFF`;
                            const startShort = formatShortBrDate(
                              item.cycleStartDate || item.createdDate || todayKey
                            );
                            const isMenuOpen = selfCareMenuOpenId === item.id;

                            return (
                              <div
                                key={'sc_rcard_' + item.id}
                                id={'sc-routine-' + item.id}
                                className={
                                  'p-3.5 rounded-2xl border space-y-3 transition ' +
                                  (isDone
                                    ? 'bg-zinc-950/90 border-emerald-500/30'
                                    : 'bg-zinc-950/80 border-zinc-800/80')
                                }
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <div className="flex items-center gap-2.5 min-w-0">
                                    <div
                                      className={
                                        'w-10 h-10 rounded-full border flex items-center justify-center shrink-0 ' +
                                        (item.period === 'morning'
                                          ? 'bg-amber-500/15 border-amber-500/35 text-amber-400'
                                          : item.period === 'night'
                                          ? 'bg-violet-500/15 border-violet-500/35 text-violet-400'
                                          : 'bg-emerald-500/15 border-emerald-500/35 text-emerald-400')
                                      }
                                    >
                                      {item.period === 'morning' ? (
                                        <Sun className="w-5 h-5" />
                                      ) : item.period === 'night' ? (
                                        <Moon className="w-5 h-5" />
                                      ) : (
                                        <Sparkles className="w-5 h-5" />
                                      )}
                                    </div>
                                    <div className="min-w-0">
                                      <p className="text-sm font-bold text-zinc-100 apx-wrap">
                                        {item.title}
                                      </p>
                                      <p className="text-[11px] text-zinc-400 apx-wrap">
                                        {catObj.label} • {periodObj.label}
                                        {item.freqType === 'cycle' ? ` • ${evalInfo.statusLabel}` : ''}
                                      </p>
                                    </div>
                                  </div>

                                  <div className="flex items-center gap-1.5 shrink-0">
                                    <button data-ouro
                                      type="button"
                                      onClick={() => handleToggleSelfCareDoneToday(item.id)}
                                      className={
                                        'px-2.5 py-1 rounded-full text-[11px] font-bold border flex items-center gap-1.5 transition ' +
                                        (isDone
                                          ? 'bg-emerald-500/15 border-emerald-500/45 text-emerald-300'
                                          : isLate
                                          ? 'bg-rose-500/15 border-rose-500/40 text-rose-300'
                                          : 'bg-zinc-900 border-zinc-700 text-zinc-200 hover:border-emerald-500/40')
                                      }
                                    >
                                      <span
                                        className={
                                          'w-4 h-4 rounded-full border flex items-center justify-center shrink-0 transition ' +
                                          (isDone
                                            ? 'bg-emerald-500 border-emerald-400 text-zinc-950'
                                            : 'bg-zinc-950 border-zinc-600 text-transparent')
                                        }
                                      >
                                        <Check className="w-2.5 h-2.5" />
                                      </span>
                                      <span>
                                        {isDone ? 'Concluída' : isLate ? 'Atrasada' : 'Concluir'}
                                      </span>
                                    </button>

                                    <button
                                      type="button"
                                      onClick={() =>
                                        setSelfCareMenuOpenId(isMenuOpen ? null : item.id)
                                      }
                                      className="p-1 rounded-lg text-zinc-400 hover:text-zinc-100 transition"
                                      title="Opções"
                                    >
                                      <MoreVertical className="w-4 h-4" />
                                    </button>
                                  </div>
                                </div>

                                {isMenuOpen && (
                                  <div className="flex items-center justify-end gap-2 pt-1">
                                    <button
                                      type="button"
                                      onClick={() => handleEditSelfCareItem(item)}
                                      className="px-2.5 py-1 rounded-lg bg-zinc-900 border border-zinc-800 text-[11px] font-semibold text-emerald-400"
                                    >
                                      Editar
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setSelfCareMenuOpenId(null);
                                        handleDeleteSelfCareItem(item.id);
                                      }}
                                      className="px-2.5 py-1 rounded-lg bg-zinc-900 border border-zinc-800 text-[11px] font-semibold text-rose-400"
                                    >
                                      Remover
                                    </button>
                                  </div>
                                )}

                                {steps.length === 0 && allProducts.length > 0 && (
                                  <div className="pt-2 border-t border-zinc-800/70 flex items-center justify-between gap-2">
                                    <span className="text-[11px] text-zinc-500">
                                      Nenhum produto vinculado a esta rotina
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() => handleEditSelfCareItem(item)}
                                      className="px-2.5 py-1 rounded-full bg-zinc-900 border border-zinc-700 text-[10px] font-bold text-emerald-300 hover:border-emerald-500/40 whitespace-nowrap shrink-0 transition"
                                    >
                                      Vincular produtos
                                    </button>
                                  </div>
                                )}

                                {steps.length > 0 && (
                                  <div className="flex flex-wrap gap-2 pt-2 border-t border-zinc-800/70">
                                    {steps.map((stObj, sIdx) => {
                                      const stDone = isDone || checkedSteps.includes(sIdx);
                                      const linkedProd = stObj.productId
                                        ? allProducts.find((p) => p.id === stObj.productId)
                                        : null;
                                      const typeObj = linkedProd
                                        ? getSelfCareProductType(linkedProd.iconType || 'other')
                                        : null;
                                      return (
                                        <button
                                          key={'st_' + item.id + '_' + sIdx}
                                          type="button"
                                          onClick={() => handleToggleSelfCareStepToday(item, sIdx)}
                                          className={
                                            'flex items-center gap-1.5 text-left py-1 px-2 rounded-full border transition ' +
                                            (stDone
                                              ? 'bg-emerald-500/10 border-emerald-500/35'
                                              : 'bg-zinc-900/70 border-zinc-800 hover:border-zinc-700')
                                          }
                                        >
                                          <span
                                            className={
                                              'w-4 h-4 rounded-full border flex items-center justify-center shrink-0 transition ' +
                                              (stDone
                                                ? 'bg-emerald-500/25 border-emerald-400 text-emerald-300'
                                                : 'bg-zinc-950 border-zinc-700 text-transparent')
                                            }
                                          >
                                            <Check className="w-2.5 h-2.5" />
                                          </span>
                                          {linkedProd && typeObj && (
                                            <span className={typeObj.badge.split(' ')[0] + ' shrink-0'}>
                                              {renderSelfCareProductIcon(linkedProd.iconType, 'w-3 h-3')}
                                            </span>
                                          )}
                                          <span
                                            className={
                                              'text-[11px] font-medium ' +
                                              (stDone ? 'text-zinc-100' : 'text-zinc-400')
                                            }
                                          >
                                            {stObj.label}
                                          </span>
                                        </button>
                                      );
                                    })}
                                  </div>
                                )}

                                {item.trigger && (
                                  <p className="text-[11px] text-emerald-300 apx-wrap">Depois de {item.trigger}</p>
                                )}

                                <div className="flex items-center justify-between gap-2 pt-2 border-t border-zinc-800/70 text-[10px] text-zinc-400">
                                  <span className="flex items-center gap-1 tabular-nums">
                                    {item.time && item.reminderEnabled ? (
                                      <Bell className="w-3 h-3 text-emerald-400" />
                                    ) : (
                                      <Clock className="w-3 h-3 text-zinc-500" />
                                    )}
                                    <span>{item.time || periodObj.label}</span>
                                  </span>
                                  <span className="flex items-center gap-1 apx-wrap">
                                    <Repeat className="w-3 h-3 text-zinc-500 shrink-0" />
                                    <span className="apx-wrap">{freqLabel}</span>
                                  </span>
                                  {startShort && (
                                    <span className="flex items-center gap-1 tabular-nums shrink-0">
                                      <Calendar className="w-3 h-3 text-zinc-500" />
                                      <span>Início: {startShort}</span>
                                    </span>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}

                      {todayPausedOrOff.length > 0 && (
                        <div className="pt-1 flex flex-wrap items-center gap-1.5">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                            Pausa hoje:
                          </span>
                          {todayPausedOrOff.map(({ item, evalInfo }) => (
                            <button
                              key={'mod_rest_' + item.id}
                              type="button"
                              onClick={() => handleEditSelfCareItem(item)}
                              className="px-2 py-0.5 rounded-lg bg-zinc-950 border border-zinc-800 text-[10px] text-zinc-400 hover:text-zinc-200"
                            >
                              {item.title} ({evalInfo.statusLabel})
                            </button>
                          ))}
                        </div>
                      )}
                    </section>

                    {/* Section: Próximas Rotinas */}
                    {nextUpcoming && (() => {
                      const uItem = nextUpcoming.item;
                      const uCat =
                        SELFCARE_CATEGORIES.find((c) => c.id === uItem.category) ||
                        SELFCARE_CATEGORIES[0];
                      const uPeriod =
                        SELFCARE_PERIODS.find((p) => p.id === uItem.period) ||
                        SELFCARE_PERIODS[0];
                      const uNorm = normalizeSelfCareSteps(uItem, allProducts);
                      const uSteps = uNorm.length > 0 ? uNorm : [{ id: 'u0', label: uItem.title }];
                      const uChecked = Array.isArray(dayStepMap[uItem.id]) ? dayStepMap[uItem.id] : [];

                      return (
                        <section className="bg-zinc-900/60 border border-zinc-800/80 rounded-3xl p-4 space-y-3">
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2 min-w-0">
                              <Bell className="w-4 h-4 text-emerald-400 shrink-0" />
                              <h4 className="text-sm font-extrabold text-zinc-100 apx-wrap">
                                Próximas rotinas
                              </h4>
                              <span className="px-2 py-0.5 rounded-full bg-sky-500/15 border border-sky-500/30 text-[10px] font-bold text-sky-300 tabular-nums shrink-0">
                                {upcomingPending.length}
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() => setShowUpcomingSelfCare((prev) => !prev)}
                              className="px-3 py-1 rounded-full bg-zinc-950 border border-zinc-800 text-[11px] font-bold text-zinc-300 hover:text-zinc-100 transition shrink-0"
                            >
                              <span className="inline-flex items-center gap-1">
                                <span>Ver</span>
                                <ChevronDown className={'w-3 h-3 transition-transform ' + (showUpcomingSelfCare ? 'rotate-180' : '')} />
                              </span>
                            </button>
                          </div>

                          {showUpcomingSelfCare && (
                          <div className="p-3.5 rounded-2xl bg-zinc-950/85 border border-zinc-800/80 space-y-3">
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex items-center gap-2.5 min-w-0">
                                <div
                                  className={
                                    'w-10 h-10 rounded-full border flex items-center justify-center shrink-0 ' +
                                    (uItem.period === 'night'
                                      ? 'bg-violet-500/15 border-violet-500/35 text-violet-400'
                                      : uItem.period === 'morning'
                                      ? 'bg-amber-500/15 border-amber-500/35 text-amber-400'
                                      : 'bg-emerald-500/15 border-emerald-500/35 text-emerald-400')
                                  }
                                >
                                  {uItem.period === 'night' ? (
                                    <Moon className="w-5 h-5" />
                                  ) : uItem.period === 'morning' ? (
                                    <Sun className="w-5 h-5" />
                                  ) : (
                                    <Sparkles className="w-5 h-5" />
                                  )}
                                </div>
                                <div className="min-w-0">
                                  <p className="text-sm font-bold text-zinc-100 apx-wrap">
                                    {uItem.title}
                                  </p>
                                  <p className="text-[11px] text-zinc-400 apx-wrap">
                                    {uCat.label} • {uPeriod.label}
                                  </p>
                                </div>
                              </div>

                              <div className="text-right shrink-0">
                                <p className="text-[11px] font-semibold text-zinc-200 tabular-nums">
                                  Hoje{uItem.time ? ` • ${uItem.time}` : ''}
                                </p>
                                <span className="inline-block mt-1 px-2 py-0.5 rounded-full bg-violet-500/15 border border-violet-500/35 text-[10px] font-bold text-violet-300">
                                  {nextUpcoming.isLate ? 'Atrasada' : 'Em breve'}
                                </span>
                              </div>
                            </div>

                            <div className="flex items-center justify-between gap-2 pt-1">
                              <div className="flex items-center gap-1 flex-1 min-w-0 overflow-hidden">
                                {uSteps.slice(0, 4).map((_, idx) => {
                                  const stepDone = uChecked.includes(idx);
                                  return (
                                    <React.Fragment key={'up_trk_' + idx}>
                                      <span
                                        className={
                                          'w-6 h-6 rounded-full border text-[10px] font-bold flex items-center justify-center shrink-0 tabular-nums ' +
                                          (stepDone
                                            ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300'
                                            : 'bg-zinc-900 border-zinc-700 text-zinc-400')
                                        }
                                      >
                                        {idx + 1}
                                      </span>
                                      {idx < Math.min(uSteps.length, 4) - 1 && (
                                        <span className="h-[1px] flex-1 bg-zinc-800 min-w-[8px]" />
                                      )}
                                    </React.Fragment>
                                  );
                                })}
                              </div>

                              <button
                                type="button"
                                onClick={() => handleToggleSelfCareDoneToday(uItem.id)}
                                className="px-3 py-1.5 rounded-full bg-violet-500/15 hover:bg-violet-500/25 border border-violet-500/35 text-violet-200 text-[11px] font-bold flex items-center gap-1 shrink-0 transition"
                              >
                                <Play className="w-3 h-3" />
                                <span>Concluir</span>
                              </button>
                            </div>
                          </div>
                          )}
                        </section>
                      );
                    })()}

                    {/* Section: Produtos Associados (2-column grid) */}
                    <section className="bg-zinc-900/60 border border-zinc-800/80 rounded-3xl p-4 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <Package className="w-4 h-4 text-sky-400" />
                          <h4 className="text-sm font-extrabold text-zinc-100">
                            Produtos associados
                          </h4>
                        </div>
                        <button
                          type="button"
                          onClick={() => setSelfCareSubTab('products')}
                          className="text-xs font-bold text-sky-300 hover:underline"
                        >
                          Ver todos
                        </button>
                      </div>

                      {associatedProducts.length === 0 ? (
                        <button
                          type="button"
                          onClick={() => {
                            setSelfCareSubTab('products');
                            setShowSelfCareProductForm(true);
                          }}
                          className="w-full p-3.5 rounded-2xl bg-zinc-950/70 border border-dashed border-zinc-800 text-xs text-zinc-400 hover:text-zinc-200 hover:border-zinc-700 transition"
                        >
                          Cadastre seus produtos de skincare ou capilar para acompanhar estoque e validade.
                        </button>
                      ) : (
                        <div className="grid grid-cols-2 gap-2.5">
                          {associatedProducts.map((prod) => {
                            const info = getProductAlertInfo(prod, todayKey);
                            const initQty = Math.max(Number(prod.initialQuantity) || 0, Number(prod.quantity) || 0, 1);
                            const stockPct = Math.min(100, Math.max(8, Math.round(((Number(prod.quantity) || 0) / initQty) * 100)));
                            const hasRose = info.alerts.some((a) => a.tone === 'rose');
                            const hasAmber = info.alerts.some((a) => a.tone === 'amber');
                            const barColor = hasRose
                              ? 'bg-rose-500'
                              : hasAmber
                              ? 'bg-amber-400'
                              : 'bg-emerald-400';
                            const subText =
                              info.alerts[0]?.label ||
                              `${Number(prod.quantity) || 0} ${prod.unit || 'ml'}`;

                            return (
                              <button
                                key={'assoc_p_' + prod.id}
                                type="button"
                                onClick={() => setSelfCareSubTab('products')}
                                className="p-3 rounded-2xl bg-zinc-950/85 border border-zinc-800/80 hover:border-zinc-700 text-left space-y-2 transition"
                              >
                                <div className="flex items-center gap-2 min-w-0">
                                  <div
                                    className={
                                      'w-8 h-8 rounded-xl border flex items-center justify-center shrink-0 ' +
                                      (
                                        getSelfCareProductType(prod.iconType || 'other')
                                      ).badge
                                    }
                                  >
                                    {renderSelfCareProductIcon(prod.iconType, 'w-4 h-4')}
                                  </div>
                                  <div className="min-w-0">
                                    <p className="text-xs font-bold text-zinc-100 apx-wrap">
                                      {prod.name}
                                    </p>
                                    <p className="text-[10px] text-zinc-400 apx-wrap tabular-nums">
                                      {subText}
                                    </p>
                                  </div>
                                </div>
                                <div className="w-full h-1.5 bg-zinc-900 rounded-full overflow-hidden">
                                  <div
                                    className={'h-full rounded-full ' + barColor}
                                    style={{ width: stockPct + '%' }}
                                  />
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </section>

                    {/* Section: Cuidados pessoais (cabelo, barba, sobrancelha...) */}
                    <div id="section-groom"><SelfCareGroomCard
                      state={state}
                      triggerToast={triggerToast}
                      onSave={handleSaveSelfCareGroomItem}
                      onDelete={handleDeleteSelfCareGroomItem}
                      onToggleDone={handleToggleSelfCareGroomDoneToday}
                    /></div>
                  </>
                )}

                {selfCareSubTab === 'products' && (
                  <div className="space-y-4">
                    <div className="grid grid-cols-5 gap-1">
                      {[
                        { id: 'all', label: 'Tudo' },
                        ...SELFCARE_CATEGORIES.map((c) => ({ id: c.id, label: c.label }))
                      ].map((cat) => (
                        <button
                          key={'sc_p_cat_' + cat.id}
                          type="button"
                          onClick={() => setSelfCareCategoryFilter(cat.id)}
                          className={
                            'py-1.5 px-1 rounded-full text-[10px] font-bold border apx-wrap leading-tight text-center transition ' +
                            (selfCareCategoryFilter === cat.id
                              ? 'bg-sky-500/15 border-sky-500/40 text-sky-300'
                              : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-zinc-200')
                          }
                        >
                          {cat.label}
                        </button>
                      ))}
                    </div>

                    <section className="bg-zinc-900/60 border border-zinc-800/70 rounded-3xl p-4 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <h4 className="text-xs font-extrabold text-zinc-100">
                            Inventário de produtos ({allProducts.length})
                          </h4>
                          <p className="text-[10px] text-zinc-400">
                            Estoque, validade/PAO e vínculo com rotinas
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            resetSelfCareProductForm();
                            setShowSelfCareProductForm(true);
                          }}
                          className="px-3 py-1.5 rounded-full bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 text-xs font-bold transition"
                        >
                          Novo produto
                        </button>
                      </div>

                      <BottomSheet open={Boolean(showSelfCareProductForm)} onClose={() => { resetSelfCareProductForm(); setShowSelfCareProductForm(false); }} title={editingSelfCareProductId ? 'Editar produto' : 'Novo produto'} subtitle="Estoque, validade/PAO e vínculo com rotinas" zIndexClass="z-[70]">
                        <form
                          onSubmit={handleSaveSelfCareProduct}
                          className="space-y-2.5"
                        >
                          <input
                            type="text"
                            maxLength={50}
                            value={scProdNameDraft}
                            onChange={(e) => setScProdNameDraft(e.target.value)}
                            placeholder="Nome do produto (ex: Protetor Solar FPS 60)"
                            className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-xs font-semibold text-zinc-100 focus:outline-none focus:border-emerald-500"
                          />
                          <input
                            type="text"
                            maxLength={36}
                            value={scProdBrandDraft}
                            onChange={(e) => setScProdBrandDraft(e.target.value)}
                            placeholder="Marca (opcional)"
                            className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-zinc-200 focus:outline-none focus:border-emerald-500"
                          />

                          <div>
                            <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 block mb-1.5">
                              Categoria
                            </span>
                            <div className="grid grid-cols-4 gap-1 bg-zinc-950 p-1 rounded-xl border border-zinc-800">
                              {SELFCARE_CATEGORIES.map((c) => (
                                <button
                                  key={'pcat_' + c.id}
                                  type="button"
                                  onClick={() => {
                                    setScProdCatDraft(c.id);
                                    const options = getSelfCareProductTypesForCategory(c.id);
                                    if (!options.some((t) => t.id === scProdIconTypeDraft)) {
                                      setScProdIconTypeDraft(options[0].id);
                                    }
                                  }}
                                  className={
                                    'py-1.5 px-1 rounded-lg text-[10px] font-bold apx-wrap leading-tight transition ' +
                                    (scProdCatDraft === c.id
                                      ? 'bg-emerald-500 text-zinc-950'
                                      : 'text-zinc-400 hover:text-zinc-200')
                                  }
                                >
                                  {c.label}
                                </button>
                              ))}
                            </div>
                          </div>

                          <div>
                            <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 block mb-1.5">
                              Símbolo do produto
                            </span>
                            <div className="grid grid-cols-3 gap-1.5">
                              {getSelfCareProductTypesForCategory(scProdCatDraft, scProdIconTypeDraft).map((tp) => {
                                const selected = scProdIconTypeDraft === tp.id;
                                return (
                                  <button
                                    key={'ptype_' + tp.id}
                                    type="button"
                                    onClick={() => setScProdIconTypeDraft(tp.id)}
                                    className={
                                      'py-2 px-2 rounded-xl border text-[11px] font-bold flex items-center justify-center gap-1.5 transition ' +
                                      (selected
                                        ? tp.badge
                                        : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-zinc-200')
                                    }
                                  >
                                    {renderSelfCareProductIcon(tp.id, 'w-3.5 h-3.5 shrink-0')}
                                    <span className="apx-wrap leading-tight text-center">{tp.label}</span>
                                  </button>
                                );
                              })}
                            </div>
                          </div>

                          <div className="grid grid-cols-3 gap-2">
                            <div>
                              <label className="text-[10px] text-zinc-400 block mb-1">Quantidade</label>
                              <input
                                type="text"
                                inputMode="decimal"
                                maxLength={6}
                          value={scProdQtyDraft}
                                onChange={(e) => setScProdQtyDraft(e.target.value)}
                                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-2.5 py-1.5 text-xs font-bold text-zinc-100 tabular-nums"
                              />
                            </div>
                            <div>
                              <label className="text-[10px] text-zinc-400 block mb-1">Unidade</label>
                              <input
                                type="text"
                                maxLength={10}
                                value={scProdUnitDraft}
                                onChange={(e) => setScProdUnitDraft(e.target.value)}
                                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-2.5 py-1.5 text-xs text-zinc-200"
                              />
                            </div>
                            <div>
                              <label className="text-[10px] text-zinc-400 block mb-1">Alerta baixo</label>
                              <input
                                type="text"
                                inputMode="decimal"
                                maxLength={6}
                          value={scProdMinQtyDraft}
                                onChange={(e) => setScProdMinQtyDraft(e.target.value)}
                                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-2.5 py-1.5 text-xs font-bold text-zinc-100 tabular-nums"
                              />
                            </div>
                          </div>

                          <div className="grid grid-cols-3 gap-2">
                            <div>
                              <label className="text-[10px] text-zinc-400 block mb-1">Abertura</label>
                              <div className="bg-zinc-950 border border-zinc-800 focus-within:border-emerald-500 rounded-xl px-2 py-1.5 flex items-center gap-1">
                                <input
                                  type="text"
                                  inputMode="numeric"
                                  maxLength={10}
                                  value={scProdOpenedDraft}
                                  onChange={(e) =>
                                    setScProdOpenedDraft(applyGenericDateMask(e.target.value))
                                  }
                                  placeholder="DD/MM/AAAA"
                                  className="w-full bg-transparent text-[11px] font-semibold text-zinc-100 placeholder:text-zinc-600 tabular-nums focus:outline-none"
                                />
                              </div>
                            </div>
                            <div>
                              <label className="text-[10px] text-zinc-400 block mb-1">Validade</label>
                              <div className="bg-zinc-950 border border-zinc-800 focus-within:border-emerald-500 rounded-xl px-2 py-1.5 flex items-center gap-1">
                                <input
                                  type="text"
                                  inputMode="numeric"
                                  maxLength={10}
                                  value={scProdExpiryDraft}
                                  onChange={(e) =>
                                    setScProdExpiryDraft(applyGenericDateMask(e.target.value))
                                  }
                                  placeholder="DD/MM/AAAA"
                                  className="w-full bg-transparent text-[11px] font-semibold text-zinc-100 placeholder:text-zinc-600 tabular-nums focus:outline-none"
                                />
                              </div>
                            </div>
                            <div>
                              <label className="text-[10px] text-zinc-400 block mb-1">PAO (meses)</label>
                              <input
                                type="text"
                                inputMode="numeric"
                                maxLength={2}
                                value={scProdPaoDraft}
                                onChange={(e) =>
                                  setScProdPaoDraft(sanitizeIntMax(e.target.value, 60, 2))
                                }
                                placeholder="Ex: 6"
                                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-2.5 py-1.5 text-xs font-bold text-zinc-100 tabular-nums focus:outline-none focus:border-emerald-500"
                              />
                            </div>
                          </div>

                          <div className="grid grid-cols-2 gap-2">
                            <input
                              type="text"
                              inputMode="decimal"
                              maxLength={10}
                        value={scProdPriceDraft}
                              onChange={(e) => setScProdPriceDraft(e.target.value)}
                              placeholder="Preço pago (R$)"
                              className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-zinc-200 tabular-nums"
                            />
                            <input
                              type="text"
                              maxLength={90}
                              value={scProdNoteDraft}
                              onChange={(e) => setScProdNoteDraft(e.target.value)}
                              placeholder="Observação"
                              className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-zinc-200"
                            />
                          </div>

                          <div className="space-y-1.5">
                            <button
                              type="button"
                              onClick={() => setScProdAddToFinanceDraft((prev) => !prev)}
                              className={
                                'w-full px-3 py-2 rounded-xl border flex items-center justify-between gap-2 text-left transition ' +
                                (scProdAddToFinanceDraft
                                  ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-200'
                                  : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-zinc-200')
                              }
                            >
                              <div className="min-w-0">
                                <span className="text-[11px] font-bold block">Lançar gasto em Finanças</span>
                                <span className="text-[10px] text-zinc-500 block">
                                  {scProdAddToFinanceDraft
                                    ? scProdFinanceRecurringDraft
                                      ? 'Despesa mensal recorrente'
                                      : 'Despesa avulsa na data de hoje'
                                    : 'Opcional: escolha avulsa ou mensal ao ativar'}
                                </span>
                              </div>
                              <span
                                className={
                                  'w-4 h-4 rounded-md border flex items-center justify-center shrink-0 ' +
                                  (scProdAddToFinanceDraft
                                    ? 'bg-emerald-400 border-emerald-300 text-zinc-950'
                                    : 'bg-zinc-900 border-zinc-700 text-transparent')
                                }
                              >
                                <Check className="w-3 h-3" />
                              </span>
                            </button>

                            {scProdAddToFinanceDraft && (
                              <div className="grid grid-cols-2 gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => setScProdFinanceRecurringDraft(false)}
                                  className={
                                    'py-1.5 px-2.5 rounded-xl border text-[11px] font-bold transition ' +
                                    (!scProdFinanceRecurringDraft
                                      ? 'bg-emerald-500/20 border-emerald-500/45 text-emerald-300'
                                      : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-zinc-200')
                                  }
                                >
                                  Avulsa (hoje)
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setScProdFinanceRecurringDraft(true)}
                                  className={
                                    'py-1.5 px-2.5 rounded-xl border text-[11px] font-bold transition ' +
                                    (scProdFinanceRecurringDraft
                                      ? 'bg-emerald-500/20 border-emerald-500/45 text-emerald-300'
                                      : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-zinc-200')
                                  }
                                >
                                  Mensal
                                </button>
                              </div>
                            )}
                          </div>

                          <button
                            type="submit"
                            className="w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-extrabold text-xs transition"
                          >
                            {editingSelfCareProductId ? 'Salvar produto' : 'Salvar no inventário'}
                          </button>
                        </form>
                      </BottomSheet>

                      {allProducts.length === 0 ? (
                        !showSelfCareProductForm && (
                          <p className="text-xs text-zinc-400 py-3 text-center">
                            Nenhum produto cadastrado. Toque em "Novo produto" para registrar seu estoque.
                          </p>
                        )
                      ) : (
                        <div className="space-y-2 pt-1">
                          {allProducts
                            .filter(
                              (p) =>
                                selfCareCategoryFilter === 'all' ||
                                p.category === selfCareCategoryFilter
                            )
                            .map((prod) => {
                              const info = getProductAlertInfo(prod, todayKey);
                              return (
                                <div
                                  key={'sc_prod_card_' + prod.id}
                                  className="p-3 rounded-2xl bg-zinc-950/90 border border-zinc-800/80 space-y-1.5"
                                >
                                  <div className="flex items-start justify-between gap-2">
                                    <div className="flex items-center gap-2.5 min-w-0">
                                      <div
                                        className={
                                          'w-8 h-8 rounded-xl border flex items-center justify-center shrink-0 ' +
                                          (
                                            getSelfCareProductType(prod.iconType || 'other')
                                          ).badge
                                        }
                                      >
                                        {renderSelfCareProductIcon(prod.iconType, 'w-4 h-4')}
                                      </div>
                                      <div className="min-w-0">
                                      <p className="text-xs font-bold text-zinc-100 apx-wrap">
                                        {prod.name}
                                        {prod.brand ? ` • ${prod.brand}` : ''}
                                      </p>
                                      <p className="text-[10px] text-zinc-400 tabular-nums">
                                        Estoque: {Number(prod.quantity) || 0} {prod.unit || 'ml'}
                                        {Number(prod.price) > 0
                                          ? ` • R$ ${Number(prod.price).toFixed(2)}`
                                          : ''}
                                      </p>
                                      </div>
                                    </div>
                                    <div className="flex items-center gap-1.5 shrink-0">
                                      <button
                                        type="button"
                                        aria-label={'Editar ' + prod.name}
                                        onClick={() => handleEditSelfCareProduct(prod)}
                                        className="w-8 h-8 rounded-xl bg-zinc-900 border border-zinc-800 text-emerald-400 flex items-center justify-center transition"
                                      >
                                        <Pencil className="w-3.5 h-3.5" />
                                      </button>
                                      <button
                                        type="button"
                                        aria-label={'Remover ' + prod.name}
                                        onClick={() => handleDeleteSelfCareProduct(prod.id)}
                                        className="w-8 h-8 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-rose-400 flex items-center justify-center transition"
                                      >
                                        <Trash2 className="w-3.5 h-3.5" />
                                      </button>
                                    </div>
                                  </div>

                                  {info.alerts.length > 0 && (
                                    <div className="flex flex-wrap gap-1">
                                      {info.alerts.map((al, i2) => (
                                        <span
                                          key={'p_al_' + i2}
                                          className={
                                            'px-2 py-0.5 rounded-full text-[10px] font-bold border ' +
                                            (al.tone === 'rose'
                                              ? 'bg-rose-500/15 border-rose-500/40 text-rose-300'
                                              : 'bg-amber-500/15 border-amber-500/40 text-amber-300')
                                          }
                                        >
                                          {al.label}
                                        </span>
                                      ))}
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                        </div>
                      )}
                    </section>
                  </div>
                )}

                {selfCareSubTab === 'stats' && (() => {
                  const cYear = selfCareConsistencyMonth.year;
                  const cMonth = selfCareConsistencyMonth.month;
                  const daysInCMonth = new Date(cYear, cMonth + 1, 0).getDate();
                  // Monday-first grid (Seg=0 .. Dom=6)
                  const firstRawDow = new Date(cYear, cMonth, 1).getDay();
                  const leadingEmpty = (firstRawDow + 6) % 7;
                  const monthLabel = `${MONTHS_PT[cMonth]} de ${cYear}`;

                  const evaluateDayConsistency = (dk) => {
                    const schedItems = allRoutines.filter(
                      (it) => evaluateSelfCareItemForDate(it, dk).isScheduled
                    );
                    const doneIds = Array.isArray(logsMap[dk]) ? logsMap[dk] : [];
                    const dayStepsObj =
                      stepLogsMap[dk] && typeof stepLogsMap[dk] === 'object' ? stepLogsMap[dk] : {};

                    const doneSchedCount = schedItems.filter((it) => doneIds.includes(it.id)).length;
                    const extraDoneCount = allRoutines.filter(
                      (it) => !schedItems.some((s) => s.id === it.id) && doneIds.includes(it.id)
                    ).length;

                    let hasPartialSteps = false;
                    schedItems.forEach((it) => {
                      if (doneIds.includes(it.id)) return;
                      const stArr = Array.isArray(dayStepsObj[it.id]) ? dayStepsObj[it.id] : [];
                      if (stArr.length > 0) hasPartialSteps = true;
                    });

                    const totalScheduled = schedItems.length;
                    const totalCompleted = doneSchedCount + extraDoneCount;

                    let status = 'neutral'; // 'done' | 'partial' | 'missed' | 'neutral'
                    if (totalScheduled > 0) {
                      if (doneSchedCount >= totalScheduled) {
                        status = 'done';
                      } else if (doneSchedCount > 0 || hasPartialSteps || extraDoneCount > 0) {
                        status = 'partial';
                      } else if (dk <= todayKey) {
                        status = 'missed';
                      }
                    } else if (extraDoneCount > 0) {
                      status = 'done';
                    }

                    const completedTitles = allRoutines
                      .filter((it) => doneIds.includes(it.id))
                      .map((it) => it.title);

                    return {
                      dateKey: dk,
                      status,
                      totalScheduled,
                      doneSchedCount,
                      totalCompleted,
                      completedTitles
                    };
                  };

                  const monthDaysInfo = [];
                  let monthDoneDays = 0;
                  let monthPartialDays = 0;
                  let monthActiveDays = 0;

                  for (let d = 1; d <= daysInCMonth; d++) {
                    const dk = `${cYear}-${String(cMonth + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
                    const info = evaluateDayConsistency(dk);
                    monthDaysInfo.push({ dayNum: d, ...info });
                    if (dk <= todayKey && (info.totalScheduled > 0 || info.totalCompleted > 0)) {
                      monthActiveDays += 1;
                      if (info.status === 'done') monthDoneDays += 1;
                      else if (info.status === 'partial') monthPartialDays += 1;
                    }
                  }

                  const monthConsistencyPct =
                    monthActiveDays > 0
                      ? Math.round(((monthDoneDays + monthPartialDays * 0.5) / monthActiveDays) * 100)
                      : 0;

                  const gridCells = [];
                  for (let i = 0; i < leadingEmpty; i++) gridCells.push(null);
                  monthDaysInfo.forEach((item) => gridCells.push(item));

                  const selectedDayInfo = evaluateDayConsistency(
                    selfCareConsistencySelectedDay || todayKey
                  );
                  const selParts = String(selectedDayInfo.dateKey || todayKey).split('-');
                  const selBrLabel =
                    selParts.length === 3 ? `${selParts[2]}/${selParts[1]}/${selParts[0]}` : '';

                  return (
                  <div className="space-y-4">
                    <section className="bg-zinc-900/60 border border-zinc-800/70 rounded-3xl p-4 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <h4 className="text-xs font-extrabold text-zinc-100">
                          Consistência e resumo
                        </h4>
                        <span className="text-[10px] font-bold text-emerald-300 tabular-nums">
                          {monthConsistencyPct}% no mês
                        </span>
                      </div>
                      <div className="grid grid-cols-3 gap-2 text-center">
                        <div className="p-2.5 rounded-2xl bg-zinc-950/80 border border-zinc-800/70">
                          <span className="text-sm font-extrabold text-emerald-300 tabular-nums block">
                            {rate7dPct}%
                          </span>
                          <span className="text-[10px] text-zinc-400">7 dias</span>
                        </div>
                        <div className="p-2.5 rounded-2xl bg-zinc-950/80 border border-zinc-800/70">
                          <span className="text-sm font-extrabold text-sky-300 tabular-nums block">
                            {streakDays}d
                          </span>
                          <span className="text-[10px] text-zinc-400">Sequência</span>
                        </div>
                        <div className="p-2.5 rounded-2xl bg-zinc-950/80 border border-zinc-800/70">
                          <span className="text-sm font-extrabold text-zinc-100 tabular-nums block">
                            R$ {totalSpend.toFixed(0)}
                          </span>
                          <span className="text-[10px] text-zinc-400">Produtos</span>
                        </div>
                      </div>
                    </section>

                    {/* Calendário de Consistência Mensal */}
                    <section className="bg-zinc-900/60 border border-zinc-800/70 rounded-3xl p-4 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <Calendar className="w-4 h-4 text-emerald-400 shrink-0" />
                          <h4 className="text-xs font-extrabold text-zinc-100 apx-wrap">
                            Calendário de consistência
                          </h4>
                        </div>
                        <div className="flex items-center gap-2 text-[10px] font-semibold text-zinc-400 shrink-0">
                          <span className="flex items-center gap-1">
                            <span className="w-2 h-2 rounded-full bg-emerald-400 inline-block" />
                            Feito
                          </span>
                          <span className="flex items-center gap-1">
                            <span className="w-2 h-2 rounded-full bg-amber-400 inline-block" />
                            Parcial
                          </span>
                          <span className="flex items-center gap-1">
                            <span className="w-2 h-2 rounded-full bg-zinc-600 inline-block" />
                            Não
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-2 bg-zinc-950/80 border border-zinc-800/80 rounded-2xl px-2.5 py-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            const prevDt = new Date(cYear, cMonth - 1, 1);
                            setSelfCareConsistencyMonth({
                              year: prevDt.getFullYear(),
                              month: prevDt.getMonth()
                            });
                          }}
                          className="w-7 h-7 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-300 hover:text-zinc-100 flex items-center justify-center shrink-0 transition"
                          title="Mês anterior"
                        >
                          <ChevronLeft className="w-3.5 h-3.5" />
                        </button>
                        <span className="text-xs font-bold text-zinc-100 whitespace-nowrap">
                          {monthLabel}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            const nextDt = new Date(cYear, cMonth + 1, 1);
                            setSelfCareConsistencyMonth({
                              year: nextDt.getFullYear(),
                              month: nextDt.getMonth()
                            });
                          }}
                          className="w-7 h-7 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-300 hover:text-zinc-100 flex items-center justify-center shrink-0 transition"
                          title="Próximo mês"
                        >
                          <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="grid grid-cols-7 gap-1 text-center">
                        {['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'].map((wd) => (
                          <span
                            key={'sc_cc_wd_' + wd}
                            className="text-[10px] font-bold text-zinc-500 py-0.5"
                          >
                            {wd}
                          </span>
                        ))}

                        {gridCells.map((cell, idx) => {
                          if (!cell) {
                            return <div key={'sc_cc_empty_' + idx} className="h-8" />;
                          }
                          const isSelected = selectedDayInfo.dateKey === cell.dateKey;
                          const isTodayCell = cell.dateKey === todayKey;

                          let circleClass =
                            'bg-zinc-950/90 border-zinc-800/80 text-zinc-400';
                          if (cell.status === 'done') {
                            circleClass =
                              'bg-emerald-500/20 border-emerald-400/70 text-emerald-200 font-extrabold';
                          } else if (cell.status === 'partial') {
                            circleClass =
                              'bg-amber-500/20 border-amber-400/70 text-amber-200 font-extrabold';
                          } else if (cell.status === 'missed') {
                            circleClass =
                              'bg-zinc-900 border-zinc-700/80 text-zinc-300';
                          }

                          return (
                            <button
                              key={'sc_cc_day_' + cell.dateKey}
                              type="button"
                              onClick={() => setSelfCareConsistencySelectedDay(cell.dateKey)}
                              className="h-8 flex items-center justify-center"
                            >
                              <span
                                className={
                                  'w-7 h-7 rounded-full border text-[11px] tabular-nums flex items-center justify-center transition ' +
                                  circleClass +
                                  (isSelected
                                    ? ' ring-2 ring-emerald-400/70 scale-105'
                                    : isTodayCell
                                    ? ' ring-1 ring-sky-400/60'
                                    : '')
                                }
                              >
                                {cell.dayNum}
                              </span>
                            </button>
                          );
                        })}
                      </div>

                      <div className="p-2.5 rounded-2xl bg-zinc-950/85 border border-zinc-800/80 space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-bold text-zinc-200 tabular-nums">
                            {selectedDayInfo.dateKey === todayKey ? `Hoje (${selBrLabel})` : selBrLabel}
                          </span>
                          <span
                            className={
                              'text-[10px] font-bold px-2 py-0.5 rounded-full border tabular-nums ' +
                              (selectedDayInfo.status === 'done'
                                ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                                : selectedDayInfo.status === 'partial'
                                ? 'bg-amber-500/15 border-amber-500/40 text-amber-300'
                                : selectedDayInfo.status === 'missed'
                                ? 'bg-zinc-900 border-zinc-700 text-zinc-300'
                                : 'bg-zinc-900 border-zinc-800 text-zinc-500')
                            }
                          >
                            {selectedDayInfo.status === 'done'
                              ? `Feito (${selectedDayInfo.doneSchedCount}/${Math.max(selectedDayInfo.totalScheduled, selectedDayInfo.totalCompleted)})`
                              : selectedDayInfo.status === 'partial'
                              ? `Parcial (${selectedDayInfo.doneSchedCount}/${selectedDayInfo.totalScheduled})`
                              : selectedDayInfo.status === 'missed'
                              ? `Não feito (0/${selectedDayInfo.totalScheduled})`
                              : 'Sem rotina agendada'}
                          </span>
                        </div>
                        {selectedDayInfo.completedTitles.length > 0 && (
                          <p className="text-[10px] text-zinc-400 apx-wrap">
                            Concluídas: {selectedDayInfo.completedTitles.join(' • ')}
                          </p>
                        )}
                      </div>
                    </section>

                    <section className="bg-zinc-900/60 border border-zinc-800/70 rounded-3xl p-4 space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <h4 className="text-xs font-extrabold text-zinc-100">
                          Observações e notas
                        </h4>
                        <span className="text-[10px] text-zinc-400 tabular-nums">
                          {filteredNotes.length} nota(s)
                        </span>
                      </div>
                      <input
                        type="text"
                        maxLength={40}
                        value={selfCareNoteFilter}
                        onChange={(e) => setSelfCareNoteFilter(e.target.value)}
                        placeholder="Filtrar observações..."
                        className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-zinc-200 focus:outline-none focus:border-emerald-500"
                      />
                      {filteredNotes.length === 0 ? (
                        <p className="text-xs text-zinc-400 py-2">
                          Nenhuma observação registrada nas rotinas.
                        </p>
                      ) : (
                        <div className="space-y-2">
                          {filteredNotes.map((it) => (
                            <div
                              key={'sc_note_' + it.id}
                              className="p-2.5 rounded-2xl bg-zinc-950/90 border border-zinc-800/80"
                            >
                              <p className="text-xs font-bold text-zinc-100">{it.title}</p>
                              <p className="text-[11px] text-zinc-400 mt-0.5">{it.note}</p>
                            </div>
                          ))}
                        </div>
                      )}
                    </section>
                  </div>
                  );
                })()}

                {selfCareSubTab === 'history' && (
                  <section className="bg-zinc-900/60 border border-zinc-800/70 rounded-3xl p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <h4 className="text-xs font-extrabold text-zinc-100">
                        Últimos 14 dias
                      </h4>
                      <span className="text-[10px] text-zinc-400">
                        Registros concluídos
                      </span>
                    </div>

                    <div className="space-y-2">
                      {historyDays.map((day) => (
                        <div
                          key={'sc_hist_' + day.dateKey}
                          className="p-3 rounded-2xl bg-zinc-950/85 border border-zinc-800/80 space-y-1.5"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold text-zinc-100 tabular-nums">
                              {day.label}
                            </span>
                            <span
                              className={
                                'text-[10px] font-bold px-2 py-0.5 rounded-full border tabular-nums ' +
                                (day.doneItems.length > 0 &&
                                day.doneItems.length >= day.scheduledCount
                                  ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                                  : day.doneItems.length > 0
                                  ? 'bg-amber-500/15 border-amber-500/40 text-amber-300'
                                  : 'bg-zinc-900 border-zinc-800 text-zinc-500')
                              }
                            >
                              {day.doneItems.length}/{day.scheduledCount} concluída(s)
                            </span>
                          </div>
                          {day.doneItems.length > 0 && (
                            <div className="flex flex-wrap gap-1">
                              {day.doneItems.map((it) => (
                                <span
                                  key={'hd_' + day.dateKey + '_' + it.id}
                                  className="px-2 py-0.5 rounded-md bg-emerald-500/10 border border-emerald-500/25 text-[10px] text-emerald-300"
                                >
                                  {it.title}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </section>
                )}
              </div>
            </div>
          </div>
        );
      })()}
    </>
  );
}
