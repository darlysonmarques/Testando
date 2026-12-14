import { getTodayKey } from '../utils/dates.js';
import {
  STUDY_COUNT_LIMITS,
  STUDY_PRIORITY_META,
  STUDY_STATUS_META,
  STUDY_SUBJECT_COLORS,
  STUDY_SUBJECT_ICONS,
  STUDY_TEXT_LIMITS,
  STUDY_TIME_LIMITS
} from './studyLimits.js';

export const DEFAULT_STUDIES_TIMER = {
  mode: 'pomodoro', // 'pomodoro' | 'free'
  phase: 'focus', // 'focus' | 'shortBreak' | 'longBreak'
  status: 'idle', // 'idle' | 'running' | 'paused'
  selectedSubjectId: '',
  focusMinutes: 25,
  shortBreakMinutes: 5,
  longBreakMinutes: 15,
  cyclesBeforeLongBreak: 4,
  completedFocusCycles: 0,
  startedAt: null,
  endsAt: null,
  pausedRemainingMs: null,
  elapsedAccumulatedMs: 0
};

export const DEFAULT_STUDIES_STATE = {
  version: 2,
  dailyGoalMinutes: 60,
  streakCount: 0,
  lastQualifiedDateKey: '',
  subjects: [],
  sessions: [],
  dailyRollups: {}, // { [dateKey]: { minutes: number, sessionCount: number } }
  exams: [],        // { id, title, subjectId, dateKey, time, note, completed }
  weeklyBlocks: [], // { id, dayOfWeek, subjectId, startTime, durationMinutes, label }
  noteFolders: ['Geral'],
  notes: [],        // { id, folder, subjectId, title, body, updatedAt, createdAt }
  flashcards: [],   // { id, subjectId, front, back, intervalDays, easeFactor, repetitions, lapses, dueDateKey, lastReviewedAt, createdAt }
  mockResults: [],  // { id, subjectId, title, totalQuestions, correctQuestions, dateKey, createdAt }
  reviewStats: { totalReviews: 0, correctReviews: 0 },
  timer: { ...DEFAULT_STUDIES_TIMER }
};

const clampNum = (val, min, max, fallback) => {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, Math.round(n)));
};

const clampFloat = (val, min, max, fallback) => {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, Number(n.toFixed(2))));
};

const cleanStr = (val, maxLen, fallback = '') => {
  if (typeof val !== 'string') return fallback;
  return val.trim().slice(0, maxLen);
};

export function normalizeTopicItem(raw, idx = 0) {
  const obj = raw && typeof raw === 'object' ? raw : {};
  const title = cleanStr(obj.title || obj.name || '', STUDY_TEXT_LIMITS.chapterOrTopic);
  if (!title) return null;
  return {
    id: cleanStr(obj.id || `top_${idx}_${Date.now().toString(36)}`, 40) || `top_${idx}`,
    title,
    completed: Boolean(obj.completed)
  };
}

export function normalizeChapterItem(raw, idx = 0) {
  const obj = raw && typeof raw === 'object' ? raw : {};
  const title = cleanStr(obj.title || obj.name || '', STUDY_TEXT_LIMITS.chapterOrTopic);
  if (!title) return null;
  const topics = (Array.isArray(obj.topics) ? obj.topics : [])
    .map((t, tIdx) => normalizeTopicItem(t, tIdx))
    .filter(Boolean)
    .slice(0, STUDY_COUNT_LIMITS.maxTopicsPerChapter);
  return {
    id: cleanStr(obj.id || `cap_${idx}_${Date.now().toString(36)}`, 40) || `cap_${idx}`,
    title,
    completed: Boolean(obj.completed),
    topics
  };
}

export function normalizeSubjectItem(raw, idx = 0) {
  const obj = raw && typeof raw === 'object' ? raw : {};
  const name = cleanStr(obj.name || obj.title || '', STUDY_TEXT_LIMITS.subjectName);
  if (!name) return null;
  const status = Object.prototype.hasOwnProperty.call(STUDY_STATUS_META, obj.status) ? obj.status : 'active';
  const priority = Object.prototype.hasOwnProperty.call(STUDY_PRIORITY_META, obj.priority) ? obj.priority : 'medium';
  const color = STUDY_SUBJECT_COLORS.includes(obj.color) ? obj.color : STUDY_SUBJECT_COLORS[idx % STUDY_SUBJECT_COLORS.length];
  const icon = STUDY_SUBJECT_ICONS.includes(obj.icon) ? obj.icon : STUDY_SUBJECT_ICONS[idx % STUDY_SUBJECT_ICONS.length];
  const chapters = (Array.isArray(obj.chapters) ? obj.chapters : [])
    .map((c, cIdx) => normalizeChapterItem(c, cIdx))
    .filter(Boolean)
    .slice(0, STUDY_COUNT_LIMITS.maxChaptersPerSubject);

  return {
    id: cleanStr(obj.id || `subj_${idx}_${Date.now().toString(36)}`, 40) || `subj_${idx}`,
    name,
    color,
    icon,
    status,
    priority,
    chapters,
    createdAt: Number.isFinite(Number(obj.createdAt)) ? Number(obj.createdAt) : Date.now()
  };
}

export function normalizeSessionItem(raw, idx = 0) {
  const obj = raw && typeof raw === 'object' ? raw : {};
  const minutes = clampNum(obj.minutes, STUDY_TIME_LIMITS.sessionMinMinutes, STUDY_TIME_LIMITS.sessionMaxMinutes, 0);
  if (!minutes) return null;
  const dateKey = typeof obj.dateKey === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(obj.dateKey)
    ? obj.dateKey
    : getTodayKey();
  return {
    id: cleanStr(obj.id || `ses_${idx}_${Date.now().toString(36)}`, 48) || `ses_${idx}`,
    subjectId: cleanStr(obj.subjectId || '', 40),
    subjectName: cleanStr(obj.subjectName || 'Geral', STUDY_TEXT_LIMITS.subjectName) || 'Geral',
    mode: obj.mode === 'free' ? 'free' : 'pomodoro',
    minutes,
    dateKey,
    completedAt: Number.isFinite(Number(obj.completedAt)) ? Number(obj.completedAt) : Date.now()
  };
}

export function normalizeExamItem(raw, idx = 0) {
  const obj = raw && typeof raw === 'object' ? raw : {};
  const title = cleanStr(obj.title || '', STUDY_TEXT_LIMITS.examTitle);
  if (!title) return null;
  const dateKey = typeof obj.dateKey === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(obj.dateKey)
    ? obj.dateKey
    : getTodayKey();
  const time = typeof obj.time === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(obj.time.trim())
    ? obj.time.trim()
    : '';
  return {
    id: cleanStr(obj.id || `exm_${idx}_${Date.now().toString(36)}`, 48) || `exm_${idx}`,
    title,
    subjectId: cleanStr(obj.subjectId || '', 40),
    dateKey,
    time,
    note: cleanStr(obj.note || '', STUDY_TEXT_LIMITS.examNote),
    completed: Boolean(obj.completed),
    createdAt: Number.isFinite(Number(obj.createdAt)) ? Number(obj.createdAt) : Date.now()
  };
}

export function normalizeWeeklyBlockItem(raw, idx = 0) {
  const obj = raw && typeof raw === 'object' ? raw : {};
  const dow = Number(obj.dayOfWeek);
  const dayOfWeek = Number.isInteger(dow) && dow >= 0 && dow <= 6 ? dow : 1;
  const startTime = typeof obj.startTime === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(obj.startTime.trim())
    ? obj.startTime.trim()
    : '19:00';
  return {
    id: cleanStr(obj.id || `blk_${idx}_${Date.now().toString(36)}`, 48) || `blk_${idx}`,
    dayOfWeek,
    subjectId: cleanStr(obj.subjectId || '', 40),
    startTime,
    durationMinutes: clampNum(obj.durationMinutes, 10, 360, 60),
    label: cleanStr(obj.label || '', STUDY_TEXT_LIMITS.chapterOrTopic)
  };
}

export function normalizeStudyNoteItem(raw, idx = 0) {
  const obj = raw && typeof raw === 'object' ? raw : {};
  const title = cleanStr(obj.title || '', STUDY_TEXT_LIMITS.noteTitle);
  const body = typeof obj.body === 'string' ? obj.body.slice(0, STUDY_TEXT_LIMITS.noteBody) : '';
  if (!title && !body.trim()) return null;
  const folder = cleanStr(obj.folder || 'Geral', STUDY_TEXT_LIMITS.folderName) || 'Geral';
  const now = Date.now();
  return {
    id: cleanStr(obj.id || `snote_${idx}_${now.toString(36)}`, 48) || `snote_${idx}`,
    folder,
    subjectId: cleanStr(obj.subjectId || '', 40),
    title: title || 'Nota sem título',
    body,
    createdAt: Number.isFinite(Number(obj.createdAt)) ? Number(obj.createdAt) : now,
    updatedAt: Number.isFinite(Number(obj.updatedAt)) ? Number(obj.updatedAt) : now
  };
}

export function normalizeFlashcardItem(raw, idx = 0) {
  const obj = raw && typeof raw === 'object' ? raw : {};
  const front = cleanStr(obj.front || '', STUDY_TEXT_LIMITS.flashcardFront);
  const back = cleanStr(obj.back || '', STUDY_TEXT_LIMITS.flashcardBack);
  if (!front || !back) return null;
  const todayKey = getTodayKey();
  const dueDateKey = typeof obj.dueDateKey === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(obj.dueDateKey)
    ? obj.dueDateKey
    : todayKey;
  return {
    id: cleanStr(obj.id || `fc_${idx}_${Date.now().toString(36)}`, 48) || `fc_${idx}`,
    subjectId: cleanStr(obj.subjectId || '', 40),
    front,
    back,
    intervalDays: clampNum(obj.intervalDays, 0, 3650, 0),
    easeFactor: clampFloat(obj.easeFactor, 1.3, 3.5, 2.5),
    repetitions: clampNum(obj.repetitions, 0, 500, 0),
    lapses: clampNum(obj.lapses, 0, 500, 0),
    dueDateKey,
    lastReviewedAt: Number.isFinite(Number(obj.lastReviewedAt)) ? Number(obj.lastReviewedAt) : null,
    createdAt: Number.isFinite(Number(obj.createdAt)) ? Number(obj.createdAt) : Date.now()
  };
}


export function normalizeMockResultItem(raw, idx = 0) {
  const obj = raw && typeof raw === 'object' ? raw : {};
  const title = cleanStr(obj.title || '', STUDY_TEXT_LIMITS.mockTitle);
  if (!title) return null;
  const totalQuestions = clampNum(obj.totalQuestions, 1, 500, 10);
  const correctQuestions = clampNum(obj.correctQuestions, 0, totalQuestions, 0);
  const dateKey = typeof obj.dateKey === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(obj.dateKey)
    ? obj.dateKey
    : getTodayKey();
  return {
    id: cleanStr(obj.id || `mock_${idx}_${Date.now().toString(36)}`, 48) || `mock_${idx}`,
    subjectId: cleanStr(obj.subjectId || '', 40),
    title,
    totalQuestions,
    correctQuestions,
    dateKey,
    createdAt: Number.isFinite(Number(obj.createdAt)) ? Number(obj.createdAt) : Date.now()
  };
}

export function normalizeStudiesState(raw) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const subjects = (Array.isArray(src.subjects) ? src.subjects : [])
    .map((s, idx) => normalizeSubjectItem(s, idx))
    .filter(Boolean)
    .slice(0, STUDY_COUNT_LIMITS.maxSubjects);

  const validIds = new Set(subjects.map((s) => s.id));
  const sessions = (Array.isArray(src.sessions) ? src.sessions : [])
    .map((ses, idx) => normalizeSessionItem(ses, idx))
    .filter(Boolean)
    .slice(0, STUDY_COUNT_LIMITS.maxRecentSessions);

  const rollups = {};
  if (src.dailyRollups && typeof src.dailyRollups === 'object') {
    Object.entries(src.dailyRollups).forEach(([dk, val]) => {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(dk) || !val || typeof val !== 'object') return;
      const mins = clampNum(val.minutes, 0, 1440, 0);
      const cnt = clampNum(val.sessionCount, 0, 200, 0);
      if (mins > 0 || cnt > 0) {
        rollups[dk] = { minutes: mins, sessionCount: cnt };
      }
    });
  }

  const exams = (Array.isArray(src.exams) ? src.exams : [])
    .map((ex, idx) => normalizeExamItem(ex, idx))
    .filter(Boolean)
    .slice(0, STUDY_COUNT_LIMITS.maxExams);

  const weeklyBlocks = (Array.isArray(src.weeklyBlocks) ? src.weeklyBlocks : [])
    .map((blk, idx) => normalizeWeeklyBlockItem(blk, idx))
    .filter(Boolean)
    .slice(0, STUDY_COUNT_LIMITS.maxWeeklyBlocks);

  const notes = (Array.isArray(src.notes) ? src.notes : [])
    .map((nt, idx) => normalizeStudyNoteItem(nt, idx))
    .filter(Boolean)
    .slice(0, STUDY_COUNT_LIMITS.maxNotes);

  const folderSet = new Set(['Geral']);
  (Array.isArray(src.noteFolders) ? src.noteFolders : []).forEach((fn) => {
    const clean = cleanStr(fn, STUDY_TEXT_LIMITS.folderName);
    if (clean && folderSet.size < STUDY_COUNT_LIMITS.maxNoteFolders) {
      folderSet.add(clean);
    }
  });
  notes.forEach((nt) => {
    if (nt.folder && folderSet.size < STUDY_COUNT_LIMITS.maxNoteFolders) {
      folderSet.add(nt.folder);
    }
  });

  const flashcards = (Array.isArray(src.flashcards) ? src.flashcards : [])
    .map((fc, idx) => normalizeFlashcardItem(fc, idx))
    .filter(Boolean)
    .slice(0, STUDY_COUNT_LIMITS.maxFlashcards);

  const mockResults = (Array.isArray(src.mockResults) ? src.mockResults : [])
    .map((m, idx) => normalizeMockResultItem(m, idx))
    .filter(Boolean)
    .slice(0, STUDY_COUNT_LIMITS.maxMockResults);

  const rawStats = src.reviewStats && typeof src.reviewStats === 'object' ? src.reviewStats : {};
  const totalReviews = clampNum(rawStats.totalReviews, 0, 100000, 0);
  const correctReviews = clampNum(rawStats.correctReviews, 0, totalReviews, 0);

  const rawTimer = src.timer && typeof src.timer === 'object' ? src.timer : {};
  const mode = rawTimer.mode === 'free' ? 'free' : 'pomodoro';
  const phase = ['focus', 'shortBreak', 'longBreak'].includes(rawTimer.phase) ? rawTimer.phase : 'focus';
  const status = ['idle', 'running', 'paused'].includes(rawTimer.status) ? rawTimer.status : 'idle';
  const selectedSubjectId =
    rawTimer.selectedSubjectId && validIds.has(rawTimer.selectedSubjectId)
      ? rawTimer.selectedSubjectId
      : (subjects[0]?.id || '');

  const timer = {
    mode,
    phase,
    status,
    selectedSubjectId,
    focusMinutes: clampNum(rawTimer.focusMinutes, STUDY_TIME_LIMITS.focusMin, STUDY_TIME_LIMITS.focusMax, 25),
    shortBreakMinutes: clampNum(rawTimer.shortBreakMinutes, STUDY_TIME_LIMITS.shortBreakMin, STUDY_TIME_LIMITS.shortBreakMax, 5),
    longBreakMinutes: clampNum(rawTimer.longBreakMinutes, STUDY_TIME_LIMITS.longBreakMin, STUDY_TIME_LIMITS.longBreakMax, 15),
    cyclesBeforeLongBreak: clampNum(rawTimer.cyclesBeforeLongBreak, 2, 8, 4),
    completedFocusCycles: clampNum(rawTimer.completedFocusCycles, 0, 100, 0),
    startedAt: typeof rawTimer.startedAt === 'number' && Number.isFinite(rawTimer.startedAt) ? rawTimer.startedAt : null,
    endsAt: typeof rawTimer.endsAt === 'number' && Number.isFinite(rawTimer.endsAt) ? rawTimer.endsAt : null,
    pausedRemainingMs:
      typeof rawTimer.pausedRemainingMs === 'number' && Number.isFinite(rawTimer.pausedRemainingMs)
        ? Math.max(0, rawTimer.pausedRemainingMs)
        : null,
    elapsedAccumulatedMs:
      typeof rawTimer.elapsedAccumulatedMs === 'number' && Number.isFinite(rawTimer.elapsedAccumulatedMs)
        ? Math.max(0, rawTimer.elapsedAccumulatedMs)
        : 0
  };

  return {
    version: 2,
    dailyGoalMinutes: clampNum(src.dailyGoalMinutes, STUDY_TIME_LIMITS.dailyGoalMinMinutes, STUDY_TIME_LIMITS.dailyGoalMaxMinutes, 60),
    streakCount: clampNum(src.streakCount, 0, 3650, 0),
    lastQualifiedDateKey:
      typeof src.lastQualifiedDateKey === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(src.lastQualifiedDateKey)
        ? src.lastQualifiedDateKey
        : '',
    subjects,
    sessions,
    dailyRollups: rollups,
    exams,
    weeklyBlocks,
    noteFolders: Array.from(folderSet),
    notes,
    flashcards,
    mockResults,
    reviewStats: { totalReviews, correctReviews },
    timer
  };
}
