import { useState } from 'react';
import { PiggyBank } from 'lucide-react';
import BottomSheet from './BottomSheet.jsx';
import { ABRIR_BTN_CLASS } from './abrirButton.js';
import { getFinanceCategoriesList } from '../utils/financeHelpers.js';
import { getExpenseByCategory } from '../utils/financeReports.js';
import { getBudgetRows, normalizeBudgets } from '../utils/budgetHelpers.js';
import { parseMoneyText } from '../utils/debtHelpers.js';

const INPUT_CLASS =
  'w-full bg-zinc-900 border border-zinc-800 rounded-xl px-2.5 py-2 text-xs text-zinc-100 placeholder-zinc-500 outline-none focus:border-emerald-500/50 tabular-nums';

const onlyMoneyChars = (v) => String(v || '').replace(/[^0-9.,]/g, '').slice(0, 10);

const LEVEL_STYLE = {
  ok: { bar: '#34D399', text: 'text-zinc-400', border: 'border-zinc-800/80' },
  warn: { bar: '#FBBF24', text: 'text-amber-300', border: 'border-amber-500/35' },
  over: { bar: '#FB7185', text: 'text-rose-300', border: 'border-rose-500/40' }
};

const limitToText = (n) => String(Number(n).toFixed(2)).replace('.', ',');

function BudgetRow({ row, formatBRL }) {
  const style = LEVEL_STYLE[row.level];
  const barPct = Math.min(100, Math.max(row.spent > 0 ? 3 : 0, row.pct));
  return (
    <div className={'rounded-2xl border bg-zinc-950/80 px-3 py-2.5 space-y-1.5 min-w-0 ' + style.border}>
      <div className="flex items-center justify-between gap-2 text-xs tabular-nums">
        <span className="flex items-center gap-1.5 min-w-0">
          <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: row.dot }} />
          <span className="text-zinc-200 font-medium apx-wrap">{row.label}</span>
        </span>
        <span className="text-zinc-300 font-bold shrink-0">
          {formatBRL(row.spent)} <span className="text-zinc-500 font-medium">de {formatBRL(row.limit)}</span>
        </span>
      </div>
      <div
        className="h-1.5 rounded-full bg-zinc-900 overflow-hidden"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.min(100, row.pct)}
        aria-label={`Orçamento de ${row.label}`}
      >
        <div className="h-full rounded-full transition-all" style={{ width: barPct + '%', backgroundColor: style.bar }} />
      </div>
      <span className={'block text-[10px] font-semibold tabular-nums apx-wrap ' + style.text}>
        {row.level === 'over'
          ? `Estourou ${formatBRL(Math.abs(row.remaining))} (${row.pct}%)`
          : row.level === 'warn'
            ? `Perto do limite: ${row.pct}% usado, restam ${formatBRL(row.remaining)}`
            : `${row.pct}% usado, restam ${formatBRL(row.remaining)}`}
      </span>
    </div>
  );
}

/**
 * Orçamento por categoria: limite mensal, quanto já foi gasto e alerta perto do limite.
 * Guarda os limites em state.finances.budgets ({ [idDaCategoria]: valor }).
 * Os avisos em si saem do hook useBudgetAlerts.
 */
import { useOpenRequest, scrollInSheet } from '../utils/openRequest.js';

export default function BudgetsCard({ state, setState, monthKey, formatBRL, triggerToast }) {
  const [open, setOpen] = useState(false);
  const [drafts, setDrafts] = useState({});
  useOpenRequest('budget', (id) => () => {
    setOpen(true);
    scrollInSheet('budget-' + id);
  });

  const entries = Array.isArray(state.finances?.entries) ? state.finances.entries : [];
  const budgets = normalizeBudgets(state.finances);
  const rows = getBudgetRows(entries, monthKey, state.finances);
  const categories = getFinanceCategoriesList(state.finances);
  const spentById = new Map(getExpenseByCategory(entries, monthKey, state.finances).map((r) => [r.id, r.sum]));
  const alertCount = rows.filter((r) => r.level !== 'ok').length;
  const overCount = rows.filter((r) => r.level === 'over').length;

  const draftFor = (id) => (drafts[id] !== undefined ? drafts[id] : budgets[id] ? limitToText(budgets[id]) : '');

  const saveLimit = (id) => {
    if (drafts[id] === undefined) return;
    const text = String(drafts[id]).trim();
    const current = budgets[id];

    if (text === '') {
      if (current) {
        setState((prev) => {
          const fin = prev.finances || { totalBalance: 0, entries: [] };
          const next = { ...normalizeBudgets(fin) };
          delete next[id];
          return { ...prev, finances: { ...fin, budgets: next } };
        });
        triggerToast('Limite removido');
      }
      setDrafts((d) => { const n = { ...d }; delete n[id]; return n; });
      return;
    }

    const value = parseMoneyText(text);
    if (!value) {
      triggerToast('Informe um valor maior que zero');
      return;
    }
    if (value !== current) {
      setState((prev) => {
        const fin = prev.finances || { totalBalance: 0, entries: [] };
        return { ...prev, finances: { ...fin, budgets: { ...normalizeBudgets(fin), [id]: value } } };
      });
      triggerToast('Limite salvo', { notify: false });
    }
    setDrafts((d) => { const n = { ...d }; delete n[id]; return n; });
  };

  return (
    <section id="section-budgets" className="scroll-mt-20 bg-zinc-900/75 border border-zinc-800 rounded-3xl p-4 space-y-3 min-w-0">
      <div className="flex items-center justify-between gap-2 min-w-0">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <PiggyBank className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            <h3 className="font-semibold text-sm text-zinc-100 apx-wrap">Orçamento por categoria</h3>
          </div>
          <span className="text-[11px] text-zinc-400 tabular-nums block mt-0.5 apx-wrap">
            {rows.length === 0
              ? 'Defina um limite mensal para cada categoria'
              : `${rows.length} ${rows.length === 1 ? 'categoria com limite' : 'categorias com limite'}`}
          </span>
          {alertCount > 0 && (
            <span className={'text-[11px] font-bold tabular-nums block mt-0.5 apx-wrap ' + (overCount > 0 ? 'text-rose-300' : 'text-amber-300')}>
              {overCount > 0
                ? `${overCount} ${overCount === 1 ? 'estourou o limite' : 'estouraram o limite'}`
                : `${alertCount} perto do limite`}
            </span>
          )}
        </div>
        <button data-abrir type="button" onClick={() => setOpen(true)} className={ABRIR_BTN_CLASS}>
          {rows.length === 0 ? 'Abrir' : 'Editar'}
        </button>
      </div>

      {rows.length > 0 && (
        <div className="space-y-2">
          {rows.map((row) => (
            <BudgetRow key={row.id} row={row} formatBRL={formatBRL} />
          ))}
        </div>
      )}

      <BottomSheet
        open={open}
        onClose={() => { setOpen(false); setDrafts({}); }}
        title="Limites por categoria"
      >
        <div className="pt-2.5 border-t border-zinc-800/80 space-y-2.5 min-w-0">
          <p className="text-[11px] text-zinc-400 leading-snug">
            Valor máximo para gastar por mês em cada categoria. O app avisa ao chegar em 80% e ao passar de 100%.
            Deixe em branco para não ter limite. Para criar categorias como Alimentação ou Transporte, use "Nova categoria" ao lançar uma despesa.
          </p>
          <div className="space-y-2">
            {categories.map((cat) => {
              const spent = spentById.get(cat.id) || 0;
              return (
                <div key={cat.id} id={'budget-' + cat.id} className="rounded-2xl border border-zinc-800/80 bg-zinc-950/80 px-3 py-2.5 space-y-1.5 min-w-0">
                  <div className="flex items-center justify-between gap-2 text-xs tabular-nums">
                    <span className="flex items-center gap-1.5 min-w-0">
                      <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: cat.dot }} />
                      <span className="text-zinc-200 font-medium apx-wrap">{cat.label}</span>
                    </span>
                    <span className="text-[10px] text-zinc-500 shrink-0">Gasto no mês: {formatBRL(spent)}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-zinc-500 shrink-0">R$</span>
                    <input
                      type="text"
                      inputMode="decimal"
                      value={draftFor(cat.id)}
                      placeholder="Sem limite"
                      aria-label={`Limite mensal de ${cat.label}`}
                      onChange={(e) => setDrafts((d) => ({ ...d, [cat.id]: onlyMoneyChars(e.target.value) }))}
                      onBlur={() => saveLimit(cat.id)}
                      onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }}
                      className={INPUT_CLASS}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </BottomSheet>
    </section>
  );
}
