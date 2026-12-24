import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import BottomSheet from './BottomSheet.jsx';
import { joinMuscles, splitMuscles, toggleMuscle } from '../utils/muscles.js';

/** Seleção de um ou mais grupos musculares. O valor é um texto, ex.: "Peito + Tríceps". */
export default function MusclePicker({ value, onChange, options, placeholder = 'Selecionar grupos musculares', className = '' }) {
  const [open, setOpen] = useState(false);
  const [custom, setCustom] = useState('');
  const selected = splitMuscles(value);
  const isOn = (name) => selected.some((m) => m.toLowerCase() === name.toLowerCase());
  const chips = [...options, ...selected.filter((m) => !options.some((o) => o.toLowerCase() === m.toLowerCase()))];

  const addCustom = () => {
    const name = custom.trim().replace(/[+]/g, ' ').replace(/\s+/g, ' ');
    if (name && !isOn(name)) onChange(joinMuscles([...selected, name]));
    setCustom('');
  };

  const close = () => {
    addCustom();
    setOpen(false);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Selecionar grupos musculares"
        className={'flex items-center justify-between gap-1 bg-zinc-950 border border-zinc-800 text-left ' + className}
      >
        <span className={'apx-wrap ' + (selected.length ? 'text-zinc-100 font-medium' : 'text-zinc-400')}>
          {selected.length ? joinMuscles(selected) : placeholder}
        </span>
        <ChevronDown className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
      </button>
      <BottomSheet open={open} onClose={close} title="Grupos musculares" subtitle="Toque em todos que o exercício trabalha" zIndexClass="z-[80]">
        <div className="space-y-3">
          <div className="flex flex-wrap gap-2">
            {chips.map((name) => (
              <button
                key={name}
                type="button"
                aria-pressed={isOn(name)}
                onClick={() => onChange(toggleMuscle(value, name))}
                className={'px-3 py-2 rounded-xl text-xs font-bold border ' + (isOn(name) ? 'bg-emerald-400 text-zinc-950 border-emerald-300' : 'bg-zinc-900 text-zinc-300 border-zinc-800')}
              >
                {name}
              </button>
            ))}
          </div>
          <div className="flex gap-2">
            <input
              type="text"
              maxLength={25}
              value={custom}
              onChange={(e) => setCustom(e.target.value)}
              onKeyDown={(e) => {
                if (e.key !== 'Enter') return;
                e.preventDefault();
                addCustom();
              }}
              placeholder="Outro grupo"
              className="flex-1 min-w-0 bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-zinc-100"
            />
            <button type="button" onClick={addCustom} className="px-3 rounded-xl bg-zinc-900 border border-zinc-800 text-xs font-bold text-emerald-300">
              Adicionar
            </button>
          </div>
          <button type="button" onClick={close} className="w-full py-3 rounded-2xl bg-emerald-400 text-zinc-950 text-sm font-extrabold">
            Pronto
          </button>
        </div>
      </BottomSheet>
    </>
  );
}
