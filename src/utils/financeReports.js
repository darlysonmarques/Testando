import { getFinanceCategoriesList } from './financeHelpers.js';

const MONTH_NAMES_PT = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];

// Categoria usada por assinaturas pagas (não está na lista de categorias do usuário).
const SUBSCRIPTION_CATEGORY = { id: 'assinaturas', label: 'Assinaturas', dot: '#A1A1AA' };
const OTHER_CATEGORY = { id: '__outros', label: 'Outros', dot: '#71717A' };

const toNumber = (v) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};

export const getEntryMonthKey = (entry) =>
  String(entry?.monthKey || String(entry?.date || '').slice(0, 7) || '');

/** Soma `delta` meses a uma chave 'YYYY-MM'. */
export const shiftMonthKey = (monthKey, delta) => {
  const [yStr, mStr] = String(monthKey || '').split('-');
  const y = Number(yStr) || new Date().getFullYear();
  const m = (Number(mStr) || 1) - 1;
  const d = new Date(y, m + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
};

export const formatMonthLabel = (monthKey) => {
  const [yStr, mStr] = String(monthKey || '').split('-');
  const idx = (Number(mStr) || 1) - 1;
  return `${MONTH_NAMES_PT[idx] || '—'}/${String(yStr || '').slice(2)}`;
};

/** Nome do mês para frases ("novembro"). */
export const formatMonthLong = (monthKey) => {
  const [yStr, mStr] = String(monthKey || '').split('-');
  const d = new Date(Number(yStr) || new Date().getFullYear(), (Number(mStr) || 1) - 1, 1);
  return d.toLocaleDateString('pt-BR', { month: 'long' });
};

/** Totais de receita e despesa de um mês (mesma regra do card do mês: pagos ou não). */
export const getMonthTotals = (entries, monthKey) => {
  let income = 0;
  let expense = 0;
  (Array.isArray(entries) ? entries : []).forEach((it) => {
    if (!it || getEntryMonthKey(it) !== monthKey) return;
    const amt = toNumber(it.amount);
    if (it.kind === 'income') income += amt;
    else if (it.kind === 'expense') expense += amt;
  });
  return { income: Number(income.toFixed(2)), expense: Number(expense.toFixed(2)) };
};

/**
 * Despesas do mês agrupadas por categoria, ordenadas da maior para a menor.
 * Categorias sem gasto não aparecem. Retorna [{ id, label, dot, sum }].
 */
export const getExpenseByCategory = (entries, monthKey, finObj) => {
  const cats = getFinanceCategoriesList(finObj);
  const byId = new Map(cats.map((c) => [c.id, { id: c.id, label: c.label, dot: c.dot }]));
  const sums = new Map();
  (Array.isArray(entries) ? entries : []).forEach((it) => {
    if (!it || it.kind !== 'expense' || getEntryMonthKey(it) !== monthKey) return;
    let id = it.expenseType;
    if (!byId.has(id)) id = id === 'assinaturas' ? SUBSCRIPTION_CATEGORY.id : OTHER_CATEGORY.id;
    sums.set(id, (sums.get(id) || 0) + toNumber(it.amount));
  });
  return [...sums.entries()]
    .map(([id, sum]) => {
      const meta = byId.get(id) || (id === SUBSCRIPTION_CATEGORY.id ? SUBSCRIPTION_CATEGORY : OTHER_CATEGORY);
      return { id, label: meta.label, dot: meta.dot, sum: Number(sum.toFixed(2)) };
    })
    .filter((r) => r.sum > 0)
    .sort((a, b) => b.sum - a.sum);
};

/**
 * Compara o mês atual com o anterior, no total e por categoria.
 * Retorna { prevKey, income, expense, categories } onde cada item tem
 * { current, previous, diff } e categories vem ordenada pelo maior gasto atual.
 */
export const buildMonthComparison = (entries, monthKey, finObj) => {
  const prevKey = shiftMonthKey(monthKey, -1);
  const cur = getMonthTotals(entries, monthKey);
  const prev = getMonthTotals(entries, prevKey);
  const curCats = getExpenseByCategory(entries, monthKey, finObj);
  const prevCats = getExpenseByCategory(entries, prevKey, finObj);
  const prevMap = new Map(prevCats.map((c) => [c.id, c.sum]));
  const curMap = new Map(curCats.map((c) => [c.id, c.sum]));

  const ids = new Set([...curMap.keys(), ...prevMap.keys()]);
  const meta = new Map([...prevCats, ...curCats].map((c) => [c.id, c]));
  const categories = [...ids]
    .map((id) => {
      const current = curMap.get(id) || 0;
      const previous = prevMap.get(id) || 0;
      const m = meta.get(id);
      return {
        id,
        label: m.label,
        dot: m.dot,
        current,
        previous,
        diff: Number((current - previous).toFixed(2))
      };
    })
    .sort((a, b) => b.current - a.current || b.previous - a.previous);

  return {
    prevKey,
    hasPrevious: prev.income > 0 || prev.expense > 0,
    income: { current: cur.income, previous: prev.income, diff: Number((cur.income - prev.income).toFixed(2)) },
    expense: { current: cur.expense, previous: prev.expense, diff: Number((cur.expense - prev.expense).toFixed(2)) },
    categories
  };
};

/** Série dos últimos `count` meses terminando em `monthKey`: [{ key, label, income, expense }]. */
export const getMonthlySeries = (entries, monthKey, count = 6) => {
  const out = [];
  for (let i = count - 1; i >= 0; i -= 1) {
    const key = shiftMonthKey(monthKey, -i);
    const t = getMonthTotals(entries, key);
    out.push({ key, label: formatMonthLabel(key), income: t.income, expense: t.expense });
  }
  return out;
};
