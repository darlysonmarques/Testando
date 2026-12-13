// Cabeçalho padrão dos cards recolhíveis do Perfil: título, resumo (quando fechado) e botão Expandir/Ocultar.
export default function CollapsibleHeader({ icon: Icon, title, summary, open, onToggle }) {
  return (
    <div className="flex items-center justify-between gap-2">
      <div className="min-w-0">
        <div className="flex items-center gap-2">
          {Icon && <Icon className="w-4 h-4 text-emerald-400 shrink-0" />}
          <h3 className="font-semibold text-sm text-zinc-100">{title}</h3>
        </div>
        {!open && summary && <p className="text-[11px] text-zinc-400 truncate mt-0.5 tabular-nums">{summary}</p>}
      </div>
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className="px-3 py-1.5 rounded-xl bg-zinc-950/90 hover:bg-zinc-800/90 border border-zinc-800 text-xs font-semibold text-zinc-200 transition shrink-0"
      >
        {open ? 'Ocultar' : 'Abrir'}
      </button>
    </div>
  );
}
