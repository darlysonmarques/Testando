import { getTodayKey } from './dates.js';

const CATEGORY_META = {
  workout: { label: 'Treino', badge: 'Treino concluído', tone: 'violet' },
  sleep: { label: 'Sono', badge: 'Sono', tone: 'indigo' },
  selfcare: { label: 'Autocuidado', badge: 'Autocuidado', tone: 'sky' },
  steps: { label: 'Passos', badge: 'Atividade / Passos', tone: 'emerald' },
  meal: { label: 'Refeição', badge: 'Refeição', tone: 'orange' },
  water: { label: 'Hidratação', badge: 'Hidratação', tone: 'cyan' },
  fasting: { label: 'Jejum', badge: 'Jejum', tone: 'amber' },
  task: { label: 'Tarefa', badge: 'Tarefa', tone: 'emerald' },
  finance: { label: 'Finanças', badge: 'Finanças', tone: 'teal' },
  note: { label: 'Nota', badge: 'Nota', tone: 'zinc' },
  recording: { label: 'Gravação', badge: 'Gravação', tone: 'rose' },
  diary: { label: 'Diário', badge: 'Diário', tone: 'amber' }
};

export const TIMELINE_CATEGORIES = [
  { id: 'all', label: 'Tudo' },
  { id: 'diary', label: 'Diário' },
  { id: 'workout', label: 'Treino' },
  { id: 'meal', label: 'Refeições' },
  { id: 'water', label: 'Água' },
  { id: 'fasting', label: 'Jejum' },
  { id: 'sleep', label: 'Sono' },
  { id: 'steps', label: 'Passos' },
  { id: 'selfcare', label: 'Autocuidado' },
  { id: 'task', label: 'Tarefas' },
  { id: 'finance', label: 'Finanças' },
  { id: 'note', label: 'Notas' },
  { id: 'recording', label: 'Gravações' }
];

function safeDateKey(val, fallback) {
  const s = String(val || '').trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  if (s.length >= 10 && /^\d{4}-\d{2}-\d{2}/.test(s.slice(0, 10))) {
    return s.slice(0, 10);
  }
  return fallback || getTodayKey();
}

function parseTimeToMinutes(timeStr) {
  const m = String(timeStr || '').trim().match(/^(\d{1,2}):(\d{2})/);
  if (!m) return null;
  const h = Number(m[1]);
  const min = Number(m[2]);
  if (Number.isNaN(h) || Number.isNaN(min) || h < 0 || h > 23 || min < 0 || min > 59) return null;
  return h * 60 + min;
}

function formatTimeLabel(timeStr, ts) {
  const clean = String(timeStr || '').trim();
  if (/^\d{1,2}:\d{2}/.test(clean)) return clean.slice(0, 5);
  const n = Number(ts);
  if (Number.isFinite(n) && n > 0) {
    try {
      const d = new Date(n);
      if (!Number.isNaN(d.getTime())) {
        const hh = String(d.getHours()).padStart(2, '0');
        const mm = String(d.getMinutes()).padStart(2, '0');
        return `${hh}:${mm}`;
      }
    } catch {
      return null;
    }
  }
  return null;
}

function computeSortKey(dateKey, timeStr, ts, seq) {
  const nTs = Number(ts);
  if (Number.isFinite(nTs) && nTs > 0) {
    return nTs;
  }
  const mins = parseTimeToMinutes(timeStr);
  const dayParts = String(dateKey || '1970-01-01').split('-').map(Number);
  const baseDay = dayParts.length === 3
    ? Date.UTC(dayParts[0] || 1970, (dayParts[1] || 1) - 1, dayParts[2] || 1)
    : 0;
  const extraMin = mins !== null ? mins * 60000 : 0;
  return baseDay + extraMin + (seq % 1000);
}

export function buildGlobalTimelineEvents(state = {}) {
  const todayKey = getTodayKey();
  const seen = new Set();
  const events = [];
  let seq = 0;

  const addEvent = (ev) => {
    if (!ev || !ev.id || seen.has(ev.id)) return;
    seen.add(ev.id);
    seq += 1;
    const dk = safeDateKey(ev.dateKey, todayKey);
    const timeLabel = formatTimeLabel(ev.time, ev.ts);
    const sortTs = computeSortKey(dk, ev.time, ev.ts, seq);
    const meta = CATEGORY_META[ev.category] || {
      label: 'Registro',
      badge: ev.badge || 'Registro',
      tone: 'zinc'
    };
    events.push({
      id: ev.id,
      dateKey: dk,
      timeLabel,
      sortTs,
      seq,
      category: ev.category,
      categoryLabel: meta.label,
      badge: ev.badge || meta.badge,
      tone: meta.tone,
      title: String(ev.title || 'Registro').trim(),
      subtitle: String(ev.subtitle || '').trim(),
      details: Array.isArray(ev.details) ? ev.details.filter(Boolean) : [],
      searchText: `${ev.title || ''} ${ev.subtitle || ''} ${meta.label} ${(ev.details || []).join(' ')}`.toLowerCase(),
      target: ev.target || { tab: 'today' },
      rawEntry: ev.rawEntry || null,
      photoDataUrl: ev.photoDataUrl || '',
      audioAttachments: Array.isArray(ev.audioAttachments) ? ev.audioAttachments : []
    });
  };

  // 1. Diário pessoal
  const diaryList = Array.isArray(state.diaryEntries) ? state.diaryEntries : [];
  diaryList.forEach((d, idx) => {
    if (!d) return;
    const dk = safeDateKey(d.dateKey, todayKey);
    const details = [];
    if (d.mood) details.push(`Humor: ${d.mood}`);
    if (d.text) details.push(String(d.text).trim());
    addEvent({
      id: 'tl-diary-' + (d.id || idx),
      dateKey: dk,
      time: d.time || '',
      ts: d.createdAt || d.updatedAt || 0,
      category: 'diary',
      badge: d.isMilestone ? 'Marco do diário' : 'Diário pessoal',
      title: d.title || 'Registro do diário',
      subtitle: d.text ? String(d.text).trim().slice(0, 90) : (d.isMilestone ? 'Acontecimento importante' : 'Anotação diária'),
      details,
      photoDataUrl: d.photoDataUrl || '',
      rawEntry: d,
      target: {
        tab: 'today',
        todaySubTab: 'tasks',
        tasksSectionMode: 'notes',
        openDiary: true,
        scrollTarget: d.id ? 'item-diary-' + d.id : 'section-diary',
        scrollFallback: 'section-diary'
      }
    });
  });

  // 2. Treinos concluídos
  const workoutHist = Array.isArray(state.workoutHistory) ? state.workoutHistory : [];
  workoutHist.forEach((w, idx) => {
    if (!w) return;
    const dk = safeDateKey(w.dateKey || w.date, todayKey);
    const setsTxt = w.totalSets ? `${w.totalSets} séries` : '';
    const volTxt = w.totalVolumeKg ? `${Math.round(Number(w.totalVolumeKg)).toLocaleString('pt-BR')} kg vol.` : '';
    const durTxt = w.durationSec ? `${Math.max(1, Math.round(Number(w.durationSec) / 60))} min` : '';
    const summaryParts = [setsTxt, volTxt, durTxt].filter(Boolean);
    addEvent({
      id: 'tl-workout-' + (w.id || `${dk}-${idx}`),
      dateKey: dk,
      time: w.time || '',
      ts: w.completedAt || w.finishedAt || w.timestamp || 0,
      category: 'workout',
      title: w.routineName || 'Treino concluído',
      subtitle: summaryParts.join(' • ') || 'Sessão registrada',
      details: summaryParts,
      target: {
        tab: 'workout',
        workoutSubTab: 'history',
        scrollTarget: 'TOP'
      }
    });
  });

  // 3. Sono
  const sleepLogs = Array.isArray(state.sleepTracker?.logs) ? state.sleepTracker.logs : [];
  const qMap = { excelente: 'Excelente', boa: 'Boa', regular: 'Regular', ruim: 'Baixa' };
  sleepLogs.forEach((sl, idx) => {
    if (!sl) return;
    const dk = safeDateKey(sl.dateKey, todayKey);
    const mins = Number(sl.durationMinutes) || 0;
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    const durStr = mins > 0 ? `${h}h${m > 0 ? ` ${m}min` : ''}` : 'Registro de sono';
    const qStr = qMap[sl.quality] || 'Boa';
    const winStr = sl.bedTime && sl.wakeTime ? `${sl.bedTime} → ${sl.wakeTime}` : '';
    addEvent({
      id: 'tl-sleep-' + (sl.id || `${dk}-${idx}`),
      dateKey: dk,
      time: sl.wakeTime || '',
      ts: sl.updatedAt || sl.createdAt || 0,
      category: 'sleep',
      title: `Sono • ${durStr}`,
      subtitle: [winStr, `Qualidade: ${qStr}`].filter(Boolean).join(' • '),
      details: [
        winStr ? `Janela: ${winStr}` : '',
        `Duração: ${durStr}`,
        `Qualidade: ${qStr}`,
        sl.notes ? String(sl.notes).trim() : ''
      ].filter(Boolean),
      target: {
        tab: 'today',
        todaySubTab: 'overview',
        openSleepDateKey: dk,
        scrollTarget: 'section-sleep'
      }
    });
  });

  // 4. Autocuidado concluído
  const selfCareLogs = state.selfCareLogs && typeof state.selfCareLogs === 'object' ? state.selfCareLogs : {};
  const selfCareItems = Array.isArray(state.selfCareItems) ? state.selfCareItems : [];
  const itemMap = new Map(selfCareItems.map((it) => [String(it?.id), it]));
  Object.entries(selfCareLogs).forEach(([dkRaw, ids]) => {
    if (!Array.isArray(ids) || ids.length === 0) return;
    const dk = safeDateKey(dkRaw, todayKey);
    const names = ids.map((id) => itemMap.get(String(id))?.name || 'Cuidado').filter(Boolean);
    addEvent({
      id: `tl-selfcare-${dk}-${ids.join('_')}`,
      dateKey: dk,
      time: '',
      ts: 0,
      category: 'selfcare',
      title: `Autocuidado (${ids.length} ${ids.length === 1 ? 'item' : 'itens'})`,
      subtitle: names.slice(0, 3).join(', ') + (names.length > 3 ? ` +${names.length - 3}` : ''),
      details: names,
      target: {
        tab: 'today',
        todaySubTab: 'overview',
        openSelfCare: true,
        scrollTarget: 'TOP'
      }
    });
  });

  // 5. Passos e marcos de atividade
  const stepsHist = state.stepsHistory && typeof state.stepsHistory === 'object' ? state.stepsHistory : {};
  const goalSteps = Math.max(1, Number(state.stepsGoal) || 8000);
  Object.entries(stepsHist).forEach(([dkRaw, val]) => {
    const count = Number(val) || 0;
    if (count <= 0) return;
    const dk = safeDateKey(dkRaw, todayKey);
    const pct = Math.round((count / goalSteps) * 100);
    const approxKm = ((count * 0.72) / 1000).toFixed(2).replace('.', ',');
    addEvent({
      id: `tl-steps-${dk}`,
      dateKey: dk,
      time: '',
      ts: 0,
      category: 'steps',
      title: `${Math.round(count).toLocaleString('pt-BR')} passos`,
      subtitle: `${pct}% da meta (${goalSteps.toLocaleString('pt-BR')}) • ≈ ${approxKm} km`,
      details: [
        `Total: ${Math.round(count).toLocaleString('pt-BR')} passos`,
        `Meta diária: ${goalSteps.toLocaleString('pt-BR')} (${pct}%)`,
        `Distância estimada: ≈ ${approxKm} km`
      ],
      target: {
        tab: 'today',
        todaySubTab: 'overview',
        openSteps: true,
        scrollTarget: 'TOP'
      }
    });
  });

  // 6. Refeições registradas
  const calLogs = Array.isArray(state.calorieLogs) ? state.calorieLogs : [];
  const calDate = safeDateKey(state.calorieDate, todayKey);
  calLogs.forEach((cl, idx) => {
    if (!cl) return;
    const dk = safeDateKey(cl.dateKey || cl.date, calDate);
    const kcal = Math.round(Number(cl.kcal) || 0);
    addEvent({
      id: 'tl-meal-' + (cl.id || `${dk}-${idx}`),
      dateKey: dk,
      time: cl.time || '',
      ts: cl.createdAt || cl.timestamp || 0,
      category: 'meal',
      title: cl.name || 'Refeição registrada',
      subtitle: `${kcal.toLocaleString('pt-BR')} kcal`,
      details: [
        `Calorias: ${kcal.toLocaleString('pt-BR')} kcal`,
        cl.protein ? `Proteína: ${cl.protein} g` : '',
        cl.carbs ? `Carboidratos: ${cl.carbs} g` : '',
        cl.fat ? `Gorduras: ${cl.fat} g` : ''
      ].filter(Boolean),
      target: {
        tab: 'nutrition',
        nutritionSubTab: 'calories',
        scrollTarget: 'TOP'
      }
    });
  });

  // 7. Hidratação
  const waterLogs = Array.isArray(state.waterLogs) ? state.waterLogs : [];
  const waterDate = safeDateKey(state.waterDate, todayKey);
  waterLogs.forEach((wl, idx) => {
    if (!wl) return;
    const dk = safeDateKey(wl.dateKey || wl.date, waterDate);
    const ml = Math.round(Number(wl.amountMl ?? wl.ml ?? wl.amount) || 0);
    if (ml <= 0) return;
    addEvent({
      id: 'tl-water-' + (wl.id || `${dk}-${idx}`),
      dateKey: dk,
      time: wl.time || '',
      ts: wl.createdAt || wl.timestamp || 0,
      category: 'water',
      title: `+${ml.toLocaleString('pt-BR')} ml de água`,
      subtitle: wl.label || wl.drinkName || 'Registro de hidratação',
      details: [`Volume: ${ml.toLocaleString('pt-BR')} ml`],
      target: {
        tab: 'nutrition',
        nutritionSubTab: 'water',
        scrollTarget: 'TOP'
      }
    });
  });

  // 8. Jejuns concluídos / ativos
  const fastingObj = state.intermittentFasting && typeof state.intermittentFasting === 'object'
    ? state.intermittentFasting
    : {};
  const completedFasts = Array.isArray(fastingObj.completedDates) ? fastingObj.completedDates : [];
  completedFasts.forEach((dkRaw, idx) => {
    const dk = safeDateKey(dkRaw, todayKey);
    const hrs = fastingObj.targetHours || fastingObj.customFastHours || 16;
    addEvent({
      id: `tl-fast-done-${dk}-${idx}`,
      dateKey: dk,
      time: '',
      ts: 0,
      category: 'fasting',
      badge: 'Jejum concluído',
      title: `Jejum concluído (${hrs}h)`,
      subtitle: 'Meta de jejum intermitente cumprida',
      details: [`Duração alvo: ${hrs} horas`],
      target: {
        tab: 'nutrition',
        nutritionSubTab: 'fasting',
        scrollTarget: 'TOP'
      }
    });
  });
  if (fastingObj.active && fastingObj.startedAt) {
    const startDk = safeDateKey(new Date(Number(fastingObj.startedAt)).toISOString().slice(0, 10), todayKey);
    addEvent({
      id: 'tl-fast-active-' + String(fastingObj.startedAt),
      dateKey: startDk,
      time: '',
      ts: Number(fastingObj.startedAt) || 0,
      category: 'fasting',
      badge: 'Jejum iniciado',
      title: 'Jejum iniciado',
      subtitle: `Protocolo de ${fastingObj.targetHours || fastingObj.customFastHours || 16}h em andamento`,
      details: ['Jejum em andamento'],
      target: {
        tab: 'nutrition',
        nutritionSubTab: 'fasting',
        scrollTarget: 'TOP'
      }
    });
  }

  // 9. Tarefas criadas e concluídas
  const todosList = Array.isArray(state.todos) ? state.todos : [];
  todosList.forEach((td, idx) => {
    if (!td) return;
    const isDone = Boolean(td.done);
    const dk = safeDateKey(
      isDone ? (td.completedDateKey || td.completedAt || td.dueDate || td.dateKey) : (td.dueDate || td.dateKey || td.createdAt),
      todayKey
    );
    addEvent({
      id: `tl-todo-${isDone ? 'done' : 'open'}-${td.id || idx}`,
      dateKey: dk,
      time: td.dueTime || td.reminderTime || '',
      ts: isDone ? (td.completedAt || td.updatedAt || td.createdAt || 0) : (td.createdAt || 0),
      category: 'task',
      badge: isDone ? 'Tarefa concluída' : 'Tarefa criada',
      title: td.title || 'Tarefa',
      subtitle: [isDone ? 'Concluída' : 'Aberta', td.area, td.priority].filter(Boolean).join(' • '),
      details: [
        `Status: ${isDone ? 'Concluída' : 'Aberta'}`,
        td.area ? `Área: ${td.area}` : '',
        td.notes ? String(td.notes).trim() : ''
      ].filter(Boolean),
      target: {
        tab: 'today',
        todaySubTab: 'tasks',
        tasksSectionMode: 'tasks',
        scrollTarget: td.id ? 'item-todo-' + td.id : 'TOP'
      }
    });
  });

  // 10. Entradas e despesas financeiras
  const finEntries = Array.isArray(state.finances?.entries) ? state.finances.entries : [];
  finEntries.forEach((fe, idx) => {
    if (!fe) return;
    const isIncome = fe.kind === 'income';
    const dk = safeDateKey(fe.date || fe.dateKey || fe.dueDate, todayKey);
    const amt = Number(fe.amount) || 0;
    const amtFmt = `R$ ${amt.toFixed(2).replace('.', ',')}`;
    addEvent({
      id: 'tl-fin-' + (fe.id || `${dk}-${idx}`),
      dateKey: dk,
      time: fe.time || '',
      ts: fe.createdAt || fe.updatedAt || 0,
      category: 'finance',
      badge: isIncome ? 'Entrada financeira' : 'Despesa financeira',
      title: `${fe.title || (isIncome ? 'Entrada' : 'Despesa')} • ${amtFmt}`,
      subtitle: [isIncome ? 'Entrada' : 'Despesa', fe.expenseType || fe.category, fe.paid ? 'Pago' : 'Pendente'].filter(Boolean).join(' • '),
      details: [
        `Tipo: ${isIncome ? 'Entrada' : 'Despesa'}`,
        `Valor: ${amtFmt}`,
        fe.expenseType ? `Categoria: ${fe.expenseType}` : ''
      ].filter(Boolean),
      target: {
        tab: 'today',
        todaySubTab: 'finance',
        financeMonthKey: fe.monthKey || dk.slice(0, 7),
        scrollTarget: fe.id ? 'item-fin-' + fe.id : 'TOP'
      }
    });
  });

  // 11. Notas
  const notesList = Array.isArray(state.notes) ? state.notes : [];
  notesList.forEach((n, idx) => {
    if (!n) return;
    const dk = safeDateKey(n.dateKey || n.updatedAt || n.createdAt, todayKey);
    const content = String(n.content || '').trim();
    addEvent({
      id: 'tl-note-' + (n.id || `${dk}-${idx}`),
      dateKey: dk,
      time: n.time || '',
      ts: n.updatedAt || n.createdAt || 0,
      category: 'note',
      title: n.title || 'Nota',
      subtitle: content ? content.slice(0, 90) : (n.area ? `Área: ${n.area}` : 'Nota salva'),
      details: [
        n.area ? `Área: ${n.area}` : '',
        content
      ].filter(Boolean),
      target: {
        tab: 'today',
        todaySubTab: 'tasks',
        tasksSectionMode: 'notes',
        scrollTarget: n.id ? 'item-note-' + n.id : 'TOP'
      }
    });
  });

  // 12. Gravações
  const recList = Array.isArray(state.recordings) ? state.recordings : [];
  recList.forEach((rec, idx) => {
    if (!rec) return;
    const dk = safeDateKey(rec.dateKey || rec.createdAt, todayKey);
    const dur = Number(rec.durationSec) || 0;
    addEvent({
      id: 'tl-rec-' + (rec.id || `${dk}-${idx}`),
      dateKey: dk,
      time: rec.time || '',
      ts: rec.createdAt || 0,
      category: 'recording',
      title: rec.title || 'Gravação de áudio',
      subtitle: [rec.area, dur > 0 ? `${dur}s` : 'Áudio'].filter(Boolean).join(' • '),
      details: [
        dur > 0 ? `Duração: ${dur} segundos` : '',
        rec.area ? `Área: ${rec.area}` : ''
      ].filter(Boolean),
      target: {
        tab: 'today',
        todaySubTab: 'tasks',
        tasksSectionMode: 'audio',
        scrollTarget: rec.id ? 'item-rec-' + rec.id : 'TOP'
      }
    });
  });

  // Ordenar por data e horário (mais recente -> mais antigo)
  events.sort((a, b) => {
    const cmp = String(b.dateKey || '').localeCompare(String(a.dateKey || ''));
    if (cmp !== 0) return cmp;
    const tsDiff = Number(b.sortTs || 0) - Number(a.sortTs || 0);
    if (tsDiff !== 0) return tsDiff;
    return Number(b.seq || 0) - Number(a.seq || 0);
  });

  return events;
}
