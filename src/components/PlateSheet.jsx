import { useEffect, useState } from 'react';
import BottomSheet from './BottomSheet.jsx';
import { BAR_OPTIONS_KG, calcPlates } from '../utils/plates.js';

const fmt = (v) => String(v).replace('.', ',');

/** `weight` null = fechada. */
export default function PlateSheet({ weight, onClose }) {
  const [total, setTotal] = useState('');
  const [bar, setBar] = useState(20);
  useEffect(() => { if (weight !== null) setTotal(String(weight || '')); }, [weight]);
  const result = calcPlates(total, bar);
  return (
    <BottomSheet open={weight !== null} onClose={onClose} title="Calculadora de anilhas" zIndexClass="z-[70]">
      <div className="space-y-3 pb-2 text-xs">
        <label className="flex items-center justify-between gap-3 text-zinc-300">
          Peso total (kg)
          <input type="text" inputMode="decimal" maxLength={6} value={total} onChange={(e) => setTotal(e.target.value.replace(/[^0-9.,]/g, ''))}
            className="w-24 bg-zinc-950 border border-zinc-700 rounded-xl py-2 text-center font-bold text-zinc-100 tabular-nums" />
        </label>
        <div className="flex items-center justify-between gap-2 text-zinc-300">
          <span>Barra</span>
          <div className="flex gap-1.5">
            {BAR_OPTIONS_KG.map((b) => (
              <button key={b} type="button" aria-pressed={bar === b} onClick={() => setBar(b)}
                className={'px-3 py-1.5 rounded-xl border font-bold ' + (bar === b ? 'bg-sky-500/15 border-sky-500/30 text-sky-300' : 'border-zinc-700 text-zinc-400')}>
                {b ? `${b} kg` : 'Sem'}
              </button>
            ))}
          </div>
        </div>
        {!result ? (
          <p className="text-zinc-400">Informe um peso igual ou maior que o da barra.</p>
        ) : (
          <div className="rounded-2xl border border-zinc-800 bg-zinc-950/60 p-3 space-y-1">
            <p className="font-bold text-zinc-100">Em cada lado:</p>
            {result.perSide.length
              ? result.perSide.map((p) => <p key={p.kg} className="text-zinc-300 tabular-nums">{p.count} × {fmt(p.kg)} kg</p>)
              : <p className="text-zinc-400">Nenhuma anilha.</p>}
            {result.missing > 0 && <p className="text-amber-300">Faltam {fmt(result.missing)} kg no total para o peso exato.</p>}
          </div>
        )}
      </div>
    </BottomSheet>
  );
}
