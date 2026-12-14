import { useMemo, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  Circle,
  Clock,
  Flame,
  FolderPlus,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Save,
  Target,
  Trash2
} from 'lucide-react';
import {
  STUDY_PRIORITY_META,
  STUDY_STATUS_META,
  STUDY_SUBJECT_COLORS,
  STUDY_SUBJECT_ICONS,
  STUDY_TEXT_LIMITS,
  STUDY_TIME_LIMITS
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

export default function StudiesTab({ studiesApi }) {
  const {
    studies,
    timer,
    displayMs,
    dashboardMetrics,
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
    finishAndSaveSession
  } = studiesApi;

  const [section, setSection] = useState('overview'); // 'overview' | 'timer' | 'subjects'

  // Estado para criação de matéria
  const [newSubjName, setNewSubjName] = useState('');
  const [newSubjColor, setNewSubjColor] = useState(STUDY_SUBJECT_COLORS[0]);
  const [newSubjIcon, setNewSubjIcon] = useState(STUDY_SUBJECT_ICONS[0]);
  const [newSubjPriority, setNewSubjPriority] = useState('medium');
  const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'active' | 'paused' | 'completed'

  // Estado para capítulos e tópicos por matéria
  const [chapterDrafts, setChapterDrafts] = useState({});
  const [topicDrafts, setTopicDrafts] = useState({});
  const [expandedSubjectId, setExpandedSubjectId] = useState('');

  // Registro manual rápido de sessão
  const [manualMinutes, setManualMinutes] = useState('30');
  const [manualSubjectId, setManualSubjectId] = useState('');

  const filteredSubjects = useMemo(() => {
    const list = Array.isArray(studies.subjects) ? studies.subjects : [];
    const base = statusFilter === 'all' ? list : list.filter((s) => s.status === statusFilter);
    return [...base].sort((a, b) => (STUDY_PRIORITY_META[b.priority]?.rank || 2) - (STUDY_PRIORITY_META[a.priority]?.rank || 2));
  }, [studies.subjects, statusFilter]);

  const handleCreateSubject = (e) => {
    e.preventDefault();
    const ok = addSubject({
      name: newSubjName,
      color: newSubjColor,
      icon: newSubjIcon,
      priority: newSubjPriority,
      status: 'active'
    });
    if (ok) {
      setNewSubjName('');
    }
  };

  const maxBarMinutes = useMemo(() => {
    const vals = dashboardMetrics.last7Days.map((d) => d.minutes);
    return Math.max(dashboardMetrics.goalMinutes || 60, ...vals, 15);
  }, [dashboardMetrics]);

  return (
    <div className="space-y-4 min-w-0">
      {/* Navegação interna de Estudos (Etapas 2, 3 e 4) */}
      <div className="grid grid-cols-3 gap-1.5 bg-zinc-950 p-1 rounded-2xl border border-zinc-800/80">
        {[
          { id: 'overview', label: 'Painel' },
          { id: 'timer', label: 'Cronômetro' },
          { id: 'subjects', label: 'Matérias' }
        ].map((tab) => {
          const active = section === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSection(tab.id)}
              className={
                'py-2 px-2 rounded-xl text-xs font-bold transition truncate ' +
                (active ? 'bg-emerald-400 text-zinc-950 shadow-sm' : 'text-zinc-400 hover:text-zinc-200')
              }
            >
              {tab.label}
            </button>
          );
        })}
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
              <span className="text-[10px] font-bold text-zinc-400 uppercase block">Conteúdo</span>
              <strong className="text-sm font-extrabold text-zinc-100 tabular-nums block">
                {dashboardMetrics.activeSubjectsCount}/{dashboardMetrics.subjectsCount} matérias ativas
              </strong>
              <span className="text-[11px] text-zinc-400 tabular-nums block">
                {dashboardMetrics.doneTopics}/{dashboardMetrics.totalTopics} tópicos concluídos
              </span>
            </div>
          </div>

          {/* Mini-gráfico semanal em barras */}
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

          {/* Ação rápida para ir ao cronômetro ou matérias */}
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setSection('timer')}
              className="py-2.5 px-3 rounded-2xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/35 text-emerald-300 font-bold text-xs transition"
            >
              Abrir Cronômetro
            </button>
            <button
              type="button"
              onClick={() => setSection('subjects')}
              className="py-2.5 px-3 rounded-2xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-200 font-bold text-xs transition"
            >
              Gerenciar Matérias
            </button>
          </div>
        </div>
      )}

      {/* ETAPA 3: CRONÔMETRO (LIVRE E POMODORO) */}
      {section === 'timer' && (
        <div className="space-y-3.5 min-w-0">
          <section className="bg-zinc-900/80 border border-zinc-800/90 rounded-3xl p-4 space-y-3.5 min-w-0">
            <div className="flex items-center justify-between gap-2">
              <div className="grid grid-cols-2 gap-1 bg-zinc-950 p-1 rounded-xl border border-zinc-800/80 flex-1">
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
            </div>

            {timer.mode === 'pomodoro' && (
              <div className="grid grid-cols-3 gap-1.5">
                {[
                  { id: 'focus', label: `Foco (${timer.focusMinutes}m)` },
                  { id: 'shortBreak', label: `Pausa curta (${timer.shortBreakMinutes}m)` },
                  { id: 'longBreak', label: `Pausa longa (${timer.longBreakMinutes}m)` }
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

            {/* Seleção da matéria */}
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

            {/* Mostrador principal */}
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
                Ciclos concluídos: {timer.completedFocusCycles || 0} • Salva em segundo plano via horário exato
              </span>
            </div>

            {/* Controles de iniciar / pausar / zerar / salvar */}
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

          {/* Configuração de durações */}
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

          {/* Registro manual rápido de sessão */}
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

          {/* Sessões recentes */}
          {studies.sessions.length > 0 && (
            <section className="bg-zinc-900/80 border border-zinc-800/90 rounded-3xl p-4 space-y-2 min-w-0">
              <span className="text-xs font-bold text-zinc-200 block">Sessões recentes</span>
              <div className="space-y-1.5 max-h-48 overflow-y-auto pr-0.5">
                {studies.sessions.slice(0, 12).map((ses) => (
                  <div
                    key={ses.id}
                    className="flex items-center justify-between gap-2 bg-zinc-950/80 border border-zinc-800/70 rounded-xl px-3 py-2 text-xs"
                  >
                    <div className="min-w-0">
                      <span className="font-bold text-zinc-100 block truncate">{ses.subjectName}</span>
                      <span className="text-[10px] text-zinc-400 tabular-nums">
                        {ses.dateKey} • {ses.mode === 'free' ? 'Livre' : 'Pomodoro'}
                      </span>
                    </div>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-[11px] font-extrabold tabular-nums shrink-0">
                      +{ses.minutes} min
                    </span>
                  </div>
                ))}
              </div>
            </section>
          )}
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

          {/* Filtro por status */}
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

          {/* Lista de matérias */}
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

                    {/* Capítulos e tópicos */}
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

                                  {/* Tópicos do capítulo */}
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
    </div>
  );
}
