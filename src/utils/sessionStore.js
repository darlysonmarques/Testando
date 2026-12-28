// Treino em andamento gravado no aparelho, para sobreviver ao app ser fechado pelo Android.
// Chave sem o prefixo "axion_": é um rascunho do momento e não entra no backup.
export const SESSION_KEY = 'axsession_active';
const GAP_PAUSE_MS = 3 * 60 * 60 * 1000;

export const saveSession = (session, rest = null) => {
  try {
    if (!session) localStorage.removeItem(SESSION_KEY);
    else localStorage.setItem(SESSION_KEY, JSON.stringify({ savedAt: Date.now(), session, rest }));
  } catch (_) {}
};

/** { session, rest } ou null. Parado há mais de 3 h: a duração do treino não conta o tempo fechado. */
export const loadSession = (now = Date.now()) => {
  try {
    const data = JSON.parse(localStorage.getItem(SESSION_KEY) || 'null');
    const s = data?.session;
    if (!s || !Array.isArray(s.exercises) || !Number(s.startedAt)) return null;
    const gap = now - Number(data.savedAt || now);
    const startedAt = gap > GAP_PAUSE_MS ? s.startedAt + gap : s.startedAt;
    const rest = data.rest && data.rest.endsAt > now ? data.rest : null;
    return {
      session: { ...s, startedAt, elapsedSeconds: Math.max(0, Math.floor((now - startedAt) / 1000)), minimized: true },
      rest
    };
  } catch (_) {
    return null;
  }
};
