import { useState } from 'react';
import { MACRO_OVERRIDE_LIMITS, sanitizeMacroOverrides } from '../utils/nutrition.js';

const FIELDS = [
  { key: 'protein', stateKey: 'proteinG', label: 'Proteínas', color: 'text-sky-300' },
  { key: 'carbs', stateKey: 'carbsG', label: 'Carboidratos', color: 'text-orange-300' },
  { key: 'fat', stateKey: 'fatG', label: 'Gorduras', color: 'text-purple-300' }
];

// Edição das metas de macros. Campo vazio = automático. `targets` vem de resolveMacroTargets.
export default function MacroTargetsEditor({ state, setState, targets, triggerToast = () => {} }) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState({ protein: '', carbs: '', fat: '' });
  const overrides = sanitizeMacroOverrides(state.macroTargetOverrides);
  const anyOverride = FIELDS.some((f) => overrides[f.key] !== null);

  const openEditor = () => {
    setDraft({
      protein: overrides.protein !== null ? String(overrides.protein) : '',
      carbs: overrides.carbs !== null ? String(overrides.carbs) : '',
      fat: overrides.fat !== null ? String(overrides.fat) : ''
    });
    setOpen(true);
  };

  const save = () => {
    const next = sanitizeMacroOverrides(draft);
    const invalid = FIELDS.filter((f) => String(draft[f.key]).trim() !== '' && next[f.key] === null);
    if (invalid.length) {
      const f = invalid[0];
      const [min, max] = MACRO_OVERRIDE_LIMITS[f.key];
      triggerToast(`${f.label}: use um valor entre ${min} e ${max} g`);
      return;
    }
    setState((prev) => ({ ...prev, macroTargetOverrides: next }));
    setOpen(false);
    triggerToast('Metas de macros salvas');
  };

  const resetAll = () => {
    setState((prev) => ({ ...prev, macroTargetOverrides: { protein: null, carbs: null, fat: null } }));
    setDraft({ protein: '', carbs: '', fat: '' });
    setOpen(false);
    triggerToast('Macros voltaram ao automático');
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[10px] text-zinc-500">
          {anyOverride ? 'Há metas editadas por você' : 'Metas automáticas'}
        </span>
        <div className="flex items-center gap-2">
          {anyOverride && (
            <button type="button" onClick={resetAll} className="px-2.5 py-1 rounded-lg bg-zinc-900 border border-zinc-800 text-[11px] font-semibold text-amber-300">
              Voltar ao automático
            </button>
          )}
          <button
            type="button"
            onClick={() => (open ? setOpen(false) : openEditor())}
            className="px-2.5 py-1 rounded-lg bg-zinc-900 border border-zinc-800 text-[11px] font-semibold text-sky-300"
          >
            {open ? 'Fechar' : 'Editar'}
          </button>
        </div>
      </div>

      {open && (
        <div className="p-2.5 rounded-xl bg-zinc-900/90 border border-zinc-800 space-y-2">
          <div className="grid grid-cols-3 gap-2">
            {FIELDS.map((f) => (
              <label key={f.key} className="block">
                <span className={'text-[10px] font-semibold block mb-1 ' + f.color}>{f.label} (g)</span>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={4}
                  value={draft[f.key]}
                  placeholder={String(targets.auto[f.stateKey])}
                  onChange={(e) => setDraft((d) => ({ ...d, [f.key]: e.target.value.replace(/\D/g, '') }))}
                  className="w-full rounded-lg bg-zinc-950 border border-zinc-800 px-2 py-1.5 text-xs text-zinc-100 tabular-nums text-center focus:outline-none focus:border-sky-500"
                />
              </label>
            ))}
          </div>
          <p className="text-[10px] text-zinc-500 leading-snug">
            Deixe em branco para usar o valor automático (mostrado em cinza). Edite só o que quiser: cada macro é independente.
          </p>
          <button
            type="button"
            onClick={save}
            className="w-full rounded-lg bg-sky-500/20 border border-sky-500/40 text-sky-200 text-[11px] font-bold py-1.5"
          >
            Salvar metas
          </button>
        </div>
      )}
    </div>
  );
}
