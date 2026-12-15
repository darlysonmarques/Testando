import { useState } from 'react';
import { Check, X } from 'lucide-react';
import { DRINK_COLOR_PALETTE, DRINK_ICONS, MAX_DRINK_ML, MIN_DRINK_ML } from '../data/constants.js';
import { DrinkIcon } from './icons.jsx';
import { randSuffix } from '../ids.js';
import { clampRange } from '../utils/dates.js';
import { estimateDrinkMetrics } from '../utils/nutrition.js';

const MAX_NAME_CHARS = 24;

// Nome de texto livre: sem quebras/controles, espaços colapsados, tamanho limitado.
const cleanName = (raw) =>
  String(raw ?? '')
    .replace(/[\u0000-\u001F\u007F<>]/g, '')
    .replace(/\s{2,}/g, ' ')
    .slice(0, MAX_NAME_CHARS);

const digitsOnly = (raw) => String(raw ?? '').replace(/[^\d]/g, '').slice(0, 4);

const STEPS = [-100, -50, 50, 100];

/**
 * Editor de bebida rápida (criar/editar), no mesmo formato do editor de refeição:
 * volume no topo (editável), nome + ícone, açúcar/cafeína estimados, ícone e cor.
 */
export default function DrinkPresetEditor({ preset, onSave, onDelete, onClose }) {
  const isNew = !preset;
  const [name, setName] = useState(preset?.name || '');
  const [mlDraft, setMlDraft] = useState(String(preset?.amountMl || 250));
  const [icon, setIcon] = useState(preset?.icon || 'water');
  const [color, setColor] = useState(preset?.color || '#38BDF8');

  const parsedMl = Math.round(Number(mlDraft) || 0);
  const ml = clampRange(parsedMl, MIN_DRINK_ML, MAX_DRINK_ML, 0);
  const label = DRINK_ICONS.find((i) => i.id === icon)?.label || 'Bebida';
  const metrics = estimateDrinkMetrics({ name: name || label, amountMl: ml, icon });

  const bump = (delta) =>
    setMlDraft((prev) => String(clampRange((Math.round(Number(prev)) || 0) + delta, MIN_DRINK_ML, MAX_DRINK_ML, MIN_DRINK_ML)));

  const handleSave = () => {
    const finalMl = clampRange(Math.round(Number(mlDraft) || 0), MIN_DRINK_ML, MAX_DRINK_ML, 0);
    if (finalMl < MIN_DRINK_ML) {
      setMlDraft(String(MIN_DRINK_ML));
      return;
    }
    onSave({
      ...(preset || {}),
      id: preset?.id || 'pr-' + Date.now() + '-' + randSuffix(4),
      name: cleanName(name.trim()) || label,
      amountMl: finalMl,
      icon,
      color,
      favorite: Boolean(preset?.favorite)
    });
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-[60] bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md max-h-[92vh] overflow-y-auto overscroll-contain rounded-t-[2rem] sm:rounded-[2rem] bg-gradient-to-b from-zinc-900 to-zinc-950 border border-zinc-800 shadow-[0_-10px_40px_rgba(0,0,0,0.6)] p-4 pb-6 space-y-4"
      >
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-bold text-base text-zinc-100">{isNew ? 'Nova bebida' : 'Editar bebida'}</h3>
          <button
            type="button"
            onClick={onClose}
            title="Fechar"
            className="p-2 rounded-full bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-400 hover:text-zinc-100 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Volume (topo, editável) */}
        <div className="rounded-3xl bg-black/60 border border-zinc-800/80 shadow-[inset_0_1px_4px_rgba(0,0,0,0.8)] px-4 py-3 text-center space-y-2">
          <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 block">Volume da bebida</span>
          <div className="flex items-baseline justify-center gap-1.5">
            <input
              type="text"
              inputMode="numeric"
              maxLength={4}
              value={mlDraft}
              placeholder="0"
              onChange={(e) => setMlDraft(digitsOnly(e.target.value))}
              onBlur={() => setMlDraft(String(clampRange(Math.round(Number(mlDraft) || 0), MIN_DRINK_ML, MAX_DRINK_ML, MIN_DRINK_ML)))}
              className="w-28 bg-transparent text-right text-4xl font-extrabold tabular-nums text-zinc-50 focus:outline-none placeholder:text-zinc-700"
            />
            <span className="text-sm font-bold text-sky-300">ml</span>
          </div>
          <span className="flex flex-col items-center text-[11px] leading-snug text-zinc-400">
            <span>Quantidade registrada a cada toque</span>
            <span>toque no número para personalizar</span>
          </span>
          <div className="grid grid-cols-4 gap-1.5">
            {STEPS.map((step) => (
              <button
                key={step}
                type="button"
                onClick={() => bump(step)}
                className="py-1.5 rounded-xl bg-zinc-900 border border-zinc-800 text-[11px] font-bold tabular-nums text-zinc-300 active:scale-95 transition"
              >
                {step > 0 ? `+${step}` : step}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div
            className="w-14 h-14 rounded-2xl shrink-0 flex items-center justify-center"
            style={{
              backgroundColor: color + '1F',
              border: '1px solid ' + color + '66',
              boxShadow: `0 0 18px ${color}33, inset 0 0 12px ${color}1A`
            }}
          >
            <DrinkIcon iconId={icon} className="w-7 h-7" color={color} />
          </div>
          <input
            type="text"
            maxLength={MAX_NAME_CHARS}
            value={name}
            onChange={(e) => setName(cleanName(e.target.value))}
            placeholder="Nome (ex: Café)"
            className="flex-1 min-w-0 bg-zinc-950 border border-zinc-800 focus:border-sky-500 rounded-2xl px-4 py-3 text-sm font-semibold text-zinc-100 focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-3 gap-2 text-center text-[11px] tabular-nums">
          <div className="rounded-2xl bg-zinc-950/80 border border-zinc-800/80 py-1.5">
            <span className="block text-[10px] text-sky-300 font-semibold">Água</span>
            <span className="font-extrabold text-zinc-100">{ml} ml</span>
          </div>
          <div className="rounded-2xl bg-zinc-950/80 border border-zinc-800/80 py-1.5">
            <span className="block text-[10px] text-rose-300 font-semibold">Açúcar</span>
            <span className="font-extrabold text-zinc-100">{Math.round(metrics.sugarG)} g</span>
          </div>
          <div className="rounded-2xl bg-zinc-950/80 border border-zinc-800/80 py-1.5">
            <span className="block text-[10px] text-amber-300 font-semibold">Cafeína</span>
            <span className="font-extrabold text-zinc-100">{Math.round(metrics.caffeineMg)} mg</span>
          </div>
        </div>

        <div className="space-y-1.5">
          <span className="text-[11px] font-semibold text-zinc-400 block">Ícone</span>
          <div className="grid grid-cols-4 gap-1.5 max-h-44 overflow-y-auto pr-0.5">
            {DRINK_ICONS.map((ic) => (
              <button
                key={ic.id}
                type="button"
                title={ic.label}
                aria-label={ic.label}
                onClick={() => setIcon(ic.id)}
                className={
                  'py-2 rounded-xl border flex flex-col items-center gap-1 text-[10px] font-medium transition ' +
                  (icon === ic.id ? 'bg-zinc-800 border-sky-400 text-zinc-100' : 'bg-zinc-950 border-zinc-800 text-zinc-400')
                }
              >
                <DrinkIcon iconId={ic.id} className="w-4 h-4" color={color} />
                <span className="max-w-full truncate px-0.5">{ic.label}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-1.5">
          <span className="text-[11px] font-semibold text-zinc-400 block">Cor</span>
          <div className="grid grid-cols-8 gap-1.5">
            {DRINK_COLOR_PALETTE.map((c) => (
              <button
                key={c.hex}
                type="button"
                title={c.name}
                onClick={() => setColor(c.hex)}
                className={
                  'h-7 rounded-lg border-2 transition ' +
                  (color === c.hex ? 'border-white scale-105' : 'border-transparent opacity-85')
                }
                style={{ backgroundColor: c.hex }}
              />
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2 pt-1">
          {!isNew && (
            <button
              type="button"
              onClick={() => onDelete?.(preset.id)}
              className="px-4 py-3 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs font-bold"
            >
              Excluir
            </button>
          )}
          <button
            type="button"
            onClick={handleSave}
            className="flex-1 py-3 rounded-2xl bg-gradient-to-b from-sky-300 to-sky-500 text-zinc-950 font-extrabold text-sm shadow-[0_4px_14px_rgba(56,189,248,0.3)] flex items-center justify-center gap-1.5"
          >
            <Check className="w-4 h-4" />
            <span>{isNew ? 'Criar bebida' : 'Salvar alterações'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
