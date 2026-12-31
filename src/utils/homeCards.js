// Cards da aba Hoje que o usuário pode ocultar e reordenar (salvo em state.homeCards).
export const HOME_CARDS = [
  // `first`: para quem já tinha uma ordem salva, o card novo entra no topo.
  { id: 'retro', label: 'Retrospectiva do mês', first: true },
  { id: 'rings', label: 'Anéis do dia' },
  { id: 'weekly', label: 'Resumo semanal' },
  { id: 'timeline', label: 'Linha do tempo' },
  { id: 'fasting', label: 'Jejum intermitente' },
  { id: 'sleep', label: 'Sono e Treino' },
  { id: 'ambient', label: 'Som ambiente' }
];

/** Ignora ids desconhecidos; card novo de versão futura entra no fim, visível. */
export const normalizeHomeCards = (raw, defs = HOME_CARDS) => {
  const known = defs.map((c) => c.id);
  const saved = Array.isArray(raw?.order) ? raw.order.filter((id, i, a) => known.includes(id) && a.indexOf(id) === i) : [];
  return {
    order: [
      ...defs.filter((c) => c.first && !saved.includes(c.id)).map((c) => c.id),
      ...saved,
      ...defs.filter((c) => !c.first && !saved.includes(c.id)).map((c) => c.id)
    ],
    hidden: Array.isArray(raw?.hidden) ? raw.hidden.filter((id) => known.includes(id)) : []
  };
};

/** Leva o card arrastado para a posição do card sob o dedo. */
export const reorderHomeCard = (raw, id, targetId, defs) => {
  const cfg = normalizeHomeCards(raw, defs);
  const from = cfg.order.indexOf(id);
  const to = cfg.order.indexOf(targetId);
  if (from < 0 || to < 0 || from === to) return cfg;
  const order = cfg.order.filter((x) => x !== id);
  order.splice(to, 0, id);
  return { ...cfg, order };
};

export const toggleHomeCard = (raw, id, defs = HOME_CARDS) => {
  const cfg = normalizeHomeCards(raw, defs);
  if (defs.find((c) => c.id === id)?.fixed) return cfg;
  return { ...cfg, hidden: cfg.hidden.includes(id) ? cfg.hidden.filter((x) => x !== id) : [...cfg.hidden, id] };
};

// Demais telas personalizáveis (salvo em state.screenCards[tela]). `fixed` não pode ser ocultado.
export const SCREEN_CARDS = {
  "finance": [
    {
      "id": "summary",
      "label": "Resumo do mês",
      "fixed": true
    },
    {
      "id": "subs",
      "label": "Assinaturas"
    },
    {
      "id": "new",
      "label": "Novo lançamento"
    },
    {
      "id": "debts",
      "label": "Dívidas"
    },
    {
      "id": "credit",
      "label": "Cartões"
    },
    {
      "id": "budgets",
      "label": "Orçamentos"
    },
    {
      "id": "goals",
      "label": "Metas"
    },
    {
      "id": "forecast",
      "label": "Previsão de 3 meses"
    },
    {
      "id": "reports",
      "label": "Relatórios"
    },
    {
      "id": "categories",
      "label": "Gastos por categoria"
    },
    {
      "id": "history",
      "label": "Histórico do mês",
      "fixed": true
    }
  ],
  "calories": [
    {
      "id": "summary",
      "label": "Meta de calorias",
      "fixed": true
    },
    {
      "id": "quick",
      "label": "Refeições rápidas"
    },
    {
      "id": "supps",
      "label": "Suplementação"
    },
    {
      "id": "fasting",
      "label": "Jejum intermitente"
    },
    {
      "id": "free",
      "label": "Refeição livre"
    },
    {
      "id": "today",
      "label": "Refeições de hoje",
      "fixed": true
    }
  ],
  "cardio": [
    {
      "id": "run",
      "label": "Corrida",
      "fixed": true
    },
    {
      "id": "reminder",
      "label": "Lembrete de cárdio"
    },
    {
      "id": "today",
      "label": "Cárdio de hoje",
      "fixed": true
    },
    {
      "id": "form",
      "label": "Registrar cárdio"
    },
    {
      "id": "templates",
      "label": "Modelos"
    },
    {
      "id": "sessions",
      "label": "Sessões"
    }
  ],
  "history": [
    {
      "id": "muscle",
      "label": "Volume muscular"
    },
    {
      "id": "calendar",
      "label": "Calendário",
      "fixed": true
    },
    {
      "id": "compare",
      "label": "Comparar treinos"
    },
    {
      "id": "records",
      "label": "Recordes"
    },
    {
      "id": "list",
      "label": "Treinos feitos",
      "fixed": true
    },
    {
      "id": "health",
      "label": "Health Connect"
    }
  ]
};
