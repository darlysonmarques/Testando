// Matriz de Eisenhower: regras puras (sem React, sem estado).
//
// Cada tarefa ganha dois campos próprios, independentes da prioridade (Alta/Média/Baixa):
//   important: true | false | null   (null/ausente = ainda não definido)
//   urgent:    true | false | null
// O quadrante é sempre calculado a partir dos dois campos; nunca é gravado.
// Só há quadrante quando os DOIS campos foram definidos. Tarefa sem classificação
// (inclusive todas as antigas) continua válida e nada é classificado automaticamente.

export const EISENHOWER_QUADRANTS = [
  { id: 'q1', code: 'Q1', label: 'Fazer agora', description: 'Importante e urgente', important: true, urgent: true },
  { id: 'q2', code: 'Q2', label: 'Planejar', description: 'Importante, não urgente', important: true, urgent: false },
  { id: 'q3', code: 'Q3', label: 'Delegar', description: 'Não importante, urgente', important: false, urgent: true },
  { id: 'q4', code: 'Q4', label: 'Eliminar', description: 'Não importante, não urgente', important: false, urgent: false }
];

// Aceita só booleano de verdade; qualquer outra coisa (undefined, null, texto, número) vira "não definido".
export const normalizeEisenhowerFlag = (value) => (value === true || value === false ? value : null);

export const getTodoClassification = (todo) => ({
  important: normalizeEisenhowerFlag(todo && todo.important),
  urgent: normalizeEisenhowerFlag(todo && todo.urgent)
});

// Id do quadrante ('q1'..'q4') ou null quando falta importância ou urgência.
export const getQuadrantId = (important, urgent) => {
  const imp = normalizeEisenhowerFlag(important);
  const urg = normalizeEisenhowerFlag(urgent);
  if (imp === null || urg === null) return null;
  const found = EISENHOWER_QUADRANTS.find((q) => q.important === imp && q.urgent === urg);
  return found ? found.id : null;
};

export const getTodoQuadrantId = (todo) => {
  const { important, urgent } = getTodoClassification(todo);
  return getQuadrantId(important, urgent);
};

export const getQuadrantInfo = (quadrantId) => EISENHOWER_QUADRANTS.find((q) => q.id === quadrantId) || null;

export const isTodoClassified = (todo) => getTodoQuadrantId(todo) !== null;

// Aplica uma classificação a uma tarefa sem mexer em mais nada (data, prioridade, subtarefas, alarme...).
// Devolve um objeto novo; o original não é alterado. Usado quando a matriz visual (Etapa 2) reclassificar.
export const withClassification = (todo, { important, urgent }) => ({
  ...todo,
  important: normalizeEisenhowerFlag(important),
  urgent: normalizeEisenhowerFlag(urgent)
});

// Resumo curto para o formulário: "Q2 · Planejar" ou "Sem classificação".
export const describeClassification = (important, urgent) => {
  const info = getQuadrantInfo(getQuadrantId(important, urgent));
  if (info) return `${info.code} · ${info.label}`;
  const imp = normalizeEisenhowerFlag(important);
  const urg = normalizeEisenhowerFlag(urgent);
  if (imp === null && urg === null) return 'Sem classificação';
  return 'Falta definir ' + (imp === null ? 'a importância' : 'a urgência');
};

// Ponte com <select>: '' (não definido) | 'yes' | 'no'  <->  null | true | false.
export const flagToSelectValue = (flag) => (flag === true ? 'yes' : flag === false ? 'no' : '');
export const selectValueToFlag = (value) => (value === 'yes' ? true : value === 'no' ? false : null);
