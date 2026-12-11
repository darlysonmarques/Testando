// ============================================================
// NOTIFICAÇÕES LOCAIS INTELIGENTES (jejum, refeições, preparação noturna)
//
// • Funções "build*" são puras (recebem o estado e o "agora") e devolvem a lista do que DEVE
//   estar agendado. Não dependem de Capacitor, então funcionam/testam em qualquer ambiente.
// • syncNotificationGroup() compara a lista desejada com o que já está pendente no Android e
//   só cria / troca / cancela a diferença — sem duplicar e sem atrasar quando o app reabre.
// • Cada grupo usa uma faixa de IDs própria, que não colide com alarmes, água, autocuidado
//   (997000+) nem aniversário (998100).
// ============================================================

export const NOTIF_CHANNELS = {
  fasting: 'apexpulse_fasting',
  reminders: 'apexpulse_reminders'
};

export const NOTIF_GROUPS = {
  fasting: { base: 996000, size: 100, channelId: NOTIF_CHANNELS.fasting, type: 'fasting' },
  meal: { base: 996100, size: 100, channelId: NOTIF_CHANNELS.reminders, type: 'meal_reminder' },
  night: { base: 996200, size: 100, channelId: NOTIF_CHANNELS.reminders, type: 'night_prep' }
};

const HORIZON_DAYS = 7; // janela rolante: o app reagenda toda vez que abre / volta ao primeiro plano
const MAX_PER_GROUP = 40;

const pad2 = (n) => String(n).padStart(2, '0');
const hm = (ts) => {
  const d = new Date(ts);
  return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
};

export function parseHm(str, fallbackH = 0, fallbackM = 0) {
  const m = String(str || '').match(/^(\d{1,2}):(\d{2})$/);
  if (!m) return { h: fallbackH, m: fallbackM };
  return {
    h: Math.max(0, Math.min(23, Number(m[1]))),
    m: Math.max(0, Math.min(59, Number(m[2])))
  };
}

export function subtractMinutes(hhmm, minus) {
  const { h, m } = parseHm(hhmm, 23, 0);
  const total = (((h * 60 + m - minus) % 1440) + 1440) % 1440;
  return `${pad2(Math.floor(total / 60))}:${pad2(total % 60)}`;
}

// ------------------------------------------------------------
// Janelas de jejum (mesma regra do agendamento automático do app)
// ------------------------------------------------------------
export function computeFastingWindows(jf, nowMs, horizonDays = HORIZON_DAYS) {
  const windows = [];
  if (!jf) return windows;

  // Jejum em andamento (manual ou automático)
  if (jf.isFasting && Number(jf.startedAt) > 0 && Number(jf.targetEndAt) > 0) {
    windows.push({
      startTs: Number(jf.startedAt),
      endTs: Number(jf.targetEndAt),
      active: true
    });
  }

  if (!jf.autoEnabled) return windows;

  const daysList = Array.isArray(jf.autoDays) ? jf.autoDays : [1, 2, 3, 4, 5, 6, 0];
  const st = parseHm(jf.autoStartTime, 20, 0);
  const en = parseHm(jf.autoEndTime, 12, 0);
  const startMin = st.h * 60 + st.m;
  const endMin = en.h * 60 + en.m;
  if (startMin === endMin) return windows;

  const now = new Date(nowMs);
  for (let offset = -1; offset <= horizonDays; offset++) {
    const base = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset, 0, 0, 0, 0);
    if (!daysList.includes(base.getDay())) continue;
    const startTs = new Date(base.getFullYear(), base.getMonth(), base.getDate(), st.h, st.m, 0, 0).getTime();
    const endTs = new Date(
      base.getFullYear(),
      base.getMonth(),
      base.getDate() + (endMin <= startMin ? 1 : 0),
      en.h,
      en.m,
      0,
      0
    ).getTime();
    if (endTs <= nowMs - 12 * 3600000) continue;

    // Mesma janela do jejum ativo? Não duplica.
    const dup = windows.some((w) => w.active && Math.abs(w.endTs - endTs) < 60000);
    if (dup) continue;

    const inProgress = startTs <= nowMs && nowMs < endTs;
    // Janela já em curso sem jejum ativo = o usuário encerrou antes; não "revive" a janela.
    if (inProgress) continue;
    windows.push({ startTs, endTs, active: false });
  }
  return windows.sort((a, b) => a.startTs - b.startTs);
}

// ------------------------------------------------------------
// IDs estáveis (derivados do horário) com tratamento de colisão
// ------------------------------------------------------------
function assignIds(items, group) {
  const used = new Set();
  return items
    .slice()
    .sort((a, b) => a.at - b.at)
    .slice(0, MAX_PER_GROUP)
    .map((it) => {
      const seed = Math.floor(it.at / 60000) * 3 + (it.kind === 'end' ? 1 : it.kind === 'start' ? 2 : 0);
      let slot = Math.abs(seed) % group.size;
      let guard = 0;
      while (used.has(slot) && guard++ < group.size) slot = (slot + 1) % group.size;
      used.add(slot);
      return { ...it, id: group.base + slot };
    });
}

// ------------------------------------------------------------
// Jejum: início da janela e fim (meta atingida)
// ------------------------------------------------------------
export function buildFastingNotifications(jf, nowMs = Date.now()) {
  if (!jf || (!jf.enabled && !jf.isFasting && !jf.autoEnabled)) return [];
  const notifyStart = jf.notifyStart !== false;
  const notifyEnd = jf.notifyEnd !== false;
  const items = [];

  computeFastingWindows(jf, nowMs).forEach((w) => {
    if (notifyStart && !w.active && w.startTs > nowMs + 5000) {
      items.push({
        kind: 'start',
        at: w.startTs,
        title: 'ApexPulse • Hora de iniciar o jejum',
        body: `Sua janela de jejum começa agora e vai até ${hm(w.endTs)}.`,
        extra: { type: 'fasting', event: 'start' }
      });
    }
    if (notifyEnd && w.endTs > nowMs + 5000) {
      items.push({
        kind: 'end',
        at: w.endTs,
        title: 'ApexPulse • Jejum concluído',
        body: 'Você atingiu a meta de jejum. A janela de alimentação está aberta.',
        extra: { type: 'fasting', event: 'end' }
      });
    }
  });

  return assignIds(items, NOTIF_GROUPS.fasting);
}

// ------------------------------------------------------------
// Refeições: horários fixos, pulando o que já não faz sentido
//  • horário dentro de uma janela de jejum  -> não avisa
//  • refeição registrada perto do horário (hoje) -> não avisa
// ------------------------------------------------------------
export function buildMealNotifications(cfg, jf, loggedMinutesToday, nowMs = Date.now(), horizonDays = 2) {
  if (!cfg || !cfg.enabled) return [];
  const times = Array.isArray(cfg.times) ? cfg.times.filter((t) => /^\d{1,2}:\d{2}$/.test(String(t))) : [];
  if (times.length === 0) return [];

  const windows = computeFastingWindows(jf, nowMs, horizonDays + 1);
  const logged = Array.isArray(loggedMinutesToday) ? loggedMinutesToday : [];
  const now = new Date(nowMs);
  const items = [];

  for (let offset = 0; offset <= horizonDays; offset++) {
    times.slice(0, 12).forEach((t) => {
      const { h, m } = parseHm(t);
      const ts = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset, h, m, 0, 0).getTime();
      if (ts <= nowMs + 5000) return;
      if (windows.some((w) => ts >= w.startTs && ts < w.endTs)) return;
      if (offset === 0) {
        const mins = h * 60 + m;
        if (logged.some((lm) => lm >= mins - 60 && lm <= mins + 90)) return;
      }
      items.push({
        kind: 'meal',
        at: ts,
        title: 'ApexPulse • Hora da refeição',
        body: `Lembrete das ${pad2(h)}:${pad2(m)}: faça sua refeição e registre na aba Calorias.`,
        extra: { type: 'meal_reminder', time: `${pad2(h)}:${pad2(m)}` }
      });
    });
  }
  return assignIds(items, NOTIF_GROUPS.meal);
}

// ------------------------------------------------------------
// Preparação noturna: aviso antes do horário de dormir.
// Se já existe o alarme "Preparar para dormir" (Sincronizar com Alarmes), não duplica.
// ------------------------------------------------------------
export function buildNightPrepNotifications(sleep, alarms, nowMs = Date.now(), horizonDays = 2) {
  if (!sleep || !sleep.bedPrepNotify) return [];
  const hasBedAlarm = (Array.isArray(alarms) ? alarms : []).some(
    (a) => a && a.sleepSyncRole === 'bedtime' && a.enabled
  );
  if (hasBedAlarm) return [];

  const lead = Math.max(5, Math.min(120, Number(sleep.bedPrepMinutes) || 30));
  const bed = sleep.targetBedtime || '23:00';
  const prep = subtractMinutes(bed, lead);
  const { h, m } = parseHm(prep, 22, 30);
  const now = new Date(nowMs);
  const items = [];

  for (let offset = 0; offset <= horizonDays; offset++) {
    const ts = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset, h, m, 0, 0).getTime();
    if (ts <= nowMs + 5000) continue;
    items.push({
      kind: 'night',
      at: ts,
      title: 'ApexPulse • Hora de se preparar para dormir',
      body: `Faltam ${lead} min para dormir (${bed}). Diminua as luzes, deixe o celular carregando e desacelere.`,
      extra: { type: 'night_prep', bedtime: bed }
    });
  }
  return assignIds(items, NOTIF_GROUPS.night);
}

// ------------------------------------------------------------
// Sincronização com o Android (sem duplicar)
// ------------------------------------------------------------
const queues = {};

function pendingTime(n) {
  const raw = n && n.schedule ? n.schedule.at : null;
  const t = raw ? new Date(raw).getTime() : NaN;
  return Number.isFinite(t) ? t : NaN;
}

export function planGroupSync(group, desired, pending) {
  const lo = group.base;
  const hi = group.base + group.size;
  const mine = (Array.isArray(pending) ? pending : []).filter((n) => {
    const id = Number(n && n.id);
    return id >= lo && id < hi;
  });
  const byId = new Map(mine.map((n) => [Number(n.id), n]));
  const desiredIds = new Set(desired.map((d) => d.id));

  const toCancel = mine.filter((n) => !desiredIds.has(Number(n.id))).map((n) => ({ id: Number(n.id) }));
  const toSchedule = desired.filter((d) => {
    const cur = byId.get(d.id);
    if (!cur) return true;
    const sameTime = Math.abs(pendingTime(cur) - d.at) < 1500;
    // Alguns Androids devolvem o pendente sem título/corpo: nesse caso vale só o horário
    const hasText = cur.title !== undefined && cur.body !== undefined;
    const sameText = !hasText || (cur.title === d.title && cur.body === d.body);
    return !(sameTime && sameText);
  });
  // IDs que serão reescritos: cancela antes para nunca ficar notificação antiga junto da nova
  const replaced = toSchedule.filter((d) => byId.has(d.id)).map((d) => ({ id: d.id }));
  return { toCancel: toCancel.concat(replaced), toSchedule };
}

export function syncNotificationGroup(LocalNotifications, groupKey, desired) {
  const group = NOTIF_GROUPS[groupKey];
  const run = async () => {
    if (!LocalNotifications || !group) return { skipped: true };
    try {
      if (desired.length > 0) {
        const perm = await LocalNotifications.checkPermissions();
        if (!perm || perm.display !== 'granted') return { skipped: true, reason: 'permission' };
      }
      const pendingRes = await LocalNotifications.getPending();
      const plan = planGroupSync(group, desired, pendingRes && pendingRes.notifications);
      if (plan.toCancel.length > 0) {
        await LocalNotifications.cancel({ notifications: plan.toCancel });
      }
      if (plan.toSchedule.length > 0) {
        await LocalNotifications.schedule({
          notifications: plan.toSchedule.map((d) => ({
            id: d.id,
            title: d.title,
            body: d.body,
            schedule: { at: new Date(d.at), allowWhileIdle: true },
            channelId: group.channelId,
            extra: d.extra
          }))
        });
      }
      return { scheduled: plan.toSchedule.length, cancelled: plan.toCancel.length };
    } catch (e) {
      return { error: String((e && e.message) || e) };
    }
  };
  // Fila por grupo: duas sincronizações seguidas nunca rodam ao mesmo tempo (evita duplicar)
  const prev = queues[groupKey] || Promise.resolve();
  const next = prev.then(run, run);
  queues[groupKey] = next;
  return next;
}
