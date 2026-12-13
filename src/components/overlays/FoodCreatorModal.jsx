import { X } from 'lucide-react';
import { sanitizeIntMax } from '../../utils/sanitizers.js';

/** Criação de alimento personalizado. */
export default function FoodCreatorModal({ ctx }) {
  const {
    foodCreatorOpen,
    handleCreateCustomFood100g,
    newFoodGrams,
    newFoodKcal100,
    newFoodName,
    nightMode,
    setFoodCreatorOpen,
    setNewFoodGrams,
    setNewFoodKcal100,
    setNewFoodName
  } = ctx;

  return (
    <>
      {foodCreatorOpen && (
        <div
          onClick={() => setFoodCreatorOpen(false)}
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-end sm:items-center justify-center p-3 overflow-y-auto"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={"w-full max-w-md " + (nightMode ? "bg-zinc-950" : "bg-[#171B24]") + " border border-zinc-800 rounded-3xl p-4 space-y-3 my-auto shadow-2xl"}
          >
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-extrabold text-zinc-100">Criar alimento por 100g</h3>
                <p className="text-[11px] text-zinc-400">
                  Defina quantas calorias o alimento tem a cada 100 g
                </p>
              </div>
              <button
                type="button"
                onClick={() => setFoodCreatorOpen(false)}
                title="Fechar"
                className="p-2 rounded-full bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-400 hover:text-zinc-100 transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2.5">
              <input
                type="text"
                placeholder="Nome do alimento (ex: Cuscuz temperado)"
                maxLength={35} value={newFoodName}
                onChange={(e) => setNewFoodName(e.target.value)}
                className="w-full bg-zinc-900 border border-zinc-800 focus:border-orange-500 rounded-xl px-3 py-2 text-xs text-zinc-100 focus:outline-none"
              />
              <div className="grid grid-cols-2 gap-2">
                <div className="flex items-center bg-zinc-900 border border-zinc-800 focus-within:border-orange-500 rounded-xl px-3 py-2">
                  <input
                    type="text"
                    inputMode="numeric"
                    placeholder="Ex: 150"
                    maxLength={4} value={newFoodKcal100}
                    onChange={(e) => setNewFoodKcal100(e.target.value)}
                    className="w-full min-w-0 bg-transparent text-xs font-bold tabular-nums text-zinc-100 focus:outline-none"
                  />
                  <span className="text-[10px] text-zinc-400 ml-1 whitespace-nowrap">kcal/100g</span>
                </div>
                <div className="flex items-center bg-zinc-900 border border-zinc-800 focus-within:border-orange-500 rounded-xl px-3 py-2">
                  <input
                    type="text"
                    inputMode="numeric"
                    placeholder="100"
                    maxLength={4} value={newFoodGrams}
                    onChange={(e) => setNewFoodGrams(sanitizeIntMax(e.target.value, 2000, 4))}
                    className="w-full min-w-0 bg-transparent text-xs font-bold tabular-nums text-zinc-100 focus:outline-none"
                  />
                  <span className="text-[11px] text-zinc-400 ml-1">g padrão</span>
                </div>
              </div>
              <button
                type="button"
                onClick={handleCreateCustomFood100g}
                className="w-full py-2.5 rounded-xl bg-orange-500 hover:bg-orange-400 text-zinc-950 font-extrabold text-xs transition active:scale-95"
              >
                Salvar alimento por 100g
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
