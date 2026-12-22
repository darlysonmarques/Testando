import { useState } from 'react';
import { Pencil, Trash2, Search } from 'lucide-react';
import BottomSheet from '../BottomSheet.jsx';
import { COMMON_FOODS_100G } from '../../data/constants.js';
import { normalizeSearchText } from '../../utils/formatters.js';

/** Busca de alimentos para registrar refeição. */
export default function FoodSearchModal({ ctx }) {
  const {
    foodSearchOpen,
    foodSearchQuery,
    handleDeleteCustomFood100g,
    handleSelectFoodFromSearch,
    newFoodName,
    setFoodCreatorOpen,
    setFoodSearchOpen,
    setFoodSearchQuery,
    setNewFoodName,
    state
  } = ctx;

  const [editing, setEditing] = useState(null);
  const userFoods = Array.isArray(state.customFoods100g) ? state.customFoods100g : [];
  const allFoods = [...userFoods, ...COMMON_FOODS_100G];
  const qNorm = normalizeSearchText(foodSearchQuery);
  const filteredFoods = foodSearchOpen && qNorm
    ? allFoods.filter((f) => normalizeSearchText(`${f.name} ${f.group || ''} ${f.kcalPer100g}`).includes(qNorm))
    : allFoods;

  return (
    <>
    <BottomSheet
      open={Boolean(foodSearchOpen)}
      onClose={() => setFoodSearchOpen(false)}
      title="Buscar alimentos (por 100g)"
      subtitle="Toque para preencher peso e kcal/100g no registro rápido"
      zIndexClass="z-[60]"
    >
      <div className="flex items-center gap-2">
        <div className="flex-1 min-w-0 flex items-center gap-2 bg-zinc-900 border border-zinc-800 focus-within:border-orange-500/60 rounded-2xl px-3 py-2">
          <Search className="w-4 h-4 text-orange-400 shrink-0" />
          <input
            type="text"
            autoFocus
            placeholder="Ex: arroz, frango, aveia..."
            maxLength={35}
            value={foodSearchQuery}
            onChange={(e) => setFoodSearchQuery(e.target.value.slice(0, 35))}
            className="w-full min-w-0 bg-transparent text-xs text-zinc-100 focus:outline-none"
          />
          {foodSearchQuery && (
            <button
              type="button"
              onClick={() => setFoodSearchQuery('')}
              className="text-[10px] font-bold text-zinc-400 hover:text-zinc-200 shrink-0"
            >
              Limpar
            </button>
          )}
        </div>
        <button
          type="button"
          onClick={() => {
            if (foodSearchQuery.trim() && !newFoodName.trim()) {
              setNewFoodName(foodSearchQuery.trim());
            }
            setFoodCreatorOpen(true);
          }}
          className="px-3 py-2 rounded-2xl bg-orange-500 hover:bg-orange-400 text-zinc-950 font-extrabold text-xs transition active:scale-95 shrink-0"
        >
          Novo alimento
        </button>
      </div>

      <div className="space-y-1.5">
        {filteredFoods.length > 0 ? (
          filteredFoods.map((fd) => (
            <div
              key={fd.id}
              onClick={() => handleSelectFoodFromSearch(fd)}
              className="flex items-center justify-between gap-2 bg-zinc-900/80 hover:bg-zinc-900 border border-zinc-800 hover:border-orange-500/40 rounded-2xl px-3 py-2.5 cursor-pointer transition"
            >
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold text-zinc-100 apx-wrap">{fd.name}</p>
                <p className="text-[10px] text-zinc-400 tabular-nums">
                  {fd.group || 'Alimento'} • Padrão {fd.defaultGrams || 100} g
                </p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <span className="px-2.5 py-1 rounded-full bg-orange-500/15 border border-orange-500/35 text-orange-300 text-[11px] font-extrabold tabular-nums">
                  {fd.kcalPer100g} kcal/100g
                </span>
                {String(fd.id).startsWith('cfood-') && (
                  <button
                    type="button"
                    onClick={(ev) => {
                      ev.stopPropagation();
                      setEditing({ id: fd.id, name: fd.name, kcal: String(fd.kcalPer100g), grams: String(fd.defaultGrams || 100) });
                    }}
                    title="Editar alimento criado"
                    aria-label="Editar alimento criado"
                    className="p-1.5 rounded-full bg-zinc-950 border border-zinc-800 text-zinc-400 hover:text-orange-300 transition"
                  >
                    <Pencil className="w-3 h-3" />
                  </button>
                )}
                {String(fd.id).startsWith('cfood-') && (
                  <button
                    type="button"
                    onClick={(ev) => {
                      ev.stopPropagation();
                      handleDeleteCustomFood100g(fd.id);
                    }}
                    title="Apagar alimento criado"
                    className="p-1.5 rounded-full bg-zinc-950 hover:bg-rose-500/15 border border-zinc-800 text-zinc-400 hover:text-rose-400 transition"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                )}
              </div>
            </div>
          ))
        ) : (
          <p className="text-xs text-zinc-500 text-center py-4 break-words px-2">
            Nenhum alimento encontrado para "{foodSearchQuery}".
          </p>
        )}
      </div>
    </BottomSheet>

      <BottomSheet open={Boolean(editing)} onClose={() => setEditing(null)} title="Editar alimento" zIndexClass="z-[70]">
        {editing && (
          <div className="space-y-2.5">
            {[['name', 'Nome', 35], ['kcal', 'kcal por 100g', 4], ['grams', 'Porção padrão (g)', 4]].map(([key, label, max]) => (
              <label key={key} className="block text-[11px] text-zinc-400 space-y-1">
                <span>{label}</span>
                <input
                  type="text"
                  inputMode={key === 'name' ? 'text' : 'numeric'}
                  maxLength={max}
                  value={editing[key]}
                  onChange={(e) => setEditing({ ...editing, [key]: e.target.value })}
                  className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-zinc-100 focus:outline-none"
                />
              </label>
            ))}
            <button
              type="button"
              onClick={() => {
                if (handleDeleteCustomFood100g.update(editing.id, editing)) setEditing(null);
              }}
              className="w-full py-2.5 rounded-xl bg-orange-500 text-zinc-950 font-extrabold text-xs"
            >
              Salvar alterações
            </button>
          </div>
        )}
      </BottomSheet>
    </>
  );
}
