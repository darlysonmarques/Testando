// Botões de importância e urgência da Matriz de Eisenhower.
// Só mostra e devolve valores: true, false ou null (ainda não definido).
// data-sel deixa o tema dourado pintar o botão marcado.
const EIXOS = [
  { key: 'important', yes: 'Importante', no: 'Não importante' },
  { key: 'urgent', yes: 'Urgente', no: 'Não urgente' }
];

export default function EisenhowerAxes({ important, urgent, onImportant, onUrgent }) {
  const valores = { important, urgent };
  const setters = { important: onImportant, urgent: onUrgent };
  return (
    <div className="grid grid-cols-2 gap-1.5">
      {EIXOS.map((axis) => (
        <div key={axis.key} className="grid grid-cols-1 gap-1.5">
          {[{ flag: true, label: axis.yes }, { flag: false, label: axis.no }].map((opt) => (
            <button
              key={String(opt.flag)}
              type="button"
              data-sel
              aria-pressed={valores[axis.key] === opt.flag}
              onClick={() => setters[axis.key](valores[axis.key] === opt.flag ? null : opt.flag)}
              className={'py-2 px-2 rounded-xl border text-[11px] font-bold apx-wrap transition ' + (
                valores[axis.key] === opt.flag
                  ? 'bg-zinc-800 border-zinc-600 text-zinc-100 ring-1 ring-white/15'
                  : 'bg-zinc-950/70 border-zinc-800 text-zinc-400'
              )}
            >
              {opt.label}
            </button>
          ))}
        </div>
      ))}
    </div>
  );
}
