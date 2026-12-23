import BottomSheet from './BottomSheet.jsx';

const OPTIONS = [
  ['SV', 'Série válida', 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'],
  ['AQ', 'Aquecimento', 'bg-amber-500/15 border-amber-500/30 text-amber-300'],
  ['F', 'Até a falha', 'bg-rose-500/15 border-rose-500/30 text-rose-400'],
  ['IS', 'Isometria (segundos)', 'bg-sky-500/15 border-sky-500/30 text-sky-300']
];

/** Escolha do tipo da série: um toque adiciona e fecha. */
export default function AddSetSheet({ open, onClose, onPick }) {
  return (
    <BottomSheet open={open} onClose={onClose} title="Adicionar série" zIndexClass="z-[70]">
      <div className="space-y-2">
        {OPTIONS.map(([type, label, color]) => (
          <button
            key={type}
            type="button"
            onClick={() => { onPick(type); onClose(); }}
            className={'w-full flex items-center gap-3 px-3 rounded-xl bg-zinc-950 border border-zinc-800 text-left ' + (type === 'SV' ? 'py-4' : 'py-3')}
          >
            <span className={'w-10 py-1 rounded-lg border text-center text-xs font-extrabold ' + color}>{type}</span>
            <span className="text-sm font-semibold text-zinc-100">{label}</span>
          </button>
        ))}
      </div>
    </BottomSheet>
  );
}
