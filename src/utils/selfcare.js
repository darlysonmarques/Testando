import { clampRange, getTodayKey, parseLocalDateKey } from './dates.js';
import { SELFCARE_NOTIF_BASE_ID } from '../data/constants.js';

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
