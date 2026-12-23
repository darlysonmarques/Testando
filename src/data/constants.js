export const SUBSCRIPTION_CATEGORIES = [
  'Streaming',
  'Música',
  'Nuvem & IA',
  'Jogos',
  'Dia a Dia',
  'Personalizada'
];

export const SUBSCRIPTION_CUSTOM_COLORS = [
  '#10B981',
  '#3B82F6',
  '#8B5CF6',
  '#F59E0B',
  '#EF4444',
  '#EC4899'
];

export const SUBSCRIPTION_PRESETS = [
  // Streaming de Vídeo
  { id: 'netflix', name: 'Netflix', category: 'Streaming', color: '#E50914' },
  { id: 'prime', name: 'Prime Video', category: 'Streaming', color: '#00A8E1' },
  { id: 'disney', name: 'Disney+', category: 'Streaming', color: '#1E40AF' },
  { id: 'max', name: 'Max', category: 'Streaming', color: '#2563EB' },
  { id: 'globoplay', name: 'Globoplay', category: 'Streaming', color: '#FB2C56' },
  { id: 'youtube', name: 'YouTube', category: 'Streaming', color: '#FF0000' },
  { id: 'crunchyroll', name: 'Crunchyroll', category: 'Streaming', color: '#F47521' },
  // Música & Áudio
  { id: 'spotify', name: 'Spotify', category: 'Música', color: '#1DB954' },
  { id: 'apple_music', name: 'Apple Music', category: 'Música', color: '#FC3C44' },
  { id: 'deezer', name: 'Deezer', category: 'Música', color: '#A238FF' },
  // Nuvem & IA
  { id: 'google_one', name: 'Google One', category: 'Nuvem & IA', color: '#4285F4' },
  { id: 'icloud', name: 'iCloud+', category: 'Nuvem & IA', color: '#38BDF8' },
  { id: 'chatgpt', name: 'ChatGPT Plus', category: 'Nuvem & IA', color: '#10A37F' },
  { id: 'gemini', name: 'Gemini Advanced', category: 'Nuvem & IA', color: '#8B5CF6' },
  { id: 'canva', name: 'Canva Pro', category: 'Nuvem & IA', color: '#00C4CC' },
  // Jogos
  { id: 'gamepass', name: 'Xbox Game Pass', category: 'Jogos', color: '#107C10' },
  { id: 'psplus', name: 'PlayStation Plus', category: 'Jogos', color: '#1D4ED8' },
  { id: 'nintendo', name: 'Nintendo Switch Online', category: 'Jogos', color: '#E60012' },
  // Serviços & Dia a Dia
  { id: 'academia', name: 'Academia', category: 'Dia a Dia', color: '#10B981' },
  { id: 'internet', name: 'Internet / Fibra', category: 'Dia a Dia', color: '#06B6D4' },
  { id: 'celular', name: 'Plano de Celular', category: 'Dia a Dia', color: '#3B82F6' },
  { id: 'ifood', name: 'iFood Clube', category: 'Dia a Dia', color: '#EA1D2C' },
  { id: 'meli', name: 'Mercado Livre (Meli+)', category: 'Dia a Dia', color: '#FACC15' }
];


export const SUPPLEMENT_CATEGORIES = [
  'Básicos',
  'Performance',
  'Saúde',
  'Outro'
];

export const SUPPLEMENT_CUSTOM_COLORS = [
  '#10B981',
  '#38BDF8',
  '#F59E0B',
  '#8B5CF6',
  '#EF4444',
  '#EC4899'
];

export const SUPPLEMENT_PRESETS = [
  // Básicos
  { id: 'whey', name: 'Whey Protein', category: 'Básicos', color: '#F97316', defaultDose: '30g', defaultTime: 'Pós-treino' },
  { id: 'creatine', name: 'Creatina', category: 'Básicos', color: '#10B981', defaultDose: '5g', defaultTime: 'Diário' },
  { id: 'albumina', name: 'Albumina', category: 'Básicos', color: '#F59E0B', defaultDose: '30g', defaultTime: 'Noite' },
  { id: 'caseina', name: 'Caseína', category: 'Básicos', color: '#D97706', defaultDose: '30g', defaultTime: 'Noite' },
  { id: 'hipercalorico', name: 'Hipercalórico', category: 'Básicos', color: '#EF4444', defaultDose: '120g', defaultTime: 'Lanche' },
  // Performance
  { id: 'caffeine', name: 'Cafeína', category: 'Performance', color: '#F59E0B', defaultDose: '200mg', defaultTime: 'Pré-treino' },
  { id: 'preworkout', name: 'Pré-treino', category: 'Performance', color: '#EF4444', defaultDose: '10g', defaultTime: 'Pré-treino' },
  { id: 'beta_alanine', name: 'Beta-Alanina', category: 'Performance', color: '#EC4899', defaultDose: '3g', defaultTime: 'Pré-treino' },
  { id: 'electrolytes', name: 'Eletrólitos', category: 'Performance', color: '#38BDF8', defaultDose: '1 sachê', defaultTime: 'Intra-treino' },
  // Saúde
  { id: 'omega3', name: 'Ômega-3', category: 'Saúde', color: '#38BDF8', defaultDose: '2 cáps', defaultTime: 'Almoço' },
  { id: 'multivitamin', name: 'Multivitamínico', category: 'Saúde', color: '#10B981', defaultDose: '1 cáps', defaultTime: 'Manhã' },
  { id: 'vitamin_d', name: 'Vitamina D3', category: 'Saúde', color: '#FACC15', defaultDose: '2000 UI', defaultTime: 'Manhã' },
  { id: 'magnesium', name: 'Magnésio', category: 'Saúde', color: '#8B5CF6', defaultDose: '300mg', defaultTime: 'Noite' },
  { id: 'glutamine', name: 'Glutamina', category: 'Saúde', color: '#06B6D4', defaultDose: '5g', defaultTime: 'Manhã' },
  { id: 'melatonin', name: 'Melatonina', category: 'Saúde', color: '#6366F1', defaultDose: '0,21mg', defaultTime: 'Antes de dormir' }
];

export const STORAGE_KEY = 'axion_v69_state';

export const MIN_WATER_GOAL_ML = 250;

export const MAX_WATER_GOAL_ML = 7000;

export const MIN_CALORIE_GOAL = 800;

export const MAX_CALORIE_GOAL = 8000;

export const MIN_MEAL_KCAL = 5;

export const MAX_MEAL_KCAL = 5000;

export const MIN_WEIGHT_KG = 25;

export const MAX_WEIGHT_KG = 350;

export const MIN_AGE = 5;

export const MAX_AGE = 120;

export const MIN_HEIGHT_CM = 50;

export const MAX_HEIGHT_CM = 250;

export const MIN_REST_SEC = 5;

export const MAX_REST_SEC = 900;

export const MIN_REMINDER_MIN = 5;

export const MAX_REMINDER_MIN = 360;

export const MIN_DRINK_ML = 25;

export const MAX_DRINK_ML = 5000;

export const METABOLISM_RATE_OPTIONS = [
  { id: 'slow', label: 'Lento', desc: 'Gasto menor (-15%)', factor: 0.85 },
  { id: 'normal', label: 'Normal', desc: 'Padrão médio', factor: 1.0 },
  { id: 'fast', label: 'Acelerado', desc: 'Gasto maior (+5%)', factor: 1.05 }
];

export const WORKOUT_FREQUENCY_OPTIONS = [
  { id: 'low', label: '0–2x na semana', desc: 'Leve / ocasional', multiplier: 1.38 },
  { id: 'moderate', label: '3–4x na semana', desc: 'Musculação regular', multiplier: 1.58 },
  { id: 'high', label: '5–6x na semana', desc: 'Treino intenso', multiplier: 1.72 },
  { id: 'athlete', label: 'Todo dia', desc: 'Alta demanda', multiplier: 1.85 }
];

export const CARDIO_FREQUENCY_OPTIONS = [
  { id: 'none', label: 'Sem cárdio', desc: 'Nenhuma sessão', extraKcal: 0 },
  { id: 'light', label: 'Leve (1–2x)', desc: 'Caminhada / leve', extraKcal: 120 },
  { id: 'moderate', label: 'Moderado (3–4x)', desc: '20–30 min por sessão', extraKcal: 240 },
  { id: 'intense', label: 'Frequente (5x+)', desc: 'Corrida / HIIT', extraKcal: 380 }
];

export const CALORIE_PHASES = [
  {
    id: 'cutting',
    label: 'Cutting',
    shortDesc: 'Déficit',
    badgeClass: 'bg-sky-500/15 text-sky-300 border-sky-500/35',
    activeBtnClass: 'bg-sky-300 text-zinc-950 border-sky-200 shadow-sm'
  },
  {
    id: 'maintenance',
    label: 'Manutenção',
    shortDesc: 'Equilíbrio',
    badgeClass: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35',
    activeBtnClass: 'bg-emerald-300 text-zinc-950 border-emerald-200 shadow-sm'
  },
  {
    id: 'bulking',
    label: 'Bulking',
    shortDesc: 'Superávit',
    badgeClass: 'bg-orange-500/15 text-orange-300 border-orange-500/35',
    activeBtnClass: 'bg-amber-300 text-zinc-950 border-amber-200 shadow-sm'
  }
];

export const AMBIENT_SOUNDS = [
  {
    id: 'white',
    name: 'Ruído Branco',
    desc: 'Frequência uniforme suave para bloquear ruídos do ambiente',
    icon: 'wind'
  },
  {
    id: 'pink',
    name: 'Ruído Rosa',
    desc: 'Graves mais equilibrados, ideal para foco e descanso mental',
    icon: 'moon'
  },
  {
    id: 'brown',
    name: 'Ruído Marrom',
    desc: 'Grave profundo e acolhedor, próximo a trovão distante ou cachoeira',
    icon: 'waves'
  },
  {
    id: 'rain',
    name: 'Chuva Suave',
    desc: 'Gotas contínuas e leves para relaxamento',
    icon: 'rain'
  }
];

export const DRINK_ICONS = [
  { id: 'water', label: 'Água' },
  { id: 'bottle', label: 'Garrafa' },
  { id: 'coconut', label: 'Coco' },
  { id: 'ice', label: 'Gelada' },
  { id: 'coffee', label: 'Café' },
  { id: 'tea', label: 'Chá' },
  { id: 'milk', label: 'Leite' },
  { id: 'shake', label: 'Shake' },
  { id: 'juice', label: 'Suco' },
  { id: 'grape', label: 'Uva' },
  { id: 'smoothie', label: 'Vitamina' },
  { id: 'soda', label: 'Refri' },
  { id: 'energy', label: 'Energético' },
  { id: 'sports', label: 'Isotônico' },
  { id: 'soup', label: 'Caldo' }
];

export const DRINK_COLOR_PALETTE = [
  { hex: '#38BDF8', name: 'Água Pura' },
  { hex: '#0284C7', name: 'Água Mineral' },
  { hex: '#3B82F6', name: 'Isotônico Azul' },
  { hex: '#2DD4BF', name: 'Hortelã / Menta' },
  { hex: '#22C55E', name: 'Limão / Chá Verde' },
  { hex: '#A3E635', name: 'Lima / Citrus' },
  { hex: '#FACC15', name: 'Abacaxi / Guaraná Claro' },
  { hex: '#E2A646', name: 'Dourado' },
  { hex: '#F5101F', name: 'Crimson' },
  { hex: '#FB923C', name: 'Laranja / Tangerina' },
  { hex: '#EF4444', name: 'Morango / Frutas Vermelhas' },
  { hex: '#7F1D1D', name: 'Cola / Vinho' },
  { hex: '#92400E', name: 'Café / Cacau' },
  { hex: '#D97706', name: 'Café com Leite / Caramelo' },
  { hex: '#A855F7', name: 'Uva / Açaí' },
  { hex: '#EC4899', name: 'Framboesa / Pitaya' },
  { hex: '#94A3B8', name: 'Água com Gás / Coco' }
];

export const MEAL_ICONS = [
  { id: 'meal', label: 'Prato' },
  { id: 'eggcoffee', label: 'Ovos e café' },
  { id: 'breadcoffee', label: 'Pão e café' },
  { id: 'yogurtfruit', label: 'Iogurte e fruta' },
  { id: 'protein', label: 'Ovo' },
  { id: 'eggfried', label: 'Ovo frito' },
  { id: 'coffee', label: 'Café' },
  { id: 'milk', label: 'Leite' },
  { id: 'croissant', label: 'Croissant' },
  { id: 'sandwich', label: 'Sanduíche' },
  { id: 'salad', label: 'Salada' },
  { id: 'soup', label: 'Sopa' },
  { id: 'pot', label: 'Panela' },
  { id: 'beef', label: 'Carne' },
  { id: 'drumstick', label: 'Frango' },
  { id: 'fish', label: 'Peixe' },
  { id: 'bean', label: 'Feijão' },
  { id: 'wheat', label: 'Grãos' },
  { id: 'carrot', label: 'Legumes' },
  { id: 'vegan', label: 'Vegetais' },
  { id: 'fruit', label: 'Maçã' },
  { id: 'banana', label: 'Banana' },
  { id: 'cherry', label: 'Frutas vermelhas' },
  { id: 'grape', label: 'Uva' },
  { id: 'citrus', label: 'Cítricos' },
  { id: 'nut', label: 'Castanhas' },
  { id: 'snack', label: 'Biscoito' },
  { id: 'pizza', label: 'Pizza' },
  { id: 'popcorn', label: 'Pipoca' },
  { id: 'cake', label: 'Bolo' },
  { id: 'donut', label: 'Rosquinha' },
  { id: 'candy', label: 'Doce' },
  { id: 'cupsoda', label: 'Bebida' },
  { id: 'chef', label: 'Receita' }
];

export { COMMON_FOODS_100G } from './foods.js';

export const MEAL_COLOR_PALETTE = [
  { hex: '#FB923C', name: 'Laranja Energia' },
  { hex: '#E2A646', name: 'Dourado' },
  { hex: '#F5101F', name: 'Crimson' },
  { hex: '#FACC15', name: 'Amarelo Carbo' },
  { hex: '#22C55E', name: 'Verde Salada' },
  { hex: '#10B981', name: 'Esmeralda Fit' },
  { hex: '#2DD4BF', name: 'Turquesa Leve' },
  { hex: '#38BDF8', name: 'Azul Hidra' },
  { hex: '#818CF8', name: 'Índigo Noturno' },
  { hex: '#A855F7', name: 'Roxo Açaí' },
  { hex: '#F43F5E', name: 'Framboesa' },
  { hex: '#EF4444', name: 'Vermelho Proteína' },
  { hex: '#D97706', name: 'Caramelo / Aveia' }
];


export const DEFAULT_DRINK_PRESETS = [
  { id: 'pr-1', name: 'Copo d’água', amountMl: 200, icon: 'water', color: '#38BDF8', favorite: true },
  { id: 'pr-2', name: 'Copo d’água', amountMl: 250, icon: 'water', color: '#0284C7', favorite: true },
  { id: 'pr-3', name: 'Garrafa', amountMl: 500, icon: 'bottle', color: '#2DD4BF', favorite: false },
  { id: 'pr-4', name: 'Café', amountMl: 150, icon: 'coffee', color: '#92400E', favorite: false },
  { id: 'pr-5', name: 'Refrigerante', amountMl: 350, icon: 'soda', color: '#7F1D1D', favorite: false },
  { id: 'pr-6', name: 'Garrafa Grande', amountMl: 750, icon: 'bottle', color: '#22C55E', favorite: false }
];

export const DEFAULT_REST_PRESETS = [45, 60, 90, 120];

export const REMINDER_FIXED_INTERVALS = [30, 45, 60, 90, 120];

export const SELFCARE_CATEGORIES = [
  {
    id: 'skincare',
    label: 'Skincare',
    badge: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
    dot: 'bg-sky-400'
  },
  {
    id: 'capilar',
    label: 'Capilar',
    badge: 'bg-violet-500/15 text-violet-300 border-violet-500/30',
    dot: 'bg-violet-400'
  },
  {
    id: 'corporal',
    label: 'Corporal',
    badge: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
    dot: 'bg-amber-400'
  },
  {
    id: 'geral',
    label: 'Geral',
    badge: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
    dot: 'bg-emerald-400'
  }
];

export const SELFCARE_PERIODS = [
  { id: 'morning', label: 'Manhã' },
  { id: 'night', label: 'Noite' }
];

// Símbolos de produto. Cada um vale para uma ou mais categorias (ver SELFCARE_CATEGORIES);
// 'other' aparece em todas. Os ids antigos (sunscreen, moisturizer, serum, cleanser, hair, other)
// continuam válidos para não perder o ícone dos produtos já cadastrados. `legacy` = não é mais
// oferecido no seletor, mas segue funcionando se o produto já usa esse símbolo.
const PT_SKIN = 'text-sky-300 bg-sky-500/15 border-sky-500/35';
const PT_HAIR = 'text-violet-300 bg-violet-500/15 border-violet-500/35';
const PT_BODY = 'text-amber-300 bg-amber-500/15 border-amber-500/35';
const PT_GENERAL = 'text-emerald-300 bg-emerald-500/15 border-emerald-500/35';
const PT_OTHER = 'text-zinc-300 bg-zinc-800/80 border-zinc-700';

export const SELFCARE_PRODUCT_TYPES = [
  // Skincare
  { id: 'sunscreen', label: 'Protetor solar', badge: 'text-amber-300 bg-amber-500/15 border-amber-500/35', categories: ['skincare', 'corporal'] },
  { id: 'moisturizer', label: 'Hidratante', badge: 'text-sky-300 bg-sky-500/15 border-sky-500/35', categories: ['skincare', 'corporal'] },
  { id: 'serum', label: 'Sérum', badge: 'text-emerald-300 bg-emerald-500/15 border-emerald-500/35', categories: ['skincare'] },
  { id: 'cleanser', label: 'Limpeza', badge: 'text-cyan-300 bg-cyan-500/15 border-cyan-500/35', categories: ['skincare'] },
  { id: 'toner', label: 'Tônico', badge: PT_SKIN, categories: ['skincare'] },
  { id: 'face_mask', label: 'Máscara facial', badge: PT_SKIN, categories: ['skincare'] },
  { id: 'eye_care', label: 'Área dos olhos', badge: PT_SKIN, categories: ['skincare'] },
  { id: 'lip_care', label: 'Lábios', badge: PT_SKIN, categories: ['skincare'] },
  { id: 'exfoliant', label: 'Esfoliante', badge: PT_SKIN, categories: ['skincare', 'corporal'] },
  // Capilar
  { id: 'shampoo', label: 'Shampoo', badge: PT_HAIR, categories: ['capilar'] },
  { id: 'conditioner', label: 'Condicionador', badge: PT_HAIR, categories: ['capilar'] },
  { id: 'hair_mask', label: 'Máscara capilar', badge: PT_HAIR, categories: ['capilar'] },
  { id: 'leave_in', label: 'Leave-in', badge: PT_HAIR, categories: ['capilar'] },
  { id: 'hair_oil', label: 'Óleo capilar', badge: PT_HAIR, categories: ['capilar'] },
  { id: 'styling', label: 'Finalizador', badge: PT_HAIR, categories: ['capilar'] },
  { id: 'hair_loss', label: 'Anti-queda', badge: PT_HAIR, categories: ['capilar'] },
  { id: 'hair', label: 'Capilar', badge: 'text-violet-300 bg-violet-500/15 border-violet-500/35', categories: ['capilar'], legacy: true },
  // Corporal
  { id: 'body_wash', label: 'Sabonete', badge: PT_BODY, categories: ['corporal'] },
  { id: 'deodorant', label: 'Desodorante', badge: PT_BODY, categories: ['corporal'] },
  { id: 'perfume', label: 'Perfume', badge: PT_BODY, categories: ['corporal'] },
  { id: 'hand_foot', label: 'Mãos e pés', badge: PT_BODY, categories: ['corporal'] },
  // Geral
  { id: 'toothpaste', label: 'Creme dental', badge: PT_GENERAL, categories: ['geral'] },
  { id: 'mouthwash', label: 'Enxaguante', badge: PT_GENERAL, categories: ['geral'] },
  { id: 'floss', label: 'Fio dental', badge: PT_GENERAL, categories: ['geral'] },
  { id: 'shave', label: 'Barbear', badge: PT_GENERAL, categories: ['geral'] },
  // Todas as categorias
  { id: 'other', label: 'Outro', badge: PT_OTHER, categories: [] }
];

export const getSelfCareProductType = (id) =>
  SELFCARE_PRODUCT_TYPES.find((t) => t.id === id) ||
  SELFCARE_PRODUCT_TYPES.find((t) => t.id === 'other');

// Símbolos oferecidos para uma categoria ('other' sempre por último). Se o produto já usa um símbolo
// que não pertence à lista (dado antigo), ele é incluído para continuar visível e selecionado.
export const getSelfCareProductTypesForCategory = (categoryId, currentId = '') => {
  const list = SELFCARE_PRODUCT_TYPES.filter(
    (t) => !t.legacy && t.id !== 'other' && t.categories.includes(categoryId)
  );
  const other = SELFCARE_PRODUCT_TYPES.find((t) => t.id === 'other');
  const current = currentId ? SELFCARE_PRODUCT_TYPES.find((t) => t.id === currentId) : null;
  if (current && current.id !== 'other' && !list.some((t) => t.id === current.id)) list.push(current);
  return [...list, other];
};

// Cuidados pessoais recorrentes (cabelo, barba, sobrancelha...): intervalo em dias desde a última vez.
export const SELFCARE_GROOM_PRESETS = [
  { id: 'hair', label: 'Cortar cabelo', intervalDays: 21 },
  { id: 'beard', label: 'Fazer a barba', intervalDays: 3 },
  { id: 'eyebrow', label: 'Sobrancelha', intervalDays: 14 },
  { id: 'nails', label: 'Cortar as unhas', intervalDays: 10 },
  { id: 'waxing', label: 'Depilação', intervalDays: 15 },
  { id: 'other', label: 'Outro', intervalDays: 30 }
];

export const SELFCARE_GROOM_MAX_ITEMS = 40;

// Faixa própria dos lembretes de cuidados pessoais: 994000-994999 (5 ids por item: vencimento, dia anterior e 3 avisos de atraso).
// Fica fora de 995000+BILL_REMINDER_MAX, 996500 (refeição livre) e 997000-1006999 (rotinas), que são limpos por seus próprios syncs.
export const SELFCARE_GROOM_NOTIF_BASE_ID = 994000;
export const SELFCARE_GROOM_NOTIF_RANGE = 1000;

export const BIRTHDAY_NOTIF_ID = 998100;

export const SELFCARE_NOTIF_BASE_ID = 997000;

// Avisos "vence amanhã" de contas e assinaturas (até BILL_REMINDER_MAX ids a partir daqui).
export const BILL_REMINDER_NOTIF_BASE_ID = 995000;

export const WORKOUT_ROUTINE_CATEGORIES = [
  {
    id: 'gym',
    label: 'Academia',
    badgeClass: 'bg-sky-500/15 border-sky-500/35 text-sky-300',
    activeBtnClass: 'bg-sky-400 text-zinc-950 border-sky-300'
  },
  {
    id: 'calisthenics',
    label: 'Calistenia',
    badgeClass: 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300',
    activeBtnClass: 'bg-emerald-400 text-zinc-950 border-emerald-300'
  },
  {
    id: 'hybrid',
    label: 'Híbrido',
    badgeClass: 'bg-violet-500/15 border-violet-500/35 text-violet-300',
    activeBtnClass: 'bg-violet-400 text-zinc-950 border-violet-300'
  }
];

export const DAYS_SHORT = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

export const MONTHS_PT = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
];

export const AVATAR_GRADIENTS = [
  'from-emerald-500 to-teal-700',
  'from-sky-500 to-indigo-700',
  'from-amber-500 to-orange-700',
  'from-rose-500 to-pink-700',
  'from-violet-500 to-purple-700'
];
