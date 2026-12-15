import { useState } from 'react';
import { Check, Search, Trash2, X } from 'lucide-react';
import { COMMON_FOODS_100G, MAX_MEAL_KCAL, MEAL_COLOR_PALETTE, MEAL_ICONS, MIN_MEAL_KCAL } from '../data/constants.js';
import { MealIcon } from './icons.jsx';
import { randSuffix } from '../ids.js';
import { normalizeSearchText } from '../utils/formatters.js';
import {
  MAX_ITEM_GRAMS,
  MAX_MEAL_ITEMS,
  blankMealItem,
  foodToMealItem,
  getPresetNutrition,
  itemKcal,
  sumMealItems
} from '../utils/mealItems.js';

const MAX_NAME_CHARS = 28;

// Nome de texto livre: sem quebras/controles, espaços colapsados, tamanho limitado.
const cleanName = (raw) =>
  String(raw ?? '')
    .replace(/[\u0000-\u001F\u007F<>]/g, '')
    .replace(/\s{2,}/g, ' ')
    .slice(0, MAX_NAME_CHARS);

const digitsOnly = (raw, max, len) => {
  const n = String(raw ?? '').replace(/[^\d]/g, '').slice(0, len);
  if (n === '') return '';
  return String(Math.min(max, Number(n)));
};

const initialItems = (preset) => {
  if (!preset) return [];
  if (Array.isArray(preset.items) && preset.items.length > 0) return preset.items.map((it) => ({ ...it }));
  // Preset antigo com base em gramas: vira um único item editável.
  if (Number(preset.grams) > 0 && Number(preset.kcalPer100g) > 0) {
    return [
      {
        ...blankMealItem(),
        name: preset.name || 'Alimento',
        grams: Number(preset.grams),
        kcalPer100g: Number(preset.kcalPer100g)
      }
    ];
  }
  return [];
};

/**
 * Editor de refeição rápida (criar/editar): calorias no topo (editáveis), lista de alimentos com
 * gramas, macros calculados, ícone e cor.
 */
export default function MealPresetEditor({ preset, customFoods, onSave, onDelete, onClose, triggerToast }) {
  const isNew = !preset;
  const startItems = initialItems(preset);

  const [name, setName] = useState(preset?.name || '');
  const [items, setItems] = useState(startItems);
  const [manual, setManual] = useState(() =>
    startItems.length > 0 ? Boolean(preset?.manualKcal) : false
  );
  const [kcalDraft, setKcalDraft] = useState(() => (preset?.kcal ? String(Math.round(preset.kcal)) : ''));
  const [icon, setIcon] = useState(preset?.icon || 'meal');
  const [color, setColor] = useState(preset?.color || '#FB923C');
  const [pickerOpen, setPickerOpen] = useState(false);
  const [query, setQuery] = useState('');

  const totals = sumMealItems(items);
  const hasItems = items.length > 0;
  const kcalShown = hasItems && !manual ? String(totals.kcal) : kcalDraft;
  const kcalFinal = Math.round(parseFloat(String(kcalShown).replace(',', '.')) || 0);

  const nutrition = getPresetNutrition({
    name,
    icon,
    items,
    manualKcal: hasItems && manual,
    kcal: kcalFinal
  });

  const patchItem = (id, patch) => setItems((prev) => prev.map((it) => (it.id === id ? { ...it, ...patch } : it)));
  const removeItem = (id) => setItems((prev) => prev.filter((it) => it.id !== id));

  const addFood = (food) => {
    if (items.length >= MAX_MEAL_ITEMS) {
      triggerToast?.(`Máximo de ${MAX_MEAL_ITEMS} alimentos por refeição`);
      return;
    }
    if (items.length === 0) setManual(false);
    setItems((prev) => [...prev, foodToMealItem(food, food.defaultGrams)]);
    setPickerOpen(false);
    setQuery('');
  };

  const addBlank = () => {
    if (items.length >= MAX_MEAL_ITEMS) {
      triggerToast?.(`Máximo de ${MAX_MEAL_ITEMS} alimentos por refeição`);
      return;
    }
    if (items.length === 0) setManual(false);
    setItems((prev) => [...prev, blankMealItem()]);
    setPickerOpen(false);
  };

  const qNorm = normalizeSearchText(query);
  const allFoods = [...(Array.isArray(customFoods) ? customFoods : []), ...COMMON_FOODS_100G];
  const filteredFoods = (qNorm
    ? allFoods.filter((f) => normalizeSearchText(`${f.name} ${f.group || ''}`).includes(qNorm))
    : allFoods
  ).slice(0, 40);

  const handleSave = () => {
    if (!Number.isFinite(kcalFinal) || kcalFinal < MIN_MEAL_KCAL) {
      triggerToast?.('Informe as calorias ou adicione alimentos');
      return;
    }
    const kcal = Math.min(MAX_MEAL_KCAL, kcalFinal);
    const cleanItems = items.map((it) => ({
      ...it,
      name: cleanName(String(it.name || '').trim()) || 'Alimento',
      grams: Math.max(1, Math.round(Number(it.grams) || 1)),
      kcalPer100g: Math.max(0, Number(it.kcalPer100g) || 0)
    }));
    const manualKcal = cleanItems.length > 0 && manual;
    const n = getPresetNutrition({ name, icon, items: cleanItems, manualKcal, kcal });
    const next = {
      ...(preset || {}),
      id: preset?.id || 'mp-' + Date.now() + '-' + randSuffix(4),
      name: cleanName(name.trim()) || MEAL_ICONS.find((i) => i.id === icon)?.label || 'Refeição',
      kcal,
      icon,
      color,
      favorite: Boolean(preset?.favorite),
      items: cleanItems,
      manualKcal,
      protein: n.protein,
      carbs: n.carbs,
      fat: n.fat
    };
    delete next.grams;
    delete next.kcalPer100g;
    onSave(next);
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
          <h3 className="font-bold text-base text-zinc-100">{isNew ? 'Nova refeição' : 'Editar refeição'}</h3>
          <button
            type="button"
            onClick={onClose}
            title="Fechar"
            className="p-2 rounded-full bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-400 hover:text-zinc-100 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Calorias totais (topo, totalmente editáveis) */}
        <div className="rounded-3xl bg-black/60 border border-zinc-800/80 shadow-[inset_0_1px_4px_rgba(0,0,0,0.8)] px-4 py-3 text-center space-y-1.5">
          <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 block">Calorias da refeição</span>
          <div className="flex items-baseline justify-center gap-1.5">
            <input
              type="text"
              inputMode="numeric"
              maxLength={4}
              value={kcalShown}
              placeholder="0"
              onChange={(e) => {
                setKcalDraft(digitsOnly(e.target.value, MAX_MEAL_KCAL, 4));
                setManual(true);
              }}
              className="w-24 bg-transparent text-right text-4xl font-extrabold tabular-nums text-zinc-50 focus:outline-none placeholder:text-zinc-700"
            />
            <span className="text-sm font-bold text-orange-300">kcal</span>
          </div>
          {hasItems && (
            <div className="flex items-center justify-center gap-2 text-[11px]">
              {manual ? (
                <>
                  <span className="text-amber-300">Personalizado • soma dos itens: {totals.kcal} kcal</span>
                  <button
                    type="button"
                    onClick={() => setManual(false)}
                    className="px-2 py-0.5 rounded-full bg-zinc-900 border border-zinc-700 text-zinc-200 font-semibold"
                  >
                    Usar soma
                  </button>
                </>
              ) : (
                <span className="flex flex-col items-center leading-snug text-zinc-400">
                  <span>Soma automática dos alimentos</span>
                  <span>toque no número para personalizar</span>
                </span>
              )}
            </div>
          )}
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
            <MealIcon iconId={icon} className="w-7 h-7" color={color} />
          </div>
          <input
            type="text"
            maxLength={MAX_NAME_CHARS}
            value={name}
            onChange={(e) => setName(cleanName(e.target.value))}
            placeholder="Nome (ex: Almoço)"
            className="flex-1 min-w-0 bg-zinc-950 border border-zinc-800 focus:border-orange-500 rounded-2xl px-4 py-3 text-sm font-semibold text-zinc-100 focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-3 gap-2 text-center text-[11px] tabular-nums">
          <div className="rounded-2xl bg-zinc-950/80 border border-zinc-800/80 py-1.5">
            <span className="block text-[10px] text-sky-300 font-semibold">Proteína</span>
            <span className="font-extrabold text-zinc-100">{Math.round(nutrition.protein)} g</span>
          </div>
          <div className="rounded-2xl bg-zinc-950/80 border border-zinc-800/80 py-1.5">
            <span className="block text-[10px] text-orange-300 font-semibold">Carboidrato</span>
            <span className="font-extrabold text-zinc-100">{Math.round(nutrition.carbs)} g</span>
          </div>
          <div className="rounded-2xl bg-zinc-950/80 border border-zinc-800/80 py-1.5">
            <span className="block text-[10px] text-purple-300 font-semibold">Gordura</span>
            <span className="font-extrabold text-zinc-100">{Math.round(nutrition.fat)} g</span>
          </div>
        </div>

        {/* Lista de alimentos */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-zinc-200">Alimentos</span>
            <span className="text-[10px] text-zinc-500 tabular-nums">
              {items.length}/{MAX_MEAL_ITEMS}
            </span>
          </div>

          {items.length === 0 && (
            <p className="text-[11px] text-zinc-500 leading-relaxed bg-zinc-950/60 border border-dashed border-zinc-800 rounded-2xl px-3 py-3">
              Adicione os alimentos e as gramas: as calorias e os macros são calculados sozinhos. Ou deixe sem
              alimentos e digite só as calorias acima.
            </p>
          )}

          {items.map((it) => {
            const isCustom = !it.foodId;
            return (
              <div
                key={it.id}
                className="flex items-center gap-2 rounded-2xl bg-zinc-950/80 border border-zinc-800/80 px-3 py-2"
              >
                <div className="min-w-0 flex-1">
                  {isCustom ? (
                    <input
                      type="text"
                      maxLength={MAX_NAME_CHARS}
                      value={it.name}
                      onChange={(e) => patchItem(it.id, { name: cleanName(e.target.value) })}
                      placeholder="Nome do alimento"
                      className="w-full bg-transparent text-xs font-semibold text-zinc-100 focus:outline-none placeholder:text-zinc-600"
                    />
                  ) : (
                    <span className="block text-xs font-semibold text-zinc-100 truncate">{it.name}</span>
                  )}
                  {isCustom ? (
                    <div className="flex items-center gap-1 text-[10px] text-zinc-500">
                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={4}
                        value={it.kcalPer100g === 0 ? '' : String(it.kcalPer100g)}
                        onChange={(e) =>
                          patchItem(it.id, { kcalPer100g: Number(digitsOnly(e.target.value, 900, 4)) || 0 })
                        }
                        placeholder="0"
                        className="w-10 bg-zinc-900 border border-zinc-800 rounded-md px-1 py-0.5 text-center text-[10px] font-bold text-zinc-200 focus:outline-none"
                      />
                      <span>kcal/100g</span>
                    </div>
                  ) : (
                    <span className="block text-[10px] text-zinc-500 tabular-nums">{it.kcalPer100g} kcal/100g</span>
                  )}
                </div>

                <div className="flex items-center bg-zinc-900 border border-zinc-800 focus-within:border-orange-500 rounded-full px-2.5 w-[4.6rem] shrink-0">
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={4}
                    value={it.grams === 0 ? '' : String(it.grams)}
                    onChange={(e) =>
                      patchItem(it.id, { grams: Number(digitsOnly(e.target.value, MAX_ITEM_GRAMS, 4)) || 0 })
                    }
                    className="w-full min-w-0 bg-transparent py-1.5 text-xs font-bold tabular-nums text-zinc-100 text-right focus:outline-none"
                  />
                  <span className="text-[10px] text-zinc-400 ml-0.5">g</span>
                </div>

                <span className="w-11 text-right text-[11px] font-bold tabular-nums text-orange-300 shrink-0">
                  {Math.round(itemKcal(it))}
                </span>

                <button
                  type="button"
                  onClick={() => removeItem(it.id)}
                  title="Remover alimento"
                  className="p-1 text-zinc-600 hover:text-rose-400 shrink-0"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            );
          })}

          {pickerOpen ? (
            <div className="rounded-2xl bg-zinc-950 border border-zinc-800 p-2.5 space-y-2">
              <div className="flex items-center gap-2 bg-zinc-900 border border-zinc-800 focus-within:border-orange-500/60 rounded-full px-3">
                <Search className="w-3.5 h-3.5 text-orange-400 shrink-0" />
                <input
                  type="text"
                  autoFocus
                  maxLength={40}
                  value={query}
                  onChange={(e) => setQuery(e.target.value.slice(0, 40))}
                  placeholder="Buscar no banco de alimentos"
                  className="w-full bg-transparent py-2 text-xs text-zinc-100 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => {
                    setPickerOpen(false);
                    setQuery('');
                  }}
                  className="text-zinc-500 hover:text-zinc-200"
                  title="Fechar busca"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="max-h-48 overflow-y-auto space-y-1">
                {filteredFoods.length === 0 && (
                  <p className="text-[11px] text-zinc-500 px-1 py-2">Nada encontrado. Use “Criar”.</p>
                )}
                {filteredFoods.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => addFood(f)}
                    className="w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl hover:bg-zinc-900 active:bg-zinc-800 text-left"
                  >
                    <span className="min-w-0">
                      <span className="block text-xs font-semibold text-zinc-100 truncate">{f.name}</span>
                      <span className="block text-[10px] text-zinc-500">{f.group || 'Alimento'}</span>
                    </span>
                    <span className="text-[10px] font-bold tabular-nums text-orange-300 shrink-0">
                      {f.kcalPer100g} kcal/100g
                    </span>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setPickerOpen(true)}
                className="py-2 rounded-2xl bg-orange-500/15 border border-orange-500/40 text-orange-200 text-xs font-bold flex items-center justify-center gap-1.5"
              >
                <span>Pesquisar</span>
              </button>
              <button
                type="button"
                onClick={addBlank}
                className="py-2 rounded-2xl bg-zinc-900 border border-zinc-800 text-zinc-300 text-xs font-bold flex items-center justify-center gap-1.5"
              >
                <span>Criar</span>
              </button>
            </div>
          )}
        </div>

        <div className="space-y-1.5">
          <span className="text-[11px] font-semibold text-zinc-400 block">Ícone</span>
          <div className="grid grid-cols-8 gap-1.5 max-h-36 overflow-y-auto pr-0.5">
            {MEAL_ICONS.map((ic) => (
              <button
                key={ic.id}
                type="button"
                title={ic.label}
                aria-label={ic.label}
                onClick={() => setIcon(ic.id)}
                className={
                  'aspect-square rounded-xl border flex items-center justify-center transition ' +
                  (icon === ic.id ? 'bg-zinc-800 border-orange-400' : 'bg-zinc-950 border-zinc-800')
                }
              >
                <MealIcon iconId={ic.id} className="w-4 h-4" color={color} />
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-1.5">
          <span className="text-[11px] font-semibold text-zinc-400 block">Cor</span>
          <div className="grid grid-cols-6 gap-1.5">
            {MEAL_COLOR_PALETTE.map((c) => (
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
            className="flex-1 py-3 rounded-2xl bg-gradient-to-b from-amber-400 to-orange-500 text-zinc-950 font-extrabold text-sm shadow-[0_4px_14px_rgba(251,146,60,0.3)] flex items-center justify-center gap-1.5"
          >
            <Check className="w-4 h-4" />
            <span>{isNew ? 'Criar refeição' : 'Salvar alterações'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
