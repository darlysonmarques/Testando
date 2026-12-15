import { COMMON_FOODS_100G } from './constants.js';
import { foodToMealItem, sumMealItems } from '../utils/mealItems.js';

const buildPreset = ({ id, name, icon, color, favorite = false, foods }) => {
  const items = foods
    .map(([foodId, grams], idx) => {
      const food = COMMON_FOODS_100G.find((f) => f.id === foodId);
      return food ? foodToMealItem(food, grams, `${id}-i${idx + 1}`) : null;
    })
    .filter(Boolean);
  const total = sumMealItems(items);
  return {
    id,
    name,
    icon,
    color,
    favorite,
    items,
    manualKcal: false,
    kcal: total.kcal,
    protein: total.protein,
    carbs: total.carbs,
    fat: total.fat
  };
};

/** Refeições rápidas padrão: montadas com alimentos do banco por 100g (gramas editáveis). */
export const DEFAULT_MEAL_PRESETS = [
  buildPreset({
    id: 'mp2-cafe',
    name: 'Café da manhã',
    icon: 'eggcoffee',
    color: '#FACC15',
    favorite: true,
    foods: [['cf-ovo-mexido', 100], ['cf-pao-frances', 50], ['cf-leite-integral', 200]]
  }),
  buildPreset({
    id: 'mp2-almoco',
    name: 'Almoço',
    icon: 'meal',
    color: '#FB923C',
    favorite: true,
    foods: [['cf-arroz-branco', 150], ['cf-feijao-carioca', 120], ['cf-frango-peito', 150], ['cf-alface-tomate', 100]]
  }),
  buildPreset({
    id: 'mp2-lanche',
    name: 'Lanche',
    icon: 'yogurtfruit',
    color: '#D97706',
    foods: [['cf-iogurte-natural', 170], ['cf-aveia-flocos', 40], ['cf-banana-prata', 100]]
  }),
  buildPreset({
    id: 'mp2-fruta',
    name: 'Fruta',
    icon: 'fruit',
    color: '#22C55E',
    foods: [['cf-maca', 130]]
  }),
  buildPreset({
    id: 'mp2-jantar',
    name: 'Jantar',
    icon: 'soup',
    color: '#F43F5E',
    foods: [['cf-batata-doce', 150], ['cf-tilapia', 150], ['cf-brocolis', 100], ['cf-azeite', 5]]
  }),
  buildPreset({
    id: 'mp2-ovos',
    name: 'Ovos',
    icon: 'eggfried',
    color: '#EF4444',
    foods: [['cf-ovo-cozido', 150]]
  })
];
