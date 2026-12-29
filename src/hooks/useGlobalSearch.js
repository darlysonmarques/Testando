import { getFinanceCategoriesList } from '../utils/financeHelpers.js';
import { requestOpen, scrollInSheet } from '../utils/openRequest.js';
import React, { useState } from 'react';
import { formatShortDatePt } from '../utils/dates.js';
import { formatSleepMinutes, normalizeSearchText } from '../utils/formatters.js';

/**
 * Busca global: indexa tarefas, notas, treinos, finanças etc., filtra por categoria e abre o resultado na tela certa.
 */
export function useGlobalSearch({ startEditingAlarm, handleOpenSleepDayInCalendar, openEditRoutineTemplate, setActiveTab, setDiarySubTab, setFinanceMonthFilter, setNutritionSubTab, setPendingScrollTarget, setSelfCareModuleOpen, setShowDiaryPanel, setShowSleepPanel, setState, setStepsModuleOpen, setTasksSectionMode, setTodaySubTab, setWorkoutSubTab, startActiveWorkoutSession, startEditingNote, startEditingTodo, state, setShowFastingPanel, setAlarmSubTab, setTodoViewFilter, setTodoAreaFilter, setTodoPriorityFilter, setTodoSearchQuery, setNoteAreaFilter, setNoteSearchQuery, setRecAreaFilter, setRecSearchQuery }) {
  const [globalSearchOpen, setGlobalSearchOpen] = useState(false);

  const [globalSearchQuery, setGlobalSearchQuery] = useState('');

  const [globalSearchCategory, setGlobalSearchCategory] = useState('all');

  const globalSearchItems = React.useMemo(() => {
    const items = [];
    const seenIds = new Set();
    const pushUnique = (entry) => {
      if (!entry || !entry.id || seenIds.has(entry.id)) return;
      seenIds.add(entry.id);
      items.push(entry);
    };

    // 1. Fichas de treino completas (inclui exercícios internos na busca sem poluir com itens avulsos)
    const routinesList = Array.isArray(state.routines) ? state.routines : [];
    routinesList.forEach((rt, idx) => {
      if (!rt) return;
      const rtName = String(rt.name || 'Ficha de treino').trim();
      const rtFocus = String(rt.focus || '').trim();
      const rtExs = Array.isArray(rt.exercises) ? rt.exercises : [];
      const exNames = rtExs.map((ex) => String(ex?.name || '').trim()).filter(Boolean);
      const exMuscles = rtExs.map((ex) => String(ex?.muscle || '').trim()).filter(Boolean);
      const previewExs = exNames.slice(0, 3).join(', ');
      const extraCount = exNames.length > 3 ? ` +${exNames.length - 3}` : '';
      const metaParts = [
        rtFocus || 'Ficha completa',
        `${rtExs.length} exercício(s)`,
        previewExs ? `${previewExs}${extraCount}` : ''
      ].filter(Boolean);
      pushUnique({
        id: 'gs-routine-' + (rt.id || idx),
        category: 'exercises',
        categoryLabel: 'Treino',
        title: rtName,
        subtitle: metaParts.join(' • '),
        searchBlob: normalizeSearchText(
          `${rtName} ${rtFocus} ${exNames.join(' ')} ${exMuscles.join(' ')} ficha treino exercicio`
        ),
        targetTab: 'workout',
        targetWorkoutSubTab: 'workout',
        routineId: rt.id || null,
        routineObj: rt
      });
    });

    // 2. Notas
    const notesList = Array.isArray(state.notes) ? state.notes : [];
    notesList.forEach((n, idx) => {
      if (!n) return;
      const title = String(n.title || 'Nota sem título').trim();
      const content = String(n.content || '').trim();
      const area = String(n.area || '').trim();
      pushUnique({
        id: 'gs-note-' + (n.id || idx),
        category: 'notes',
        categoryLabel: 'Nota',
        title,
        subtitle: content ? `${area ? `[${area}] ` : ''}${content}` : (area ? `Área: ${area}` : 'Nota salva'),
        searchBlob: normalizeSearchText(`${title} ${content} ${area} nota`),
        targetTab: 'today',
        targetTodaySubTab: 'tasks',
        targetTasksSectionMode: 'notes',
        scrollTarget: n.id ? 'item-note-' + n.id : 'TOP',
        editNoteObj: n
      });
    });

    // 3. Despesas / Lançamentos financeiros
    const finEntries = Array.isArray(state.finances?.entries) ? state.finances.entries : [];
    finEntries.forEach((fe, idx) => {
      if (!fe) return;
      const title = String(fe.title || (fe.kind === 'income' ? 'Entrada' : 'Despesa')).trim();
      const amt = Number(fe.amount) || 0;
      const amtFmt = amt.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
      const kindLabel = fe.kind === 'income' ? 'Entrada' : 'Despesa';
      const linkedFinAlarm = fe.id && Array.isArray(state.alarms)
        ? state.alarms.find((al) => al && al.linkedFinanceId === fe.id)
        : null;
      const finTime = linkedFinAlarm && linkedFinAlarm.time ? String(linkedFinAlarm.time).trim() : '';
      const catLabel = fe.kind === 'income' ? '' : (getFinanceCategoriesList(state.finances).find((c) => c.id === fe.expenseType)?.label || '');
      const brDate = (k) => (k ? String(k).split('-').reverse().join('/') : '');
      const extraMeta = [catLabel, brDate(fe.dueDate || fe.dateKey), finTime].filter(Boolean).join(' • ');
      pushUnique({
        id: 'gs-fin-' + (fe.id || idx),
        category: 'expenses',
        categoryLabel: kindLabel,
        title: `${title} • ${amtFmt}`,
        subtitle: extraMeta ? `${kindLabel} • ${extraMeta}` : `${kindLabel} financeira`,
        searchBlob: normalizeSearchText(`${title} ${amt} ${amtFmt} ${amt.toFixed(2).replace('.', ',')} ${catLabel} ${brDate(fe.dueDate)} ${kindLabel} ${fe.expenseType || ''} ${fe.dueDate || ''} ${fe.dateKey || ''} despesa financa`),
        targetTab: 'today',
        targetTodaySubTab: 'finance',
        financeMonthKey: fe.monthKey || (fe.date ? String(fe.date).slice(0, 7) : ''),
        scrollTarget: fe.id ? 'item-fin-' + fe.id : 'TOP'
      });
    });

    const alarmsList = Array.isArray(state.alarms) ? state.alarms : [];

    // 4. Tarefas
    const priorityMap = {
      high: 'Alta',
      alta: 'Alta',
      medium: 'Média',
      media: 'Média',
      média: 'Média',
      low: 'Baixa',
      baixa: 'Baixa'
    };
    const todosList = Array.isArray(state.todos) ? state.todos : [];
    todosList.forEach((td, idx) => {
      if (!td) return;
      const title = String(td.title || 'Tarefa').trim();
      const statusTxt = td.completed ? 'Concluída' : 'Pendente';
      const rawPrio = String(td.priority || '').trim();
      const prioLabel = priorityMap[rawPrio.toLowerCase()] || rawPrio;
      const linkedAlarm = td.id ? alarmsList.find((al) => al && al.linkedTodoId === td.id) : null;
      const reminderTime = linkedAlarm && linkedAlarm.time ? String(linkedAlarm.time).trim() : String(td.reminderTime || '').trim();
      const meta = [statusTxt, td.area, prioLabel, td.dueDate, reminderTime].filter(Boolean).join(' • ');
      pushUnique({
        id: 'gs-todo-' + (td.id || idx),
        category: 'tasks',
        categoryLabel: 'Tarefa',
        title,
        subtitle: meta || 'Tarefa',
        searchBlob: normalizeSearchText(`${title} ${statusTxt} ${td.area || ''} ${prioLabel} ${rawPrio} ${td.dueDate || ''} ${reminderTime} tarefa lembrete`),
        targetTab: 'today',
        targetTodaySubTab: 'tasks',
        targetTasksSectionMode: 'tasks',
        scrollTarget: td.id ? 'item-todo-' + td.id : 'TOP',
        editTodoObj: td
      });
    });

    // 5. Alimentos / Refeições
    const calLogs = Array.isArray(state.calorieLogs) ? state.calorieLogs : [];
    calLogs.forEach((cl, idx) => {
      if (!cl) return;
      const name = String(cl.name || 'Alimento').trim();
      const kcal = Number(cl.kcal) || 0;
      const timeStr = cl.time ? ` às ${cl.time}` : '';
      pushUnique({
        id: 'gs-food-' + (cl.id || idx),
        category: 'foods',
        categoryLabel: 'Alimento',
        title: `${name} • ${kcal} kcal`,
        subtitle: `Registro alimentar${timeStr}`,
        searchBlob: normalizeSearchText(`${name} ${kcal} kcal ${cl.time || ''} alimento refeicao nutricao`),
        targetTab: 'nutrition',
        targetNutritionSubTab: 'calories',
        scrollTarget: cl.id ? 'item-meal-' + cl.id : 'section-meals-today',
        scrollFallback: 'section-meals-today'
      });
    });

    // 6. Gravações
    const recList = Array.isArray(state.recordings) ? state.recordings : [];
    recList.forEach((rec, idx) => {
      if (!rec) return;
      const title = String(rec.title || 'Gravação de voz').trim();
      const dur = Number(rec.durationSec) || 0;
      const meta = [rec.area, dur > 0 ? `${dur}s` : ''].filter(Boolean).join(' • ');
      pushUnique({
        id: 'gs-rec-' + (rec.id || idx),
        category: 'recordings',
        categoryLabel: 'Gravação',
        title,
        subtitle: meta ? `Gravação de áudio • ${meta}` : 'Gravação de áudio',
        searchBlob: normalizeSearchText(`${title} ${rec.area || ''} ${dur}s gravacao audio voz`),
        targetTab: 'today',
        targetTodaySubTab: 'tasks',
        targetTasksSectionMode: 'audio',
        scrollTarget: rec.id ? 'item-rec-' + rec.id : 'TOP'
      });
    });

    // 7. Alarmes (apenas alarmes próprios, ignorando lembretes vinculados a tarefas/finanças)
    alarmsList.forEach((al, idx) => {
      if (!al || al.linkedTodoId || al.linkedFinanceId) return;
      const label = String(al.label || 'Alarme').trim();
      const timeTxt = String(al.time || '').trim();
      const statusTxt = al.enabled ? 'Ativo' : 'Desativado';
      const rotativeTxt = al.scheduleMode === 'calendar' ? 'Data específica' : al.rotative ? 'Semana A/B' : 'Semanal';
      const title = timeTxt ? `${label} • ${timeTxt}` : label;
      const subtitle = `Alarme • ${statusTxt} • ${rotativeTxt}`;
      pushUnique({
        id: 'gs-alarm-' + (al.id || al.notiId || idx),
        category: 'alarms',
        categoryLabel: 'Alarme',
        title,
        subtitle,
        searchBlob: normalizeSearchText(`${label} ${timeTxt} ${statusTxt} ${rotativeTxt} alarme despertar hora`),
        targetTab: 'alarms',
        scrollTarget: al.id ? 'item-alarm-' + al.id : 'TOP'
      });
    });

    // 8. Diário pessoal
    const diaryList = Array.isArray(state.diaryEntries) ? state.diaryEntries : [];
    diaryList.forEach((de, idx) => {
      if (!de) return;
      const title = String(de.title || 'Registro do diário').trim();
      const dateLbl = formatShortDatePt(de.dateKey || '');
      const excerpt = String(de.text || '').trim().slice(0, 55);
      const subtitle = [dateLbl, de.isMilestone ? 'Importante' : '', excerpt].filter(Boolean).join(' • ');
      pushUnique({
        id: 'gs-diary-' + (de.id || idx),
        category: 'diary',
        categoryLabel: 'Diário',
        title,
        subtitle: subtitle || 'Registro no diário pessoal',
        searchBlob: normalizeSearchText(`${title} ${de.text || ''} ${dateLbl} ${de.mood || ''} diario marco importante`),
        targetTab: 'today',
        targetTodaySubTab: 'tasks',
        targetTasksSectionMode: 'notes',
        openDiary: true,
        scrollTarget: de.id ? 'item-diary-' + de.id : 'section-diary',
        scrollFallback: 'section-diary'
      });
    });

    // 9. Sono
    const sleepLogsList = Array.isArray(state.sleepTracker?.logs) ? state.sleepTracker.logs : [];
    const sleepQMap = { excelente: 'Excelente', boa: 'Boa', regular: 'Regular', ruim: 'Baixa' };
    sleepLogsList.forEach((sl, idx) => {
      if (!sl) return;
      const dateLbl = formatShortDatePt(sl.dateKey || '');
      const durLbl = formatSleepMinutes(sl.durationMinutes || 0);
      const qLbl = sleepQMap[sl.quality] || (sl.source ? 'Não avaliada' : 'Boa');
      const title = `Sono ${dateLbl} • ${durLbl}`;
      const subtitle = `${sl.bedTime || '23:00'} → ${sl.wakeTime || '07:00'} • Qualidade: ${qLbl}`;
      pushUnique({
        id: 'gs-sleep-' + (sl.id || sl.dateKey || idx),
        category: 'sleep',
        categoryLabel: 'Sono',
        title,
        subtitle,
        searchBlob: normalizeSearchText(`${dateLbl} ${durLbl} ${qLbl} ${sl.bedTime || ''} ${sl.wakeTime || ''} sono dormir noite`),
        targetTab: 'today',
        targetTodaySubTab: 'overview',
        openSleepDateKey: sl.dateKey || '',
        scrollTarget: 'section-sleep'
      });
    });

    return items;
  }, [
    state.routines,
    state.notes,
    state.finances,
    state.todos,
    state.calorieLogs,
    state.recordings,
    state.alarms,
    state.diaryEntries,
    state.sleepTracker
  ]);

  const filteredGlobalSearch = React.useMemo(() => {
    const q = normalizeSearchText(globalSearchQuery);
    const base = globalSearchCategory === 'all'
      ? globalSearchItems
      : globalSearchItems.filter((it) => it.category === globalSearchCategory);

    if (!q) {
      return base.slice(0, 24);
    }

    const terms = q.split(/\s+/).filter(Boolean);
    const scored = [];
    for (let i = 0; i < base.length; i++) {
      const it = base[i];
      const titleNorm = normalizeSearchText(it.title);
      const blob = it.searchBlob || titleNorm;
      const matchesAll = terms.every((t) => blob.includes(t));
      if (!matchesAll) continue;
      let score = 1;
      if (titleNorm.startsWith(q)) score = 4;
      else if (titleNorm.includes(q)) score = 3;
      else if (blob.includes(q)) score = 2;
      scored.push({ it, score, idx: i });
    }

    scored.sort((a, b) => (b.score - a.score) || (a.idx - b.idx));
    return scored.slice(0, 40).map((s) => s.it);
  }, [globalSearchItems, globalSearchQuery, globalSearchCategory]);

  const handleOpenGlobalSearchResult = (item) => {
    if (!item) return;
    if (item.targetTab) {
      setActiveTab(item.targetTab);
    }
    if (item.targetWorkoutSubTab) {
      setWorkoutSubTab(item.targetWorkoutSubTab);
    }
    if (item.routineId) {
      setState((prev) => ({ ...prev, selectedRoutineId: item.routineId }));
    }
    if (item.targetNutritionSubTab) {
      setNutritionSubTab(item.targetNutritionSubTab);
    }
    if (item.targetTodaySubTab && typeof setTodaySubTab === 'function') {
      try {
        setTodaySubTab(item.targetTodaySubTab);
      } catch (e) {
        // ignore if subtab setter differs
      }
    }
    // Destino pelo id da âncora: vale para a Busca e para a Linha do tempo.
    let target = item.scrollTarget || 'TOP';
    const idAfter = (prefix) => (target.startsWith(prefix) ? target.slice(prefix.length) : null);
    if (idAfter('item-note-') !== null) {
      setNoteAreaFilter('all');
      setNoteSearchQuery('');
    }
    if (idAfter('item-rec-') !== null) {
      setRecAreaFilter('all');
      setRecSearchQuery('');
    }
    if (idAfter('item-todo-') !== null) {
      setTodoViewFilter('all');
      setTodoAreaFilter('all');
      setTodoPriorityFilter('all');
      setTodoSearchQuery('');
    }
    const alarmId = idAfter('item-alarm-');
    if (alarmId !== null) {
      setAlarmSubTab('alarms');
      const alarm = (state.alarms || []).find((al) => String(al.id) === alarmId);
      if (alarm && !item.onlyShow) setTimeout(() => startEditingAlarm(alarm), 650);
    }
    // Só fecha o Diário quando o destino é outro, para ele não cobrir o item.
    if (!item.openDiary) setShowDiaryPanel(false);
    const finId = idAfter('item-fin-');
    if (finId !== null) requestOpen(item.onlyShow ? 'bill-show' : 'bill', finId);
    const diaryId = idAfter('item-diary-');
    if (diaryId !== null) requestOpen('diary', diaryId);
    if (item.category === 'fasting') {
      setNutritionSubTab('calories');
      setShowFastingPanel(true);
      target = 'section-fasting';
    } else if (item.category === 'hydration') target = 'section-water-log';
    else if (item.category === 'nutrition') target = 'section-meals-today';
    if (item.editNoteObj) setTimeout(() => startEditingNote(item.editNoteObj), 650);
    if (item.targetTasksSectionMode) {
      setTasksSectionMode(item.targetTasksSectionMode);
    }
    if (item.financeMonthKey) {
      setFinanceMonthFilter(item.financeMonthKey);
    }
    if (item.openDiary) {
      setDiarySubTab('today');
      setTimeout(() => {
        setShowDiaryPanel(true);
        if (diaryId !== null) scrollInSheet('item-diary-' + diaryId);
      }, 650);
      target = 'section-diary';
    }
    if (item.openSleepDateKey) {
      setTimeout(() => {
        setShowSleepPanel(true);
        handleOpenSleepDayInCalendar(item.openSleepDateKey);
      }, 650);
    }
    if (item.editTodoObj && typeof startEditingTodo === 'function') {
      try {
        setTimeout(() => startEditingTodo(item.editTodoObj), 650);
      } catch (e) {
        // ignore
      }
    }
    setSelfCareModuleOpen(false);
    setStepsModuleOpen(false);
    if (item.category === 'steps') {
      setStepsModuleOpen(true);
      target = 'overlay-steps';
    } else if (item.category === 'selfcare') {
      setSelfCareModuleOpen(true);
      target = 'overlay-selfcare';
    }
    setGlobalSearchQuery('');
    setGlobalSearchOpen(false);
    setPendingScrollTarget({
      target,
      fallback: item.scrollFallback || '',
      ts: Date.now()
    });
  };

  const handleStartRoutineFromSearch = (e, routine) => {
    if (e && typeof e.stopPropagation === 'function') {
      e.stopPropagation();
    }
    if (!routine) return;
    setActiveTab('workout');
    setWorkoutSubTab('workout');
    setState((prev) => ({ ...prev, selectedRoutineId: routine.id }));
    setGlobalSearchQuery('');
    setGlobalSearchOpen(false);
    if (typeof startActiveWorkoutSession === 'function') {
      startActiveWorkoutSession(routine);
    }
  };

  const handleEditRoutineFromSearch = (e, routine) => {
    if (e && typeof e.stopPropagation === 'function') {
      e.stopPropagation();
    }
    if (!routine) return;
    setActiveTab('workout');
    setWorkoutSubTab('workout');
    setState((prev) => ({ ...prev, selectedRoutineId: routine.id }));
    setGlobalSearchOpen(false);
    if (typeof openEditRoutineTemplate === 'function') {
      openEditRoutineTemplate(routine);
    }
  };

  return { globalSearchOpen, setGlobalSearchOpen, globalSearchQuery, setGlobalSearchQuery, globalSearchCategory, setGlobalSearchCategory, filteredGlobalSearch, handleOpenGlobalSearchResult, handleStartRoutineFromSearch, handleEditRoutineFromSearch };
}
