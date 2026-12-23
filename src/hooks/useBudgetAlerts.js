import { useEffect } from 'react';
import { getTodayKey } from '../utils/dates.js';
import { diffBudgetAlerts, getBudgetRows } from '../utils/budgetHelpers.js';

/**
 * Avisa quando uma categoria chega perto do limite do mês (80%) e quando estoura (100%).
 * Cada categoria avisa uma vez por nível em cada mês; os avisos já dados ficam em
 * finances.budgetAlerts. Só olha o mês atual, mesmo que a tela esteja em outro mês.
 */
export function useBudgetAlerts({ state, setState, triggerToast }) {
  const fin = state.finances;
  const entries = fin?.entries;
  const budgets = fin?.budgets;
  const markers = fin?.budgetAlerts;

  useEffect(() => {
    if (!budgets || typeof budgets !== 'object') return;
    const monthKey = getTodayKey().slice(0, 7);
    const rows = getBudgetRows(entries, monthKey, { ...fin, budgets });
    const diff = diffBudgetAlerts(rows, monthKey, markers);
    if (!diff) return;

    setState((prev) => ({
      ...prev,
      finances: { ...(prev.finances || {}), budgetAlerts: diff.nextMarkers }
    }));

    diff.alerts.forEach(({ row, level }) => {
      const title = level === 'over'
        ? `Orçamento estourado: ${row.label}`
        : `Orçamento quase no limite: ${row.label}`;
      triggerToast(title);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entries, budgets]);
}
