import { clampRange, getTodayKey, parseLocalDateKey } from './dates.js';
import {
  SELFCARE_NOTIF_BASE_ID,
  SELFCARE_GROOM_NOTIF_BASE_ID,
  SELFCARE_GROOM_PRESETS,
  SELFCARE_GROOM_MAX_ITEMS
} from '../data/constants.js';

export const getProductEffectiveExpiryDate = (prod) => {
  if (!prod) return null;
  let expiryDt = null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(String(prod.expiryDate || '').trim())) {
    expiryDt = parseLocalDateKey(prod.expiryDate);
  }
  const paoMonths = Number(prod.paoMonths);
  if (
    Number.isFinite(paoMonths) &&
    paoMonths > 0 &&
    /^\d{4}-\d{2}-\d{2}$/.test(String(prod.openedDate || '').trim())
  ) {
    const openedDt = parseLocalDateKey(prod.openedDate);
    if (openedDt) {
      const paoDt = new Date(
        openedDt.getFullYear(),
        openedDt.getMonth() + Math.round(paoMonths),
        openedDt.getDate()
      );
      paoDt.setHours(0, 0, 0, 0);
      if (!expiryDt || paoDt.getTime() < expiryDt.getTime()) {
        expiryDt = paoDt;
      }
    }
  }
  return expiryDt;
};

export const getProductAlertInfo = (prod, todayKey = getTodayKey()) => {
  const alerts = [];
  const qty = Number(prod?.quantity);
  const minQty = Number(prod?.lowStockThreshold);
  const hasQty = Number.isFinite(qty) && qty >= 0;
  const hasMin = Number.isFinite(minQty) && minQty > 0;

  if (hasQty && qty <= 0) {
    alerts.push({ tone: 'rose', label: 'Esgotado' });
  } else if (hasQty && hasMin && qty <= minQty) {
    alerts.push({ tone: 'amber', label: 'Estoque baixo' });
  }

  const expiryDt = getProductEffectiveExpiryDate(prod);
  const todayDt = parseLocalDateKey(todayKey) || new Date();
  if (expiryDt) {
    const diffDays = Math.round((expiryDt.getTime() - todayDt.getTime()) / 86400000);
    if (diffDays < 0) {
      alerts.push({ tone: 'rose', label: 'Vencido' });
    } else if (diffDays <= 30) {
      alerts.push({ tone: 'amber', label: `Vence em ${diffDays}d` });
    }
  }

  return { alerts, hasQty, qty, hasMin, minQty, expiryDt };
};

export const normalizeSelfCarePeriod = (p) => (p === 'night' ? 'night' : 'morning');

export const playSelfCareStepSound = (muted = false) => {
  if (muted) return;
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(660, now);
    osc.frequency.exponentialRampToValueAtTime(880, now + 0.065);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.09, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.08);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.085);
    setTimeout(() => {
      try { ctx.close(); } catch {}
    }, 180);
  } catch {}
};

export const playSelfCareCompleteSound = (muted = false) => {
  if (muted) return;
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5]; // C5 -> E5 -> G5 -> C6
    notes.forEach((freq, idx) => {
      const start = now + idx * 0.065;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(0.1, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.24);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.25);
    });
    setTimeout(() => {
      try { ctx.close(); } catch {}
    }, 650);
  } catch {}
};

export const getSelfCareRoutineNotifIds = (routineId) => {
  const s = String(routineId || '');
  let hash = 0;
  for (let i = 0; i < s.length; i++) {
    hash = ((hash * 31) + s.charCodeAt(i)) % 900;
  }
  const base = SELFCARE_NOTIF_BASE_ID + Math.abs(hash) * 10;
  return [0, 1, 2, 3, 4, 5, 6].map((offset) => base + offset);
};

export const getBirthdayInfoForDate = (profile, dateKey = getTodayKey()) => {
  if (!profile || !profile.birthDateUserSet) return null;
  const bMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(profile.birthDate || '').trim());
  const dMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(dateKey || '').trim());
  if (!bMatch || !dMatch) return null;
  const bYear = Number(bMatch[1]);
  const bMonth = bMatch[2];
  const bDay = bMatch[3];
  const dYear = Number(dMatch[1]);
  const dMonth = dMatch[2];
  const dDay = dMatch[3];
  if (bMonth !== dMonth || bDay !== dDay) return null;
  const turningAge = bYear >= 1900 && dYear >= bYear ? dYear - bYear : null;
  const cleanName = String(profile.name || '').trim();
  const title = cleanName && cleanName !== 'Atleta'
    ? `Aniversário de ${cleanName}`
    : 'Seu Aniversário';
  return {
    isBirthday: true,
    title,
    turningAge,
    dateKey
  };
};

export const applySelfCareTimeMask = (raw) => {
  const digits = String(raw || '').replace(/\D/g, '').slice(0, 4);
  if (digits.length <= 2) return digits;
  let hh = digits.slice(0, 2);
  let mm = digits.slice(2, 4);
  if (Number(hh) > 23) hh = '23';
  if (mm.length === 2 && Number(mm) > 59) mm = '59';
  return `${hh}:${mm}`;
};

export const normalizeSelfCareSteps = (item, allProducts = []) => {
  if (!item) return [];
  const rawSteps = Array.isArray(item.steps) ? item.steps : [];
  if (rawSteps.length > 0) {
    return rawSteps
      .map((st, idx) => {
        if (typeof st === 'string') {
          const clean = st.trim();
          return clean
            ? { id: `st_${idx}`, label: clean, productId: '', consumeAmount: 0 }
            : null;
        }
        if (st && typeof st === 'object') {
          const prod = st.productId
            ? allProducts.find((p) => p.id === st.productId)
            : null;
          const label = String(st.label || prod?.name || '').trim();
          if (!label) return null;
          return {
            id: st.id || `st_${idx}`,
            label,
            productId: st.productId || '',
            consumeAmount: Number(st.consumeAmount) || 0
          };
        }
        return null;
      })
      .filter(Boolean);
  }
  return [];
};

export const evaluateSelfCareItemForDate = (item, dateKey = getTodayKey()) => {
  if (!item || item.active === false) {
    return { isScheduled: false, statusLabel: 'Inativo', isRestDay: false };
  }
  const freqType = item.freqType || 'daily';
  if (freqType === 'daily') {
    return { isScheduled: true, statusLabel: 'Diário', isRestDay: false };
  }
  if (freqType === 'weekly') {
    const dt = parseLocalDateKey(dateKey) || new Date();
    const dow = dt.getDay();
    const days = Array.isArray(item.weekDays) ? item.weekDays : [];
    const activeToday = days.includes(dow);
    return {
      isScheduled: activeToday,
      statusLabel: activeToday ? 'Dia programado' : 'Folga hoje',
      isRestDay: !activeToday
    };
  }
  if (freqType === 'cycle') {
    const onDays = clampRange(Number(item.cycleOnDays), 1, 30, 1);
    const offDays = clampRange(Number(item.cycleOffDays), 1, 30, 2);
    const totalCycle = onDays + offDays;
    const anchorDt = parseLocalDateKey(item.cycleStartDate) || parseLocalDateKey(dateKey) || new Date();
    const targetDt = parseLocalDateKey(dateKey) || new Date();
    const diffDays = Math.round((targetDt.getTime() - anchorDt.getTime()) / 86400000);
    const mod = ((diffDays % totalCycle) + totalCycle) % totalCycle;
    const isOn = mod < onDays;
    return {
      isScheduled: isOn,
      statusLabel: isOn
        ? `Dia ON (${mod + 1}/${onDays})`
        : `Pausa OFF (${mod - onDays + 1}/${offDays})`,
      isRestDay: !isOn
    };
  }
  return { isScheduled: true, statusLabel: 'Diário', isRestDay: false };
};

// ---------------------------------------------------------------------------
// Cuidados pessoais recorrentes (cabelo, barba, sobrancelha...)
// Modelo: item { id, title, icon, intervalDays, lastDoneDate, createdDate, active,
//                reminderEnabled, time, remindDayBefore }
// Marcações feitas pelo checkbox ficam em selfCareGroomLogs[itemId] = ['YYYY-MM-DD', ...].
// "Última vez" = a data mais recente entre lastDoneDate (informada à mão) e esse log.
// ---------------------------------------------------------------------------

const DATE_KEY_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
const GROOM_LOG_LIMIT = 120;

export const addDaysToDateKey = (dateKey, days) => {
  const base = parseLocalDateKey(dateKey);
  if (!base) return '';
  return getTodayKey(new Date(base.getFullYear(), base.getMonth(), base.getDate() + Math.round(days)));
};

export const diffDateKeysInDays = (fromKey, toKey) => {
  const a = parseLocalDateKey(fromKey);
  const b = parseLocalDateKey(toKey);
  if (!a || !b) return null;
  return Math.round((b.getTime() - a.getTime()) / 86400000);
};

export const normalizeSelfCareGroomItem = (raw) => {
  if (!raw || typeof raw !== 'object') return null;
  const id = String(raw.id || '').trim();
  if (!id) return null;
  const icon = SELFCARE_GROOM_PRESETS.some((p) => p.id === raw.icon) ? raw.icon : 'other';
  const title = String(raw.title || '').trim().slice(0, 40);
  if (!title) return null;
  const time = TIME_RE.test(String(raw.time || '').trim()) ? String(raw.time).trim() : '';
  return {
    id,
    title,
    icon,
    intervalDays: clampRange(parseInt(raw.intervalDays, 10), 1, 365, 14),
    lastDoneDate: DATE_KEY_RE.test(String(raw.lastDoneDate || '').trim()) ? String(raw.lastDoneDate).trim() : '',
    createdDate: DATE_KEY_RE.test(String(raw.createdDate || '').trim()) ? String(raw.createdDate).trim() : '',
    active: raw.active !== false,
    reminderEnabled: Boolean(raw.reminderEnabled) && Boolean(time),
    time,
    remindDayBefore: Boolean(raw.remindDayBefore)
  };
};

export const normalizeSelfCareGroomItems = (raw) =>
  (Array.isArray(raw) ? raw : [])
    .map(normalizeSelfCareGroomItem)
    .filter(Boolean)
    .slice(0, SELFCARE_GROOM_MAX_ITEMS);

export const normalizeSelfCareGroomLogs = (raw) => {
  const out = {};
  if (!raw || typeof raw !== 'object') return out;
  Object.entries(raw).forEach(([itemId, dates]) => {
    if (!Array.isArray(dates)) return;
    const clean = [...new Set(dates.filter((d) => DATE_KEY_RE.test(String(d || ''))))].sort();
    if (clean.length > 0) out[itemId] = clean.slice(-GROOM_LOG_LIMIT);
  });
  return out;
};

export const getGroomLastDoneKey = (item, logs) => {
  if (!item) return '';
  const done = Array.isArray(logs?.[item.id]) ? logs[item.id] : [];
  const candidates = [...done, item.lastDoneDate].filter((d) => DATE_KEY_RE.test(String(d || '')));
  return candidates.length > 0 ? candidates.sort()[candidates.length - 1] : '';
};

// state: 'inactive' | 'overdue' | 'today' | 'soon' (amanhã/depois) | 'ok'
export const getGroomStatus = (item, logs, todayKey = getTodayKey()) => {
  if (!item) return null;
  const interval = clampRange(Number(item.intervalDays), 1, 365, 14);
  const lastKey = getGroomLastDoneKey(item, logs);
  const baseKey = lastKey || (DATE_KEY_RE.test(String(item.createdDate || '')) ? item.createdDate : todayKey);
  const dueKey = addDaysToDateKey(baseKey, interval);
  const daysUntilDue = diffDateKeysInDays(todayKey, dueKey);
  const daysSinceLast = lastKey ? diffDateKeysInDays(lastKey, todayKey) : null;
  const doneToday = Array.isArray(logs?.[item.id]) && logs[item.id].includes(todayKey);

  let state = 'ok';
  let label = '';
  if (item.active === false) {
    state = 'inactive';
    label = 'Pausado';
  } else if (doneToday) {
    label = 'Feito hoje';
  } else if (daysUntilDue === null) {
    label = '';
  } else if (daysUntilDue < 0) {
    state = 'overdue';
    label = `Atrasado há ${Math.abs(daysUntilDue)}d`;
  } else if (daysUntilDue === 0) {
    state = 'today';
    label = 'Hoje';
  } else if (daysUntilDue <= 2) {
    state = 'soon';
    label = daysUntilDue === 1 ? 'Amanhã' : `Em ${daysUntilDue} dias`;
  } else {
    label = `Em ${daysUntilDue} dias`;
  }
  return { state, label, lastKey, dueKey, daysUntilDue, daysSinceLast, doneToday, interval };
};

// Ordem de exibição: atrasados, hoje, em breve, em dia, pausados (dentro de cada grupo, vence antes primeiro).
export const sortSelfCareGroomItems = (items, logs, todayKey = getTodayKey()) => {
  const rank = { overdue: 0, today: 1, soon: 2, ok: 3, inactive: 4 };
  return (Array.isArray(items) ? items : [])
    .map((item) => ({ item, status: getGroomStatus(item, logs, todayKey) }))
    .sort((a, b) => {
      const ra = a.status.doneToday ? 3 : rank[a.status.state] ?? 3;
      const rb = b.status.doneToday ? 3 : rank[b.status.state] ?? 3;
      if (ra !== rb) return ra - rb;
      return String(a.status.dueKey).localeCompare(String(b.status.dueKey));
    });
};

export const summarizeSelfCareGroom = (items, logs, todayKey = getTodayKey()) => {
  const sum = { total: 0, overdue: 0, dueToday: 0, ok: 0 };
  (Array.isArray(items) ? items : []).forEach((item) => {
    const st = getGroomStatus(item, logs, todayKey);
    if (!st || st.state === 'inactive') return;
    sum.total += 1;
    if (st.state === 'overdue') sum.overdue += 1;
    else if (st.state === 'today') sum.dueToday += 1;
    else sum.ok += 1;
  });
  return sum;
};

// 5 ids por item: [0] dia do vencimento, [1] dia anterior, [2..4] avisos de atraso (hoje, amanhã, depois).
export const getSelfCareGroomNotifIds = (itemId) => {
  const s = String(itemId || '');
  let hash = 0;
  for (let i = 0; i < s.length; i++) {
    hash = ((hash * 31) + s.charCodeAt(i)) % 200;
  }
  const base = SELFCARE_GROOM_NOTIF_BASE_ID + Math.abs(hash) * 5;
  return [0, 1, 2, 3, 4].map((offset) => base + offset);
};

const keyAtTime = (dateKey, hhmm) => {
  const dt = parseLocalDateKey(dateKey);
  if (!dt) return null;
  const [hh, mm] = String(hhmm).split(':').map(Number);
  return new Date(dt.getFullYear(), dt.getMonth(), dt.getDate(), hh, mm, 0, 0);
};

/**
 * Plano de notificações dos cuidados pessoais (função pura, testável).
 * - dia do vencimento no horário escolhido;
 * - opcional: dia anterior no mesmo horário;
 * - se já venceu e ainda não foi feito: até 3 avisos de atraso (hoje/amanhã/depois), no mesmo horário.
 * Marcar como feito muda o vencimento, então o sync recalcula tudo e os avisos antigos somem.
 */
export const buildSelfCareGroomReminderPlan = (items, logs, now = new Date()) => {
  const todayKey = getTodayKey(now);
  const minAt = now.getTime() + 5000;
  const out = [];
  (Array.isArray(items) ? items : []).forEach((item) => {
    if (!item || item.active === false || !item.reminderEnabled || !TIME_RE.test(String(item.time || ''))) return;
    const st = getGroomStatus(item, logs, todayKey);
    if (!st || !st.dueKey) return;
    const ids = getSelfCareGroomNotifIds(item.id);
    const extra = { type: 'selfcare_groom_reminder', itemId: item.id };

    const dueAt = keyAtTime(st.dueKey, item.time);
    if (dueAt && dueAt.getTime() > minAt) {
      out.push({
        id: ids[0],
        title: item.title,
        body: 'Está na hora! Marque como feito no Autocuidado.',
        schedule: { at: dueAt },
        extra
      });
    }

    if (item.remindDayBefore) {
      const beforeAt = keyAtTime(addDaysToDateKey(st.dueKey, -1), item.time);
      if (beforeAt && beforeAt.getTime() > minAt) {
        out.push({
          id: ids[1],
          title: 'Amanhã: ' + item.title,
          body: 'Lembrete antecipado de um dia.',
          schedule: { at: beforeAt },
          extra
        });
      }
    }

    if (st.dueKey <= todayKey) {
      for (let k = 0; k < 3; k++) {
        const dk = addDaysToDateKey(todayKey, k);
        if (dk === st.dueKey) continue; // o aviso do vencimento já cobre este dia
        const at = keyAtTime(dk, item.time);
        if (!at || at.getTime() <= minAt) continue;
        out.push({
          id: ids[2 + k],
          title: item.title + ' (atrasado)',
          body: 'Marque como feito quando concluir.',
          schedule: { at },
          extra
        });
      }
    }
  });
  return out.slice(0, 48);
};
