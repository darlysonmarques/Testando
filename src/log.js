// Log leve de falhas "silenciosas" (chamadas nativas, notificações, bloqueio).
// Mantém as últimas entradas em memória para diagnóstico sem precisar de adb.
const MAX_ENTRIES = 80;
const entries = [];

export function logSoft(scope, error) {
  try {
    const msg = error && error.message ? String(error.message) : String(error ?? '');
    entries.push({ t: new Date().toISOString(), scope: String(scope), msg: msg.slice(0, 300) });
    if (entries.length > MAX_ENTRIES) entries.shift();
    console.warn(`[ApexPulse:${scope}]`, error);
  } catch (_) {
    /* o log nunca pode causar erro */
  }
}

export function getSoftLogText() {
  if (entries.length === 0) return 'Nenhuma falha registrada nesta sessão.';
  return entries.map((e) => `${e.t} [${e.scope}] ${e.msg}`).join('\n');
}
