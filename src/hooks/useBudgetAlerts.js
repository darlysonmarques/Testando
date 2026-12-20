import { useEffect } from 'react';
import { getTodayKey } from '../utils/dates.js';
import { diffBudgetAlerts, getBudgetRows } from '../utils/budgetHelpers.js';

const FINANCE_NOTIF_META = { category: 'today', label: 'Finanças', targetTab: 'today', targetRoute: 'finance' };

const pctText = (row) => `${row.pct}%`;

/**
 * Avisa quando uma categoria chega perto do limite do mês (80%) e quando estoura (100%).
 * Cada categoria avisa uma vez por nível em cada mês; os avisos já dados ficam em
 * finances.budgetAlerts. Só olha o mês atual, mesmo que a tela esteja em outro mês.
 */
export function useBudgetAlerts({ state, setState, triggerToast, recordAppNotification }) {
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
      const message = level === 'over'
        ? `Você passou do limite mensal de ${row.label} (${pctText(row)} usado).`
        : `Você já usou ${pctText(row)} do limite mensal de ${row.label}.`;
      recordAppNotification(title, message, FINANCE_NOTIF_META);
      triggerToast(title, { notify: false });
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entries, budgets]);
}
