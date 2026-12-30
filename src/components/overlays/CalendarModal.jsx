import { PickerInput } from '../Themed.jsx';
import { flashAndScroll } from '../../utils/flash.js';
import { weekLetterFor } from '../../utils/rotation.js';
import { randSuffix } from '../../ids.js';
import { Calendar, Check, X, ChevronDown, ChevronLeft, ChevronRight, Trash2 } from 'lucide-react';
import { getTodayKey } from '../../utils/dates.js';
import { getBirthdayInfoForDate } from '../../utils/selfcare.js';

/** Calendário geral com eventos, tarefas, alarmes e treinos do dia. */
export default function CalendarModal({ ctx }) {
  const {
    calendarEventFormOpen,
    calendarEventNote,
    calendarEventTime,
    calendarEventTitle,
    calendarFilter,
    calendarMonthYearPickerOpen,
    calendarOpen,
    calendarPickerDraft,
    calendarSelectedDate,
    calendarViewMonth,
    calendarYearGridRef,
    handleToggleTodo,
    setActiveTab,
    setAlarmSubTab,
    setCalendarEventFormOpen,
    setCalendarEventNote,
    setCalendarEventTime,
    setCalendarEventTitle,
    setCalendarFilter,
    setCalendarMonthYearPickerOpen,
    setCalendarOpen,
    setCalendarPickerDraft,
    setCalendarSelectedDate,
    setCalendarViewMonth,
    setNewAlarmDates,
    setNewAlarmMode,
    setShowAddAlarm,
    setState,
    setTodaySubTab,
    setTodoCustomDate,
    setTodoDueMode,
    state,
    toggleAlarm,
    triggerToast
  } = ctx;

  return (
    <>
      {calendarOpen && (() => {
        const MONTH_NAMES = [
          'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
          'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
        ];
        const WEEKDAYS_MINI = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];
        const { year, month } = calendarViewMonth;
        const firstDayOfWeek = new Date(year, month, 1).getDay();
        const daysInMonth = new Date(year, month + 1, 0).getDate();
        const todayStr = getTodayKey();

        const pad2 = (n) => String(n).padStart(2, '0');
        const makeDateKey = (y, m, d) => `${y}-${pad2(m + 1)}-${pad2(d)}`;

        const todosList = Array.isArray(state.todos) ? state.todos : [];
        const alarmsList = Array.isArray(state.alarms) ? state.alarms : [];
        const finEntries = Array.isArray(state.finances?.entries) ? state.finances.entries : [];
        const subsList = Array.isArray(state.subscriptions) ? state.subscriptions : [];
        const wLogs = Array.isArray(state.workoutLogs) ? state.workoutLogs : [];
        const calEventsList = Array.isArray(state.calendarEvents) ? state.calendarEvents : [];
        const rotWeek = state.currentRotationWeek || 'A';

        const getWorkoutDateKey = (wl) => {
          if (!wl) return '';
          if (typeof wl.id === 'string' && wl.id.startsWith('wlog-')) {
            const ts = parseInt(wl.id.slice(5), 10);
            if (Number.isFinite(ts) && ts > 0) return getTodayKey(new Date(ts));
          }
          return '';
        };

        const getDayData = (dateKey) => {
          const parts = dateKey.split('-');
          const dNum = parseInt(parts[2], 10) || 1;
          const dObj = new Date(parseInt(parts[0], 10), (parseInt(parts[1], 10) || 1) - 1, dNum);
          const dow = dObj.getDay();

          const bdayInfo = getBirthdayInfoForDate(state.profile, dateKey);
          const birthdayVirtualEvents = bdayInfo
            ? [
                {
                  id: 'bday_' + dateKey,
                  date: dateKey,
                  title: bdayInfo.title,
                  time: '11:00',
                  note:
                    bdayInfo.turningAge !== null && bdayInfo.turningAge > 0
                      ? `Completando ${bdayInfo.turningAge} anos • Sincronizado do Perfil`
                      : 'Sincronizado automaticamente do Perfil',
                  isBirthdayAuto: true
                }
              ]
            : [];
          const studyExamsList = Array.isArray(state.studies?.exams) ? state.studies.exams : [];
          const studySubjectsList = Array.isArray(state.studies?.subjects) ? state.studies.subjects : [];
          const studyExamEvents = studyExamsList
            .filter((ex) => ex && ex.dateKey === dateKey)
            .map((ex) => {
              const subj = studySubjectsList.find((s) => s.id === ex.subjectId);
              return {
                id: 'stexam_' + ex.id,
                date: dateKey,
                title: `Prova: ${ex.title}`,
                time: ex.time || '08:00',
                note: [subj ? subj.name : '', ex.note || ''].filter(Boolean).join(' • ') || 'Agenda de Estudos',
                isBirthdayAuto: true
              };
            });

          const dayEvents = [
            ...birthdayVirtualEvents,
            ...studyExamEvents,
            ...calEventsList.filter((ev) => ev && ev.date === dateKey)
          ];
          const dayTodos = todosList.filter((t) => t && t.dueDate === dateKey);

          const dayAlarms = alarmsList.filter((al) => {
            if (!al) return false;
            if (al.scheduleMode === 'calendar') {
              return Array.isArray(al.specificDates) && al.specificDates.includes(dateKey);
            }
            if (al.rotative) {
              const targetDays = weekLetterFor(dateKey, rotWeek) === 'B' ? al.weekBDays : al.weekADays;
              return Array.isArray(targetDays) && targetDays.includes(dow);
            }
            return Array.isArray(al.weekADays) && al.weekADays.includes(dow);
          });

          const dayFinances = finEntries.filter((f) => {
            if (!f) return false;
            if (f.dueDate === dateKey) return true;
            if (f.date === dateKey) return true;
            if (f.createdAt) {
              try {
                return getTodayKey(new Date(f.createdAt)) === dateKey;
              } catch (e) {
                return false;
              }
            }
            return false;
          });

          const daySubs = subsList.filter((s) => s && s.active !== false && Number(s.billingDay) === dNum);
          const dayWorkouts = wLogs.filter((wl) => getWorkoutDateKey(wl) === dateKey);

          return { dayEvents, dayTodos, dayAlarms, dayFinances, daySubs, dayWorkouts };
        };

        const handleCreateCalendarEvent = (e) => {
          if (e && e.preventDefault) e.preventDefault();
          const cleanTitle = String(calendarEventTitle || '').trim().slice(0, 40);
          if (!cleanTitle) {
            triggerToast('Digite um título para o evento');
            return;
          }
          const rawTime = String(calendarEventTime || '').trim().slice(0, 5);
          const validTime = /^([01]\d|2[0-3]):[0-5]\d$/.test(rawTime) ? rawTime : '';
          const cleanNote = String(calendarEventNote || '').trim().slice(0, 90);

          const newEvent = {
            id: 'cev_' + Date.now() + '_' + randSuffix(6),
            date: calendarSelectedDate,
            title: cleanTitle,
            time: validTime,
            note: cleanNote
          };

          setState((prev) => ({
            ...prev,
            calendarEvents: [newEvent, ...(Array.isArray(prev.calendarEvents) ? prev.calendarEvents : [])]
          }));
          setCalendarEventTitle('');
          setCalendarEventTime('09:00');
          setCalendarEventNote('');
          setCalendarEventFormOpen(false);
          triggerToast('Evento adicionado ao calendário');
        };

        const handleDeleteCalendarEvent = (evId) => {
          setState((prev) => ({
            ...prev,
            calendarEvents: (Array.isArray(prev.calendarEvents) ? prev.calendarEvents : []).filter((x) => x.id !== evId)
          }));
          triggerToast('Evento removido');
        };

        const selectedData = getDayData(calendarSelectedDate);
        const selParts = calendarSelectedDate.split('-');
        const selLabel = selParts.length === 3
          ? `${selParts[2]}/${selParts[1]}/${selParts[0]}`
          : calendarSelectedDate;

        const showEvents = calendarFilter === 'all' || calendarFilter === 'events';
        const showTodos = calendarFilter === 'all' || calendarFilter === 'todos';
        const showAlarms = calendarFilter === 'all' || calendarFilter === 'alarms';
        const showFinances = calendarFilter === 'all' || calendarFilter === 'finances';
        const showWorkouts = calendarFilter === 'all' || calendarFilter === 'workouts';

        const visibleCount =
          (showEvents ? selectedData.dayEvents.length : 0) +
          (showTodos ? selectedData.dayTodos.length : 0) +
          (showAlarms ? selectedData.dayAlarms.length : 0) +
          (showFinances ? selectedData.dayFinances.length + selectedData.daySubs.length : 0) +
          (showWorkouts ? selectedData.dayWorkouts.length : 0);

        const cells = [];
        for (let i = 0; i < firstDayOfWeek; i++) cells.push(null);
        for (let d = 1; d <= daysInMonth; d++) cells.push(d);

        const changeMonth = (delta) => {
          const next = new Date(year, month + delta, 1);
          setCalendarViewMonth({ year: next.getFullYear(), month: next.getMonth() });
        };

        return (
          <div className={"fixed inset-0 z-50 flex flex-col transition-colors " + "bg-fundo-oled"}>
            <div className={"w-full max-w-md mx-auto h-full flex flex-col sm:border-x sm:border-zinc-900 overflow-hidden transition-colors " + "bg-fundo-oled"}>
              <div className="flex items-center justify-between gap-2 px-4 py-3 border-b border-zinc-800/80 bg-zinc-900/60 shrink-0">
                <div className="flex items-center gap-2 min-w-0">
                  <div className="w-8 h-8 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 flex items-center justify-center shrink-0">
                    <Calendar className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm font-extrabold text-zinc-100 leading-tight">Calendário</h3>
                    <p className="text-[10px] text-zinc-400 apx-wrap">
                      Eventos, tarefas, alarmes, finanças e treinos
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      const now = new Date();
                      setCalendarSelectedDate(todayStr);
                      setCalendarViewMonth({ year: now.getFullYear(), month: now.getMonth() });
                      setCalendarMonthYearPickerOpen(false);
                      setCalendarEventFormOpen(false);
                    }}
                    className="px-2.5 py-1.5 rounded-xl bg-zinc-900 border border-zinc-800 text-[11px] font-bold text-emerald-400 hover:border-emerald-500/40 transition whitespace-nowrap shrink-0"
                  >
                    Hoje
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setCalendarMonthYearPickerOpen(false);
                      setCalendarEventFormOpen(false);
                      setCalendarOpen(false);
                    }}
                    title="Fechar calendário"
                    className="p-1.5 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-zinc-100 transition shrink-0"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="px-4 pt-3 pb-2 flex items-center gap-1.5 overflow-x-auto shrink-0">
                {[
                  { id: 'all', label: 'Tudo' },
                  { id: 'events', label: 'Eventos' },
                  { id: 'todos', label: 'Tarefas' },
                  { id: 'alarms', label: 'Alarmes' },
                  { id: 'finances', label: 'Finanças' },
                  { id: 'workouts', label: 'Treinos' }
                ].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setCalendarFilter(f.id)}
                    className={'px-2.5 py-1.5 rounded-full text-[11px] font-bold border whitespace-nowrap shrink-0 transition ' + (
                      calendarFilter === f.id
                        ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                        : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-zinc-200'
                    )}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              <div className="flex-1 overflow-y-auto px-4 pb-6 space-y-4">
                <div className="bg-zinc-900/60 border border-zinc-800/80 rounded-3xl p-3.5 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setCalendarMonthYearPickerOpen(false);
                        changeMonth(-1);
                      }}
                      title="Mês anterior"
                      className="p-1.5 rounded-xl bg-zinc-950 border border-zinc-800 text-zinc-300 hover:text-emerald-400 transition shrink-0"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setCalendarMonthYearPickerOpen((prev) => {
                          const nextOpen = !prev;
                          if (nextOpen) {
                            setCalendarPickerDraft({ year, month });
                          }
                          return nextOpen;
                        });
                      }}
                      title="Escolher mês e ano rapidamente"
                      className={
                        'px-3 py-1.5 rounded-xl border text-xs font-extrabold tracking-wide flex items-center gap-1.5 transition ' +
                        (calendarMonthYearPickerOpen
                          ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                          : 'bg-zinc-950/70 border-zinc-800/80 text-zinc-100 hover:border-emerald-500/40 hover:text-emerald-300')
                      }
                    >
                      <span>
                        {calendarMonthYearPickerOpen
                          ? `${MONTH_NAMES[calendarPickerDraft.month]} ${calendarPickerDraft.year}`
                          : `${MONTH_NAMES[month]} ${year}`}
                      </span>
                      <ChevronDown
                        className={
                          'w-3.5 h-3.5 text-zinc-400 transition-transform ' +
                          (calendarMonthYearPickerOpen ? 'rotate-180 text-emerald-300' : '')
                        }
                      />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setCalendarMonthYearPickerOpen(false);
                        changeMonth(1);
                      }}
                      title="Próximo mês"
                      className="p-1.5 rounded-xl bg-zinc-950 border border-zinc-800 text-zinc-300 hover:text-emerald-400 transition shrink-0"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>

                  {calendarMonthYearPickerOpen ? (() => {
                    const currentYear = new Date().getFullYear();
                    const maxYear = currentYear + 74;
                    const minYear = currentYear - 76;
                    const yearsList = [];
                    for (let y = maxYear; y >= minYear; y--) {
                      yearsList.push(y);
                    }
                    const SHORT_MONTHS = [
                      'Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun',
                      'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'
                    ];
                    return (
                      <div className="space-y-3 pt-1">
                        <div>
                          <div className="flex items-center justify-between gap-2 mb-1.5">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                              Ano ({minYear}–{maxYear})
                            </span>
                            <div className="flex items-center gap-1.5">
                              {calendarPickerDraft.year !== currentYear && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setCalendarPickerDraft((prev) => ({ ...prev, year: currentYear }));
                                    requestAnimationFrame(() => {
                                      const container = calendarYearGridRef.current;
                                      const targetBtn = container?.querySelector(`[data-year-val="${currentYear}"]`);
                                      if (targetBtn && typeof targetBtn.scrollIntoView === 'function') {
                                        targetBtn.scrollIntoView({ block: 'center', behavior: 'smooth' });
                                      }
                                    });
                                  }}
                                  className="px-2 py-0.5 rounded-lg bg-zinc-900 border border-zinc-700 text-[10px] font-bold text-emerald-300 hover:border-emerald-500/40 transition"
                                >
                                  Ano atual ({currentYear})
                                </button>
                              )}
                              <span className="text-[11px] font-extrabold text-emerald-300 tabular-nums">
                                {calendarPickerDraft.year}
                              </span>
                            </div>
                          </div>
                          <div
                            ref={calendarYearGridRef}
                            className="max-h-36 overflow-y-auto grid grid-cols-4 gap-1.5 pr-0.5"
                          >
                            {yearsList.map((yr) => {
                              const activeYr = yr === calendarPickerDraft.year;
                              return (
                                <button
                                  key={'cal_yr_' + yr}
                                  type="button"
                                  data-year-val={yr}
                                  data-active-year={activeYr ? 'true' : undefined}
                                  onClick={() =>
                                    setCalendarPickerDraft((prev) => ({ ...prev, year: yr }))
                                  }
                                  className={
                                    'py-2 rounded-xl text-xs font-bold tabular-nums border transition ' +
                                    (activeYr
                                      ? 'bg-emerald-500 text-zinc-950 border-emerald-400 font-extrabold'
                                      : 'bg-zinc-950/70 border-zinc-800/80 text-zinc-300 hover:border-zinc-700')
                                  }
                                >
                                  {yr}
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        <div className="pt-2 border-t border-zinc-800/70">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 block mb-1.5">
                            Mês
                          </span>
                          <div className="grid grid-cols-4 gap-1.5">
                            {SHORT_MONTHS.map((mLabel, mIdx) => {
                              const activeM = mIdx === calendarPickerDraft.month;
                              return (
                                <button
                                  key={'cal_mo_' + mIdx}
                                  type="button"
                                  onClick={() =>
                                    setCalendarPickerDraft((prev) => ({ ...prev, month: mIdx }))
                                  }
                                  className={
                                    'py-2 rounded-xl text-xs font-bold border transition ' +
                                    (activeM
                                      ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300 font-extrabold'
                                      : 'bg-zinc-950/70 border-zinc-800/80 text-zinc-300 hover:border-zinc-700')
                                  }
                                >
                                  {mLabel}
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        <div className="flex items-center justify-between gap-2 pt-2 border-t border-zinc-800/70">
                          <span className="text-[10px] text-zinc-400 apx-wrap tabular-nums">
                            {SHORT_MONTHS[month]}/{year} →{' '}
                            <strong className="text-emerald-300 font-bold">
                              {SHORT_MONTHS[calendarPickerDraft.month]}/{calendarPickerDraft.year}
                            </strong>
                          </span>
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => setCalendarMonthYearPickerOpen(false)}
                              className="px-3 py-1.5 rounded-xl bg-zinc-950 border border-zinc-800 text-xs font-semibold text-zinc-400 hover:text-zinc-200 transition"
                            >
                              Cancelar
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setCalendarViewMonth({
                                  year: calendarPickerDraft.year,
                                  month: calendarPickerDraft.month
                                });
                                setCalendarMonthYearPickerOpen(false);
                              }}
                              className="px-4 py-1.5 rounded-xl bg-emerald-500 text-zinc-950 text-xs font-extrabold transition active:scale-95"
                            >
                              Confirmar
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })() : (
                  <div className="grid grid-cols-7 gap-1 text-center">
                    {WEEKDAYS_MINI.map((w, idx) => (
                      <span key={idx} className="text-[10px] font-bold text-zinc-500 py-1">
                        {w}
                      </span>
                    ))}
                    {cells.map((dayNum, idx) => {
                      if (!dayNum) return <div key={'e-' + idx} className="h-10" />;
                      const dk = makeDateKey(year, month, dayNum);
                      const isSel = dk === calendarSelectedDate;
                      const isToday = dk === todayStr;
                      const info = getDayData(dk);
                      const hasE = showEvents && info.dayEvents.length > 0;
                      const hasT = showTodos && info.dayTodos.length > 0;
                      const hasA = showAlarms && info.dayAlarms.length > 0;
                      const hasF = showFinances && (info.dayFinances.length > 0 || info.daySubs.length > 0);
                      const hasW = showWorkouts && info.dayWorkouts.length > 0;

                      return (
                        <button
                          key={dk}
                          type="button"
                          onClick={() => {
                            setCalendarSelectedDate(dk);
                            setCalendarEventFormOpen(false);
                          }}
                          className={'h-10 rounded-xl flex flex-col items-center justify-center gap-0.5 border transition ' + (
                            isSel
                              ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-200 font-extrabold'
                              : isToday
                                ? 'bg-zinc-800/80 border-zinc-700 text-zinc-100 font-bold'
                                : 'bg-zinc-950/40 border-transparent text-zinc-300 hover:bg-zinc-900'
                          )}
                        >
                          <span className="text-xs tabular-nums leading-none">{dayNum}</span>
                          <div className="flex items-center gap-0.5 h-1.5">
                            {hasE && <span className="w-1 h-1 rounded-full bg-amber-400" />}
                            {hasT && <span className="w-1 h-1 rounded-full bg-emerald-400" />}
                            {hasA && <span className="w-1 h-1 rounded-full bg-violet-400" />}
                            {hasF && <span className="w-1 h-1 rounded-full bg-orange-400" />}
                            {hasW && <span className="w-1 h-1 rounded-full bg-sky-400" />}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                  )}
                </div>

                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <h4 className="text-xs font-extrabold text-zinc-100 apx-wrap">
                        {calendarSelectedDate === todayStr ? 'Hoje' : selLabel}
                      </h4>
                      <p className="text-[10px] text-zinc-500 tabular-nums">
                        {calendarSelectedDate === todayStr ? selLabel + ' • ' : ''}{visibleCount} {visibleCount === 1 ? 'item' : 'itens'}
                      </p>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setCalendarEventTime((prev) => prev || '09:00');
                          setCalendarEventFormOpen((prev) => !prev);
                        }}
                        className={'px-2 py-1.5 rounded-xl border text-[10px] font-bold whitespace-nowrap shrink-0 transition ' + (
                          calendarEventFormOpen
                            ? 'bg-amber-500/20 border-amber-500/40 text-amber-200'
                            : 'bg-zinc-900 border-zinc-800 hover:border-amber-500/40 text-amber-300'
                        )}
                      >
                        Novo evento
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setTodoDueMode('custom');
                          setTodoCustomDate(calendarSelectedDate);
                          setActiveTab('today');
                          if (typeof setTodaySubTab === 'function') setTodaySubTab('tasks');
                          setCalendarEventFormOpen(false);
                          setCalendarOpen(false);
                          ctx.setTasksSectionMode('tasks');
                          setTimeout(() => ctx.setShowNewTaskCard(true), 650);
                        }}
                        className="px-2 py-1.5 rounded-xl bg-zinc-900 border border-zinc-800 hover:border-emerald-500/40 text-[10px] font-bold text-emerald-300 whitespace-nowrap shrink-0 transition"
                      >
                        Nova tarefa
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setNewAlarmMode('calendar');
                          setNewAlarmDates([calendarSelectedDate]);
                          setAlarmSubTab('alarms');
                          setActiveTab('alarms');
                          setShowAddAlarm(false);
                          setTimeout(() => setShowAddAlarm(true), 650);
                          setCalendarEventFormOpen(false);
                          setCalendarOpen(false);
                        }}
                        className="px-2 py-1.5 rounded-xl bg-zinc-900 border border-zinc-800 hover:border-violet-500/40 text-[10px] font-bold text-violet-300 whitespace-nowrap shrink-0 transition"
                      >
                        Novo alarme
                      </button>
                    </div>
                  </div>

                  {calendarEventFormOpen && (
                    <form
                      onSubmit={handleCreateCalendarEvent}
                      className="bg-zinc-900/80 border border-zinc-800 rounded-2xl p-3 space-y-2.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-extrabold text-amber-300">
                          Evento em {selLabel}
                        </span>
                        <span className="text-[10px] text-zinc-500 tabular-nums">
                          {calendarEventTitle.length}/40
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          maxLength={40}
                          value={calendarEventTitle}
                          onChange={(e) => setCalendarEventTitle(e.target.value.slice(0, 40))}
                          placeholder="Título do evento"
                          className="flex-1 min-w-0 bg-zinc-950 border border-zinc-800 focus:border-amber-500/50 rounded-xl px-3 py-2 text-xs text-zinc-100 focus:outline-none"
                        />
                        <div className="relative w-24 shrink-0">
                          <div className="w-full bg-zinc-950 border border-zinc-800 rounded-xl pl-2.5 pr-3 py-2 text-xs text-zinc-200 tabular-nums flex items-center justify-between pointer-events-none">
                            <span>{calendarEventTime || '--:--'}</span>
                            <ChevronDown className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                          </div>
                          <PickerInput
                            type="time"
                            value={calendarEventTime}
                            onChange={(e) => setCalendarEventTime(e.target.value)}
                            aria-label="Horário do evento"
                            style={{ colorScheme: 'dark' }}
                            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                          />
                        </div>
                      </div>
                      <div>
                        <input
                          type="text"
                          maxLength={90}
                          value={calendarEventNote}
                          onChange={(e) => setCalendarEventNote(e.target.value.slice(0, 90))}
                          placeholder="Observação curta (opcional)"
                          className="w-full bg-zinc-950 border border-zinc-800 focus:border-amber-500/50 rounded-xl px-3 py-2 text-xs text-zinc-200 focus:outline-none"
                        />
                      </div>
                      <div className="flex items-center justify-end gap-2 pt-0.5">
                        <button
                          type="button"
                          onClick={() => {
                            setCalendarEventFormOpen(false);
                            setCalendarEventTitle('');
                            setCalendarEventTime('09:00');
                            setCalendarEventNote('');
                          }}
                          className="px-3 py-1.5 rounded-xl bg-zinc-950 border border-zinc-800 text-[11px] font-bold text-zinc-400 whitespace-nowrap shrink-0"
                        >
                          Cancelar
                        </button>
                        <button
                          type="submit"
                          className="px-3.5 py-1.5 rounded-xl bg-amber-400 text-zinc-950 text-[11px] font-extrabold whitespace-nowrap shrink-0"
                        >
                          Salvar
                        </button>
                      </div>
                    </form>
                  )}

                  {visibleCount === 0 ? (
                    <div className="bg-zinc-900/40 border border-zinc-800/70 rounded-2xl p-5 text-center">
                      <p className="text-xs text-zinc-500">Nada agendado para esta data.</p>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {showEvents && selectedData.dayEvents.map((ev) => (
                        <div
                          key={'cal-ev-' + ev.id}
                          className="bg-zinc-900/70 border border-zinc-800/80 rounded-2xl p-3 flex items-start justify-between gap-2.5"
                        >
                          <div className="min-w-0 flex-1 space-y-0.5">
                            <div className="flex items-center gap-1.5 min-w-0">
                              {ev.time && (
                                <span className="text-[11px] font-extrabold text-amber-300 tabular-nums whitespace-nowrap shrink-0">
                                  {ev.time} •
                                </span>
                              )}
                              <p className="text-xs font-bold text-zinc-100 apx-wrap">
                                {String(ev.title || '').slice(0, 40)}
                              </p>
                            </div>
                            {ev.note ? (
                              <p className="text-[11px] text-zinc-400 leading-snug line-clamp-2 [overflow-wrap:anywhere] break-words">
                                {String(ev.note).slice(0, 90)}
                              </p>
                            ) : (
                              <p className="text-[10px] text-amber-300/80">Evento</p>
                            )}
                          </div>
                          {ev.isBirthdayAuto ? (
                            <span className="px-2 py-1 rounded-xl bg-emerald-500/15 border border-emerald-500/35 text-[10px] font-bold text-emerald-300 shrink-0">
                              Aniversário
                            </span>
                          ) : (
                            <button
                            type="button"
                            onClick={() => handleDeleteCalendarEvent(ev.id)}
                            title="Excluir evento"
                            className="p-1.5 rounded-lg bg-zinc-950 border border-zinc-800 text-zinc-400 hover:text-rose-300 transition shrink-0"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                          )}
                        </div>
                      ))}

                      {showTodos && selectedData.dayTodos.map((t) => (
                        <div
                          key={'cal-todo-' + t.id}
                          className="bg-zinc-900/70 border border-zinc-800/80 rounded-2xl p-3 flex items-center justify-between gap-2.5"
                        >
                          <button
                            type="button"
                            onClick={() => handleToggleTodo(t.id)}
                            className={'w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition ' + (
                              t.completed
                                ? 'bg-emerald-500 border-emerald-500 text-zinc-950'
                                : 'border-zinc-600 bg-zinc-950'
                            )}
                          >
                            {t.completed && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                          </button>
                          <div className="min-w-0 flex-1" role="button" onClick={() => { setCalendarOpen(false); ctx.handleOpenGlobalSearchResult({ targetTab: 'today', targetTodaySubTab: 'tasks', targetTasksSectionMode: 'tasks', scrollTarget: 'item-todo-' + t.id }); }}>
                            <p className={'text-xs font-bold apx-wrap ' + (t.completed ? 'line-through text-zinc-500' : 'text-zinc-100')}>
                              {t.title}
                            </p>
                            <p className="text-[10px] text-emerald-400">
                              Tarefa{t.dueTime ? ' • ' + t.dueTime : ''}
                            </p>
                          </div>
                        </div>
                      ))}

                      {showAlarms && selectedData.dayAlarms.map((al) => (
                        <div
                          key={'cal-al-' + al.id}
                          className="bg-zinc-900/70 border border-zinc-800/80 rounded-2xl p-3 flex items-center justify-between gap-2.5"
                        >
                          <div className="min-w-0 flex-1" role="button" onClick={() => { setCalendarOpen(false); ctx.handleOpenGlobalSearchResult(al.linkedTodoId ? { targetTab: 'today', targetTodaySubTab: 'tasks', targetTasksSectionMode: 'tasks', scrollTarget: 'item-todo-' + al.linkedTodoId } : { targetTab: 'alarms', scrollTarget: 'item-alarm-' + al.id, onlyShow: true }); }}>
                            <p className="text-xs font-extrabold text-zinc-100 tabular-nums">
                              {al.time} <span className="font-semibold text-zinc-300">• {al.label || 'Alarme'}</span>
                            </p>
                            <p className="text-[10px] text-violet-300">
                              {al.scheduleMode === 'calendar' ? 'Alarme de data específica' : 'Alarme recorrente'}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => toggleAlarm(al.id)}
                            className={'w-10 h-6 rounded-full p-0.5 transition shrink-0 ' + (
                              al.enabled ? 'bg-emerald-500' : 'bg-zinc-800'
                            )}
                          >
                            <div
                              className={'w-5 h-5 rounded-full bg-zinc-950 transition-transform ' + (
                                al.enabled ? 'translate-x-4' : 'translate-x-0'
                              )}
                            />
                          </button>
                        </div>
                      ))}

                      {showFinances && selectedData.daySubs.map((s) => (
                        <div
                          key={'cal-sub-' + s.id}
                          className="bg-zinc-900/70 border border-zinc-800/80 rounded-2xl p-3 flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0 flex-1" role="button" onClick={() => { setCalendarOpen(false); ctx.handleOpenGlobalSearchResult({ targetTab: 'today', targetTodaySubTab: 'finance', scrollTarget: 'section-subscriptions' }); flashAndScroll('section-subscriptions', { scroll: false, delayMs: 450 }); }}>
                            <p className="text-xs font-bold text-zinc-100 apx-wrap">{s.name}</p>
                            <p className="text-[10px] text-orange-300">Assinatura • vence dia {s.billingDay}</p>
                          </div>
                          <span className="text-xs font-extrabold text-orange-300 tabular-nums shrink-0">
                            R$ {Number(s.amount || 0).toFixed(2).replace('.', ',')}
                          </span>
                        </div>
                      ))}

                      {showFinances && selectedData.dayFinances.map((f) => (
                        <div
                          key={'cal-fin-' + f.id}
                          className="bg-zinc-900/70 border border-zinc-800/80 rounded-2xl p-3 flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0 flex-1" role="button" onClick={() => { setCalendarOpen(false); ctx.handleOpenGlobalSearchResult({ targetTab: 'today', targetTodaySubTab: 'finance', scrollTarget: 'item-fin-' + f.id, onlyShow: true }); }}>
                            <p className="text-xs font-bold text-zinc-100 apx-wrap">{f.title}</p>
                            <p className="text-[10px] text-orange-300">
                              {f.kind === 'income' ? 'Entrada financeira' : 'Despesa'}
                            </p>
                          </div>
                          <span className={'text-xs font-extrabold tabular-nums shrink-0 ' + (
                            f.kind === 'income' ? 'text-emerald-400' : 'text-rose-400'
                          )}>
                            {f.kind === 'income' ? '+' : '-'}R$ {Number(f.amount || 0).toFixed(2).replace('.', ',')}
                          </span>
                        </div>
                      ))}

                      {showWorkouts && selectedData.dayWorkouts.map((wl) => (
                        <div
                          key={'cal-wl-' + wl.id}
                          className="bg-zinc-900/70 border border-zinc-800/80 rounded-2xl p-3 flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0 flex-1" role="button" onClick={() => { setCalendarOpen(false); ctx.handleOpenGlobalSearchResult({ targetTab: 'workout', targetWorkoutSubTab: 'history', scrollTarget: 'item-log-' + wl.id }); }}>
                            <p className="text-xs font-bold text-zinc-100 apx-wrap">{wl.routineName || 'Treino concluído'}</p>
                            <p className="text-[10px] text-sky-300">
                              Treino concluído{wl.totalVolumeKg ? ' • ' + wl.totalVolumeKg + ' kg' : ''}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        );
      })()}
    </>
  );
}
