import { useState } from 'react';
import { loadTheme, saveTheme } from './theme.js';

const OPCOES = [{ id: 'padrao', label: 'Padrão' }, { id: 'dourado', label: 'Dourado' }, { id: 'crimson', label: 'Crimson' }, { id: 'claro', label: 'Claro' }];

export default function EstiloPicker() {
  const [atual, setAtual] = useState(loadTheme);
  return (
    <div className="bg-zinc-950/90 border border-zinc-800 rounded-2xl p-3.5 space-y-3">
      <span className="text-xs font-bold text-zinc-100 block">Tema</span>
      <div className="grid grid-cols-2 gap-2">
        {OPCOES.map((o) => (
          <button
            key={o.id}
            type="button"
            aria-pressed={atual === o.id}
            onClick={() => setAtual(saveTheme(o.id))}
            className={'py-2 px-2 rounded-xl text-xs font-bold border transition ' + (
              atual === o.id
                ? 'bg-emerald-400 text-zinc-950 border-emerald-300'
                : 'bg-zinc-900 text-zinc-300 border-zinc-800'
            )}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}
