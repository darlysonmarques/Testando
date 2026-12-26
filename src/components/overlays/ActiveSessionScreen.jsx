import { linkedInfo } from '../../utils/superset.js';
import { suggestLoad } from '../../utils/progression.js';
import AddSetSheet from '../AddSetSheet.jsx';
import { useEffect, useRef, useState } from 'react';
import { clampRange } from '../../utils/dates.js';
import { MAX_REST_SEC, MIN_REST_SEC } from '../../data/constants.js';
import { DEFAULT_HOLD_SEC, isIS } from '../../utils/isometry.js';
import HoldSettings from '../HoldSettings.jsx';
import HoldTimer from '../HoldTimer.jsx';
import BottomSheet from '../BottomSheet.jsx';
import PlateSheet from '../PlateSheet.jsx';
import HelpButton from '../HelpButton.jsx';
import { Pencil, Check, X, ChevronDown, GripVertical, ArrowUpDown, Trash2, Clock, Play, Pause, RotateCcw } from 'lucide-react';
import { getWorkoutRoutineCategoryMeta } from '../../utils/workout.js';
import { formatDurationCompact } from '../../utils/formatters.js';

/** Tela da sessão ativa de treino. */
export default function ActiveSessionScreen({ ctx }) {
  const {
    activeSession,
    addSetToSessionExercise,
    cancelActiveWorkoutSession,
    commitSessionRirDraft,
    completeActiveWorkoutSession,
    cycleSessionSetType,
    moveSessionExercise,
    saveSessionRest,
    state,
    handleRirDraftChange,
    inlineRestDraft,
    inlineRestEditingSetId,
    nightMode,
    removeSetFromSessionExercise,
    restActive,
    restDuration,
    restSeconds,
    rirDrafts,
    sessionSetSwipeRef,
    setActiveSession,
    setInlineRestDraft,
    setInlineRestEditingSetId,
    setRestActive,
    setRestDuration,
    setRestSeconds,
    setShowSessionSetLegend,
    setSwipedSessionSetId,
    showSessionSetLegend,
    skipRestCountdown,
    startRestCountdown,
    swipedSessionSetId,
    toggleSessionSetDone,
    updateSessionSetField,
    playWorkoutSoundFx,
    scheduleHoldNotice,
    cancelHoldNotice
  } = ctx;

  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [plateWeight, setPlateWeight] = useState(null);
  // Anilhas só em exercício de academia. Vale a categoria do catálogo; sem ela, a do treino.
  const usesPlates = (ex) => {
    const name = String(ex.name || '').trim().toLowerCase();
    const saved = (state.userExercises || []).find((u) => String(u.name || '').trim().toLowerCase() === name);
    return (saved?.category || ex.category || activeSession?.routineCategory) !== 'calisthenics';
  };

  // Preenche as séries de trabalho ainda não feitas com a carga sugerida.
  const applySuggestion = (exId, tip) =>
    setActiveSession((prev) => (prev ? {
      ...prev,
      exercises: prev.exercises.map((ex) => (ex.id === exId
        ? { ...ex, sets: ex.sets.map((s) => (s.done || s.type === 'AQ' || isIS(s) ? s : { ...s, weight: tip.weight, reps: tip.reps })) }
        : ex))
    } : prev));

  const setExerciseField = (exId, field, value) =>
    setActiveSession((prev) => prev && ({
      ...prev,
      exercises: prev.exercises.map((ex) => (ex.id === exId ? { ...ex, [field]: value } : ex))
    }));

  const [addSetExId, setAddSetExId] = useState(null);
  const [draggingId, setDraggingId] = useState(null);
  const [showReorder, setShowReorder] = useState(false);
  const [restScope, setRestScope] = useState('set');
  const listRef = useRef(null);
  const stopDragRef = useRef(null);
  useEffect(() => () => stopDragRef.current?.(), []);

  // Arrastar pela alça: troca de lugar ao cruzar o meio do vizinho.
  // Os eventos ficam na janela porque o cartão muda de posição durante o arraste.
  const startDrag = (exId) => (event) => {
    event.preventDefault();
    stopDragRef.current?.();
    setDraggingId(exId);
    let y = event.clientY;
    const reorder = () => {
      const cards = [...(listRef.current?.querySelectorAll('[data-ex-id]') || [])];
      const from = cards.findIndex((c) => c.dataset.exId === String(exId));
      const middle = (el) => { const r = el.getBoundingClientRect(); return r.top + r.height / 2; };
      const prev = cards[from - 1];
      const next = cards[from + 1];
      if (prev && y < middle(prev)) moveSessionExercise(exId, cards[from - 1].dataset.exId);
      else if (next && y > middle(next)) moveSessionExercise(exId, cards[from + 1].dataset.exId);
    };
    const onMove = (e) => { y = e.clientY; reorder(); };
    const stop = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', stop);
      window.removeEventListener('pointercancel', stop);
      stopDragRef.current = null;
      setDraggingId(null);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', stop);
    window.addEventListener('pointercancel', stop);
    stopDragRef.current = stop;
  };

  return (
    <>
      {activeSession && !activeSession.minimized && (
        <div
          className={
            'fixed inset-0 z-50 overflow-y-auto pb-28 ' +
            (nightMode ? 'bg-fundo-oled text-zinc-100' : 'bg-fundo-suave text-zinc-100')
          }
        >
          <div className="max-w-md md:max-w-2xl lg:max-w-4xl mx-auto min-h-screen flex flex-col">
            {/* Barra superior fixa estilo Strong */}
            <div className={"sticky top-0 z-20 backdrop-blur-xl border-b border-zinc-800/90 px-4 py-3 flex items-center justify-between gap-2 transition-colors " + (nightMode ? "bg-zinc-950/95" : "bg-fundo-suave/95")}>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setActiveSession((prev) => (prev ? { ...prev, minimized: true } : null))
                  }
                  title="Minimizar treino"
                  className="p-2 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-300 hover:text-white"
                >
                  <ChevronDown className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    if (restSeconds === 0) setRestSeconds(restDuration);
                    setRestActive((prev) => !prev);
                  }}
                  className={
                    'px-2.5 py-1.5 rounded-xl border text-xs font-bold tabular-nums flex items-center gap-1.5 ' +
                    (restActive
                      ? 'bg-amber-500/20 border-amber-500/40 text-amber-300'
                      : 'bg-zinc-900 border-zinc-800 text-zinc-300')
                  }
                >
                  <Clock className="w-3.5 h-3.5 text-amber-400" />
                  <span>
                    {String(Math.floor(restSeconds / 60)).padStart(2, '0')}:
                    {String(restSeconds % 60).padStart(2, '0')}
                  </span>
                </button>
                {restActive && (
                  <button
                    type="button"
                    onClick={() => skipRestCountdown(restDuration)}
                    title="Pular descanso"
                    className="px-2 py-1.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/35 text-[11px] font-bold text-amber-300 whitespace-nowrap transition active:scale-95"
                  >
                    Pular
                  </button>
                )}
              </div>

              <div className="text-center">
                <span className="text-[10px] uppercase tracking-wider text-zinc-400 block">
                  Duração
                </span>
                <span className="text-sm font-extrabold tabular-nums text-zinc-100">
                  {formatDurationCompact(activeSession.elapsedSeconds)}
                </span>
              </div>

              <button
                type="button"
                onClick={() => {
                  if (activeSession.exercises.some((ex) => ex.sets.some((s) => s.done))) completeActiveWorkoutSession();
                  else setConfirmDiscard(true);
                }}
                className="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-extrabold text-xs tracking-wide transition active:scale-95"
              >
                TERMINAR
              </button>
            </div>

            {/* Corpo da sessão */}
            <div className="p-4 space-y-5 flex-1">
              <div className="space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <h2 className="text-xl font-extrabold text-zinc-100 apx-wrap">
                        {activeSession.routineName}
                      </h2>
                      <span
                        className={
                          'px-2 py-0.5 rounded-full border text-[10px] font-bold whitespace-nowrap shrink-0 ' +
                          getWorkoutRoutineCategoryMeta(activeSession.routineCategory).badgeClass
                        }
                      >
                        {getWorkoutRoutineCategoryMeta(activeSession.routineCategory).label}
                      </span>
                      <span className="flex shrink-0 ml-1.5">
                        <HelpButton onClick={() => setShowSessionSetLegend((prev) => !prev)} label="Explicação de AQ, SV, F e IS" active={!!showSessionSetLegend} />
                      </span>
                    </div>
                    {activeSession.routineFocus && (
                      <p className="text-xs text-zinc-400 mt-0.5 apx-wrap">
                        {activeSession.routineFocus}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {activeSession.exercises.length > 1 && (
                      <button
                        type="button"
                        onClick={() => setShowReorder(true)}
                        className="px-2.5 py-1.5 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-300 text-[11px] font-semibold inline-flex items-center gap-1"
                      >
                        <ArrowUpDown className="w-3 h-3" />
                        <span>Ordem</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={cancelActiveWorkoutSession}
                      className="px-2.5 py-1.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-[11px] font-semibold"
                    >
                      Cancelar
                    </button>
                  </div>
                </div>

                {showSessionSetLegend && (
                  <div className="bg-zinc-900/95 border border-zinc-800 rounded-2xl p-3 space-y-2 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-300">
                        Tipos de série
                      </span>
                      <button
                        type="button"
                        onClick={() => setShowSessionSetLegend(false)}
                        aria-label="Fechar legenda"
                        className="p-1 rounded-lg text-zinc-400 hover:text-zinc-200"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="space-y-1.5 text-[11px] text-zinc-300">
                      <div className="flex items-start gap-2">
                        <span className="px-1.5 py-0.5 rounded bg-sky-500/15 border border-sky-500/30 text-sky-300 font-extrabold text-[10px] shrink-0">
                          IS
                        </span>
                        <span>
                          <strong className="text-zinc-100">Isometria:</strong> série medida em segundos. A opção "Por lado" marca o tempo dos dois lados em exercícios unilaterais, antes de iniciar o descanso.
                        </span>
                      </div>

                      <div className="flex items-start gap-2">
                        <span className="px-1.5 py-0.5 rounded bg-amber-500/15 border border-amber-500/30 text-amber-400 font-extrabold text-[10px] shrink-0">
                          AQ
                        </span>
                        <span>
                          <strong className="text-zinc-100">Aquecimento:</strong> série preparatória para ativar articulação e musculatura.
                        </span>
                      </div>

                      <div className="flex items-start gap-2">
                        <span className="px-1.5 py-0.5 rounded bg-violet-500/15 border border-violet-500/30 text-violet-300 font-extrabold text-[10px] shrink-0">
                          SV
                        </span>
                        <span>
                          <strong className="text-zinc-100">Série válida:</strong> série principal de trabalho considerada no volume.
                        </span>
                      </div>

                      <div className="flex items-start gap-2">
                        <span className="px-1.5 py-0.5 rounded bg-rose-500/15 border border-rose-500/30 text-rose-400 font-extrabold text-[10px] shrink-0">
                          F
                        </span>
                        <span className="min-w-0">
                          <strong className="text-zinc-100">Falha:</strong> série levada até a falha muscular (RIR 0).
                        </span>
                      </div>

                      <div className="flex items-start gap-2 pt-1 border-t border-zinc-800/70">
                        <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 font-extrabold text-[10px] tabular-nums shrink-0">
                          RIR
                        </span>
                        <span className="min-w-0">
                          <strong className="text-zinc-100">Repetições na reserva:</strong> quantas repetições ainda restariam antes da falha (<span className="tabular-nums text-zinc-200">0</span> = falha total, <span className="tabular-nums text-zinc-200">1–2</span> = margem curta, <span className="tabular-nums text-zinc-200">3+</span> = maior reserva).
                        </span>
                      </div>
                    </div>

                    <p className="text-[10px] text-zinc-400 pt-1 border-t border-zinc-800/80">
                      Toque na sigla da série para alternar entre AQ, SV, F e IS.
                    </p>
                  </div>
                )}
              </div>

              {activeSession.exercises.map((ex, exIndex) => {
                const linked = linkedInfo(activeSession.exercises, exIndex);
                const tip = suggestLoad(state.exerciseHistory?.[String(ex.name || '').toLowerCase()]?.sets);
                return (
                <div
                  key={ex.id}
                  className="bg-zinc-900/70 border border-zinc-800 rounded-3xl p-4 space-y-3"
                >
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-violet-400">
                      {ex.muscle}
                    </span>
                    <h3 className="text-base font-bold text-sky-400">{ex.name}</h3>
                    {linked && (
                      <p className="text-[11px] font-bold text-violet-300">
                        {linked.name} {linked.position}/{linked.size}{linked.position < linked.size ? ' · siga para o próximo sem descanso' : ' · descanse ao terminar'}
                      </p>
                    )}
                    {tip && ex.sets.some((s) => !s.done && s.type !== 'AQ' && !isIS(s)) && (
                      <div className="mt-1.5 flex items-center justify-between gap-2 rounded-xl bg-zinc-950 border border-zinc-800 px-3 py-2">
                        <p className="min-w-0 text-[11px] text-zinc-400">
                          <span className="block font-bold text-emerald-300">Sugestão: {tip.text}</span>
                          {tip.reason}
                        </p>
                        <button type="button" onClick={() => applySuggestion(ex.id, tip)} className="shrink-0 px-3 py-1.5 rounded-lg bg-zinc-900 border border-zinc-800 text-[11px] font-bold text-sky-400">
                          Usar
                        </button>
                      </div>
                    )}
                    {ex.sets.some(isIS) && (
                      <div className="mt-1.5">
                        <HoldSettings showPerSide={false} ex={ex} onChange={(f, v) => setExerciseField(ex.id, f, v)} />
                      </div>
                    )}
                  </div>

                  {/* Cabeçalho estilo Strong com RIR editável (0 a 6) */}
                  <div className="grid grid-cols-12 gap-1 text-[10px] font-bold uppercase tracking-wider text-zinc-400 px-1">
                    <span className="col-span-2">Série</span>
                    <span className="col-span-3">Anterior</span>
                    <span className="col-span-2 text-center">KG</span>
                    <span className="col-span-2 text-center">{ex.sets.every(isIS) ? 'Seg' : ex.sets.some(isIS) ? 'Rep/s' : 'Reps'}</span>
                    <span className="col-span-1 text-center">RIR</span>
                    <span className="col-span-2 text-right">Ok</span>
                  </div>

                  <div className="space-y-2.5">
                    {ex.sets.map((s) => {
                      const exRest = s.restSeconds || ex.restSeconds || state.restDefaultSeconds;
                      const rirDisplay = Object.prototype.hasOwnProperty.call(rirDrafts, s.id)
                        ? rirDrafts[s.id]
                        : String(s.rir ?? 0);
                      const isSessionRestAnchor = activeSession.activeRestSetId === s.id;
                      const isAQ = s.type === 'AQ';
                      const isFailure = !isAQ && !isIS(s) && (s.type === 'F' || Number(s.rir) === 0);
                      const setBadgeLabel = isAQ ? 'AQ' : isIS(s) ? 'IS' : isFailure ? 'F' : 'SV';
                      const isSwiped = swipedSessionSetId === s.id;
                      return (
                        <div key={s.id} className="space-y-1.5">
                          <div
                            className="relative overflow-hidden rounded-xl touch-pan-y"
                            onTouchStart={(e) => {
                              const t = e.touches && e.touches[0];
                              if (!t) return;
                              sessionSetSwipeRef.current = {
                                setId: s.id,
                                startX: t.clientX,
                                startY: t.clientY
                              };
                            }}
                            onTouchMove={(e) => {
                              const t = e.touches && e.touches[0];
                              const st = sessionSetSwipeRef.current;
                              if (!t || st.setId !== s.id) return;
                              const dx = t.clientX - st.startX;
                              const dy = t.clientY - st.startY;
                              if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > 18) {
                                if (dx < -36 && swipedSessionSetId !== s.id) {
                                  setSwipedSessionSetId(s.id);
                                } else if (dx > 28 && swipedSessionSetId === s.id) {
                                  setSwipedSessionSetId(null);
                                }
                              }
                            }}
                            onTouchEnd={() => {
                              sessionSetSwipeRef.current = { setId: null, startX: 0, startY: 0 };
                            }}
                          >
                            <div
                              className={
                                'absolute inset-y-0 right-0 w-14 flex items-center justify-center bg-rose-500/20 border border-rose-500/40 rounded-r-xl transition-opacity duration-200 ' +
                                (isSwiped ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none')
                              }
                            >
                              <button
                                type="button"
                                onClick={() => removeSetFromSessionExercise(ex.id, s.id)}
                                title="Excluir série"
                                aria-label="Excluir série"
                                className="w-9 h-9 rounded-lg bg-rose-500 hover:bg-rose-400 text-white flex items-center justify-center transition active:scale-95"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>

                            <div
                              onClick={() => {
                                if (isSwiped) setSwipedSessionSetId(null);
                              }}
                              style={{
                                transform: isSwiped ? 'translate3d(-3.5rem, 0, 0)' : 'translate3d(0, 0, 0)'
                              }}
                              className={
                                'relative z-10 grid grid-cols-12 gap-1 items-center p-1.5 rounded-xl border transition-transform duration-200 ' +
                                (s.done
                                  ? 'bg-fundo-serie-feita border-emerald-500/40'
                                  : 'bg-fundo-serie border-zinc-800/80')
                              }
                            >
                              <div className="col-span-2">
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    if (isSwiped) {
                                      setSwipedSessionSetId(null);
                                      return;
                                    }
                                    cycleSessionSetType(ex.id, s.id);
                                  }}
                                  title="Toque para alternar entre AQ, SV, F e IS"
                                  className={
                                    'text-[11px] font-extrabold px-2 py-1 rounded-md inline-flex items-center justify-center min-w-[2rem] border transition active:scale-95 ' +
                                    (isIS(s)
                                      ? 'bg-sky-500/15 text-sky-300 border-sky-500/30'
                                      : isAQ
                                      ? 'bg-amber-500/15 text-amber-400 border-amber-500/30'
                                      : isFailure
                                      ? 'bg-rose-500/15 text-rose-400 border-rose-500/30'
                                      : 'bg-violet-500/15 text-violet-300 border-violet-500/30')
                                  }
                                >
                                  {setBadgeLabel}
                                </button>
                              </div>

                              <div className="col-span-3 text-[10px] text-zinc-400 tabular-nums apx-wrap">
                                {(isIS(s) ? s.previousHold : s.previousLabel) || '—'}
                              </div>

                              <div className="col-span-2">
                                <input
                                  type="number"
                                  min="0" max="999.9" value={s.weight}
                                  onChange={(e) =>
                                    updateSessionSetField(ex.id, s.id, 'weight', e.target.value)
                                  }
                                  className="w-full bg-zinc-900 border border-zinc-700/80 rounded-lg py-1.5 text-center text-xs font-bold tabular-nums text-zinc-100"
                                />
                              </div>

                              <div className="col-span-2">
                                <input
                                  type="number"
                                  min="1" max="999" value={isIS(s) ? s.seconds ?? DEFAULT_HOLD_SEC : s.reps}
                                  onChange={(e) =>
                                    updateSessionSetField(ex.id, s.id, isIS(s) ? 'seconds' : 'reps', e.target.value)
                                  }
                                  className="w-full bg-zinc-900 border border-zinc-700/80 rounded-lg py-1.5 text-center text-xs font-bold tabular-nums text-zinc-100"
                                />
                              </div>

                              <div className="col-span-1">
                                <input
                                  type="text"
                                  inputMode="numeric"
                                  placeholder="0"
                                  maxLength={2}
                                        value={isFailure && !Object.prototype.hasOwnProperty.call(rirDrafts, s.id) ? '0' : rirDisplay}
                                  disabled={isFailure && !Object.prototype.hasOwnProperty.call(rirDrafts, s.id)}
                                  onChange={(e) => handleRirDraftChange(s.id, e.target.value)}
                                  onBlur={() => commitSessionRirDraft(ex.id, s.id, s.rir)}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                      commitSessionRirDraft(ex.id, s.id, s.rir);
                                      e.currentTarget.blur();
                                    }
                                  }}
                                  className="w-full bg-zinc-900 border border-zinc-700/80 focus:border-sky-400 rounded-lg py-1.5 text-center text-xs font-bold tabular-nums text-zinc-100 focus:outline-none disabled:opacity-40"
                                />
                              </div>

                              <div className="col-span-2 flex justify-end">
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (isSwiped) {
                                      setSwipedSessionSetId(null);
                                      return;
                                    }
                                    toggleSessionSetDone(ex.id, s.id);
                                  }}
                                  className={
                                    'w-8 h-8 rounded-lg flex items-center justify-center transition ' +
                                    (s.done
                                      ? 'bg-emerald-500 text-zinc-950'
                                      : 'bg-zinc-800 text-zinc-400 hover:text-zinc-200')
                                  }
                                >
                                  <Check className="w-4 h-4 stroke-[2.5]" />
                                </button>
                              </div>
                            </div>
                          </div>

                          {isIS(s) && !s.done && (
                            <HoldTimer
                              holdAt={s.holdAt}
                              target={Number(s.seconds ?? DEFAULT_HOLD_SEC)}
                              beep={playWorkoutSoundFx}
                              side={ex.perSide ? (s.secL ? 2 : 1) : 0}
                              onTogglePerSide={s.id === ex.sets.find((x) => isIS(x) && !x.done)?.id ? () => {
                                setExerciseField(ex.id, 'perSide', !ex.perSide);
                                // Descarta o tempo do lado 1 guardado antes da troca.
                                ex.sets.filter((x) => x.secL).forEach((x) => updateSessionSetField(ex.id, x.id, 'secL', 0));
                              } : undefined}
                              onStart={(ts) => {
                                updateSessionSetField(ex.id, s.id, 'holdAt', ts);
                                scheduleHoldNotice(ts + Number(s.seconds ?? DEFAULT_HOLD_SEC) * 1000, ex.name);
                              }}
                              onCancel={() => {
                                cancelHoldNotice();
                                updateSessionSetField(ex.id, s.id, 'holdAt', 0);
                              }}
                              onStop={(sec) => {
                                updateSessionSetField(ex.id, s.id, 'holdAt', 0);
                                cancelHoldNotice();
                                if (ex.perSide && !s.secL) {
                                  updateSessionSetField(ex.id, s.id, 'secL', sec);
                                  return;
                                }
                                // Por lado: vale o lado mais fraco.
                                updateSessionSetField(ex.id, s.id, 'seconds', ex.perSide ? Math.min(s.secL, sec) : sec);
                                updateSessionSetField(ex.id, s.id, 'secL', 0);
                                toggleSessionSetDone(ex.id, s.id);
                              }}
                            />
                          )}

                          {/* Barra de descanso logo abaixo da série com Play/Pause, Reiniciar e Editar */}
                          <div className="flex items-center justify-between gap-2 px-2.5 py-1 rounded-xl bg-zinc-950/70 border border-zinc-800/70 text-[11px] tabular-nums">
                            <span className={'font-semibold ' + (isSessionRestAnchor && restActive ? 'text-amber-300' : 'text-sky-400')}>
                              Descanso: {formatDurationCompact(isSessionRestAnchor ? restSeconds : exRest)}
                              {s.restSeconds ? <span className="ml-1.5 text-[10px] text-zinc-400">• só esta série</span> : null}
                            </span>

                            <div className="flex items-center gap-1">
                              {isSessionRestAnchor && (restActive || (restSeconds > 0 && restSeconds < restDuration)) && (
                                <button
                                  type="button"
                                  onClick={() => skipRestCountdown(restDuration)}
                                  title="Pular descanso"
                                  className="px-2 py-0.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/35 text-[10px] font-bold whitespace-nowrap transition"
                                >
                                  Pular
                                </button>
                              )}

                              <button
                                type="button"
                                onClick={() => {
                                  if (isSessionRestAnchor && restActive) {
                                    setRestActive(false);
                                  } else if (isSessionRestAnchor && restSeconds > 0) {
                                    setRestActive(true);
                                  } else {
                                    setActiveSession((prev) => (prev ? { ...prev, activeRestSetId: s.id } : null));
                                    startRestCountdown(s.id, exRest);
                                  }
                                }}
                                title={isSessionRestAnchor && restActive ? 'Pausar descanso' : 'Iniciar descanso'}
                                className="p-1 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-emerald-400 border border-zinc-800"
                              >
                                {isSessionRestAnchor && restActive ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                              </button>

                              <button
                                type="button"
                                onClick={() => {
                                  setActiveSession((prev) => (prev ? { ...prev, activeRestSetId: s.id } : null));
                                  setRestActive(false);
                                  setRestDuration(exRest);
                                  setRestSeconds(exRest);
                                }}
                                title="Reiniciar descanso"
                                className="p-1 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-zinc-300 border border-zinc-800"
                              >
                                <RotateCcw className="w-3 h-3" />
                              </button>

                              <button
                                type="button"
                                onClick={() => {
                                  if (inlineRestEditingSetId === s.id) {
                                    setInlineRestEditingSetId(null);
                                  } else {
                                    setInlineRestEditingSetId(s.id);
                                    setInlineRestDraft(String(exRest));
                                    setRestScope('set');
                                  }
                                }}
                                title="Editar descanso"
                                className="p-1 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-amber-300 border border-zinc-800"
                              >
                                <Pencil className="w-3 h-3" />
                              </button>
                            </div>
                          </div>

                        </div>
                      );
                    })}
                  </div>

                  <div className="pt-1">
                    <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setAddSetExId(ex.id)}
                      className="flex-1 py-2.5 rounded-xl bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 text-xs font-bold text-sky-400"
                    >
                      Adicionar série
                    </button>
                    {usesPlates(ex) && (
                      <button
                        type="button"
                        onClick={() => setPlateWeight(Number((ex.sets.find((x) => !x.done) || ex.sets[ex.sets.length - 1])?.weight) || 0)}
                        className="shrink-0 px-4 py-2.5 rounded-xl bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 text-xs font-bold text-sky-400"
                      >
                        Anilhas
                      </button>
                    )}
                  </div>
                  </div>
                </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
      {(() => {
        const exercise = activeSession?.exercises.find((ex) => ex.sets.some((s) => s.id === inlineRestEditingSetId));
        const setNumber = exercise ? exercise.sets.findIndex((s) => s.id === inlineRestEditingSetId) + 1 : 0;
        const step = (delta) =>
          setInlineRestDraft(String(clampRange((Number(inlineRestDraft) || 0) + delta, MIN_REST_SEC, MAX_REST_SEC, 90)));
        const stepClass = 'px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-xs font-bold text-zinc-300';
        return (
          <BottomSheet
            open={Boolean(exercise) && !activeSession.minimized}
            onClose={() => setInlineRestEditingSetId(null)}
            title="Descanso"
            subtitle={exercise ? `${exercise.name} • Série ${setNumber}` : ''}
            zIndexClass="z-[60]"
          >
            {exercise && (
              <div className="space-y-3">
                <div className="flex items-center justify-center gap-3">
                  <button type="button" onClick={() => step(-15)} className={stepClass}>−15s</button>
                  <label className="flex items-baseline gap-1">
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={3}
                      aria-label="Segundos de descanso"
                      value={inlineRestDraft}
                      onChange={(e) => setInlineRestDraft(e.target.value.replace(/[^0-9]/g, ''))}
                      className="w-20 bg-zinc-900 border border-zinc-700 rounded-xl py-2 text-lg font-extrabold text-center tabular-nums text-zinc-100"
                    />
                    <span className="text-[11px] text-zinc-400">s</span>
                  </label>
                  <button type="button" onClick={() => step(15)} className={stepClass}>+15s</button>
                </div>
                <div className="space-y-1.5">
                  <span className="block text-[11px] text-zinc-400">Aplicar apenas em:</span>
                  <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-zinc-900 border border-zinc-800">
                    {[['set', 'Série'], ['exercise', 'Exercício'], ['workout', 'Treino todo']].map(([id, label]) => (
                      <button
                        key={id}
                        type="button"
                        aria-pressed={restScope === id}
                        onClick={() => setRestScope(id)}
                        className={'py-2 rounded-lg text-[11px] font-bold transition ' + (restScope === id ? 'bg-zinc-700 text-zinc-100' : 'text-zinc-400')}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => saveSessionRest(exercise.id, inlineRestEditingSetId, inlineRestDraft, restScope)}
                  className="w-full py-2.5 rounded-xl bg-emerald-500 text-zinc-950 font-extrabold text-xs"
                >
                  Salvar
                </button>
              </div>
            )}
          </BottomSheet>
        );
      })()}

      <AddSetSheet
        open={Boolean(addSetExId) && Boolean(activeSession) && !activeSession.minimized}
        onClose={() => setAddSetExId(null)}
        onPick={(type) => addSetToSessionExercise(addSetExId, type)}
      />

      <BottomSheet
        open={showReorder && Boolean(activeSession) && !activeSession.minimized}
        onClose={() => setShowReorder(false)}
        title="Ordem dos exercícios"
        subtitle="Arraste pela alça. Vale só para este treino."
        zIndexClass="z-[60]"
      >
        <div ref={listRef} className="space-y-1.5">
          {(activeSession?.exercises || []).map((ex, index) => (
            <div
              key={ex.id}
              data-ex-id={ex.id}
              className={'flex items-center gap-2 pl-3 rounded-2xl border bg-zinc-900 ' + (draggingId === ex.id ? 'border-emerald-500/60' : 'border-zinc-800')}
            >
              <span className="text-[11px] font-bold text-zinc-500 tabular-nums">{index + 1}</span>
              <div className="min-w-0 flex-1 py-2">
                <span className="block text-xs font-bold text-zinc-100 apx-wrap">{ex.name}</span>
                <span className="block text-[10px] text-zinc-400">
                  {ex.sets.filter((s) => s.done).length}/{ex.sets.length} séries feitas
                </span>
              </div>
              <button
                type="button"
                onPointerDown={startDrag(ex.id)}
                aria-label={`Arrastar ${ex.name} para reordenar`}
                className="touch-none select-none shrink-0 self-stretch px-4 text-zinc-400 cursor-grab"
              >
                <GripVertical className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      </BottomSheet>
      <PlateSheet weight={activeSession && !activeSession.minimized ? plateWeight : null} onClose={() => setPlateWeight(null)} />
      <BottomSheet
        open={confirmDiscard && Boolean(activeSession) && !activeSession.minimized}
        onClose={() => setConfirmDiscard(false)}
        title="Descartar este treino?"
        subtitle="Nenhuma série foi marcada como feita, então nada será salvo no histórico."
        zIndexClass="z-[70]"
      >
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setConfirmDiscard(false)}
            className="py-2.5 rounded-xl bg-zinc-950 border border-zinc-800 text-xs font-bold text-zinc-300"
          >
            Continuar treino
          </button>
          <button
            type="button"
            onClick={() => {
              setConfirmDiscard(false);
              cancelActiveWorkoutSession();
            }}
            className="py-2.5 rounded-xl bg-rose-500/20 border border-rose-500/40 text-xs font-extrabold text-rose-300"
          >
            Descartar
          </button>
        </div>
      </BottomSheet>
    </>
  );
}
