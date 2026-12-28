// Cards da aba Hoje que o usuário pode ocultar e reordenar (salvo em state.homeCards).
export const HOME_CARDS = [
  { id: 'rings', label: 'Anéis do dia' },
  { id: 'weekly', label: 'Resumo semanal' },
  { id: 'timeline', label: 'Linha do tempo' },
  { id: 'fasting', label: 'Jejum intermitente' },
  { id: 'sleep', label: 'Sono e Treino' },
  { id: 'ambient', label: 'Som ambiente' }
];

/** Ignora ids desconhecidos; card novo de versão futura entra no fim, visível. */
export const normalizeHomeCards = (raw) => {
  const known = HOME_CARDS.map((c) => c.id);
  const saved = Array.isArray(raw?.order) ? raw.order.filter((id, i, a) => known.includes(id) && a.indexOf(id) === i) : [];
  return {
    order: [...saved, ...known.filter((id) => !saved.includes(id))],
    hidden: Array.isArray(raw?.hidden) ? raw.hidden.filter((id) => known.includes(id)) : []
  };
};

/** Leva o card arrastado para a posição do card sob o dedo. */
export const reorderHomeCard = (raw, id, targetId) => {
  const cfg = normalizeHomeCards(raw);
  const from = cfg.order.indexOf(id);
  const to = cfg.order.indexOf(targetId);
  if (from < 0 || to < 0 || from === to) return cfg;
  const order = cfg.order.filter((x) => x !== id);
  order.splice(to, 0, id);
  return { ...cfg, order };
};

export const toggleHomeCard = (raw, id) => {
  const cfg = normalizeHomeCards(raw);
  return { ...cfg, hidden: cfg.hidden.includes(id) ? cfg.hidden.filter((x) => x !== id) : [...cfg.hidden, id] };
};
