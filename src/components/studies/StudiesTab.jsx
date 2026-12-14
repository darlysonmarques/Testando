import { useMemo, useRef, useState } from 'react';
import {
  Bold,
  BookOpen,
  Calendar,
  CheckCircle2,
  Circle,
  Clock,
  FileText,
  Flame,
  FolderPlus,
  Italic,
  Layers,
  List,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Save,
  Search,
  Target,
  Trash2
} from 'lucide-react';
import { getTodayKey } from '../../utils/dates.js';
import {
  STUDY_COUNT_LIMITS,
  STUDY_PRIORITY_META,
  STUDY_STATUS_META,
  STUDY_SUBJECT_COLORS,
  STUDY_SUBJECT_ICONS,
  STUDY_TEXT_LIMITS,
  STUDY_TIME_LIMITS,
  STUDY_WEEKDAYS
} from '../../studies/studyLimits.js';

const formatClockFromMs = (ms) => {
  const safeSec = Math.max(0, Math.floor((Number(ms) || 0) / 1000));
  const hrs = Math.floor(safeSec / 3600);
  const mins = Math.floor((safeSec % 3600) / 60);
  const secs = safeSec % 60;
  if (hrs > 0) {
    return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
};

const renderFormattedNoteBody = (rawText) => {
  const lines = String(rawText || '').split('\n');
  return lines.map((line, idx) => {
    const trimmed = line.trim();
    if (trimmed.startsWith('## ')) {
      return (
        <h4 key={idx} className="text-xs font-extrabold text-emerald-300 pt-1">
          {trimmed.slice(3)}
        </h4>
      );
    }
    if (trimmed.startsWith('- ')) {
      return (
        <div key={idx} className="flex items-start gap-1.5 text-xs text-zinc-200 pl-1">
          <span className="text-emerald-400 font-bold">•</span>
          <span className="leading-relaxed break-words">{trimmed.slice(2)}</span>
        </div>
      );
    }
    const parts = line.split(/(\*\*[^*]+\*\*|_[^_]+_)/g);
    return (
      <p key={idx} className="text-xs text-zinc-200 leading-relaxed break-words min-h-[1rem]">
        {parts.map((part, pIdx) => {
          if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
            return <strong key={pIdx} className="font-extrabold text-zinc-50">{part.slice(2, -2)}</strong>;
          }
          if (part.startsWith('_') && part.endsWith('_') && part.length > 2) {
            return <em key={pIdx} className="italic text-sky-200">{part.slice(1, -1)}</em>;
          }
          return <span key={pIdx}>{part}</span>;
        })}
      </p>
    );
  });
};

export default function StudiesTab({ studiesApi, onToggleTodo, onOpenCalendar }) {
  const {
    studies,
    timer,
    displayMs,
    dashboardMetrics,
    studyTodos,
    addSubject,
    updateSubject,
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
    addExam,
    toggleExamCompleted,
    deleteExam,
    addWeeklyBlock,
    deleteWeeklyBlock,
    createNoteFolder,
    saveStudyNote,
    deleteStudyNote,
    addFlashcard,
    reviewFlashcard,
    deleteFlashcard,
    deleteSession,
    addMockResult,
    deleteMockResult
  } = studiesApi;

  const [section, setSection] = useState('overview'); // 'overview' | 'timer' | 'subjects' | 'plan' | 'notes' | 'cards'

  // Etapa 2: Matérias
  const [newSubjName, setNewSubjName] = useState('');
  const [newSubjColor, setNewSubjColor] = useState(STUDY_SUBJECT_COLORS[0]);
  const [newSubjIcon, setNewSubjIcon] = useState(STUDY_SUBJECT_ICONS[0]);
  const [newSubjPriority, setNewSubjPriority] = useState('medium');
  const [statusFilter, setStatusFilter] = useState('all');
  const [chapterDrafts, setChapterDrafts] = useState({});
  const [topicDrafts, setTopicDrafts] = useState({});
  const [expandedSubjectId, setExpandedSubjectId] = useState('');

  // Etapa 3: Manual
  const [manualMinutes, setManualMinutes] = useState('30');
  const [manualSubjectId, setManualSubjectId] = useState('');

  // Etapa 5: Planejamento (Tarefas, Provas e Semana)
  const [planSubTab, setPlanSubTab] = useState('tasks'); // 'tasks' | 'exams' | 'week'
  const [taskTitleDraft, setTaskTitleDraft] = useState('');
  const [taskSubjectDraft, setTaskSubjectDraft] = useState('');
  const [taskDateDraft, setTaskDateDraft] = useState(() => getTodayKey());
  const [taskRepeatDraft, setTaskRepeatDraft] = useState('none');
  const [taskPriorityDraft, setTaskPriorityDraft] = useState('high');

  const [examTitleDraft, setExamTitleDraft] = useState('');
  const [examSubjectDraft, setExamSubjectDraft] = useState('');
  const [examDateDraft, setExamDateDraft] = useState(() => getTodayKey());
  const [examTimeDraft, setExamTimeDraft] = useState('08:00');
  const [examNoteDraft, setExamNoteDraft] = useState('');

  const [blockDayDraft, setBlockDayDraft] = useState(1);
  const [blockSubjectDraft, setBlockSubjectDraft] = useState('');
  const [blockStartDraft, setBlockStartDraft] = useState('19:00');
  const [blockDurationDraft, setBlockDurationDraft] = useState('60');
  const [blockLabelDraft, setBlockLabelDraft] = useState('');

  // Etapa 6: Anotações
  const [selectedFolder, setSelectedFolder] = useState('all');
  const [noteSearch, setNoteSearch] = useState('');
  const [newFolderDraft, setNewFolderDraft] = useState('');
  const [editingNoteId, setEditingNoteId] = useState('');
  const [noteTitleDraft, setNoteTitleDraft] = useState('');
  const [noteFolderDraft, setNoteFolderDraft] = useState('Geral');
  const [noteSubjectDraft, setNoteSubjectDraft] = useState('');
  const [noteBodyDraft, setNoteBodyDraft] = useState('');
  const [notePreviewMode, setNotePreviewMode] = useState(false);
  const noteTextareaRef = useRef(null);

  // Etapa 8 & 9: Estatísticas, Histórico, Simulados e Revisão
  const [statsSubTab, setStatsSubTab] = useState('analytics'); // 'analytics' | 'history' | 'mocks' | 'queue'
  const [historySubjectFilter, setHistorySubjectFilter] = useState('all');
  const [mockTitleDraft, setMockTitleDraft] = useState('');
  const [mockSubjectDraft, setMockSubjectDraft] = useState('');
  const [mockTotalDraft, setMockTotalDraft] = useState('20');
  const [mockCorrectDraft, setMockCorrectDraft] = useState('15');
  const [mockDateDraft, setMockDateDraft] = useState(() => getTodayKey());

  // Etapa 7: Flashcards & Revisão Espaçada
  const [cardsMode, setCardsMode] = useState('review'); // 'review' | 'manage'
  const [cardSubjectFilter, setCardSubjectFilter] = useState('all');
  const [cardFrontDraft, setCardFrontDraft] = useState('');
  const [cardBackDraft, setCardBackDraft] = useState('');
  const [cardSubjectDraft, setCardSubjectDraft] = useState('');
  const [flippedCardId, setFlippedCardId] = useState('');

  const subjectMap = useMemo(() => {
    const map = {};
    (studies.subjects || []).forEach((s) => {
      map[s.id] = s;
    });
    return map;
  }, [studies.subjects]);

  const filteredSubjects = useMemo(() => {
    const list = Array.isArray(studies.subjects) ? studies.subjects : [];
    const base = statusFilter === 'all' ? list : list.filter((s) => s.status === statusFilter);
    return [...base].sort((a, b) => (STUDY_PRIORITY_META[b.priority]?.rank || 2) - (STUDY_PRIORITY_META[a.priority]?.rank || 2));
  }, [studies.subjects, statusFilter]);

  const maxBarMinutes = useMemo(() => {
    const vals = dashboardMetrics.last7Days.map((d) => d.minutes);
    return Math.max(dashboardMetrics.goalMinutes || 60, ...vals, 15);
  }, [dashboardMetrics]);

  const filteredNotes = useMemo(() => {
    const q = noteSearch.trim().toLowerCase();
    return (studies.notes || []).filter((n) => {
      if (selectedFolder !== 'all' && n.folder !== selectedFolder) return false;
      if (!q) return true;
      return (
        n.title.toLowerCase().includes(q) ||
        n.body.toLowerCase().includes(q) ||
        n.folder.toLowerCase().includes(q)
      );
    });
  }, [studies.notes, selectedFolder, noteSearch]);

  const todayKey = getTodayKey();
  const dueCardsQueue = useMemo(() => {
    return (studies.flashcards || []).filter((c) => {
      if (cardSubjectFilter !== 'all' && c.subjectId !== cardSubjectFilter) return false;
      return (c.dueDateKey || todayKey) <= todayKey;
    });
  }, [studies.flashcards, cardSubjectFilter, todayKey]);

  const filteredAllCards = useMemo(() => {
    return (studies.flashcards || []).filter((c) =>
      cardSubjectFilter === 'all' ? true : c.subjectId === cardSubjectFilter
    );
  }, [studies.flashcards, cardSubjectFilter]);

  const handleCreateSubject = (e) => {
    e.preventDefault();
    const ok = addSubject({
      name: newSubjName,
      color: newSubjColor,
      icon: newSubjIcon,
      priority: newSubjPriority,
      status: 'active'
    });
    if (ok) setNewSubjName('');
  };

  const applyNoteSnippet = (prefix, suffix = '') => {
    const el = noteTextareaRef.current;
    if (!el) {
      setNoteBodyDraft((prev) => `${prev}${prefix}texto${suffix}`.slice(0, STUDY_TEXT_LIMITS.noteBody));
      return;
    }
    const start = el.selectionStart || 0;
    const end = el.selectionEnd || 0;
    const selected = noteBodyDraft.slice(start, end) || 'texto';
    const next = (noteBodyDraft.slice(0, start) + prefix + selected + suffix + noteBodyDraft.slice(end)).slice(
      0,
      STUDY_TEXT_LIMITS.noteBody
    );
    setNoteBodyDraft(next);
  };

  const startEditingNote = (note) => {
    setEditingNoteId(note.id);
    setNoteTitleDraft(note.title);
    setNoteFolderDraft(note.folder || 'Geral');
    setNoteSubjectDraft(note.subjectId || '');
    setNoteBodyDraft(note.body || '');
    setNotePreviewMode(false);
  };

  const resetNoteEditor = () => {
    setEditingNoteId('');
    setNoteTitleDraft('');
    setNoteFolderDraft(selectedFolder !== 'all' ? selectedFolder : 'Geral');
    setNoteSubjectDraft('');
    setNoteBodyDraft('');
    setNotePreviewMode(false);
  };

  const pillClass = (active) =>
    'h-9 px-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition truncate min-w-0 ' +
    (active ? 'bg-emerald-400 text-zinc-950 shadow-sm' : 'text-zinc-400 hover:text-zinc-200');

  return (
    <div className="space-y-4 min-w-0">
      {/* Navegação interna de Estudos (Etapas 2 a 10) */}
      <div className="grid grid-cols-3 gap-1.5 bg-zinc-950 p-1 rounded-2xl border border-zinc-800/80">
        {[
          { id: 'overview', label: 'Painel' },
          { id: 'timer', label: 'Cronômetro' },
          { id: 'subjects', label: 'Matérias' },
          { id: 'plan', label: 'Plano' },
          { id: 'notes', label: 'Notas' },
          { id: 'cards', label: `Cards${dashboardMetrics.dueFlashcardsCount > 0 ? ` (${dashboardMetrics.dueFlashcardsCount})` : ''}` },
          { id: 'stats', label: 'Métricas' }
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setSection(tab.id)}
            className={pillClass(section === tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* ETAPA 4: PAINEL PRINCIPAL */}
      {section === 'overview' && (
        <div className="space-y-3.5 min-w-0">
          <section className="bg-zinc-900/80 border border-zinc-800/90 rounded-3xl p-4 space-y-3 min-w-0">
            <div className="flex items-start justify-between gap-2 min-w-0">
              <div className="min-w-0">
                <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-400 block">
                  Hábito &amp; Meta Diária
                </span>
                <h3 className="text-base font-extrabold text-zinc-100 tabular-nums leading-snug">
                  {dashboardMetrics.todayMinutes} / {dashboardMetrics.goalMinutes} min hoje
                </h3>
                <p className="text-[11px] text-zinc-400 leading-snug break-words">
                  {dashboardMetrics.habitCompletedToday
                    ? 'Meta diária batida hoje.'
                    : `Faltam ${Math.max(0, dashboardMetrics.goalMinutes - dashboardMetrics.todayMinutes)} min para bater a meta.`}
                </p>
              </div>
              <div className="px-2.5 py-1.5 rounded-2xl bg-amber-500/15 border border-amber-500/35 text-amber-300 text-xs font-extrabold tabular-nums inline-flex items-center gap-1 shrink-0">
                <Flame className="w-3.5 h-3.5" />
                <span>{dashboardMetrics.streakCount}d</span>
              </div>
            </div>

            <div className="w-full h-2.5 rounded-full bg-zinc-950 border border-zinc-800 overflow-hidden">
              <div
                className="h-full bg-emerald-400 transition-all duration-300"
                style={{ width: `${dashboardMetrics.goalPercent}%` }}
              />
            </div>

            <div className="flex items-center justify-between gap-2 pt-1">
              <label className="inline-flex items-center gap-2 text-[11px] text-zinc-400">
                <Target className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <span>Meta (min/dia):</span>
              </label>
              <input
                type="number"
                min={STUDY_TIME_LIMITS.dailyGoalMinMinutes}
                max={STUDY_TIME_LIMITS.dailyGoalMaxMinutes}
                value={studies.dailyGoalMinutes}
                onChange={(e) => updateTimerConfig({ dailyGoalMinutes: e.target.value })}
                className="w-20 bg-zinc-950 border border-zinc-800 rounded-xl px-2.5 py-1 text-xs font-bold text-zinc-100 tabular-nums text-right focus:outline-none focus:border-emerald-500/60"
              />
            </div>
          </section>

          <div className="grid grid-cols-2 gap-2.5 min-w-0">
            <div className="bg-zinc-900/80 border border-zinc-800/90 rounded-2xl p-3.5 space-y-1 min-w-0">
              <span className="text-[10px] font-bold text-zinc-400 uppercase block">Últimos 7 dias</span>
              <strong className="text-sm font-extrabold text-zinc-100 tabular-nums block">
                {dashboardMetrics.weekMinutes} min
              </strong>
              <span className="text-[11px] text-zinc-400 tabular-nums block">
                {dashboardMetrics.todaySessionsCount} sessão(ões) hoje
              </span>
            </div>

            <div className="bg-zinc-900/80 border border-zinc-800/90 rounded-2xl p-3.5 space-y-1 min-w-0">
              <span className="text-[10px] font-bold text-zinc-400 uppercase block">Revisão &amp; Provas</span>
              <strong className="text-sm font-extrabold text-zinc-100 tabular-nums block">
                {dashboardMetrics.dueFlashcardsCount} card(s) p/ revisar
              </strong>
              <span className="text-[11px] text-zinc-400 truncate block">
                {dashboardMetrics.nextExam
                  ? `Próxima prova: ${dashboardMetrics.nextExam.dateKey}`
                  : 'Nenhuma prova agendada'}
              </span>
            </div>
          </div>

          {/* Mini-gráfico semanal */}
          <section className="bg-zinc-900/80 border border-zinc-800/90 rounded-3xl p-4 space-y-2.5 min-w-0">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-zinc-200">Ritmo nos últimos 7 dias</span>
              <span className="text-[10px] text-zinc-400 tabular-nums">Meta: {dashboardMetrics.goalMinutes}m</span>
            </div>
            <div className="grid grid-cols-7 gap-1.5 items-end h-24 pt-2">
              {dashboardMetrics.last7Days.map((d) => {
                const pct = Math.min(100, Math.round((d.minutes / maxBarMinutes) * 100));
                const metGoal = d.minutes >= dashboardMetrics.goalMinutes;
                return (
                  <div key={d.dateKey} className="flex flex-col items-center gap-1 h-full justify-end min-w-0">
                    <span className="text-[9px] text-zinc-400 tabular-nums">{d.minutes > 0 ? `${d.minutes}m` : ''}</span>
                    <div className="w-full flex-1 flex items-end bg-zinc-950/80 rounded-lg p-0.5 border border-zinc-800/60">
                      <div
                        className={'w-full rounded-md transition-all ' + (metGoal ? 'bg-emerald-400' : 'bg-sky-400/80')}
                        style={{ height: `${Math.max(d.minutes > 0 ? 12 : 0, pct)}%` }}
                      />
                    </div>
                    <span className="text-[10px] font-semibold text-zinc-400">{d.label}</span>
                  </div>
                );
              })}
            </div>
          </section>

          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => setSection('timer')}
              className="py-2.5 px-2 rounded-2xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/35 text-emerald-300 font-bold text-[11px] transition truncate"
            >
              Cronômetro
            </button>
            <button
              type="button"
              onClick={() => setSection('plan')}
              className="py-2.5 px-2 rounded-2xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-200 font-bold text-[11px] transition truncate"
            >
              Planejamento
            </button>
            <button
              type="button"
              onClick={() => setSection('cards')}
              className="py-2.5 px-2 rounded-2xl bg-violet-500/15 hover:bg-violet-500/25 border border-violet-500/35 text-violet-300 font-bold text-[11px] transition truncate"
            >
              Revisar Cards
            </button>
          </div>
        </div>
      )}

      {/* ETAPA 3: CRONÔMETRO */}
      {section === 'timer' && (
        <div className="space-y-3.5 min-w-0">
          <section className="bg-zinc-900/80 border border-zinc-800/90 rounded-3xl p-4 space-y-3.5 min-w-0">
            <div className="grid grid-cols-2 gap-1 bg-zinc-950 p-1 rounded-xl border border-zinc-800/80">
              <button
                type="button"
                onClick={() => setTimerMode('pomodoro')}
                className={
                  'py-1.5 px-2 rounded-lg text-xs font-bold transition ' +
                  (timer.mode === 'pomodoro' ? 'bg-emerald-400 text-zinc-950' : 'text-zinc-400 hover:text-zinc-200')
                }
              >
                Pomodoro
              </button>
              <button
                type="button"
                onClick={() => setTimerMode('free')}
                className={
                  'py-1.5 px-2 rounded-lg text-xs font-bold transition ' +
                  (timer.mode === 'free' ? 'bg-emerald-400 text-zinc-950' : 'text-zinc-400 hover:text-zinc-200')
                }
              >
                Cronômetro livre
              </button>
            </div>

            {timer.mode === 'pomodoro' && (
              <div className="grid grid-cols-3 gap-1.5">
                {[
                  { id: 'focus', label: `Foco (${timer.focusMinutes}m)` },
                  { id: 'shortBreak', label: `Curta (${timer.shortBreakMinutes}m)` },
                  { id: 'longBreak', label: `Longa (${timer.longBreakMinutes}m)` }
                ].map((ph) => (
                  <button
                    key={ph.id}
                    type="button"
                    onClick={() => setTimerPhase(ph.id)}
                    className={
                      'py-1.5 px-2 rounded-xl text-[11px] font-bold border transition truncate ' +
                      (timer.phase === ph.id
                        ? 'bg-sky-500/20 border-sky-500/45 text-sky-300'
                        : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-zinc-200')
                    }
                  >
                    {ph.label}
                  </button>
                ))}
              </div>
            )}

            <label className="block space-y-1">
              <span className="text-[11px] font-bold text-zinc-400">Matéria da sessão</span>
              <select
                value={timer.selectedSubjectId || ''}
                onChange={(e) => setTimerSubject(e.target.value)}
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-xs font-semibold text-zinc-100 focus:outline-none focus:border-emerald-500/60"
              >
                <option value="">Geral / Sem matéria específica</option>
                {studies.subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </label>

            <div className="bg-zinc-950/90 border border-zinc-800/80 rounded-2xl p-4 text-center space-y-1">
              <span className="text-[11px] font-bold text-zinc-400 block">
                {timer.mode === 'free'
                  ? 'Tempo acumulado livre'
                  : timer.phase === 'focus'
                  ? 'Tempo de foco'
                  : timer.phase === 'shortBreak'
                  ? 'Pausa curta'
                  : 'Pausa longa'}
              </span>
              <div className="text-3xl font-extrabold text-zinc-100 tabular-nums tracking-tight">
                {formatClockFromMs(displayMs)}
              </div>
              <span className="text-[10px] text-zinc-500 tabular-nums block">
                Ciclos concluídos: {timer.completedFocusCycles || 0} • Continua em segundo plano
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {timer.status !== 'running' ? (
                <button
                  type="button"
                  onClick={startTimer}
                  className="py-2.5 px-3 rounded-2xl bg-emerald-400 hover:bg-emerald-300 text-zinc-950 font-extrabold text-xs inline-flex items-center justify-center gap-1.5 transition"
                >
                  <Play className="w-4 h-4" />
                  <span>{timer.status === 'paused' ? 'Retomar' : 'Iniciar'}</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={pauseTimer}
                  className="py-2.5 px-3 rounded-2xl bg-amber-400 hover:bg-amber-300 text-zinc-950 font-extrabold text-xs inline-flex items-center justify-center gap-1.5 transition"
                >
                  <Pause className="w-4 h-4" />
                  <span>Pausar</span>
                </button>
              )}

              <button
                type="button"
                onClick={resetTimer}
                className="py-2.5 px-3 rounded-2xl bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 text-zinc-200 font-bold text-xs inline-flex items-center justify-center gap-1.5 transition"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Zerar</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => finishAndSaveSession()}
              className="w-full py-2.5 px-3 rounded-2xl bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/35 text-sky-300 font-bold text-xs inline-flex items-center justify-center gap-1.5 transition"
            >
              <Save className="w-3.5 h-3.5" />
              <span>Concluir e registrar sessão agora</span>
            </button>
          </section>

          <section className="bg-zinc-900/80 border border-zinc-800/90 rounded-3xl p-4 space-y-2.5 min-w-0">
            <span className="text-xs font-bold text-zinc-200 block">Configuração de tempos (minutos)</span>
            <div className="grid grid-cols-3 gap-2">
              <label className="bg-zinc-950 border border-zinc-800 rounded-xl p-2 space-y-1">
                <span className="text-[10px] text-zinc-400 block">Foco ({STUDY_TIME_LIMITS.focusMin}–{STUDY_TIME_LIMITS.focusMax})</span>
                <input
                  type="number"
                  min={STUDY_TIME_LIMITS.focusMin}
                  max={STUDY_TIME_LIMITS.focusMax}
                  value={timer.focusMinutes}
                  onChange={(e) => updateTimerConfig({ focusMinutes: e.target.value })}
                  className="w-full bg-transparent text-xs font-bold text-zinc-100 tabular-nums focus:outline-none"
                />
              </label>

              <label className="bg-zinc-950 border border-zinc-800 rounded-xl p-2 space-y-1">
                <span className="text-[10px] text-zinc-400 block">Curta ({STUDY_TIME_LIMITS.shortBreakMin}–{STUDY_TIME_LIMITS.shortBreakMax})</span>
                <input
                  type="number"
                  min={STUDY_TIME_LIMITS.shortBreakMin}
                  max={STUDY_TIME_LIMITS.shortBreakMax}
                  value={timer.shortBreakMinutes}
                  onChange={(e) => updateTimerConfig({ shortBreakMinutes: e.target.value })}
                  className="w-full bg-transparent text-xs font-bold text-zinc-100 tabular-nums focus:outline-none"
                />
              </label>

              <label className="bg-zinc-950 border border-zinc-800 rounded-xl p-2 space-y-1">
                <span className="text-[10px] text-zinc-400 block">Longa ({STUDY_TIME_LIMITS.longBreakMin}–{STUDY_TIME_LIMITS.longBreakMax})</span>
                <input
                  type="number"
                  min={STUDY_TIME_LIMITS.longBreakMin}
                  max={STUDY_TIME_LIMITS.longBreakMax}
                  value={timer.longBreakMinutes}
                  onChange={(e) => updateTimerConfig({ longBreakMinutes: e.target.value })}
                  className="w-full bg-transparent text-xs font-bold text-zinc-100 tabular-nums focus:outline-none"
                />
              </label>
            </div>
          </section>

          <section className="bg-zinc-900/80 border border-zinc-800/90 rounded-3xl p-4 space-y-2.5 min-w-0">
            <div className="flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-emerald-400" />
              <span className="text-xs font-bold text-zinc-200">Registrar sessão manual</span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <select
                value={manualSubjectId || timer.selectedSubjectId || ''}
                onChange={(e) => setManualSubjectId(e.target.value)}
                className="bg-zinc-950 border border-zinc-800 rounded-xl px-2.5 py-2 text-xs text-zinc-100 focus:outline-none"
              >
                <option value="">Geral</option>
                {studies.subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
              <input
                type="number"
                min={STUDY_TIME_LIMITS.sessionMinMinutes}
                max={STUDY_TIME_LIMITS.sessionMaxMinutes}
                value={manualMinutes}
                onChange={(e) => setManualMinutes(e.target.value)}
                placeholder="Minutos"
                className="bg-zinc-950 border border-zinc-800 rounded-xl px-2.5 py-2 text-xs font-bold text-zinc-100 tabular-nums focus:outline-none"
              />
            </div>
            <button
              type="button"
              onClick={() => finishAndSaveSession(manualMinutes, manualSubjectId || timer.selectedSubjectId)}
              className="w-full py-2 px-3 rounded-xl bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 text-xs font-bold text-emerald-300 transition"
            >
              Salvar minutos estudados
            </button>
          </section>
        </div>
      )}

      {/* ETAPA 2: MATÉRIAS, CAPÍTULOS E TÓPICOS */}
      {section === 'subjects' && (
        <div className="space-y-3.5 min-w-0">
          <form
            onSubmit={handleCreateSubject}
            className="bg-zinc-900/80 border border-zinc-800/90 rounded-3xl p-4 space-y-3 min-w-0"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-zinc-100">Nova matéria</span>
              <span className="text-[10px] text-zinc-400 tabular-nums">
                {studies.subjects.length}/{STUDY_COUNT_LIMITS.maxSubjects}
              </span>
            </div>

            <input
              type="text"
              maxLength={STUDY_TEXT_LIMITS.subjectName}
              value={newSubjName}
              onChange={(e) => setNewSubjName(e.target.value.slice(0, STUDY_TEXT_LIMITS.subjectName))}
              placeholder="Ex: Redes de Computadores, Cálculo..."
              className="w-full bg-zinc-950 border border-zinc-800 focus:border-emerald-500/60 rounded-xl px-3 py-2 text-xs text-zinc-100 focus:outline-none"
            />

            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-1.5">
                {STUDY_SUBJECT_COLORS.map((col) => (
                  <button
                    key={col}
                    type="button"
                    onClick={() => setNewSubjColor(col)}
                    aria-label={`Cor ${col}`}
                    className={
                      'w-6 h-6 rounded-full border transition ' +
                      (newSubjColor === col ? 'border-white scale-110' : 'border-zinc-700 opacity-75')
                    }
                    style={{ backgroundColor: col }}
                  />
                ))}
              </div>

              <select
                value={newSubjIcon}
                onChange={(e) => setNewSubjIcon(e.target.value)}
                className="bg-zinc-950 border border-zinc-800 rounded-xl px-2.5 py-1.5 text-[11px] font-semibold text-zinc-200 focus:outline-none"
              >
                {STUDY_SUBJECT_ICONS.map((ic) => (
                  <option key={ic} value={ic}>
                    Ícone: {ic}
                  </option>
                ))}
              </select>

              <select
                value={newSubjPriority}
                onChange={(e) => setNewSubjPriority(e.target.value)}
                className="bg-zinc-950 border border-zinc-800 rounded-xl px-2.5 py-1.5 text-[11px] font-semibold text-zinc-200 focus:outline-none"
              >
                {Object.values(STUDY_PRIORITY_META).map((pr) => (
                  <option key={pr.id} value={pr.id}>
                    Prioridade: {pr.label}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="submit"
              className="w-full py-2.5 px-3 rounded-2xl bg-emerald-400 hover:bg-emerald-300 text-zinc-950 font-extrabold text-xs inline-flex items-center justify-center gap-1.5 transition"
            >
              <Plus className="w-4 h-4" />
              <span>Adicionar matéria</span>
            </button>
          </form>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
            {[
              { id: 'all', label: 'Todas' },
              { id: 'active', label: 'Ativas' },
              { id: 'paused', label: 'Pausadas' },
              { id: 'completed', label: 'Concluídas' }
            ].map((st) => (
              <button
                key={st.id}
                type="button"
                onClick={() => setStatusFilter(st.id)}
                className={
                  'px-3 py-1.5 rounded-xl text-[11px] font-bold border whitespace-nowrap transition ' +
                  (statusFilter === st.id
                    ? 'bg-emerald-500/20 border-emerald-500/45 text-emerald-300'
                    : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-zinc-200')
                }
              >
                {st.label}
              </button>
            ))}
          </div>

          {filteredSubjects.length === 0 ? (
            <div className="bg-zinc-900/70 border border-zinc-800/80 rounded-2xl p-4 text-center text-xs text-zinc-400">
              Nenhuma matéria cadastrada neste filtro ainda.
            </div>
          ) : (
            <div className="space-y-2.5">
              {filteredSubjects.map((subj) => {
                const isExp = expandedSubjectId === subj.id;
                const statusMeta = STUDY_STATUS_META[subj.status] || STUDY_STATUS_META.active;
                const prioMeta = STUDY_PRIORITY_META[subj.priority] || STUDY_PRIORITY_META.medium;
                const chapDraft = chapterDrafts[subj.id] || '';

                return (
                  <div
                    key={subj.id}
                    className="relative overflow-hidden bg-zinc-900/80 border border-zinc-800/90 rounded-3xl pl-4 pr-3.5 py-3.5 space-y-2.5 min-w-0"
                  >
                    <span
                      aria-hidden="true"
                      style={{ backgroundColor: subj.color }}
                      className="pointer-events-none absolute left-0 top-2 bottom-2 w-1 rounded-r-full"
                    />

                    <div className="flex items-start justify-between gap-2 min-w-0">
                      <button
                        type="button"
                        onClick={() => setExpandedSubjectId(isExp ? '' : subj.id)}
                        className="flex items-start gap-2.5 text-left min-w-0 flex-1"
                      >
                        <BookOpen className="w-4 h-4 mt-0.5 shrink-0" style={{ color: subj.color }} />
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-extrabold text-zinc-100 leading-snug break-words">
                            {subj.name}
                          </div>
                          <div className="flex items-center gap-1.5 flex-wrap mt-1">
                            <span className={`px-2 py-0.5 rounded-md border text-[10px] font-bold ${statusMeta.badgeClass}`}>
                              {statusMeta.label}
                            </span>
                            <span className={`px-2 py-0.5 rounded-md border text-[10px] font-bold ${prioMeta.badgeClass}`}>
                              {prioMeta.label}
                            </span>
                            <span className="text-[10px] text-zinc-400 tabular-nums">
                              {subj.chapters.length} cap.
                            </span>
                          </div>
                        </div>
                      </button>

                      <div className="flex items-center gap-1 shrink-0">
                        <select
                          aria-label={`Status de ${subj.name}`}
                          value={subj.status}
                          onChange={(e) => updateSubject(subj.id, { status: e.target.value })}
                          className="bg-zinc-950 border border-zinc-800 rounded-lg px-1.5 py-1 text-[10px] text-zinc-200 focus:outline-none"
                        >
                          <option value="active">Ativa</option>
                          <option value="paused">Pausada</option>
                          <option value="completed">Concluída</option>
                        </select>
                        <button
                          type="button"
                          onClick={() => deleteSubject(subj.id)}
                          title="Excluir matéria"
                          className="p-1.5 rounded-lg bg-zinc-950 hover:bg-rose-500/15 border border-zinc-800 text-zinc-400 hover:text-rose-400 transition"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {isExp && (
                      <div className="pt-2.5 border-t border-zinc-800/80 space-y-2.5 min-w-0">
                        <div className="flex items-center gap-1.5">
                          <FolderPlus className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                          <input
                            type="text"
                            maxLength={STUDY_TEXT_LIMITS.chapterOrTopic}
                            value={chapDraft}
                            onChange={(e) =>
                              setChapterDrafts((prev) => ({
                                ...prev,
                                [subj.id]: e.target.value.slice(0, STUDY_TEXT_LIMITS.chapterOrTopic)
                              }))
                            }
                            placeholder="Novo capítulo (até 60 caracteres)..."
                            className="flex-1 min-w-0 bg-zinc-950 border border-zinc-800 rounded-xl px-2.5 py-1.5 text-xs text-zinc-100 focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              if (addChapter(subj.id, chapDraft)) {
                                setChapterDrafts((prev) => ({ ...prev, [subj.id]: '' }));
                              }
                            }}
                            className="px-2.5 py-1.5 rounded-xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-xs font-bold shrink-0"
                          >
                            + Cap.
                          </button>
                        </div>

                        {subj.chapters.length === 0 ? (
                          <p className="text-[11px] text-zinc-500">Nenhum capítulo adicionado ainda.</p>
                        ) : (
                          <div className="space-y-2">
                            {subj.chapters.map((cap) => {
                              const topDraft = topicDrafts[cap.id] || '';
                              return (
                                <div
                                  key={cap.id}
                                  className="bg-zinc-950/85 border border-zinc-800/75 rounded-2xl p-2.5 space-y-2 min-w-0"
                                >
                                  <div className="flex items-center justify-between gap-2">
                                    <button
                                      type="button"
                                      onClick={() => toggleChapter(subj.id, cap.id)}
                                      className="flex items-center gap-2 text-left min-w-0 flex-1"
                                    >
                                      {cap.completed ? (
                                        <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                                      ) : (
                                        <Circle className="w-4 h-4 text-zinc-500 shrink-0" />
                                      )}
                                      <span
                                        className={
                                          'text-xs font-bold leading-snug break-words ' +
                                          (cap.completed ? 'line-through text-zinc-500' : 'text-zinc-200')
                                        }
                                      >
                                        {cap.title}
                                      </span>
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => deleteChapter(subj.id, cap.id)}
                                      title="Remover capítulo"
                                      className="p-1 text-zinc-500 hover:text-rose-400 shrink-0"
                                    >
                                      <Trash2 className="w-3 h-3" />
                                    </button>
                                  </div>

                                  <div className="pl-2 space-y-1">
                                    {cap.topics.map((tp) => (
                                      <div key={tp.id} className="flex items-center justify-between gap-2 text-[11px]">
                                        <button
                                          type="button"
                                          onClick={() => toggleTopic(subj.id, cap.id, tp.id)}
                                          className="flex items-center gap-1.5 text-left min-w-0 flex-1"
                                        >
                                          {tp.completed ? (
                                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                                          ) : (
                                            <Circle className="w-3.5 h-3.5 text-zinc-600 shrink-0" />
                                          )}
                                          <span
                                            className={
                                              'leading-snug break-words ' +
                                              (tp.completed ? 'line-through text-zinc-500' : 'text-zinc-300')
                                            }
                                          >
                                            {tp.title}
                                          </span>
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => deleteTopic(subj.id, cap.id, tp.id)}
                                          title="Remover tópico"
                                          className="text-zinc-600 hover:text-rose-400 shrink-0"
                                        >
                                          <Trash2 className="w-3 h-3" />
                                        </button>
                                      </div>
                                    ))}
                                  </div>

                                  <div className="flex items-center gap-1.5 pt-1">
                                    <input
                                      type="text"
                                      maxLength={STUDY_TEXT_LIMITS.chapterOrTopic}
                                      value={topDraft}
                                      onChange={(e) =>
                                        setTopicDrafts((prev) => ({
                                          ...prev,
                                          [cap.id]: e.target.value.slice(0, STUDY_TEXT_LIMITS.chapterOrTopic)
                                        }))
                                      }
                                      placeholder="Adicionar tópico..."
                                      className="flex-1 min-w-0 bg-zinc-900 border border-zinc-800 rounded-lg px-2 py-1 text-[11px] text-zinc-100 focus:outline-none"
                                    />
                                    <button
                                      type="button"
                                      onClick={() => {
                                        if (addTopic(subj.id, cap.id, topDraft)) {
                                          setTopicDrafts((prev) => ({ ...prev, [cap.id]: '' }));
                                        }
                                      }}
                                      className="px-2 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-[11px] font-bold text-zinc-200 shrink-0"
                                    >
                                      + Tópico
                                    </button>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ETAPA 5: PLANEJAMENTO E TAREFAS (REUSO DE TAREFAS + PROVAS + SEMANA) */}
      {section === 'plan' && (
        <div className="space-y-3.5 min-w-0">
          <div className="flex items-center justify-between gap-2 bg-zinc-900/80 border border-zinc-800/90 rounded-2xl p-2.5">
            <div className="grid grid-cols-3 gap-1 bg-zinc-950 p-1 rounded-xl border border-zinc-800/80 flex-1">
              {[
                { id: 'tasks', label: `Tarefas (${studyTodos.filter((t) => !t.completed).length})` },
                { id: 'exams', label: `Provas (${studies.exams.length})` },
                { id: 'week', label: 'Semana' }
              ].map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setPlanSubTab(st.id)}
                  className={pillClass(planSubTab === st.id)}
                >
                  {st.label}
                </button>
              ))}
            </div>

            {typeof onOpenCalendar === 'function' && (
              <button
                type="button"
                onClick={onOpenCalendar}
                title="Abrir calendário geral"
                className="p-2 rounded-xl bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 text-emerald-400 shrink-0 transition"
              >
                <Calendar className="w-4 h-4" />
              </button>
            )}
          </div>

          {planSubTab === 'tasks' && (
            <div className="space-y-3 min-w-0">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const ok = addStudyTask({
                    title: taskTitleDraft,
                    subjectId: taskSubjectDraft,
                    dueDate: taskDateDraft,
                    priority: taskPriorityDraft,
                    repeat: taskRepeatDraft
                  });
                  if (ok) setTaskTitleDraft('');
                }}
                className="bg-zinc-900/80 border border-zinc-800/90 rounded-3xl p-4 space-y-2.5 min-w-0"
              >
                <span className="text-xs font-bold text-zinc-100 block">Nova tarefa de estudo (sincronizada com Tarefas)</span>
                <input
                  type="text"
                  maxLength={STUDY_TEXT_LIMITS.taskTitle}
                  value={taskTitleDraft}
                  onChange={(e) => setTaskTitleDraft(e.target.value.slice(0, STUDY_TEXT_LIMITS.taskTitle))}
                  placeholder="Ex: Resolver lista de exercícios cap. 3..."
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-zinc-100 focus:outline-none focus:border-emerald-500/60"
                />
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={taskSubjectDraft}
                    onChange={(e) => setTaskSubjectDraft(e.target.value)}
                    className="bg-zinc-950 border border-zinc-800 rounded-xl px-2.5 py-2 text-xs text-zinc-100 focus:outline-none"
                  >
                    <option value="">Sem matéria vinculada</option>
                    {studies.subjects.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                  <input
                    type="date"
                    value={taskDateDraft}
                    onChange={(e) => setTaskDateDraft(e.target.value)}
                    className="bg-zinc-950 border border-zinc-800 rounded-xl px-2.5 py-2 text-xs text-zinc-100 focus:outline-none"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={taskRepeatDraft}
                    onChange={(e) => setTaskRepeatDraft(e.target.value)}
                    className="bg-zinc-950 border border-zinc-800 rounded-xl px-2.5 py-2 text-xs text-zinc-100 focus:outline-none"
                  >
                    <option value="none">Sem recorrência</option>
                    <option value="daily">Diária</option>
                    <option value="weekdays">Dias úteis</option>
                    <option value="weekly">Semanal</option>
                  </select>
                  <select
                    value={taskPriorityDraft}
                    onChange={(e) => setTaskPriorityDraft(e.target.value)}
                    className="bg-zinc-950 border border-zinc-800 rounded-xl px-2.5 py-2 text-xs text-zinc-100 focus:outline-none"
                  >
                    <option value="high">Prioridade: Alta</option>
                    <option value="medium">Prioridade: Média</option>
                    <option value="low">Prioridade: Baixa</option>
                  </select>
                </div>
                <button
                  type="submit"
                  className="w-full py-2.5 px-3 rounded-2xl bg-emerald-400 hover:bg-emerald-300 text-zinc-950 font-extrabold text-xs transition"
                >
                  Adicionar tarefa de estudo
                </button>
              </form>

              {studyTodos.length === 0 ? (
                <div className="bg-zinc-900/70 border border-zinc-800/80 rounded-2xl p-4 text-center text-xs text-zinc-400">
                  Nenhuma tarefa na área de Estudos ainda.
                </div>
              ) : (
                <div className="space-y-2">
                  {studyTodos.map((td) => {
                    const subj = td.studySubjectId ? subjectMap[td.studySubjectId] : null;
                    return (
                      <div
                        key={td.id}
                        className="flex items-start justify-between gap-2 bg-zinc-900/80 border border-zinc-800/90 rounded-2xl px-3 py-2.5"
                      >
                        <button
                          type="button"
                          onClick={() => typeof onToggleTodo === 'function' && onToggleTodo(td.id)}
                          className="flex items-start gap-2.5 text-left min-w-0 flex-1"
                        >
                          {td.completed ? (
                            <CheckCircle2 className="w-4 h-4 text-emerald-400 mt-0.5 shrink-0" />
                          ) : (
                            <Circle className="w-4 h-4 text-zinc-500 mt-0.5 shrink-0" />
                          )}
                          <div className="min-w-0 flex-1">
                            <span
                              className={
                                'text-xs font-bold leading-snug break-words block ' +
                                (td.completed ? 'line-through text-zinc-500' : 'text-zinc-100')
                              }
                            >
                              {td.title}
                            </span>
                            <div className="flex items-center gap-1.5 flex-wrap mt-1">
                              {subj && (
                                <span
                                  className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-zinc-950 border border-zinc-800"
                                  style={{ color: subj.color }}
                                >
                                  {subj.name}
                                </span>
                              )}
                              {td.dueDate && (
                                <span className="text-[10px] text-zinc-400 tabular-nums">{td.dueDate}</span>
                              )}
                              {td.repeat && td.repeat !== 'none' && (
                                <span className="text-[10px] text-sky-400 font-semibold">• Recorrente</span>
                              )}
                            </div>
                          </div>
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {planSubTab === 'exams' && (
            <div className="space-y-3 min-w-0">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const ok = addExam({
                    title: examTitleDraft,
                    subjectId: examSubjectDraft,
                    dateKey: examDateDraft,
                    time: examTimeDraft,
                    note: examNoteDraft
                  });
                  if (ok) {
                    setExamTitleDraft('');
                    setExamNoteDraft('');
                  }
                }}
                className="bg-zinc-900/80 border border-zinc-800/90 rounded-3xl p-4 space-y-2.5 min-w-0"
              >
                <span className="text-xs font-bold text-zinc-100 block">Agendar prova / avaliação</span>
                <input
                  type="text"
                  maxLength={STUDY_TEXT_LIMITS.examTitle}
                  value={examTitleDraft}
                  onChange={(e) => setExamTitleDraft(e.target.value.slice(0, STUDY_TEXT_LIMITS.examTitle))}
                  placeholder="Ex: Prova P1 - Protocolos de Roteamento"
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-zinc-100 focus:outline-none"
                />
                <div className="grid grid-cols-3 gap-2">
                  <select
                    value={examSubjectDraft}
                    onChange={(e) => setExamSubjectDraft(e.target.value)}
                    className="col-span-1 bg-zinc-950 border border-zinc-800 rounded-xl px-2 py-2 text-xs text-zinc-100 focus:outline-none"
                  >
                    <option value="">Matéria</option>
                    {studies.subjects.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                  <input
                    type="date"
                    value={examDateDraft}
                    onChange={(e) => setExamDateDraft(e.target.value)}
                    className="bg-zinc-950 border border-zinc-800 rounded-xl px-2 py-2 text-xs text-zinc-100 focus:outline-none"
                  />
                  <input
                    type="time"
                    value={examTimeDraft}
                    onChange={(e) => setExamTimeDraft(e.target.value)}
                    className="bg-zinc-950 border border-zinc-800 rounded-xl px-2 py-2 text-xs text-zinc-100 focus:outline-none"
                  />
                </div>
                <input
                  type="text"
                  maxLength={STUDY_TEXT_LIMITS.examNote}
                  value={examNoteDraft}
                  onChange={(e) => setExamNoteDraft(e.target.value.slice(0, STUDY_TEXT_LIMITS.examNote))}
                  placeholder="Conteúdo cobrado ou observação (opcional)..."
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-zinc-100 focus:outline-none"
                />
                <button
                  type="submit"
                  className="w-full py-2.5 px-3 rounded-2xl bg-rose-500/20 hover:bg-rose-500/30 border border-rose-500/40 text-rose-200 font-extrabold text-xs transition"
                >
                  Salvar data de prova
                </button>
              </form>

              {studies.exams.length === 0 ? (
                <div className="bg-zinc-900/70 border border-zinc-800/80 rounded-2xl p-4 text-center text-xs text-zinc-400">
                  Nenhuma prova cadastrada ainda.
                </div>
              ) : (
                <div className="space-y-2">
                  {studies.exams.map((ex) => {
                    const subj = ex.subjectId ? subjectMap[ex.subjectId] : null;
                    return (
                      <div
                        key={ex.id}
                        className="flex items-start justify-between gap-2 bg-zinc-900/80 border border-zinc-800/90 rounded-2xl px-3.5 py-3"
                      >
                        <button
                          type="button"
                          onClick={() => toggleExamCompleted(ex.id)}
                          className="flex items-start gap-2.5 text-left min-w-0 flex-1"
                        >
                          {ex.completed ? (
                            <CheckCircle2 className="w-4 h-4 text-emerald-400 mt-0.5 shrink-0" />
                          ) : (
                            <Circle className="w-4 h-4 text-rose-400 mt-0.5 shrink-0" />
                          )}
                          <div className="min-w-0 flex-1 space-y-0.5">
                            <span
                              className={
                                'text-xs font-extrabold leading-snug break-words block ' +
                                (ex.completed ? 'line-through text-zinc-500' : 'text-zinc-100')
                              }
                            >
                              {ex.title}
                            </span>
                            <div className="flex items-center gap-1.5 flex-wrap text-[10px] text-zinc-400 tabular-nums">
                              <span>{ex.dateKey}{ex.time ? ` às ${ex.time}` : ''}</span>
                              {subj && (
                                <span style={{ color: subj.color }} className="font-bold">
                                  • {subj.name}
                                </span>
                              )}
                            </div>
                            {ex.note && (
                              <p className="text-[11px] text-zinc-400 leading-snug break-words">{ex.note}</p>
                            )}
                          </div>
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteExam(ex.id)}
                          className="p-1 text-zinc-500 hover:text-rose-400 shrink-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {planSubTab === 'week' && (
            <div className="space-y-3 min-w-0">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const ok = addWeeklyBlock({
                    dayOfWeek: blockDayDraft,
                    subjectId: blockSubjectDraft,
                    startTime: blockStartDraft,
                    durationMinutes: blockDurationDraft,
                    label: blockLabelDraft
                  });
                  if (ok) setBlockLabelDraft('');
                }}
                className="bg-zinc-900/80 border border-zinc-800/90 rounded-3xl p-4 space-y-2.5 min-w-0"
              >
                <span className="text-xs font-bold text-zinc-100 block">Grade semanal recorrente</span>
                <div className="grid grid-cols-3 gap-2">
                  <select
                    value={blockDayDraft}
                    onChange={(e) => setBlockDayDraft(Number(e.target.value))}
                    className="bg-zinc-950 border border-zinc-800 rounded-xl px-2 py-2 text-xs text-zinc-100 focus:outline-none"
                  >
                    {STUDY_WEEKDAYS.map((wd) => (
                      <option key={wd.id} value={wd.id}>
                        {wd.full}
                      </option>
                    ))}
                  </select>
                  <input
                    type="time"
                    value={blockStartDraft}
                    onChange={(e) => setBlockStartDraft(e.target.value)}
                    className="bg-zinc-950 border border-zinc-800 rounded-xl px-2 py-2 text-xs text-zinc-100 focus:outline-none"
                  />
                  <input
                    type="number"
                    min={10}
                    max={360}
                    value={blockDurationDraft}
                    onChange={(e) => setBlockDurationDraft(e.target.value)}
                    placeholder="Min"
                    className="bg-zinc-950 border border-zinc-800 rounded-xl px-2 py-2 text-xs text-zinc-100 tabular-nums focus:outline-none"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={blockSubjectDraft}
                    onChange={(e) => setBlockSubjectDraft(e.target.value)}
                    className="bg-zinc-950 border border-zinc-800 rounded-xl px-2.5 py-2 text-xs text-zinc-100 focus:outline-none"
                  >
                    <option value="">Matéria</option>
                    {studies.subjects.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    maxLength={STUDY_TEXT_LIMITS.chapterOrTopic}
                    value={blockLabelDraft}
                    onChange={(e) => setBlockLabelDraft(e.target.value.slice(0, STUDY_TEXT_LIMITS.chapterOrTopic))}
                    placeholder="Foco (ex: Revisão, Exercícios)"
                    className="bg-zinc-950 border border-zinc-800 rounded-xl px-2.5 py-2 text-xs text-zinc-100 focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full py-2.5 px-3 rounded-2xl bg-emerald-400 hover:bg-emerald-300 text-zinc-950 font-extrabold text-xs transition"
                >
                  Adicionar bloco semanal
                </button>
              </form>

              <div className="space-y-2">
                {STUDY_WEEKDAYS.map((wd) => {
                  const blocks = (studies.weeklyBlocks || []).filter((b) => b.dayOfWeek === wd.id);
                  if (blocks.length === 0) return null;
                  return (
                    <div
                      key={wd.id}
                      className="bg-zinc-900/80 border border-zinc-800/90 rounded-2xl p-3 space-y-2"
                    >
                      <span className="text-[11px] font-extrabold text-emerald-400 uppercase block">{wd.full}</span>
                      <div className="space-y-1.5">
                        {blocks.map((blk) => {
                          const subj = blk.subjectId ? subjectMap[blk.subjectId] : null;
                          return (
                            <div
                              key={blk.id}
                              className="flex items-center justify-between gap-2 bg-zinc-950/90 border border-zinc-800/75 rounded-xl px-3 py-2 text-xs"
                            >
                              <div className="min-w-0">
                                <span className="font-bold text-zinc-100 tabular-nums">{blk.startTime}</span>
                                <span className="text-zinc-400 tabular-nums"> ({blk.durationMinutes}m)</span>
                                <span className="font-semibold text-zinc-200 block truncate">
                                  {subj ? subj.name : 'Estudo livre'}
                                  {blk.label ? ` • ${blk.label}` : ''}
                                </span>
                              </div>
                              <button
                                type="button"
                                onClick={() => deleteWeeklyBlock(blk.id)}
                                className="p-1 text-zinc-500 hover:text-rose-400 shrink-0"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
                {studies.weeklyBlocks.length === 0 && (
                  <div className="bg-zinc-900/70 border border-zinc-800/80 rounded-2xl p-4 text-center text-xs text-zinc-400">
                    Nenhum bloco semanal configurado ainda.
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ETAPA 6: ANOTAÇÕES (PASTAS, EDITOR COM FORMATAÇÃO E BUSCA) */}
      {section === 'notes' && (
        <div className="space-y-3.5 min-w-0">
          {/* Pastas */}
          <div className="bg-zinc-900/80 border border-zinc-800/90 rounded-3xl p-3.5 space-y-2.5 min-w-0">
            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
              <button
                type="button"
                onClick={() => setSelectedFolder('all')}
                className={
                  'px-2.5 py-1 rounded-xl text-[11px] font-bold border whitespace-nowrap transition ' +
                  (selectedFolder === 'all'
                    ? 'bg-emerald-500/20 border-emerald-500/45 text-emerald-300'
                    : 'bg-zinc-950 border-zinc-800 text-zinc-400')
                }
              >
                Todas ({studies.notes.length})
              </button>
              {studies.noteFolders.map((fld) => (
                <button
                  key={fld}
                  type="button"
                  onClick={() => {
                    setSelectedFolder(fld);
                    if (!editingNoteId) setNoteFolderDraft(fld);
                  }}
                  className={
                    'px-2.5 py-1 rounded-xl text-[11px] font-bold border whitespace-nowrap transition ' +
                    (selectedFolder === fld
                      ? 'bg-emerald-500/20 border-emerald-500/45 text-emerald-300'
                      : 'bg-zinc-950 border-zinc-800 text-zinc-400')
                  }
                >
                  {fld}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1.5">
              <input
                type="text"
                maxLength={STUDY_TEXT_LIMITS.folderName}
                value={newFolderDraft}
                onChange={(e) => setNewFolderDraft(e.target.value.slice(0, STUDY_TEXT_LIMITS.folderName))}
                placeholder="Nova pasta (até 24 chars)..."
                className="flex-1 min-w-0 bg-zinc-950 border border-zinc-800 rounded-xl px-2.5 py-1.5 text-xs text-zinc-100 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => {
                  if (createNoteFolder(newFolderDraft)) {
                    setNoteFolderDraft(newFolderDraft.trim());
                    setNewFolderDraft('');
                  }
                }}
                className="px-3 py-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-xs font-bold text-zinc-200 shrink-0"
              >
                + Pasta
              </button>
            </div>
          </div>

          {/* Editor de anotação */}
          <div className="bg-zinc-900/80 border border-zinc-800/90 rounded-3xl p-4 space-y-2.5 min-w-0">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-zinc-100">
                {editingNoteId ? 'Editando anotação' : 'Nova anotação'}
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setNotePreviewMode((p) => !p)}
                  className="px-2.5 py-1 rounded-lg bg-zinc-950 border border-zinc-800 text-[11px] font-bold text-sky-300"
                >
                  {notePreviewMode ? 'Editar' : 'Visualizar'}
                </button>
                {editingNoteId && (
                  <button
                    type="button"
                    onClick={resetNoteEditor}
                    className="px-2 py-1 rounded-lg bg-zinc-950 border border-zinc-800 text-[11px] text-zinc-400"
                  >
                    Nova
                  </button>
                )}
              </div>
            </div>

            <input
              type="text"
              maxLength={STUDY_TEXT_LIMITS.noteTitle}
              value={noteTitleDraft}
              onChange={(e) => setNoteTitleDraft(e.target.value.slice(0, STUDY_TEXT_LIMITS.noteTitle))}
              placeholder="Título da anotação (até 60 caracteres)..."
              className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-xs font-bold text-zinc-100 focus:outline-none"
            />

            <div className="grid grid-cols-2 gap-2">
              <select
                value={noteFolderDraft}
                onChange={(e) => setNoteFolderDraft(e.target.value)}
                className="bg-zinc-950 border border-zinc-800 rounded-xl px-2.5 py-1.5 text-xs text-zinc-100 focus:outline-none"
              >
                {studies.noteFolders.map((fld) => (
                  <option key={fld} value={fld}>
                    Pasta: {fld}
                  </option>
                ))}
              </select>
              <select
                value={noteSubjectDraft}
                onChange={(e) => setNoteSubjectDraft(e.target.value)}
                className="bg-zinc-950 border border-zinc-800 rounded-xl px-2.5 py-1.5 text-xs text-zinc-100 focus:outline-none"
              >
                <option value="">Sem matéria</option>
                {studies.subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Barra de formatação básica */}
            {!notePreviewMode && (
              <div className="flex items-center gap-1.5 flex-wrap">
                <button
                  type="button"
                  onClick={() => applyNoteSnippet('**', '**')}
                  title="Negrito"
                  className="px-2.5 py-1 rounded-lg bg-zinc-950 border border-zinc-800 text-xs font-bold text-zinc-200 inline-flex items-center gap-1"
                >
                  <Bold className="w-3 h-3" />
                  <span>Negrito</span>
                </button>
                <button
                  type="button"
                  onClick={() => applyNoteSnippet('_', '_')}
                  title="Itálico"
                  className="px-2.5 py-1 rounded-lg bg-zinc-950 border border-zinc-800 text-xs font-bold text-zinc-200 inline-flex items-center gap-1"
                >
                  <Italic className="w-3 h-3" />
                  <span>Itálico</span>
                </button>
                <button
                  type="button"
                  onClick={() => applyNoteSnippet('\n## ', '')}
                  className="px-2.5 py-1 rounded-lg bg-zinc-950 border border-zinc-800 text-xs font-bold text-zinc-200"
                >
                  Título
                </button>
                <button
                  type="button"
                  onClick={() => applyNoteSnippet('\n- ', '')}
                  className="px-2.5 py-1 rounded-lg bg-zinc-950 border border-zinc-800 text-xs font-bold text-zinc-200 inline-flex items-center gap-1"
                >
                  <List className="w-3 h-3" />
                  <span>Lista</span>
                </button>
              </div>
            )}

            {notePreviewMode ? (
              <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-3 min-h-[110px] space-y-1">
                {noteBodyDraft.trim() ? (
                  renderFormattedNoteBody(noteBodyDraft)
                ) : (
                  <span className="text-xs text-zinc-500">Nada para visualizar ainda.</span>
                )}
              </div>
            ) : (
              <textarea
                ref={noteTextareaRef}
                rows={5}
                maxLength={STUDY_TEXT_LIMITS.noteBody}
                value={noteBodyDraft}
                onChange={(e) => setNoteBodyDraft(e.target.value.slice(0, STUDY_TEXT_LIMITS.noteBody))}
                placeholder="Escreva seu resumo... Use **negrito**, _itálico_, ## Título ou - item."
                className="w-full bg-zinc-950 border border-zinc-800 rounded-2xl p-3 text-xs text-zinc-100 leading-relaxed focus:outline-none focus:border-emerald-500/60"
              />
            )}

            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] text-zinc-500 tabular-nums">
                {noteBodyDraft.length}/{STUDY_TEXT_LIMITS.noteBody}
              </span>
              <button
                type="button"
                onClick={() => {
                  const savedId = saveStudyNote({
                    id: editingNoteId,
                    folder: noteFolderDraft,
                    subjectId: noteSubjectDraft,
                    title: noteTitleDraft,
                    body: noteBodyDraft
                  });
                  if (savedId) resetNoteEditor();
                }}
                className="py-2 px-4 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-zinc-950 font-extrabold text-xs transition"
              >
                {editingNoteId ? 'Atualizar nota' : 'Salvar nota'}
              </button>
            </div>
          </div>

          {/* Busca e lista de notas */}
          <div className="space-y-2 min-w-0">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={noteSearch}
                onChange={(e) => setNoteSearch(e.target.value)}
                placeholder="Buscar nas anotações..."
                className="w-full bg-zinc-900 border border-zinc-800 rounded-2xl pl-8 pr-3 py-2 text-xs text-zinc-100 focus:outline-none"
              />
            </div>

            {filteredNotes.length === 0 ? (
              <div className="bg-zinc-900/70 border border-zinc-800/80 rounded-2xl p-4 text-center text-xs text-zinc-400">
                Nenhuma anotação encontrada.
              </div>
            ) : (
              <div className="space-y-2">
                {filteredNotes.map((nt) => {
                  const subj = nt.subjectId ? subjectMap[nt.subjectId] : null;
                  return (
                    <div
                      key={nt.id}
                      className="bg-zinc-900/80 border border-zinc-800/90 rounded-2xl p-3.5 space-y-1.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => startEditingNote(nt)}
                          className="text-left min-w-0 flex-1 space-y-1"
                        >
                          <div className="flex items-center gap-1.5">
                            <FileText className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                            <span className="text-xs font-extrabold text-zinc-100 truncate">{nt.title}</span>
                          </div>
                          <div className="flex items-center gap-1.5 flex-wrap text-[10px] text-zinc-400">
                            <span className="px-1.5 py-0.5 rounded bg-zinc-950 border border-zinc-800">{nt.folder}</span>
                            {subj && (
                              <span style={{ color: subj.color }} className="font-bold">
                                • {subj.name}
                              </span>
                            )}
                          </div>
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteStudyNote(nt.id)}
                          className="p-1 text-zinc-500 hover:text-rose-400 shrink-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      {nt.body && (
                        <p className="text-[11px] text-zinc-400 line-clamp-2 leading-snug break-words">
                          {nt.body}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ETAPA 7: FLASHCARDS E REVISÃO ESPAÇADA (SM-2) */}
      {section === 'cards' && (
        <div className="space-y-3.5 min-w-0">
          <div className="flex items-center justify-between gap-2 bg-zinc-900/80 border border-zinc-800/90 rounded-2xl p-2.5">
            <div className="grid grid-cols-2 gap-1 bg-zinc-950 p-1 rounded-xl border border-zinc-800/80 flex-1">
              <button
                type="button"
                onClick={() => setCardsMode('review')}
                className={pillClass(cardsMode === 'review')}
              >
                Revisar hoje ({dueCardsQueue.length})
              </button>
              <button
                type="button"
                onClick={() => setCardsMode('manage')}
                className={pillClass(cardsMode === 'manage')}
              >
                Criar / Baralho ({studies.flashcards.length})
              </button>
            </div>

            <select
              value={cardSubjectFilter}
              onChange={(e) => setCardSubjectFilter(e.target.value)}
              className="bg-zinc-950 border border-zinc-800 rounded-xl px-2 py-1.5 text-[11px] text-zinc-200 focus:outline-none max-w-[120px]"
            >
              <option value="all">Todas</option>
              {studies.subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>

          {cardsMode === 'review' && (
            <div className="space-y-3 min-w-0">
              {dueCardsQueue.length === 0 ? (
                <div className="bg-zinc-900/80 border border-zinc-800/90 rounded-3xl p-5 text-center space-y-2">
                  <Layers className="w-6 h-6 text-emerald-400 mx-auto" />
                  <p className="text-xs font-bold text-zinc-100">Nenhuma revisão pendente para hoje!</p>
                  <p className="text-[11px] text-zinc-400">
                    Crie novos flashcards ou aguarde o próximo intervalo espaçado.
                  </p>
                </div>
              ) : (
                (() => {
                  const currentCard = dueCardsQueue[0];
                  const isFlipped = flippedCardId === currentCard.id;
                  const subj = currentCard.subjectId ? subjectMap[currentCard.subjectId] : null;
                  return (
                    <div className="bg-zinc-900/80 border border-zinc-800/90 rounded-3xl p-4 space-y-3.5 min-w-0">
                      <div className="flex items-center justify-between gap-2 text-[11px] text-zinc-400">
                        <span className="font-bold text-violet-300">
                          {subj ? subj.name : 'Geral'}
                        </span>
                        <span className="tabular-nums">
                          Restantes: {dueCardsQueue.length} • Rep.: {currentCard.repetitions || 0}
                        </span>
                      </div>

                      <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-4 min-h-[130px] flex flex-col justify-center space-y-2">
                        <span className="text-[10px] font-bold uppercase text-zinc-500">
                          {isFlipped ? 'Resposta (Verso)' : 'Pergunta (Frente)'}
                        </span>
                        <p className="text-sm font-bold text-zinc-100 leading-relaxed break-words">
                          {isFlipped ? currentCard.back : currentCard.front}
                        </p>
                      </div>

                      {!isFlipped ? (
                        <button
                          type="button"
                          onClick={() => setFlippedCardId(currentCard.id)}
                          className="w-full py-2.5 px-3 rounded-2xl bg-violet-500/20 hover:bg-violet-500/30 border border-violet-500/40 text-violet-200 font-extrabold text-xs transition"
                        >
                          Mostrar resposta
                        </button>
                      ) : (
                        <div className="space-y-1.5">
                          <span className="text-[10px] text-zinc-400 block text-center">
                            Como foi lembrar desta resposta?
                          </span>
                          <div className="grid grid-cols-4 gap-1.5">
                            {[
                              { id: 'again', label: 'De novo', sub: '1d', cls: 'bg-rose-500/15 border-rose-500/35 text-rose-300' },
                              { id: 'hard', label: 'Difícil', sub: 'Curto', cls: 'bg-amber-500/15 border-amber-500/35 text-amber-300' },
                              { id: 'good', label: 'Bom', sub: 'Normal', cls: 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300' },
                              { id: 'easy', label: 'Fácil', sub: 'Longo', cls: 'bg-sky-500/15 border-sky-500/35 text-sky-300' }
                            ].map((btn) => (
                              <button
                                key={btn.id}
                                type="button"
                                onClick={() => {
                                  reviewFlashcard(currentCard.id, btn.id);
                                  setFlippedCardId('');
                                }}
                                className={`py-2 px-1 rounded-xl border text-center transition ${btn.cls}`}
                              >
                                <span className="text-[11px] font-extrabold block">{btn.label}</span>
                                <span className="text-[9px] opacity-80 block">{btn.sub}</span>
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })()
              )}
            </div>
          )}

          {cardsMode === 'manage' && (
            <div className="space-y-3 min-w-0">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const ok = addFlashcard({
                    subjectId: cardSubjectDraft,
                    front: cardFrontDraft,
                    back: cardBackDraft
                  });
                  if (ok) {
                    setCardFrontDraft('');
                    setCardBackDraft('');
                  }
                }}
                className="bg-zinc-900/80 border border-zinc-800/90 rounded-3xl p-4 space-y-2.5 min-w-0"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-zinc-100">Novo flashcard</span>
                  <span className="text-[10px] text-zinc-400 tabular-nums">
                    {studies.flashcards.length}/{STUDY_COUNT_LIMITS.maxFlashcards}
                  </span>
                </div>

                <select
                  value={cardSubjectDraft}
                  onChange={(e) => setCardSubjectDraft(e.target.value)}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-zinc-100 focus:outline-none"
                >
                  <option value="">Sem matéria vinculada</option>
                  {studies.subjects.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>

                <textarea
                  rows={2}
                  maxLength={STUDY_TEXT_LIMITS.flashcardFront}
                  value={cardFrontDraft}
                  onChange={(e) => setCardFrontDraft(e.target.value.slice(0, STUDY_TEXT_LIMITS.flashcardFront))}
                  placeholder="Frente / Pergunta (até 200 caracteres)..."
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-2.5 text-xs text-zinc-100 focus:outline-none"
                />

                <textarea
                  rows={3}
                  maxLength={STUDY_TEXT_LIMITS.flashcardBack}
                  value={cardBackDraft}
                  onChange={(e) => setCardBackDraft(e.target.value.slice(0, STUDY_TEXT_LIMITS.flashcardBack))}
                  placeholder="Verso / Resposta (até 500 caracteres)..."
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-2.5 text-xs text-zinc-100 focus:outline-none"
                />

                <button
                  type="submit"
                  className="w-full py-2.5 px-3 rounded-2xl bg-emerald-400 hover:bg-emerald-300 text-zinc-950 font-extrabold text-xs transition"
                >
                  Adicionar flashcard
                </button>
              </form>

              <div className="space-y-2">
                {filteredAllCards.map((fc) => {
                  const subj = fc.subjectId ? subjectMap[fc.subjectId] : null;
                  return (
                    <div
                      key={fc.id}
                      className="flex items-start justify-between gap-2 bg-zinc-900/80 border border-zinc-800/90 rounded-2xl px-3.5 py-2.5"
                    >
                      <div className="min-w-0 flex-1 space-y-0.5">
                        <span className="text-xs font-bold text-zinc-100 leading-snug break-words block">
                          {fc.front}
                        </span>
                        <span className="text-[11px] text-zinc-400 line-clamp-1 block">{fc.back}</span>
                        <div className="flex items-center gap-1.5 text-[10px] text-zinc-500 tabular-nums">
                          <span>Próx. revisão: {fc.dueDateKey}</span>
                          {subj && (
                            <span style={{ color: subj.color }} className="font-bold">
                              • {subj.name}
                            </span>
                          )}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => deleteFlashcard(fc.id)}
                        className="p-1 text-zinc-500 hover:text-rose-400 shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ETAPAS 8, 9 E 10: MÉTRICAS, HISTÓRICO, SIMULADOS E FILA DE REVISÃO */}
      {section === 'stats' && (
        <div className="space-y-3.5 min-w-0">
          <div className="grid grid-cols-2 gap-1.5 bg-zinc-950 p-1 rounded-2xl border border-zinc-800/80">
            {[
              { id: 'analytics', label: 'Desempenho' },
              { id: 'history', label: `Histórico (${studies.sessions.length})` },
              { id: 'mocks', label: `Simulados (${dashboardMetrics.mockResultsCount})` },
              { id: 'queue', label: `Revisões (${dashboardMetrics.revisionQueue.length})` }
            ].map((sub) => (
              <button
                key={sub.id}
                type="button"
                onClick={() => setStatsSubTab(sub.id)}
                className={pillClass(statsSubTab === sub.id)}
              >
                {sub.label}
              </button>
            ))}
          </div>

          {statsSubTab === 'analytics' && (
            <div className="space-y-3 min-w-0">
              <div className="grid grid-cols-3 gap-2 min-w-0">
                <div className="bg-zinc-900/80 border border-zinc-800/90 rounded-2xl p-3 space-y-0.5 min-w-0">
                  <span className="text-[10px] font-bold text-zinc-400 uppercase block">Média 7d</span>
                  <strong className="text-sm font-extrabold text-zinc-100 tabular-nums block">
                    {dashboardMetrics.dailyAverage7d}m/d
                  </strong>
                </div>
                <div className="bg-zinc-900/80 border border-zinc-800/90 rounded-2xl p-3 space-y-0.5 min-w-0">
                  <span className="text-[10px] font-bold text-zinc-400 uppercase block">Retenção</span>
                  <strong className="text-sm font-extrabold text-emerald-300 tabular-nums block">
                    {dashboardMetrics.retentionRate !== null ? `${dashboardMetrics.retentionRate}%` : '—'}
                  </strong>
                </div>
                <div className="bg-zinc-900/80 border border-zinc-800/90 rounded-2xl p-3 space-y-0.5 min-w-0">
                  <span className="text-[10px] font-bold text-zinc-400 uppercase block">Simulados</span>
                  <strong className="text-sm font-extrabold text-sky-300 tabular-nums block">
                    {dashboardMetrics.mockAccuracyRate !== null ? `${dashboardMetrics.mockAccuracyRate}%` : '—'}
                  </strong>
                </div>
              </div>

              <section className="bg-zinc-900/80 border border-zinc-800/90 rounded-3xl p-4 space-y-2.5 min-w-0">
                <span className="text-xs font-bold text-zinc-100 block">Tempo acumulado por matéria</span>
                {dashboardMetrics.subjectTimeRanking.length === 0 ? (
                  <p className="text-xs text-zinc-400">Nenhuma sessão registrada ainda.</p>
                ) : (
                  <div className="space-y-2.5">
                    {dashboardMetrics.subjectTimeRanking.map((row) => (
                      <div key={row.subjectId || row.name} className="space-y-1">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="font-bold text-zinc-200 truncate">{row.name}</span>
                          <span className="text-zinc-400 tabular-nums shrink-0">
                            {row.minutes} min ({row.percent}%)
                          </span>
                        </div>
                        <div className="w-full h-2 rounded-full bg-zinc-950 border border-zinc-800 overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all"
                            style={{ width: `${row.percent}%`, backgroundColor: row.color }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>
          )}

          {statsSubTab === 'history' && (
            <div className="space-y-2.5 min-w-0">
              <select
                value={historySubjectFilter}
                onChange={(e) => setHistorySubjectFilter(e.target.value)}
                className="apx-select w-full min-w-0 truncate bg-zinc-900/80 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-zinc-100 focus:outline-none"
              >
                <option value="all">Todas as matérias</option>
                {studies.subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>

              {studies.sessions.filter((s) => historySubjectFilter === 'all' || s.subjectId === historySubjectFilter).length === 0 ? (
                <div className="bg-zinc-900/70 border border-zinc-800/80 rounded-2xl p-4 text-center text-xs text-zinc-400">
                  Nenhuma sessão encontrada neste filtro.
                </div>
              ) : (
                <div className="space-y-2">
                  {studies.sessions
                    .filter((s) => historySubjectFilter === 'all' || s.subjectId === historySubjectFilter)
                    .map((ses) => (
                      <div
                        key={ses.id}
                        className="flex items-center justify-between gap-2 bg-zinc-900/80 border border-zinc-800/90 rounded-2xl px-3.5 py-2.5"
                      >
                        <div className="min-w-0">
                          <span className="text-xs font-bold text-zinc-100 truncate block">{ses.subjectName}</span>
                          <span className="text-[11px] text-zinc-400 tabular-nums block">
                            {ses.dateKey} • {ses.mode === 'free' ? 'Livre' : 'Pomodoro'} • {ses.minutes} min
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => deleteSession(ses.id)}
                          className="p-1.5 text-zinc-500 hover:text-rose-400 shrink-0"
                          title="Excluir sessão"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                </div>
              )}
            </div>
          )}

          {statsSubTab === 'mocks' && (
            <div className="space-y-3 min-w-0">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const ok = addMockResult({
                    title: mockTitleDraft,
                    subjectId: mockSubjectDraft,
                    totalQuestions: mockTotalDraft,
                    correctQuestions: mockCorrectDraft,
                    dateKey: mockDateDraft
                  });
                  if (ok) {
                    setMockTitleDraft('');
                  }
                }}
                className="bg-zinc-900/80 border border-zinc-800/90 rounded-3xl p-4 space-y-2.5 min-w-0"
              >
                <span className="text-xs font-bold text-zinc-100 block">Registrar simulado / bateria de questões</span>
                <input
                  type="text"
                  maxLength={STUDY_TEXT_LIMITS.mockTitle}
                  value={mockTitleDraft}
                  onChange={(e) => setMockTitleDraft(e.target.value.slice(0, STUDY_TEXT_LIMITS.mockTitle))}
                  placeholder="Ex: Simulado Redes / 20 questões..."
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-zinc-100 focus:outline-none focus:border-emerald-500/60"
                />
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={mockSubjectDraft}
                    onChange={(e) => setMockSubjectDraft(e.target.value)}
                    className="apx-select w-full min-w-0 truncate bg-zinc-950 border border-zinc-800 rounded-xl px-2.5 py-2 text-xs text-zinc-100 focus:outline-none"
                  >
                    <option value="">Sem matéria vinculada</option>
                    {studies.subjects.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                  <input
                    type="date"
                    value={mockDateDraft}
                    onChange={(e) => setMockDateDraft(e.target.value)}
                    className="apx-date-select min-w-0 bg-zinc-950 border border-zinc-800 rounded-xl px-2.5 py-2 text-xs text-zinc-100 focus:outline-none"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <label className="bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-1.5 space-y-0.5">
                    <span className="text-[10px] text-zinc-400 block">Acertos</span>
                    <input
                      type="number"
                      min={0}
                      max={500}
                      value={mockCorrectDraft}
                      onChange={(e) => setMockCorrectDraft(e.target.value)}
                      className="w-full bg-transparent text-xs font-bold text-zinc-100 tabular-nums focus:outline-none"
                    />
                  </label>
                  <label className="bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-1.5 space-y-0.5">
                    <span className="text-[10px] text-zinc-400 block">Total questões</span>
                    <input
                      type="number"
                      min={1}
                      max={500}
                      value={mockTotalDraft}
                      onChange={(e) => setMockTotalDraft(e.target.value)}
                      className="w-full bg-transparent text-xs font-bold text-zinc-100 tabular-nums focus:outline-none"
                    />
                  </label>
                </div>
                <button
                  type="submit"
                  className="w-full py-2.5 px-3 rounded-2xl bg-emerald-400 hover:bg-emerald-300 text-zinc-950 font-extrabold text-xs transition"
                >
                  Salvar resultado
                </button>
              </form>

              <div className="space-y-2">
                {(studies.mockResults || []).map((m) => {
                  const pct = m.totalQuestions > 0 ? Math.round((m.correctQuestions / m.totalQuestions) * 100) : 0;
                  const subj = m.subjectId ? subjectMap[m.subjectId] : null;
                  return (
                    <div
                      key={m.id}
                      className="flex items-center justify-between gap-2 bg-zinc-900/80 border border-zinc-800/90 rounded-2xl px-3.5 py-2.5"
                    >
                      <div className="min-w-0">
                        <span className="text-xs font-bold text-zinc-100 truncate block">{m.title}</span>
                        <span className="text-[11px] text-zinc-400 tabular-nums block">
                          {m.dateKey} • {m.correctQuestions}/{m.totalQuestions} ({pct}%)
                          {subj ? ` • ${subj.name}` : ''}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => deleteMockResult(m.id)}
                        className="p-1.5 text-zinc-500 hover:text-rose-400 shrink-0"
                        title="Excluir simulado"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {statsSubTab === 'queue' && (
            <div className="space-y-2 min-w-0">
              {dashboardMetrics.revisionQueue.length === 0 ? (
                <div className="bg-zinc-900/70 border border-zinc-800/80 rounded-2xl p-4 text-center text-xs text-zinc-400">
                  Nenhuma revisão pendente na fila no momento.
                </div>
              ) : (
                dashboardMetrics.revisionQueue.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-2 bg-zinc-900/80 border border-zinc-800/90 rounded-2xl px-3.5 py-2.5"
                  >
                    <div className="min-w-0">
                      <span className="text-[10px] font-bold uppercase text-emerald-400 block">{item.badge}</span>
                      <span className="text-xs font-bold text-zinc-100 truncate block">{item.title}</span>
                      <span className="text-[11px] text-zinc-400 truncate block">{item.meta}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        if (item.subjectId) setTimerSubject(item.subjectId);
                        setSection(item.targetSection || 'timer');
                      }}
                      className="px-2.5 py-1.5 rounded-xl bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 text-[11px] font-bold text-emerald-300 shrink-0 transition"
                    >
                      Abrir
                    </button>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
