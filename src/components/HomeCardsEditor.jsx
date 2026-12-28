import { useState } from 'react';
import { ChevronDown, ChevronUp, Eye, EyeOff, SlidersHorizontal } from 'lucide-react';
import BottomSheet from './BottomSheet.jsx';
import { HOME_CARDS, moveHomeCard, normalizeHomeCards, toggleHomeCard } from '../utils/homeCards.js';

const BTN = 'w-9 h-9 rounded-xl bg-zinc-950 border border-zinc-800 flex items-center justify-center text-zinc-200 disabled:opacity-30 active:scale-95 transition';

/** Botão "Personalizar" e o painel para mostrar, ocultar e reordenar os cards. */
export default function HomeCardsEditor({ state, setState }) {
  const [open, setOpen] = useState(false);
  const cfg = normalizeHomeCards(state.homeCards);
  const ids = cfg.order.filter((id) => id !== 'fasting' || state.intermittentFasting?.enabled);
  const update = (fn) => setState((prev) => ({ ...prev, homeCards: fn(prev.homeCards) }));

  return (
    <div style={{ order: 99 }} className="flex justify-center">
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-zinc-900 border border-zinc-800 text-xs font-semibold text-zinc-300"
      >
        <SlidersHorizontal className="w-3.5 h-3.5" />
        Personalizar
      </button>
      <BottomSheet open={open} onClose={() => setOpen(false)} title="Personalizar tela Hoje">
        <ul className="space-y-2">
          {ids.map((id, i) => {
            const label = HOME_CARDS.find((c) => c.id === id).label;
            const hidden = cfg.hidden.includes(id);
            return (
              <li key={id} className="flex items-center gap-2 bg-zinc-900/70 border border-zinc-800 rounded-2xl p-2">
                <button type="button" className={BTN} aria-pressed={!hidden} aria-label={(hidden ? 'Mostrar ' : 'Ocultar ') + label} onClick={() => update((c) => toggleHomeCard(c, id))}>
                  {hidden ? <EyeOff className="w-4 h-4 text-zinc-500" /> : <Eye className="w-4 h-4 text-emerald-400" />}
                </button>
                <span className={'flex-1 min-w-0 text-sm font-semibold apx-wrap ' + (hidden ? 'text-zinc-500' : 'text-zinc-100')}>{label}</span>
                <button type="button" className={BTN} disabled={i === 0} aria-label={'Subir ' + label} onClick={() => update((c) => moveHomeCard(c, id, -1, ids))}>
                  <ChevronUp className="w-4 h-4" />
                </button>
                <button type="button" className={BTN} disabled={i === ids.length - 1} aria-label={'Descer ' + label} onClick={() => update((c) => moveHomeCard(c, id, 1, ids))}>
                  <ChevronDown className="w-4 h-4" />
                </button>
              </li>
            );
          })}
        </ul>
        <button type="button" onClick={() => update(() => undefined)} className="w-full py-2.5 rounded-xl bg-zinc-900 border border-zinc-800 text-xs font-bold text-zinc-300">
          Restaurar padrão
        </button>
      </BottomSheet>
    </div>
  );
}
