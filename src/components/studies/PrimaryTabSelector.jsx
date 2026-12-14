import React from 'react';
import { Flame, CheckSquare, Wallet, Moon, BookOpen } from 'lucide-react';

// Seletor principal de abas: um único contêiner arredondado, cada aba é uma "pílula".
// 1ª linha = 3 pílulas, 2ª linha = 2 pílulas (grade de 6 colunas: 2+2+2 / 3+3).
export const PRIMARY_TABS = [
  { id: 'overview', label: 'Hoje', Icon: Flame, span: 'col-span-2' },
  { id: 'tasks', label: 'Tarefas', Icon: CheckSquare, span: 'col-span-2' },
  { id: 'finance', label: 'Finanças', Icon: Wallet, span: 'col-span-2' },
  { id: 'rest', label: 'Descanso', Icon: Moon, span: 'col-span-3' },
  { id: 'studies', label: 'Estudos', Icon: BookOpen, span: 'col-span-3' }
];

export default function PrimaryTabSelector({ tabs = PRIMARY_TABS, value, onChange }) {
  return (
    <div
      role="tablist"
      aria-label="Seções"
      className="grid grid-cols-6 gap-2 rounded-[2rem] border border-zinc-800/80 bg-zinc-900/70 p-2 shadow-inner"
    >
      {tabs.map(({ id, label, Icon, span }) => {
        const active = value === id;
        return (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange && onChange(id)}
            className={`${span} flex h-12 items-center justify-center gap-1.5 rounded-full border px-1 text-sm font-bold transition-colors active:scale-[0.98] ${
              active
                ? 'border-emerald-400 bg-emerald-400 text-zinc-950'
                : 'border-zinc-800 bg-zinc-950/70 text-zinc-300 hover:text-zinc-100'
            }`}
          >
            <Icon size={18} strokeWidth={2} aria-hidden="true" />
            <span>{label}</span>
          </button>
        );
      })}
    </div>
  );
}
