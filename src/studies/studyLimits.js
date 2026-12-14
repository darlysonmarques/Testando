export const STUDY_TEXT_LIMITS = {
  subjectName: 30,
  chapterOrTopic: 60,
  noteTitle: 60,
  noteBody: 5000,
  flashcardFront: 200,
  flashcardBack: 500,
  taskTitle: 80,
  folderName: 24,
  examTitle: 60,
  examNote: 160
};

export const STUDY_COUNT_LIMITS = {
  maxSubjects: 30,
  maxChaptersPerSubject: 40,
  maxTopicsPerChapter: 80,
  maxNotes: 300,
  maxNoteFolders: 30,
  maxFlashcards: 1000,
  maxExams: 60,
  maxWeeklyBlocks: 42,
  maxRecentSessions: 120
};

export const STUDY_TIME_LIMITS = {
  focusMin: 1,
  focusMax: 180,
  shortBreakMin: 1,
  shortBreakMax: 30,
  longBreakMin: 5,
  longBreakMax: 60,
  sessionMinMinutes: 1,
  sessionMaxMinutes: 720, // 12 hours
  dailyGoalMinMinutes: 10,
  dailyGoalMaxMinutes: 720
};

export const STUDY_SUBJECT_COLORS = [
  '#10B981', // emerald
  '#38BDF8', // sky
  '#A78BFA', // violet
  '#F59E0B', // amber
  '#F43F5E', // rose
  '#2DD4BF', // teal
  '#FB923C'  // orange
];

export const STUDY_SUBJECT_ICONS = [
  'book',
  'code',
  'cpu',
  'flask',
  'globe',
  'layers',
  'pen'
];

export const STUDY_STATUS_META = {
  active: { id: 'active', label: 'Ativa', badgeClass: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30' },
  paused: { id: 'paused', label: 'Pausada', badgeClass: 'bg-amber-500/15 text-amber-300 border-amber-500/30' },
  completed: { id: 'completed', label: 'Concluída', badgeClass: 'bg-sky-500/15 text-sky-300 border-sky-500/30' }
};

export const STUDY_PRIORITY_META = {
  high: { id: 'high', label: 'Alta', rank: 3, badgeClass: 'bg-rose-500/15 text-rose-300 border-rose-500/30' },
  medium: { id: 'medium', label: 'Média', rank: 2, badgeClass: 'bg-amber-500/15 text-amber-300 border-amber-500/30' },
  low: { id: 'low', label: 'Baixa', rank: 1, badgeClass: 'bg-zinc-800 text-zinc-300 border-zinc-700' }
};

export const STUDY_WEEKDAYS = [
  { id: 1, short: 'Seg', full: 'Segunda' },
  { id: 2, short: 'Ter', full: 'Terça' },
  { id: 3, short: 'Qua', full: 'Quarta' },
  { id: 4, short: 'Qui', full: 'Quinta' },
  { id: 5, short: 'Sex', full: 'Sexta' },
  { id: 6, short: 'Sáb', full: 'Sábado' },
  { id: 0, short: 'Dom', full: 'Domingo' }
];

export const STUDY_ICON_LABELS = {
  book: 'Livro',
  code: 'Código',
  cpu: 'Hardware / Redes',
  flask: 'Ciências / Lab',
  globe: 'Geografia / Idiomas',
  layers: 'Blocos / Revisão',
  pen: 'Redação / Resumo'
};

export const STUDY_COMMON_TEMPLATES = [
  { id: 'math', name: 'Matemática', color: '#38BDF8', icon: 'book', priority: 'high' },
  { id: 'portuguese', name: 'Português', color: '#F59E0B', icon: 'pen', priority: 'high' },
  { id: 'networks', name: 'Redes de Computadores', color: '#10B981', icon: 'cpu', priority: 'high' },
  { id: 'programming', name: 'Programação', color: '#A78BFA', icon: 'code', priority: 'high' },
  { id: 'physics', name: 'Física', color: '#2DD4BF', icon: 'flask', priority: 'medium' },
  { id: 'chemistry', name: 'Química', color: '#F43F5E', icon: 'flask', priority: 'medium' },
  { id: 'history', name: 'História', color: '#FB923C', icon: 'book', priority: 'medium' },
  { id: 'geography', name: 'Geografia', color: '#38BDF8', icon: 'globe', priority: 'medium' },
  { id: 'biology', name: 'Biologia', color: '#10B981', icon: 'layers', priority: 'medium' },
  { id: 'english', name: 'Inglês', color: '#A78BFA', icon: 'globe', priority: 'low' }
];
