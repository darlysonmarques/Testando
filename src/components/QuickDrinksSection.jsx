import { useState } from 'react';
import { Clock, Droplets, Heart, Pencil, Plus, Zap } from 'lucide-react';
import { DrinkIcon } from './icons.jsx';
import DrinkPresetEditor from './DrinkPresetEditor.jsx';
import { MAX_DRINK_ML, MIN_DRINK_ML } from '../data/constants.js';
import { clampRange, formatVolumeLabel } from '../utils/dates.js';
import { estimateDrinkMetrics } from '../utils/nutrition.js';

const QUICK_AMOUNTS = [100, 200, 300, 500];
const MAX_DRINK_PRESETS = 40;

/** Bebidas rápidas: registro rápido de água, cartões, editor (bottom sheet) e horário do registro. */
export default function QuickDrinksSection({ ctx }) {
  const {
    consumeDrink,
    deletePreset,
    editingPresetId,
    onlyFavorites,
    setEditingPresetId,
    setOnlyFavorites,
    setShowCustomDrinkForm,
    setState,
    showCustomDrinkForm,
    state,
    toggleFavoritePreset,
    totalWaterMl,
    triggerHaptic,
    triggerToast,
    visiblePresets
  } = ctx;

  const [drinkTime, setDrinkTime] = useState('');
  const [showTime, setShowTime] = useState(false);
  const [customMl, setCustomMl] = useState('');

  const goal = Number(state.waterGoal) || 0;
  const remaining = Math.max(0, Math.round(goal - (Number(totalWaterMl) || 0)));
  const presets = Array.isArray(state.drinkPresets) ? state.drinkPresets : [];
  const editingPreset = editingPresetId ? presets.find((p) => p.id === editingPresetId) || null : null;

  // Horário escolhido (vazio = agora). Horário futuro cai para "agora".
  const resolveTime = () => {
    if (!drinkTime) return undefined;
    const now = new Date();
    const nowHm = String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0');
    if (drinkTime > nowHm) {
      triggerToast?.('Horário no futuro: registrado agora');
      return undefined;
    }
    return drinkTime;
  };

  const registerWater = (ml) => {
    triggerHaptic?.(15);
    consumeDrink({ name: 'Água', amountMl: ml, icon: 'water', color: '#38BDF8', time: resolveTime() });
  };

  const registerCustom = () => {
    const ml = Math.round(Number(customMl) || 0);
    if (ml < MIN_DRINK_ML) {
      triggerToast?.(`Informe pelo menos ${MIN_DRINK_ML} ml`);
      return;
    }
    registerWater(clampRange(ml, MIN_DRINK_ML, MAX_DRINK_ML, MIN_DRINK_ML));
    setCustomMl('');
  };

  const registerPreset = (preset) => {
    triggerHaptic?.(15);
    consumeDrink({ ...preset, time: resolveTime() });
  };

  const closeEditor = () => {
    setEditingPresetId(null);
    setShowCustomDrinkForm(false);
  };

  const savePreset = (next) => {
    setState((prev) => {
      const list = Array.isArray(prev.drinkPresets) ? prev.drinkPresets : [];
      const exists = list.some((p) => p.id === next.id);
      if (!exists && list.length >= MAX_DRINK_PRESETS) return prev;
      return {
        ...prev,
        drinkPresets: exists ? list.map((p) => (p.id === next.id ? next : p)) : [...list, next]
      };
    });
    if (!editingPresetId && presets.length >= MAX_DRINK_PRESETS) {
      triggerToast?.(`Máximo de ${MAX_DRINK_PRESETS} bebidas`);
    }
    closeEditor();
  };

  return (
    <section className="space-y-2.5">
      <div className="flex items-center justify-between gap-2 rounded-[2rem] border border-zinc-800/80 bg-gradient-to-b from-zinc-900/90 to-zinc-950 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] pl-4 pr-3 py-3">
        <h3 className="font-extrabold text-base text-zinc-50 flex items-center gap-2 min-w-0">
          <Droplets className="w-5 h-5 text-sky-400 shrink-0" />
          <span className="truncate">Bebidas rápidas</span>
        </h3>
        <button
          type="button"
          onClick={() => setOnlyFavorites(!onlyFavorites)}
          className={
            'text-xs font-semibold px-3 py-1.5 rounded-full border flex items-center gap-1.5 shrink-0 ' +
            (onlyFavorites
              ? 'bg-rose-500/15 text-rose-300 border-rose-500/30'
              : 'bg-zinc-900 text-zinc-300 border-zinc-700/80')
          }
        >
          <Heart className={'w-3.5 h-3.5 ' + (onlyFavorites ? 'fill-rose-400 text-rose-400' : '')} />
          <span>Favoritos</span>
        </button>
      </div>

      <p className="px-1 text-[11px] text-zinc-400 tabular-nums">
        {remaining > 0 ? (
          <>
            Faltam <strong className="text-sky-300">{formatVolumeLabel(remaining)}</strong> para a meta de água
          </>
        ) : (
          <strong className="text-emerald-300">meta de água do dia batida ✓</strong>
        )}
      </p>

      {/* Horário do registro */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setShowTime((v) => !v)}
          className={
            'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-[11px] font-semibold ' +
            (drinkTime
              ? 'bg-sky-500/15 border-sky-500/40 text-sky-200'
              : 'bg-zinc-900 border-zinc-800 text-zinc-300')
          }
        >
          <Clock className="w-3.5 h-3.5" />
          <span>{drinkTime ? `Às ${drinkTime}` : 'Agora'}</span>
        </button>

        {showTime && (
          <div className="inline-flex items-center gap-1.5">
            <input
              type="time"
              value={drinkTime}
              onChange={(e) => setDrinkTime(e.target.value)}
              className="bg-zinc-950 border border-zinc-800 rounded-full px-3 py-1 text-[11px] font-bold tabular-nums text-zinc-100 focus:outline-none focus:border-sky-500"
            />
            {drinkTime && (
              <button
                type="button"
                onClick={() => {
                  setDrinkTime('');
                  setShowTime(false);
                }}
                className="px-2.5 py-1 rounded-full bg-zinc-900 border border-zinc-800 text-[11px] font-semibold text-zinc-300"
              >
                Voltar p/ agora
              </button>
            )}
          </div>
        )}
      </div>

      {/* Registro rápido de água */}
      <div className="rounded-[1.75rem] border border-zinc-800/80 bg-gradient-to-b from-zinc-900/80 to-zinc-950 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] p-3 space-y-2.5">
        <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 flex items-center gap-1.5">
          <Zap className="w-3.5 h-3.5 text-sky-400" />
          Registro rápido
        </span>
        <div className="grid grid-cols-4 gap-2">
          {QUICK_AMOUNTS.map((ml) => (
            <button
              key={ml}
              type="button"
              onClick={() => registerWater(ml)}
              className="py-2.5 rounded-2xl bg-sky-500/10 border border-sky-500/30 text-sky-200 flex flex-col items-center leading-none active:scale-95 transition"
            >
              <span className="text-sm font-extrabold tabular-nums">+{ml}</span>
              <span className="text-[10px] font-semibold text-sky-300/80 mt-1">ml</span>
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <div className="flex-1 min-w-0 flex items-center bg-zinc-950 border border-zinc-800 focus-within:border-sky-500 rounded-full px-3.5">
            <input
              type="text"
              inputMode="numeric"
              maxLength={4}
              value={customMl}
              placeholder="Outro valor"
              onChange={(e) => setCustomMl(e.target.value.replace(/[^\d]/g, '').slice(0, 4))}
              onKeyDown={(e) => {
                if (e.key === 'Enter') registerCustom();
              }}
              className="w-full min-w-0 bg-transparent py-2 text-xs font-bold tabular-nums text-zinc-100 focus:outline-none placeholder:font-medium placeholder:text-zinc-600"
            />
            <span className="text-[11px] text-zinc-400 ml-1">ml</span>
          </div>
          <button
            type="button"
            onClick={registerCustom}
            className="px-4 py-2 rounded-full bg-gradient-to-b from-sky-300 to-sky-500 text-zinc-950 font-extrabold text-xs active:scale-95 transition shrink-0"
          >
            Registrar
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        {visiblePresets.map((preset) => {
          const color = preset.color || '#38BDF8';
          const m = estimateDrinkMetrics(preset);
          const pct = goal > 0 ? Math.round(((Number(preset.amountMl) || 0) / goal) * 100) : 0;
          return (
            <div
              key={preset.id}
              className="relative rounded-[1.75rem] border border-zinc-800/80 bg-gradient-to-b from-zinc-900/80 to-zinc-950 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] p-3 flex flex-col min-w-0"
            >
              <div className="flex items-center gap-2 min-w-0">
                <div className="relative shrink-0">
                  <button
                    type="button"
                    onClick={() => registerPreset(preset)}
                    title={`Beber ${preset.name}`}
                    className="w-11 h-11 rounded-2xl flex items-center justify-center active:scale-95 transition"
                    style={{
                      backgroundColor: color + '1F',
                      border: '1px solid ' + color + '66',
                      boxShadow: `0 0 16px ${color}33, inset 0 0 10px ${color}1A`
                    }}
                  >
                    <DrinkIcon iconId={preset.icon} className="w-6 h-6" color={color} />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      triggerHaptic?.(15);
                      toggleFavoritePreset(preset.id);
                    }}
                    title="Favoritar"
                    aria-label="Favoritar"
                    className="absolute -top-1.5 -left-1.5 w-5 h-5 rounded-full bg-zinc-950 border border-zinc-800 flex items-center justify-center"
                  >
                    <Heart className={'w-3 h-3 ' + (preset.favorite ? 'fill-rose-400 text-rose-400' : 'text-zinc-500')} />
                  </button>
                </div>

                <div className="w-px self-stretch bg-zinc-800/70" />

                <button
                  type="button"
                  onClick={() => registerPreset(preset)}
                  className="min-w-0 flex-1 text-left active:opacity-80"
                >
                  <span className="line-clamp-2 break-words text-[11px] leading-tight text-zinc-400 pr-4">{preset.name}</span>
                  <span className="flex items-baseline gap-1 mt-0.5 whitespace-nowrap">
                    <span className="text-lg font-extrabold tabular-nums text-white leading-none">
                      {Number(preset.amountMl) >= 1000
                        ? (Number(preset.amountMl) / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 2 })
                        : Number(preset.amountMl) || 0}
                    </span>
                    <span className="text-[11px] font-bold text-zinc-200">{Number(preset.amountMl) >= 1000 ? 'L' : 'ml'}</span>
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setEditingPresetId(preset.id)}
                  title="Editar bebida"
                  aria-label="Editar bebida"
                  className="absolute top-2.5 right-3 text-zinc-500 hover:text-sky-400"
                >
                  <Pencil className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="mt-2.5 pt-2 border-t border-zinc-800/60 flex items-center justify-between gap-1 text-[10px] tabular-nums">
                <span className="flex items-center gap-1.5 text-zinc-300 min-w-0">
                  <span>
                    <b className="text-rose-300">A</b>
                    {Math.round(m.sugarG)}
                  </span>
                  <span>
                    <b className="text-amber-300">C</b>
                    {Math.round(m.caffeineMg)}
                  </span>
                </span>
                <span className="font-bold whitespace-nowrap text-sky-300">{pct}% da meta</span>
              </div>
            </div>
          );
        })}

        <button
          type="button"
          onClick={() => setShowCustomDrinkForm(true)}
          className="rounded-[1.75rem] border border-dashed border-zinc-700 bg-zinc-900/30 min-h-[6.5rem] flex flex-col items-center justify-center gap-1.5 text-zinc-400 hover:text-sky-300 hover:border-sky-500/50 transition"
        >
          <Plus className="w-5 h-5" />
          <span className="text-[11px] font-semibold">Nova bebida</span>
        </button>
      </div>

      {(showCustomDrinkForm || editingPreset) && (
        <DrinkPresetEditor
          key={editingPreset ? editingPreset.id : 'new'}
          preset={editingPreset}
          onClose={closeEditor}
          onSave={savePreset}
          onDelete={(id) => {
            deletePreset(id);
            closeEditor();
          }}
        />
      )}
    </section>
  );
}
