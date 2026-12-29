import { formatIsoDateKey, formatShortDatePt, getTodayKey, parseLocalDateKey } from './dates.js';

const DATE_KEY_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_HM_RE = /^(\d{1,2}):(\d{2})/;

const pad2 = (n) => String(n).padStart(2, '0');

const parseTs = (raw) => {
  if (typeof raw === 'number' && Number.isFinite(raw) && raw > 0) return raw;
  if (typeof raw === 'string' && raw.trim()) {
    const num = Number(raw);
    if (Number.isFinite(num) && num > 1000000000) return num;
    const d = new Date(raw);
    if (!Number.isNaN(d.getTime())) return d.getTime();
  }
  return null;
};

const dateKeyFromTs = (ts) => {
  if (!ts) return '';
  const d = new Date(ts);
  if (Number.isNaN(d.getTime())) return '';
  return formatIsoDateKey(d.getFullYear(), d.getMonth(), d.getDate());
};

const timeHmFromTs = (ts) => {
  if (!ts) return '';
  const d = new Date(ts);
  if (Number.isNaN(d.getTime())) return '';
  return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
};

const normalizeTimeHm = (rawTime, fallbackTs = null) => {
  if (typeof rawTime === 'string') {
    const m = TIME_HM_RE.exec(rawTime.trim());
    if (m) {
      const hh = Math.min(23, Math.max(0, Number(m[1])));
      const mm = Math.min(59, Math.max(0, Number(m[2])));
      return `${pad2(hh)}:${pad2(mm)}`;
    }
  }
  return timeHmFromTs(fallbackTs);
};

const buildSortScore = (dateKey, timeHm, ts) => {
  if (typeof ts === 'number' && Number.isFinite(ts) && ts > 0) return ts;
  if (DATE_KEY_RE.test(dateKey || '')) {
    const [y, m, d] = dateKey.split('-').map(Number);
    let hh = 12;
    let mm = 0;
    if (typeof timeHm === 'string' && TIME_HM_RE.test(timeHm)) {
      const parts = timeHm.split(':').map(Number);
      hh = parts[0] || 0;
      mm = parts[1] || 0;
    }
    const dt = new Date(y, (m || 1) - 1, d || 1, hh, mm, 0, 0);
    if (!Number.isNaN(dt.getTime())) return dt.getTime();
  }
  return 0;
};

const extractDateKeyFromPrefixedId = (idStr, prefix) => {
  if (typeof idStr !== 'string') return '';
  const re = new RegExp('^' + prefix + '(\\d{10,})');
  const m = re.exec(idStr);
  if (!m) return '';
  return dateKeyFromTs(Number(m[1]));
};

const extractTsFromPrefixedId = (idStr, prefix) => {
  if (typeof idStr !== 'string') return null;
  const re = new RegExp('^' + prefix + '(\\d{10,})');
  const m = re.exec(idStr);
  if (!m) return null;
  const n = Number(m[1]);
  return Number.isFinite(n) && n > 0 ? n : null;
};

export const TIMELINE_CATEGORY_META = {
  workout: { id: 'workout', label: 'Treino', accent: 'emerald' },
  nutrition: { id: 'nutrition', label: 'Nutrição', accent: 'orange' },
  hydration: { id: 'hydration', label: 'Hidratação', accent: 'sky' },
  sleep: { id: 'sleep', label: 'Sono', accent: 'violet' },
  selfcare: { id: 'selfcare', label: 'Autocuidado', accent: 'sky' },
  steps: { id: 'steps', label: 'Passos', accent: 'emerald' },
  fasting: { id: 'fasting', label: 'Jejum', accent: 'amber' },
  tasks: { id: 'tasks', label: 'Tarefas', accent: 'emerald' },
  finances: { id: 'finances', label: 'Finanças', accent: 'amber' },
  diary: { id: 'diary', label: 'Diário', accent: 'violet' },
  notes: { id: 'notes', label: 'Notas & Áudio', accent: 'zinc' }
};


const buildEventNav = ({
  targetTab = 'today',
  targetWorkoutSubTab = '',
  targetNutritionSubTab = '',
  targetTodaySubTab = '',
  targetTasksSectionMode = '',
  openDiary = false,
  openSleepDateKey = '',
  scrollTarget = 'TOP'
}) => ({
  targetTab,
  targetWorkoutSubTab,
  targetNutritionSubTab,
  targetTodaySubTab,
  targetTasksSectionMode,
  openDiary,
  openSleepDateKey,
  scrollTarget: scrollTarget || 'TOP'
});

export function buildGlobalTimelineEvents(state, options = {}) {
  const safeState = state && typeof state === 'object' ? state : {};
  const todayKey = options.todayKey || getTodayKey();
  const events = [];
  const seenIds = new Set();

  const pushEvent = (ev) => {
    if (!ev || !ev.id || seenIds.has(ev.id)) return;
    if (!ev.dateKey || !DATE_KEY_RE.test(ev.dateKey)) return;
    seenIds.add(ev.id);
    const timeHm = normalizeTimeHm(ev.time, ev.timestamp);
    const sortTs = buildSortScore(ev.dateKey, timeHm, ev.timestamp);
    const nav = buildEventNav({
      targetTab: ev.targetTab || 'today',
      targetWorkoutSubTab: ev.targetSubTab === 'history' ? 'history' : (ev.targetWorkoutSubTab || ''),
      targetNutritionSubTab:
        ev.targetSubTab === 'water' || ev.targetSubTab === 'calories'
          ? ev.targetSubTab
          : (ev.targetNutritionSubTab || ''),
      targetTodaySubTab:
        ev.targetSubTab === 'tasks' || ev.targetSubTab === 'finance'
          ? ev.targetSubTab
          : ev.targetSubTab === 'notes' || ev.targetSubTab === 'audio' || ev.targetSubTab === 'diary'
          ? 'tasks'
          : ev.category === 'sleep'
          ? 'overview'
          : (ev.targetTodaySubTab || ''),
      targetTasksSectionMode:
        ev.targetSubTab === 'tasks'
          ? 'tasks'
          : ev.targetSubTab === 'audio'
          ? 'audio'
          : ev.targetSubTab === 'notes' || ev.targetSubTab === 'diary'
          ? 'notes'
          : (ev.targetTasksSectionMode || ''),
      openDiary: Boolean(ev.openDiary || ev.targetSubTab === 'diary'),
      openSleepDateKey: ev.category === 'sleep' ? (ev.dateKey || '') : (ev.openSleepDateKey || ''),
      scrollTarget: ev.scrollTarget || (ev.category === 'sleep' ? 'section-sleep' : 'TOP')
    });
    nav.category = ev.category || '';
    events.push({
      ...ev,
      ...nav,
      nav,
      time: timeHm,
      sortTs
    });
  };

  // 1. Treinos concluídos
  const workoutLogs = Array.isArray(safeState.workoutLogs) ? safeState.workoutLogs : [];
  workoutLogs.forEach((w, idx) => {
    if (!w) return;
    const idTs = extractTsFromPrefixedId(w.id, 'wlog-');
    const ts = parseTs(w.completedAt ?? w.finishedAt ?? w.timestamp ?? w.createdAt ?? idTs);
    const dateKey =
      (typeof w.dateKey === 'string' && DATE_KEY_RE.test(w.dateKey) && w.dateKey) ||
      dateKeyFromTs(ts) ||
      extractDateKeyFromPrefixedId(w.id, 'wlog-') ||
      todayKey;
    const vol = Math.round(Number(w.totalVolumeKg) || 0);
    const setsDone = Number(w.doneSets ?? w.totalSets ?? 0);
    const title = w.routineName || w.name || 'Treino concluído';
    const parts = [];
    if (setsDone > 0) parts.push(`${setsDone} séries`);
    if (vol > 0) parts.push(`${vol.toLocaleString('pt-BR')} kg volume`);
    pushEvent({
      id: 'tl-wlog-' + (w.id || idx),
      scrollTarget: w.id ? 'item-log-' + w.id : '',
      dateKey,
      time: w.time || '',
      timestamp: ts,
      category: 'workout',
      title,
      subtitle: parts.length ? parts.join(' • ') : 'Sessão registrada',
      details: w.notes || (Array.isArray(w.exerciseSummaries) && w.exerciseSummaries.length
        ? `Exercícios: ${w.exerciseSummaries.map((e) => e.name).filter(Boolean).slice(0, 5).join(', ')}`
        : ''),
      targetTab: 'workout',
      targetSubTab: 'history'
    });
  });

  // 2. Cárdio concluído
  const cardioLogs = Array.isArray(safeState.cardioLogs) ? safeState.cardioLogs : [];
  cardioLogs.forEach((c, idx) => {
    if (!c) return;
    const idTs = extractTsFromPrefixedId(c.id, 'clog-');
    const ts = parseTs(c.finishedAt ?? c.timestamp ?? c.createdAt ?? idTs);
    const dateKey =
      (typeof c.dateKey === 'string' && DATE_KEY_RE.test(c.dateKey) && c.dateKey) ||
      dateKeyFromTs(ts) ||
      extractDateKeyFromPrefixedId(c.id, 'clog-') ||
      todayKey;
    const mins = Math.round(Number(c.durationMin ?? c.minutes ?? 0));
    const dist = Number(c.distanceKm || 0);
    const subParts = [];
    if (mins > 0) subParts.push(`${mins} min`);
    if (dist > 0) subParts.push(`${String(dist.toFixed(1)).replace('.', ',')} km`);
    pushEvent({
      id: 'tl-clog-' + (c.id || idx),
      dateKey,
      time: c.time || '',
      timestamp: ts,
      category: 'workout',
      title: c.modality || c.name || 'Cárdio concluído',
      subtitle: subParts.length ? subParts.join(' • ') : 'Sessão de cárdio',
      details: c.notes || '',
      targetTab: 'workout',
      targetSubTab: 'history'
    });
  });

  // 3. Refeições registradas (dia atual + históricos em dayTotals se houver)
  const calorieLogs = Array.isArray(safeState.calorieLogs) ? safeState.calorieLogs : [];
  const activeCalDate = DATE_KEY_RE.test(safeState.calorieDate || '') ? safeState.calorieDate : todayKey;
  calorieLogs.forEach((m, idx) => {
    if (!m) return;
    const ts = parseTs(m.timestamp ?? m.createdAt);
    const dateKey = (typeof m.dateKey === 'string' && DATE_KEY_RE.test(m.dateKey) && m.dateKey) || dateKeyFromTs(ts) || activeCalDate;
    const kcal = Math.round(Number(m.kcal || 0));
    const macroParts = [];
    if (Number(m.protein) > 0) macroParts.push(`P ${Math.round(Number(m.protein))}g`);
    if (Number(m.carbs) > 0) macroParts.push(`C ${Math.round(Number(m.carbs))}g`);
    if (Number(m.fat) > 0) macroParts.push(`G ${Math.round(Number(m.fat))}g`);
    pushEvent({
      id: 'tl-meal-' + (m.id || idx),
      dateKey,
      time: m.time || '',
      timestamp: ts,
      category: 'nutrition',
      title: m.name || 'Refeição',
      subtitle: `${kcal.toLocaleString('pt-BR')} kcal${macroParts.length ? ` • ${macroParts.join(' ')}` : ''}`,
      details: m.notes || '',
      targetTab: 'nutrition',
      targetSubTab: 'calories'
    });
  });

  // 4. Hidratação registrada
  const waterLogs = Array.isArray(safeState.waterLogs) ? safeState.waterLogs : [];
  const activeWaterDate = DATE_KEY_RE.test(safeState.waterDate || '') ? safeState.waterDate : todayKey;
  waterLogs.forEach((w, idx) => {
    if (!w) return;
    const idTs = extractTsFromPrefixedId(w.id, 'wlog-');
    const ts = parseTs(w.timestamp ?? w.createdAt ?? idTs);
    const dateKey = (typeof w.dateKey === 'string' && DATE_KEY_RE.test(w.dateKey) && w.dateKey) || dateKeyFromTs(ts) || activeWaterDate;
    const ml = Math.round(Number(w.amountMl || w.ml || 0));
    pushEvent({
      id: 'tl-water-' + (w.id || idx),
      dateKey,
      time: w.time || '',
      timestamp: ts,
      category: 'hydration',
      title: w.name || 'Hidratação',
      subtitle: ml > 0 ? `+${ml} ml` : 'Registro de líquido',
      details: '',
      targetTab: 'nutrition',
      targetSubTab: 'water'
    });
  });

  // 5. Sono
  const sleepLogs = Array.isArray(safeState.sleepTracker?.logs) ? safeState.sleepTracker.logs : [];
  sleepLogs.forEach((sl, idx) => {
    if (!sl || !DATE_KEY_RE.test(sl.dateKey || '')) return;
    const mins = Math.max(0, Number(sl.durationMinutes || 0));
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    const durStr = mins > 0 ? `${h}h${m > 0 ? ` ${pad2(m)}m` : ''}` : 'Registro de sono';
    const ts = parseTs(sl.updatedAt ?? sl.createdAt);
    pushEvent({
      id: 'tl-sleep-' + (sl.id || sl.dateKey || idx),
      dateKey: sl.dateKey,
      time: sl.wakeTime || sl.bedTime || '',
      timestamp: ts,
      category: 'sleep',
      title: `Sono (${durStr})`,
      subtitle: `${sl.bedTime || '—'} → ${sl.wakeTime || '—'}${sl.quality ? ` • ${sl.quality}` : ''}`,
      details: sl.notes || '',
      targetTab: 'today',
      targetSubTab: 'overview',
      scrollTarget: 'section-sleep'
    });
  });

  // 6. Autocuidado concluído
  const selfCareLogs = safeState.selfCareLogs && typeof safeState.selfCareLogs === 'object' ? safeState.selfCareLogs : {};
  const selfCareItems = Array.isArray(safeState.selfCareItems) ? safeState.selfCareItems : [];
  const itemById = new Map(selfCareItems.map((it) => [it.id, it]));
  Object.entries(selfCareLogs).forEach(([dk, doneIds]) => {
    if (!DATE_KEY_RE.test(dk) || !Array.isArray(doneIds) || doneIds.length === 0) return;
    doneIds.forEach((itemId, idx) => {
      const it = itemById.get(itemId);
      pushEvent({
        id: `tl-sc-${dk}-${itemId || idx}`,
        dateKey: dk,
        time: it?.time || '',
        timestamp: null,
        category: 'selfcare',
        title: it?.name || it?.title || 'Rotina de autocuidado',
        subtitle: it?.category || 'Concluído',
        details: it?.notes || '',
        targetTab: 'today',
        targetSubTab: 'overview'
      });
    });
  });

  // 7. Passos do dia atual (quando houver registro > 0)
  const stepsToday = Math.round(Number(safeState.steps || 0));
  const stepsDate = DATE_KEY_RE.test(safeState.lastStepDate || '') ? safeState.lastStepDate : todayKey;
  if (stepsToday > 0) {
    const goal = Math.max(1, Number(safeState.stepsGoal || 8000));
    const pct = Math.min(100, Math.round((stepsToday / goal) * 100));
    pushEvent({
      id: `tl-steps-${stepsDate}`,
      dateKey: stepsDate,
      time: '',
      timestamp: null,
      category: 'steps',
      title: `${stepsToday.toLocaleString('pt-BR')} passos`,
      subtitle: `${pct}% da meta (${goal.toLocaleString('pt-BR')})`,
      details: '',
      targetTab: 'today',
      targetSubTab: 'overview'
    });
  }

  // 8. Jejum intermitente
  const fasting = safeState.intermittentFasting;
  if (fasting && typeof fasting === 'object') {
    if (fasting.isFasting && fasting.startedAt) {
      const startTs = parseTs(fasting.startedAt);
      const dk = dateKeyFromTs(startTs) || todayKey;
      pushEvent({
        id: 'tl-fast-active-' + (startTs || dk),
        dateKey: dk,
        time: timeHmFromTs(startTs),
        timestamp: startTs,
        category: 'fasting',
        title: 'Jejum iniciado',
        subtitle: `Protocolo ${fasting.protocol || '16:8'} • em andamento`,
        details: '',
        targetTab: 'nutrition',
        targetSubTab: 'fasting'
      });
    }
    if (Array.isArray(fasting.completedDates)) {
      fasting.completedDates.forEach((cd, idx) => {
        if (!DATE_KEY_RE.test(cd || '')) return;
        pushEvent({
          id: `tl-fast-done-${cd}-${idx}`,
          dateKey: cd,
          time: '',
          timestamp: null,
          category: 'fasting',
          title: 'Jejum concluído',
          subtitle: `Protocolo ${fasting.protocol || '16:8'}`,
          details: '',
          targetTab: 'nutrition',
          targetSubTab: 'fasting'
        });
      });
    }
  }

  // 9. Tarefas criadas / concluídas
  const todos = Array.isArray(safeState.todos) ? safeState.todos : [];
  todos.forEach((td, idx) => {
    if (!td) return;
    if (td.completed) {
      const doneTs = parseTs(td.completedAt ?? td.updatedAt ?? td.createdAt);
      const dk = dateKeyFromTs(doneTs) || (DATE_KEY_RE.test(td.dueDate || '') ? td.dueDate : todayKey);
      pushEvent({
        id: 'tl-todo-done-' + (td.id || idx),
        dateKey: dk,
        time: td.dueTime || timeHmFromTs(doneTs),
        timestamp: doneTs,
        category: 'tasks',
        title: `Tarefa concluída: ${td.title || 'Sem título'}`,
        subtitle: td.area || 'Tarefas',
        details: td.notes || '',
        targetTab: 'today',
        targetSubTab: 'tasks',
        scrollTarget: td.id ? 'item-todo-' + td.id : ''
      });
    } else {
      const createdTs = parseTs(td.createdAt);
      const dk = (DATE_KEY_RE.test(td.dueDate || '') && td.dueDate) || dateKeyFromTs(createdTs) || todayKey;
      pushEvent({
        id: 'tl-todo-open-' + (td.id || idx),
        dateKey: dk,
        time: td.dueTime || timeHmFromTs(createdTs),
        timestamp: createdTs,
        category: 'tasks',
        title: `Tarefa: ${td.title || 'Sem título'}`,
        subtitle: td.area || 'Pendente',
        details: td.notes || '',
        targetTab: 'today',
        targetSubTab: 'tasks',
        scrollTarget: td.id ? 'item-todo-' + td.id : ''
      });
    }
  });

  // 10. Finanças (entradas e despesas)
  const finEntries = Array.isArray(safeState.finances?.entries) ? safeState.finances.entries : [];
  finEntries.forEach((fe, idx) => {
    if (!fe) return;
    const ts = parseTs(fe.timestamp ?? fe.createdAt);
    const dk =
      (typeof fe.date === 'string' && DATE_KEY_RE.test(fe.date) && fe.date) ||
      (typeof fe.dateKey === 'string' && DATE_KEY_RE.test(fe.dateKey) && fe.dateKey) ||
      dateKeyFromTs(ts) ||
      todayKey;
    const isIncome = fe.kind === 'income' || Number(fe.amount) > 0;
    const absVal = Math.abs(Number(fe.amount || 0));
    const fmtMoney = absVal.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    pushEvent({
      id: 'tl-fin-' + (fe.id || idx),
      dateKey: dk,
      time: fe.time || timeHmFromTs(ts),
      timestamp: ts,
      category: 'finances',
      title: fe.title || (isIncome ? 'Entrada' : 'Despesa'),
      subtitle: `${isIncome ? '+' : '−'}R$ ${fmtMoney}${fe.category ? ` • ${fe.category}` : ''}`,
      details: fe.notes || '',
      targetTab: 'today',
      targetSubTab: 'finance',
      scrollTarget: fe.id ? 'item-fin-' + fe.id : ''
    });
  });

  // 11. Diário pessoal
  const diaryEntries = Array.isArray(safeState.diaryEntries) ? safeState.diaryEntries : [];
  diaryEntries.forEach((de, idx) => {
    if (!de) return;
    const ts = parseTs(de.timestamp ?? de.createdAt);
    const dk =
      (typeof de.dateKey === 'string' && DATE_KEY_RE.test(de.dateKey) && de.dateKey) ||
      (typeof de.date === 'string' && DATE_KEY_RE.test(de.date) && de.date) ||
      dateKeyFromTs(ts) ||
      todayKey;
    pushEvent({
      id: 'tl-diary-' + (de.id || idx),
      dateKey: dk,
      time: de.time || timeHmFromTs(ts),
      timestamp: ts,
      category: 'diary',
      title: de.title || 'Registro no diário',
      subtitle: de.mood ? `Humor: ${de.mood}` : 'Diário pessoal',
      details: de.text || de.content || '',
      targetTab: 'today',
      targetSubTab: 'diary',
      scrollTarget: de.id ? 'item-diary-' + de.id : 'section-diary'
    });
  });

  // 12. Notas e gravações
  const notes = Array.isArray(safeState.notes) ? safeState.notes : [];
  notes.forEach((n, idx) => {
    if (!n) return;
    const ts = parseTs(n.updatedAt ?? n.createdAt);
    const dk = dateKeyFromTs(ts) || todayKey;
    pushEvent({
      id: 'tl-note-' + (n.id || idx),
      dateKey: dk,
      time: timeHmFromTs(ts),
      timestamp: ts,
      category: 'notes',
      title: n.title || 'Nota',
      subtitle: n.area || 'Anotação',
      details: n.content || '',
      targetTab: 'today',
      targetSubTab: 'notes',
      scrollTarget: n.id ? 'item-note-' + n.id : ''
    });
  });

  const recordings = Array.isArray(safeState.recordings) ? safeState.recordings : [];
  recordings.forEach((rec, idx) => {
    if (!rec) return;
    const ts = parseTs(rec.createdAt ?? rec.timestamp);
    const dk = dateKeyFromTs(ts) || todayKey;
    const sec = Math.max(0, Math.round(Number(rec.durationSec || 0)));
    pushEvent({
      id: 'tl-rec-' + (rec.id || idx),
      dateKey: dk,
      time: timeHmFromTs(ts),
      timestamp: ts,
      category: 'notes',
      title: rec.title || 'Gravação de áudio',
      subtitle: sec > 0 ? `Duração: ${sec}s` : 'Áudio',
      details: '',
      targetTab: 'today',
      targetSubTab: 'audio',
      scrollTarget: rec.id ? 'item-rec-' + rec.id : ''
    });
  });

  // Ordenação do mais recente ao mais antigo
  events.sort((a, b) => {
    if (b.sortTs !== a.sortTs) return b.sortTs - a.sortTs;
    return String(b.id).localeCompare(String(a.id));
  });

  // Agrupamento por dia (dias mais recentes primeiro)
  const dayMap = new Map();
  events.forEach((ev) => {
    if (!dayMap.has(ev.dateKey)) {
      const dt = parseLocalDateKey(ev.dateKey);
      const dayLabel =
        ev.dateKey === todayKey
          ? `Hoje • ${formatShortDatePt(ev.dateKey)}`
          : dt
          ? `${dt.toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', '')} • ${formatShortDatePt(ev.dateKey)}`
          : formatShortDatePt(ev.dateKey);
      dayMap.set(ev.dateKey, {
        dateKey: ev.dateKey,
        dayLabel,
        items: []
      });
    }
    dayMap.get(ev.dateKey).items.push(ev);
  });

  const groups = Array.from(dayMap.values()).sort((a, b) => b.dateKey.localeCompare(a.dateKey));
  const todayEvents = events.filter((e) => e.dateKey === todayKey);

  return {
    todayKey,
    events,
    todayEvents,
    groups
  };
}
