import { applyTaskQuickEdit } from '../utils/alarmQuickEdit.js';
import { buildLinkedAlarmForTodo } from '../utils/todoHelpers.js';
import { useEffect, useMemo, useRef, useState } from 'react';
import { formatIsoDateKey, getTodayKey, parseLocalDateKey } from '../utils/dates.js';
import { randSuffix } from '../ids.js';
import {
  normalizeStudiesState
} from '../studies/studyMigration.js';
import { getReviewQueueInfo, reviewFlashcardState } from '../studies/flashcardSrs.js';
import {
  STUDY_COUNT_LIMITS,
  STUDY_PRIORITY_META,
  STUDY_STATUS_META,
  STUDY_SUBJECT_COLORS,
  STUDY_SUBJECT_ICONS,
  STUDY_TEXT_LIMITS,
  STUDY_TIME_LIMITS
} from '../studies/studyLimits.js';

const getYesterdayKey = (dateKey) => {
  const dt = parseLocalDateKey(dateKey) || new Date();
  const prev = new Date(dt.getFullYear(), dt.getMonth(), dt.getDate() - 1);
  return formatIsoDateKey(prev.getFullYear(), prev.getMonth(), prev.getDate());
};

const getPhaseDurationMs = (timer, phaseOverride = null) => {
  const ph = phaseOverride || timer.phase || 'focus';
  if (ph === 'shortBreak') return (timer.shortBreakMinutes || 5) * 60000;
  if (ph === 'longBreak') return (timer.longBreakMinutes || 15) * 60000;
  return (timer.focusMinutes || 25) * 60000;
};

const playGentleChime = () => {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(660, ctx.currentTime);
    gain.gain.setValueAtTime(0.04, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.45);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.46);
    setTimeout(() => {
      try { ctx.close(); } catch (_) {}
    }, 600);
  } catch (_) {}
};

function appendStudySessionToState(prevStudies, { subjectId, subjectName, mode, rawMinutes, completedAt = Date.now() }) {
  const clean = normalizeStudiesState(prevStudies);
  const mins = Math.min(
    STUDY_TIME_LIMITS.sessionMaxMinutes,
    Math.max(STUDY_TIME_LIMITS.sessionMinMinutes, Math.round(Number(rawMinutes) || 0))
  );
  if (!mins) return clean;

  const dt = new Date(completedAt);
  const dateKey = Number.isNaN(dt.getTime())
    ? getTodayKey()
    : formatIsoDateKey(dt.getFullYear(), dt.getMonth(), dt.getDate());

  const subj = clean.subjects.find((s) => s.id === subjectId);
  const resolvedSubjectId = subj ? subj.id : '';
  const resolvedSubjectName = (
    clean.subjects.find((s) => s.id === resolvedSubjectId)?.name ||
    subjectName ||
    'Geral'
  ).trim().slice(0, STUDY_TEXT_LIMITS.subjectName) || 'Geral';

  const newSession = {
    id: `ses_${completedAt}_${Math.random().toString(36).slice(2, 6)}`,
    subjectId: resolvedSubjectId,
    subjectName: resolvedSubjectName,
    mode: mode === 'free' ? 'free' : 'pomodoro',
    minutes: mins,
    dateKey,
    completedAt
  };

  let nextSessions = [newSession, ...clean.sessions];
  const nextRollups = { ...clean.dailyRollups };

  if (nextSessions.length > STUDY_COUNT_LIMITS.maxRecentSessions) {
    const overflow = nextSessions.slice(STUDY_COUNT_LIMITS.maxRecentSessions);
    nextSessions = nextSessions.slice(0, STUDY_COUNT_LIMITS.maxRecentSessions);
    overflow.forEach((oldSes) => {
      const dk = oldSes.dateKey || getTodayKey();
      const cur = nextRollups[dk] || { minutes: 0, sessionCount: 0 };
      nextRollups[dk] = {
        minutes: Math.min(1440, (cur.minutes || 0) + (oldSes.minutes || 0)),
        sessionCount: Math.min(200, (cur.sessionCount || 0) + 1)
      };
    });
  }

  const todayMinutes =
    nextSessions.filter((s) => s.dateKey === dateKey).reduce((acc, s) => acc + (s.minutes || 0), 0) +
    (nextRollups[dateKey]?.minutes || 0);

  let streakCount = clean.streakCount || 0;
  let lastQualifiedDateKey = clean.lastQualifiedDateKey || '';

  if (todayMinutes >= clean.dailyGoalMinutes && lastQualifiedDateKey !== dateKey) {
    if (lastQualifiedDateKey === getYesterdayKey(dateKey)) {
      streakCount += 1;
    } else {
      streakCount = 1;
    }
    lastQualifiedDateKey = dateKey;
  }

  return {
    ...clean,
    subjects: clean.subjects,
    sessions: nextSessions,
    dailyRollups: nextRollups,
    streakCount,
    lastQualifiedDateKey
  };
}

export function useStudies({ setState, state, triggerToast }) {
  const [nowMs, setNowMs] = useState(() => Date.now());
  const completingRef = useRef(false);

  const studies = useMemo(() => normalizeStudiesState(state?.studies), [state?.studies]);
  const timer = studies.timer;

  const mutateStudies = (updater) => {
    setState((prev) => {
      const current = normalizeStudiesState(prev?.studies);
      const next = typeof updater === 'function' ? updater(current) : updater;
      return {
        ...prev,
        studies: normalizeStudiesState(next)
      };
    });
  };

  useEffect(() => {
    setNowMs(Date.now());
    const onVis = () => {
      if (document.visibilityState === 'visible') setNowMs(Date.now());
    };
    document.addEventListener('visibilitychange', onVis);
    if (timer.status !== 'running') {
      return () => document.removeEventListener('visibilitychange', onVis);
    }
    const iv = setInterval(() => {
      setNowMs(Date.now());
    }, 500);
    return () => {
      clearInterval(iv);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [timer.status]);

  useEffect(() => {
    if (timer.status !== 'running' || timer.mode !== 'pomodoro' || !timer.endsAt) return;
    if (nowMs < Number(timer.endsAt)) return;
    if (completingRef.current) return;
    completingRef.current = true;

    try {
      playGentleChime();
      const finishedPhase = timer.phase;
      const finishedAt = Number(timer.endsAt);

      mutateStudies((cur) => {
        let base = cur;
        let nextCycles = cur.timer.completedFocusCycles || 0;
        let nextPhase = 'focus';
        let toastMsg = 'Foco concluído! Hora da pausa.';

        if (finishedPhase === 'focus') {
          base = appendStudySessionToState(cur, {
            subjectId: cur.timer.selectedSubjectId,
            mode: 'pomodoro',
            rawMinutes: cur.timer.focusMinutes,
            completedAt: finishedAt
          });
          nextCycles += 1;
          const isLong = nextCycles % Math.max(2, cur.timer.cyclesBeforeLongBreak || 4) === 0;
          nextPhase = isLong ? 'longBreak' : 'shortBreak';
          toastMsg = isLong
            ? 'Ciclo concluído! Pausa longa liberada.'
            : 'Ciclo concluído! Pausa curta liberada.';
        } else {
          nextPhase = 'focus';
          toastMsg = 'Pausa encerrada! Pronto para focar.';
        }

        if (typeof triggerToast === 'function') {
          triggerToast(toastMsg);
        }

        return {
          ...base,
          timer: {
            ...base.timer,
            phase: nextPhase,
            status: 'idle',
            startedAt: null,
            endsAt: null,
            pausedRemainingMs: null,
            elapsedAccumulatedMs: 0,
            completedFocusCycles: nextCycles
          }
        };
      });
    } finally {
      setTimeout(() => {
        completingRef.current = false;
      }, 250);
    }
  }, [nowMs, timer.status, timer.mode, timer.endsAt, timer.phase]);

  // --- Etapa 2: CRUD de Matérias, Capítulos e Tópicos ---
  const addSubject = ({ name, color, icon, status = 'active', priority = 'medium' }) => {
    const cleanName = String(name || '').trim().slice(0, STUDY_TEXT_LIMITS.subjectName);
    if (!cleanName) {
      if (typeof triggerToast === 'function') triggerToast('Digite o nome da matéria.');
      return false;
    }
    if (studies.subjects.length >= STUDY_COUNT_LIMITS.maxSubjects) {
      if (typeof triggerToast === 'function') {
        triggerToast(`Limite de ${STUDY_COUNT_LIMITS.maxSubjects} matérias atingido.`);
      }
      return false;
    }

    const idx = studies.subjects.length;
    const newSubj = {
      id: `subj_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      name: cleanName,
      color: STUDY_SUBJECT_COLORS.includes(color) ? color : STUDY_SUBJECT_COLORS[idx % STUDY_SUBJECT_COLORS.length],
      icon: STUDY_SUBJECT_ICONS.includes(icon) ? icon : STUDY_SUBJECT_ICONS[idx % STUDY_SUBJECT_ICONS.length],
      status: Object.prototype.hasOwnProperty.call(STUDY_STATUS_META, status) ? status : 'active',
      priority: Object.prototype.hasOwnProperty.call(STUDY_PRIORITY_META, priority) ? priority : 'medium',
      chapters: [],
      createdAt: Date.now()
    };

    mutateStudies((cur) => ({
      ...cur,
      subjects: [newSubj, ...cur.subjects],
      timer: {
        ...cur.timer,
        selectedSubjectId: cur.timer.selectedSubjectId || newSubj.id
      }
    }));
    if (typeof triggerToast === 'function') triggerToast(`Matéria "${cleanName}" adicionada.`);
    return newSubj.id;
  };

  const updateSubject = (subjectId, patch = {}) => {
    mutateStudies((cur) => ({
      ...cur,
      subjects: cur.subjects.map((s) => {
        if (s.id !== subjectId) return s;
        const nextName =
          patch.name !== undefined
            ? (String(patch.name).trim().slice(0, STUDY_TEXT_LIMITS.subjectName) || s.name)
            : s.name;
        return {
          ...s,
          name: nextName,
          color: patch.color && STUDY_SUBJECT_COLORS.includes(patch.color) ? patch.color : s.color,
          icon: patch.icon && STUDY_SUBJECT_ICONS.includes(patch.icon) ? patch.icon : s.icon,
          status: patch.status && Object.prototype.hasOwnProperty.call(STUDY_STATUS_META, patch.status)
            ? patch.status
            : s.status,
          priority: patch.priority && Object.prototype.hasOwnProperty.call(STUDY_PRIORITY_META, patch.priority)
            ? patch.priority
            : s.priority
        };
      })
    }));
  };

  // Edições: preservam ids, progresso e histórico.
  const editSubject = (subjectId, patch) => {
    const name = String(patch.name || '').trim().slice(0, STUDY_TEXT_LIMITS.subjectName);
    if (!name) return false;
    updateSubject(subjectId, { ...patch, name });
    mutateStudies((cur) => ({
      ...cur,
      sessions: cur.sessions.map((s) => (s.subjectId === subjectId ? { ...s, subjectName: name } : s))
    }));
    setState((prev) => ({
      ...prev,
      todos: (Array.isArray(prev.todos) ? prev.todos : []).map((t) =>
        t.studySubjectId === subjectId ? { ...t, studySubjectName: name } : t
      )
    }));
    return true;
  };

  const renameChapterOrTopic = (subjectId, chapterId, topicId, title) => {
    const clean = String(title || '').trim().slice(0, STUDY_TEXT_LIMITS.chapterOrTopic);
    if (!clean) return false;
    mutateStudies((cur) => ({
      ...cur,
      subjects: cur.subjects.map((s) => s.id !== subjectId ? s : {
        ...s,
        chapters: s.chapters.map((c) => {
          if (c.id !== chapterId) return c;
          if (!topicId) return { ...c, title: clean };
          return { ...c, topics: c.topics.map((t) => (t.id === topicId ? { ...t, title: clean } : t)) };
        })
      })
    }));
    return true;
  };

  const updateExam = (examId, { title, subjectId = '', dateKey, time = '', note = '' }) => {
    const clean = String(title || '').trim().slice(0, STUDY_TEXT_LIMITS.examTitle);
    if (!clean || !/^\d{4}-\d{2}-\d{2}$/.test(String(dateKey || ''))) return false;
    mutateStudies((cur) => ({
      ...cur,
      exams: cur.exams
        .map((ex) => ex.id !== examId ? ex : {
          ...ex,
          title: clean,
          subjectId,
          dateKey,
          time,
          note: String(note).trim().slice(0, STUDY_TEXT_LIMITS.examNote)
        })
        .sort((a, b) => a.dateKey.localeCompare(b.dateKey))
    }));
    return true;
  };

  const updateWeeklyBlock = (blockId, { dayOfWeek, subjectId = '', startTime, durationMinutes, label = '' }) => {
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(String(startTime || ''))) return false;
    mutateStudies((cur) => ({
      ...cur,
      weeklyBlocks: cur.weeklyBlocks
        .map((b) => b.id !== blockId ? b : {
          ...b,
          dayOfWeek: Number(dayOfWeek),
          subjectId,
          startTime,
          durationMinutes: Math.min(360, Math.max(10, Math.round(Number(durationMinutes) || 60))),
          label: String(label).trim().slice(0, STUDY_TEXT_LIMITS.chapterOrTopic)
        })
        .sort((a, b) => a.startTime.localeCompare(b.startTime))
    }));
    return true;
  };

  const renameNoteFolder = (from, to) => {
    const clean = String(to || '').trim().slice(0, STUDY_TEXT_LIMITS.folderName);
    if (!clean || from === 'Geral') return false;
    if (clean !== from && studies.noteFolders.includes(clean)) {
      if (typeof triggerToast === 'function') triggerToast('Já existe uma pasta com esse nome.');
      return false;
    }
    mutateStudies((cur) => ({
      ...cur,
      noteFolders: cur.noteFolders.map((f) => (f === from ? clean : f)),
      notes: cur.notes.map((n) => (n.folder === from ? { ...n, folder: clean } : n))
    }));
    return true;
  };

  const deleteSubject = (subjectId) => {
    mutateStudies((cur) => {
      const remaining = cur.subjects.filter((s) => s.id !== subjectId);
      const nextSelected =
        cur.timer.selectedSubjectId === subjectId ? (remaining[0]?.id || '') : cur.timer.selectedSubjectId;
      return {
        ...cur,
        subjects: remaining,
        timer: {
          ...cur.timer,
          selectedSubjectId: nextSelected
        }
      };
    });
    if (typeof triggerToast === 'function') triggerToast('Matéria removida.');
  };

  const addChapter = (subjectId, title) => {
    const cleanTitle = String(title || '').trim().slice(0, STUDY_TEXT_LIMITS.chapterOrTopic);
    if (!cleanTitle) return false;
    mutateStudies((cur) => ({
      ...cur,
      subjects: cur.subjects.map((s) => {
        if (s.id !== subjectId || s.chapters.length >= STUDY_COUNT_LIMITS.maxChaptersPerSubject) return s;
        return {
          ...s,
          chapters: [
            ...s.chapters,
            {
              id: `cap_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
              title: cleanTitle,
              completed: false,
              topics: []
            }
          ]
        };
      })
    }));
    return true;
  };

  const toggleChapter = (subjectId, chapterId) => {
    mutateStudies((cur) => ({
      ...cur,
      subjects: cur.subjects.map((s) => {
        if (s.id !== subjectId) return s;
        return {
          ...s,
          chapters: s.chapters.map((c) => {
            if (c.id !== chapterId) return c;
            const nextDone = !c.completed;
            return {
              ...c,
              completed: nextDone,
              topics: c.topics.map((t) => ({ ...t, completed: nextDone }))
            };
          })
        };
      })
    }));
  };

  const deleteChapter = (subjectId, chapterId) => {
    mutateStudies((cur) => ({
      ...cur,
      subjects: cur.subjects.map((s) => {
        if (s.id !== subjectId) return s;
        return {
          ...s,
          chapters: s.chapters.filter((c) => c.id !== chapterId)
        };
      })
    }));
  };

  const addTopic = (subjectId, chapterId, title) => {
    const cleanTitle = String(title || '').trim().slice(0, STUDY_TEXT_LIMITS.chapterOrTopic);
    if (!cleanTitle) return false;
    mutateStudies((cur) => ({
      ...cur,
      subjects: cur.subjects.map((s) => {
        if (s.id !== subjectId) return s;
        return {
          ...s,
          chapters: s.chapters.map((c) => {
            if (c.id !== chapterId || c.topics.length >= STUDY_COUNT_LIMITS.maxTopicsPerChapter) return c;
            return {
              ...c,
              completed: false,
              topics: [
                ...c.topics,
                {
                  id: `top_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
                  title: cleanTitle,
                  completed: false
                }
              ]
            };
          })
        };
      })
    }));
    return true;
  };

  const toggleTopic = (subjectId, chapterId, topicId) => {
    mutateStudies((cur) => ({
      ...cur,
      subjects: cur.subjects.map((s) => {
        if (s.id !== subjectId) return s;
        return {
          ...s,
          chapters: s.chapters.map((c) => {
            if (c.id !== chapterId) return c;
            const nextTopics = c.topics.map((t) => (t.id === topicId ? { ...t, completed: !t.completed } : t));
            const allDone = nextTopics.length > 0 && nextTopics.every((t) => t.completed);
            return {
              ...c,
              topics: nextTopics,
              completed: allDone
            };
          })
        };
      })
    }));
  };

  const deleteTopic = (subjectId, chapterId, topicId) => {
    mutateStudies((cur) => ({
      ...cur,
      subjects: cur.subjects.map((s) => {
        if (s.id !== subjectId) return s;
        return {
          ...s,
          chapters: s.chapters.map((c) => {
            if (c.id !== chapterId) return c;
            const nextTopics = c.topics.filter((t) => t.id !== topicId);
            return {
              ...c,
              topics: nextTopics,
              completed: nextTopics.length > 0 && nextTopics.every((t) => t.completed)
            };
          })
        };
      })
    }));
  };

  // --- Etapa 3: Cronômetro ---
  const setTimerSubject = (subjectId) => {
    mutateStudies((cur) => ({
      ...cur,
      timer: {
        ...cur.timer,
        selectedSubjectId: subjectId || ''
      }
    }));
  };

  const setTimerMode = (nextMode) => {
    const mode = nextMode === 'free' ? 'free' : 'pomodoro';
    mutateStudies((cur) => ({
      ...cur,
      timer: {
        ...cur.timer,
        mode,
        phase: 'focus',
        status: 'idle',
        startedAt: null,
        endsAt: null,
        pausedRemainingMs: null,
        elapsedAccumulatedMs: 0
      }
    }));
  };

  const setTimerPhase = (nextPhase) => {
    if (!['focus', 'shortBreak', 'longBreak'].includes(nextPhase)) return;
    mutateStudies((cur) => ({
      ...cur,
      timer: {
        ...cur.timer,
        phase: nextPhase,
        status: 'idle',
        startedAt: null,
        endsAt: null,
        pausedRemainingMs: null,
        elapsedAccumulatedMs: 0
      }
    }));
  };

  const updateTimerConfig = (patch = {}) => {
    mutateStudies((cur) => {
      const clampField = (val, min, max, fallback) => {
        const n = Number(val);
        if (!Number.isFinite(n)) return fallback;
        return Math.min(max, Math.max(min, Math.round(n)));
      };
      const focusMinutes =
        patch.focusMinutes !== undefined
          ? clampField(patch.focusMinutes, STUDY_TIME_LIMITS.focusMin, STUDY_TIME_LIMITS.focusMax, cur.timer.focusMinutes)
          : cur.timer.focusMinutes;
      const shortBreakMinutes =
        patch.shortBreakMinutes !== undefined
          ? clampField(
              patch.shortBreakMinutes,
              STUDY_TIME_LIMITS.shortBreakMin,
              STUDY_TIME_LIMITS.shortBreakMax,
              cur.timer.shortBreakMinutes
            )
          : cur.timer.shortBreakMinutes;
      const longBreakMinutes =
        patch.longBreakMinutes !== undefined
          ? clampField(
              patch.longBreakMinutes,
              STUDY_TIME_LIMITS.longBreakMin,
              STUDY_TIME_LIMITS.longBreakMax,
              cur.timer.longBreakMinutes
            )
          : cur.timer.longBreakMinutes;
      const dailyGoalMinutes =
        patch.dailyGoalMinutes !== undefined
          ? clampField(
              patch.dailyGoalMinutes,
              STUDY_TIME_LIMITS.dailyGoalMinMinutes,
              STUDY_TIME_LIMITS.dailyGoalMaxMinutes,
              cur.dailyGoalMinutes
            )
          : cur.dailyGoalMinutes;

      return {
        ...cur,
        dailyGoalMinutes,
        timer: {
          ...cur.timer,
          focusMinutes,
          shortBreakMinutes,
          longBreakMinutes,
          status: cur.timer.status === 'running' ? 'idle' : cur.timer.status,
          startedAt: cur.timer.status === 'running' ? null : cur.timer.startedAt,
          endsAt: cur.timer.status === 'running' ? null : cur.timer.endsAt,
          pausedRemainingMs: null,
          elapsedAccumulatedMs: cur.timer.status === 'running' ? 0 : cur.timer.elapsedAccumulatedMs
        }
      };
    });
  };

  const startTimer = () => {
    const now = Date.now();
    setNowMs(now);
    mutateStudies((cur) => {
      const t = cur.timer;
      if (t.status === 'running') return cur;
      if (t.mode === 'free') {
        return {
          ...cur,
          timer: {
            ...t,
            status: 'running',
            startedAt: now,
            endsAt: null,
            pausedRemainingMs: null
          }
        };
      }
      const durationMs =
        t.status === 'paused' && typeof t.pausedRemainingMs === 'number' && t.pausedRemainingMs > 0
          ? t.pausedRemainingMs
          : getPhaseDurationMs(t, t.phase);
      return {
        ...cur,
        timer: {
          ...t,
          status: 'running',
          startedAt: now,
          endsAt: now + durationMs,
          pausedRemainingMs: null
        }
      };
    });
  };

  const pauseTimer = () => {
    const now = Date.now();
    setNowMs(now);
    mutateStudies((cur) => {
      const t = cur.timer;
      if (t.status !== 'running') return cur;
      if (t.mode === 'free') {
        const added = t.startedAt ? Math.max(0, now - Number(t.startedAt)) : 0;
        return {
          ...cur,
          timer: {
            ...t,
            status: 'paused',
            startedAt: null,
            pausedRemainingMs: null,
            elapsedAccumulatedMs: (t.elapsedAccumulatedMs || 0) + added
          }
        };
      }
      const rem = t.endsAt ? Math.max(0, Number(t.endsAt) - now) : getPhaseDurationMs(t, t.phase);
      return {
        ...cur,
        timer: {
          ...t,
          status: 'paused',
          startedAt: null,
          endsAt: null,
          pausedRemainingMs: rem
        }
      };
    });
  };

  const resetTimer = () => {
    mutateStudies((cur) => ({
      ...cur,
      timer: {
        ...cur.timer,
        status: 'idle',
        startedAt: null,
        endsAt: null,
        pausedRemainingMs: null,
        elapsedAccumulatedMs: 0
      }
    }));
  };

  const finishAndSaveSession = (manualMinutes = null, manualSubjectId = null) => {
    const now = Date.now();
    let savedMins = 0;

    mutateStudies((cur) => {
      const t = cur.timer;
      let minsToSave = 0;

      if (manualMinutes !== null && manualMinutes !== undefined) {
        minsToSave = Math.round(Number(manualMinutes) || 0);
      } else if (t.mode === 'free') {
        const activeMs = t.status === 'running' && t.startedAt ? Math.max(0, now - Number(t.startedAt)) : 0;
        const totalMs = (t.elapsedAccumulatedMs || 0) + activeMs;
        minsToSave = Math.floor(totalMs / 60000);
      } else if (t.phase === 'focus') {
        const totalPhaseMs = getPhaseDurationMs(t, 'focus');
        let remMs = totalPhaseMs;
        if (t.status === 'running' && t.endsAt) remMs = Math.max(0, Number(t.endsAt) - now);
        else if (t.status === 'paused' && typeof t.pausedRemainingMs === 'number') remMs = t.pausedRemainingMs;
        minsToSave = Math.round((totalPhaseMs - remMs) / 60000);
      }

      if (minsToSave < STUDY_TIME_LIMITS.sessionMinMinutes) {
        savedMins = 0;
        return cur;
      }

      savedMins = Math.min(STUDY_TIME_LIMITS.sessionMaxMinutes, minsToSave);
      const nextState = appendStudySessionToState(cur, {
        subjectId: manualSubjectId || t.selectedSubjectId,
        mode: t.mode,
        rawMinutes: savedMins,
        completedAt: now
      });

      return {
        ...nextState,
        timer: {
          ...nextState.timer,
          status: 'idle',
          startedAt: null,
          endsAt: null,
          pausedRemainingMs: null,
          elapsedAccumulatedMs: 0
        }
      };
    });

    if (!savedMins) {
      if (typeof triggerToast === 'function') {
        triggerToast(`Sessão mínima para registrar: ${STUDY_TIME_LIMITS.sessionMinMinutes} min.`);
      }
      return false;
    }

    if (typeof triggerToast === 'function') {
      triggerToast(`Sessão de ${savedMins} min registrada!`);
    }
    return true;
  };

  // --- Etapa 5: Planejamento, Tarefas (reuso de state.todos), Provas e Grade Semanal ---
  const studyTodos = useMemo(() => {
    const list = Array.isArray(state?.todos) ? state.todos : [];
    return list.filter((t) => t && t.area === 'estudos');
  }, [state?.todos]);

  // Não passa por updateTimerConfig para não zerar um cronômetro em andamento.
  // weekly vazio = automática (7x a diária).
  const setStudyGoals = (daily, weekly) => {
    const d = Math.round(Number(daily));
    const w = Math.round(Number(weekly || 0));
    const { dailyGoalMinMinutes: min, dailyGoalMaxMinutes: max } = STUDY_TIME_LIMITS;
    if (!(d >= min && d <= max && w >= 0 && w <= 10080)) return false;
    mutateStudies((cur) => ({ ...cur, dailyGoalMinutes: d, weeklyGoalMinutes: w }));
    return true;
  };

  const updateStudyTask = (todoId, { title, subjectId = '', dueDate, priority, repeat }) => {
    const clean = String(title || '').trim().slice(0, STUDY_TEXT_LIMITS.taskTitle);
    const old = (state.todos || []).find((t) => t.id === todoId);
    if (!old || !clean || !/^\d{4}-\d{2}-\d{2}$/.test(dueDate || '')) return false;
    const moved = dueDate !== old.dueDate;
    // Alarme ligado não pode ser movido para o passado.
    if (moved && old.alarmEnabled && new Date(`${dueDate}T${old.dueTime}`).getTime() <= Date.now()) return false;
    const subj = studies.subjects.find((s) => s.id === subjectId);
    setState((prev) => {
      const todo = {
        ...old,
        title: clean,
        studySubjectId: subj ? subj.id : '',
        studySubjectName: subj ? subj.name : '',
        priority,
        repeat,
        dueDate,
        myDay: moved ? dueDate === getTodayKey() : old.myDay
      };
      const todos = (prev.todos || []).map((t) => (t.id === todoId ? todo : t));
      // Data nova num alarme ligado: mesma sincronia da edição rápida.
      if (moved && old.alarmEnabled) {
        const base = { ...prev, todos: todos.map((t) => (t.id === todoId ? { ...todo, dueDate: old.dueDate } : t)) };
        return applyTaskQuickEdit(base, todoId, { time: old.dueTime, date: dueDate, alarmEnabled: true });
      }
      // Sem mudar a data: só o nome e a prioridade do alarme, sem religar um alarme desligado.
      const { label, taskPriority } = buildLinkedAlarmForTodo({ todoObj: todo });
      const alarms = (prev.alarms || []).map((a) => (a.linkedTodoId === todoId ? { ...a, label, taskPriority } : a));
      return { ...prev, todos, alarms };
    });
    return true;
  };

  // Se o último dia da ofensiva deixa de bater a meta após uma correção, ele sai da contagem.
  const recheckStreak = (cur) => {
    const day = cur.lastQualifiedDateKey;
    if (!day) return cur;
    const total = cur.sessions.filter((s) => s.dateKey === day).reduce((a, s) => a + (s.minutes || 0), 0)
      + (cur.dailyRollups?.[day]?.minutes || 0);
    if (total >= cur.dailyGoalMinutes) return cur;
    const streakCount = Math.max(0, (cur.streakCount || 0) - 1);
    return { ...cur, streakCount, lastQualifiedDateKey: streakCount ? getYesterdayKey(day) : '' };
  };

  const updateSession = (sessionId, { minutes, subjectId = '' }) => {
    const n = Math.round(Number(minutes));
    if (!(n >= 1 && n <= 720)) return false;
    mutateStudies((cur) => {
      const subj = cur.subjects.find((s) => s.id === subjectId);
      return recheckStreak({
        ...cur,
        sessions: cur.sessions.map((s) => s.id !== sessionId ? s : {
          ...s, minutes: n, subjectId: subj ? subj.id : '', subjectName: subj ? subj.name : 'Geral'
        })
      });
    });
    return true;
  };

  const deleteSession = (sessionId) => {
    mutateStudies((cur) => recheckStreak({ ...cur, sessions: cur.sessions.filter((s) => s.id !== sessionId) }));
  };

  const addStudyTask = ({ title, subjectId = '', dueDate = '', priority = 'high', repeat = 'none' }) => {
    const clean = String(title || '').trim().slice(0, STUDY_TEXT_LIMITS.taskTitle);
    if (!clean) {
      if (typeof triggerToast === 'function') triggerToast('Digite o título da tarefa de estudo.');
      return false;
    }
    const todayKey = getTodayKey();
    const resolvedDue = /^\d{4}-\d{2}-\d{2}$/.test(String(dueDate || '').trim()) ? String(dueDate).trim() : todayKey;
    const validRepeat = ['none', 'daily', 'weekdays', 'weekly'].includes(repeat) ? repeat : 'none';
    const validPrio = ['high', 'medium', 'low'].includes(priority) ? priority : 'high';
    const subj = studies.subjects.find((s) => s.id === subjectId);

    const newTodo = {
      id: 'todo_' + Date.now() + '_' + randSuffix(6),
      title: clean,
      area: 'estudos',
      studySubjectId: subj ? subj.id : '',
      studySubjectName: subj ? subj.name : '',
      priority: validPrio,
      dueDate: resolvedDue,
      dueTime: '',
      alarmEnabled: false,
      myDay: resolvedDue === todayKey,
      repeat: validRepeat,
      completed: false,
      completedDate: '',
      subtasks: [],
      createdAt: Date.now()
    };

    setState((prev) => ({
      ...prev,
      todos: [newTodo, ...(Array.isArray(prev.todos) ? prev.todos : [])]
    }));

    if (typeof triggerToast === 'function') triggerToast('Tarefa adicionada ao planejamento de estudos.');
    return true;
  };

  const deleteStudyTask = (todoId) => {
    setState((prev) => ({
      ...prev,
      todos: (Array.isArray(prev.todos) ? prev.todos : []).filter((t) => t.id !== todoId)
    }));
    if (typeof triggerToast === 'function') triggerToast('Tarefa removida.');
  };

  const addExam = ({ title, subjectId = '', dateKey, time = '', note = '' }) => {
    const cleanTitle = String(title || '').trim().slice(0, STUDY_TEXT_LIMITS.examTitle);
    if (!cleanTitle) {
      if (typeof triggerToast === 'function') triggerToast('Digite o nome da prova ou avaliação.');
      return false;
    }
    if (studies.exams.length >= STUDY_COUNT_LIMITS.maxExams) {
      if (typeof triggerToast === 'function') triggerToast(`Limite de ${STUDY_COUNT_LIMITS.maxExams} provas atingido.`);
      return false;
    }
    const validDate = /^\d{4}-\d{2}-\d{2}$/.test(String(dateKey || '').trim())
      ? String(dateKey).trim()
      : getTodayKey();
    const validTime = /^([01]\d|2[0-3]):[0-5]\d$/.test(String(time || '').trim())
      ? String(time).trim()
      : '';

    const newExam = {
      id: `exm_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      title: cleanTitle,
      subjectId: studies.subjects.some((s) => s.id === subjectId) ? subjectId : '',
      dateKey: validDate,
      time: validTime,
      note: String(note || '').trim().slice(0, STUDY_TEXT_LIMITS.examNote),
      completed: false,
      createdAt: Date.now()
    };

    mutateStudies((cur) => ({
      ...cur,
      exams: [newExam, ...cur.exams].sort((a, b) => a.dateKey.localeCompare(b.dateKey))
    }));
    if (typeof triggerToast === 'function') triggerToast('Prova agendada no calendário de estudos.');
    return true;
  };

  const toggleExamCompleted = (examId) => {
    mutateStudies((cur) => ({
      ...cur,
      exams: cur.exams.map((ex) => (ex.id === examId ? { ...ex, completed: !ex.completed } : ex))
    }));
  };

  const deleteExam = (examId) => {
    mutateStudies((cur) => ({
      ...cur,
      exams: cur.exams.filter((ex) => ex.id !== examId)
    }));
  };

  const addWeeklyBlock = ({ dayOfWeek, subjectId = '', startTime = '19:00', durationMinutes = 60, label = '' }) => {
    if (studies.weeklyBlocks.length >= STUDY_COUNT_LIMITS.maxWeeklyBlocks) {
      if (typeof triggerToast === 'function') {
        triggerToast(`Limite de ${STUDY_COUNT_LIMITS.maxWeeklyBlocks} blocos semanais atingido.`);
      }
      return false;
    }
    const dow = Number(dayOfWeek);
    const validDow = Number.isInteger(dow) && dow >= 0 && dow <= 6 ? dow : 1;
    const validTime = /^([01]\d|2[0-3]):[0-5]\d$/.test(String(startTime || '').trim())
      ? String(startTime).trim()
      : '19:00';
    const dur = Math.min(360, Math.max(10, Math.round(Number(durationMinutes) || 60)));

    const block = {
      id: `blk_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      dayOfWeek: validDow,
      subjectId: studies.subjects.some((s) => s.id === subjectId) ? subjectId : '',
      startTime: validTime,
      durationMinutes: dur,
      label: String(label || '').trim().slice(0, STUDY_TEXT_LIMITS.chapterOrTopic)
    };

    mutateStudies((cur) => ({
      ...cur,
      weeklyBlocks: [...cur.weeklyBlocks, block].sort((a, b) => a.startTime.localeCompare(b.startTime))
    }));
    if (typeof triggerToast === 'function') triggerToast('Bloco adicionado à grade semanal.');
    return true;
  };

  const deleteWeeklyBlock = (blockId) => {
    mutateStudies((cur) => ({
      ...cur,
      weeklyBlocks: cur.weeklyBlocks.filter((b) => b.id !== blockId)
    }));
  };

  // --- Etapa 6: Anotações (pastas, editor com formatação básica e busca) ---
  const createNoteFolder = (folderName) => {
    const clean = String(folderName || '').trim().slice(0, STUDY_TEXT_LIMITS.folderName);
    if (!clean) return false;
    if (studies.noteFolders.includes(clean)) return true;
    if (studies.noteFolders.length >= STUDY_COUNT_LIMITS.maxNoteFolders) {
      if (typeof triggerToast === 'function') {
        triggerToast(`Limite de ${STUDY_COUNT_LIMITS.maxNoteFolders} pastas atingido.`);
      }
      return false;
    }
    mutateStudies((cur) => ({
      ...cur,
      noteFolders: [...cur.noteFolders, clean]
    }));
    if (typeof triggerToast === 'function') triggerToast(`Pasta "${clean}" criada.`);
    return true;
  };

  const saveStudyNote = ({ id = '', folder = 'Geral', subjectId = '', title = '', body = '' }) => {
    const cleanTitle = String(title || '').trim().slice(0, STUDY_TEXT_LIMITS.noteTitle);
    const cleanBody = String(body || '').slice(0, STUDY_TEXT_LIMITS.noteBody);
    if (!cleanTitle && !cleanBody.trim()) {
      if (typeof triggerToast === 'function') triggerToast('Escreva um título ou conteúdo para salvar a nota.');
      return null;
    }
    const cleanFolder = String(folder || 'Geral').trim().slice(0, STUDY_TEXT_LIMITS.folderName) || 'Geral';
    const validSubjId = studies.subjects.some((s) => s.id === subjectId) ? subjectId : '';
    const now = Date.now();
    let savedId = id;

    if (!id && studies.notes.length >= STUDY_COUNT_LIMITS.maxNotes) {
      if (typeof triggerToast === 'function') {
        triggerToast(`Limite de ${STUDY_COUNT_LIMITS.maxNotes} anotações atingido.`);
      }
      return null;
    }

    mutateStudies((cur) => {
      const nextFolders = cur.noteFolders.includes(cleanFolder)
        ? cur.noteFolders
        : [...cur.noteFolders, cleanFolder].slice(0, STUDY_COUNT_LIMITS.maxNoteFolders);

      if (id && cur.notes.some((n) => n.id === id)) {
        return {
          ...cur,
          noteFolders: nextFolders,
          notes: cur.notes.map((n) =>
            n.id === id
              ? {
                  ...n,
                  folder: cleanFolder,
                  subjectId: validSubjId,
                  title: cleanTitle || n.title,
                  body: cleanBody,
                  updatedAt: now
                }
              : n
          )
        };
      }

      savedId = `snote_${now}_${Math.random().toString(36).slice(2, 6)}`;
      const created = {
        id: savedId,
        folder: cleanFolder,
        subjectId: validSubjId,
        title: cleanTitle || 'Nota sem título',
        body: cleanBody,
        pinned: false,
        createdAt: now,
        updatedAt: now
      };
      return {
        ...cur,
        noteFolders: nextFolders,
        notes: [created, ...cur.notes]
      };
    });

    if (typeof triggerToast === 'function') triggerToast('Anotação salva.');
    return savedId;
  };

  const togglePinStudyNote = (noteId) => {
    mutateStudies((cur) => ({
      ...cur,
      notes: cur.notes.map((n) => (n.id === noteId ? { ...n, pinned: !n.pinned } : n))
    }));
  };

  const deleteStudyNote = (noteId) => {
    mutateStudies((cur) => ({
      ...cur,
      notes: cur.notes.filter((n) => n.id !== noteId)
    }));
    if (typeof triggerToast === 'function') triggerToast('Anotação excluída.');
  };

  // --- Etapa 7: Flashcards e Revisão Espaçada (SM-2) ---
  const addFlashcard = ({ subjectId = '', front, back }) => {
    const cleanFront = String(front || '').trim().slice(0, STUDY_TEXT_LIMITS.flashcardFront);
    const cleanBack = String(back || '').trim().slice(0, STUDY_TEXT_LIMITS.flashcardBack);
    if (!cleanFront || !cleanBack) {
      if (typeof triggerToast === 'function') triggerToast('Preencha a frente e o verso do flashcard.');
      return false;
    }
    if (studies.flashcards.length >= STUDY_COUNT_LIMITS.maxFlashcards) {
      if (typeof triggerToast === 'function') {
        triggerToast(`Limite de ${STUDY_COUNT_LIMITS.maxFlashcards} flashcards atingido.`);
      }
      return false;
    }

    const todayKey = getTodayKey();
    const card = {
      id: `fc_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      subjectId: studies.subjects.some((s) => s.id === subjectId) ? subjectId : '',
      front: cleanFront,
      back: cleanBack,
      intervalDays: 0,
      easeFactor: 2.5,
      repetitions: 0,
      lapses: 0,
      learning: false,
      introducedDateKey: '',
      dueDateKey: todayKey,
      lastReviewedAt: null,
      createdAt: Date.now()
    };

    mutateStudies((cur) => ({
      ...cur,
      flashcards: [card, ...cur.flashcards]
    }));
    if (typeof triggerToast === 'function') triggerToast('Flashcard criado.');
    return true;
  };

  // rating: 'again' | 'hard' | 'good' | 'easy' (regras em studies/flashcardSrs.js)
  const reviewFlashcard = (cardId, rating) => {
    const todayKey = getTodayKey();
    const now = Date.now();
    mutateStudies((cur) => ({
      ...cur,
      flashcards: cur.flashcards.map((card) => (card.id === cardId ? reviewFlashcardState(card, rating, todayKey, now) : card))
    }));
  };

  // Edita frente, verso e matéria sem mexer no agendamento da revisão.
  const updateFlashcard = (cardId, { subjectId = '', front, back }) => {
    const cleanFront = String(front || '').trim().slice(0, STUDY_TEXT_LIMITS.flashcardFront);
    const cleanBack = String(back || '').trim().slice(0, STUDY_TEXT_LIMITS.flashcardBack);
    if (!cleanFront || !cleanBack) {
      if (typeof triggerToast === 'function') triggerToast('Preencha a frente e o verso do flashcard.');
      return false;
    }
    mutateStudies((cur) => ({
      ...cur,
      flashcards: cur.flashcards.map((card) =>
        card.id === cardId
          ? {
              ...card,
              front: cleanFront,
              back: cleanBack,
              subjectId: cur.subjects.some((sj) => sj.id === subjectId) ? subjectId : ''
            }
          : card
      )
    }));
    if (typeof triggerToast === 'function') triggerToast('Flashcard atualizado.');
    return true;
  };

  const setFlashcardNewPerDay = (value) => {
    const n = Math.max(0, Math.min(500, Math.round(Number(value)) || 0));
    mutateStudies((cur) => ({ ...cur, cardNewPerDay: n }));
  };

  const deleteFlashcard = (cardId) => {
    mutateStudies((cur) => ({
      ...cur,
      flashcards: cur.flashcards.filter((c) => c.id !== cardId)
    }));
    if (typeof triggerToast === 'function') triggerToast('Flashcard removido.');
  };

  // Tempo exibido em tempo real (ms)
  const displayMs = useMemo(() => {
    if (timer.mode === 'free') {
      const runningAdd = timer.status === 'running' && timer.startedAt ? Math.max(0, nowMs - Number(timer.startedAt)) : 0;
      return (timer.elapsedAccumulatedMs || 0) + runningAdd;
    }
    const phaseTotal = getPhaseDurationMs(timer, timer.phase);
    if (timer.status === 'running' && timer.endsAt) {
      return Math.max(0, Number(timer.endsAt) - nowMs);
    }
    if (timer.status === 'paused' && typeof timer.pausedRemainingMs === 'number') {
      return Math.max(0, timer.pausedRemainingMs);
    }
    return phaseTotal;
  }, [timer, nowMs]);

  const dashboardMetrics = useMemo(() => {
    const todayKey = getTodayKey();
    const todaySessions = studies.sessions.filter((s) => s.dateKey === todayKey);
    const todayMinutes =
      todaySessions.reduce((acc, s) => acc + (s.minutes || 0), 0) +
      (studies.dailyRollups?.[todayKey]?.minutes || 0);

    const goalMins = Math.max(1, studies.dailyGoalMinutes || 60);
    const goalPercent = Math.min(100, Math.round((todayMinutes / goalMins) * 100));

    const last7Days = [];
    const baseDt = parseLocalDateKey(todayKey) || new Date();
    for (let i = 6; i >= 0; i -= 1) {
      const d = new Date(baseDt.getFullYear(), baseDt.getMonth(), baseDt.getDate() - i);
      const key = formatIsoDateKey(d.getFullYear(), d.getMonth(), d.getDate());
      const mins =
        studies.sessions.filter((s) => s.dateKey === key).reduce((acc, s) => acc + (s.minutes || 0), 0) +
        (studies.dailyRollups?.[key]?.minutes || 0);
      last7Days.push({
        dateKey: key,
        label: ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'][d.getDay()],
        minutes: mins
      });
    }

    const weekMinutes = last7Days.reduce((acc, item) => acc + item.minutes, 0);

    let totalChapters = 0;
    let doneChapters = 0;
    let totalTopics = 0;
    let doneTopics = 0;
    studies.subjects.forEach((subj) => {
      (subj.chapters || []).forEach((ch) => {
        totalChapters += 1;
        if (ch.completed) doneChapters += 1;
        (ch.topics || []).forEach((tp) => {
          totalTopics += 1;
          if (tp.completed) doneTopics += 1;
        });
      });
    });

    const dueFlashcardsCount = getReviewQueueInfo(studies.flashcards, {
      todayKey,
      newPerDay: studies.cardNewPerDay
    }).queue.length;
    const upcomingExams = studies.exams
      .filter((ex) => !ex.completed && ex.dateKey >= todayKey)
      .sort((a, b) => a.dateKey.localeCompare(b.dateKey));

    const selectedSubject =
      studies.subjects.find((s) => s.id === timer.selectedSubjectId) || studies.subjects[0] || null;

    return {
      todayKey,
      todayMinutes,
      todaySessionsCount: todaySessions.length + (studies.dailyRollups?.[todayKey]?.sessionCount || 0),
      goalMinutes: goalMins,
      goalPercent,
      habitCompletedToday: todayMinutes >= goalMins,
      // Um dia inteiro sem cumprir a meta zera a ofensiva.
      streakCount: [todayKey, getYesterdayKey(todayKey)].includes(studies.lastQualifiedDateKey) ? studies.streakCount || 0 : 0,
      weekMinutes,
      last7Days,
      subjectsCount: studies.subjects.length,
      activeSubjectsCount: studies.subjects.filter((s) => s.status === 'active').length,
      totalChapters,
      doneChapters,
      totalTopics,
      doneTopics,
      dueFlashcardsCount,
      upcomingExamsCount: upcomingExams.length,
      nextExam: upcomingExams[0] || null,
      notesCount: studies.notes.length,
      flashcardsCount: studies.flashcards.length,
      selectedSubject
    };
  }, [studies, timer.selectedSubjectId]);

  return {
    studies,
    timer,
    displayMs,
    dashboardMetrics,
    studyTodos,
    addSubject,
    updateSubject,
    editSubject,
    renameChapterOrTopic,
    updateExam,
    updateWeeklyBlock,
    renameNoteFolder,
    deleteSubject,
    addChapter,
    toggleChapter,
    deleteChapter,
    addTopic,
    toggleTopic,
    deleteTopic,
    setTimerSubject,
    setTimerMode,
    setTimerPhase,
    updateTimerConfig,
    startTimer,
    pauseTimer,
    resetTimer,
    finishAndSaveSession,
    addStudyTask,
    deleteStudyTask,
    setStudyGoals,
    updateStudyTask,
    updateSession,
    deleteSession,
    addExam,
    toggleExamCompleted,
    deleteExam,
    addWeeklyBlock,
    deleteWeeklyBlock,
    createNoteFolder,
    saveStudyNote,
    togglePinStudyNote,
    deleteStudyNote,
    addFlashcard,
    reviewFlashcard,
    updateFlashcard,
    setFlashcardNewPerDay,
    deleteFlashcard
  };
}
