import { skipsRest } from '../utils/superset.js';
import { holdLabel, isHoldPR, pastHolds, toHold, isIS, isoFields, changeSetType, modelForNewSet, finishNewSet, baseForNewSet, NEXT_SET_TYPE, DEFAULT_HOLD_SEC } from '../utils/isometry.js';
import { holdConfig, syncHoldConfig } from '../utils/isometry.js';
import { LocalNotifications } from '@capacitor/local-notifications';
import { agendarNotificacoes } from '../theme/notifColor.js';
import { requestNotificationPermissionOnDemand, hasNotificationPermission } from '../utils/permissionDemand.js';
import { logSoft } from '../log.js';
import React, { useEffect, useRef, useState } from 'react';
import { triggerHaptic, isNativeAndroid } from '../utils/device.js';
import { loadSession, saveSession } from '../utils/sessionStore.js';
import { clampRange, getTodayKey } from '../utils/dates.js';
import { MAX_REST_SEC, MIN_REST_SEC } from '../data/constants.js';
import { clampRirValue } from '../utils/sanitizers.js';
import { computeSetVolumeKg, estimateOneRepMaxEpley, normalizeWorkoutRoutineCategory } from '../utils/workout.js';
import { randSuffix } from '../ids.js';
import { NativeAlarm } from '../native.js';

/**
 * Treino ativo (estilo Strong): sessão, séries, RIR, PRs, descanso entre séries, cancelar e concluir.
 */
const HOLD_NOTIF_ID = 5720;
const REST_NOTIF_ID = 5721;
const REST_CHANNEL_ID = 'axion_rest';

// Música de outros apps mais baixa durante a contagem do descanso (só no APK).
const duckMusic = (ms) => {
  if (isNativeAndroid()) NativeAlarm.duckAudio({ ms }).catch(() => {});
};
const unduckMusic = () => {
  if (isNativeAndroid()) NativeAlarm.unduckAudio().catch(() => {});
};

export function useWorkoutSession({ playWorkoutSoundFx, rirDrafts, setRirDrafts, setState, setWorkoutCelebration, state, triggerToast }) {
  // 'all' | 'workout' | 'cardio'
  const [restored] = useState(() => loadSession());
  const [activeSession, setActiveSession] = useState(() => restored?.session || null);

  const [swipedSessionSetId, setSwipedSessionSetId] = useState(null);

  const [showSessionSetLegend, setShowSessionSetLegend] = useState(false);

  const sessionSetSwipeRef = React.useRef({ setId: null, startX: 0, startY: 0 });

  // { [setId]: string }
  const [inlineRestEditingSetId, setInlineRestEditingSetId] = useState(null);

  const [inlineRestDraft, setInlineRestDraft] = useState('90');

  useEffect(() => {
    if (!activeSession) return;
    const timer = setInterval(() => {
      setActiveSession((prev) =>
        prev
          ? {
              ...prev,
              elapsedSeconds: Math.max(0, Math.floor((Date.now() - prev.startedAt) / 1000))
            }
          : null
      );
    }, 1000);
    return () => clearInterval(timer);
  }, [Boolean(activeSession)]);

  const [restSeconds, setRestSeconds] = useState(() => restored?.rest ? Math.ceil((restored.rest.endsAt - Date.now()) / 1000) : state.restDefaultSeconds);

  const [restDuration, setRestDuration] = useState(() => restored?.rest?.duration || state.restDefaultSeconds);

  const [restActive, setRestActive] = useState(() => Boolean(restored?.rest));

  // O descanso é medido pelo horário de término: continua certo com o app em segundo plano.
  const restClock = useRef({ endsAt: restored?.rest?.endsAt || 0, shown: restored?.rest ? Math.ceil((restored.rest.endsAt - Date.now()) / 1000) : 0 });
  const [restRound, setRestRound] = useState(0);

  const [showRestEditor, setShowRestEditor] = useState(false);

  // Mensagem do fim do descanso: depende de ainda haver série no mesmo exercício.
  const restEndMessage = () => {
    const list = activeSession?.exercises || [];
    const current = list.find((ex) => ex.sets.some((s) => s.id === activeSession.activeRestSetId));
    // Sem série ligada ao descanso: é o cronômetro de fora da ficha.
    if (!current) return 'Acabou o descanso!';
    if (current.sets.some((s) => !s.done)) return 'Acabou o descanso! Próxima série.';
    return list.some((ex) => ex.sets.some((s) => !s.done))
      ? 'Acabou o descanso! Próximo exercício.'
      : 'Treino completo!';
  };

  const cancelRestNotice = () => {
    LocalNotifications.cancel({ notifications: [{ id: REST_NOTIF_ID }] }).catch(() => {});
  };

  const scheduleRestNotice = async (atTs) => {
    if (!isNativeAndroid() || atTs <= Date.now() + 500) return;
    try {
      if (!(await hasNotificationPermission())) return;
      await LocalNotifications.createChannel({ id: REST_CHANNEL_ID, name: 'Fim do descanso', importance: 5, visibility: 1, vibration: true });
      await agendarNotificacoes({
        notifications: [{ id: REST_NOTIF_ID, title: 'Acabou o descanso!', body: restEndMessage().replace('Acabou o descanso!', '').trim() || 'Toque para voltar ao app', channelId: REST_CHANNEL_ID, schedule: { at: new Date(atTs), allowWhileIdle: true } }]
      });
    } catch (e) { logSoft('rest-notif', e); }
  };

  // Aviso do sistema só quando o app sai da tela; com ele aberto, o som interno já avisa.
  const restNoticeRef = useRef(null);
  restNoticeRef.current = () => {
    if (document.hidden && restActive) scheduleRestNotice(restClock.current.endsAt);
    else cancelRestNotice();
  };
  useEffect(() => {
    const onVisibility = () => restNoticeRef.current();
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  useEffect(() => {
    const clock = restClock.current;
    if (!restActive) {
      // Só pausa ou pulo cancelam o aviso. No fim normal ele fica na barra (endsAt já zerado).
      if (clock.endsAt) {
        cancelRestNotice();
        unduckMusic();
      }
      clock.endsAt = 0;
      return;
    }
    // Início, retomada ou duração trocada pela tela: recalcula o término.
    if (!clock.endsAt || clock.shown !== restSeconds) {
      clock.endsAt = Date.now() + restSeconds * 1000;
      clock.shown = restSeconds;
      if (document.hidden) scheduleRestNotice(clock.endsAt);
    }
    const tick = () => {
      if (!clock.endsAt) return;
      const left = Math.max(0, Math.ceil((clock.endsAt - Date.now()) / 1000));
      if (left === clock.shown && left > 0) return;
      const previous = clock.shown;
      clock.shown = left;
      setRestSeconds(left);
      if (left <= 0) {
        clock.endsAt = 0;
        setRestActive(false);
        duckMusic(900);
        playWorkoutSoundFx('rest_end');
        triggerHaptic([220, 120, 260]);
        triggerToast(restEndMessage());
        return;
      }
      if (restDuration >= 4 && left < previous) {
        // Um bloco só, do 3 até o fim do som final, para o volume não subir e descer.
        if (left <= 3) duckMusic(left * 1000 + 900);
        if (left === 3 || left === 2) playWorkoutSoundFx('rest_tick');
        else if (left === 1) playWorkoutSoundFx('rest_tick_last');
      }
    };
    const timer = setInterval(tick, 250);
    return () => clearInterval(timer);
  }, [restActive, restSeconds, restRound]);

  // Grava o treino em andamento a cada mudança.
  useEffect(() => {
    saveSession(activeSession, restActive && restClock.current.endsAt ? { endsAt: restClock.current.endsAt, duration: restDuration } : null);
  }, [activeSession, restActive, restSeconds]);

  useEffect(() => {
    if (restored) triggerToast('Treino em andamento recuperado', {
      action: { label: 'Continuar', onClick: () => setActiveSession((prev) => (prev ? { ...prev, minimized: false } : null)) }
    });
  }, []);

  // O cronômetro de fora da ficha começou um descanso novo: não pertence a nenhuma série.
  const detachRestFromSet = () => {
    setActiveSession((prev) => (prev?.activeRestSetId ? { ...prev, activeRestSetId: null } : prev));
  };

  const addRestPreset = (secValue) => {
    const clean = clampRange(Number(secValue), MIN_REST_SEC, MAX_REST_SEC, 60);
    setState((prev) => {
      if (prev.restPresets.includes(clean)) return prev;
      return {
        ...prev,
        restPresets: [...prev.restPresets, clean].sort((a, b) => a - b)
      };
    });
    setRestDuration(clean);
    setRestSeconds(clean);
  };

  const removeRestPreset = (secValue) => {
    setState((prev) => {
      if (prev.restPresets.length <= 1) return prev;
      const nextList = prev.restPresets.filter((s) => s !== secValue);
      return {
        ...prev,
        restPresets: nextList,
        restDefaultSeconds:
          prev.restDefaultSeconds === secValue ? nextList[0] : prev.restDefaultSeconds
      };
    });
  };

  const [, setActiveRestAnchorId] = useState(null);

  const startRestCountdown = (anchorId = null, customDuration = null) => {
    const targetRest = clampRange(
      Number(customDuration ?? state.restDefaultSeconds ?? restDuration ?? 90),
      MIN_REST_SEC,
      MAX_REST_SEC,
      90
    );
    if (anchorId) setActiveRestAnchorId(anchorId);
    setRestDuration(targetRest);
    setRestSeconds(targetRest);
    setRestActive(true);
    restClock.current.endsAt = 0;
    setRestRound((n) => n + 1);
  };

  const skipRestCountdown = (fallbackDuration = null) => {
    const restoreSec = clampRange(
      Number(fallbackDuration ?? restDuration ?? state.restDefaultSeconds ?? 90),
      MIN_REST_SEC,
      MAX_REST_SEC,
      90
    );
    setRestActive(false);
    setRestSeconds(restoreSec);
    setActiveRestAnchorId(null);
    setActiveSession((prev) => (prev ? { ...prev, activeRestSetId: null } : null));
    triggerToast('Descanso pulado');
  };

  const commitSessionRirDraft = (exId, setId, fallbackVal) => {
    const hasDraft = Object.prototype.hasOwnProperty.call(rirDrafts, setId);
    const raw = hasDraft ? rirDrafts[setId] : String(fallbackVal ?? 0);
    const finalVal = clampRirValue(raw);
    updateSessionSetField(exId, setId, 'rir', finalVal);
    setRirDrafts((prev) => {
      const next = { ...prev };
      delete next[setId];
      return next;
    });
  };

  const startActiveWorkoutSession = (routine) => {
    if (!routine) return;
    if (activeSession && activeSession.routineId === routine.id) {
      setActiveSession((prev) => (prev ? { ...prev, minimized: false } : null));
      return;
    }
    const clonedExercises = routine.exercises.map((ex) => {
      const historyEntry = state.exerciseHistory?.[ex.name.toLowerCase()];
      const prevSets = Array.isArray(historyEntry?.sets) ? historyEntry.sets : [];
      const prevIso = historyEntry?.isoSets || [];
      return {
        ...ex,
        sets: ex.sets.map((s, idx) => {
          const prevSet = prevSets[idx] || prevSets[prevSets.length - 1] || null;
          return {
            ...s,
            done: false,
            holdAt: 0,
            secL: 0,
            ...(isIS(s) ? { seconds: s.seconds || DEFAULT_HOLD_SEC } : {}),
            previousHold: prevIso.length ? holdLabel(prevIso[idx] || prevIso[prevIso.length - 1]) : '—',
            previousLabel: prevSet
              ? `${prevSet.weight} kg × ${prevSet.reps}${Number(prevSet.rir) === 0 ? ' [F]' : ''}`
              : '—'
          };
        })
      };
    });

    setActiveSession({
      routineId: routine.id,
      routineName: routine.name,
      routineFocus: routine.focus || 'Treino Completo',
      routineCategory: normalizeWorkoutRoutineCategory(routine.category),
      startedAt: Date.now(),
      elapsedSeconds: 0,
      minimized: false,
      activeRestSetId: null,
      exercises: clonedExercises
    });
    playWorkoutSoundFx('start');
  };

  const updateSessionSetField = (exId, setId, field, value) => {
    setActiveSession((prev) => {
      if (!prev) return null;
      return {
        ...prev,
        exercises: prev.exercises.map((ex) =>
          ex.id === exId
            ? {
                ...ex,
                sets: ex.sets.map((s) =>
                  s.id === setId ? { ...s, [field]: value === '' ? '' : Number(value) || 0 } : s
                )
              }
            : ex
        )
      };
    });
  };

  const sessionPrKeysRef = useRef(new Set());

  // Aviso do sistema na meta da isometria, para tocar mesmo com a tela apagada.
  const holdNoticeSeq = useRef(0);
  const cancelHoldNotice = () => {
    holdNoticeSeq.current += 1;
    LocalNotifications.cancel({ notifications: [{ id: HOLD_NOTIF_ID }] }).catch(() => {});
  };
  const scheduleHoldNotice = async (atTs, name) => {
    cancelHoldNotice();
    const seq = holdNoticeSeq.current;
    try {
      const granted = await requestNotificationPermissionOnDemand('clock_timers');
      if (!granted || seq !== holdNoticeSeq.current) return;
      await agendarNotificacoes({
        notifications: [{ id: HOLD_NOTIF_ID, title: 'Meta atingida', body: name, schedule: { at: new Date(atTs), allowWhileIdle: true } }]
      });
    } catch (e) { logSoft('hold-notif', e); }
  };

  const toggleSessionSetDone = (exId, setId) => {
    if (activeSession?.exercises.find((x) => x.id === exId)?.sets.find((x) => x.id === setId)?.holdAt) cancelHoldNotice();
    setActiveSession((prev) => {
      if (!prev) return null;
      let triggeredRestSetId = prev.activeRestSetId;
      let prToastPayload = null;

      const nextExercises = prev.exercises.map((ex) => {
        if (ex.id !== exId) return ex;
        const histEntry = state.exerciseHistory?.[String(ex.name || '').toLowerCase()];
        const histBest1RM = Math.max(
          Number(histEntry?.best1RM || 0),
          Number(histEntry?.bestScore || 0)
        );
        const histBestWeight = Number(histEntry?.bestWeight || 0);

        const updatedSets = ex.sets.map((s) => {
          if (s.id !== setId) return s;
          const nextDone = !s.done;
          if (nextDone) {
            playWorkoutSoundFx('set_done');
            // Bi-set/superset: o descanso só começa depois do último exercício do grupo.
            if (!skipsRest(prev.exercises, ex.id)) {
              triggeredRestSetId = setId;
              startRestCountdown(setId, s.restSeconds || ex.restSeconds);
            }

            if (isIS(s)) {
              const hold = toHold(s);
              const tag = `${ex.name.toLowerCase()}:${hold.weight}:${hold.seconds}s`;
              if (isHoldPR(hold, pastHolds(histEntry)) && !sessionPrKeysRef.current.has(tag)) {
                sessionPrKeysRef.current.add(tag);
                prToastPayload = `Novo PR! ${ex.name} • ${holdLabel(s)}`;
              }
            } else if (s.type !== 'AQ') {
              const w = Math.max(0, Number(s.weight) || 0);
              const r = Math.max(0, Number(s.reps) || 0);
              const e1rm = estimateOneRepMaxEpley(w, r);
              const isNew1RM = e1rm > 0 && histBest1RM > 0 && e1rm > histBest1RM;
              const isNewWeight = w > 0 && histBestWeight > 0 && w > histBestWeight;
              if (isNew1RM || isNewWeight) {
                const prTag = `${prev.routineId || 'sess'}:${ex.name.toLowerCase()}:${w}x${r}:${e1rm}`;
                if (!sessionPrKeysRef.current.has(prTag)) {
                  sessionPrKeysRef.current.add(prTag);
                  prToastPayload = isNew1RM
                    ? `Novo PR! ${ex.name} • 1RM est. ${String(e1rm).replace('.', ',')} kg`
                    : `Novo PR! ${ex.name} • ${String(w).replace('.', ',')} kg`;
                }
              }
            }
          }
          return { ...s, done: nextDone };
        });

        return {
          ...ex,
          sets: updatedSets
        };
      });

      if (prToastPayload) {
        setTimeout(() => triggerToast(prToastPayload), 80);
      }

      return {
        ...prev,
        activeRestSetId: triggeredRestSetId,
        exercises: nextExercises
      };
    });
  };

  const addSetToSessionExercise = (exId, type = 'SV') => {
    setActiveSession((prev) => {
      if (!prev) return null;
      return {
        ...prev,
        exercises: prev.exercises.map((ex) => {
          if (ex.id !== exId) return ex;
          const lastSet = modelForNewSet(ex.sets, type);
          return {
            ...ex,
            sets: [
              ...ex.sets,
              finishNewSet({
                id: 'ss-' + Date.now() + '-' + randSuffix(6),
                type,
                weight: lastSet ? Number(lastSet.weight) || 0 : 20,
                reps: lastSet ? Number(lastSet.reps) || 0 : 10,
                ...(lastSet ? isoFields(lastSet) : {}),
                previousHold: lastSet?.previousHold || '—',
                rir: type === 'AQ' ? 3 : type === 'F' ? 0 : 2,
                done: false,
                previousLabel: lastSet?.previousLabel || '—'
              }, lastSet, ex)
            ]
          };
        })
      };
    });
  };

  const cycleSessionSetType = (exId, setId) => {
    setActiveSession((prev) => {
      if (!prev) return null;
      return {
        ...prev,
        exercises: prev.exercises.map((ex) => {
          if (ex.id !== exId) return ex;
          return {
            ...ex,
            sets: ex.sets.map((s) => {
              if (s.id !== setId) return s;
              const cur = s.type === 'AQ' || s.type === 'IS' ? s.type : s.type === 'F' || Number(s.rir) === 0 ? 'F' : 'SV';
              return changeSetType(s, NEXT_SET_TYPE[cur]);
            })
          };
        })
      };
    });
  };

  // Descanso: 'set' (só a série), 'exercise' ou 'workout'. O mais específico vale:
  // série > exercício > padrão. Fica salvo na ficha.
  const saveSessionRest = (exId, setId, seconds, scope) => {
    const sec = clampRange(Number(seconds) || 90, MIN_REST_SEC, MAX_REST_SEC, 90);
    const withoutRest = ({ restSeconds: _old, ...item }) => item;
    const apply = (ex) => {
      if (scope === 'set') {
        if (ex.id !== exId) return ex;
        return { ...ex, sets: ex.sets.map((s) => (s.id === setId ? { ...s, restSeconds: sec } : s)) };
      }
      if (scope === 'exercise' && ex.id !== exId) return ex;
      return { ...ex, restSeconds: sec, sets: ex.sets.map(withoutRest) };
    };
    const anchorId = activeSession?.activeRestSetId;
    const anchorEx = activeSession?.exercises.find((ex) => ex.sets.some((s) => s.id === anchorId));
    setActiveSession((prev) => (prev ? { ...prev, exercises: prev.exercises.map(apply) } : null));
    setState((prev) => ({
      ...prev,
      routines: (prev.routines || []).map((r) =>
        r.id === activeSession?.routineId ? { ...r, exercises: r.exercises.map(apply) } : r
      )
    }));
    const affectsTimer =
      scope === 'workout' || (scope === 'exercise' && anchorEx?.id === exId) || anchorId === setId;
    if (affectsTimer) {
      setRestDuration(sec);
      setRestSeconds(sec);
    }
    setInlineRestEditingSetId(null);
  };

  /** Move um exercício dentro do treino em andamento. */
  const moveSessionExercise = (fromId, toId) => {
    setActiveSession((prev) => {
      if (!prev) return null;
      const list = [...prev.exercises];
      const from = list.findIndex((ex) => ex.id === fromId);
      const to = list.findIndex((ex) => ex.id === toId);
      if (from < 0 || to < 0 || from === to) return prev;
      const [item] = list.splice(from, 1);
      list.splice(to, 0, item);
      return { ...prev, exercises: list };
    });
  };

  const removeSetFromSessionExercise = (exId, setId) => {
    cancelHoldNotice();
    setActiveSession((prev) => {
      if (!prev) return null;
      const nextRestAnchor = prev.activeRestSetId === setId ? null : prev.activeRestSetId;
      return {
        ...prev,
        activeRestSetId: nextRestAnchor,
        exercises: prev.exercises.map((ex) =>
          ex.id === exId
            ? { ...ex, sets: ex.sets.filter((s) => s.id !== setId) }
            : ex
        )
      };
    });
    setSwipedSessionSetId((prev) => (prev === setId ? null : prev));
    setRirDrafts((prev) => {
      if (!Object.prototype.hasOwnProperty.call(prev, setId)) return prev;
      const next = { ...prev };
      delete next[setId];
      return next;
    });
  };

  const cancelActiveWorkoutSession = () => {
    cancelHoldNotice();
    setRestActive(false);
    playWorkoutSoundFx('cancel');
    setShowSessionSetLegend(false);
    setActiveSession(null);
    triggerToast('Treino descartado');
  };

  const completeActiveWorkoutSession = () => {
    if (!activeSession) return;
    // Sem série marcada não há treino para salvar (a tela oferece descartar).
    if (!activeSession.exercises.some((ex) => ex.sets.some((s) => s.done))) return;
    const elapsedSeconds = Math.max(1, Math.floor((Date.now() - activeSession.startedAt) / 1000));
    let totalVolumeKg = 0;
    let prsCount = 0;
    const exerciseSummaries = [];
    const skippedExercises = [];
    const prDetails = [];
    const nextHistory = { ...(state.exerciseHistory || {}) };
    const historyRefs = [];

    activeSession.exercises.forEach((ex) => {
      const doneSets = ex.sets.filter((s) => s.done);
      const wasDone = doneSets.length > 0;
      // O que este treino acrescenta ao histórico, para poder ser excluído depois.
      const refKey = String(ex.name || '').toLowerCase();
      const ref = { key: refKey, prevSets: nextHistory[refKey]?.sets || [], prevIsoSets: nextHistory[refKey]?.isoSets || [] };
      if (wasDone) historyRefs.push(ref);
      const consideredSets = wasDone ? doneSets : ex.sets;
      const validSets = consideredSets.filter((s) => s.type !== 'AQ');
      const setsForSummary = validSets.length > 0 ? validSets : consideredSets;

      // Série a série, para a exportação em planilha.
      const loggedSets = doneSets.map((s) => ({
        type: s.type || 'SV',
        weight: Number(s.weight) || 0,
        ...(isIS(s) ? { seconds: toHold(s).seconds } : { reps: Number(s.reps) || 0 }),
        rir: clampRirValue(s.rir)
      }));
      const isoDone = doneSets.filter(isIS);
      const repDone = doneSets.filter((x) => !isIS(x));
      const hasReps = ex.sets.some((x) => !isIS(x));
      let isoLabel = '';
      let isoPR = false;
      if (isoDone.length) {
        const key = String(ex.name || '').toLowerCase();
        const prev = nextHistory[key] || {};
        const holds = isoDone.map(toHold);
        const best = [...holds].sort((a, b) => b.weight - a.weight || b.seconds - a.seconds)[0];
        const prHold = holds.find((h) => isHoldPR(h, pastHolds(prev)));
        isoPR = Boolean(prHold);
        isoLabel = holdLabel(best);
        if (isoPR) {
          prsCount += 1;
          prDetails.push({ exerciseName: ex.name, bestSetLabel: holdLabel(prHold) });
        }
        const point = {
          id: 'hi-' + Date.now() + '-' + randSuffix(5),
          dateKey: getTodayKey(),
          label: new Date().toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }),
          weightKg: best.weight,
          seconds: best.seconds,
          holds,
          isPR: isoPR
        };
        ref.isoPointId = point.id;
        nextHistory[key] = {
          ...prev,
          ...holdConfig(ex),
          exerciseName: ex.name,
          muscle: ex.muscle || prev.muscle || 'Geral',
          isoSessions: [...(prev.isoSessions || []), point].slice(-24),
          isoSets: isoDone.map((x) => ({ type: 'IS', ...toHold(x) }))
        };
      }
      if (!repDone.length && (isoDone.length || !hasReps)) {
        if (!isoDone.length) skippedExercises.push(ex.name);
        exerciseSummaries.push({
          id: ex.id,
          name: ex.name,
          wasDone,
          setsCount: isoDone.length,
          sets: loggedSets,
          plannedSetsCount: ex.sets.length,
          bestSetLabel: isoLabel ? `IS ${isoLabel}` : 'Não feito',
          isPR: isoPR
        });
        return;
      }

      let bestSet = null;
      let bestScore = -1;
      let exBest1RM = 0;
      let exBestWeight = 0;
      let exVolumeKg = 0;

      if (wasDone) {
        repDone.forEach((s) => {
          const w = Math.max(0, Number(s.weight) || 0);
          const r = Math.max(0, Number(s.reps) || 0);
          const vol = computeSetVolumeKg(w, r);
          totalVolumeKg += vol;
          exVolumeKg += vol;
          if (w > exBestWeight) exBestWeight = w;
          const est1rm = s.type !== 'AQ' ? estimateOneRepMaxEpley(w, r) : 0;
          if (est1rm > exBest1RM) exBest1RM = est1rm;
          const score = est1rm > 0 ? est1rm : w * (1 + Math.min(r, 30) / 30);
          if (score >= bestScore && (w > 0 || r > 0)) {
            bestScore = score;
            bestSet = { weight: w, reps: r, rir: clampRirValue(s.rir), est1rm };
          }
        });
      } else {
        skippedExercises.push(ex.name);
      }

      const key = String(ex.name || '').toLowerCase();
      const prevEntry = nextHistory[key] || {};
      const prevBestScore = Math.max(Number(prevEntry.bestScore || 0), Number(prevEntry.best1RM || 0));
      const isPR = wasDone && bestScore > 0 && prevBestScore > 0 && bestScore > prevBestScore;
      if (isPR && bestSet) {
        prsCount += 1;
        prDetails.push({
          exerciseName: ex.name,
          bestSetLabel: `${bestSet.weight} kg × ${bestSet.reps}${bestSet.rir === 0 ? ' [F]' : ` (RIR ${bestSet.rir})`} • 1RM ${String(bestSet.est1rm || Math.round(bestScore * 10) / 10).replace('.', ',')} kg`
        });
      }

      if (wasDone) {
        const prevSessions = Array.isArray(prevEntry.sessions) ? prevEntry.sessions : [];
        const todayKeyNow = getTodayKey();
        const shortDateNow = new Date().toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
        const sessionPoint = {
          id: 'h-' + Date.now() + '-' + randSuffix(5),
          dateKey: todayKeyNow,
          label: shortDateNow,
          weightKg: exBestWeight,
          volumeKg: Math.round(exVolumeKg),
          est1RM: Math.round((exBest1RM || bestScore) * 10) / 10,
          isPR
        };
        ref.pointId = sessionPoint.id;
        const mergedSessions = [...prevSessions, sessionPoint].slice(-24);
        nextHistory[key] = {
          ...prevEntry,
          exerciseName: ex.name,
          muscle: ex.muscle || prevEntry.muscle || 'Geral',
          bestScore: Math.round(Math.max(prevBestScore, bestScore) * 10) / 10,
          best1RM: Math.round(Math.max(Number(prevEntry.best1RM || 0), exBest1RM, bestScore) * 10) / 10,
          bestWeight: Math.max(Number(prevEntry.bestWeight || 0), exBestWeight),
          sessions: mergedSessions,
          sets: repDone.map((s) => ({
            type: s.type,
            weight: Number(s.weight) || 0,
            reps: Number(s.reps) || 0,
            rir: clampRirValue(s.rir)
          }))
        };
      }

      exerciseSummaries.push({
        id: ex.id,
        name: ex.name,
        wasDone,
        setsCount: wasDone ? setsForSummary.length : 0,
        plannedSetsCount: ex.sets.length,
        sets: loggedSets,
        bestSetLabel: [
          bestSet ? `${bestSet.weight} kg × ${bestSet.reps}${bestSet.rir === 0 ? ' [F]' : ` (RIR ${bestSet.rir})`}` : '',
          isoLabel ? `IS ${isoLabel}` : ''
        ].filter(Boolean).join(' + ') || (wasDone ? 'Concluído' : 'Não feito'),
        isPR: isPR || isoPR
      });
    });

    const nextWorkoutNumber = (Number(state.workoutCount) || 0) + 1;
    const earnedXp = !state.workoutCompletedToday ? 200 : 50;
    const now = new Date();
    const dateLabel = now.toLocaleDateString('pt-BR', {
      weekday: 'long',
      day: '2-digit',
      month: 'long',
      year: 'numeric'
    }) + ' às ' + String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0');

    const logEntry = {
      id: 'wlog-' + Date.now(),
      dateKey: getTodayKey(),
      completedAt: Date.now(),
      xpEarned: earnedXp,
      historyRefs,
      workoutNumber: nextWorkoutNumber,
      routineId: activeSession.routineId,
      routineName: activeSession.routineName,
      routineFocus: activeSession.routineFocus,
      dateLabel,
      elapsedSeconds,
      totalVolumeKg: Math.round(totalVolumeKg),
      prsCount,
      prDetails,
      skippedExercises,
      exerciseSummaries
    };

    setState((prev) => ({
      ...prev,
      workoutCompletedToday: true,
      workoutDoneDate: getTodayKey(),
      workoutCount: nextWorkoutNumber,
      exerciseHistory: nextHistory,
      workoutLogs: [logEntry, ...(prev.workoutLogs || []).slice(0, 49)],
      userExercises: syncHoldConfig(prev.userExercises, activeSession.exercises),
      routines: prev.routines.map((rt) =>
        rt.id === activeSession.routineId
          ? {
              ...rt,
              exercises: rt.exercises.map((origEx) => {
                const sessEx = activeSession.exercises.find((x) => x.id === origEx.id);
                if (!sessEx) return origEx;
                return {
                  ...origEx,
                  ...holdConfig(sessEx),
                  sets: sessEx.sets.map(({ previousLabel, previousHold, holdAt, secL, ...rest }) => ({
                    ...rest,
                    weight: Number(rest.weight) || 0,
                    reps: Number(rest.reps) || 0,
                    rir: clampRirValue(rest.rir)
                  }))
                };
              })
            }
          : rt
      ),
      streak: !prev.workoutCompletedToday ? prev.streak + 1 : prev.streak,
      xp: prev.xp + earnedXp
    }));

    cancelHoldNotice();
    setRestActive(false);
    playWorkoutSoundFx('complete');
    setWorkoutCelebration({
      logId: logEntry.id,
      workoutNumber: nextWorkoutNumber,
      routineName: activeSession.routineName,
      dateLabel,
      elapsedSeconds,
      totalVolumeKg: Math.round(totalVolumeKg),
      prsCount,
      prDetails,
      skippedExercises,
      xpEarned: earnedXp,
      exerciseSummaries
    });
    setActiveSession(null);
  };

  return { detachRestFromSet, activeSession, setActiveSession, swipedSessionSetId, setSwipedSessionSetId, showSessionSetLegend, setShowSessionSetLegend, sessionSetSwipeRef, inlineRestEditingSetId, setInlineRestEditingSetId, inlineRestDraft, setInlineRestDraft, restSeconds, setRestSeconds, restDuration, setRestDuration, restActive, setRestActive, showRestEditor, setShowRestEditor, addRestPreset, removeRestPreset, startRestCountdown, skipRestCountdown, commitSessionRirDraft, startActiveWorkoutSession, updateSessionSetField, toggleSessionSetDone, addSetToSessionExercise, cycleSessionSetType, removeSetFromSessionExercise, cancelActiveWorkoutSession, completeActiveWorkoutSession, saveSessionRest, moveSessionExercise, scheduleHoldNotice, cancelHoldNotice };
}
