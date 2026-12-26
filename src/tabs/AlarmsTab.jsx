import AlarmSwitch from '../components/AlarmSwitch.jsx';
import { weekStartKey } from '../utils/rotation.js';
import { useState } from 'react';
import HelpButton from '../components/HelpButton.jsx';
import { AlarmClock, Bookmark, Calendar, ChevronDown, Clock, Pause, Pencil, Play, Repeat, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import { AlarmCalendarPicker } from '../components/AlarmCalendarPicker.jsx';
import { DAYS_SHORT } from '../data/constants.js';
import { formatShortDatePt } from '../utils/dates.js';
import { FinanceCategoryIcon } from '../components/icons.jsx';
import BottomSheet from '../components/BottomSheet.jsx';
import AlarmQuickEditSheet from '../components/AlarmQuickEditSheet.jsx';

export default function AlarmsTab({ ctx }) {
  const {
    newAlarmChallenge,
    setNewAlarmChallenge,
    editAlarmChallenge,
    setEditAlarmChallenge,
    newAlarmRamp,
    setNewAlarmRamp,
    editAlarmRamp,
    setEditAlarmRamp,
    alarmSubTab,
    cdCustomMin,
    cdCustomSec,
    cdDurationSec,
    cdEndsAt,
    cdRemainingMs,
    cdRunning,
    cdSoundEnabled,
    createNewAlarm,
    deleteAlarm,
    editAlarmDates,
    editAlarmLabel,
    editAlarmMode,
    editAlarmRotative,
    editAlarmTime,
    editingAlarmId,
    findAlarmSlotConflict,
    formatBRL,
    getFinanceCategoriesList,
    getOrUnlockFxAudioCtx,
    newAlarmDates,
    newAlarmLabel,
    newAlarmMode,
    newAlarmRotative,
    newAlarmTime,
    newAlarmWeekA,
    newAlarmWeekB,
    redConflictCard,
    renderRedConflictCard,
    saveEditedAlarm,
    setActiveTab,
    setAlarmSubTab,
    setCdCustomMin,
    setCdCustomSec,
    setCdDurationSec,
    setCdEndsAt,
    setCdRemainingMs,
    setCdRunning,
    setCdSoundEnabled,
    setEditAlarmDates,
    setEditAlarmLabel,
    setEditAlarmMode,
    setEditAlarmRotative,
    setEditAlarmTime,
    setEditingAlarmId,
    setFinanceMonthFilter,
    setNewAlarmDates,
    setNewAlarmLabel,
    setNewAlarmMode,
    setNewAlarmRotative,
    setNewAlarmTime,
    setNewAlarmWeekA,
    setNewAlarmWeekB,
    setRedConflictCard,
    setShowAddAlarm,
    setShowRotativeAlarmHelp,
    setState,
    setSwElapsedMs,
    setSwLaps,
    setSwRunning,
    setSwStartedAt,
    setTasksSectionMode,
    setTodaySubTab,
    setTodoAreaFilter,
    setTodoPriorityFilter,
    setTodoSearchQuery,
    setTodoViewFilter,
    showAddAlarm,
    showRotativeAlarmHelp,
    startEditingAlarm,
    startEditingFinanceEntry,
    startEditingTodo,
    state,
    swElapsedMs,
    swLaps,
    swRunning,
    swStartedAt,
    syncCountdownSystemNotifications,
    syncStopwatchSystemNotification,
    toggleAlarm,
    toggleAlarmDay,
    toggleAlarmRotativeDirect,
    toggleDateInList,
    triggerHaptic,
    triggerToast
  } = ctx;
  const [quickEdit, setQuickEdit] = useState(null);
  const [confirmRemoveId, setConfirmRemoveId] = useState(null);

  return (
<>
            <div className="grid grid-cols-3 gap-1.5 p-1 bg-zinc-900/90 border border-zinc-800 rounded-2xl">
              {[
                { id: 'alarms', label: 'Alarmes' },
                { id: 'stopwatch', label: 'Cronômetro' },
                { id: 'timer', label: 'Temporizador' }
              ].map((tabItem) => (
                <button
                  key={tabItem.id}
                  type="button"
                  onClick={() => setAlarmSubTab(tabItem.id)}
                  className={'py-2 rounded-xl text-xs font-bold transition ' + (
                    alarmSubTab === tabItem.id
                      ? 'bg-emerald-500 text-zinc-950'
                      : 'text-zinc-400 hover:text-zinc-200'
                  )}
                >
                  {tabItem.label}
                </button>
              ))}
            </div>

            {alarmSubTab === 'stopwatch' && (() => {
              const totalMs = Math.max(0, swElapsedMs);
              const mins = Math.floor(totalMs / 60000);
              const secs = Math.floor((totalMs % 60000) / 1000);
              const centis = Math.floor((totalMs % 1000) / 10);
              const fmtSw =
                String(mins).padStart(2, '0') +
                ':' +
                String(secs).padStart(2, '0') +
                '.' +
                String(centis).padStart(2, '0');

              return (
                <section className="bg-zinc-900/70 border border-zinc-800 rounded-3xl p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Clock className="w-4 h-4 text-emerald-400" />
                      <h2 className="font-semibold text-sm text-zinc-100">Cronômetro</h2>
                    </div>
                    <span className="text-[11px] text-zinc-400">
                      {swLaps.length > 0 ? `${swLaps.length} volta(s)` : 'Precisão contínua'}
                    </span>
                  </div>

                  <div className="bg-zinc-950 border border-zinc-800/80 rounded-2xl py-7 px-4 text-center">
                    <span className="text-4xl font-extrabold tabular-nums tracking-tight text-zinc-100">
                      {fmtSw}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        if (swRunning) {
                          triggerHaptic([18, 35, 18]);
                          const curElapsed = Date.now() - swStartedAt;
                          setSwElapsedMs(curElapsed);
                          setSwRunning(false);
                          setSwStartedAt(null);
                          syncStopwatchSystemNotification(false, curElapsed);
                        } else {
                          triggerHaptic(28);
                          setSwStartedAt(Date.now() - swElapsedMs);
                          setSwRunning(true);
                          syncStopwatchSystemNotification(true, swElapsedMs);
                        }
                      }}
                      className={'py-3 rounded-2xl font-extrabold text-xs flex items-center justify-center gap-1.5 transition active:scale-95 ' + (
                        swRunning
                          ? 'bg-amber-500 text-zinc-950'
                          : 'bg-emerald-500 text-zinc-950'
                      )}
                    >
                      {swRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                      <span>{swRunning ? 'Pausar' : swElapsedMs > 0 ? 'Retomar' : 'Iniciar'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        if (swRunning) {
                          triggerHaptic(18);
                          const prevTotal = swLaps.length > 0 ? swLaps[0].totalMs : 0;
                          setSwLaps((prev) => [
                            {
                              id: Date.now(),
                              index: prev.length + 1,
                              lapMs: Math.max(0, totalMs - prevTotal),
                              totalMs
                            },
                            ...prev
                          ]);
                        } else {
                          triggerHaptic([24, 40, 24]);
                          setSwRunning(false);
                          setSwStartedAt(null);
                          setSwElapsedMs(0);
                          setSwLaps([]);
                          syncStopwatchSystemNotification(false, 0);
                        }
                      }}
                      className="py-3 rounded-2xl bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 text-zinc-200 font-bold text-xs flex items-center justify-center gap-1.5 transition active:scale-95"
                    >
                      {swRunning ? <Bookmark className="w-4 h-4 text-emerald-400" /> : <RotateCcw className="w-4 h-4 text-zinc-400" />}
                      <span>{swRunning ? 'Marcar volta' : 'Zerar'}</span>
                    </button>
                  </div>

                  {swLaps.length > 0 && (
                    <div className="space-y-1.5 max-h-56 overflow-y-auto pt-1">
                      {swLaps.map((lap) => {
                        const lMin = Math.floor(lap.lapMs / 60000);
                        const lSec = Math.floor((lap.lapMs % 60000) / 1000);
                        const lCen = Math.floor((lap.lapMs % 1000) / 10);
                        const tMin = Math.floor(lap.totalMs / 60000);
                        const tSec = Math.floor((lap.totalMs % 60000) / 1000);
                        const tCen = Math.floor((lap.totalMs % 1000) / 10);
                        return (
                          <div
                            key={lap.id}
                            className="flex items-center justify-between px-3 py-2 rounded-xl bg-zinc-950/90 border border-zinc-800/80 text-xs tabular-nums"
                          >
                            <span className="font-bold text-zinc-400">Volta {lap.index}</span>
                            <span className="font-semibold text-emerald-300">
                              +{String(lMin).padStart(2, '0')}:{String(lSec).padStart(2, '0')}.{String(lCen).padStart(2, '0')}
                            </span>
                            <span className="font-bold text-zinc-100">
                              {String(tMin).padStart(2, '0')}:{String(tSec).padStart(2, '0')}.{String(tCen).padStart(2, '0')}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </section>
              );
            })()}

            {alarmSubTab === 'timer' && (() => {
              const totalMs = Math.max(0, cdRemainingMs);
              const totalSec = Math.ceil(totalMs / 1000);
              const mins = Math.floor(totalSec / 60);
              const secs = totalSec % 60;
              const fmtCd = String(mins).padStart(2, '0') + ':' + String(secs).padStart(2, '0');
              const pctLeft = cdDurationSec > 0 ? Math.min(100, Math.max(0, Math.round((totalMs / (cdDurationSec * 1000)) * 100))) : 0;

              const applyTimerSeconds = (secVal) => {
                const clamped = Math.max(5, Math.min(7200, Math.round(secVal)));
                try {
                  localStorage.setItem('axion_cd_duration_sec', String(clamped));
                } catch {}
                setCdRunning(false);
                setCdEndsAt(null);
                setCdDurationSec(clamped);
                setCdRemainingMs(clamped * 1000);
                syncCountdownSystemNotifications(false, null, clamped * 1000, clamped);
                setCdCustomMin(String(Math.floor(clamped / 60)));
                setCdCustomSec(String(clamped % 60));
              };

              return (
                <section className="bg-zinc-900/70 border border-zinc-800 rounded-3xl p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <AlarmClock className="w-4 h-4 text-emerald-400" />
                      <h2 className="font-semibold text-sm text-zinc-100">Temporizador</h2>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setCdSoundEnabled((prev) => {
                          const next = !prev;
                          try {
                            localStorage.setItem('axion_cd_sound_enabled', String(next));
                          } catch {}
                          if (next) {
                            getOrUnlockFxAudioCtx();
                          }
                          return next;
                        });
                      }}
                      title={cdSoundEnabled ? 'Som do temporizador ativado (toque para silenciar)' : 'Som do temporizador desativado (toque para ativar)'}
                      aria-label={cdSoundEnabled ? 'Desativar som do temporizador' : 'Ativar som do temporizador'}
                      className={
                        'p-2 rounded-xl border transition ' +
                        (cdSoundEnabled
                          ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300'
                          : 'bg-zinc-950 border-zinc-800 text-zinc-500 hover:text-zinc-300')
                      }
                    >
                      {cdSoundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
                    </button>
                  </div>

                  <div className="bg-zinc-950 border border-zinc-800/80 rounded-2xl py-6 px-4 text-center space-y-3">
                    <span className="block text-4xl font-extrabold tabular-nums tracking-tight text-zinc-100">
                      {fmtCd}
                    </span>
                    <div className="h-2 rounded-full bg-zinc-900 overflow-hidden max-w-xs mx-auto">
                      <div
                        className="h-full rounded-full bg-emerald-500 transition-all"
                        style={{ width: pctLeft + '%' }}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-5 gap-1.5">
                    {[
                      { label: '1 min', sec: 60 },
                      { label: '3 min', sec: 180 },
                      { label: '5 min', sec: 300 },
                      { label: '10 min', sec: 600 },
                      { label: '15 min', sec: 900 }
                    ].map((preset) => (
                      <button
                        key={preset.sec}
                        type="button"
                        onClick={() => applyTimerSeconds(preset.sec)}
                        className={'py-2 rounded-xl text-[11px] font-bold border transition ' + (
                          cdDurationSec === preset.sec && !cdRunning
                            ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                            : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-zinc-200'
                        )}
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center gap-2">
                    <div className="flex items-center bg-zinc-950 border border-zinc-800 rounded-xl px-2.5 py-1.5 flex-1">
                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={3}
                          value={cdCustomMin}
                        onChange={(e) => setCdCustomMin(e.target.value)}
                        className="w-full min-w-0 bg-transparent text-xs font-bold tabular-nums text-zinc-100 focus:outline-none"
                      />
                      <span className="text-[11px] text-zinc-400 ml-1">min</span>
                    </div>
                    <div className="flex items-center bg-zinc-950 border border-zinc-800 rounded-xl px-2.5 py-1.5 flex-1">
                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={2}
                          value={cdCustomSec}
                        onChange={(e) => setCdCustomSec(e.target.value)}
                        className="w-full min-w-0 bg-transparent text-xs font-bold tabular-nums text-zinc-100 focus:outline-none"
                      />
                      <span className="text-[11px] text-zinc-400 ml-1">seg</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const m = Math.max(0, parseInt(cdCustomMin, 10) || 0);
                        const s = Math.max(0, parseInt(cdCustomSec, 10) || 0);
                        applyTimerSeconds(m * 60 + s);
                      }}
                      className="px-3 py-2 rounded-xl bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 text-xs font-bold text-emerald-300 transition shrink-0"
                    >
                      Definir
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => {
                                if (cdRunning) {
                          triggerHaptic([18, 35, 18]);
                          const pausedRem = Math.max(0, cdEndsAt - Date.now());
                          setCdRemainingMs(pausedRem);
                          setCdRunning(false);
                          setCdEndsAt(null);
                          syncCountdownSystemNotifications(false, null, pausedRem, cdDurationSec);
                        } else {
                          triggerHaptic(28);
                          getOrUnlockFxAudioCtx();
                          const startFrom = cdRemainingMs > 0 ? cdRemainingMs : cdDurationSec * 1000;
                          const targetEnd = Date.now() + startFrom;
                          setCdRemainingMs(startFrom);
                          setCdEndsAt(targetEnd);
                          setCdRunning(true);
                          syncCountdownSystemNotifications(true, targetEnd, startFrom, cdDurationSec);
                        }
                      }}
                      className={'py-3 rounded-2xl font-extrabold text-xs flex items-center justify-center gap-1.5 transition active:scale-95 ' + (
                        cdRunning
                          ? 'bg-amber-500 text-zinc-950'
                          : 'bg-emerald-500 text-zinc-950'
                      )}
                    >
                      {cdRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                      <span>{cdRunning ? 'Pausar' : cdRemainingMs < cdDurationSec * 1000 && cdRemainingMs > 0 ? 'Retomar' : 'Iniciar'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        triggerHaptic([24, 40, 24]);
                        setCdRunning(false);
                        setCdEndsAt(null);
                        setCdRemainingMs(cdDurationSec * 1000);
                        syncCountdownSystemNotifications(false, null, cdDurationSec * 1000, cdDurationSec);
                      }}
                      className="py-3 rounded-2xl bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 text-zinc-200 font-bold text-xs flex items-center justify-center gap-1.5 transition active:scale-95"
                    >
                      <RotateCcw className="w-4 h-4 text-zinc-400" />
                      <span>Reiniciar</span>
                    </button>
                  </div>
                </section>
              );
            })()}

            {alarmSubTab === 'alarms' && (
              <>
            <section className="bg-zinc-900/70 border border-zinc-800 rounded-3xl p-5">
              <div className="flex items-center justify-between gap-2 mb-3">
                <div className="flex items-center gap-1.5">
                  <Calendar className="w-4 h-4 text-emerald-400 shrink-0" />
                  <h2 className="font-semibold text-sm text-zinc-100">Ciclo semanal</h2>
                  <HelpButton onClick={() => setShowRotativeAlarmHelp((prev) => !prev)} label="Como funciona o alarme rotativo" active={!!showRotativeAlarmHelp} />
                </div>
                <span className="text-[11px] text-zinc-400 shrink-0">Alterna a cada semana</span>
              </div>

              {showRotativeAlarmHelp && (
                <div className="mb-3 p-3 rounded-2xl bg-zinc-950/90 border border-emerald-500/25 text-[11px] leading-relaxed text-zinc-300">
                  Alarmes com <span className="font-bold text-emerald-300">Rotativo: ON</span>{' '}
                  alternam automaticamente entre os dias configurados na{' '}
                  <span className="font-semibold text-zinc-100">Semana A</span> e na{' '}
                  <span className="font-semibold text-zinc-100">Semana B</span> conforme a semana
                  ativa acima — ideal para rotinas de turno ou escalas alternadas.
                </div>
              )}

              <div className="grid grid-cols-2 gap-2 p-1 bg-zinc-950 rounded-2xl border border-zinc-800/80">
                {['A', 'B'].map((wk) => (
                  <button
                    key={wk}
                    onClick={() =>
                      setState((prev) => ({ ...prev, currentRotationWeek: wk, rotationAnchor: weekStartKey(new Date()) }))
                    }
                    className={'py-2.5 rounded-xl text-xs font-bold transition ' + (
                      state.currentRotationWeek === wk
                        ? 'bg-emerald-500 text-zinc-950'
                        : 'text-zinc-400 hover:text-zinc-200'
                    )}
                  >
                    Semana {wk}
                  </button>
                ))}
              </div>
            </section>

            {renderRedConflictCard(redConflictCard, () => setRedConflictCard(null))}

            <div className="flex items-center justify-between">
              <h3 className="font-bold text-base text-zinc-100">Alarmes</h3>
              <button
                type="button"
                onClick={() => setShowAddAlarm(!showAddAlarm)}
                className={'px-3 py-2 rounded-xl border text-xs font-semibold flex items-center gap-1 transition ' + (
                  showAddAlarm
                    ? 'bg-zinc-900/80 border-zinc-700 text-zinc-300'
                    : 'bg-zinc-900 border-zinc-800 text-emerald-400'
                )}
              >
                <span>Novo alarme</span>
              </button>
            </div>

            <BottomSheet open={showAddAlarm} onClose={() => setShowAddAlarm(false)} title="Novo alarme">
<div className="bg-zinc-900 border border-zinc-800 rounded-3xl p-4 space-y-4">
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Nome (opcional)"
                    maxLength={30} value={newAlarmLabel}
                    onChange={(e) => setNewAlarmLabel(e.target.value)}
                    className="flex-1 bg-zinc-950 border border-zinc-800 rounded-xl px-3.5 py-2.5 text-xs text-zinc-100"
                  />
                  <div className="relative w-28 shrink-0">
                    <div className="w-full bg-zinc-950 border border-zinc-800 rounded-xl pl-3 pr-3 py-2 text-sm font-bold tabular-nums text-zinc-100 flex items-center justify-between pointer-events-none">
                      <span>{newAlarmTime || '07:00'}</span>
                      <ChevronDown className="w-4 h-4 text-zinc-400 shrink-0" />
                    </div>
                    <input
                      type="time"
                      value={newAlarmTime}
                      onChange={(e) => setNewAlarmTime(e.target.value)}
                      style={{ colorScheme: 'dark' }}
                      className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-1.5 bg-zinc-950 p-1 rounded-xl border border-zinc-800">
                  <button
                    type="button"
                    onClick={() => setNewAlarmMode('weekly')}
                    className={'py-1.5 rounded-lg text-xs font-bold ' + (
                      newAlarmMode === 'weekly'
                        ? 'bg-emerald-500 text-zinc-950'
                        : 'text-zinc-400'
                    )}
                  >
                    Semanal
                  </button>
                  <button
                    type="button"
                    onClick={() => setNewAlarmMode('calendar')}
                    className={'py-1.5 rounded-lg text-xs font-bold ' + (
                      newAlarmMode === 'calendar'
                        ? 'bg-emerald-500 text-zinc-950'
                        : 'text-zinc-400'
                    )}
                  >
                    Calendário (Datas)
                  </button>
                </div>

                {newAlarmMode === 'calendar' ? (
                  <AlarmCalendarPicker
                    selectedDates={newAlarmDates}
                    onToggleDate={(dk) => setNewAlarmDates((prev) => toggleDateInList(prev, dk))}
                  />
                ) : (
                  <>
                    <div className="flex items-center justify-between gap-3 pt-0.5">
                      <span className="text-xs text-zinc-300 leading-snug">
                        Ativar modo rotativo
                      </span>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={newAlarmRotative}
                        onClick={() => setNewAlarmRotative((prev) => !prev)}
                        className={'w-10 h-6 rounded-full p-0.5 transition shrink-0 ' + (
                          newAlarmRotative ? 'bg-emerald-500' : 'bg-zinc-800'
                        )}
                      >
                        <span
                          className={'block w-5 h-5 rounded-full bg-zinc-950 transition-transform ' + (
                            newAlarmRotative ? 'translate-x-4' : 'translate-x-0'
                          )}
                        />
                      </button>
                    </div>

                    <div>
                      <span className="text-[11px] text-zinc-400 block mb-1.5">
                        {newAlarmRotative ? 'Dias da semana A:' : 'Dias da semana:'}
                      </span>
                      <div className="grid grid-cols-7 gap-1">
                        {DAYS_SHORT.map((d, idx) => {
                          const active = newAlarmWeekA.includes(idx);
                          return (
                            <button
                              key={d}
                              type="button"
                              onClick={() =>
                                setNewAlarmWeekA((prev) =>
                                  prev.includes(idx)
                                    ? prev.filter((x) => x !== idx)
                                    : [...prev, idx]
                                )
                              }
                              className={'py-1.5 rounded-lg text-[11px] font-semibold ' + (
                                active
                                  ? 'bg-emerald-500 text-zinc-950'
                                  : 'bg-zinc-950 text-zinc-400 border border-zinc-800'
                              )}
                            >
                              {d}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {newAlarmRotative && (
                      <div>
                        <span className="text-[11px] text-zinc-400 block mb-1.5">
                          Dias da semana B:
                        </span>
                        <div className="grid grid-cols-7 gap-1">
                          {DAYS_SHORT.map((d, idx) => {
                            const active = newAlarmWeekB.includes(idx);
                            return (
                              <button
                                key={d}
                                type="button"
                                onClick={() =>
                                  setNewAlarmWeekB((prev) =>
                                    prev.includes(idx)
                                      ? prev.filter((x) => x !== idx)
                                      : [...prev, idx]
                                  )
                                }
                                className={'py-1.5 rounded-lg text-[11px] font-semibold ' + (
                                  active
                                    ? 'bg-sky-500 text-zinc-950'
                                    : 'bg-zinc-950 text-zinc-400 border border-zinc-800'
                                )}
                              >
                                {d}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </>
                )}

                <AlarmSwitch title="Desafio para desligar" hint="Resolver uma conta de somar" checked={newAlarmChallenge} onChange={setNewAlarmChallenge} />
                <AlarmSwitch title="Volume crescente" hint="Começa baixo e sobe em 30 segundos" checked={newAlarmRamp} onChange={setNewAlarmRamp} />

                <button
                  onClick={createNewAlarm}
                  className="w-full py-2.5 rounded-xl bg-emerald-500 text-zinc-950 font-bold text-xs"
                >
                  Salvar alarme
                </button>
              </div>
</BottomSheet>

            <div className="space-y-3">
              {state.alarms.filter((al) => !al.linkedTodoId).map((al) => {
                const isEditing = editingAlarmId === al.id;
                const isCalendarAlarm = al.scheduleMode === 'calendar';

                return (
                  <div
                    key={al.id}
                    id={'item-alarm-' + al.id}
                    className={'scroll-mt-24 bg-zinc-900/60 border rounded-3xl p-5 space-y-4 transition ' + (
                      al.enabled ? 'border-zinc-800' : 'border-zinc-900 opacity-60'
                    )}
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() =>
                              isEditing ? setEditingAlarmId(null) : startEditingAlarm(al)
                            }
                            title="Toque para editar a hora"
                            className="text-3xl font-bold tabular-nums tracking-tight text-zinc-100 hover:text-emerald-400 transition text-left"
                          >
                            {al.time}
                          </button>
                          {isCalendarAlarm ? (
                            <span className="text-[10px] font-semibold px-2.5 py-1 rounded-full bg-violet-500/15 text-violet-300 border border-violet-500/30 flex items-center gap-1">
                              <Calendar className="w-3 h-3" />
                              <span>Calendário</span>
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => toggleAlarmRotativeDirect(al.id)}
                              title="Ativar ou desativar modo rotativo"
                              className={'text-[10px] font-semibold px-2.5 py-1 rounded-full border flex items-center gap-1 transition ' + (
                                al.rotative
                                  ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                                  : 'bg-zinc-900 text-zinc-400 border-zinc-700 hover:text-zinc-200'
                              )}
                            >
                              <Repeat className="w-3 h-3" />
                              <span>{al.rotative ? 'Rotativo: ON' : 'Rotativo: OFF'}</span>
                            </button>
                          )}
                        </div>
                        {al.label && <p className="text-xs text-zinc-400 mt-0.5">{al.label}</p>}
                      </div>

                      <div className="flex items-center gap-2 mt-1">
                        <button
                          onClick={() => toggleAlarm(al.id)}
                          className={'w-12 h-7 rounded-full p-1 transition ' + (
                            al.enabled ? 'bg-emerald-500' : 'bg-zinc-800'
                          )}
                        >
                          <div
                            className={'w-5 h-5 rounded-full bg-zinc-950 transition-transform ' + (
                              al.enabled ? 'translate-x-5' : 'translate-x-0'
                            )}
                          />
                        </button>
                      </div>
                    </div>

                    <BottomSheet open={isEditing} onClose={() => setEditingAlarmId(null)} title="Editar alarme">
                      <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-3 space-y-2.5">
                        <div className="flex items-center gap-2">
                          <div className="relative w-28 shrink-0">
                            <div className="w-full bg-zinc-900 border border-zinc-700 rounded-xl pl-3 pr-3 py-2 text-sm font-bold tabular-nums text-zinc-100 flex items-center justify-between pointer-events-none">
                              <span>{editAlarmTime || '07:00'}</span>
                              <ChevronDown className="w-4 h-4 text-zinc-400 shrink-0" />
                            </div>
                            <input
                              type="time"
                              value={editAlarmTime}
                              onChange={(e) => setEditAlarmTime(e.target.value)}
                              style={{ colorScheme: 'dark' }}
                              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                            />
                          </div>
                          <input
                            type="text"
                            maxLength={30}
                            value={editAlarmLabel}
                            onChange={(e) => setEditAlarmLabel(e.target.value)}
                            placeholder="Rótulo (opcional)"
                            className="flex-1 min-w-0 bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-zinc-100 focus:outline-none focus:border-emerald-500/50"
                          />
                        </div>

                        <div className="grid grid-cols-2 gap-1.5 bg-zinc-900 p-1 rounded-xl">
                          <button
                            type="button"
                            onClick={() => setEditAlarmMode('weekly')}
                            className={'py-1.5 rounded-lg text-[11px] font-bold ' + (
                              editAlarmMode === 'weekly'
                                ? 'bg-emerald-500 text-zinc-950'
                                : 'text-zinc-400'
                            )}
                          >
                            Semanal
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditAlarmMode('calendar')}
                            className={'py-1.5 rounded-lg text-[11px] font-bold ' + (
                              editAlarmMode === 'calendar'
                                ? 'bg-emerald-500 text-zinc-950'
                                : 'text-zinc-400'
                            )}
                          >
                            Calendário (Datas)
                          </button>
                        </div>

                        {editAlarmMode === 'calendar' ? (
                          <AlarmCalendarPicker
                            selectedDates={editAlarmDates}
                            onToggleDate={(dk) =>
                              setEditAlarmDates((prev) => toggleDateInList(prev, dk))
                            }
                          />
                        ) : (
                          <div className="space-y-2">
                            <div className="flex items-center justify-between gap-3">
                              <span className="text-xs text-zinc-300 leading-snug">
                                Ativar modo rotativo
                              </span>
                              <button
                                type="button"
                                role="switch"
                                aria-checked={editAlarmRotative}
                                onClick={() => setEditAlarmRotative((prev) => !prev)}
                                className={'w-10 h-6 rounded-full p-0.5 transition shrink-0 ' + (
                                  editAlarmRotative ? 'bg-emerald-500' : 'bg-zinc-800'
                                )}
                              >
                                <span
                                  className={'block w-5 h-5 rounded-full bg-zinc-950 transition-transform ' + (
                                    editAlarmRotative ? 'translate-x-4' : 'translate-x-0'
                                  )}
                                />
                              </button>
                            </div>

                            <span className="text-[10px] uppercase tracking-wider text-zinc-400 font-semibold block">
                              {editAlarmRotative ? 'Dias da semana A' : 'Dias da semana na edição'}
                            </span>
                            <div className="grid grid-cols-7 gap-1">
                              {DAYS_SHORT.map((d, idx) => {
                                const active = (al.weekADays || []).includes(idx);
                                return (
                                  <button
                                    key={'edit_wk_' + d + '_' + idx}
                                    type="button"
                                    onClick={() => toggleAlarmDay(al.id, 'A', idx)}
                                    className={
                                      'py-1.5 rounded-lg text-[11px] font-semibold transition ' +
                                      (active
                                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                                        : 'bg-zinc-900 text-zinc-500 border border-zinc-800')
                                    }
                                  >
                                    {d}
                                  </button>
                                );
                              })}
                            </div>

                            {editAlarmRotative && (
                              <>
                                <span className="text-[10px] uppercase tracking-wider text-zinc-400 font-semibold block pt-1">
                                  Dias da semana B
                                </span>
                                <div className="grid grid-cols-7 gap-1">
                                  {DAYS_SHORT.map((d, idx) => {
                                    const active = (al.weekBDays || []).includes(idx);
                                    return (
                                      <button
                                        key={'edit_wkb_' + d + '_' + idx}
                                        type="button"
                                        onClick={() => toggleAlarmDay(al.id, 'B', idx)}
                                        className={
                                          'py-1.5 rounded-lg text-[11px] font-semibold transition ' +
                                          (active
                                            ? 'bg-sky-500/20 text-sky-300 border border-sky-500/40'
                                            : 'bg-zinc-900 text-zinc-500 border border-zinc-800')
                                        }
                                      >
                                        {d}
                                      </button>
                                    );
                                  })}
                                </div>
                              </>
                            )}
                          </div>
                        )}

                        <AlarmSwitch title="Desafio para desligar" hint="Resolver uma conta de somar" checked={editAlarmChallenge} onChange={setEditAlarmChallenge} />
                        <AlarmSwitch title="Volume crescente" hint="Começa baixo e sobe em 30 segundos" checked={editAlarmRamp} onChange={setEditAlarmRamp} />

                        <div className="flex justify-end gap-2">
                          <button
                            onClick={() => setEditingAlarmId(null)}
                            className="px-3 py-1.5 rounded-lg text-xs text-zinc-400 hover:text-zinc-200"
                          >
                            Cancelar
                          </button>
                          <button
                            onClick={() => saveEditedAlarm(al.id)}
                            className="px-3.5 py-1.5 rounded-lg bg-emerald-500 text-zinc-950 font-bold text-xs"
                          >
                            Salvar alterações
                          </button>
                        </div>
                      </div>
                    </BottomSheet>

                    {isCalendarAlarm ? (
                      <div className="space-y-1.5">
                        <span className="text-[10px] uppercase tracking-wider text-zinc-500 font-semibold block">
                          Datas selecionadas no calendário
                        </span>
                        {(al.specificDates || []).length > 0 ? (
                          <div className="flex flex-wrap gap-1.5">
                            {[...al.specificDates].sort().map((dk) => (
                              <span
                                key={dk}
                                className="text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-violet-500/15 text-violet-300 border border-violet-500/30 tabular-nums"
                              >
                                {formatShortDatePt(dk)}
                              </span>
                            ))}
                          </div>
                        ) : (
                          <p className="text-xs text-zinc-500">
                            Nenhuma data escolhida. Toque em Editar para selecionar dias no calendário.
                          </p>
                        )}
                      </div>
                    ) : (
                      <div className="space-y-2">
                        <div>
                          <span className="text-[10px] uppercase tracking-wider text-zinc-500 font-semibold block mb-1">
                            {al.rotative ? 'Semana A' : 'Dias ativos'}
                          </span>
                          <div className="grid grid-cols-7 gap-1">
                            {DAYS_SHORT.map((d, idx) => {
                              const active = al.weekADays.includes(idx);
                              return (
                                <button
                                  key={d}
                                  onClick={() => toggleAlarmDay(al.id, 'A', idx)}
                                  className={'py-1.5 rounded-lg text-[11px] font-semibold transition ' + (
                                    active
                                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                                      : 'bg-zinc-950/60 text-zinc-500 border border-zinc-800/60'
                                  )}
                                >
                                  {d}
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        {al.rotative && (
                          <div>
                            <span className="text-[10px] uppercase tracking-wider text-zinc-500 font-semibold block mb-1">
                              Semana B
                            </span>
                            <div className="grid grid-cols-7 gap-1">
                              {DAYS_SHORT.map((d, idx) => {
                                const active = al.weekBDays.includes(idx);
                                return (
                                  <button
                                    key={d}
                                    onClick={() => toggleAlarmDay(al.id, 'B', idx)}
                                    className={'py-1.5 rounded-lg text-[11px] font-semibold transition ' + (
                                      active
                                        ? 'bg-sky-500/20 text-sky-300 border border-sky-500/40'
                                        : 'bg-zinc-950/60 text-zinc-500 border border-zinc-800/60'
                                    )}
                                  >
                                    {d}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                    <div className="flex items-center justify-end pt-1 border-t border-zinc-800/60">
                      <div className="flex items-center gap-3">
                        <button
                          onClick={() =>
                            isEditing ? setEditingAlarmId(null) : startEditingAlarm(al)
                          }
                          className="text-xs text-emerald-400 hover:underline font-medium"
                        >
                          Editar
                        </button>
                        <button
                          onClick={() => {
                            if (confirmRemoveId !== al.id) {
                              setConfirmRemoveId(al.id);
                              window.setTimeout(() => setConfirmRemoveId((cur) => (cur === al.id ? null : cur)), 4000);
                              return;
                            }
                            setConfirmRemoveId(null);
                            deleteAlarm(al.id);
                          }}
                          className="text-xs text-zinc-500 hover:text-rose-400"
                        >
                          {confirmRemoveId === al.id ? 'Confirmar remoção?' : 'Remover'}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {(() => {
              const taskMirrors = (Array.isArray(state.todos) ? state.todos : [])
                .filter((td) => td && !td.completed && Boolean(td.alarmEnabled) && /^\d{2}:\d{2}$/.test(String(td.dueTime || '').trim()))
                .map((td) => ({
                  id: 'other_tab_todo_' + td.id,
                  entityId: td.id,
                  source: 'task',
                  originLabel: 'Tarefas',
                  title: td.title || 'Tarefa',
                  time: String(td.dueTime).trim(),
                  dateLabel: td.dueDate ? td.dueDate.split('-').reverse().join('/') : 'Hoje',
                  badgeClass: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
                  onEdit: () => {
                    // Zera os filtros da lista: o Sheet de edição mora dentro do cartão da tarefa,
                    // então se um filtro esconder a tarefa o Sheet não abriria.
                    if (typeof setTodoViewFilter === 'function') setTodoViewFilter('all');
                    if (typeof setTodoSearchQuery === 'function') setTodoSearchQuery('');
                    if (typeof setTodoAreaFilter === 'function') setTodoAreaFilter('all');
                    if (typeof setTodoPriorityFilter === 'function') setTodoPriorityFilter('all');
                    setActiveTab('today');
                    setTodaySubTab('tasks');
                    setTasksSectionMode('tasks');
                    startEditingTodo(td);
                  }
                }));

              const financeMirrors = (Array.isArray(state.finances?.entries) ? state.finances.entries : [])
                .filter((fe) => fe && fe.kind === 'expense' && Boolean(fe.alarmEnabled) && !fe.paid)
                .map((fe) => {
                  const catObj = getFinanceCategoriesList(state.finances).find((t) => t.id === fe.expenseType);
                  const cleanTime = /^\d{2}:\d{2}$/.test(String(fe.alarmTime || '').trim()) ? String(fe.alarmTime).trim() : '09:00';
                  return {
                    id: 'other_tab_fin_' + fe.id,
                    entityId: fe.id,
                    source: 'finance',
                    originLabel: catObj ? `Finanças • ${catObj.label}` : 'Finanças',
                    expenseType: fe.expenseType || 'essencial',
                    title: fe.title || 'Despesa',
                    subtitle: formatBRL(fe.amount),
                    time: cleanTime,
                    dateLabel: fe.dueDate
                      ? `Venc. ${fe.dueDate.split('-').reverse().join('/')}`
                      : (fe.date ? fe.date.split('-').reverse().join('/') : ''),
                    badgeClass: catObj ? catObj.badge : 'bg-amber-500/15 text-amber-300 border-amber-500/30',
                    onEdit: () => {
                      if (fe.monthKey) setFinanceMonthFilter(fe.monthKey);
                      setActiveTab('today');
                      setTodaySubTab('finance');
                      startEditingFinanceEntry(fe);
                    }
                  };
                });

              const allOtherTabAlarms = [...taskMirrors, ...financeMirrors];
              if (allOtherTabAlarms.length === 0) return null;

              return (
                <div className="pt-4 mt-2 space-y-3 border-t border-zinc-800">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <h4 className="font-bold text-sm text-zinc-200">
                        Alarmes de outras abas
                      </h4>
                      <p className="text-[11px] text-zinc-400">
                        Horários ocupados em Tarefas e Finanças. Toque em Editar para abrir na aba de origem.
                      </p>
                    </div>
                    <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-zinc-900 border border-zinc-800 text-zinc-300 tabular-nums shrink-0">
                      {allOtherTabAlarms.length}
                    </span>
                  </div>

                  <div className="space-y-2.5">
                    {allOtherTabAlarms.map((item) => (
                      <div
                        key={item.id}
                        className="bg-zinc-900/75 border border-zinc-800/90 rounded-2xl p-4 flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0 space-y-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-2xl font-extrabold tabular-nums text-zinc-100">
                              {item.time}
                            </span>
                            <span className={'inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full border ' + item.badgeClass}>
                              {item.source === 'finance' && (
                                <FinanceCategoryIcon categoryId={item.expenseType} className="w-3 h-3" />
                              )}
                              <span>{item.originLabel}</span>
                            </span>
                            {item.dateLabel && (
                              <span className="text-[10px] text-zinc-400 tabular-nums">
                                {item.dateLabel}
                              </span>
                            )}
                          </div>
                          <p className="text-xs font-bold text-zinc-200 break-words">
                            {item.title}
                            {item.subtitle ? ` • ${item.subtitle}` : ''}
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() => setQuickEdit({ source: item.source, id: item.entityId, mirrorId: item.id })}
                          className="px-3.5 py-2 rounded-xl bg-zinc-950 hover:bg-zinc-800 border border-emerald-500/40 text-emerald-300 text-xs font-bold flex items-center gap-1.5 shrink-0 transition"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          <span>Editar</span>
                        </button>
                      </div>
                    ))}
                  </div>

                  {quickEdit && (
                    <AlarmQuickEditSheet
                      key={quickEdit.mirrorId}
                      target={quickEdit}
                      state={state}
                      setState={setState}
                      triggerToast={triggerToast}
                      findAlarmSlotConflict={findAlarmSlotConflict}
                      renderRedConflictCard={renderRedConflictCard}
                      formatBRL={formatBRL}
                      onClose={() => setQuickEdit(null)}
                      onOpenFull={() => {
                        const mirror = allOtherTabAlarms.find((m) => m.id === quickEdit.mirrorId);
                        setQuickEdit(null);
                        if (mirror) mirror.onEdit();
                      }}
                    />
                  )}
                </div>
              );
            })()}
              </>
            )}
          </>
  );
}
