// Cabeçalho padrão dos cards recolhíveis do Perfil: título, resumo (quando fechado) e botão Expandir/Ocultar.
export default function CollapsibleHeader({ icon: Icon, title, summary, open, onToggle }) {
  return (
    <div className="flex items-center justify-between gap-2">
      <div className="flex items-center gap-3 min-w-0">
        {Icon && (
          <span className="w-10 h-10 shrink-0 rounded-2xl border bg-emerald-500/15 border-emerald-500/35 flex items-center justify-center"><Icon className="w-5 h-5 text-emerald-400" /></span>
        )}
        <div className="min-w-0">
          <h3 className="font-semibold text-sm text-zinc-100">{title}</h3>
        {summary && <p className="text-[11px] text-zinc-400 apx-wrap mt-0.5 tabular-nums">{summary}</p>}
        </div>
      </div>
      <button data-abrir
        type="button"
        onClick={onToggle}
        aria-haspopup="dialog"
        className="px-3 py-1.5 min-h-[32px] rounded-xl bg-zinc-950/90 hover:bg-zinc-800/90 border border-zinc-800 text-xs font-semibold text-zinc-200 whitespace-nowrap shrink-0 transition inline-flex items-center justify-center"
      >
        Abrir
      </button>
    </div>
  );
}
