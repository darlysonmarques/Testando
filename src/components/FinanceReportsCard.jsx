import { useState } from 'react';
import TrendChart from './TrendChart.jsx';
import { buildMonthComparison, formatMonthLong, getMonthlySeries } from '../utils/financeReports.js';

const TOP_CATEGORIES = 5;

function DiffChip({ diff, previous, goodWhen, formatBRL, hasPrevious }) {
  if (!hasPrevious && previous === 0) {
    return <span className="text-[10px] text-zinc-500">sem base</span>;
  }
  if (Math.abs(diff) < 0.005) {
    return <span className="text-[10px] font-semibold text-zinc-400">igual</span>;
  }
  const up = diff > 0;
  const good = goodWhen === 'up' ? up : !up;
  return (
    <span className={'text-[10px] font-bold tabular-nums ' + (good ? 'text-emerald-300' : 'text-rose-300')}>
      {up ? '+' : '−'}{formatBRL(Math.abs(diff))}
    </span>
  );
}

/**
 * Relatórios comparativos: mês atual × anterior, categorias que mais consumiram
 * e evolução de receitas/despesas nos últimos 6 meses.
 */
export default function FinanceReportsCard({ entries, monthKey, finObj, formatBRL }) {
  const [seriesKind, setSeriesKind] = useState('expense');
  const cmp = buildMonthComparison(entries, monthKey, finObj);
  const series = getMonthlySeries(entries, monthKey, 6);
  const prevName = formatMonthLong(cmp.prevKey);
  const topCategories = cmp.categories.filter((c) => c.current > 0).slice(0, TOP_CATEGORIES);
  const isExpenseSeries = seriesKind === 'expense';
  const chartData = series.map((s) => ({
    key: s.key,
    label: s.label,
    value: (isExpenseSeries ? s.expense : s.income) > 0 ? (isExpenseSeries ? s.expense : s.income) : null
  }));

  const totals = [
    { id: 'expense', label: 'Despesas', row: cmp.expense, goodWhen: 'down' },
    { id: 'income', label: 'Receitas', row: cmp.income, goodWhen: 'up' }
  ];

  return (
    <section className="bg-zinc-900/75 border border-zinc-800 rounded-3xl p-4 space-y-3">
      <div>
        <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-300">Comparativo mensal</h3>
        <p className="text-[11px] text-zinc-400 mt-0.5 leading-snug">
          Este mês em relação a {prevName}.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-2 tabular-nums">
        {totals.map((t) => (
          <div key={t.id} className="rounded-2xl p-2.5 border bg-zinc-950/80 border-zinc-800/80 space-y-0.5">
            <span className="block text-[10px] font-bold uppercase text-zinc-500">{t.label}</span>
            <strong className="block text-xs font-extrabold text-zinc-100 apx-wrap">{formatBRL(t.row.current)}</strong>
            <div className="flex items-center gap-1">
              <DiffChip
                diff={t.row.diff}
                previous={t.row.previous}
                goodWhen={t.goodWhen}
                formatBRL={formatBRL}
                hasPrevious={cmp.hasPrevious}
              />
              {(cmp.hasPrevious || t.row.previous > 0) && (
                <span className="text-[10px] text-zinc-500">vs {prevName}</span>
              )}
            </div>
          </div>
        ))}
      </div>

      <div className="space-y-2 pt-2 border-t border-zinc-800/80">
        <h4 className="text-[11px] font-bold text-zinc-300">Categorias que mais consumiram</h4>
        {topCategories.length === 0 ? (
          <p className="text-[11px] text-zinc-500">Nenhuma despesa neste mês ainda.</p>
        ) : (
          <div className="space-y-2">
            {topCategories.map((c) => {
              const share = cmp.expense.current > 0 ? Math.round((c.current / cmp.expense.current) * 100) : 0;
              return (
                <div key={c.id} className="space-y-1">
                  <div className="flex items-center justify-between gap-2 text-xs tabular-nums">
                    <span className="flex items-center gap-1.5 min-w-0">
                      <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: c.dot }} />
                      <span className="text-zinc-200 font-medium truncate">{c.label}</span>
                    </span>
                    <span className="flex items-center gap-2 shrink-0">
                      <DiffChip
                        diff={c.diff}
                        previous={c.previous}
                        goodWhen="down"
                        formatBRL={formatBRL}
                        hasPrevious={cmp.hasPrevious}
                      />
                      <span className="text-zinc-300 font-bold">{formatBRL(c.current)}</span>
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-zinc-950 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{ width: Math.max(3, share) + '%', backgroundColor: c.dot }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="space-y-1 pt-2 border-t border-zinc-800/80">
        <div className="flex items-center justify-between gap-2">
          <h4 className="text-[11px] font-bold text-zinc-300">Últimos 6 meses</h4>
          <div className="flex gap-1">
            {[
              { id: 'expense', label: 'Despesas' },
              { id: 'income', label: 'Receitas' }
            ].map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setSeriesKind(opt.id)}
                className={'px-2.5 py-1 rounded-lg border text-[10px] font-bold transition ' + (
                  seriesKind === opt.id
                    ? opt.id === 'expense'
                      ? 'bg-rose-500/15 border-rose-500/45 text-rose-300'
                      : 'bg-emerald-500/15 border-emerald-500/45 text-emerald-300'
                    : 'bg-zinc-950/80 border-zinc-800 text-zinc-400'
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
        <TrendChart
          data={chartData}
          type="bar"
          color={isExpenseSeries ? '#FB7185' : '#34D399'}
          formatValue={formatBRL}
          ariaLabel={isExpenseSeries ? 'Despesas dos últimos 6 meses' : 'Receitas dos últimos 6 meses'}
        />
      </div>
    </section>
  );
}
