// Sufixo aleatório (base36) usando crypto quando disponível.
export function randSuffix(len = 6) {
  const chars = '0123456789abcdefghijklmnopqrstuvwxyz';
  let out = '';
  try {
    if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
      const buf = new Uint32Array(len);
      crypto.getRandomValues(buf);
      for (let i = 0; i < len; i += 1) out += chars[buf[i] % 36];
      return out;
    }
  } catch (_) {
    /* cai no fallback */
  }
  for (let i = 0; i < len; i += 1) out += chars[Math.floor(Math.random() * 36)];
  return out;
}

// ID numérico de notificação/alarme que não colide com os já usados.
export function uniqueNotiId(usedIds, min, max) {
  const used = new Set((usedIds || []).map((n) => Number(n)).filter(Number.isFinite));
  const span = Math.max(1, max - min);
  for (let i = 0; i < 60; i += 1) {
    const cand = min + Math.floor(Math.random() * span);
    if (!used.has(cand)) return cand;
  }
  for (let cand = min; cand < max; cand += 1) {
    if (!used.has(cand)) return cand;
  }
  return max + used.size; // intervalo esgotado: ainda assim único
}
