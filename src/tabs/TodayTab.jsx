import { useState } from 'react';
import { evaluateSelfCareItemForDate, getBirthdayInfoForDate } from '../utils/selfcare.js';
import { clampRange, formatIsoDateKey, formatKcalLabel, formatShortDatePt, formatVolumeLabel, getTodayKey } from '../utils/dates.js';
import { AlarmClock, ArrowDownRight, ArrowUpRight, Bell, BellRing, BookOpen, Calendar, Camera, Check, CheckCircle2, CheckSquare, ChevronDown, ChevronLeft, ChevronRight, Clock, Droplets, Dumbbell, Eye, EyeOff, Flag, Flame, Footprints, HelpCircle, ListChecks, Mic, Minus, Moon, Pause, Pencil, Play, Plus, Repeat, Search, Sparkles, Square, Trash2, Utensils, Volume2, Wallet, X } from 'lucide-react';
import { AMBIENT_SOUNDS, SUBSCRIPTION_CATEGORIES, SUBSCRIPTION_CUSTOM_COLORS, SUBSCRIPTION_PRESETS } from '../data/constants.js';
import { DEFAULT_STATE } from '../data/defaultState.js';
import { AmbientSoundIcon, FinanceCategoryIcon, SubscriptionBrandBadge } from '../components/icons.jsx';
import { randSuffix } from '../ids.js';
import { useCollapseOnBackground } from '../utils/backgroundCollapse.js';
import WeeklySummaryCard from '../components/WeeklySummaryCard.jsx';
import { buildGlobalTimelineEvents, TIMELINE_CATEGORIES } from '../utils/globalTimeline.js';

export default function TodayTab({ ctx }) {
  const { CUSTOM_CATEGORY_PALETTE, FINANCE_PRIORITIES, MAX_FINANCE_BALANCE, MAX_SUBSCRIPTION_AMOUNT, TODO_AREAS, TODO_PRIORITIES, TODO_REPEAT_OPTIONS, activeAmbientObj, activeAudioRecId, activePhaseObj, activeRoutine, alarmConflictWarning, ambientNotifWasShownRef, audioCurrentSec, audioDurationSec, audioPlayerRef, calorieGoalSafe, cancelEditingFinanceEntry, commitTodoCreation, computeSleepMinutes, computeSleepScore, diaryAudioDrafts, diaryAudioPickerOpen, diaryDateDraft, diaryMilestoneDraft, diaryMoodDraft, diaryPhotoDraft, diaryRecordingSec, diaryRetroPeriod, diarySubTab, diaryTextDraft, diaryTitleDraft, dismissedBirthdayDateKey, doneSets, editFinanceAlarmAdvance, editFinanceAlarmEnabled, editFinanceAlarmTime, editFinanceAmount, editFinanceDueDate, editFinanceExpenseType, editFinancePriority, editFinanceRecurring, editFinanceTitle, editSubAmountDraft, editSubDayDraft, editSubNameDraft, editTodoAlarmEnabled, editTodoArea, editTodoCustomDate, editTodoDueMode, editTodoDueTime, editTodoPriority, editTodoRepeat, editTodoSubtaskDraft, editTodoSubtasks, editTodoTitle, editingDiaryId, editingFinanceBalance, editingFinanceId, editingRecId, editingRecTitleText, editingSubId, editingTodoId, expandedTodoId, fastingCardRef, fastingNowMs, financeAlarmAdvance, financeAlarmEnabled, financeAlarmTime, financeAmount, financeDueDate, financeExpenseType, financeIncomeDate, financeIncomeTime, financeKind, financeMonthFilter, financePriority, financePriorityFilter, financePrivacy, financeQuickListKind, financeRecurring, financeStatusFilter, financeTitle, financeTypeFilter, formatBRL, formatDurationMMSS, formatFinanceMonthLabel, formatFinishClock, formatNoteDate, formatSleepMinutes, getEntryAudioList, getFinanceCategoriesList, getTomorrowKey, handleAddDraftSubtask, handleAddFinanceEntry, handleAddNote, handleAddSubscription, handleAddSubtaskToTodo, handleAddTodo, handleClearCompletedTodos, handleConvertRecordingToNote, handleConvertRecordingToTodo, handleCreateCustomFinanceCategory, handleDeleteCustomFinanceCategory, handleDeleteDiaryEntry, handleDeleteFinanceEntry, handleDeleteNote, handleDeleteRecording, handleDeleteSleepLog, handleDeleteSubscription, handleDeleteTodo, handleDiaryPhotoSelect, handleEditDiaryEntry, handleEditSleepLog, handleFillWakeTimeFromAlarm, handleOpenSleepDayInCalendar, handlePlayDiaryAudio, handleSaveDiaryEntry, handleSaveEditSubscription, handleSaveEditedTodo, handleSaveRecordingTitle, handleSaveSleepLog, handleSeekRecording, handleSelectSubPreset, handleSendRecordingToDiary, handleSetAmbientStopTime, handleShareRecording, handleSkipRecording, handleStartEditSubscription, handleSyncSleepWithAlarms, handleToggleAmbientWithTimer, handleToggleFinancePaid, handleToggleIncludeSubsInMonth, handleTogglePinNote, handleTogglePlayRecording, handleToggleSubscriptionActive, handleToggleSubtask, handleToggleTodo, handleToggleTodoAlarm, handleToggleTodoMyDay, handleUpdateFinanceTotal, inlineSubtaskInput, isPausedVoice, isRecordingDiaryVoice, isRecordingVoice, isTodoOverdue, lastDrinkColor, lastMealColor, newCategoryColor, newCategoryName, newCategoryOpen, nightMode, noteArea, noteAreaFilter, noteContent, noteSearchQuery, noteTitle, playbackRate, playingRecId, recArea, recAreaFilter, recSearchQuery, recTitle, recordingSeconds, redConflictCard, renderRedConflictCard, sanitizeDayOfMonth, sanitizeMoneyInput, saveEditedFinanceEntry, setActiveNoteId, setActiveTab, setAlarmConflictWarning, setDiaryAudioDrafts, setDiaryAudioPickerOpen, setDiaryDateDraft, setDiaryMilestoneDraft, setDiaryMoodDraft, setDiaryPhotoDraft, setDiaryPhotoViewerSrc, setDiaryRetroPeriod, setDiarySubTab, setDiaryTextDraft, setDiaryTitleDraft, setDismissedBirthdayDateKey, setEditFinanceAlarmAdvance, setEditFinanceAlarmEnabled, setEditFinanceAlarmTime, setEditFinanceAmount, setEditFinanceDueDate, setEditFinanceExpenseType, setEditFinancePriority, setEditFinanceRecurring, setEditFinanceTitle, setEditSubAmountDraft, setEditSubDayDraft, setEditSubNameDraft, setEditTodoAlarmEnabled, setEditTodoArea, setEditTodoCustomDate, setEditTodoDueMode, setEditTodoDueTime, setEditTodoPriority, setEditTodoRepeat, setEditTodoSubtaskDraft, setEditTodoSubtasks, setEditTodoTitle, setEditingDiaryId, setEditingFinanceBalance, setEditingNoteId, setEditingRecId, setEditingRecTitleText, setEditingSubId, setEditingTodoId, setExpandedTodoId, setFinanceAlarmAdvance, setFinanceAlarmEnabled, setFinanceAlarmTime, setFinanceAmount, setFinanceDueDate, setFinanceExpenseType, setFinanceIncomeDate, setFinanceIncomeTime, setFinanceKind, setFinancePriority, setFinancePriorityFilter, setFinancePrivacy, setFinanceQuickListKind, setFinanceRecurring, setFinanceStatusFilter, setFinanceTitle, setFinanceTypeFilter, setInlineSubtaskInput, setNewCategoryColor, setNewCategoryName, setNewCategoryOpen, setNoteArea, setNoteAreaFilter, setNoteContent, setNoteSearchQuery, setNoteTitle, setNutritionSubTab, setPlaybackRate, setRecArea, setRecAreaFilter, setRecSearchQuery, setRecTitle, setRedConflictCard, setSelfCareModuleOpen, setSelfCareSubTab, setShowAmbientPanel, setShowDiaryPanel, setShowFastingPanel, setShowNewEntryCard, setShowNewNoteCard, setShowNewSubscriptionForm, setShowNewTaskCard, setShowSleepLegend, setShowSleepPanel, setShowSubscriptionsCard, setSleepAlarmPickerOpen, setSleepBedTimeDraft, setSleepCalendarMonth, setSleepDateDraft, setSleepHygieneDraft, setSleepQualityDraft, setSleepSelectedDateKey, setSleepSubTab, setSleepWakeTimeDraft, setState, setStepsGoalDraft, setStepsModuleOpen, setStepsSubTab, setSubAmountDraft, setSubCategoryTab, setSubColorDraft, setSubDayDraft, setSubNameDraft, setSubPresetId, setTasksSectionMode, setTodaySubTab, setTodoAlarmEnabled, setTodoAreaFilter, setTodoCategory, setTodoCustomDate, setTodoDraftSubtasks, setTodoDueMode, setTodoDueTime, setTodoPriority, setTodoPriorityFilter, setTodoRepeat, setTodoSearchQuery, setTodoSubtaskDraft, setTodoTitle, setTodoViewFilter, shiftFinanceMonth, showAmbientPanel, showDiaryPanel, showNewEntryCard, showNewNoteCard, showNewSubscriptionForm, showNewTaskCard, showSleepLegend, showSleepPanel, showSubscriptionsCard, sleepAlarmPickerOpen, sleepBedTimeDraft, sleepCalendarMonth, sleepDateDraft, sleepHygieneDraft, sleepQualityDraft, sleepSelectedDateKey, sleepSubTab, sleepWakeTimeDraft, startDiaryVoiceRecording, startEditingFinanceEntry, startEditingNote, startEditingTodo, startVoiceRecording, state, stepsPercent, stopDiaryVoiceRecording, stopVoiceRecording, subAmountDraft, subCategoryTab, subColorDraft, subDayDraft, subNameDraft, subPresetId, subtractMinutesHHMM, tasksSectionMode, todaySubTab, todoAlarmEnabled, todoAreaFilter, todoCategory, todoCustomDate, todoDraftSubtasks, todoDueMode, todoDueTime, todoPriority, todoPriorityFilter, todoRepeat, todoSearchQuery, todoSubtaskDraft, todoTitle, todoViewFilter, togglePauseVoiceRecording, totalCaloriesToday, totalSets, totalWaterMl, triggerToast, waterPercent   handleOpenTimelineTarget } = ctx;

  const [showWeeklySummaryCard, setShowWeeklySummaryCard] = useState(false);
  const [showTodayTimelineCard, setShowTodayTimelineCard] = useState(false);
  const [tlCategory, setTlCategory] = useState('all');
  const [tlQuery, setTlQuery] = useState('');
  const [tlRangeMode, setTlRangeMode] = useState('day'); // 'day' | '7d' | '30d'
  const [tlSelectedDate, setTlSelectedDate] = useState(() => getTodayKey());
  const [tlExpandedId, setTlExpandedId] = useState(null);

  useCollapseOnBackground(() => {
    setShowWeeklySummaryCard(false);
  });

  return (
<div className="space-y-5">
            {(() => {
              const todayBday = getBirthdayInfoForDate(state.profile, getTodayKey());
              if (!todayBday || dismissedBirthdayDateKey === todayBday.dateKey) return null;
              return (
                <section className="bg-gradient-to-r from-emerald-500/15 via-sky-500/10 to-zinc-900/90 border border-emerald-500/35 rounded-3xl p-4 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-2xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 flex items-center justify-center shrink-0">
                      <Sparkles className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-sm font-extrabold text-zinc-100 truncate">
                        Feliz Aniversário!
                      </h3>
                      <p className="text-xs text-zinc-300 truncate">
                        {todayBday.turningAge !== null && todayBday.turningAge > 0
                          ? `Hoje você completa ${todayBday.turningAge} anos`
                          : 'Aproveite o seu dia especial'}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setDismissedBirthdayDateKey(todayBday.dateKey)}
                    className="p-1.5 rounded-xl bg-zinc-950/80 border border-zinc-800 text-zinc-400 hover:text-zinc-100 shrink-0 transition"
                    title="Dispensar aviso"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </section>
              );
            })()}

            <section className="bg-zinc-900/80 border border-zinc-800 rounded-3xl p-2">
              <div className="grid grid-cols-3 gap-1.5 bg-zinc-950 p-1 rounded-2xl border border-zinc-800/80">
                <button
                  type="button"
                  onClick={() => setTodaySubTab('overview')}
                  className={'py-2.5 px-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition whitespace-nowrap ' + (
                    todaySubTab === 'overview'
                      ? 'bg-emerald-400 text-zinc-950 shadow-sm'
                      : 'text-zinc-400 hover:text-zinc-200'
                  )}
                >
                  <Flame className="w-3.5 h-3.5 shrink-0" />
                  <span>Hoje</span>
                </button>

                <button
                  type="button"
                  onClick={() => setTodaySubTab('tasks')}
                  className={'py-2.5 px-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition whitespace-nowrap ' + (
                    todaySubTab === 'tasks'
                      ? 'bg-emerald-400 text-zinc-950 shadow-sm'
                      : 'text-zinc-400 hover:text-zinc-200'
                  )}
                >
                  <CheckSquare className="w-3.5 h-3.5 shrink-0" />
                  <span>Tarefas</span>
                </button>

                <button
                  type="button"
                  onClick={() => setTodaySubTab('finance')}
                  className={'py-2.5 px-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition whitespace-nowrap ' + (
                    todaySubTab === 'finance'
                      ? 'bg-emerald-400 text-zinc-950 shadow-sm'
                      : 'text-zinc-400 hover:text-zinc-200'
                  )}
                >
                  <Wallet className="w-3.5 h-3.5 shrink-0" />
                  <span>Finanças</span>
                </button>
              </div>
            </section>

            {todaySubTab === 'overview' && (
              <>
            <div className="grid grid-cols-2 gap-3">
              <section className="bg-zinc-900/60 border border-zinc-800/70 rounded-3xl p-4 flex flex-col justify-between gap-3">
                <div className="flex items-start justify-between gap-2">
                  <div
                    className="w-10 h-10 rounded-2xl border flex items-center justify-center shrink-0"
                    style={{
                      backgroundColor: lastDrinkColor + '22',
                      borderColor: lastDrinkColor + '55'
                    }}
                  >
                    <Droplets className="w-5 h-5" style={{ color: lastDrinkColor }} />
                  </div>
                  <span className="text-[11px] font-bold text-sky-300 tabular-nums">
                    {waterPercent}%
                  </span>
                </div>

                <div>
                  <h2 className="font-semibold text-sm text-zinc-100">Hidratação</h2>
                  <p className="text-[11px] text-zinc-400 tabular-nums mt-0.5 leading-snug">
                    {totalWaterMl} / {formatVolumeLabel(state.waterGoal)}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setNutritionSubTab('water');
                    setActiveTab('nutrition');
                  }}
                  className="w-full py-2 px-3 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/30 text-sky-300 font-semibold text-xs flex items-center justify-center gap-1 transition"
                >
                  <span>Abrir</span>
                </button>
              </section>

              <section className="bg-zinc-900/60 border border-zinc-800/70 rounded-3xl p-4 flex flex-col justify-between gap-3">
                <div className="flex items-start justify-between gap-2">
                  <div
                    className="w-10 h-10 rounded-2xl border flex items-center justify-center shrink-0"
                    style={{
                      backgroundColor: lastMealColor + '22',
                      borderColor: lastMealColor + '55'
                    }}
                  >
                    <Utensils className="w-5 h-5" style={{ color: lastMealColor }} />
                  </div>
                  <span className={'text-[9px] font-semibold px-2 py-0.5 rounded-full border truncate max-w-[84px] ' + activePhaseObj.badgeClass}>
                    {activePhaseObj.label}
                  </span>
                </div>

                <div>
                  <h2 className="font-semibold text-sm text-zinc-100">Calorias</h2>
                  <p className="text-[11px] text-zinc-400 tabular-nums mt-0.5 leading-snug">
                    {totalCaloriesToday.toLocaleString('pt-BR')} / {formatKcalLabel(calorieGoalSafe)}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setNutritionSubTab('calories');
                    setActiveTab('nutrition');
                  }}
                  className="w-full py-2 px-3 rounded-xl bg-orange-500/15 hover:bg-orange-500/25 border border-orange-500/30 text-orange-300 font-semibold text-xs flex items-center justify-center gap-1 transition"
                >
                  <span>Abrir</span>
                </button>
              </section>
            </div>

            {(() => {
              const todayKey = getTodayKey();
              const allItems = Array.isArray(state.selfCareItems) ? state.selfCareItems : [];
              const dayDoneIds = Array.isArray(state.selfCareLogs?.[todayKey])
                ? state.selfCareLogs[todayKey]
                : [];

              const evaluated = allItems.map((it) => ({
                item: it,
                evalInfo: evaluateSelfCareItemForDate(it, todayKey)
              }));

              const todayActiveItems = evaluated.filter((x) => x.evalInfo.isScheduled);
              const todayRestItems = evaluated.filter((x) => !x.evalInfo.isScheduled);
              const doneTodayCount = todayActiveItems.filter((x) =>
                dayDoneIds.includes(x.item.id)
              ).length;
              const selfCarePercent =
                todayActiveItems.length > 0
                  ? Math.round((doneTodayCount / todayActiveItems.length) * 100)
                  : 0;

              
              

              

              

              return (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <section className="bg-zinc-900/60 border border-zinc-800/70 rounded-3xl p-4 flex flex-col justify-between gap-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="w-10 h-10 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center shrink-0">
                          <Footprints className="w-5 h-5 text-emerald-400" />
                        </div>
                        <span className="text-[11px] font-bold text-emerald-400 tabular-nums">
                          {stepsPercent}%
                        </span>
                      </div>

                      <div>
                        <h2 className="font-semibold text-sm text-zinc-100">Passos</h2>
                        <p className="text-[11px] text-zinc-400 tabular-nums mt-0.5 leading-snug">
                          {state.steps.toLocaleString('pt-BR')} / {state.stepsGoal.toLocaleString('pt-BR')}
                        </p>
                        <p className="text-[10px] text-zinc-500 tabular-nums mt-0.5 truncate">
                          ≈ {(state.steps * 0.00075).toFixed(2)} km • {Math.round(state.steps * 0.04)} kcal
                        </p>
                      </div>

                      <div className="space-y-2">
                        <div className="w-full h-1.5 bg-zinc-950 rounded-full overflow-hidden border border-zinc-800/60">
                          <div
                            className="h-full bg-gradient-to-r from-emerald-500 to-teal-400 rounded-full transition-all duration-500"
                            style={{ width: stepsPercent + '%' }}
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setStepsSubTab('overview');
                            setStepsGoalDraft(String(state.stepsGoal || 8000));
                            setStepsModuleOpen(true);
                          }}
                          className="w-full py-1.5 px-2.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-emerald-300 font-semibold text-[11px] flex items-center justify-center gap-1 transition"
                        >
                          <span>Abrir</span>
                        </button>
                      </div>
                    </section>

                    <section className="bg-zinc-900/60 border border-zinc-800/70 rounded-3xl p-4 flex flex-col justify-between gap-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="w-10 h-10 rounded-2xl bg-sky-500/15 border border-sky-500/30 text-sky-300 flex items-center justify-center shrink-0">
                          <Sparkles className="w-5 h-5" />
                        </div>
                        <span className="text-[11px] font-bold text-sky-300 tabular-nums">
                          {todayActiveItems.length > 0
                            ? `${doneTodayCount}/${todayActiveItems.length}`
                            : '0%'}
                        </span>
                      </div>

                      <div>
                        <h2 className="font-semibold text-sm text-zinc-100">Autocuidado</h2>
                        <p className="text-[11px] text-zinc-400 tabular-nums mt-0.5 leading-snug">
                          {allItems.length === 0
                            ? 'Skincare e capilar'
                            : todayActiveItems.length === 0
                            ? 'Dia de pausa'
                            : `${doneTodayCount} de ${todayActiveItems.length} hoje`}
                        </p>
                        <p className="text-[10px] text-zinc-500 mt-0.5 truncate">
                          {allItems.length === 0
                            ? 'Configure sua rotina'
                            : todayRestItems.length > 0
                            ? `${todayRestItems.length} em pausa hoje`
                            : 'Rotina ativa'}
                        </p>
                      </div>

                      <div className="space-y-2">
                        <div className="w-full h-1.5 bg-zinc-950 rounded-full overflow-hidden border border-zinc-800/60">
                          <div
                            className="h-full bg-gradient-to-r from-sky-400 to-emerald-400 rounded-full transition-all duration-500"
                            style={{ width: selfCarePercent + '%' }}
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setSelfCareSubTab('routines');
                            setSelfCareModuleOpen(true);
                          }}
                          className="w-full py-1.5 px-2.5 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/30 text-sky-300 font-semibold text-[11px] flex items-center justify-center transition"
                        >
                          <span>Abrir</span>
                        </button>
                      </div>
                    </section>
                  </div>

                </>
              );
            })()}

{/* Resumo semanal (recolhível) */}
            <WeeklySummaryCard
              state={state}
              open={showWeeklySummaryCard}
              onToggle={() => setShowWeeklySummaryCard((prevOpen) => !prevOpen)}
            />

            {/* Linha do Tempo Global — card compacto na aba Hoje */}
            <section className="bg-zinc-900/75 border border-zinc-800 rounded-3xl p-4 space-y-3">
              <div className="flex items-center justify-between gap-2.5">
                <div className="min-w-0 flex-1">
                  <h3 className="text-sm font-bold text-zinc-100 truncate">Linha do Tempo Global</h3>
                  <span className="text-[11px] text-zinc-400 block truncate">
                    {todayRecentEvents.length > 0
                      ? `${todayRecentEvents.length} registro(s) recente(s) hoje`
                      : 'Sem acontecimentos registrados hoje'}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setShowTodayTimelineCard((prev) => !prev)}
                    className="px-3 py-1.5 rounded-xl bg-zinc-950/90 hover:bg-zinc-800 border border-zinc-800 text-xs font-semibold text-zinc-100 transition"
                  >
                    {showTodayTimelineCard ? 'Ocultar' : 'Recentes'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowDiaryPanel(true);
                      setDiarySubTab('timeline');
                      setTlSelectedDate(getTodayKey());
                      if (typeof handleOpenTimelineTarget === 'function') {
                        handleOpenTimelineTarget({ tab: 'today', scrollTarget: 'section-diary' });
                      }
                    }}
                    className="px-3 py-1.5 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/30 text-xs font-semibold text-sky-300 transition"
                  >
                    Histórico completo
                  </button>
                </div>
              </div>

              {showTodayTimelineCard && (
                <div className="pt-2.5 border-t border-zinc-800/80 space-y-2">
                  {todayRecentEvents.length === 0 ? (
                    <p className="text-xs text-zinc-400 py-1">
                      Nenhum acontecimento registrado na data de hoje ainda.
                    </p>
                  ) : (
                    todayRecentEvents.map((ev) => (
                      <div
                        key={'today_tl_' + ev.id}
                        className="p-2.5 rounded-2xl bg-zinc-950/85 border border-zinc-800 flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <span className="text-[10px] font-bold text-emerald-400 tabular-nums">
                              {ev.timeLabel || 'Dia'}
                            </span>
                            <span className="text-[10px] font-semibold text-sky-300">
                              {ev.categoryLabel}
                            </span>
                          </div>
                          <p className="text-xs font-bold text-zinc-100 truncate">{ev.title}</p>
                          {ev.subtitle && (
                            <p className="text-[11px] text-zinc-400 truncate">{ev.subtitle}</p>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            if (typeof handleOpenTimelineTarget === 'function') {
                              handleOpenTimelineTarget(ev.target);
                            }
                          }}
                          className="px-2.5 py-1 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-[11px] font-semibold text-zinc-100 shrink-0 transition"
                        >
                          Abrir
                        </button>
                      </div>
                    ))
                  )}
                </div>
              )}
            </section>

            {/* Módulo de Sono recolhível (Visão Geral, Histórico, Estatísticas, Metas) */}
            {(() => {
              const sleepData = state.sleepTracker || DEFAULT_STATE.sleepTracker;
              const targetHours = clampRange(Number(sleepData.targetHours), 4, 12, 8);
              const targetMinutes = targetHours * 60;
              const targetBedtime = sleepData.targetBedtime || '23:00';
              const targetWakeTime = sleepData.targetWakeTime || '07:00';
              const allLogs = Array.isArray(sleepData.logs) ? sleepData.logs : [];
              const sortedLogs = [...allLogs].sort((a, b) =>
                String(b.dateKey || '').localeCompare(String(a.dateKey || ''))
              );
              const latestLog = sortedLogs[0] || null;
              const latestPct = latestLog
                ? computeSleepScore(latestLog, targetMinutes)
                : 0;

              const QUALITY_LABELS = {
                excelente: 'Excelente',
                boa: 'Boa',
                regular: 'Regular',
                ruim: 'Baixa'
              };

              const QUALITY_STYLES = {
                excelente: {
                  badge: 'bg-violet-500/15 border-violet-500/35 text-violet-300',
                  bar: 'bg-violet-400',
                  text: 'text-violet-300'
                },
                boa: {
                  badge: 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300',
                  bar: 'bg-emerald-400',
                  text: 'text-emerald-300'
                },
                regular: {
                  badge: 'bg-amber-500/15 border-amber-500/35 text-amber-300',
                  bar: 'bg-amber-400',
                  text: 'text-amber-300'
                },
                ruim: {
                  badge: 'bg-rose-500/15 border-rose-500/35 text-rose-300',
                  bar: 'bg-rose-400',
                  text: 'text-rose-300'
                }
              };

              const latestQualityStyle = latestLog
                ? QUALITY_STYLES[latestLog.quality] || QUALITY_STYLES.boa
                : {
                    badge: 'bg-zinc-900 border-zinc-800 text-zinc-400',
                    bar: 'bg-violet-400',
                    text: 'text-violet-300'
                  };

              const formatSleepDatePt = (dk) => {
                const m = String(dk || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
                if (!m) return dk || '';
                return `${m[3]}/${m[2]}`;
              };

              // Build current week (Seg..Dom) bar chart data using real day keys
              const nowRef = new Date();
              const todayKeyRef = formatIsoDateKey(nowRef.getFullYear(), nowRef.getMonth(), nowRef.getDate());
              const jsDow = nowRef.getDay(); // 0=Dom..6=Sáb
              const diffFromMon = jsDow === 0 ? 6 : jsDow - 1;
              const mondayDate = new Date(
                nowRef.getFullYear(),
                nowRef.getMonth(),
                nowRef.getDate() - diffFromMon
              );
              const WEEK_LABELS = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];
              const weekBars = WEEK_LABELS.map((lbl, idx) => {
                const dObj = new Date(
                  mondayDate.getFullYear(),
                  mondayDate.getMonth(),
                  mondayDate.getDate() + idx
                );
                const dk = formatIsoDateKey(dObj.getFullYear(), dObj.getMonth(), dObj.getDate());
                const found = sortedLogs.find((l) => l.dateKey === dk);
                const hasLog = Boolean(found);
                const mins = hasLog ? Number(found.durationMinutes || 0) : 0;
                const goalPct = hasLog ? computeSleepScore(found, targetMinutes) : 0;
                const fillPct = hasLog ? Math.min(100, Math.max(10, goalPct)) : 0;
                const qKey = hasLog ? found.quality || 'boa' : '';
                const qStyle = qKey ? QUALITY_STYLES[qKey] || QUALITY_STYLES.boa : null;
                return {
                  label: lbl,
                  dateKey: dk,
                  hasLog,
                  minutes: mins,
                  goalPct,
                  fillPct,
                  quality: qKey,
                  qStyle,
                  isToday: dk === todayKeyRef
                };
              });

              // Statistics (last 7 and 30 entries)
              const last7Logs = sortedLogs.slice(0, 7);
              const avg7Min = last7Logs.length > 0
                ? Math.round(last7Logs.reduce((acc, l) => acc + Number(l.durationMinutes || 0), 0) / last7Logs.length)
                : 0;
              const last30Logs = sortedLogs.slice(0, 30);
              const avg30Min = last30Logs.length > 0
                ? Math.round(last30Logs.reduce((acc, l) => acc + Number(l.durationMinutes || 0), 0) / last30Logs.length)
                : 0;
              const goalHitCount = last30Logs.filter((l) => Number(l.durationMinutes || 0) >= targetMinutes).length;
              const goalHitPct = last30Logs.length > 0 ? Math.round((goalHitCount / last30Logs.length) * 100) : 0;

              return (
                <section id="section-sleep" className="scroll-mt-20 bg-zinc-900/60 border border-zinc-800/70 rounded-3xl p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-10 h-10 rounded-2xl bg-violet-500/15 border border-violet-500/35 text-violet-300 flex items-center justify-center shrink-0">
                        <Moon className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <h3 className="font-semibold text-sm text-zinc-100">
                            Sono
                          </h3>
                          {latestLog && (
                            <span className="px-2 py-0.5 rounded-full bg-violet-500/15 border border-violet-500/35 text-[10px] font-bold text-violet-300 tabular-nums shrink-0">
                              {formatSleepMinutes(latestLog.durationMinutes)}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-zinc-400">
                          {latestLog
                            ? `${latestLog.bedTime} → ${latestLog.wakeTime} • Meta ${targetHours}h`
                            : `Meta diária de ${targetHours}h • Cuide do seu descanso`}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setShowSleepPanel((prev) => !prev)}
                      className="px-3.5 py-2 rounded-xl bg-zinc-950 border border-zinc-800 hover:border-zinc-700 text-xs font-bold text-zinc-200 whitespace-nowrap shrink-0 transition"
                    >
                      {showSleepPanel ? 'Ocultar' : 'Abrir'}
                    </button>
                  </div>

                  {showSleepPanel && (
                    <div className="pt-2.5 border-t border-zinc-800/80 space-y-3">
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 bg-zinc-950 p-1.5 rounded-2xl border border-zinc-800">
                        {[
                          { id: 'overview', label: 'Visão Geral' },
                          { id: 'history', label: 'Histórico' },
                          { id: 'stats', label: 'Estatísticas' },
                          { id: 'goals', label: 'Metas' }
                        ].map((st) => (
                          <button
                            key={'sleep_tab_' + st.id}
                            type="button"
                            onClick={() => setSleepSubTab(st.id)}
                            className={
                              'py-1.5 px-2 rounded-xl text-[11px] font-extrabold transition whitespace-nowrap ' +
                              (sleepSubTab === st.id
                                ? 'bg-violet-400 text-zinc-950'
                                : 'text-zinc-400 hover:text-zinc-200')
                            }
                          >
                            {st.label}
                          </button>
                        ))}
                      </div>

                      {sleepSubTab === 'overview' && (
                        <div className="space-y-3">
                          {/* Card principal de duração e horários */}
                          <div className="p-3 rounded-2xl bg-zinc-950/90 border border-zinc-800 space-y-2.5">
                            <div className="flex items-center justify-between gap-2">
                              <span className={'px-2.5 py-0.5 rounded-full border text-[11px] font-bold ' + latestQualityStyle.badge}>
                                {latestLog
                                  ? `Qualidade: ${QUALITY_LABELS[latestLog.quality] || 'Boa'}`
                                  : 'Nenhum sono registrado'}
                              </span>
                              <span className="text-[11px] font-bold text-zinc-400 tabular-nums">
                                Meta: {targetHours}h
                              </span>
                            </div>

                            <div className="flex items-baseline justify-between gap-2">
                              <div>
                                <strong className="text-xl font-extrabold text-zinc-100 tabular-nums">
                                  {latestLog ? formatSleepMinutes(latestLog.durationMinutes) : '0h00m'}
                                </strong>
                                <span className="text-[11px] text-zinc-400 ml-1.5">de sono</span>
                              </div>
                              <span className={'text-xs font-extrabold tabular-nums ' + latestQualityStyle.text}>
                                {latestPct}% de nota
                              </span>
                            </div>

                            <div className="w-full h-2 rounded-full bg-zinc-900 overflow-hidden">
                              <div
                                className={'h-full rounded-full transition-all ' + latestQualityStyle.bar}
                                style={{ width: `${latestPct}%` }}
                              />
                            </div>

                            <div className="grid grid-cols-3 gap-2 text-center tabular-nums pt-0.5">
                              <div className="p-2 rounded-xl bg-zinc-900 border border-zinc-800/80">
                                <span className="text-[10px] text-zinc-400 block">Dormiu</span>
                                <strong className="text-xs font-extrabold text-zinc-100">
                                  {latestLog ? latestLog.bedTime : targetBedtime}
                                </strong>
                              </div>
                              <div className="p-2 rounded-xl bg-zinc-900 border border-zinc-800/80">
                                <span className="text-[10px] text-zinc-400 block">Acordou</span>
                                <strong className="text-xs font-extrabold text-zinc-100">
                                  {latestLog ? latestLog.wakeTime : targetWakeTime}
                                </strong>
                              </div>
                              <div className="p-2 rounded-xl bg-zinc-900 border border-zinc-800/80">
                                <span className="text-[10px] text-zinc-400 block">Meta</span>
                                <strong className="text-xs font-extrabold text-violet-300">
                                  {targetHours}h
                                </strong>
                              </div>
                            </div>
                          </div>

                          {/* Sua semana (Seg a Dom) */}
                          <div className="p-3 rounded-2xl bg-zinc-950/90 border border-zinc-800 space-y-2">
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-1.5">
                                <span className="text-xs font-bold text-zinc-100">Sua semana</span>
                                <button
                                  type="button"
                                  onClick={() => setShowSleepLegend((prev) => !prev)}
                                  title="Entenda as cores e a nota do sono"
                                  aria-label="Entenda as cores e a nota do sono"
                                  className={
                                    'w-5 h-5 rounded-full border flex items-center justify-center transition ' +
                                    (showSleepLegend
                                      ? 'bg-violet-500/20 border-violet-500/45 text-violet-300'
                                      : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-zinc-200')
                                  }
                                >
                                  <HelpCircle className="w-3.5 h-3.5" />
                                </button>
                              </div>
                              <span className="text-[10px] text-zinc-400 tabular-nums">Seg a Dom</span>
                            </div>

                            {showSleepLegend && (
                              <div className="p-2.5 rounded-xl bg-zinc-900/95 border border-zinc-800 space-y-2 text-[11px]">
                                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                                  <span className="flex items-center gap-1 text-zinc-300">
                                    <span className="w-2.5 h-2.5 rounded-full bg-violet-400 inline-block" />
                                    Excelente
                                  </span>
                                  <span className="flex items-center gap-1 text-zinc-300">
                                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 inline-block" />
                                    Boa
                                  </span>
                                  <span className="flex items-center gap-1 text-zinc-300">
                                    <span className="w-2.5 h-2.5 rounded-full bg-amber-400 inline-block" />
                                    Regular
                                  </span>
                                  <span className="flex items-center gap-1 text-zinc-300">
                                    <span className="w-2.5 h-2.5 rounded-full bg-rose-400 inline-block" />
                                    Baixa
                                  </span>
                                </div>
                                <p className="text-[10px] text-zinc-400 leading-relaxed">
                                  <strong className="text-zinc-200">Nota do sono (%):</strong> 50% duração vs. meta + 20% qualidade + 30% resumo da noite (10% por item marcado). Toque em uma barra para ver os detalhes no calendário.
                                </p>
                              </div>
                            )}

                            <div className="grid grid-cols-7 gap-1.5 items-end pt-1">
                              {weekBars.map((wb) => (
                                <button
                                  key={'sw_' + wb.dateKey}
                                  type="button"
                                  onClick={() => handleOpenSleepDayInCalendar(wb.dateKey)}
                                  className="flex flex-col items-center gap-1 group focus:outline-none"
                                >
                                  <span className="text-[9px] text-zinc-400 tabular-nums h-3">
                                    {wb.hasLog && wb.minutes > 0
                                      ? `${Math.floor(wb.minutes / 60)}h${String(wb.minutes % 60).padStart(2, '0')}`
                                      : '—'}
                                  </span>
                                  <div
                                    className={
                                      'w-full h-16 rounded-lg bg-zinc-900 border flex items-end overflow-hidden transition group-hover:border-zinc-600 ' +
                                      (wb.isToday ? 'border-zinc-700' : 'border-zinc-800/80')
                                    }
                                  >
                                    {wb.hasLog && wb.fillPct > 0 && (
                                      <div
                                        className={'w-full rounded-t-md transition-all ' + (wb.qStyle ? wb.qStyle.bar : 'bg-violet-400')}
                                        style={{ height: `${wb.fillPct}%` }}
                                      />
                                    )}
                                  </div>
                                  <span
                                    className={
                                      'text-[9px] font-bold tabular-nums h-3 ' +
                                      (wb.hasLog && wb.qStyle ? wb.qStyle.text : 'text-zinc-600')
                                    }
                                  >
                                    {wb.hasLog ? `${wb.goalPct}%` : '—'}
                                  </span>
                                  <span
                                    className={
                                      'text-[10px] font-bold ' +
                                      (wb.isToday ? 'text-zinc-100' : 'text-zinc-400')
                                    }
                                  >
                                    {wb.label}
                                  </span>
                                </button>
                              ))}
                            </div>
                          </div>

                          {/* Atalho Som para dormir (com seletor de horário para desligar) */}
                          <div className="p-3 rounded-2xl bg-zinc-950/90 border border-zinc-800 space-y-2">
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-2 min-w-0">
                                <Volume2 className={'w-4 h-4 shrink-0 ' + (state.ambientSound?.enabled ? 'text-emerald-400' : 'text-violet-300')} />
                                <div className="min-w-0">
                                  <span className="text-xs font-bold text-zinc-100 block truncate">
                                    Som para dormir
                                  </span>
                                  <span className="text-[10px] text-zinc-400 block truncate">
                                    {activeAmbientObj.name}
                                  </span>
                                </div>
                              </div>
                              <button
                                type="button"
                                onClick={() => handleToggleAmbientWithTimer()}
                                className={
                                  'px-3 py-1.5 rounded-xl text-[11px] font-extrabold border shrink-0 transition ' +
                                  (state.ambientSound?.enabled
                                    ? 'bg-emerald-500 text-zinc-950 border-emerald-400'
                                    : 'bg-zinc-900 hover:bg-zinc-800 text-zinc-200 border-zinc-700')
                                }
                              >
                                {state.ambientSound?.enabled ? 'Ligado' : 'Ligar som'}
                              </button>
                            </div>

                            <div className="flex items-center gap-1.5">
                              <label className="inline-flex items-center gap-2 bg-zinc-900 border border-zinc-800 rounded-xl px-2.5 py-1.5">
                                <span className="text-[10px] font-bold text-zinc-400 whitespace-nowrap">
                                  Desligar às
                                </span>
                                <input
                                  type="time"
                                  value={state.ambientSound?.stopTime || ''}
                                  onChange={(e) => handleSetAmbientStopTime(e.target.value)}
                                  className="bg-transparent text-xs font-extrabold text-zinc-100 tabular-nums focus:outline-none w-auto"
                                />
                              </label>
                              {state.ambientSound?.stopTime && (
                                <button
                                  type="button"
                                  onClick={() => handleSetAmbientStopTime('')}
                                  title="Remover horário de desligamento"
                                  className="p-1.5 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-rose-300 shrink-0"
                                >
                                  <X className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </div>

                          {/* Registrar sono rápido */}
                          <div className="p-3 rounded-2xl bg-zinc-950/90 border border-zinc-800 space-y-2.5">
                            <span className="text-xs font-bold text-zinc-100 block">Registrar sono</span>
                            <div className="grid grid-cols-2 gap-2">
                              <label className="bg-zinc-900 border border-zinc-800 rounded-xl px-2.5 py-1.5 block">
                                <span className="text-[10px] font-bold text-zinc-400 block">Data</span>
                                <input
                                  type="date"
                                  value={sleepDateDraft}
                                  onChange={(e) => setSleepDateDraft(e.target.value || getTodayKey())}
                                  className="w-full bg-transparent text-xs font-bold text-zinc-100 tabular-nums focus:outline-none mt-0.5"
                                />
                              </label>
                              <div className="bg-zinc-900 border border-zinc-800 rounded-xl px-2.5 py-1.5">
                                <span className="text-[10px] font-bold text-zinc-400 block">Qualidade</span>
                                <select
                                  value={sleepQualityDraft}
                                  onChange={(e) => setSleepQualityDraft(e.target.value)}
                                  className="w-full bg-transparent text-xs font-bold text-zinc-100 focus:outline-none mt-0.5"
                                >
                                  <option value="excelente" className="bg-zinc-900 text-zinc-100">Excelente</option>
                                  <option value="boa" className="bg-zinc-900 text-zinc-100">Boa</option>
                                  <option value="regular" className="bg-zinc-900 text-zinc-100">Regular</option>
                                  <option value="ruim" className="bg-zinc-900 text-zinc-100">Baixa</option>
                                </select>
                              </div>
                            </div>

                            <div className="grid grid-cols-2 gap-2">
                              <label className="bg-zinc-900 border border-zinc-800 rounded-xl px-2.5 py-1.5 block">
                                <span className="text-[10px] font-bold text-zinc-400 block">Dormiu às</span>
                                <input
                                  type="time"
                                  value={sleepBedTimeDraft}
                                  onChange={(e) => setSleepBedTimeDraft(e.target.value || '23:00')}
                                  className="w-full bg-transparent text-xs font-extrabold text-zinc-100 tabular-nums focus:outline-none mt-0.5"
                                />
                              </label>
                              <div className="bg-zinc-900 border border-zinc-800 rounded-xl px-2.5 py-1.5">
                                <div className="flex items-center justify-between gap-1">
                                  <span className="text-[10px] font-bold text-zinc-400">Acordou às</span>
                                  <button
                                    type="button"
                                    onClick={handleFillWakeTimeFromAlarm}
                                    className="text-[9px] font-extrabold text-violet-300 hover:text-violet-200 whitespace-nowrap"
                                  >
                                    Usar alarme
                                  </button>
                                </div>
                                <input
                                  type="time"
                                  value={sleepWakeTimeDraft}
                                  onChange={(e) => setSleepWakeTimeDraft(e.target.value || '07:00')}
                                  className="w-full bg-transparent text-xs font-extrabold text-zinc-100 tabular-nums focus:outline-none mt-0.5"
                                />
                              </div>
                            </div>

                            {sleepAlarmPickerOpen && (() => {
                              const availAlarms = (Array.isArray(state.alarms) ? state.alarms : []).filter(
                                (a) => a && !a.linkedTodoId && !a.linkedFinanceId && a.time
                              );
                              if (availAlarms.length === 0) return null;
                              return (
                                <div className="p-2.5 rounded-xl bg-zinc-900 border border-zinc-800 space-y-1.5">
                                  <div className="flex items-center justify-between">
                                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-zinc-400">
                                      Escolher alarme
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() => setSleepAlarmPickerOpen(false)}
                                      className="text-[10px] font-bold text-zinc-400 hover:text-zinc-200"
                                    >
                                      Fechar
                                    </button>
                                  </div>
                                  <div className="space-y-1 max-h-36 overflow-y-auto">
                                    {availAlarms.map((al) => (
                                      <button
                                        key={'pick_al_' + al.id}
                                        type="button"
                                        onClick={() => {
                                          setSleepWakeTimeDraft(al.time);
                                          setSleepAlarmPickerOpen(false);
                                          triggerToast(`Horário preenchido (${al.label || 'Alarme'} • ${al.time})`);
                                        }}
                                        className="w-full px-2.5 py-2 rounded-lg bg-zinc-950/90 hover:bg-zinc-950 border border-zinc-800 flex items-center justify-between gap-2 text-left transition"
                                      >
                                        <span className="text-[11px] font-bold text-zinc-200 truncate">
                                          {al.label || 'Alarme'}
                                        </span>
                                        <span className="text-[11px] font-extrabold text-violet-300 tabular-nums shrink-0">
                                          {al.time}
                                        </span>
                                      </button>
                                    ))}
                                  </div>
                                </div>
                              );
                            })()}

                            <div className="space-y-1.5">
                              <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 block">
                                Resumo da noite
                              </span>
                              {[
                                { key: 'idealBedtime', label: 'Dormiu no horário ideal' },
                                { key: 'wokeWithAlarm', label: 'Acordou no horário planejado' },
                                { key: 'consistentSchedule', label: 'Manteve boa consistência' }
                              ].map((chk) => {
                                const checked = Boolean(sleepHygieneDraft[chk.key]);
                                return (
                                  <button
                                    key={'sh_' + chk.key}
                                    type="button"
                                    onClick={() =>
                                      setSleepHygieneDraft((prev) => ({
                                        ...prev,
                                        [chk.key]: !prev[chk.key]
                                      }))
                                    }
                                    className="w-full py-1.5 px-2.5 rounded-xl bg-zinc-900 border border-zinc-800 flex items-center justify-between gap-2 text-left"
                                  >
                                    <span className="text-[11px] text-zinc-200">{chk.label}</span>
                                    <span
                                      className={
                                        'w-4 h-4 rounded-md border flex items-center justify-center shrink-0 ' +
                                        (checked
                                          ? 'bg-violet-400 border-violet-300 text-zinc-950'
                                          : 'bg-zinc-950 border-zinc-700 text-transparent')
                                      }
                                    >
                                      <Check className="w-3 h-3" />
                                    </span>
                                  </button>
                                );
                              })}
                            </div>

                            <button
                              type="button"
                              onClick={handleSaveSleepLog}
                              className="w-full py-2.5 px-3 rounded-xl bg-violet-400 hover:bg-violet-300 text-zinc-950 font-extrabold text-xs transition"
                            >
                              Registrar sono ({formatSleepMinutes(computeSleepMinutes(sleepBedTimeDraft, sleepWakeTimeDraft))})
                            </button>
                          </div>
                        </div>
                      )}

                      {sleepSubTab === 'history' && (() => {
                        const calYear = sleepCalendarMonth?.year ?? nowRef.getFullYear();
                        const calMonth = sleepCalendarMonth?.month ?? nowRef.getMonth();
                        const MONTH_NAMES = [
                          'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
                          'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
                        ];
                        const firstOfMonth = new Date(calYear, calMonth, 1);
                        const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();
                        const firstDowJs = firstOfMonth.getDay(); // 0=Dom..6=Sáb
                        const leadingBlanks = firstDowJs === 0 ? 6 : firstDowJs - 1; // Mon-first

                        const logsByDate = {};
                        sortedLogs.forEach((lg) => {
                          if (lg && lg.dateKey && !logsByDate[lg.dateKey]) {
                            logsByDate[lg.dateKey] = lg;
                          }
                        });

                        const calCells = [];
                        for (let b = 0; b < leadingBlanks; b++) {
                          calCells.push({ empty: true, key: 'blank_' + b });
                        }
                        for (let dayNum = 1; dayNum <= daysInMonth; dayNum++) {
                          const dk = formatIsoDateKey(calYear, calMonth, dayNum);
                          const lg = logsByDate[dk] || null;
                          calCells.push({
                            empty: false,
                            key: dk,
                            dayNum,
                            dateKey: dk,
                            log: lg,
                            score: lg ? computeSleepScore(lg, targetMinutes) : 0,
                            qStyle: lg ? QUALITY_STYLES[lg.quality] || QUALITY_STYLES.boa : null,
                            isToday: dk === todayKeyRef,
                            isSelected: dk === sleepSelectedDateKey
                          });
                        }

                        const selectedLog = logsByDate[sleepSelectedDateKey] || null;
                        const selectedScore = selectedLog ? computeSleepScore(selectedLog, targetMinutes) : 0;
                        const selectedQStyle = selectedLog
                          ? QUALITY_STYLES[selectedLog.quality] || QUALITY_STYLES.boa
                          : null;

                        const HYGIENE_ITEMS = [
                          { key: 'idealBedtime', label: 'Dormiu no horário ideal' },
                          { key: 'wokeWithAlarm', label: 'Acordou no horário planejado' },
                          { key: 'consistentSchedule', label: 'Manteve boa consistência' }
                        ];

                        return (
                          <div className="space-y-3">
                            {/* Calendário mensal de sono */}
                            <div className="p-3 rounded-2xl bg-zinc-950/90 border border-zinc-800 space-y-2.5">
                              <div className="flex items-center justify-between gap-2">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setSleepCalendarMonth((prev) => {
                                      const y = prev?.year ?? calYear;
                                      const m = prev?.month ?? calMonth;
                                      return m === 0 ? { year: y - 1, month: 11 } : { year: y, month: m - 1 };
                                    })
                                  }
                                  className="w-7 h-7 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-300 hover:text-zinc-100 flex items-center justify-center"
                                >
                                  <ChevronLeft className="w-4 h-4" />
                                </button>
                                <span className="text-xs font-extrabold text-zinc-100">
                                  {MONTH_NAMES[calMonth]} {calYear}
                                </span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setSleepCalendarMonth((prev) => {
                                      const y = prev?.year ?? calYear;
                                      const m = prev?.month ?? calMonth;
                                      return m === 11 ? { year: y + 1, month: 0 } : { year: y, month: m + 1 };
                                    })
                                  }
                                  className="w-7 h-7 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-300 hover:text-zinc-100 flex items-center justify-center"
                                >
                                  <ChevronRight className="w-4 h-4" />
                                </button>
                              </div>

                              <div className="grid grid-cols-7 gap-1 text-center">
                                {['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'].map((wd) => (
                                  <span key={'cal_wd_' + wd} className="text-[10px] font-bold text-zinc-500">
                                    {wd}
                                  </span>
                                ))}
                              </div>

                              <div className="grid grid-cols-7 gap-1">
                                {calCells.map((cell) => {
                                  if (cell.empty) {
                                    return <div key={cell.key} className="h-10" />;
                                  }
                                  return (
                                    <button
                                      key={cell.key}
                                      type="button"
                                      onClick={() => setSleepSelectedDateKey(cell.dateKey)}
                                      className={
                                        'h-10 rounded-xl border flex flex-col items-center justify-center gap-0.5 transition tabular-nums ' +
                                        (cell.log && cell.qStyle
                                          ? cell.qStyle.badge
                                          : 'bg-zinc-900/70 border-zinc-800/80 text-zinc-400 hover:text-zinc-200') +
                                        (cell.isSelected ? ' ring-2 ring-zinc-100' : cell.isToday ? ' border-zinc-500' : '')
                                      }
                                    >
                                      <span className="text-[11px] font-extrabold leading-none">{cell.dayNum}</span>
                                      {cell.log && (
                                        <span className="text-[8px] font-bold leading-none opacity-90">
                                          {cell.score}%
                                        </span>
                                      )}
                                    </button>
                                  );
                                })}
                              </div>
                            </div>

                            {/* Detalhes do dia selecionado */}
                            <div className="p-3 rounded-2xl bg-zinc-950/90 border border-zinc-800 space-y-2.5">
                              <div className="flex items-center justify-between gap-2">
                                <div className="flex items-center gap-1.5">
                                  <Calendar className="w-3.5 h-3.5 text-violet-300" />
                                  <span className="text-xs font-extrabold text-zinc-100 tabular-nums">
                                    Dia {formatShortDatePt(sleepSelectedDateKey)}
                                  </span>
                                </div>
                                {selectedLog && selectedQStyle && (
                                  <span className={'px-2 py-0.5 rounded-full border text-[10px] font-bold ' + selectedQStyle.badge}>
                                    {QUALITY_LABELS[selectedLog.quality] || 'Boa'} • {selectedScore}%
                                  </span>
                                )}
                              </div>

                              {selectedLog ? (
                                <div className="space-y-2.5">
                                  <div className="grid grid-cols-3 gap-1.5 text-center tabular-nums">
                                    <div className="p-2 rounded-xl bg-zinc-900 border border-zinc-800/80">
                                      <span className="text-[10px] text-zinc-400 block">Duração</span>
                                      <strong className="text-xs font-extrabold text-zinc-100">
                                        {formatSleepMinutes(selectedLog.durationMinutes)}
                                      </strong>
                                    </div>
                                    <div className="p-2 rounded-xl bg-zinc-900 border border-zinc-800/80">
                                      <span className="text-[10px] text-zinc-400 block">Dormiu</span>
                                      <strong className="text-xs font-extrabold text-zinc-100">
                                        {selectedLog.bedTime}
                                      </strong>
                                    </div>
                                    <div className="p-2 rounded-xl bg-zinc-900 border border-zinc-800/80">
                                      <span className="text-[10px] text-zinc-400 block">Acordou</span>
                                      <strong className="text-xs font-extrabold text-zinc-100">
                                        {selectedLog.wakeTime}
                                      </strong>
                                    </div>
                                  </div>

                                  <div className="space-y-1">
                                    <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 block">
                                      Resumo da noite
                                    </span>
                                    {HYGIENE_ITEMS.map((hi) => {
                                      const checked = Boolean(selectedLog.hygieneChecks?.[hi.key]);
                                      return (
                                        <div
                                          key={'det_hi_' + hi.key}
                                          className="py-1.5 px-2.5 rounded-xl bg-zinc-900/90 border border-zinc-800/80 flex items-center justify-between gap-2"
                                        >
                                          <span className={'text-[11px] ' + (checked ? 'text-zinc-100' : 'text-zinc-500')}>
                                            {hi.label}
                                          </span>
                                          <span
                                            className={
                                              'w-4 h-4 rounded-md border flex items-center justify-center shrink-0 ' +
                                              (checked
                                                ? 'bg-emerald-500/20 border-emerald-500/45 text-emerald-300'
                                                : 'bg-zinc-950 border-zinc-800 text-zinc-600')
                                            }
                                          >
                                            {checked ? <Check className="w-3 h-3" /> : <X className="w-3 h-3" />}
                                          </span>
                                        </div>
                                      );
                                    })}
                                  </div>

                                  <div className="flex items-center gap-2 pt-0.5">
                                    <button
                                      type="button"
                                      onClick={() => handleEditSleepLog(selectedLog)}
                                      className="flex-1 py-2 px-3 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-xs font-bold text-zinc-100 transition"
                                    >
                                      Editar noite
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleDeleteSleepLog(selectedLog.id)}
                                      className="py-2 px-3 rounded-xl bg-zinc-900 hover:bg-rose-500/15 border border-zinc-800 hover:border-rose-500/35 text-xs font-bold text-zinc-400 hover:text-rose-300 transition"
                                    >
                                      Remover
                                    </button>
                                  </div>
                                </div>
                              ) : (
                                <div className="py-2 text-center space-y-2">
                                  <p className="text-xs text-zinc-500">
                                    Nenhum sono registrado neste dia.
                                  </p>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setSleepDateDraft(sleepSelectedDateKey);
                                      setSleepSubTab('overview');
                                    }}
                                    className="px-3.5 py-1.5 rounded-xl bg-violet-500/15 hover:bg-violet-500/25 border border-violet-500/35 text-xs font-bold text-violet-300 transition"
                                  >
                                    Registrar neste dia
                                  </button>
                                </div>
                              )}
                            </div>

                            {/* Lista rápida de registros recentes */}
                            {sortedLogs.length > 0 && (
                              <div className="space-y-1.5">
                                <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 px-1 block">
                                  Registros recentes
                                </span>
                                {sortedLogs.slice(0, 10).map((item) => {
                                  const itemScore = computeSleepScore(item, targetMinutes);
                                  const itemQStyle = QUALITY_STYLES[item.quality] || QUALITY_STYLES.boa;
                                  const isSel = item.dateKey === sleepSelectedDateKey;
                                  return (
                                    <button
                                      key={item.id}
                                      type="button"
                                      onClick={() => handleOpenSleepDayInCalendar(item.dateKey)}
                                      className={
                                        'w-full p-2.5 rounded-2xl border flex items-center justify-between gap-2 text-left transition ' +
                                        (isSel
                                          ? 'bg-zinc-900 border-zinc-600'
                                          : 'bg-zinc-950/90 border-zinc-800 hover:border-zinc-700')
                                      }
                                    >
                                      <div className="min-w-0">
                                        <div className="flex items-center gap-1.5 flex-wrap">
                                          <span className="text-xs font-extrabold text-zinc-100 tabular-nums">
                                            {formatSleepDatePt(item.dateKey)}
                                          </span>
                                          <span className={'px-2 py-0.5 rounded-full border text-[10px] font-bold tabular-nums ' + itemQStyle.badge}>
                                            {formatSleepMinutes(item.durationMinutes)} • {itemScore}%
                                          </span>
                                          <span className="text-[10px] font-semibold text-zinc-400">
                                            {QUALITY_LABELS[item.quality] || 'Boa'}
                                          </span>
                                        </div>
                                        <p className="text-[11px] text-zinc-400 tabular-nums mt-0.5">
                                          Dormiu {item.bedTime} • Acordou {item.wakeTime}
                                        </p>
                                      </div>
                                      <ChevronRight className="w-4 h-4 text-zinc-500 shrink-0" />
                                    </button>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        );
                      })()}

                      {sleepSubTab === 'stats' && (
                        <div className="grid grid-cols-2 gap-2 tabular-nums">
                          <div className="p-3 rounded-2xl bg-zinc-950 border border-zinc-800">
                            <span className="text-[10px] text-zinc-400 block">Média (7 noites)</span>
                            <strong className="text-sm font-extrabold text-violet-300">
                              {avg7Min > 0 ? formatSleepMinutes(avg7Min) : '—'}
                            </strong>
                          </div>
                          <div className="p-3 rounded-2xl bg-zinc-950 border border-zinc-800">
                            <span className="text-[10px] text-zinc-400 block">Média (30 noites)</span>
                            <strong className="text-sm font-extrabold text-zinc-100">
                              {avg30Min > 0 ? formatSleepMinutes(avg30Min) : '—'}
                            </strong>
                          </div>
                          <div className="p-3 rounded-2xl bg-zinc-950 border border-zinc-800">
                            <span className="text-[10px] text-zinc-400 block">Noites na meta</span>
                            <strong className="text-sm font-extrabold text-emerald-300">
                              {goalHitPct}% ({goalHitCount}/{last30Logs.length})
                            </strong>
                          </div>
                          <div className="p-3 rounded-2xl bg-zinc-950 border border-zinc-800">
                            <span className="text-[10px] text-zinc-400 block">Total registrado</span>
                            <strong className="text-sm font-extrabold text-zinc-100">
                              {sortedLogs.length} noite(s)
                            </strong>
                          </div>
                        </div>
                      )}

                      {sleepSubTab === 'goals' && (
                        <div className="p-3 rounded-2xl bg-zinc-950/90 border border-zinc-800 space-y-2.5">
                          <div className="flex items-center justify-between gap-2">
                            <div>
                              <span className="text-xs font-bold text-zinc-100 block">Meta diária de sono</span>
                              <span className="text-[10px] text-zinc-400">Recomendado: 7h a 9h</span>
                            </div>
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() =>
                                  setState((prev) => ({
                                    ...prev,
                                    sleepTracker: {
                                      ...(prev.sleepTracker || DEFAULT_STATE.sleepTracker),
                                      targetHours: clampRange(targetHours - 1, 4, 12, 8)
                                    }
                                  }))
                                }
                                className="w-8 h-8 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-200 flex items-center justify-center"
                              >
                                <Minus className="w-3.5 h-3.5" />
                              </button>
                              <span className="w-10 text-center text-xs font-extrabold text-violet-300 tabular-nums">
                                {targetHours}h
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  setState((prev) => ({
                                    ...prev,
                                    sleepTracker: {
                                      ...(prev.sleepTracker || DEFAULT_STATE.sleepTracker),
                                      targetHours: clampRange(targetHours + 1, 4, 12, 8)
                                    }
                                  }))
                                }
                                className="w-8 h-8 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-200 flex items-center justify-center"
                              >
                                <Plus className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>

                          <div className="grid grid-cols-2 gap-2">
                            <label className="bg-zinc-900 border border-zinc-800 rounded-xl px-2.5 py-1.5 block">
                              <span className="text-[10px] font-bold text-zinc-400 block">Dormir ideal</span>
                              <input
                                type="time"
                                value={targetBedtime}
                                onChange={(e) =>
                                  setState((prev) => ({
                                    ...prev,
                                    sleepTracker: {
                                      ...(prev.sleepTracker || DEFAULT_STATE.sleepTracker),
                                      targetBedtime: e.target.value || '23:00'
                                    }
                                  }))
                                }
                                className="w-full bg-transparent text-xs font-extrabold text-zinc-100 tabular-nums focus:outline-none mt-0.5"
                              />
                            </label>
                            <label className="bg-zinc-900 border border-zinc-800 rounded-xl px-2.5 py-1.5 block">
                              <span className="text-[10px] font-bold text-zinc-400 block">Acordar ideal</span>
                              <input
                                type="time"
                                value={targetWakeTime}
                                onChange={(e) =>
                                  setState((prev) => ({
                                    ...prev,
                                    sleepTracker: {
                                      ...(prev.sleepTracker || DEFAULT_STATE.sleepTracker),
                                      targetWakeTime: e.target.value || '07:00'
                                    }
                                  }))
                                }
                                className="w-full bg-transparent text-xs font-extrabold text-zinc-100 tabular-nums focus:outline-none mt-0.5"
                              />
                            </label>
                          </div>

                          <div className="pt-1 border-t border-zinc-800/80 space-y-1.5">
                            <button
                              type="button"
                              onClick={handleSyncSleepWithAlarms}
                              className="w-full py-2.5 px-3 rounded-xl bg-violet-500/15 hover:bg-violet-500/25 border border-violet-500/35 text-xs font-extrabold text-violet-200 flex items-center justify-center gap-1.5 transition"
                            >
                              <AlarmClock className="w-3.5 h-3.5" />
                              <span>Sincronizar com Alarmes</span>
                            </button>
                            <p className="text-[10px] text-zinc-500 text-center">
                              Cria/atualiza o alarme de acordar ({targetWakeTime}) e o aviso 30 min antes de dormir ({subtractMinutesHHMM(targetBedtime, 30)}).
                            </p>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </section>
              );
            })()}


            <section id="section-ambient" className="scroll-mt-20 bg-zinc-900/60 border border-zinc-800/70 rounded-3xl p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-3 min-w-0">
                  <div className={
                    'w-11 h-11 rounded-2xl border flex items-center justify-center shrink-0 transition ' +
                    (state.ambientSound.enabled
                      ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-400'
                      : 'bg-zinc-950 border-zinc-800 text-zinc-400')
                  }>
                    <Volume2 className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <h2 className="font-semibold text-sm text-zinc-100">Som Ambiente</h2>
                    <p className="text-xs text-zinc-400 truncate">
                      {activeAmbientObj.name}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleToggleAmbientWithTimer()}
                    className={'px-3 py-1.5 rounded-full text-xs font-bold border transition ' + (
                      state.ambientSound.enabled
                        ? 'bg-emerald-500 text-zinc-950 border-emerald-400'
                        : 'bg-zinc-950 text-zinc-400 border-zinc-800'
                    )}
                  >
                    {state.ambientSound.enabled ? 'ON' : 'OFF'}
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowAmbientPanel((prev) => !prev)}
                    className="px-3 py-1.5 rounded-xl bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 text-xs font-semibold text-zinc-100 transition"
                  >
                    {showAmbientPanel ? 'Ocultar' : 'Ajustar'}
                  </button>
                </div>
              </div>

              {showAmbientPanel && (
                <div className="pt-3 border-t border-zinc-800/80 space-y-3">
                  <div className="grid grid-cols-2 gap-2">
                    {AMBIENT_SOUNDS.map((snd) => {
                      const selected = state.ambientSound.soundId === snd.id;
                      return (
                        <button
                          key={snd.id}
                          type="button"
                          onClick={() => {
                            ambientNotifWasShownRef.current = true;
                            setState((prev) => ({
                              ...prev,
                              ambientSound: {
                                ...prev.ambientSound,
                                soundId: snd.id,
                                enabled: true
                              }
                            }));
                          }}
                          className={'p-3 rounded-2xl border text-left transition space-y-1 ' + (
                            selected
                              ? 'bg-emerald-500/15 border-emerald-500/50 text-zinc-100'
                              : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:border-zinc-700'
                          )}
                        >
                          <div className="flex items-center justify-between">
                            <AmbientSoundIcon
                              iconId={snd.icon}
                              className={'w-4 h-4 ' + (selected ? 'text-emerald-400' : 'text-zinc-400')}
                            />
                            {selected && (
                              <span className="w-2 h-2 rounded-full bg-emerald-400" />
                            )}
                          </div>
                          <span className="text-xs font-bold block text-zinc-100">{snd.name}</span>
                          <span className="text-[10px] text-zinc-400 line-clamp-2 block leading-snug">
                            {snd.desc}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-3.5 space-y-2.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-zinc-300 font-semibold flex items-center gap-1.5">
                        <Volume2 className="w-3.5 h-3.5 text-emerald-400" />
                        <span>Volume</span>
                      </span>
                    </div>

                    <input
                      type="range"
                      min="1"
                      max="5"
                      step="1"
                      value={state.ambientSound.volumeLevel}
                      onChange={(e) =>
                        setState((prev) => ({
                          ...prev,
                          ambientSound: {
                            ...prev.ambientSound,
                            volumeLevel: clampRange(Number(e.target.value), 1, 5, 2)
                          }
                        }))
                      }
                      className="w-full accent-emerald-500 cursor-pointer"
                    />

                    <div className="grid grid-cols-5 gap-1">
                      {[1, 2, 3, 4, 5].map((lvl) => (
                        <button
                          key={lvl}
                          type="button"
                          onClick={() =>
                            setState((prev) => ({
                              ...prev,
                              ambientSound: { ...prev.ambientSound, volumeLevel: lvl }
                            }))
                          }
                          className={'py-1 rounded-lg text-[11px] font-bold tabular-nums border ' + (
                            state.ambientSound.volumeLevel === lvl
                              ? 'bg-emerald-500 text-zinc-950 border-emerald-400'
                              : 'bg-zinc-900 text-zinc-400 border-zinc-800'
                          )}
                        >
                          {lvl}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-3 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <span className="text-xs font-semibold text-zinc-200 block">
                        Desligar automaticamente às
                      </span>
                      <span className="text-[10px] text-zinc-500 block">
                        {state.ambientSound?.stopTime
                          ? `Programado para ${state.ambientSound.stopTime}`
                          : 'Opcional • Escolha um horário'}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <input
                        type="time"
                        value={state.ambientSound?.stopTime || ''}
                        onChange={(e) => handleSetAmbientStopTime(e.target.value)}
                        className="bg-zinc-900 border border-zinc-800 rounded-xl px-2.5 py-1.5 text-xs font-extrabold text-zinc-100 tabular-nums focus:outline-none"
                      />
                      {state.ambientSound?.stopTime && (
                        <button
                          type="button"
                          onClick={() => handleSetAmbientStopTime('')}
                          title="Limpar horário"
                          className="p-1.5 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-rose-300"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </section>

            {state.intermittentFasting?.enabled && (() => {
              const jf = state.intermittentFasting;
              const fastHrs = jf.protocol === 'custom'
                ? clampRange(Number(jf.customFastHours), 1, 23, 16)
                : 16;
              const eatHrs = 24 - fastHrs;
              const isFastingActive = Boolean(jf.isFasting && jf.startedAt && jf.targetEndAt);
              const remMs = isFastingActive ? Math.max(0, Number(jf.targetEndAt) - fastingNowMs) : 0;
              const remH = Math.floor(remMs / 3600000);
              const remM = Math.floor((remMs % 3600000) / 60000);
              const finishedFast = isFastingActive && remMs === 0;

              return (
                <section className="bg-zinc-900/60 border border-zinc-800/70 rounded-3xl p-4 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={
                        'w-10 h-10 rounded-2xl border flex items-center justify-center shrink-0 ' +
                        (isFastingActive && !finishedFast
                          ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-400'
                          : 'bg-orange-500/15 border-orange-500/30 text-orange-400')
                      }
                    >
                      <Clock className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <h3 className="font-semibold text-sm text-zinc-100 truncate">
                          Jejum {fastHrs}:{eatHrs}
                        </h3>
                        <span
                          className={
                            'text-[10px] font-bold px-2 py-0.5 rounded-full border whitespace-nowrap shrink-0 ' +
                            (finishedFast
                              ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                              : isFastingActive
                              ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                              : 'bg-orange-500/15 border-orange-500/40 text-orange-300')
                          }
                        >
                          {finishedFast
                            ? 'Meta atingida'
                            : isFastingActive
                            ? 'Em jejum'
                            : 'Janela alimentar'}
                        </span>
                      </div>
                      <p className="text-xs text-zinc-400 tabular-nums truncate mt-0.5">
                        {finishedFast
                          ? `Janela de ${fastHrs}h concluída`
                          : isFastingActive
                          ? `Restam ${String(remH).padStart(2, '0')}h ${String(remM).padStart(2, '0')}m • Fim às ${formatFinishClock(jf.targetEndAt)}`
                          : 'Água liberada • Toque para gerenciar'}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setNutritionSubTab('calories');
                      setShowFastingPanel(true);
                      setActiveTab('nutrition');
                      setTimeout(() => {
                        try {
                          fastingCardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                        } catch {}
                      }, 80);
                    }}
                    className="px-4 py-2 rounded-xl bg-zinc-950/90 hover:bg-zinc-800 border border-zinc-800 text-zinc-100 font-semibold text-xs whitespace-nowrap shrink-0 transition"
                  >
                    Abrir
                  </button>
                </section>
              );
            })()}

            <section className="bg-zinc-900/60 border border-zinc-800/70 rounded-3xl p-5 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-violet-500/15 border border-violet-500/30 flex items-center justify-center">
                  <Dumbbell className="w-5 h-5 text-violet-400" />
                </div>
                <div>
                  <h3 className="font-semibold text-sm text-zinc-100">
                    {state.workoutCompletedToday
                      ? 'Treino concluído'
                      : activeRoutine
                      ? activeRoutine.name
                      : 'Sem treino criado'}
                  </h3>
                  <p className="text-xs text-zinc-400">
                    {activeRoutine
                      ? doneSets + ' de ' + totalSets + ' séries concluídas'
                      : 'Crie seu treino completo na aba Treino'}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setActiveTab('workout')}
                className="px-4 py-2 rounded-xl bg-violet-500 hover:bg-violet-400 text-zinc-950 font-semibold text-xs flex items-center gap-1 transition"
              >
                <span>{activeRoutine || state.workoutCompletedToday ? 'Abrir' : 'Criar'}</span>
                <ChevronRight className="w-4 h-4 mr-0.5 shrink-0" />
              </button>
            </section>

              </>
            )}

            {todaySubTab === 'tasks' && (() => {
              const allTodos = Array.isArray(state.todos) ? state.todos : [];
              const todayKey = getTodayKey();
              const isTaskForToday = (t) => Boolean(t.myDay) || t.dueDate === todayKey || isTodoOverdue(t);

              const todayTodos = allTodos.filter(isTaskForToday);
              const todayDoneCount = todayTodos.filter((t) => t.completed).length;
              const todayTotalCount = todayTodos.length;
              const todayPct = todayTotalCount > 0 ? Math.round((todayDoneCount / todayTotalCount) * 100) : 0;
              const totalDoneCount = allTodos.filter((t) => t.completed).length;
              const overdueCount = allTodos.filter((t) => isTodoOverdue(t)).length;

              const priorityWeight = { high: 0, medium: 1, low: 2 };
              const timeToMinutes = (hhmm) => {
                if (!/^\d{2}:\d{2}$/.test(String(hhmm || ''))) return 9999;
                const [h, m] = hhmm.split(':').map(Number);
                return h * 60 + m;
              };

              const filteredTodos = allTodos
                .filter((t) => {
                  if (todoViewFilter === 'today' && !isTaskForToday(t)) return false;
                  if (todoViewFilter === 'pending' && t.completed) return false;
                  if (todoViewFilter === 'overdue' && !isTodoOverdue(t)) return false;
                  if (todoViewFilter === 'done' && !t.completed) return false;
                  if (todoAreaFilter !== 'all' && t.area !== todoAreaFilter) return false;
                  if (todoPriorityFilter !== 'all' && t.priority !== todoPriorityFilter) return false;
                  if (todoSearchQuery.trim()) {
                    const q = todoSearchQuery.trim().toLowerCase();
                    const inTitle = String(t.title || '').toLowerCase().includes(q);
                    const inSub = Array.isArray(t.subtasks) && t.subtasks.some((s) => String(s.text || '').toLowerCase().includes(q));
                    if (!inTitle && !inSub) return false;
                  }
                  return true;
                })
                .sort((a, b) => {
                  if (a.completed !== b.completed) return a.completed ? 1 : -1;
                  const aOver = isTodoOverdue(a) ? 0 : 1;
                  const bOver = isTodoOverdue(b) ? 0 : 1;
                  if (aOver !== bOver) return aOver - bOver;
                  const pa = priorityWeight[a.priority] ?? 1;
                  const pb = priorityWeight[b.priority] ?? 1;
                  if (pa !== pb) return pa - pb;
                  const ta = timeToMinutes(a.dueTime);
                  const tb = timeToMinutes(b.dueTime);
                  if (ta !== tb) return ta - tb;
                  return (b.createdAt || 0) - (a.createdAt || 0);
                });

              const formatDueBadge = (t) => {
                const parts = [];
                if (t.dueDate === todayKey) parts.push('Hoje');
                else if (t.dueDate === getTomorrowKey()) parts.push('Amanhã');
                else if (t.dueDate) parts.push(t.dueDate.slice(8, 10) + '/' + t.dueDate.slice(5, 7));
                else if (t.myDay) parts.push('Meu Dia');

                if (t.dueTime) parts.push(t.dueTime);
                return parts.join(' • ');
              };

              const allNotes = Array.isArray(state.notes) ? state.notes : [];
              const filteredNotes = allNotes
                .filter((n) => {
                  if (noteAreaFilter !== 'all' && n.area !== noteAreaFilter) return false;
                  if (noteSearchQuery.trim()) {
                    const q = noteSearchQuery.trim().toLowerCase();
                    const matchTitle = String(n.title || '').toLowerCase().includes(q);
                    const matchBody = String(n.content || '').toLowerCase().includes(q);
                    if (!matchTitle && !matchBody) return false;
                  }
                  return true;
                })
                .sort((a, b) => {
                  if (Boolean(a.pinned) !== Boolean(b.pinned)) return a.pinned ? -1 : 1;
                  return (b.updatedAt || b.createdAt || 0) - (a.updatedAt || a.createdAt || 0);
                });



              return (
                <div className="space-y-4">
                  {/* Alternador interno: Tarefas | Notas | Áudio */}
                  <div className="grid grid-cols-3 gap-1.5 bg-zinc-950 p-1 rounded-2xl border border-zinc-800">
                    <button
                      type="button"
                      onClick={() => setTasksSectionMode('tasks')}
                      className={'py-2 px-2 rounded-xl text-xs font-bold truncate transition ' + (
                        tasksSectionMode === 'tasks'
                          ? 'bg-zinc-800 text-emerald-300 border border-emerald-500/30'
                          : 'text-zinc-400 hover:text-zinc-200'
                      )}
                    >
                      Tarefas ({allTodos.filter((t) => !t.completed).length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setTasksSectionMode('notes')}
                      className={'py-2 px-2 rounded-xl text-xs font-bold truncate transition ' + (
                        tasksSectionMode === 'notes'
                          ? 'bg-zinc-800 text-emerald-300 border border-emerald-500/30'
                          : 'text-zinc-400 hover:text-zinc-200'
                      )}
                    >
                      Notas ({allNotes.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setTasksSectionMode('audio')}
                      className={'py-2 px-2 rounded-xl text-xs font-bold truncate transition ' + (
                        tasksSectionMode === 'audio'
                          ? 'bg-zinc-800 text-emerald-300 border border-emerald-500/30'
                          : 'text-zinc-400 hover:text-zinc-200'
                      )}
                    >
                      Áudio ({(Array.isArray(state.recordings) ? state.recordings : []).length})
                    </button>
                  </div>

                  {tasksSectionMode === 'audio' ? (() => {
                    const allRecs = Array.isArray(state.recordings) ? state.recordings : [];
                    const filteredRecs = allRecs.filter((r) => {
                      if (recAreaFilter !== 'all' && r.area !== recAreaFilter) return false;
                      if (recSearchQuery.trim()) {
                        const q = recSearchQuery.trim().toLowerCase();
                        if (!String(r.title || '').toLowerCase().includes(q)) return false;
                      }
                      return true;
                    });
                    return (
                      <div className="space-y-4">
                        <section className="bg-zinc-900/75 border border-zinc-800 rounded-3xl p-4 space-y-3">
                          <div className="flex items-center justify-between">
                            <div>
                              <h3 className="text-sm font-bold text-zinc-100">Gravador em segundo plano</h3>
                              <span className="text-[11px] text-zinc-400 block">
                                Grava em segundo plano ou com a tela bloqueada (enquanto o app estiver aberto)
                              </span>
                            </div>
                            <span className={'px-2.5 py-1 rounded-xl text-xs font-extrabold tabular-nums border ' + (
                              isRecordingVoice
                                ? 'bg-rose-500/20 border-rose-500/45 text-rose-300'
                                : 'bg-zinc-950 border-zinc-800 text-zinc-300'
                            )}>
                              {formatDurationMMSS(recordingSeconds)}
                            </span>
                          </div>

                          <input
                            type="text"
                            maxLength={45} value={recTitle}
                            onChange={(e) => setRecTitle(e.target.value)}
                            placeholder="Título da gravação (opcional)"
                            className="w-full bg-zinc-950 border border-zinc-800 rounded-2xl px-3.5 py-2 text-xs text-zinc-100 focus:outline-none focus:border-emerald-500/50"
                          />

                          <div className="grid grid-cols-4 gap-1.5">
                            {TODO_AREAS.map((area) => (
                              <button
                                key={area.id}
                                type="button"
                                onClick={() => setRecArea(area.id)}
                                className={'py-2 px-1.5 rounded-xl border text-[11px] font-bold truncate transition ' + (
                                  recArea === area.id
                                    ? area.badge + ' ring-1 ring-white/15'
                                    : 'bg-zinc-950/70 border-zinc-800 text-zinc-400'
                                )}
                              >
                                {area.label}
                              </button>
                            ))}
                          </div>

                          <div className="flex items-center gap-2 pt-1">
                            {!isRecordingVoice ? (
                              <button
                                type="button"
                                onClick={startVoiceRecording}
                                className="flex-1 py-2.5 px-4 rounded-xl bg-rose-500 hover:bg-rose-400 text-white font-bold text-xs transition"
                              >
                                Iniciar gravação
                              </button>
                            ) : (
                              <>
                                <button
                                  type="button"
                                  onClick={togglePauseVoiceRecording}
                                  className="flex-1 py-2.5 px-3 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-100 font-bold text-xs transition"
                                >
                                  {isPausedVoice ? 'Retomar' : 'Pausar'}
                                </button>
                                <button
                                  type="button"
                                  onClick={stopVoiceRecording}
                                  className="flex-1 py-2.5 px-3 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-zinc-950 font-extrabold text-xs transition"
                                >
                                  Salvar áudio
                                </button>
                              </>
                            )}
                          </div>
                        </section>

                        <section className="bg-zinc-900/75 border border-zinc-800 rounded-3xl p-4 space-y-3">
                          <div className="flex items-center justify-between gap-2">
                            <h3 className="text-sm font-bold text-zinc-100">Histórico de gravações</h3>
                            <div className="flex items-center gap-1">
                              {[1, 1.5, 2].map((spd) => (
                                <button
                                  key={spd}
                                  type="button"
                                  onClick={() => {
                                    setPlaybackRate(spd);
                                    if (audioPlayerRef.current) audioPlayerRef.current.playbackRate = spd;
                                  }}
                                  className={'px-2 py-0.5 rounded-lg text-[10px] font-bold border transition ' + (
                                    playbackRate === spd
                                      ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300'
                                      : 'bg-zinc-950 border-zinc-800 text-zinc-400'
                                  )}
                                >
                                  {spd}x
                                </button>
                              ))}
                            </div>
                          </div>

                          <div className="space-y-2">
                            <div className="relative">
                              <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
                              <input
                                type="text"
                                maxLength={40}
                                value={recSearchQuery}
                                onChange={(e) => setRecSearchQuery(e.target.value.slice(0, 40))}
                                placeholder="Buscar gravação..."
                                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl pl-8 pr-3 py-1.5 text-xs text-zinc-100 focus:outline-none focus:border-emerald-500/50"
                              />
                            </div>

                            <div className="relative">
                              <select
                                value={recAreaFilter}
                                onChange={(e) => setRecAreaFilter(e.target.value)}
                                className="w-full appearance-none bg-zinc-950 border border-zinc-800 rounded-xl pl-3 pr-8 py-1.5 text-[11px] text-zinc-200 focus:outline-none focus:border-emerald-500/50"
                              >
                                <option value="all">Área: Todas</option>
                                {TODO_AREAS.map((a) => (
                                  <option key={a.id} value={a.id}>{a.label}</option>
                                ))}
                              </select>
                              <ChevronDown className="w-3.5 h-3.5 text-zinc-400 pointer-events-none absolute right-3 top-1/2 -translate-y-1/2" />
                            </div>
                          </div>

                          {filteredRecs.length > 0 ? (
                            <div className="space-y-2">
                              {filteredRecs.map((rec) => {
                                const areaObj = TODO_AREAS.find((a) => a.id === rec.area);
                                const isPlaying = playingRecId === rec.id;
                                const isCurrentTrack = activeAudioRecId === rec.id;
                                const totalDur = Math.max(
                                  1,
                                  Number((isCurrentTrack && audioDurationSec > 0 ? audioDurationSec : rec.durationSec) || 1)
                                );
                                const currentPos = isCurrentTrack ? Math.min(totalDur, Math.max(0, audioCurrentSec)) : 0;
                                const isEditingTitle = editingRecId === rec.id;
                                const dt = new Date(rec.createdAt || Date.now());
                                const dateLabel =
                                  String(dt.getDate()).padStart(2, '0') +
                                  '/' +
                                  String(dt.getMonth() + 1).padStart(2, '0') +
                                  ' ' +
                                  String(dt.getHours()).padStart(2, '0') +
                                  ':' +
                                  String(dt.getMinutes()).padStart(2, '0');

                                return (
                                  <div
                                    key={rec.id}
                                    id={'item-rec-' + rec.id}
                                    className="scroll-mt-24 rounded-2xl p-3 bg-zinc-950/75 border border-zinc-800/80 space-y-2.5 overflow-hidden"
                                  >
                                    <div className="flex items-start justify-between gap-2">
                                      <div className="min-w-0 flex-1">
                                        {isEditingTitle ? (
                                          <div className="flex items-center gap-1.5 w-full mb-1">
                                            <input
                                              type="text"
                                              maxLength={45} value={editingRecTitleText}
                                              onChange={(e) => setEditingRecTitleText(e.target.value)}
                                              onKeyDown={(e) => {
                                                if (e.key === 'Enter') handleSaveRecordingTitle(rec.id);
                                                if (e.key === 'Escape') {
                                                  setEditingRecId(null);
                                                  setEditingRecTitleText('');
                                                }
                                              }}
                                              placeholder="Título do áudio"
                                              className="flex-1 min-w-0 bg-zinc-900 border border-emerald-500/50 rounded-xl px-2.5 py-1.5 text-xs text-zinc-100 focus:outline-none"
                                              autoFocus
                                            />
                                            <button
                                              type="button"
                                              onClick={() => handleSaveRecordingTitle(rec.id)}
                                              className="px-2.5 py-1.5 rounded-xl bg-emerald-400 text-zinc-950 text-[10px] font-extrabold shrink-0"
                                            >
                                              OK
                                            </button>
                                          </div>
                                        ) : (
                                          <div className="flex items-center gap-2 min-w-0">
                                            <h4
                                              onClick={() => {
                                                setEditingRecId(rec.id);
                                                setEditingRecTitleText(rec.title || 'Gravação de voz');
                                              }}
                                              className="text-xs font-bold text-zinc-100  cursor-pointer hover:text-emerald-300 transition min-w-0 max-w-full [overflow-wrap:anywhere] break-words leading-snug"
                                            >
                                              {rec.title || 'Gravação de voz'}
                                            </h4>
                                            <button
                                              type="button"
                                              onClick={() => {
                                                setEditingRecId(rec.id);
                                                setEditingRecTitleText(rec.title || 'Gravação de voz');
                                              }}
                                              title="Renomear gravação"
                                              aria-label="Renomear gravação"
                                              className="p-1 rounded-lg bg-zinc-900/90 hover:bg-zinc-800 border border-zinc-800/80 text-zinc-300 hover:text-emerald-300 shrink-0 transition"
                                            >
                                              <Pencil className="w-3 h-3" />
                                            </button>
                                          </div>
                                        )}
                                        <div className="flex items-center gap-1.5 flex-wrap mt-1">
                                          <span className="px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-300 text-[10px] font-bold tabular-nums">
                                            {formatDurationMMSS(rec.durationSec)}
                                          </span>
                                          {areaObj && (
                                            <span className={'px-1.5 py-0.5 rounded border text-[10px] font-bold ' + areaObj.badge}>
                                              {areaObj.label}
                                            </span>
                                          )}
                                          {(rec.source === 'diary' ||
                                            (Array.isArray(state.diaryEntries) &&
                                              state.diaryEntries.some((de) =>
                                                getEntryAudioList(de).some(
                                                  (att) =>
                                                    att.sourceRecId === rec.id ||
                                                    (rec.filePath && att.filePath === rec.filePath) ||
                                                    (rec.audioDataUrl && att.audioDataUrl === rec.audioDataUrl)
                                                )
                                              ))) && (
                                            <span className="px-1.5 py-0.5 rounded border bg-amber-500/15 border-amber-500/35 text-amber-300 text-[10px] font-extrabold">
                                              Diário
                                            </span>
                                          )}
                                          <span className="text-[10px] text-zinc-500 tabular-nums">{dateLabel}</span>
                                        </div>
                                      </div>

                                      <div className="flex items-center gap-1.5 shrink-0">
                                        <button
                                          type="button"
                                          onClick={() => handleTogglePlayRecording(rec)}
                                          className={'px-2.5 py-1.5 rounded-xl text-[11px] font-bold border transition ' + (
                                            isPlaying
                                              ? 'bg-amber-500/20 border-amber-500/40 text-amber-300'
                                              : 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300'
                                          )}
                                        >
                                          {isPlaying ? 'Pausar' : 'Ouvir'}
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => handleSendRecordingToDiary(rec)}
                                          title="Transformar em registro do diário"
                                          className="px-2.5 py-1.5 rounded-xl text-[11px] font-bold border bg-amber-500/15 hover:bg-amber-500/25 border-amber-500/35 text-amber-300 whitespace-nowrap transition"
                                        >
                                          Virar diário
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => handleDeleteRecording(rec.id)}
                                          className="px-2 py-1.5 rounded-lg text-[10px] text-zinc-400 hover:text-rose-300 transition"
                                        >
                                          ✕
                                        </button>
                                      </div>
                                    </div>

                                    <div className="space-y-1.5 pt-0.5">
                                      <div className="flex items-center gap-2">
                                        <button
                                          type="button"
                                          onClick={() => handleSkipRecording(rec, -5)}
                                          className="px-1.5 py-0.5 rounded-md bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-[10px] font-bold text-zinc-300 tabular-nums shrink-0 transition"
                                        >
                                          -5s
                                        </button>
                                        <input
                                          type="range"
                                          min={0}
                                          max={totalDur}
                                          step={0.1}
                                          value={currentPos}
                                          onChange={(e) => handleSeekRecording(rec, parseFloat(e.target.value))}
                                          aria-label="Progresso do áudio"
                                          className="flex-1 h-1.5 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-emerald-400"
                                        />
                                        <button
                                          type="button"
                                          onClick={() => handleSkipRecording(rec, 5)}
                                          className="px-1.5 py-0.5 rounded-md bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-[10px] font-bold text-zinc-300 tabular-nums shrink-0 transition"
                                        >
                                          +5s
                                        </button>
                                      </div>
                                      <div className="flex items-center justify-between text-[10px] text-zinc-400 tabular-nums px-0.5">
                                        <span>{formatDurationMMSS(Math.floor(currentPos))}</span>
                                        <span>{formatDurationMMSS(Math.floor(totalDur))}</span>
                                      </div>
                                    </div>

                                    <div className="flex items-center justify-between gap-1.5 pt-1 border-t border-zinc-800/60">
                                      <button
                                        type="button"
                                        onClick={() => handleShareRecording(rec)}
                                        className="px-2.5 py-1 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-[10px] font-bold text-sky-300 transition"
                                      >
                                        Compartilhar
                                      </button>
                                      <div className="flex items-center gap-1.5">
                                        <button
                                          type="button"
                                          onClick={() => handleConvertRecordingToNote(rec)}
                                          className="px-2.5 py-1 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-[10px] font-bold text-zinc-300 transition"
                                        >
                                          Virar nota
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => handleConvertRecordingToTodo(rec)}
                                          className="px-2.5 py-1 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-[10px] font-bold text-emerald-300 transition"
                                        >
                                          Virar tarefa
                                        </button>
                                      </div>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          ) : (
                            <p className="text-xs text-zinc-400 text-center py-4">
                              Nenhuma gravação salva ainda.
                            </p>
                          )}
                        </section>
                      </div>
                    );
                  })() : tasksSectionMode === 'notes' ? (
                    <div className="space-y-4">
                      <form onSubmit={handleAddNote} className="bg-zinc-900/75 border border-zinc-800 rounded-3xl p-4 space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <div className="min-w-0 flex-1">
                            <h3 className="text-sm font-bold text-zinc-100">Nova nota</h3>
                            <span className="text-[11px] text-zinc-400 block">Rascunhos e ideias</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => setShowNewNoteCard((prev) => !prev)}
                            className="px-3 py-1.5 rounded-xl bg-zinc-950/90 hover:bg-zinc-800 border border-zinc-800 text-xs font-semibold text-emerald-300 transition shrink-0"
                          >
                            {showNewNoteCard ? 'Ocultar' : 'Abrir'}
                          </button>
                        </div>

                        {showNewNoteCard && (
                          <div className="pt-2.5 border-t border-zinc-800/80 space-y-3">
                        <input
                          type="text"
                          maxLength={50} value={noteTitle}
                          onChange={(e) => setNoteTitle(e.target.value)}
                          placeholder="Título da nota (opcional)"
                          className="w-full bg-zinc-950 border border-zinc-800 rounded-2xl px-3.5 py-2 text-xs text-zinc-100 focus:outline-none focus:border-emerald-500/50"
                        />

                        <textarea
                          rows={3}
                          maxLength={2000} value={noteContent}
                          onChange={(e) => setNoteContent(e.target.value)}
                          placeholder="Escreva anotações, resumos, roteiros ou ideias..."
                          className="w-full bg-zinc-950 border border-zinc-800 rounded-2xl px-3.5 py-2.5 text-xs text-zinc-100 focus:outline-none focus:border-emerald-500/50 resize-none"
                        />

                        <div className="space-y-1.5">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 block">
                            Área
                          </span>
                          <div className="grid grid-cols-4 gap-1.5">
                            {TODO_AREAS.map((area) => (
                              <button
                                key={area.id}
                                type="button"
                                onClick={() => setNoteArea(area.id)}
                                className={'py-2 px-1.5 rounded-xl border text-[11px] font-bold truncate transition ' + (
                                  noteArea === area.id
                                    ? area.badge + ' ring-1 ring-white/15'
                                    : 'bg-zinc-950/70 border-zinc-800 text-zinc-400'
                                )}
                              >
                                {area.label}
                              </button>
                            ))}
                          </div>
                        </div>

                        <div className="flex justify-end pt-1">
                          <button
                            type="submit"
                            className="px-4 py-2 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-zinc-950 font-bold text-xs transition"
                          >
                            Salvar nota
                          </button>
                        </div>
                          </div>
                        )}
                      </form>

                      <section className="bg-zinc-900/75 border border-zinc-800 rounded-3xl p-4 space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="text-sm font-bold text-zinc-100">Suas notas</h3>
                          <span className="text-[11px] text-zinc-400 tabular-nums">{filteredNotes.length}</span>
                        </div>

                        <div className="space-y-2">
                          <div className="relative">
                            <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
                            <input
                              type="text"
                              maxLength={40}
                              value={noteSearchQuery}
                              onChange={(e) => setNoteSearchQuery(e.target.value.slice(0, 40))}
                              placeholder="Buscar nas notas..."
                              className="w-full bg-zinc-950 border border-zinc-800 rounded-xl pl-8 pr-3 py-1.5 text-xs text-zinc-100 focus:outline-none focus:border-emerald-500/50"
                            />
                          </div>

                          <div className="relative">
                            <select
                              value={noteAreaFilter}
                              onChange={(e) => setNoteAreaFilter(e.target.value)}
                              className="w-full appearance-none bg-zinc-950 border border-zinc-800 rounded-xl pl-3 pr-8 py-1.5 text-[11px] text-zinc-200 focus:outline-none focus:border-emerald-500/50"
                            >
                              <option value="all">Área: Todas</option>
                              {TODO_AREAS.map((a) => (
                                <option key={a.id} value={a.id}>{a.label}</option>
                              ))}
                            </select>
                            <ChevronDown className="w-3.5 h-3.5 text-zinc-400 pointer-events-none absolute right-3 top-1/2 -translate-y-1/2" />
                          </div>
                        </div>

                        {filteredNotes.length > 0 ? (
                          <div className="space-y-2.5">
                            {filteredNotes.map((n) => {
                              const areaObj = TODO_AREAS.find((a) => a.id === n.area);
                              const dateLabel = formatNoteDate(n.updatedAt || n.createdAt);
                              return (
                                <div
                                  key={n.id}
                                  id={'item-note-' + n.id}
                                  onClick={() => {
                                    setActiveNoteId(n.id);
                                    setEditingNoteId(null);
                                  }}
                                  className={'rounded-2xl p-3.5 space-y-2 border overflow-hidden cursor-pointer active:scale-[0.99] transition ' + (
                                    n.pinned
                                      ? 'bg-emerald-950/20 border-emerald-500/35 hover:border-emerald-500/55'
                                      : 'bg-zinc-950/75 border-zinc-800/80 hover:border-zinc-700'
                                  )}
                                >
                                  <div className="flex items-start justify-between gap-2 min-w-0">
                                    <div className="min-w-0 flex-1">
                                      <h4 className="text-xs font-bold text-zinc-100 min-w-0 max-w-full [overflow-wrap:anywhere] break-words leading-snug line-clamp-1">
                                        {n.title || 'Sem título'}
                                      </h4>
                                      {n.content && (
                                        <p className="text-xs text-zinc-400 leading-relaxed mt-1 min-w-0 max-w-full [overflow-wrap:anywhere] break-words line-clamp-2">
                                          {n.content}
                                        </p>
                                      )}
                                      <div className="flex items-center gap-1.5 flex-wrap mt-2">
                                        {areaObj && (
                                          <span className={'px-1.5 py-0.5 rounded border text-[10px] font-bold ' + areaObj.badge}>
                                            {areaObj.label}
                                          </span>
                                        )}
                                        {dateLabel && (
                                          <span className="text-[10px] text-zinc-500 tabular-nums">
                                            {dateLabel}
                                          </span>
                                        )}
                                      </div>
                                    </div>

                                    <div
                                      className="flex items-center gap-1 shrink-0"
                                      onClick={(e) => e.stopPropagation()}
                                    >
                                      <button
                                        type="button"
                                        onClick={() => handleTogglePinNote(n.id)}
                                        title={n.pinned ? 'Desafixar nota' : 'Fixar nota'}
                                        className={'px-2 py-1 rounded-lg text-[10px] font-bold border transition ' + (
                                          n.pinned
                                            ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300'
                                            : 'bg-zinc-900 border-zinc-800 text-zinc-400'
                                        )}
                                      >
                                        {n.pinned ? 'Fixada' : 'Fixar'}
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setActiveNoteId(n.id);
                                          startEditingNote(n);
                                        }}
                                        title="Editar nota"
                                        className="p-1.5 rounded-lg bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-emerald-300 transition"
                                      >
                                        <Pencil className="w-3 h-3" />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => handleDeleteNote(n.id)}
                                        title="Excluir nota"
                                        className="px-1.5 py-1 rounded-lg text-[10px] text-zinc-400 hover:text-rose-300 transition"
                                      >
                                        ✕
                                      </button>
                                    </div>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        ) : (
                          <p className="text-xs text-zinc-400 text-center py-4">
                            Nenhuma nota encontrada.
                          </p>
                        )}
                      </section>

            {/* Diário pessoal recolhível: Registros diários, acontecimentos importantes, fotos, retrospectivas e linha do tempo */}
            {(() => {
              const allDiary = Array.isArray(state.diaryEntries) ? state.diaryEntries : [];
              const sortedDiary = [...allDiary].sort((a, b) => {
                const cmpDate = String(b.dateKey || '').localeCompare(String(a.dateKey || ''));
                if (cmpDate !== 0) return cmpDate;
                return Number(b.createdAt || 0) - Number(a.createdAt || 0);
              });
              const milestonesOnly = sortedDiary.filter((e) => Boolean(e.isMilestone));
              const photosCount = sortedDiary.filter((e) => Boolean(e.photoDataUrl)).length;

              const MOODS = [
                { id: 'focado', label: 'Focado' },
                { id: 'energizado', label: 'Energizado' },
                { id: 'tranquilo', label: 'Tranquilo' },
                { id: 'cansado', label: 'Cansado' }
              ];

              const formatDatePt = (dk) => {
                const m = String(dk || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
                if (!m) return dk || '';
                return `${m[3]}/${m[2]}/${m[1]}`;
              };

              // Build unified chronological timeline (diary entries + completed workouts + fasting completions)
              const workoutLogs = Array.isArray(state.workoutHistory) ? state.workoutHistory : [];
              const unifiedTimeline = [
                ...sortedDiary.map((d) => ({
                  id: 'tl_d_' + d.id,
                  dateKey: d.dateKey || getTodayKey(),
                  sortTs: Number(d.createdAt || 0),
                  kind: d.isMilestone ? 'milestone' : 'diary',
                  badge: d.isMilestone ? 'Acontecimento importante' : 'Diário',
                  title: d.title || 'Registro do dia',
                  text: d.text || '',
                  mood: d.mood || '',
                  photoDataUrl: d.photoDataUrl || '',
                  audioAttachments: getEntryAudioList(d),
                  rawEntry: d
                })),
                ...workoutLogs.slice(0, 30).map((w, idx) => ({
                  id: 'tl_w_' + (w.id || idx),
                  dateKey: String(w.dateKey || w.date || getTodayKey()).slice(0, 10),
                  sortTs: Number(w.completedAt || w.timestamp || 0),
                  kind: 'workout',
                  badge: 'Treino concluído',
                  title: w.routineName || 'Sessão de treino',
                  text: w.totalSets ? `${w.totalSets} séries registradas` : '',
                  mood: '',
                  photoDataUrl: '',
                  rawEntry: null
                }))
              ].sort((a, b) => {
                const cmp = String(b.dateKey || '').localeCompare(String(a.dateKey || ''));
                if (cmp !== 0) return cmp;
                return Number(b.sortTs || 0) - Number(a.sortTs || 0);
              });

              const globalTimelineAll = buildGlobalTimelineEvents(state);
              const activeDaySet = new Set(globalTimelineAll.map((ev) => ev.dateKey));
              const tlSearchNorm = String(tlQuery || '').trim().toLowerCase();
              const tlRangeFiltered = globalTimelineAll.filter((ev) => {
                if (tlCategory !== 'all' && ev.category !== tlCategory) return false;
                if (tlSearchNorm && !ev.searchText.includes(tlSearchNorm)) return false;
                if (tlRangeMode === 'day') {
                  return ev.dateKey === tlSelectedDate;
                }
                const daysWindow = tlRangeMode === '30d' ? 30 : 7;
                const refNow = new Date();
                const minD = new Date(refNow.getFullYear(), refNow.getMonth(), refNow.getDate() - (daysWindow - 1));
                const minKey = getTodayKey(minD);
                const maxKey = getTodayKey(refNow);
                return ev.dateKey >= minKey && ev.dateKey <= maxKey;
              });
              const tlGroupedByDay = Object.entries(
                tlRangeFiltered.reduce((acc, ev) => {
                  if (!acc[ev.dateKey]) acc[ev.dateKey] = [];
                  acc[ev.dateKey].push(ev);
                  return acc;
                }, {})
              );
              const todayRecentEvents = globalTimelineAll
                .filter((ev) => ev.dateKey === getTodayKey())
                .slice(0, 4);

              // Retrospective stats
              const nowObj = new Date();
              const todayStr = getTodayKey(nowObj);
              const monthPrefix = todayStr.slice(0, 7);
              const cutoffDays = diaryRetroPeriod === '30d' ? 30 : 7;
              const cutoffDate = new Date(nowObj.getFullYear(), nowObj.getMonth(), nowObj.getDate() - (cutoffDays - 1));
              const cutoffStr = getTodayKey(cutoffDate);

              const inRetroWindow = (dk) => {
                if (!dk) return false;
                if (diaryRetroPeriod === 'month') return String(dk).startsWith(monthPrefix);
                return String(dk) >= cutoffStr && String(dk) <= todayStr;
              };

              const retroEntries = sortedDiary.filter((e) => inRetroWindow(e.dateKey));
              const retroMilestones = retroEntries.filter((e) => Boolean(e.isMilestone));
              const retroPhotos = retroEntries.filter((e) => Boolean(e.photoDataUrl));
              const retroWorkouts = workoutLogs.filter((w) =>
                inRetroWindow(String(w.dateKey || w.date || '').slice(0, 10))
              );
              const fastingDates = Array.isArray(state.intermittentFasting?.completedDates)
                ? state.intermittentFasting.completedDates
                : [];
              const retroFasts = fastingDates.filter((dk) => inRetroWindow(dk));

              return (
                <section id="section-diary" className="scroll-mt-20 bg-zinc-900/60 border border-zinc-800/70 rounded-3xl p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-10 h-10 rounded-2xl bg-amber-500/15 border border-amber-500/30 text-amber-300 flex items-center justify-center shrink-0">
                        <BookOpen className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <h3 className="font-semibold text-sm text-zinc-100 truncate">
                            Diário pessoal
                          </h3>
                          {sortedDiary.length > 0 && (
                            <span className="px-2 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/35 text-[10px] font-bold text-amber-300 tabular-nums shrink-0">
                              {sortedDiary.length}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-zinc-400">
                          {sortedDiary.length === 0
                            ? 'Registros, marcos, fotos e áudios'
                            : `${milestonesOnly.length} marco(s) • ${photosCount} foto(s)`}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setShowDiaryPanel((prev) => !prev)}
                      className="px-3.5 py-2 rounded-xl bg-zinc-950 border border-zinc-800 hover:border-zinc-700 text-xs font-bold text-zinc-200 whitespace-nowrap shrink-0 transition"
                    >
                      {showDiaryPanel ? 'Ocultar' : 'Abrir'}
                    </button>
                  </div>

                  {showDiaryPanel && (
                    <div className="pt-2.5 border-t border-zinc-800/80 space-y-3">
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 bg-zinc-950 p-1.5 rounded-2xl border border-zinc-800">
                        {[
                          { id: 'today', label: 'Registros' },
                          { id: 'milestones', label: 'Marcos' },
                          { id: 'timeline', label: 'Timeline' },
                          { id: 'retrospective', label: 'Resumo' }
                        ].map((tabItem) => (
                          <button
                            key={'diary_tab_' + tabItem.id}
                            type="button"
                            onClick={() => setDiarySubTab(tabItem.id)}
                            className={
                              'py-1.5 px-2 rounded-xl text-[11px] font-extrabold transition whitespace-nowrap ' +
                              (diarySubTab === tabItem.id
                                ? 'bg-amber-400 text-zinc-950'
                                : 'text-zinc-400 hover:text-zinc-200')
                            }
                          >
                            {tabItem.label}
                          </button>
                        ))}
                      </div>

                      {diarySubTab === 'today' && (
                        <div className="space-y-3">
                          <div className="p-3 rounded-2xl bg-zinc-950/90 border border-zinc-800 space-y-2.5">
                            <div className="grid grid-cols-2 gap-2">
                              <label className="bg-zinc-900 border border-zinc-800 rounded-xl px-2.5 py-1.5 block">
                                <span className="text-[10px] font-bold text-zinc-400 block">Data</span>
                                <input
                                  type="date"
                                  value={diaryDateDraft}
                                  onChange={(e) => setDiaryDateDraft(e.target.value || getTodayKey())}
                                  className="w-full bg-transparent text-xs font-bold text-zinc-100 tabular-nums focus:outline-none mt-0.5"
                                />
                              </label>

                              <div className="bg-zinc-900 border border-zinc-800 rounded-xl px-2.5 py-1.5">
                                <span className="text-[10px] font-bold text-zinc-400 block">Estado</span>
                                <select
                                  value={diaryMoodDraft}
                                  onChange={(e) => setDiaryMoodDraft(e.target.value)}
                                  className="w-full bg-transparent text-xs font-bold text-zinc-100 focus:outline-none mt-0.5"
                                >
                                  {MOODS.map((m) => (
                                    <option key={m.id} value={m.id} className="bg-zinc-900 text-zinc-100">
                                      {m.label}
                                    </option>
                                  ))}
                                </select>
                              </div>
                            </div>

                            <input
                              type="text"
                              maxLength={60}
                              value={diaryTitleDraft}
                              onChange={(e) => setDiaryTitleDraft(e.target.value.slice(0, 60))}
                              placeholder="Título ou acontecimento do dia (opcional)"
                              className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-amber-400/50"
                            />

                            <textarea
                              rows={3}
                              maxLength={2000}
                              value={diaryTextDraft}
                              onChange={(e) => setDiaryTextDraft(e.target.value.slice(0, 2000))}
                              placeholder="Escreva como foi seu dia, reflexões, conquistas ou lembranças..."
                              className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-amber-400/50 resize-none"
                            />

                            {diaryPhotoDraft && (
                              <div className="relative rounded-2xl overflow-hidden border border-zinc-800 bg-zinc-900">
                                <img
                                  src={diaryPhotoDraft}
                                  alt="Prévia da foto"
                                  className="w-full max-h-44 object-cover"
                                />
                                <button
                                  type="button"
                                  onClick={() => setDiaryPhotoDraft('')}
                                  className="absolute top-2 right-2 p-1.5 rounded-xl bg-black/75 text-zinc-200 hover:text-rose-300 border border-zinc-700"
                                >
                                  <X className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            )}

                            {Array.isArray(diaryAudioDrafts) && diaryAudioDrafts.length > 0 && (
                              <div className="space-y-1.5">
                                {diaryAudioDrafts.map((audItem, aIdx) => {
                                  const draftPlayKey = 'diary_draft_audio_' + (audItem.id || aIdx);
                                  return (
                                    <div
                                      key={draftPlayKey}
                                      className="p-2.5 rounded-xl bg-zinc-900 border border-emerald-500/35 flex items-center justify-between gap-2"
                                    >
                                      <div className="min-w-0">
                                        <span className="text-xs font-bold text-zinc-100 block truncate">
                                          {audItem.title || 'Áudio anexado'}
                                        </span>
                                        <span className="text-[10px] text-emerald-300 tabular-nums">
                                          Duração: {formatDurationMMSS(audItem.durationSec)}
                                        </span>
                                      </div>
                                      <div className="flex items-center gap-1.5 shrink-0">
                                        <button
                                          type="button"
                                          onClick={() => handlePlayDiaryAudio(audItem, draftPlayKey)}
                                          className="px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-500/35 text-[11px] font-bold text-emerald-300"
                                        >
                                          {playingRecId === draftPlayKey ? 'Pausar' : 'Ouvir'}
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() =>
                                            setDiaryAudioDrafts((prev) =>
                                              (Array.isArray(prev) ? prev : []).filter((_, idx) => idx !== aIdx)
                                            )
                                          }
                                          className="p-1 rounded-lg bg-zinc-950 border border-zinc-800 text-zinc-400 hover:text-rose-300"
                                        >
                                          <X className="w-3.5 h-3.5" />
                                        </button>
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            )}

                            <div className="grid grid-cols-2 gap-2">
                              <label className="w-full px-2.5 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-[11px] font-bold text-zinc-200 flex items-center justify-center gap-1.5 cursor-pointer transition">
                                <Camera className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                                <span className="truncate">{diaryPhotoDraft ? 'Trocar foto' : 'Adicionar foto'}</span>
                                <input
                                  type="file"
                                  accept="image/*"
                                  onChange={(e) => {
                                    const f = e.target.files && e.target.files[0];
                                    if (f) handleDiaryPhotoSelect(f);
                                    e.target.value = '';
                                  }}
                                  className="hidden"
                                />
                              </label>

                              {!isRecordingDiaryVoice ? (
                                <button
                                  type="button"
                                  onClick={startDiaryVoiceRecording}
                                  className="w-full px-2.5 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-[11px] font-bold text-zinc-200 flex items-center justify-center gap-1.5 transition"
                                >
                                  <Mic className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                                  <span className="truncate">Gravar áudio</span>
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={stopDiaryVoiceRecording}
                                  className="w-full px-2.5 py-2 rounded-xl bg-rose-500/20 border border-rose-500/45 text-[11px] font-extrabold text-rose-300 flex items-center justify-center gap-1.5 tabular-nums transition"
                                >
                                  <Square className="w-3 h-3 fill-current shrink-0" />
                                  <span className="truncate">Parar ({formatDurationMMSS(diaryRecordingSec)})</span>
                                </button>
                              )}

                              <button
                                type="button"
                                onClick={() => {
                                  if (Array.isArray(state.recordings) && state.recordings.length > 0) {
                                    setDiaryAudioPickerOpen((prev) => !prev);
                                  } else {
                                    triggerToast('Nenhum áudio salvo ainda na aba Áudio');
                                  }
                                }}
                                className={
                                  'w-full px-2.5 py-2 rounded-xl border text-[11px] font-bold flex items-center justify-center gap-1.5 transition ' +
                                  (diaryAudioPickerOpen
                                    ? 'bg-emerald-500/20 border-emerald-500/45 text-emerald-300'
                                    : Array.isArray(state.recordings) && state.recordings.length > 0
                                    ? 'bg-zinc-900 hover:bg-zinc-800 border-zinc-800 text-zinc-200'
                                    : 'bg-zinc-900/60 border-zinc-800/70 text-zinc-500')
                                }
                              >
                                <Volume2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                                <span className="truncate">Escolher áudio</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => setDiaryMilestoneDraft((prev) => !prev)}
                                className={
                                  'w-full px-2.5 py-2 rounded-xl border text-[11px] font-bold flex items-center justify-center gap-1.5 transition ' +
                                  (diaryMilestoneDraft
                                    ? 'bg-amber-500/20 border-amber-500/45 text-amber-300'
                                    : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-zinc-200')
                                }
                              >
                                <Flag className="w-3.5 h-3.5 shrink-0" />
                                <span className="truncate">Importante</span>
                              </button>
                            </div>

                            {diaryAudioPickerOpen && Array.isArray(state.recordings) && state.recordings.length > 0 && (
                              <div className="p-2.5 rounded-xl bg-zinc-900 border border-zinc-800 space-y-1.5">
                                <div className="flex items-center justify-between">
                                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-zinc-400">
                                    Áudios salvos ({state.recordings.length})
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => setDiaryAudioPickerOpen(false)}
                                    className="text-[10px] font-bold text-zinc-400 hover:text-zinc-200"
                                  >
                                    Fechar
                                  </button>
                                </div>
                                <div className="max-h-36 overflow-y-auto space-y-1 pr-0.5">
                                  {state.recordings.map((recItem) => {
                                    const dtR = new Date(recItem.createdAt || Date.now());
                                    const dtLabel =
                                      String(dtR.getDate()).padStart(2, '0') +
                                      '/' +
                                      String(dtR.getMonth() + 1).padStart(2, '0');
                                    const isSelectedRec = Array.isArray(diaryAudioDrafts) && diaryAudioDrafts.some((a) => a.sourceRecId === recItem.id);
                                    return (
                                      <button
                                        key={'pick_rec_' + recItem.id}
                                        type="button"
                                        onClick={() => {
                                          if (isSelectedRec) {
                                            setDiaryAudioDrafts((prev) =>
                                              (Array.isArray(prev) ? prev : []).filter((a) => a.sourceRecId !== recItem.id)
                                            );
                                            triggerToast('Áudio removido do registro');
                                          } else {
                                            setDiaryAudioDrafts((prev) => [
                                              ...(Array.isArray(prev) ? prev : []),
                                              {
                                                id: 'da_' + Date.now() + '_' + randSuffix(6),
                                                title: recItem.title || 'Gravação de voz',
                                                durationSec: Math.max(1, Number(recItem.durationSec || 1)),
                                                audioDataUrl: recItem.audioDataUrl || '',
                                                filePath: recItem.filePath || '',
                                                sourceRecId: recItem.id
                                              }
                                            ]);
                                            triggerToast('Áudio adicionado ao registro');
                                          }
                                        }}
                                        className={
                                          'w-full p-2 rounded-lg border text-left flex items-center justify-between gap-2 transition ' +
                                          (isSelectedRec
                                            ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-200'
                                            : 'bg-zinc-950/90 hover:bg-zinc-950 border-zinc-800 text-zinc-200')
                                        }
                                      >
                                        <span className="text-[11px] font-bold truncate">
                                          {recItem.title || 'Gravação de voz'}
                                        </span>
                                        <span className="text-[10px] text-zinc-400 tabular-nums shrink-0">
                                          {formatDurationMMSS(recItem.durationSec)} • {dtLabel}
                                        </span>
                                      </button>
                                    );
                                  })}
                                </div>
                              </div>
                            )}

                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={handleSaveDiaryEntry}
                                className="flex-1 py-2 px-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-zinc-950 font-extrabold text-xs transition"
                              >
                                {editingDiaryId ? 'Atualizar registro' : 'Salvar no diário'}
                              </button>
                              {editingDiaryId && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingDiaryId(null);
                                    setDiaryTitleDraft('');
                                    setDiaryTextDraft('');
                                    setDiaryMilestoneDraft(false);
                                    setDiaryPhotoDraft('');
                                  }}
                                  className="py-2 px-3 rounded-xl bg-zinc-900 border border-zinc-700 text-xs font-bold text-zinc-300"
                                >
                                  Cancelar
                                </button>
                              )}
                            </div>
                          </div>

                          <div className="space-y-2">
                            {sortedDiary.length === 0 ? (
                              <p className="text-xs text-zinc-500 text-center py-2">
                                Nenhum registro salvo ainda. Comece registrando seu dia acima.
                              </p>
                            ) : (
                              sortedDiary.slice(0, 12).map((entry) => (
                                <div
                                  key={entry.id}
                                  id={'item-diary-' + entry.id}
                                  className={
                                    'scroll-mt-24 p-3 rounded-2xl border space-y-2 ' +
                                    (entry.isMilestone
                                      ? 'bg-amber-500/10 border-amber-500/35'
                                      : 'bg-zinc-950/90 border-zinc-800')
                                  }
                                >
                                  <div className="flex items-start justify-between gap-2">
                                    <div className="min-w-0">
                                      <div className="flex items-center gap-1.5 flex-wrap">
                                        <span className="text-[10px] font-bold text-zinc-400 tabular-nums">
                                          {formatDatePt(entry.dateKey)}
                                        </span>
                                        {entry.isMilestone && (
                                          <span className="px-2 py-0.5 rounded-full bg-amber-500/20 border border-amber-500/40 text-[10px] font-extrabold text-amber-300">
                                            Marco
                                          </span>
                                        )}
                                        {entry.mood && (
                                          <span className="px-2 py-0.5 rounded-full bg-zinc-900 border border-zinc-800 text-[10px] font-semibold text-zinc-300 capitalize">
                                            {entry.mood}
                                          </span>
                                        )}
                                      </div>
                                      {entry.title && (
                                        <h4 className="text-xs font-extrabold text-zinc-100 mt-1">
                                          {entry.title}
                                        </h4>
                                      )}
                                    </div>

                                    <div className="flex items-center gap-1 shrink-0">
                                      <button
                                        type="button"
                                        onClick={() => handleEditDiaryEntry(entry)}
                                        title="Editar registro"
                                        className="px-2 py-1 rounded-lg bg-zinc-900 border border-zinc-800 text-[10px] font-bold text-zinc-300 hover:text-amber-300 transition"
                                      >
                                        Editar
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => handleDeleteDiaryEntry(entry.id)}
                                        title="Excluir registro"
                                        className="p-1.5 rounded-lg bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-rose-300"
                                      >
                                        <Trash2 className="w-3 h-3" />
                                      </button>
                                    </div>
                                  </div>

                                  {entry.text && (
                                    <p className="text-xs text-zinc-300 leading-relaxed whitespace-pre-line">
                                      {entry.text}
                                    </p>
                                  )}

                                  {getEntryAudioList(entry).length > 0 && (
                                    <div className="space-y-1.5">
                                      {getEntryAudioList(entry).map((att, aIdx) => {
                                        const ePlayKey = 'diary_entry_' + entry.id + '_' + aIdx;
                                        return (
                                          <div
                                            key={ePlayKey}
                                            className="p-2.5 rounded-xl bg-zinc-900/95 border border-zinc-800 flex items-center justify-between gap-2"
                                          >
                                            <div className="flex items-center gap-2 min-w-0">
                                              <Mic className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                                              <span className="text-[11px] font-bold text-zinc-200 truncate">
                                                {att.title || 'Áudio do diário'}
                                              </span>
                                              <span className="text-[10px] text-zinc-400 tabular-nums shrink-0">
                                                ({formatDurationMMSS(att.durationSec)})
                                              </span>
                                            </div>
                                            <button
                                              type="button"
                                              onClick={() => handlePlayDiaryAudio(att, ePlayKey)}
                                              className="px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-500/35 text-[11px] font-bold text-emerald-300 shrink-0"
                                            >
                                              {playingRecId === ePlayKey ? 'Pausar' : 'Ouvir'}
                                            </button>
                                          </div>
                                        );
                                      })}
                                    </div>
                                  )}

                                  {entry.photoDataUrl && (
                                    <button
                                      type="button"
                                      onClick={() => setDiaryPhotoViewerSrc(entry.photoDataUrl)}
                                      className="block w-full rounded-xl overflow-hidden border border-zinc-800"
                                    >
                                      <img
                                        src={entry.photoDataUrl}
                                        alt={entry.title || 'Fotografia'}
                                        className="w-full max-h-40 object-cover"
                                      />
                                    </button>
                                  )}
                                </div>
                              ))
                            )}
                          </div>
                        </div>
                      )}

                      {diarySubTab === 'milestones' && (
                        <div className="space-y-2">
                          {milestonesOnly.length === 0 ? (
                            <p className="text-xs text-zinc-500 text-center py-4">
                              Nenhum acontecimento importante marcado ainda. Ative &quot;Acontecimento importante&quot; ao salvar um registro.
                            </p>
                          ) : (
                            milestonesOnly.map((entry) => (
                              <div
                                key={'ms_' + entry.id}
                                className="p-3 rounded-2xl bg-amber-500/10 border border-amber-500/35 space-y-1.5"
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <span className="text-[10px] font-extrabold text-amber-300 tabular-nums">
                                    {formatDatePt(entry.dateKey)}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => handleEditDiaryEntry(entry)}
                                    className="text-[10px] font-bold text-zinc-300 hover:text-amber-300"
                                  >
                                    Editar
                                  </button>
                                </div>
                                <h4 className="text-xs font-extrabold text-zinc-100">
                                  {entry.title || 'Acontecimento importante'}
                                </h4>
                                {entry.text && (
                                  <p className="text-xs text-zinc-300 leading-relaxed">
                                    {entry.text}
                                  </p>
                                )}
                                {entry.photoDataUrl && (
                                  <button
                                    type="button"
                                    onClick={() => setDiaryPhotoViewerSrc(entry.photoDataUrl)}
                                    className="block w-full rounded-xl overflow-hidden border border-amber-500/30 mt-1"
                                  >
                                    <img
                                      src={entry.photoDataUrl}
                                      alt={entry.title || 'Marco'}
                                      className="w-full max-h-36 object-cover"
                                    />
                                  </button>
                                )}
                              </div>
                            ))
                          )}
                        </div>
                      )}

                      {diarySubTab === 'timeline' && (
                        <div className="space-y-3">
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            <div className="bg-zinc-950/90 border border-zinc-800 rounded-2xl p-2.5 flex items-center justify-between gap-2">
                              <div>
                                <span className="text-[10px] text-zinc-400 block">Data selecionada</span>
                                <span className="text-xs font-bold text-zinc-100 tabular-nums">
                                  {formatDatePt(tlSelectedDate)}
                                  {activeDaySet.has(tlSelectedDate) ? ' • Com registros' : ''}
                                </span>
                              </div>
                              <input
                                type="date"
                                value={tlSelectedDate}
                                onChange={(e) => {
                                  if (e.target.value) setTlSelectedDate(e.target.value);
                                }}
                                className="bg-zinc-900 border border-zinc-800 rounded-xl px-2 py-1 text-xs text-zinc-100"
                              />
                            </div>

                            <div className="grid grid-cols-3 gap-1 bg-zinc-950/90 border border-zinc-800 rounded-2xl p-1">
                              {[
                                { id: 'day', label: 'Dia' },
                                { id: '7d', label: '7 dias' },
                                { id: '30d', label: '30 dias' }
                              ].map((rm) => (
                                <button
                                  key={'tl_rm_' + rm.id}
                                  type="button"
                                  onClick={() => setTlRangeMode(rm.id)}
                                  className={
                                    'py-1.5 px-2 rounded-xl text-[11px] font-bold transition ' +
                                    (tlRangeMode === rm.id
                                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                                      : 'text-zinc-400 hover:text-zinc-200')
                                  }
                                >
                                  {rm.label}
                                </button>
                              ))}
                            </div>
                          </div>

                          <input
                            type="text"
                            value={tlQuery}
                            onChange={(e) => setTlQuery(e.target.value)}
                            placeholder="Buscar acontecimento, treino, refeição, tarefa..."
                            className="w-full bg-zinc-950/90 border border-zinc-800 rounded-2xl px-3 py-2 text-xs text-zinc-100 placeholder:text-zinc-500 outline-none focus:border-sky-500/50"
                          />

                          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                            {TIMELINE_CATEGORIES.map((cat) => (
                              <button
                                key={'tl_cat_' + cat.id}
                                type="button"
                                onClick={() => setTlCategory(cat.id)}
                                className={
                                  'px-2.5 py-1 rounded-xl text-[11px] font-semibold whitespace-nowrap border transition ' +
                                  (tlCategory === cat.id
                                    ? 'bg-sky-500/20 text-sky-300 border-sky-500/40'
                                    : 'bg-zinc-950/80 text-zinc-400 border-zinc-800 hover:text-zinc-200')
                                }
                              >
                                {cat.label}
                              </button>
                            ))}
                          </div>

                          {tlGroupedByDay.length === 0 ? (
                            <div className="p-4 rounded-2xl bg-zinc-950/80 border border-zinc-800 text-center space-y-1">
                              <p className="text-xs font-semibold text-zinc-300">
                                Nenhum acontecimento encontrado
                              </p>
                              <p className="text-[11px] text-zinc-500">
                                Ajuste a data, o período, a categoria ou o termo de busca.
                              </p>
                            </div>
                          ) : (
                            <div className="space-y-3">
                              {tlGroupedByDay.map(([dk, dayEvents]) => (
                                <div key={'tl_day_' + dk} className="space-y-1.5">
                                  <div className="flex items-center justify-between px-1">
                                    <span className="text-[11px] font-extrabold text-emerald-400 tabular-nums">
                                      {formatDatePt(dk)}
                                    </span>
                                    <span className="text-[10px] text-zinc-400 tabular-nums">
                                      {dayEvents.length} {dayEvents.length === 1 ? 'evento' : 'eventos'}
                                    </span>
                                  </div>
                                  <div className="space-y-1.5 pl-2 border-l-2 border-zinc-800">
                                    {dayEvents.map((ev) => {
                                      const isExpanded = tlExpandedId === ev.id;
                                      return (
                                        <div
                                          key={ev.id}
                                          className="p-2.5 rounded-2xl bg-zinc-950/90 border border-zinc-800 space-y-1.5"
                                        >
                                          <div className="flex items-center justify-between gap-2">
                                            <div className="flex items-center gap-1.5 min-w-0">
                                              {ev.timeLabel && (
                                                <span className="text-[10px] font-bold text-sky-300 tabular-nums shrink-0">
                                                  {ev.timeLabel}
                                                </span>
                                              )}
                                              <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-300 truncate">
                                                {ev.badge}
                                              </span>
                                            </div>
                                            <div className="flex items-center gap-1 shrink-0">
                                              <button
                                                type="button"
                                                onClick={() => setTlExpandedId(isExpanded ? null : ev.id)}
                                                className="px-2 py-0.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-[10px] font-semibold text-zinc-300 transition"
                                              >
                                                {isExpanded ? 'Menos' : 'Detalhes'}
                                              </button>
                                              <button
                                                type="button"
                                                onClick={() => {
                                                  if (typeof handleOpenTimelineTarget === 'function') {
                                                    handleOpenTimelineTarget(ev.target);
                                                  }
                                                }}
                                                className="px-2 py-0.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/35 text-[10px] font-semibold text-emerald-300 transition"
                                              >
                                                Origem
                                              </button>
                                            </div>
                                          </div>

                                          <p className="text-xs font-bold text-zinc-100">{ev.title}</p>
                                          {ev.subtitle && (
                                            <p className="text-[11px] text-zinc-400">{ev.subtitle}</p>
                                          )}

                                          {isExpanded && ev.details && ev.details.length > 0 && (
                                            <div className="pt-1.5 mt-1 border-t border-zinc-800/80 space-y-1">
                                              {ev.details.map((det, dIdx) => (
                                                <p key={ev.id + '_det_' + dIdx} className="text-[11px] text-zinc-300">
                                                  {det}
                                                </p>
                                              ))}
                                            </div>
                                          )}

                                          {ev.photoDataUrl && (
                                            <button
                                              type="button"
                                              onClick={() => setDiaryPhotoViewerSrc(ev.photoDataUrl)}
                                              className="block w-full rounded-xl overflow-hidden border border-zinc-800 mt-1"
                                            >
                                              <img
                                                src={ev.photoDataUrl}
                                                alt={ev.title}
                                                className="w-full max-h-32 object-cover"
                                              />
                                            </button>
                                          )}
                                        </div>
                                      );
                                    })}
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      )}

                      {diarySubTab === 'retrospective' && (
                        <div className="space-y-2.5">
                          <div className="grid grid-cols-3 gap-1.5 bg-zinc-950 p-1 rounded-2xl border border-zinc-800">
                            {[
                              { id: '7d', label: '7 dias' },
                              { id: '30d', label: '30 dias' },
                              { id: 'month', label: 'Este mês' }
                            ].map((pItem) => (
                              <button
                                key={'retro_p_' + pItem.id}
                                type="button"
                                onClick={() => setDiaryRetroPeriod(pItem.id)}
                                className={
                                  'py-1.5 rounded-xl text-[11px] font-bold transition ' +
                                  (diaryRetroPeriod === pItem.id
                                    ? 'bg-amber-400 text-zinc-950'
                                    : 'text-zinc-400 hover:text-zinc-200')
                                }
                              >
                                {pItem.label}
                              </button>
                            ))}
                          </div>

                          <div className="grid grid-cols-2 gap-2 tabular-nums">
                            <div className="p-2.5 rounded-2xl bg-zinc-950 border border-zinc-800">
                              <span className="text-[10px] text-zinc-400 block">Registros no diário</span>
                              <strong className="text-sm font-extrabold text-zinc-100">
                                {retroEntries.length}
                              </strong>
                            </div>
                            <div className="p-2.5 rounded-2xl bg-zinc-950 border border-zinc-800">
                              <span className="text-[10px] text-zinc-400 block">Acontecimentos</span>
                              <strong className="text-sm font-extrabold text-amber-300">
                                {retroMilestones.length}
                              </strong>
                            </div>
                            <div className="p-2.5 rounded-2xl bg-zinc-950 border border-zinc-800">
                              <span className="text-[10px] text-zinc-400 block">Fotografias</span>
                              <strong className="text-sm font-extrabold text-sky-300">
                                {retroPhotos.length}
                              </strong>
                            </div>
                            <div className="p-2.5 rounded-2xl bg-zinc-950 border border-zinc-800">
                              <span className="text-[10px] text-zinc-400 block">Treinos &amp; Jejuns</span>
                              <strong className="text-sm font-extrabold text-emerald-300">
                                {retroWorkouts.length} • {retroFasts.length}
                              </strong>
                            </div>
                          </div>

                          {retroMilestones.length > 0 && (
                            <div className="p-3 rounded-2xl bg-zinc-950 border border-zinc-800 space-y-1.5">
                              <span className="text-[10px] font-extrabold uppercase tracking-wider text-amber-300 block">
                                Destaques do período
                              </span>
                              {retroMilestones.slice(0, 4).map((m) => (
                                <p key={'rm_' + m.id} className="text-xs text-zinc-200 truncate">
                                  • {formatDatePt(m.dateKey)} — {m.title || m.text}
                                </p>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </section>
              );
            })()}
                    </div>
                  ) : (
                    <>
                  {/* Resumo do dia e atrasos */}
                  <section className="bg-zinc-900/75 border border-zinc-800 rounded-3xl p-4 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <span className="text-[11px] uppercase tracking-wider text-zinc-400 font-bold block">
                          Foco de hoje
                        </span>
                        <strong className="text-xl font-extrabold tabular-nums text-zinc-100">
                          {todayDoneCount} de {todayTotalCount} concluídas
                        </strong>
                      </div>
                      <div className="flex items-center gap-1.5">
                        {overdueCount > 0 && (
                          <span className="text-xs font-extrabold tabular-nums px-2.5 py-1 rounded-xl bg-rose-500/15 border border-rose-500/35 text-rose-300">
                            {overdueCount} atrasada{overdueCount > 1 ? 's' : ''}
                          </span>
                        )}
                        <span className="text-xs font-extrabold tabular-nums px-2.5 py-1 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300">
                          {todayPct}%
                        </span>
                      </div>
                    </div>

                    <div className="h-2 rounded-full bg-zinc-950 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-emerald-400 transition-all"
                        style={{ width: todayPct + '%' }}
                      />
                    </div>
                  </section>

                  {/* Aviso de conflito de horário entre alarmes */}
                  {alarmConflictWarning && (
                    <section className="bg-rose-950/50 border border-rose-500/45 rounded-3xl p-4 space-y-3">
                      <div className="space-y-1">
                        <span className="text-[10px] font-extrabold uppercase tracking-wider text-rose-300 block">
                          Horário bloqueado por conflito
                        </span>
                        <p className="text-xs text-zinc-100 leading-relaxed">
                          Já existe um alarme às <strong className="tabular-nums text-rose-200">{alarmConflictWarning.timeHHMM}</strong>
                          {alarmConflictWarning.dateKey ? (
                            <>
                              {' '}no dia <strong className="tabular-nums text-rose-200">{alarmConflictWarning.dateKey.split('-').reverse().join('/')}</strong>
                            </>
                          ) : null}{' '}
                          <strong>
                            {(alarmConflictWarning.originLabel || '') === 'aba Alarmes'
                              ? 'na aba Alarmes'
                              : `em ${alarmConflictWarning.originLabel || (alarmConflictWarning.source === 'finance' ? 'Finanças' : 'Tarefas')}`}
                          </strong>{' '}
                          ({alarmConflictWarning.name}). Para evitar conflitos e toques simultâneos, o alarme neste horário está bloqueado.
                        </p>
                      </div>
                      <div className={alarmConflictWarning.pendingPayload ? 'grid grid-cols-2 gap-2 text-xs font-bold' : 'flex justify-end text-xs font-bold'}>
                        {alarmConflictWarning.pendingPayload && (
                          <button
                            type="button"
                            onClick={() => commitTodoCreation(false)}
                            className="py-2 px-3 rounded-xl bg-zinc-900 border border-emerald-500/35 text-emerald-300 hover:bg-zinc-800 transition"
                          >
                            Salvar sem alarme
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setAlarmConflictWarning(null)}
                          className="py-2 px-3.5 rounded-xl bg-zinc-900 border border-zinc-700 text-zinc-200 hover:bg-zinc-800 transition"
                        >
                          Ajustar horário
                        </button>
                      </div>
                    </section>
                  )}

                  {/* Nova tarefa (recolhível) */}
                  <form onSubmit={handleAddTodo} className="bg-zinc-900/75 border border-zinc-800 rounded-3xl p-4 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <h3 className="text-sm font-bold text-zinc-100">Nova tarefa</h3>
                        <span className="text-[11px] text-emerald-300 font-semibold block">
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => setShowNewTaskCard((prev) => !prev)}
                        className="px-3 py-1.5 rounded-xl bg-zinc-950/90 hover:bg-zinc-800 border border-zinc-800 text-xs font-semibold text-zinc-100 transition shrink-0"
                      >
                        {showNewTaskCard ? 'Ocultar' : 'Abrir'}
                      </button>
                    </div>

                    {showNewTaskCard && (
                      <div className="pt-2.5 border-t border-zinc-800/80 space-y-3">
                    <input
                      type="text"
                      maxLength={60} value={todoTitle}
                      onChange={(e) => setTodoTitle(e.target.value)}
                      placeholder="O que precisa ser feito?"
                      className="w-full bg-zinc-950 border border-zinc-800 rounded-2xl px-3.5 py-2.5 text-xs text-zinc-100 focus:outline-none focus:border-emerald-500/50"
                    />

                    {/* Área */}
                    <div className="space-y-1.5">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 block">
                        Área
                      </span>
                      <div className="grid grid-cols-4 gap-1.5">
                        {TODO_AREAS.map((area) => (
                          <button
                            key={area.id}
                            type="button"
                            onClick={() => setTodoCategory(area.id)}
                            className={'py-2 px-1.5 rounded-xl border text-[11px] font-bold truncate transition ' + (
                              todoCategory === area.id
                                ? area.badge + ' ring-1 ring-white/15'
                                : 'bg-zinc-950/70 border-zinc-800 text-zinc-400'
                            )}
                          >
                            {area.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Prioridade */}
                    <div className="space-y-1.5">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 block">
                        Prioridade
                      </span>
                      <div className="grid grid-cols-3 gap-1.5">
                        {TODO_PRIORITIES.map((p) => (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => setTodoPriority(p.id)}
                            className={'py-2 px-2 rounded-xl border text-[11px] font-bold transition ' + (
                              todoPriority === p.id
                                ? p.badge + ' ring-1 ring-white/15'
                                : 'bg-zinc-950/70 border-zinc-800 text-zinc-400'
                            )}
                          >
                            {p.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Prazo, Hora e Repetir */}
                    <div className="grid grid-cols-3 gap-2">
                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 block mb-1">
                          Prazo
                        </span>
                        <div className="relative">
                          <select
                            value={todoDueMode}
                            onChange={(e) => setTodoDueMode(e.target.value)}
                            className="w-full appearance-none bg-zinc-950 border border-zinc-800 rounded-xl pl-2.5 pr-7 py-2 text-xs text-zinc-200 focus:outline-none focus:border-emerald-500/50"
                          >
                            <option value="today">Hoje</option>
                            <option value="tomorrow">Amanhã</option>
                            <option value="custom">Data</option>
                            <option value="none">Sem data</option>
                          </select>
                          <ChevronDown className="w-3.5 h-3.5 text-zinc-400 pointer-events-none absolute right-3 top-1/2 -translate-y-1/2" />
                        </div>
                      </div>

                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 block mb-1">
                          Hora (opc.)
                        </span>
                        <div className="relative w-full">
                          <div className="w-full bg-zinc-950 border border-zinc-800 rounded-xl pl-2.5 pr-3 py-2 text-xs text-zinc-200 tabular-nums flex items-center justify-between pointer-events-none">
                            <span>{todoDueTime || '00:00'}</span>
                            <ChevronDown className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                          </div>
                          <input
                            type="time"
                            value={todoDueTime}
                            onChange={(e) => {
                              const val = e.target.value;
                              setTodoDueTime(val);
                              if (!val) setTodoAlarmEnabled(false);
                            }}
                            style={{ colorScheme: 'dark' }}
                            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                          />
                        </div>
                      </div>

                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 block mb-1">
                          Repetir
                        </span>
                        <div className="relative">
                          <select
                            value={todoRepeat}
                            onChange={(e) => setTodoRepeat(e.target.value)}
                            className="w-full appearance-none bg-zinc-950 border border-zinc-800 rounded-xl pl-2.5 pr-7 py-2 text-xs text-zinc-200 focus:outline-none focus:border-emerald-500/50"
                          >
                            {TODO_REPEAT_OPTIONS.map((r) => (
                              <option key={r.id} value={r.id}>{r.label}</option>
                            ))}
                          </select>
                          <ChevronDown className="w-3.5 h-3.5 text-zinc-400 pointer-events-none absolute right-3 top-1/2 -translate-y-1/2" />
                        </div>
                      </div>
                    </div>

                    {todoDueMode === 'custom' && (
                      <input
                        type="date"
                        value={todoCustomDate}
                        onChange={(e) => setTodoCustomDate(e.target.value)}
                        className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-zinc-200 tabular-nums"
                      />
                    )}

                    {/* Integração com o sistema de alarmes */}
                    <div className="flex items-center justify-between gap-2 bg-zinc-950/70 border border-zinc-800/80 rounded-2xl px-3 py-2">
                      <div className="min-w-0">
                        <span className="text-xs font-bold text-zinc-200 block">Alarme com detalhes da tarefa</span>
                        <span className="text-[10px] text-zinc-400 block truncate">
                          {todoDueTime
                            ? `Toca às ${todoDueTime} com o nome e o que será feito`
                            : 'Preencha a hora ao lado para ativar o alarme'}
                        </span>
                      </div>
                      <button
                        type="button"
                        disabled={!todoDueTime}
                        onClick={() => setTodoAlarmEnabled((prev) => !prev)}
                        className={'px-2.5 py-1.5 rounded-xl text-[11px] font-bold border transition shrink-0 ' + (!todoDueTime
                          ? 'bg-zinc-900 border-zinc-800 text-zinc-600 cursor-not-allowed'
                          : todoAlarmEnabled
                          ? 'bg-emerald-400 text-zinc-950 border-emerald-300'
                          : 'bg-zinc-900 border-zinc-700 text-zinc-300')}
                      >
                        {todoAlarmEnabled ? 'Ativo' : 'Desligado'}
                      </button>
                    </div>

                    {/* Subtarefas opcionais na criação */}
                    <div className="space-y-1.5">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 block">
                        Subtarefas (opcional)
                      </span>
                      <div className="flex items-center gap-1.5">
                        <input
                          type="text"
                          maxLength={50} value={todoSubtaskDraft}
                          onChange={(e) => setTodoSubtaskDraft(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              handleAddDraftSubtask();
                            }
                          }}
                          placeholder="Adicionar subtarefa"
                          className="flex-1 bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-zinc-100 focus:outline-none focus:border-emerald-500/50"
                        />
                        <button
                          type="button"
                          onClick={handleAddDraftSubtask}
                          title="Adicionar subtarefa"
                          className="px-3.5 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-sm font-extrabold text-zinc-200 transition"
                        >
                          +
                        </button>
                      </div>
                      {todoDraftSubtasks.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {todoDraftSubtasks.map((s) => (
                            <span
                              key={s.id}
                              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-zinc-950 border border-zinc-800 text-[11px] text-zinc-300"
                            >
                              <span>{s.text}</span>
                              <button
                                type="button"
                                onClick={() => setTodoDraftSubtasks((prev) => prev.filter((it) => it.id !== s.id))}
                                className="text-zinc-500 hover:text-rose-300"
                              >
                                ✕
                              </button>
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="flex justify-end pt-1">
                      <button
                        type="submit"
                        className="px-4 py-2 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-zinc-950 font-bold text-xs transition"
                      >
                        Salvar tarefa
                      </button>
                    </div>
                      </div>
                    )}
                  </form>

                  {/* Filtros e Lista */}
                  <section className="bg-zinc-900/75 border border-zinc-800 rounded-3xl p-4 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-sm font-bold text-zinc-100">Suas tarefas</h3>
                      {totalDoneCount > 0 && (
                        <button
                          type="button"
                          onClick={handleClearCompletedTodos}
                          className="text-[11px] font-semibold text-zinc-400 hover:text-rose-300 transition"
                        >
                          Limpar concluídas ({totalDoneCount})
                        </button>
                      )}
                    </div>

                    {/* Abas rápidas de visão */}
                    <div className="grid grid-cols-4 gap-1 bg-zinc-950 p-1 rounded-xl border border-zinc-800 text-[11px] font-bold">
                      {[
                        { id: 'today', label: 'Hoje' },
                        { id: 'pending', label: 'Pendentes' },
                        { id: 'overdue', label: 'Atrasadas' },
                        { id: 'done', label: 'Feitas' }
                      ].map((v) => (
                        <button
                          key={v.id}
                          type="button"
                          onClick={() => setTodoViewFilter(v.id)}
                          className={'py-1.5 rounded-lg transition ' + (
                            todoViewFilter === v.id
                              ? 'bg-emerald-400 text-zinc-950'
                              : 'text-zinc-400 hover:text-zinc-200'
                          )}
                        >
                          {v.label}
                        </button>
                      ))}
                    </div>

                    {/* Busca + filtros por Área e Prioridade */}
                    <div className="space-y-2">
                      <div className="relative">
                        <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          maxLength={40}
                          value={todoSearchQuery}
                          onChange={(e) => setTodoSearchQuery(e.target.value.slice(0, 40))}
                          placeholder="Buscar tarefa..."
                          className="w-full bg-zinc-950 border border-zinc-800 rounded-xl pl-8 pr-3 py-1.5 text-xs text-zinc-100 focus:outline-none focus:border-emerald-500/50"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-1.5 text-[11px]">
                        <div className="relative">
                          <select
                            value={todoAreaFilter}
                            onChange={(e) => setTodoAreaFilter(e.target.value)}
                            className="w-full appearance-none bg-zinc-950 border border-zinc-800 rounded-xl pl-2.5 pr-7 py-1.5 text-zinc-200 focus:outline-none focus:border-emerald-500/50"
                          >
                            <option value="all">Área: Todas</option>
                            {TODO_AREAS.map((a) => (
                              <option key={a.id} value={a.id}>{a.label}</option>
                            ))}
                          </select>
                          <ChevronDown className="w-3.5 h-3.5 text-zinc-400 pointer-events-none absolute right-3 top-1/2 -translate-y-1/2" />
                        </div>
                        <div className="relative">
                          <select
                            value={todoPriorityFilter}
                            onChange={(e) => setTodoPriorityFilter(e.target.value)}
                            className="w-full appearance-none bg-zinc-950 border border-zinc-800 rounded-xl pl-2.5 pr-7 py-1.5 text-zinc-200 focus:outline-none focus:border-emerald-500/50"
                          >
                            <option value="all">Prioridade: Todas</option>
                            <option value="high">Alta</option>
                            <option value="medium">Média</option>
                            <option value="low">Baixa</option>
                          </select>
                          <ChevronDown className="w-3.5 h-3.5 text-zinc-400 pointer-events-none absolute right-3 top-1/2 -translate-y-1/2" />
                        </div>
                      </div>
                    </div>

                    {filteredTodos.length > 0 ? (
                      <div className="space-y-2">
                        {filteredTodos.map((item) => {
                          const areaObj = TODO_AREAS.find((a) => a.id === item.area);
                          const prioObj = TODO_PRIORITIES.find((p) => p.id === item.priority);
                          const subs = Array.isArray(item.subtasks) ? item.subtasks : [];
                          const subsDone = subs.filter((s) => s.done).length;
                          const dueText = formatDueBadge(item);
                          const isExpanded = expandedTodoId === item.id;
                          const overdue = isTodoOverdue(item);

                          return (
                            <div
                              key={item.id}
                              id={'item-todo-' + item.id}
                              className={'scroll-mt-24 rounded-2xl p-3 space-y-2 border overflow-hidden transition ' + (
                                overdue
                                  ? 'bg-rose-950/30 border-rose-500/50'
                                  : 'bg-zinc-950/75 border-zinc-800/80'
                              )}
                            >
                              <div className="flex items-start justify-between gap-2">
                                <button
                                  type="button"
                                  onClick={() => handleToggleTodo(item.id)}
                                  className={'mt-0.5 w-5 h-5 rounded-lg border flex items-center justify-center shrink-0 transition ' + (
                                    item.completed
                                      ? 'bg-emerald-400 border-emerald-300 text-zinc-950'
                                      : overdue
                                      ? 'border-rose-400 bg-rose-500/15 text-transparent hover:border-rose-300'
                                      : 'border-zinc-600 bg-zinc-900 text-transparent hover:border-emerald-400'
                                  )}
                                >
                                  <Check className="w-3.5 h-3.5" />
                                </button>

                                <div
                                  onClick={() => setExpandedTodoId(isExpanded ? null : item.id)}
                                  className="min-w-0 flex-1 cursor-pointer"
                                >
                                  <div className="flex items-center gap-1.5 flex-wrap min-w-0">
                                    <p className={'text-xs font-bold leading-snug min-w-0 max-w-full [overflow-wrap:anywhere] break-words ' + (
                                      item.completed
                                        ? 'line-through text-zinc-500'
                                        : overdue
                                        ? 'text-rose-200'
                                        : 'text-zinc-100'
                                    )}>
                                      {item.title}
                                    </p>
                                    {overdue && (
                                      <span className="px-1.5 py-0.5 rounded bg-rose-500/20 border border-rose-500/40 text-rose-200 text-[10px] font-extrabold">
                                        Atrasada • Não concluída
                                      </span>
                                    )}
                                  </div>

                                  <div className="flex items-center gap-1.5 flex-wrap mt-1">
                                    {areaObj && (
                                      <span className={'px-1.5 py-0.5 rounded border text-[10px] font-bold ' + areaObj.badge}>
                                        {areaObj.label}
                                      </span>
                                    )}
                                    {prioObj && (
                                      <span className={'px-1.5 py-0.5 rounded border text-[10px] font-bold ' + prioObj.badge}>
                                        {prioObj.label}
                                      </span>
                                    )}
                                    {dueText && (
                                      <span className={'px-1.5 py-0.5 rounded text-[10px] font-semibold tabular-nums ' + (
                                        overdue
                                          ? 'bg-rose-500/20 text-rose-200'
                                          : 'bg-zinc-800 text-zinc-300'
                                      )}>
                                        {dueText}
                                      </span>
                                    )}
                                    {item.repeat && item.repeat !== 'none' && (
                                      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-300 text-[10px] font-semibold">
                                        <Repeat className="w-2.5 h-2.5" />
                                        {TODO_REPEAT_OPTIONS.find((r) => r.id === item.repeat)?.label}
                                      </span>
                                    )}
                                    {subs.length > 0 && (
                                      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-zinc-800 text-emerald-300 text-[10px] font-bold tabular-nums">
                                        <ListChecks className="w-2.5 h-2.5" />
                                        {subsDone}/{subs.length}
                                      </span>
                                    )}
                                  </div>
                                </div>

                                <div className="flex items-center gap-1 shrink-0">
                                  {item.dueTime && !item.completed && (
                                    <button
                                      type="button"
                                      onClick={() => handleToggleTodoAlarm(item.id)}
                                      title={item.alarmEnabled ? 'Desativar alarme da tarefa' : 'Ativar alarme da tarefa'}
                                      className={'p-1.5 rounded-lg border transition ' + (
                                        item.alarmEnabled
                                          ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300'
                                          : 'bg-zinc-900 border-zinc-800 text-zinc-500'
                                      )}
                                    >
                                      <Bell className="w-3 h-3" />
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => handleToggleTodoMyDay(item.id)}
                                    title={item.myDay ? 'Remover de Hoje' : 'Colocar em Hoje'}
                                    className={'px-1.5 py-1 rounded-lg text-[10px] font-bold border transition ' + (
                                      item.myDay
                                        ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300'
                                        : 'bg-zinc-900 border-zinc-800 text-zinc-500'
                                    )}
                                  >
                                    Hoje
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => (editingTodoId === item.id ? setEditingTodoId(null) : startEditingTodo(item))}
                                    title="Editar tarefa"
                                    className="p-1.5 rounded-lg bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-emerald-300 transition"
                                  >
                                    <Pencil className="w-3 h-3" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteTodo(item.id)}
                                    title="Excluir tarefa"
                                    className="px-1.5 py-1 rounded-lg text-[10px] text-zinc-400 hover:text-rose-300 transition"
                                  >
                                    ✕
                                  </button>
                                </div>
                              </div>

                              {editingTodoId === item.id && (
                                <form onSubmit={handleSaveEditedTodo} className="mt-2 pt-2.5 border-t border-zinc-800 space-y-2.5">
                                  <input
                                    type="text"
                                    maxLength={60} value={editTodoTitle}
                                    onChange={(e) => setEditTodoTitle(e.target.value)}
                                    placeholder="Nome da tarefa"
                                    className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-xs text-zinc-100 focus:outline-none focus:border-emerald-500/50"
                                  />

                                  <div className="grid grid-cols-3 gap-1.5">
                                    <select
                                      value={editTodoArea}
                                      onChange={(e) => setEditTodoArea(e.target.value)}
                                      className="bg-zinc-900 border border-zinc-800 rounded-xl px-2 py-1.5 text-[11px] text-zinc-200"
                                    >
                                      {TODO_AREAS.map((a) => (
                                        <option key={a.id} value={a.id}>{a.label}</option>
                                      ))}
                                    </select>

                                    <select
                                      value={editTodoPriority}
                                      onChange={(e) => setEditTodoPriority(e.target.value)}
                                      className="bg-zinc-900 border border-zinc-800 rounded-xl px-2 py-1.5 text-[11px] text-zinc-200"
                                    >
                                      {TODO_PRIORITIES.map((p) => (
                                        <option key={p.id} value={p.id}>{p.label}</option>
                                      ))}
                                    </select>

                                    <select
                                      value={editTodoRepeat}
                                      onChange={(e) => setEditTodoRepeat(e.target.value)}
                                      className="bg-zinc-900 border border-zinc-800 rounded-xl px-2 py-1.5 text-[11px] text-zinc-200"
                                    >
                                      {TODO_REPEAT_OPTIONS.map((r) => (
                                        <option key={r.id} value={r.id}>{r.label}</option>
                                      ))}
                                    </select>
                                  </div>

                                  <div className="grid grid-cols-2 gap-1.5">
                                    <select
                                      value={editTodoDueMode}
                                      onChange={(e) => setEditTodoDueMode(e.target.value)}
                                      className="bg-zinc-900 border border-zinc-800 rounded-xl px-2 py-1.5 text-[11px] text-zinc-200"
                                    >
                                      <option value="today">Hoje</option>
                                      <option value="tomorrow">Amanhã</option>
                                      <option value="custom">Data</option>
                                      <option value="none">Sem data</option>
                                    </select>

                                    <div className="relative w-24 shrink-0">
                                      <div className="w-full bg-zinc-900 border border-zinc-800 rounded-xl pl-2.5 pr-3 py-1.5 text-[11px] text-zinc-200 tabular-nums flex items-center justify-between pointer-events-none">
                                        <span>{editTodoDueTime || '--:--'}</span>
                                        <ChevronDown className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                                      </div>
                                      <input
                                        type="time"
                                        value={editTodoDueTime}
                                        onChange={(e) => {
                                          const val = e.target.value;
                                          setEditTodoDueTime(val);
                                          if (!val) setEditTodoAlarmEnabled(false);
                                        }}
                                        style={{ colorScheme: 'dark' }}
                                        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                                      />
                                    </div>
                                  </div>

                                  {editTodoDueMode === 'custom' && (
                                    <input
                                      type="date"
                                      value={editTodoCustomDate}
                                      onChange={(e) => setEditTodoCustomDate(e.target.value)}
                                      className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-2.5 py-1.5 text-[11px] text-zinc-200 tabular-nums"
                                    />
                                  )}

                                  {/* Subtarefas na edição da tarefa */}
                                  <div className="bg-zinc-900/80 border border-zinc-800 rounded-xl p-2.5 space-y-2">
                                    <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 block">
                                      Subtarefas ({editTodoSubtasks.length})
                                    </span>

                                    {editTodoSubtasks.length > 0 && (
                                      <div className="space-y-1.5">
                                        {editTodoSubtasks.map((sub, sIdx) => (
                                          <div key={sub.id || sIdx} className="flex items-center gap-1.5">
                                            <input
                                              type="text"
                                              maxLength={50} value={sub.text}
                                              onChange={(e) => {
                                                const val = e.target.value;
                                                setEditTodoSubtasks((prev) =>
                                                  prev.map((x, idx) => (idx === sIdx ? { ...x, text: val } : x))
                                                );
                                              }}
                                              placeholder="Texto da subtarefa"
                                              className="flex-1 bg-zinc-950 border border-zinc-800 rounded-lg px-2 py-1 text-[11px] text-zinc-100 focus:outline-none focus:border-emerald-500/50"
                                            />
                                            <button
                                              type="button"
                                              onClick={() =>
                                                setEditTodoSubtasks((prev) => prev.filter((_, idx) => idx !== sIdx))
                                              }
                                              title="Remover subtarefa"
                                              className="px-1.5 py-1 rounded-lg text-[10px] text-zinc-400 hover:text-rose-300"
                                            >
                                              ✕
                                            </button>
                                          </div>
                                        ))}
                                      </div>
                                    )}

                                    <div className="flex items-center gap-1.5">
                                      <input
                                        type="text"
                                        maxLength={50} value={editTodoSubtaskDraft}
                                        onChange={(e) => setEditTodoSubtaskDraft(e.target.value)}
                                        onKeyDown={(e) => {
                                          if (e.key === 'Enter') {
                                            e.preventDefault();
                                            const txt = String(editTodoSubtaskDraft || '').trim();
                                            if (!txt) return;
                                            setEditTodoSubtasks((prev) => [
                                              ...prev,
                                              { id: 'sub_' + Date.now() + '_' + randSuffix(6), text: txt, done: false }
                                            ]);
                                            setEditTodoSubtaskDraft('');
                                          }
                                        }}
                                        placeholder="Adicionar nova subtarefa..."
                                        className="flex-1 bg-zinc-950 border border-zinc-800 rounded-lg px-2.5 py-1.5 text-[11px] text-zinc-100 focus:outline-none focus:border-emerald-500/50"
                                      />
                                      <button
                                        type="button"
                                        onClick={() => {
                                          const txt = String(editTodoSubtaskDraft || '').trim();
                                          if (!txt) return;
                                          setEditTodoSubtasks((prev) => [
                                            ...prev,
                                            { id: 'sub_' + Date.now() + '_' + randSuffix(6), text: txt, done: false }
                                          ]);
                                          setEditTodoSubtaskDraft('');
                                        }}
                                        className="px-2.5 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-emerald-300 text-xs font-bold"
                                      >
                                        +
                                      </button>
                                    </div>
                                  </div>

                                  <div className="flex items-center justify-between gap-2 pt-0.5">
                                    <button
                                      type="button"
                                      disabled={!editTodoDueTime}
                                      onClick={() => setEditTodoAlarmEnabled((prev) => !prev)}
                                      className={'px-2.5 py-1 rounded-lg text-[10px] font-bold border transition ' + (!editTodoDueTime
                                        ? 'bg-zinc-900 border-zinc-800 text-zinc-600 cursor-not-allowed'
                                        : editTodoAlarmEnabled
                                        ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300'
                                        : 'bg-zinc-900 border-zinc-700 text-rose-300')}
                                    >
                                      {editTodoAlarmEnabled ? 'Alarme ativo' : 'Alarme desativado'}
                                    </button>

                                    <div className="flex items-center gap-1.5">
                                      <button
                                        type="button"
                                        onClick={() => setEditingTodoId(null)}
                                        className="px-2.5 py-1 rounded-lg bg-zinc-800 text-[10px] font-bold text-zinc-300"
                                      >
                                        Cancelar
                                      </button>
                                      <button
                                        type="submit"
                                        className="px-3 py-1 rounded-lg bg-emerald-400 text-zinc-950 text-[10px] font-extrabold"
                                      >
                                        Salvar
                                      </button>
                                    </div>
                                  </div>
                                </form>
                              )}

                              {/* Checklist de subtarefas expandido */}
                              {(isExpanded || subs.length > 0) && (
                                <div className="pl-7 space-y-1.5 pt-1 border-t border-zinc-800/70">
                                  {subs.map((sub) => (
                                    <button
                                      key={sub.id}
                                      type="button"
                                      onClick={() => handleToggleSubtask(item.id, sub.id)}
                                      className="w-full flex items-start gap-2 text-left py-0.5 min-w-0"
                                    >
                                      <span className={'mt-0.5 w-3.5 h-3.5 rounded border flex items-center justify-center shrink-0 ' + (
                                        sub.done
                                          ? 'bg-emerald-400 border-emerald-300 text-zinc-950'
                                          : 'border-zinc-600 text-transparent'
                                      )}>
                                        <Check className="w-2.5 h-2.5" />
                                      </span>
                                      <span className={'text-[11px] min-w-0 flex-1 [overflow-wrap:anywhere] break-words leading-snug ' + (sub.done ? 'line-through text-zinc-500' : 'text-zinc-300')}>
                                        {sub.text}
                                      </span>
                                    </button>
                                  ))}

                                  {isExpanded && (
                                    <div className="flex items-center gap-1.5 pt-1">
                                      <input
                                        type="text"
                                        maxLength={50} value={inlineSubtaskInput}
                                        onChange={(e) => setInlineSubtaskInput(e.target.value)}
                                        onKeyDown={(e) => {
                                          if (e.key === 'Enter') {
                                            e.preventDefault();
                                            handleAddSubtaskToTodo(item.id);
                                          }
                                        }}
                                        placeholder="Adicionar subtarefa"
                                        className="flex-1 bg-zinc-900 border border-zinc-800 rounded-lg px-2.5 py-1 text-[11px] text-zinc-100 focus:outline-none"
                                      />
                                      <button
                                        type="button"
                                        onClick={() => handleAddSubtaskToTodo(item.id)}
                                        className="px-2 py-1 rounded-lg bg-zinc-800 text-[10px] font-bold text-zinc-200"
                                      >
                                        +
                                      </button>
                                    </div>
                                  )}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <p className="text-xs text-zinc-400 text-center py-4">
                        Nenhuma tarefa encontrada com os filtros atuais.
                      </p>
                    )}
                  </section>
                    </>
                  )}
                </div>
              );
            })()}

            {todaySubTab === 'finance' && (() => {
              const finData = state.finances || { totalBalance: 0, entries: [] };
              const allEntries = Array.isArray(finData.entries) ? finData.entries : [];
              const monthEntries = allEntries.filter((it) => (it.monthKey || String(it.date || '').slice(0, 7)) === financeMonthFilter);
              const totalIncomeMonth = monthEntries
                .filter((it) => it.kind === 'income')
                .reduce((acc, it) => acc + (Number(it.amount) || 0), 0);
              const subscriptionsList = Array.isArray(state.subscriptions) ? state.subscriptions : [];
              const activeSubscriptions = subscriptionsList.filter((s) => s.active !== false);
              const totalSubscriptionsMonth = activeSubscriptions.reduce(
                (acc, s) => acc + (Number(s.amount) || 0),
                0
              );
              const includeSubsInMonth = Boolean(state.subscriptionsIncludeInMonth);
              const entriesExpenseMonth = monthEntries
                .filter((it) => it.kind === 'expense')
                .reduce((acc, it) => acc + (Number(it.amount) || 0), 0);
              const totalExpenseMonth = entriesExpenseMonth + (includeSubsInMonth ? totalSubscriptionsMonth : 0);
              const netMonth = totalIncomeMonth - totalExpenseMonth;

              const expenseByType = getFinanceCategoriesList(state.finances).map((t) => ({
                ...t,
                sum: monthEntries
                  .filter((it) => it.kind === 'expense' && it.expenseType === t.id)
                  .reduce((acc, it) => acc + (Number(it.amount) || 0), 0)
              }));

              const expenseByPriority = FINANCE_PRIORITIES.map((p) => ({
                ...p,
                sum: monthEntries
                  .filter((it) => it.kind === 'expense' && it.priority === p.id)
                  .reduce((acc, it) => acc + (Number(it.amount) || 0), 0)
              }));

              const todayKeyNow = getTodayKey();
              const filteredEntries = monthEntries.filter((it) => {
                if (financeTypeFilter !== 'all' && it.kind !== financeTypeFilter) return false;
                // Prioridade e status (pago/pendente/vencido) só existem para despesas.
                if (financePriorityFilter !== 'all' && (it.kind === 'income' || it.priority !== financePriorityFilter)) return false;
                if (financeStatusFilter !== 'all' && it.kind === 'income') return false;
                if (financeStatusFilter === 'paid' && !it.paid) return false;
                if (financeStatusFilter === 'pending' && it.paid) return false;
                if (financeStatusFilter === 'overdue') {
                  const dKey = it.dueDate || '';
                  if (it.paid || !dKey || dKey >= todayKeyNow) return false;
                }
                return true;
              });

              return (
                <div className="space-y-4">
                  {/* Resumo geral: Saldo total, seletor de mês limpo e privacidade */}
                  <section className="bg-zinc-900/75 border border-zinc-800 rounded-3xl p-4 space-y-3.5">
                    <div className="flex items-center justify-between gap-2 flex-nowrap">
                      <div className="min-w-0 flex-1">
                        <span className="text-[11px] uppercase tracking-wider text-zinc-400 font-bold block">
                          Saldo total
                        </span>
                        <div className="flex items-center gap-1 mt-0.5 min-w-0">
                          {(() => {
                            const clampedBal = Math.min(MAX_FINANCE_BALANCE, Math.max(-MAX_FINANCE_BALANCE, Number(finData.totalBalance) || 0));
                            const balSizeClass = Math.abs(clampedBal) >= 100000 ? 'text-base' : 'text-lg';
                            return (
                              <strong className={balSizeClass + ' font-extrabold tabular-nums text-zinc-100 whitespace-nowrap'}>
                                {formatBRL(clampedBal)}
                              </strong>
                            );
                          })()}
                          <button
                            type="button"
                            onClick={() => setEditingFinanceBalance((prev) => !prev)}
                            title="Editar saldo total"
                            className="p-1.5 rounded-xl bg-zinc-950/90 border border-zinc-800 text-zinc-400 hover:text-emerald-300 transition shrink-0"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <div className="flex items-center bg-zinc-950 border border-zinc-800 rounded-xl px-0.5 py-1">
                          <button
                            type="button"
                            onClick={() => shiftFinanceMonth(-1)}
                            title="Mês anterior"
                            className="p-1 rounded-lg text-zinc-400 hover:text-zinc-100 transition"
                          >
                            <ChevronLeft className="w-3.5 h-3.5" />
                          </button>
                          <span className="px-1.5 text-[11px] font-bold text-zinc-100 min-w-[68px] text-center whitespace-nowrap">
                            {formatFinanceMonthLabel(financeMonthFilter)}
                          </span>
                          <button
                            type="button"
                            onClick={() => shiftFinanceMonth(1)}
                            title="Próximo mês"
                            className="p-1 rounded-lg text-zinc-400 hover:text-zinc-100 transition"
                          >
                            <ChevronRight className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => setFinancePrivacy((prev) => !prev)}
                          title={financePrivacy ? 'Mostrar valores' : 'Ocultar valores'}
                          className="p-2 rounded-xl bg-zinc-950 border border-zinc-800 text-zinc-300 hover:text-zinc-100 transition"
                        >
                          {financePrivacy ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>

                    {editingFinanceBalance && (
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          const inp = e.currentTarget.querySelector('input');
                          const val = inp ? inp.value : '';
                          if (inp) inp.blur();
                          handleUpdateFinanceTotal(val);
                        }}
                        className="flex items-center gap-2 bg-zinc-950/90 border border-emerald-500/35 rounded-2xl px-3 py-2"
                      >
                        <span className="text-[11px] text-zinc-300 shrink-0">Novo saldo (R$):</span>
                        <input
                          type="text"
                          inputMode="decimal"
                          enterKeyHint="done"
                          maxLength={9}
                          autoFocus
                          defaultValue={finData.totalBalance ? String(Math.min(MAX_FINANCE_BALANCE, finData.totalBalance)) : ''}
                          onInput={(e) => {
                            e.currentTarget.value = sanitizeMoneyInput(e.currentTarget.value, 6);
                          }}
                          onBlur={(e) => handleUpdateFinanceTotal(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              const val = e.currentTarget.value;
                              e.currentTarget.blur();
                              handleUpdateFinanceTotal(val);
                            }
                          }}
                          placeholder="0,00"
                          className="w-full bg-transparent text-xs font-bold text-zinc-100 tabular-nums focus:outline-none text-right"
                        />
                      </form>
                    )}

                    <div className="grid grid-cols-3 gap-2 text-xs tabular-nums">
                      <button
                        type="button"
                        onClick={() => setFinanceQuickListKind('income')}
                        title="Ver lista completa de entradas"
                        className="text-left bg-zinc-950/80 hover:bg-zinc-950 border border-zinc-800/80 hover:border-emerald-500/40 rounded-2xl p-2.5 transition active:scale-[0.98]"
                      >
                        <span className="text-[10px] text-zinc-400 flex items-center justify-between gap-1">
                          <span className="flex items-center gap-1">
                            <ArrowUpRight className="w-3 h-3 text-emerald-400" />
                            Entradas
                          </span>
                          <ChevronRight className="w-3 h-3 text-zinc-600 mr-0.5 shrink-0" />
                        </span>
                        <strong className="text-emerald-300 font-bold block mt-0.5 truncate">
                          {formatBRL(totalIncomeMonth)}
                        </strong>
                      </button>
                      <button
                        type="button"
                        onClick={() => setFinanceQuickListKind('expense')}
                        title="Ver lista completa de despesas"
                        className="text-left bg-zinc-950/80 hover:bg-zinc-950 border border-zinc-800/80 hover:border-rose-500/40 rounded-2xl p-2.5 transition active:scale-[0.98]"
                      >
                        <span className="text-[10px] text-zinc-400 flex items-center justify-between gap-1">
                          <span className="flex items-center gap-1">
                            <ArrowDownRight className="w-3 h-3 text-rose-400" />
                            Despesas
                          </span>
                          <ChevronRight className="w-3 h-3 text-zinc-600 mr-0.5 shrink-0" />
                        </span>
                        <strong className="text-rose-300 font-bold block mt-0.5 truncate">
                          {formatBRL(totalExpenseMonth)}
                        </strong>
                      </button>
                      <div className="bg-zinc-950/80 border border-zinc-800/80 rounded-2xl p-2.5">
                        <span className="text-[10px] text-zinc-400 block">Resultado</span>
                        <strong className={'font-bold block mt-0.5 truncate ' + (netMonth >= 0 ? 'text-zinc-100' : 'text-rose-300')}>
                          {formatBRL(netMonth)}
                        </strong>
                      </div>
                    </div>
                  </section>

                  {renderRedConflictCard(redConflictCard, () => setRedConflictCard(null))}

                  {financeQuickListKind && (() => {
                    const isExpenseView = financeQuickListKind === 'expense';
                    const stackedEntries = monthEntries.filter((it) => it.kind === financeQuickListKind);
                    const subsToShow = isExpenseView && includeSubsInMonth ? activeSubscriptions : [];
                    const totalModalAmount = isExpenseView ? totalExpenseMonth : totalIncomeMonth;

                    return (
                      <div
                        onClick={() => setFinanceQuickListKind(null)}
                        className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-3"
                      >
                        <div
                          onClick={(e) => e.stopPropagation()}
                          className={"w-full max-w-md max-h-[82vh] " + (nightMode ? "bg-zinc-900" : "bg-[#171B24]") + " border border-zinc-800 rounded-3xl p-4 flex flex-col gap-3 shadow-2xl"}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => setFinanceQuickListKind('expense')}
                                className={'px-3 py-1.5 rounded-xl text-xs font-extrabold border transition ' + (
                                  isExpenseView
                                    ? 'bg-rose-500/15 border-rose-500/40 text-rose-300'
                                    : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-zinc-200'
                                )}
                              >
                                Despesas
                              </button>
                              <button
                                type="button"
                                onClick={() => setFinanceQuickListKind('income')}
                                className={'px-3 py-1.5 rounded-xl text-xs font-extrabold border transition ' + (
                                  !isExpenseView
                                    ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                                    : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-zinc-200'
                                )}
                              >
                                Entradas
                              </button>
                            </div>

                            <button
                              type="button"
                              onClick={() => setFinanceQuickListKind(null)}
                              className="p-1.5 rounded-xl bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 text-zinc-400 hover:text-zinc-100 transition"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </div>

                          <div className="flex items-center justify-between px-3 py-2 rounded-2xl bg-zinc-950/90 border border-zinc-800/80 text-xs">
                            <span className="text-zinc-400 font-medium">
                              Total no mês ({stackedEntries.length + subsToShow.length}{' '}
                              {stackedEntries.length + subsToShow.length === 1 ? 'item' : 'itens'})
                            </span>
                            <strong className={'font-extrabold tabular-nums ' + (isExpenseView ? 'text-rose-300' : 'text-emerald-300')}>
                              {formatBRL(totalModalAmount)}
                            </strong>
                          </div>

                          <div className="overflow-y-auto divide-y divide-zinc-800/70 bg-zinc-950/85 border border-zinc-800/90 rounded-2xl">
                            {subsToShow.map((sub) => (
                              <div key={'modal_sub_' + sub.id} className="flex items-center justify-between gap-2.5 px-3 py-2.5">
                                <div className="flex items-center gap-2 min-w-0 flex-1">
                                  <SubscriptionBrandBadge
                                    presetId={sub.presetId}
                                    name={sub.name}
                                    color={sub.color}
                                    size="sm"
                                  />
                                  <div className="min-w-0 flex-1">
                                    <span className="text-xs font-bold text-zinc-100 block truncate">
                                      {sub.name}
                                    </span>
                                    <span className="text-[10px] text-zinc-400 block tabular-nums">
                                      Assinatura • Dia {String(sub.billingDay || 10).padStart(2, '0')}
                                    </span>
                                  </div>
                                </div>
                                <span className="text-xs font-extrabold tabular-nums text-rose-300 shrink-0">
                                  {formatBRL(sub.amount)}
                                </span>
                              </div>
                            ))}

                            {stackedEntries.map((item) => {
                              const tObj = getFinanceCategoriesList(state.finances).find((t) => t.id === item.expenseType);
                              return (
                                <div key={'modal_entry_' + item.id} className="flex items-center justify-between gap-2.5 px-3 py-2.5">
                                  <div className="min-w-0 flex-1">
                                    <span className="text-xs font-bold text-zinc-100 block truncate">
                                      {item.title || (isExpenseView ? 'Despesa' : 'Entrada')}
                                    </span>
                                    <span className="text-[10px] text-zinc-400 block truncate">
                                      {isExpenseView && tObj ? `${tObj.label} • ` : ''}
                                      {item.dueDate ? `Venc. ${item.dueDate}` : item.date || 'Sem data'}
                                      {isExpenseView ? (item.paid ? ' • Pago' : ' • Pendente') : ''}
                                    </span>
                                  </div>
                                  <span className={'text-xs font-extrabold tabular-nums shrink-0 ' + (isExpenseView ? 'text-rose-300' : 'text-emerald-300')}>
                                    {formatBRL(item.amount)}
                                  </span>
                                </div>
                              );
                            })}

                            {stackedEntries.length === 0 && subsToShow.length === 0 && (
                              <div className="py-8 text-center text-xs text-zinc-500">
                                {isExpenseView
                                  ? 'Nenhuma despesa registrada neste mês.'
                                  : 'Nenhuma entrada registrada neste mês.'}
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })()}

                  {/* Assinaturas recorrentes (card recolhível) */}
                  <section className="bg-zinc-900/75 border border-zinc-800 rounded-3xl p-4 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <Repeat className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                          <h3 className="font-semibold text-sm text-zinc-100 truncate">Assinaturas</h3>
                        </div>
                        <span className="text-[11px] text-zinc-400 tabular-nums block mt-0.5 truncate">
                          {subscriptionsList.length === 0
                            ? 'Nenhuma assinatura cadastrada'
                            : `${activeSubscriptions.length} ${activeSubscriptions.length === 1 ? 'ativa' : 'ativas'} • ${formatBRL(totalSubscriptionsMonth)}/mês`}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          setShowSubscriptionsCard((prev) => {
                            const next = !prev;
                            if (!next) setShowNewSubscriptionForm(false);
                            return next;
                          });
                        }}
                        className="px-3 py-1.5 rounded-xl bg-zinc-950/90 hover:bg-zinc-800 border border-zinc-800 text-xs font-semibold text-emerald-300 transition shrink-0"
                      >
                        {showSubscriptionsCard ? 'Ocultar' : 'Abrir'}
                      </button>
                    </div>

                    {showSubscriptionsCard && (
                      <div className="pt-2.5 border-t border-zinc-800/80 space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={handleToggleIncludeSubsInMonth}
                            className={'px-2.5 py-1.5 rounded-xl border text-[11px] font-semibold transition flex items-center gap-1.5 ' + (
                              includeSubsInMonth
                                ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                                : 'bg-zinc-950/90 border-zinc-800 text-zinc-400 hover:text-zinc-200'
                            )}
                          >
                            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                            <span>{includeSubsInMonth ? 'Somando nas despesas do mês' : 'Somar nas despesas do mês'}</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => setShowNewSubscriptionForm((prev) => !prev)}
                            className={'px-3 py-1.5 rounded-xl text-xs font-extrabold flex items-center gap-1 transition shrink-0 ' + (
                              showNewSubscriptionForm
                                ? 'bg-zinc-950/90 hover:bg-zinc-800 border border-zinc-700 text-zinc-300'
                                : 'bg-emerald-400 hover:bg-emerald-300 text-zinc-950'
                            )}
                          >
                            {showNewSubscriptionForm && <X className="w-3.5 h-3.5" />}
                            <span>{showNewSubscriptionForm ? 'Fechar' : 'Adicionar'}</span>
                          </button>
                        </div>

                        {showNewSubscriptionForm && (
                          <form
                            onSubmit={handleAddSubscription}
                            className="bg-zinc-950/90 border border-zinc-800 rounded-2xl p-3 space-y-3"
                          >
                            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                              {SUBSCRIPTION_CATEGORIES.map((cat) => {
                                const activeCat = subCategoryTab === cat;
                                return (
                                  <button
                                    key={cat}
                                    type="button"
                                    onClick={() => {
                                      setSubCategoryTab(cat);
                                      if (cat === 'Personalizada') {
                                        setSubPresetId('custom');
                                        setSubNameDraft('');
                                        setSubColorDraft('#10B981');
                                      } else {
                                        const firstInCat = SUBSCRIPTION_PRESETS.find((p) => p.category === cat);
                                        if (firstInCat) handleSelectSubPreset(firstInCat);
                                      }
                                    }}
                                    className={'px-2.5 py-1 rounded-xl text-[11px] font-bold border whitespace-nowrap transition shrink-0 ' + (
                                      activeCat
                                        ? 'bg-emerald-400 text-zinc-950 border-emerald-300'
                                        : 'bg-zinc-900 text-zinc-400 border-zinc-800 hover:text-zinc-200'
                                    )}
                                  >
                                    {cat}
                                  </button>
                                );
                              })}
                            </div>

                            {subCategoryTab !== 'Personalizada' ? (
                              <div className="grid grid-cols-2 gap-1.5">
                                {SUBSCRIPTION_PRESETS.filter((p) => p.category === subCategoryTab).map((preset) => {
                                  const selected = subPresetId === preset.id;
                                  return (
                                    <button
                                      key={preset.id}
                                      type="button"
                                      onClick={() => handleSelectSubPreset(preset)}
                                      className={'flex items-center gap-2 p-2 rounded-xl border text-left transition min-w-0 ' + (
                                        selected
                                          ? 'bg-zinc-900 border-emerald-500/60 text-zinc-100'
                                          : 'bg-zinc-900/50 border-zinc-800/80 text-zinc-300 hover:border-zinc-700'
                                      )}
                                    >
                                      <SubscriptionBrandBadge
                                        presetId={preset.id}
                                        name={preset.name}
                                        color={preset.color}
                                        size="sm"
                                      />
                                      <span className="text-[11px] font-semibold truncate">{preset.name}</span>
                                    </button>
                                  );
                                })}
                              </div>
                            ) : (
                              <div className="flex items-center gap-2">
                                <span className="text-[11px] text-zinc-400">Cor:</span>
                                <div className="flex items-center gap-1.5">
                                  {SUBSCRIPTION_CUSTOM_COLORS.map((hex) => (
                                    <button
                                      key={hex}
                                      type="button"
                                      onClick={() => setSubColorDraft(hex)}
                                      className={'w-5 h-5 rounded-full border-2 transition ' + (
                                        subColorDraft === hex ? 'border-white scale-110' : 'border-transparent opacity-75'
                                      )}
                                      style={{ backgroundColor: hex }}
                                    />
                                  ))}
                                </div>
                              </div>
                            )}

                            <div className="grid grid-cols-12 gap-2">
                              {subCategoryTab === 'Personalizada' ? (
                                <input
                                  type="text"
                                  value={subNameDraft}
                                  maxLength={20}
                                  onChange={(e) => setSubNameDraft(e.target.value.slice(0, 20))}
                                  placeholder="Serviço"
                                  className="col-span-5 bg-zinc-900 border border-zinc-800 rounded-xl px-2.5 py-2 text-xs text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-emerald-500/60"
                                  required
                                />
                              ) : (
                                <div
                                  title="Nome fixo do template"
                                  className="col-span-5 bg-zinc-900/70 border border-zinc-800/80 rounded-xl px-2.5 py-2 text-xs font-semibold text-zinc-300 truncate select-none flex items-center"
                                >
                                  {subNameDraft}
                                </div>
                              )}
                              <input
                                type="text"
                                inputMode="decimal"
                                value={subAmountDraft}
                                maxLength={6}
                                onChange={(e) => setSubAmountDraft(sanitizeMoneyInput(e.target.value, 3))}
                                placeholder="R$ 0,00"
                                className="col-span-4 bg-zinc-900 border border-zinc-800 rounded-xl px-2.5 py-2 text-xs text-zinc-100 placeholder:text-zinc-500 tabular-nums focus:outline-none focus:border-emerald-500/60"
                                required
                              />
                              <input
                                type="text"
                                inputMode="numeric"
                                maxLength={2}
                                value={subDayDraft}
                                onChange={(e) => setSubDayDraft(sanitizeDayOfMonth(e.target.value))}
                                placeholder="Dia"
                                title="Dia do vencimento"
                                className="col-span-3 bg-zinc-900 border border-zinc-800 rounded-xl px-2 py-2 text-xs text-center text-zinc-100 placeholder:text-zinc-500 tabular-nums focus:outline-none focus:border-emerald-500/60"
                              />
                            </div>

                            <button
                              type="submit"
                              className="w-full py-2 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-zinc-950 text-xs font-extrabold transition"
                            >
                              Salvar assinatura
                            </button>
                          </form>
                        )}

                        {subscriptionsList.length > 0 && (
                          <div className="divide-y divide-zinc-800/70 bg-zinc-950/85 border border-zinc-800/90 rounded-2xl overflow-hidden">
                            {subscriptionsList.map((sub) => {
                              const isActive = sub.active !== false;
                              const isEditingThis = editingSubId === sub.id;
                              return (
                                <div key={sub.id} className="px-3 py-2 space-y-2">
                                  <div
                                    className={'flex items-center justify-between gap-2.5 py-0.5 transition ' + (
                                      isActive ? '' : 'opacity-55'
                                    )}
                                  >
                                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                                      <SubscriptionBrandBadge
                                        presetId={sub.presetId}
                                        name={sub.name}
                                        color={sub.color}
                                        size="sm"
                                      />
                                      <div className="min-w-0 flex-1">
                                        <p className="text-xs font-bold text-zinc-100 whitespace-nowrap truncate">
                                          {sub.name}
                                        </p>
                                        <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                                          <span className="text-[11px] font-bold tabular-nums text-emerald-300/90">
                                            {formatBRL(Math.min(MAX_SUBSCRIPTION_AMOUNT, Number(sub.amount) || 0))}
                                          </span>
                                          <span className="text-[10.5px] text-zinc-500">•</span>
                                          <span className="text-[10.5px] text-zinc-400 tabular-nums">
                                            Dia {String(sub.billingDay || 10).padStart(2, '0')}
                                          </span>
                                          {!isActive && (
                                            <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-zinc-800 text-zinc-400">
                                              Pausada
                                            </span>
                                          )}
                                        </div>
                                      </div>
                                    </div>

                                    <div className="flex items-center gap-1 shrink-0">
                                      <button
                                        type="button"
                                        onClick={() =>
                                          isEditingThis
                                            ? setEditingSubId(null)
                                            : handleStartEditSubscription(sub)
                                        }
                                        title="Editar valor e dia"
                                        className={'p-1.5 rounded-lg border transition ' + (
                                          isEditingThis
                                            ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                                            : 'bg-zinc-900/70 hover:bg-zinc-800 border-zinc-800/80 text-zinc-400 hover:text-zinc-100'
                                        )}
                                      >
                                        <Pencil className="w-3 h-3" />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => handleToggleSubscriptionActive(sub.id)}
                                        title={isActive ? 'Pausar assinatura' : 'Reativar assinatura'}
                                        className="p-1.5 rounded-lg bg-zinc-900/70 hover:bg-zinc-800 border border-zinc-800/80 text-zinc-400 hover:text-emerald-300 transition"
                                      >
                                        {isActive ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => handleDeleteSubscription(sub.id)}
                                        title="Excluir assinatura"
                                        className="p-1.5 rounded-lg bg-zinc-900/70 hover:bg-zinc-800 border border-zinc-800/80 text-zinc-400 hover:text-rose-400 transition"
                                      >
                                        <Trash2 className="w-3 h-3" />
                                      </button>
                                    </div>
                                  </div>

                                  {isEditingThis && (
                                    <div className="space-y-1.5 pt-1.5 border-t border-zinc-800/70">
                                      {sub.presetId === 'custom' && (
                                        <input
                                          type="text"
                                          value={editSubNameDraft}
                                          maxLength={20}
                                          onChange={(e) => setEditSubNameDraft(e.target.value.slice(0, 20))}
                                          placeholder="Nome da assinatura"
                                          className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-2.5 py-1.5 text-xs text-zinc-100 focus:outline-none focus:border-emerald-500/60"
                                        />
                                      )}
                                      <div className="flex items-center gap-1.5">
                                        <input
                                          type="text"
                                          inputMode="decimal"
                                          value={editSubAmountDraft}
                                          maxLength={6}
                                          onChange={(e) => setEditSubAmountDraft(sanitizeMoneyInput(e.target.value, 3))}
                                          placeholder="Valor (R$)"
                                          className="flex-1 min-w-0 bg-zinc-900 border border-zinc-800 rounded-xl px-2.5 py-1.5 text-xs text-zinc-100 tabular-nums focus:outline-none focus:border-emerald-500/60"
                                        />
                                        <input
                                          type="text"
                                          inputMode="numeric"
                                          maxLength={2}
                                          value={editSubDayDraft}
                                          onChange={(e) => setEditSubDayDraft(sanitizeDayOfMonth(e.target.value))}
                                          placeholder="Dia"
                                          title="Dia do vencimento"
                                          className="w-16 bg-zinc-900 border border-zinc-800 rounded-xl px-2 py-1.5 text-xs text-center text-zinc-100 tabular-nums focus:outline-none focus:border-emerald-500/60"
                                        />
                                        <button
                                          type="button"
                                          onClick={() => handleSaveEditSubscription(sub.id)}
                                          className="px-2.5 py-1.5 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-zinc-950 text-[11px] font-extrabold transition shrink-0"
                                        >
                                          Salvar
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => setEditingSubId(null)}
                                          className="p-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-400 hover:text-zinc-200 transition shrink-0"
                                          title="Cancelar edição"
                                        >
                                          <X className="w-3.5 h-3.5" />
                                        </button>
                                      </div>
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    )}
                  </section>

                  {/* Novo lançamento (recolhível) */}
                  <form onSubmit={handleAddFinanceEntry} className="bg-zinc-900/75 border border-zinc-800 rounded-3xl p-4 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <h3 className="text-sm font-bold text-zinc-100">Novo lançamento</h3>
                        <span className="text-[11px] text-zinc-400 block">
                          Despesas e entradas
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setShowNewEntryCard((prev) => !prev)}
                        className="px-3 py-1.5 rounded-xl bg-zinc-950/90 hover:bg-zinc-800 border border-zinc-800 text-xs font-semibold text-emerald-300 transition shrink-0"
                      >
                        {showNewEntryCard ? 'Ocultar' : 'Abrir'}
                      </button>
                    </div>

                    {showNewEntryCard && (
                      <div className="pt-2.5 border-t border-zinc-800/80 space-y-3">
                        <div className="grid grid-cols-2 gap-1 bg-zinc-950 p-1 rounded-xl border border-zinc-800">
                          <button
                            type="button"
                            onClick={() => setFinanceKind('expense')}
                            className={'px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition ' + (
                              financeKind === 'expense'
                                ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                                : 'text-zinc-400'
                            )}
                          >
                            Despesa
                          </button>
                          <button
                            type="button"
                            onClick={() => setFinanceKind('income')}
                            className={'px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition ' + (
                              financeKind === 'income'
                                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                                : 'text-zinc-400'
                            )}
                          >
                            Entrada
                          </button>
                        </div>

                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        inputMode="decimal"
                        maxLength={10}
                        value={financeAmount}
                        onChange={(e) => setFinanceAmount(sanitizeMoneyInput(e.target.value, 6))}
                        placeholder="Valor (R$)"
                        className="bg-zinc-950 border border-zinc-800 rounded-2xl px-3 py-2.5 text-xs text-zinc-100 tabular-nums focus:outline-none focus:border-emerald-500/50"
                      />
                      <input
                        type="text"
                        maxLength={40}
                        value={financeTitle}
                        onChange={(e) => setFinanceTitle(e.target.value.slice(0, 40))}
                        placeholder="Nome (ex: Mercado)"
                        className="bg-zinc-950 border border-zinc-800 rounded-2xl px-3 py-2.5 text-xs text-zinc-100 focus:outline-none focus:border-emerald-500/50"
                      />
                    </div>

                    {financeKind === 'income' && (
                      <div className="bg-zinc-950/75 border border-zinc-800 rounded-2xl p-3 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                            Data e hora da entrada
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              const dNow = new Date();
                              setFinanceIncomeDate(getTodayKey(dNow));
                              setFinanceIncomeTime(
                                String(dNow.getHours()).padStart(2, '0') + ':' + String(dNow.getMinutes()).padStart(2, '0')
                              );
                            }}
                            className="px-2 py-0.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/35 text-[10px] font-bold text-emerald-300 transition"
                          >
                            Agora
                          </button>
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                          <div className="space-y-1">
                            <span className="text-[10px] text-zinc-400 block">Data</span>
                            <div className="relative flex items-center justify-between bg-zinc-900 border border-zinc-800 rounded-xl px-2.5 py-2 text-xs text-zinc-100">
                              <span className="tabular-nums font-semibold">
                                {financeIncomeDate ? financeIncomeDate.split('-').reverse().join('/') : 'Selecionar'}
                              </span>
                              <ChevronDown className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                              <input
                                type="date"
                                value={financeIncomeDate}
                                onChange={(e) => setFinanceIncomeDate(e.target.value)}
                                aria-label="Data da entrada"
                                style={{ colorScheme: 'dark' }}
                                className="opacity-0 absolute inset-0 w-full h-full cursor-pointer"
                              />
                            </div>
                          </div>

                          <div className="space-y-1">
                            <span className="text-[10px] text-zinc-400 block">Hora</span>
                            <div className="relative flex items-center justify-between bg-zinc-900 border border-zinc-800 rounded-xl px-2.5 py-2 text-xs text-zinc-100">
                              <span className="tabular-nums font-semibold">
                                {financeIncomeTime || '00:00'}
                              </span>
                              <ChevronDown className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                              <input
                                type="time"
                                value={financeIncomeTime}
                                onChange={(e) => setFinanceIncomeTime(e.target.value)}
                                aria-label="Hora da entrada"
                                className="apx-time-input opacity-0 absolute inset-0 w-full h-full cursor-pointer"
                              />
                            </div>
                          </div>
                        </div>
                      </div>
                    )}

                    {financeKind === 'expense' && (
                      <>
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 block">
                              Categoria
                            </span>
                            <button
                              type="button"
                              onClick={() => setNewCategoryOpen((prev) => !prev)}
                              className="px-2.5 py-1 rounded-lg bg-zinc-950 hover:bg-zinc-900 border border-zinc-800 hover:border-emerald-500/40 text-[10px] font-bold text-emerald-300 transition"
                            >
                              {newCategoryOpen ? 'Fechar' : 'Nova categoria'}
                            </button>
                          </div>

                          {newCategoryOpen && (
                            <div className="bg-zinc-950/90 border border-zinc-800 rounded-2xl p-2.5 space-y-2">
                              <div className="flex gap-1.5">
                                <input
                                  type="text"
                                  placeholder="Nome da categoria"
                                  maxLength={22}
                                  value={newCategoryName}
                                  onChange={(e) => setNewCategoryName(e.target.value)}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                      handleCreateCustomFinanceCategory(e);
                                    }
                                  }}
                                  className="flex-1 bg-zinc-900 border border-zinc-800 rounded-xl px-2.5 py-1.5 text-xs text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-emerald-500/50"
                                />
                                <button
                                  type="button"
                                  onClick={handleCreateCustomFinanceCategory}
                                  className="px-3 py-1.5 rounded-xl bg-emerald-500 text-zinc-950 text-[11px] font-extrabold shrink-0"
                                >
                                  Salvar
                                </button>
                              </div>
                              <div className="flex items-center gap-1.5">
                                {CUSTOM_CATEGORY_PALETTE.map((pal) => (
                                  <button
                                    key={pal.id}
                                    type="button"
                                    onClick={() => setNewCategoryColor(pal.id)}
                                    title={pal.label}
                                    aria-label={pal.label}
                                    className={'w-6 h-6 rounded-full flex items-center justify-center border transition ' + (
                                      newCategoryColor === pal.id
                                        ? 'border-white scale-110'
                                        : 'border-zinc-800 opacity-75 hover:opacity-100'
                                    )}
                                    style={{ backgroundColor: pal.dot }}
                                  />
                                ))}
                              </div>

                              {Array.isArray(state.finances?.customCategories) && state.finances.customCategories.length > 0 && (
                                <div className="pt-2 border-t border-zinc-800/80 space-y-1.5">
                                  <span className="text-[10px] font-semibold text-zinc-400 block">
                                    Categorias criadas (toque no X para apagar):
                                  </span>
                                  <div className="flex flex-wrap gap-1.5">
                                    {getFinanceCategoriesList(state.finances)
                                      .filter((c) => c.isCustom)
                                      .map((c) => (
                                        <span
                                          key={'del_cat_' + c.id}
                                          className={'inline-flex items-center gap-1.5 pl-2.5 pr-1.5 py-1 rounded-full border text-[11px] font-semibold ' + c.badge}
                                        >
                                          <span className="truncate max-w-[120px]">{c.label}</span>
                                          <button
                                            type="button"
                                            onClick={() => handleDeleteCustomFinanceCategory(c.id)}
                                            title={`Apagar categoria ${c.label}`}
                                            aria-label={`Apagar categoria ${c.label}`}
                                            className="p-0.5 rounded-full hover:bg-rose-500/25 text-zinc-300 hover:text-rose-300 transition"
                                          >
                                            <X className="w-3 h-3" />
                                          </button>
                                        </span>
                                      ))}
                                  </div>
                                </div>
                              )}
                            </div>
                          )}

                          <div className="grid grid-cols-3 gap-1.5">
                            {getFinanceCategoriesList(state.finances).map((t) => (
                              <button
                                key={t.id}
                                type="button"
                                onClick={() => setFinanceExpenseType(t.id)}
                                className={'py-2 px-2 rounded-xl border text-[11px] font-bold truncate transition ' + (
                                  financeExpenseType === t.id
                                    ? t.badge + ' ring-1 ring-white/15'
                                    : 'bg-zinc-950/70 border-zinc-800 text-zinc-400'
                                )}
                              >
                                {t.label}
                              </button>
                            ))}
                          </div>
                        </div>

                        <div className="space-y-1.5">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 block">
                            Prioridade
                          </span>
                          <div className="grid grid-cols-3 gap-1.5">
                            {FINANCE_PRIORITIES.map((p) => (
                              <button
                                key={p.id}
                                type="button"
                                onClick={() => setFinancePriority(p.id)}
                                className={'py-2 px-2 rounded-xl border text-[11px] font-bold transition ' + (
                                  financePriority === p.id
                                    ? p.badge + ' ring-1 ring-white/15'
                                    : 'bg-zinc-950/70 border-zinc-800 text-zinc-400'
                                )}
                              >
                                {p.label}
                              </button>
                            ))}
                          </div>
                        </div>
                      </>
                    )}

                    {financeKind === 'expense' && (
                      <div className="space-y-2.5 bg-zinc-950/75 border border-zinc-800 rounded-2xl p-3">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 flex items-center gap-1.5">
                            <Calendar className="w-3.5 h-3.5 text-sky-400" />
                            <span>Data de vencimento</span>
                          </span>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setFinanceDueDate(getTodayKey())}
                              className="px-2 py-0.5 rounded-lg bg-zinc-900 border border-zinc-800 text-[10px] font-semibold text-sky-300 hover:border-sky-500/40"
                            >
                              Hoje
                            </button>
                            {financeDueDate && (
                              <button
                                type="button"
                                onClick={() => setFinanceDueDate('')}
                                className="px-2 py-0.5 rounded-lg bg-zinc-900 border border-zinc-800 text-[10px] text-zinc-400 hover:text-zinc-200"
                              >
                                Limpar
                              </button>
                            )}
                          </div>
                        </div>

                        <div className="relative flex items-center justify-between bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2">
                          <span className={'text-xs tabular-nums font-medium ' + (financeDueDate ? 'text-zinc-100' : 'text-zinc-400')}>
                            {financeDueDate ? financeDueDate.split('-').reverse().join('/') : 'Selecionar data (opcional)'}
                          </span>
                          <Calendar className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                          <input
                            type="date"
                            value={financeDueDate}
                            onChange={(e) => setFinanceDueDate(e.target.value)}
                            style={{ colorScheme: 'dark' }}
                            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                          />
                        </div>

                        <div className="pt-1.5 border-t border-zinc-800/70 space-y-2">
                          <button
                            type="button"
                            onClick={() => setFinanceAlarmEnabled((prev) => !prev)}
                            className={'w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl border transition ' + (
                              financeAlarmEnabled
                                ? 'bg-amber-500/15 border-amber-500/45 text-zinc-100'
                                : 'bg-zinc-900/90 border-zinc-800 text-zinc-300 hover:border-zinc-700'
                            )}
                          >
                            <span className="flex items-center gap-2 text-xs font-semibold">
                              <FinanceCategoryIcon
                                categoryId={financeExpenseType}
                                className={'w-3.5 h-3.5 ' + (financeAlarmEnabled ? 'text-amber-300' : 'text-zinc-400')}
                              />
                              <span>Alarme</span>
                            </span>
                            <span className={'w-9 h-5 rounded-full p-0.5 flex items-center transition ' + (
                              financeAlarmEnabled ? 'bg-amber-400 justify-end' : 'bg-zinc-800 justify-start'
                            )}>
                              <span className="w-4 h-4 rounded-full bg-zinc-950 block" />
                            </span>
                          </button>

                          {financeAlarmEnabled && (
                            <div className="grid grid-cols-2 gap-2 pt-0.5">
                              <div>
                                <span className="text-[10px] text-zinc-400 block mb-1">Horário</span>
                                <div className="relative">
                                  <div className="w-full bg-zinc-900 border border-zinc-800 rounded-xl pl-2.5 pr-3 py-1.5 text-xs text-zinc-100 tabular-nums flex items-center justify-between pointer-events-none">
                                    <span>{financeAlarmTime || '09:00'}</span>
                                    <ChevronDown className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                                  </div>
                                  <input
                                    type="time"
                                    value={financeAlarmTime}
                                    onChange={(e) => setFinanceAlarmTime(e.target.value)}
                                    aria-label="Horário do alarme"
                                    style={{ colorScheme: 'dark' }}
                                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                                  />
                                </div>
                              </div>
                              <div>
                                <span className="text-[10px] text-zinc-400 block mb-1">Aviso</span>
                                <div className="relative">
                                  <select
                                    value={financeAlarmAdvance}
                                    onChange={(e) => setFinanceAlarmAdvance(e.target.value)}
                                    className="w-full appearance-none bg-zinc-900 border border-zinc-800 rounded-xl pl-2.5 pr-8 py-1.5 text-xs text-zinc-100 focus:outline-none focus:border-emerald-500/50"
                                  >
                                    <option value="same_day">No dia</option>
                                    <option value="1_day_before">1 dia antes</option>
                                  </select>
                                  <ChevronDown className="w-3.5 h-3.5 text-zinc-400 pointer-events-none absolute right-3 top-1/2 -translate-y-1/2" />
                                </div>
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    )}

                    <div className="flex items-center justify-between gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => setFinanceRecurring((prev) => !prev)}
                        className={'flex items-center gap-2 px-3 py-2 rounded-xl border text-xs font-semibold transition ' + (
                          financeRecurring
                            ? 'bg-emerald-500/15 border-emerald-500/45 text-emerald-300'
                            : 'bg-zinc-950/80 border-zinc-800 text-zinc-300 hover:border-zinc-700'
                        )}
                      >
                        <Repeat className={'w-3.5 h-3.5 ' + (financeRecurring ? 'text-emerald-400' : 'text-zinc-400')} />
                        <span>Repetir todo mês</span>
                        <span className={'w-4 h-4 rounded-md border flex items-center justify-center transition ' + (
                          financeRecurring
                            ? 'bg-emerald-400 border-emerald-300 text-zinc-950'
                            : 'bg-zinc-900 border-zinc-700 text-transparent'
                        )}>
                          <Check className="w-3 h-3" />
                        </span>
                      </button>

                      <button
                        type="submit"
                        className="px-4 py-2 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-zinc-950 font-bold text-xs transition shrink-0"
                      >
                        Salvar
                      </button>
                    </div>
                      </div>
                    )}
                  </form>

                  {/* Previsão Financeira (Próximos 3 meses) */}
                  {(() => {
                    const baseParts = String(financeMonthFilter || '').split('-');
                    const baseYear = Number(baseParts[0]) || new Date().getFullYear();
                    const baseMonthIdx = (Number(baseParts[1]) || (new Date().getMonth() + 1)) - 1;
                    const monthNamesPt = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];

                    const recurringExpenses = allEntries.filter(
                      (it) => it && it.kind === 'expense' && Boolean(it.recurring)
                    );
                    const recurringTotal = recurringExpenses.reduce(
                      (acc, it) => acc + (Number(it.amount) || 0),
                      0
                    );

                    const forecastMonths = [1, 2, 3].map((offset) => {
                      const d = new Date(baseYear, baseMonthIdx + offset, 1);
                      const y = d.getFullYear();
                      const m = String(d.getMonth() + 1).padStart(2, '0');
                      const mKey = `${y}-${m}`;
                      const label = `${monthNamesPt[d.getMonth()]}/${String(y).slice(2)}`;

                      const scheduledOneOff = allEntries
                        .filter(
                          (it) =>
                            it &&
                            it.kind === 'expense' &&
                            !it.recurring &&
                            (it.monthKey === mKey || String(it.dueDate || '').startsWith(mKey))
                        )
                        .reduce((acc, it) => acc + (Number(it.amount) || 0), 0);

                      const totalProjected = recurringTotal + scheduledOneOff;
                      return {
                        mKey,
                        label,
                        recurringTotal,
                        scheduledOneOff,
                        totalProjected
                      };
                    });

                    const maxProjected = Math.max(1, ...forecastMonths.map((fm) => fm.totalProjected));
                    const total3Months = forecastMonths.reduce((acc, fm) => acc + fm.totalProjected, 0);
                    const peakMonth = forecastMonths.reduce(
                      (best, cur) => (cur.totalProjected > best.totalProjected ? cur : best),
                      forecastMonths[0]
                    );
                    const currentBalance = Number(finData.totalBalance) || 0;

                    return (
                      <section className="bg-zinc-900/75 border border-zinc-800 rounded-3xl p-4 space-y-3">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0 flex-1">
                            <h3 className="text-xs font-bold uppercase tracking-wide text-zinc-300 truncate">
                              Previsão: próximos 3 meses
                            </h3>
                            <p className="text-[11px] text-zinc-400 mt-0.5 leading-snug">
                              Soma despesas fixas ({formatBRL(recurringTotal)}/mês) e vencimentos futuros agendados
                            </p>
                          </div>
                          <span className="px-2.5 py-1 rounded-xl bg-amber-500/10 border border-amber-500/25 text-amber-300 text-[11px] font-extrabold tabular-nums shrink-0">
                            {formatBRL(total3Months)}
                          </span>
                        </div>

                        <div className="grid grid-cols-3 gap-2 tabular-nums">
                          {forecastMonths.map((fm) => {
                            const barPct = fm.totalProjected > 0
                              ? Math.min(100, Math.max(8, Math.round((fm.totalProjected / maxProjected) * 100)))
                              : 0;
                            const isPeak = peakMonth && peakMonth.totalProjected > 0 && fm.mKey === peakMonth.mKey;
                            return (
                              <div
                                key={fm.mKey}
                                className={'rounded-2xl p-2.5 border space-y-1.5 ' + (
                                  isPeak
                                    ? 'bg-amber-500/10 border-amber-500/35'
                                    : 'bg-zinc-950/80 border-zinc-800/80'
                                )}
                              >
                                <div className="flex items-center justify-between">
                                  <span className="text-[11px] font-bold text-zinc-200">{fm.label}</span>
                                  {isPeak && (
                                    <span className="text-[9px] font-extrabold uppercase px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300">
                                      Pico
                                    </span>
                                  )}
                                </div>
                                <strong className="block text-xs font-extrabold text-zinc-100 truncate">
                                  {formatBRL(fm.totalProjected)}
                                </strong>
                                <div className="h-1.5 rounded-full bg-zinc-900 overflow-hidden">
                                  <div
                                    className={'h-full rounded-full ' + (isPeak ? 'bg-amber-400' : 'bg-emerald-400')}
                                    style={{ width: barPct + '%' }}
                                  />
                                </div>
                                <span className="block text-[10px] text-zinc-500 truncate">
                                  {fm.totalProjected <= 0
                                    ? 'Sem gastos'
                                    : fm.scheduledOneOff > 0
                                      ? '+ Avulsos'
                                      : 'Fixas'}
                                </span>
                              </div>
                            );
                          })}
                        </div>

                        {peakMonth && peakMonth.totalProjected > 0 && (
                          <div className="flex items-center justify-between gap-2 pt-2 border-t border-zinc-800/80 text-[11px] tabular-nums">
                            <span className="text-zinc-400">
                              Próximo mês ({forecastMonths[0].label}):{' '}
                              <strong className="text-zinc-200">{formatBRL(forecastMonths[0].totalProjected)}</strong>
                            </span>
                            <span className={currentBalance >= forecastMonths[0].totalProjected ? 'text-emerald-300 font-semibold' : 'text-rose-300 font-semibold'}>
                              {currentBalance >= forecastMonths[0].totalProjected
                                ? `Coberto pelo saldo (+${formatBRL(currentBalance - forecastMonths[0].totalProjected)})`
                                : `Faltam ${formatBRL(forecastMonths[0].totalProjected - currentBalance)}`}
                            </span>
                          </div>
                        )}
                      </section>
                    );
                  })()}

                  {/* Resumo por Categoria e Prioridade */}
                  <section className="grid grid-cols-1 gap-3">
                    <div className="bg-zinc-900/75 border border-zinc-800 rounded-3xl p-4 space-y-2.5">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                        Gastos por categoria
                      </h3>
                      <div className="space-y-2">
                        {expenseByType.map((row) => {
                          const pct = totalExpenseMonth > 0 ? Math.min(100, Math.round((row.sum / totalExpenseMonth) * 100)) : 0;
                          return (
                            <div key={row.id} className="space-y-1">
                              <div className="flex items-center justify-between text-xs tabular-nums">
                                <span className="text-zinc-200 font-medium">{row.label}</span>
                                <span className="text-zinc-300 font-bold">{formatBRL(row.sum)} ({pct}%)</span>
                              </div>
                              <div className="h-1.5 rounded-full bg-zinc-950 overflow-hidden">
                                <div className="h-full rounded-full transition-all" style={{ width: pct + '%', backgroundColor: row.dot }} />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    <div className="bg-zinc-900/75 border border-zinc-800 rounded-3xl p-4 space-y-2.5">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                        Gastos por prioridade
                      </h3>
                      <div className="grid grid-cols-3 gap-2 text-xs tabular-nums">
                        {expenseByPriority.map((p) => (
                          <div key={p.id} className="bg-zinc-950/80 border border-zinc-800/80 rounded-2xl p-2.5">
                            <span className={'inline-block px-2 py-0.5 rounded-md border text-[10px] font-bold ' + p.badge}>
                              {p.label}
                            </span>
                            <strong className="block text-zinc-100 font-bold mt-1.5 truncate">
                              {formatBRL(p.sum)}
                            </strong>
                          </div>
                        ))}
                      </div>
                    </div>
                  </section>

                  {/* Filtros e histórico do mês */}
                  <section className="bg-zinc-900/75 border border-zinc-800 rounded-3xl p-4 space-y-3">
                    <div className="space-y-2.5">
                      <h3 className="text-sm font-bold text-zinc-100">Histórico do mês</h3>
                      <div className="grid grid-cols-3 gap-2 w-full text-[11px]">
                        <div className="min-w-0 space-y-1">
                          <span className="block font-bold text-zinc-300 pl-0.5">Tipo</span>
                          <div className="relative min-w-0">
                            <select
                              value={financeTypeFilter}
                              onChange={(e) => setFinanceTypeFilter(e.target.value)}
                              className="w-full appearance-none bg-zinc-950 border border-zinc-800 rounded-xl pl-2.5 pr-7 py-1.5 text-zinc-200 focus:outline-none focus:border-emerald-500/50"
                            >
                              <option value="all">Todos</option>
                              <option value="expense">Despesas</option>
                              <option value="income">Entradas</option>
                            </select>
                            <ChevronDown className="w-3.5 h-3.5 text-zinc-400 pointer-events-none absolute right-3 top-1/2 -translate-y-1/2" />
                          </div>
                        </div>
                        <div className="min-w-0 space-y-1">
                          <span className="block font-bold text-zinc-300 pl-0.5">Prioridade</span>
                          <div className="relative min-w-0">
                            <select
                              value={financePriorityFilter}
                              onChange={(e) => setFinancePriorityFilter(e.target.value)}
                              className="w-full appearance-none bg-zinc-950 border border-zinc-800 rounded-xl pl-2.5 pr-7 py-1.5 text-zinc-200 focus:outline-none focus:border-emerald-500/50"
                            >
                              <option value="all">Todas</option>
                              <option value="high">Alta</option>
                              <option value="medium">Média</option>
                              <option value="low">Baixa</option>
                            </select>
                            <ChevronDown className="w-3.5 h-3.5 text-zinc-400 pointer-events-none absolute right-3 top-1/2 -translate-y-1/2" />
                          </div>
                        </div>
                        <div className="min-w-0 space-y-1">
                          <span className="block font-bold text-zinc-300 pl-0.5">Status</span>
                          <div className="relative min-w-0">
                            <select
                              value={financeStatusFilter}
                              onChange={(e) => setFinanceStatusFilter(e.target.value)}
                              className="w-full appearance-none bg-zinc-950 border border-zinc-800 rounded-xl pl-2.5 pr-7 py-1.5 text-zinc-200 focus:outline-none focus:border-emerald-500/50"
                            >
                              <option value="all">Todos</option>
                              <option value="pending">Pendentes</option>
                              <option value="paid">Pagos</option>
                              <option value="overdue">Vencidos</option>
                            </select>
                            <ChevronDown className="w-3.5 h-3.5 text-zinc-400 pointer-events-none absolute right-3 top-1/2 -translate-y-1/2" />
                          </div>
                        </div>
                      </div>
                    </div>

                    {filteredEntries.length > 0 ? (
                      <div className="space-y-2">
                        {filteredEntries.map((item) => {
                          const tObj = getFinanceCategoriesList(state.finances).find((t) => t.id === item.expenseType);
                          const pObj = FINANCE_PRIORITIES.find((p) => p.id === item.priority);
                          const isInc = item.kind === 'income';
                          return (
                            <div key={item.id} id={'item-fin-' + item.id} className="scroll-mt-24 space-y-1.5">
                              <div className="bg-zinc-950/75 border border-zinc-800/80 rounded-2xl p-3 space-y-2 overflow-hidden">
                                <div className="flex items-start justify-between gap-2 min-w-0">
                                  <span className={'text-xs font-bold leading-snug min-w-0 max-w-full [overflow-wrap:anywhere] break-words flex-1 ' + (item.paid ? 'text-zinc-100' : 'text-zinc-200')}>
                                    {item.title}
                                  </span>
                                  <div className="flex items-center gap-1.5 shrink-0">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        editingFinanceId === item.id
                                          ? cancelEditingFinanceEntry()
                                          : startEditingFinanceEntry(item)
                                      }
                                      className="p-1.5 rounded-lg bg-zinc-900 border border-zinc-800 text-zinc-300 hover:text-emerald-300 hover:border-emerald-500/40 transition"
                                      title="Editar"
                                    >
                                      <Pencil className="w-3 h-3" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleDeleteFinanceEntry(item.id)}
                                      className="p-1.5 rounded-lg bg-zinc-900/70 border border-zinc-800/80 text-[10px] text-zinc-400 hover:text-rose-300 transition"
                                      title="Excluir"
                                    >
                                      ✕
                                    </button>
                                  </div>
                                </div>

                                <div className="flex items-center gap-1.5 flex-wrap">
                                  {!isInc && tObj && (
                                    <span className={'inline-flex items-center gap-1 px-1.5 py-0.5 rounded border text-[10px] font-bold ' + tObj.badge}>
                                      <FinanceCategoryIcon categoryId={item.expenseType} className="w-3 h-3" />
                                      <span>{tObj.label}</span>
                                    </span>
                                  )}
                                  {!isInc && pObj && (
                                    <span className={'px-1.5 py-0.5 rounded border text-[10px] font-bold ' + pObj.badge}>
                                      {pObj.label}
                                    </span>
                                  )}
                                  {item.recurring && (
                                    <span className="px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-300 text-[10px] font-semibold">
                                      Fixa
                                    </span>
                                  )}
                                  {!isInc && item.alarmEnabled && (
                                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-amber-500/15 border border-amber-500/30 text-amber-300 text-[10px] font-bold tabular-nums">
                                      <BellRing className="w-2.5 h-2.5" />
                                      <span>{item.alarmTime || '09:00'}</span>
                                    </span>
                                  )}
                                  {!isInc && item.dueDate && !item.paid && (
                                    <span className={'px-1.5 py-0.5 rounded border text-[10px] font-bold tabular-nums ' + (
                                      item.dueDate < todayKeyNow
                                        ? 'bg-rose-500/15 border-rose-500/30 text-rose-300'
                                        : item.dueDate === todayKeyNow
                                          ? 'bg-amber-500/15 border-amber-500/30 text-amber-300'
                                          : 'bg-sky-500/15 border-sky-500/30 text-sky-300'
                                    )}>
                                      {item.dueDate < todayKeyNow
                                        ? `Vencida (${item.dueDate})`
                                        : item.dueDate === todayKeyNow
                                          ? 'Vence hoje'
                                          : `Venc. ${item.dueDate}`}
                                    </span>
                                  )}
                                </div>

                                <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-zinc-800/70">
                                  <span className="text-[10px] text-zinc-500 tabular-nums">
                                    {item.dueDate ? `Lançamento: ${item.date} • Venc: ${item.dueDate}` : item.date}
                                  </span>
                                  <div className="flex items-center gap-2 shrink-0">
                                    <strong className={'text-xs font-extrabold tabular-nums ' + (isInc ? 'text-emerald-300' : 'text-rose-300')}>
                                      {isInc ? '+' : '-'} {formatBRL(item.amount)}
                                    </strong>
                                    {!isInc && (
                                      <button
                                        type="button"
                                        onClick={() => handleToggleFinancePaid(item.id)}
                                        className={'px-2.5 py-1 rounded-lg text-[10px] font-bold border transition ' + (
                                          item.paid
                                            ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300'
                                            : 'bg-amber-500/15 border-amber-500/30 text-amber-300'
                                        )}
                                      >
                                        {item.paid ? 'Pago' : 'Pendente'}
                                      </button>
                                    )}
                                  </div>
                                </div>
                              </div>

                            {editingFinanceId === item.id && (
                              <div className="bg-zinc-900/95 border border-emerald-500/35 rounded-2xl p-3 space-y-2.5">
                                <div className="flex items-center justify-between">
                                  <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                                    Editar lançamento
                                  </span>
                                  <button
                                    type="button"
                                    onClick={cancelEditingFinanceEntry}
                                    className="text-[10px] text-zinc-400 hover:text-zinc-200"
                                  >
                                    Cancelar
                                  </button>
                                </div>

                                <div className="grid grid-cols-2 gap-2">
                                  <input
                                    type="text"
                                    inputMode="decimal"
                                    maxLength={10}
                                    value={editFinanceAmount}
                                    onChange={(e) => setEditFinanceAmount(sanitizeMoneyInput(e.target.value, 6))}
                                    placeholder="Valor (R$)"
                                    className="bg-zinc-950 border border-zinc-800 rounded-xl px-2.5 py-2 text-xs text-zinc-100 tabular-nums"
                                  />
                                  <input
                                    type="text"
                                    maxLength={40}
                                    value={editFinanceTitle}
                                    onChange={(e) => setEditFinanceTitle(e.target.value.slice(0, 40))}
                                    placeholder="Nome"
                                    className="bg-zinc-950 border border-zinc-800 rounded-xl px-2.5 py-2 text-xs text-zinc-100"
                                  />
                                </div>

                                {!isInc && (
                                  <>
                                    <div className="space-y-1">
                                      <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 block">
                                        Categoria
                                      </span>
                                      <div className="grid grid-cols-3 gap-1.5">
                                        {getFinanceCategoriesList(state.finances).map((t) => (
                                          <button
                                            key={t.id}
                                            type="button"
                                            onClick={() => setEditFinanceExpenseType(t.id)}
                                            className={'py-1.5 px-2 rounded-xl border text-[10px] font-bold truncate transition ' + (
                                              editFinanceExpenseType === t.id
                                                ? t.badge + ' ring-1 ring-white/15'
                                                : 'bg-zinc-950 border-zinc-800 text-zinc-400'
                                            )}
                                          >
                                            {t.label}
                                          </button>
                                        ))}
                                      </div>
                                    </div>

                                    <div className="space-y-1">
                                      <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 block">
                                        Prioridade
                                      </span>
                                      <div className="grid grid-cols-3 gap-1.5">
                                        {FINANCE_PRIORITIES.map((p) => (
                                          <button
                                            key={p.id}
                                            type="button"
                                            onClick={() => setEditFinancePriority(p.id)}
                                            className={'py-1.5 px-2 rounded-xl border text-[10px] font-bold transition ' + (
                                              editFinancePriority === p.id
                                                ? p.badge + ' ring-1 ring-white/15'
                                                : 'bg-zinc-950 border-zinc-800 text-zinc-400'
                                            )}
                                          >
                                            {p.label}
                                          </button>
                                        ))}
                                      </div>
                                    </div>

                                    <div className="space-y-2 bg-zinc-950/80 border border-zinc-800 rounded-xl p-2.5">
                                      <div className="flex items-center justify-between gap-2">
                                        <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 flex items-center gap-1">
                                          <Calendar className="w-3 h-3 text-sky-400" />
                                          <span>Vencimento</span>
                                        </span>
                                        <div className="flex items-center gap-1">
                                          <button
                                            type="button"
                                            onClick={() => setEditFinanceDueDate(getTodayKey())}
                                            className="px-1.5 py-0.5 rounded bg-zinc-900 border border-zinc-800 text-[10px] text-sky-300"
                                          >
                                            Hoje
                                          </button>
                                          {editFinanceDueDate && (
                                            <button
                                              type="button"
                                              onClick={() => setEditFinanceDueDate('')}
                                              className="px-1.5 py-0.5 rounded bg-zinc-900 border border-zinc-800 text-[10px] text-zinc-400"
                                            >
                                              Limpar
                                            </button>
                                          )}
                                        </div>
                                      </div>

                                      <div className="relative flex items-center justify-between bg-zinc-900 border border-zinc-800 rounded-xl px-2.5 py-1.5">
                                        <span className={'text-xs tabular-nums ' + (editFinanceDueDate ? 'text-zinc-100' : 'text-zinc-400')}>
                                          {editFinanceDueDate ? editFinanceDueDate.split('-').reverse().join('/') : 'Sem vencimento'}
                                        </span>
                                        <Calendar className="w-3.5 h-3.5 text-sky-400" />
                                        <input
                                          type="date"
                                          value={editFinanceDueDate}
                                          onChange={(e) => setEditFinanceDueDate(e.target.value)}
                                          style={{ colorScheme: 'dark' }}
                                          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                                        />
                                      </div>

                                      <button
                                        type="button"
                                        onClick={() => setEditFinanceAlarmEnabled((prev) => !prev)}
                                        className={'w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl border text-xs font-semibold transition ' + (
                                          editFinanceAlarmEnabled
                                            ? 'bg-amber-500/15 border-amber-500/45 text-zinc-100'
                                            : 'bg-zinc-900 border-zinc-800 text-zinc-300'
                                        )}
                                      >
                                        <span className="flex items-center gap-1.5">
                                          <FinanceCategoryIcon
                                            categoryId={editFinanceExpenseType}
                                            className={'w-3.5 h-3.5 ' + (editFinanceAlarmEnabled ? 'text-amber-300' : 'text-zinc-400')}
                                          />
                                          <span>Alarme</span>
                                        </span>
                                        <span className={'w-8 h-4 rounded-full p-0.5 flex items-center transition ' + (
                                          editFinanceAlarmEnabled ? 'bg-amber-400 justify-end' : 'bg-zinc-800 justify-start'
                                        )}>
                                          <span className="w-3 h-3 rounded-full bg-zinc-950 block" />
                                        </span>
                                      </button>

                                      {editFinanceAlarmEnabled && (
                                        <div className="grid grid-cols-2 gap-2">
                                          <div>
                                            <span className="text-[10px] text-zinc-400 block mb-0.5">Horário</span>
                                            <div className="relative w-full">
                                              <div className="w-full bg-zinc-900 border border-zinc-800 rounded-xl pl-2.5 pr-3 py-1 text-xs text-zinc-100 tabular-nums flex items-center justify-between pointer-events-none">
                                                <span>{editFinanceAlarmTime || '09:00'}</span>
                                                <ChevronDown className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                                              </div>
                                              <input
                                                type="time"
                                                value={editFinanceAlarmTime}
                                                onChange={(e) => setEditFinanceAlarmTime(e.target.value)}
                                                style={{ colorScheme: 'dark' }}
                                                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                                              />
                                            </div>
                                          </div>
                                          <div>
                                            <span className="text-[10px] text-zinc-400 block mb-0.5">Aviso</span>
                                            <select
                                              value={editFinanceAlarmAdvance}
                                              onChange={(e) => setEditFinanceAlarmAdvance(e.target.value)}
                                              className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-2 py-1 text-xs text-zinc-100"
                                            >
                                              <option value="same_day">No dia</option>
                                              <option value="1_day_before">1 dia antes</option>
                                            </select>
                                          </div>
                                        </div>
                                      )}
                                    </div>
                                  </>
                                )}

                                <div className="flex items-center justify-between gap-2 pt-0.5">
                                  <button
                                    type="button"
                                    onClick={() => setEditFinanceRecurring((prev) => !prev)}
                                    className={'flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-[11px] font-semibold transition ' + (
                                      editFinanceRecurring
                                        ? 'bg-emerald-500/15 border-emerald-500/45 text-emerald-300'
                                        : 'bg-zinc-950 border-zinc-800 text-zinc-300'
                                    )}
                                  >
                                    <Repeat className="w-3 h-3" />
                                    <span>Repetir todo mês</span>
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => saveEditedFinanceEntry(item.id)}
                                    className="px-3.5 py-1.5 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-zinc-950 font-bold text-xs transition"
                                  >
                                    Salvar edição
                                  </button>
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })}
                      </div>
                    ) : (
                      <p className="text-xs text-zinc-400 text-center py-4">
                        Nenhuma movimentação neste mês.
                      </p>
                    )}
                  </section>
                </div>
              );
            })()}          </div>
  );
}
