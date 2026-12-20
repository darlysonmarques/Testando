import { MAX_FINANCE_ENTRY_AMOUNT } from './sanitizers.js';
import { getFinanceCategoriesList } from './financeHelpers.js';
import { getExpenseByCategory } from './financeReports.js';

// A partir de 80% do limite o app avisa que está perto; a partir de 100%, que estourou.
export const BUDGET_WARN_PCT = 80;

const LEVEL_RANK = { ok: 0, warn: 1, over: 2 };
export const getLevelRank = (level) => LEVEL_RANK[level] ?? 0;

/**
 * Lê finances.budgets com segurança (dados antigos, backups importados, valores corrompidos).
 * Formato salvo: { [idDaCategoria]: limiteMensal }.
 */
export const normalizeBudgets = (finObj) => {
  const raw = finObj?.budgets;
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const out = {};
  Object.entries(raw).forEach(([id, value]) => {
    const n = Number(value);
    if (!id || !Number.isFinite(n) || n <= 0) return;
    out[id] = Number(Math.min(MAX_FINANCE_ENTRY_AMOUNT, n).toFixed(2));
  });
  return out;
};

export const getBudgetLevel = (spent, limit) => {
  if (!(limit > 0)) return 'ok';
  const pct = (spent / limit) * 100;
  if (pct >= 100) return 'over';
  if (pct >= BUDGET_WARN_PCT) return 'warn';
  return 'ok';
};

/**
 * Uma linha por categoria que tem limite definido:
 * { id, label, dot, limit, spent, pct, remaining, level }.
 * `pct` pode passar de 100 (a barra deve limitar visualmente). Ordena pelas mais consumidas.
 */
export const getBudgetRows = (entries, monthKey, finObj) => {
  const budgets = normalizeBudgets(finObj);
  const cats = getFinanceCategoriesList(finObj);
  const spentById = new Map(getExpenseByCategory(entries, monthKey, finObj).map((r) => [r.id, r.sum]));
  return cats
    .filter((c) => budgets[c.id] > 0)
    .map((c) => {
      const limit = budgets[c.id];
      const spent = spentById.get(c.id) || 0;
      return {
        id: c.id,
        label: c.label,
        dot: c.dot,
        limit,
        spent,
        pct: Math.round((spent / limit) * 100),
        remaining: Number((limit - spent).toFixed(2)),
        level: getBudgetLevel(spent, limit)
      };
    })
    .sort((a, b) => b.pct - a.pct);
};

/** Chave usada para lembrar qual aviso já foi dado: um por categoria por mês. */
export const buildBudgetAlertKey = (monthKey, categoryId) => `${monthKey}:${categoryId}`;

/**
 * Compara o nível atual de cada orçamento com o último aviso dado.
 * - subiu de nível (ok→warn, warn→over...): vira aviso novo;
 * - desceu (limite aumentado, gasto apagado): só atualiza a lembrança, sem avisar,
 *   para o aviso poder voltar a sair se cruzar de novo.
 * Retorna { alerts: [{ key, row, level }], nextMarkers } ou null se nada mudou.
 */
export const diffBudgetAlerts = (rows, monthKey, markers) => {
  const prevMarkers = markers && typeof markers === 'object' ? markers : {};
  const nextMarkers = {};
  const alerts = [];
  let changed = false;

  // Só guarda marcadores do mês atual (limpa os antigos).
  Object.keys(prevMarkers).forEach((k) => {
    if (k.startsWith(monthKey + ':')) nextMarkers[k] = prevMarkers[k];
    else changed = true;
  });

  rows.forEach((row) => {
    const key = buildBudgetAlertKey(monthKey, row.id);
    const fired = nextMarkers[key] || 'ok';
    const rankNow = getLevelRank(row.level);
    const rankFired = getLevelRank(fired);
    if (rankNow > rankFired) {
      alerts.push({ key, row, level: row.level });
      nextMarkers[key] = row.level;
      changed = true;
    } else if (rankNow < rankFired) {
      if (row.level === 'ok') delete nextMarkers[key];
      else nextMarkers[key] = row.level;
      changed = true;
    }
  });

  return changed ? { alerts, nextMarkers } : null;
};
