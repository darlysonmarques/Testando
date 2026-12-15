import BottomSheet from '../BottomSheet.jsx';
import { sanitizeIntMax } from '../../utils/sanitizers.js';

/** Criação de alimento personalizado. */
export default function FoodCreatorModal({ ctx }) {
  const {
    foodCreatorOpen,
    handleCreateCustomFood100g,
    newFoodGrams,
    newFoodKcal100,
    newFoodName,
    setFoodCreatorOpen,
    setNewFoodGrams,
    setNewFoodKcal100,
    setNewFoodName
  } = ctx;

  return (
    <BottomSheet
      open={Boolean(foodCreatorOpen)}
      onClose={() => setFoodCreatorOpen(false)}
      title="Criar alimento por 100g"
      subtitle="Defina quantas calorias o alimento tem a cada 100 g"
      zIndexClass="z-[70]"
    >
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
    </BottomSheet>
  );
}
