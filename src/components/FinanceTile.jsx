import { ChevronRight } from 'lucide-react';

// Card compacto das Finanças (grade 2×2): ícone, título, resumo curto e, se houver, um aviso colorido.
// O card inteiro é o botão que abre a janela (children = a janela, que vai para o body via portal).
export default function FinanceTile({ icon: Icon, title, summary, alert, alertTone = 'rose', onClick, children }) {
  const alertCls = alertTone === 'amber' ? 'text-amber-300' : 'text-rose-300';
  const dotCls = alertTone === 'amber' ? 'bg-amber-400' : 'bg-rose-400';
  return (
    <section className="bg-zinc-900/75 border border-zinc-800 rounded-3xl min-w-0 h-full">
      <button
        type="button"
        onClick={onClick}
        className="w-full h-full min-h-[104px] text-left p-3.5 flex flex-col gap-1 min-w-0 rounded-3xl active:bg-zinc-800/30 transition"
      >
        <div className="flex items-start gap-1.5 min-w-0">
          <Icon className="w-3.5 h-3.5 mt-0.5 text-emerald-400 shrink-0" />
          <h3 className="flex-1 min-w-0 font-semibold text-sm leading-tight text-zinc-100 apx-wrap">{title}</h3>
          {alert ? <span aria-hidden="true" className={'w-2 h-2 mt-1 rounded-full shrink-0 ' + dotCls} /> : null}
          <ChevronRight className="w-4 h-4 text-zinc-500 shrink-0" />
        </div>
        {alert ? (
          <span className={'text-[11px] font-bold leading-snug tabular-nums apx-wrap ' + alertCls}>{alert}</span>
        ) : (
          <span className="text-[11px] leading-snug text-zinc-400 tabular-nums apx-wrap">{summary}</span>
        )}
      </button>
      {children}
    </section>
  );
}
