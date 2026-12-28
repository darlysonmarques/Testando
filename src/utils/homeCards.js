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

/** Troca o card com o vizinho da lista exibida (`visibleIds` pula os que não aparecem, como o jejum desligado). */
export const moveHomeCard = (raw, id, delta, visibleIds) => {
  const cfg = normalizeHomeCards(raw);
  const list = visibleIds || cfg.order;
  const other = list[list.indexOf(id) + delta];
  if (list.indexOf(id) < 0 || !other) return cfg;
  const order = cfg.order.map((x) => (x === id ? other : x === other ? id : x));
  return { ...cfg, order };
};

export const toggleHomeCard = (raw, id) => {
  const cfg = normalizeHomeCards(raw);
  return { ...cfg, hidden: cfg.hidden.includes(id) ? cfg.hidden.filter((x) => x !== id) : [...cfg.hidden, id] };
};
