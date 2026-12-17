import React from 'react';
import { Flame, CheckSquare, Wallet, BookOpen, ChevronRight } from 'lucide-react';

// Seletor principal de abas: grade 2x2 de cards grandes com seta à direita.
// A aba ativa ganha borda e brilho verdes e o ícone dentro de um círculo escuro.
export const PRIMARY_TABS = [
  { id: 'overview', label: 'Hoje', Icon: Flame },
  { id: 'tasks', label: 'Tarefas', Icon: CheckSquare },
  { id: 'finance', label: 'Finanças', Icon: Wallet },
  { id: 'studies', label: 'Estudos', Icon: BookOpen }
];

export default function PrimaryTabSelector({ tabs = PRIMARY_TABS, value, onChange }) {
  return (
    <div role="tablist" aria-label="Seções" className="grid grid-cols-2 gap-2.5">
      {tabs.map(({ id, label, Icon }) => {
        const active = value === id;
        return (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange && onChange(id)}
            className={`flex h-[60px] min-w-0 items-center gap-3 rounded-2xl border px-3 text-left transition active:scale-[0.98] ${
              active
                ? 'border-emerald-400/80 bg-emerald-500/10 text-zinc-50 shadow-[0_0_18px_rgb(var(--c-emerald-400,52_211_153)/0.35),inset_0_0_12px_rgb(var(--c-emerald-400,52_211_153)/0.12)]'
                : 'border-zinc-800 bg-zinc-900/70 text-zinc-200 hover:border-zinc-700'
            }`}
          >
            <span
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${
                active ? 'bg-zinc-950/80 text-emerald-300' : 'text-zinc-300'
              }`}
            >
              <Icon size={active ? 20 : 22} strokeWidth={2} aria-hidden="true" />
            </span>
            <span className="min-w-0 flex-1 truncate text-sm font-bold">{label}</span>
            <ChevronRight
              size={16}
              strokeWidth={2}
              className={`shrink-0 ${active ? 'text-zinc-400' : 'text-zinc-500'}`}
              aria-hidden="true"
            />
          </button>
        );
      })}
    </div>
  );
}
