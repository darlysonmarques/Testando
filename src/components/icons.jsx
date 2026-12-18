import { Apple, Banana, Bean, Beef, Cake, Candy, Carrot, ChefHat, Cherry, Citrus, CloudRain, Coffee, Cookie, CookingPot, Croissant, CupSoda, Donut, Drama, Droplet, Droplets, Drumstick, Dumbbell, Egg, EggFried, Eye, Fish, FlaskConical, Flower2, GlassWater, Grape, Hand, Heart, Leaf, Milk, Moon, Nut, Package, Pipette, Pizza, Popcorn, Salad, Sandwich, Scissors, ShieldCheck, ShowerHead, Smile, Snowflake, Soup, Sparkles, SprayCan, Sprout, Sun, Utensils, Vegan, Waves, Wheat, Wind, Zap } from 'lucide-react';

export const FinanceCategoryIcon = ({ categoryId = 'essencial', className = 'w-3.5 h-3.5' }) => {
  if (categoryId === 'rotina') {
    return <Sparkles className={className} />;
  }
  if (categoryId === 'objetivo') {
    return <Zap className={className} />;
  }
  return <ShieldCheck className={className} />;
};

export const SubscriptionBrandBadge = ({ presetId = 'custom', name = '', color = '#10B981', size = 'md' }) => {
  const dim = size === 'sm' ? 'w-7 h-7 rounded-xl' : 'w-9 h-9 rounded-2xl';
  const iconCls = size === 'sm' ? 'w-3.5 h-3.5' : 'w-4 h-4';
  const accent = color || '#10B981';

  const renderGlyph = () => {
    switch (presetId) {
      case 'netflix':
        return (
          <svg viewBox="0 0 24 24" className={iconCls} fill="none">
            <path d="M6.5 20V4h3.1l4.8 11.4V4h3.1v16h-3.1L9.6 8.6V20H6.5z" fill={accent} />
          </svg>
        );
      case 'prime':
        return (
          <svg viewBox="0 0 24 24" className={iconCls} fill="none" stroke={accent} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M4 14c4.5 3.5 11.5 3.5 16 0" />
            <path d="M16.5 12.8l3.5 1.2-1.2 3.2" />
            <path d="M9.5 10V6.5l3.5 2-3.5 2z" fill={accent} stroke="none" />
          </svg>
        );
      case 'disney':
        return (
          <svg viewBox="0 0 24 24" className={iconCls} fill="none" stroke={accent} strokeWidth="2.2" strokeLinecap="round">
            <path d="M4 15c2.5-5 10.5-6.5 14-2" />
            <path d="M18 7v5M15.5 9.5h5" />
          </svg>
        );
      case 'max':
        return (
          <svg viewBox="0 0 24 24" className={iconCls} fill="none">
            <circle cx="12" cy="12" r="7" stroke={accent} strokeWidth="2.2" />
            <circle cx="12" cy="12" r="2.6" fill={accent} />
          </svg>
        );
      case 'globoplay':
        return (
          <svg viewBox="0 0 24 24" className={iconCls} fill="none">
            <rect x="4" y="5" width="16" height="14" rx="4" stroke={accent} strokeWidth="2" />
            <path d="M10 9.2l5.2 2.8-5.2 2.8V9.2z" fill={accent} />
          </svg>
        );
      case 'youtube':
        return (
          <svg viewBox="0 0 24 24" className={iconCls} fill="none">
            <rect x="3" y="6" width="18" height="12" rx="3.5" fill={accent} />
            <path d="M10.2 9.4l4.8 2.6-4.8 2.6V9.4z" fill="rgb(var(--c-fundo-oled, 9 9 11))" />
          </svg>
        );
      case 'crunchyroll':
        return (
          <svg viewBox="0 0 24 24" className={iconCls} fill="none">
            <circle cx="12" cy="12" r="8" stroke={accent} strokeWidth="2.2" />
            <path d="M14.8 8.5a4.5 4.5 0 1 0 1.7 5.2 2.6 2.6 0 1 1-1.7-5.2z" fill={accent} />
          </svg>
        );
      case 'spotify':
        return (
          <svg viewBox="0 0 24 24" className={iconCls} fill="none" stroke={accent} strokeWidth="2.1" strokeLinecap="round">
            <path d="M5.5 9.5c4.2-1.2 9.4-.9 13 1" />
            <path d="M6.8 13c3.4-.9 7.6-.6 10.6.9" />
            <path d="M8.2 16.3c2.5-.6 5.6-.4 8 .7" />
          </svg>
        );
      case 'apple_music':
        return (
          <svg viewBox="0 0 24 24" className={iconCls} fill="none" stroke={accent} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M9 17V7l9-2v10" />
            <circle cx="7" cy="17.5" r="2.2" fill={accent} />
            <circle cx="16" cy="15.5" r="2.2" fill={accent} />
          </svg>
        );
      case 'deezer':
        return (
          <svg viewBox="0 0 24 24" className={iconCls} fill={accent}>
            <rect x="4" y="14" width="3" height="5" rx="1" />
            <rect x="8.5" y="11" width="3" height="8" rx="1" />
            <rect x="13" y="8" width="3" height="11" rx="1" />
            <rect x="17.5" y="5" width="3" height="14" rx="1" />
          </svg>
        );
      case 'google_one':
        return (
          <svg viewBox="0 0 24 24" className={iconCls} fill="none" stroke={accent} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
            <path d="M9 8.5L13 5v14" />
            <path d="M9.5 19h7" />
          </svg>
        );
      case 'icloud':
        return (
          <svg viewBox="0 0 24 24" className={iconCls} fill="none" stroke={accent} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M7 18h10a4 4 0 0 0 .8-7.9A5.5 5.5 0 0 0 7.2 8.7 3.8 3.8 0 0 0 7 18z" />
          </svg>
        );
      case 'chatgpt':
        return (
          <svg viewBox="0 0 24 24" className={iconCls} fill="none" stroke={accent} strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
            <polygon points="12 3 19.5 7.3 19.5 16.7 12 21 4.5 16.7 4.5 7.3" />
            <circle cx="12" cy="12" r="2.6" fill={accent} />
          </svg>
        );
      case 'gemini':
        return (
          <svg viewBox="0 0 24 24" className={iconCls} fill={accent}>
            <path d="M12 3c1.2 4.6 4.4 7.8 9 9-4.6 1.2-7.8 4.4-9 9-1.2-4.6-4.4-7.8-9-9 4.6-1.2 7.8-4.4 9-9z" />
          </svg>
        );
      case 'canva':
        return (
          <svg viewBox="0 0 24 24" className={iconCls} fill="none" stroke={accent} strokeWidth="2.4" strokeLinecap="round">
            <path d="M16.5 8.2a6 6 0 1 0 0 7.6" />
          </svg>
        );
      case 'gamepass':
        return (
          <svg viewBox="0 0 24 24" className={iconCls} fill="none" stroke={accent} strokeWidth="2" strokeLinecap="round">
            <circle cx="12" cy="12" r="8" />
            <path d="M8.5 8.5c2.2 1.8 4.8 4.5 7 7M15.5 8.5c-2.2 1.8-4.8 4.5-7 7" />
          </svg>
        );
      case 'psplus':
        return (
          <svg viewBox="0 0 24 24" className={iconCls} fill="none" stroke={accent} strokeWidth="2.6" strokeLinecap="round">
            <path d="M12 5v14M5 12h14" />
          </svg>
        );
      case 'nintendo':
        return (
          <svg viewBox="0 0 24 24" className={iconCls} fill="none" stroke={accent} strokeWidth="2">
            <rect x="4.5" y="5" width="6.5" height="14" rx="2.5" />
            <rect x="13" y="5" width="6.5" height="14" rx="2.5" fill={accent} />
            <circle cx="7.7" cy="9.5" r="1" fill={accent} />
          </svg>
        );
      case 'academia':
        return (
          <svg viewBox="0 0 24 24" className={iconCls} fill="none" stroke={accent} strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
            <path d="M6.5 9v6M17.5 9v6M4 10.5v3M20 10.5v3M6.5 12h11" />
          </svg>
        );
      case 'internet':
        return (
          <svg viewBox="0 0 24 24" className={iconCls} fill="none" stroke={accent} strokeWidth="2.1" strokeLinecap="round">
            <path d="M4.5 9.5a11 11 0 0 1 15 0" />
            <path d="M7.8 13a6.5 6.5 0 0 1 8.4 0" />
            <circle cx="12" cy="17" r="1.4" fill={accent} stroke="none" />
          </svg>
        );
      case 'celular':
        return (
          <svg viewBox="0 0 24 24" className={iconCls} fill={accent}>
            <rect x="5" y="15" width="2.8" height="4" rx="1" />
            <rect x="9.5" y="12" width="2.8" height="7" rx="1" />
            <rect x="14" y="8.5" width="2.8" height="10.5" rx="1" />
            <rect x="18.5" y="5" width="2.8" height="14" rx="1" />
          </svg>
        );
      case 'ifood':
        return (
          <svg viewBox="0 0 24 24" className={iconCls} fill="none" stroke={accent} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M5 13c2.5 3.5 11.5 3.5 14 0" />
            <path d="M16 12l3 1-1.3 2.8" />
          </svg>
        );
      case 'meli':
        return (
          <svg viewBox="0 0 24 24" className={iconCls} fill="none" stroke={accent} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M4.5 16V8l4 4.5L12.5 8v8" />
            <path d="M17.5 9.5v5M15 12h5" />
          </svg>
        );
      default: {
        const letter = (String(name || 'A').trim()[0] || 'A').toUpperCase();
        return (
          <span className="text-xs font-extrabold leading-none" style={{ color: accent }}>
            {letter}
          </span>
        );
      }
    }
  };

  return (
    <div
      className={dim + ' border flex items-center justify-center shrink-0'}
      style={{
        backgroundColor: accent + '1C',
        borderColor: accent + '4D'
      }}
    >
      {renderGlyph()}
    </div>
  );
};


export const SupplementBrandBadge = ({ presetId = 'custom', name = '', color = '#10B981', size = 'md' }) => {
  const dim = size === 'sm' ? 'w-7 h-7 rounded-xl' : 'w-9 h-9 rounded-2xl';
  const iconCls = size === 'sm' ? 'w-3.5 h-3.5' : 'w-4 h-4';
  const accent = color || '#10B981';

  const renderGlyph = () => {
    switch (presetId) {
      case 'whey':
      case 'albumina':
      case 'caseina':
      case 'hipercalorico':
        // Pote / Scoop de proteína
        return (
          <svg viewBox="0 0 24 24" className={iconCls} fill="none" stroke={accent} strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
            <rect x="6" y="7" width="12" height="13" rx="2.5" />
            <path d="M8 4h8v3H8z" />
            <path d="M9.5 13.5h5" />
          </svg>
        );
      case 'creatine':
      case 'beta_alanine':
      case 'glutamine':
        // Scoop / Dosador
        return (
          <svg viewBox="0 0 24 24" className={iconCls} fill="none" stroke={accent} strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
            <path d="M4 13h9a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4z" />
            <path d="M13 13l7-4" />
            <path d="M7 9.5c1-1 2.5-1 3.5 0" />
          </svg>
        );
      case 'caffeine':
      case 'preworkout':
        // Raio de energia
        return (
          <svg viewBox="0 0 24 24" className={iconCls} fill="none" stroke={accent} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M13 3L5 14h6l-1 7 9-11h-6l0-7z" />
          </svg>
        );
      case 'omega3':
      case 'vitamin_d':
        // Gota / Cápsula oleosa
        return (
          <svg viewBox="0 0 24 24" className={iconCls} fill="none" stroke={accent} strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 3.5c3.5 4.2 6 7.1 6 10.2a6 6 0 1 1-12 0c0-3.1 2.5-6 6-10.2z" />
          </svg>
        );
      case 'multivitamin':
      case 'magnesium':
        // Cápsula / Comprimido
        return (
          <svg viewBox="0 0 24 24" className={iconCls} fill="none" stroke={accent} strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
            <rect x="5" y="8" width="14" height="8" rx="4" transform="rotate(-35 12 12)" />
            <path d="M9.5 9.5l5 5" />
          </svg>
        );
      case 'electrolytes':
        // Hidratação + pulso
        return (
          <svg viewBox="0 0 24 24" className={iconCls} fill="none" stroke={accent} strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 3.5c3.5 4.2 6 7.1 6 10.2a6 6 0 1 1-12 0c0-3.1 2.5-6 6-10.2z" />
            <path d="M9.5 14h2l1-2 1 3.5 1-1.5h1" />
          </svg>
        );
      case 'melatonin':
        // Lua crescente
        return (
          <svg viewBox="0 0 24 24" className={iconCls} fill="none" stroke={accent} strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
            <path d="M19 14.5A7.5 7.5 0 0 1 9.5 5a7.5 7.5 0 1 0 9.5 9.5z" />
          </svg>
        );
      default: {
        const letter = (String(name || 'S').trim()[0] || 'S').toUpperCase();
        return (
          <span className="text-xs font-extrabold leading-none" style={{ color: accent }}>
            {letter}
          </span>
        );
      }
    }
  };

  return (
    <div
      className={dim + ' border flex items-center justify-center shrink-0'}
      style={{
        backgroundColor: accent + '1C',
        borderColor: accent + '4D'
      }}
    >
      {renderGlyph()}
    </div>
  );
};

export const PriorityEmblemIcon = ({ priority = 'medium', size = 64 }) => {
  const palette = {
    high: {
      outer: '#EF4444',
      innerTop: '#F87171',
      innerBottom: '#B91C1C',
      glow: 'rgba(239, 68, 68, 0.38)'
    },
    medium: {
      outer: '#F59E0B',
      innerTop: '#FBBF24',
      innerBottom: '#D97706',
      glow: 'rgba(245, 158, 11, 0.38)'
    },
    low: {
      outer: '#22C55E',
      innerTop: '#4ADE80',
      innerBottom: '#15803D',
      glow: 'rgba(34, 197, 94, 0.38)'
    }
  }[priority] || {
    outer: '#F59E0B',
    innerTop: '#FBBF24',
    innerBottom: '#D97706',
    glow: 'rgba(245, 158, 11, 0.38)'
  };

  const gradId = `prioGrad_${priority}`;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      style={{ filter: `drop-shadow(0 0 14px ${palette.glow})` }}
    >
      <defs>
        <linearGradient id={gradId} x1="60" y1="12" x2="60" y2="108" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={palette.innerTop} />
          <stop offset="100%" stopColor={palette.innerBottom} />
        </linearGradient>
      </defs>
      <circle cx="60" cy="60" r="52" fill={`url(#${gradId})`} stroke={palette.outer} strokeWidth="6" />
      <rect x="53" y="29" width="14" height="40" rx="7" fill="#FFFFFF" />
      <circle cx="60" cy="83" r="7.5" fill="#FFFFFF" />
      <rect x="24" y="45" width="16" height="6.5" rx="3.25" transform="rotate(24 24 45)" fill="#FFFFFF" fillOpacity="0.92" />
      <rect x="22" y="65" width="16" height="6.5" rx="3.25" transform="rotate(-14 22 65)" fill="#FFFFFF" fillOpacity="0.92" />
      <rect x="96" y="45" width="16" height="6.5" rx="3.25" transform="rotate(156 96 45)" fill="#FFFFFF" fillOpacity="0.92" />
      <rect x="98" y="65" width="16" height="6.5" rx="3.25" transform="rotate(194 98 65)" fill="#FFFFFF" fillOpacity="0.92" />
    </svg>
  );
};

export const AmbientSoundIcon = ({ iconId, className = 'w-4 h-4' }) => {
  if (iconId === 'pink') return <Moon className={className} />;
  if (iconId === 'brown') return <Waves className={className} />;
  if (iconId === 'rain') return <CloudRain className={className} />;
  return <Wind className={className} />;
};

// Desenhos próprios (a biblioteca de ícones não tem frasco, pote nem bisnaga), no mesmo traço dos demais.
const SvgGlyph = ({ className, children }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
  >
    {children}
  </svg>
);

// Frasco com válvula pump (shampoo).
const BottlePumpIcon = ({ className }) => (
  <SvgGlyph className={className}>
    <path d="M12 6V3h3.5" />
    <path d="M10 6h4" />
    <rect x="6.5" y="9" width="11" height="12" rx="3" />
    <path d="M10 15h4" />
  </SvgGlyph>
);

// Frasco com tampa larga (condicionador).
const BottleCapIcon = ({ className }) => (
  <SvgGlyph className={className}>
    <rect x="8" y="2.5" width="8" height="4" rx="1" />
    <path d="M7 10a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v9a2.5 2.5 0 0 1-2.5 2.5h-5A2.5 2.5 0 0 1 7 19z" />
    <path d="M10 14h4" />
  </SvgGlyph>
);

// Pote de creme (máscara capilar).
const JarIcon = ({ className }) => (
  <SvgGlyph className={className}>
    <rect x="5" y="4" width="14" height="4" rx="1" />
    <path d="M6 8v10a3 3 0 0 0 3 3h6a3 3 0 0 0 3-3V8" />
    <path d="M9 14h6" />
  </SvgGlyph>
);

// Bisnaga (finalizador, creme dental).
const TubeIcon = ({ className }) => (
  <SvgGlyph className={className}>
    <rect x="9" y="2.5" width="6" height="3" rx="0.8" />
    <path d="M7 5.5h10l-1 14a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2z" />
    <path d="M9.5 10.5h5" />
  </SvgGlyph>
);

export const renderSelfCareProductIcon = (iconType, className = 'w-4 h-4') => {
  switch (iconType) {
    case 'sunscreen':
      return <Sun className={className} />;
    case 'moisturizer':
      return <Droplets className={className} />;
    case 'serum':
      return <Pipette className={className} />;
    case 'cleanser':
      return <Waves className={className} />;
    case 'toner':
      return <Droplet className={className} />;
    case 'face_mask':
      return <Drama className={className} />;
    case 'eye_care':
      return <Eye className={className} />;
    case 'lip_care':
      return <Heart className={className} />;
    case 'exfoliant':
      return <Sparkles className={className} />;
    case 'shampoo':
      return <BottlePumpIcon className={className} />;
    case 'conditioner':
      return <BottleCapIcon className={className} />;
    case 'hair_mask':
      return <JarIcon className={className} />;
    case 'leave_in':
      return <SprayCan className={className} />;
    case 'hair_oil':
      return <Droplet className={className} />;
    case 'styling':
      return <TubeIcon className={className} />;
    case 'hair_loss':
      return <Sprout className={className} />;
    case 'hair':
      return <Wind className={className} />;
    case 'body_wash':
      return <ShowerHead className={className} />;
    case 'deodorant':
      return <SprayCan className={className} />;
    case 'perfume':
      return <Flower2 className={className} />;
    case 'hand_foot':
      return <Hand className={className} />;
    case 'toothpaste':
      return <TubeIcon className={className} />;
    case 'mouthwash':
      return <GlassWater className={className} />;
    case 'floss':
      return <Smile className={className} />;
    case 'shave':
      return <Scissors className={className} />;
    default:
      return <Package className={className} />;
  }
};

const DRINK_ICON_COMPONENTS = {
  water: GlassWater,
  bottle: Droplets,
  coconut: Nut,
  ice: Snowflake,
  coffee: Coffee,
  tea: Leaf,
  milk: Milk,
  shake: FlaskConical,
  juice: Citrus,
  grape: Grape,
  smoothie: Banana,
  soda: CupSoda,
  energy: Zap,
  sports: Dumbbell,
  soup: Soup
};

export const DrinkIcon = ({ iconId, className = 'w-5 h-5', color }) => {
  const style = color ? { color } : undefined;
  const Icon = DRINK_ICON_COMPONENTS[iconId] || GlassWater;
  return <Icon className={className} style={style} />;
};

const MEAL_ICON_COMPONENTS = {
  meal: Utensils,
  protein: Egg,
  eggfried: EggFried,
  coffee: Coffee,
  milk: Milk,
  croissant: Croissant,
  sandwich: Sandwich,
  salad: Salad,
  soup: Soup,
  pot: CookingPot,
  beef: Beef,
  drumstick: Drumstick,
  fish: Fish,
  bean: Bean,
  wheat: Wheat,
  carrot: Carrot,
  vegan: Vegan,
  fruit: Apple,
  banana: Banana,
  cherry: Cherry,
  grape: Grape,
  citrus: Citrus,
  nut: Nut,
  snack: Cookie,
  pizza: Pizza,
  popcorn: Popcorn,
  cake: Cake,
  donut: Donut,
  candy: Candy,
  cupsoda: CupSoda,
  chef: ChefHat
};

// Ícones compostos: dois símbolos lado a lado (ex.: ovos + café).
const MEAL_ICON_COMBOS = {
  eggcoffee: [Egg, Coffee],
  breadcoffee: [Croissant, Coffee],
  yogurtfruit: [Milk, Apple]
};

export const MealIcon = ({ iconId, className = 'w-5 h-5', color }) => {
  const style = color ? { color } : undefined;
  const combo = MEAL_ICON_COMBOS[iconId];
  if (combo) {
    const [A, B] = combo;
    return (
      <span className={className + ' relative inline-block'} style={style}>
        <A className="absolute top-0 left-0 w-[66%] h-[66%]" />
        <B className="absolute bottom-0 right-0 w-[66%] h-[66%]" />
      </span>
    );
  }
  const Icon = MEAL_ICON_COMPONENTS[iconId] || Utensils;
  return <Icon className={className} style={style} />;
};

// ============================================================
// CENTRAL DE JOGOS OFFLINE — DAMAS BRASILEIRAS (8x8)
// Isolado em componente interno + ErrorBoundary + SVGs inline
// ============================================================

export const GamepadIcon = ({ className = 'w-4 h-4' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
  >
    <line x1="6" y1="11" x2="10" y2="11" />
    <line x1="8" y1="9" x2="8" y2="13" />
    <line x1="15" y1="12" x2="15.01" y2="12" />
    <line x1="18" y1="10" x2="18.01" y2="10" />
    <path d="M17.32 5H6.68a4 4 0 0 0-3.978 3.59c-.006.052-.01.101-.017.152C2.604 9.416 2 14.456 2 16a3 3 0 0 0 3 3c1 0 1.5-.5 2-1l1.414-1.414A2 2 0 0 1 9.828 16h4.344a2 2 0 0 1 1.414.586L17 18c.5.5 1 1 2 1a3 3 0 0 0 3-3c0-1.545-.604-6.584-.685-7.258-.007-.05-.011-.1-.017-.151A4 4 0 0 0 17.32 5z" />
  </svg>
);

export const CrownIcon = ({ className = 'w-3.5 h-3.5' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="currentColor"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
  >
    <path d="M3 18h18l-2-11-5 4-2-6-2 6-5-4-2 11z" />
  </svg>
);
