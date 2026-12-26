// Painel "Ajustar" dos jogos: um Sheet com os ajustes agrupados em cards.
import React from 'react';
import BottomSheet from '../components/BottomSheet.jsx';

const SOLID = {
  on: 'bg-emerald-500 border-emerald-500 text-zinc-950',
  off: 'bg-zinc-950/60 border-zinc-800 text-zinc-300'
};

const TONES = {
  sky: 'bg-sky-500/15 border-sky-500/50 text-sky-300',
  emerald: 'bg-emerald-500/15 border-emerald-500/50 text-emerald-300',
  amber: 'bg-amber-500/15 border-amber-500/50 text-amber-300',
  rose: 'bg-rose-500/15 border-rose-500/50 text-rose-300',
  violet: 'bg-violet-500/15 border-violet-500/50 text-violet-300'
};

export default function GameSettingsSheet({ open, onClose, children }) {
  return (
    <BottomSheet open={open} onClose={onClose}>
      <div className="space-y-2.5">{children}</div>
    </BottomSheet>
  );
}

export function SheetCard({ icon: Icon, title, subtitle, children }) {
  return (
    <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-3 space-y-2">
      {title && (
        <div className="flex items-center gap-3">
          {Icon && <Icon className="w-6 h-6 text-emerald-400 shrink-0" />}
          <div className="min-w-0">
            <h4 className="text-sm font-extrabold text-zinc-100 apx-wrap">{title}</h4>
            {subtitle && <p className="text-[11px] text-zinc-400 leading-snug">{subtitle}</p>}
          </div>
        </div>
      )}
      {children}
    </div>
  );
}

/** Escolha principal, com o selecionado preenchido (modo de jogo, adversário). */
export function MainChoice({ options, value, onPick }) {
  return (
    <div className="grid grid-flow-col auto-cols-fr gap-1.5">
      {options.map((opt) => (
        <button
          key={String(opt.id)}
          type="button"
          aria-pressed={value === opt.id}
          onClick={() => onPick(opt.id)}
          className={'py-2 px-2 rounded-xl border text-xs font-extrabold apx-wrap transition-colors ' + (value === opt.id ? SOLID.on : SOLID.off)}
        >
          <span className="block leading-tight">{opt.label}</span>
          {opt.hint && <span className="block text-[9px] font-semibold leading-tight opacity-75">{opt.hint}</span>}
        </button>
      ))}
    </div>
  );
}

/** Linha de opções, com rótulo à esquerda quando houver. */
export function ChoiceRow({ label, ariaLabel, options, value, onPick }) {
  return (
    <div role="group" aria-label={ariaLabel || label} className="flex items-center gap-2">
      {label && <span className="w-[5.5rem] shrink-0 text-[11px] font-semibold text-zinc-300 leading-tight">{label}</span>}
      <div className="grid grid-flow-col auto-cols-fr gap-1 flex-1 min-w-0">
        {options.map((opt) => (
          <button
            key={String(opt.id)}
            type="button"
            data-sel
            aria-pressed={value === opt.id}
            onClick={() => onPick(opt.id)}
            className={'min-h-[2rem] py-1 px-1 rounded-xl border text-[11px] font-bold apx-wrap transition-colors ' + (
              value === opt.id ? TONES[opt.tone || 'sky'] : 'bg-zinc-950/60 border-zinc-800 text-zinc-400'
            )}
          >
            {opt.label}
          </button>
        ))}
      </div>
    </div>
  );
}

/** Confirmação presa ao rodapé do Sheet, visível mesmo com a lista rolada. */
export function SheetConfirm({ text, confirmLabel, onCancel, onConfirm }) {
  return (
    <div className="sticky bottom-0 z-10 rounded-2xl bg-zinc-950">
      <div className="rounded-2xl border border-rose-500/40 bg-rose-500/10 p-3 space-y-2">
        <p className="text-[11px] text-rose-200 leading-snug">{text}</p>
        <div className="grid grid-cols-2 gap-1.5">
          <button type="button" onClick={onCancel} className="py-2 rounded-lg bg-zinc-900 border border-zinc-700 text-[11px] font-bold text-zinc-200">
            Cancelar
          </button>
          <button type="button" onClick={onConfirm} className="py-2 rounded-lg bg-rose-500 text-zinc-950 text-[11px] font-extrabold">
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
