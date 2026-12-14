import { useMemo, useRef, useState } from 'react';
import {
  Atom,
  Award,
  BarChart2,
  Bold,
  BookOpen,
  Calculator,
  CalendarCheck,
  Code2,
  Cpu,
  Dna,
  FlaskConical,
  Globe,
  GripVertical,
  Landmark,
  Languages,
  Network,
  PenTool,
  Timer,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  Circle,
  Clock,
  Copy,
  FileText,
  Flame,
  FolderPlus,
  History,
  Italic,
  Layers,
  List,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Save,
  Search,
  Sparkles,
  Target,
  Trash2
} from 'lucide-react';
import { getTodayKey } from '../../utils/dates.js';
import {
  STUDY_COMMON_TEMPLATES,
  STUDY_COUNT_LIMITS,
  STUDY_ICON_LABELS,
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

const SubjectIcon = ({ iconId, className = 'w-4 h-4', style }) => {
  switch (iconId) {
    case 'code':
      return <Code2 className={className} style={style} />;
    case 'network':
      return <Network className={className} style={style} />;
    case 'cpu':
      return <Cpu className={className} style={style} />;
    case 'calculator':
      return <Calculator className={className} style={style} />;
    case 'atom':
      return <Atom className={className} style={style} />;
    case 'flask':
      return <FlaskConical className={className} style={style} />;
    case 'landmark':
      return <Landmark className={className} style={style} />;
    case 'globe':
      return <Globe className={className} style={style} />;
    case 'languages':
      return <Languages className={className} style={style} />;
    case 'dna':
      return <Dna className={className} style={style} />;
    case 'layers':
      return <Layers className={className} style={style} />;
    case 'pen':
      return <PenTool className={className} style={style} />;
    case 'book':
    default:
      return <BookOpen className={className} style={style} />;
  }
};

function StudySelect({ value, onChange, children, ariaLabel, compact = false }) {
  return (
    <div className="relative w-full min-w-0">
      <select
        aria-label={ariaLabel}
        value={value}
        onChange={onChange}
        className={
          'w-full min-w-0 appearance-none bg-zinc-950 border border-zinc-800 focus:border-emerald-500/60 rounded-2xl pl-3.5 pr-10 text-xs font-semibold text-zinc-100 truncate focus:outline-none ' +
          (compact ? 'py-2' : 'py-2.5')
        }
      >
        {children}
      </select>
      <ChevronDown className="w-4 h-4 text-zinc-400 pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 shrink-0" />
    </div>
  );
}

const renderInlineFormatting = (text) => {
  const str = String(text || '');
  const tokenRegex = /(\*\*\*[^*]+\*\*\*|\*\*[^*]+\*\*|\*[^*\n]+\*|_[^_\n]+_)/g;
  const parts = str.split(tokenRegex);

  return parts.map((part, idx) => {
    if (!part) return null;
    if (part.startsWith('***') && part.endsWith('***') && part.length > 6) {
      return (
        <strong key={idx} className="font-extrabold italic text-zinc-50">
          {part.slice(3, -3)}
        </strong>
      );
    }
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-extrabold text-zinc-50">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (
      (part.startsWith('*') && part.endsWith('*') && part.length > 2) ||
      (part.startsWith('_') && part.endsWith('_') && part.length > 2)
    ) {
      return (
        <em key={idx} className="italic text-sky-200">
          {part.slice(1, -1)}
        </em>
      );
    }
    return <span key={idx}>{part}</span>;
  });
};

const renderFormattedNoteBody = (rawText) => {
  const lines = String(rawText || '').split('\n');
  return lines.map((line, idx) => {
    const trimmed = line.trim();
    if (trimmed.startsWith('### ')) {
      return (
        <h5 key={idx} className="text-xs font-extrabold text-teal-300 pt-1">
          {renderInlineFormatting(trimmed.slice(4))}
        </h5>
      );
    }
    if (trimmed.startsWith('## ')) {
      return (
        <h4 key={idx} className="text-sm font-extrabold text-emerald-300 pt-1">
          {renderInlineFormatting(trimmed.slice(3))}
        </h4>
      );
    }
    if (trimmed.startsWith('# ')) {
      return (
        <h3 key={idx} className="text-sm font-black text-emerald-400 pt-1">
          {renderInlineFormatting(trimmed.slice(2))}
        </h3>
      );
    }
    if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
      return (
        <div key={idx} className="flex items-start gap-2 text-xs text-zinc-200 pl-1">
          <span className="text-emerald-400 font-bold mt-0.5">•</span>
          <span className="leading-relaxed break-words flex-1">{renderInlineFormatting(trimmed.slice(2))}</span>
        </div>
      );
    }
    return (
      <p key={idx} className="text-xs text-zinc-200 leading-relaxed break-words min-h-[1rem]">
        {renderInlineFormatting(line)}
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
    deleteStudyTask,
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
    deleteFlashcard
  } = studiesApi;

  const [section, setSection] = useState('overview');

  // Matérias & Templates
  const [newSubjName, setNewSubjName] = useState('');
  const [newSubjColor, setNewSubjColor] = useState(STUDY_SUBJECT_COLORS[0]);
  const [newSubjIcon, setNewSubjIcon] = useState(STUDY_SUBJECT_ICONS[0]);
  const [newSubjPriority, setNewSubjPriority] = useState('medium');
  const [statusFilter, setStatusFilter] = useState('all');
  const [chapterDrafts, setChapterDrafts] = useState({});
  const [topicDrafts, setTopicDrafts] = useState({});
  const [expandedSubjectId, setExpandedSubjectId] = useState('');
  const [templatesExpanded, setTemplatesExpanded] = useState(false);
  const [materiasSectionOpen, setMateriasSectionOpen] = useState(true);
  const [historySortMode, setHistorySortMode] = useState('custom');
  const [customHistoryOrder, setCustomHistoryOrder] = useState([]);
  const [armedHistoryKey, setArmedHistoryKey] = useState('');
  const [draggedHistoryKey, setDraggedHistoryKey] = useState('');
  const [dragOverHistoryKey, setDragOverHistoryKey] = useState('');
  const holdTimerRef = useRef(null);
  const holdStartPosRef = useRef({ x: 0, y: 0 });
  const activeDragKeyRef = useRef('');

  // Cronômetro & Sessão Manual
  const [manualMinutes, setManualMinutes] = useState('30');
  const [manualSubjectId, setManualSubjectId] = useState('');

  // Planejamento
  const [planSubTab, setPlanSubTab] = useState('tasks');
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

  // Anotações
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

  // Flashcards
  const [cardsMode, setCardsMode] = useState('review');
  const [cardSubjectFilter, setCardSubjectFilter] = useState('all');
  const [cardFrontDraft, setCardFrontDraft] = useState('');
  const [cardBackDraft, setCardBackDraft] = useState('');
  const [cardSubjectDraft, setCardSubjectDraft] = useState('');
  const [flippedCardId, setFlippedCardId] = useState('');

  // Etapa 8, 9 e 10: Histórico, Busca, Insights/Metas Semanais & Exportação
  const [historySubjectFilter, setHistorySubjectFilter] = useState('all');
  const [globalStudyQuery, setGlobalStudyQuery] = useState('');
  const [copiedSummary, setCopiedSummary] = useState(false);

  const subjectMap = useMemo(() => {
    const map = {};
    (studies.subjects || []).forEach((s) => {
      map[s.id] = s;
    });
    return map;
  }, [studies.subjects]);

  const existingSubjectNamesLower = useMemo(() => {
    return new Set((studies.subjects || []).map((s) => String(s.name || '').trim().toLowerCase()));
  }, [studies.subjects]);

  const filteredSubjects = useMemo(() => {
    const list = Array.isArray(studies.subjects) ? studies.subjects : [];
    const base = statusFilter === 'all' ? list : list.filter((s) => s.status === statusFilter);
    return [...base].sort(
      (a, b) => (STUDY_PRIORITY_META[b.priority]?.rank || 2) - (STUDY_PRIORITY_META[a.priority]?.rank || 2)
    );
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

  const sessionStats = useMemo(() => {
    const sessions = Array.isArray(studies.sessions) ? studies.sessions : [];
    const filtered =
      historySubjectFilter === 'all'
        ? sessions
        : sessions.filter((s) => s.subjectId === historySubjectFilter);

    const bySubject = {};
    sessions.forEach((s) => {
      const key = s.subjectId || '__geral__';
      const label = s.subjectId ? subjectMap[s.subjectId]?.name || s.subjectName || 'Geral' : 'Geral';
      if (!bySubject[key]) {
        bySubject[key] = { key, label, minutes: 0, count: 0, color: subjectMap[s.subjectId]?.color || '#10B981' };
      }
      bySubject[key].minutes += Number(s.minutes) || 0;
      bySubject[key].count += 1;
    });

    const totalsBySubject = Object.values(bySubject).sort((a, b) => b.minutes - a.minutes);
    const totalMinutes = filtered.reduce((acc, s) => acc + (Number(s.minutes) || 0), 0);

    return {
      filteredSessions: filtered,
      totalMinutes,
      totalsBySubject
    };
  }, [studies.sessions, historySubjectFilter, subjectMap]);

  // Etapa 9: Metas semanais e insights de foco
  const weeklyInsights = useMemo(() => {
    const weeklyGoal = (dashboardMetrics.goalMinutes || 60) * 7;
    const weekMin = dashboardMetrics.weekMinutes || 0;
    const weeklyPct = Math.min(100, Math.round((weekMin / Math.max(1, weeklyGoal)) * 100));
    const activeDays = dashboardMetrics.last7Days.filter((d) => d.minutes > 0).length;
    const avgDaily = Math.round(weekMin / 7);
    const topSubject = sessionStats.totalsBySubject[0] || null;
    const pendingTasks = (studyTodos || []).filter((t) => !t.completed).length;

    return {
      weeklyGoal,
      weekMin,
      weeklyPct,
      activeDays,
      avgDaily,
      topSubject,
      pendingTasks
    };
  }, [dashboardMetrics, sessionStats.totalsBySubject, studyTodos]);

  const globalSearchResults = useMemo(() => {
    const q = globalStudyQuery.trim().toLowerCase();
    if (!q) return null;

    const subjects = (studies.subjects || []).filter((s) => s.name.toLowerCase().includes(q));
    const tasks = (studyTodos || []).filter((t) => (t.title || '').toLowerCase().includes(q));
    const exams = (studies.exams || []).filter(
      (ex) => ex.title.toLowerCase().includes(q) || (ex.note || '').toLowerCase().includes(q)
    );
    const notes = (studies.notes || []).filter(
      (n) => n.title.toLowerCase().includes(q) || n.body.toLowerCase().includes(q)
    );
    const cards = (studies.flashcards || []).filter(
      (c) => c.front.toLowerCase().includes(q) || c.back.toLowerCase().includes(q)
    );

    return { subjects, tasks, exams, notes, cards };
  }, [globalStudyQuery, studies.subjects, studyTodos, studies.exams, studies.notes, studies.flashcards]);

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

  const handleQuickAddTemplate = (tpl) => {
    if (!tpl) return;
    if (existingSubjectNamesLower.has(tpl.name.toLowerCase())) {
      setNewSubjName(tpl.name);
      setNewSubjColor(tpl.color);
      setNewSubjIcon(tpl.icon);
      setNewSubjPriority(tpl.priority);
      return;
    }
    addSubject({
      name: tpl.name,
      color: tpl.color,
      icon: tpl.icon,
      priority: tpl.priority,
      status: 'active'
    });
  };

  const applyNoteFormatting = (kind) => {
    setNotePreviewMode(false);
    const snippets = {
      bold: { prefix: '**', suffix: '**', placeholder: 'texto em negrito' },
      italic: { prefix: '*', suffix: '*', placeholder: 'texto em itálico' },
      heading: { prefix: '## ', suffix: '', placeholder: 'Subtítulo' },
      list: { prefix: '- ', suffix: '', placeholder: 'Item da lista' }
    };
    const cfg = snippets[kind] || snippets.bold;
    const el = noteTextareaRef.current;

    if (!el) {
      setNoteBodyDraft((prev) =>
        `${prev}${prev && !prev.endsWith('\n') ? '\n' : ''}${cfg.prefix}${cfg.placeholder}${cfg.suffix}`.slice(
          0,
          STUDY_TEXT_LIMITS.noteBody
        )
      );
      return;
    }

    const start = el.selectionStart ?? noteBodyDraft.length;
    const end = el.selectionEnd ?? noteBodyDraft.length;
    const selected = noteBodyDraft.slice(start, end) || cfg.placeholder;
    const inserted = `${cfg.prefix}${selected}${cfg.suffix}`;
    const next = (noteBodyDraft.slice(0, start) + inserted + noteBodyDraft.slice(end)).slice(
      0,
      STUDY_TEXT_LIMITS.noteBody
    );
    setNoteBodyDraft(next);

    requestAnimationFrame(() => {
      el.focus();
      const cursorPos = Math.min(next.length, start + inserted.length);
      el.setSelectionRange(cursorPos, cursorPos);
    });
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

  // Etapa 10: Resumo formatado para copiar/exportar
  const buildStudyExportText = () => {
    const lines = [
      `Resumo de Estudos (${todayKey})`,
      `• Hoje: ${dashboardMetrics.todayMinutes}/${dashboardMetrics.goalMinutes} min | Ofensiva: ${dashboardMetrics.streakCount}d`,
      `• Últimos 7 dias: ${weeklyInsights.weekMin}/${weeklyInsights.weeklyGoal} min (${weeklyInsights.weeklyPct}%)`,
      `• Matérias cadastradas: ${(studies.subjects || []).length} | Notas: ${(studies.notes || []).length} | Cards p/ revisar: ${dashboardMetrics.dueFlashcardsCount}`
    ];
    if (sessionStats.totalsBySubject.length > 0) {
      lines.push('• Tempo por matéria:');
      sessionStats.totalsBySubject.slice(0, 6).forEach((item) => {
        lines.push(`  - ${item.label}: ${item.minutes} min (${item.count} sessões)`);
      });
    }
    return lines.join('\n');
  };

  const handleCopySummary = async () => {
    const text = buildStudyExportText();
    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        setCopiedSummary(true);
        setTimeout(() => setCopiedSummary(false), 2000);
      }
    } catch (_) {
      setCopiedSummary(false);
    }
  };

  const mainTabs = [
    { id: 'overview', label: 'Painel' },
    { id: 'timer', label: 'Cronômetro' },
    { id: 'subjects', label: 'Matérias' },
    { id: 'plan', label: 'Plano' },
    { id: 'notes', label: 'Notas' },
    {
      id: 'cards',
      label: `Cards${dashboardMetrics.dueFlashcardsCount > 0 ? ` (${dashboardMetrics.dueFlashcardsCount})` : ''}`
    },
    { id: 'history', label: 'Histórico' }
  ];

  return (
    <div className="space-y-4 min-w-0">
      {/* Navegação padronizada das subabas de Estudos */}
      <div className="bg-zinc-900/80 border border-zinc-800/90 rounded-3xl p-2.5 space-y-2">
        <div className="grid grid-cols-2 gap-2">
          {[
            { id: 'overview', label: 'Painel', Icon: BarChart2 },
            { id: 'timer', label: 'Cronômetro', Icon: Timer },
            { id: 'subjects', label: 'Matérias', Icon: BookOpen },
            { id: 'plan', label: 'Plano', Icon: CalendarCheck },
            { id: 'notes', label: 'Notas', Icon: FileText },
            {
              id: 'cards',
              label: `Cards${dashboardMetrics.dueFlashcardsCount > 0 ? ` (${dashboardMetrics.dueFlashcardsCount})` : ''}`,
              Icon: Layers
            }
          ].map(({ id, label, Icon }) => {
            const active = section === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setSection(id)}
                className={
                  'min-h-[44px] py-2.5 px-4 rounded-full text-xs font-extrabold border transition inline-flex items-center justify-center gap-2 ' +
                  (active
                    ? 'bg-emerald-400 border-emerald-400 text-zinc-950 shadow-sm'
                    : 'bg-zinc-950/90 border-zinc-800/90 text-zinc-200 hover:border-zinc-700')
                }
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{label}</span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => setSection('history')}
          className={
            'w-full min-h-[44px] py-2.5 px-4 rounded-full text-xs font-extrabold border transition inline-flex items-center justify-center gap-2 ' +
            (section === 'history'
              ? 'bg-emerald-400 border-emerald-400 text-zinc-950 shadow-sm'
              : 'bg-zinc-950/90 border-zinc-800/90 text-zinc-200 hover:border-zinc-700')
          }
        >
          <History className="w-4 h-4 shrink-0" />
          <span>Histórico</span>
        </button>
      </div>

      {/* ETAPA 4 + ETAPA 9: PAINEL PRINCIPAL & METAS SEMANAIS */}
      {section === 'overview' && (
        <div className="space-y-3.5 min-w-0">
          <section className="bg-zinc-900/80 border border-zinc-800/90 rounded-3xl p-4 space-y-3 min-w-0">
            <div className="flex items-center justify-between gap-2">
              <div className="inline-flex items-center gap-1.5 min-w-0">
                <Sparkles className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <span className="text-xs font-extrabold text-zinc-100 truncate">Matérias</span>
              </div>
              <button
                type="button"
                onClick={() => setMateriasSectionOpen((prev) => !prev)}
                className="min-h-[32px] px-3.5 py-1.5 rounded-full bg-zinc-950 hover:bg-zinc-800/90 border border-zinc-800 text-xs font-bold text-zinc-200 transition inline-flex items-center gap-1.5 shrink-0"
              >
                <span>{materiasSectionOpen ? 'Ocultar' : 'Abrir'}</span>
                <ChevronDown
                  className={
                    'w-3.5 h-3.5 text-zinc-400 transition-transform ' +
                    (materiasSectionOpen ? 'rotate-180' : '')
                  }
                />
              </button>
            </div>

            {materiasSectionOpen && (
              <div className="space-y-3 pt-0.5">
                <div className="bg-zinc-950/85 border border-zinc-800/80 rounded-2xl p-2.5 space-y-2">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                      Histórico de matérias
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setHistorySortMode('custom')}
                        className={
                          'px-2.5 py-1 rounded-full text-[10px] font-bold border transition ' +
                          (historySortMode === 'custom'
                            ? 'bg-zinc-800 border-zinc-600 text-zinc-100'
                            : 'bg-zinc-900 border-zinc-800 text-zinc-400')
                        }
                      >
                        Ordem livre
                      </button>
                      <button
                        type="button"
                        onClick={() => setHistorySortMode('alpha')}
                        className={
                          'px-2.5 py-1 rounded-full text-[10px] font-bold border transition ' +
                          (historySortMode === 'alpha'
                            ? 'bg-zinc-800 border-zinc-600 text-zinc-100'
                            : 'bg-zinc-900 border-zinc-800 text-zinc-400')
                        }
                      >
                        A–Z
                      </button>
                      <button
                        type="button"
                        onClick={() => setHistorySortMode('created_first')}
                        className={
                          'px-2.5 py-1 rounded-full text-[10px] font-bold border transition ' +
                          (historySortMode === 'created_first'
                            ? 'bg-zinc-800 border-zinc-600 text-zinc-100'
                            : 'bg-zinc-900 border-zinc-800 text-zinc-400')
                        }
                      >
                        Criadas
                      </button>
                    </div>
                  </div>

                  {(() => {
                    const createdList = (studies.subjects || []).map((s, idx) => ({
                      key: `created-${s.id}`,
                      name: s.name,
                      color: s.color,
                      isPreset: false,
                      orderIdx: idx,
                    }));
                    const existingNames = new Set(createdList.map((c) => c.name.trim().toLowerCase()));
                    const presetList = STUDY_COMMON_TEMPLATES
                      .filter((t) => !existingNames.has(t.name.trim().toLowerCase()))
                      .map((t, idx) => ({
                        key: `preset-${t.id || t.name}`,
                        name: t.name,
                        color: t.color,
                        isPreset: true,
                        orderIdx: createdList.length + idx,
                      }));
                    const combined = [...createdList, ...presetList];

                    const rankMap = new Map(customHistoryOrder.map((k, i) => [k, i]));
                    const ordered = [...combined].sort((a, b) => {
                      if (historySortMode === 'alpha') {
                        return a.name.localeCompare(b.name, 'pt-BR');
                      }
                      if (historySortMode === 'created_first') {
                        if (a.isPreset !== b.isPreset) return a.isPreset ? 1 : -1;
                        return a.orderIdx - b.orderIdx;
                      }
                      const ra = rankMap.has(a.key) ? rankMap.get(a.key) : 1000 + a.orderIdx;
                      const rb = rankMap.has(b.key) ? rankMap.get(b.key) : 1000 + b.orderIdx;
                      return ra - rb;
                    });

                    const reorderKeys = (sourceKey, targetKey) => {
                      if (!sourceKey || !targetKey || sourceKey === targetKey) return;
                      const keys = ordered.map((x) => x.key);
                      const fromIdx = keys.indexOf(sourceKey);
                      const toIdx = keys.indexOf(targetKey);
                      if (fromIdx === -1 || toIdx === -1) return;
                      const next = [...keys];
                      const [moved] = next.splice(fromIdx, 1);
                      next.splice(toIdx, 0, moved);
                      setCustomHistoryOrder(next);
                      setHistorySortMode('custom');
                    };

                    const clearHoldTimer = () => {
                      if (holdTimerRef.current) {
                        clearTimeout(holdTimerRef.current);
                        holdTimerRef.current = null;
                      }
                    };

                    const cancelHistoryDrag = () => {
                      clearHoldTimer();
                      activeDragKeyRef.current = '';
                      setArmedHistoryKey('');
                      setDraggedHistoryKey('');
                      setDragOverHistoryKey('');
                    };

                    const beginHoldHistory = (itemKey, clientX, clientY) => {
                      clearHoldTimer();
                      holdStartPosRef.current = { x: clientX, y: clientY };
                      setArmedHistoryKey(itemKey);
                      holdTimerRef.current = setTimeout(() => {
                        activeDragKeyRef.current = itemKey;
                        setDraggedHistoryKey(itemKey);
                        setDragOverHistoryKey(itemKey);
                      }, 400);
                    };

                    const moveHistoryByPoint = (clientX, clientY) => {
                      if (holdTimerRef.current && !activeDragKeyRef.current) {
                        const dx = Math.abs(clientX - holdStartPosRef.current.x);
                        const dy = Math.abs(clientY - holdStartPosRef.current.y);
                        if (dx > 8 || dy > 8) {
                          cancelHistoryDrag();
                          return;
                        }
                      }
                      const activeKey = activeDragKeyRef.current;
                      if (!activeKey) return;
                      const el = document.elementFromPoint(clientX, clientY);
                      const rowEl = el && el.closest ? el.closest('[data-history-key]') : null;
                      const hoverKey = rowEl ? rowEl.getAttribute('data-history-key') : '';
                      if (hoverKey && hoverKey !== activeKey) {
                        setDragOverHistoryKey(hoverKey);
                        reorderKeys(activeKey, hoverKey);
                      }
                    };

                    return (
                      <div
                        className="space-y-1.5 max-h-48 overflow-y-auto pr-0.5 select-none"
                        onPointerMove={(e) => {
                          if (activeDragKeyRef.current || holdTimerRef.current) {
                            moveHistoryByPoint(e.clientX, e.clientY);
                          }
                        }}
                        onPointerUp={cancelHistoryDrag}
                        onPointerCancel={cancelHistoryDrag}
                      >
                        {ordered.map((item) => {
                          const isDragging = draggedHistoryKey === item.key;
                          const isArmed = armedHistoryKey === item.key && !isDragging;
                          const isDragOver = dragOverHistoryKey === item.key && !isDragging;
                          return (
                            <div
                              key={item.key}
                              data-history-key={item.key}
                              className={
                                'flex items-center justify-between gap-2 bg-zinc-900/90 border rounded-xl px-2.5 py-2 text-xs transition ' +
                                (isDragging
                                  ? 'border-emerald-500/60 bg-zinc-800/90'
                                  : isArmed
                                    ? 'border-zinc-500'
                                    : isDragOver
                                      ? 'border-zinc-600'
                                      : 'border-zinc-800/80')
                              }
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                <span
                                  className="w-2.5 h-2.5 rounded-full shrink-0"
                                  style={{ backgroundColor: item.color }}
                                />
                                <span className="font-bold text-zinc-200 truncate">{item.name}</span>
                              </div>

                              <button
                                type="button"
                                aria-label={`Segure para mover ${item.name}`}
                                title="Clique e segure para mover"
                                onPointerDown={(e) => {
                                  e.stopPropagation();
                                  try {
                                    e.currentTarget.setPointerCapture(e.pointerId);
                                  } catch (_) {}
                                  beginHoldHistory(item.key, e.clientX, e.clientY);
                                }}
                                className={
                                  'w-7 h-7 rounded-full border inline-flex items-center justify-center touch-none shrink-0 transition ' +
                                  (isDragging
                                    ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300'
                                    : isArmed
                                      ? 'bg-zinc-800 border-zinc-500 text-zinc-100'
                                      : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-zinc-200')
                                }
                              >
                                <GripVertical className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    );
                  })()}
                </div>

                <form
                  onSubmit={handleCreateSubject}
                  className="bg-zinc-950/75 border border-zinc-800/80 rounded-2xl p-3.5 space-y-3 min-w-0"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-zinc-100">Nova matéria personalizada</span>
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
                    className="w-full bg-zinc-900 border border-zinc-800 focus:border-emerald-500/60 rounded-2xl px-3.5 py-2.5 text-xs text-zinc-100 focus:outline-none"
                  />

                  <div className="flex items-center gap-1.5 flex-wrap">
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

                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="space-y-1 min-w-0">
                      <span className="text-[11px] font-bold text-zinc-400 block px-1">
                        Ícone
                      </span>
                      <StudySelect
                        ariaLabel="Ícone da matéria"
                        value={newSubjIcon}
                        onChange={(e) => setNewSubjIcon(e.target.value)}
                      >
                        {STUDY_SUBJECT_ICONS.map((ic) => (
                          <option key={ic} value={ic}>
                            {STUDY_ICON_LABELS[ic] || ic}
                          </option>
                        ))}
                      </StudySelect>
                    </div>

                    <div className="space-y-1 min-w-0">
                      <span className="text-[11px] font-bold text-zinc-400 block px-1">
                        Prioridade
                      </span>
                      <StudySelect
                        ariaLabel="Prioridade da matéria"
                        value={newSubjPriority}
                        onChange={(e) => setNewSubjPriority(e.target.value)}
                      >
                        {Object.values(STUDY_PRIORITY_META).map((pr) => (
                          <option key={pr.id} value={pr.id}>
                            {pr.label}
                          </option>
                        ))}
                      </StudySelect>
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="w-full min-h-[40px] py-2.5 px-4 rounded-full bg-emerald-400 hover:bg-emerald-300 text-zinc-950 font-extrabold text-xs inline-flex items-center justify-center gap-1.5 transition"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Adicionar matéria</span>
                  </button>
                </form>
              </div>
            )}
          </section>

          {/* Etapa 9: Meta Semanal & Insight de Foco */}
          <section className="bg-zinc-900/80 border border-zinc-800/90 rounded-3xl p-4 space-y-2.5 min-w-0">
            <div className="flex items-center justify-between gap-2">
              <div className="inline-flex items-center gap-1.5">
                <Award className="w-4 h-4 text-sky-400 shrink-0" />
                <span className="text-xs font-extrabold text-zinc-100">Meta Semanal de Estudos</span>
              </div>
              <span className="text-xs font-extrabold text-sky-300 tabular-nums">
                {weeklyInsights.weekMin} / {weeklyInsights.weeklyGoal} min ({weeklyInsights.weeklyPct}%)
              </span>
            </div>

            <div className="w-full h-2 rounded-full bg-zinc-950 border border-zinc-800 overflow-hidden">
              <div
                className="h-full bg-sky-400 transition-all duration-300"
                style={{ width: `${weeklyInsights.weeklyPct}%` }}
              />
            </div>

            <div className="grid grid-cols-3 gap-2 pt-1 text-center">
              <div className="bg-zinc-950/85 border border-zinc-800/75 rounded-2xl p-2">
                <span className="text-[10px] text-zinc-400 block">Dias ativos</span>
                <strong className="text-xs font-extrabold text-zinc-100 tabular-nums">{weeklyInsights.activeDays}/7</strong>
              </div>
              <div className="bg-zinc-950/85 border border-zinc-800/75 rounded-2xl p-2">
                <span className="text-[10px] text-zinc-400 block">Média/dia</span>
                <strong className="text-xs font-extrabold text-zinc-100 tabular-nums">{weeklyInsights.avgDaily}m</strong>
              </div>
              <div className="bg-zinc-950/85 border border-zinc-800/75 rounded-2xl p-2">
                <span className="text-[10px] text-zinc-400 block">Tarefas abertas</span>
                <strong className="text-xs font-extrabold text-zinc-100 tabular-nums">{weeklyInsights.pendingTasks}</strong>
              </div>
            </div>

            {weeklyInsights.topSubject && (
              <p className="text-[11px] text-zinc-400">
                Matéria com maior tempo acumulado:{' '}
                <strong className="text-zinc-200">{weeklyInsights.topSubject.label}</strong> ({weeklyInsights.topSubject.minutes} min).
              </p>
            )}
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
              className="min-h-[38px] py-2 px-3 rounded-full bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/35 text-emerald-300 font-bold text-xs transition truncate"
            >
              Cronômetro
            </button>
            <button
              type="button"
              onClick={() => setSection('plan')}
              className="min-h-[38px] py-2 px-3 rounded-full bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-200 font-bold text-xs transition truncate"
            >
              Planejamento
            </button>
            <button
              type="button"
              onClick={() => setSection('cards')}
              className="min-h-[38px] py-2 px-3 rounded-full bg-violet-500/15 hover:bg-violet-500/25 border border-violet-500/35 text-violet-300 font-bold text-xs transition truncate"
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
            <div className="grid grid-cols-2 gap-1.5 bg-zinc-950 p-1.5 rounded-full border border-zinc-800/80">
              <button
                type="button"
                onClick={() => setTimerMode('pomodoro')}
                className={
                  'min-h-[36px] py-1.5 px-3 rounded-full text-xs font-bold transition ' +
                  (timer.mode === 'pomodoro' ? 'bg-emerald-400 text-zinc-950' : 'text-zinc-400 hover:text-zinc-200')
                }
              >
                Pomodoro
              </button>
              <button
                type="button"
                onClick={() => setTimerMode('free')}
                className={
                  'min-h-[36px] py-1.5 px-3 rounded-full text-xs font-bold transition ' +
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
                      'min-h-[34px] py-1.5 px-2.5 rounded-full text-[11px] font-bold border transition truncate ' +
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

            <div className="space-y-1">
              <span className="text-[11px] font-bold text-zinc-400 block">Matéria da sessão</span>
              <StudySelect
                ariaLabel="Matéria da sessão"
                value={timer.selectedSubjectId || ''}
                onChange={(e) => setTimerSubject(e.target.value)}
              >
                <option value="">Geral / Sem matéria específica</option>
                {studies.subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </StudySelect>
            </div>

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
                  className="min-h-[42px] py-2.5 px-4 rounded-full bg-emerald-400 hover:bg-emerald-300 text-zinc-950 font-extrabold text-xs inline-flex items-center justify-center gap-1.5 transition"
                >
                  <Play className="w-4 h-4" />
                  <span>{timer.status === 'paused' ? 'Retomar' : 'Iniciar'}</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={pauseTimer}
                  className="min-h-[42px] py-2.5 px-4 rounded-full bg-amber-400 hover:bg-amber-300 text-zinc-950 font-extrabold text-xs inline-flex items-center justify-center gap-1.5 transition"
                >
                  <Pause className="w-4 h-4" />
                  <span>Pausar</span>
                </button>
              )}

              <button
                type="button"
                onClick={resetTimer}
                className="min-h-[42px] py-2.5 px-4 rounded-full bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 text-zinc-200 font-bold text-xs inline-flex items-center justify-center gap-1.5 transition"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Zerar</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => finishAndSaveSession()}
              className="w-full min-h-[40px] py-2.5 px-4 rounded-full bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/35 text-sky-300 font-bold text-xs inline-flex items-center justify-center gap-1.5 transition"
            >
              <Save className="w-3.5 h-3.5" />
              <span>Concluir e registrar sessão agora</span>
            </button>
          </section>

          <section className="bg-zinc-900/80 border border-zinc-800/90 rounded-3xl p-4 space-y-2.5 min-w-0">
            <span className="text-xs font-bold text-zinc-200 block">Configuração de tempos (minutos)</span>
            <div className="grid grid-cols-3 gap-2">
              <label className="bg-zinc-950 border border-zinc-800 rounded-2xl p-2.5 space-y-1">
                <span className="text-[10px] text-zinc-400 block">
                  Foco ({STUDY_TIME_LIMITS.focusMin}–{STUDY_TIME_LIMITS.focusMax})
                </span>
                <input
                  type="number"
                  min={STUDY_TIME_LIMITS.focusMin}
                  max={STUDY_TIME_LIMITS.focusMax}
                  value={timer.focusMinutes}
                  onChange={(e) => updateTimerConfig({ focusMinutes: e.target.value })}
                  className="w-full bg-transparent text-xs font-bold text-zinc-100 tabular-nums focus:outline-none"
                />
              </label>

              <label className="bg-zinc-950 border border-zinc-800 rounded-2xl p-2.5 space-y-1">
                <span className="text-[10px] text-zinc-400 block">
                  Curta ({STUDY_TIME_LIMITS.shortBreakMin}–{STUDY_TIME_LIMITS.shortBreakMax})
                </span>
                <input
                  type="number"
                  min={STUDY_TIME_LIMITS.shortBreakMin}
                  max={STUDY_TIME_LIMITS.shortBreakMax}
                  value={timer.shortBreakMinutes}
                  onChange={(e) => updateTimerConfig({ shortBreakMinutes: e.target.value })}
                  className="w-full bg-transparent text-xs font-bold text-zinc-100 tabular-nums focus:outline-none"
                />
              </label>

              <label className="bg-zinc-950 border border-zinc-800 rounded-2xl p-2.5 space-y-1">
                <span className="text-[10px] text-zinc-400 block">
                  Longa ({STUDY_TIME_LIMITS.longBreakMin}–{STUDY_TIME_LIMITS.longBreakMax})
                </span>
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
              <StudySelect
                ariaLabel="Matéria da sessão manual"
                value={manualSubjectId || timer.selectedSubjectId || ''}
                onChange={(e) => setManualSubjectId(e.target.value)}
              >
                <option value="">Geral</option>
                {studies.subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </StudySelect>
              <input
                type="number"
                min={STUDY_TIME_LIMITS.sessionMinMinutes}
                max={STUDY_TIME_LIMITS.sessionMaxMinutes}
                value={manualMinutes}
                onChange={(e) => setManualMinutes(e.target.value)}
                placeholder="Minutos"
                className="w-full bg-zinc-950 border border-zinc-800 rounded-2xl px-3.5 py-2.5 text-xs font-bold text-zinc-100 tabular-nums focus:outline-none"
              />
            </div>
            <button
              type="button"
              onClick={() => finishAndSaveSession(manualMinutes, manualSubjectId || timer.selectedSubjectId)}
              className="w-full min-h-[38px] py-2 px-4 rounded-full bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 text-xs font-bold text-emerald-300 transition"
            >
              Salvar minutos estudados
            </button>
          </section>
        </div>
      )}

      {/* ETAPA 2: MATÉRIAS, TEMPLATES PRONTOS, CAPÍTULOS E TÓPICOS */}
      {section === 'subjects' && (
        <div className="space-y-3.5 min-w-0">
          <section className="bg-zinc-900/80 border border-zinc-800/90 rounded-3xl p-4 space-y-3 min-w-0">
            <div className="flex items-center justify-between gap-2">
              <div className="inline-flex items-center gap-1.5 min-w-0">
                <Sparkles className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <span className="text-xs font-extrabold text-zinc-100 truncate">Matérias</span>
              </div>
              <button
                type="button"
                onClick={() => setMateriasSectionOpen((prev) => !prev)}
                className="min-h-[32px] px-3.5 py-1.5 rounded-full bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 text-xs font-extrabold text-emerald-400 transition inline-flex items-center gap-1.5 shrink-0"
              >
                <span>Abrir e Ocultar</span>
                <ChevronDown
                  className={
                    'w-3.5 h-3.5 text-zinc-400 transition-transform ' +
                    (materiasSectionOpen ? 'rotate-180' : '')
                  }
                />
              </button>
            </div>

            {materiasSectionOpen && (
              <div className="space-y-3 pt-0.5">
                <div className="bg-zinc-950/85 border border-zinc-800/80 rounded-2xl p-2.5 space-y-2">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                      Histórico de matérias
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setHistorySortMode('custom')}
                        className={
                          'px-2.5 py-1 rounded-full text-[10px] font-bold border transition ' +
                          (historySortMode === 'custom'
                            ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                            : 'bg-zinc-900 border-zinc-800 text-zinc-400')
                        }
                      >
                        Ordem livre
                      </button>
                      <button
                        type="button"
                        onClick={() => setHistorySortMode('alpha')}
                        className={
                          'px-2.5 py-1 rounded-full text-[10px] font-bold border transition ' +
                          (historySortMode === 'alpha'
                            ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                            : 'bg-zinc-900 border-zinc-800 text-zinc-400')
                        }
                      >
                        A–Z
                      </button>
                      <button
                        type="button"
                        onClick={() => setHistorySortMode('created_first')}
                        className={
                          'px-2.5 py-1 rounded-full text-[10px] font-bold border transition ' +
                          (historySortMode === 'created_first'
                            ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                            : 'bg-zinc-900 border-zinc-800 text-zinc-400')
                        }
                      >
                        Criadas
                      </button>
                    </div>
                  </div>

                  {(() => {
                    const createdList = (studies.subjects || []).map((s, idx) => ({
                      key: `created-${s.id}`,
                      name: s.name,
                      color: s.color,
                      isPreset: false,
                      orderIdx: idx,
                    }));
                    const existingNames = new Set(createdList.map((c) => c.name.trim().toLowerCase()));
                    const presetList = STUDY_COMMON_TEMPLATES
                      .filter((t) => !existingNames.has(t.name.trim().toLowerCase()))
                      .map((t, idx) => ({
                        key: `preset-${t.id || t.name}`,
                        name: t.name,
                        color: t.color,
                        isPreset: true,
                        orderIdx: createdList.length + idx,
                      }));
                    const combined = [...createdList, ...presetList];

                    const rankMap = new Map(customHistoryOrder.map((k, i) => [k, i]));
                    const ordered = [...combined].sort((a, b) => {
                      if (historySortMode === 'alpha') {
                        return a.name.localeCompare(b.name, 'pt-BR');
                      }
                      if (historySortMode === 'created_first') {
                        if (a.isPreset !== b.isPreset) return a.isPreset ? 1 : -1;
                        return a.orderIdx - b.orderIdx;
                      }
                      const ra = rankMap.has(a.key) ? rankMap.get(a.key) : 1000 + a.orderIdx;
                      const rb = rankMap.has(b.key) ? rankMap.get(b.key) : 1000 + b.orderIdx;
                      return ra - rb;
                    });

                    const moveItem = (itemKey, mode) => {
                      const currentKeys = ordered.map((x) => x.key);
                      const idx = currentKeys.indexOf(itemKey);
                      if (idx === -1) return;
                      const next = [...currentKeys];
                      if (mode === 'top' && idx > 0) {
                        const [picked] = next.splice(idx, 1);
                        next.unshift(picked);
                      } else if (mode === 'up' && idx > 0) {
                        [next[idx - 1], next[idx]] = [next[idx], next[idx - 1]];
                      } else if (mode === 'down' && idx < next.length - 1) {
                        [next[idx + 1], next[idx]] = [next[idx], next[idx + 1]];
                      }
                      setCustomHistoryOrder(next);
                      setHistorySortMode('custom');
                    };

                    return (
                      <div className="space-y-1 max-h-40 overflow-y-auto pr-0.5">
                        {ordered.map((item, idx) => (
                          <div
                            key={item.key}
                            className="flex items-center justify-between gap-2 bg-zinc-900/90 border border-zinc-800/70 rounded-xl px-2.5 py-1.5 text-[11px]"
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <span
                                className="w-2 h-2 rounded-full shrink-0"
                                style={{ backgroundColor: item.color }}
                              />
                              <span className="font-bold text-zinc-200 truncate">{item.name}</span>
                            </div>
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={() => moveItem(item.key, 'top')}
                                disabled={idx === 0}
                                className="px-2 py-0.5 rounded-full bg-zinc-950 border border-zinc-800 text-[10px] font-semibold text-zinc-300 disabled:opacity-35 hover:border-zinc-700"
                              >
                                Topo
                              </button>
                              <button
                                type="button"
                                onClick={() => moveItem(item.key, 'up')}
                                disabled={idx === 0}
                                className="px-2 py-0.5 rounded-full bg-zinc-950 border border-zinc-800 text-[10px] font-semibold text-zinc-300 disabled:opacity-35 hover:border-zinc-700"
                              >
                                Cima
                              </button>
                              <button
                                type="button"
                                onClick={() => moveItem(item.key, 'down')}
                                disabled={idx === ordered.length - 1}
                                className="px-2 py-0.5 rounded-full bg-zinc-950 border border-zinc-800 text-[10px] font-semibold text-zinc-300 disabled:opacity-35 hover:border-zinc-700"
                              >
                                Baixo
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    );
                  })()}
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {STUDY_COMMON_TEMPLATES.map((tpl) => {
                    const alreadyAdded = existingSubjectNamesLower.has(tpl.name.toLowerCase());
                    return (
                      <button
                        key={tpl.id}
                        type="button"
                        onClick={() => handleQuickAddTemplate(tpl)}
                        className={
                          'min-h-[32px] px-3 py-1 rounded-full text-[11px] font-bold border transition inline-flex items-center gap-1.5 ' +
                          (alreadyAdded
                            ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                            : 'bg-zinc-950 hover:bg-zinc-800 border-zinc-800 text-zinc-200')
                        }
                      >
                        <span
                          className="w-2 h-2 rounded-full shrink-0"
                          style={{ backgroundColor: tpl.color }}
                        />
                        <span>{tpl.name}</span>
                        {alreadyAdded && <Check className="w-3 h-3 shrink-0" />}
                      </button>
                    );
                  })}
                </div>

                <form
                  onSubmit={handleCreateSubject}
                  className="bg-zinc-950/75 border border-zinc-800/80 rounded-2xl p-3.5 space-y-3 min-w-0"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-zinc-100">Nova matéria personalizada</span>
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
                    className="w-full bg-zinc-900 border border-zinc-800 focus:border-emerald-500/60 rounded-2xl px-3.5 py-2.5 text-xs text-zinc-100 focus:outline-none"
                  />

                  <div className="flex items-center gap-1.5 flex-wrap">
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

                  <div className="grid grid-cols-2 gap-2">
                    <StudySelect
                      ariaLabel="Ícone da matéria"
                      value={newSubjIcon}
                      onChange={(e) => setNewSubjIcon(e.target.value)}
                    >
                      {STUDY_SUBJECT_ICONS.map((ic) => (
                        <option key={ic} value={ic}>
                          {STUDY_ICON_LABELS[ic] || ic}
                        </option>
                      ))}
                    </StudySelect>

                    <StudySelect
                      ariaLabel="Prioridade da matéria"
                      value={newSubjPriority}
                      onChange={(e) => setNewSubjPriority(e.target.value)}
                    >
                      {Object.values(STUDY_PRIORITY_META).map((pr) => (
                        <option key={pr.id} value={pr.id}>
                          {pr.label}
                        </option>
                      ))}
                    </StudySelect>
                  </div>

                  <button
                    type="submit"
                    className="w-full min-h-[40px] py-2.5 px-4 rounded-full bg-emerald-400 hover:bg-emerald-300 text-zinc-950 font-extrabold text-xs inline-flex items-center justify-center gap-1.5 transition"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Adicionar matéria</span>
                  </button>
                </form>
              </div>
            )}
          </section>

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
                  'min-h-[34px] px-3.5 py-1.5 rounded-full text-[11px] font-bold border whitespace-nowrap transition ' +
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

                    <div className="space-y-3 min-w-0">
                      <button
                        type="button"
                        onClick={() => setExpandedSubjectId(isExp ? '' : subj.id)}
                        className="flex items-center gap-2.5 text-left min-w-0 w-full"
                      >
                        <SubjectIcon iconId={subj.icon} className="w-5 h-5 shrink-0" style={{ color: subj.color }} />
                        <span className="text-sm font-extrabold text-zinc-100 leading-snug truncate">
                          {subj.name}
                        </span>
                      </button>

                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <div className="flex items-center gap-2 flex-wrap min-w-0">
                          <div className="relative inline-flex items-center shrink-0">
                            <select
                              aria-label={`Status de ${subj.name}`}
                              value={subj.status}
                              onChange={(e) => updateSubject(subj.id, { status: e.target.value })}
                              className={
                                'appearance-none rounded-full border pl-3.5 pr-8 py-1.5 text-xs font-extrabold focus:outline-none cursor-pointer transition ' +
                                statusMeta.badgeClass
                              }
                            >
                              <option value="active" className="bg-zinc-900 text-zinc-100">
                                Ativa
                              </option>
                              <option value="paused" className="bg-zinc-900 text-zinc-100">
                                Pausada
                              </option>
                              <option value="completed" className="bg-zinc-900 text-zinc-100">
                                Concluída
                              </option>
                            </select>
                            <ChevronDown className="w-3.5 h-3.5 pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 opacity-80" />
                          </div>

                          <span
                            className={
                              'px-3 py-1.5 rounded-full border text-xs font-bold leading-none shrink-0 ' +
                              prioMeta.badgeClass
                            }
                          >
                            {prioMeta.label}
                          </span>

                          <span className="px-3 py-1.5 rounded-full bg-zinc-950/90 border border-zinc-800 text-xs font-semibold text-zinc-300 leading-none tabular-nums shrink-0">
                            {subj.chapters.length} cap.
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={() => deleteSubject(subj.id)}
                          title="Excluir matéria"
                          className="px-3.5 py-1.5 rounded-full bg-zinc-950/90 hover:bg-rose-500/15 border border-zinc-800 text-zinc-300 hover:text-rose-400 transition inline-flex items-center gap-1.5 text-xs font-bold leading-none shrink-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Excluir</span>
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
                            className="flex-1 min-w-0 bg-zinc-950 border border-zinc-800 rounded-2xl px-3 py-1.5 text-xs text-zinc-100 focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              if (addChapter(subj.id, chapDraft)) {
                                setChapterDrafts((prev) => ({ ...prev, [subj.id]: '' }));
                              }
                            }}
                            className="px-3 py-1.5 rounded-full bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-xs font-bold shrink-0"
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
                                      className="flex-1 min-w-0 bg-zinc-900 border border-zinc-800 rounded-xl px-2.5 py-1 text-[11px] text-zinc-100 focus:outline-none"
                                    />
                                    <button
                                      type="button"
                                      onClick={() => {
                                        if (addTopic(subj.id, cap.id, topDraft)) {
                                          setTopicDrafts((prev) => ({ ...prev, [cap.id]: '' }));
                                        }
                                      }}
                                      className="px-2.5 py-1 rounded-full bg-zinc-800 hover:bg-zinc-700 text-[11px] font-bold text-zinc-200 shrink-0"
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

      {/* ETAPA 5: PLANEJAMENTO E TAREFAS */}
      {section === 'plan' && (
        <div className="space-y-3.5 min-w-0">
          <div className="flex items-center justify-between gap-2 bg-zinc-900/80 border border-zinc-800/90 rounded-3xl p-2">
            <div className="grid grid-cols-3 gap-1 bg-zinc-950 p-1 rounded-full border border-zinc-800/80 flex-1">
              {[
                { id: 'tasks', label: `Tarefas (${studyTodos.filter((t) => !t.completed).length})` },
                { id: 'exams', label: `Provas (${studies.exams.length})` },
                { id: 'week', label: 'Semana' }
              ].map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setPlanSubTab(st.id)}
                  className={
                    'min-h-[34px] py-1.5 px-2 rounded-full text-[11px] font-bold transition truncate ' +
                    (planSubTab === st.id ? 'bg-emerald-400 text-zinc-950' : 'text-zinc-400 hover:text-zinc-200')
                  }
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
                className="p-2.5 rounded-full bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 text-emerald-400 shrink-0 transition"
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
                <span className="text-xs font-bold text-zinc-100 block">
                  Nova tarefa de estudo
                </span>
                <input
                  type="text"
                  maxLength={STUDY_TEXT_LIMITS.taskTitle}
                  value={taskTitleDraft}
                  onChange={(e) => setTaskTitleDraft(e.target.value.slice(0, STUDY_TEXT_LIMITS.taskTitle))}
                  placeholder="Ex: Resolver lista de exercícios cap. 3..."
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-2xl px-3.5 py-2.5 text-xs text-zinc-100 focus:outline-none focus:border-emerald-500/60"
                />
                <div className="grid grid-cols-2 gap-2">
                  <StudySelect
                    ariaLabel="Matéria da tarefa"
                    value={taskSubjectDraft}
                    onChange={(e) => setTaskSubjectDraft(e.target.value)}
                  >
                    <option value="">Sem matéria vinculada</option>
                    {studies.subjects.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </StudySelect>
                  <input
                    type="date"
                    value={taskDateDraft}
                    onChange={(e) => setTaskDateDraft(e.target.value)}
                    className="w-full min-w-0 bg-zinc-950 border border-zinc-800 rounded-2xl px-3.5 py-2.5 text-xs text-zinc-100 focus:outline-none"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <StudySelect
                    ariaLabel="Recorrência da tarefa"
                    value={taskRepeatDraft}
                    onChange={(e) => setTaskRepeatDraft(e.target.value)}
                  >
                    <option value="none">Sem recorrência</option>
                    <option value="daily">Diária</option>
                    <option value="weekdays">Dias úteis</option>
                    <option value="weekly">Semanal</option>
                  </StudySelect>
                  <StudySelect
                    ariaLabel="Prioridade da tarefa"
                    value={taskPriorityDraft}
                    onChange={(e) => setTaskPriorityDraft(e.target.value)}
                  >
                    <option value="high">Prioridade: Alta</option>
                    <option value="medium">Prioridade: Média</option>
                    <option value="low">Prioridade: Baixa</option>
                  </StudySelect>
                </div>
                <button
                  type="submit"
                  className="w-full min-h-[40px] py-2.5 px-4 rounded-full bg-emerald-400 hover:bg-emerald-300 text-zinc-950 font-extrabold text-xs transition"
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
                        className="flex items-start justify-between gap-2 bg-zinc-900/80 border border-zinc-800/90 rounded-2xl px-3.5 py-2.5"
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
                                  className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-zinc-950 border border-zinc-800"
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
                        <button
                          type="button"
                          onClick={() => deleteStudyTask(td.id)}
                          title="Excluir tarefa"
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
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-2xl px-3.5 py-2.5 text-xs text-zinc-100 focus:outline-none"
                />
                <div className="grid grid-cols-1 gap-2">
                  <StudySelect
                    ariaLabel="Matéria da prova"
                    value={examSubjectDraft}
                    onChange={(e) => setExamSubjectDraft(e.target.value)}
                  >
                    <option value="">Sem matéria vinculada</option>
                    {studies.subjects.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </StudySelect>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="date"
                      value={examDateDraft}
                      onChange={(e) => setExamDateDraft(e.target.value)}
                      className="w-full min-w-0 bg-zinc-950 border border-zinc-800 rounded-2xl px-3.5 py-2.5 text-xs text-zinc-100 focus:outline-none"
                    />
                    <input
                      type="time"
                      value={examTimeDraft}
                      onChange={(e) => setExamTimeDraft(e.target.value)}
                      className="w-full min-w-0 bg-zinc-950 border border-zinc-800 rounded-2xl px-3.5 py-2.5 text-xs text-zinc-100 focus:outline-none"
                    />
                  </div>
                </div>
                <input
                  type="text"
                  maxLength={STUDY_TEXT_LIMITS.examNote}
                  value={examNoteDraft}
                  onChange={(e) => setExamNoteDraft(e.target.value.slice(0, STUDY_TEXT_LIMITS.examNote))}
                  placeholder="Conteúdo cobrado ou observação (opcional)..."
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-2xl px-3.5 py-2.5 text-xs text-zinc-100 focus:outline-none"
                />
                <button
                  type="submit"
                  className="w-full min-h-[40px] py-2.5 px-4 rounded-full bg-rose-500/20 hover:bg-rose-500/30 border border-rose-500/40 text-rose-200 font-extrabold text-xs transition"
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
                              <span>
                                {ex.dateKey}
                                {ex.time ? ` às ${ex.time}` : ''}
                              </span>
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
                <div className="grid grid-cols-1 gap-2">
                  <StudySelect
                    ariaLabel="Dia da semana"
                    value={blockDayDraft}
                    onChange={(e) => setBlockDayDraft(Number(e.target.value))}
                  >
                    {STUDY_WEEKDAYS.map((wd) => (
                      <option key={wd.id} value={wd.id}>
                        {wd.full}
                      </option>
                    ))}
                  </StudySelect>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="time"
                      value={blockStartDraft}
                      onChange={(e) => setBlockStartDraft(e.target.value)}
                      className="w-full min-w-0 bg-zinc-950 border border-zinc-800 rounded-2xl px-3.5 py-2.5 text-xs text-zinc-100 focus:outline-none"
                    />
                    <input
                      type="number"
                      min={10}
                      max={360}
                      value={blockDurationDraft}
                      onChange={(e) => setBlockDurationDraft(e.target.value)}
                      placeholder="Duração (min)"
                      className="w-full min-w-0 bg-zinc-950 border border-zinc-800 rounded-2xl px-3.5 py-2.5 text-xs text-zinc-100 tabular-nums focus:outline-none"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 gap-2">
                  <StudySelect
                    ariaLabel="Matéria do bloco semanal"
                    value={blockSubjectDraft}
                    onChange={(e) => setBlockSubjectDraft(e.target.value)}
                  >
                    <option value="">Sem matéria específica</option>
                    {studies.subjects.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </StudySelect>
                  <input
                    type="text"
                    maxLength={STUDY_TEXT_LIMITS.chapterOrTopic}
                    value={blockLabelDraft}
                    onChange={(e) => setBlockLabelDraft(e.target.value.slice(0, STUDY_TEXT_LIMITS.chapterOrTopic))}
                    placeholder="Foco (ex: Revisão, Exercícios)"
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-2xl px-3.5 py-2.5 text-xs text-zinc-100 focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full min-h-[40px] py-2.5 px-4 rounded-full bg-emerald-400 hover:bg-emerald-300 text-zinc-950 font-extrabold text-xs transition"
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

      {/* ETAPA 6: ANOTAÇÕES COM FORMATAÇÃO FUNCIONAL E PRÉVIA */}
      {section === 'notes' && (
        <div className="space-y-3.5 min-w-0">
          <div className="bg-zinc-900/80 border border-zinc-800/90 rounded-3xl p-3.5 space-y-2.5 min-w-0">
            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
              <button
                type="button"
                onClick={() => setSelectedFolder('all')}
                className={
                  'min-h-[32px] px-3 py-1 rounded-full text-[11px] font-bold border whitespace-nowrap transition ' +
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
                    'min-h-[32px] px-3 py-1 rounded-full text-[11px] font-bold border whitespace-nowrap transition ' +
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
                className="flex-1 min-w-0 bg-zinc-950 border border-zinc-800 rounded-2xl px-3 py-2 text-xs text-zinc-100 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => {
                  if (createNoteFolder(newFolderDraft)) {
                    setNoteFolderDraft(newFolderDraft.trim());
                    setNewFolderDraft('');
                  }
                }}
                className="min-h-[36px] px-3.5 py-1.5 rounded-full bg-zinc-800 hover:bg-zinc-700 text-xs font-bold text-zinc-200 shrink-0"
              >
                + Pasta
              </button>
            </div>
          </div>

          <div className="bg-zinc-900/80 border border-zinc-800/90 rounded-3xl p-4 space-y-2.5 min-w-0">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-zinc-100">
                {editingNoteId ? 'Editando anotação' : 'Nova anotação'}
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setNotePreviewMode((p) => !p)}
                  className={
                    'px-3 py-1 rounded-full border text-[11px] font-bold transition ' +
                    (notePreviewMode
                      ? 'bg-sky-500/20 border-sky-500/45 text-sky-200'
                      : 'bg-zinc-950 border-zinc-800 text-sky-300')
                  }
                >
                  {notePreviewMode ? 'Voltar a editar' : 'Visualizar formatado'}
                </button>
                {editingNoteId && (
                  <button
                    type="button"
                    onClick={resetNoteEditor}
                    className="px-3 py-1 rounded-full bg-zinc-950 border border-zinc-800 text-[11px] text-zinc-400"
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
              className="w-full bg-zinc-950 border border-zinc-800 rounded-2xl px-3.5 py-2.5 text-xs font-bold text-zinc-100 focus:outline-none"
            />

            <div className="grid grid-cols-1 gap-2">
              <StudySelect
                ariaLabel="Pasta da anotação"
                value={noteFolderDraft}
                onChange={(e) => setNoteFolderDraft(e.target.value)}
              >
                {studies.noteFolders.map((fld) => (
                  <option key={fld} value={fld}>
                    Pasta: {fld}
                  </option>
                ))}
              </StudySelect>
              <StudySelect
                ariaLabel="Matéria da anotação"
                value={noteSubjectDraft}
                onChange={(e) => setNoteSubjectDraft(e.target.value)}
              >
                <option value="">Sem matéria vinculada</option>
                {studies.subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </StudySelect>
            </div>

            <div className="flex items-center gap-1.5 flex-wrap">
              <button
                type="button"
                onClick={() => applyNoteFormatting('bold')}
                className="px-3 py-1.5 rounded-full bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 text-xs font-bold text-zinc-200 inline-flex items-center gap-1 transition"
              >
                <Bold className="w-3 h-3 text-emerald-400" />
                <span>Negrito</span>
              </button>
              <button
                type="button"
                onClick={() => applyNoteFormatting('italic')}
                className="px-3 py-1.5 rounded-full bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 text-xs font-bold text-zinc-200 inline-flex items-center gap-1 transition"
              >
                <Italic className="w-3 h-3 text-sky-300" />
                <span>Itálico</span>
              </button>
              <button
                type="button"
                onClick={() => applyNoteFormatting('heading')}
                className="px-3 py-1.5 rounded-full bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 text-xs font-bold text-zinc-200 transition"
              >
                Título
              </button>
              <button
                type="button"
                onClick={() => applyNoteFormatting('list')}
                className="px-3 py-1.5 rounded-full bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 text-xs font-bold text-zinc-200 inline-flex items-center gap-1 transition"
              >
                <List className="w-3 h-3 text-amber-300" />
                <span>Lista</span>
              </button>
            </div>

            {notePreviewMode ? (
              <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-3.5 min-h-[120px] space-y-1.5">
                {noteBodyDraft.trim() ? (
                  renderFormattedNoteBody(noteBodyDraft)
                ) : (
                  <span className="text-xs text-zinc-500">Nada para visualizar ainda.</span>
                )}
              </div>
            ) : (
              <div className="space-y-2">
                <textarea
                  ref={noteTextareaRef}
                  rows={5}
                  maxLength={STUDY_TEXT_LIMITS.noteBody}
                  value={noteBodyDraft}
                  onChange={(e) => setNoteBodyDraft(e.target.value.slice(0, STUDY_TEXT_LIMITS.noteBody))}
                  placeholder="Escreva seu resumo... Use **negrito**, *itálico*, ## Título ou - item."
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-2xl p-3 text-xs text-zinc-100 leading-relaxed focus:outline-none focus:border-emerald-500/60"
                />
                {noteBodyDraft.trim() && (
                  <div className="bg-zinc-950/70 border border-zinc-800/70 rounded-2xl p-3 space-y-1">
                    <span className="text-[10px] font-bold uppercase text-zinc-500 block">
                      Prévia ao vivo
                    </span>
                    {renderFormattedNoteBody(noteBodyDraft)}
                  </div>
                )}
              </div>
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
                className="min-h-[38px] py-2 px-4 rounded-full bg-emerald-400 hover:bg-emerald-300 text-zinc-950 font-extrabold text-xs transition"
              >
                {editingNoteId ? 'Atualizar nota' : 'Salvar nota'}
              </button>
            </div>
          </div>

          <div className="space-y-2 min-w-0">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={noteSearch}
                onChange={(e) => setNoteSearch(e.target.value)}
                placeholder="Buscar nas anotações..."
                className="w-full bg-zinc-900 border border-zinc-800 rounded-2xl pl-9 pr-3.5 py-2.5 text-xs text-zinc-100 focus:outline-none"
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
                            <span className="px-2 py-0.5 rounded-full bg-zinc-950 border border-zinc-800">
                              {nt.folder}
                            </span>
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
                        <div className="pt-1 space-y-0.5 max-h-24 overflow-hidden">
                          {renderFormattedNoteBody(nt.body.slice(0, 220))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ETAPA 7: FLASHCARDS E REVISÃO ESPAÇADA */}
      {section === 'cards' && (
        <div className="space-y-3.5 min-w-0">
          <div className="bg-zinc-900/80 border border-zinc-800/90 rounded-3xl p-2.5 space-y-2">
            <div className="grid grid-cols-2 gap-1 bg-zinc-950 p-1 rounded-full border border-zinc-800/80">
              <button
                type="button"
                onClick={() => setCardsMode('review')}
                className={
                  'min-h-[34px] py-1.5 px-3 rounded-full text-[11px] font-bold transition truncate ' +
                  (cardsMode === 'review' ? 'bg-emerald-400 text-zinc-950' : 'text-zinc-400 hover:text-zinc-200')
                }
              >
                Revisar hoje ({dueCardsQueue.length})
              </button>
              <button
                type="button"
                onClick={() => setCardsMode('manage')}
                className={
                  'min-h-[34px] py-1.5 px-3 rounded-full text-[11px] font-bold transition truncate ' +
                  (cardsMode === 'manage' ? 'bg-emerald-400 text-zinc-950' : 'text-zinc-400 hover:text-zinc-200')
                }
              >
                Criar / Baralho ({studies.flashcards.length})
              </button>
            </div>

            <StudySelect
              compact
              ariaLabel="Filtrar flashcards por matéria"
              value={cardSubjectFilter}
              onChange={(e) => setCardSubjectFilter(e.target.value)}
            >
              <option value="all">Todas as matérias</option>
              {studies.subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </StudySelect>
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
                        <span className="font-bold text-violet-300 truncate">{subj ? subj.name : 'Geral'}</span>
                        <span className="tabular-nums shrink-0">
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
                          className="w-full min-h-[40px] py-2.5 px-4 rounded-full bg-violet-500/20 hover:bg-violet-500/30 border border-violet-500/40 text-violet-200 font-extrabold text-xs transition"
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
                              {
                                id: 'again',
                                label: 'De novo',
                                sub: '1d',
                                cls: 'bg-rose-500/15 border-rose-500/35 text-rose-300'
                              },
                              {
                                id: 'hard',
                                label: 'Difícil',
                                sub: 'Curto',
                                cls: 'bg-amber-500/15 border-amber-500/35 text-amber-300'
                              },
                              {
                                id: 'good',
                                label: 'Bom',
                                sub: 'Normal',
                                cls: 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300'
                              },
                              {
                                id: 'easy',
                                label: 'Fácil',
                                sub: 'Longo',
                                cls: 'bg-sky-500/15 border-sky-500/35 text-sky-300'
                              }
                            ].map((btn) => (
                              <button
                                key={btn.id}
                                type="button"
                                onClick={() => {
                                  reviewFlashcard(currentCard.id, btn.id);
                                  setFlippedCardId('');
                                }}
                                className={`py-2 px-1 rounded-2xl border text-center transition ${btn.cls}`}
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

                <StudySelect
                  ariaLabel="Matéria do novo flashcard"
                  value={cardSubjectDraft}
                  onChange={(e) => setCardSubjectDraft(e.target.value)}
                >
                  <option value="">Sem matéria vinculada</option>
                  {studies.subjects.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </StudySelect>

                <textarea
                  rows={2}
                  maxLength={STUDY_TEXT_LIMITS.flashcardFront}
                  value={cardFrontDraft}
                  onChange={(e) => setCardFrontDraft(e.target.value.slice(0, STUDY_TEXT_LIMITS.flashcardFront))}
                  placeholder="Frente / Pergunta (até 200 caracteres)..."
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-2xl p-3 text-xs text-zinc-100 focus:outline-none"
                />

                <textarea
                  rows={3}
                  maxLength={STUDY_TEXT_LIMITS.flashcardBack}
                  value={cardBackDraft}
                  onChange={(e) => setCardBackDraft(e.target.value.slice(0, STUDY_TEXT_LIMITS.flashcardBack))}
                  placeholder="Verso / Resposta (até 500 caracteres)..."
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-2xl p-3 text-xs text-zinc-100 focus:outline-none"
                />

                <button
                  type="submit"
                  className="w-full min-h-[40px] py-2.5 px-4 rounded-full bg-emerald-400 hover:bg-emerald-300 text-zinc-950 font-extrabold text-xs transition"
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

      {/* ETAPA 8 + ETAPA 10: HISTÓRICO, BUSCA RÁPIDA & EXPORTAÇÃO DE RESUMO */}
      {section === 'history' && (
        <div className="space-y-3.5 min-w-0">
          <section className="bg-zinc-900/80 border border-zinc-800/90 rounded-3xl p-4 space-y-2.5 min-w-0">
            <span className="text-xs font-bold text-zinc-100 block">Busca rápida em Estudos</span>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={globalStudyQuery}
                onChange={(e) => setGlobalStudyQuery(e.target.value)}
                placeholder="Buscar matérias, tarefas, provas, notas ou cards..."
                className="w-full bg-zinc-950 border border-zinc-800 rounded-2xl pl-9 pr-3.5 py-2.5 text-xs text-zinc-100 focus:outline-none focus:border-emerald-500/60"
              />
            </div>

            {globalSearchResults && (
              <div className="space-y-2 pt-1 text-xs">
                <div className="text-[11px] text-zinc-400">
                  Matérias: <strong className="text-zinc-200">{globalSearchResults.subjects.length}</strong> • Tarefas:{' '}
                  <strong className="text-zinc-200">{globalSearchResults.tasks.length}</strong> • Provas:{' '}
                  <strong className="text-zinc-200">{globalSearchResults.exams.length}</strong> • Notas:{' '}
                  <strong className="text-zinc-200">{globalSearchResults.notes.length}</strong> • Cards:{' '}
                  <strong className="text-zinc-200">{globalSearchResults.cards.length}</strong>
                </div>

                {globalSearchResults.notes.slice(0, 3).map((n) => (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => {
                      startEditingNote(n);
                      setSection('notes');
                    }}
                    className="w-full text-left bg-zinc-950 border border-zinc-800/80 rounded-xl px-3 py-2"
                  >
                    <span className="font-bold text-emerald-300 block truncate">Nota: {n.title}</span>
                    <span className="text-[11px] text-zinc-400 line-clamp-1">{n.body}</span>
                  </button>
                ))}

                {globalSearchResults.cards.slice(0, 3).map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => {
                      setCardsMode('manage');
                      setSection('cards');
                    }}
                    className="w-full text-left bg-zinc-950 border border-zinc-800/80 rounded-xl px-3 py-2"
                  >
                    <span className="font-bold text-violet-300 block truncate">Card: {c.front}</span>
                    <span className="text-[11px] text-zinc-400 line-clamp-1">{c.back}</span>
                  </button>
                ))}
              </div>
            )}
          </section>

          <section className="bg-zinc-900/80 border border-zinc-800/90 rounded-3xl p-4 space-y-3 min-w-0">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-zinc-100">Tempo acumulado por matéria</span>
              <span className="text-xs font-extrabold text-emerald-400 tabular-nums shrink-0">
                {sessionStats.totalMinutes} min no filtro
              </span>
            </div>

            {sessionStats.totalsBySubject.length === 0 ? (
              <p className="text-xs text-zinc-400">Nenhuma sessão registrada ainda.</p>
            ) : (
              <div className="space-y-2">
                {sessionStats.totalsBySubject.map((item) => (
                  <div
                    key={item.key}
                    className="flex items-center justify-between gap-3 bg-zinc-950/90 border border-zinc-800/75 rounded-2xl px-3.5 py-2.5 text-xs min-w-0"
                  >
                    <div className="flex items-center gap-2 min-w-0 flex-1">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: item.color }}
                      />
                      <span className="font-bold text-zinc-200 truncate">{item.label}</span>
                    </div>
                    <span className="text-[11px] font-semibold text-zinc-400 tabular-nums shrink-0">
                      {item.minutes} min ({item.count}x)
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="bg-zinc-900/80 border border-zinc-800/90 rounded-3xl p-4 space-y-2.5 min-w-0">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <span className="text-xs font-bold text-zinc-100">Sessões recentes</span>
              <div className="w-full sm:w-44">
                <StudySelect
                  compact
                  ariaLabel="Filtrar histórico por matéria"
                  value={historySubjectFilter}
                  onChange={(e) => setHistorySubjectFilter(e.target.value)}
                >
                  <option value="all">Todas as matérias</option>
                  <option value="__geral__">Geral</option>
                  {studies.subjects.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </StudySelect>
              </div>
            </div>

            {sessionStats.filteredSessions.length === 0 ? (
              <div className="bg-zinc-950/80 border border-zinc-800/75 rounded-2xl p-3.5 text-center text-xs text-zinc-400">
                Nenhuma sessão encontrada para este filtro.
              </div>
            ) : (
              <div className="space-y-1.5">
                {sessionStats.filteredSessions.slice(0, 30).map((ses) => (
                  <div
                    key={ses.id}
                    className="flex items-center justify-between gap-2 bg-zinc-950/85 border border-zinc-800/75 rounded-2xl px-3 py-2 text-xs"
                  >
                    <div className="min-w-0">
                      <span className="font-bold text-zinc-100 truncate block">{ses.subjectName || 'Geral'}</span>
                      <span className="text-[10px] text-zinc-400 tabular-nums">
                        {ses.dateKey} • {ses.mode === 'free' ? 'Cronômetro livre' : 'Pomodoro'}
                      </span>
                    </div>
                    <span className="font-extrabold text-emerald-400 tabular-nums shrink-0">
                      +{ses.minutes} min
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Etapa 10: Exportar / Copiar Resumo de Estudos */}
          <section className="bg-zinc-900/80 border border-zinc-800/90 rounded-3xl p-4 space-y-2.5 min-w-0">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-zinc-100">Exportar resumo de estudos</span>
              <button
                type="button"
                onClick={handleCopySummary}
                className="min-h-[34px] px-3.5 py-1.5 rounded-full bg-emerald-400 hover:bg-emerald-300 text-zinc-950 text-xs font-extrabold inline-flex items-center gap-1.5 transition shrink-0"
              >
                {copiedSummary ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedSummary ? 'Copiado!' : 'Copiar resumo'}</span>
              </button>
            </div>
            <pre className="bg-zinc-950 border border-zinc-800/80 rounded-2xl p-3 text-[11px] text-zinc-300 whitespace-pre-wrap break-words font-sans">
              {buildStudyExportText()}
            </pre>
          </section>
        </div>
      )}
    </div>
  );
}
