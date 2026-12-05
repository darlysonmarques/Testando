import React, { useState, useEffect, useRef } from 'react';
import { registerPlugin } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import {
  Dumbbell,
  Droplets,
  Footprints,
  AlarmClock,
  User,
  Flame,
  Plus,
  Minus,
  Check,
  RotateCcw,
  Bell,
  BellRing,
  Calendar,
  Camera,
  Sparkles,
  Pause,
  Play,
  Trash2,
  ChevronRight,
  ChevronLeft,
  Scale,
  Ruler,
  Clock,
  Zap,
  CheckCircle2,
  Volume2,
  VolumeX,
  Layers,
  Repeat,
  Coffee,
  CupSoda,
  GlassWater,
  Heart,
  Palette,
  Pencil,
  Settings,
  Wind,
  CloudRain,
  Waves,
  Moon,
  Utensils,
  Apple,
  Egg,
  Cookie,
  SlidersHorizontal,
  Trophy,
  Star,
  ChevronDown,
  X,
  History,
  ShieldCheck,
  ExternalLink,
  Share2,
  Wallet,
  ArrowUpRight,
  ArrowDownRight,
  Eye,
  EyeOff,
  CheckSquare,
  ListChecks,
  Search,
  AlertTriangle,
  AlertCircle,
  Bookmark,
  HelpCircle,
} from 'lucide-react';

const FinanceCategoryIcon = ({ categoryId = 'essencial', className = 'w-3.5 h-3.5' }) => {
  if (categoryId === 'rotina') {
    return <Sparkles className={className} />;
  }
  if (categoryId === 'objetivo') {
    return <Zap className={className} />;
  }
  return <ShieldCheck className={className} />;
};

const SUBSCRIPTION_CATEGORIES = [
  'Streaming',
  'Música',
  'Nuvem & IA',
  'Jogos',
  'Dia a Dia',
  'Personalizada'
];

const SUBSCRIPTION_CUSTOM_COLORS = [
  '#10B981',
  '#3B82F6',
  '#8B5CF6',
  '#F59E0B',
  '#EF4444',
  '#EC4899'
];

const SUBSCRIPTION_PRESETS = [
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

const SubscriptionBrandBadge = ({ presetId = 'custom', name = '', color = '#10B981', size = 'md' }) => {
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
            <path d="M10.2 9.4l4.8 2.6-4.8 2.6V9.4z" fill="#09090B" />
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


const PriorityEmblemIcon = ({ priority = 'medium', size = 64 }) => {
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

const NativeAlarm = registerPlugin('NativeAlarm');
const STORAGE_KEY = 'apexpulse_v69_state';

const MIN_WATER_GOAL_ML = 250;
const MAX_WATER_GOAL_ML = 7000;
const MIN_CALORIE_GOAL = 800;
const MAX_CALORIE_GOAL = 8000;
const MIN_MEAL_KCAL = 5;
const MAX_MEAL_KCAL = 5000;
const MIN_WEIGHT_KG = 25;
const MAX_WEIGHT_KG = 350;
const MIN_AGE = 5;
const MAX_AGE = 120;
const MIN_HEIGHT_CM = 50;
const MAX_HEIGHT_CM = 250;
const MIN_REST_SEC = 5;
const MAX_REST_SEC = 900;
const MIN_REMINDER_MIN = 5;
const MAX_REMINDER_MIN = 360;
const MIN_DRINK_ML = 25;
const MAX_DRINK_ML = 5000;

const METABOLISM_RATE_OPTIONS = [
  { id: 'slow', label: 'Lento', desc: 'Gasto menor (-15%)', factor: 0.85 },
  { id: 'normal', label: 'Normal', desc: 'Padrão médio', factor: 1.0 },
  { id: 'fast', label: 'Acelerado', desc: 'Gasto maior (+5%)', factor: 1.05 }
];

const WORKOUT_FREQUENCY_OPTIONS = [
  { id: 'low', label: '0–2x na semana', desc: 'Leve / ocasional', multiplier: 1.38 },
  { id: 'moderate', label: '3–4x na semana', desc: 'Musculação regular', multiplier: 1.58 },
  { id: 'high', label: '5–6x na semana', desc: 'Treino intenso', multiplier: 1.72 },
  { id: 'athlete', label: 'Todo dia', desc: 'Alta demanda', multiplier: 1.85 }
];

const CARDIO_FREQUENCY_OPTIONS = [
  { id: 'none', label: 'Sem cárdio', desc: 'Nenhuma sessão', extraKcal: 0 },
  { id: 'light', label: 'Leve (1–2x)', desc: 'Caminhada / leve', extraKcal: 120 },
  { id: 'moderate', label: 'Moderado (3–4x)', desc: '20–30 min por sessão', extraKcal: 240 },
  { id: 'intense', label: 'Frequente (5x+)', desc: 'Corrida / HIIT', extraKcal: 380 }
];

const CALORIE_PHASES = [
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

const AMBIENT_SOUNDS = [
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

const AmbientSoundIcon = ({ iconId, className = 'w-4 h-4' }) => {
  if (iconId === 'pink') return <Moon className={className} />;
  if (iconId === 'brown') return <Waves className={className} />;
  if (iconId === 'rain') return <CloudRain className={className} />;
  return <Wind className={className} />;
};

const DRINK_ICONS = [
  { id: 'water', label: 'Água' },
  { id: 'coffee', label: 'Café' },
  { id: 'soda', label: 'Refrigerante' },
  { id: 'bottle', label: 'Garrafa' }
];

const DRINK_COLOR_PALETTE = [
  { hex: '#38BDF8', name: 'Água Pura' },
  { hex: '#0284C7', name: 'Água Mineral' },
  { hex: '#3B82F6', name: 'Isotônico Azul' },
  { hex: '#2DD4BF', name: 'Hortelã / Menta' },
  { hex: '#22C55E', name: 'Limão / Chá Verde' },
  { hex: '#A3E635', name: 'Lima / Citrus' },
  { hex: '#FACC15', name: 'Abacaxi / Guaraná Claro' },
  { hex: '#F59E0B', name: 'Chá Mate / Guaraná' },
  { hex: '#FB923C', name: 'Laranja / Tangerina' },
  { hex: '#EF4444', name: 'Morango / Frutas Vermelhas' },
  { hex: '#7F1D1D', name: 'Cola / Vinho' },
  { hex: '#92400E', name: 'Café / Cacau' },
  { hex: '#D97706', name: 'Café com Leite / Caramelo' },
  { hex: '#A855F7', name: 'Uva / Açaí' },
  { hex: '#EC4899', name: 'Framboesa / Pitaya' },
  { hex: '#94A3B8', name: 'Água com Gás / Coco' }
];

const MEAL_ICONS = [
  { id: 'meal', label: 'Refeição' },
  { id: 'protein', label: 'Proteínas' },
  { id: 'fruit', label: 'Fruta' },
  { id: 'snack', label: 'Lanche' }
];

const COMMON_FOODS_100G = [
  { id: 'cf-arroz-branco', name: 'Arroz branco cozido', kcalPer100g: 128, protein100: 2.5, carbs100: 28.1, fat100: 0.2, defaultGrams: 150, group: 'Carboidratos' },
  { id: 'cf-arroz-integral', name: 'Arroz integral cozido', kcalPer100g: 124, protein100: 2.6, carbs100: 25.8, fat100: 1.0, defaultGrams: 150, group: 'Carboidratos' },
  { id: 'cf-feijao-carioca', name: 'Feijão carioca cozido', kcalPer100g: 76, protein100: 4.8, carbs100: 13.6, fat100: 0.5, defaultGrams: 120, group: 'Leguminosas' },
  { id: 'cf-feijao-preto', name: 'Feijão preto cozido', kcalPer100g: 77, protein100: 4.5, carbs100: 14.0, fat100: 0.5, defaultGrams: 120, group: 'Leguminosas' },
  { id: 'cf-macarrao', name: 'Macarrão cozido', kcalPer100g: 131, protein100: 5.0, carbs100: 25.0, fat100: 1.1, defaultGrams: 150, group: 'Carboidratos' },
  { id: 'cf-batata-doce', name: 'Batata-doce cozida', kcalPer100g: 77, protein100: 0.6, carbs100: 18.4, fat100: 0.1, defaultGrams: 150, group: 'Carboidratos' },
  { id: 'cf-batata-inglesa', name: 'Batata inglesa cozida', kcalPer100g: 52, protein100: 1.2, carbs100: 11.9, fat100: 0.1, defaultGrams: 150, group: 'Carboidratos' },
  { id: 'cf-mandioca', name: 'Mandioca / Aipim cozido', kcalPer100g: 125, protein100: 0.6, carbs100: 30.1, fat100: 0.3, defaultGrams: 120, group: 'Carboidratos' },
  { id: 'cf-cuscuz', name: 'Cuscuz de milho cozido', kcalPer100g: 113, protein100: 2.2, carbs100: 25.3, fat100: 0.7, defaultGrams: 150, group: 'Carboidratos' },
  { id: 'cf-frango-peito', name: 'Peito de frango grelhado', kcalPer100g: 159, protein100: 32.0, carbs100: 0.0, fat100: 2.5, defaultGrams: 150, group: 'Proteínas' },
  { id: 'cf-frango-coxa', name: 'Coxa / Sobrecoxa de frango', kcalPer100g: 215, protein100: 26.0, carbs100: 0.0, fat100: 11.5, defaultGrams: 150, group: 'Proteínas' },
  { id: 'cf-carne-patinho', name: 'Carne bovina (patinho) cozida', kcalPer100g: 219, protein100: 35.9, carbs100: 0.0, fat100: 7.3, defaultGrams: 150, group: 'Proteínas' },
  { id: 'cf-carne-acem', name: 'Carne bovina (acém) cozida', kcalPer100g: 215, protein100: 26.7, carbs100: 0.0, fat100: 11.0, defaultGrams: 150, group: 'Proteínas' },
  { id: 'cf-carne-moida', name: 'Carne moída refogada', kcalPer100g: 212, protein100: 26.0, carbs100: 0.0, fat100: 11.2, defaultGrams: 120, group: 'Proteínas' },
  { id: 'cf-tilapia', name: 'Filé de tilápia / peixe', kcalPer100g: 128, protein100: 26.2, carbs100: 0.0, fat100: 2.7, defaultGrams: 150, group: 'Proteínas' },
  { id: 'cf-ovo-cozido', name: 'Ovo cozido', kcalPer100g: 155, protein100: 13.0, carbs100: 1.1, fat100: 10.6, defaultGrams: 100, group: 'Proteínas' },
  { id: 'cf-ovo-mexido', name: 'Ovo mexido', kcalPer100g: 166, protein100: 11.5, carbs100: 1.6, fat100: 12.2, defaultGrams: 100, group: 'Proteínas' },
  { id: 'cf-whey', name: 'Whey protein (em pó)', kcalPer100g: 400, protein100: 80.0, carbs100: 10.0, fat100: 4.5, defaultGrams: 30, group: 'Proteínas' },
  { id: 'cf-banana-prata', name: 'Banana prata / nanica', kcalPer100g: 89, protein100: 1.3, carbs100: 22.8, fat100: 0.1, defaultGrams: 100, group: 'Frutas' },
  { id: 'cf-maca', name: 'Maçã', kcalPer100g: 56, protein100: 0.3, carbs100: 14.8, fat100: 0.1, defaultGrams: 130, group: 'Frutas' },
  { id: 'cf-mamao', name: 'Mamão papaia / formosa', kcalPer100g: 43, protein100: 0.5, carbs100: 10.8, fat100: 0.1, defaultGrams: 150, group: 'Frutas' },
  { id: 'cf-abacate', name: 'Abacate', kcalPer100g: 160, protein100: 2.0, carbs100: 8.5, fat100: 14.7, defaultGrams: 100, group: 'Frutas' },
  { id: 'cf-laranja', name: 'Laranja', kcalPer100g: 47, protein100: 0.9, carbs100: 11.8, fat100: 0.1, defaultGrams: 140, group: 'Frutas' },
  { id: 'cf-morango', name: 'Morango', kcalPer100g: 32, protein100: 0.7, carbs100: 7.7, fat100: 0.3, defaultGrams: 120, group: 'Frutas' },
  { id: 'cf-azeite', name: 'Azeite de oliva', kcalPer100g: 884, protein100: 0.0, carbs100: 0.0, fat100: 100.0, defaultGrams: 15, group: 'Gorduras' },
  { id: 'cf-manteiga', name: 'Manteiga', kcalPer100g: 717, protein100: 0.9, carbs100: 0.1, fat100: 81.1, defaultGrams: 15, group: 'Gorduras' },
  { id: 'cf-amendoim-pasta', name: 'Pasta de amendoim', kcalPer100g: 588, protein100: 25.0, carbs100: 20.0, fat100: 50.0, defaultGrams: 30, group: 'Gorduras' },
  { id: 'cf-castanha-caju', name: 'Castanha de caju / Pará', kcalPer100g: 570, protein100: 18.0, carbs100: 29.0, fat100: 44.0, defaultGrams: 30, group: 'Gorduras' },
  { id: 'cf-pao-frances', name: 'Pão francês', kcalPer100g: 300, protein100: 8.0, carbs100: 58.6, fat100: 3.1, defaultGrams: 50, group: 'Pães e Grãos' },
  { id: 'cf-pao-forma', name: 'Pão de forma integral / branco', kcalPer100g: 253, protein100: 9.4, carbs100: 49.0, fat100: 3.0, defaultGrams: 50, group: 'Pães e Grãos' },
  { id: 'cf-aveia-flocos', name: 'Aveia em flocos', kcalPer100g: 394, protein100: 13.9, carbs100: 66.6, fat100: 8.5, defaultGrams: 40, group: 'Pães e Grãos' },
  { id: 'cf-cacau-po', name: 'Cacau em pó (100%)', kcalPer100g: 228, protein100: 19.6, carbs100: 57.9, fat100: 13.7, defaultGrams: 15, group: 'Pães e Grãos' },
  { id: 'cf-chia', name: 'Semente de chia', kcalPer100g: 486, protein100: 16.5, carbs100: 42.1, fat100: 30.7, defaultGrams: 20, group: 'Pães e Grãos' },
  { id: 'cf-linhaca', name: 'Linhaça dourada / marrom', kcalPer100g: 534, protein100: 18.3, carbs100: 28.9, fat100: 42.2, defaultGrams: 20, group: 'Pães e Grãos' },
  { id: 'cf-farinha-amendoas', name: 'Farinha de amêndoas', kcalPer100g: 571, protein100: 21.0, carbs100: 21.5, fat100: 50.0, defaultGrams: 30, group: 'Pães e Grãos' },
  { id: 'cf-farinha-amendoim', name: 'Farinha de amendoim', kcalPer100g: 410, protein100: 34.0, carbs100: 30.0, fat100: 16.0, defaultGrams: 30, group: 'Pães e Grãos' },
  { id: 'cf-tapioca', name: 'Goma de tapioca hidratada', kcalPer100g: 240, protein100: 0.2, carbs100: 60.0, fat100: 0.0, defaultGrams: 60, group: 'Pães e Grãos' },
  { id: 'cf-leite-integral', name: 'Leite integral', kcalPer100g: 61, protein100: 3.2, carbs100: 4.7, fat100: 3.3, defaultGrams: 200, group: 'Laticínios' },
  { id: 'cf-leite-desnatado', name: 'Leite desnatado', kcalPer100g: 35, protein100: 3.4, carbs100: 4.9, fat100: 0.2, defaultGrams: 200, group: 'Laticínios' },
  { id: 'cf-iogurte-natural', name: 'Iogurte natural', kcalPer100g: 61, protein100: 4.1, carbs100: 6.0, fat100: 2.3, defaultGrams: 170, group: 'Laticínios' },
  { id: 'cf-queijo-mucarela', name: 'Queijo muçarela', kcalPer100g: 330, protein100: 22.6, carbs100: 3.0, fat100: 25.2, defaultGrams: 30, group: 'Laticínios' },
  { id: 'cf-requeijao', name: 'Requeijão cremoso', kcalPer100g: 257, protein100: 9.6, carbs100: 2.4, fat100: 23.4, defaultGrams: 30, group: 'Laticínios' },
  { id: 'cf-brocolis', name: 'Brócolis cozido', kcalPer100g: 35, protein100: 2.4, carbs100: 7.2, fat100: 0.4, defaultGrams: 100, group: 'Vegetais' },
  { id: 'cf-alface-tomate', name: 'Salada (alface e tomate)', kcalPer100g: 18, protein100: 1.0, carbs100: 3.5, fat100: 0.2, defaultGrams: 100, group: 'Vegetais' }
];

const MEAL_COLOR_PALETTE = [
  { hex: '#FB923C', name: 'Laranja Energia' },
  { hex: '#F59E0B', name: 'Âmbar Grãos' },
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

const DEFAULT_MEAL_PRESETS = [
  { id: 'mp-1', name: 'Café da manhã', kcal: 380, icon: 'protein', color: '#FACC15', favorite: true },
  { id: 'mp-2', name: 'Almoço completo', kcal: 680, icon: 'meal', color: '#FB923C', favorite: true },
  { id: 'mp-3', name: 'Lanche / Aveia', kcal: 260, icon: 'snack', color: '#D97706', favorite: false },
  { id: 'mp-4', name: 'Fruta / Porção leve', kcal: 110, icon: 'fruit', color: '#22C55E', favorite: false },
  { id: 'mp-5', name: 'Jantar', kcal: 540, icon: 'meal', color: '#F43F5E', favorite: false },
  { id: 'mp-6', name: 'Ovos / Proteína', kcal: 210, icon: 'protein', color: '#EF4444', favorite: false }
];

const DEFAULT_DRINK_PRESETS = [
  { id: 'pr-1', name: 'Copo d’água', amountMl: 200, icon: 'water', color: '#38BDF8', favorite: true },
  { id: 'pr-2', name: 'Copo d’água', amountMl: 250, icon: 'water', color: '#0284C7', favorite: true },
  { id: 'pr-3', name: 'Garrafa', amountMl: 500, icon: 'bottle', color: '#2DD4BF', favorite: false },
  { id: 'pr-4', name: 'Café', amountMl: 150, icon: 'coffee', color: '#92400E', favorite: false },
  { id: 'pr-5', name: 'Refrigerante', amountMl: 350, icon: 'soda', color: '#7F1D1D', favorite: false },
  { id: 'pr-6', name: 'Garrafa Grande', amountMl: 750, icon: 'bottle', color: '#22C55E', favorite: false }
];

const DEFAULT_REST_PRESETS = [45, 60, 90, 120];
const REMINDER_FIXED_INTERVALS = [30, 45, 60, 90, 120];

const clampRange = (num, min, max, fallback) => {
  if (!Number.isFinite(num)) return fallback;
  return Math.min(max, Math.max(min, num));
};

const clampWaterGoal = (val) => {
  const num = parseFloat(String(val ?? '').replace(',', '.'));
  if (!Number.isFinite(num) || num <= 0) return MIN_WATER_GOAL_ML;
  const mlCandidate = num < 15 ? Math.round(num * 1000) : Math.round(num);
  return Math.min(MAX_WATER_GOAL_ML, Math.max(MIN_WATER_GOAL_ML, mlCandidate));
};

const clampCalorieGoal = (val) => {
  const num = Math.round(parseFloat(String(val ?? '').replace(',', '.')));
  if (!Number.isFinite(num) || num <= 0) return MIN_CALORIE_GOAL;
  return Math.min(MAX_CALORIE_GOAL, Math.max(MIN_CALORIE_GOAL, num));
};

const clampWeightKg = (val) => {
  const num = parseFloat(String(val ?? '').replace(',', '.'));
  if (!Number.isFinite(num) || num <= 0) return MIN_WEIGHT_KG;
  return Math.min(MAX_WEIGHT_KG, Math.max(MIN_WEIGHT_KG, Number(num.toFixed(1))));
};

const clampAge = (val) => {
  const trimmed = String(val ?? '').trim();
  if (!trimmed) return MIN_AGE;
  const num = Math.round(parseFloat(trimmed.replace(',', '.')));
  if (!Number.isFinite(num) || num < MIN_AGE) return MIN_AGE;
  return Math.min(MAX_AGE, num);
};

const clampHeightCm = (val, fallback = 170) => {
  const trimmed = String(val ?? '').trim();
  if (!trimmed) return fallback;
  const num = Math.round(parseFloat(trimmed.replace(',', '.')));
  if (!Number.isFinite(num) || num <= 0) return fallback;
  return Math.min(MAX_HEIGHT_CM, Math.max(MIN_HEIGHT_CM, num));
};

// Calcula TMB (Mifflin-St Jeor) + frequência de treino + cárdio + ritmo metabólico
const computeCalculatedPhaseTargets = ({
  weightKg = 68,
  heightCm = 171,
  age = 21,
  workoutFreq = 'moderate',
  cardioFreq = 'none',
  metabolismRate = 'normal'
}) => {
  const w = Number(weightKg) || 68;
  const h = Number(heightCm) || 171;
  const a = Number(age) || 21;

  const bmr = 10 * w + 6.25 * h - 5 * a + 5;
  const workoutOpt =
    WORKOUT_FREQUENCY_OPTIONS.find((o) => o.id === workoutFreq) || WORKOUT_FREQUENCY_OPTIONS[1];
  const cardioOpt =
    CARDIO_FREQUENCY_OPTIONS.find((o) => o.id === cardioFreq) || CARDIO_FREQUENCY_OPTIONS[0];
  const metabOpt =
    METABOLISM_RATE_OPTIONS.find((o) => o.id === metabolismRate) || METABOLISM_RATE_OPTIONS[1];

  const rawMaintenance = (bmr * workoutOpt.multiplier + cardioOpt.extraKcal) * metabOpt.factor;
  const round10 = (v) => clampCalorieGoal(Math.round(v / 10) * 10);
  const maintenance = round10(rawMaintenance);

  return {
    cutting: round10(maintenance * 0.86),
    maintenance,
    bulking: round10(maintenance * 1.12)
  };
};

const getBmiMacroTargets = (weightKg, bmiVal, calorieGoal) => {
  const w = Math.max(40, Math.min(220, parseFloat(weightKg) || 69));
  const bmiNum = parseFloat(bmiVal) || 22.5;
  const kcal = Math.max(1200, Math.round(Number(calorieGoal) || 2500));

  const proteinPerKg = bmiNum < 18.5 ? 1.85 : bmiNum >= 25.0 ? 1.65 : 1.9;
  const rawProteinG = Math.round(w * proteinPerKg);
  const maxProteinG = Math.round((kcal * 0.28) / 4);
  const proteinG = Math.max(85, Math.min(rawProteinG, maxProteinG));

  const fatPct = bmiNum >= 25.0 ? 0.25 : 0.22;
  const fatG = Math.max(40, Math.round((kcal * fatPct) / 9));

  const remainingKcal = Math.max(200, kcal - proteinG * 4 - fatG * 9);
  const carbsG = Math.max(80, Math.round(remainingKcal / 4));

  return {
    proteinG,
    carbsG,
    fatG
  };
};

const estimateMacrosForEntry = ({ name = '', kcal = 0, icon = 'meal' }) => {
  const k = Math.max(0, Number(kcal) || 0);
  if (k <= 0) return { protein: 0, carbs: 0, fat: 0 };
  const lower = String(name || '').toLowerCase();

  const matchedFood = COMMON_FOODS_100G.find((f) => {
    const fn = f.name.toLowerCase();
    return lower.startsWith(fn) || fn.startsWith(lower.split('(')[0].trim());
  });
  if (matchedFood && matchedFood.kcalPer100g > 0) {
    const ratio = k / matchedFood.kcalPer100g;
    return {
      protein: Math.round((matchedFood.protein100 || 0) * ratio * 10) / 10,
      carbs: Math.round((matchedFood.carbs100 || 0) * ratio * 10) / 10,
      fat: Math.round((matchedFood.fat100 || 0) * ratio * 10) / 10
    };
  }

  const split =
    icon === 'protein'
      ? { p: 0.48, c: 0.14, f: 0.38 }
      : icon === 'fruit'
        ? { p: 0.06, c: 0.86, f: 0.08 }
        : icon === 'snack'
          ? { p: 0.16, c: 0.58, f: 0.26 }
          : { p: 0.26, c: 0.50, f: 0.24 };

  return {
    protein: Math.round(((k * split.p) / 4) * 10) / 10,
    carbs: Math.round(((k * split.c) / 4) * 10) / 10,
    fat: Math.round(((k * split.f) / 9) * 10) / 10
  };
};

const estimateDrinkMetrics = ({ name = '', amountMl = 0, icon = 'water', sugarG, liquidKcal, caffeineMg }) => {
  const ml = Math.max(0, Number(amountMl) || 0);
  if (
    Number.isFinite(Number(sugarG)) &&
    Number.isFinite(Number(liquidKcal)) &&
    Number.isFinite(Number(caffeineMg))
  ) {
    return {
      sugarG: Math.max(0, Number(sugarG)),
      liquidKcal: Math.max(0, Number(liquidKcal)),
      caffeineMg: Math.max(0, Number(caffeineMg))
    };
  }

  const lower = String(name || '').toLowerCase();
  if (icon === 'water' || lower.includes('água') || lower.includes('agua')) {
    return { sugarG: 0, liquidKcal: 0, caffeineMg: 0 };
  }
  if (icon === 'coffee' || lower.includes('café') || lower.includes('cafe') || lower.includes('expresso')) {
    return {
      sugarG: lower.includes('adoç') || lower.includes('leite') ? Math.round((ml / 100) * 4 * 10) / 10 : 0,
      liquidKcal: lower.includes('leite') ? Math.round((ml / 100) * 35) : Math.round((ml / 100) * 2),
      caffeineMg: Math.round((ml / 100) * 55)
    };
  }
  if (lower.includes('energético') || lower.includes('energetico') || lower.includes('pré-treino') || lower.includes('pre-treino')) {
    return {
      sugarG: lower.includes('zero') ? 0 : Math.round((ml / 100) * 11 * 10) / 10,
      liquidKcal: lower.includes('zero') ? 4 : Math.round((ml / 100) * 45),
      caffeineMg: Math.round((ml / 100) * 32)
    };
  }
  if (icon === 'soda' || lower.includes('refrigerante') || lower.includes('cola')) {
    const isZero = lower.includes('zero') || lower.includes('diet');
    const isCola = lower.includes('cola') || lower.includes('coca') || lower.includes('pepsi');
    return {
      sugarG: isZero ? 0 : Math.round((ml / 100) * 10.6 * 10) / 10,
      liquidKcal: isZero ? 0 : Math.round((ml / 100) * 42),
      caffeineMg: isCola ? Math.round((ml / 100) * 10) : 0
    };
  }
  if (icon === 'juice' || lower.includes('suco') || lower.includes('vitamina') || lower.includes('leite') || lower.includes('iogurte')) {
    return {
      sugarG: Math.round((ml / 100) * 9.5 * 10) / 10,
      liquidKcal: Math.round((ml / 100) * 46),
      caffeineMg: 0
    };
  }
  if (lower.includes('chá') || lower.includes('cha') || lower.includes('mate') || lower.includes('verde')) {
    return {
      sugarG: 0,
      liquidKcal: 2,
      caffeineMg: Math.round((ml / 100) * 20)
    };
  }
  return { sugarG: 0, liquidKcal: 0, caffeineMg: 0 };
};

const getBmiCalorieGuidance = (bmiVal, currentGoal, phaseTargets) => {
  const bmiNum = parseFloat(bmiVal) || 22;
  const maintKcal = phaseTargets.maintenance || 2500;

  let suggestedPhaseId = 'maintenance';
  let suggestedLabel = 'manutenção';
  let reason = 'IMC na faixa média ideal: manutenção ou ajuste conforme seu objetivo.';

  if (bmiNum < 18.5) {
    suggestedPhaseId = 'bulking';
    suggestedLabel = 'bulking';
    reason = 'IMC abaixo de 18,5 sugere superávit calórico médio para ganho de peso.';
  } else if (bmiNum >= 25.0) {
    suggestedPhaseId = 'cutting';
    suggestedLabel = 'cutting';
    reason = 'IMC a partir de 25,0 sugere déficit calórico médio para redução de gordura.';
  }

  let currentGoalClassification = 'manutenção';
  if (currentGoal >= Math.round(maintKcal * 1.07)) {
    currentGoalClassification = 'bulking';
  } else if (currentGoal <= Math.round(maintKcal * 0.92)) {
    currentGoalClassification = 'cutting';
  }

  return {
    suggestedPhaseId,
    suggestedLabel,
    reason,
    currentGoalClassification
  };
};

const DrinkIcon = ({ iconId, className = 'w-5 h-5', color }) => {
  const style = color ? { color } : undefined;
  if (iconId === 'coffee') return <Coffee className={className} style={style} />;
  if (iconId === 'soda') return <CupSoda className={className} style={style} />;
  if (iconId === 'bottle') return <Droplets className={className} style={style} />;
  return <GlassWater className={className} style={style} />;
};

const MealIcon = ({ iconId, className = 'w-5 h-5', color }) => {
  const style = color ? { color } : undefined;
  if (iconId === 'protein') return <Egg className={className} style={style} />;
  if (iconId === 'fruit') return <Apple className={className} style={style} />;
  if (iconId === 'snack') return <Cookie className={className} style={style} />;
  return <Utensils className={className} style={style} />;
};

const formatVolumeLabel = (ml) => {
  const n = Math.max(0, Number(ml) || 0);
  if (n >= 1000) {
    const liters = n / 1000;
    return (Number.isInteger(liters) ? liters.toFixed(0) : liters.toFixed(1).replace('.', ',')) + ' L';
  }
  return n + ' ml';
};

const formatKcalLabel = (kcal) => {
  const n = Math.max(0, Math.round(Number(kcal) || 0));
  return n.toLocaleString('pt-BR') + ' kcal';
};

const formatIntervalLabel = (mins) => {
  const m = Math.max(5, Number(mins) || 60);
  if (m >= 60 && m % 60 === 0) return m / 60 + 'h';
  if (m >= 60) return (m / 60).toFixed(1).replace('.', ',') + 'h';
  return m + ' min';
};

const formatIsoDateKey = (year, monthIndex, day) => {
  return (
    year +
    '-' +
    String(monthIndex + 1).padStart(2, '0') +
    '-' +
    String(day).padStart(2, '0')
  );
};

const getTodayKey = () => {
  const now = new Date();
  return formatIsoDateKey(now.getFullYear(), now.getMonth(), now.getDate());
};

const formatShortDatePt = (dateKey) => {
  if (!dateKey || !/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) return dateKey;
  const [y, m, d] = dateKey.split('-');
  return d + '/' + m + '/' + y;
};

const buildDefaultSetsFromConfig = (weight = 20, reps = 10, warmupSets = 1, workingSets = 1, rir = 0) => {
  const baseW = Math.max(0, Number(weight) || 0);
  const baseR = Math.max(1, Number(reps) || 10);
  const aqCount = Math.max(0, Math.min(6, Number(warmupSets) || 0));
  const svCount = Math.max(1, Math.min(10, Number(workingSets) || 1));
  const targetRir = Math.max(0, Math.min(5, Number(rir) || 0));
  const sets = [];
  for (let i = 0; i < aqCount; i++) {
    sets.push({
      id: 's-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6) + '-aq-' + i,
      type: 'AQ',
      weight: Math.max(5, Math.round(baseW * 0.6)),
      reps: 12,
      rir: 3,
      done: false
    });
  }
  for (let j = 0; j < svCount; j++) {
    sets.push({
      id: 's-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6) + '-sv-' + j,
      type: 'SV',
      weight: baseW,
      reps: baseR,
      rir: targetRir,
      done: false
    });
  }
  return sets;
};

const createExerciseItem = (name, muscle = 'Geral', weight = 20, reps = 10, customSets = null) => ({
  id: 'ex-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6),
  name,
  muscle,
  sets:
    Array.isArray(customSets) && customSets.length > 0
      ? customSets.map((s, idx) => ({
          id: 's-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6) + '-' + idx,
          type: s.type === 'AQ' ? 'AQ' : 'SV',
          weight: Number(s.weight ?? weight) || 0,
          reps: Number(s.reps ?? reps) || 10,
          rir: Number(s.rir ?? (s.type === 'AQ' ? 3 : 0)) || 0,
          done: false
        }))
      : buildDefaultSetsFromConfig(weight, reps, 1, 1, 0)
});

const DEFAULT_ALARMS = [
  {
    id: 'al-1',
    notiId: 1001,
    label: 'Despertar',
    time: '06:30',
    enabled: true,
    scheduleMode: 'weekly',
    rotative: true,
    weekADays: [1],
    weekBDays: [0],
    specificDates: [],
    xpReward: 50
  }
];

const INITIAL_PHASE_TARGETS = computeCalculatedPhaseTargets({
  weightKg: 68.0,
  heightCm: 171,
  age: 21,
  workoutFreq: 'high',
  cardioFreq: 'light',
  metabolismRate: 'normal'
});

const DEFAULT_STATE = {
  xp: 420,
  streak: 5,
  waterGoal: 2380,
  waterDate: getTodayKey(),
  waterLogs: [],
  drinkPresets: DEFAULT_DRINK_PRESETS,
  ringColorMode: 'segments',
  calorieGoal: INITIAL_PHASE_TARGETS.maintenance,
  caloriePhase: 'maintenance',
  workoutFreq: 'high',
  cardioFreq: 'light',
  metabolismRate: 'normal',
  phaseCalorieTargets: INITIAL_PHASE_TARGETS,
  customPhaseOverrides: {
    cutting: false,
    maintenance: false,
    bulking: false
  },
  calorieDate: getTodayKey(),
  calorieLogs: [],
  mealPresets: DEFAULT_MEAL_PRESETS,
  customFoods100g: [],
  calorieRingColorMode: 'segments',
  hydrationReminder: {
    enabled: true,
    mode: 'interval',
    startTime: '07:00',
    endTime: '21:50',
    intervalMinutes: 60,
    customTimes: ['08:00', '11:00', '14:30', '18:00', '21:00'],
    snoozeUntilMillis: 0
  },
  ambientSound: {
    enabled: false,
    soundId: 'white',
    volumeLevel: 2
  },
  restPresets: DEFAULT_REST_PRESETS,
  restDefaultSeconds: 90,
  steps: 0,
  stepsGoal: 8000,
  lastStepDate: getTodayKey(),
  lastSensorStepTotal: null,
  sensorActive: false,
  workoutCompletedToday: false,
  workoutCount: 0,
  exerciseHistory: {},
  workoutLogs: [],
  userExercises: [],
  routines: [],
  selectedRoutineId: null,
  currentRotationWeek: 'A',
  alarms: DEFAULT_ALARMS,
  onboardingCompleted: false,
  todos: [],
  notes: [],
  recordings: [],
  securityLock: {
    enabled: false,
    timeoutSeconds: 60
  },
  finances: {
    totalBalance: 0,
    entries: []
  },
  subscriptions: [],
  subscriptionsIncludeInMonth: true,
  calendarEvents: [],
  profile: {
    name: 'Atleta',
    age: 21,
    height: 171,
    weight: 68.0,
    avatarUrl: '',
    avatarGradient: 'from-emerald-500 to-teal-700'
  }
};

const DAYS_SHORT = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
const MONTHS_PT = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
];

const AVATAR_GRADIENTS = [
  'from-emerald-500 to-teal-700',
  'from-sky-500 to-indigo-700',
  'from-amber-500 to-orange-700',
  'from-rose-500 to-pink-700',
  'from-violet-500 to-purple-700'
];

const getNextAlarmOccurrence = (alarm, currentRotationWeek) => {
  if (!alarm || !alarm.enabled) return null;
  const [hours, minutes] = (alarm.time || '07:00').split(':').map(Number);
  const now = new Date();

  if (alarm.scheduleMode === 'calendar') {
    const dates = Array.isArray(alarm.specificDates) ? [...alarm.specificDates].sort() : [];
    for (const key of dates) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(key)) continue;
      const [y, m, d] = key.split('-').map(Number);
      const candidate = new Date(y, m - 1, d, hours, minutes, 0, 0);
      if (candidate > now) return candidate;
    }
    return null;
  }

  const activeDays = alarm.rotative
    ? currentRotationWeek === 'A'
      ? alarm.weekADays
      : alarm.weekBDays
    : alarm.weekADays;

  if (!activeDays || activeDays.length === 0) return null;

  for (let offset = 0; offset <= 7; offset++) {
    const candidate = new Date(now);
    candidate.setDate(now.getDate() + offset);
    candidate.setHours(hours, minutes, 0, 0);
    if (candidate <= now) continue;
    if (activeDays.includes(candidate.getDay())) return candidate;
  }
  return null;
};

const buildHydrationTriggerTimestamps = (hr, nowMillis = Date.now()) => {
  if (!hr || !hr.enabled) return [];
  const baseNow = new Date(nowMillis);
  const results = [];

  if (hr.mode === 'customTimes') {
    const times = Array.isArray(hr.customTimes) ? hr.customTimes : [];
    times.slice(0, 30).forEach((tStr) => {
      if (!/^\d{2}:\d{2}$/.test(tStr)) return;
      const [hh, mm] = tStr.split(':').map(Number);
      const candidate = new Date(baseNow);
      candidate.setHours(hh, mm, 0, 0);
      if (candidate.getTime() <= nowMillis) {
        candidate.setDate(candidate.getDate() + 1);
      }
      if (!hr.snoozeUntilMillis || candidate.getTime() >= hr.snoozeUntilMillis) {
        results.push(candidate.getTime());
      }
    });
    return results.sort((a, b) => a - b);
  }

  const [sh, sm] = (hr.startTime || '07:00').split(':').map(Number);
  const [eh, em] = (hr.endTime || '21:50').split(':').map(Number);
  const stepMinutes = Math.max(5, Number(hr.intervalMinutes) || 60);
  const startMins = sh * 60 + sm;
  const endMins = eh * 60 + em;
  if (endMins < startMins) return [];

  for (let m = startMins; m <= endMins && results.length < 30; m += stepMinutes) {
    const candidate = new Date(baseNow);
    candidate.setHours(Math.floor(m / 60), m % 60, 0, 0);
    if (candidate.getTime() <= nowMillis) {
      candidate.setDate(candidate.getDate() + 1);
    }
    if (hr.snoozeUntilMillis && candidate.getTime() < hr.snoozeUntilMillis) continue;
    results.push(candidate.getTime());
  }

  return results.sort((a, b) => a - b);
};

const AlarmCalendarPicker = ({ selectedDates = [], onToggleDate }) => {
  const now = new Date();
  const [viewYear, setViewYear] = useState(now.getFullYear());
  const [viewMonth, setViewMonth] = useState(now.getMonth());

  const firstDayOfMonth = new Date(viewYear, viewMonth, 1).getDay();
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const todayKey = getTodayKey();

  const cells = [];
  for (let i = 0; i < firstDayOfMonth; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);

  const prevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const nextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  return (
    <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-3 space-y-2.5">
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={prevMonth}
          className="p-1.5 rounded-lg bg-zinc-900 border border-zinc-800 text-zinc-300 hover:text-white"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
        <span className="text-xs font-bold text-zinc-100">
          {MONTHS_PT[viewMonth]} {viewYear}
        </span>
        <button
          type="button"
          onClick={nextMonth}
          className="p-1.5 rounded-lg bg-zinc-900 border border-zinc-800 text-zinc-300 hover:text-white"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-semibold text-zinc-500">
        {DAYS_SHORT.map((d) => (
          <span key={d}>{d}</span>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1">
        {cells.map((day, idx) => {
          if (!day) return <div key={'empty-' + idx} className="h-8" />;
          const key = formatIsoDateKey(viewYear, viewMonth, day);
          const isSelected = selectedDates.includes(key);
          const isToday = key === todayKey;

          return (
            <button
              key={key}
              type="button"
              onClick={() => onToggleDate(key)}
              className={'h-8 rounded-lg text-xs font-semibold tabular-nums transition border ' + (
                isSelected
                  ? 'bg-emerald-500 text-zinc-950 border-emerald-400 font-bold'
                  : isToday
                  ? 'bg-zinc-900 text-emerald-400 border-emerald-500/40'
                  : 'bg-zinc-900/60 text-zinc-300 border-zinc-800/70 hover:border-zinc-700'
              )}
            >
              {day}
            </button>
          );
        })}
      </div>

      {selectedDates.length > 0 && (
        <div className="pt-1 border-t border-zinc-800/70 flex flex-wrap gap-1">
          {[...selectedDates].sort().map((k) => (
            <span
              key={k}
              className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 tabular-nums"
            >
              {formatShortDatePt(k)}
            </span>
          ))}
        </div>
      )}
    </div>
  );
};


// ============================================================
// CENTRAL DE JOGOS OFFLINE — DAMAS BRASILEIRAS (8x8)
// Isolado em componente interno + ErrorBoundary + SVGs inline
// ============================================================

const GamepadIcon = ({ className = 'w-4 h-4' }) => (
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

const CrownIcon = ({ className = 'w-3.5 h-3.5' }) => (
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

const CHECKERS_DIRS = [
  [-1, -1],
  [-1, 1],
  [1, -1],
  [1, 1]
];

function checkersCreateBoard() {
  const b = Array.from({ length: 8 }, () => Array(8).fill(0));
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if ((r + c) % 2 === 1) {
        if (r < 3) b[r][c] = -1;
        else if (r > 4) b[r][c] = 1;
      }
    }
  }
  return b;
}

function checkersCloneBoard(b) {
  return b.map((row) => row.slice());
}

function checkersInBounds(r, c) {
  return r >= 0 && r < 8 && c >= 0 && c < 8;
}

function checkersOwner(val) {
  if (val > 0) return 1;
  if (val < 0) return -1;
  return 0;
}

function checkersIsKing(val) {
  return val === 2 || val === -2;
}

function checkersCapturesForPiece(board, r, c) {
  const val = board[r][c];
  const owner = checkersOwner(val);
  if (owner === 0) return [];
  const king = checkersIsKing(val);
  const results = [];

  function dfs(curR, curC, capturedList, steps) {
    let foundNext = false;

    if (!king) {
      for (let d = 0; d < 4; d++) {
        const dr = CHECKERS_DIRS[d][0];
        const dc = CHECKERS_DIRS[d][1];
        const midR = curR + dr;
        const midC = curC + dc;
        const landR = curR + dr * 2;
        const landC = curC + dc * 2;
        if (!checkersInBounds(landR, landC)) continue;
        const midVal = board[midR][midC];
        if (checkersOwner(midVal) !== -owner) continue;
        if (capturedList.some((p) => p.r === midR && p.c === midC)) continue;
        const landVal = board[landR][landC];
        const isOrigin = landR === r && landC === c;
        if (landVal === 0 || isOrigin) {
          foundNext = true;
          dfs(
            landR,
            landC,
            capturedList.concat({ r: midR, c: midC }),
            steps.concat({ toR: landR, toC: landC, capR: midR, capC: midC })
          );
        }
      }
    } else {
      for (let d = 0; d < 4; d++) {
        const dr = CHECKERS_DIRS[d][0];
        const dc = CHECKERS_DIRS[d][1];
        let sr = curR + dr;
        let sc = curC + dc;
        let enemy = null;

        while (checkersInBounds(sr, sc)) {
          const cellVal = board[sr][sc];
          const isOrigin = sr === r && sc === c;
          const isAlreadyCap = capturedList.some((p) => p.r === sr && p.c === sc);

          if (cellVal === 0 || isOrigin) {
            if (enemy) {
              foundNext = true;
              dfs(
                sr,
                sc,
                capturedList.concat(enemy),
                steps.concat({ toR: sr, toC: sc, capR: enemy.r, capC: enemy.c })
              );
            }
          } else if (isAlreadyCap) {
            break;
          } else if (checkersOwner(cellVal) === -owner) {
            if (enemy) break;
            enemy = { r: sr, c: sc };
          } else {
            break;
          }
          sr += dr;
          sc += dc;
        }
      }
    }

    if (!foundNext && steps.length > 0) {
      results.push({
        fromR: r,
        fromC: c,
        steps,
        captures: capturedList.length
      });
    }
  }

  dfs(r, c, [], []);
  return results;
}

function checkersQuietMovesForPiece(board, r, c) {
  const val = board[r][c];
  const owner = checkersOwner(val);
  if (owner === 0) return [];
  const king = checkersIsKing(val);
  const moves = [];

  if (!king) {
    const forwardDr = owner === 1 ? -1 : 1;
    const cols = [c - 1, c + 1];
    for (let i = 0; i < cols.length; i++) {
      const nr = r + forwardDr;
      const nc = cols[i];
      if (checkersInBounds(nr, nc) && board[nr][nc] === 0) {
        moves.push({
          fromR: r,
          fromC: c,
          steps: [{ toR: nr, toC: nc, capR: -1, capC: -1 }],
          captures: 0
        });
      }
    }
  } else {
    for (let d = 0; d < 4; d++) {
      const dr = CHECKERS_DIRS[d][0];
      const dc = CHECKERS_DIRS[d][1];
      let nr = r + dr;
      let nc = c + dc;
      while (checkersInBounds(nr, nc) && board[nr][nc] === 0) {
        moves.push({
          fromR: r,
          fromC: c,
          steps: [{ toR: nr, toC: nc, capR: -1, capC: -1 }],
          captures: 0
        });
        nr += dr;
        nc += dc;
      }
    }
  }

  return moves;
}

function checkersGetAllLegalMoves(board, player) {
  let maxCap = 0;
  const allCaptures = [];

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if (checkersOwner(board[r][c]) !== player) continue;
      const caps = checkersCapturesForPiece(board, r, c);
      for (let i = 0; i < caps.length; i++) {
        if (caps[i].captures > maxCap) maxCap = caps[i].captures;
        allCaptures.push(caps[i]);
      }
    }
  }

  if (maxCap > 0) {
    return allCaptures.filter((m) => m.captures === maxCap);
  }

  const quiet = [];
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if (checkersOwner(board[r][c]) !== player) continue;
      const qm = checkersQuietMovesForPiece(board, r, c);
      for (let i = 0; i < qm.length; i++) quiet.push(qm[i]);
    }
  }
  return quiet;
}

function checkersApplyFullMove(board, move) {
  const next = checkersCloneBoard(board);
  const piece = next[move.fromR][move.fromC];
  next[move.fromR][move.fromC] = 0;

  let endR = move.fromR;
  let endC = move.fromC;
  for (let i = 0; i < move.steps.length; i++) {
    const st = move.steps[i];
    if (st.capR >= 0 && st.capC >= 0) {
      next[st.capR][st.capC] = 0;
    }
    endR = st.toR;
    endC = st.toC;
  }

  let finalPiece = piece;
  if (piece === 1 && endR === 0) finalPiece = 2;
  else if (piece === -1 && endR === 7) finalPiece = -2;

  next[endR][endC] = finalPiece;
  return next;
}

function checkersCountPieces(board) {
  let p1 = 0;
  let p2 = 0;
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const v = board[r][c];
      if (v > 0) p1++;
      else if (v < 0) p2++;
    }
  }
  return { p1, p2, total: p1 + p2 };
}

function checkersEvaluateBoard(board, evalLevel) {
  let score = 0;
  let p1Count = 0;
  let p2Count = 0;
  const detailed = evalLevel >= 1;
  const master = evalLevel >= 2;

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const v = board[r][c];
      if (v === 0) continue;

      if (v === -1) {
        p2Count++;
        score += 100;
        if (detailed) {
          score += r * 7;
          if (r === 0) score += 18;
          if (r >= 2 && r <= 5 && c >= 2 && c <= 5) score += 14;
          if (c === 0 || c === 7) score += 4;
          if (r === 6) score += 14;
        }
        if (master) {
          // Estrutura diagonal apoiada (peças protegidas atrás)
          if (r > 0 && c > 0 && board[r - 1][c - 1] < 0) score += 6;
          if (r > 0 && c < 7 && board[r - 1][c + 1] < 0) score += 6;
          // Controle central forte
          if (r >= 3 && r <= 4 && c >= 2 && c <= 5) score += 8;
        }
      } else if (v === -2) {
        p2Count++;
        score += master ? 345 : 330;
        if (detailed) {
          if (r >= 2 && r <= 5 && c >= 2 && c <= 5) score += 20;
          if (r === c || r + c === 7) score += 10;
        }
        if (master) {
          // Mobilidade aproximada da Dama
          for (let d = 0; d < 4; d++) {
            const nr = r + CHECKERS_DIRS[d][0];
            const nc = c + CHECKERS_DIRS[d][1];
            if (checkersInBounds(nr, nc) && board[nr][nc] === 0) score += 5;
          }
        }
      } else if (v === 1) {
        p1Count++;
        score -= 100;
        if (detailed) {
          score -= (7 - r) * 7;
          if (r === 7) score -= 18;
          if (r >= 2 && r <= 5 && c >= 2 && c <= 5) score -= 14;
          if (c === 0 || c === 7) score -= 4;
          if (r === 1) score -= 14;
        }
        if (master) {
          if (r < 7 && c > 0 && board[r + 1][c - 1] > 0) score -= 6;
          if (r < 7 && c < 7 && board[r + 1][c + 1] > 0) score -= 6;
          if (r >= 3 && r <= 4 && c >= 2 && c <= 5) score -= 8;
        }
      } else if (v === 2) {
        p1Count++;
        score -= master ? 345 : 330;
        if (detailed) {
          if (r >= 2 && r <= 5 && c >= 2 && c <= 5) score -= 20;
          if (r === c || r + c === 7) score -= 10;
        }
        if (master) {
          for (let d = 0; d < 4; d++) {
            const nr = r + CHECKERS_DIRS[d][0];
            const nc = c + CHECKERS_DIRS[d][1];
            if (checkersInBounds(nr, nc) && board[nr][nc] === 0) score -= 5;
          }
        }
      }
    }
  }

  if (p1Count === 0) return 50000;
  if (p2Count === 0) return -50000;
  if (detailed && p2Count > p1Count) {
    score += (24 - (p1Count + p2Count)) * (master ? 6 : 4);
  } else if (master && p1Count > p2Count) {
    // Quando em desvantagem, evita simplificações excessivas
    score -= (24 - (p1Count + p2Count)) * 3;
  }
  return score;
}

function checkersOrderMoves(moves, board, player) {
  return moves.slice().sort((a, b) => {
    let sa = a.captures * 100;
    let sb = b.captures * 100;
    const endA = a.steps[a.steps.length - 1];
    const endB = b.steps[b.steps.length - 1];
    const pieceA = board[a.fromR][a.fromC];
    const pieceB = board[b.fromR][b.fromC];

    if (!checkersIsKing(pieceA) && ((player === -1 && endA.toR === 7) || (player === 1 && endA.toR === 0))) sa += 80;
    if (!checkersIsKing(pieceB) && ((player === -1 && endB.toR === 7) || (player === 1 && endB.toR === 0))) sb += 80;
    if (endA.toR >= 2 && endA.toR <= 5 && endA.toC >= 2 && endA.toC <= 5) sa += 10;
    if (endB.toR >= 2 && endB.toR <= 5 && endB.toC >= 2 && endB.toC <= 5) sb += 10;
    return sb - sa;
  });
}

function checkersChooseAIMove(board, difficulty) {
  const moves = checkersGetAllLegalMoves(board, -1);
  if (moves.length === 0) return null;
  if (moves.length === 1) return moves[0];

  if (difficulty === 'easy') {
    if (Math.random() < 0.4) {
      return moves[Math.floor(Math.random() * moves.length)];
    }
    let best = moves[0];
    let bestVal = -Infinity;
    for (let i = 0; i < moves.length; i++) {
      const nb = checkersApplyFullMove(board, moves[i]);
      const val = checkersEvaluateBoard(nb, 0) + (Math.random() * 26 - 13);
      if (val > bestVal) {
        bestVal = val;
        best = moves[i];
      }
    }
    return best;
  }

  const counts = checkersCountPieces(board);
  const isMaster = difficulty === 'master';
  const isHard = difficulty === 'hard';
  const maxDepth = isMaster
    ? (counts.total <= 10 ? 7 : 6)
    : isHard
      ? 5
      : 3;
  const evalLevel = isMaster ? 2 : isHard ? 1 : 0;
  const timeBudgetMs = isMaster ? 550 : isHard ? 380 : 170;
  const maxNodes = isMaster ? 45000 : isHard ? 28000 : 7500;
  const startTime = Date.now();
  let nodes = 0;
  let aborted = false;

  function alphabeta(curBoard, depth, alpha, beta, maximizing) {
    nodes++;
    if ((nodes & 255) === 0) {
      if (nodes > maxNodes || Date.now() - startTime > timeBudgetMs) {
        aborted = true;
        return checkersEvaluateBoard(curBoard, evalLevel);
      }
    }

    const player = maximizing ? -1 : 1;
    const legal = checkersGetAllLegalMoves(curBoard, player);
    if (legal.length === 0) {
      return maximizing ? -40000 - depth * 10 : 40000 + depth * 10;
    }

    if (depth <= 0) {
      if (!(evalLevel >= 1 && legal[0].captures > 0 && depth > -2)) {
        return checkersEvaluateBoard(curBoard, evalLevel);
      }
    }

    const ordered = depth >= 2 ? checkersOrderMoves(legal, curBoard, player) : legal;

    if (maximizing) {
      let value = -Infinity;
      for (let i = 0; i < ordered.length; i++) {
        const nextB = checkersApplyFullMove(curBoard, ordered[i]);
        const childVal = alphabeta(nextB, depth - 1, alpha, beta, false);
        if (aborted) return value === -Infinity ? checkersEvaluateBoard(curBoard, evalLevel) : value;
        if (childVal > value) value = childVal;
        if (value > alpha) alpha = value;
        if (alpha >= beta) break;
      }
      return value;
    } else {
      let value = Infinity;
      for (let i = 0; i < ordered.length; i++) {
        const nextB = checkersApplyFullMove(curBoard, ordered[i]);
        const childVal = alphabeta(nextB, depth - 1, alpha, beta, true);
        if (aborted) return value === Infinity ? checkersEvaluateBoard(curBoard, evalLevel) : value;
        if (childVal < value) value = childVal;
        if (value < beta) beta = value;
        if (alpha >= beta) break;
      }
      return value;
    }
  }

  let orderedRoot = checkersOrderMoves(moves, board, -1);
  let bestMove = orderedRoot[0];

  for (let d = 1; d <= maxDepth; d++) {
    aborted = false;
    let curBest = orderedRoot[0];
    let curBestVal = -Infinity;
    let alpha = -Infinity;

    for (let i = 0; i < orderedRoot.length; i++) {
      const m = orderedRoot[i];
      const nb = checkersApplyFullMove(board, m);
      let val = alphabeta(nb, d - 1, alpha, Infinity, false);
      if (aborted) break;
      if (difficulty === 'medium') val += Math.random() * 6 - 3;
      else if (isHard) val += Math.random() * 1.5 - 0.75;
      else val += Math.random() * 0.4 - 0.2;

      if (val > curBestVal) {
        curBestVal = val;
        curBest = m;
      }
      if (val > alpha) alpha = val;
    }

    if (!aborted) {
      bestMove = curBest;
      const bestIdx = orderedRoot.indexOf(curBest);
      if (bestIdx > 0) {
        orderedRoot = [curBest, ...orderedRoot.slice(0, bestIdx), ...orderedRoot.slice(bestIdx + 1)];
      }
      if (curBestVal > 35000) break;
    } else {
      break;
    }
  }

  return bestMove;
}

// ============================================================
// MOTOR DE JOGO DA VELHA (3x3) — NORMAL & IMBATÍVEL (MINIMAX)
// ============================================================

const TTT_WIN_LINES = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6]
];

function tttEvaluateResult(cells) {
  for (let i = 0; i < TTT_WIN_LINES.length; i++) {
    const [a, b, c] = TTT_WIN_LINES[i];
    if (cells[a] && cells[a] === cells[b] && cells[a] === cells[c]) {
      return { winner: cells[a], line: TTT_WIN_LINES[i] };
    }
  }
  if (cells.every((cell) => cell !== null)) {
    return { winner: 'draw', line: [] };
  }
  return { winner: null, line: [] };
}

function tttChooseAIMove(cells, difficulty, aiSymbol = 'O') {
  const humanSymbol = aiSymbol === 'O' ? 'X' : 'O';
  const emptyIndices = [];
  for (let i = 0; i < 9; i++) {
    if (cells[i] === null) emptyIndices.push(i);
  }
  if (emptyIndices.length === 0) return -1;

  // Vitória imediata em 1 lance
  for (let i = 0; i < emptyIndices.length; i++) {
    const idx = emptyIndices[i];
    const copy = cells.slice();
    copy[idx] = aiSymbol;
    if (tttEvaluateResult(copy).winner === aiSymbol) return idx;
  }

  // Modo Normal: bloqueia na maior parte das vezes, mas abre espaço para garfos/estratégia
  if (difficulty === 'normal') {
    if (Math.random() < 0.72) {
      for (let i = 0; i < emptyIndices.length; i++) {
        const idx = emptyIndices[i];
        const copy = cells.slice();
        copy[idx] = humanSymbol;
        if (tttEvaluateResult(copy).winner === humanSymbol) return idx;
      }
    }
    if (Math.random() < 0.42) {
      return emptyIndices[Math.floor(Math.random() * emptyIndices.length)];
    }
    if (cells[4] === null && Math.random() < 0.65) return 4;
    const corners = [0, 2, 6, 8].filter((c) => cells[c] === null);
    if (corners.length > 0 && Math.random() < 0.6) {
      return corners[Math.floor(Math.random() * corners.length)];
    }
    return emptyIndices[Math.floor(Math.random() * emptyIndices.length)];
  }

  // Modo Imbatível: Minimax perfeito com variação entre lances igualmente ótimos
  if (emptyIndices.length === 9) {
    const openings = [0, 2, 4, 6, 8];
    return openings[Math.floor(Math.random() * openings.length)];
  }

  function minimax(boardState, depth, isMaximizing) {
    const res = tttEvaluateResult(boardState);
    if (res.winner === aiSymbol) return 10 - depth;
    if (res.winner === humanSymbol) return depth - 10;
    if (res.winner === 'draw') return 0;

    if (isMaximizing) {
      let best = -Infinity;
      for (let i = 0; i < 9; i++) {
        if (boardState[i] !== null) continue;
        boardState[i] = aiSymbol;
        const score = minimax(boardState, depth + 1, false);
        boardState[i] = null;
        if (score > best) best = score;
      }
      return best;
    } else {
      let best = Infinity;
      for (let i = 0; i < 9; i++) {
        if (boardState[i] !== null) continue;
        boardState[i] = humanSymbol;
        const score = minimax(boardState, depth + 1, true);
        boardState[i] = null;
        if (score < best) best = score;
      }
      return best;
    }
  }

  let bestScore = -Infinity;
  let bestMoves = [];
  const work = cells.slice();

  for (let i = 0; i < emptyIndices.length; i++) {
    const idx = emptyIndices[i];
    work[idx] = aiSymbol;
    const score = minimax(work, 0, false);
    work[idx] = null;
    if (score > bestScore) {
      bestScore = score;
      bestMoves = [idx];
    } else if (score === bestScore) {
      bestMoves.push(idx);
    }
  }

  return bestMoves[Math.floor(Math.random() * bestMoves.length)];
}

class GamesErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  componentDidCatch(err) {
    console.error('Erro na central de jogos:', err);
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="fixed inset-0 z-50 bg-[#09090B] flex items-center justify-center p-6">
          <div className="w-full max-w-xs bg-zinc-900 border border-zinc-800 rounded-3xl p-5 text-center space-y-3">
            <p className="text-sm font-bold text-zinc-100">Não foi possível abrir o jogo</p>
            <p className="text-xs text-zinc-400">O restante do aplicativo continua intacto.</p>
            <button
              type="button"
              onClick={this.props.onClose}
              className="w-full py-2.5 rounded-xl bg-emerald-500 text-zinc-950 text-xs font-extrabold"
            >
              Voltar ao app
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function GamesHubModal({ activeGame, onSelectGame, onClose }) {
  const [mode, setMode] = React.useState('ai');
  const [difficulty, setDifficulty] = React.useState('medium');
  const [checkersStartMode, setCheckersStartMode] = React.useState(() => {
    try {
      const saved = localStorage.getItem('apexpulse_checkers_start_mode');
      if (saved === 'random' || saved === 'p1' || saved === 'p2') return saved;
    } catch {}
    return 'random';
  });
  const checkersLastStarterRef = React.useRef(null);
  const resolveCheckersStarter = (cfg = checkersStartMode) => {
    if (cfg === 'p1') return 1;
    if (cfg === 'p2') return -1;
    const prev = checkersLastStarterRef.current;
    const picked = prev === 1 && Math.random() < 0.65 ? -1 : prev === -1 && Math.random() < 0.65 ? 1 : Math.random() < 0.5 ? 1 : -1;
    checkersLastStarterRef.current = picked;
    return picked;
  };
  const [checkersActualStarter, setCheckersActualStarter] = React.useState(() => {
    try {
      const saved = localStorage.getItem('apexpulse_checkers_start_mode');
      if (saved === 'p1') return 1;
      if (saved === 'p2') return -1;
    } catch {}
    const first = Math.random() < 0.5 ? 1 : -1;
    checkersLastStarterRef.current = first;
    return first;
  });
  const [board, setBoard] = React.useState(() => checkersCreateBoard());
  const [turn, setTurn] = React.useState(() => checkersActualStarter);
  const [selected, setSelected] = React.useState(null);
  const [chainState, setChainState] = React.useState(null);
  const [lastMove, setLastMove] = React.useState(null);
  const [history, setHistory] = React.useState([]);
  const [quietCounter, setQuietCounter] = React.useState(0);
  const [aiThinking, setAiThinking] = React.useState(false);

  // Histórico persistente de partidas (Damas + Jogo da Velha: I.A e PvP)
  const [gameMatchHistory, setGameMatchHistory] = React.useState(() => {
    try {
      const raw = localStorage.getItem('apexpulse_games_match_history');
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });
  const [checkersSubTab, setCheckersSubTab] = React.useState('play'); // 'play' | 'history'
  const [checkersHistFilter, setCheckersHistFilter] = React.useState('all'); // 'all' | 'ai' | 'pvp'
  const [checkersConfigOpen, setCheckersConfigOpen] = React.useState(false);
  const [checkersRulesOpen, setCheckersRulesOpen] = React.useState(false);
  const [confirmClearChkHist, setConfirmClearChkHist] = React.useState(false);
  const [tttSubTab, setTttSubTab] = React.useState('play'); // 'play' | 'history'
  const [tttHistFilter, setTttHistFilter] = React.useState('all'); // 'all' | 'ai' | 'pvp'
  const [tttConfigOpen, setTttConfigOpen] = React.useState(false);
  const [confirmClearTttHist, setConfirmClearTttHist] = React.useState(false);

  const appendGameMatchRecord = React.useCallback((entry) => {
    setGameMatchHistory((prev) => {
      const next = [entry, ...prev].slice(0, 80);
      try {
        localStorage.setItem('apexpulse_games_match_history', JSON.stringify(next));
      } catch {}
      return next;
    });
  }, []);

  const clearGameHistoryByType = (gameKey) => {
    setGameMatchHistory((prev) => {
      const next = prev.filter((item) => item.game !== gameKey);
      try {
        localStorage.setItem('apexpulse_games_match_history', JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  const formatMatchClock = () => {
    const now = new Date();
    const dd = String(now.getDate()).padStart(2, '0');
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const hh = String(now.getHours()).padStart(2, '0');
    const mi = String(now.getMinutes()).padStart(2, '0');
    return `${dd}/${mm} às ${hh}:${mi}`;
  };

  // Estado de animação (deslize da peça + captura com encolhimento e fade-out)
  const [animStep, setAnimStep] = React.useState(null);

  // Estados do Jogo da Velha (3x3)
  const [tttMode, setTttMode] = React.useState('ai'); // 'ai' | 'pvp'
  const [tttDifficulty, setTttDifficulty] = React.useState('unbeatable'); // 'normal' | 'unbeatable'
  const [tttStarter, setTttStarter] = React.useState('human'); // 'human' | 'ai'
  const [tttCells, setTttCells] = React.useState(() => Array(9).fill(null));
  const [tttTurn, setTttTurn] = React.useState('X'); // X = Você / J1, O = IA / J2
  const [tttScore, setTttScore] = React.useState({ x: 0, draws: 0, o: 0 });
  const [tttAiThinking, setTttAiThinking] = React.useState(false);
  const tttTimerRef = React.useRef(null);
  const tttScoreRecordedRef = React.useRef(false);

  const [soundEnabled, setSoundEnabled] = React.useState(true);
  const soundEnabledRef = React.useRef(true);
  const audioCtxRef = React.useRef(null);
  const prevStatusRef = React.useRef('playing');

  React.useEffect(() => {
    soundEnabledRef.current = soundEnabled;
  }, [soundEnabled]);

  const getAudioCtx = () => {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      if (!audioCtxRef.current || audioCtxRef.current.state === 'closed') {
        audioCtxRef.current = new AudioCtx();
      }
      if (audioCtxRef.current.state === 'suspended') {
        audioCtxRef.current.resume().catch(() => {});
      }
      return audioCtxRef.current;
    } catch {
      return null;
    }
  };

  const playCheckersSound = (type) => {
    if (!soundEnabledRef.current) return;
    const ctx = getAudioCtx();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;

      const playTone = ({
        freqStart,
        freqEnd = freqStart,
        duration = 0.08,
        delay = 0,
        volume = 0.12,
        wave = 'triangle'
      }) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = wave;
        osc.frequency.setValueAtTime(freqStart, now + delay);
        if (freqEnd !== freqStart) {
          osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + delay + duration);
        }
        gain.gain.setValueAtTime(0.0001, now + delay);
        gain.gain.linearRampToValueAtTime(volume, now + delay + 0.008);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + delay + duration);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + delay);
        osc.stop(now + delay + duration + 0.015);
      };

      if (type === 'select') {
        playTone({ freqStart: 540, freqEnd: 460, duration: 0.04, volume: 0.06, wave: 'sine' });
      } else if (type === 'move') {
        // Toque seco e bem audível de peça no tabuleiro
        playTone({ freqStart: 245, freqEnd: 118, duration: 0.075, volume: 0.24, wave: 'triangle' });
        playTone({ freqStart: 490, freqEnd: 200, duration: 0.038, volume: 0.11, wave: 'sine' });
      } else if (type === 'capture') {
        // Estalo mais encorpado e nítido ao capturar
        playTone({ freqStart: 320, freqEnd: 95, duration: 0.095, volume: 0.2, wave: 'triangle' });
        playTone({ freqStart: 680, freqEnd: 240, duration: 0.055, delay: 0.01, volume: 0.09, wave: 'square' });
      } else if (type === 'king') {
        // Acorde curto ascendente para coroação
        playTone({ freqStart: 523.25, duration: 0.12, delay: 0.0, volume: 0.11, wave: 'triangle' });
        playTone({ freqStart: 659.25, duration: 0.13, delay: 0.08, volume: 0.12, wave: 'triangle' });
        playTone({ freqStart: 783.99, duration: 0.18, delay: 0.16, volume: 0.13, wave: 'sine' });
      } else if (type === 'win') {
        // Fanfarra curta e clara de vitória
        playTone({ freqStart: 523.25, duration: 0.13, delay: 0.0, volume: 0.23, wave: 'triangle' });
        playTone({ freqStart: 659.25, duration: 0.13, delay: 0.1, volume: 0.24, wave: 'triangle' });
        playTone({ freqStart: 783.99, duration: 0.15, delay: 0.2, volume: 0.24, wave: 'triangle' });
        playTone({ freqStart: 1046.5, duration: 0.3, delay: 0.3, volume: 0.25, wave: 'triangle' });
        playTone({ freqStart: 523.25, duration: 0.28, delay: 0.3, volume: 0.11, wave: 'sine' });
      } else if (type === 'lose') {
        // Cadência descendente clara de derrota
        playTone({ freqStart: 392.0, freqEnd: 370.0, duration: 0.16, delay: 0.0, volume: 0.23, wave: 'triangle' });
        playTone({ freqStart: 329.63, freqEnd: 311.13, duration: 0.18, delay: 0.15, volume: 0.23, wave: 'triangle' });
        playTone({ freqStart: 246.94, freqEnd: 207.65, duration: 0.3, delay: 0.31, volume: 0.22, wave: 'triangle' });
      } else if (type === 'mark_x') {
        playTone({ freqStart: 560, freqEnd: 390, duration: 0.075, volume: 0.21, wave: 'triangle' });
        playTone({ freqStart: 840, freqEnd: 620, duration: 0.035, volume: 0.08, wave: 'sine' });
      } else if (type === 'mark_o') {
        playTone({ freqStart: 350, freqEnd: 225, duration: 0.08, volume: 0.22, wave: 'triangle' });
        playTone({ freqStart: 510, freqEnd: 340, duration: 0.035, volume: 0.08, wave: 'sine' });
      } else if (type === 'draw') {
        playTone({ freqStart: 440, duration: 0.13, delay: 0.0, volume: 0.2, wave: 'triangle' });
        playTone({ freqStart: 392, duration: 0.18, delay: 0.14, volume: 0.19, wave: 'triangle' });
      }
    } catch {
      // ignora erro de áudio no WebView
    }
  };

  const timersRef = React.useRef([]);
  const boardRef = React.useRef(board);
  const aiRunningRef = React.useRef(false);

  React.useEffect(() => {
    boardRef.current = board;
  }, [board]);

  const clearAllTimers = () => {
    for (let i = 0; i < timersRef.current.length; i++) {
      clearTimeout(timersRef.current[i]);
    }
    timersRef.current = [];
    if (tttTimerRef.current) {
      clearTimeout(tttTimerRef.current);
      tttTimerRef.current = null;
    }
    aiRunningRef.current = false;
  };

  const scheduleTimer = (fn, ms) => {
    const id = setTimeout(() => {
      timersRef.current = timersRef.current.filter((t) => t !== id);
      fn();
    }, ms);
    timersRef.current.push(id);
    return id;
  };

  React.useEffect(() => {
    return () => clearAllTimers();
  }, []);

  const isAnimating = Boolean(animStep);

  const legalMoves = React.useMemo(() => checkersGetAllLegalMoves(board, turn), [board, turn]);
  const counts = React.useMemo(() => checkersCountPieces(board), [board]);

  const gameResult = React.useMemo(() => {
    if (counts.p1 === 0) return { status: 'win', winner: -1 };
    if (counts.p2 === 0) return { status: 'win', winner: 1 };
    if (!chainState && !isAnimating && legalMoves.length === 0) {
      return { status: 'win', winner: turn === 1 ? -1 : 1 };
    }
    if (quietCounter >= 40) return { status: 'draw', winner: 0 };
    return { status: 'playing', winner: 0 };
  }, [counts, legalMoves, turn, chainState, quietCounter, isAnimating]);

  React.useEffect(() => {
    if (prevStatusRef.current === 'playing' && gameResult.status !== 'playing') {
      const endType =
        gameResult.status === 'draw'
          ? 'draw'
          : mode === 'ai' && gameResult.winner === -1
            ? 'lose'
            : 'win';
      const outcomeLabel =
        gameResult.status === 'draw'
          ? 'Empate'
          : mode === 'ai'
            ? gameResult.winner === 1
              ? 'Vitória'
              : 'Derrota'
            : gameResult.winner === 1
              ? 'Vitória J1 (Verde)'
              : 'Vitória J2 (Âmbar)';
      const starterLabel =
        mode === 'ai'
          ? checkersActualStarter === 1
            ? 'Você'
            : 'I.A.'
          : checkersActualStarter === 1
            ? 'J1 (Verde)'
            : 'J2 (Âmbar)';
      appendGameMatchRecord({
        id: 'gm-chk-' + Date.now() + '-' + Math.random().toString(36).slice(2, 5),
        game: 'checkers',
        mode,
        difficulty: mode === 'ai' ? difficulty : null,
        outcome: endType,
        outcomeLabel,
        starterLabel,
        startMode: checkersStartMode,
        movesCount: history.length + 1,
        remainingPieces: `${counts.p1}×${counts.p2}`,
        playedAt: formatMatchClock()
      });
      scheduleTimer(() => {
        playCheckersSound(endType);
      }, 180);
    }
    prevStatusRef.current = gameResult.status;
  }, [gameResult.status, gameResult.winner, mode, difficulty, checkersActualStarter, checkersStartMode]);

  const mustCapture = !chainState && legalMoves.length > 0 && legalMoves[0].captures > 0;

  const movableOriginSet = React.useMemo(() => {
    const s = new Set();
    if (chainState) {
      s.add(`${chainState.curR},${chainState.curC}`);
      return s;
    }
    for (let i = 0; i < legalMoves.length; i++) {
      s.add(`${legalMoves[i].fromR},${legalMoves[i].fromC}`);
    }
    return s;
  }, [legalMoves, chainState]);

  const activeTargetMap = React.useMemo(() => {
    const map = new Map();
    if (!selected) return map;

    const sourceMoves = chainState
      ? chainState.remainingMoves
      : legalMoves.filter((m) => m.fromR === selected.r && m.fromC === selected.c);

    for (let i = 0; i < sourceMoves.length; i++) {
      const m = sourceMoves[i];
      if (!m.steps || m.steps.length === 0) continue;
      const firstStep = m.steps[0];
      const key = `${firstStep.toR},${firstStep.toC}`;
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(m);
    }
    return map;
  }, [selected, legalMoves, chainState]);

  const resetGame = (nextMode = mode, nextDiff = difficulty, nextStartMode = checkersStartMode) => {
    clearAllTimers();
    const initialTurn = resolveCheckersStarter(nextStartMode);
    try {
      localStorage.setItem('apexpulse_checkers_start_mode', nextStartMode);
    } catch {}
    prevStatusRef.current = 'playing';
    setMode(nextMode);
    setDifficulty(nextDiff);
    setCheckersStartMode(nextStartMode);
    setCheckersActualStarter(initialTurn);
    setBoard(checkersCreateBoard());
    setTurn(initialTurn);
    setSelected(null);
    setChainState(null);
    setLastMove(null);
    setHistory([]);
    setQuietCounter(0);
    setAiThinking(false);
    setAnimStep(null);
  };

  const animIdRef = React.useRef(0);

  // Executa um passo animado (deslize + fade-out da peça capturada) e chama onComplete ao final
  const runAnimatedStep = (curBoard, fromR, fromC, step, onComplete) => {
    const piece = curBoard[fromR][fromC];
    const hasCap = step.capR >= 0 && step.capC >= 0;
    const capPiece = hasCap ? curBoard[step.capR][step.capC] : 0;
    const stepId = ++animIdRef.current;

    setAnimStep({
      id: stepId,
      fromR,
      fromC,
      toR: step.toR,
      toC: step.toC,
      piece,
      capR: hasCap ? step.capR : -1,
      capC: hasCap ? step.capC : -1,
      capPiece,
      active: false
    });

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        setAnimStep((prev) => (prev && prev.id === stepId ? { ...prev, active: true } : prev));
        playCheckersSound(hasCap ? 'capture' : 'move');
      });
    });

    scheduleTimer(() => {
      setAnimStep((prev) => (prev && prev.id === stepId ? null : prev));
      onComplete();
    }, hasCap ? 210 : 170);
  };

  // Turno da IA com trava rígida (aiRunningRef) para animar capturas múltiplas sem disparos duplicados
  React.useEffect(() => {
    if (activeGame !== 'checkers') return;
    if (mode !== 'ai') return;
    if (turn !== -1) return;
    if (gameResult.status !== 'playing') return;
    if (aiRunningRef.current) return;

    aiRunningRef.current = true;
    setAiThinking(true);
    scheduleTimer(() => {
      const startBoard = boardRef.current;
      const aiMove = checkersChooseAIMove(startBoard, difficulty);
      if (!aiMove || !aiMove.steps || aiMove.steps.length === 0) {
        aiRunningRef.current = false;
        setAiThinking(false);
        return;
      }

      const origPiece = startBoard[aiMove.fromR][aiMove.fromC];
      const isResetQuiet = aiMove.captures > 0 || !checkersIsKing(origPiece);
      const totalSteps = aiMove.steps.length;

      const executeStepIndex = (idx, workingBoard, curR, curC) => {
        const st = aiMove.steps[idx];
        const isLastStep = idx === totalSteps - 1;

        runAnimatedStep(workingBoard, curR, curC, st, () => {
          const nextBoard = checkersCloneBoard(workingBoard);
          const p = nextBoard[curR][curC];
          nextBoard[curR][curC] = 0;
          if (st.capR >= 0 && st.capC >= 0) {
            nextBoard[st.capR][st.capC] = 0;
          }

          let placedPiece = p;
          if (isLastStep && p === -1 && st.toR === 7) {
            placedPiece = -2;
            playCheckersSound('king');
          }
          nextBoard[st.toR][st.toC] = placedPiece;

          boardRef.current = nextBoard;
          setBoard(nextBoard);
          setLastMove({
            fromR: aiMove.fromR,
            fromC: aiMove.fromC,
            toR: st.toR,
            toC: st.toC
          });

          if (!isLastStep) {
            scheduleTimer(() => {
              executeStepIndex(idx + 1, nextBoard, st.toR, st.toC);
            }, 60);
          } else {
            setQuietCounter((prev) => (isResetQuiet ? 0 : prev + 1));
            setTurn(1);
            setSelected(null);
            setChainState(null);
            aiRunningRef.current = false;
            setAiThinking(false);
          }
        });
      };

      executeStepIndex(0, startBoard, aiMove.fromR, aiMove.fromC);
    }, difficulty === 'master' ? 180 : difficulty === 'hard' ? 160 : 140);
  }, [activeGame, mode, turn, difficulty, gameResult.status]);

  const handleSquareClick = (r, c) => {
    if (gameResult.status !== 'playing') return;
    if (aiThinking || isAnimating) return;
    if (mode === 'ai' && turn === -1) return;

    const targetKey = `${r},${c}`;

    if (selected && activeTargetMap.has(targetKey)) {
      const matchingMoves = activeTargetMap.get(targetKey);
      const step = matchingMoves[0].steps[0];
      const piece = board[selected.r][selected.c];
      const originSnap = { r: selected.r, c: selected.c };
      const chainSnap = chainState;

      if (!chainSnap) {
        setHistory((prev) => [
          ...prev.slice(-19),
          {
            board: checkersCloneBoard(board),
            turn,
            lastMove,
            quietCounter
          }
        ]);
      }

      const continuations = matchingMoves
        .filter((m) => m.steps.length > 1)
        .map((m) => ({ ...m, steps: m.steps.slice(1) }));

      setSelected(null);

      runAnimatedStep(board, originSnap.r, originSnap.c, step, () => {
        const nextBoard = checkersCloneBoard(board);
        nextBoard[originSnap.r][originSnap.c] = 0;
        if (step.capR >= 0 && step.capC >= 0) {
          nextBoard[step.capR][step.capC] = 0;
        }

        if (continuations.length > 0) {
          nextBoard[step.toR][step.toC] = piece;
          setBoard(nextBoard);
          setSelected({ r: step.toR, c: step.toC });
          setChainState({
            curR: step.toR,
            curC: step.toC,
            originR: chainSnap ? chainSnap.originR : originSnap.r,
            originC: chainSnap ? chainSnap.originC : originSnap.c,
            remainingMoves: continuations
          });
          setLastMove({
            fromR: originSnap.r,
            fromC: originSnap.c,
            toR: step.toR,
            toC: step.toC
          });
          return;
        }

        let finalPiece = piece;
        if (piece === 1 && step.toR === 0) {
          finalPiece = 2;
          playCheckersSound('king');
        } else if (piece === -1 && step.toR === 7) {
          finalPiece = -2;
          playCheckersSound('king');
        }
        nextBoard[step.toR][step.toC] = finalPiece;

        const hadCapture = step.capR >= 0 || Boolean(chainSnap);
        const isResetQuiet = hadCapture || !checkersIsKing(piece);

        setBoard(nextBoard);
        setLastMove({
          fromR: chainSnap ? chainSnap.originR : originSnap.r,
          fromC: chainSnap ? chainSnap.originC : originSnap.c,
          toR: step.toR,
          toC: step.toC
        });
        setQuietCounter((prev) => (isResetQuiet ? 0 : prev + 1));
        setSelected(null);
        setChainState(null);
        setTurn(turn === 1 ? -1 : 1);
      });
      return;
    }

    if (chainState) return;

    if (checkersOwner(board[r][c]) === turn && movableOriginSet.has(targetKey)) {
      if (selected && selected.r === r && selected.c === c) {
        setSelected(null);
      } else {
        setSelected({ r, c });
        playCheckersSound('select');
      }
    } else {
      setSelected(null);
    }
  };

  const handleUndo = () => {
    if (aiThinking || isAnimating || history.length === 0) return;
    clearAllTimers();
    const prev = history[history.length - 1];
    setBoard(prev.board);
    setTurn(prev.turn);
    setLastMove(prev.lastMove);
    setQuietCounter(prev.quietCounter);
    setHistory((h) => h.slice(0, -1));
    setSelected(null);
    setChainState(null);
    setAiThinking(false);
    setAnimStep(null);
  };

  const diffLabels = {
    easy: 'Fácil',
    medium: 'Médio',
    hard: 'Difícil',
    master: 'Mestre'
  };

  const tttResult = React.useMemo(() => tttEvaluateResult(tttCells), [tttCells]);

  const resetTttRound = (nextMode = tttMode, nextDiff = tttDifficulty, nextStarter = tttStarter, clearScores = false) => {
    if (tttTimerRef.current) {
      clearTimeout(tttTimerRef.current);
      tttTimerRef.current = null;
    }
    setTttMode(nextMode);
    setTttDifficulty(nextDiff);
    setTttStarter(nextStarter);
    setTttCells(Array(9).fill(null));
    setTttTurn(nextMode === 'ai' && nextStarter === 'ai' ? 'O' : 'X');
    setTttAiThinking(false);
    tttScoreRecordedRef.current = false;
    if (clearScores) {
      setTttScore({ x: 0, draws: 0, o: 0 });
    }
  };

  // Atualiza placar e som ao fim de uma rodada do Jogo da Velha
  React.useEffect(() => {
    if (activeGame !== 'tictactoe') return;
    if (!tttResult.winner) {
      tttScoreRecordedRef.current = false;
      return;
    }
    if (tttScoreRecordedRef.current) return;
    tttScoreRecordedRef.current = true;

    const movesPlayed = tttCells.filter(Boolean).length;
    const starterLabel =
      tttMode === 'ai'
        ? tttStarter === 'ai'
          ? 'I.A. (O)'
          : 'Você (X)'
        : 'J1 (X)';

    if (tttResult.winner === 'draw') {
      setTttScore((prev) => ({ ...prev, draws: prev.draws + 1 }));
      appendGameMatchRecord({
        id: 'gm-ttt-' + Date.now() + '-' + Math.random().toString(36).slice(2, 5),
        game: 'tictactoe',
        mode: tttMode,
        difficulty: tttMode === 'ai' ? tttDifficulty : null,
        outcome: 'draw',
        outcomeLabel: 'Empate',
        starterLabel,
        movesCount: movesPlayed,
        playedAt: formatMatchClock()
      });
      scheduleTimer(() => playCheckersSound('draw'), 110);
    } else if (tttResult.winner === 'X') {
      setTttScore((prev) => ({ ...prev, x: prev.x + 1 }));
      appendGameMatchRecord({
        id: 'gm-ttt-' + Date.now() + '-' + Math.random().toString(36).slice(2, 5),
        game: 'tictactoe',
        mode: tttMode,
        difficulty: tttMode === 'ai' ? tttDifficulty : null,
        outcome: 'win',
        outcomeLabel: tttMode === 'ai' ? 'Vitória' : 'Vitória J1 (X)',
        starterLabel,
        movesCount: movesPlayed,
        playedAt: formatMatchClock()
      });
      scheduleTimer(() => playCheckersSound('win'), 110);
    } else if (tttResult.winner === 'O') {
      setTttScore((prev) => ({ ...prev, o: prev.o + 1 }));
      appendGameMatchRecord({
        id: 'gm-ttt-' + Date.now() + '-' + Math.random().toString(36).slice(2, 5),
        game: 'tictactoe',
        mode: tttMode,
        difficulty: tttMode === 'ai' ? tttDifficulty : null,
        outcome: tttMode === 'ai' ? 'lose' : 'win',
        outcomeLabel: tttMode === 'ai' ? 'Derrota' : 'Vitória J2 (O)',
        starterLabel,
        movesCount: movesPlayed,
        playedAt: formatMatchClock()
      });
      scheduleTimer(() => playCheckersSound(tttMode === 'ai' ? 'lose' : 'win'), 110);
    }
  }, [activeGame, tttResult.winner, tttMode, tttDifficulty, tttStarter, tttCells]);

  // Turno da IA no Jogo da Velha
  React.useEffect(() => {
    if (activeGame !== 'tictactoe') return;
    if (tttMode !== 'ai') return;
    if (tttTurn !== 'O') return;
    if (tttResult.winner) return;

    setTttAiThinking(true);
    tttTimerRef.current = setTimeout(() => {
      const moveIdx = tttChooseAIMove(tttCells, tttDifficulty, 'O');
      if (moveIdx >= 0 && tttCells[moveIdx] === null) {
        const nextCells = tttCells.slice();
        nextCells[moveIdx] = 'O';
        setTttCells(nextCells);
        setTttTurn('X');
        playCheckersSound('mark_o');
      }
      setTttAiThinking(false);
    }, 240);

    return () => {
      if (tttTimerRef.current) {
        clearTimeout(tttTimerRef.current);
        tttTimerRef.current = null;
      }
    };
  }, [activeGame, tttMode, tttTurn, tttCells, tttDifficulty, tttResult.winner]);

  const handleTttCellClick = (idx) => {
    if (tttResult.winner) return;
    if (tttAiThinking) return;
    if (tttMode === 'ai' && tttTurn === 'O') return;
    if (tttCells[idx] !== null) return;

    const nextCells = tttCells.slice();
    nextCells[idx] = tttTurn;
    setTttCells(nextCells);
    playCheckersSound(tttTurn === 'X' ? 'mark_x' : 'mark_o');
    setTttTurn(tttTurn === 'X' ? 'O' : 'X');
  };

  const statusText = (() => {
    if (gameResult.status === 'draw') return 'Empate (40 lances sem captura)';
    if (gameResult.status === 'win') {
      if (mode === 'ai') {
        return gameResult.winner === 1 ? 'Você venceu a partida!' : 'A IA venceu desta vez';
      }
      return gameResult.winner === 1 ? 'Jogador 1 (Verde) venceu!' : 'Jogador 2 (Âmbar) venceu!';
    }
    if (aiThinking) return 'IA pensando...';
    if (chainState) return 'Continue a captura múltipla';
    if (mustCapture) {
      return turn === 1 ? 'Sua vez • Captura obrigatória' : 'Vez do Jogador 2 • Captura obrigatória';
    }
    if (mode === 'ai') return turn === 1 ? 'Sua vez (Verde)' : 'Vez da IA (Âmbar)';
    return turn === 1 ? 'Vez do Jogador 1 (Verde)' : 'Vez do Jogador 2 (Âmbar)';
  })();

  const renderPieceDisc = (owner, king, extraClass = '') => (
    <div
      className={
        'w-[76%] h-[76%] rounded-full flex items-center justify-center ' +
        (owner === 1
          ? 'bg-gradient-to-br from-emerald-400 to-emerald-600 border border-emerald-200/60 '
          : 'bg-gradient-to-br from-amber-400 to-orange-600 border border-amber-200/60 ') +
        extraClass
      }
    >
      {king ? (
        <CrownIcon className="w-3.5 h-3.5 text-zinc-950" />
      ) : (
        <span className="w-[56%] h-[56%] rounded-full border border-white/25 block" />
      )}
    </div>
  );

  // ==========================================================
  // TELA 1: MENU DA CENTRAL DE JOGOS OFFLINE
  // ==========================================================
  if (!activeGame) {
    return (
      <div className="fixed inset-0 z-50 bg-[#09090B] flex flex-col">
        <div className="w-full max-w-md mx-auto h-full flex flex-col bg-[#09090B] sm:border-x sm:border-zinc-900 overflow-hidden">
          <div className="flex items-center justify-between gap-2 px-4 py-3 border-b border-zinc-800/80 bg-zinc-900/60 shrink-0">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 flex items-center justify-center shrink-0">
                <GamepadIcon className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <h3 className="text-sm font-extrabold text-zinc-100 leading-tight">Jogos Offline</h3>
                <p className="text-[10px] text-zinc-400 truncate">
                  Escolha um jogo para jogar sem internet
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              title="Fechar jogos"
              className="p-1.5 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-zinc-100 transition shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3">
            <button
              type="button"
              onClick={() => onSelectGame('checkers')}
              className="w-full text-left bg-zinc-900/70 hover:bg-zinc-900 border border-zinc-800 hover:border-emerald-500/40 rounded-3xl p-4 space-y-3 transition active:scale-[0.99]"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-12 h-12 rounded-2xl bg-zinc-950 border border-zinc-800 p-1.5 grid grid-cols-2 grid-rows-2 gap-0.5 shrink-0">
                    <span className="rounded-sm bg-zinc-900/60 block" />
                    <span className="rounded-sm bg-zinc-950 flex items-center justify-center">
                      <span className="w-3 h-3 rounded-full bg-amber-400" />
                    </span>
                    <span className="rounded-sm bg-zinc-950 flex items-center justify-center">
                      <span className="w-3 h-3 rounded-full bg-emerald-400" />
                    </span>
                    <span className="rounded-sm bg-zinc-900/60 block" />
                  </div>
                  <div className="min-w-0">
                    <h4 className="text-sm font-extrabold text-zinc-100 leading-tight">
                      Damas Brasileiras
                    </h4>
                    <p className="text-[11px] text-zinc-400 mt-0.5 leading-snug">
                      I.A ou 2 jogadores
                    </p>
                  </div>
                </div>

                <div className="px-3 py-1.5 rounded-xl bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 text-xs font-bold flex items-center gap-1 shrink-0">
                  <span>Jogar</span>
                  <ChevronRight className="w-3.5 h-3.5 shrink-0" />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <span className="px-2 py-0.5 rounded-full bg-zinc-950 border border-zinc-800 text-[10px] font-semibold text-zinc-400">
                  Captura obrigatória
                </span>
                <span className="px-2 py-0.5 rounded-full bg-zinc-950 border border-zinc-800 text-[10px] font-semibold text-zinc-400">
                  Dama livre
                </span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onSelectGame('tictactoe')}
              className="w-full text-left bg-zinc-900/70 hover:bg-zinc-900 border border-zinc-800 hover:border-emerald-500/40 rounded-3xl p-4 space-y-3 transition active:scale-[0.99]"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-12 h-12 rounded-2xl bg-zinc-950 border border-zinc-800 p-1.5 grid grid-cols-3 grid-rows-3 gap-0.5 shrink-0">
                    <span className="rounded-[2px] bg-zinc-900/80 flex items-center justify-center text-[9px] font-black text-emerald-400 leading-none">X</span>
                    <span className="rounded-[2px] bg-zinc-900/40 block" />
                    <span className="rounded-[2px] bg-zinc-900/80 flex items-center justify-center text-[9px] font-black text-amber-400 leading-none">O</span>
                    <span className="rounded-[2px] bg-zinc-900/40 block" />
                    <span className="rounded-[2px] bg-zinc-900/80 flex items-center justify-center text-[9px] font-black text-emerald-400 leading-none">X</span>
                    <span className="rounded-[2px] bg-zinc-900/40 block" />
                    <span className="rounded-[2px] bg-zinc-900/80 flex items-center justify-center text-[9px] font-black text-amber-400 leading-none">O</span>
                    <span className="rounded-[2px] bg-zinc-900/40 block" />
                    <span className="rounded-[2px] bg-zinc-900/80 flex items-center justify-center text-[9px] font-black text-emerald-400 leading-none">X</span>
                  </div>
                  <div className="min-w-0">
                    <h4 className="text-sm font-extrabold text-zinc-100 leading-tight">
                      Jogo da Velha
                    </h4>
                    <p className="text-[11px] text-zinc-400 mt-0.5 leading-snug">
                      I.A ou 2 jogadores
                    </p>
                  </div>
                </div>

                <div className="px-3 py-1.5 rounded-xl bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 text-xs font-bold flex items-center gap-1 shrink-0">
                  <span>Jogar</span>
                  <ChevronRight className="w-3.5 h-3.5 shrink-0" />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <span className="px-2 py-0.5 rounded-full bg-zinc-950 border border-zinc-800 text-[10px] font-semibold text-zinc-400">
                  Tabuleiro 3×3
                </span>
                <span className="px-2 py-0.5 rounded-full bg-zinc-950 border border-zinc-800 text-[10px] font-semibold text-zinc-400">
                  Minimax
                </span>
              </div>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ==========================================================
  // TELA 2A: JOGO DA VELHA (3x3)
  // ==========================================================
  if (activeGame === 'tictactoe') {
    const tttStatusText = (() => {
      if (tttResult.winner === 'draw') return 'Deu velha! Empate';
      if (tttResult.winner === 'X') {
        return tttMode === 'ai' ? 'Você venceu a rodada!' : 'Jogador 1 (X) venceu!';
      }
      if (tttResult.winner === 'O') {
        return tttMode === 'ai' ? 'A IA venceu esta rodada' : 'Jogador 2 (O) venceu!';
      }
      if (tttAiThinking) return 'IA pensando...';
      if (tttMode === 'ai') return tttTurn === 'X' ? 'Sua vez (X)' : 'Vez da IA (O)';
      return tttTurn === 'X' ? 'Vez do Jogador 1 (X)' : 'Vez do Jogador 2 (O)';
    })();

    const tttHistoryCount = gameMatchHistory.filter((m) => m.game === 'tictactoe').length;
    const tttConfigSummary =
      tttMode === 'ai'
        ? `Contra IA • ${tttDifficulty === 'unbeatable' ? 'Imbatível' : 'Normal'} • Saída: ${tttStarter === 'ai' ? 'IA (O)' : 'Você (X)'}`
        : '2 Jogadores • Saída: J1 (X)';

    return (
      <div className="fixed inset-0 z-50 bg-[#09090B] flex flex-col">
        <div className="w-full max-w-md mx-auto h-full flex flex-col bg-[#09090B] sm:border-x sm:border-zinc-900 overflow-hidden">
          <div className="flex items-center justify-between gap-2 px-4 py-3 border-b border-zinc-800/80 bg-zinc-900/60 shrink-0">
            <div className="flex items-center gap-2 min-w-0">
              <button
                type="button"
                onClick={() => {
                  if (tttSubTab === 'history') {
                    setTttSubTab('play');
                    setConfirmClearTttHist(false);
                    return;
                  }
                  clearAllTimers();
                  setTttAiThinking(false);
                  onSelectGame(null);
                }}
                title={tttSubTab === 'history' ? 'Voltar para a partida' : 'Voltar ao menu de jogos'}
                className="p-1.5 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-300 hover:text-emerald-400 transition shrink-0"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <div className="min-w-0">
                <h3 className="text-sm font-extrabold text-zinc-100 leading-tight truncate">
                  {tttSubTab === 'history' ? 'Histórico • Jogo da Velha' : 'Jogo da Velha'}
                </h3>
                <p className="text-[10px] text-zinc-400 truncate">
                  {tttSubTab === 'history'
                    ? `${tttHistoryCount} ${tttHistoryCount === 1 ? 'partida registrada' : 'partidas registradas'}`
                    : 'Tabuleiro 3×3 • Minimax'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setTttSubTab((prev) => (prev === 'history' ? 'play' : 'history'));
                  setConfirmClearTttHist(false);
                }}
                title={tttSubTab === 'history' ? 'Voltar à partida' : 'Ver histórico de partidas'}
                className={'px-2.5 py-1.5 rounded-xl border text-[11px] font-bold flex items-center gap-1 transition shrink-0 ' + (
                  tttSubTab === 'history'
                    ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                    : 'bg-zinc-900 border-zinc-800 text-zinc-300 hover:text-emerald-400'
                )}
              >
                <History className="w-3.5 h-3.5" />
                <span className="tabular-nums">{tttHistoryCount}</span>
              </button>
              <button
                type="button"
                onClick={() => setSoundEnabled((prev) => !prev)}
                title={soundEnabled ? 'Silenciar sons' : 'Ativar sons'}
                aria-label={soundEnabled ? 'Silenciar sons' : 'Ativar sons'}
                className={'p-1.5 rounded-xl bg-zinc-900 border border-zinc-800 transition shrink-0 ' + (
                  soundEnabled ? 'text-emerald-400 hover:text-emerald-300' : 'text-zinc-500 hover:text-zinc-300'
                )}
              >
                {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
              </button>
              <button
                type="button"
                onClick={() => {
                  clearAllTimers();
                  onClose();
                }}
                title="Fechar jogos"
                className="p-1.5 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-zinc-100 transition shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto px-4 py-3.5 space-y-3.5">
            {tttSubTab === 'history' ? (() => {
              const allTtt = gameMatchHistory.filter((m) => m.game === 'tictactoe');
              const filteredTtt =
                tttHistFilter === 'all' ? allTtt : allTtt.filter((m) => m.mode === tttHistFilter);

              const statCells =
                tttHistFilter === 'pvp'
                  ? [
                      { label: 'Partidas', value: filteredTtt.length, cls: 'text-zinc-100' },
                      {
                        label: 'J1 (X)',
                        value: filteredTtt.filter((m) => m.outcomeLabel && m.outcomeLabel.includes('J1')).length,
                        cls: 'text-emerald-300'
                      },
                      {
                        label: 'Empates',
                        value: filteredTtt.filter((m) => m.outcome === 'draw').length,
                        cls: 'text-zinc-200'
                      },
                      {
                        label: 'J2 (O)',
                        value: filteredTtt.filter((m) => m.outcomeLabel && m.outcomeLabel.includes('J2')).length,
                        cls: 'text-amber-300'
                      }
                    ]
                  : [
                      { label: 'Partidas', value: filteredTtt.length, cls: 'text-zinc-100' },
                      {
                        label: 'Vitórias',
                        value: filteredTtt.filter((m) => m.outcome === 'win').length,
                        cls: 'text-emerald-300'
                      },
                      {
                        label: 'Empates',
                        value: filteredTtt.filter((m) => m.outcome === 'draw').length,
                        cls: 'text-zinc-200'
                      },
                      {
                        label: 'Derrotas',
                        value: filteredTtt.filter((m) => m.outcome === 'lose').length,
                        cls: 'text-rose-300'
                      }
                    ];

              return (
                <div className="space-y-3">
                  <div className="grid grid-cols-4 gap-1.5 bg-zinc-900/60 border border-zinc-800/80 rounded-2xl p-2.5 text-center tabular-nums">
                    {statCells.map((st) => (
                      <div key={'ttt_st_' + st.label}>
                        <span className="text-[10px] text-zinc-400 block">{st.label}</span>
                        <strong className={'text-sm font-extrabold ' + st.cls}>{st.value}</strong>
                      </div>
                    ))}
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <div className="grid grid-cols-3 gap-1 bg-zinc-950 p-1 rounded-xl border border-zinc-800/80 flex-1">
                      {[
                        { id: 'all', label: 'Todos' },
                        { id: 'ai', label: 'Contra IA' },
                        { id: 'pvp', label: '2 Jogadores' }
                      ].map((f) => (
                        <button
                          key={'ttt_hf_' + f.id}
                          type="button"
                          onClick={() => {
                            setTttHistFilter(f.id);
                            setConfirmClearTttHist(false);
                          }}
                          className={'py-1 px-2 rounded-lg text-[11px] font-bold transition ' + (
                            tttHistFilter === f.id
                              ? 'bg-zinc-800 text-zinc-100'
                              : 'text-zinc-400 hover:text-zinc-200'
                          )}
                        >
                          {f.label}
                        </button>
                      ))}
                    </div>
                    {allTtt.length > 0 && (
                      confirmClearTttHist ? (
                        <button
                          type="button"
                          onClick={() => {
                            clearGameHistoryByType('tictactoe');
                            setConfirmClearTttHist(false);
                          }}
                          className="px-2.5 py-1.5 rounded-xl bg-rose-500/20 border border-rose-500/40 text-rose-300 text-[11px] font-bold shrink-0"
                        >
                          Confirmar?
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmClearTttHist(true)}
                          title="Limpar histórico do Jogo da Velha"
                          className="p-2 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-rose-400 transition shrink-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )
                    )}
                  </div>

                  {filteredTtt.length > 0 ? (
                    <div className="space-y-2">
                      {filteredTtt.map((item) => (
                        <div
                          key={item.id}
                          className="bg-zinc-900/70 border border-zinc-800/80 rounded-2xl px-3.5 py-2.5 flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0 space-y-0.5">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span
                                className={
                                  'px-2 py-0.5 rounded-lg text-[10px] font-extrabold border ' +
                                  (item.outcome === 'win'
                                    ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300'
                                    : item.outcome === 'lose'
                                      ? 'bg-rose-500/15 border-rose-500/35 text-rose-300'
                                      : 'bg-zinc-800 border-zinc-700 text-zinc-300')
                                }
                              >
                                {item.outcomeLabel}
                              </span>
                              <span className="px-1.5 py-0.5 rounded-md bg-zinc-950 border border-zinc-800 text-[10px] font-semibold text-zinc-400">
                                {item.mode === 'ai'
                                  ? `I.A. (${item.difficulty === 'unbeatable' ? 'Imbatível' : 'Normal'})`
                                  : '2 Jogadores'}
                              </span>
                            </div>
                            <p className="text-[11px] text-zinc-400 truncate">
                              Saída: <strong className="text-zinc-300 font-semibold">{item.starterLabel}</strong> • {item.movesCount || 0} jogadas
                            </p>
                          </div>
                          <span className="text-[10px] text-zinc-500 tabular-nums shrink-0">{item.playedAt}</span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="bg-zinc-900/50 border border-zinc-800/80 rounded-2xl p-6 text-center space-y-1">
                      <p className="text-xs font-bold text-zinc-300">Nenhuma partida registrada</p>
                      <p className="text-[11px] text-zinc-500">
                        Finalize uma rodada contra a I.A. ou em 2 Jogadores para aparecer aqui.
                      </p>
                    </div>
                  )}
                </div>
              );
            })() : (
              <>
            <div className="bg-zinc-900/50 border border-zinc-800/70 rounded-2xl px-3 py-2 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-zinc-300 truncate">
                  {tttConfigSummary}
                </span>
                <button
                  type="button"
                  onClick={() => setTttConfigOpen((prev) => !prev)}
                  className="px-2.5 py-1 rounded-lg bg-zinc-950 border border-zinc-800 text-[11px] font-bold text-emerald-300 flex items-center gap-1 shrink-0"
                >
                  <SlidersHorizontal className="w-3 h-3" />
                  <span>{tttConfigOpen ? 'Ocultar' : 'Ajustar'}</span>
                </button>
              </div>

              {tttConfigOpen && (
                <div className="space-y-1.5 pt-1.5 border-t border-zinc-800/70">
                  <div className="grid grid-cols-2 gap-1 bg-zinc-950 p-1 rounded-xl border border-zinc-800/70">
                    <button
                      type="button"
                      onClick={() => resetTttRound('ai', tttDifficulty, tttStarter, true)}
                      className={'py-1.5 px-2 rounded-lg text-xs font-bold whitespace-nowrap truncate transition-colors ' + (
                        tttMode === 'ai'
                          ? 'bg-emerald-500 text-zinc-950'
                          : 'text-zinc-400 hover:text-zinc-200'
                      )}
                    >
                      Contra IA
                    </button>
                    <button
                      type="button"
                      onClick={() => resetTttRound('pvp', tttDifficulty, 'human', true)}
                      className={'py-1.5 px-2 rounded-lg text-xs font-bold whitespace-nowrap truncate transition-colors ' + (
                        tttMode === 'pvp'
                          ? 'bg-emerald-500 text-zinc-950'
                          : 'text-zinc-400 hover:text-zinc-200'
                      )}
                    >
                      2 Jogadores
                    </button>
                  </div>

                  {tttMode === 'ai' && (
                    <div className="flex items-center justify-between gap-1.5">
                      <div className="grid grid-cols-2 gap-1 flex-1">
                        <button
                          type="button"
                          onClick={() => resetTttRound('ai', 'normal', tttStarter, false)}
                          className={'py-1 px-1.5 rounded-lg text-[11px] font-bold border whitespace-nowrap truncate transition-colors ' + (
                            tttDifficulty === 'normal'
                              ? 'bg-amber-500/15 border-amber-500/40 text-amber-300'
                              : 'bg-zinc-950/60 border-zinc-800/70 text-zinc-400 hover:text-zinc-200'
                          )}
                        >
                          Normal
                        </button>
                        <button
                          type="button"
                          onClick={() => resetTttRound('ai', 'unbeatable', tttStarter, false)}
                          className={'py-1 px-1.5 rounded-lg text-[11px] font-bold border whitespace-nowrap truncate transition-colors ' + (
                            tttDifficulty === 'unbeatable'
                              ? 'bg-violet-500/15 border-violet-500/40 text-violet-300'
                              : 'bg-zinc-950/60 border-zinc-800/70 text-zinc-400 hover:text-zinc-200'
                          )}
                        >
                          Imbatível
                        </button>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => resetTttRound('ai', tttDifficulty, 'human', false)}
                          className={'px-2 py-1 rounded-lg text-[10px] font-bold border whitespace-nowrap transition-colors ' + (
                            tttStarter === 'human'
                              ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                              : 'bg-zinc-950/60 border-zinc-800/70 text-zinc-400'
                          )}
                        >
                          Você (X)
                        </button>
                        <button
                          type="button"
                          onClick={() => resetTttRound('ai', tttDifficulty, 'ai', false)}
                          className={'px-2 py-1 rounded-lg text-[10px] font-bold border whitespace-nowrap transition-colors ' + (
                            tttStarter === 'ai'
                              ? 'bg-amber-500/15 border-amber-500/40 text-amber-300'
                              : 'bg-zinc-950/60 border-zinc-800/70 text-zinc-400'
                          )}
                        >
                          IA (O)
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Placar da sessão */}
            <div className="grid grid-cols-3 gap-2">
              <div className="bg-zinc-900/60 border border-zinc-800/80 rounded-2xl p-2 text-center">
                <span className="text-[10px] text-emerald-400 font-semibold block">
                  {tttMode === 'ai' ? 'Você (X)' : 'Jogador 1 (X)'}
                </span>
                <span className="text-base font-extrabold text-zinc-100 tabular-nums">
                  {tttScore.x}
                </span>
              </div>
              <div className="bg-zinc-900/60 border border-zinc-800/80 rounded-2xl p-2 text-center">
                <span className="text-[10px] text-zinc-400 font-semibold block">Empates</span>
                <span className="text-base font-extrabold text-zinc-200 tabular-nums">
                  {tttScore.draws}
                </span>
              </div>
              <div className="bg-zinc-900/60 border border-zinc-800/80 rounded-2xl p-2 text-center">
                <span className="text-[10px] text-amber-400 font-semibold block">
                  {tttMode === 'ai' ? `IA (${tttDifficulty === 'unbeatable' ? 'Máx' : 'Norm'})` : 'Jogador 2 (O)'}
                </span>
                <span className="text-base font-extrabold text-zinc-100 tabular-nums">
                  {tttScore.o}
                </span>
              </div>
            </div>

            {/* Status da rodada */}
            <div className={'rounded-2xl px-3.5 py-2 border text-center ' + (
              tttResult.winner === 'X'
                ? 'bg-emerald-500/10 border-emerald-500/35 text-emerald-300'
                : tttResult.winner === 'O'
                  ? 'bg-amber-500/10 border-amber-500/35 text-amber-300'
                  : 'bg-zinc-900/60 border-zinc-800/80 text-zinc-200'
            )}>
              <span className="text-xs font-bold">{tttStatusText}</span>
            </div>

            {/* Tabuleiro 3x3 */}
            <div className="w-full max-w-[310px] mx-auto bg-zinc-900/80 border border-zinc-800 rounded-3xl p-3">
              <div className="grid grid-cols-3 grid-rows-3 gap-2.5 aspect-square w-full">
                {tttCells.map((cell, idx) => {
                  const isWinCell = tttResult.line.includes(idx);
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleTttCellClick(idx)}
                      className={'rounded-2xl border flex items-center justify-center transition-colors duration-100 ' + (
                        isWinCell
                          ? cell === 'X'
                            ? 'bg-emerald-500/25 border-emerald-400 text-emerald-300'
                            : 'bg-amber-500/25 border-amber-400 text-amber-300'
                          : 'bg-zinc-950 border-zinc-800/90 hover:border-zinc-700'
                      )}
                    >
                      {cell === 'X' && (
                        <svg viewBox="0 0 40 40" className="w-11 h-11 text-emerald-400 apx-mark-pop" aria-hidden="true">
                          <line x1="9" y1="9" x2="31" y2="31" stroke="currentColor" strokeWidth="4.5" strokeLinecap="round" />
                          <line x1="31" y1="9" x2="9" y2="31" stroke="currentColor" strokeWidth="4.5" strokeLinecap="round" />
                        </svg>
                      )}
                      {cell === 'O' && (
                        <svg viewBox="0 0 40 40" className="w-11 h-11 text-amber-400 apx-mark-pop" aria-hidden="true">
                          <circle cx="20" cy="20" r="11.5" fill="none" stroke="currentColor" strokeWidth="4.5" />
                        </svg>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 max-w-[310px] mx-auto">
              <button
                type="button"
                onClick={() => resetTttRound(tttMode, tttDifficulty, tttStarter, false)}
                className="flex-1 py-2.5 px-3 rounded-xl bg-emerald-500 text-zinc-950 text-xs font-extrabold flex items-center justify-center gap-1.5 transition active:scale-95"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Nova rodada</span>
              </button>
              <button
                type="button"
                onClick={() => resetTttRound(tttMode, tttDifficulty, tttStarter, true)}
                className="py-2.5 px-3.5 rounded-xl bg-zinc-900 border border-zinc-800 text-xs font-bold text-zinc-300 hover:text-zinc-100 transition"
              >
                Zerar placar
              </button>
            </div>
              </>
            )}
          </div>
        </div>
      </div>
    );
  }

  // ==========================================================
  // TELA 2: DAMAS BRASILEIRAS (8x8) COM ANIMAÇÕES
  // ==========================================================
  const chkHistoryCount = gameMatchHistory.filter((m) => m.game === 'checkers').length;
  const chkStartLabel =
    checkersStartMode === 'random'
      ? 'Aleatório'
      : checkersStartMode === 'p1'
        ? mode === 'ai'
          ? 'Você'
          : 'J1 Verde'
        : mode === 'ai'
          ? 'I.A.'
          : 'J2 Âmbar';
  const chkConfigSummary =
    mode === 'ai'
      ? `Contra IA • ${diffLabels[difficulty]} • Saída: ${chkStartLabel}`
      : `2 Jogadores • Saída: ${chkStartLabel}`;

  return (
    <div className="fixed inset-0 z-50 bg-[#09090B] flex flex-col">
      <div className="w-full max-w-md mx-auto h-full flex flex-col bg-[#09090B] sm:border-x sm:border-zinc-900 overflow-hidden">
        <div className="flex items-center justify-between gap-2 px-4 py-3 border-b border-zinc-800/80 bg-zinc-900/60 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => {
                if (checkersSubTab === 'history') {
                  setCheckersSubTab('play');
                  setConfirmClearChkHist(false);
                  return;
                }
                clearAllTimers();
                setAnimStep(null);
                setAiThinking(false);
                onSelectGame(null);
              }}
              title={checkersSubTab === 'history' ? 'Voltar para a partida' : 'Voltar ao menu de jogos'}
              className="p-1.5 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-300 hover:text-emerald-400 transition shrink-0"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <div className="min-w-0">
              <h3 className="text-sm font-extrabold text-zinc-100 leading-tight truncate">
                {checkersSubTab === 'history' ? 'Histórico • Damas' : 'Damas Brasileiras'}
              </h3>
              <p className="text-[10px] text-zinc-400 truncate">
                {checkersSubTab === 'history'
                  ? `${chkHistoryCount} ${chkHistoryCount === 1 ? 'partida registrada' : 'partidas registradas'}`
                  : 'Tabuleiro 8×8 • Regras brasileiras'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {checkersSubTab === 'play' && (
              <button
                type="button"
                onClick={() => setCheckersRulesOpen((prev) => !prev)}
                title="Regras brasileiras"
                aria-label="Regras brasileiras"
                className={'p-1.5 rounded-xl border transition shrink-0 ' + (
                  checkersRulesOpen
                    ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                    : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-zinc-200'
                )}
              >
                <HelpCircle className="w-4 h-4" />
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setCheckersSubTab((prev) => (prev === 'history' ? 'play' : 'history'));
                setConfirmClearChkHist(false);
              }}
              title={checkersSubTab === 'history' ? 'Voltar à partida' : 'Ver histórico de partidas'}
              className={'px-2.5 py-1.5 rounded-xl border text-[11px] font-bold flex items-center gap-1 transition shrink-0 ' + (
                checkersSubTab === 'history'
                  ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                  : 'bg-zinc-900 border-zinc-800 text-zinc-300 hover:text-emerald-400'
              )}
            >
              <History className="w-3.5 h-3.5" />
              <span className="tabular-nums">{chkHistoryCount}</span>
            </button>
            <button
              type="button"
              onClick={() => setSoundEnabled((prev) => !prev)}
              title={soundEnabled ? 'Silenciar sons' : 'Ativar sons'}
              aria-label={soundEnabled ? 'Silenciar sons' : 'Ativar sons'}
              className={'p-1.5 rounded-xl bg-zinc-900 border border-zinc-800 transition shrink-0 ' + (
                soundEnabled ? 'text-emerald-400 hover:text-emerald-300' : 'text-zinc-500 hover:text-zinc-300'
              )}
            >
              {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={() => {
                clearAllTimers();
                onClose();
              }}
              title="Fechar jogos"
              className="p-1.5 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-zinc-100 transition shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3">
          {checkersSubTab === 'history' ? (() => {
            const allChk = gameMatchHistory.filter((m) => m.game === 'checkers');
            const filteredChk =
              checkersHistFilter === 'all' ? allChk : allChk.filter((m) => m.mode === checkersHistFilter);

            const chkStatCells =
              checkersHistFilter === 'pvp'
                ? [
                    { label: 'Partidas', value: filteredChk.length, cls: 'text-zinc-100' },
                    {
                      label: 'J1 (Verde)',
                      value: filteredChk.filter((m) => m.outcomeLabel && m.outcomeLabel.includes('J1')).length,
                      cls: 'text-emerald-300'
                    },
                    {
                      label: 'Empates',
                      value: filteredChk.filter((m) => m.outcome === 'draw').length,
                      cls: 'text-zinc-200'
                    },
                    {
                      label: 'J2 (Âmbar)',
                      value: filteredChk.filter((m) => m.outcomeLabel && m.outcomeLabel.includes('J2')).length,
                      cls: 'text-amber-300'
                    }
                  ]
                : [
                    { label: 'Partidas', value: filteredChk.length, cls: 'text-zinc-100' },
                    {
                      label: 'Vitórias',
                      value: filteredChk.filter((m) => m.outcome === 'win').length,
                      cls: 'text-emerald-300'
                    },
                    {
                      label: 'Empates',
                      value: filteredChk.filter((m) => m.outcome === 'draw').length,
                      cls: 'text-zinc-200'
                    },
                    {
                      label: 'Derrotas',
                      value: filteredChk.filter((m) => m.outcome === 'lose').length,
                      cls: 'text-rose-300'
                    }
                  ];

            return (
              <div className="space-y-3">
                <div className="grid grid-cols-4 gap-1.5 bg-zinc-900/60 border border-zinc-800/80 rounded-2xl p-2.5 text-center tabular-nums">
                  {chkStatCells.map((st) => (
                    <div key={'chk_st_' + st.label}>
                      <span className="text-[10px] text-zinc-400 block">{st.label}</span>
                      <strong className={'text-sm font-extrabold ' + st.cls}>{st.value}</strong>
                    </div>
                  ))}
                </div>

                <div className="flex items-center justify-between gap-2">
                  <div className="grid grid-cols-3 gap-1 bg-zinc-950 p-1 rounded-xl border border-zinc-800/80 flex-1">
                    {[
                      { id: 'all', label: 'Todos' },
                      { id: 'ai', label: 'Contra IA' },
                      { id: 'pvp', label: '2 Jogadores' }
                    ].map((f) => (
                      <button
                        key={'chk_hf_' + f.id}
                        type="button"
                        onClick={() => {
                          setCheckersHistFilter(f.id);
                          setConfirmClearChkHist(false);
                        }}
                        className={'py-1 px-2 rounded-lg text-[11px] font-bold transition ' + (
                          checkersHistFilter === f.id
                            ? 'bg-zinc-800 text-zinc-100'
                            : 'text-zinc-400 hover:text-zinc-200'
                        )}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                  {allChk.length > 0 && (
                    confirmClearChkHist ? (
                      <button
                        type="button"
                        onClick={() => {
                          clearGameHistoryByType('checkers');
                          setConfirmClearChkHist(false);
                        }}
                        className="px-2.5 py-1.5 rounded-xl bg-rose-500/20 border border-rose-500/40 text-rose-300 text-[11px] font-bold shrink-0"
                      >
                        Confirmar?
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmClearChkHist(true)}
                        title="Limpar histórico de Damas"
                        className="p-2 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-rose-400 transition shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )
                  )}
                </div>

                {filteredChk.length > 0 ? (
                  <div className="space-y-2">
                    {filteredChk.map((item) => (
                      <div
                        key={item.id}
                        className="bg-zinc-900/70 border border-zinc-800/80 rounded-2xl px-3.5 py-2.5 flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0 space-y-0.5">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span
                              className={
                                'px-2 py-0.5 rounded-lg text-[10px] font-extrabold border ' +
                                (item.outcome === 'win'
                                  ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300'
                                  : item.outcome === 'lose'
                                    ? 'bg-rose-500/15 border-rose-500/35 text-rose-300'
                                    : 'bg-zinc-800 border-zinc-700 text-zinc-300')
                              }
                            >
                              {item.outcomeLabel}
                            </span>
                            <span className="px-1.5 py-0.5 rounded-md bg-zinc-950 border border-zinc-800 text-[10px] font-semibold text-zinc-400">
                              {item.mode === 'ai'
                                ? `I.A. (${diffLabels[item.difficulty] || item.difficulty})`
                                : '2 Jogadores'}
                            </span>
                          </div>
                          <p className="text-[11px] text-zinc-400 truncate">
                            Saída: <strong className="text-zinc-300 font-semibold">{item.starterLabel}</strong>
                            {item.startMode === 'random' ? ' (Sorteio)' : ''}
                            {item.remainingPieces ? ` • Placar ${item.remainingPieces}` : ''}
                          </p>
                        </div>
                        <span className="text-[10px] text-zinc-500 tabular-nums shrink-0">{item.playedAt}</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="bg-zinc-900/50 border border-zinc-800/80 rounded-2xl p-6 text-center space-y-1">
                    <p className="text-xs font-bold text-zinc-300">Nenhuma partida registrada</p>
                    <p className="text-[11px] text-zinc-500">
                      Finalize uma partida contra a I.A. ou em 2 Jogadores para aparecer aqui.
                    </p>
                  </div>
                )}
              </div>
            );
          })() : (
            <>
          {checkersRulesOpen && (
            <div className="bg-zinc-900/90 border border-zinc-800 rounded-2xl px-3.5 py-2.5 text-[11px] text-zinc-300 leading-relaxed">
              <strong className="text-emerald-300">Regras brasileiras:</strong> captura obrigatória pelo maior número de peças, captura para trás permitida e Dama com movimento livre na diagonal.
            </div>
          )}

          <div className="bg-zinc-900/50 border border-zinc-800/70 rounded-2xl px-3 py-2 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold text-zinc-300 truncate">
                {chkConfigSummary}
              </span>
              <button
                type="button"
                onClick={() => setCheckersConfigOpen((prev) => !prev)}
                className="px-2.5 py-1 rounded-lg bg-zinc-950 border border-zinc-800 text-[11px] font-bold text-emerald-300 flex items-center gap-1 shrink-0"
              >
                <SlidersHorizontal className="w-3 h-3" />
                <span>{checkersConfigOpen ? 'Ocultar' : 'Ajustar'}</span>
              </button>
            </div>

            {checkersConfigOpen && (
              <div className="space-y-1.5 pt-1.5 border-t border-zinc-800/70">
                <div className="grid grid-cols-2 gap-1 bg-zinc-950 p-1 rounded-xl border border-zinc-800/70">
                  <button
                    type="button"
                    onClick={() => resetGame('ai', difficulty)}
                    className={'py-1.5 px-2 rounded-lg text-xs font-bold whitespace-nowrap truncate transition-colors ' + (
                      mode === 'ai'
                        ? 'bg-emerald-500 text-zinc-950'
                        : 'text-zinc-400 hover:text-zinc-200'
                    )}
                  >
                    Contra IA
                  </button>
                  <button
                    type="button"
                    onClick={() => resetGame('pvp', difficulty)}
                    className={'py-1.5 px-2 rounded-lg text-xs font-bold whitespace-nowrap truncate transition-colors ' + (
                      mode === 'pvp'
                        ? 'bg-emerald-500 text-zinc-950'
                        : 'text-zinc-400 hover:text-zinc-200'
                    )}
                  >
                    2 Jogadores
                  </button>
                </div>

                {mode === 'ai' && (
                  <div className="grid grid-cols-4 gap-1">
                    {['easy', 'medium', 'hard', 'master'].map((lvl) => (
                      <button
                        key={lvl}
                        type="button"
                        onClick={() => resetGame('ai', lvl)}
                        className={'py-1 px-1 rounded-lg text-[11px] font-bold border whitespace-nowrap truncate transition-colors ' + (
                          difficulty === lvl
                            ? lvl === 'master'
                              ? 'bg-violet-500/15 border-violet-500/40 text-violet-300'
                              : lvl === 'hard'
                                ? 'bg-rose-500/15 border-rose-500/40 text-rose-300'
                                : lvl === 'medium'
                                  ? 'bg-amber-500/15 border-amber-500/40 text-amber-300'
                                  : 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                            : 'bg-zinc-950/60 border-zinc-800/70 text-zinc-400 hover:text-zinc-200'
                        )}
                      >
                        {diffLabels[lvl]}
                      </button>
                    ))}
                  </div>
                )}

                <div className="flex items-center justify-between gap-1.5 pt-0.5">
                  <span className="text-[10px] font-semibold text-zinc-400 pl-1 shrink-0">
                    Saída:
                  </span>
                  <div className="grid grid-cols-3 gap-1 flex-1">
                    {[
                      { id: 'random', label: 'Aleatório' },
                      { id: 'p1', label: mode === 'ai' ? 'Você' : 'J1 Verde' },
                      { id: 'p2', label: mode === 'ai' ? 'I.A.' : 'J2 Âmbar' }
                    ].map((opt) => (
                      <button
                        key={'chk_start_' + opt.id}
                        type="button"
                        onClick={() => resetGame(mode, difficulty, opt.id)}
                        className={'py-1 px-1.5 rounded-lg text-[10px] font-bold border whitespace-nowrap truncate transition-colors ' + (
                          checkersStartMode === opt.id
                            ? 'bg-sky-500/15 border-sky-500/40 text-sky-300'
                            : 'bg-zinc-950/60 border-zinc-800/70 text-zinc-400 hover:text-zinc-200'
                        )}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="bg-zinc-900/60 border border-zinc-800/80 rounded-2xl px-3.5 py-2 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className="w-3 h-3 rounded-full bg-emerald-400 ring-2 ring-emerald-400/30 shrink-0" />
              <div className="min-w-0">
                <span className="text-[10px] text-zinc-400 block leading-none">
                  {mode === 'ai' ? 'Você' : 'Jogador 1'}
                </span>
                <span className="text-xs font-extrabold text-zinc-100 tabular-nums">
                  {counts.p1} {counts.p1 === 1 ? 'peça' : 'peças'}
                </span>
              </div>
            </div>

            <div className="text-center px-2 min-w-0 flex-1">
              <span className={'text-[11px] font-bold block truncate ' + (
                gameResult.status === 'win'
                  ? 'text-emerald-300'
                  : mustCapture || chainState
                    ? 'text-amber-300'
                    : 'text-zinc-200'
              )}>
                {statusText}
              </span>
            </div>

            <div className="flex items-center gap-2 min-w-0">
              <div className="text-right min-w-0">
                <span className="text-[10px] text-zinc-400 block leading-none">
                  {mode === 'ai' ? `IA (${diffLabels[difficulty]})` : 'Jogador 2'}
                </span>
                <span className="text-xs font-extrabold text-zinc-100 tabular-nums">
                  {counts.p2} {counts.p2 === 1 ? 'peça' : 'peças'}
                </span>
              </div>
              <span className="w-3 h-3 rounded-full bg-amber-400 ring-2 ring-amber-400/30 shrink-0" />
            </div>
          </div>

          {gameResult.status !== 'playing' && (
            <div className="bg-emerald-500/10 border border-emerald-500/35 rounded-2xl p-3 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-xl bg-emerald-500/20 text-emerald-300 flex items-center justify-center shrink-0">
                  <Trophy className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-extrabold text-zinc-100 truncate">{statusText}</p>
                  <p className="text-[10px] text-zinc-400">Toque em Jogar de novo para outra partida.</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => resetGame(mode, difficulty)}
                className="px-3 py-1.5 rounded-xl bg-emerald-500 text-zinc-950 text-[11px] font-extrabold whitespace-nowrap shrink-0"
              >
                Jogar de novo
              </button>
            </div>
          )}

          {/* Tabuleiro 8x8 com animação leve via translate3d */}
          <div className="w-full max-w-[360px] mx-auto bg-zinc-900/80 border border-zinc-800 rounded-2xl p-1.5">
            <div className="relative aspect-square w-full rounded-xl overflow-hidden border border-zinc-800/90">
              <div className="grid grid-cols-8 grid-rows-8 w-full h-full">
                {board.map((row, r) =>
                  row.map((cell, c) => {
                    const isDark = (r + c) % 2 === 1;
                    const key = `${r},${c}`;
                    const isSel = selected && selected.r === r && selected.c === c;
                    const isTarget = !isAnimating && activeTargetMap.has(key);
                    const isLastFrom = lastMove && lastMove.fromR === r && lastMove.fromC === c;
                    const isLastTo = lastMove && lastMove.toR === r && lastMove.toC === c;
                    const isMovingOrigin = animStep && animStep.fromR === r && animStep.fromC === c;
                    const isBeingCaptured = animStep && animStep.capR === r && animStep.capC === c;

                    const isForcedHighlight =
                      gameResult.status === 'playing' &&
                      !aiThinking &&
                      !isAnimating &&
                      (mode === 'pvp' || turn === 1) &&
                      (mustCapture || Boolean(chainState)) &&
                      movableOriginSet.has(key);

                    const owner = checkersOwner(cell);
                    const king = checkersIsKing(cell);

                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => handleSquareClick(r, c)}
                        className={'relative flex items-center justify-center select-none transition-colors duration-100 ' + (
                          !isDark
                            ? 'bg-zinc-900/40'
                            : isBeingCaptured
                              ? 'bg-rose-500/25'
                              : isSel
                                ? 'bg-emerald-500/25'
                                : isTarget
                                  ? 'bg-emerald-500/15'
                                  : isLastFrom || isLastTo
                                    ? 'bg-amber-500/15'
                                    : 'bg-zinc-950'
                        )}
                      >
                        {isTarget && cell === 0 && (
                          <span className={'w-3 h-3 rounded-full ' + (
                            mustCapture || chainState
                              ? 'bg-amber-400/90'
                              : 'bg-emerald-400/80'
                          )} />
                        )}

                        {owner !== 0 && !isMovingOrigin && (
                          renderPieceDisc(
                            owner,
                            king,
                            isBeingCaptured
                              ? (animStep.active
                                  ? 'transition-transform duration-150 scale-0'
                                  : 'transition-transform duration-150 scale-105 ring-1 ring-rose-400')
                              : isSel
                                ? 'scale-105 ring-2 ring-white/80'
                                : isForcedHighlight
                                  ? 'ring-1 ring-amber-300/80'
                                  : ''
                          )
                        )}
                      </button>
                    );
                  })
                )}
              </div>

              {/* Peça flutuante deslizando via GPU (translate3d) */}
              {animStep && (
                <div
                  key={animStep.id}
                  className="pointer-events-none absolute top-0 left-0 z-20 flex items-center justify-center"
                  style={{
                    width: '12.5%',
                    height: '12.5%',
                    transform: 'translate3d(' +
                      ((animStep.active ? animStep.toC : animStep.fromC) * 100) + '%, ' +
                      ((animStep.active ? animStep.toR : animStep.fromR) * 100) + '%, 0)',
                    transition: animStep.active
                      ? 'transform 140ms cubic-bezier(0.2, 0.8, 0.2, 1)'
                      : 'none',
                    willChange: 'transform'
                  }}
                >
                  {renderPieceDisc(
                    checkersOwner(animStep.piece),
                    checkersIsKing(animStep.piece),
                    'scale-105 ring-1 ring-white/60'
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 max-w-[360px] mx-auto">
            <button
              type="button"
              onClick={handleUndo}
              disabled={history.length === 0 || aiThinking || isAnimating}
              className="flex-1 py-2.5 px-3 rounded-xl bg-zinc-900 border border-zinc-800 text-xs font-bold text-zinc-200 disabled:opacity-40 flex items-center justify-center gap-1.5 transition"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Desfazer</span>
            </button>
            <button
              type="button"
              onClick={() => resetGame(mode, difficulty)}
              className="flex-1 py-2.5 px-3 rounded-xl bg-zinc-900 border border-zinc-800 hover:border-emerald-500/40 text-xs font-bold text-emerald-300 flex items-center justify-center gap-1.5 transition"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Nova partida</span>
            </button>
          </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default function App() {
  const [state, setState] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        const todayKey = getTodayKey();
        const isNewStepDay = parsed.lastStepDate && parsed.lastStepDate !== todayKey;
        const isNewWaterDay = parsed.waterDate && parsed.waterDate !== todayKey;
        const isNewCalorieDay = parsed.calorieDate && parsed.calorieDate !== todayKey;
        const routines = Array.isArray(parsed.routines) ? parsed.routines : [];
        const selectedRoutineId = routines.some((r) => r.id === parsed.selectedRoutineId)
          ? parsed.selectedRoutineId
          : routines[0]?.id || null;
        const workoutCount = Number.isFinite(Number(parsed.workoutCount)) ? Number(parsed.workoutCount) : 0;
        const exerciseHistory =
          parsed.exerciseHistory && typeof parsed.exerciseHistory === 'object'
            ? parsed.exerciseHistory
            : {};
        const workoutLogs = Array.isArray(parsed.workoutLogs) ? parsed.workoutLogs : [];

        const restPresets =
          Array.isArray(parsed.restPresets) && parsed.restPresets.length > 0
            ? parsed.restPresets.map((n) => clampRange(Number(n), MIN_REST_SEC, MAX_REST_SEC, 60))
            : DEFAULT_REST_PRESETS;
        const defaultRest = clampRange(
          Number(parsed.restDefaultSeconds),
          MIN_REST_SEC,
          MAX_REST_SEC,
          restPresets[2] || 90
        );

        const cleanAge = clampAge(parsed.profile?.age ?? DEFAULT_STATE.profile.age);
        const cleanHeight = clampHeightCm(parsed.profile?.height ?? DEFAULT_STATE.profile.height, 171);
        const cleanWeight = clampWeightKg(parsed.profile?.weight ?? DEFAULT_STATE.profile.weight);
        const wFreq = parsed.workoutFreq || DEFAULT_STATE.workoutFreq;
        const cFreq = parsed.cardioFreq || DEFAULT_STATE.cardioFreq;
        const mRate = parsed.metabolismRate || DEFAULT_STATE.metabolismRate;
        const computedTargets = computeCalculatedPhaseTargets({
          weightKg: cleanWeight,
          heightCm: cleanHeight,
          age: cleanAge,
          workoutFreq: wFreq,
          cardioFreq: cFreq,
          metabolismRate: mRate
        });
        const overrides = {
          cutting: Boolean(parsed.customPhaseOverrides?.cutting),
          maintenance: Boolean(parsed.customPhaseOverrides?.maintenance),
          bulking: Boolean(parsed.customPhaseOverrides?.bulking)
        };
        const savedTargets = parsed.phaseCalorieTargets || {};
        const mergedTargets = {
          cutting: overrides.cutting
            ? clampCalorieGoal(savedTargets.cutting ?? computedTargets.cutting)
            : computedTargets.cutting,
          maintenance: overrides.maintenance
            ? clampCalorieGoal(savedTargets.maintenance ?? computedTargets.maintenance)
            : computedTargets.maintenance,
          bulking: overrides.bulking
            ? clampCalorieGoal(savedTargets.bulking ?? computedTargets.bulking)
            : computedTargets.bulking
        };

        return {
          ...DEFAULT_STATE,
          ...parsed,
          subscriptions: Array.isArray(parsed.subscriptions) ? parsed.subscriptions : [],
          subscriptionsIncludeInMonth: parsed.subscriptionsIncludeInMonth === undefined ? true : Boolean(parsed.subscriptionsIncludeInMonth),
          waterGoal: clampWaterGoal(parsed.waterGoal ?? DEFAULT_STATE.waterGoal),
          waterDate: todayKey,
          waterLogs: isNewWaterDay ? [] : Array.isArray(parsed.waterLogs) ? parsed.waterLogs : [],
          drinkPresets:
            Array.isArray(parsed.drinkPresets) && parsed.drinkPresets.length > 0
              ? parsed.drinkPresets
              : DEFAULT_DRINK_PRESETS,
          calorieGoal: clampCalorieGoal(parsed.calorieGoal ?? DEFAULT_STATE.calorieGoal),
          caloriePhase: parsed.caloriePhase || 'maintenance',
          workoutFreq: wFreq,
          cardioFreq: cFreq,
          metabolismRate: mRate,
          phaseCalorieTargets: mergedTargets,
          customPhaseOverrides: overrides,
          calorieDate: todayKey,
          calorieLogs: isNewCalorieDay
            ? []
            : Array.isArray(parsed.calorieLogs)
            ? parsed.calorieLogs
            : [],
          mealPresets:
            Array.isArray(parsed.mealPresets) && parsed.mealPresets.length > 0
              ? parsed.mealPresets
              : DEFAULT_MEAL_PRESETS,
          hydrationReminder: {
            ...DEFAULT_STATE.hydrationReminder,
            ...(parsed.hydrationReminder || {}),
            intervalMinutes: clampRange(
              Number(parsed.hydrationReminder?.intervalMinutes),
              MIN_REMINDER_MIN,
              MAX_REMINDER_MIN,
              60
            ),
            customTimes: Array.isArray(parsed.hydrationReminder?.customTimes)
              ? parsed.hydrationReminder.customTimes
              : DEFAULT_STATE.hydrationReminder.customTimes
          },
          ambientSound: {
            ...DEFAULT_STATE.ambientSound,
            ...(parsed.ambientSound || {}),
            volumeLevel: clampRange(
              Number(parsed.ambientSound?.volumeLevel) || 2,
              1,
              5,
              2
            )
          },
          restPresets,
          restDefaultSeconds: defaultRest,
          steps: isNewStepDay ? 0 : Number(parsed.steps) || 0,
          lastStepDate: todayKey,
          userExercises: Array.isArray(parsed.userExercises) ? parsed.userExercises : [],
          routines,
          selectedRoutineId,
          workoutCount,
          exerciseHistory,
          workoutLogs,
          alarms: (parsed.alarms || DEFAULT_ALARMS).map((a, idx) => ({
            ...a,
            notiId: a.notiId || 1000 + idx + 1,
            scheduleMode: a.scheduleMode || 'weekly',
            specificDates: Array.isArray(a.specificDates) ? a.specificDates : []
          })),
          profile: {
            ...DEFAULT_STATE.profile,
            ...(parsed.profile || {}),
            age: cleanAge,
            height: cleanHeight,
            weight: cleanWeight
          }
        };
      }
    } catch (e) {
      console.error('Erro ao carregar dados:', e);
    }
    return DEFAULT_STATE;
  });

  const [activeTab, setActiveTab] = useState('today');
  const [workoutSubTab, setWorkoutSubTab] = useState('workout'); // 'workout' | 'history'
  const [activeSession, setActiveSession] = useState(null);
  const [swipedSessionSetId, setSwipedSessionSetId] = useState(null);
  const [showSessionSetLegend, setShowSessionSetLegend] = useState(false);
  const [showWorkoutCompare, setShowWorkoutCompare] = useState(false);
  const [compareBaseLogId, setCompareBaseLogId] = useState('');
  const [compareTargetLogId, setCompareTargetLogId] = useState('');
  const sessionSetSwipeRef = React.useRef({ setId: null, startX: 0, startY: 0 }); // { routineId, routineName, routineFocus, startedAt, elapsedSeconds, minimized, activeRestSetId, exercises }
  const [workoutCelebration, setWorkoutCelebration] = useState(null);
  const [rirDrafts, setRirDrafts] = useState({}); // { [setId]: string }
  const [inlineRestEditingSetId, setInlineRestEditingSetId] = useState(null);
  const [inlineRestDraft, setInlineRestDraft] = useState('90');
  const [nutritionSubTab, setNutritionSubTab] = useState('calories');
  const [toast, setToast] = useState(null);
  const [ringingAlarm, setRingingAlarm] = useState(null);
  const [soundMuted, setSoundMuted] = useState(false);
  const [hydrationPopup, setHydrationPopup] = useState(null);

  const [ageDraft, setAgeDraft] = useState(() => String(state.profile.age));
  const [heightDraft, setHeightDraft] = useState(() => String(state.profile.height));
  const [weightDraft, setWeightDraft] = useState(() => String(state.profile.weight));
  const [waterGoalDraft, setWaterGoalDraft] = useState(() => String(state.waterGoal));
  const [calorieGoalDraft, setCalorieGoalDraft] = useState(() => String(state.calorieGoal));
  const [customIntervalDraft, setCustomIntervalDraft] = useState(() =>
    String(state.hydrationReminder.intervalMinutes)
  );
  const [customDrinkMlDraft, setCustomDrinkMlDraft] = useState('300');
  const [editPresetMlDraft, setEditPresetMlDraft] = useState('250');
  const [customRestSecDraft, setCustomRestSecDraft] = useState('75');

  const [editingPhaseTargets, setEditingPhaseTargets] = useState(false);
  const [showActivityCalibrator, setShowActivityCalibrator] = useState(false);
  const [showMetabolismHelp, setShowMetabolismHelp] = useState(false);
  const [showMacrosHelp, setShowMacrosHelp] = useState(false);
  const [cuttingTargetDraft, setCuttingTargetDraft] = useState(() =>
    String(state.phaseCalorieTargets.cutting)
  );
  const [maintenanceTargetDraft, setMaintenanceTargetDraft] = useState(() =>
    String(state.phaseCalorieTargets.maintenance)
  );
  const [bulkingTargetDraft, setBulkingTargetDraft] = useState(() =>
    String(state.phaseCalorieTargets.bulking)
  );

  const [quickFoodName, setQuickFoodName] = useState('');
  const [foodSearchOpen, setFoodSearchOpen] = useState(false);
  const [foodSearchQuery, setFoodSearchQuery] = useState('');
  const [foodCreatorOpen, setFoodCreatorOpen] = useState(false);
  const [newFoodName, setNewFoodName] = useState('');
  const [newFoodKcal100, setNewFoodKcal100] = useState('');
  const [newFoodGrams, setNewFoodGrams] = useState('100');
  const [quickFoodMode, setQuickFoodMode] = useState('grams');
  const [quickFoodGramsDraft, setQuickFoodGramsDraft] = useState('');
  const [quickFoodKcal100Draft, setQuickFoodKcal100Draft] = useState('');
  const [quickFoodKcalDraft, setQuickFoodKcalDraft] = useState('');

  const [showCustomMealForm, setShowCustomMealForm] = useState(false);
  const [customMealName, setCustomMealName] = useState('');
  const [customMealInputMode, setCustomMealInputMode] = useState('grams');
  const [customMealGramsDraft, setCustomMealGramsDraft] = useState('200');
  const [customMealKcal100Draft, setCustomMealKcal100Draft] = useState('175');
  const [customMealKcalDraft, setCustomMealKcalDraft] = useState('350');
  const [customMealIcon, setCustomMealIcon] = useState('meal');
  const [customMealColor, setCustomMealColor] = useState('#FB923C');
  const [onlyFavoriteMeals, setOnlyFavoriteMeals] = useState(false);

  const [editingMealPresetId, setEditingMealPresetId] = useState(null);
  const [editMealName, setEditMealName] = useState('');
  const [editMealInputMode, setEditMealInputMode] = useState('kcal');
  const [editMealGramsDraft, setEditMealGramsDraft] = useState('200');
  const [editMealKcal100Draft, setEditMealKcal100Draft] = useState('150');
  const [editMealKcalDraft, setEditMealKcalDraft] = useState('300');
  const [editMealIcon, setEditMealIcon] = useState('meal');
  const [editMealColor, setEditMealColor] = useState('#FB923C');

  const [showAmbientPanel, setShowAmbientPanel] = useState(false);
  const [showAppSettingsPanel, setShowAppSettingsPanel] = useState(false);
  const [storageInfo, setStorageInfo] = useState({
    webBytes: 0,
    appDataBytes: 0,
    cacheBytes: 0,
    totalBytes: 0
  });
  const [storageJustUpdated, setStorageJustUpdated] = useState(false);

  const formatBytesReadable = (bytesVal) => {
    const n = Math.max(0, Number(bytesVal) || 0);
    if (n < 1024) return `${n} B`;
    if (n < 1024 * 1024) return `${(n / 1024).toFixed(1).replace('.', ',')} KB`;
    return `${(n / (1024 * 1024)).toFixed(2).replace('.', ',')} MB`;
  };

  const refreshStorageUsage = async (showFeedback = false) => {
    let webBytes = 0;
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        for (let i = 0; i < window.localStorage.length; i++) {
          const k = window.localStorage.key(i) || '';
          const v = window.localStorage.getItem(k) || '';
          webBytes += (k.length + v.length) * 2;
        }
      }
    } catch {}

    let appDataBytes = 0;
    let cacheBytes = 0;
    try {
      if (NativeAlarm && typeof NativeAlarm.getStorageBreakdown === 'function') {
        const res = await NativeAlarm.getStorageBreakdown();
        appDataBytes = Number(res?.appDataBytes) || 0;
        cacheBytes = Number(res?.cacheBytes) || 0;
      }
    } catch {}

    setStorageInfo({
      webBytes,
      appDataBytes,
      cacheBytes,
      totalBytes: webBytes + appDataBytes + cacheBytes
    });

    if (showFeedback) {
      setStorageJustUpdated(true);
      setTimeout(() => setStorageJustUpdated(false), 1100);
    }
  };

  useEffect(() => {
    if (showAppSettingsPanel) {
      refreshStorageUsage();
    }
  }, [showAppSettingsPanel]);
  const [showPermissionsDrawer, setShowPermissionsDrawer] = useState(false);
  const [refreshingPerms, setRefreshingPerms] = useState(false);
  const [sharingWorkoutId, setSharingWorkoutId] = useState(null);
  const [workoutSharePreviewLog, setWorkoutSharePreviewLog] = useState(null);
  const [workoutShareAnimTick, setWorkoutShareAnimTick] = useState(0);
  const [sharingAnimatedVideo, setSharingAnimatedVideo] = useState(false);
  const [todaySubTab, setTodaySubTab] = useState('overview'); // 'overview' | 'finance'
  const [financePrivacy, setFinancePrivacy] = useState(false);
  const [editingFinanceBalance, setEditingFinanceBalance] = useState(false);
  const [todoTitle, setTodoTitle] = useState('');
  const [todoCategory, setTodoCategory] = useState('estudos'); // 'estudos' | 'treino' | 'pessoal' | 'projetos'
  const [todoPriority, setTodoPriority] = useState('high'); // 'high' | 'medium' | 'low'
  const [todoDueMode, setTodoDueMode] = useState('today'); // 'today' | 'tomorrow' | 'custom' | 'none'
  const [todoCustomDate, setTodoCustomDate] = useState(() => getTodayKey());
  const [todoRepeat, setTodoRepeat] = useState('none'); // 'none' | 'daily' | 'weekdays' | 'weekly'
  const [todoSubtaskDraft, setTodoSubtaskDraft] = useState('');
  const [todoDraftSubtasks, setTodoDraftSubtasks] = useState([]);
  const [todoViewFilter, setTodoViewFilter] = useState('today'); // 'today' | 'all' | 'pending' | 'done'
  const [todoAreaFilter, setTodoAreaFilter] = useState('all');
  const [todoPriorityFilter, setTodoPriorityFilter] = useState('all');
  const [todoSearchQuery, setTodoSearchQuery] = useState('');
  const [expandedTodoId, setExpandedTodoId] = useState(null);
  const [inlineSubtaskInput, setInlineSubtaskInput] = useState('');
  const [todoDueTime, setTodoDueTime] = useState('');
  const [todoAlarmEnabled, setTodoAlarmEnabled] = useState(false);
  const [alarmConflictWarning, setAlarmConflictWarning] = useState(null);
  const [redConflictCard, setRedConflictCard] = useState(null);
  const [editingTodoId, setEditingTodoId] = useState(null);
  const [editTodoTitle, setEditTodoTitle] = useState('');
  const [editTodoArea, setEditTodoArea] = useState('estudos');
  const [editTodoPriority, setEditTodoPriority] = useState('medium');
  const [editTodoDueMode, setEditTodoDueMode] = useState('today');
  const [editTodoCustomDate, setEditTodoCustomDate] = useState(() => getTodayKey());
  const [editTodoDueTime, setEditTodoDueTime] = useState('');
  const [editTodoRepeat, setEditTodoRepeat] = useState('none');
  const [editTodoAlarmEnabled, setEditTodoAlarmEnabled] = useState(false);
  const [editTodoSubtasks, setEditTodoSubtasks] = useState([]);
  const [editTodoSubtaskDraft, setEditTodoSubtaskDraft] = useState('');
  const [dismissedAlarmKey, setDismissedAlarmKey] = useState('');
  const [tasksSectionMode, setTasksSectionMode] = useState('tasks'); // 'tasks' | 'notes'
  const [noteTitle, setNoteTitle] = useState('');
  const [noteContent, setNoteContent] = useState('');
  const [noteArea, setNoteArea] = useState('estudos');
  const [noteSearchQuery, setNoteSearchQuery] = useState('');
  const [noteAreaFilter, setNoteAreaFilter] = useState('all');
  const [activeNoteId, setActiveNoteId] = useState(null);
  const [editingNoteId, setEditingNoteId] = useState(null);
  const [editNoteTitle, setEditNoteTitle] = useState('');
  const [editNoteContent, setEditNoteContent] = useState('');
  const [editNoteArea, setEditNoteArea] = useState('estudos');
  const [recTitle, setRecTitle] = useState('');
  const [recArea, setRecArea] = useState('estudos');
  const [isRecordingVoice, setIsRecordingVoice] = useState(false);
  const [isPausedVoice, setIsPausedVoice] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [playingRecId, setPlayingRecId] = useState(null);
  const [activeAudioRecId, setActiveAudioRecId] = useState(null);
  const [audioCurrentSec, setAudioCurrentSec] = useState(0);
  const [audioDurationSec, setAudioDurationSec] = useState(0);
  const [editingRecId, setEditingRecId] = useState(null);
  const [editingRecTitleText, setEditingRecTitleText] = useState('');
  const [playbackRate, setPlaybackRate] = useState(1);
  const [recSearchQuery, setRecSearchQuery] = useState('');
  const [recAreaFilter, setRecAreaFilter] = useState('all');
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const audioPlayerRef = useRef(null);
  const [appLocked, setAppLocked] = useState(() => {
    try {
      const raw = localStorage.getItem('apexpulse_v69_state');
      if (!raw) return false;
      const parsed = JSON.parse(raw);
      const lockCfg = parsed && parsed.securityLock ? parsed.securityLock : { enabled: false, timeoutSeconds: 60 };
      if (!lockCfg.enabled) return false;
      const pendingFlag = localStorage.getItem('apexpulse_lock_pending') === '1';
      const lastTs = Number(localStorage.getItem('apexpulse_last_bg_at') || '0');
      const elapsedSec = lastTs > 0 ? Math.floor((Date.now() - lastTs) / 1000) : Number(lockCfg.timeoutSeconds || 0);
      return pendingFlag || elapsedSec >= Number(lockCfg.timeoutSeconds || 0);
    } catch (e) {
      return false;
    }
  });
  const [unlockErrorMsg, setUnlockErrorMsg] = useState('');
  const lastBgTimeRef = useRef(Number(localStorage.getItem('apexpulse_last_bg_at') || Date.now()));
  const [onboardingStep, setOnboardingStep] = useState(1);
  const [onboardingHeight, setOnboardingHeight] = useState(() => String(state.profile?.height ?? 171));
  const [onboardingAge, setOnboardingAge] = useState(() => String(state.profile?.age ?? 21));
  const [onboardingWeight, setOnboardingWeight] = useState(() => String(state.profile?.weight ?? 68));
  const [onboardingMetabolism, setOnboardingMetabolism] = useState(() => state.metabolismRate || 'normal');
  const [onboardingWorkoutFreq, setOnboardingWorkoutFreq] = useState(() => state.workoutFreq || 'moderate');
  const [onboardingCardioFreq, setOnboardingCardioFreq] = useState(() => state.cardioFreq || 'none');
  const [financeMonthFilter, setFinanceMonthFilter] = useState(() => getTodayKey().slice(0, 7));
  const [financeTypeFilter, setFinanceTypeFilter] = useState('all'); // 'all' | 'expense' | 'income'
  const [financePriorityFilter, setFinancePriorityFilter] = useState('all'); // 'all' | 'high' | 'medium' | 'low'
  const [financeKind, setFinanceKind] = useState('expense'); // 'expense' | 'income'
  const [financeAmount, setFinanceAmount] = useState('');
  const [financeTitle, setFinanceTitle] = useState('');
  const [financeExpenseType, setFinanceExpenseType] = useState('essencial'); // 'essencial' | 'rotina' | 'objetivo'
  const [financePriority, setFinancePriority] = useState('high'); // 'high' | 'medium' | 'low'
  const [financeRecurring, setFinanceRecurring] = useState(false);
  const [financeDueDate, setFinanceDueDate] = useState('');
  const [financeAlarmEnabled, setFinanceAlarmEnabled] = useState(false);
  const [financeAlarmTime, setFinanceAlarmTime] = useState('09:00');
  const [financeAlarmAdvance, setFinanceAlarmAdvance] = useState('same_day'); // 'same_day' | '1_day_before'
  const [financeIncomeDate, setFinanceIncomeDate] = useState(() => getTodayKey());
  const [financeIncomeTime, setFinanceIncomeTime] = useState(() => {
    const d = new Date();
    return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
  });
  const [newCategoryOpen, setNewCategoryOpen] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [newCategoryColor, setNewCategoryColor] = useState('cyan');
  const [financeStatusFilter, setFinanceStatusFilter] = useState('all'); // 'all' | 'pending' | 'paid' | 'overdue'
  const [editingFinanceId, setEditingFinanceId] = useState(null);
  const [editFinanceTitle, setEditFinanceTitle] = useState('');
  const [editFinanceAmount, setEditFinanceAmount] = useState('');
  const [editFinanceExpenseType, setEditFinanceExpenseType] = useState('essencial');
  const [editFinancePriority, setEditFinancePriority] = useState('high');
  const [editFinanceDueDate, setEditFinanceDueDate] = useState('');
  const [editFinanceRecurring, setEditFinanceRecurring] = useState(false);
  const [editFinanceAlarmEnabled, setEditFinanceAlarmEnabled] = useState(false);
  const [editFinanceAlarmTime, setEditFinanceAlarmTime] = useState('09:00');
  const [editFinanceAlarmAdvance, setEditFinanceAlarmAdvance] = useState('same_day');
  const [permStatus, setPermStatus] = useState({
    notifications: false,
    exactAlarm: false,
    activity: false,
    overlay: false,
    battery: false,
    fullScreen: true,
    microphone: false
  });

  const [showScheduleEditor, setShowScheduleEditor] = useState(false);
  const [showBiometricsSection, setShowBiometricsSection] = useState(false);
  const [showNewNoteCard, setShowNewNoteCard] = useState(false);
  const [showNewEntryCard, setShowNewEntryCard] = useState(false);
  const [showSubscriptionsCard, setShowSubscriptionsCard] = useState(false);
  const [showNewTaskCard, setShowNewTaskCard] = useState(false);
  const [showAvatarViewer, setShowAvatarViewer] = useState(false);

  const handleSaveAvatarPhoto = () => {
    const src = state.profile?.avatarUrl;
    if (!src) return;
    try {
      const mimeMatch = String(src).match(/^data:(image\/[a-zA-Z0-9.+-]+);/);
      const ext = mimeMatch && mimeMatch[1] ? mimeMatch[1].split('/')[1].replace('jpeg', 'jpg') : 'png';
      const link = document.createElement('a');
      link.href = src;
      link.download = `ApexPulse-Perfil.${ext}`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      triggerToast('Foto de perfil salva');
    } catch {
      triggerToast('Não foi possível salvar a foto');
    }
  };
  const [showNewSubscriptionForm, setShowNewSubscriptionForm] = useState(false);
  const [subCategoryTab, setSubCategoryTab] = useState('Streaming');
  const [subPresetId, setSubPresetId] = useState('netflix');
  const [subNameDraft, setSubNameDraft] = useState('Netflix');
  const [subAmountDraft, setSubAmountDraft] = useState('');
  const [subDayDraft, setSubDayDraft] = useState('');
  const [subColorDraft, setSubColorDraft] = useState('#E50914');

  const handleSelectSubPreset = (preset) => {
    setSubPresetId(preset.id);
    setSubNameDraft(preset.name);
    setSubColorDraft(preset.color);
  };

  const handleAddSubscription = (e) => {
    if (e && e.preventDefault) e.preventDefault();
    const cleanName = String(subNameDraft || '').trim().slice(0, 20);
    if (!cleanName) return;
    const cleanedVal = String(subAmountDraft || '').replace(',', '.').replace(/[^0-9.]/g, '');
    const parsedVal = Math.min(MAX_SUBSCRIPTION_AMOUNT, parseFloat(cleanedVal));
    if (!Number.isFinite(parsedVal) || parsedVal <= 0) return;
    const parsedDay = String(subDayDraft || '').trim() === '' ? 10 : Math.min(31, Math.max(1, parseInt(String(subDayDraft), 10) || 10));

    const newSub = {
      id: 'sub_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
      presetId: subCategoryTab === 'Personalizada' ? 'custom' : subPresetId,
      name: cleanName,
      amount: Number(parsedVal.toFixed(2)),
      billingDay: parsedDay,
      color: subColorDraft || '#10B981',
      active: true
    };

    setState((prev) => ({
      ...prev,
      subscriptions: [newSub, ...(Array.isArray(prev.subscriptions) ? prev.subscriptions : [])]
    }));
    setSubAmountDraft('');
    setSubDayDraft('');
    setShowNewSubscriptionForm(false);
  };

  const handleToggleSubscriptionActive = (subId) => {
    setState((prev) => ({
      ...prev,
      subscriptions: (Array.isArray(prev.subscriptions) ? prev.subscriptions : []).map((s) =>
        s.id === subId ? { ...s, active: s.active === false } : s
      )
    }));
  };

  const handleDeleteSubscription = (subId) => {
    setState((prev) => ({
      ...prev,
      subscriptions: (Array.isArray(prev.subscriptions) ? prev.subscriptions : []).filter((s) => s.id !== subId)
    }));
  };

  const [editingSubId, setEditingSubId] = useState(null);
  const [editSubNameDraft, setEditSubNameDraft] = useState('');
  const [editSubAmountDraft, setEditSubAmountDraft] = useState('');
  const [editSubDayDraft, setEditSubDayDraft] = useState('');
  const [financeQuickListKind, setFinanceQuickListKind] = useState(null);
  const [comparedExerciseIds, setComparedExerciseIds] = useState({});

  const handleStartEditSubscription = (sub) => {
    setEditingSubId(sub.id);
    setEditSubNameDraft(String(sub.name || ''));
    setEditSubAmountDraft(String(Number(sub.amount || 0).toFixed(2)).replace('.', ','));
    setEditSubDayDraft(sub.billingDay ? String(sub.billingDay) : '');
  };

  const handleSaveEditSubscription = (subId) => {
    const cleanedVal = String(editSubAmountDraft || '').replace(',', '.').replace(/[^0-9.]/g, '');
    const parsedVal = Math.min(MAX_SUBSCRIPTION_AMOUNT, parseFloat(cleanedVal));
    if (!Number.isFinite(parsedVal) || parsedVal <= 0) return;
    const parsedDay =
      String(editSubDayDraft || '').trim() === ''
        ? 10
        : Math.min(31, Math.max(1, parseInt(String(editSubDayDraft), 10) || 10));

    setState((prev) => ({
      ...prev,
      subscriptions: (Array.isArray(prev.subscriptions) ? prev.subscriptions : []).map((s) => {
        if (s.id !== subId) return s;
        const isCustomSub = s.presetId === 'custom';
        const nextName = isCustomSub
          ? String(editSubNameDraft || '').trim().slice(0, 20) || s.name
          : s.name;
        return {
          ...s,
          name: nextName,
          amount: Number(parsedVal.toFixed(2)),
          billingDay: parsedDay
        };
      })
    }));
    setEditingSubId(null);
  };

  const handleToggleIncludeSubsInMonth = () => {
    setState((prev) => ({
      ...prev,
      subscriptionsIncludeInMonth: !prev.subscriptionsIncludeInMonth
    }));
  };

  const [themeMode, setThemeMode] = useState(() => {
    try {
      const saved = localStorage.getItem('apexpulse_theme_v24');
      if (saved && ['oled', 'soft', 'auto'].includes(saved)) return saved;
      const legacy = localStorage.getItem('apexpulse_night_mode_v1');
      return legacy === 'false' ? 'soft' : 'oled';
    } catch {
      return 'oled';
    }
  });

  const [autoSchedule, setAutoSchedule] = useState(() => {
    try {
      const raw = localStorage.getItem('apexpulse_auto_schedule_v24');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          return {
            softStart: typeof parsed.softStart === 'string' ? parsed.softStart : '06:00',
            softEnd: typeof parsed.softEnd === 'string' ? parsed.softEnd : '18:00',
            oledStart: typeof parsed.oledStart === 'string' ? parsed.oledStart : '18:00',
            oledEnd: typeof parsed.oledEnd === 'string' ? parsed.oledEnd : '06:00'
          };
        }
      }
    } catch {}
    return {
      softStart: '06:00',
      softEnd: '18:00',
      oledStart: '18:00',
      oledEnd: '06:00'
    };
  });

  const [scheduleDraft, setScheduleDraft] = useState(() => ({ ...autoSchedule }));
  const [nowMinutes, setNowMinutes] = useState(() => {
    const d = new Date();
    return d.getHours() * 60 + d.getMinutes();
  });

  useEffect(() => {
    const syncClock = () => {
      const d = new Date();
      setNowMinutes(d.getHours() * 60 + d.getMinutes());
    };
    syncClock();
    const timer = setInterval(syncClock, 15000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!activeSession) return;
    const timer = setInterval(() => {
      setActiveSession((prev) =>
        prev
          ? {
              ...prev,
              elapsedSeconds: Math.max(0, Math.floor((Date.now() - prev.startedAt) / 1000))
            }
          : null
      );
    }, 1000);
    return () => clearInterval(timer);
  }, [Boolean(activeSession)]);

  const parseTimeToMinutes = (hhmm, fallbackMin) => {
    if (typeof hhmm !== 'string') return fallbackMin;
    const parts = hhmm.split(':');
    if (parts.length !== 2) return fallbackMin;
    const h = Number(parts[0]);
    const m = Number(parts[1]);
    if (!Number.isInteger(h) || !Number.isInteger(m) || h < 0 || h > 23 || m < 0 || m > 59) {
      return fallbackMin;
    }
    return h * 60 + m;
  };

  const isMinutesInRange = (currentMin, startMin, endMin) => {
    if (startMin === endMin) return true;
    if (startMin < endMin) {
      return currentMin >= startMin && currentMin < endMin;
    }
    // Intervalo atravessando meia-noite (ex.: 18:00 às 06:00)
    return currentMin >= startMin || currentMin < endMin;
  };

  const softStartMin = parseTimeToMinutes(autoSchedule.softStart, 6 * 60);
  const softEndMin = parseTimeToMinutes(autoSchedule.softEnd, 18 * 60);
  const oledStartMin = parseTimeToMinutes(autoSchedule.oledStart, 18 * 60);
  const oledEndMin = parseTimeToMinutes(autoSchedule.oledEnd, 6 * 60);

  const autoResolvedMode = isMinutesInRange(nowMinutes, softStartMin, softEndMin)
    ? 'soft'
    : isMinutesInRange(nowMinutes, oledStartMin, oledEndMin)
    ? 'oled'
    : 'soft';

  const activeResolvedMode = themeMode === 'auto' ? autoResolvedMode : themeMode;
  const nightMode = activeResolvedMode === 'oled';

  const applyThemeChoice = (nextMode) => {
    setThemeMode(nextMode);
    if (nextMode === 'oled') {
    } else if (nextMode === 'soft') {
    } else {
    }
  };

  const handleSaveSchedule = (e) => {
    e.preventDefault();
    const cleanSchedule = {
      softStart: parseTimeToMinutes(scheduleDraft.softStart, 6 * 60) >= 0 ? scheduleDraft.softStart : '06:00',
      softEnd: parseTimeToMinutes(scheduleDraft.softEnd, 18 * 60) >= 0 ? scheduleDraft.softEnd : '18:00',
      oledStart: parseTimeToMinutes(scheduleDraft.oledStart, 18 * 60) >= 0 ? scheduleDraft.oledStart : '18:00',
      oledEnd: parseTimeToMinutes(scheduleDraft.oledEnd, 6 * 60) >= 0 ? scheduleDraft.oledEnd : '06:00'
    };
    setAutoSchedule(cleanSchedule);
    setScheduleDraft({ ...cleanSchedule });
    setShowScheduleEditor(false);
  };

  const [showCustomDrinkForm, setShowCustomDrinkForm] = useState(false);
  const [customDrinkName, setCustomDrinkName] = useState('');
  const [customDrinkIcon, setCustomDrinkIcon] = useState('water');
  const [customDrinkColor, setCustomDrinkColor] = useState('#38BDF8');

  const [editingPresetId, setEditingPresetId] = useState(null);
  const [editPresetName, setEditPresetName] = useState('');
  const [editPresetIcon, setEditPresetIcon] = useState('water');
  const [editPresetColor, setEditPresetColor] = useState('#38BDF8');

  const [showReminderConfig, setShowReminderConfig] = useState(false);
  const [newReminderTime, setNewReminderTime] = useState('15:30');
  const [onlyFavorites, setOnlyFavorites] = useState(false);

  const [restSeconds, setRestSeconds] = useState(() => state.restDefaultSeconds);
  const [restDuration, setRestDuration] = useState(() => state.restDefaultSeconds);
  const [restActive, setRestActive] = useState(false);
  const [showRestEditor, setShowRestEditor] = useState(false);

  const [showNewRoutineModal, setShowNewRoutineModal] = useState(false);
  const [globalSearchOpen, setGlobalSearchOpen] = useState(false);
  const [globalSearchQuery, setGlobalSearchQuery] = useState('');
  const [globalSearchCategory, setGlobalSearchCategory] = useState('all');
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [gamesOpen, setGamesOpen] = useState(false);
  const [activeGame, setActiveGame] = useState(null);
  const [calendarViewMonth, setCalendarViewMonth] = useState(() => {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() };
  });
  const [calendarSelectedDate, setCalendarSelectedDate] = useState(() => getTodayKey());
  const [calendarFilter, setCalendarFilter] = useState('all');
  const [calendarEventFormOpen, setCalendarEventFormOpen] = useState(false);
  const [calendarEventTitle, setCalendarEventTitle] = useState('');
  const [calendarEventTime, setCalendarEventTime] = useState('09:00');
  const [calendarEventNote, setCalendarEventNote] = useState('');
  const [editingRoutineTemplateId, setEditingRoutineTemplateId] = useState(null);
  const [editTemplateName, setEditTemplateName] = useState('');
  const [editTemplateFocus, setEditTemplateFocus] = useState('');
  const [editTemplateExercises, setEditTemplateExercises] = useState([]);
  const [editTplNewExName, setEditTplNewExName] = useState('');
  const [editTplNewExMuscle, setEditTplNewExMuscle] = useState('');
  const [editTplNewExWeight, setEditTplNewExWeight] = useState('20');
  const [editTplNewExReps, setEditTplNewExReps] = useState('10');
  const [newRoutineName, setNewRoutineName] = useState('');
  const [newRoutineFocus, setNewRoutineFocus] = useState('');
  const [selectedUserExerciseIds, setSelectedUserExerciseIds] = useState([]);

  const [createExName, setCreateExName] = useState('');
  const [createExMuscle, setCreateExMuscle] = useState('');
  const [createExMuscleCustomMode, setCreateExMuscleCustomMode] = useState(false);
  const [createExWeight, setCreateExWeight] = useState(20);
  const [createExReps, setCreateExReps] = useState(10);

  const [showExercisePicker, setShowExercisePicker] = useState(false);
  const [showExerciseManagerModal, setShowExerciseManagerModal] = useState(false);
  const [customExName, setCustomExName] = useState('');
  const [customExMuscle, setCustomExMuscle] = useState('');
  const [customExMuscleCustomMode, setCustomExMuscleCustomMode] = useState(false);

  const DEFAULT_MUSCLE_GROUPS = [
    'Peito',
    'Costas',
    'Pernas',
    'Ombros',
    'Bíceps',
    'Tríceps',
    'Abdômen',
    'Glúteos',
    'Panturrilha',
    'Antebraço'
  ];

  const getAvailableMuscleGroups = () => {
    const seen = new Set();
    const result = [];
    const addGroup = (raw) => {
      const clean = String(raw || '').trim().replace(/\s+/g, ' ');
      if (!clean) return;
      const lower = clean.toLowerCase();
      if (lower === 'corpo todo' || lower === 'geral' || lower === 'personalizar') return;
      if (seen.has(lower)) return;
      seen.add(lower);
      result.push(clean);
    };
    (Array.isArray(state.userExercises) ? state.userExercises : []).forEach((u) => addGroup(u?.muscle));
    (Array.isArray(state.routines) ? state.routines : []).forEach((r) => {
      (Array.isArray(r?.exercises) ? r.exercises : []).forEach((ex) => addGroup(ex?.muscle));
    });
    DEFAULT_MUSCLE_GROUPS.forEach(addGroup);
    return result;
  };
  const [customExWeight, setCustomExWeight] = useState(20);
  const [customExReps, setCustomExReps] = useState(10);

  const [showAddAlarm, setShowAddAlarm] = useState(false);
  const [alarmSubTab, setAlarmSubTab] = useState('alarms');
  // Stopwatch state
  const [swRunning, setSwRunning] = useState(false);
  const [swElapsedMs, setSwElapsedMs] = useState(0);
  const [swStartedAt, setSwStartedAt] = useState(null);
  const [swLaps, setSwLaps] = useState([]);
  // Countdown timer state (persists last chosen duration)
  const initialSavedCdSec = (() => {
    try {
      const raw = localStorage.getItem('apexpulse_cd_duration_sec');
      const parsed = Number(raw);
      if (Number.isFinite(parsed) && parsed >= 5 && parsed <= 7200) {
        return Math.round(parsed);
      }
    } catch {}
    return 300;
  })();
  const [cdDurationSec, setCdDurationSec] = useState(initialSavedCdSec);
  const [cdRemainingMs, setCdRemainingMs] = useState(initialSavedCdSec * 1000);
  const [cdRunning, setCdRunning] = useState(false);
  const [cdEndsAt, setCdEndsAt] = useState(null);
  const [cdCustomMin, setCdCustomMin] = useState(String(Math.floor(initialSavedCdSec / 60)));
  const [cdCustomSec, setCdCustomSec] = useState(String(initialSavedCdSec % 60));
  const [cdSoundEnabled, setCdSoundEnabled] = useState(() => {
    try {
      const saved = localStorage.getItem('apexpulse_cd_sound_enabled');
      return saved === null ? true : saved === 'true';
    } catch {
      return true;
    }
  });

  const STOPWATCH_NOTIF_ID = 9201;
  const TIMER_ACTIVE_NOTIF_ID = 9202;
  const TIMER_DONE_NOTIF_ID = 9203;

  const formatCompactClock = (msVal) => {
    const totalSec = Math.max(0, Math.round(msVal / 1000));
    const h = Math.floor(totalSec / 3600);
    const m = Math.floor((totalSec % 3600) / 60);
    const s = totalSec % 60;
    if (h > 0) {
      return (
        String(h).padStart(2, '0') +
        ':' +
        String(m).padStart(2, '0') +
        ':' +
        String(s).padStart(2, '0')
      );
    }
    return String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
  };

  const formatFinishClock = (ts) => {
    const d = new Date(ts);
    return (
      String(d.getHours()).padStart(2, '0') +
      ':' +
      String(d.getMinutes()).padStart(2, '0')
    );
  };

  const syncStopwatchSystemNotification = async (running, elapsedMsNow = 0, lapsCount = swLaps.length) => {
    try {
      if (NativeAlarm && typeof NativeAlarm.syncStopwatchLive === 'function') {
        NativeAlarm.syncStopwatchLive({
          running: Boolean(running),
          elapsedMs: Math.max(0, Math.round(Number(elapsedMsNow) || 0)),
          laps: Math.max(0, Math.round(Number(lapsCount) || 0))
        }).catch(() => {});
        LocalNotifications.cancel({ notifications: [{ id: STOPWATCH_NOTIF_ID }] }).catch(() => {});
        return;
      }
    } catch {}
    try {
      await LocalNotifications.cancel({ notifications: [{ id: STOPWATCH_NOTIF_ID }] });
    } catch {}
    if (!running) return;
    try {
      const perm = await LocalNotifications.checkPermissions();
      if (perm?.display !== 'granted') {
        await LocalNotifications.requestPermissions();
      }
      const elapsedStr = formatCompactClock(elapsedMsNow);
      const lapsSuffix = lapsCount > 0 ? ` • ${lapsCount} ${lapsCount === 1 ? 'volta' : 'voltas'}` : '';
      await LocalNotifications.schedule({
        notifications: [
          {
            id: STOPWATCH_NOTIF_ID,
            title: `Cronômetro em execução`,
            body: `Tempo decorrido: ${elapsedStr}${lapsSuffix}`,
            schedule: { at: new Date(Date.now() + 250) },
            ongoing: true,
            autoCancel: false,
            extra: { type: 'stopwatch_active' }
          }
        ]
      });
    } catch {}
  };

  const syncCountdownSystemNotifications = async (running, endsAtTs = null, remainingMsNow = cdRemainingMs, durationSecNow = cdDurationSec) => {
    try {
      if (NativeAlarm && typeof NativeAlarm.syncCountdownLive === 'function') {
        NativeAlarm.syncCountdownLive({
          running: Boolean(running),
          endWallMs: running && endsAtTs ? Math.round(Number(endsAtTs)) : 0,
          remainingMs: Math.max(0, Math.round(Number(remainingMsNow) || 0)),
          durationMs: Math.max(1000, Math.round((Number(durationSecNow) || 300) * 1000))
        }).catch(() => {});
        LocalNotifications.cancel({
          notifications: [{ id: TIMER_ACTIVE_NOTIF_ID }, { id: TIMER_DONE_NOTIF_ID }]
        }).catch(() => {});
        return;
      }
    } catch {}
    try {
      await LocalNotifications.cancel({
        notifications: [{ id: TIMER_ACTIVE_NOTIF_ID }, { id: TIMER_DONE_NOTIF_ID }]
      });
    } catch {}
    if (!running || !endsAtTs || endsAtTs <= Date.now()) return;
    try {
      const perm = await LocalNotifications.checkPermissions();
      if (perm?.display !== 'granted') {
        await LocalNotifications.requestPermissions();
      }
      const remMs = Math.max(0, endsAtTs - Date.now());
      const remStr = formatCompactClock(remMs);
      const finishStr = formatFinishClock(endsAtTs);
      await LocalNotifications.schedule({
        notifications: [
          {
            id: TIMER_ACTIVE_NOTIF_ID,
            title: `Timer em execução`,
            body: `Restam ${remStr} • Termina às ${finishStr}`,
            schedule: { at: new Date(Date.now() + 250) },
            ongoing: true,
            autoCancel: false,
            extra: { type: 'timer_active' }
          },
          {
            id: TIMER_DONE_NOTIF_ID,
            title: 'Timer concluído',
            body: `O temporizador encerrado às ${finishStr} chegou ao fim.`,
            schedule: { at: new Date(endsAtTs), allowWhileIdle: true },
            extra: { type: 'timer_done' }
          }
        ]
      });
    } catch {}
  };

  useEffect(() => {
    let listenerHandle = null;
    (async () => {
      try {
        if (NativeAlarm && typeof NativeAlarm.addListener === 'function') {
          listenerHandle = await NativeAlarm.addListener('clockTimerAction', (info) => {
            if (!info) return;
            const nextSwRunning = Boolean(info.swRunning);
            const nextSwElapsed = Number(info.swElapsedMs) || 0;
            setSwRunning(nextSwRunning);
            setSwElapsedMs(nextSwElapsed);
            setSwStartedAt(nextSwRunning ? Date.now() - nextSwElapsed : null);
            if (!nextSwRunning && nextSwElapsed === 0) {
              setSwLaps([]);
            }

            const nextCdRunning = Boolean(info.cdRunning);
            const nextCdRem = Number(info.cdRemainingMs) || 0;
            const nextCdEnd = Number(info.cdEndWall) || 0;
            const rawNativeDurMs = Number(info.cdDurationMs) || 0;
            let savedLocalDurSec = 0;
            try {
              const rawSaved = localStorage.getItem('apexpulse_cd_duration_sec');
              const parsedSaved = Number(rawSaved);
              if (Number.isFinite(parsedSaved) && parsedSaved >= 5 && parsedSaved <= 7200) {
                savedLocalDurSec = Math.round(parsedSaved);
              }
            } catch {}
            const nextCdDurSec =
              !nextCdRunning && rawNativeDurMs === 300000 && savedLocalDurSec > 0
                ? savedLocalDurSec
                : rawNativeDurMs >= 5000
                ? Math.max(5, Math.round(rawNativeDurMs / 1000))
                : savedLocalDurSec || 300;
            setCdDurationSec(nextCdDurSec);
            setCdCustomMin(String(Math.floor(nextCdDurSec / 60)));
            setCdCustomSec(String(nextCdDurSec % 60));
            setCdRemainingMs(!nextCdRunning && nextCdRem === 300000 && savedLocalDurSec > 0 ? savedLocalDurSec * 1000 : nextCdRem);
            setCdRunning(nextCdRunning);
            setCdEndsAt(nextCdRunning && nextCdEnd > 0 ? nextCdEnd : null);
          });
        }
      } catch {}
    })();
    return () => {
      try {
        if (listenerHandle && typeof listenerHandle.remove === 'function') {
          listenerHandle.remove();
        }
      } catch {}
    };
  }, []);

  useEffect(() => {
    if (!swRunning || !swStartedAt) return;
    const id = setInterval(() => {
      setSwElapsedMs(Date.now() - swStartedAt);
    }, 45);
    return () => clearInterval(id);
  }, [swRunning, swStartedAt]);

  useEffect(() => {
    if (!cdRunning || !cdEndsAt) return;
    const id = setInterval(() => {
      const rem = cdEndsAt - Date.now();
      if (rem <= 0) {
        setCdRemainingMs(0);
        setCdRunning(false);
        setCdEndsAt(null);
        try {
          LocalNotifications.cancel({ notifications: [{ id: TIMER_ACTIVE_NOTIF_ID }] });
        } catch {}
        if (cdSoundEnabled) {
          playWorkoutSoundFx('timer_end');
        }
        try {
          if (typeof navigator !== 'undefined' && navigator.vibrate) {
            navigator.vibrate([300, 150, 300, 150, 400]);
          }
        } catch {}
        triggerToast('Temporizador concluído!');
      } else {
        setCdRemainingMs(rem);
      }
    }, 100);
    return () => clearInterval(id);
  }, [cdRunning, cdEndsAt, cdSoundEnabled]);
  const [newAlarmLabel, setNewAlarmLabel] = useState('');
  const [newAlarmTime, setNewAlarmTime] = useState('07:00');
  const [newAlarmMode, setNewAlarmMode] = useState('weekly');
  const [newAlarmRotative, setNewAlarmRotative] = useState(true);
  const [newAlarmWeekA, setNewAlarmWeekA] = useState([1]);
  const [newAlarmWeekB, setNewAlarmWeekB] = useState([0]);
  const [newAlarmDates, setNewAlarmDates] = useState([]);

  const [editingAlarmId, setEditingAlarmId] = useState(null);
  const [editAlarmTime, setEditAlarmTime] = useState('07:00');
  const [editAlarmLabel, setEditAlarmLabel] = useState('');
  const [editAlarmMode, setEditAlarmMode] = useState('weekly');
  const [editAlarmRotative, setEditAlarmRotative] = useState(false);
  const [editAlarmDates, setEditAlarmDates] = useState([]);

  const fileInputRef = useRef(null);
  const audioCtxRef = useRef(null);
  const alarmIntervalRef = useRef(null);
  const lastAccelPeakRef = useRef(0);
  const lastHydrationPopupKeyRef = useRef('');

  const ambientCtxRef = useRef(null);
  const ambientGainRef = useRef(null);
  const ambientNotifWasShownRef = useRef(false);
  const ambientNodeRef = useRef(null);

  useEffect(() => {
    setAgeDraft(String(state.profile.age));
  }, [state.profile.age]);

  useEffect(() => {
    setHeightDraft(String(state.profile.height));
  }, [state.profile.height]);

  useEffect(() => {
    setWeightDraft(String(state.profile.weight));
  }, [state.profile.weight]);

  useEffect(() => {
    setWaterGoalDraft(String(state.waterGoal));
  }, [state.waterGoal]);

  useEffect(() => {
    setCalorieGoalDraft(String(state.calorieGoal));
  }, [state.calorieGoal]);

  // Sincroniza rascunhos de Cutting/Manutenção/Bulking apenas quando não está editando no momento
  useEffect(() => {
    if (editingPhaseTargets) return;
    setCuttingTargetDraft(String(state.phaseCalorieTargets.cutting));
    setMaintenanceTargetDraft(String(state.phaseCalorieTargets.maintenance));
    setBulkingTargetDraft(String(state.phaseCalorieTargets.bulking));
  }, [state.phaseCalorieTargets, editingPhaseTargets]);

  useEffect(() => {
    setCustomIntervalDraft(String(state.hydrationReminder.intervalMinutes));
  }, [state.hydrationReminder.intervalMinutes]);

  const recalcAutomaticPhaseTargets = (prevState, nextParams = {}) => {
    const w = nextParams.weight ?? prevState.profile.weight;
    const h = nextParams.height ?? prevState.profile.height;
    const a = nextParams.age ?? prevState.profile.age;
    const wf = nextParams.workoutFreq ?? prevState.workoutFreq;
    const cf = nextParams.cardioFreq ?? prevState.cardioFreq;
    const mr = nextParams.metabolismRate ?? prevState.metabolismRate;

    const auto = computeCalculatedPhaseTargets({
      weightKg: w,
      heightCm: h,
      age: a,
      workoutFreq: wf,
      cardioFreq: cf,
      metabolismRate: mr
    });

    const ov = prevState.customPhaseOverrides || {};
    return {
      cutting: ov.cutting ? prevState.phaseCalorieTargets.cutting : auto.cutting,
      maintenance: ov.maintenance ? prevState.phaseCalorieTargets.maintenance : auto.maintenance,
      bulking: ov.bulking ? prevState.phaseCalorieTargets.bulking : auto.bulking
    };
  };

  const saveAgeDraft = (rawValue) => {
    const clamped = clampAge(rawValue);
    setState((prev) => {
      const nextTargets = recalcAutomaticPhaseTargets(prev, { age: clamped });
      const activePhase = prev.caloriePhase || 'maintenance';
      return {
        ...prev,
        profile: { ...prev.profile, age: clamped },
        phaseCalorieTargets: nextTargets,
        calorieGoal: nextTargets[activePhase]
      };
    });
    setAgeDraft(String(clamped));
  };

  const saveHeightDraft = (rawValue) => {
    const trimmed = String(rawValue ?? '').trim();
    if (!trimmed) {
      setHeightDraft(String(state.profile.height));
      return;
    }
    const clamped = clampHeightCm(trimmed, state.profile.height || 170);
    setState((prev) => {
      const nextTargets = recalcAutomaticPhaseTargets(prev, { height: clamped });
      const activePhase = prev.caloriePhase || 'maintenance';
      return {
        ...prev,
        profile: { ...prev.profile, height: clamped },
        phaseCalorieTargets: nextTargets,
        calorieGoal: nextTargets[activePhase]
      };
    });
    setHeightDraft(String(clamped));
  };

  const saveWeightDraft = (rawValue) => {
    const trimmed = String(rawValue ?? '').trim();
    if (!trimmed) {
      setWeightDraft(String(state.profile.weight));
      return;
    }
    const clamped = clampWeightKg(trimmed);
    setState((prev) => {
      const nextTargets = recalcAutomaticPhaseTargets(prev, { weight: clamped });
      const activePhase = prev.caloriePhase || 'maintenance';
      return {
        ...prev,
        profile: { ...prev.profile, weight: clamped },
        phaseCalorieTargets: nextTargets,
        calorieGoal: nextTargets[activePhase]
      };
    });
    setWeightDraft(String(clamped));
  };

  const updateActivityAndMetabolism = ({ workoutFreq, cardioFreq, metabolismRate }) => {
    setState((prev) => {
      const nextWf = workoutFreq ?? prev.workoutFreq;
      const nextCf = cardioFreq ?? prev.cardioFreq;
      const nextMr = metabolismRate ?? prev.metabolismRate;
      const nextTargets = recalcAutomaticPhaseTargets(prev, {
        workoutFreq: nextWf,
        cardioFreq: nextCf,
        metabolismRate: nextMr
      });
      const activePhase = prev.caloriePhase || 'maintenance';
      return {
        ...prev,
        workoutFreq: nextWf,
        cardioFreq: nextCf,
        metabolismRate: nextMr,
        phaseCalorieTargets: nextTargets,
        calorieGoal: nextTargets[activePhase]
      };
    });
  };

  const resetPhaseOverridesToFormula = () => {
    setState((prev) => {
      const auto = computeCalculatedPhaseTargets({
        weightKg: prev.profile.weight,
        heightCm: prev.profile.height,
        age: prev.profile.age,
        workoutFreq: prev.workoutFreq,
        cardioFreq: prev.cardioFreq,
        metabolismRate: prev.metabolismRate
      });
      const activePhase = prev.caloriePhase || 'maintenance';
      return {
        ...prev,
        phaseCalorieTargets: auto,
        customPhaseOverrides: { cutting: false, maintenance: false, bulking: false },
        calorieGoal: auto[activePhase]
      };
    });
  };

  const openPhaseEditor = () => {
    setCuttingTargetDraft(String(state.phaseCalorieTargets.cutting));
    setMaintenanceTargetDraft(String(state.phaseCalorieTargets.maintenance));
    setBulkingTargetDraft(String(state.phaseCalorieTargets.bulking));
    setEditingPhaseTargets(true);
  };

  const saveCustomPhaseTargetsDrafts = () => {
    const parseDraft = (draft, fallback) => {
      const t = String(draft ?? '').trim();
      if (!t) return fallback;
      return clampCalorieGoal(t);
    };

    setState((prev) => {
      const nextCutting = parseDraft(cuttingTargetDraft, prev.phaseCalorieTargets.cutting);
      const nextMaint = parseDraft(maintenanceTargetDraft, prev.phaseCalorieTargets.maintenance);
      const nextBulk = parseDraft(bulkingTargetDraft, prev.phaseCalorieTargets.bulking);

      const nextTargets = {
        cutting: nextCutting,
        maintenance: nextMaint,
        bulking: nextBulk
      };
      const nextOverrides = {
        cutting:
          prev.customPhaseOverrides.cutting || nextCutting !== prev.phaseCalorieTargets.cutting,
        maintenance:
          prev.customPhaseOverrides.maintenance ||
          nextMaint !== prev.phaseCalorieTargets.maintenance,
        bulking:
          prev.customPhaseOverrides.bulking || nextBulk !== prev.phaseCalorieTargets.bulking
      };
      const activePhase = prev.caloriePhase || 'maintenance';
      return {
        ...prev,
        phaseCalorieTargets: nextTargets,
        customPhaseOverrides: nextOverrides,
        calorieGoal: nextTargets[activePhase]
      };
    });

    setEditingPhaseTargets(false);
  };

  const saveWaterGoalDraft = (rawValue) => {
    const trimmed = String(rawValue ?? '').trim();
    if (!trimmed) {
      setWaterGoalDraft(String(state.waterGoal));
      return;
    }
    const clamped = clampWaterGoal(trimmed);
    setState((prev) => ({ ...prev, waterGoal: clamped }));
    setWaterGoalDraft(String(clamped));
  };

  const saveCalorieGoalDraft = (rawValue) => {
    const trimmed = String(rawValue ?? '').trim();
    if (!trimmed) {
      setCalorieGoalDraft(String(state.calorieGoal));
      return;
    }
    const clamped = clampCalorieGoal(trimmed);
    setState((prev) => ({
      ...prev,
      calorieGoal: clamped,
      phaseCalorieTargets: {
        ...prev.phaseCalorieTargets,
        [prev.caloriePhase || 'maintenance']: clamped
      },
      customPhaseOverrides: {
        ...prev.customPhaseOverrides,
        [prev.caloriePhase || 'maintenance']: true
      }
    }));
    setCalorieGoalDraft(String(clamped));
  };

  const selectCaloriePhase = (phaseId) => {
    const phase = CALORIE_PHASES.find((p) => p.id === phaseId) || CALORIE_PHASES[1];
    const targetKcal = clampCalorieGoal(state.phaseCalorieTargets[phase.id]);
    setState((prev) => ({
      ...prev,
      caloriePhase: phase.id,
      calorieGoal: targetKcal
    }));
    setCalorieGoalDraft(String(targetKcal));
  };

  const saveCustomIntervalDraft = (rawValue) => {
    const trimmed = String(rawValue ?? '').trim();
    if (!trimmed) {
      setCustomIntervalDraft(String(state.hydrationReminder.intervalMinutes));
      return;
    }
    const parsed = Math.round(parseFloat(trimmed.replace(',', '.')));
    const clamped = clampRange(parsed, MIN_REMINDER_MIN, MAX_REMINDER_MIN, MIN_REMINDER_MIN);
    setState((prev) => ({
      ...prev,
      hydrationReminder: {
        ...prev.hydrationReminder,
        intervalMinutes: clamped
      }
    }));
    setCustomIntervalDraft(String(clamped));
  };

  const saveCustomRestDraft = (rawValue) => {
    const trimmed = String(rawValue ?? '').trim();
    if (!trimmed) return;
    const parsed = Math.round(parseFloat(trimmed.replace(',', '.')));
    const clamped = clampRange(parsed, MIN_REST_SEC, MAX_REST_SEC, MIN_REST_SEC);
    setCustomRestSecDraft(String(clamped));
    addRestPreset(clamped);
  };

  const stopAmbientSoundEngine = () => {
    if (ambientNodeRef.current) {
      try {
        ambientNodeRef.current.disconnect();
      } catch (e) {}
      ambientNodeRef.current = null;
    }
    if (ambientCtxRef.current) {
      try {
        ambientCtxRef.current.close();
      } catch (e) {}
      ambientCtxRef.current = null;
    }
    ambientGainRef.current = null;
  };

  const ambientInitialMountRef = useRef(true);

  useEffect(() => {
    const { enabled, soundId, volumeLevel } = state.ambientSound || {};
    const cleanVol = clampRange(Number(volumeLevel) || 2, 1, 5, 2);

    if (isNativeAndroid()) {
      if (!ambientInitialMountRef.current || enabled) {
        NativeAlarm.syncAmbientSound({
          enabled: Boolean(enabled),
          soundId: soundId || 'white',
          volumeLevel: cleanVol,
          keepPausedNotification: Boolean(enabled)
        }).catch(() => {});
      }
      ambientInitialMountRef.current = false;
      if (enabled) {
        ambientNotifWasShownRef.current = true;
      }
    }

    if (!enabled) {
      stopAmbientSoundEngine();
      return;
    }

    stopAmbientSoundEngine();

    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      ambientCtxRef.current = ctx;

      const bufferSeconds = 4;
      const sampleRate = ctx.sampleRate;
      const length = sampleRate * bufferSeconds;
      const buffer = ctx.createBuffer(1, length, sampleRate);
      const data = buffer.getChannelData(0);

      if (soundId === 'pink') {
        let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
        for (let i = 0; i < length; i++) {
          const white = Math.random() * 2 - 1;
          b0 = 0.99886 * b0 + white * 0.0555179;
          b1 = 0.99332 * b1 + white * 0.0750759;
          b2 = 0.96900 * b2 + white * 0.1538520;
          b3 = 0.86650 * b3 + white * 0.3104856;
          b4 = 0.55000 * b4 + white * 0.5329522;
          b5 = -0.7616 * b5 - white * 0.0168980;
          data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.08;
          b6 = white * 0.115926;
        }
      } else if (soundId === 'brown') {
        let lastOut = 0.0;
        for (let i = 0; i < length; i++) {
          const white = Math.random() * 2 - 1;
          data[i] = (lastOut + 0.02 * white) / 1.02;
          lastOut = data[i];
          data[i] *= 2.4;
        }
      } else if (soundId === 'rain') {
        let smooth = 0;
        for (let i = 0; i < length; i++) {
          const white = Math.random() * 2 - 1;
          const drop = Math.random() > 0.9965 ? (Math.random() * 2 - 1) * 0.7 : 0;
          smooth = 0.72 * smooth + 0.28 * white;
          data[i] = (smooth * 0.45 + drop) * 0.45;
        }
      } else {
        for (let i = 0; i < length; i++) {
          data[i] = (Math.random() * 2 - 1) * 0.18;
        }
      }

      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.loop = true;

      const filter = ctx.createBiquadFilter();
      if (soundId === 'rain') {
        filter.type = 'bandpass';
        filter.frequency.value = 1400;
        filter.Q.value = 0.65;
      } else if (soundId === 'brown') {
        filter.type = 'lowpass';
        filter.frequency.value = 420;
      } else if (soundId === 'pink') {
        filter.type = 'lowpass';
        filter.frequency.value = 1800;
      } else {
        filter.type = 'lowpass';
        filter.frequency.value = 3200;
      }

      const levelClamped = clampRange(Number(volumeLevel) || 2, 1, 5, 2);
      const relaxedGains = [0.012, 0.025, 0.042, 0.065, 0.09];
      const gainNode = ctx.createGain();
      gainNode.gain.setValueAtTime(relaxedGains[levelClamped - 1], ctx.currentTime);

      source.connect(filter);
      filter.connect(gainNode);
      gainNode.connect(ctx.destination);
      source.start();

      ambientNodeRef.current = source;
      ambientGainRef.current = gainNode;
    } catch (e) {}

    return () => {
      stopAmbientSoundEngine();
    };
  }, [state.ambientSound?.enabled, state.ambientSound?.soundId, state.ambientSound?.volumeLevel]);

  useEffect(() => {
    if (!isNativeAndroid()) return;
    const pullNativeAmbient = async () => {
      try {
        const res = await NativeAlarm.getAmbientSoundState();
        if (!res) return;
        setState((prev) => {
          const cur = prev.ambientSound || {};
          const nextEnabled = Boolean(res.enabled);
          const nextVol = clampRange(Number(res.volumeLevel) || cur.volumeLevel || 2, 1, 5, 2);
          const nextSound = res.soundId || cur.soundId || 'white';
          if (
            cur.enabled === nextEnabled &&
            cur.volumeLevel === nextVol &&
            cur.soundId === nextSound
          ) {
            return prev;
          }
          if (nextEnabled) ambientNotifWasShownRef.current = true;
          return {
            ...prev,
            ambientSound: {
              ...cur,
              enabled: nextEnabled,
              volumeLevel: nextVol,
              soundId: nextSound
            }
          };
        });
      } catch {}
    };

    const interval = setInterval(pullNativeAmbient, 2000);
    document.addEventListener('visibilitychange', pullNativeAmbient);
    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', pullNativeAmbient);
    };
  }, []);

  useEffect(() => {
    try {
      const alreadyAsked = localStorage.getItem('apexpulse_first_open_perm_v1');
      if (alreadyAsked === 'true') return;
      localStorage.setItem('apexpulse_first_open_perm_v1', 'true');
      if (typeof LocalNotifications !== 'undefined' && LocalNotifications.requestPermissions) {
        LocalNotifications.requestPermissions().catch(() => {});
      }
    } catch {}
  }, []);

  const refreshPermissionsStatus = async (showFeedback = false) => {
    if (showFeedback) setRefreshingPerms(true);
    try {
      if (isNativeAndroid()) {
        const res = await NativeAlarm.checkPermissionsStatus();
        if (res) {
          const next = {
            notifications: Boolean(res.notifications),
            exactAlarm: Boolean(res.exactAlarm),
            activity: Boolean(res.activity),
            overlay: Boolean(res.overlay),
            battery: Boolean(res.battery),
            fullScreen: res.fullScreen === undefined ? true : Boolean(res.fullScreen),
            microphone: Boolean(res.microphone)
          };
          setPermStatus(next);
          if (showFeedback) {
            const activeCount = Object.values(next).filter(Boolean).length;
          }
          return next;
        }
      } else {
        const notifOk = typeof Notification !== 'undefined' && Notification.permission === 'granted';
        setPermStatus((prev) => ({ ...prev, notifications: notifOk }));
        if (showFeedback) {
        }
      }
    } catch {
      if (showFeedback) {
        triggerToast('Não foi possível consultar as permissões agora');
      }
    } finally {
      if (showFeedback) {
        setTimeout(() => setRefreshingPerms(false), 300);
      }
    }
    return null;
  };

  const drawRoundedRectCanvas = (ctx, x, y, w, h, r) => {
    const radius = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.arcTo(x + w, y, x + w, y + h, radius);
    ctx.arcTo(x + w, y + h, x, y + h, radius);
    ctx.arcTo(x, y + h, x, y, radius);
    ctx.arcTo(x, y, x + w, y, radius);
    ctx.closePath();
  };

  const truncateCanvasText = (ctx, text, maxWidth) => {
    const raw = String(text || '');
    if (ctx.measureText(raw).width <= maxWidth) return raw;
    let trimmed = raw;
    while (trimmed.length > 1 && ctx.measureText(trimmed + '…').width > maxWidth) {
      trimmed = trimmed.slice(0, -1);
    }
    return trimmed + '…';
  };

    const drawWorkoutShareFrame = (ctx, width, canvasHeight, log, progress = 1, cachedBackdrop = null) => {
    const p = Math.max(0, Math.min(1, Number(progress)));
    const easeOut = (t) => 1 - Math.pow(1 - Math.max(0, Math.min(1, t)), 3);

    const doneExercises = Array.isArray(log.exerciseSummaries)
      ? log.exerciseSummaries.filter((ex) => ex && ex.wasDone)
      : [];
    const visibleRows = doneExercises.slice(0, 8);
    const extraCount = Math.max(0, doneExercises.length - visibleRows.length);

    const cardBaseH = 760 + visibleRows.length * 76 + (extraCount > 0 ? 54 : 0);
    const height = Math.max(1080, Math.min(1620, cardBaseH));
    const offsetY = canvasHeight > height ? Math.round((canvasHeight - height) / 2) : 0;

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.clearRect(0, 0, width, canvasHeight);

    if (cachedBackdrop) {
      ctx.drawImage(cachedBackdrop, 0, 0);
    } else {
      const bgGrad = ctx.createLinearGradient(0, 0, width, canvasHeight);
      bgGrad.addColorStop(0, '#07090B');
      bgGrad.addColorStop(0.5, '#0D1318');
      bgGrad.addColorStop(1, '#07090B');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, canvasHeight);
    }

    const glowPhase = 0.78 + 0.22 * Math.sin(p * Math.PI * 2);
    const glow = ctx.createRadialGradient(Math.round(width * 0.8), offsetY + 120, 20, Math.round(width * 0.8), offsetY + 120, 560);
    glow.addColorStop(0, `rgba(52, 211, 153, ${(0.20 * glowPhase).toFixed(3)})`);
    glow.addColorStop(1, 'rgba(52, 211, 153, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, width, canvasHeight);

    if (offsetY > 0) {
      const bottomY = Math.round(canvasHeight - offsetY * 0.55);
      const bottomGlow = ctx.createRadialGradient(Math.round(width * 0.22), bottomY, 20, Math.round(width * 0.22), bottomY, 520);
      bottomGlow.addColorStop(0, `rgba(16, 185, 129, ${(0.12 * glowPhase).toFixed(3)})`);
      bottomGlow.addColorStop(1, 'rgba(16, 185, 129, 0)');
      ctx.fillStyle = bottomGlow;
      ctx.fillRect(0, 0, width, canvasHeight);
    }

    const frameP = easeOut(p / 0.22);
    ctx.save();
    ctx.globalAlpha = frameP;
    ctx.translate(0, Math.round(offsetY + (1 - frameP) * 26));

    drawRoundedRectCanvas(ctx, 44, 44, width - 88, height - 88, 44);
    ctx.fillStyle = 'rgba(24, 24, 27, 0.84)';
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = 'rgba(63, 63, 70, 0.88)';
    ctx.stroke();

    drawRoundedRectCanvas(ctx, 88, 92, 230, 50, 25);
    ctx.fillStyle = 'rgba(16, 185, 129, 0.16)';
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = 'rgba(52, 211, 153, 0.45)';
    ctx.stroke();

    ctx.fillStyle = '#34D399';
    ctx.font = '800 22px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`TREINO #${log.workoutNumber || 1}`, 203, 125);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#A1A1AA';
    ctx.font = '700 22px system-ui, -apple-system, sans-serif';
    ctx.fillText('APEXPULSE', width - 88, 125);

    const titleP = easeOut((p - 0.08) / 0.22);
    ctx.save();
    ctx.globalAlpha = frameP * titleP;
    ctx.translate(0, Math.round((1 - titleP) * 16));
    ctx.textAlign = 'left';
    ctx.fillStyle = '#F4F4F5';
    ctx.font = '800 54px system-ui, -apple-system, sans-serif';
    const titleLine = truncateCanvasText(ctx, log.routineName || 'Treino concluído', width - 176);
    ctx.fillText(titleLine, 88, 215);

    ctx.fillStyle = '#A1A1AA';
    ctx.font = '500 26px system-ui, -apple-system, sans-serif';
    const dateText = truncateCanvasText(ctx, log.dateLabel || '', width - 176);
    ctx.fillText(dateText, 88, 260);
    ctx.restore();

    const cardTop = 305;
    const cardGap = 20;
    const cardW = Math.round((width - 176 - cardGap * 2) / 3);
    const cardH = 148;
    const countP = easeOut((p - 0.18) / 0.38);

    const targetSec = Math.max(0, Number(log.elapsedSeconds) || 0);
    const animSec = Math.round(targetSec * countP);
    const targetVol = Math.max(0, Number(log.totalVolumeKg) || 0);
    const animVol = Math.round(targetVol * countP);
    const targetPrs = Math.max(0, Number(log.prsCount) || 0);
    const animPrs = Math.round(targetPrs * countP);

    const metrics = [
      {
        label: 'DURAÇÃO',
        value: formatDurationSummary(p >= 0.99 ? targetSec : animSec),
        accent: '#F4F4F5'
      },
      {
        label: 'VOLUME TOTAL',
        value: `${p >= 0.99 ? targetVol : animVol} kg`,
        accent: '#34D399'
      },
      {
        label: 'RECORDES',
        value: `${p >= 0.99 ? targetPrs : animPrs} PR${(p >= 0.99 ? targetPrs : animPrs) === 1 ? '' : 's'}`,
        accent: targetPrs > 0 ? '#FBBF24' : '#E4E4E7'
      }
    ];

    metrics.forEach((m, idx) => {
      const cardReveal = easeOut((p - (0.16 + idx * 0.05)) / 0.24);
      ctx.save();
      ctx.globalAlpha = frameP * cardReveal;
      ctx.translate(0, Math.round((1 - cardReveal) * 18));

      const cx = 88 + idx * (cardW + cardGap);
      drawRoundedRectCanvas(ctx, cx, cardTop, cardW, cardH, 28);
      ctx.fillStyle = '#09090B';
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = '#27272A';
      ctx.stroke();

      ctx.textAlign = 'left';
      ctx.fillStyle = '#71717A';
      ctx.font = '700 19px system-ui, -apple-system, sans-serif';
      ctx.fillText(m.label, cx + 24, cardTop + 48);

      ctx.fillStyle = m.accent;
      ctx.font = '800 34px system-ui, -apple-system, sans-serif';
      ctx.fillText(truncateCanvasText(ctx, m.value, cardW - 44), cx + 24, cardTop + 105);
      ctx.restore();
    });

    const listHeaderP = easeOut((p - 0.34) / 0.16);
    const listStartY = 515;
    ctx.save();
    ctx.globalAlpha = frameP * listHeaderP;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#71717A';
    ctx.font = '800 20px system-ui, -apple-system, sans-serif';
    ctx.fillText('RESUMO DOS EXERCÍCIOS', 88, listStartY);

    ctx.strokeStyle = '#27272A';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(88, listStartY + 18);
    ctx.lineTo(Math.round(88 + (width - 176) * listHeaderP), listStartY + 18);
    ctx.stroke();
    ctx.restore();

    let rowY = listStartY + 72;
    if (visibleRows.length === 0) {
      ctx.save();
      ctx.globalAlpha = frameP * listHeaderP;
      ctx.textAlign = 'left';
      ctx.fillStyle = '#A1A1AA';
      ctx.font = '500 26px system-ui, -apple-system, sans-serif';
      ctx.fillText(truncateCanvasText(ctx, 'Sessão registrada no histórico.', width - 176), 88, rowY);
      ctx.restore();
    } else {
      visibleRows.forEach((ex, i) => {
        const rowStart = 0.40 + i * 0.055;
        const rowP = easeOut((p - rowStart) / 0.18);
        ctx.save();
        ctx.globalAlpha = frameP * rowP;
        ctx.translate(Math.round((1 - rowP) * -22), 0);

        if (i > 0) {
          ctx.strokeStyle = 'rgba(39, 39, 42, 0.7)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(88, rowY - 44);
          ctx.lineTo(width - 88, rowY - 44);
          ctx.stroke();
        }

        ctx.textAlign = 'left';
        ctx.fillStyle = '#34D399';
        ctx.font = '800 25px system-ui, -apple-system, sans-serif';
        const setsPrefix = `${ex.setsCount || 1}× `;
        ctx.fillText(setsPrefix, 88, rowY);
        const prefixW = ctx.measureText(setsPrefix).width;

        ctx.fillStyle = '#E4E4E7';
        ctx.font = '600 26px system-ui, -apple-system, sans-serif';
        const exName = truncateCanvasText(ctx, ex.name || 'Exercício', 520 - prefixW);
        ctx.fillText(exName, Math.round(88 + prefixW), rowY);

        ctx.textAlign = 'right';
        ctx.fillStyle = '#F4F4F5';
        ctx.font = '700 25px system-ui, -apple-system, sans-serif';
        const bestTxt = truncateCanvasText(ctx, ex.bestSetLabel || '', 340);
        ctx.fillText(bestTxt, width - 88, rowY);

        ctx.restore();
        rowY += 76;
      });

      if (extraCount > 0) {
        const extraP = easeOut((p - 0.78) / 0.16);
        ctx.save();
        ctx.globalAlpha = frameP * extraP;
        ctx.textAlign = 'left';
        ctx.fillStyle = '#A1A1AA';
        ctx.font = '600 22px system-ui, -apple-system, sans-serif';
        ctx.fillText(`+ ${extraCount} exercício(s) concluído(s)`, 88, rowY - 12);
        ctx.restore();
      }
    }

    const footerP = easeOut((p - 0.25) / 0.25);
    ctx.save();
    ctx.globalAlpha = frameP * footerP;
    ctx.strokeStyle = '#27272A';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(88, height - 132);
    ctx.lineTo(width - 88, height - 132);
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.fillStyle = '#34D399';
    ctx.font = '800 24px system-ui, -apple-system, sans-serif';
    ctx.fillText('ApexPulse', 88, height - 84);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#71717A';
    ctx.font = '600 22px system-ui, -apple-system, sans-serif';
    ctx.fillText('Treino concluído • RIR / Heavy Duty', width - 88, height - 84);
    ctx.restore();

    ctx.restore();
  };

  const openWorkoutShareModal = (log) => {
    if (!log) return;
    setWorkoutSharePreviewLog(log);
    setWorkoutShareAnimTick((prev) => prev + 1);
  };

  const handleShareWorkoutLog = async (log) => {
    if (!log || sharingWorkoutId === log.id) return;
    setSharingWorkoutId(log.id);
    try {
      const width = 1080;
      const height = 1920;

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d', { alpha: false });
      if (ctx) {
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
      }
      drawWorkoutShareFrame(ctx, width, height, log, 1);

      const dataUrl = canvas.toDataURL('image/png');
      const filename = `apexpulse-treino-${log.workoutNumber || 'resumo'}.png`;
      const shareText = `Treino #${log.workoutNumber || ''} • ${log.routineName || 'Treino'} (${formatDurationSummary(log.elapsedSeconds)} • ${log.totalVolumeKg || 0} kg)`;

      if (isNativeAndroid()) {
        await NativeAlarm.shareWorkoutImage({
          base64: dataUrl,
          filename,
          mimeType: 'image/png',
          text: shareText
        });
      } else {
        const res = await fetch(dataUrl);
        const blob = await res.blob();
        const file = new File([blob], filename, { type: 'image/png' });
        if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
          await navigator.share({
            title: log.routineName || 'Treino ApexPulse',
            text: shareText,
            files: [file]
          });
        } else {
          const link = document.createElement('a');
          link.href = dataUrl;
          link.download = filename;
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
          triggerToast('Imagem do treino salva');
        }
      }
    } catch (err) {
      triggerToast('Não foi possível compartilhar a imagem agora');
    } finally {
      setSharingWorkoutId(null);
    }
  };

  const handleShareAnimatedWorkoutVideo = async (log) => {
    if (!log || sharingAnimatedVideo) return;
    if (typeof MediaRecorder === 'undefined') {
      triggerToast('Vídeo não suportado neste aparelho; enviando imagem');
      await handleShareWorkoutLog(log);
      return;
    }
    setSharingAnimatedVideo(true);
    try {
      const width = 1080;
      const height = 1920;

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d', { alpha: false });

      if (typeof canvas.captureStream !== 'function') {
        throw new Error('captureStream indisponível');
      }

      const backdropCanvas = document.createElement('canvas');
      backdropCanvas.width = width;
      backdropCanvas.height = height;
      const bCtx = backdropCanvas.getContext('2d', { alpha: false });
      const bgGrad = bCtx.createLinearGradient(0, 0, width, height);
      bgGrad.addColorStop(0, '#07090B');
      bgGrad.addColorStop(0.5, '#0D1318');
      bgGrad.addColorStop(1, '#07090B');
      bCtx.fillStyle = bgGrad;
      bCtx.fillRect(0, 0, width, height);

      const preferredTypes = [
        'video/mp4;codecs=avc1.640028',
        'video/mp4;codecs=avc1.4D401F',
        'video/mp4;codecs=avc1.42E01E',
        'video/mp4;codecs=avc1',
        'video/mp4',
        'video/webm;codecs=vp9',
        'video/webm;codecs=vp8',
        'video/webm'
      ];
      const chosenMime = preferredTypes.find((t) => {
        try {
          return MediaRecorder.isTypeSupported(t);
        } catch (e) {
          return false;
        }
      }) || '';

      const stream = canvas.captureStream(0);
      const videoTrack = stream.getVideoTracks && stream.getVideoTracks()[0];
      const recorderOptions = { videoBitsPerSecond: 12000000 };
      if (chosenMime) recorderOptions.mimeType = chosenMime;

      let recorder;
      try {
        recorder = new MediaRecorder(stream, recorderOptions);
      } catch (e) {
        recorder = chosenMime
          ? new MediaRecorder(stream, { mimeType: chosenMime })
          : new MediaRecorder(stream);
      }

      const chunks = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) chunks.push(ev.data);
      };

      const stoppedPromise = new Promise((resolve) => {
        recorder.onstop = () => resolve();
      });

      const pushFrame = (progressVal) => {
        drawWorkoutShareFrame(ctx, width, height, log, progressVal, backdropCanvas);
        if (videoTrack && typeof videoTrack.requestFrame === 'function') {
          try {
            videoTrack.requestFrame();
          } catch (e) {
            // ignore if manual requestFrame is unsupported
          }
        }
      };

      pushFrame(0);
      recorder.start();

      // 7.0s totais: 4.2s de animação fluida + 2.8s de leitura estável, sincronizado ao relógio real (30fps)
      const animDurationMs = 4200;
      const holdDurationMs = 2800;
      const totalDurationMs = animDurationMs + holdDurationMs;
      const targetIntervalMs = 1000 / 30;
      const startTime = performance.now();

      while (true) {
        const now = performance.now();
        const elapsed = now - startTime;
        const progress = Math.min(1, elapsed / animDurationMs);
        pushFrame(progress);
        if (elapsed >= totalDurationMs) break;
        const nextFrameTarget = startTime + Math.ceil((elapsed + 1) / targetIntervalMs) * targetIntervalMs;
        const waitMs = Math.max(4, Math.min(targetIntervalMs, nextFrameTarget - performance.now()));
        await new Promise((r) => setTimeout(r, waitMs));
      }

      pushFrame(1);
      await new Promise((r) => setTimeout(r, 120));

      recorder.stop();
      await stoppedPromise;
      stream.getTracks().forEach((tr) => tr.stop());

      const actualMime = recorder.mimeType || chosenMime || 'video/webm';
      const isMp4 = actualMime.includes('mp4');
      const ext = isMp4 ? 'mp4' : 'webm';
      const cleanMime = isMp4 ? 'video/mp4' : 'video/webm';
      const blob = new Blob(chunks, { type: cleanMime });
      if (!blob || blob.size === 0) {
        throw new Error('Clipe vazio');
      }

      const filename = `apexpulse-treino-${log.workoutNumber || 'resumo'}.${ext}`;
      const shareText = `Treino #${log.workoutNumber || ''} • ${log.routineName || 'Treino'} (${formatDurationSummary(log.elapsedSeconds)} • ${log.totalVolumeKg || 0} kg)`;

      if (isNativeAndroid()) {
        const base64DataUrl = await new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onloadend = () => resolve(String(reader.result || ''));
          reader.onerror = reject;
          reader.readAsDataURL(blob);
        });
        await NativeAlarm.shareWorkoutImage({
          base64: base64DataUrl,
          filename,
          mimeType: cleanMime,
          text: shareText
        });
      } else {
        const file = new File([blob], filename, { type: cleanMime });
        if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
          await navigator.share({
            title: log.routineName || 'Treino ApexPulse',
            text: shareText,
            files: [file]
          });
        } else {
          const url = URL.createObjectURL(blob);
          const link = document.createElement('a');
          link.href = url;
          link.download = filename;
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
          setTimeout(() => URL.revokeObjectURL(url), 4000);
          triggerToast('Clipe animado do treino salvo');
        }
      }
    } catch (err) {
      triggerToast('Não foi possível gerar o clipe animado; enviando imagem');
      await handleShareWorkoutLog(log);
    } finally {
      setSharingAnimatedVideo(false);
    }
  };

  const FINANCE_EXPENSE_TYPES = [
    { id: 'essencial', label: 'Essencial', badge: 'bg-sky-500/15 text-sky-300 border-sky-500/30', dot: '#38BDF8' },
    { id: 'rotina', label: 'Lazer', badge: 'bg-fuchsia-500/15 text-fuchsia-300 border-fuchsia-500/30', dot: '#E879F9' },
    { id: 'objetivo', label: 'Projetos', badge: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30', dot: '#34D399' }
  ];

  const CUSTOM_CATEGORY_PALETTE = [
    { id: 'cyan', label: 'Ciano', badge: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30', dot: '#22D3EE' },
    { id: 'violet', label: 'Violeta', badge: 'bg-violet-500/15 text-violet-300 border-violet-500/30', dot: '#A78BFA' },
    { id: 'amber', label: 'Âmbar', badge: 'bg-amber-500/15 text-amber-300 border-amber-500/30', dot: '#FBBF24' },
    { id: 'emerald', label: 'Verde', badge: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30', dot: '#34D399' },
    { id: 'pink', label: 'Rosa', badge: 'bg-pink-500/15 text-pink-300 border-pink-500/30', dot: '#F472B6' },
    { id: 'indigo', label: 'Índigo', badge: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30', dot: '#818CF8' }
  ];

  const getFinanceCategoriesList = (finObj) => {
    const customList = Array.isArray(finObj?.customCategories) ? finObj.customCategories : [];
    const mappedCustom = customList
      .filter((c) => c && c.id && c.label)
      .map((c) => {
        const pal = CUSTOM_CATEGORY_PALETTE.find((p) => p.id === c.colorId) || CUSTOM_CATEGORY_PALETTE[0];
        return {
          id: String(c.id),
          label: String(c.label).trim().slice(0, 22),
          badge: pal.badge,
          dot: c.dot || pal.dot,
          isCustom: true
        };
      });
    return [...FINANCE_EXPENSE_TYPES, ...mappedCustom];
  };

  const FINANCE_PRIORITIES = [
    { id: 'high', label: 'Alta', hint: 'Urgente / Não pode faltar', badge: 'bg-rose-500/15 text-rose-300 border-rose-500/30', bar: '#FB7185' },
    { id: 'medium', label: 'Média', hint: 'Planejada / Ajustável', badge: 'bg-amber-500/15 text-amber-300 border-amber-500/30', bar: '#FBBF24' },
    { id: 'low', label: 'Baixa', hint: 'Opcional / Pode esperar', badge: 'bg-zinc-700/40 text-zinc-300 border-zinc-600/40', bar: '#A1A1AA' }
  ];

  const getFinanceNextTriggerMillis = (item, nowMillis = Date.now()) => {
    if (!item || item.kind !== 'expense' || !item.alarmEnabled || item.paid) return null;
    const targetTime = /^\d{2}:\d{2}$/.test(item.alarmTime || '') ? item.alarmTime : '09:00';
    const [hh, mm] = targetTime.split(':').map(Number);
    const now = new Date(nowMillis);

    let baseDate = null;
    if (/^\d{4}-\d{2}-\d{2}$/.test(item.dueDate || '')) {
      const [y, m, d] = item.dueDate.split('-').map(Number);
      baseDate = new Date(y, m - 1, d, hh, mm, 0, 0);
      if (item.alarmAdvance === '1_day_before') {
        baseDate.setDate(baseDate.getDate() - 1);
      }
      if (baseDate.getTime() <= nowMillis && item.recurring) {
        while (baseDate.getTime() <= nowMillis) {
          baseDate.setMonth(baseDate.getMonth() + 1);
        }
      }
      return baseDate.getTime() > nowMillis ? baseDate.getTime() : null;
    }

    const candidate = new Date(now.getFullYear(), now.getMonth(), now.getDate(), hh, mm, 0, 0);
    if (candidate.getTime() <= nowMillis) {
      candidate.setDate(candidate.getDate() + 1);
    }
    return candidate.getTime();
  };

  const formatFinanceMonthLabel = (ym) => {
    const clean = String(ym || getTodayKey().slice(0, 7));
    const [yStr, mStr] = clean.split('-');
    const year = Number(yStr) || new Date().getFullYear();
    const monthIdx = Math.max(0, Math.min(11, (Number(mStr) || 1) - 1));
    const monthName = MONTHS_PT[monthIdx] || 'Mês';
    const currentYear = new Date().getFullYear();
    return year === currentYear ? monthName : `${monthName.slice(0, 3)}/${String(year).slice(-2)}`;
  };

  const shiftFinanceMonth = (delta) => {
    const clean = String(financeMonthFilter || getTodayKey().slice(0, 7));
    const [yStr, mStr] = clean.split('-');
    const d = new Date(Number(yStr) || new Date().getFullYear(), ((Number(mStr) || 1) - 1) + delta, 1);
    const nextYm = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    setFinanceMonthFilter(nextYm);
  };

  const formatBRL = (val) => {
    if (financePrivacy) return 'R$ •••••';
    const num = Number(val) || 0;
    return num.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  };

  const MAX_FINANCE_BALANCE = 999999.99;
  const MAX_FINANCE_ENTRY_AMOUNT = 999999.99;
  const MAX_SUBSCRIPTION_AMOUNT = 999.99;
  const financeBalanceCommitLockRef = useRef(false);

  const sanitizeIntMax = (raw, maxVal, maxLen = 4) => {
    const digits = String(raw ?? '').replace(/[^0-9]/g, '').slice(0, maxLen);
    if (!digits) return '';
    const num = parseInt(digits, 10);
    if (!Number.isFinite(num)) return '';
    return num > maxVal ? String(maxVal) : digits;
  };

  const sanitizeDecimalMax = (raw, maxVal = 300, maxIntDigits = 3, maxDecDigits = 1) => {
    const str = String(raw ?? '').replace(/[^0-9.,]/g, '');
    const sepMatch = str.match(/[.,]/);
    let result = '';
    if (!sepMatch) {
      result = str.slice(0, maxIntDigits);
    } else {
      const idx = sepMatch.index;
      const sep = sepMatch[0];
      const intPart = str.slice(0, idx).replace(/[^0-9]/g, '').slice(0, maxIntDigits);
      const decPart = str.slice(idx + 1).replace(/[^0-9]/g, '').slice(0, maxDecDigits);
      result = `${intPart}${sep}${decPart}`;
    }
    const parsed = parseFloat(result.replace(',', '.'));
    if (Number.isFinite(parsed) && parsed > maxVal) {
      return String(maxVal);
    }
    return result;
  };

  const sanitizeDayOfMonth = (raw) => {
    const digits = String(raw ?? '').replace(/[^0-9]/g, '').slice(0, 2);
    if (!digits) return '';
    const num = parseInt(digits, 10);
    if (!Number.isFinite(num) || num <= 0) return '';
    return num > 31 ? '31' : String(num);
  };

  const sanitizeMoneyInput = (raw, maxIntDigits = 6) => {
    const str = String(raw ?? '').replace(/[^0-9.,]/g, '');
    const sepMatch = str.match(/[.,]/);
    if (!sepMatch) {
      return str.slice(0, maxIntDigits);
    }
    const idx = sepMatch.index;
    const sep = sepMatch[0];
    const intPart = str.slice(0, idx).replace(/[^0-9]/g, '').slice(0, maxIntDigits);
    const decPart = str.slice(idx + 1).replace(/[^0-9]/g, '').slice(0, 2);
    return `${intPart}${sep}${decPart}`;
  };

  const handleUpdateFinanceTotal = (rawVal) => {
    if (financeBalanceCommitLockRef.current) return;
    financeBalanceCommitLockRef.current = true;
    const savedScrollY = typeof window !== 'undefined' ? window.scrollY : 0;
    const cleaned = String(rawVal || '').replace(',', '.').replace(/[^0-9.-]/g, '');
    const parsed = parseFloat(cleaned);
    const nextTotal = Number.isFinite(parsed)
      ? Math.min(MAX_FINANCE_BALANCE, Math.max(0, Number(parsed.toFixed(2))))
      : 0;
    setState((prev) => ({
      ...prev,
      finances: {
        totalBalance: nextTotal,
        entries: Array.isArray(prev.finances?.entries) ? prev.finances.entries : []
      }
    }));
    setEditingFinanceBalance(false);
    if (typeof window !== 'undefined') {
      requestAnimationFrame(() => {
        window.scrollTo({ top: savedScrollY, behavior: 'instant' });
        setTimeout(() => {
          financeBalanceCommitLockRef.current = false;
        }, 120);
      });
    } else {
      financeBalanceCommitLockRef.current = false;
    }
  };

  const handleCreateCustomFinanceCategory = (e) => {
    if (e && e.preventDefault) e.preventDefault();
    const label = String(newCategoryName || '').trim().replace(/\s+/g, ' ').slice(0, 22);
    if (!label) {
      triggerToast('Digite o nome da categoria');
      return;
    }
    const allCats = getFinanceCategoriesList(state.finances);
    const duplicate = allCats.find((c) => c.label.toLowerCase() === label.toLowerCase());
    if (duplicate) {
      setFinanceExpenseType(duplicate.id);
      setNewCategoryName('');
      setNewCategoryOpen(false);
      triggerToast('Categoria já existia e foi selecionada');
      return;
    }
    const slug = label
      .toLowerCase()
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_|_$/g, '') || 'cat';
    const uniqueId = 'custom_' + slug + '_' + Date.now().toString(36).slice(-4);
    const pal = CUSTOM_CATEGORY_PALETTE.find((p) => p.id === newCategoryColor) || CUSTOM_CATEGORY_PALETTE[0];

    setState((prev) => {
      const currentFin = prev.finances || { totalBalance: 0, entries: [], customCategories: [] };
      const existingCustom = Array.isArray(currentFin.customCategories) ? currentFin.customCategories : [];
      return {
        ...prev,
        finances: {
          ...currentFin,
          customCategories: [
            ...existingCustom,
            { id: uniqueId, label, colorId: pal.id, dot: pal.dot }
          ]
        }
      };
    });

    setFinanceExpenseType(uniqueId);
    setNewCategoryName('');
    setNewCategoryOpen(false);
    triggerToast('Categoria criada');
  };

  const handleDeleteCustomFinanceCategory = (catId) => {
    const cleanId = String(catId || '');
    if (!cleanId) return;
    setState((prev) => {
      const currentFin = prev.finances || { totalBalance: 0, entries: [], customCategories: [] };
      const existingCustom = Array.isArray(currentFin.customCategories) ? currentFin.customCategories : [];
      const nextCustom = existingCustom.filter((c) => String(c?.id || '') !== cleanId);
      const existingEntries = Array.isArray(currentFin.entries) ? currentFin.entries : [];
      const nextEntries = existingEntries.map((item) =>
        item && item.expenseType === cleanId
          ? { ...item, expenseType: 'essencial' }
          : item
      );
      return {
        ...prev,
        finances: {
          ...currentFin,
          customCategories: nextCustom,
          entries: nextEntries
        }
      };
    });
    if (financeExpenseType === cleanId) {
      setFinanceExpenseType('essencial');
    }
    if (editFinanceExpenseType === cleanId) {
      setEditFinanceExpenseType('essencial');
    }
    triggerToast('Categoria removida');
  };

  const handleAddFinanceEntry = (e) => {
    if (e && e.preventDefault) e.preventDefault();
    const cleaned = String(financeAmount || '').replace(',', '.').replace(/[^0-9.]/g, '');
    const rawAmount = parseFloat(cleaned);
    if (!Number.isFinite(rawAmount) || rawAmount <= 0) {
      triggerToast('Informe um valor maior que zero');
      return;
    }
    if (rawAmount > MAX_FINANCE_ENTRY_AMOUNT) {
      triggerToast('Valor máximo por lançamento: R$ 999.999,99');
      return;
    }
    const amount = Number(rawAmount.toFixed(2));
    const allCategories = getFinanceCategoriesList(state.finances);
    const cleanTitle = (financeTitle || '').trim().slice(0, 40) || (
      financeKind === 'income'
        ? 'Entrada'
        : allCategories.find((t) => t.id === financeExpenseType)?.label || 'Despesa'
    );
    const now = new Date();
    const todayStr = getTodayKey(now);
    const curHHMM = String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0');

    const cleanIncomeDate = financeKind === 'income' && /^\d{4}-\d{2}-\d{2}$/.test(financeIncomeDate || '')
      ? financeIncomeDate
      : todayStr;
    const cleanIncomeTime = financeKind === 'income' && /^\d{2}:\d{2}$/.test(financeIncomeTime || '')
      ? financeIncomeTime
      : curHHMM;

    const cleanDueDate = financeKind === 'expense' && /^\d{4}-\d{2}-\d{2}$/.test(financeDueDate || '')
      ? financeDueDate
      : '';

    const targetMonth = financeKind === 'income'
      ? cleanIncomeDate.slice(0, 7)
      : (cleanDueDate
          ? cleanDueDate.slice(0, 7)
          : (financeMonthFilter || todayStr.slice(0, 7)));

    const dateKey = financeKind === 'income'
      ? cleanIncomeDate
      : (cleanDueDate || (targetMonth === todayStr.slice(0, 7) ? todayStr : `${targetMonth}-01`));

    const entryTime = financeKind === 'income' ? cleanIncomeTime : curHHMM;
    const [incH, incM] = entryTime.split(':').map((n) => parseInt(n, 10) || 0);
    const [dy, dm, dd] = dateKey.split('-').map((n) => parseInt(n, 10) || 0);
    const entryTimestamp = dy && dm && dd
      ? new Date(dy, dm - 1, dd, incH, incM, now.getSeconds()).getTime()
      : Date.now();

    const cleanAlarmTime = /^\d{2}:\d{2}$/.test(financeAlarmTime || '') ? financeAlarmTime : '09:00';
    const hasExclusiveAlarm = financeKind === 'expense' && Boolean(financeAlarmEnabled);
    if (hasExclusiveAlarm) {
      const finConflictDate = getFinanceAlarmTriggerDateKey({
        dueDate: cleanDueDate,
        alarmAdvance: financeAlarmAdvance === '1_day_before' ? '1_day_before' : 'same_day',
        date: dateKey
      }, dateKey);
      const conflict = findAlarmSlotConflict({
        dateKey: finConflictDate,
        timeHHMM: cleanAlarmTime,
        weekType: state.currentRotationWeek,
        alarmsList: state.alarms,
        todosList: state.todos,
        financesEntries: state.finances?.entries || []
      });
      if (conflict) {
        setRedConflictCard(conflict);
        return;
      }
    }
    const newEntry = {
      id: 'fin_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
      kind: financeKind,
      amount: Number(amount.toFixed(2)),
      title: cleanTitle,
      expenseType: financeKind === 'expense' ? financeExpenseType : 'entrada',
      priority: financeKind === 'expense' ? financePriority : 'medium',
      recurring: Boolean(financeRecurring),
      dueDate: cleanDueDate,
      alarmEnabled: hasExclusiveAlarm,
      alarmTime: cleanAlarmTime,
      alarmAdvance: financeAlarmAdvance === '1_day_before' ? '1_day_before' : 'same_day',
      alarmLastFiredKey: '',
      paid: financeKind === 'income' ? true : !cleanDueDate,
      date: dateKey,
      time: entryTime,
      createdAt: entryTimestamp,
      monthKey: targetMonth
    };

    setState((prev) => {
      const currentFin = prev.finances || { totalBalance: 0, entries: [], customCategories: [] };
      const prevTotal = Number(currentFin.totalBalance) || 0;
      const nextTotal = financeKind === 'income'
        ? Number((prevTotal + newEntry.amount).toFixed(2))
        : Number((prevTotal - newEntry.amount).toFixed(2));
      return {
        ...prev,
        finances: {
          ...currentFin,
          totalBalance: nextTotal,
          entries: [newEntry, ...(Array.isArray(currentFin.entries) ? currentFin.entries : [])]
        }
      };
    });

    if (targetMonth && targetMonth !== financeMonthFilter) {
      setFinanceMonthFilter(targetMonth);
    }
    setFinanceAmount('');
    setFinanceTitle('');
    setFinanceRecurring(false);
    setFinanceDueDate('');
    setFinanceAlarmEnabled(false);
    setFinanceAlarmTime('09:00');
    setFinanceAlarmAdvance('same_day');
    const resetNow = new Date();
    setFinanceIncomeDate(getTodayKey(resetNow));
    setFinanceIncomeTime(
      String(resetNow.getHours()).padStart(2, '0') + ':' + String(resetNow.getMinutes()).padStart(2, '0')
    );
    triggerToast(
      financeKind === 'income'
        ? 'Entrada adicionada'
        : hasExclusiveAlarm
          ? `Despesa salva com alarme (${cleanAlarmTime})`
          : 'Despesa adicionada'
    );
  };

  const handleToggleFinancePaid = (entryId) => {
    setState((prev) => {
      const currentFin = prev.finances || { totalBalance: 0, entries: [] };
      const list = Array.isArray(currentFin.entries) ? currentFin.entries : [];
      const nextList = list.map((item) =>
        item.id === entryId ? { ...item, paid: !item.paid } : item
      );
      return {
        ...prev,
        finances: {
          ...currentFin,
          entries: nextList
        }
      };
    });
  };

  const handleDeleteFinanceEntry = (entryId) => {
    setState((prev) => {
      const currentFin = prev.finances || { totalBalance: 0, entries: [] };
      const list = Array.isArray(currentFin.entries) ? currentFin.entries : [];
      const target = list.find((item) => item.id === entryId);
      let nextTotal = Number(currentFin.totalBalance) || 0;
      if (target) {
        nextTotal = target.kind === 'income'
          ? Number((nextTotal - (Number(target.amount) || 0)).toFixed(2))
          : Number((nextTotal + (Number(target.amount) || 0)).toFixed(2));
      }
      return {
        ...prev,
        finances: {
          totalBalance: nextTotal,
          entries: list.filter((item) => item.id !== entryId)
        }
      };
    });
    triggerToast('Movimentação removida');
  };

  const startEditingFinanceEntry = (item) => {
    if (!item) return;
    setEditingFinanceId(item.id);
    setEditFinanceTitle(item.title || '');
    setEditFinanceAmount(String(item.amount ?? ''));
    setEditFinanceExpenseType(item.expenseType || 'essencial');
    setEditFinancePriority(item.priority || 'high');
    setEditFinanceDueDate(item.dueDate || '');
    setEditFinanceRecurring(Boolean(item.recurring));
    setEditFinanceAlarmEnabled(Boolean(item.alarmEnabled));
    setEditFinanceAlarmTime(/^\d{2}:\d{2}$/.test(item.alarmTime || '') ? item.alarmTime : '09:00');
    setEditFinanceAlarmAdvance(item.alarmAdvance === '1_day_before' ? '1_day_before' : 'same_day');
  };

  const cancelEditingFinanceEntry = () => {
    setEditingFinanceId(null);
    setEditFinanceTitle('');
    setEditFinanceAmount('');
    setEditFinanceDueDate('');
    setEditFinanceRecurring(false);
    setEditFinanceAlarmEnabled(false);
    setEditFinanceAlarmTime('09:00');
    setEditFinanceAlarmAdvance('same_day');
  };

  const saveEditedFinanceEntry = (entryId) => {
    const cleaned = String(editFinanceAmount || '').replace(',', '.').replace(/[^0-9.]/g, '');
    const nextAmount = parseFloat(cleaned);
    if (!Number.isFinite(nextAmount) || nextAmount <= 0) {
      triggerToast('Informe um valor maior que zero');
      return;
    }
    if (nextAmount > MAX_FINANCE_ENTRY_AMOUNT) {
      triggerToast('Valor máximo por lançamento: R$ 999.999,99');
      return;
    }
    const roundedAmount = Number(nextAmount.toFixed(2));
    const cleanTitle = (editFinanceTitle || '').trim().slice(0, 40) || 'Despesa';
    const cleanDue = /^\d{4}-\d{2}-\d{2}$/.test(editFinanceDueDate || '') ? editFinanceDueDate : '';
    const cleanTime = /^\d{2}:\d{2}$/.test(editFinanceAlarmTime || '') ? editFinanceAlarmTime : '09:00';
    const existingFinEntry = (Array.isArray(state.finances?.entries) ? state.finances.entries : []).find((it) => it.id === entryId);
    if (existingFinEntry && existingFinEntry.kind === 'expense' && editFinanceAlarmEnabled) {
      const checkDateKey = getFinanceAlarmTriggerDateKey({
        dueDate: cleanDue,
        alarmAdvance: editFinanceAlarmAdvance === '1_day_before' ? '1_day_before' : 'same_day',
        date: cleanDue || existingFinEntry.date || getTodayKey()
      }, cleanDue || existingFinEntry.date || getTodayKey());
      const conflict = findAlarmSlotConflict({
        dateKey: checkDateKey,
        timeHHMM: cleanTime,
        weekType: state.currentRotationWeek,
        alarmsList: state.alarms,
        todosList: state.todos,
        financesEntries: state.finances?.entries || [],
        ignoreFinanceId: entryId
      });
      if (conflict) {
        setRedConflictCard(conflict);
        return;
      }
    }

    setState((prev) => {
      const currentFin = prev.finances || { totalBalance: 0, entries: [] };
      const list = Array.isArray(currentFin.entries) ? currentFin.entries : [];
      const target = list.find((it) => it.id === entryId);
      if (!target) return prev;

      const oldAmount = Number(target.amount) || 0;
      const deltaSigned = target.kind === 'income'
        ? (roundedAmount - oldAmount)
        : (oldAmount - roundedAmount);
      const nextTotal = Number(((Number(currentFin.totalBalance) || 0) + deltaSigned).toFixed(2));

      const nextMonthKey = cleanDue ? cleanDue.slice(0, 7) : target.monthKey;
      const nextDateKey = cleanDue || target.date;
      const isExpense = target.kind === 'expense';

      const wantsAlarm = isExpense && Boolean(editFinanceAlarmEnabled);
      const nextList = list.map((it) => {
        if (it.id !== entryId) return it;
        return {
          ...it,
          title: cleanTitle,
          amount: roundedAmount,
          expenseType: isExpense ? editFinanceExpenseType : it.expenseType,
          priority: isExpense ? editFinancePriority : it.priority,
          dueDate: isExpense ? cleanDue : '',
          recurring: Boolean(editFinanceRecurring),
          alarmEnabled: wantsAlarm,
          alarmTime: cleanTime,
          alarmAdvance: editFinanceAlarmAdvance === '1_day_before' ? '1_day_before' : 'same_day',
          alarmLastFiredKey: '',
          paid: wantsAlarm ? false : it.paid,
          date: nextDateKey,
          monthKey: nextMonthKey
        };
      });

      return {
        ...prev,
        finances: {
          totalBalance: nextTotal,
          entries: nextList
        }
      };
    });

    if (cleanDue) {
      const editedMonth = cleanDue.slice(0, 7);
      if (editedMonth && editedMonth !== financeMonthFilter) {
        setFinanceMonthFilter(editedMonth);
      }
    }
    setDismissedAlarmKey('');
    cancelEditingFinanceEntry();
    if (editFinanceAlarmEnabled) {
      triggerToast(`Lançamento atualizado • Alarme ativo (${cleanTime})`);
    }
  };

  const handleSkipOnboarding = () => {
    setState((prev) => ({
      ...prev,
      onboardingCompleted: true
    }));
  };

  const handleCompleteOnboarding = (e) => {
    if (e && e.preventDefault) e.preventDefault();
    const cleanWeight = clampWeightKg(parseFloat(String(onboardingWeight || '').replace(',', '.')), 68);
    const cleanHeight = clampHeightCm(parseFloat(String(onboardingHeight || '').replace(',', '.')), 171);
    const cleanAge = clampAge(parseInt(String(onboardingAge || ''), 10));
    const metabId = METABOLISM_RATE_OPTIONS.some((o) => o.id === onboardingMetabolism)
      ? onboardingMetabolism
      : 'normal';
    const workoutId = WORKOUT_FREQUENCY_OPTIONS.some((o) => o.id === onboardingWorkoutFreq)
      ? onboardingWorkoutFreq
      : 'moderate';
    const cardioId = CARDIO_FREQUENCY_OPTIONS.some((o) => o.id === onboardingCardioFreq)
      ? onboardingCardioFreq
      : 'none';

    const calculatedTargets = computeCalculatedPhaseTargets({
      weightKg: cleanWeight,
      heightCm: cleanHeight,
      age: cleanAge,
      workoutFreq: workoutId,
      cardioFreq: cardioId,
      metabolismRate: metabId
    });

    const activePhase = state.caloriePhase && calculatedTargets[state.caloriePhase]
      ? state.caloriePhase
      : 'maintenance';

    setState((prev) => ({
      ...prev,
      onboardingCompleted: true,
      metabolismRate: metabId,
      workoutFreq: workoutId,
      cardioFreq: cardioId,
      phaseCalorieTargets: calculatedTargets,
      calorieGoal: calculatedTargets[activePhase],
      customPhaseOverrides: {
        cutting: false,
        maintenance: false,
        bulking: false
      },
      profile: {
        ...prev.profile,
        weight: cleanWeight,
        height: cleanHeight,
        age: cleanAge
      }
    }));
  };

  const TODO_AREAS = [
    { id: 'estudos', label: 'Estudos', badge: 'bg-sky-500/15 text-sky-300 border-sky-500/30' },
    { id: 'treino', label: 'Treino', badge: 'bg-violet-500/15 text-violet-300 border-violet-500/30' },
    { id: 'pessoal', label: 'Pessoal', badge: 'bg-amber-500/15 text-amber-300 border-amber-500/30' },
    { id: 'projetos', label: 'Projetos', badge: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30' }
  ];

  const TODO_PRIORITIES = [
    { id: 'high', label: 'Alta', badge: 'bg-rose-500/15 text-rose-300 border-rose-500/30' },
    { id: 'medium', label: 'Média', badge: 'bg-amber-500/15 text-amber-300 border-amber-500/30' },
    { id: 'low', label: 'Baixa', badge: 'bg-zinc-700/40 text-zinc-300 border-zinc-600/40' }
  ];

  const TODO_REPEAT_OPTIONS = [
    { id: 'none', label: 'Não repetir' },
    { id: 'daily', label: 'Diária' },
    { id: 'weekdays', label: 'Seg–Sex' },
    { id: 'weekly', label: 'Semanal' }
  ];

  const getTomorrowKey = () => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return getTodayKey(d);
  };

  const getNowTimeHHMM = () => {
    const d = new Date();
    return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
  };

  const isTodoOverdue = (t) => {
    if (!t || t.completed) return false;
    const todayKey = getTodayKey();
    const nowTime = getNowTimeHHMM();
    if (t.dueDate && t.dueDate < todayKey) return true;
    if (t.dueDate === todayKey && t.dueTime && /^\d{2}:\d{2}$/.test(t.dueTime)) {
      return t.dueTime < nowTime;
    }
    return false;
  };

  const formatTodoWhatToDo = (title, subtasks = [], areaId = '') => {
    const cleanTitle = String(title || 'Tarefa').trim();
    return cleanTitle || 'Tarefa';
  };

  const getFinanceAlarmTriggerDateKey = (finEntry, fallbackDateKey = null) => {
    if (!finEntry) return fallbackDateKey || getTodayKey();
    const rawDue = /^\d{4}-\d{2}-\d{2}$/.test(finEntry.dueDate || '')
      ? finEntry.dueDate
      : (fallbackDateKey || getTodayKey());
    const [y, m, d] = rawDue.split('-').map(Number);
    const dt = new Date(y, (m || 1) - 1, d || 1);
    if (finEntry.alarmAdvance === '1_day_before') {
      dt.setDate(dt.getDate() - 1);
    }
    return getTodayKey(dt);
  };

  const findAlarmSlotConflict = ({
    dateKey,
    timeHHMM,
    weekType,
    alarmsList,
    todosList,
    financesEntries = [],
    ignoreLinkedTodoId = null,
    ignoreAlarmId = null,
    ignoreFinanceId = null
  }) => {
    if (!/^\d{2}:\d{2}$/.test(String(timeHHMM || ''))) return null;
    const targetDate = dateKey || getTodayKey();
    const [y, m, d] = targetDate.split('-').map(Number);
    const dt = new Date(y, (m || 1) - 1, d || 1);
    const dayOfWeek = dt.getDay();

    const activeAlarms = Array.isArray(alarmsList) ? alarmsList : [];
    for (const al of activeAlarms) {
      if (!al || !al.enabled || al.time !== timeHHMM) continue;
      if (ignoreAlarmId && al.id === ignoreAlarmId) continue;
      if (al.linkedTodoId && ignoreLinkedTodoId && al.linkedTodoId === ignoreLinkedTodoId) continue;
      if (al.scheduleMode === 'calendar') {
        if (Array.isArray(al.specificDates) && al.specificDates.includes(targetDate)) {
          return {
            source: 'alarm',
            originLabel: 'aba Alarmes',
            name: al.label || 'Alarme',
            dateKey: targetDate,
            timeHHMM
          };
        }
      } else {
        const days = al.rotative
          ? (weekType === 'B' ? al.weekBDays : al.weekADays)
          : al.weekADays;
        if (Array.isArray(days) && days.includes(dayOfWeek)) {
          return {
            source: 'alarm',
            originLabel: 'aba Alarmes',
            name: al.label || 'Alarme',
            dateKey: targetDate,
            timeHHMM
          };
        }
      }
    }

    const allT = Array.isArray(todosList) ? todosList : [];
    for (const td of allT) {
      if (!td || td.completed || !td.alarmEnabled || td.dueTime !== timeHHMM) continue;
      if (ignoreLinkedTodoId && td.id === ignoreLinkedTodoId) continue;
      if ((td.dueDate || getTodayKey()) === targetDate) {
        return {
          source: 'task',
          originLabel: 'Tarefas',
          name: td.title || 'Tarefa',
          dateKey: targetDate,
          timeHHMM
        };
      }
    }

    const allFin = Array.isArray(financesEntries) ? financesEntries : [];
    for (const fe of allFin) {
      if (!fe || fe.kind !== 'expense' || !fe.alarmEnabled || fe.paid) continue;
      if (ignoreFinanceId && fe.id === ignoreFinanceId) continue;
      const feTime = /^\d{2}:\d{2}$/.test(fe.alarmTime || '') ? fe.alarmTime : '09:00';
      if (feTime !== timeHHMM) continue;
      const feTriggerDate = getFinanceAlarmTriggerDateKey(fe, fe.date || targetDate);
      if (feTriggerDate === targetDate || (!fe.dueDate && !fe.recurring)) {
        const catObj = getFinanceCategoriesList(state.finances).find((t) => t.id === fe.expenseType);
        return {
          source: 'finance',
          originLabel: catObj ? `Finanças • ${catObj.label}` : 'Finanças',
          name: fe.title || 'Despesa',
          dateKey: targetDate,
          timeHHMM
        };
      }
    }

    return null;
  };


  const renderRedConflictCard = (conflictObj, onClose, extraAction = null) => {
    if (!conflictObj) return null;
    const rawOrigin = conflictObj.originLabel || (
      conflictObj.source === 'finance'
        ? 'Finanças'
        : conflictObj.source === 'task'
          ? 'Tarefas'
          : 'aba Alarmes'
    );
    const whereText = rawOrigin === 'aba Alarmes'
      ? 'na aba Alarmes'
      : `em ${rawOrigin}`;
    return (
      <section className="bg-rose-950/50 border border-rose-500/45 rounded-3xl p-4 space-y-3">
        <div className="space-y-1">
          <span className="text-[10px] font-extrabold uppercase tracking-wider text-rose-300 block">
            Horário bloqueado por conflito
          </span>
          <p className="text-xs text-zinc-100 leading-relaxed">
            Já existe um alarme às <strong className="tabular-nums text-rose-200">{conflictObj.timeHHMM}</strong>
            {conflictObj.dateKey ? (
              <>
                {' '}no dia <strong className="tabular-nums text-rose-200">{conflictObj.dateKey.split('-').reverse().join('/')}</strong>
              </>
            ) : null}{' '}
            <strong>{whereText}</strong> ({conflictObj.name}). Para evitar conflitos e toques simultâneos, o alarme neste horário está bloqueado.
          </p>
        </div>
        <div className={extraAction ? 'grid grid-cols-2 gap-2 text-xs font-bold' : 'flex justify-end text-xs font-bold'}>
          {extraAction}
          <button
            type="button"
            onClick={onClose}
            className="py-2 px-3.5 rounded-xl bg-zinc-900 border border-zinc-700 text-zinc-200 hover:bg-zinc-800 transition"
          >
            Ajustar horário
          </button>
        </div>
      </section>
    );
  };

  const formatAlarmConflictMessage = (conflict) => {
    if (!conflict) return '';
    const rawOrigin = conflict.originLabel || (
      conflict.source === 'finance'
        ? 'Finanças'
        : conflict.source === 'task'
          ? 'Tarefas'
          : 'aba Alarmes'
    );
    const whereFormatted = rawOrigin === 'aba Alarmes'
      ? 'na aba Alarmes'
      : rawOrigin.startsWith('Finanças')
        ? `em ${rawOrigin}`
        : `em ${rawOrigin}`;
    const dateFmt = /^\d{4}-\d{2}-\d{2}$/.test(conflict.dateKey || '')
      ? conflict.dateKey.split('-').reverse().join('/')
      : '';
    const datePart = dateFmt ? ` no dia ${dateFmt}` : '';
    return `Já existe um alarme às ${conflict.timeHHMM}${datePart} ${whereFormatted} ("${conflict.name}"). Escolha outro horário.`;
  };

  const buildLinkedAlarmForTodo = ({ todoObj, existingAlarms = [], weekType = 'A' }) => {
    const targetDate = todoObj.dueDate || getTodayKey();
    const [y, m, d] = targetDate.split('-').map(Number);
    const dt = new Date(y, (m || 1) - 1, d || 1);
    const dayIdx = dt.getDay();
    const existing = existingAlarms.find((a) => a.linkedTodoId === todoObj.id);
    const labelText = formatTodoWhatToDo(todoObj.title, todoObj.subtasks, todoObj.area);
    const cleanSubs = Array.isArray(todoObj.subtasks)
      ? todoObj.subtasks.map((s) => ({ id: s.id, text: s.text, done: Boolean(s.done) }))
      : [];

    return {
      id: existing?.id || ('al_todo_' + todoObj.id),
      notiId: existing?.notiId || (5000 + Math.floor(Math.random() * 4000)),
      linkedTodoId: todoObj.id,
      isTaskAlarm: true,
      taskPriority: todoObj.priority || 'medium',
      taskSubtasks: cleanSubs,
      label: labelText,
      time: todoObj.dueTime,
      enabled: true,
      scheduleMode: 'calendar',
      rotative: false,
      weekADays: [dayIdx],
      weekBDays: [dayIdx],
      specificDates: [targetDate],
      xpReward: 15
    };
  };

  const getNextRecurringDateKey = (baseDateKey, repeatMode) => {
    const base = /^\d{4}-\d{2}-\d{2}$/.test(String(baseDateKey || ''))
      ? new Date(Number(baseDateKey.slice(0, 4)), Number(baseDateKey.slice(5, 7)) - 1, Number(baseDateKey.slice(8, 10)))
      : new Date();
    if (repeatMode === 'daily') {
      base.setDate(base.getDate() + 1);
      return getTodayKey(base);
    }
    if (repeatMode === 'weekdays') {
      base.setDate(base.getDate() + 1);
      while (base.getDay() === 0 || base.getDay() === 6) {
        base.setDate(base.getDate() + 1);
      }
      return getTodayKey(base);
    }
    if (repeatMode === 'weekly') {
      base.setDate(base.getDate() + 7);
      return getTodayKey(base);
    }
    return '';
  };

  const handleAddDraftSubtask = () => {
    const text = (todoSubtaskDraft || '').trim();
    if (!text) return;
    setTodoDraftSubtasks((prev) => [
      ...prev,
      { id: 'sub_' + Date.now() + '_' + Math.random().toString(36).slice(2, 5), text, done: false }
    ]);
    setTodoSubtaskDraft('');
  };

  const commitTodoCreation = (overrideAlarmFlag = null) => {
    const clean = (todoTitle || '').trim();
    if (!clean) {
      triggerToast('Digite o nome da tarefa');
      return;
    }
    const todayKey = getTodayKey();
    let dueDate = '';
    if (todoDueMode === 'today') dueDate = todayKey;
    else if (todoDueMode === 'tomorrow') dueDate = getTomorrowKey();
    else if (todoDueMode === 'custom') dueDate = todoCustomDate || todayKey;

    const cleanTime = /^\d{2}:\d{2}$/.test(String(todoDueTime || '').trim()) ? String(todoDueTime).trim() : '';
    const forceWithoutAlarm = overrideAlarmFlag === false;
    const wantsAlarm = forceWithoutAlarm ? false : Boolean(todoAlarmEnabled && cleanTime);

    if (wantsAlarm && !cleanTime) {
      triggerToast('Defina uma hora para ativar o alarme da tarefa');
      return;
    }

    const effectiveDate = dueDate || todayKey;
    if (wantsAlarm && !forceWithoutAlarm) {
      const conflict = findAlarmSlotConflict({
        dateKey: effectiveDate,
        timeHHMM: cleanTime,
        weekType: state.currentRotationWeek,
        alarmsList: state.alarms,
        todosList: state.todos,
        financesEntries: state.finances?.entries || []
      });
      if (conflict) {
        setAlarmConflictWarning({
          ...conflict,
          pendingPayload: { clean, dueDate, cleanTime }
        });
        return;
      }
    }

    const newTodo = {
      id: 'todo_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
      title: clean,
      area: todoCategory,
      priority: todoPriority,
      dueDate,
      dueTime: cleanTime,
      alarmEnabled: wantsAlarm,
      myDay: todoDueMode === 'today' || dueDate === todayKey,
      repeat: todoRepeat,
      completed: false,
      completedDate: '',
      subtasks: todoDraftSubtasks,
      createdAt: Date.now()
    };

    setState((prev) => {
      const prevAlarms = Array.isArray(prev.alarms) ? prev.alarms : [];
      const nextAlarms = wantsAlarm
        ? [...prevAlarms.filter((a) => a.linkedTodoId !== newTodo.id), buildLinkedAlarmForTodo({
            todoObj: newTodo,
            existingAlarms: prevAlarms,
            weekType: prev.currentRotationWeek
          })]
        : prevAlarms;

      return {
        ...prev,
        alarms: nextAlarms,
        todos: [newTodo, ...(Array.isArray(prev.todos) ? prev.todos : [])]
      };
    });

    setTodoTitle('');
    setTodoDueTime('');
    setTodoAlarmEnabled(false);
    setAlarmConflictWarning(null);
    setTodoDraftSubtasks([]);
    setTodoSubtaskDraft('');
    setTodoRepeat('none');
    triggerToast(wantsAlarm ? `Tarefa e alarme (${cleanTime}) salvos` : 'Tarefa adicionada');
  };

  const handleAddTodo = (e) => {
    if (e && e.preventDefault) e.preventDefault();
    commitTodoCreation(null);
  };

  const handleToggleTodo = (todoId) => {
    const todayKey = getTodayKey();
    let xpEarned = 0;
    let spawnedNext = false;

    setState((prev) => {
      const list = Array.isArray(prev.todos) ? prev.todos : [];
      const target = list.find((t) => t.id === todoId);
      if (!target) return prev;

      const nextCompleted = !target.completed;
      if (nextCompleted && !target.xpAwarded) {
        xpEarned = 15;
      }

      let updatedList = list.map((t) =>
        t.id === todoId
          ? {
              ...t,
              completed: nextCompleted,
              completedDate: nextCompleted ? todayKey : '',
              alarmEnabled: nextCompleted ? false : t.alarmEnabled,
              xpAwarded: nextCompleted ? true : t.xpAwarded
            }
          : t
      );

      let updatedAlarms = Array.isArray(prev.alarms) ? prev.alarms : [];
      if (nextCompleted) {
        updatedAlarms = updatedAlarms.map((al) =>
          al.linkedTodoId === todoId ? { ...al, enabled: false } : al
        );
      }

      if (nextCompleted && target.repeat && target.repeat !== 'none') {
        const nextDue = getNextRecurringDateKey(target.dueDate || todayKey, target.repeat);
        const alreadyExists = updatedList.some(
          (item) => !item.completed && item.title === target.title && item.dueDate === nextDue
        );
        if (!alreadyExists && nextDue) {
          spawnedNext = true;
          const nextTodo = {
            ...target,
            id: 'todo_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
            dueDate: nextDue,
            myDay: nextDue === todayKey,
            completed: false,
            completedDate: '',
            alarmEnabled: Boolean(target.alarmEnabled && target.dueTime),
            xpAwarded: false,
            subtasks: Array.isArray(target.subtasks)
              ? target.subtasks.map((s) => ({ ...s, done: false }))
              : [],
            createdAt: Date.now()
          };
          updatedList = [nextTodo, ...updatedList];
          if (nextTodo.alarmEnabled && nextTodo.dueTime) {
            updatedAlarms = [
              ...updatedAlarms,
              buildLinkedAlarmForTodo({
                todoObj: nextTodo,
                existingAlarms: updatedAlarms,
                weekType: prev.currentRotationWeek
              })
            ];
          }
        }
      }

      return {
        ...prev,
        xp: (Number(prev.xp) || 0) + xpEarned,
        alarms: updatedAlarms,
        todos: updatedList
      };
    });

    if (xpEarned > 0) {
      triggerToast(spawnedNext ? `+${xpEarned} XP • Próxima recorrência agendada` : `+${xpEarned} XP • Tarefa concluída`);
    }
  };

  const handleToggleTodoAlarm = (todoId) => {
    const targetTodo = (Array.isArray(state.todos) ? state.todos : []).find((t) => t.id === todoId);
    if (!targetTodo) return;

    if (!targetTodo.alarmEnabled) {
      if (!targetTodo.dueTime) {
        triggerToast('Essa tarefa não tem hora definida');
        return;
      }
      const conflict = findAlarmSlotConflict({
        dateKey: targetTodo.dueDate || getTodayKey(),
        timeHHMM: targetTodo.dueTime,
        weekType: state.currentRotationWeek,
        alarmsList: state.alarms,
        todosList: state.todos,
        financesEntries: state.finances?.entries || [],
        ignoreLinkedTodoId: todoId
      });
      if (conflict) {
        setAlarmConflictWarning({
          ...conflict,
          pendingPayload: null
        });
        return;
      }
    }

    setState((prev) => {
      const list = Array.isArray(prev.todos) ? prev.todos : [];
      const current = list.find((t) => t.id === todoId);
      if (!current) return prev;
      const nextEnabled = !current.alarmEnabled;
      const nextList = list.map((t) => (t.id === todoId ? { ...t, alarmEnabled: nextEnabled } : t));
      const updatedTodo = nextList.find((t) => t.id === todoId);
      const prevAlarms = Array.isArray(prev.alarms) ? prev.alarms : [];

      let nextAlarms = prevAlarms;
      if (nextEnabled && updatedTodo?.dueTime) {
        const filtered = prevAlarms.filter((a) => a.linkedTodoId !== todoId);
        nextAlarms = [
          ...filtered,
          buildLinkedAlarmForTodo({
            todoObj: updatedTodo,
            existingAlarms: prevAlarms,
            weekType: prev.currentRotationWeek
          })
        ];
      } else {
        nextAlarms = prevAlarms.map((a) => (a.linkedTodoId === todoId ? { ...a, enabled: false } : a));
      }

      return {
        ...prev,
        alarms: nextAlarms,
        todos: nextList
      };
    });
  };

  const handleToggleTodoMyDay = (todoId) => {
    const todayKey = getTodayKey();
    setState((prev) => {
      const list = Array.isArray(prev.todos) ? prev.todos : [];
      return {
        ...prev,
        todos: list.map((t) => {
          if (t.id !== todoId) return t;
          const nextMyDay = !t.myDay;
          return {
            ...t,
            myDay: nextMyDay,
            dueDate: nextMyDay && !t.dueDate ? todayKey : t.dueDate
          };
        })
      };
    });
  };

  const handleToggleSubtask = (todoId, subId) => {
    setState((prev) => {
      const list = Array.isArray(prev.todos) ? prev.todos : [];
      let updatedSubs = null;
      const nextList = list.map((t) => {
        if (t.id !== todoId) return t;
        const subs = Array.isArray(t.subtasks) ? t.subtasks : [];
        updatedSubs = subs.map((s) => (s.id === subId ? { ...s, done: !s.done } : s));
        return {
          ...t,
          subtasks: updatedSubs
        };
      });
      const nextAlarms = updatedSubs
        ? (Array.isArray(prev.alarms) ? prev.alarms : []).map((al) =>
            al.linkedTodoId === todoId ? { ...al, taskSubtasks: updatedSubs } : al
          )
        : prev.alarms;
      return {
        ...prev,
        alarms: nextAlarms,
        todos: nextList
      };
    });
  };

  const handleAddSubtaskToTodo = (todoId) => {
    const text = (inlineSubtaskInput || '').trim();
    if (!text) return;
    setState((prev) => {
      const list = Array.isArray(prev.todos) ? prev.todos : [];
      return {
        ...prev,
        todos: list.map((t) => {
          if (t.id !== todoId) return t;
          const subs = Array.isArray(t.subtasks) ? t.subtasks : [];
          return {
            ...t,
            subtasks: [
              ...subs,
              { id: 'sub_' + Date.now() + '_' + Math.random().toString(36).slice(2, 5), text, done: false }
            ]
          };
        })
      };
    });
    setInlineSubtaskInput('');
  };

  const handleDeleteTodo = (todoId) => {
    setState((prev) => ({
      ...prev,
      alarms: (Array.isArray(prev.alarms) ? prev.alarms : []).filter((a) => a.linkedTodoId !== todoId),
      todos: (Array.isArray(prev.todos) ? prev.todos : []).filter((t) => t.id !== todoId)
    }));
    triggerToast('Tarefa removida');
  };

  const handleClearCompletedTodos = () => {
    setState((prev) => {
      const kept = (Array.isArray(prev.todos) ? prev.todos : []).filter((t) => !t.completed);
      const keptIds = new Set(kept.map((t) => t.id));
      return {
        ...prev,
        alarms: (Array.isArray(prev.alarms) ? prev.alarms : []).filter((a) => !a.linkedTodoId || keptIds.has(a.linkedTodoId)),
        todos: kept
      };
    });
    triggerToast('Concluídas limpas');
  };

  const startEditingTodo = (todoItem) => {
    if (!todoItem) return;
    const todayKey = getTodayKey();
    const tomorrowKey = getTomorrowKey();
    let mode = 'none';
    let cDate = todayKey;
    if (todoItem.dueDate === todayKey) mode = 'today';
    else if (todoItem.dueDate === tomorrowKey) mode = 'tomorrow';
    else if (todoItem.dueDate) {
      mode = 'custom';
      cDate = todoItem.dueDate;
    }
    setEditingTodoId(todoItem.id);
    setEditTodoTitle(todoItem.title || '');
    setEditTodoArea(todoItem.area || 'estudos');
    setEditTodoPriority(todoItem.priority || 'medium');
    setEditTodoDueMode(mode);
    setEditTodoCustomDate(cDate);
    setEditTodoDueTime(todoItem.dueTime || '');
    setEditTodoRepeat(todoItem.repeat || 'none');
    setEditTodoAlarmEnabled(Boolean(todoItem.alarmEnabled && !todoItem.completed && todoItem.dueTime));
    setEditTodoSubtasks(
      Array.isArray(todoItem.subtasks)
        ? todoItem.subtasks.map((s) => ({ ...s }))
        : []
    );
    setEditTodoSubtaskDraft('');
  };

  const handleSaveEditedTodo = (e) => {
    if (e && e.preventDefault) e.preventDefault();
    if (!editingTodoId) return;
    const cleanTitle = (editTodoTitle || '').trim();
    if (!cleanTitle) {
      triggerToast('Digite o nome da tarefa');
      return;
    }
    const todayKey = getTodayKey();
    let dueDate = '';
    if (editTodoDueMode === 'today') dueDate = todayKey;
    else if (editTodoDueMode === 'tomorrow') dueDate = getTomorrowKey();
    else if (editTodoDueMode === 'custom') dueDate = editTodoCustomDate || todayKey;

    const cleanTime = /^\d{2}:\d{2}$/.test(String(editTodoDueTime || '').trim()) ? String(editTodoDueTime).trim() : '';
    const wantsAlarm = Boolean(editTodoAlarmEnabled && cleanTime);

    if (wantsAlarm) {
      const targetDate = dueDate || todayKey;
      const [hh, mm] = cleanTime.split(':').map(Number);
      const [yy, mo, dd] = targetDate.split('-').map(Number);
      const targetCandidate = new Date(yy, (mo || 1) - 1, dd || 1, hh, mm, 0, 0);
      if (targetCandidate.getTime() <= Date.now()) {
        triggerToast(`Escolha uma data/hora futura para o alarme tocar (atual: ${getNowTimeHHMM()})`);
        return;
      }

      const conflict = findAlarmSlotConflict({
        dateKey: targetDate,
        timeHHMM: cleanTime,
        weekType: state.currentRotationWeek,
        alarmsList: state.alarms,
        todosList: state.todos,
        financesEntries: state.finances?.entries || [],
        ignoreLinkedTodoId: editingTodoId
      });
      if (conflict) {
        setAlarmConflictWarning({
          ...conflict,
          pendingPayload: null
        });
        return;
      }
    }

    setDismissedAlarmKey('');

    setState((prev) => {
      const list = Array.isArray(prev.todos) ? prev.todos : [];
      let updatedTodoObj = null;
      const nextTodos = list.map((t) => {
        if (t.id !== editingTodoId) return t;
        const pendingDraft = String(editTodoSubtaskDraft || '').trim();
        const finalSubtasks = [
          ...(Array.isArray(editTodoSubtasks) ? editTodoSubtasks : [])
            .map((s) => ({ ...s, text: String(s.text || '').trim() }))
            .filter((s) => s.text.length > 0),
          ...(pendingDraft
            ? [{ id: 'sub_' + Date.now() + '_' + Math.random().toString(36).slice(2, 5), text: pendingDraft, done: false }]
            : [])
        ];
        updatedTodoObj = {
          ...t,
          title: cleanTitle,
          area: editTodoArea,
          priority: editTodoPriority,
          dueDate,
          dueTime: cleanTime,
          alarmEnabled: wantsAlarm,
          completed: false,
          completedDate: '',
          myDay: editTodoDueMode === 'today' || dueDate === todayKey,
          repeat: editTodoRepeat,
          subtasks: finalSubtasks
        };
        return updatedTodoObj;
      });

      const prevAlarms = Array.isArray(prev.alarms) ? prev.alarms : [];
      let nextAlarms = prevAlarms;
      if (updatedTodoObj) {
        if (wantsAlarm && cleanTime) {
          const freshNotiId = 5000 + Math.floor(Math.random() * 4000);
          const built = buildLinkedAlarmForTodo({
            todoObj: updatedTodoObj,
            existingAlarms: [],
            weekType: prev.currentRotationWeek
          });
          const withoutOld = prevAlarms.filter((a) => a.linkedTodoId !== editingTodoId);
          nextAlarms = [
            ...withoutOld,
            {
              ...built,
              notiId: freshNotiId,
              enabled: true
            }
          ];
        } else {
          nextAlarms = prevAlarms.map((a) =>
            a.linkedTodoId === editingTodoId ? { ...a, enabled: false } : a
          );
        }
      }

      return {
        ...prev,
        alarms: nextAlarms,
        todos: nextTodos
      };
    });

    setEditingTodoId(null);
    triggerToast(wantsAlarm ? `Tarefa e alarme (${cleanTime}) reagendados` : 'Tarefa atualizada');
  };

  const handleAddNote = (e) => {
    if (e && e.preventDefault) e.preventDefault();
    const cleanContent = (noteContent || '').trim();
    const cleanTitle = (noteTitle || '').trim();
    if (!cleanContent && !cleanTitle) {
      triggerToast('Escreva algo na nota');
      return;
    }
    const nowTs = Date.now();
    const newNote = {
      id: 'note_' + nowTs + '_' + Math.random().toString(36).slice(2, 6),
      title: cleanTitle || cleanContent.slice(0, 42),
      content: cleanContent,
      area: noteArea,
      pinned: false,
      createdAt: nowTs,
      updatedAt: nowTs
    };
    setState((prev) => ({
      ...prev,
      notes: [newNote, ...(Array.isArray(prev.notes) ? prev.notes : [])]
    }));
    setNoteTitle('');
    setNoteContent('');
  };

  const handleTogglePinNote = (noteId) => {
    setState((prev) => ({
      ...prev,
      notes: (Array.isArray(prev.notes) ? prev.notes : []).map((n) =>
        n.id === noteId ? { ...n, pinned: !n.pinned, updatedAt: Date.now() } : n
      )
    }));
  };

  const formatNoteDate = (ts) => {
    if (!ts) return '';
    const d = new Date(ts);
    if (Number.isNaN(d.getTime())) return '';
    return (
      String(d.getDate()).padStart(2, '0') +
      '/' +
      String(d.getMonth() + 1).padStart(2, '0') +
      ' ' +
      String(d.getHours()).padStart(2, '0') +
      ':' +
      String(d.getMinutes()).padStart(2, '0')
    );
  };

  const startEditingNote = (n) => {
    if (!n) return;
    setEditingNoteId(n.id);
    setEditNoteTitle(n.title || '');
    setEditNoteContent(n.content || '');
    setEditNoteArea(n.area || 'estudos');
  };

  const handleSaveEditedNote = (e) => {
    if (e && e.preventDefault) e.preventDefault();
    if (!editingNoteId) return;
    const cleanContent = (editNoteContent || '').trim();
    const cleanTitle = (editNoteTitle || '').trim();
    if (!cleanContent && !cleanTitle) {
      triggerToast('A nota não pode ficar vazia');
      return;
    }
    setState((prev) => ({
      ...prev,
      notes: (Array.isArray(prev.notes) ? prev.notes : []).map((n) =>
        n.id === editingNoteId
          ? {
              ...n,
              title: cleanTitle || cleanContent.slice(0, 42),
              content: cleanContent,
              area: editNoteArea,
              updatedAt: Date.now()
            }
          : n
      )
    }));
    setEditingNoteId(null);
  };

  const handleDeleteNote = (noteId) => {
    setState((prev) => ({
      ...prev,
      notes: (Array.isArray(prev.notes) ? prev.notes : []).filter((n) => n.id !== noteId)
    }));
    if (activeNoteId === noteId) setActiveNoteId(null);
    if (editingNoteId === noteId) setEditingNoteId(null);
    triggerToast('Nota excluída');
  };

  const handleConvertNoteToTodo = (noteItem) => {
    if (!noteItem) return;
    const titleText = (noteItem.title || noteItem.content || 'Nova tarefa').trim().slice(0, 90);
    const todayKey = getTodayKey();
    const newTodo = {
      id: 'todo_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
      title: titleText,
      area: TODO_AREAS.some((a) => a.id === noteItem.area) ? noteItem.area : 'pessoal',
      priority: 'medium',
      dueDate: todayKey,
      dueTime: '',
      alarmEnabled: false,
      myDay: true,
      repeat: 'none',
      completed: false,
      completedDate: '',
      subtasks: [],
      createdAt: Date.now()
    };
    setState((prev) => ({
      ...prev,
      todos: [newTodo, ...(Array.isArray(prev.todos) ? prev.todos : [])]
    }));
    setTasksSectionMode('tasks');
  };

  const syncNativeRecordingState = async () => {
    if (!isNativeAndroid()) return;
    try {
      if (typeof NativeAlarm.consumeRecoveredRecording === 'function') {
        const recInfo = await NativeAlarm.consumeRecoveredRecording();
        if (recInfo && recInfo.recovered && recInfo.filePath) {
          const recId = 'rec_recovered_' + String(recInfo.savedAt || Date.now());
          setState((prev) => {
            const list = Array.isArray(prev.recordings) ? prev.recordings : [];
            if (list.some((item) => item.filePath === recInfo.filePath)) {
              return prev;
            }
            const recoveredItem = {
              id: recId,
              title: recInfo.title || 'Gravação de voz',
              area: TODO_AREAS.some((a) => a.id === recInfo.area) ? recInfo.area : 'pessoal',
              durationSec: Number(recInfo.durationSec || 1),
              filePath: recInfo.filePath,
              createdAt: Number(recInfo.savedAt || Date.now())
            };
            return {
              ...prev,
              recordings: [recoveredItem, ...list]
            };
          });
        }
      }
      if (typeof NativeAlarm.getRecordingState === 'function') {
        const st = await NativeAlarm.getRecordingState();
        if (st && st.isRecording) {
          setIsRecordingVoice(true);
          setIsPausedVoice(Boolean(st.isPaused));
          setRecordingSeconds(Number(st.elapsedSec || 0));
        } else {
          setIsRecordingVoice(false);
          setIsPausedVoice(false);
        }
      }
    } catch (e) {}
  };

  useEffect(() => {
    syncNativeRecordingState();
    const onVisSync = () => {
      if (document.visibilityState === 'visible') {
        syncNativeRecordingState();
      }
    };
    document.addEventListener('visibilitychange', onVisSync);
    return () => document.removeEventListener('visibilitychange', onVisSync);
  }, []);

  useEffect(() => {
    if (!isRecordingVoice || isPausedVoice) return;
    const id = setInterval(() => {
      setRecordingSeconds((s) => s + 1);
    }, 1000);
    return () => clearInterval(id);
  }, [isRecordingVoice, isPausedVoice]);

  const formatDurationMMSS = (totalSec = 0) => {
    const sec = Math.max(0, Number(totalSec) || 0);
    const mm = String(Math.floor(sec / 60)).padStart(2, '0');
    const ss = String(sec % 60).padStart(2, '0');
    return `${mm}:${ss}`;
  };

  const voiceStartingRef = React.useRef(false);

  const startVoiceRecording = async () => {
    if (voiceStartingRef.current || isRecordingVoice) return;
    voiceStartingRef.current = true;
    try {
      if (isNativeAndroid() && typeof NativeAlarm.startBackgroundRecording === 'function') {
        await NativeAlarm.startBackgroundRecording({
          title: (recTitle || '').trim() || 'Gravação de voz',
          area: recArea
        });
        setRecordingSeconds(0);
        setIsPausedVoice(false);
        setIsRecordingVoice(true);
        return;
      }
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        triggerToast('Microfone não disponível neste ambiente');
        return;
      }
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      audioChunksRef.current = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) audioChunksRef.current.push(ev.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        const reader = new FileReader();
        reader.onloadend = () => {
          const nowTs = Date.now();
          const newRec = {
            id: 'rec_' + nowTs + '_' + Math.random().toString(36).slice(2, 6),
            title: (recTitle || '').trim() || `Áudio ${new Date(nowTs).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`,
            area: recArea,
            durationSec: recordingSeconds,
            audioDataUrl: reader.result,
            createdAt: nowTs
          };
          setState((prev) => ({
            ...prev,
            recordings: [newRec, ...(Array.isArray(prev.recordings) ? prev.recordings : [])]
          }));
          setRecTitle('');
          setRecordingSeconds(0);
          triggerToast('Gravação salva no histórico');
        };
        reader.readAsDataURL(blob);
        stream.getTracks().forEach((tr) => tr.stop());
      };
      recorder.start();
      mediaRecorderRef.current = recorder;
      setRecordingSeconds(0);
      setIsPausedVoice(false);
      setIsRecordingVoice(true);
    } catch (e) {
      setIsRecordingVoice(false);
      setIsPausedVoice(false);
      setRecordingSeconds(0);
      triggerToast('Permita o uso do microfone para gravar');
    } finally {
      voiceStartingRef.current = false;
    }
  };

  const togglePauseVoiceRecording = async () => {
    if (!isRecordingVoice) return;
    if (isNativeAndroid() && typeof NativeAlarm.pauseOrResumeRecording === 'function') {
      const nextPaused = !isPausedVoice;
      await NativeAlarm.pauseOrResumeRecording({ paused: nextPaused });
      setIsPausedVoice(nextPaused);
      return;
    }
    if (mediaRecorderRef.current) {
      if (!isPausedVoice && mediaRecorderRef.current.state === 'recording') {
        mediaRecorderRef.current.pause();
        setIsPausedVoice(true);
      } else if (isPausedVoice && mediaRecorderRef.current.state === 'paused') {
        mediaRecorderRef.current.resume();
        setIsPausedVoice(false);
      }
    }
  };

  const stopVoiceRecording = async () => {
    if (!isRecordingVoice) return;
    if (isNativeAndroid() && typeof NativeAlarm.stopBackgroundRecording === 'function') {
      try {
        const res = await NativeAlarm.stopBackgroundRecording();
        const nowTs = Date.now();
        const savedRec = {
          id: 'rec_' + nowTs + '_' + Math.random().toString(36).slice(2, 6),
          title: (recTitle || '').trim() || `Áudio ${new Date(nowTs).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`,
          area: recArea,
          durationSec: Number(res?.durationSec || recordingSeconds || 0),
          filePath: res?.filePath || '',
          createdAt: nowTs
        };
        setState((prev) => ({
          ...prev,
          recordings: [savedRec, ...(Array.isArray(prev.recordings) ? prev.recordings : [])]
        }));
        setRecTitle('');
        triggerToast('Áudio salvo em segundo plano');
      } catch (e) {
        triggerToast('Erro ao finalizar gravação');
      }
      setIsRecordingVoice(false);
      setIsPausedVoice(false);
      setRecordingSeconds(0);
      return;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    setIsRecordingVoice(false);
    setIsPausedVoice(false);
  };

  const ensureAudioPlayerBound = (fallbackDuration = 0) => {
    if (!audioPlayerRef.current) {
      audioPlayerRef.current = new Audio();
    }
    const player = audioPlayerRef.current;
    player.ontimeupdate = () => {
      setAudioCurrentSec(Number(player.currentTime || 0));
      if (Number.isFinite(player.duration) && player.duration > 0) {
        setAudioDurationSec(player.duration);
      }
    };
    player.onloadedmetadata = () => {
      if (Number.isFinite(player.duration) && player.duration > 0) {
        setAudioDurationSec(player.duration);
      } else if (fallbackDuration > 0) {
        setAudioDurationSec(fallbackDuration);
      }
    };
    player.onended = () => {
      setPlayingRecId(null);
      setAudioCurrentSec(0);
    };
    return player;
  };

  const handleTogglePlayRecording = (rec) => {
    if (!rec) return;
    if (playingRecId === rec.id) {
      if (audioPlayerRef.current) {
        audioPlayerRef.current.pause();
      }
      setPlayingRecId(null);
      return;
    }
    const srcUrl = rec.audioDataUrl || (rec.filePath ? Capacitor.convertFileSrc(rec.filePath) : '');
    if (!srcUrl) {
      triggerToast('Arquivo de áudio indisponível');
      return;
    }
    const fallbackDur = Math.max(1, Number(rec.durationSec || 1));
    const player = ensureAudioPlayerBound(fallbackDur);
    const isResumingSameTrack = activeAudioRecId === rec.id && player.src;
    if (!isResumingSameTrack) {
      player.src = srcUrl;
      setActiveAudioRecId(rec.id);
      setAudioCurrentSec(0);
      setAudioDurationSec(fallbackDur);
    }
    player.playbackRate = playbackRate;
    player.play().then(() => {
      setPlayingRecId(rec.id);
    }).catch(() => {
      triggerToast('Não foi possível reproduzir o áudio');
    });
  };

  const handleSeekRecording = (rec, nextSec) => {
    if (!rec) return;
    const maxDur = Math.max(
      1,
      Number(
        (activeAudioRecId === rec.id && audioDurationSec > 0 ? audioDurationSec : rec.durationSec) || 1
      )
    );
    const clamped = Math.max(0, Math.min(maxDur, Number(nextSec) || 0));
    if (activeAudioRecId === rec.id && audioPlayerRef.current) {
      try {
        audioPlayerRef.current.currentTime = clamped;
      } catch (e) {}
      setAudioCurrentSec(clamped);
    } else {
      const srcUrl = rec.audioDataUrl || (rec.filePath ? Capacitor.convertFileSrc(rec.filePath) : '');
      if (!srcUrl) return;
      const player = ensureAudioPlayerBound(maxDur);
      player.src = srcUrl;
      setActiveAudioRecId(rec.id);
      setAudioDurationSec(maxDur);
      try {
        player.currentTime = clamped;
      } catch (e) {}
      setAudioCurrentSec(clamped);
    }
  };

  const handleSkipRecording = (rec, deltaSec) => {
    if (!rec) return;
    const baseCurrent = activeAudioRecId === rec.id ? audioCurrentSec : 0;
    handleSeekRecording(rec, baseCurrent + deltaSec);
  };

  const handleSaveRecordingTitle = (recId) => {
    const trimmed = (editingRecTitleText || '').trim();
    setState((prev) => ({
      ...prev,
      recordings: (Array.isArray(prev.recordings) ? prev.recordings : []).map((r) =>
        r.id === recId ? { ...r, title: trimmed || 'Gravação de voz' } : r
      )
    }));
    setEditingRecId(null);
    setEditingRecTitleText('');
  };

  const handleDeleteRecording = async (recId) => {
    const targetRec = (Array.isArray(state.recordings) ? state.recordings : []).find((r) => r.id === recId);
    if ((playingRecId === recId || activeAudioRecId === recId) && audioPlayerRef.current) {
      audioPlayerRef.current.pause();
      setPlayingRecId(null);
      setActiveAudioRecId(null);
      setAudioCurrentSec(0);
      setAudioDurationSec(0);
    }
    if (isNativeAndroid() && targetRec && targetRec.filePath && typeof NativeAlarm.deleteRecordingFile === 'function') {
      try {
        await NativeAlarm.deleteRecordingFile({ filePath: targetRec.filePath });
      } catch (e) {}
    }
    setState((prev) => ({
      ...prev,
      recordings: (Array.isArray(prev.recordings) ? prev.recordings : []).filter((r) => r.id !== recId)
    }));
    triggerToast('Gravação removida');
  };

  const handleShareRecording = async (rec) => {
    if (!rec) return;
    const shareTitle = (rec.title || 'Gravação de voz').trim();
    if (isNativeAndroid() && rec.filePath && typeof NativeAlarm.shareRecordingFile === 'function') {
      try {
        await NativeAlarm.shareRecordingFile({
          filePath: rec.filePath,
          title: shareTitle
        });
        return;
      } catch (e) {
        return;
      }
    }
    if (rec.audioDataUrl) {
      try {
        const resp = await fetch(rec.audioDataUrl);
        const blob = await resp.blob();
        const fileName = shareTitle.replace(/[^a-zA-Z0-9À-ÿ _-]/g, '').trim().replace(/\s+/g, '_') || 'gravacao_apexpulse';
        const file = new File([blob], `${fileName}.webm`, { type: blob.type || 'audio/webm' });
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          await navigator.share({ title: shareTitle, files: [file] });
          return;
        }
        const a = document.createElement('a');
        a.href = rec.audioDataUrl;
        a.download = `${fileName}.webm`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        triggerToast('Download do áudio iniciado');
        return;
      } catch (e) {}
    }
    triggerToast('Compartilhamento disponível no app Android');
  };

  const handleConvertRecordingToNote = (rec) => {
    if (!rec) return;
    const nowTs = Date.now();
    const newNote = {
      id: 'note_' + nowTs + '_' + Math.random().toString(36).slice(2, 6),
      title: rec.title || 'Anotação de áudio',
      content: `Gravação de voz (${formatDurationMMSS(rec.durationSec)}) registrada em ${new Date(rec.createdAt || nowTs).toLocaleString('pt-BR')}.`,
      area: TODO_AREAS.some((a) => a.id === rec.area) ? rec.area : 'pessoal',
      pinned: false,
      createdAt: nowTs,
      updatedAt: nowTs
    };
    setState((prev) => ({
      ...prev,
      notes: [newNote, ...(Array.isArray(prev.notes) ? prev.notes : [])]
    }));
    setTasksSectionMode('notes');
  };

  const handleConvertRecordingToTodo = (rec) => {
    if (!rec) return;
    const todayKey = getTodayKey();
    const newTodo = {
      id: 'todo_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
      title: rec.title || 'Revisar gravação de voz',
      area: TODO_AREAS.some((a) => a.id === rec.area) ? rec.area : 'pessoal',
      priority: 'medium',
      dueDate: todayKey,
      dueTime: '',
      alarmEnabled: false,
      myDay: true,
      repeat: 'none',
      completed: false,
      completedDate: '',
      subtasks: [],
      createdAt: Date.now()
    };
    setState((prev) => ({
      ...prev,
      todos: [newTodo, ...(Array.isArray(prev.todos) ? prev.todos : [])]
    }));
    setTasksSectionMode('tasks');
  };

  const requestDeviceAuth = async (reasonText = 'Desbloquear ApexPulse') => {
    if (!isNativeAndroid()) return true;
    try {
      if (typeof NativeAlarm.authenticateDevice === 'function') {
        const res = await NativeAlarm.authenticateDevice({ reason: reasonText });
        return Boolean(res && res.authenticated);
      }
      return true;
    } catch (e) {
      return false;
    }
  };

  useEffect(() => {
    const lockCfg = state.securityLock || { enabled: false, timeoutSeconds: 60 };
    if (lockCfg.enabled) {
      try {
        localStorage.setItem('apexpulse_lock_pending', '1');
        if (!localStorage.getItem('apexpulse_last_bg_at')) {
          localStorage.setItem('apexpulse_last_bg_at', String(Date.now()));
        }
      } catch (e) {}
    } else {
      try {
        localStorage.removeItem('apexpulse_lock_pending');
      } catch (e) {}
    }

    const handleVisibilityChange = () => {
      const cfg = state.securityLock || { enabled: false, timeoutSeconds: 60 };
      if (document.hidden) {
        const nowTs = Date.now();
        lastBgTimeRef.current = nowTs;
        try {
          localStorage.setItem('apexpulse_last_bg_at', String(nowTs));
          if (cfg.enabled) {
            localStorage.setItem('apexpulse_lock_pending', '1');
          }
        } catch (e) {}
      } else if (cfg.enabled) {
        const storedTs = Number(localStorage.getItem('apexpulse_last_bg_at') || lastBgTimeRef.current || Date.now());
        const elapsedSec = Math.floor((Date.now() - storedTs) / 1000);
        if (elapsedSec >= Number(cfg.timeoutSeconds || 0)) {
          setAppLocked(true);
          setUnlockErrorMsg('');
        }
      }
    };

    const handlePageHide = () => {
      const cfg = state.securityLock || { enabled: false, timeoutSeconds: 60 };
      const nowTs = Date.now();
      lastBgTimeRef.current = nowTs;
      try {
        localStorage.setItem('apexpulse_last_bg_at', String(nowTs));
        if (cfg.enabled) {
          localStorage.setItem('apexpulse_lock_pending', '1');
        }
      } catch (e) {}
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('pagehide', handlePageHide);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('pagehide', handlePageHide);
    };
  }, [state.securityLock]);

  useEffect(() => {
    if (!appLocked) return;
    let cancelled = false;
    (async () => {
      const ok = await requestDeviceAuth('Desbloquear ApexPulse');
      if (!cancelled && ok) {
        try {
          localStorage.removeItem('apexpulse_lock_pending');
          localStorage.setItem('apexpulse_last_bg_at', String(Date.now()));
        } catch (e) {}
        setAppLocked(false);
        setUnlockErrorMsg('');
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [appLocked]);

  const handleToggleSecurityLock = async () => {
    const current = state.securityLock || { enabled: false, timeoutSeconds: 60 };
    const nextEnabled = !current.enabled;
    const verified = await requestDeviceAuth(
      nextEnabled
        ? 'Confirmar digital ou senha para ativar o bloqueio'
        : 'Confirmar digital ou senha para desativar o bloqueio'
    );
    if (!verified) {
      triggerToast('Autenticação não confirmada');
      return;
    }
    setState((prev) => ({
      ...prev,
      securityLock: {
        ...(prev.securityLock || { timeoutSeconds: 60 }),
        enabled: nextEnabled
      }
    }));
  };

  const handleChangeLockTimeout = (sec) => {
    const parsed = Number(sec);
    setState((prev) => ({
      ...prev,
      securityLock: {
        ...(prev.securityLock || { enabled: false }),
        timeoutSeconds: parsed
      }
    }));
  };

  const handleOpenPermissionTarget = async (type) => {
    if (isNativeAndroid()) {
      try {
        await NativeAlarm.openPermissionSettings({ type });
      } catch {}
      setTimeout(() => {
        refreshPermissionsStatus(false);
      }, 900);
    } else if (type === 'notifications' && typeof Notification !== 'undefined') {
      try {
        await Notification.requestPermission();
        refreshPermissionsStatus(false);
      } catch {}
    } else {
      triggerToast('Disponível no aplicativo Android instalado');
    }
  };

  useEffect(() => {
    refreshPermissionsStatus(false);
    const onVisible = () => {
      if (document.visibilityState === 'visible') {
        refreshPermissionsStatus(false);
      }
    };
    window.addEventListener('focus', onVisible);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      window.removeEventListener('focus', onVisible);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, []);

  const isNativeAndroid = () => {
    try {
      return Boolean(window.Capacitor && window.Capacitor.isNativePlatform?.());
    } catch {
      return false;
    }
  };

  const stopWebAudioLoop = () => {
    if (alarmIntervalRef.current) {
      clearInterval(alarmIntervalRef.current);
      alarmIntervalRef.current = null;
    }
    if (audioCtxRef.current) {
      try {
        audioCtxRef.current.close();
      } catch (e) {}
      audioCtxRef.current = null;
    }
  };

  const dismissAlarmCompletely = async () => {
    stopWebAudioLoop();
    setSoundMuted(false);
    if (isNativeAndroid()) {
      try {
        await NativeAlarm.stopRinging();
      } catch (e) {}
    }
  };

  const applyMuteState = async (muted) => {
    setSoundMuted(muted);
    if (isNativeAndroid()) {
      try {
        await NativeAlarm.setMuted({ muted });
      } catch (e) {}
    } else if (muted) {
      stopWebAudioLoop();
    } else {
      playBeepPattern();
    }
  };

  const playBeepPattern = () => {
    stopWebAudioLoop();
    try {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return;
      const ctx = new AudioContextClass();
      audioCtxRef.current = ctx;

      const triggerChime = () => {
        if (!audioCtxRef.current || audioCtxRef.current.state === 'closed') return;
        const now = audioCtxRef.current.currentTime;
        [880, 1174.66].forEach((freq, idx) => {
          const osc = audioCtxRef.current.createOscillator();
          const gain = audioCtxRef.current.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, now + idx * 0.16);
          gain.gain.setValueAtTime(0.001, now + idx * 0.16);
          gain.gain.exponentialRampToValueAtTime(0.25, now + idx * 0.16 + 0.03);
          gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.16 + 0.28);
          osc.connect(gain);
          gain.connect(audioCtxRef.current.destination);
          osc.start(now + idx * 0.16);
          osc.stop(now + idx * 0.16 + 0.3);
        });
      };

      triggerChime();
      alarmIntervalRef.current = setInterval(triggerChime, 950);
    } catch (e) {
      console.error('Erro ao reproduzir áudio do alarme:', e);
    }
  };

  const triggerToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2800);
  };

  const addXp = (amount, reason) => {
    setState((prev) => ({ ...prev, xp: prev.xp + amount }));
    triggerToast('+' + amount + ' XP • ' + reason);
  };

  const openHydrationPopup = (timeLabel = '') => {
    const now = new Date();
    const t =
      timeLabel ||
      String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0');
    setHydrationPopup({ time: t });
  };

  const snoozeHydrationReminder = async (minutes = 15) => {
    const snoozeUntil = Date.now() + minutes * 60 * 1000;
    setState((prev) => ({
      ...prev,
      hydrationReminder: {
        ...prev.hydrationReminder,
        snoozeUntilMillis: snoozeUntil
      }
    }));
    setHydrationPopup(null);
    triggerToast('Lembrete adiado por ' + minutes + ' min');

    if (isNativeAndroid()) {
      try {
        await NativeAlarm.scheduleHydrationFloating({
          triggerAtMillis: snoozeUntil,
          title: 'ApexPulse • Hidratação (Adiado)',
          body: 'Hora de beber água e manter a meta do dia.'
        });
      } catch (e) {}
    }
  };

  useEffect(() => {
    let pollTimer = null;
    let stepDetectedHandle = null;
    let stepCounterHandle = null;
    let liveDetectorSinceSync = 0;

    const handleSensorDelta = (delta) => {
      if (!delta || delta <= 0) return;
      const todayKey = getTodayKey();
      setState((prev) => {
        const baseSteps = prev.lastStepDate === todayKey ? prev.steps : 0;
        const nextSteps = baseSteps + delta;
        if (baseSteps < prev.stepsGoal && nextSteps >= prev.stepsGoal) {
          setTimeout(() => addXp(120, 'Meta diária de passos!'), 150);
        }
        return { ...prev, steps: nextSteps, lastStepDate: todayKey, sensorActive: true };
      });
    };

    const reconcileHardwareCounter = (counterTotal) => {
      if (typeof counterTotal !== 'number' || counterTotal < 0) return;
      setState((prev) => {
        const todayKey = getTodayKey();
        const isSameDay = prev.lastStepDate === todayKey;
        const currentDaySteps = isSameDay ? prev.steps : 0;
        let rawDelta = 0;

        if (prev.lastSensorStepTotal !== null) {
          if (counterTotal >= prev.lastSensorStepTotal) {
            rawDelta = counterTotal - prev.lastSensorStepTotal;
          } else if (isSameDay) {
            // Dispositivo foi reiniciado hoje: o contador de hardware voltou ao zero
            rawDelta = counterTotal;
          }
        }

        const alreadyCountedLive = Math.min(rawDelta, liveDetectorSinceSync);
        const uncountedDelta = Math.max(0, rawDelta - alreadyCountedLive);
        liveDetectorSinceSync = Math.max(0, liveDetectorSinceSync - alreadyCountedLive);

        const nextSteps = currentDaySteps + uncountedDelta;
        if (uncountedDelta > 0 && currentDaySteps < prev.stepsGoal && nextSteps >= prev.stepsGoal) {
          setTimeout(() => addXp(120, 'Meta diária de passos!'), 150);
        }

        if (
          prev.steps === nextSteps &&
          prev.lastStepDate === todayKey &&
          prev.lastSensorStepTotal === counterTotal &&
          prev.sensorActive === true
        ) {
          return prev;
        }

        return {
          ...prev,
          steps: nextSteps,
          lastStepDate: todayKey,
          lastSensorStepTotal: counterTotal,
          sensorActive: true
        };
      });
    };

    const checkNativeSteps = async () => {
      try {
        const res = await NativeAlarm.getSensorSteps();
        if (res && typeof res.counterTotal === 'number' && res.counterTotal >= 0) {
          reconcileHardwareCounter(res.counterTotal);
        }
      } catch (e) {}
    };

    const handleResumeSync = async () => {
      if (!isNativeAndroid()) return;
      try {
        const status = await NativeAlarm.startStepSensor();
        if (status && typeof status.counterTotal === 'number' && status.counterTotal >= 0) {
          reconcileHardwareCounter(status.counterTotal);
        }
      } catch (e) {}
      checkNativeSteps();
    };

    const onVisibilityChange = () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
        handleResumeSync();
      }
    };

    const startNativeStepSensor = async () => {
      if (!isNativeAndroid()) return false;
      try {
        if (typeof NativeAlarm.addListener === 'function') {
          stepDetectedHandle = await NativeAlarm.addListener('stepDetected', (ev) => {
            const d = ev && typeof ev.delta === 'number' && ev.delta > 0 ? ev.delta : 1;
            liveDetectorSinceSync += d;
            handleSensorDelta(d);
          });
          stepCounterHandle = await NativeAlarm.addListener('stepCounterUpdate', (ev) => {
            if (ev && typeof ev.counterTotal === 'number' && ev.counterTotal >= 0) {
              reconcileHardwareCounter(ev.counterTotal);
            }
          });
        }

        const status = await NativeAlarm.startStepSensor();
        if (status && status.available) {
          setState((prev) => ({ ...prev, sensorActive: true }));
          if (typeof status.counterTotal === 'number' && status.counterTotal >= 0) {
            reconcileHardwareCounter(status.counterTotal);
          }
          checkNativeSteps();
          pollTimer = setInterval(checkNativeSteps, 4000);
          if (typeof document !== 'undefined') {
            document.addEventListener('visibilitychange', onVisibilityChange);
          }
          if (typeof window !== 'undefined') {
            window.addEventListener('focus', handleResumeSync);
          }
          return true;
        }
      } catch (e) {}
      return false;
    };

    let motionListener = null;
    const startWebMotionFallback = () => {
      if (typeof window === 'undefined' || !('DeviceMotionEvent' in window)) return;
      const onMotion = (event) => {
        const acc = event.accelerationIncludingGravity;
        if (!acc) return;
        const mag = Math.sqrt((acc.x || 0) ** 2 + (acc.y || 0) ** 2 + (acc.z || 0) ** 2);
        const now = Date.now();
        if (mag > 12.6 && now - lastAccelPeakRef.current > 360) {
          lastAccelPeakRef.current = now;
          handleSensorDelta(1);
        }
      };
      window.addEventListener('devicemotion', onMotion, { passive: true });
      motionListener = () => window.removeEventListener('devicemotion', onMotion);
    };

    startNativeStepSensor().then((started) => {
      if (!started) startWebMotionFallback();
    });

    return () => {
      if (pollTimer) clearInterval(pollTimer);
      if (motionListener) motionListener();
      if (stepDetectedHandle && typeof stepDetectedHandle.remove === 'function') {
        stepDetectedHandle.remove();
      }
      if (stepCounterHandle && typeof stepCounterHandle.remove === 'function') {
        stepCounterHandle.remove();
      }
      if (typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', onVisibilityChange);
      }
      if (typeof window !== 'undefined') {
        window.removeEventListener('focus', handleResumeSync);
      }
    };
  }, []);

  useEffect(() => {
    if (!ringingAlarm) {
      stopWebAudioLoop();
      return;
    }
    if (!isNativeAndroid()) {
      if (!soundMuted) playBeepPattern();
      else stopWebAudioLoop();
    }
    if (!soundMuted && navigator.vibrate) {
      navigator.vibrate([400, 200, 400, 200, 600]);
    }
    return () => {
      if (alarmIntervalRef.current) {
        clearInterval(alarmIntervalRef.current);
        alarmIntervalRef.current = null;
      }
    };
  }, [ringingAlarm, soundMuted]);

  useEffect(() => {
    const checkRingingFromNative = async () => {
      if (!isNativeAndroid()) return;
      try {
        const res = await NativeAlarm.getActiveAlarm();
        if (res && res.checkedSubtasksTodoId) {
          const subTodoId = String(res.checkedSubtasksTodoId);
          const checkedSet = new Set(
            String(res.checkedSubtasksTexts || '')
              .split(';')
              .map((s) => s.trim())
              .filter(Boolean)
          );
          setState((prev) => ({
            ...prev,
            todos: (Array.isArray(prev.todos) ? prev.todos : []).map((td) => {
              if (td.id !== subTodoId) return td;
              const subs = Array.isArray(td.subtasks) ? td.subtasks : [];
              return {
                ...td,
                subtasks: subs.map((s) =>
                  checkedSet.has(String(s.text || '').trim()) ? { ...s, done: true } : s
                )
              };
            })
          }));
        }
        if (res && res.paidFinanceId) {
          const paidFinId = String(res.paidFinanceId);
          setState((prev) => {
            const curFin = prev.finances || { totalBalance: 0, entries: [] };
            return {
              ...prev,
              finances: {
                ...curFin,
                entries: (curFin.entries || []).map((en) =>
                  en.id === paidFinId ? { ...en, paid: true, alarmEnabled: false } : en
                )
              }
            };
          });
          setRingingAlarm(null);
          return;
        }
        if (res && res.completedTodoId) {
          const doneTodoId = String(res.completedTodoId);
          setState((prev) => {
            const list = Array.isArray(prev.todos) ? prev.todos : [];
            const target = list.find((t) => t.id === doneTodoId);
            if (!target || target.completed) {
              return {
                ...prev,
                alarms: (Array.isArray(prev.alarms) ? prev.alarms : []).map((al) =>
                  al.linkedTodoId === doneTodoId ? { ...al, enabled: false } : al
                )
              };
            }
            const todayKey = getTodayKey();
            const earned = target.xpAwarded ? 0 : 15;
            let updatedTodos = list.map((t) =>
              t.id === doneTodoId
                ? {
                    ...t,
                    completed: true,
                    completedDate: todayKey,
                    alarmEnabled: false,
                    xpAwarded: true
                  }
                : t
            );
            let updatedAlarms = (Array.isArray(prev.alarms) ? prev.alarms : []).map((al) =>
              al.linkedTodoId === doneTodoId ? { ...al, enabled: false } : al
            );
            if (target.repeat && target.repeat !== 'none') {
              const nextDue = getNextRecurringDateKey(target.dueDate || todayKey, target.repeat);
              const alreadyExists = updatedTodos.some(
                (item) => !item.completed && item.title === target.title && item.dueDate === nextDue
              );
              if (!alreadyExists && nextDue) {
                const nextTodo = {
                  ...target,
                  id: 'todo_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
                  dueDate: nextDue,
                  myDay: nextDue === todayKey,
                  completed: false,
                  completedDate: '',
                  alarmEnabled: Boolean(target.alarmEnabled && target.dueTime),
                  xpAwarded: false,
                  subtasks: Array.isArray(target.subtasks)
                    ? target.subtasks.map((s) => ({ ...s, done: false }))
                    : [],
                  createdAt: Date.now()
                };
                updatedTodos = [nextTodo, ...updatedTodos];
                if (nextTodo.alarmEnabled && nextTodo.dueTime) {
                  updatedAlarms = [
                    ...updatedAlarms,
                    buildLinkedAlarmForTodo({
                      todoObj: nextTodo,
                      existingAlarms: updatedAlarms,
                      weekType: prev.currentRotationWeek
                    })
                  ];
                }
              }
            }
            return {
              ...prev,
              xp: (Number(prev.xp) || 0) + earned,
              alarms: updatedAlarms,
              todos: updatedTodos
            };
          });
          setRingingAlarm(null);
          return;
        }
        if (res && res.ringing) {
          const aid = res.alarmId || 'native';
          const signature = `${aid}|${res.time || ''}|${res.title || ''}`;
          if (signature === dismissedAlarmKey) return;
          if (aid.startsWith('al_todo_')) {
            const linkedId = aid.replace(/^al_todo_/, '');
            const alreadyDone = (Array.isArray(state.todos) ? state.todos : []).some(
              (t) => t.id === linkedId && t.completed
            );
            if (alreadyDone) return;
          }
          if (aid.startsWith('al_fin_')) {
            const finId = aid.replace(/^al_fin_/, '');
            const alreadyPaid = (Array.isArray(state.finances?.entries) ? state.finances.entries : []).some(
              (en) => en.id === finId && en.paid
            );
            if (alreadyPaid) return;
          }
          const matchedAlarmObj = (Array.isArray(state.alarms) ? state.alarms : []).find((a) => a.id === aid);
          const resolvedTodoId = matchedAlarmObj?.linkedTodoId
            || (aid.startsWith('alarm-todo-') ? aid.replace(/^alarm-todo-/, '') : null)
            || (aid.startsWith('al_todo_') ? aid.replace(/^al_todo_/, '') : null);
          const resolvedFinId = matchedAlarmObj?.linkedFinanceId
            || (aid.startsWith('al_fin_') ? aid.replace(/^al_fin_/, '') : null);
          const matchedTodoObj = resolvedTodoId
            ? (Array.isArray(state.todos) ? state.todos : []).find((t) => t.id === resolvedTodoId)
            : (Array.isArray(state.todos)
                ? state.todos.find((t) => !t.completed && t.alarmEnabled && t.dueTime === (res.time || '') && String(res.title || '').startsWith(String(t.title || '')))
                : null);
          const finalTodoId = resolvedTodoId || matchedTodoObj?.id || null;
          setSoundMuted(Boolean(res.muted));
          setRingingAlarm({
            id: aid,
            linkedTodoId: finalTodoId,
            linkedFinanceId: resolvedFinId,
            isTaskAlarm: Boolean(finalTodoId),
            isFinanceAlarm: Boolean(resolvedFinId),
            financeCategory: resolvedFinId ? (res.priority || 'essencial') : null,
            taskPriority: matchedTodoObj?.priority || res.priority || 'medium',
            taskSubtasks: Array.isArray(matchedTodoObj?.subtasks) ? matchedTodoObj.subtasks : [],
            label: matchedTodoObj?.title || String(res.title || '').split(' — Fazer:')[0],
            time: res.time || '',
            xpReward: finalTodoId ? 15 : 50
          });
        }
      } catch (e) {}
    };

    checkRingingFromNative();
    const onFocus = () => checkRingingFromNative();
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onFocus);
    return () => {
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onFocus);
    };
  }, []);

  useEffect(() => {
    const setupNativeNotifications = async () => {
      try {
        if (!isNativeAndroid()) return;
        await LocalNotifications.createChannel({
          id: 'apexpulse_alarms',
          name: 'Alarmes ApexPulse',
          description: 'Alertas sonoros e notificações dos alarmes rotativos',
          importance: 5,
          visibility: 1,
          vibration: true
        });
        await LocalNotifications.createChannel({
          id: 'apexpulse_hydration',
          name: 'Notificação Flutuante de Água',
          description: 'Notificação flutuante heads-up para beber água na tela inicial ou em outros apps',
          importance: 5,
          visibility: 1,
          vibration: true
        });
        const perm = await LocalNotifications.checkPermissions();
        if (perm.display !== 'granted') {
          await LocalNotifications.requestPermissions();
        }
        await NativeAlarm.requestOverlayPermissionIfNeeded().catch(() => {});
      } catch (e) {
        console.error('Erro ao configurar notificações nativas:', e);
      }
    };

    setupNativeNotifications();

    const receivedListener = LocalNotifications.addListener('localNotificationReceived', (_notif) => {
      // Alarmes e notificações tocam exclusivamente fora do app via sistema nativo Android
    });

    const actionListener = LocalNotifications.addListener('localNotificationActionPerformed', (event) => {
      const notif = event.notification;
      if (notif?.extra?.type === 'hydration') {
        openHydrationPopup(notif.extra?.time || '');
      }
    });

    return () => {
      receivedListener.then((l) => l.remove()).catch(() => {});
      actionListener.then((l) => l.remove()).catch(() => {});
    };
  }, []);

  useEffect(() => {
    const checkHydrationPopupTrigger = () => {
      const hr = state.hydrationReminder;
      if (!hr || !hr.enabled) return;
      const now = new Date();
      if (hr.snoozeUntilMillis && now.getTime() < hr.snoozeUntilMillis) return;

      const hh = String(now.getHours()).padStart(2, '0');
      const mm = String(now.getMinutes()).padStart(2, '0');
      const currentTime = hh + ':' + mm;
      const popupKey = getTodayKey() + '@' + currentTime;
      if (lastHydrationPopupKeyRef.current === popupKey) return;

      const currentMins = now.getHours() * 60 + now.getMinutes();

      if (hr.mode === 'customTimes') {
        if ((hr.customTimes || []).includes(currentTime)) {
          lastHydrationPopupKeyRef.current = popupKey;
          openHydrationPopup(currentTime);
        }
        return;
      }

      const [sh, sm] = (hr.startTime || '07:00').split(':').map(Number);
      const [eh, em] = (hr.endTime || '21:50').split(':').map(Number);
      const startMins = sh * 60 + sm;
      const endMins = eh * 60 + em;
      const stepMins = Math.max(5, Number(hr.intervalMinutes) || 60);

      if (currentMins >= startMins && currentMins <= endMins) {
        if ((currentMins - startMins) % stepMins === 0) {
          lastHydrationPopupKeyRef.current = popupKey;
          openHydrationPopup(currentTime);
        }
      }
    };

    const timer = setInterval(checkHydrationPopupTrigger, 1000);
    return () => clearInterval(timer);
  }, [state.hydrationReminder]);

  useEffect(() => {
    const syncHydrationNotifications = async () => {
      try {
        if (!isNativeAndroid()) return;
        const hr = state.hydrationReminder;
        const baseIds = Array.from({ length: 30 }, (_, idx) => ({ id: 5000 + idx }));
        await LocalNotifications.cancel({ notifications: baseIds }).catch(() => {});

        if (!hr.enabled) {
          await NativeAlarm.syncHydrationAlarms({ triggers: [] }).catch(() => {});
          return;
        }

        const triggerTimestamps = buildHydrationTriggerTimestamps(hr, Date.now());

        const notifications = triggerTimestamps.map((ts, idx) => {
          const d = new Date(ts);
          const tLabel =
            String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
          return {
            id: 5000 + idx,
            title: 'ApexPulse • Hora de se hidratar',
            body: `Lembrete das ${tLabel}: beba água e registre na aba Água.`,
            schedule: { at: d },
            channelId: 'apexpulse_hydration',
            extra: { type: 'hydration', time: tLabel, popup: true }
          };
        });

        if (notifications.length > 0) {
          await LocalNotifications.schedule({ notifications });
        }

        await NativeAlarm.syncHydrationAlarms({
          triggers: triggerTimestamps.map((ts, idx) => {
            const d = new Date(ts);
            const tLabel =
              String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
            return {
              id: 8000 + idx,
              triggerAtMillis: ts,
              title: 'ApexPulse • Hora de se hidratar',
              body: `Lembrete das ${tLabel}: beba água e registre no app.`
            };
          })
        });
      } catch (e) {
        console.error('Erro ao agendar notificações flutuantes de hidratação:', e);
      }
    };

    syncHydrationNotifications();
  }, [state.hydrationReminder]);

  useEffect(() => {
    const syncNativeAlarms = async () => {
      try {
        if (!isNativeAndroid()) return;
        const scheduledList = [];
        for (const al of state.alarms) {
          if (!al.enabled) continue;
          const nextDate = getNextAlarmOccurrence(al, state.currentRotationWeek);
          if (nextDate) {
            const linkedTodoForSync = al.linkedTodoId
              ? (Array.isArray(state.todos) ? state.todos : []).find((td) => td.id === al.linkedTodoId)
              : null;
            const resolvedPriority = linkedTodoForSync?.priority || al.taskPriority || 'medium';
            const cleanBaseTitle = String(linkedTodoForSync?.title || al.label || 'Tarefa').split(' — Fazer:')[0].trim();
            const pendingSubsForNative = Array.isArray(linkedTodoForSync?.subtasks)
              ? linkedTodoForSync.subtasks.filter((s) => !s.done).map((s) => String(s.text || '').trim()).filter(Boolean)
              : (Array.isArray(al.taskSubtasks)
                  ? al.taskSubtasks.filter((s) => !s.done).map((s) => String(s.text || '').trim()).filter(Boolean)
                  : []);
            const nativeTitlePayload = (linkedTodoForSync || al.isTaskAlarm) && pendingSubsForNative.length > 0
              ? `${cleanBaseTitle} — Fazer: ${pendingSubsForNative.join('; ')}`
              : cleanBaseTitle;
            scheduledList.push({
              id: al.notiId || Math.floor(Math.random() * 100000),
              alarmId: al.id,
              priority: resolvedPriority,
              title: nativeTitlePayload,
              time: al.time,
              triggerAtMillis: nextDate.getTime()
            });
          }
        }
        const finEntries = Array.isArray(state.finances?.entries) ? state.finances.entries : [];
        for (const fe of finEntries) {
          const trigMs = getFinanceNextTriggerMillis(fe);
          if (!trigMs) continue;
          const duePart = fe.dueDate ? ` • Venc. ${fe.dueDate}` : '';
          const cleanName = String(fe.title || '').trim() || 'Despesa';
          const numId = 70000 + Math.abs(
            String(fe.id).split('').reduce((acc, ch) => ((acc * 31) + ch.charCodeAt(0)) % 19000, 0)
          );
          scheduledList.push({
            id: numId,
            alarmId: 'al_fin_' + fe.id,
            priority: fe.expenseType || 'essencial',
            title: `${cleanName} (${formatBRL(fe.amount)})${duePart}`,
            time: fe.alarmTime || '09:00',
            triggerAtMillis: trigMs
          });
        }
        await NativeAlarm.syncAlarms({
          weekLabel: 'SEMANA ' + state.currentRotationWeek,
          alarms: scheduledList
        });
      } catch (e) {
        console.error('Erro ao sincronizar AlarmManager nativo:', e);
      }
    };

    syncNativeAlarms();
  }, [state.alarms, state.todos, state.finances?.entries, state.currentRotationWeek]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      localStorage.setItem('apexpulse_theme_v24', themeMode);
      localStorage.setItem('apexpulse_auto_schedule_v24', JSON.stringify(autoSchedule));
      localStorage.setItem('apexpulse_night_mode_v1', String(nightMode));
    } catch (e) {
      console.error('Erro ao salvar dados:', e);
    }
  }, [state, themeMode, autoSchedule, nightMode]);

  useEffect(() => {
    if (!restActive) return;
    if (restSeconds <= 0) {
      setRestActive(false);
      playWorkoutSoundFx('rest_end');
      triggerToast('Descanso concluído! Próxima série.');
      return;
    }
    const timer = setInterval(() => {
      setRestSeconds((prev) => {
        const nextVal = prev - 1;
        if (nextVal <= 0) {
          setRestActive(false);
          playWorkoutSoundFx('rest_end');
          triggerToast('Descanso concluído! Próxima série.');
          return 0;
        }
        if (restDuration >= 4 && (nextVal === 3 || nextVal === 2)) {
          playWorkoutSoundFx('rest_tick');
        } else if (restDuration >= 4 && nextVal === 1) {
          playWorkoutSoundFx('rest_tick_last');
        }
        return nextVal;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [restActive, restSeconds]);



  const level = Math.floor(state.xp / 500) + 1;
  const xpInCurrentLevel = state.xp % 500;
  const levelProgress = Math.min(100, (xpInCurrentLevel / 500) * 100);

  const heightMeters = (state.profile.height || 170) / 100;
  const bmi = heightMeters > 0 ? (state.profile.weight / (heightMeters * heightMeters)).toFixed(1) : '0.0';
  const recommendedWater = clampWaterGoal(Math.round((state.profile.weight || 70) * 35));
  const bmiGuidance = getBmiCalorieGuidance(bmi, state.calorieGoal, state.phaseCalorieTargets);

  const getBmiLabel = (val) => {
    const n = parseFloat(val);
    if (n < 18.5) return { text: 'Abaixo do peso', color: 'text-sky-400' };
    if (n < 25) return { text: 'Peso ideal', color: 'text-emerald-400' };
    if (n < 30) return { text: 'Sobrepeso', color: 'text-amber-400' };
    return { text: 'Obesidade', color: 'text-rose-400' };
  };

  // Hidratação
  const todayLogs = state.waterDate === getTodayKey() ? state.waterLogs : [];
  const totalWaterMl = todayLogs.reduce((acc, item) => acc + (Number(item.amountMl) || 0), 0);
  const waterPercent = Math.min(100, Math.round((totalWaterMl / Math.max(1, state.waterGoal)) * 100));
  const lastDrinkColor = todayLogs.length > 0 ? todayLogs[0].color : '#38BDF8';

  const consumeDrink = ({ name, amountMl, icon, color, sugarG, liquidKcal, caffeineMg }) => {
    const ml = Number(amountMl) || 0;
    if (ml <= 0) return;
    const metrics = estimateDrinkMetrics({ name, amountMl: ml, icon, sugarG, liquidKcal, caffeineMg });
    const now = new Date();
    const timeStr =
      String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0');
    const newEntry = {
      id: 'wlog-' + Date.now() + '-' + Math.random().toString(36).slice(2, 5),
      name: name || 'Bebida',
      amountMl: ml,
      sugarG: metrics.sugarG,
      liquidKcal: metrics.liquidKcal,
      caffeineMg: metrics.caffeineMg,
      icon: icon || 'water',
      color: color || '#38BDF8',
      time: timeStr
    };

    setState((prev) => {
      const prevLogs = prev.waterDate === getTodayKey() ? prev.waterLogs : [];
      const prevSum = prevLogs.reduce((acc, i) => acc + (Number(i.amountMl) || 0), 0);
      const nextSum = prevSum + ml;
      if (prevSum < prev.waterGoal && nextSum >= prev.waterGoal) {
        setTimeout(() => addXp(100, 'Meta de hidratação atingida!'), 150);
      }
      return {
        ...prev,
        waterDate: getTodayKey(),
        waterLogs: [newEntry, ...prevLogs]
      };
    });
  };

  const removeWaterLog = (logId) => {
    setState((prev) => ({
      ...prev,
      waterLogs: prev.waterLogs.filter((item) => item.id !== logId)
    }));
  };

  const createCustomDrinkPreset = (rawMl = customDrinkMlDraft) => {
    const trimmed = String(rawMl ?? '').trim();
    const parsed = Math.round(parseFloat(trimmed.replace(',', '.')));
    const ml = clampRange(parsed, MIN_DRINK_ML, MAX_DRINK_ML, 200);
    const preset = {
      id: 'pr-' + Date.now(),
      name: customDrinkName.trim() || DRINK_ICONS.find((i) => i.id === customDrinkIcon)?.label || 'Bebida',
      amountMl: ml,
      icon: customDrinkIcon,
      color: customDrinkColor,
      favorite: false
    };
    setState((prev) => ({ ...prev, drinkPresets: [...prev.drinkPresets, preset] }));
    setCustomDrinkName('');
    setCustomDrinkMlDraft('300');
    setShowCustomDrinkForm(false);
    return preset;
  };

  const startEditingPreset = (preset) => {
    setEditingPresetId(preset.id);
    setEditPresetName(preset.name);
    setEditPresetMlDraft(String(preset.amountMl));
    setEditPresetIcon(preset.icon);
    setEditPresetColor(preset.color);
  };

  const saveEditedPreset = (presetId) => {
    const currentPreset = state.drinkPresets.find((p) => p.id === presetId);
    const trimmed = String(editPresetMlDraft ?? '').trim();
    const parsed = Math.round(parseFloat(trimmed.replace(',', '.')));
    const cleanMl = trimmed
      ? clampRange(parsed, MIN_DRINK_ML, MAX_DRINK_ML, MIN_DRINK_ML)
      : currentPreset?.amountMl || 200;

    setState((prev) => ({
      ...prev,
      drinkPresets: prev.drinkPresets.map((p) =>
        p.id === presetId
          ? {
              ...p,
              name: editPresetName.trim() || p.name,
              amountMl: cleanMl,
              icon: editPresetIcon,
              color: editPresetColor
            }
          : p
      )
    }));
    setEditingPresetId(null);
  };

  const adjustPresetAmountDirect = (presetId, deltaMl) => {
    setState((prev) => ({
      ...prev,
      drinkPresets: prev.drinkPresets.map((p) =>
        p.id === presetId
          ? {
              ...p,
              amountMl: clampRange(
                (Number(p.amountMl) || 200) + deltaMl,
                MIN_DRINK_ML,
                MAX_DRINK_ML,
                MIN_DRINK_ML
              )
            }
          : p
      )
    }));
  };

  const deletePreset = (presetId) => {
    setState((prev) => ({
      ...prev,
      drinkPresets: prev.drinkPresets.filter((p) => p.id !== presetId)
    }));
    if (editingPresetId === presetId) setEditingPresetId(null);
  };

  const toggleFavoritePreset = (presetId) => {
    setState((prev) => ({
      ...prev,
      drinkPresets: prev.drinkPresets.map((p) =>
        p.id === presetId ? { ...p, favorite: !p.favorite } : p
      )
    }));
  };

  // Calorias
  const todayCalorieLogs = state.calorieDate === getTodayKey() ? state.calorieLogs : [];
  const totalCaloriesToday = todayCalorieLogs.reduce(
    (acc, item) => acc + (Number(item.kcal) || 0),
    0
  );
  const calorieGoalSafe = Math.max(1, Number(state.calorieGoal) || 2200);
  const caloriePercent = Math.min(100, Math.round((totalCaloriesToday / calorieGoalSafe) * 100));
  const remainingCalories = Math.max(0, calorieGoalSafe - totalCaloriesToday);
  const lastMealColor = todayCalorieLogs.length > 0 ? todayCalorieLogs[0].color : '#FB923C';

  const consumeCalories = ({ name, kcal, icon, color, protein, carbs, fat }) => {
    const amount = Math.round(Number(kcal) || 0);
    if (amount <= 0) return;
    const est = estimateMacrosForEntry({ name, kcal: amount, icon });
    const cleanProtein = Number.isFinite(Number(protein)) ? Math.round(Number(protein) * 10) / 10 : est.protein;
    const cleanCarbs = Number.isFinite(Number(carbs)) ? Math.round(Number(carbs) * 10) / 10 : est.carbs;
    const cleanFat = Number.isFinite(Number(fat)) ? Math.round(Number(fat) * 10) / 10 : est.fat;
    const now = new Date();
    const timeStr =
      String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0');
    const newEntry = {
      id: 'clog-' + Date.now() + '-' + Math.random().toString(36).slice(2, 5),
      name: name || 'Refeição',
      kcal: amount,
      protein: cleanProtein,
      carbs: cleanCarbs,
      fat: cleanFat,
      icon: icon || 'meal',
      color: color || '#FB923C',
      time: timeStr
    };

    setState((prev) => {
      const prevLogs = prev.calorieDate === getTodayKey() ? prev.calorieLogs : [];
      const prevSum = prevLogs.reduce((acc, i) => acc + (Number(i.kcal) || 0), 0);
      const nextSum = prevSum + amount;
      if (prevSum < prev.calorieGoal && nextSum >= prev.calorieGoal) {
        setTimeout(() => addXp(100, 'Meta diária de calorias atingida!'), 150);
      }
      return {
        ...prev,
        calorieDate: getTodayKey(),
        calorieLogs: [newEntry, ...prevLogs]
      };
    });
  };

  const calcKcalFromGrams = (gramsRaw, kcal100Raw) => {
    const g = parseFloat(String(gramsRaw ?? '').replace(',', '.'));
    const k100 = parseFloat(String(kcal100Raw ?? '').replace(',', '.'));
    if (!Number.isFinite(g) || g <= 0 || !Number.isFinite(k100) || k100 <= 0) return 0;
    return clampRange(Math.round((g / 100) * k100), MIN_MEAL_KCAL, MAX_MEAL_KCAL, MIN_MEAL_KCAL);
  };

  const handleCreateCustomFood100g = () => {
    const cleanName = String(newFoodName || '').trim();
    const k100 = parseFloat(String(newFoodKcal100 || '').replace(',', '.'));
    const defG = Math.max(10, Math.min(2000, Math.round(parseFloat(String(newFoodGrams || '').replace(',', '.')) || 100)));
    if (!cleanName) {
      triggerToast('Informe o nome do alimento');
      return;
    }
    if (!Number.isFinite(k100) || k100 <= 0) {
      triggerToast('Informe as calorias por 100g');
      return;
    }
    const item = {
      id: 'cfood-' + Date.now() + '-' + Math.random().toString(36).slice(2, 5),
      name: cleanName,
      kcalPer100g: Math.round(k100),
      defaultGrams: defG,
      group: 'Meus alimentos'
    };
    setState((prev) => ({
      ...prev,
      customFoods100g: [item, ...(Array.isArray(prev.customFoods100g) ? prev.customFoods100g : [])]
    }));
    setNewFoodName('');
    setNewFoodKcal100('');
    setNewFoodGrams('100');
    setFoodCreatorOpen(false);
  };

  const handleDeleteCustomFood100g = (foodId) => {
    setState((prev) => ({
      ...prev,
      customFoods100g: (Array.isArray(prev.customFoods100g) ? prev.customFoods100g : []).filter((f) => f.id !== foodId)
    }));
    triggerToast('Alimento removido');
  };

  const handleSelectFoodFromSearch = (food) => {
    if (!food) return;
    setQuickFoodName(food.name);
    setQuickFoodMode('grams');
    setQuickFoodGramsDraft(String(food.defaultGrams || 100));
    setQuickFoodKcal100Draft(String(food.kcalPer100g || 100));
    setFoodSearchOpen(false);
    setFoodSearchQuery('');
  };

  const handleQuickFoodSubmit = () => {
    const baseName = quickFoodName.trim() || 'Alimento avulso';
    if (quickFoodMode === 'grams') {
      const gVal = Math.round(parseFloat(String(quickFoodGramsDraft ?? '').replace(',', '.')));
      const k100Val = parseFloat(String(quickFoodKcal100Draft ?? '').replace(',', '.'));
      if (!Number.isFinite(gVal) || gVal <= 0 || !Number.isFinite(k100Val) || k100Val <= 0) {
        triggerToast('Informe as gramas e kcal/100g');
        return;
      }
      const computedKcal = calcKcalFromGrams(gVal, k100Val);
      const matchedDbFood = [...(Array.isArray(state.customFoods100g) ? state.customFoods100g : []), ...COMMON_FOODS_100G].find(
        (f) => f.name.toLowerCase() === baseName.toLowerCase()
      );
      const macroProps = matchedDbFood && Number.isFinite(Number(matchedDbFood.protein100))
        ? {
            protein: Math.round(((gVal / 100) * matchedDbFood.protein100) * 10) / 10,
            carbs: Math.round(((gVal / 100) * matchedDbFood.carbs100) * 10) / 10,
            fat: Math.round(((gVal / 100) * matchedDbFood.fat100) * 10) / 10
          }
        : {};
      consumeCalories({
        name: `${baseName} (${gVal}g)`,
        kcal: computedKcal,
        ...macroProps,
        icon: 'fruit',
        color: '#22C55E'
      });
      setQuickFoodName('');
      setQuickFoodGramsDraft('');
      return;
    }

    const trimmed = String(quickFoodKcalDraft ?? '').trim();
    if (!trimmed) return;
    const parsed = Math.round(parseFloat(trimmed.replace(',', '.')));
    const cleanKcal = clampRange(parsed, MIN_MEAL_KCAL, MAX_MEAL_KCAL, 100);
    consumeCalories({
      name: baseName,
      kcal: cleanKcal,
      icon: 'fruit',
      color: '#22C55E'
    });
    setQuickFoodName('');
    setQuickFoodKcalDraft('');
  };

  const removeCalorieLog = (logId) => {
    setState((prev) => ({
      ...prev,
      calorieLogs: prev.calorieLogs.filter((item) => item.id !== logId)
    }));
  };

  const createCustomMealPreset = (rawKcal = customMealKcalDraft) => {
    const isGrams = customMealInputMode === 'grams';
    const gParsed = Math.max(10, Math.round(parseFloat(String(customMealGramsDraft ?? '').replace(',', '.')) || 200));
    const k100Parsed = Math.max(1, parseFloat(String(customMealKcal100Draft ?? '').replace(',', '.')) || 175);
    const trimmed = String(rawKcal ?? '').trim();
    const parsed = Math.round(parseFloat(trimmed.replace(',', '.')));
    const kcal = isGrams
      ? calcKcalFromGrams(gParsed, k100Parsed)
      : clampRange(parsed, MIN_MEAL_KCAL, MAX_MEAL_KCAL, 300);

    const preset = {
      id: 'mp-' + Date.now(),
      name:
        customMealName.trim() ||
        MEAL_ICONS.find((i) => i.id === customMealIcon)?.label ||
        'Refeição',
      kcal,
      ...(isGrams ? { grams: gParsed, kcalPer100g: k100Parsed } : {}),
      icon: customMealIcon,
      color: customMealColor,
      favorite: false
    };
    setState((prev) => ({ ...prev, mealPresets: [...prev.mealPresets, preset] }));
    setCustomMealName('');
    setCustomMealGramsDraft('200');
    setCustomMealKcal100Draft('175');
    setCustomMealKcalDraft('350');
    setShowCustomMealForm(false);
    return preset;
  };

  const startEditingMealPreset = (preset) => {
    setEditingMealPresetId(preset.id);
    setEditMealName(preset.name);
    const hasGramsBase = Number(preset.grams) > 0 && Number(preset.kcalPer100g) > 0;
    setEditMealInputMode(hasGramsBase ? 'grams' : 'kcal');
    setEditMealGramsDraft(String(hasGramsBase ? preset.grams : 200));
    setEditMealKcal100Draft(String(hasGramsBase ? preset.kcalPer100g : Math.round((Number(preset.kcal) || 300) / 2)));
    setEditMealKcalDraft(String(preset.kcal));
    setEditMealIcon(preset.icon);
    setEditMealColor(preset.color);
  };

  const saveEditedMealPreset = (presetId) => {
    const currentPreset = state.mealPresets.find((p) => p.id === presetId);
    const isGrams = editMealInputMode === 'grams';
    const gParsed = Math.max(10, Math.round(parseFloat(String(editMealGramsDraft ?? '').replace(',', '.')) || 200));
    const k100Parsed = Math.max(1, parseFloat(String(editMealKcal100Draft ?? '').replace(',', '.')) || 150);
    const trimmed = String(editMealKcalDraft ?? '').trim();
    const parsed = Math.round(parseFloat(trimmed.replace(',', '.')));
    const cleanKcal = isGrams
      ? calcKcalFromGrams(gParsed, k100Parsed)
      : trimmed
        ? clampRange(parsed, MIN_MEAL_KCAL, MAX_MEAL_KCAL, MIN_MEAL_KCAL)
        : currentPreset?.kcal || 300;

    setState((prev) => ({
      ...prev,
      mealPresets: prev.mealPresets.map((p) =>
        p.id === presetId
          ? {
              ...p,
              name: editMealName.trim() || p.name,
              kcal: cleanKcal,
              grams: isGrams ? gParsed : undefined,
              kcalPer100g: isGrams ? k100Parsed : undefined,
              icon: editMealIcon,
              color: editMealColor
            }
          : p
      )
    }));
    setEditingMealPresetId(null);
  };

  const adjustMealPresetDirect = (presetId, deltaAmount) => {
    setState((prev) => ({
      ...prev,
      mealPresets: prev.mealPresets.map((p) => {
        if (p.id !== presetId) return p;
        const hasGramsBase = Number(p.grams) > 0 && Number(p.kcalPer100g) > 0;
        if (hasGramsBase) {
          const nextGrams = Math.max(10, Math.min(3000, Math.round((Number(p.grams) || 100) + deltaAmount)));
          const nextKcal = calcKcalFromGrams(nextGrams, p.kcalPer100g);
          return {
            ...p,
            grams: nextGrams,
            kcal: nextKcal
          };
        }
        return {
          ...p,
          kcal: clampRange(
            (Number(p.kcal) || 200) + deltaAmount,
            MIN_MEAL_KCAL,
            MAX_MEAL_KCAL,
            MIN_MEAL_KCAL
          )
        };
      })
    }));
  };

  const deleteMealPreset = (presetId) => {
    setState((prev) => ({
      ...prev,
      mealPresets: prev.mealPresets.filter((p) => p.id !== presetId)
    }));
    if (editingMealPresetId === presetId) setEditingMealPresetId(null);
  };

  const toggleFavoriteMealPreset = (presetId) => {
    setState((prev) => ({
      ...prev,
      mealPresets: prev.mealPresets.map((p) =>
        p.id === presetId ? { ...p, favorite: !p.favorite } : p
      )
    }));
  };

  const addCustomReminderTime = () => {
    if (!/^\d{2}:\d{2}$/.test(newReminderTime)) return;
    setState((prev) => {
      const existing = prev.hydrationReminder.customTimes || [];
      if (existing.includes(newReminderTime)) return prev;
      const updated = [...existing, newReminderTime].sort();
      return {
        ...prev,
        hydrationReminder: {
          ...prev.hydrationReminder,
          mode: 'customTimes',
          customTimes: updated
        }
      };
    });
  };

  const removeCustomReminderTime = (tStr) => {
    setState((prev) => ({
      ...prev,
      hydrationReminder: {
        ...prev.hydrationReminder,
        customTimes: (prev.hydrationReminder.customTimes || []).filter((t) => t !== tStr)
      }
    }));
  };

  const addRestPreset = (secValue) => {
    const clean = clampRange(Number(secValue), MIN_REST_SEC, MAX_REST_SEC, 60);
    setState((prev) => {
      if (prev.restPresets.includes(clean)) return prev;
      return {
        ...prev,
        restPresets: [...prev.restPresets, clean].sort((a, b) => a - b)
      };
    });
    setRestDuration(clean);
    setRestSeconds(clean);
  };

  const removeRestPreset = (secValue) => {
    setState((prev) => {
      if (prev.restPresets.length <= 1) return prev;
      const nextList = prev.restPresets.filter((s) => s !== secValue);
      return {
        ...prev,
        restPresets: nextList,
        restDefaultSeconds:
          prev.restDefaultSeconds === secValue ? nextList[0] : prev.restDefaultSeconds
      };
    });
  };

  const addSteps = (count) => {
    setState((prev) => {
      const next = prev.steps + count;
      if (prev.steps < prev.stepsGoal && next >= prev.stepsGoal) {
        setTimeout(() => addXp(120, 'Meta diária de passos!'), 150);
      }
      return { ...prev, steps: next, lastStepDate: getTodayKey() };
    });
  };

  const activeRoutine = state.routines.find((r) => r.id === state.selectedRoutineId) || null;

  const [createExWarmup, setCreateExWarmup] = useState(1);
  const [createExWorking, setCreateExWorking] = useState(1);
  const [createExRir, setCreateExRir] = useState(0);

  const [editingSavedExId, setEditingSavedExId] = useState(null);
  const [editSavedName, setEditSavedName] = useState('');
  const [editSavedMuscle, setEditSavedMuscle] = useState('');
  const [editSavedWeight, setEditSavedWeight] = useState(20);
  const [editSavedReps, setEditSavedReps] = useState(10);
  const [editSavedWarmup, setEditSavedWarmup] = useState(1);
  const [editSavedWorking, setEditSavedWorking] = useState(1);
  const [editSavedRir, setEditSavedRir] = useState(0);

  const createSavedExercise = () => {
    if (!createExName.trim()) return;
    const w = Number(createExWeight) || 20;
    const r = Number(createExReps) || 10;
    const aq = Math.max(0, Math.min(6, Number(createExWarmup) || 0));
    const sv = Math.max(1, Math.min(10, Number(createExWorking) || 1));
    const rir = Math.max(0, Math.min(5, Number(createExRir) || 0));
    const newEx = {
      id: 'uex-' + Date.now() + '-' + Math.random().toString(36).slice(2, 5),
      name: createExName.trim(),
      muscle: createExMuscle.trim() || 'Geral',
      defaultWeight: w,
      defaultReps: r,
      defaultWarmupSets: aq,
      defaultWorkingSets: sv,
      defaultRir: rir
    };
    setState((prev) => ({ ...prev, userExercises: [...prev.userExercises, newEx] }));
    setSelectedUserExerciseIds((prev) => [...prev, newEx.id]);
    setCreateExName('');
    setCreateExMuscle('');
    setCreateExMuscleCustomMode(false);
  };

  const beginEditSavedExercise = (ex) => {
    if (!ex) return;
    setEditingSavedExId(ex.id);
    setEditSavedName(ex.name || '');
    setEditSavedMuscle(ex.muscle || 'Geral');
    setEditSavedWeight(Number(ex.defaultWeight) || 20);
    setEditSavedReps(Number(ex.defaultReps) || 10);
    setEditSavedWarmup(ex.defaultWarmupSets !== undefined ? Number(ex.defaultWarmupSets) : 1);
    setEditSavedWorking(ex.defaultWorkingSets !== undefined ? Number(ex.defaultWorkingSets) : 1);
    setEditSavedRir(ex.defaultRir !== undefined ? Number(ex.defaultRir) : 0);
  };

  const cancelEditSavedExercise = () => {
    setEditingSavedExId(null);
  };

  const saveEditedSavedExercise = (exId) => {
    const cleanName = String(editSavedName || '').trim();
    if (!cleanName) {
      triggerToast('Informe o nome do exercício');
      return;
    }
    const cleanMuscle = String(editSavedMuscle || '').trim() || 'Geral';
    const w = Number(editSavedWeight) || 20;
    const r = Number(editSavedReps) || 10;
    const aq = Math.max(0, Math.min(6, Number(editSavedWarmup) || 0));
    const sv = Math.max(1, Math.min(10, Number(editSavedWorking) || 1));
    const rir = Math.max(0, Math.min(5, Number(editSavedRir) || 0));

    setState((prev) => ({
      ...prev,
      userExercises: prev.userExercises.map((u) =>
        u.id === exId
          ? {
              ...u,
              name: cleanName,
              muscle: cleanMuscle,
              defaultWeight: w,
              defaultReps: r,
              defaultWarmupSets: aq,
              defaultWorkingSets: sv,
              defaultRir: rir
            }
          : u
      )
    }));
    setEditingSavedExId(null);
  };

  const deleteSavedExercise = (exId) => {
    setState((prev) => ({
      ...prev,
      userExercises: prev.userExercises.filter((e) => e.id !== exId)
    }));
    setSelectedUserExerciseIds((prev) => prev.filter((id) => id !== exId));
    triggerToast('Exercício excluído do banco');
  };

  const updateActiveRoutineExercises = (updater) => {
    if (!activeRoutine) return;
    setState((prev) => ({
      ...prev,
      routines: prev.routines.map((r) =>
        r.id === activeRoutine.id ? { ...r, exercises: updater(r.exercises) } : r
      )
    }));
  };

  const [activeRestAnchorId, setActiveRestAnchorId] = useState(null);

  const startRestCountdown = (anchorId = null, customDuration = null) => {
    const targetRest = clampRange(
      Number(customDuration ?? state.restDefaultSeconds ?? restDuration ?? 90),
      MIN_REST_SEC,
      MAX_REST_SEC,
      90
    );
    if (anchorId) setActiveRestAnchorId(anchorId);
    setRestDuration(targetRest);
    setRestSeconds(targetRest);
    setRestActive(true);
  };

  const toggleSetDone = (exId, setId) => {
    updateActiveRoutineExercises((exercises) =>
      exercises.map((ex) => {
        if (ex.id !== exId) return ex;
        const updatedSets = ex.sets.map((s) => {
          if (s.id !== setId) return s;
          const nextDone = !s.done;
          if (nextDone) {
            startRestCountdown(setId);
          }
          return { ...s, done: nextDone };
        });
        const allExerciseDone = updatedSets.length > 0 && updatedSets.every((s) => s.done);
        if (allExerciseDone) {
        }
        return {
          ...ex,
          sets: updatedSets
        };
      })
    );
  };

  const clampRirValue = (raw) => {
    const str = String(raw ?? '').trim();
    if (str === '') return 0;
    const num = Math.floor(Number(str));
    if (!Number.isFinite(num)) return 0;
    if (num < 0) return 0;
    if (num > 6) return 6;
    return num;
  };

  const handleRirDraftChange = (setId, rawInput) => {
    const cleaned = rawInput.replace(/[^0-9]/g, '').slice(0, 1);
    setRirDrafts((prev) => ({ ...prev, [setId]: cleaned }));
  };

  const commitRoutineRirDraft = (exId, setId, fallbackVal) => {
    const hasDraft = Object.prototype.hasOwnProperty.call(rirDrafts, setId);
    const raw = hasDraft ? rirDrafts[setId] : String(fallbackVal ?? 0);
    const finalVal = clampRirValue(raw);
    updateSetField(exId, setId, 'rir', finalVal);
    setRirDrafts((prev) => {
      const next = { ...prev };
      delete next[setId];
      return next;
    });
  };

  const commitSessionRirDraft = (exId, setId, fallbackVal) => {
    const hasDraft = Object.prototype.hasOwnProperty.call(rirDrafts, setId);
    const raw = hasDraft ? rirDrafts[setId] : String(fallbackVal ?? 0);
    const finalVal = clampRirValue(raw);
    updateSessionSetField(exId, setId, 'rir', finalVal);
    setRirDrafts((prev) => {
      const next = { ...prev };
      delete next[setId];
      return next;
    });
  };

  const updateSetField = (exId, setId, field, value) => {
    updateActiveRoutineExercises((exercises) =>
      exercises.map((ex) => {
        if (ex.id !== exId) return ex;
        return {
          ...ex,
          sets: ex.sets.map((s) =>
            s.id === setId ? { ...s, [field]: Number(value) || 0 } : s
          )
        };
      })
    );
  };

  const addSetToExercise = (exId, type = 'SV') => {
    updateActiveRoutineExercises((exercises) =>
      exercises.map((ex) => {
        if (ex.id !== exId) return ex;
        const lastSet = ex.sets[ex.sets.length - 1];
        return {
          ...ex,
          sets: [
            ...ex.sets,
            {
              id: 's-' + Date.now() + '-' + Math.random().toString(36).slice(2, 5),
              type,
              weight: lastSet ? lastSet.weight : 20,
              reps: lastSet ? lastSet.reps : 10,
              rir: type === 'AQ' ? 3 : 0,
              done: false
            }
          ]
        };
      })
    );
  };

  const addSavedExerciseToActiveRoutine = (savedEx) => {
    const w = Number(savedEx.defaultWeight) || 20;
    const r = Number(savedEx.defaultReps) || 10;
    const aq = savedEx.defaultWarmupSets !== undefined ? Number(savedEx.defaultWarmupSets) : 1;
    const sv = savedEx.defaultWorkingSets !== undefined ? Number(savedEx.defaultWorkingSets) : 1;
    const rir = savedEx.defaultRir !== undefined ? Number(savedEx.defaultRir) : 0;
    const customSets = buildDefaultSetsFromConfig(w, r, aq, sv, rir);
    updateActiveRoutineExercises((exercises) => [
      ...exercises,
      createExerciseItem(savedEx.name, savedEx.muscle, w, r, customSets)
    ]);
  };

  const addCustomExerciseToActiveRoutine = () => {
    if (!customExName.trim()) return;
    const nameTrim = customExName.trim();
    const muscleTrim = customExMuscle.trim() || 'Geral';
    const w = Number(customExWeight) || 20;
    const r = Number(customExReps) || 10;

    setState((prev) => {
      const alreadyExists = prev.userExercises.some(
        (u) => u.name.toLowerCase() === nameTrim.toLowerCase()
      );
      const nextUserExercises = alreadyExists
        ? prev.userExercises
        : [
            ...prev.userExercises,
            {
              id: 'uex-' + Date.now() + '-' + Math.random().toString(36).slice(2, 5),
              name: nameTrim,
              muscle: muscleTrim,
              defaultWeight: w,
              defaultReps: r
            }
          ];

      return {
        ...prev,
        userExercises: nextUserExercises,
        routines: prev.routines.map((rt) =>
          rt.id === activeRoutine?.id
            ? {
                ...rt,
                exercises: [...rt.exercises, createExerciseItem(nameTrim, muscleTrim, w, r)]
              }
            : rt
        )
      };
    });

    setCustomExName('');
    setCustomExMuscle('');
    setCustomExMuscleCustomMode(false);
    setShowExercisePicker(false);
  };

  const removeExerciseFromRoutine = (exId) => {
    updateActiveRoutineExercises((exercises) => exercises.filter((e) => e.id !== exId));
  };

  const createCompleteWorkoutRoutine = () => {
    if (!newRoutineName.trim()) return;
    const chosenExercises = state.userExercises
      .filter((item) => selectedUserExerciseIds.includes(item.id))
      .map((item) =>
        createExerciseItem(
          item.name,
          item.muscle,
          item.defaultWeight || 20,
          item.defaultReps || 10
        )
      );

    const routine = {
      id: 'routine-' + Date.now(),
      name: newRoutineName.trim(),
      focus: newRoutineFocus.trim() || 'Treino Completo',
      exercises: chosenExercises
    };

    setState((prev) => ({
      ...prev,
      routines: [...prev.routines, routine],
      selectedRoutineId: routine.id
    }));
    setNewRoutineName('');
    setNewRoutineFocus('');
    setShowNewRoutineModal(false);
  };

  const deleteRoutine = (routineId) => {
    setState((prev) => {
      const remaining = prev.routines.filter((r) => r.id !== routineId);
      const nextSelected =
        prev.selectedRoutineId === routineId ? remaining[0]?.id || null : prev.selectedRoutineId;
      return { ...prev, routines: remaining, selectedRoutineId: nextSelected };
    });
    triggerToast('Treino removido');
  };

  const openEditRoutineTemplate = (routine) => {
    if (!routine) return;
    setEditingRoutineTemplateId(routine.id);
    setEditTemplateName(routine.name || '');
    setEditTemplateFocus(routine.focus || '');
    setEditTemplateExercises(
      (Array.isArray(routine.exercises) ? routine.exercises : []).map((ex) => ({
        ...ex,
        sets: (Array.isArray(ex.sets) ? ex.sets : []).map((s) => ({ ...s }))
      }))
    );
    setEditTplNewExName('');
    setEditTplNewExMuscle('');
    setEditTplNewExWeight('20');
    setEditTplNewExReps('10');
  };

  const closeEditRoutineTemplate = () => {
    setEditingRoutineTemplateId(null);
    setEditTemplateName('');
    setEditTemplateFocus('');
    setEditTemplateExercises([]);
  };

  const moveEditTemplateExercise = (index, direction) => {
    setEditTemplateExercises((prev) => {
      const targetIdx = index + direction;
      if (targetIdx < 0 || targetIdx >= prev.length) return prev;
      const copy = [...prev];
      const [moved] = copy.splice(index, 1);
      copy.splice(targetIdx, 0, moved);
      return copy;
    });
  };

  const removeEditTemplateExercise = (exId) => {
    setEditTemplateExercises((prev) => prev.filter((ex) => ex.id !== exId));
  };

  const updateEditTemplateExerciseField = (exId, field, val) => {
    setEditTemplateExercises((prev) =>
      prev.map((ex) => (ex.id === exId ? { ...ex, [field]: val } : ex))
    );
  };

  const updateEditTemplateSetField = (exId, setId, field, val) => {
    setEditTemplateExercises((prev) =>
      prev.map((ex) => {
        if (ex.id !== exId) return ex;
        return {
          ...ex,
          sets: ex.sets.map((s) =>
            s.id === setId ? { ...s, [field]: field === 'type' ? val : Number(val) || 0 } : s
          )
        };
      })
    );
  };

  const addEditTemplateSet = (exId, type = 'SV') => {
    setEditTemplateExercises((prev) =>
      prev.map((ex) => {
        if (ex.id !== exId) return ex;
        const last = ex.sets[ex.sets.length - 1];
        return {
          ...ex,
          sets: [
            ...ex.sets,
            {
              id: 's-' + Date.now() + '-' + Math.random().toString(36).slice(2, 5),
              type,
              weight: last ? last.weight : 20,
              reps: last ? last.reps : 10,
              rir: type === 'AQ' ? 3 : 0,
              done: false
            }
          ]
        };
      })
    );
  };

  const removeEditTemplateSet = (exId, setId) => {
    setEditTemplateExercises((prev) =>
      prev.map((ex) => {
        if (ex.id !== exId || ex.sets.length <= 1) return ex;
        return { ...ex, sets: ex.sets.filter((s) => s.id !== setId) };
      })
    );
  };

  const addSavedExerciseToEditTemplate = (savedEx) => {
    if (!savedEx) return;
    setEditTemplateExercises((prev) => [
      ...prev,
      createExerciseItem(
        savedEx.name,
        savedEx.muscle,
        savedEx.defaultWeight || 20,
        savedEx.defaultReps || 10
      )
    ]);
  };

  const addCustomExerciseToEditTemplate = () => {
    const cleanName = (editTplNewExName || '').trim();
    if (!cleanName) {
      triggerToast('Informe o nome do exercício');
      return;
    }
    const cleanMuscle = (editTplNewExMuscle || '').trim() || 'Geral';
    const w = Number(editTplNewExWeight) || 20;
    const r = Number(editTplNewExReps) || 10;

    setState((prev) => {
      const list = Array.isArray(prev.userExercises) ? prev.userExercises : [];
      const exists = list.some(
        (u) => u && String(u.name || '').toLowerCase() === cleanName.toLowerCase()
      );
      if (exists) return prev;
      return {
        ...prev,
        userExercises: [
          ...list,
          {
            id: 'uex-' + Date.now() + '-' + Math.random().toString(36).slice(2, 5),
            name: cleanName,
            muscle: cleanMuscle,
            defaultWeight: w,
            defaultReps: r
          }
        ]
      };
    });

    setEditTemplateExercises((prev) => [
      ...prev,
      createExerciseItem(cleanName, cleanMuscle, w, r)
    ]);
    setEditTplNewExName('');
    setEditTplNewExMuscle('');
  };

  const saveEditedRoutineTemplate = () => {
    if (!editingRoutineTemplateId) return;
    const cleanName = (editTemplateName || '').trim();
    if (!cleanName) {
      triggerToast('Informe o nome da ficha');
      return;
    }
    const cleanFocus = (editTemplateFocus || '').trim() || 'Treino Completo';
    const sanitizedExercises = (Array.isArray(editTemplateExercises) ? editTemplateExercises : []).map((ex) => ({
      id: ex.id || ('ex-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6)),
      name: (ex.name || '').trim() || 'Exercício',
      muscle: (ex.muscle || '').trim() || 'Geral',
      sets: (Array.isArray(ex.sets) ? ex.sets : []).map((s) => ({
        id: s.id || ('s-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6)),
        type: s.type === 'AQ' ? 'AQ' : 'SV',
        weight: Number(s.weight) || 0,
        reps: Number(s.reps) || 0,
        rir: clampRirValue(s.rir),
        done: Boolean(s.done)
      }))
    }));

    setState((prev) => ({
      ...prev,
      routines: (Array.isArray(prev.routines) ? prev.routines : []).map((r) =>
        r && r.id === editingRoutineTemplateId
          ? {
              ...r,
              name: cleanName,
              focus: cleanFocus,
              exercises: sanitizedExercises
            }
          : r
      )
    }));

    closeEditRoutineTemplate();
  };

  const normalizeSearchText = (val) => {
    try {
      return String(val ?? '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .trim();
    } catch (e) {
      return String(val ?? '').toLowerCase().trim();
    }
  };

  const globalSearchItems = React.useMemo(() => {
    const items = [];
    const seenIds = new Set();
    const pushUnique = (entry) => {
      if (!entry || !entry.id || seenIds.has(entry.id)) return;
      seenIds.add(entry.id);
      items.push(entry);
    };

    // 1. Fichas de treino completas (inclui exercícios internos na busca sem poluir com itens avulsos)
    const routinesList = Array.isArray(state.routines) ? state.routines : [];
    routinesList.forEach((rt, idx) => {
      if (!rt) return;
      const rtName = String(rt.name || 'Ficha de treino').trim();
      const rtFocus = String(rt.focus || '').trim();
      const rtExs = Array.isArray(rt.exercises) ? rt.exercises : [];
      const exNames = rtExs.map((ex) => String(ex?.name || '').trim()).filter(Boolean);
      const exMuscles = rtExs.map((ex) => String(ex?.muscle || '').trim()).filter(Boolean);
      const previewExs = exNames.slice(0, 3).join(', ');
      const extraCount = exNames.length > 3 ? ` +${exNames.length - 3}` : '';
      const metaParts = [
        rtFocus || 'Ficha completa',
        `${rtExs.length} exercício(s)`,
        previewExs ? `${previewExs}${extraCount}` : ''
      ].filter(Boolean);
      pushUnique({
        id: 'gs-routine-' + (rt.id || idx),
        category: 'exercises',
        categoryLabel: 'Treino',
        title: rtName,
        subtitle: metaParts.join(' • '),
        searchBlob: normalizeSearchText(
          `${rtName} ${rtFocus} ${exNames.join(' ')} ${exMuscles.join(' ')} ficha treino exercicio`
        ),
        targetTab: 'workout',
        targetWorkoutSubTab: 'workout',
        routineId: rt.id || null,
        routineObj: rt
      });
    });

    // 2. Notas
    const notesList = Array.isArray(state.notes) ? state.notes : [];
    notesList.forEach((n, idx) => {
      if (!n) return;
      const title = String(n.title || 'Nota sem título').trim();
      const content = String(n.content || '').trim();
      const area = String(n.area || '').trim();
      pushUnique({
        id: 'gs-note-' + (n.id || idx),
        category: 'notes',
        categoryLabel: 'Nota',
        title,
        subtitle: content ? `${area ? `[${area}] ` : ''}${content}` : (area ? `Área: ${area}` : 'Nota salva'),
        searchBlob: normalizeSearchText(`${title} ${content} ${area} nota`),
        targetTab: 'today',
        targetTodaySubTab: 'notes',
        editNoteObj: n
      });
    });

    // 3. Despesas / Lançamentos financeiros
    const finEntries = Array.isArray(state.finances?.entries) ? state.finances.entries : [];
    finEntries.forEach((fe, idx) => {
      if (!fe) return;
      const title = String(fe.title || (fe.kind === 'income' ? 'Entrada' : 'Despesa')).trim();
      const amt = Number(fe.amount) || 0;
      const amtFmt = `R$ ${amt.toFixed(2).replace('.', ',')}`;
      const kindLabel = fe.kind === 'income' ? 'Entrada' : 'Despesa';
      const linkedFinAlarm = fe.id && Array.isArray(state.alarms)
        ? state.alarms.find((al) => al && al.linkedFinanceId === fe.id)
        : null;
      const finTime = linkedFinAlarm && linkedFinAlarm.time ? String(linkedFinAlarm.time).trim() : '';
      const extraMeta = [fe.expenseType, fe.dueDate, fe.dateKey, finTime].filter(Boolean).join(' • ');
      pushUnique({
        id: 'gs-fin-' + (fe.id || idx),
        category: 'expenses',
        categoryLabel: kindLabel,
        title: `${title} • ${amtFmt}`,
        subtitle: extraMeta ? `${kindLabel} • ${extraMeta}` : `${kindLabel} financeira`,
        searchBlob: normalizeSearchText(`${title} ${amt} ${amtFmt} ${kindLabel} ${fe.expenseType || ''} ${fe.dueDate || ''} ${fe.dateKey || ''} despesa financa`),
        targetTab: 'today',
        targetTodaySubTab: 'finances'
      });
    });

    const alarmsList = Array.isArray(state.alarms) ? state.alarms : [];

    // 4. Tarefas
    const priorityMap = {
      high: 'Alta',
      alta: 'Alta',
      medium: 'Média',
      media: 'Média',
      média: 'Média',
      low: 'Baixa',
      baixa: 'Baixa'
    };
    const todosList = Array.isArray(state.todos) ? state.todos : [];
    todosList.forEach((td, idx) => {
      if (!td) return;
      const title = String(td.title || 'Tarefa').trim();
      const statusTxt = td.done ? 'Concluída' : 'Pendente';
      const rawPrio = String(td.priority || '').trim();
      const prioLabel = priorityMap[rawPrio.toLowerCase()] || rawPrio;
      const linkedAlarm = td.id ? alarmsList.find((al) => al && al.linkedTodoId === td.id) : null;
      const reminderTime = linkedAlarm && linkedAlarm.time ? String(linkedAlarm.time).trim() : String(td.reminderTime || '').trim();
      const meta = [statusTxt, td.area, prioLabel, td.dueDate, reminderTime].filter(Boolean).join(' • ');
      pushUnique({
        id: 'gs-todo-' + (td.id || idx),
        category: 'tasks',
        categoryLabel: 'Tarefa',
        title,
        subtitle: meta || 'Tarefa',
        searchBlob: normalizeSearchText(`${title} ${statusTxt} ${td.area || ''} ${prioLabel} ${rawPrio} ${td.dueDate || ''} ${reminderTime} tarefa lembrete`),
        targetTab: 'today',
        targetTodaySubTab: 'tasks',
        editTodoObj: td
      });
    });

    // 5. Alimentos / Refeições
    const calLogs = Array.isArray(state.calorieLogs) ? state.calorieLogs : [];
    calLogs.forEach((cl, idx) => {
      if (!cl) return;
      const name = String(cl.name || 'Alimento').trim();
      const kcal = Number(cl.kcal) || 0;
      const timeStr = cl.time ? ` às ${cl.time}` : '';
      pushUnique({
        id: 'gs-food-' + (cl.id || idx),
        category: 'foods',
        categoryLabel: 'Alimento',
        title: `${name} • ${kcal} kcal`,
        subtitle: `Registro alimentar${timeStr}`,
        searchBlob: normalizeSearchText(`${name} ${kcal} kcal ${cl.time || ''} alimento refeicao nutricao`),
        targetTab: 'nutrition',
        targetNutritionSubTab: 'calories'
      });
    });

    // 6. Gravações
    const recList = Array.isArray(state.recordings) ? state.recordings : [];
    recList.forEach((rec, idx) => {
      if (!rec) return;
      const title = String(rec.title || 'Gravação de voz').trim();
      const dur = Number(rec.durationSec) || 0;
      const meta = [rec.area, dur > 0 ? `${dur}s` : ''].filter(Boolean).join(' • ');
      pushUnique({
        id: 'gs-rec-' + (rec.id || idx),
        category: 'recordings',
        categoryLabel: 'Gravação',
        title,
        subtitle: meta ? `Gravação de áudio • ${meta}` : 'Gravação de áudio',
        searchBlob: normalizeSearchText(`${title} ${rec.area || ''} ${dur}s gravacao audio voz`),
        targetTab: 'today',
        targetTodaySubTab: 'notes'
      });
    });

    // 7. Alarmes (apenas alarmes próprios, ignorando lembretes vinculados a tarefas/finanças)
    alarmsList.forEach((al, idx) => {
      if (!al || al.linkedTodoId || al.linkedFinanceId) return;
      const label = String(al.label || 'Alarme').trim();
      const timeTxt = String(al.time || '').trim();
      const statusTxt = al.enabled ? 'Ativo' : 'Desativado';
      const rotativeTxt = al.rotative ? 'Semana A/B' : 'Semanal';
      const title = timeTxt ? `${label} • ${timeTxt}` : label;
      const subtitle = `Alarme • ${statusTxt} • ${rotativeTxt}`;
      pushUnique({
        id: 'gs-alarm-' + (al.id || al.notiId || idx),
        category: 'alarms',
        categoryLabel: 'Alarme',
        title,
        subtitle,
        searchBlob: normalizeSearchText(`${label} ${timeTxt} ${statusTxt} ${rotativeTxt} alarme despertar hora`),
        targetTab: 'alarms'
      });
    });

    return items;
  }, [
    state.routines,
    state.notes,
    state.finances,
    state.todos,
    state.calorieLogs,
    state.recordings,
    state.alarms
  ]);

  const filteredGlobalSearch = React.useMemo(() => {
    const q = normalizeSearchText(globalSearchQuery);
    const base = globalSearchCategory === 'all'
      ? globalSearchItems
      : globalSearchItems.filter((it) => it.category === globalSearchCategory);

    if (!q) {
      return base.slice(0, 24);
    }

    const terms = q.split(/\s+/).filter(Boolean);
    const scored = [];
    for (let i = 0; i < base.length; i++) {
      const it = base[i];
      const titleNorm = normalizeSearchText(it.title);
      const blob = it.searchBlob || titleNorm;
      const matchesAll = terms.every((t) => blob.includes(t));
      if (!matchesAll) continue;
      let score = 1;
      if (titleNorm.startsWith(q)) score = 4;
      else if (titleNorm.includes(q)) score = 3;
      else if (blob.includes(q)) score = 2;
      scored.push({ it, score, idx: i });
    }

    scored.sort((a, b) => (b.score - a.score) || (a.idx - b.idx));
    return scored.slice(0, 40).map((s) => s.it);
  }, [globalSearchItems, globalSearchQuery, globalSearchCategory]);

  const handleOpenGlobalSearchResult = (item) => {
    if (!item) return;
    if (item.targetTab) {
      setActiveTab(item.targetTab);
    }
    if (item.targetWorkoutSubTab) {
      setWorkoutSubTab(item.targetWorkoutSubTab);
    }
    if (item.routineId) {
      setState((prev) => ({ ...prev, selectedRoutineId: item.routineId }));
    }
    if (item.targetNutritionSubTab) {
      setNutritionSubTab(item.targetNutritionSubTab);
    }
    if (item.targetTodaySubTab && typeof setTodaySubTab === 'function') {
      try {
        setTodaySubTab(item.targetTodaySubTab);
      } catch (e) {
        // ignore if subtab setter differs
      }
    }
    if (item.editNoteObj && typeof startEditingNote === 'function') {
      try {
        startEditingNote(item.editNoteObj);
      } catch (e) {
        // ignore
      }
    }
    if (item.editTodoObj && typeof startEditingTodo === 'function') {
      try {
        startEditingTodo(item.editTodoObj);
      } catch (e) {
        // ignore
      }
    }
    setGlobalSearchOpen(false);
  };

  const handleStartRoutineFromSearch = (e, routine) => {
    if (e && typeof e.stopPropagation === 'function') {
      e.stopPropagation();
    }
    if (!routine) return;
    setActiveTab('workout');
    setWorkoutSubTab('workout');
    setState((prev) => ({ ...prev, selectedRoutineId: routine.id }));
    setGlobalSearchOpen(false);
    if (typeof startActiveWorkoutSession === 'function') {
      startActiveWorkoutSession(routine);
    }
  };

  const handleEditRoutineFromSearch = (e, routine) => {
    if (e && typeof e.stopPropagation === 'function') {
      e.stopPropagation();
    }
    if (!routine) return;
    setActiveTab('workout');
    setWorkoutSubTab('workout');
    setState((prev) => ({ ...prev, selectedRoutineId: routine.id }));
    setGlobalSearchOpen(false);
    if (typeof openEditRoutineTemplate === 'function') {
      openEditRoutineTemplate(routine);
    }
  };

  const lastBackPressRef = React.useRef(0);
  const backStateRef = React.useRef({
    globalSearchOpen: false,
    foodSearchOpen: false,
    foodCreatorOpen: false,
    editingRoutineTemplateId: null,
    workoutSharePreviewLog: null,
    workoutCelebration: null,
    showNewRoutineModal: false,
    showExercisePicker: false,
    showExerciseManagerModal: false,
    editingNoteId: null,
    editingTodoId: null,
    calendarOpen: false,
    calendarEventFormOpen: false,
    gamesOpen: false,
    activeGame: null
  });

  backStateRef.current = {
    globalSearchOpen,
    foodSearchOpen,
    foodCreatorOpen,
    editingRoutineTemplateId,
    workoutSharePreviewLog,
    workoutCelebration,
    showNewRoutineModal,
    showExercisePicker,
    showExerciseManagerModal,
    editingNoteId,
    editingTodoId,
    calendarOpen,
    calendarEventFormOpen,
    gamesOpen,
    activeGame
  };

  React.useEffect(() => {
    const processBackNavigation = (e) => {
      if (e && typeof e.preventDefault === 'function') {
        e.preventDefault();
      }

      const cur = backStateRef.current;

      if (cur.foodCreatorOpen) {
        setFoodCreatorOpen(false);
        return 'closed_modal';
      }
      if (cur.foodSearchOpen) {
        setFoodSearchOpen(false);
        return 'closed_modal';
      }
      if (cur.gamesOpen) {
        if (cur.activeGame) {
          setActiveGame(null);
        } else {
          setGamesOpen(false);
        }
        return 'closed_modal';
      }
      if (cur.calendarOpen) {
        if (cur.calendarEventFormOpen) {
          setCalendarEventFormOpen(false);
        } else {
          setCalendarOpen(false);
        }
        return 'closed_modal';
      }
      if (cur.globalSearchOpen) {
        setGlobalSearchOpen(false);
        return 'closed_modal';
      }
      if (cur.editingRoutineTemplateId) {
        closeEditRoutineTemplate();
        return 'closed_modal';
      }
      if (cur.workoutSharePreviewLog) {
        setWorkoutSharePreviewLog(null);
        return 'closed_modal';
      }
      if (cur.workoutCelebration) {
        setWorkoutCelebration(null);
        return 'closed_modal';
      }
      if (cur.showNewRoutineModal) {
        setShowNewRoutineModal(false);
        return 'closed_modal';
      }
      if (cur.showExerciseManagerModal) {
        setShowExerciseManagerModal(false);
        return 'closed_modal';
      }
      if (cur.showExercisePicker) {
        setShowExercisePicker(false);
        return 'closed_modal';
      }
      if (cur.editingNoteId) {
        setEditingNoteId(null);
        return 'closed_modal';
      }
      if (cur.editingTodoId) {
        setEditingTodoId(null);
        return 'closed_modal';
      }
      if (activeSession && !activeSession.minimized) {
        setActiveSession((prev) => (prev ? { ...prev, minimized: true } : null));
        return 'closed_modal';
      }

      return 'at_root';
    };

    try {
      window.__apexpulseHandleBack = processBackNavigation;
    } catch (err) {
      // ignore
    }

    document.addEventListener('backbutton', processBackNavigation, true);
    return () => {
      document.removeEventListener('backbutton', processBackNavigation, true);
      try {
        if (window.__apexpulseHandleBack === processBackNavigation) {
          delete window.__apexpulseHandleBack;
        }
      } catch (err) {
        // ignore
      }
    };
  }, []);

  const fxAudioCtxRef = useRef(null);

  const getOrUnlockFxAudioCtx = () => {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      if (!fxAudioCtxRef.current || fxAudioCtxRef.current.state === 'closed') {
        fxAudioCtxRef.current = new AudioCtx();
      }
      if (fxAudioCtxRef.current.state === 'suspended') {
        fxAudioCtxRef.current.resume().catch(() => {});
      }
      return fxAudioCtxRef.current;
    } catch {
      return null;
    }
  };

  const playWorkoutSoundFx = (type) => {
    try {
      const ctx = getOrUnlockFxAudioCtx();
      if (!ctx) return;

      const renderNotes = () => {
        const now = ctx.currentTime + 0.01;
        const scheduleTone = (freq, startOffset, duration, gainPeak = 0.18, wave = 'triangle') => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = wave;
          osc.frequency.setValueAtTime(freq, now + startOffset);
          gain.gain.setValueAtTime(0.0001, now + startOffset);
          gain.gain.exponentialRampToValueAtTime(gainPeak, now + startOffset + 0.018);
          gain.gain.exponentialRampToValueAtTime(0.0001, now + startOffset + duration);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now + startOffset);
          osc.stop(now + startOffset + duration + 0.03);
        };

        if (type === 'start') {
          // Arranque firme de início de treino (dupla ascendente com harmônico)
          scheduleTone(523.25, 0.0, 0.16, 0.18, 'triangle');
          scheduleTone(783.99, 0.12, 0.26, 0.21, 'triangle');
          scheduleTone(1046.5, 0.12, 0.24, 0.09, 'sine');
        } else if (type === 'set_done') {
          // Confirmação curta e limpa ao marcar série como concluída
          scheduleTone(659.25, 0.0, 0.075, 0.14, 'triangle');
          scheduleTone(987.77, 0.055, 0.11, 0.16, 'sine');
        } else if (type === 'rest_tick') {
          // Pulso curto de contagem regressiva (3, 2, 1) no fim do descanso
          scheduleTone(740.0, 0.0, 0.09, 0.16, 'sine');
        } else if (type === 'rest_tick_last') {
          // Pulso levemente mais firme no "1" antes de ir para a próxima série
          scheduleTone(880.0, 0.0, 0.11, 0.19, 'triangle');
        } else if (type === 'cancel') {
          // Tom curto descendente ao encerrar/descartar sessão
          scheduleTone(587.33, 0.0, 0.13, 0.14, 'triangle');
          scheduleTone(440.0, 0.11, 0.18, 0.14, 'triangle');
        } else if (type === 'rest_end') {
          // Som distinto estilo Strong para iniciar a próxima série/exercício
          scheduleTone(1046.5, 0.0, 0.14, 0.2, 'triangle');
          scheduleTone(1318.51, 0.13, 0.26, 0.23, 'triangle');
          scheduleTone(1567.98, 0.13, 0.24, 0.09, 'sine');
        } else if (type === 'timer_end') {
          // Toque digital rítmico de 3 pulsos duplos para o Temporizador
          [0.0, 0.36, 0.72].forEach((offset) => {
            scheduleTone(987.77, offset, 0.1, 0.2, 'sine');
            scheduleTone(1318.51, offset + 0.12, 0.14, 0.22, 'triangle');
          });
        } else if (type === 'complete') {
          // Fanfarra de conquista ao encerrar/concluir o treino
          scheduleTone(523.25, 0.0, 0.16, 0.18, 'triangle');
          scheduleTone(659.25, 0.12, 0.16, 0.18, 'triangle');
          scheduleTone(783.99, 0.24, 0.18, 0.2, 'triangle');
          scheduleTone(1046.5, 0.38, 0.44, 0.24, 'triangle');
          scheduleTone(1318.51, 0.38, 0.44, 0.1, 'sine');
        }
      };

      if (ctx.state === 'suspended') {
        ctx.resume().then(renderNotes).catch(() => {});
      } else {
        renderNotes();
      }
    } catch {}
  };

  const formatDurationCompact = (totalSec) => {
    const sec = Math.max(0, Math.floor(Number(totalSec) || 0));
    const hrs = Math.floor(sec / 3600);
    const mins = Math.floor((sec % 3600) / 60);
    const remSec = sec % 60;
    if (hrs > 0) {
      return `${hrs}:${String(mins).padStart(2, '0')}:${String(remSec).padStart(2, '0')}`;
    }
    return `${mins}:${String(remSec).padStart(2, '0')}`;
  };

  const formatDurationSummary = (totalSec) => {
    const sec = Math.max(0, Math.floor(Number(totalSec) || 0));
    const hrs = Math.floor(sec / 3600);
    const mins = Math.floor((sec % 3600) / 60);
    const remSec = sec % 60;
    if (hrs > 0) return `${hrs}h ${mins}min`;
    if (mins > 0) return `${mins}min ${remSec}s`;
    return `${remSec}s`;
  };

  const startActiveWorkoutSession = (routine) => {
    if (!routine) return;
    if (activeSession && activeSession.routineId === routine.id) {
      setActiveSession((prev) => (prev ? { ...prev, minimized: false } : null));
      return;
    }
    const clonedExercises = routine.exercises.map((ex) => {
      const historyEntry = state.exerciseHistory?.[ex.name.toLowerCase()];
      const prevSets = Array.isArray(historyEntry?.sets) ? historyEntry.sets : [];
      return {
        ...ex,
        sets: ex.sets.map((s, idx) => {
          const prevSet = prevSets[idx] || prevSets[prevSets.length - 1] || null;
          return {
            ...s,
            done: false,
            previousLabel: prevSet
              ? `${prevSet.weight} kg × ${prevSet.reps}${Number(prevSet.rir) === 0 ? ' [F]' : ''}`
              : '—'
          };
        })
      };
    });

    setActiveSession({
      routineId: routine.id,
      routineName: routine.name,
      routineFocus: routine.focus || 'Treino Completo',
      startedAt: Date.now(),
      elapsedSeconds: 0,
      minimized: false,
      activeRestSetId: null,
      exercises: clonedExercises
    });
    playWorkoutSoundFx('start');
  };

  const updateSessionSetField = (exId, setId, field, value) => {
    setActiveSession((prev) => {
      if (!prev) return null;
      return {
        ...prev,
        exercises: prev.exercises.map((ex) =>
          ex.id === exId
            ? {
                ...ex,
                sets: ex.sets.map((s) =>
                  s.id === setId ? { ...s, [field]: value === '' ? '' : Number(value) || 0 } : s
                )
              }
            : ex
        )
      };
    });
  };

  const toggleSessionSetDone = (exId, setId) => {
    setActiveSession((prev) => {
      if (!prev) return null;
      let triggeredRestSetId = prev.activeRestSetId;
      let completedExerciseName = null;

      const nextExercises = prev.exercises.map((ex) => {
        if (ex.id !== exId) return ex;
        const updatedSets = ex.sets.map((s) => {
          if (s.id !== setId) return s;
          const nextDone = !s.done;
          if (nextDone) {
            playWorkoutSoundFx('set_done');
            triggeredRestSetId = setId;
            startRestCountdown(setId);
          }
          return { ...s, done: nextDone };
        });
        if (updatedSets.length > 0 && updatedSets.every((s) => s.done)) {
          completedExerciseName = ex.name;
        }
        return {
          ...ex,
          sets: updatedSets
        };
      });

      if (completedExerciseName) {
      }

      return {
        ...prev,
        activeRestSetId: triggeredRestSetId,
        exercises: nextExercises
      };
    });
  };

  const addSetToSessionExercise = (exId, type = 'SV') => {
    setActiveSession((prev) => {
      if (!prev) return null;
      return {
        ...prev,
        exercises: prev.exercises.map((ex) => {
          if (ex.id !== exId) return ex;
          const lastSet = ex.sets[ex.sets.length - 1];
          return {
            ...ex,
            sets: [
              ...ex.sets,
              {
                id: 'ss-' + Date.now() + '-' + Math.random().toString(36).slice(2, 5),
                type,
                weight: lastSet ? Number(lastSet.weight) || 0 : 20,
                reps: lastSet ? Number(lastSet.reps) || 0 : 10,
                rir: type === 'AQ' ? 3 : 0,
                done: false,
                previousLabel: lastSet?.previousLabel || '—'
              }
            ]
          };
        })
      };
    });
  };

  const cycleSessionSetType = (exId, setId) => {
    setActiveSession((prev) => {
      if (!prev) return null;
      return {
        ...prev,
        exercises: prev.exercises.map((ex) => {
          if (ex.id !== exId) return ex;
          return {
            ...ex,
            sets: ex.sets.map((s) => {
              if (s.id !== setId) return s;
              const isCurAQ = s.type === 'AQ';
              const isCurF = !isCurAQ && (s.type === 'F' || Number(s.rir) === 0);
              if (isCurAQ) {
                // AQ -> SV
                const nextRir = Number(s.rir) === 0 ? 2 : (Number(s.rir) || 2);
                return { ...s, type: 'SV', rir: nextRir };
              }
              if (!isCurF) {
                // SV -> F
                return { ...s, type: 'F', rir: 0 };
              }
              // F -> AQ
              const nextRir = Number(s.rir) === 0 ? 3 : (Number(s.rir) || 3);
              return { ...s, type: 'AQ', rir: nextRir };
            })
          };
        })
      };
    });
  };

  const removeSetFromSessionExercise = (exId, setId) => {
    setActiveSession((prev) => {
      if (!prev) return null;
      const nextRestAnchor = prev.activeRestSetId === setId ? null : prev.activeRestSetId;
      return {
        ...prev,
        activeRestSetId: nextRestAnchor,
        exercises: prev.exercises.map((ex) =>
          ex.id === exId
            ? { ...ex, sets: ex.sets.filter((s) => s.id !== setId) }
            : ex
        )
      };
    });
    setSwipedSessionSetId((prev) => (prev === setId ? null : prev));
    setRirDrafts((prev) => {
      if (!Object.prototype.hasOwnProperty.call(prev, setId)) return prev;
      const next = { ...prev };
      delete next[setId];
      return next;
    });
  };

  const cancelActiveWorkoutSession = () => {
    playWorkoutSoundFx('cancel');
    setShowSessionSetLegend(false);
    setActiveSession(null);
    triggerToast('Treino descartado');
  };

  const completeActiveWorkoutSession = () => {
    if (!activeSession) return;
    const elapsedSeconds = Math.max(1, Math.floor((Date.now() - activeSession.startedAt) / 1000));
    let totalVolumeKg = 0;
    let prsCount = 0;
    const exerciseSummaries = [];
    const skippedExercises = [];
    const prDetails = [];
    const nextHistory = { ...(state.exerciseHistory || {}) };

    activeSession.exercises.forEach((ex) => {
      const doneSets = ex.sets.filter((s) => s.done);
      const wasDone = doneSets.length > 0;
      const consideredSets = wasDone ? doneSets : ex.sets;
      const validSets = consideredSets.filter((s) => s.type !== 'AQ');
      const setsForSummary = validSets.length > 0 ? validSets : consideredSets;

      let bestSet = null;
      let bestScore = -1;

      if (wasDone) {
        doneSets.forEach((s) => {
          const w = Math.max(0, Number(s.weight) || 0);
          const r = Math.max(0, Number(s.reps) || 0);
          totalVolumeKg += w * r;
          const score = w * (1 + r / 30);
          if (score >= bestScore && (w > 0 || r > 0)) {
            bestScore = score;
            bestSet = { weight: w, reps: r, rir: clampRirValue(s.rir) };
          }
        });
      } else {
        skippedExercises.push(ex.name);
      }

      const key = ex.name.toLowerCase();
      const prevBestScore = Number(nextHistory[key]?.bestScore || 0);
      const isPR = wasDone && bestScore > 0 && prevBestScore > 0 && bestScore > prevBestScore;
      if (isPR && bestSet) {
        prsCount += 1;
        prDetails.push({
          exerciseName: ex.name,
          bestSetLabel: `${bestSet.weight} kg × ${bestSet.reps}${bestSet.rir === 0 ? ' [F]' : ` (RIR ${bestSet.rir})`}`
        });
      }

      if (wasDone) {
        nextHistory[key] = {
          bestScore: Math.max(prevBestScore, bestScore),
          sets: doneSets.map((s) => ({
            type: s.type,
            weight: Number(s.weight) || 0,
            reps: Number(s.reps) || 0,
            rir: clampRirValue(s.rir)
          }))
        };
      }

      exerciseSummaries.push({
        id: ex.id,
        name: ex.name,
        wasDone,
        setsCount: wasDone ? setsForSummary.length : 0,
        plannedSetsCount: ex.sets.length,
        bestSetLabel: bestSet
          ? `${bestSet.weight} kg × ${bestSet.reps}${bestSet.rir === 0 ? ' [F]' : ` (RIR ${bestSet.rir})`}`
          : wasDone
          ? 'Concluído'
          : 'Não feito',
        isPR
      });
    });

    const nextWorkoutNumber = (Number(state.workoutCount) || 0) + 1;
    const earnedXp = !state.workoutCompletedToday ? 200 : 50;
    const now = new Date();
    const dateLabel = now.toLocaleDateString('pt-BR', {
      weekday: 'long',
      day: '2-digit',
      month: 'long',
      year: 'numeric'
    }) + ' às ' + String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0');

    const logEntry = {
      id: 'wlog-' + Date.now(),
      workoutNumber: nextWorkoutNumber,
      routineName: activeSession.routineName,
      routineFocus: activeSession.routineFocus,
      dateLabel,
      elapsedSeconds,
      totalVolumeKg: Math.round(totalVolumeKg),
      prsCount,
      prDetails,
      skippedExercises,
      exerciseSummaries
    };

    setState((prev) => ({
      ...prev,
      workoutCompletedToday: true,
      workoutCount: nextWorkoutNumber,
      exerciseHistory: nextHistory,
      workoutLogs: [logEntry, ...(prev.workoutLogs || []).slice(0, 49)],
      routines: prev.routines.map((rt) =>
        rt.id === activeSession.routineId
          ? {
              ...rt,
              exercises: rt.exercises.map((origEx) => {
                const sessEx = activeSession.exercises.find((x) => x.id === origEx.id);
                if (!sessEx) return origEx;
                return {
                  ...origEx,
                  sets: sessEx.sets.map(({ previousLabel, ...rest }) => ({
                    ...rest,
                    weight: Number(rest.weight) || 0,
                    reps: Number(rest.reps) || 0,
                    rir: clampRirValue(rest.rir)
                  }))
                };
              })
            }
          : rt
      ),
      streak: !prev.workoutCompletedToday ? prev.streak + 1 : prev.streak,
      xp: prev.xp + earnedXp
    }));

    setRestActive(false);
    playWorkoutSoundFx('complete');
    setWorkoutCelebration({
      workoutNumber: nextWorkoutNumber,
      routineName: activeSession.routineName,
      dateLabel,
      elapsedSeconds,
      totalVolumeKg: Math.round(totalVolumeKg),
      prsCount,
      prDetails,
      skippedExercises,
      xpEarned: earnedXp,
      exerciseSummaries
    });
    setActiveSession(null);
  };

  const finishWorkout = () => {
    if (!state.workoutCompletedToday) {
      const nextWorkoutNumber = (Number(state.workoutCount) || 0) + 1;
      setState((prev) => ({
        ...prev,
        workoutCompletedToday: true,
        workoutCount: nextWorkoutNumber,
        streak: prev.streak + 1,
        xp: prev.xp + 200
      }));
      triggerToast('+200 XP • Treino concluído e ofensiva aumentada!');
    } else {
      triggerToast('Treino já registrado hoje!');
    }
  };

  const resetWorkoutChecks = () => {
    if (!activeRoutine) return;
    setState((prev) => ({
      ...prev,
      workoutCompletedToday: false,
      routines: prev.routines.map((r) =>
        r.id === activeRoutine.id
          ? {
              ...r,
              exercises: r.exercises.map((ex) => ({
                ...ex,
                sets: ex.sets.map((s) => ({ ...s, done: false }))
              }))
            }
          : r
      )
    }));
  };

  const toggleAlarm = (id) => {
    const target = (Array.isArray(state.alarms) ? state.alarms : []).find((al) => al.id === id);
    if (target && !target.enabled && /^\d{2}:\d{2}$/.test(target.time || '')) {
      const checkDate = target.scheduleMode === 'calendar' && Array.isArray(target.specificDates) && target.specificDates.length > 0
        ? target.specificDates[0]
        : getTodayKey();
      const conflict = findAlarmSlotConflict({
        dateKey: checkDate,
        timeHHMM: target.time,
        weekType: state.currentRotationWeek,
        alarmsList: state.alarms,
        todosList: state.todos,
        financesEntries: state.finances?.entries || [],
        ignoreAlarmId: id,
        ignoreLinkedTodoId: target.linkedTodoId || null
      });
      if (conflict) {
        setRedConflictCard(conflict);
        return;
      }
    }
    setState((prev) => ({
      ...prev,
      alarms: prev.alarms.map((al) => (al.id === id ? { ...al, enabled: !al.enabled } : al))
    }));
  };

  const toggleAlarmRotativeDirect = (id) => {
    setState((prev) => ({
      ...prev,
      alarms: prev.alarms.map((al) =>
        al.id === id
          ? { ...al, scheduleMode: 'weekly', rotative: !al.rotative }
          : al
      )
    }));
  };

  const toggleDateInList = (list, dateKey) => {
    return list.includes(dateKey) ? list.filter((d) => d !== dateKey) : [...list, dateKey].sort();
  };

  const startEditingAlarm = (al) => {
    setEditingAlarmId(al.id);
    setEditAlarmTime(al.time);
    setEditAlarmLabel(al.label);
    setEditAlarmMode(al.scheduleMode || 'weekly');
    setEditAlarmRotative(Boolean(al.rotative));
    setEditAlarmDates(Array.isArray(al.specificDates) ? al.specificDates : []);
  };

  const saveEditedAlarm = (alarmId) => {
    const cleanTime = editAlarmTime.trim();
    if (!/^\d{2}:\d{2}$/.test(cleanTime)) return;
    const existingAlarm = (Array.isArray(state.alarms) ? state.alarms : []).find((a) => a.id === alarmId);
    if (existingAlarm && existingAlarm.enabled) {
      const checkDate = editAlarmMode === 'calendar' && editAlarmDates.length > 0 ? editAlarmDates[0] : getTodayKey();
      const conflict = findAlarmSlotConflict({
        dateKey: checkDate,
        timeHHMM: cleanTime,
        weekType: state.currentRotationWeek,
        alarmsList: state.alarms,
        todosList: state.todos,
        financesEntries: state.finances?.entries || [],
        ignoreAlarmId: alarmId,
        ignoreLinkedTodoId: existingAlarm.linkedTodoId || null
      });
      if (conflict) {
        setRedConflictCard(conflict);
        return;
      }
    }
    setState((prev) => ({
      ...prev,
      alarms: prev.alarms.map((al) =>
        al.id === alarmId
          ? {
              ...al,
              time: cleanTime,
              label: editAlarmLabel.trim(),
              scheduleMode: editAlarmMode,
              rotative: editAlarmMode === 'calendar' ? false : editAlarmRotative,
              specificDates: editAlarmDates
            }
          : al
      )
    }));
    setEditingAlarmId(null);
    triggerToast('Alarme atualizado');
  };

  const toggleAlarmDay = (alarmId, weekType, dayIndex) => {
    setState((prev) => ({
      ...prev,
      alarms: prev.alarms.map((al) => {
        if (al.id !== alarmId) return al;
        const key = weekType === 'A' ? 'weekADays' : 'weekBDays';
        const exists = al[key].includes(dayIndex);
        const updated = exists
          ? al[key].filter((d) => d !== dayIndex)
          : [...al[key], dayIndex].sort();
        return { ...al, [key]: updated };
      })
    }));
  };

  const createNewAlarm = () => {
    const checkDate = newAlarmMode === 'calendar' && newAlarmDates.length > 0 ? newAlarmDates[0] : getTodayKey();
    const conflict = findAlarmSlotConflict({
      dateKey: checkDate,
      timeHHMM: newAlarmTime,
      weekType: state.currentRotationWeek,
      alarmsList: state.alarms,
      todosList: state.todos,
      financesEntries: state.finances?.entries || []
    });
    if (conflict) {
      setRedConflictCard(conflict);
      return;
    }
    const alarm = {
      id: 'al-' + Date.now(),
      notiId: Math.floor(10000 + Math.random() * 80000),
      label: newAlarmLabel.trim(),
      time: newAlarmTime,
      enabled: true,
      scheduleMode: newAlarmMode,
      rotative: newAlarmMode === 'calendar' ? false : newAlarmRotative,
      weekADays: newAlarmWeekA,
      weekBDays: newAlarmRotative ? newAlarmWeekB : newAlarmWeekA,
      specificDates: newAlarmMode === 'calendar' ? newAlarmDates : [],
      xpReward: 50
    };
    setState((prev) => ({ ...prev, alarms: [...prev.alarms, alarm] }));
    setNewAlarmLabel('');
    setNewAlarmDates([]);
    setShowAddAlarm(false);
    triggerToast('Alarme criado e agendado');
  };

  const deleteAlarm = (id) => {
    setState((prev) => ({
      ...prev,
      alarms: prev.alarms.filter((a) => a.id !== id)
    }));
  };

  const handleAvatarUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setState((prev) => ({
        ...prev,
        profile: { ...prev.profile, avatarUrl: reader.result }
      }));
      triggerToast('Foto de perfil salva');
    };
    reader.readAsDataURL(file);
  };

  const testNativeRing = async (al) => {
    setSoundMuted(false);
    setRingingAlarm(al);
    if (isNativeAndroid()) {
      try {
        await NativeAlarm.testRingNow({
          alarmId: al.id,
          title: al.label,
          time: al.time
        });
      } catch (e) {}
    }
  };

  const testFloatingHydrationNotification = async () => {
    openHydrationPopup('');
    if (isNativeAndroid()) {
      try {
        await NativeAlarm.showHydrationFloatingNow({
          title: 'ApexPulse • Hora de se hidratar',
          body: 'Notificação flutuante ativa: beba água e registre no app.'
        });
      } catch (e) {}
    }
  };

  const stepsPercent = Math.min(100, Math.round((state.steps / state.stepsGoal) * 100));
  const totalSets = activeRoutine
    ? activeRoutine.exercises.reduce((acc, ex) => acc + ex.sets.length, 0)
    : 0;
  const doneSets = activeRoutine
    ? activeRoutine.exercises.reduce((acc, ex) => acc + ex.sets.filter((s) => s.done).length, 0)
    : 0;

  const ringRadius = 86;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const goalSafe = Math.max(1, Number(state.waterGoal) || 2500);

  let cumulativeFraction = 0;
  const ringSegments = Array.from(todayLogs)
    .reverse()
    .map((log) => {
      const rawFrac = (Number(log.amountMl) || 0) / goalSafe;
      const clampedFrac = Math.min(rawFrac, Math.max(0, 1 - cumulativeFraction));
      const dashLen = clampedFrac * ringCircumference;
      const dashOffset = -cumulativeFraction * ringCircumference;
      cumulativeFraction += clampedFrac;
      return {
        id: log.id,
        color: log.color || '#38BDF8',
        dashArray: dashLen + ' ' + ringCircumference,
        dashOffset
      };
    });

  let cumulativeCalorieFraction = 0;
  const calorieRingSegments = Array.from(todayCalorieLogs)
    .reverse()
    .map((log) => {
      const rawFrac = (Number(log.kcal) || 0) / calorieGoalSafe;
      const clampedFrac = Math.min(rawFrac, Math.max(0, 1 - cumulativeCalorieFraction));
      const dashLen = clampedFrac * ringCircumference;
      const dashOffset = -cumulativeCalorieFraction * ringCircumference;
      cumulativeCalorieFraction += clampedFrac;
      return {
        id: log.id,
        color: log.color || '#FB923C',
        dashArray: dashLen + ' ' + ringCircumference,
        dashOffset
      };
    });

  const visiblePresets = onlyFavorites
    ? state.drinkPresets.filter((p) => p.favorite)
    : state.drinkPresets;

  const visibleMealPresets = onlyFavoriteMeals
    ? state.mealPresets.filter((p) => p.favorite)
    : state.mealPresets;

  const reminderSummaryText =
    state.hydrationReminder.mode === 'customTimes'
      ? `${(state.hydrationReminder.customTimes || []).length} horários fixos`
      : `${state.hydrationReminder.startTime} — ${formatIntervalLabel(state.hydrationReminder.intervalMinutes)} — ${state.hydrationReminder.endTime}`;

  const activeAmbientObj =
    AMBIENT_SOUNDS.find((s) => s.id === state.ambientSound?.soundId) || AMBIENT_SOUNDS[0];

  const activePhaseObj =
    CALORIE_PHASES.find((p) => p.id === state.caloriePhase) || CALORIE_PHASES[1];

  const activeWorkoutFreqObj =
    WORKOUT_FREQUENCY_OPTIONS.find((w) => w.id === state.workoutFreq) ||
    WORKOUT_FREQUENCY_OPTIONS[1];
  const activeCardioFreqObj =
    CARDIO_FREQUENCY_OPTIONS.find((c) => c.id === state.cardioFreq) ||
    CARDIO_FREQUENCY_OPTIONS[0];
  const activeMetabolismObj =
    METABOLISM_RATE_OPTIONS.find((m) => m.id === state.metabolismRate) ||
    METABOLISM_RATE_OPTIONS[1];

  const renderPhaseTargetsAndActivityBlock = () => (
    <div className="space-y-2.5">
<div className="flex items-center justify-between gap-2.5 pt-0.5">
        <button
          type="button"
          onClick={() => setShowActivityCalibrator(!showActivityCalibrator)}
          className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-zinc-900 border border-zinc-800 text-zinc-300 flex items-center gap-1 min-w-0"
        >
          <SlidersHorizontal className="w-3 h-3 text-orange-400 shrink-0" />
          <span className="truncate">
            Metabolismo e atividade
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            if (editingPhaseTargets) {
              saveCustomPhaseTargetsDrafts();
            } else {
              openPhaseEditor();
            }
          }}
          className={'text-[11px] font-bold px-2.5 py-1 rounded-full border flex items-center gap-1 shrink-0 ' + (
            editingPhaseTargets
              ? 'bg-emerald-500 text-zinc-950 border-emerald-400'
              : 'bg-zinc-900 text-orange-300 border-zinc-800'
          )}
        >
          <Pencil className="w-3 h-3" />
          <span>{editingPhaseTargets ? 'Salvar médias' : 'Editar médias'}</span>
        </button>
      </div>

      {/* Edição direta dos valores médios de Cutting, Manutenção e Bulking */}
      {editingPhaseTargets && (
        <div className="bg-zinc-950 border border-orange-500/40 rounded-2xl p-3 space-y-2.5">
          <span className="text-[10px] font-semibold text-zinc-400 block">
            Editar valores de Cutting, Manutenção e Bulking (kcal):
          </span>
          <div className="grid grid-cols-3 gap-1.5">
            <div>
              <span className="text-[10px] font-bold text-sky-300 block mb-1">Cutting</span>
              <input
                type="text"
                inputMode="numeric"
                maxLength={4} value={cuttingTargetDraft}
                onChange={(e) => setCuttingTargetDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') saveCustomPhaseTargetsDrafts();
                }}
                className="w-full bg-zinc-900 border border-zinc-800 focus:border-sky-400 rounded-xl px-2 py-1.5 text-xs font-bold tabular-nums text-zinc-100 focus:outline-none"
              />
            </div>

            <div>
              <span className="text-[10px] font-bold text-emerald-300 block mb-1">Manutenção</span>
              <input
                type="text"
                inputMode="numeric"
                maxLength={4} value={maintenanceTargetDraft}
                onChange={(e) => setMaintenanceTargetDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') saveCustomPhaseTargetsDrafts();
                }}
                className="w-full bg-zinc-900 border border-zinc-800 focus:border-emerald-400 rounded-xl px-2 py-1.5 text-xs font-bold tabular-nums text-zinc-100 focus:outline-none"
              />
            </div>

            <div>
              <span className="text-[10px] font-bold text-orange-300 block mb-1">Bulking</span>
              <input
                type="text"
                inputMode="numeric"
                maxLength={4} value={bulkingTargetDraft}
                onChange={(e) => setBulkingTargetDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') saveCustomPhaseTargetsDrafts();
                }}
                className="w-full bg-zinc-900 border border-zinc-800 focus:border-orange-400 rounded-xl px-2 py-1.5 text-xs font-bold tabular-nums text-zinc-100 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => {
                setCuttingTargetDraft(String(state.phaseCalorieTargets.cutting));
                setMaintenanceTargetDraft(String(state.phaseCalorieTargets.maintenance));
                setBulkingTargetDraft(String(state.phaseCalorieTargets.bulking));
                setEditingPhaseTargets(false);
              }}
              className="text-[11px] text-zinc-400 hover:text-zinc-200 px-2 py-1"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={saveCustomPhaseTargetsDrafts}
              className="px-3.5 py-1.5 rounded-xl bg-emerald-500 text-zinc-950 font-bold text-xs"
            >
              Salvar valores
            </button>
          </div>
        </div>
      )}

      {/* Calibrador de ritmo metabólico, frequência de treino e cárdio */}
      {showActivityCalibrator && (
        <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-3 space-y-3">
          <div>
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <span className="text-[10px] font-semibold text-zinc-400">
                Como você considera seu metabolismo?
              </span>
              <button
                type="button"
                onClick={() => setShowMetabolismHelp((prev) => !prev)}
                title="Entender perfis de metabolismo"
                aria-label="Entender perfis de metabolismo"
                className="p-1 rounded-lg text-zinc-400 hover:text-sky-300 hover:bg-zinc-900 transition shrink-0"
              >
                <HelpCircle className="w-3.5 h-3.5" />
              </button>
            </div>
            {showMetabolismHelp && (
              <div className="mb-2 p-2.5 rounded-xl bg-zinc-900/90 border border-zinc-800 text-[10px] text-zinc-300 space-y-1.5 leading-snug">
                <p>
                  <strong className="text-zinc-100">Lento:</strong> Facilidade em ganhar peso mesmo com porções moderadas, mais dificuldade para reduzir gordura e pouca sensação de calor após comer.
                </p>
                <p>
                  <strong className="text-zinc-100">Normal:</strong> Peso estável mantendo alimentação equilibrada e rotina regular, com resposta previsível ao ajustar calorias.
                </p>
                <p>
                  <strong className="text-zinc-100">Acelerado:</strong> Dificuldade em ganhar peso mesmo comendo bem, maior movimentação natural no dia e fome com mais frequência.
                </p>
              </div>
            )}
            <div className="grid grid-cols-3 gap-1.5">
              {METABOLISM_RATE_OPTIONS.map((opt) => {
                const selected = state.metabolismRate === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => updateActivityAndMetabolism({ metabolismRate: opt.id })}
                    className={'p-2 rounded-xl border text-center transition ' + (
                      selected
                        ? 'bg-sky-500/15 border-sky-500/50 text-zinc-100'
                        : 'bg-zinc-900 border-zinc-800 text-zinc-400'
                    )}
                  >
                    <span className="text-[11px] font-bold block text-zinc-100">{opt.label}</span>
                    <span className="text-[9px] text-zinc-400 block mt-0.5">{opt.desc}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <span className="text-[10px] font-semibold text-zinc-400 block mb-1.5">
              Frequência de treino:
            </span>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-1.5">
              {WORKOUT_FREQUENCY_OPTIONS.map((opt) => {
                const selected = state.workoutFreq === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => updateActivityAndMetabolism({ workoutFreq: opt.id })}
                    className={'p-2 rounded-xl border text-left transition ' + (
                      selected
                        ? 'bg-emerald-500/15 border-emerald-500/45 text-zinc-100'
                        : 'bg-zinc-900 border-zinc-800 text-zinc-400'
                    )}
                  >
                    <span className="text-[11px] font-bold block text-zinc-100">{opt.label}</span>
                    <span className="text-[9px] text-zinc-400 block">{opt.desc}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <span className="text-[10px] font-semibold text-zinc-400 block mb-1.5">
              Cárdio semanal:
            </span>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-1.5">
              {CARDIO_FREQUENCY_OPTIONS.map((opt) => {
                const selected = state.cardioFreq === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => updateActivityAndMetabolism({ cardioFreq: opt.id })}
                    className={'p-2 rounded-xl border text-left transition ' + (
                      selected
                        ? 'bg-orange-500/15 border-orange-500/45 text-zinc-100'
                        : 'bg-zinc-900 border-zinc-800 text-zinc-400'
                    )}
                  >
                    <span className="text-[11px] font-bold block text-zinc-100">{opt.label}</span>
                    <span className="text-[9px] text-zinc-400 block">{opt.desc}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="pt-1.5 border-t border-zinc-800/70 space-y-2">
            <span className="text-[10px] text-zinc-500 block">
              {state.profile.weight}kg • {state.profile.height}cm • {state.profile.age} anos • Cárdio: {activeCardioFreqObj.label}
            </span>

            <div className="flex items-center justify-start gap-2">
              <button
                type="button"
                onClick={resetPhaseOverridesToFormula}
                className="px-3 py-1 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-orange-500/30 text-[11px] font-semibold text-orange-300 transition"
              >
                Recalcular
              </button>

              <button
                type="button"
                onClick={() => setShowActivityCalibrator(false)}
                className="px-3 py-1 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-[11px] font-semibold text-zinc-300 transition"
              >
                Ocultar
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-3 gap-1.5">
        {CALORIE_PHASES.map((phase) => {
          const selected = state.caloriePhase === phase.id;
          const phaseKcal = state.phaseCalorieTargets[phase.id];
          return (
            <button
              key={phase.id}
              type="button"
              onClick={() => selectCaloriePhase(phase.id)}
              className={'p-2 rounded-2xl border text-center transition ' + (
                selected
                  ? phase.activeBtnClass
                  : 'bg-zinc-900 border-zinc-800 text-zinc-300 hover:border-zinc-700'
              )}
            >
              <span className="text-[10px] font-bold block">{phase.label}</span>
              <span className={'text-xs font-extrabold tabular-nums block mt-0.5 ' + (selected ? 'text-zinc-950' : 'text-zinc-100')}>
                {Number(phaseKcal).toLocaleString('pt-BR')}
              </span>
              <span className={'text-[9px] block ' + (selected ? 'text-zinc-900 font-semibold' : 'text-zinc-500')}>
                {phase.shortDesc}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );

  const previewOnboardingWeight = clampWeightKg(parseFloat(String(onboardingWeight || '').replace(',', '.')), 68);
  const previewOnboardingHeight = clampHeightCm(parseFloat(String(onboardingHeight || '').replace(',', '.')), 171);
  const previewOnboardingAge = clampAge(parseInt(String(onboardingAge || ''), 10));
  const previewHeightM = previewOnboardingHeight / 100;
  const previewOnboardingBmi = (previewOnboardingWeight / (previewHeightM * previewHeightM)).toFixed(1);
  const previewOnboardingTargets = computeCalculatedPhaseTargets({
    weightKg: previewOnboardingWeight,
    heightCm: previewOnboardingHeight,
    age: previewOnboardingAge,
    workoutFreq: onboardingWorkoutFreq,
    cardioFreq: onboardingCardioFreq,
    metabolismRate: onboardingMetabolism
  });

  return (
    <div className={'min-h-screen text-zinc-100 pb-28 max-w-md md:max-w-2xl lg:max-w-4xl mx-auto relative border-x border-zinc-900 select-none transition-colors ' + (nightMode ? 'bg-[#09090B]' : 'bg-[#12151C]')}>
      {!state.onboardingCompleted && (
        <div className="fixed inset-0 z-50 bg-[#09090B] overflow-y-auto px-4 py-6">
          <div className="max-w-md mx-auto min-h-full flex flex-col justify-between gap-4">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-400 block">
                    ApexPulse • Etapa {onboardingStep} de 2
                  </span>
                  <h1 className="text-xl font-extrabold text-zinc-100 mt-0.5">
                    {onboardingStep === 1 ? 'Seus dados corporais' : 'Rotina e metabolismo'}
                  </h1>
                </div>

                <button
                  type="button"
                  onClick={handleSkipOnboarding}
                  className="px-3 py-1.5 rounded-xl bg-zinc-900 border border-zinc-800 text-xs font-semibold text-zinc-400 hover:text-zinc-200 transition"
                >
                  Pular
                </button>
              </div>

              <div className="grid grid-cols-2 gap-1.5">
                <div className={'h-1.5 rounded-full transition-colors ' + (onboardingStep >= 1 ? 'bg-emerald-400' : 'bg-zinc-800')} />
                <div className={'h-1.5 rounded-full transition-colors ' + (onboardingStep >= 2 ? 'bg-emerald-400' : 'bg-zinc-800')} />
              </div>

              <p className="text-xs text-zinc-400">
                {onboardingStep === 1
                  ? 'Informe altura, idade e peso para calcularmos seu IMC. Se pular, você poderá ajustar tudo depois pelo Perfil.'
                  : 'Defina seu metabolismo, nível de atividade física e cárdio para calcular suas metas diárias.'}
              </p>

              {onboardingStep === 1 ? (
                <section className="bg-zinc-900/75 border border-zinc-800 rounded-3xl p-4 space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-zinc-200">Cálculo de IMC</span>
                    <span className="text-xs font-extrabold tabular-nums px-2.5 py-1 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300">
                      IMC {previewOnboardingBmi}
                    </span>
                  </div>

                  <div className="space-y-3">
                    <div>
                      <label className="text-[11px] font-bold uppercase tracking-wider text-zinc-400 block mb-1">
                        Altura (cm)
                      </label>
                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={3}
                        value={onboardingHeight}
                        onChange={(e) => setOnboardingHeight(sanitizeIntMax(e.target.value, 250, 3))}
                        placeholder="Ex: 171"
                        className="w-full bg-zinc-950 border border-zinc-800 rounded-2xl px-3.5 py-3 text-sm font-bold text-zinc-100 tabular-nums focus:outline-none focus:border-emerald-500/50"
                      />
                    </div>

                    <div>
                      <label className="text-[11px] font-bold uppercase tracking-wider text-zinc-400 block mb-1">
                        Idade (anos)
                      </label>
                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={3}
                        value={onboardingAge}
                        onChange={(e) => setOnboardingAge(sanitizeIntMax(e.target.value, 120, 3))}
                        placeholder="Ex: 21"
                        className="w-full bg-zinc-950 border border-zinc-800 rounded-2xl px-3.5 py-3 text-sm font-bold text-zinc-100 tabular-nums focus:outline-none focus:border-emerald-500/50"
                      />
                    </div>

                    <div>
                      <label className="text-[11px] font-bold uppercase tracking-wider text-zinc-400 block mb-1">
                        Peso (kg)
                      </label>
                      <input
                        type="text"
                        inputMode="decimal"
                        maxLength={5}
                        value={onboardingWeight}
                        onChange={(e) => setOnboardingWeight(sanitizeDecimalMax(e.target.value, 300, 3, 1))}
                        placeholder="Ex: 68.0"
                        className="w-full bg-zinc-950 border border-zinc-800 rounded-2xl px-3.5 py-3 text-sm font-bold text-zinc-100 tabular-nums focus:outline-none focus:border-emerald-500/50"
                      />
                    </div>
                  </div>
                </section>
              ) : (
                <div className="space-y-3">
                  <section className="bg-zinc-900/75 border border-zinc-800 rounded-3xl p-4 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-zinc-200 block">Metabolismo</span>
                      <button
                        type="button"
                        onClick={() => setShowMetabolismHelp((prev) => !prev)}
                        title="Entender perfis de metabolismo"
                        aria-label="Entender perfis de metabolismo"
                        className="p-1 rounded-lg text-zinc-400 hover:text-sky-300 hover:bg-zinc-900 transition shrink-0"
                      >
                        <HelpCircle className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    {showMetabolismHelp && (
                      <div className="mb-1 p-2.5 rounded-xl bg-zinc-950/90 border border-zinc-800 text-[10px] text-zinc-300 space-y-1.5 leading-snug">
                        <p>
                          <strong className="text-zinc-100">Lento:</strong> Facilidade em ganhar peso mesmo com porções moderadas, mais dificuldade para reduzir gordura e pouca sensação de calor após comer.
                        </p>
                        <p>
                          <strong className="text-zinc-100">Normal:</strong> Peso estável mantendo alimentação equilibrada e rotina regular, com resposta previsível ao ajustar calorias.
                        </p>
                        <p>
                          <strong className="text-zinc-100">Acelerado:</strong> Dificuldade em ganhar peso mesmo comendo bem, maior movimentação natural no dia e fome com mais frequência.
                        </p>
                      </div>
                    )}
                    <div className="grid grid-cols-3 gap-1.5">
                      {METABOLISM_RATE_OPTIONS.map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => setOnboardingMetabolism(m.id)}
                          className={'py-2.5 px-2 rounded-2xl border text-xs font-bold transition ' + (
                            onboardingMetabolism === m.id
                              ? 'bg-emerald-400 text-zinc-950 border-emerald-300'
                              : 'bg-zinc-950/80 border-zinc-800 text-zinc-300'
                          )}
                        >
                          {m.label}
                        </button>
                      ))}
                    </div>
                  </section>

                  <section className="bg-zinc-900/75 border border-zinc-800 rounded-3xl p-4 space-y-2">
                    <span className="text-xs font-bold text-zinc-200 block">Nível de atividade física</span>
                    <div className="grid grid-cols-2 gap-1.5">
                      {WORKOUT_FREQUENCY_OPTIONS.map((w) => (
                        <button
                          key={w.id}
                          type="button"
                          onClick={() => setOnboardingWorkoutFreq(w.id)}
                          className={'py-2.5 px-3 rounded-2xl border text-xs font-bold text-left transition ' + (
                            onboardingWorkoutFreq === w.id
                              ? 'bg-emerald-400 text-zinc-950 border-emerald-300'
                              : 'bg-zinc-950/80 border-zinc-800 text-zinc-300'
                          )}
                        >
                          {w.label}
                        </button>
                      ))}
                    </div>
                  </section>

                  <section className="bg-zinc-900/75 border border-zinc-800 rounded-3xl p-4 space-y-2">
                    <span className="text-xs font-bold text-zinc-200 block">Cárdio</span>
                    <div className="grid grid-cols-2 gap-1.5">
                      {CARDIO_FREQUENCY_OPTIONS.map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => setOnboardingCardioFreq(c.id)}
                          className={'py-2.5 px-3 rounded-2xl border text-xs font-bold text-left transition ' + (
                            onboardingCardioFreq === c.id
                              ? 'bg-emerald-400 text-zinc-950 border-emerald-300'
                              : 'bg-zinc-950/80 border-zinc-800 text-zinc-300'
                          )}
                        >
                          {c.label}
                        </button>
                      ))}
                    </div>
                  </section>

                  <div className="bg-zinc-950/80 border border-zinc-800/80 rounded-2xl px-4 py-2.5 flex items-center justify-between text-xs tabular-nums">
                    <span className="text-zinc-400">Meta estimada (Manutenção)</span>
                    <strong className="text-emerald-300 font-extrabold">
                      {Number(previewOnboardingTargets.maintenance || 0).toLocaleString('pt-BR')} kcal
                    </strong>
                  </div>
                </div>
              )}
            </div>

            <div className="pt-2">
              {onboardingStep === 1 ? (
                <button
                  type="button"
                  onClick={() => setOnboardingStep(2)}
                  className="w-full py-3.5 rounded-2xl bg-emerald-400 hover:bg-emerald-300 text-zinc-950 font-extrabold text-sm transition active:scale-[0.99]"
                >
                  Avançar (1/2)
                </button>
              ) : (
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setOnboardingStep(1)}
                    className="py-3.5 rounded-2xl bg-zinc-900 border border-zinc-800 text-zinc-200 font-bold text-sm transition"
                  >
                    Voltar
                  </button>
                  <button
                    type="button"
                    onClick={handleCompleteOnboarding}
                    className="col-span-2 py-3.5 rounded-2xl bg-emerald-400 hover:bg-emerald-300 text-zinc-950 font-extrabold text-sm transition active:scale-[0.99]"
                  >
                    Concluir (2/2)
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
      {toast && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 bg-zinc-900/95 border border-emerald-500/40 text-emerald-300 px-4 py-2.5 rounded-full shadow-2xl flex items-center gap-2 text-xs font-medium backdrop-blur-md">
          <Sparkles className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      

      {ringingAlarm && (() => {
        const rawAlarmId = String(ringingAlarm.id || '');
        const inferredTodoId = ringingAlarm.linkedTodoId
          || (rawAlarmId.startsWith('alarm-todo-') ? rawAlarmId.replace(/^alarm-todo-/, '') : null)
          || (rawAlarmId.startsWith('al_todo_') ? rawAlarmId.replace(/^al_todo_/, '') : null);
        const cleanRingLabel = String(ringingAlarm.label || '').split(' — Fazer:')[0].trim();
        const linkedTodo = inferredTodoId
          ? (Array.isArray(state.todos) ? state.todos : []).find((t) => t.id === inferredTodoId)
          : (Array.isArray(state.todos)
              ? state.todos.find((t) => !t.completed && t.alarmEnabled && t.dueTime === ringingAlarm.time && cleanRingLabel && String(t.title || '').trim() === cleanRingLabel)
              : null);
        const linkedFinance = ringingAlarm.linkedFinanceId
          ? (Array.isArray(state.finances?.entries) ? state.finances.entries : []).find((en) => en.id === ringingAlarm.linkedFinanceId)
          : null;
        const hasAnySubtasks = (Array.isArray(linkedTodo?.subtasks) && linkedTodo.subtasks.length > 0)
          || (Array.isArray(ringingAlarm.taskSubtasks) && ringingAlarm.taskSubtasks.length > 0);
        const isTaskMode = Boolean(ringingAlarm.isTaskAlarm || inferredTodoId || linkedTodo || hasAnySubtasks);
        const isFinanceMode = Boolean(ringingAlarm.isFinanceAlarm || ringingAlarm.linkedFinanceId || linkedFinance);
        const finCatId = linkedFinance?.expenseType || ringingAlarm.financeCategory || 'essencial';
        const finCatObj = FINANCE_EXPENSE_TYPES.find((t) => t.id === finCatId) || FINANCE_EXPENSE_TYPES[0];
        const prioId = linkedTodo?.priority || ringingAlarm.taskPriority || 'medium';
        const prioVisual = {
          high: {
            label: 'Prioridade Alta',
            badge: 'bg-red-500/20 text-red-300 border-red-500/45'
          },
          medium: {
            label: 'Prioridade Média',
            badge: 'bg-amber-500/20 text-amber-300 border-amber-500/45'
          },
          low: {
            label: 'Prioridade Baixa',
            badge: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/45'
          }
        }[prioId] || {
          label: 'Prioridade Média',
          badge: 'bg-amber-500/20 text-amber-300 border-amber-500/45'
        };

        const alarmSubs = Array.isArray(linkedTodo?.subtasks) && linkedTodo.subtasks.length > 0
          ? linkedTodo.subtasks
          : (Array.isArray(ringingAlarm.taskSubtasks) ? ringingAlarm.taskSubtasks : []);

        const toggleRingingSubtask = (subId) => {
          setRingingAlarm((prev) => {
            if (!prev) return prev;
            const currentSubs = Array.isArray(prev.taskSubtasks) ? prev.taskSubtasks : [];
            return {
              ...prev,
              taskSubtasks: currentSubs.map((s) => (s.id === subId ? { ...s, done: !s.done } : s))
            };
          });
          const targetTodoId = linkedTodo?.id || ringingAlarm?.linkedTodoId || ringingAlarm?.todoId;
          if (targetTodoId) {
            setState((prev) => ({
              ...prev,
              todos: (Array.isArray(prev.todos) ? prev.todos : []).map((td) => {
                if (td.id !== targetTodoId) return td;
                const subs = Array.isArray(td.subtasks) ? td.subtasks : [];
                return {
                  ...td,
                  subtasks: subs.map((s) => (s.id === subId ? { ...s, done: !s.done } : s))
                };
              })
            }));
          }
        };

        return (
          <div className="fixed inset-0 z-50 bg-black/95 backdrop-blur-xl flex flex-col items-center justify-center p-6 text-center overflow-y-auto">
            {isFinanceMode ? (
              <>
                <div className={'w-20 h-20 rounded-3xl border flex items-center justify-center mb-3 ' + finCatObj.badge}>
                  <FinanceCategoryIcon categoryId={finCatId} className="w-10 h-10" />
                </div>
                <span className={'text-xs font-extrabold uppercase tracking-wider px-3 py-1 rounded-full border mb-2 ' + finCatObj.badge}>
                  Finanças • {finCatObj.label}
                </span>
              </>
            ) : isTaskMode ? (
              <>
                <div className="mb-3 flex items-center justify-center">
                  <PriorityEmblemIcon priority={prioId} size={76} />
                </div>
                <span className={'text-xs font-extrabold uppercase tracking-wider px-3 py-1 rounded-full border mb-2 ' + prioVisual.badge}>
                  {prioVisual.label}
                </span>
              </>
            ) : (
              <>
                <div className="w-24 h-24 rounded-full bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center mb-6 animate-bounce">
                  <BellRing className="w-12 h-12 text-emerald-400" />
                </div>
                <span className="text-xs font-bold uppercase tracking-widest text-emerald-400 mb-2">
                  SEMANA {state.currentRotationWeek}
                </span>
              </>
            )}

            <h2 className="text-5xl font-bold tabular-nums tracking-tight mb-3">
              {ringingAlarm.time}
            </h2>
            {isFinanceMode ? (
              <div className="w-full max-w-xs bg-zinc-900/95 border border-zinc-800 rounded-2xl p-4 mb-5 text-center space-y-1.5">
                <p className="text-zinc-100 font-bold text-base leading-snug">
                  {linkedFinance?.title || ringingAlarm.label}
                </p>
                {linkedFinance && (
                  <p className="text-xl font-extrabold tabular-nums text-emerald-300">
                    {formatBRL(linkedFinance.amount)}
                  </p>
                )}
                {linkedFinance?.dueDate && (
                  <p className="text-xs text-zinc-400 tabular-nums">
                    Vencimento: {linkedFinance.dueDate.split('-').reverse().join('/')}
                  </p>
                )}
              </div>
            ) : (
              ringingAlarm.label && (
                <p className="text-zinc-200 font-semibold text-base mb-4 max-w-xs">
                  {String(ringingAlarm.label).split(' — Fazer:')[0]}
                </p>
              )
            )}

            {isTaskMode && alarmSubs.length > 0 && (
              <div className="w-full max-w-xs bg-zinc-900/90 border border-zinc-800 rounded-2xl p-3.5 mb-5 text-left space-y-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 block">
                  Marcar o que já foi feito
                </span>
                {alarmSubs.map((sub) => (
                  <button
                    key={sub.id}
                    type="button"
                    onClick={() => toggleRingingSubtask(sub.id)}
                    className="w-full flex items-center gap-2.5 py-1 text-left"
                  >
                    <span className={'w-4 h-4 rounded border flex items-center justify-center shrink-0 transition ' + (
                      sub.done
                        ? 'bg-emerald-400 border-emerald-300 text-zinc-950'
                        : 'border-zinc-600 bg-zinc-950 text-transparent'
                    )}>
                      <Check className="w-3 h-3" />
                    </span>
                    <span className={'text-xs font-medium ' + (sub.done ? 'line-through text-zinc-500' : 'text-zinc-200')}>
                      {sub.text}
                    </span>
                  </button>
                ))}
              </div>
            )}

            <button
              onClick={() => applyMuteState(!soundMuted)}
              className="mb-5 px-4 py-2.5 rounded-xl bg-zinc-900 border border-zinc-800 text-xs font-semibold text-zinc-200 flex items-center gap-2 active:scale-95"
            >
              {soundMuted ? (
                <>
                  <VolumeX className="w-4 h-4 text-rose-400" />
                  <span>Som silenciado (toque para ativar)</span>
                </>
              ) : (
                <>
                  <Volume2 className="w-4 h-4 text-emerald-400" />
                  <span>Toque ativo (toque para silenciar)</span>
                </>
              )}
            </button>

            <button
              onClick={async () => {
                const sig = `${ringingAlarm.id || 'native'}|${ringingAlarm.time || ''}|${ringingAlarm.label || ''}`;
                setDismissedAlarmKey(sig);
                await dismissAlarmCompletely();
                if (isFinanceMode && linkedFinance) {
                  setState((prev) => {
                    const curFin = prev.finances || { totalBalance: 0, entries: [] };
                    return {
                      ...prev,
                      finances: {
                        ...curFin,
                        entries: (curFin.entries || []).map((en) =>
                          en.id === linkedFinance.id ? { ...en, paid: true, alarmEnabled: false } : en
                        )
                      }
                    };
                  });
                  triggerToast('Despesa marcada como PAGA');
                } else if (isTaskMode && linkedTodo && !linkedTodo.completed) {
                  handleToggleTodo(linkedTodo.id);
                } else {
                  addXp(ringingAlarm.xpReward || 50, isTaskMode ? 'Tarefa concluída' : 'Despertar pontual');
                }
                setRingingAlarm(null);
              }}
              className="w-full max-w-xs py-4 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-bold text-base transition active:scale-95"
            >
              {isFinanceMode
                ? 'PAGO'
                : isTaskMode
                  ? 'Tarefa concluída'
                  : `Confirmar Despertar (+${ringingAlarm.xpReward || 50} XP)`}
            </button>
            {isFinanceMode && (
              <button
                type="button"
                onClick={async () => {
                  const sig = `${ringingAlarm.id || 'native'}|${ringingAlarm.time || ''}|${ringingAlarm.label || ''}`;
                  setDismissedAlarmKey(sig);
                  await dismissAlarmCompletely();
                  if (linkedFinance) {
                    const snoozeDate = new Date(Date.now() + 30 * 60 * 1000);
                    const nextHH = String(snoozeDate.getHours()).padStart(2, '0');
                    const nextMM = String(snoozeDate.getMinutes()).padStart(2, '0');
                    const nextTimeStr = `${nextHH}:${nextMM}`;
                    setState((prev) => {
                      const curFin = prev.finances || { totalBalance: 0, entries: [] };
                      return {
                        ...prev,
                        finances: {
                          ...curFin,
                          entries: (curFin.entries || []).map((en) =>
                            en.id === linkedFinance.id
                              ? { ...en, alarmEnabled: true, alarmTime: nextTimeStr, paid: false }
                              : en
                          )
                        }
                      };
                    });
                    triggerToast(`Alarme adiado por 30 min (${nextTimeStr})`);
                  }
                  setRingingAlarm(null);
                }}
                className="w-full max-w-xs mt-3 py-4 rounded-2xl bg-zinc-900 hover:bg-zinc-800 border-2 border-amber-500/70 text-zinc-100 font-bold text-base transition active:scale-95"
              >
                Adiar 30 minutos
              </button>
            )}
          </div>
        );
      })()}

      {editingRoutineTemplateId && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-end sm:items-center justify-center p-3 overflow-y-auto">
          <div className="w-full max-w-md bg-zinc-950 border border-zinc-800 rounded-3xl p-4 space-y-4 max-h-[90vh] overflow-y-auto shadow-2xl">
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-zinc-800">
              <div>
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-400 block">
                  Editor de Ficha
                </span>
                <h3 className="text-base font-extrabold text-zinc-100">Editar ficha de treino</h3>
              </div>
              <button
                type="button"
                onClick={closeEditRoutineTemplate}
                className="p-2 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-zinc-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2.5">
              <div>
                <label className="text-[11px] font-bold text-zinc-400 block mb-1">
                  Nome da ficha
                </label>
                <input
                  type="text"
                  maxLength={30} value={editTemplateName}
                  onChange={(e) => setEditTemplateName(e.target.value)}
                  placeholder="Ex: Full Body A, Push, Upper..."
                  className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-zinc-100 focus:outline-none focus:border-emerald-500/50"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold text-zinc-400 block mb-1">
                  Foco / Descrição
                </label>
                <input
                  type="text"
                  maxLength={40} value={editTemplateFocus}
                  onChange={(e) => setEditTemplateFocus(e.target.value)}
                  placeholder="Ex: Corpo todo • Heavy Duty"
                  className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-zinc-100 focus:outline-none focus:border-emerald-500/50"
                />
              </div>
            </div>

            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-zinc-200">
                  Exercícios do template ({editTemplateExercises.length})
                </span>
              </div>

              {editTemplateExercises.length === 0 ? (
                <p className="text-xs text-zinc-500 bg-zinc-900/60 border border-zinc-800/80 rounded-2xl p-3">
                  Nenhum exercício na ficha ainda. Adicione exercícios abaixo.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {editTemplateExercises.map((ex, idx) => (
                    <div
                      key={ex.id}
                      className="bg-zinc-900/90 border border-zinc-800 rounded-2xl p-3 space-y-2.5"
                    >
                      <div className="flex items-center gap-1.5">
                        <input
                          type="text"
                          maxLength={35} value={ex.name}
                          onChange={(e) =>
                            updateEditTemplateExerciseField(ex.id, 'name', e.target.value)
                          }
                          placeholder="Nome do exercício"
                          className="flex-1 min-w-0 bg-zinc-950 border border-zinc-800 rounded-lg px-2.5 py-1.5 text-xs font-bold text-zinc-100"
                        />
                        <input
                          type="text"
                          maxLength={25} value={ex.muscle}
                          onChange={(e) =>
                            updateEditTemplateExerciseField(ex.id, 'muscle', e.target.value)
                          }
                          placeholder="Grupo"
                          className="w-20 bg-zinc-950 border border-zinc-800 rounded-lg px-2 py-1.5 text-[11px] text-zinc-300"
                        />
                        <button
                          type="button"
                          onClick={() => moveEditTemplateExercise(idx, -1)}
                          disabled={idx === 0}
                          title="Mover para cima"
                          className="p-1.5 rounded-lg bg-zinc-950 border border-zinc-800 text-zinc-400 hover:text-zinc-200 disabled:opacity-30"
                        >
                          <ChevronLeft className="w-3.5 h-3.5 rotate-90" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveEditTemplateExercise(idx, 1)}
                          disabled={idx === editTemplateExercises.length - 1}
                          title="Mover para baixo"
                          className="p-1.5 rounded-lg bg-zinc-950 border border-zinc-800 text-zinc-400 hover:text-zinc-200 disabled:opacity-30"
                        >
                          <ChevronRight className="w-3.5 h-3.5 rotate-90" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeEditTemplateExercise(ex.id)}
                          title="Remover exercício"
                          className="p-1.5 rounded-lg bg-zinc-950 border border-zinc-800 text-zinc-500 hover:text-rose-400"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="space-y-1.5">
                        {ex.sets.map((s) => (
                          <div
                            key={s.id}
                            className="flex items-center gap-1.5 text-[11px] bg-zinc-950/90 border border-zinc-800/80 rounded-xl px-2 py-1.5"
                          >
                            <button
                              type="button"
                              onClick={() =>
                                updateEditTemplateSetField(
                                  ex.id,
                                  s.id,
                                  'type',
                                  s.type === 'AQ' ? 'SV' : 'AQ'
                                )
                              }
                              className={
                                'px-2 py-0.5 rounded-md font-extrabold text-[10px] ' +
                                (s.type === 'AQ'
                                  ? 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                                  : 'bg-indigo-500/15 text-indigo-300 border border-indigo-500/30')
                              }
                            >
                              {s.type}
                            </button>
                            <input
                              type="number"
                              min="0" max="999.9" value={s.weight}
                              onChange={(e) =>
                                updateEditTemplateSetField(ex.id, s.id, 'weight', e.target.value)
                              }
                              className="w-14 bg-zinc-900 border border-zinc-800 rounded-md px-1.5 py-0.5 text-center text-zinc-100 tabular-nums"
                            />
                            <span className="text-zinc-500">kg</span>
                            <input
                              type="number"
                              min="1" max="999" value={s.reps}
                              onChange={(e) =>
                                updateEditTemplateSetField(ex.id, s.id, 'reps', e.target.value)
                              }
                              className="w-12 bg-zinc-900 border border-zinc-800 rounded-md px-1.5 py-0.5 text-center text-zinc-100 tabular-nums"
                            />
                            <span className="text-zinc-500">reps</span>
                            <span className="text-zinc-500 ml-0.5">RIR</span>
                            <input
                              type="number"
                              min="0"
                              max="6"
                              value={s.rir}
                              onChange={(e) =>
                                updateEditTemplateSetField(ex.id, s.id, 'rir', e.target.value)
                              }
                              className="w-10 bg-zinc-900 border border-zinc-800 rounded-md px-1 py-0.5 text-center text-zinc-100 tabular-nums"
                            />
                            {ex.sets.length > 1 && (
                              <button
                                type="button"
                                onClick={() => removeEditTemplateSet(ex.id, s.id)}
                                className="ml-auto text-zinc-500 hover:text-rose-400 px-1"
                              >
                                ×
                              </button>
                            )}
                          </div>
                        ))}
                      </div>

                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => addEditTemplateSet(ex.id, 'AQ')}
                          className="flex-1 py-1 rounded-lg bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 text-[11px] font-semibold text-amber-300"
                        >
                          + Série AQ
                        </button>
                        <button
                          type="button"
                          onClick={() => addEditTemplateSet(ex.id, 'SV')}
                          className="flex-1 py-1 rounded-lg bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 text-[11px] font-semibold text-emerald-300"
                        >
                          + Série Válida
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-zinc-900/80 border border-zinc-800 rounded-2xl p-3 space-y-2.5">
              <span className="text-xs font-bold text-zinc-200 block">
                Adicionar exercícios ao template
              </span>

              {Array.isArray(state.userExercises) && state.userExercises.length > 0 && (
                <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto">
                  {state.userExercises.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => addSavedExerciseToEditTemplate(item)}
                      className="px-2.5 py-1 rounded-xl bg-zinc-950 hover:bg-emerald-500/15 border border-zinc-800 hover:border-emerald-500/40 text-[11px] text-zinc-200 font-medium transition"
                    >
                      + {item.name}
                    </button>
                  ))}
                </div>
              )}

              <div className="pt-2 border-t border-zinc-800/80 space-y-2">
                <span className="text-[11px] text-zinc-400 block">Ou criar novo exercício:</span>
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    placeholder="Nome do exercício"
                    maxLength={35} value={editTplNewExName}
                    onChange={(e) => setEditTplNewExName(e.target.value)}
                    className="flex-1 bg-zinc-950 border border-zinc-800 rounded-lg px-2.5 py-1.5 text-xs text-zinc-100"
                  />
                  <input
                    type="text"
                    placeholder="Grupo"
                    maxLength={25} value={editTplNewExMuscle}
                    onChange={(e) => setEditTplNewExMuscle(e.target.value)}
                    className="w-20 bg-zinc-950 border border-zinc-800 rounded-lg px-2 py-1.5 text-xs text-zinc-100"
                  />
                </div>
                <div className="flex gap-1.5 items-center">
                  <input
                    type="number"
                    min="0" max="999.9" value={editTplNewExWeight}
                    onChange={(e) => setEditTplNewExWeight(e.target.value)}
                    className="w-16 bg-zinc-950 border border-zinc-800 rounded-lg px-2 py-1 text-xs text-center text-zinc-100"
                  />
                  <span className="text-[10px] text-zinc-500">kg</span>
                  <input
                    type="number"
                    min="1" max="999" value={editTplNewExReps}
                    onChange={(e) => setEditTplNewExReps(e.target.value)}
                    className="w-16 bg-zinc-950 border border-zinc-800 rounded-lg px-2 py-1 text-xs text-center text-zinc-100"
                  />
                  <span className="text-[10px] text-zinc-500">reps</span>
                  <button
                    type="button"
                    onClick={addCustomExerciseToEditTemplate}
                    className="ml-auto px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-emerald-400 font-bold text-xs"
                  >
                    + Adicionar
                  </button>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                onClick={closeEditRoutineTemplate}
                className="py-2.5 px-3 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 font-bold text-xs transition"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={saveEditedRoutineTemplate}
                className="py-2.5 px-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-extrabold text-xs transition"
              >
                Salvar Alterações
              </button>
            </div>
          </div>
        </div>
      )}

      {showExerciseManagerModal && (
        <div
          onClick={() => setShowExerciseManagerModal(false)}
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-end sm:items-center justify-center p-3 overflow-y-auto"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-zinc-950 border border-zinc-800 rounded-3xl p-4 space-y-4 my-auto shadow-2xl"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                  <Dumbbell className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-extrabold text-zinc-100">Banco de exercícios</h3>
                  <p className="text-[11px] text-zinc-400">
                    Crie e gerencie seu banco pessoal ({state.userExercises.length})
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowExerciseManagerModal(false)}
                title="Fechar"
                className="p-2 rounded-full bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-400 hover:text-zinc-100 transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="bg-zinc-900/80 border border-zinc-800/90 rounded-2xl p-3 space-y-2.5">
              <span className="text-xs font-bold text-zinc-200 block">
                Novo exercício no banco
              </span>
              <div className="space-y-2">
                <input
                  type="text"
                  placeholder="Nome do exercício (ex: Supino reto)"
                  maxLength={35} value={createExName}
                  onChange={(e) => setCreateExName(e.target.value)}
                  className="w-full bg-zinc-950 border border-zinc-800 focus:border-emerald-500/50 rounded-xl px-3 py-2 text-xs text-zinc-100 focus:outline-none"
                />
                <div className="relative w-full flex items-center justify-between bg-zinc-950 border border-zinc-800 focus-within:border-emerald-500/50 rounded-xl px-3 py-2 text-xs text-zinc-100">
                  <span className={'truncate pr-2 ' + ((createExMuscleCustomMode || createExMuscle) ? 'text-zinc-100 font-medium' : 'text-zinc-400')}>
                    {createExMuscleCustomMode ? 'Personalizar' : (createExMuscle || 'Selecionar grupo muscular')}
                  </span>
                  <ChevronDown className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                  <select
                    aria-label="Selecionar grupamento muscular"
                    value={createExMuscleCustomMode ? '__custom__' : createExMuscle}
                    onChange={(e) => {
                      const val = e.target.value;
                      if (val === '__custom__') {
                        setCreateExMuscleCustomMode(true);
                        setCreateExMuscle('');
                      } else {
                        setCreateExMuscleCustomMode(false);
                        setCreateExMuscle(val);
                      }
                    }}
                    className="opacity-0 absolute inset-0 w-full h-full cursor-pointer"
                  >
                    <option value="" disabled hidden>Selecionar grupo muscular</option>
                    {getAvailableMuscleGroups().map((grp) => (
                      <option key={'mgr_grp_' + grp} value={grp}>{grp}</option>
                    ))}
                    <option value="__custom__">Personalizar</option>
                  </select>
                </div>
              </div>
              {createExMuscleCustomMode && (
                <input
                  type="text"
                  placeholder="Digite o grupo ou região específica"
                  maxLength={25}
                  value={createExMuscle}
                  onChange={(e) => setCreateExMuscle(e.target.value)}
                  className="w-full bg-zinc-950 border border-emerald-500/40 rounded-xl px-3 py-2 text-xs text-zinc-100 placeholder:text-zinc-500 focus:outline-none"
                />
              )}
              <div className="flex flex-wrap gap-2 items-center">
                <input
                  type="number"
                  min="0" max="999.9" value={createExWeight}
                  onChange={(e) => setCreateExWeight(e.target.value)}
                  className="w-16 bg-zinc-950 border border-zinc-800 rounded-xl px-2 py-1.5 text-xs text-center text-zinc-100"
                />
                <span className="text-[11px] text-zinc-400">kg</span>
                <input
                  type="number"
                  min="1" max="999" value={createExReps}
                  onChange={(e) => setCreateExReps(e.target.value)}
                  className="w-16 bg-zinc-950 border border-zinc-800 rounded-xl px-2 py-1.5 text-xs text-center text-zinc-100"
                />
                <span className="text-[11px] text-zinc-400">reps</span>
              </div>
              <div className="flex flex-wrap gap-2 items-center pt-1 border-t border-zinc-800/70">
                <span className="text-[11px] text-zinc-400">Séries padrão:</span>
                <label className="inline-flex items-center gap-1 text-[11px] text-zinc-300">
                  <span>AQ</span>
                  <input
                    type="number"
                    min="0"
                    max="6"
                    value={createExWarmup}
                    onChange={(e) => setCreateExWarmup(e.target.value)}
                    className="w-12 bg-zinc-950 border border-zinc-800 rounded-lg px-1.5 py-1 text-xs text-center text-zinc-100"
                  />
                </label>
                <label className="inline-flex items-center gap-1 text-[11px] text-zinc-300">
                  <span>SV</span>
                  <input
                    type="number"
                    min="1"
                    max="10"
                    value={createExWorking}
                    onChange={(e) => setCreateExWorking(e.target.value)}
                    className="w-12 bg-zinc-950 border border-zinc-800 rounded-lg px-1.5 py-1 text-xs text-center text-zinc-100"
                  />
                </label>
                <label className="inline-flex items-center gap-1 text-[11px] text-zinc-300">
                  <span>RIR</span>
                  <input
                    type="number"
                    min="0"
                    max="5"
                    value={createExRir}
                    onChange={(e) => setCreateExRir(e.target.value)}
                    className="w-12 bg-zinc-950 border border-zinc-800 rounded-lg px-1.5 py-1 text-xs text-center text-zinc-100"
                  />
                </label>
                <button
                  type="button"
                  onClick={createSavedExercise}
                  className="ml-auto px-3.5 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-extrabold text-xs transition active:scale-95"
                >
                  + Criar
                </button>
              </div>
            </div>

            <div className="space-y-2">
              <span className="text-xs font-bold text-zinc-300 block">
                Exercícios salvos ({state.userExercises.length})
              </span>
              {state.userExercises.length > 0 ? (
                <div className="space-y-1.5 max-h-72 overflow-y-auto pr-0.5">
                  {state.userExercises.map((item) => {
                    const isEditingThis = editingSavedExId === item.id;
                    const aqCount = item.defaultWarmupSets !== undefined ? Number(item.defaultWarmupSets) : 1;
                    const svCount = item.defaultWorkingSets !== undefined ? Number(item.defaultWorkingSets) : 1;
                    const rirVal = item.defaultRir !== undefined ? Number(item.defaultRir) : 0;

                    if (isEditingThis) {
                      return (
                        <div
                          key={item.id}
                          className="bg-zinc-900 border border-emerald-500/35 rounded-2xl p-3 space-y-2.5"
                        >
                          <div className="flex gap-2">
                            <input
                              type="text"
                              maxLength={35} value={editSavedName}
                              onChange={(e) => setEditSavedName(e.target.value)}
                              placeholder="Nome do exercício"
                              className="flex-1 bg-zinc-950 border border-zinc-800 rounded-xl px-2.5 py-1.5 text-xs text-zinc-100"
                            />
                            <input
                              type="text"
                              maxLength={25} value={editSavedMuscle}
                              onChange={(e) => setEditSavedMuscle(e.target.value)}
                              placeholder="Grupo"
                              className="w-24 bg-zinc-950 border border-zinc-800 rounded-xl px-2 py-1.5 text-xs text-zinc-100"
                            />
                          </div>
                          <div className="flex flex-wrap gap-2 items-center">
                            <input
                              type="number"
                              min="0" max="999.9" value={editSavedWeight}
                              onChange={(e) => setEditSavedWeight(e.target.value)}
                              className="w-16 bg-zinc-950 border border-zinc-800 rounded-lg px-2 py-1 text-xs text-center text-zinc-100"
                            />
                            <span className="text-[11px] text-zinc-400">kg</span>
                            <input
                              type="number"
                              min="1" max="999" value={editSavedReps}
                              onChange={(e) => setEditSavedReps(e.target.value)}
                              className="w-16 bg-zinc-950 border border-zinc-800 rounded-lg px-2 py-1 text-xs text-center text-zinc-100"
                            />
                            <span className="text-[11px] text-zinc-400">reps</span>
                          </div>
                          <div className="flex flex-wrap gap-2 items-center pt-1 border-t border-zinc-800/80">
                            <label className="inline-flex items-center gap-1 text-[11px] text-zinc-300">
                              <span>AQ</span>
                              <input
                                type="number"
                                min="0"
                                max="6"
                                value={editSavedWarmup}
                                onChange={(e) => setEditSavedWarmup(e.target.value)}
                                className="w-11 bg-zinc-950 border border-zinc-800 rounded-lg px-1.5 py-1 text-xs text-center text-zinc-100"
                              />
                            </label>
                            <label className="inline-flex items-center gap-1 text-[11px] text-zinc-300">
                              <span>SV</span>
                              <input
                                type="number"
                                min="1"
                                max="10"
                                value={editSavedWorking}
                                onChange={(e) => setEditSavedWorking(e.target.value)}
                                className="w-11 bg-zinc-950 border border-zinc-800 rounded-lg px-1.5 py-1 text-xs text-center text-zinc-100"
                              />
                            </label>
                            <label className="inline-flex items-center gap-1 text-[11px] text-zinc-300">
                              <span>RIR</span>
                              <input
                                type="number"
                                min="0"
                                max="5"
                                value={editSavedRir}
                                onChange={(e) => setEditSavedRir(e.target.value)}
                                className="w-11 bg-zinc-950 border border-zinc-800 rounded-lg px-1.5 py-1 text-xs text-center text-zinc-100"
                              />
                            </label>
                            <div className="ml-auto flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={cancelEditSavedExercise}
                                className="px-2.5 py-1 rounded-xl bg-zinc-950 border border-zinc-800 text-zinc-300 text-xs font-semibold"
                              >
                                Cancelar
                              </button>
                              <button
                                type="button"
                                onClick={() => saveEditedSavedExercise(item.id)}
                                className="px-3 py-1 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 text-xs font-extrabold"
                              >
                                Salvar
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    }

                    return (
                      <div
                        key={item.id}
                        className="flex items-center justify-between gap-2 bg-zinc-900/75 border border-zinc-800/90 rounded-2xl px-3 py-2.5"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-bold text-zinc-100 truncate">{item.name}</p>
                          <p className="text-[11px] text-zinc-400">
                            {item.muscle || 'Geral'} • {Number(item.defaultWeight) || 0} kg × {Number(item.defaultReps) || 0} reps • {aqCount} AQ + {svCount} SV (RIR {rirVal})
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => beginEditSavedExercise(item)}
                            title={`Editar ${item.name}`}
                            className="p-2 rounded-xl bg-zinc-950 hover:bg-emerald-500/15 border border-zinc-800 hover:border-emerald-500/40 text-zinc-400 hover:text-emerald-300 transition active:scale-95"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteSavedExercise(item.id)}
                            title={`Apagar ${item.name}`}
                            className="p-2 rounded-xl bg-zinc-950 hover:bg-rose-500/15 border border-zinc-800 hover:border-rose-500/40 text-zinc-400 hover:text-rose-400 transition active:scale-95"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="text-xs text-zinc-500 bg-zinc-900/40 border border-zinc-800/60 rounded-2xl p-3 text-center">
                  Nenhum exercício criado ainda. Use o formulário acima para cadastrar seus exercícios.
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {foodSearchOpen && (() => {
        const userFoods = Array.isArray(state.customFoods100g) ? state.customFoods100g : [];
        const allFoods = [...userFoods, ...COMMON_FOODS_100G];
        const qNorm = normalizeSearchText(foodSearchQuery);
        const filteredFoods = qNorm
          ? allFoods.filter((f) => normalizeSearchText(`${f.name} ${f.group || ''} ${f.kcalPer100g}`).includes(qNorm))
          : allFoods;

        return (
          <div
            onClick={() => setFoodSearchOpen(false)}
            className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-start sm:items-center justify-center p-3 pt-6 overflow-y-auto"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md bg-zinc-950 border border-zinc-800 rounded-3xl p-4 space-y-3 my-auto shadow-2xl"
            >
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-extrabold text-zinc-100">Buscar alimentos (por 100g)</h3>
                  <p className="text-[11px] text-zinc-400">
                    Toque para preencher peso e kcal/100g no registro rápido
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setFoodSearchOpen(false)}
                  title="Fechar"
                  className="p-2 rounded-full bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-400 hover:text-zinc-100 transition"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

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

              <div className="space-y-1.5 max-h-80 overflow-y-auto pr-0.5">
                {filteredFoods.length > 0 ? (
                  filteredFoods.map((fd) => (
                    <div
                      key={fd.id}
                      onClick={() => handleSelectFoodFromSearch(fd)}
                      className="flex items-center justify-between gap-2 bg-zinc-900/80 hover:bg-zinc-900 border border-zinc-800 hover:border-orange-500/40 rounded-2xl px-3 py-2.5 cursor-pointer transition"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-bold text-zinc-100 truncate">{fd.name}</p>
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
            </div>
          </div>
        );
      })()}

      {gamesOpen && (
        <GamesErrorBoundary onClose={() => { setActiveGame(null); setGamesOpen(false); }}>
          <GamesHubModal
            activeGame={activeGame}
            onSelectGame={setActiveGame}
            onClose={() => { setActiveGame(null); setGamesOpen(false); }}
          />
        </GamesErrorBoundary>
      )}

      {calendarOpen && (() => {
        const MONTH_NAMES = [
          'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
          'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
        ];
        const WEEKDAYS_MINI = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];
        const { year, month } = calendarViewMonth;
        const firstDayOfWeek = new Date(year, month, 1).getDay();
        const daysInMonth = new Date(year, month + 1, 0).getDate();
        const todayStr = getTodayKey();

        const pad2 = (n) => String(n).padStart(2, '0');
        const makeDateKey = (y, m, d) => `${y}-${pad2(m + 1)}-${pad2(d)}`;

        const todosList = Array.isArray(state.todos) ? state.todos : [];
        const alarmsList = Array.isArray(state.alarms) ? state.alarms : [];
        const finEntries = Array.isArray(state.finances?.entries) ? state.finances.entries : [];
        const subsList = Array.isArray(state.subscriptions) ? state.subscriptions : [];
        const wLogs = Array.isArray(state.workoutLogs) ? state.workoutLogs : [];
        const calEventsList = Array.isArray(state.calendarEvents) ? state.calendarEvents : [];
        const rotWeek = state.currentRotationWeek || 'A';

        const getWorkoutDateKey = (wl) => {
          if (!wl) return '';
          if (typeof wl.id === 'string' && wl.id.startsWith('wlog-')) {
            const ts = parseInt(wl.id.slice(5), 10);
            if (Number.isFinite(ts) && ts > 0) return getTodayKey(new Date(ts));
          }
          return '';
        };

        const getDayData = (dateKey) => {
          const parts = dateKey.split('-');
          const dNum = parseInt(parts[2], 10) || 1;
          const dObj = new Date(parseInt(parts[0], 10), (parseInt(parts[1], 10) || 1) - 1, dNum);
          const dow = dObj.getDay();

          const dayEvents = calEventsList.filter((ev) => ev && ev.date === dateKey);
          const dayTodos = todosList.filter((t) => t && t.dueDate === dateKey);

          const dayAlarms = alarmsList.filter((al) => {
            if (!al) return false;
            if (al.scheduleMode === 'calendar') {
              return Array.isArray(al.specificDates) && al.specificDates.includes(dateKey);
            }
            if (al.rotative) {
              const targetDays = rotWeek === 'B' ? al.weekBDays : al.weekADays;
              return Array.isArray(targetDays) && targetDays.includes(dow);
            }
            return Array.isArray(al.weekADays) && al.weekADays.includes(dow);
          });

          const dayFinances = finEntries.filter((f) => {
            if (!f) return false;
            if (f.dueDate === dateKey) return true;
            if (f.date === dateKey) return true;
            if (f.createdAt) {
              try {
                return getTodayKey(new Date(f.createdAt)) === dateKey;
              } catch (e) {
                return false;
              }
            }
            return false;
          });

          const daySubs = subsList.filter((s) => s && s.active !== false && Number(s.billingDay) === dNum);
          const dayWorkouts = wLogs.filter((wl) => getWorkoutDateKey(wl) === dateKey);

          return { dayEvents, dayTodos, dayAlarms, dayFinances, daySubs, dayWorkouts };
        };

        const handleCreateCalendarEvent = (e) => {
          if (e && e.preventDefault) e.preventDefault();
          const cleanTitle = String(calendarEventTitle || '').trim().slice(0, 40);
          if (!cleanTitle) {
            triggerToast('Digite um título para o evento');
            return;
          }
          const rawTime = String(calendarEventTime || '').trim().slice(0, 5);
          const validTime = /^([01]\d|2[0-3]):[0-5]\d$/.test(rawTime) ? rawTime : '';
          const cleanNote = String(calendarEventNote || '').trim().slice(0, 90);

          const newEvent = {
            id: 'cev_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
            date: calendarSelectedDate,
            title: cleanTitle,
            time: validTime,
            note: cleanNote
          };

          setState((prev) => ({
            ...prev,
            calendarEvents: [newEvent, ...(Array.isArray(prev.calendarEvents) ? prev.calendarEvents : [])]
          }));
          setCalendarEventTitle('');
          setCalendarEventTime('09:00');
          setCalendarEventNote('');
          setCalendarEventFormOpen(false);
          triggerToast('Evento adicionado ao calendário');
        };

        const handleDeleteCalendarEvent = (evId) => {
          setState((prev) => ({
            ...prev,
            calendarEvents: (Array.isArray(prev.calendarEvents) ? prev.calendarEvents : []).filter((x) => x.id !== evId)
          }));
          triggerToast('Evento removido');
        };

        const selectedData = getDayData(calendarSelectedDate);
        const selParts = calendarSelectedDate.split('-');
        const selLabel = selParts.length === 3
          ? `${selParts[2]}/${selParts[1]}/${selParts[0]}`
          : calendarSelectedDate;

        const showEvents = calendarFilter === 'all' || calendarFilter === 'events';
        const showTodos = calendarFilter === 'all' || calendarFilter === 'todos';
        const showAlarms = calendarFilter === 'all' || calendarFilter === 'alarms';
        const showFinances = calendarFilter === 'all' || calendarFilter === 'finances';
        const showWorkouts = calendarFilter === 'all' || calendarFilter === 'workouts';

        const visibleCount =
          (showEvents ? selectedData.dayEvents.length : 0) +
          (showTodos ? selectedData.dayTodos.length : 0) +
          (showAlarms ? selectedData.dayAlarms.length : 0) +
          (showFinances ? selectedData.dayFinances.length + selectedData.daySubs.length : 0) +
          (showWorkouts ? selectedData.dayWorkouts.length : 0);

        const cells = [];
        for (let i = 0; i < firstDayOfWeek; i++) cells.push(null);
        for (let d = 1; d <= daysInMonth; d++) cells.push(d);

        const changeMonth = (delta) => {
          const next = new Date(year, month + delta, 1);
          setCalendarViewMonth({ year: next.getFullYear(), month: next.getMonth() });
        };

        return (
          <div className="fixed inset-0 z-50 bg-[#09090B] flex flex-col">
            <div className="w-full max-w-md mx-auto h-full flex flex-col bg-[#09090B] sm:border-x sm:border-zinc-900 overflow-hidden">
              <div className="flex items-center justify-between gap-2 px-4 py-3 border-b border-zinc-800/80 bg-zinc-900/60 shrink-0">
                <div className="flex items-center gap-2 min-w-0">
                  <div className="w-8 h-8 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 flex items-center justify-center shrink-0">
                    <Calendar className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm font-extrabold text-zinc-100 leading-tight">Calendário</h3>
                    <p className="text-[10px] text-zinc-400 truncate">
                      Eventos, tarefas, alarmes, finanças e treinos
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      const now = new Date();
                      setCalendarSelectedDate(todayStr);
                      setCalendarViewMonth({ year: now.getFullYear(), month: now.getMonth() });
                      setCalendarEventFormOpen(false);
                    }}
                    className="px-2.5 py-1.5 rounded-xl bg-zinc-900 border border-zinc-800 text-[11px] font-bold text-emerald-400 hover:border-emerald-500/40 transition whitespace-nowrap shrink-0"
                  >
                    Hoje
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setCalendarEventFormOpen(false);
                      setCalendarOpen(false);
                    }}
                    title="Fechar calendário"
                    className="p-1.5 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-zinc-100 transition shrink-0"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="px-4 pt-3 pb-2 flex items-center gap-1.5 overflow-x-auto shrink-0">
                {[
                  { id: 'all', label: 'Tudo' },
                  { id: 'events', label: 'Eventos' },
                  { id: 'todos', label: 'Tarefas' },
                  { id: 'alarms', label: 'Alarmes' },
                  { id: 'finances', label: 'Finanças' },
                  { id: 'workouts', label: 'Treinos' }
                ].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setCalendarFilter(f.id)}
                    className={'px-2.5 py-1.5 rounded-full text-[11px] font-bold border whitespace-nowrap shrink-0 transition ' + (
                      calendarFilter === f.id
                        ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                        : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-zinc-200'
                    )}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              <div className="flex-1 overflow-y-auto px-4 pb-6 space-y-4">
                <div className="bg-zinc-900/60 border border-zinc-800/80 rounded-3xl p-3.5 space-y-3">
                  <div className="flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => changeMonth(-1)}
                      className="p-1.5 rounded-xl bg-zinc-950 border border-zinc-800 text-zinc-300 hover:text-emerald-400 transition"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <span className="text-xs font-extrabold text-zinc-100 tracking-wide">
                      {MONTH_NAMES[month]} {year}
                    </span>
                    <button
                      type="button"
                      onClick={() => changeMonth(1)}
                      className="p-1.5 rounded-xl bg-zinc-950 border border-zinc-800 text-zinc-300 hover:text-emerald-400 transition"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="grid grid-cols-7 gap-1 text-center">
                    {WEEKDAYS_MINI.map((w, idx) => (
                      <span key={idx} className="text-[10px] font-bold text-zinc-500 py-1">
                        {w}
                      </span>
                    ))}
                    {cells.map((dayNum, idx) => {
                      if (!dayNum) return <div key={'e-' + idx} className="h-10" />;
                      const dk = makeDateKey(year, month, dayNum);
                      const isSel = dk === calendarSelectedDate;
                      const isToday = dk === todayStr;
                      const info = getDayData(dk);
                      const hasE = showEvents && info.dayEvents.length > 0;
                      const hasT = showTodos && info.dayTodos.length > 0;
                      const hasA = showAlarms && info.dayAlarms.length > 0;
                      const hasF = showFinances && (info.dayFinances.length > 0 || info.daySubs.length > 0);
                      const hasW = showWorkouts && info.dayWorkouts.length > 0;

                      return (
                        <button
                          key={dk}
                          type="button"
                          onClick={() => {
                            setCalendarSelectedDate(dk);
                            setCalendarEventFormOpen(false);
                          }}
                          className={'h-10 rounded-xl flex flex-col items-center justify-center gap-0.5 border transition ' + (
                            isSel
                              ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-200 font-extrabold'
                              : isToday
                                ? 'bg-zinc-800/80 border-zinc-700 text-zinc-100 font-bold'
                                : 'bg-zinc-950/40 border-transparent text-zinc-300 hover:bg-zinc-900'
                          )}
                        >
                          <span className="text-xs tabular-nums leading-none">{dayNum}</span>
                          <div className="flex items-center gap-0.5 h-1.5">
                            {hasE && <span className="w-1 h-1 rounded-full bg-amber-400" />}
                            {hasT && <span className="w-1 h-1 rounded-full bg-emerald-400" />}
                            {hasA && <span className="w-1 h-1 rounded-full bg-violet-400" />}
                            {hasF && <span className="w-1 h-1 rounded-full bg-orange-400" />}
                            {hasW && <span className="w-1 h-1 rounded-full bg-sky-400" />}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <h4 className="text-xs font-extrabold text-zinc-100 truncate">
                        {calendarSelectedDate === todayStr ? 'Hoje' : selLabel}
                      </h4>
                      <p className="text-[10px] text-zinc-500 tabular-nums">
                        {calendarSelectedDate === todayStr ? selLabel + ' • ' : ''}{visibleCount} {visibleCount === 1 ? 'item' : 'itens'}
                      </p>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setCalendarEventTime((prev) => prev || '09:00');
                          setCalendarEventFormOpen((prev) => !prev);
                        }}
                        className={'px-2 py-1.5 rounded-xl border text-[10px] font-bold whitespace-nowrap shrink-0 transition ' + (
                          calendarEventFormOpen
                            ? 'bg-amber-500/20 border-amber-500/40 text-amber-200'
                            : 'bg-zinc-900 border-zinc-800 hover:border-amber-500/40 text-amber-300'
                        )}
                      >
                        Novo evento
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setTodoDueMode('custom');
                          setTodoCustomDate(calendarSelectedDate);
                          setActiveTab('today');
                          if (typeof setTodaySubTab === 'function') setTodaySubTab('tasks');
                          setCalendarEventFormOpen(false);
                          setCalendarOpen(false);
                        }}
                        className="px-2 py-1.5 rounded-xl bg-zinc-900 border border-zinc-800 hover:border-emerald-500/40 text-[10px] font-bold text-emerald-300 whitespace-nowrap shrink-0 transition"
                      >
                        Nova tarefa
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setNewAlarmMode('calendar');
                          setNewAlarmDates([calendarSelectedDate]);
                          setShowAddAlarm(true);
                          setAlarmSubTab('alarms');
                          setActiveTab('alarms');
                          setCalendarEventFormOpen(false);
                          setCalendarOpen(false);
                        }}
                        className="px-2 py-1.5 rounded-xl bg-zinc-900 border border-zinc-800 hover:border-violet-500/40 text-[10px] font-bold text-violet-300 whitespace-nowrap shrink-0 transition"
                      >
                        Novo alarme
                      </button>
                    </div>
                  </div>

                  {calendarEventFormOpen && (
                    <form
                      onSubmit={handleCreateCalendarEvent}
                      className="bg-zinc-900/80 border border-zinc-800 rounded-2xl p-3 space-y-2.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-extrabold text-amber-300">
                          Evento em {selLabel}
                        </span>
                        <span className="text-[10px] text-zinc-500 tabular-nums">
                          {calendarEventTitle.length}/40
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          maxLength={40}
                          value={calendarEventTitle}
                          onChange={(e) => setCalendarEventTitle(e.target.value.slice(0, 40))}
                          placeholder="Título do evento"
                          className="flex-1 min-w-0 bg-zinc-950 border border-zinc-800 focus:border-amber-500/50 rounded-xl px-3 py-2 text-xs text-zinc-100 focus:outline-none"
                        />
                        <div className="relative w-24 shrink-0">
                          <div className="w-full bg-zinc-950 border border-zinc-800 rounded-xl pl-2.5 pr-3 py-2 text-xs text-zinc-200 tabular-nums flex items-center justify-between pointer-events-none">
                            <span>{calendarEventTime || '--:--'}</span>
                            <ChevronDown className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                          </div>
                          <input
                            type="time"
                            value={calendarEventTime}
                            onChange={(e) => setCalendarEventTime(e.target.value)}
                            aria-label="Horário do evento"
                            style={{ colorScheme: 'dark' }}
                            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                          />
                        </div>
                      </div>
                      <div>
                        <input
                          type="text"
                          maxLength={90}
                          value={calendarEventNote}
                          onChange={(e) => setCalendarEventNote(e.target.value.slice(0, 90))}
                          placeholder="Observação curta (opcional)"
                          className="w-full bg-zinc-950 border border-zinc-800 focus:border-amber-500/50 rounded-xl px-3 py-2 text-xs text-zinc-200 focus:outline-none"
                        />
                      </div>
                      <div className="flex items-center justify-end gap-2 pt-0.5">
                        <button
                          type="button"
                          onClick={() => {
                            setCalendarEventFormOpen(false);
                            setCalendarEventTitle('');
                            setCalendarEventTime('09:00');
                            setCalendarEventNote('');
                          }}
                          className="px-3 py-1.5 rounded-xl bg-zinc-950 border border-zinc-800 text-[11px] font-bold text-zinc-400 whitespace-nowrap shrink-0"
                        >
                          Cancelar
                        </button>
                        <button
                          type="submit"
                          className="px-3.5 py-1.5 rounded-xl bg-amber-400 text-zinc-950 text-[11px] font-extrabold whitespace-nowrap shrink-0"
                        >
                          Salvar
                        </button>
                      </div>
                    </form>
                  )}

                  {visibleCount === 0 ? (
                    <div className="bg-zinc-900/40 border border-zinc-800/70 rounded-2xl p-5 text-center">
                      <p className="text-xs text-zinc-500">Nada agendado para esta data.</p>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {showEvents && selectedData.dayEvents.map((ev) => (
                        <div
                          key={'cal-ev-' + ev.id}
                          className="bg-zinc-900/70 border border-zinc-800/80 rounded-2xl p-3 flex items-start justify-between gap-2.5"
                        >
                          <div className="min-w-0 flex-1 space-y-0.5">
                            <div className="flex items-center gap-1.5 min-w-0">
                              {ev.time && (
                                <span className="text-[11px] font-extrabold text-amber-300 tabular-nums whitespace-nowrap shrink-0">
                                  {ev.time} •
                                </span>
                              )}
                              <p className="text-xs font-bold text-zinc-100 truncate">
                                {String(ev.title || '').slice(0, 40)}
                              </p>
                            </div>
                            {ev.note ? (
                              <p className="text-[11px] text-zinc-400 leading-snug line-clamp-2 [overflow-wrap:anywhere] break-words">
                                {String(ev.note).slice(0, 90)}
                              </p>
                            ) : (
                              <p className="text-[10px] text-amber-300/80">Evento</p>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => handleDeleteCalendarEvent(ev.id)}
                            title="Excluir evento"
                            className="p-1.5 rounded-lg bg-zinc-950 border border-zinc-800 text-zinc-400 hover:text-rose-300 transition shrink-0"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}

                      {showTodos && selectedData.dayTodos.map((t) => (
                        <div
                          key={'cal-todo-' + t.id}
                          className="bg-zinc-900/70 border border-zinc-800/80 rounded-2xl p-3 flex items-center justify-between gap-2.5"
                        >
                          <button
                            type="button"
                            onClick={() => handleToggleTodo(t.id)}
                            className={'w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition ' + (
                              t.completed
                                ? 'bg-emerald-500 border-emerald-500 text-zinc-950'
                                : 'border-zinc-600 bg-zinc-950'
                            )}
                          >
                            {t.completed && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                          </button>
                          <div className="min-w-0 flex-1">
                            <p className={'text-xs font-bold truncate ' + (t.completed ? 'line-through text-zinc-500' : 'text-zinc-100')}>
                              {t.title}
                            </p>
                            <p className="text-[10px] text-emerald-400">
                              Tarefa{t.dueTime ? ' • ' + t.dueTime : ''}
                            </p>
                          </div>
                        </div>
                      ))}

                      {showAlarms && selectedData.dayAlarms.map((al) => (
                        <div
                          key={'cal-al-' + al.id}
                          className="bg-zinc-900/70 border border-zinc-800/80 rounded-2xl p-3 flex items-center justify-between gap-2.5"
                        >
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-extrabold text-zinc-100 tabular-nums">
                              {al.time} <span className="font-semibold text-zinc-300">• {al.label || 'Alarme'}</span>
                            </p>
                            <p className="text-[10px] text-violet-300">
                              {al.scheduleMode === 'calendar' ? 'Alarme de data específica' : 'Alarme recorrente'}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => toggleAlarm(al.id)}
                            className={'w-10 h-6 rounded-full p-0.5 transition shrink-0 ' + (
                              al.enabled ? 'bg-emerald-500' : 'bg-zinc-800'
                            )}
                          >
                            <div
                              className={'w-5 h-5 rounded-full bg-zinc-950 transition-transform ' + (
                                al.enabled ? 'translate-x-4' : 'translate-x-0'
                              )}
                            />
                          </button>
                        </div>
                      ))}

                      {showFinances && selectedData.daySubs.map((s) => (
                        <div
                          key={'cal-sub-' + s.id}
                          className="bg-zinc-900/70 border border-zinc-800/80 rounded-2xl p-3 flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-bold text-zinc-100 truncate">{s.name}</p>
                            <p className="text-[10px] text-orange-300">Assinatura • vence dia {s.billingDay}</p>
                          </div>
                          <span className="text-xs font-extrabold text-orange-300 tabular-nums shrink-0">
                            R$ {Number(s.amount || 0).toFixed(2).replace('.', ',')}
                          </span>
                        </div>
                      ))}

                      {showFinances && selectedData.dayFinances.map((f) => (
                        <div
                          key={'cal-fin-' + f.id}
                          className="bg-zinc-900/70 border border-zinc-800/80 rounded-2xl p-3 flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-bold text-zinc-100 truncate">{f.title}</p>
                            <p className="text-[10px] text-orange-300">
                              {f.kind === 'income' ? 'Entrada financeira' : 'Despesa'}
                            </p>
                          </div>
                          <span className={'text-xs font-extrabold tabular-nums shrink-0 ' + (
                            f.kind === 'income' ? 'text-emerald-400' : 'text-rose-400'
                          )}>
                            {f.kind === 'income' ? '+' : '-'}R$ {Number(f.amount || 0).toFixed(2).replace('.', ',')}
                          </span>
                        </div>
                      ))}

                      {showWorkouts && selectedData.dayWorkouts.map((wl) => (
                        <div
                          key={'cal-wl-' + wl.id}
                          className="bg-zinc-900/70 border border-zinc-800/80 rounded-2xl p-3 flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-bold text-zinc-100 truncate">{wl.routineName || 'Treino concluído'}</p>
                            <p className="text-[10px] text-sky-300">
                              Treino concluído{wl.totalVolumeKg ? ' • ' + wl.totalVolumeKg + ' kg' : ''}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {activeNoteId && (() => {
        const activeNote = (Array.isArray(state.notes) ? state.notes : []).find((x) => x.id === activeNoteId);
        if (!activeNote) return null;
        const activeAreaObj = TODO_AREAS.find((a) => a.id === activeNote.area);
        const activeDateLabel = formatNoteDate(activeNote.updatedAt || activeNote.createdAt);
        const isEditingActive = editingNoteId === activeNote.id;

        return (
          <div
            className="fixed inset-0 z-50 bg-[#09090B] flex flex-col"
          >
            <div
              className="w-full max-w-md mx-auto h-full flex flex-col bg-[#09090B] sm:border-x sm:border-zinc-900 overflow-hidden"
            >
              <div className="flex items-center justify-between gap-2 px-4 py-3 border-b border-zinc-800/80 bg-zinc-900/60 shrink-0">
                <div className="flex items-center gap-1.5 min-w-0">
                  {activeAreaObj && (
                    <span className={'px-2 py-0.5 rounded-lg border text-[10px] font-bold shrink-0 ' + activeAreaObj.badge}>
                      {activeAreaObj.label}
                    </span>
                  )}
                  {activeDateLabel && (
                    <span className="text-[10px] text-zinc-400 tabular-nums truncate">
                      {activeDateLabel}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleTogglePinNote(activeNote.id)}
                    className={'px-2 py-1 rounded-lg text-[10px] font-bold border transition ' + (
                      activeNote.pinned
                        ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300'
                        : 'bg-zinc-900 border-zinc-800 text-zinc-400'
                    )}
                  >
                    {activeNote.pinned ? 'Fixada' : 'Fixar'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveNoteId(null);
                      setEditingNoteId(null);
                    }}
                    title="Fechar nota"
                    className="p-1.5 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-zinc-100 transition"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {isEditingActive ? (
                <form onSubmit={handleSaveEditedNote} className="flex flex-col flex-1 min-h-0 p-4 space-y-3">
                  <input
                    type="text"
                    maxLength={50}
                    value={editNoteTitle}
                    onChange={(e) => setEditNoteTitle(e.target.value.slice(0, 50))}
                    placeholder="Título da nota"
                    className="w-full bg-zinc-900 border border-zinc-800 focus:border-emerald-500/50 rounded-2xl px-3.5 py-2.5 text-sm font-bold text-zinc-100 focus:outline-none"
                  />
                  <textarea
                    rows={10}
                    maxLength={2000}
                    value={editNoteContent}
                    onChange={(e) => setEditNoteContent(e.target.value.slice(0, 2000))}
                    placeholder="Escreva sua nota..."
                    className="w-full flex-1 min-h-[200px] bg-zinc-900 border border-zinc-800 focus:border-emerald-500/50 rounded-2xl px-3.5 py-3 text-xs text-zinc-200 leading-relaxed focus:outline-none resize-none"
                  />
                  <div className="flex items-center justify-between gap-2 pt-1">
                    <div className="relative">
                      <select
                        value={editNoteArea}
                        onChange={(e) => setEditNoteArea(e.target.value)}
                        className="appearance-none bg-zinc-900 border border-zinc-800 focus:border-emerald-500/50 rounded-xl pl-3 pr-8 py-2 text-[11px] font-medium text-zinc-200 focus:outline-none"
                      >
                        {TODO_AREAS.map((a) => (
                          <option key={a.id} value={a.id}>{a.label}</option>
                        ))}
                      </select>
                      <ChevronDown className="w-3.5 h-3.5 text-zinc-400 pointer-events-none absolute right-3 top-1/2 -translate-y-1/2" />
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingNoteId(null)}
                        className="px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-xs font-bold text-zinc-300"
                      >
                        Cancelar
                      </button>
                      <button
                        type="submit"
                        className="px-4 py-2 rounded-xl bg-emerald-400 text-zinc-950 text-xs font-extrabold"
                      >
                        Salvar
                      </button>
                    </div>
                  </div>
                </form>
              ) : (
                <>
                  <div className="flex-1 overflow-y-auto p-4 space-y-3">
                    <h3 className="text-base font-extrabold text-zinc-100 leading-snug [overflow-wrap:anywhere] break-words">
                      {activeNote.title || 'Sem título'}
                    </h3>
                    {activeNote.content ? (
                      <p className="text-xs text-zinc-300 whitespace-pre-line leading-relaxed [overflow-wrap:anywhere] break-words">
                        {activeNote.content}
                      </p>
                    ) : (
                      <p className="text-xs text-zinc-500 italic">Nota sem conteúdo.</p>
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-2 px-4 py-3 border-t border-zinc-800/80 bg-zinc-900/50 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        handleConvertNoteToTodo(activeNote);
                        setActiveNoteId(null);
                      }}
                      className="px-3 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-[11px] font-bold text-emerald-300 transition"
                    >
                      Virar tarefa de hoje
                    </button>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleDeleteNote(activeNote.id)}
                        className="px-3 py-2 rounded-xl bg-zinc-900 hover:bg-rose-500/15 border border-zinc-800 text-[11px] font-bold text-zinc-400 hover:text-rose-300 transition"
                      >
                        Excluir
                      </button>
                      <button
                        type="button"
                        onClick={() => startEditingNote(activeNote)}
                        className="px-3.5 py-2 rounded-xl bg-emerald-400 text-zinc-950 text-[11px] font-extrabold transition"
                      >
                        Editar
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        );
      })()}

      {foodCreatorOpen && (
        <div
          onClick={() => setFoodCreatorOpen(false)}
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-end sm:items-center justify-center p-3 overflow-y-auto"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-zinc-950 border border-zinc-800 rounded-3xl p-4 space-y-3 my-auto shadow-2xl"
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

      {globalSearchOpen && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-start sm:items-center justify-center p-3 pt-6 overflow-y-auto">
          <div className="w-full max-w-md bg-zinc-950 border border-zinc-800 rounded-3xl p-4 space-y-3.5 max-h-[88vh] flex flex-col shadow-2xl">
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-zinc-800">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-emerald-500/15 border border-emerald-500/35 text-emerald-400 flex items-center justify-center">
                  <Search className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-extrabold text-zinc-100">Busca</h3>
                  <p className="text-[11px] text-zinc-400">
                    Exercícios, notas, despesas, tarefas, alimentos, gravações e alarmes
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setGlobalSearchOpen(false)}
                className="p-2 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-zinc-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="relative flex items-center">
              <Search className="w-4 h-4 text-zinc-500 absolute left-3 pointer-events-none" />
              <input
                type="text"
                autoFocus
                maxLength={40}
                value={globalSearchQuery}
                onChange={(e) => setGlobalSearchQuery(e.target.value.slice(0, 40))}
                placeholder="Digite o que deseja encontrar..."
                className="w-full bg-zinc-900 border border-zinc-800 focus:border-emerald-500/50 rounded-xl pl-9 pr-9 py-2.5 text-xs text-zinc-100 focus:outline-none"
              />
              {globalSearchQuery && (
                <button
                  type="button"
                  onClick={() => setGlobalSearchQuery('')}
                  aria-label="Limpar busca"
                  className="absolute right-2.5 p-1 rounded-lg text-zinc-400 hover:text-zinc-200"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="flex gap-1.5 overflow-x-auto pb-1 no-scrollbar">
              {[
                { id: 'all', label: 'Tudo' },
                { id: 'exercises', label: 'Exercícios' },
                { id: 'notes', label: 'Notas' },
                { id: 'expenses', label: 'Despesas' },
                { id: 'tasks', label: 'Tarefas' },
                { id: 'foods', label: 'Alimentos' },
                { id: 'recordings', label: 'Gravações' },
                { id: 'alarms', label: 'Alarmes' }
              ].map((cat) => {
                const active = globalSearchCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setGlobalSearchCategory(cat.id)}
                    className={
                      'px-2.5 py-1.5 rounded-xl text-[11px] font-bold whitespace-nowrap border transition ' +
                      (active
                        ? 'bg-emerald-500/15 border-emerald-500/45 text-emerald-300'
                        : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-zinc-200')
                    }
                  >
                    {cat.label}
                  </button>
                );
              })}
            </div>

            <div className="flex-1 overflow-y-auto space-y-2 pr-0.5 min-h-[180px]">
              {filteredGlobalSearch.length === 0 ? (
                <div className="bg-zinc-900/60 border border-zinc-800/80 rounded-2xl p-6 text-center space-y-1">
                  <p className="text-xs font-bold text-zinc-300">Nenhum resultado encontrado</p>
                  <p className="text-[11px] text-zinc-500">
                    Tente outro termo ou altere a categoria selecionada.
                  </p>
                </div>
              ) : (
                filteredGlobalSearch.map((res) => (
                  <div
                    key={res.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => handleOpenGlobalSearchResult(res)}
                    onKeyDown={(ev) => {
                      if (ev.key === 'Enter' || ev.key === ' ') {
                        ev.preventDefault();
                        handleOpenGlobalSearchResult(res);
                      }
                    }}
                    className="w-full text-left bg-zinc-900/85 hover:bg-zinc-900 border border-zinc-800 hover:border-emerald-500/35 rounded-2xl p-3 transition flex flex-col gap-2.5 cursor-pointer"
                  >
                    <div className="flex items-start justify-between gap-2.5">
                      <div className="min-w-0 flex-1 space-y-0.5">
                        <div className="flex items-center gap-1.5">
                          <span className="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-md bg-emerald-500/10 text-emerald-400 border border-emerald-500/25 shrink-0">
                            {res.categoryLabel}
                          </span>
                          <span className="text-xs font-bold text-zinc-100 truncate">
                            {res.title}
                          </span>
                        </div>
                        <p className="text-[11px] text-zinc-400 line-clamp-2 break-words">
                          {res.subtitle}
                        </p>
                      </div>
                      <ChevronRight className="w-4 h-4 text-zinc-500 shrink-0 mt-1 mr-0.5" />
                    </div>

                    {res.routineObj && (
                      <div className="flex items-center gap-2 pt-0.5">
                        <button
                          type="button"
                          onClick={(ev) => handleStartRoutineFromSearch(ev, res.routineObj)}
                          className="px-3 py-1 rounded-full bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-emerald-300 text-[11px] font-bold transition active:scale-95"
                        >
                          Iniciar
                        </button>
                        <button
                          type="button"
                          onClick={(ev) => handleEditRoutineFromSearch(ev, res.routineObj)}
                          className="px-3 py-1 rounded-full bg-zinc-800/90 hover:bg-zinc-800 border border-zinc-700/80 text-zinc-200 text-[11px] font-bold transition active:scale-95"
                        >
                          Editar
                        </button>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {workoutSharePreviewLog && (() => {
        const wLog = workoutSharePreviewLog;
        const doneExercises = Array.isArray(wLog.exerciseSummaries)
          ? wLog.exerciseSummaries.filter((ex) => ex && ex.wasDone)
          : [];
        const visibleRows = doneExercises.slice(0, 8);
        const extraCount = Math.max(0, doneExercises.length - visibleRows.length);

        return (
          <div className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex flex-col items-center justify-center p-4 overflow-y-auto">
            <div
              key={workoutShareAnimTick}
              className="w-full max-w-sm bg-gradient-to-br from-zinc-950 via-[#0D1117] to-zinc-950 border border-zinc-700/80 rounded-3xl p-5 shadow-2xl space-y-4 relative overflow-hidden"
              style={{ animation: 'apxFadeSlideUp 0.45s cubic-bezier(0.16, 1, 0.3, 1) both' }}
            >
              <div className="pointer-events-none absolute -top-12 -right-12 w-40 h-40 rounded-full bg-emerald-500/15 blur-2xl animate-pulse" />

              <div className="flex items-center justify-between gap-2 relative">
                <span className="px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 text-[11px] font-extrabold tracking-wide">
                  TREINO #{wLog.workoutNumber || 1}
                </span>
                <span className="text-[11px] font-bold tracking-wider text-zinc-400">
                  APEXPULSE
                </span>
              </div>

              <div
                className="space-y-0.5 relative"
                style={{ animation: 'apxFadeSlideUp 0.5s cubic-bezier(0.16, 1, 0.3, 1) 0.08s both' }}
              >
                <h3 className="text-xl font-extrabold text-zinc-100 leading-tight break-words">
                  {wLog.routineName || 'Treino concluído'}
                </h3>
                {wLog.dateLabel && (
                  <p className="text-xs text-zinc-400">{wLog.dateLabel}</p>
                )}
              </div>

              <div className="grid grid-cols-3 gap-2 relative">
                {[
                  {
                    label: 'DURAÇÃO',
                    value: formatDurationSummary(wLog.elapsedSeconds),
                    colorClass: 'text-zinc-100',
                    delay: '0.14s'
                  },
                  {
                    label: 'VOLUME TOTAL',
                    value: `${wLog.totalVolumeKg || 0} kg`,
                    colorClass: 'text-emerald-400',
                    delay: '0.21s'
                  },
                  {
                    label: 'RECORDES',
                    value: `${wLog.prsCount || 0} PR${Number(wLog.prsCount) === 1 ? '' : 's'}`,
                    colorClass: Number(wLog.prsCount) > 0 ? 'text-amber-300' : 'text-zinc-200',
                    delay: '0.28s'
                  }
                ].map((m) => (
                  <div
                    key={m.label}
                    className="bg-zinc-950/90 border border-zinc-800 rounded-2xl p-2.5 space-y-1"
                    style={{ animation: `apxFadeSlideUp 0.5s cubic-bezier(0.16, 1, 0.3, 1) ${m.delay} both` }}
                  >
                    <span className="text-[9px] font-bold uppercase tracking-wider text-zinc-500 block">
                      {m.label}
                    </span>
                    <span className={'text-sm font-extrabold tabular-nums block truncate ' + m.colorClass}>
                      {m.value}
                    </span>
                  </div>
                ))}
              </div>

              <div className="space-y-2 pt-1 relative">
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-zinc-500 block pb-1 border-b border-zinc-800">
                  Resumo dos exercícios
                </span>
                {visibleRows.length === 0 ? (
                  <p className="text-xs text-zinc-400 py-1">Sessão registrada no histórico.</p>
                ) : (
                  <div className="divide-y divide-zinc-800/70">
                    {visibleRows.map((ex, idx) => (
                      <div
                        key={ex.id || idx}
                        className="py-1.5 flex items-center justify-between gap-2 text-xs"
                        style={{
                          animation: `apxFadeSlideRight 0.45s cubic-bezier(0.16, 1, 0.3, 1) ${(0.32 + idx * 0.06).toFixed(2)}s both`
                        }}
                      >
                        <div className="min-w-0 truncate">
                          <span className="font-extrabold text-emerald-400 tabular-nums">
                            {ex.setsCount || 1}×{' '}
                          </span>
                          <span className="font-semibold text-zinc-200">{ex.name || 'Exercício'}</span>
                        </div>
                        <span className="font-bold text-zinc-100 tabular-nums shrink-0">
                          {ex.bestSetLabel || ''}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
                {extraCount > 0 && (
                  <p className="text-[11px] font-semibold text-zinc-400">
                    + {extraCount} exercício(s) concluído(s)
                  </p>
                )}
              </div>

              <div className="pt-2 border-t border-zinc-800 flex items-center justify-between text-[11px]">
                <span className="font-extrabold text-emerald-400">ApexPulse</span>
                <span className="text-zinc-500 font-semibold">Treino concluído • RIR / Heavy Duty</span>
              </div>
            </div>

            <div className="w-full max-w-sm mt-3 space-y-2">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => handleShareAnimatedWorkoutVideo(wLog)}
                  disabled={sharingAnimatedVideo || sharingWorkoutId === wLog.id}
                  className="py-3 px-3 rounded-2xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700/90 text-emerald-300 font-bold text-xs flex items-center justify-center gap-1.5 transition active:scale-95 disabled:opacity-50"
                >
                  <Play className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>{sharingAnimatedVideo ? 'Gravando vídeo...' : 'Compartilhar vídeo'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleShareWorkoutLog(wLog)}
                  disabled={sharingAnimatedVideo || sharingWorkoutId === wLog.id}
                  className="py-3 px-3 rounded-2xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700/90 text-emerald-300 font-bold text-xs flex items-center justify-center gap-1.5 transition active:scale-95 disabled:opacity-50"
                >
                  <Share2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>{sharingWorkoutId === wLog.id ? 'Gerando...' : 'Compartilhar imagem'}</span>
                </button>
              </div>

                            <button
                type="button"
                onClick={() => setWorkoutSharePreviewLog(null)}
                className="w-full py-2.5 px-3 rounded-xl bg-zinc-900/90 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 font-bold text-xs flex items-center justify-center gap-1.5 transition"
              >
                <span>Fechar</span>
              </button>
            </div>
          </div>
        );
      })()}

      {appLocked && (
        <div className="fixed inset-0 z-[60] bg-zinc-950/98 backdrop-blur-2xl flex flex-col items-center justify-center p-6 text-center space-y-5">
          <div className="w-16 h-16 rounded-2xl bg-emerald-500/15 border border-emerald-500/35 flex items-center justify-center text-emerald-300">
            <ShieldCheck className="w-8 h-8" />
          </div>
          <div className="space-y-1 max-w-xs">
            <h2 className="text-lg font-extrabold text-zinc-100">ApexPulse bloqueado</h2>
            <p className="text-xs text-zinc-400">
              Confirme sua impressão digital ou a senha do sistema para continuar.
            </p>
            {unlockErrorMsg && (
              <p className="text-xs text-rose-300 font-semibold pt-1">{unlockErrorMsg}</p>
            )}
          </div>
          <button
            type="button"
            onClick={async () => {
              const ok = await requestDeviceAuth('Desbloquear ApexPulse');
              if (ok) {
                try {
                  localStorage.removeItem('apexpulse_lock_pending');
                  localStorage.setItem('apexpulse_last_bg_at', String(Date.now()));
                } catch (e) {}
                setAppLocked(false);
                setUnlockErrorMsg('');
              } else {
                setUnlockErrorMsg('Não foi possível autenticar. Tente novamente.');
              }
            }}
            className="w-full max-w-xs py-3.5 rounded-2xl bg-emerald-400 hover:bg-emerald-300 text-zinc-950 font-extrabold text-sm transition"
          >
            Desbloquear com digital ou senha
          </button>
        </div>
      )}

      <header className="sticky top-0 z-30 bg-[#09090B]/85 backdrop-blur-xl border-b border-zinc-900 px-5 pt-5 pb-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setActiveTab('profile')}
              className={"relative w-12 h-12 rounded-full p-0.5 bg-gradient-to-tr " + (state.profile.avatarGradient || "from-emerald-500 to-teal-700") + " shrink-0"}
            >
              <div className="w-full h-full rounded-full bg-zinc-950 overflow-hidden flex items-center justify-center">
                {state.profile.avatarUrl ? (
                  <img
                    src={state.profile.avatarUrl}
                    alt="Perfil"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div
                    className={'w-full h-full bg-gradient-to-br ' + state.profile.avatarGradient + ' flex items-center justify-center text-white font-bold text-base'}
                  >
                    {(state.profile.name || 'A')[0].toUpperCase()}
                  </div>
                )}
              </div>
              <span className="absolute -bottom-1 -right-1 bg-zinc-950 border border-emerald-500/50 text-emerald-400 text-[10px] font-bold px-1.5 py-0.2 rounded-full tabular-nums">
                Nv.{level}
              </span>
            </button>

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 min-w-0">
                <h1 className="font-semibold text-[13px] text-zinc-100 whitespace-nowrap truncate leading-tight">
                  {(state.profile.name || 'Atleta').slice(0, 20)}
                </h1>
              </div>
              <div className="flex items-center gap-1.5 mt-1">
                <div className="w-20 h-1.5 bg-zinc-900 rounded-full overflow-hidden shrink-0">
                  <div
                    className="h-full bg-emerald-500 rounded-full transition-all duration-500"
                    style={{ width: levelProgress + '%' }}
                  />
                </div>
                <span className="text-[10px] text-zinc-400 tabular-nums whitespace-nowrap shrink-0 leading-none">
                  {xpInCurrentLevel}/500 XP
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => { setActiveGame(null); setGamesOpen(true); }}
              aria-label="Jogos Offline"
              title="Jogos Offline"
              className="w-8 h-8 rounded-full bg-zinc-900/95 hover:bg-zinc-800 border border-zinc-800 hover:border-emerald-500/40 text-zinc-200 hover:text-emerald-400 flex items-center justify-center transition active:scale-95"
            >
              <GamepadIcon className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                const todayStr = getTodayKey();
                const now = new Date();
                setCalendarSelectedDate(todayStr);
                setCalendarViewMonth({ year: now.getFullYear(), month: now.getMonth() });
                setCalendarOpen(true);
              }}
              aria-label="Calendário"
              title="Calendário"
              className="w-8 h-8 rounded-full bg-zinc-900/95 hover:bg-zinc-800 border border-zinc-800 hover:border-emerald-500/40 text-zinc-200 hover:text-emerald-400 flex items-center justify-center transition active:scale-95"
            >
              <Calendar className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setGlobalSearchOpen(true)}
              aria-label="Busca"
              title="Busca"
              className="w-8 h-8 rounded-full bg-zinc-900/95 hover:bg-zinc-800 border border-zinc-800 hover:border-emerald-500/40 text-zinc-200 hover:text-emerald-400 flex items-center justify-center transition active:scale-95"
            >
              <Search className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      <main className="px-5 md:px-8 pt-5 md:pt-7 space-y-5 md:space-y-6">
        {activeTab === 'today' && (
          <div className="space-y-5">
            <section className="bg-zinc-900/80 border border-zinc-800 rounded-3xl p-2">
              <div className="grid grid-cols-3 gap-1.5 bg-zinc-950 p-1 rounded-2xl border border-zinc-800/80">
                <button
                  type="button"
                  onClick={() => setTodaySubTab('overview')}
                  className={'py-2.5 px-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition whitespace-nowrap ' + (
                    todaySubTab === 'overview'
                      ? 'bg-emerald-400 text-zinc-950 shadow-sm'
                      : 'text-zinc-400 hover:text-zinc-200'
                  )}
                >
                  <Flame className="w-3.5 h-3.5 shrink-0" />
                  <span>Hoje</span>
                </button>

                <button
                  type="button"
                  onClick={() => setTodaySubTab('tasks')}
                  className={'py-2.5 px-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition whitespace-nowrap ' + (
                    todaySubTab === 'tasks'
                      ? 'bg-emerald-400 text-zinc-950 shadow-sm'
                      : 'text-zinc-400 hover:text-zinc-200'
                  )}
                >
                  <CheckSquare className="w-3.5 h-3.5 shrink-0" />
                  <span>Tarefas</span>
                </button>

                <button
                  type="button"
                  onClick={() => setTodaySubTab('finance')}
                  className={'py-2.5 px-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition whitespace-nowrap ' + (
                    todaySubTab === 'finance'
                      ? 'bg-emerald-400 text-zinc-950 shadow-sm'
                      : 'text-zinc-400 hover:text-zinc-200'
                  )}
                >
                  <Wallet className="w-3.5 h-3.5 shrink-0" />
                  <span>Finanças</span>
                </button>
              </div>
            </section>

            {todaySubTab === 'overview' && (
              <>
            <div className="grid grid-cols-2 gap-3">
              <section className="bg-zinc-900/60 border border-zinc-800/70 rounded-3xl p-4 flex flex-col justify-between gap-3">
                <div className="flex items-start justify-between gap-2">
                  <div
                    className="w-10 h-10 rounded-2xl border flex items-center justify-center shrink-0"
                    style={{
                      backgroundColor: lastDrinkColor + '22',
                      borderColor: lastDrinkColor + '55'
                    }}
                  >
                    <Droplets className="w-5 h-5" style={{ color: lastDrinkColor }} />
                  </div>
                  <span className="text-[11px] font-bold text-sky-300 tabular-nums">
                    {waterPercent}%
                  </span>
                </div>

                <div>
                  <h2 className="font-semibold text-sm text-zinc-100">Hidratação</h2>
                  <p className="text-[11px] text-zinc-400 tabular-nums mt-0.5 leading-snug">
                    {totalWaterMl} / {formatVolumeLabel(state.waterGoal)}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setNutritionSubTab('water');
                    setActiveTab('nutrition');
                  }}
                  className="w-full py-2 px-3 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/30 text-sky-300 font-semibold text-xs flex items-center justify-center gap-1 transition"
                >
                  <span>Aba Água</span>
                  <ChevronRight className="w-3.5 h-3.5 mr-0.5 shrink-0" />
                </button>
              </section>

              <section className="bg-zinc-900/60 border border-zinc-800/70 rounded-3xl p-4 flex flex-col justify-between gap-3">
                <div className="flex items-start justify-between gap-2">
                  <div
                    className="w-10 h-10 rounded-2xl border flex items-center justify-center shrink-0"
                    style={{
                      backgroundColor: lastMealColor + '22',
                      borderColor: lastMealColor + '55'
                    }}
                  >
                    <Utensils className="w-5 h-5" style={{ color: lastMealColor }} />
                  </div>
                  <span className={'text-[9px] font-semibold px-2 py-0.5 rounded-full border truncate max-w-[84px] ' + activePhaseObj.badgeClass}>
                    {activePhaseObj.label}
                  </span>
                </div>

                <div>
                  <h2 className="font-semibold text-sm text-zinc-100">Calorias</h2>
                  <p className="text-[11px] text-zinc-400 tabular-nums mt-0.5 leading-snug">
                    {totalCaloriesToday.toLocaleString('pt-BR')} / {formatKcalLabel(state.calorieGoal)}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setNutritionSubTab('calories');
                    setActiveTab('nutrition');
                  }}
                  className="w-full py-2 px-3 rounded-xl bg-orange-500/15 hover:bg-orange-500/25 border border-orange-500/30 text-orange-300 font-semibold text-xs flex items-center justify-center gap-1 transition"
                >
                  <span>Abrir</span>
                  <ChevronRight className="w-3.5 h-3.5 mr-0.5 shrink-0" />
                </button>
              </section>
            </div>

            <section className="bg-zinc-900/60 border border-zinc-800/70 rounded-3xl p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-3 min-w-0">
                  <div className={
                    'w-11 h-11 rounded-2xl border flex items-center justify-center shrink-0 transition ' +
                    (state.ambientSound.enabled
                      ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-400'
                      : 'bg-zinc-950 border-zinc-800 text-zinc-400')
                  }>
                    <Volume2 className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <h2 className="font-semibold text-sm text-zinc-100">Som Ambiente</h2>
                    <p className="text-xs text-zinc-400 truncate">
                      {activeAmbientObj.name}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      const nextEnabled = !state.ambientSound.enabled;
                      if (!nextEnabled) {
                        ambientNotifWasShownRef.current = false;
                      }
                      setState((prev) => ({
                        ...prev,
                        ambientSound: {
                          ...prev.ambientSound,
                          enabled: nextEnabled
                        }
                      }));
                    }}
                    className={'px-3 py-1.5 rounded-full text-xs font-bold border transition ' + (
                      state.ambientSound.enabled
                        ? 'bg-emerald-500 text-zinc-950 border-emerald-400'
                        : 'bg-zinc-950 text-zinc-400 border-zinc-800'
                    )}
                  >
                    {state.ambientSound.enabled ? 'ON' : 'OFF'}
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowAmbientPanel((prev) => !prev)}
                    className="px-3 py-1.5 rounded-xl bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 text-xs font-semibold text-zinc-200 transition"
                  >
                    {showAmbientPanel ? 'Ocultar' : 'Ajustar'}
                  </button>
                </div>
              </div>

              {showAmbientPanel && (
                <div className="pt-3 border-t border-zinc-800/80 space-y-3">
                  <div className="grid grid-cols-2 gap-2">
                    {AMBIENT_SOUNDS.map((snd) => {
                      const selected = state.ambientSound.soundId === snd.id;
                      return (
                        <button
                          key={snd.id}
                          type="button"
                          onClick={() => {
                            ambientNotifWasShownRef.current = true;
                            setState((prev) => ({
                              ...prev,
                              ambientSound: {
                                ...prev.ambientSound,
                                soundId: snd.id,
                                enabled: true
                              }
                            }));
                          }}
                          className={'p-3 rounded-2xl border text-left transition space-y-1 ' + (
                            selected
                              ? 'bg-emerald-500/15 border-emerald-500/50 text-zinc-100'
                              : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:border-zinc-700'
                          )}
                        >
                          <div className="flex items-center justify-between">
                            <AmbientSoundIcon
                              iconId={snd.icon}
                              className={'w-4 h-4 ' + (selected ? 'text-emerald-400' : 'text-zinc-400')}
                            />
                            {selected && (
                              <span className="w-2 h-2 rounded-full bg-emerald-400" />
                            )}
                          </div>
                          <span className="text-xs font-bold block text-zinc-100">{snd.name}</span>
                          <span className="text-[10px] text-zinc-400 line-clamp-2 block leading-snug">
                            {snd.desc}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-3.5 space-y-2.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-zinc-300 font-semibold flex items-center gap-1.5">
                        <Volume2 className="w-3.5 h-3.5 text-emerald-400" />
                        <span>Volume</span>
                      </span>
                    </div>

                    <input
                      type="range"
                      min="1"
                      max="5"
                      step="1"
                      value={state.ambientSound.volumeLevel}
                      onChange={(e) =>
                        setState((prev) => ({
                          ...prev,
                          ambientSound: {
                            ...prev.ambientSound,
                            volumeLevel: clampRange(Number(e.target.value), 1, 5, 2)
                          }
                        }))
                      }
                      className="w-full accent-emerald-500 cursor-pointer"
                    />

                    <div className="grid grid-cols-5 gap-1">
                      {[1, 2, 3, 4, 5].map((lvl) => (
                        <button
                          key={lvl}
                          type="button"
                          onClick={() =>
                            setState((prev) => ({
                              ...prev,
                              ambientSound: { ...prev.ambientSound, volumeLevel: lvl }
                            }))
                          }
                          className={'py-1 rounded-lg text-[11px] font-bold tabular-nums border ' + (
                            state.ambientSound.volumeLevel === lvl
                              ? 'bg-emerald-500 text-zinc-950 border-emerald-400'
                              : 'bg-zinc-900 text-zinc-400 border-zinc-800'
                          )}
                        >
                          {lvl}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </section>

            <section className="bg-zinc-900/60 border border-zinc-800/70 rounded-3xl p-5">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center">
                    <Footprints className="w-5 h-5 text-emerald-400" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="font-semibold text-sm text-zinc-100">Meta de Passos</h2>
                    </div>
                    <p className="text-xs text-zinc-400 tabular-nums">
                      {state.steps.toLocaleString('pt-BR')} / {state.stepsGoal.toLocaleString('pt-BR')} passos
                    </p>
                  </div>
                </div>
                <span className="text-xs font-bold text-emerald-400 tabular-nums">
                  {stepsPercent}%
                </span>
              </div>

              <div className="w-full h-3 bg-zinc-950 rounded-full overflow-hidden mb-3 border border-zinc-800/60">
                <div
                  className="h-full bg-gradient-to-r from-emerald-500 to-teal-400 rounded-full transition-all duration-500"
                  style={{ width: stepsPercent + '%' }}
                />
              </div>

              <div className="flex items-center justify-between text-[11px] text-zinc-400 tabular-nums">
                <span>≈ {(state.steps * 0.00075).toFixed(2)} km percorridos</span>
                <span>≈ {Math.round(state.steps * 0.04)} kcal</span>
              </div>
            </section>

            <section className="bg-zinc-900/60 border border-zinc-800/70 rounded-3xl p-5 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-violet-500/15 border border-violet-500/30 flex items-center justify-center">
                  <Dumbbell className="w-5 h-5 text-violet-400" />
                </div>
                <div>
                  <h3 className="font-semibold text-sm text-zinc-100">
                    {state.workoutCompletedToday
                      ? 'Treino concluído'
                      : activeRoutine
                      ? activeRoutine.name
                      : 'Sem treino criado'}
                  </h3>
                  <p className="text-xs text-zinc-400">
                    {activeRoutine
                      ? doneSets + ' de ' + totalSets + ' séries concluídas'
                      : 'Crie seu treino completo na aba Treino'}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setActiveTab('workout')}
                className="px-4 py-2 rounded-xl bg-violet-500 hover:bg-violet-400 text-zinc-950 font-semibold text-xs flex items-center gap-1 transition"
              >
                <span>Abrir</span>
                <ChevronRight className="w-4 h-4 mr-0.5 shrink-0" />
              </button>
            </section>
              </>
            )}

            {todaySubTab === 'tasks' && (() => {
              const allTodos = Array.isArray(state.todos) ? state.todos : [];
              const todayKey = getTodayKey();
              const isTaskForToday = (t) => Boolean(t.myDay) || t.dueDate === todayKey || isTodoOverdue(t);

              const todayTodos = allTodos.filter(isTaskForToday);
              const todayDoneCount = todayTodos.filter((t) => t.completed).length;
              const todayTotalCount = todayTodos.length;
              const todayPct = todayTotalCount > 0 ? Math.round((todayDoneCount / todayTotalCount) * 100) : 0;
              const totalDoneCount = allTodos.filter((t) => t.completed).length;
              const overdueCount = allTodos.filter((t) => isTodoOverdue(t)).length;

              const priorityWeight = { high: 0, medium: 1, low: 2 };
              const timeToMinutes = (hhmm) => {
                if (!/^\d{2}:\d{2}$/.test(String(hhmm || ''))) return 9999;
                const [h, m] = hhmm.split(':').map(Number);
                return h * 60 + m;
              };

              const filteredTodos = allTodos
                .filter((t) => {
                  if (todoViewFilter === 'today' && !isTaskForToday(t)) return false;
                  if (todoViewFilter === 'pending' && t.completed) return false;
                  if (todoViewFilter === 'overdue' && !isTodoOverdue(t)) return false;
                  if (todoViewFilter === 'done' && !t.completed) return false;
                  if (todoAreaFilter !== 'all' && t.area !== todoAreaFilter) return false;
                  if (todoPriorityFilter !== 'all' && t.priority !== todoPriorityFilter) return false;
                  if (todoSearchQuery.trim()) {
                    const q = todoSearchQuery.trim().toLowerCase();
                    const inTitle = String(t.title || '').toLowerCase().includes(q);
                    const inSub = Array.isArray(t.subtasks) && t.subtasks.some((s) => String(s.text || '').toLowerCase().includes(q));
                    if (!inTitle && !inSub) return false;
                  }
                  return true;
                })
                .sort((a, b) => {
                  if (a.completed !== b.completed) return a.completed ? 1 : -1;
                  const aOver = isTodoOverdue(a) ? 0 : 1;
                  const bOver = isTodoOverdue(b) ? 0 : 1;
                  if (aOver !== bOver) return aOver - bOver;
                  const pa = priorityWeight[a.priority] ?? 1;
                  const pb = priorityWeight[b.priority] ?? 1;
                  if (pa !== pb) return pa - pb;
                  const ta = timeToMinutes(a.dueTime);
                  const tb = timeToMinutes(b.dueTime);
                  if (ta !== tb) return ta - tb;
                  return (b.createdAt || 0) - (a.createdAt || 0);
                });

              const formatDueBadge = (t) => {
                const parts = [];
                if (t.dueDate === todayKey) parts.push('Hoje');
                else if (t.dueDate === getTomorrowKey()) parts.push('Amanhã');
                else if (t.dueDate) parts.push(t.dueDate.slice(8, 10) + '/' + t.dueDate.slice(5, 7));
                else if (t.myDay) parts.push('Meu Dia');

                if (t.dueTime) parts.push(t.dueTime);
                return parts.join(' • ');
              };

              const allNotes = Array.isArray(state.notes) ? state.notes : [];
              const filteredNotes = allNotes
                .filter((n) => {
                  if (noteAreaFilter !== 'all' && n.area !== noteAreaFilter) return false;
                  if (noteSearchQuery.trim()) {
                    const q = noteSearchQuery.trim().toLowerCase();
                    const matchTitle = String(n.title || '').toLowerCase().includes(q);
                    const matchBody = String(n.content || '').toLowerCase().includes(q);
                    if (!matchTitle && !matchBody) return false;
                  }
                  return true;
                })
                .sort((a, b) => {
                  if (Boolean(a.pinned) !== Boolean(b.pinned)) return a.pinned ? -1 : 1;
                  return (b.updatedAt || b.createdAt || 0) - (a.updatedAt || a.createdAt || 0);
                });



              return (
                <div className="space-y-4">
                  {/* Alternador interno: Tarefas | Notas | Áudio */}
                  <div className="grid grid-cols-3 gap-1.5 bg-zinc-950 p-1 rounded-2xl border border-zinc-800">
                    <button
                      type="button"
                      onClick={() => setTasksSectionMode('tasks')}
                      className={'py-2 px-2 rounded-xl text-xs font-bold truncate transition ' + (
                        tasksSectionMode === 'tasks'
                          ? 'bg-zinc-800 text-emerald-300 border border-emerald-500/30'
                          : 'text-zinc-400 hover:text-zinc-200'
                      )}
                    >
                      Tarefas ({allTodos.filter((t) => !t.completed).length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setTasksSectionMode('notes')}
                      className={'py-2 px-2 rounded-xl text-xs font-bold truncate transition ' + (
                        tasksSectionMode === 'notes'
                          ? 'bg-zinc-800 text-emerald-300 border border-emerald-500/30'
                          : 'text-zinc-400 hover:text-zinc-200'
                      )}
                    >
                      Notas ({allNotes.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setTasksSectionMode('audio')}
                      className={'py-2 px-2 rounded-xl text-xs font-bold truncate transition ' + (
                        tasksSectionMode === 'audio'
                          ? 'bg-zinc-800 text-emerald-300 border border-emerald-500/30'
                          : 'text-zinc-400 hover:text-zinc-200'
                      )}
                    >
                      Áudio ({(Array.isArray(state.recordings) ? state.recordings : []).length})
                    </button>
                  </div>

                  {tasksSectionMode === 'audio' ? (() => {
                    const allRecs = Array.isArray(state.recordings) ? state.recordings : [];
                    const filteredRecs = allRecs.filter((r) => {
                      if (recAreaFilter !== 'all' && r.area !== recAreaFilter) return false;
                      if (recSearchQuery.trim()) {
                        const q = recSearchQuery.trim().toLowerCase();
                        if (!String(r.title || '').toLowerCase().includes(q)) return false;
                      }
                      return true;
                    });
                    return (
                      <div className="space-y-4">
                        <section className="bg-zinc-900/75 border border-zinc-800 rounded-3xl p-4 space-y-3">
                          <div className="flex items-center justify-between">
                            <div>
                              <h3 className="text-sm font-bold text-zinc-100">Gravador em segundo plano</h3>
                              <span className="text-[11px] text-zinc-400 block">
                                Grava em segundo plano ou com a tela bloqueada (enquanto o app estiver aberto)
                              </span>
                            </div>
                            <span className={'px-2.5 py-1 rounded-xl text-xs font-extrabold tabular-nums border ' + (
                              isRecordingVoice
                                ? 'bg-rose-500/20 border-rose-500/45 text-rose-300'
                                : 'bg-zinc-950 border-zinc-800 text-zinc-300'
                            )}>
                              {formatDurationMMSS(recordingSeconds)}
                            </span>
                          </div>

                          <input
                            type="text"
                            maxLength={45} value={recTitle}
                            onChange={(e) => setRecTitle(e.target.value)}
                            placeholder="Título da gravação (opcional)"
                            className="w-full bg-zinc-950 border border-zinc-800 rounded-2xl px-3.5 py-2 text-xs text-zinc-100 focus:outline-none focus:border-emerald-500/50"
                          />

                          <div className="grid grid-cols-4 gap-1.5">
                            {TODO_AREAS.map((area) => (
                              <button
                                key={area.id}
                                type="button"
                                onClick={() => setRecArea(area.id)}
                                className={'py-2 px-1.5 rounded-xl border text-[11px] font-bold truncate transition ' + (
                                  recArea === area.id
                                    ? area.badge + ' ring-1 ring-white/15'
                                    : 'bg-zinc-950/70 border-zinc-800 text-zinc-400'
                                )}
                              >
                                {area.label}
                              </button>
                            ))}
                          </div>

                          <div className="flex items-center gap-2 pt-1">
                            {!isRecordingVoice ? (
                              <button
                                type="button"
                                onClick={startVoiceRecording}
                                className="flex-1 py-2.5 px-4 rounded-xl bg-rose-500 hover:bg-rose-400 text-white font-bold text-xs transition"
                              >
                                Iniciar gravação
                              </button>
                            ) : (
                              <>
                                <button
                                  type="button"
                                  onClick={togglePauseVoiceRecording}
                                  className="flex-1 py-2.5 px-3 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-100 font-bold text-xs transition"
                                >
                                  {isPausedVoice ? 'Retomar' : 'Pausar'}
                                </button>
                                <button
                                  type="button"
                                  onClick={stopVoiceRecording}
                                  className="flex-1 py-2.5 px-3 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-zinc-950 font-extrabold text-xs transition"
                                >
                                  Salvar áudio
                                </button>
                              </>
                            )}
                          </div>
                        </section>

                        <section className="bg-zinc-900/75 border border-zinc-800 rounded-3xl p-4 space-y-3">
                          <div className="flex items-center justify-between gap-2">
                            <h3 className="text-sm font-bold text-zinc-100">Histórico de gravações</h3>
                            <div className="flex items-center gap-1">
                              {[1, 1.5, 2].map((spd) => (
                                <button
                                  key={spd}
                                  type="button"
                                  onClick={() => {
                                    setPlaybackRate(spd);
                                    if (audioPlayerRef.current) audioPlayerRef.current.playbackRate = spd;
                                  }}
                                  className={'px-2 py-0.5 rounded-lg text-[10px] font-bold border transition ' + (
                                    playbackRate === spd
                                      ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300'
                                      : 'bg-zinc-950 border-zinc-800 text-zinc-400'
                                  )}
                                >
                                  {spd}x
                                </button>
                              ))}
                            </div>
                          </div>

                          <div className="space-y-2">
                            <div className="relative">
                              <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
                              <input
                                type="text"
                                maxLength={40}
                                value={recSearchQuery}
                                onChange={(e) => setRecSearchQuery(e.target.value.slice(0, 40))}
                                placeholder="Buscar gravação..."
                                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl pl-8 pr-3 py-1.5 text-xs text-zinc-100 focus:outline-none focus:border-emerald-500/50"
                              />
                            </div>

                            <div className="relative">
                              <select
                                value={recAreaFilter}
                                onChange={(e) => setRecAreaFilter(e.target.value)}
                                className="w-full appearance-none bg-zinc-950 border border-zinc-800 rounded-xl pl-3 pr-8 py-1.5 text-[11px] text-zinc-200 focus:outline-none focus:border-emerald-500/50"
                              >
                                <option value="all">Área: Todas</option>
                                {TODO_AREAS.map((a) => (
                                  <option key={a.id} value={a.id}>{a.label}</option>
                                ))}
                              </select>
                              <ChevronDown className="w-3.5 h-3.5 text-zinc-400 pointer-events-none absolute right-3 top-1/2 -translate-y-1/2" />
                            </div>
                          </div>

                          {filteredRecs.length > 0 ? (
                            <div className="space-y-2">
                              {filteredRecs.map((rec) => {
                                const areaObj = TODO_AREAS.find((a) => a.id === rec.area);
                                const isPlaying = playingRecId === rec.id;
                                const isCurrentTrack = activeAudioRecId === rec.id;
                                const totalDur = Math.max(
                                  1,
                                  Number((isCurrentTrack && audioDurationSec > 0 ? audioDurationSec : rec.durationSec) || 1)
                                );
                                const currentPos = isCurrentTrack ? Math.min(totalDur, Math.max(0, audioCurrentSec)) : 0;
                                const isEditingTitle = editingRecId === rec.id;
                                const dt = new Date(rec.createdAt || Date.now());
                                const dateLabel =
                                  String(dt.getDate()).padStart(2, '0') +
                                  '/' +
                                  String(dt.getMonth() + 1).padStart(2, '0') +
                                  ' ' +
                                  String(dt.getHours()).padStart(2, '0') +
                                  ':' +
                                  String(dt.getMinutes()).padStart(2, '0');

                                return (
                                  <div
                                    key={rec.id}
                                    className="rounded-2xl p-3 bg-zinc-950/75 border border-zinc-800/80 space-y-2.5 overflow-hidden"
                                  >
                                    <div className="flex items-start justify-between gap-2">
                                      <div className="min-w-0 flex-1">
                                        {isEditingTitle ? (
                                          <div className="flex items-center gap-1.5 w-full mb-1">
                                            <input
                                              type="text"
                                              maxLength={45} value={editingRecTitleText}
                                              onChange={(e) => setEditingRecTitleText(e.target.value)}
                                              onKeyDown={(e) => {
                                                if (e.key === 'Enter') handleSaveRecordingTitle(rec.id);
                                                if (e.key === 'Escape') {
                                                  setEditingRecId(null);
                                                  setEditingRecTitleText('');
                                                }
                                              }}
                                              placeholder="Título do áudio"
                                              className="flex-1 min-w-0 bg-zinc-900 border border-emerald-500/50 rounded-xl px-2.5 py-1.5 text-xs text-zinc-100 focus:outline-none"
                                              autoFocus
                                            />
                                            <button
                                              type="button"
                                              onClick={() => handleSaveRecordingTitle(rec.id)}
                                              className="px-2.5 py-1.5 rounded-xl bg-emerald-400 text-zinc-950 text-[10px] font-extrabold shrink-0"
                                            >
                                              OK
                                            </button>
                                          </div>
                                        ) : (
                                          <div className="flex items-center gap-2 min-w-0">
                                            <h4
                                              onClick={() => {
                                                setEditingRecId(rec.id);
                                                setEditingRecTitleText(rec.title || 'Gravação de voz');
                                              }}
                                              className="text-xs font-bold text-zinc-100  cursor-pointer hover:text-emerald-300 transition min-w-0 max-w-full [overflow-wrap:anywhere] break-words leading-snug"
                                            >
                                              {rec.title || 'Gravação de voz'}
                                            </h4>
                                            <button
                                              type="button"
                                              onClick={() => {
                                                setEditingRecId(rec.id);
                                                setEditingRecTitleText(rec.title || 'Gravação de voz');
                                              }}
                                              title="Renomear gravação"
                                              aria-label="Renomear gravação"
                                              className="p-1 rounded-lg bg-zinc-900/90 hover:bg-zinc-800 border border-zinc-800/80 text-zinc-300 hover:text-emerald-300 shrink-0 transition"
                                            >
                                              <Pencil className="w-3 h-3" />
                                            </button>
                                          </div>
                                        )}
                                        <div className="flex items-center gap-1.5 flex-wrap mt-1">
                                          <span className="px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-300 text-[10px] font-bold tabular-nums">
                                            {formatDurationMMSS(rec.durationSec)}
                                          </span>
                                          {areaObj && (
                                            <span className={'px-1.5 py-0.5 rounded border text-[10px] font-bold ' + areaObj.badge}>
                                              {areaObj.label}
                                            </span>
                                          )}
                                          <span className="text-[10px] text-zinc-500 tabular-nums">{dateLabel}</span>
                                        </div>
                                      </div>

                                      <div className="flex items-center gap-1.5 shrink-0">
                                        <button
                                          type="button"
                                          onClick={() => handleTogglePlayRecording(rec)}
                                          className={'px-3 py-1.5 rounded-xl text-[11px] font-bold border transition ' + (
                                            isPlaying
                                              ? 'bg-amber-500/20 border-amber-500/40 text-amber-300'
                                              : 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300'
                                          )}
                                        >
                                          {isPlaying ? 'Pausar' : 'Ouvir'}
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => handleDeleteRecording(rec.id)}
                                          className="px-2 py-1.5 rounded-lg text-[10px] text-zinc-400 hover:text-rose-300 transition"
                                        >
                                          ✕
                                        </button>
                                      </div>
                                    </div>

                                    <div className="space-y-1.5 pt-0.5">
                                      <div className="flex items-center gap-2">
                                        <button
                                          type="button"
                                          onClick={() => handleSkipRecording(rec, -5)}
                                          className="px-1.5 py-0.5 rounded-md bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-[10px] font-bold text-zinc-300 tabular-nums shrink-0 transition"
                                        >
                                          -5s
                                        </button>
                                        <input
                                          type="range"
                                          min={0}
                                          max={totalDur}
                                          step={0.1}
                                          value={currentPos}
                                          onChange={(e) => handleSeekRecording(rec, parseFloat(e.target.value))}
                                          aria-label="Progresso do áudio"
                                          className="flex-1 h-1.5 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-emerald-400"
                                        />
                                        <button
                                          type="button"
                                          onClick={() => handleSkipRecording(rec, 5)}
                                          className="px-1.5 py-0.5 rounded-md bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-[10px] font-bold text-zinc-300 tabular-nums shrink-0 transition"
                                        >
                                          +5s
                                        </button>
                                      </div>
                                      <div className="flex items-center justify-between text-[10px] text-zinc-400 tabular-nums px-0.5">
                                        <span>{formatDurationMMSS(Math.floor(currentPos))}</span>
                                        <span>{formatDurationMMSS(Math.floor(totalDur))}</span>
                                      </div>
                                    </div>

                                    <div className="flex items-center justify-between gap-1.5 pt-1 border-t border-zinc-800/60">
                                      <button
                                        type="button"
                                        onClick={() => handleShareRecording(rec)}
                                        className="px-2.5 py-1 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-[10px] font-bold text-sky-300 transition"
                                      >
                                        Compartilhar
                                      </button>
                                      <div className="flex items-center gap-1.5">
                                        <button
                                          type="button"
                                          onClick={() => handleConvertRecordingToNote(rec)}
                                          className="px-2.5 py-1 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-[10px] font-bold text-zinc-300 transition"
                                        >
                                          Virar nota
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => handleConvertRecordingToTodo(rec)}
                                          className="px-2.5 py-1 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-[10px] font-bold text-emerald-300 transition"
                                        >
                                          Virar tarefa
                                        </button>
                                      </div>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          ) : (
                            <p className="text-xs text-zinc-400 text-center py-4">
                              Nenhuma gravação salva ainda.
                            </p>
                          )}
                        </section>
                      </div>
                    );
                  })() : tasksSectionMode === 'notes' ? (
                    <div className="space-y-4">
                      <form onSubmit={handleAddNote} className="bg-zinc-900/75 border border-zinc-800 rounded-3xl p-4 space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <div className="min-w-0 flex-1">
                            <h3 className="text-sm font-bold text-zinc-100">Nova nota</h3>
                            <span className="text-[11px] text-zinc-400 block">Rascunhos e ideias</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => setShowNewNoteCard((prev) => !prev)}
                            className="px-3 py-1.5 rounded-xl bg-zinc-950/90 hover:bg-zinc-800 border border-zinc-800 text-xs font-semibold text-emerald-300 transition shrink-0"
                          >
                            {showNewNoteCard ? 'Ocultar' : 'Expandir'}
                          </button>
                        </div>

                        {showNewNoteCard && (
                          <div className="pt-2.5 border-t border-zinc-800/80 space-y-3">
                        <input
                          type="text"
                          maxLength={50} value={noteTitle}
                          onChange={(e) => setNoteTitle(e.target.value)}
                          placeholder="Título da nota (opcional)"
                          className="w-full bg-zinc-950 border border-zinc-800 rounded-2xl px-3.5 py-2 text-xs text-zinc-100 focus:outline-none focus:border-emerald-500/50"
                        />

                        <textarea
                          rows={3}
                          maxLength={2000} value={noteContent}
                          onChange={(e) => setNoteContent(e.target.value)}
                          placeholder="Escreva anotações, resumos, roteiros ou ideias..."
                          className="w-full bg-zinc-950 border border-zinc-800 rounded-2xl px-3.5 py-2.5 text-xs text-zinc-100 focus:outline-none focus:border-emerald-500/50 resize-none"
                        />

                        <div className="space-y-1.5">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 block">
                            Área
                          </span>
                          <div className="grid grid-cols-4 gap-1.5">
                            {TODO_AREAS.map((area) => (
                              <button
                                key={area.id}
                                type="button"
                                onClick={() => setNoteArea(area.id)}
                                className={'py-2 px-1.5 rounded-xl border text-[11px] font-bold truncate transition ' + (
                                  noteArea === area.id
                                    ? area.badge + ' ring-1 ring-white/15'
                                    : 'bg-zinc-950/70 border-zinc-800 text-zinc-400'
                                )}
                              >
                                {area.label}
                              </button>
                            ))}
                          </div>
                        </div>

                        <div className="flex justify-end pt-1">
                          <button
                            type="submit"
                            className="px-4 py-2 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-zinc-950 font-bold text-xs transition"
                          >
                            Salvar nota
                          </button>
                        </div>
                          </div>
                        )}
                      </form>

                      <section className="bg-zinc-900/75 border border-zinc-800 rounded-3xl p-4 space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="text-sm font-bold text-zinc-100">Suas notas</h3>
                          <span className="text-[11px] text-zinc-400 tabular-nums">{filteredNotes.length}</span>
                        </div>

                        <div className="space-y-2">
                          <div className="relative">
                            <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
                            <input
                              type="text"
                              maxLength={40}
                              value={noteSearchQuery}
                              onChange={(e) => setNoteSearchQuery(e.target.value.slice(0, 40))}
                              placeholder="Buscar nas notas..."
                              className="w-full bg-zinc-950 border border-zinc-800 rounded-xl pl-8 pr-3 py-1.5 text-xs text-zinc-100 focus:outline-none focus:border-emerald-500/50"
                            />
                          </div>

                          <div className="relative">
                            <select
                              value={noteAreaFilter}
                              onChange={(e) => setNoteAreaFilter(e.target.value)}
                              className="w-full appearance-none bg-zinc-950 border border-zinc-800 rounded-xl pl-3 pr-8 py-1.5 text-[11px] text-zinc-200 focus:outline-none focus:border-emerald-500/50"
                            >
                              <option value="all">Área: Todas</option>
                              {TODO_AREAS.map((a) => (
                                <option key={a.id} value={a.id}>{a.label}</option>
                              ))}
                            </select>
                            <ChevronDown className="w-3.5 h-3.5 text-zinc-400 pointer-events-none absolute right-3 top-1/2 -translate-y-1/2" />
                          </div>
                        </div>

                        {filteredNotes.length > 0 ? (
                          <div className="space-y-2.5">
                            {filteredNotes.map((n) => {
                              const areaObj = TODO_AREAS.find((a) => a.id === n.area);
                              const dateLabel = formatNoteDate(n.updatedAt || n.createdAt);
                              return (
                                <div
                                  key={n.id}
                                  onClick={() => {
                                    setActiveNoteId(n.id);
                                    setEditingNoteId(null);
                                  }}
                                  className={'rounded-2xl p-3.5 space-y-2 border overflow-hidden cursor-pointer active:scale-[0.99] transition ' + (
                                    n.pinned
                                      ? 'bg-emerald-950/20 border-emerald-500/35 hover:border-emerald-500/55'
                                      : 'bg-zinc-950/75 border-zinc-800/80 hover:border-zinc-700'
                                  )}
                                >
                                  <div className="flex items-start justify-between gap-2 min-w-0">
                                    <div className="min-w-0 flex-1">
                                      <h4 className="text-xs font-bold text-zinc-100 min-w-0 max-w-full [overflow-wrap:anywhere] break-words leading-snug line-clamp-1">
                                        {n.title || 'Sem título'}
                                      </h4>
                                      {n.content && (
                                        <p className="text-xs text-zinc-400 leading-relaxed mt-1 min-w-0 max-w-full [overflow-wrap:anywhere] break-words line-clamp-2">
                                          {n.content}
                                        </p>
                                      )}
                                      <div className="flex items-center gap-1.5 flex-wrap mt-2">
                                        {areaObj && (
                                          <span className={'px-1.5 py-0.5 rounded border text-[10px] font-bold ' + areaObj.badge}>
                                            {areaObj.label}
                                          </span>
                                        )}
                                        {dateLabel && (
                                          <span className="text-[10px] text-zinc-500 tabular-nums">
                                            {dateLabel}
                                          </span>
                                        )}
                                      </div>
                                    </div>

                                    <div
                                      className="flex items-center gap-1 shrink-0"
                                      onClick={(e) => e.stopPropagation()}
                                    >
                                      <button
                                        type="button"
                                        onClick={() => handleTogglePinNote(n.id)}
                                        title={n.pinned ? 'Desafixar nota' : 'Fixar nota'}
                                        className={'px-2 py-1 rounded-lg text-[10px] font-bold border transition ' + (
                                          n.pinned
                                            ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300'
                                            : 'bg-zinc-900 border-zinc-800 text-zinc-400'
                                        )}
                                      >
                                        {n.pinned ? 'Fixada' : 'Fixar'}
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setActiveNoteId(n.id);
                                          startEditingNote(n);
                                        }}
                                        title="Editar nota"
                                        className="p-1.5 rounded-lg bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-emerald-300 transition"
                                      >
                                        <Pencil className="w-3 h-3" />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => handleDeleteNote(n.id)}
                                        title="Excluir nota"
                                        className="px-1.5 py-1 rounded-lg text-[10px] text-zinc-400 hover:text-rose-300 transition"
                                      >
                                        ✕
                                      </button>
                                    </div>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        ) : (
                          <p className="text-xs text-zinc-400 text-center py-4">
                            Nenhuma nota encontrada.
                          </p>
                        )}
                      </section>
                    </div>
                  ) : (
                    <>
                  {/* Resumo do dia e atrasos */}
                  <section className="bg-zinc-900/75 border border-zinc-800 rounded-3xl p-4 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <span className="text-[11px] uppercase tracking-wider text-zinc-400 font-bold block">
                          Foco de hoje
                        </span>
                        <strong className="text-xl font-extrabold tabular-nums text-zinc-100">
                          {todayDoneCount} de {todayTotalCount} concluídas
                        </strong>
                      </div>
                      <div className="flex items-center gap-1.5">
                        {overdueCount > 0 && (
                          <span className="text-xs font-extrabold tabular-nums px-2.5 py-1 rounded-xl bg-rose-500/15 border border-rose-500/35 text-rose-300">
                            {overdueCount} atrasada{overdueCount > 1 ? 's' : ''}
                          </span>
                        )}
                        <span className="text-xs font-extrabold tabular-nums px-2.5 py-1 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300">
                          {todayPct}%
                        </span>
                      </div>
                    </div>

                    <div className="h-2 rounded-full bg-zinc-950 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-emerald-400 transition-all"
                        style={{ width: todayPct + '%' }}
                      />
                    </div>
                  </section>

                  {/* Aviso de conflito de horário entre alarmes */}
                  {alarmConflictWarning && (
                    <section className="bg-rose-950/50 border border-rose-500/45 rounded-3xl p-4 space-y-3">
                      <div className="space-y-1">
                        <span className="text-[10px] font-extrabold uppercase tracking-wider text-rose-300 block">
                          Horário bloqueado por conflito
                        </span>
                        <p className="text-xs text-zinc-100 leading-relaxed">
                          Já existe um alarme às <strong className="tabular-nums text-rose-200">{alarmConflictWarning.timeHHMM}</strong>
                          {alarmConflictWarning.dateKey ? (
                            <>
                              {' '}no dia <strong className="tabular-nums text-rose-200">{alarmConflictWarning.dateKey.split('-').reverse().join('/')}</strong>
                            </>
                          ) : null}{' '}
                          <strong>
                            {(alarmConflictWarning.originLabel || '') === 'aba Alarmes'
                              ? 'na aba Alarmes'
                              : `em ${alarmConflictWarning.originLabel || (alarmConflictWarning.source === 'finance' ? 'Finanças' : 'Tarefas')}`}
                          </strong>{' '}
                          ({alarmConflictWarning.name}). Para evitar conflitos e toques simultâneos, o alarme neste horário está bloqueado.
                        </p>
                      </div>
                      <div className={alarmConflictWarning.pendingPayload ? 'grid grid-cols-2 gap-2 text-xs font-bold' : 'flex justify-end text-xs font-bold'}>
                        {alarmConflictWarning.pendingPayload && (
                          <button
                            type="button"
                            onClick={() => commitTodoCreation(false)}
                            className="py-2 px-3 rounded-xl bg-zinc-900 border border-emerald-500/35 text-emerald-300 hover:bg-zinc-800 transition"
                          >
                            Salvar sem alarme
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setAlarmConflictWarning(null)}
                          className="py-2 px-3.5 rounded-xl bg-zinc-900 border border-zinc-700 text-zinc-200 hover:bg-zinc-800 transition"
                        >
                          Ajustar horário
                        </button>
                      </div>
                    </section>
                  )}

                  {/* Nova tarefa (recolhível) */}
                  <form onSubmit={handleAddTodo} className="bg-zinc-900/75 border border-zinc-800 rounded-3xl p-4 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <h3 className="text-sm font-bold text-zinc-100">Nova tarefa</h3>
                        <span className="text-[11px] text-emerald-300 font-semibold block">
                          +15 XP ao concluir
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => setShowNewTaskCard((prev) => !prev)}
                        className="px-3 py-1.5 rounded-xl bg-zinc-950/90 hover:bg-zinc-800 border border-zinc-800 text-xs font-semibold text-emerald-300 transition shrink-0"
                      >
                        {showNewTaskCard ? 'Ocultar' : 'Expandir'}
                      </button>
                    </div>

                    {showNewTaskCard && (
                      <div className="pt-2.5 border-t border-zinc-800/80 space-y-3">
                    <input
                      type="text"
                      maxLength={60} value={todoTitle}
                      onChange={(e) => setTodoTitle(e.target.value)}
                      placeholder="O que precisa ser feito?"
                      className="w-full bg-zinc-950 border border-zinc-800 rounded-2xl px-3.5 py-2.5 text-xs text-zinc-100 focus:outline-none focus:border-emerald-500/50"
                    />

                    {/* Área */}
                    <div className="space-y-1.5">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 block">
                        Área
                      </span>
                      <div className="grid grid-cols-4 gap-1.5">
                        {TODO_AREAS.map((area) => (
                          <button
                            key={area.id}
                            type="button"
                            onClick={() => setTodoCategory(area.id)}
                            className={'py-2 px-1.5 rounded-xl border text-[11px] font-bold truncate transition ' + (
                              todoCategory === area.id
                                ? area.badge + ' ring-1 ring-white/15'
                                : 'bg-zinc-950/70 border-zinc-800 text-zinc-400'
                            )}
                          >
                            {area.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Prioridade */}
                    <div className="space-y-1.5">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 block">
                        Prioridade
                      </span>
                      <div className="grid grid-cols-3 gap-1.5">
                        {TODO_PRIORITIES.map((p) => (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => setTodoPriority(p.id)}
                            className={'py-2 px-2 rounded-xl border text-[11px] font-bold transition ' + (
                              todoPriority === p.id
                                ? p.badge + ' ring-1 ring-white/15'
                                : 'bg-zinc-950/70 border-zinc-800 text-zinc-400'
                            )}
                          >
                            {p.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Prazo, Hora e Repetir */}
                    <div className="grid grid-cols-3 gap-2">
                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 block mb-1">
                          Prazo
                        </span>
                        <div className="relative">
                          <select
                            value={todoDueMode}
                            onChange={(e) => setTodoDueMode(e.target.value)}
                            className="w-full appearance-none bg-zinc-950 border border-zinc-800 rounded-xl pl-2.5 pr-7 py-2 text-xs text-zinc-200 focus:outline-none focus:border-emerald-500/50"
                          >
                            <option value="today">Hoje</option>
                            <option value="tomorrow">Amanhã</option>
                            <option value="custom">Data</option>
                            <option value="none">Sem data</option>
                          </select>
                          <ChevronDown className="w-3.5 h-3.5 text-zinc-400 pointer-events-none absolute right-3 top-1/2 -translate-y-1/2" />
                        </div>
                      </div>

                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 block mb-1">
                          Hora (opc.)
                        </span>
                        <div className="relative w-full">
                          <div className="w-full bg-zinc-950 border border-zinc-800 rounded-xl pl-2.5 pr-3 py-2 text-xs text-zinc-200 tabular-nums flex items-center justify-between pointer-events-none">
                            <span>{todoDueTime || '--:--'}</span>
                            <ChevronDown className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                          </div>
                          <input
                            type="time"
                            value={todoDueTime}
                            onChange={(e) => {
                              const val = e.target.value;
                              setTodoDueTime(val);
                              if (!val) setTodoAlarmEnabled(false);
                            }}
                            style={{ colorScheme: 'dark' }}
                            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                          />
                        </div>
                      </div>

                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 block mb-1">
                          Repetir
                        </span>
                        <div className="relative">
                          <select
                            value={todoRepeat}
                            onChange={(e) => setTodoRepeat(e.target.value)}
                            className="w-full appearance-none bg-zinc-950 border border-zinc-800 rounded-xl pl-2.5 pr-7 py-2 text-xs text-zinc-200 focus:outline-none focus:border-emerald-500/50"
                          >
                            {TODO_REPEAT_OPTIONS.map((r) => (
                              <option key={r.id} value={r.id}>{r.label}</option>
                            ))}
                          </select>
                          <ChevronDown className="w-3.5 h-3.5 text-zinc-400 pointer-events-none absolute right-3 top-1/2 -translate-y-1/2" />
                        </div>
                      </div>
                    </div>

                    {todoDueMode === 'custom' && (
                      <input
                        type="date"
                        value={todoCustomDate}
                        onChange={(e) => setTodoCustomDate(e.target.value)}
                        className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-zinc-200 tabular-nums"
                      />
                    )}

                    {/* Integração com o sistema de alarmes */}
                    <div className="flex items-center justify-between gap-2 bg-zinc-950/70 border border-zinc-800/80 rounded-2xl px-3 py-2">
                      <div className="min-w-0">
                        <span className="text-xs font-bold text-zinc-200 block">Alarme com detalhes da tarefa</span>
                        <span className="text-[10px] text-zinc-400 block truncate">
                          {todoDueTime
                            ? `Toca às ${todoDueTime} com o nome e o que será feito`
                            : 'Preencha a hora ao lado para ativar o alarme'}
                        </span>
                      </div>
                      <button
                        type="button"
                        disabled={!todoDueTime}
                        onClick={() => setTodoAlarmEnabled((prev) => !prev)}
                        className={'px-2.5 py-1.5 rounded-xl text-[11px] font-bold border transition shrink-0 ' + (!todoDueTime
                          ? 'bg-zinc-900 border-zinc-800 text-zinc-600 cursor-not-allowed'
                          : todoAlarmEnabled
                          ? 'bg-emerald-400 text-zinc-950 border-emerald-300'
                          : 'bg-zinc-900 border-zinc-700 text-zinc-300')}
                      >
                        {todoAlarmEnabled ? 'Ativo' : 'Desligado'}
                      </button>
                    </div>

                    {/* Subtarefas opcionais na criação */}
                    <div className="space-y-1.5">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 block">
                        Subtarefas (opcional)
                      </span>
                      <div className="flex items-center gap-1.5">
                        <input
                          type="text"
                          maxLength={50} value={todoSubtaskDraft}
                          onChange={(e) => setTodoSubtaskDraft(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              handleAddDraftSubtask();
                            }
                          }}
                          placeholder="Adicionar subtarefa"
                          className="flex-1 bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-zinc-100 focus:outline-none focus:border-emerald-500/50"
                        />
                        <button
                          type="button"
                          onClick={handleAddDraftSubtask}
                          title="Adicionar subtarefa"
                          className="px-3.5 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-sm font-extrabold text-zinc-200 transition"
                        >
                          +
                        </button>
                      </div>
                      {todoDraftSubtasks.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {todoDraftSubtasks.map((s) => (
                            <span
                              key={s.id}
                              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-zinc-950 border border-zinc-800 text-[11px] text-zinc-300"
                            >
                              <span>{s.text}</span>
                              <button
                                type="button"
                                onClick={() => setTodoDraftSubtasks((prev) => prev.filter((it) => it.id !== s.id))}
                                className="text-zinc-500 hover:text-rose-300"
                              >
                                ✕
                              </button>
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="flex justify-end pt-1">
                      <button
                        type="submit"
                        className="px-4 py-2 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-zinc-950 font-bold text-xs transition"
                      >
                        Salvar tarefa
                      </button>
                    </div>
                      </div>
                    )}
                  </form>

                  {/* Filtros e Lista */}
                  <section className="bg-zinc-900/75 border border-zinc-800 rounded-3xl p-4 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-sm font-bold text-zinc-100">Suas tarefas</h3>
                      {totalDoneCount > 0 && (
                        <button
                          type="button"
                          onClick={handleClearCompletedTodos}
                          className="text-[11px] font-semibold text-zinc-400 hover:text-rose-300 transition"
                        >
                          Limpar concluídas ({totalDoneCount})
                        </button>
                      )}
                    </div>

                    {/* Abas rápidas de visão */}
                    <div className="grid grid-cols-4 gap-1 bg-zinc-950 p-1 rounded-xl border border-zinc-800 text-[11px] font-bold">
                      {[
                        { id: 'today', label: 'Hoje' },
                        { id: 'pending', label: 'Pendentes' },
                        { id: 'overdue', label: 'Atrasadas' },
                        { id: 'done', label: 'Feitas' }
                      ].map((v) => (
                        <button
                          key={v.id}
                          type="button"
                          onClick={() => setTodoViewFilter(v.id)}
                          className={'py-1.5 rounded-lg transition ' + (
                            todoViewFilter === v.id
                              ? 'bg-emerald-400 text-zinc-950'
                              : 'text-zinc-400 hover:text-zinc-200'
                          )}
                        >
                          {v.label}
                        </button>
                      ))}
                    </div>

                    {/* Busca + filtros por Área e Prioridade */}
                    <div className="space-y-2">
                      <div className="relative">
                        <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          maxLength={40}
                          value={todoSearchQuery}
                          onChange={(e) => setTodoSearchQuery(e.target.value.slice(0, 40))}
                          placeholder="Buscar tarefa..."
                          className="w-full bg-zinc-950 border border-zinc-800 rounded-xl pl-8 pr-3 py-1.5 text-xs text-zinc-100 focus:outline-none focus:border-emerald-500/50"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-1.5 text-[11px]">
                        <div className="relative">
                          <select
                            value={todoAreaFilter}
                            onChange={(e) => setTodoAreaFilter(e.target.value)}
                            className="w-full appearance-none bg-zinc-950 border border-zinc-800 rounded-xl pl-2.5 pr-7 py-1.5 text-zinc-200 focus:outline-none focus:border-emerald-500/50"
                          >
                            <option value="all">Área: Todas</option>
                            {TODO_AREAS.map((a) => (
                              <option key={a.id} value={a.id}>{a.label}</option>
                            ))}
                          </select>
                          <ChevronDown className="w-3.5 h-3.5 text-zinc-400 pointer-events-none absolute right-3 top-1/2 -translate-y-1/2" />
                        </div>
                        <div className="relative">
                          <select
                            value={todoPriorityFilter}
                            onChange={(e) => setTodoPriorityFilter(e.target.value)}
                            className="w-full appearance-none bg-zinc-950 border border-zinc-800 rounded-xl pl-2.5 pr-7 py-1.5 text-zinc-200 focus:outline-none focus:border-emerald-500/50"
                          >
                            <option value="all">Prioridade: Todas</option>
                            <option value="high">Alta</option>
                            <option value="medium">Média</option>
                            <option value="low">Baixa</option>
                          </select>
                          <ChevronDown className="w-3.5 h-3.5 text-zinc-400 pointer-events-none absolute right-3 top-1/2 -translate-y-1/2" />
                        </div>
                      </div>
                    </div>

                    {filteredTodos.length > 0 ? (
                      <div className="space-y-2">
                        {filteredTodos.map((item) => {
                          const areaObj = TODO_AREAS.find((a) => a.id === item.area);
                          const prioObj = TODO_PRIORITIES.find((p) => p.id === item.priority);
                          const subs = Array.isArray(item.subtasks) ? item.subtasks : [];
                          const subsDone = subs.filter((s) => s.done).length;
                          const dueText = formatDueBadge(item);
                          const isExpanded = expandedTodoId === item.id;
                          const overdue = isTodoOverdue(item);

                          return (
                            <div
                              key={item.id}
                              className={'rounded-2xl p-3 space-y-2 border overflow-hidden transition ' + (
                                overdue
                                  ? 'bg-rose-950/30 border-rose-500/50'
                                  : 'bg-zinc-950/75 border-zinc-800/80'
                              )}
                            >
                              <div className="flex items-start justify-between gap-2">
                                <button
                                  type="button"
                                  onClick={() => handleToggleTodo(item.id)}
                                  className={'mt-0.5 w-5 h-5 rounded-lg border flex items-center justify-center shrink-0 transition ' + (
                                    item.completed
                                      ? 'bg-emerald-400 border-emerald-300 text-zinc-950'
                                      : overdue
                                      ? 'border-rose-400 bg-rose-500/15 text-transparent hover:border-rose-300'
                                      : 'border-zinc-600 bg-zinc-900 text-transparent hover:border-emerald-400'
                                  )}
                                >
                                  <Check className="w-3.5 h-3.5" />
                                </button>

                                <div
                                  onClick={() => setExpandedTodoId(isExpanded ? null : item.id)}
                                  className="min-w-0 flex-1 cursor-pointer"
                                >
                                  <div className="flex items-center gap-1.5 flex-wrap min-w-0">
                                    <p className={'text-xs font-bold leading-snug min-w-0 max-w-full [overflow-wrap:anywhere] break-words ' + (
                                      item.completed
                                        ? 'line-through text-zinc-500'
                                        : overdue
                                        ? 'text-rose-200'
                                        : 'text-zinc-100'
                                    )}>
                                      {item.title}
                                    </p>
                                    {overdue && (
                                      <span className="px-1.5 py-0.5 rounded bg-rose-500/20 border border-rose-500/40 text-rose-200 text-[10px] font-extrabold">
                                        Atrasada • Não concluída
                                      </span>
                                    )}
                                  </div>

                                  <div className="flex items-center gap-1.5 flex-wrap mt-1">
                                    {areaObj && (
                                      <span className={'px-1.5 py-0.5 rounded border text-[10px] font-bold ' + areaObj.badge}>
                                        {areaObj.label}
                                      </span>
                                    )}
                                    {prioObj && (
                                      <span className={'px-1.5 py-0.5 rounded border text-[10px] font-bold ' + prioObj.badge}>
                                        {prioObj.label}
                                      </span>
                                    )}
                                    {dueText && (
                                      <span className={'px-1.5 py-0.5 rounded text-[10px] font-semibold tabular-nums ' + (
                                        overdue
                                          ? 'bg-rose-500/20 text-rose-200'
                                          : 'bg-zinc-800 text-zinc-300'
                                      )}>
                                        {dueText}
                                      </span>
                                    )}
                                    {item.repeat && item.repeat !== 'none' && (
                                      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-300 text-[10px] font-semibold">
                                        <Repeat className="w-2.5 h-2.5" />
                                        {TODO_REPEAT_OPTIONS.find((r) => r.id === item.repeat)?.label}
                                      </span>
                                    )}
                                    {subs.length > 0 && (
                                      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-zinc-800 text-emerald-300 text-[10px] font-bold tabular-nums">
                                        <ListChecks className="w-2.5 h-2.5" />
                                        {subsDone}/{subs.length}
                                      </span>
                                    )}
                                  </div>
                                </div>

                                <div className="flex items-center gap-1 shrink-0">
                                  {item.dueTime && !item.completed && (
                                    <button
                                      type="button"
                                      onClick={() => handleToggleTodoAlarm(item.id)}
                                      title={item.alarmEnabled ? 'Desativar alarme da tarefa' : 'Ativar alarme da tarefa'}
                                      className={'p-1.5 rounded-lg border transition ' + (
                                        item.alarmEnabled
                                          ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300'
                                          : 'bg-zinc-900 border-zinc-800 text-zinc-500'
                                      )}
                                    >
                                      <Bell className="w-3 h-3" />
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => handleToggleTodoMyDay(item.id)}
                                    title={item.myDay ? 'Remover de Hoje' : 'Colocar em Hoje'}
                                    className={'px-1.5 py-1 rounded-lg text-[10px] font-bold border transition ' + (
                                      item.myDay
                                        ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300'
                                        : 'bg-zinc-900 border-zinc-800 text-zinc-500'
                                    )}
                                  >
                                    Hoje
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => (editingTodoId === item.id ? setEditingTodoId(null) : startEditingTodo(item))}
                                    title="Editar tarefa"
                                    className="p-1.5 rounded-lg bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-emerald-300 transition"
                                  >
                                    <Pencil className="w-3 h-3" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteTodo(item.id)}
                                    title="Excluir tarefa"
                                    className="px-1.5 py-1 rounded-lg text-[10px] text-zinc-400 hover:text-rose-300 transition"
                                  >
                                    ✕
                                  </button>
                                </div>
                              </div>

                              {editingTodoId === item.id && (
                                <form onSubmit={handleSaveEditedTodo} className="mt-2 pt-2.5 border-t border-zinc-800 space-y-2.5">
                                  <input
                                    type="text"
                                    maxLength={60} value={editTodoTitle}
                                    onChange={(e) => setEditTodoTitle(e.target.value)}
                                    placeholder="Nome da tarefa"
                                    className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-xs text-zinc-100 focus:outline-none focus:border-emerald-500/50"
                                  />

                                  <div className="grid grid-cols-3 gap-1.5">
                                    <select
                                      value={editTodoArea}
                                      onChange={(e) => setEditTodoArea(e.target.value)}
                                      className="bg-zinc-900 border border-zinc-800 rounded-xl px-2 py-1.5 text-[11px] text-zinc-200"
                                    >
                                      {TODO_AREAS.map((a) => (
                                        <option key={a.id} value={a.id}>{a.label}</option>
                                      ))}
                                    </select>

                                    <select
                                      value={editTodoPriority}
                                      onChange={(e) => setEditTodoPriority(e.target.value)}
                                      className="bg-zinc-900 border border-zinc-800 rounded-xl px-2 py-1.5 text-[11px] text-zinc-200"
                                    >
                                      {TODO_PRIORITIES.map((p) => (
                                        <option key={p.id} value={p.id}>{p.label}</option>
                                      ))}
                                    </select>

                                    <select
                                      value={editTodoRepeat}
                                      onChange={(e) => setEditTodoRepeat(e.target.value)}
                                      className="bg-zinc-900 border border-zinc-800 rounded-xl px-2 py-1.5 text-[11px] text-zinc-200"
                                    >
                                      {TODO_REPEAT_OPTIONS.map((r) => (
                                        <option key={r.id} value={r.id}>{r.label}</option>
                                      ))}
                                    </select>
                                  </div>

                                  <div className="grid grid-cols-2 gap-1.5">
                                    <select
                                      value={editTodoDueMode}
                                      onChange={(e) => setEditTodoDueMode(e.target.value)}
                                      className="bg-zinc-900 border border-zinc-800 rounded-xl px-2 py-1.5 text-[11px] text-zinc-200"
                                    >
                                      <option value="today">Hoje</option>
                                      <option value="tomorrow">Amanhã</option>
                                      <option value="custom">Data</option>
                                      <option value="none">Sem data</option>
                                    </select>

                                    <div className="relative w-24 shrink-0">
                                      <div className="w-full bg-zinc-900 border border-zinc-800 rounded-xl pl-2.5 pr-3 py-1.5 text-[11px] text-zinc-200 tabular-nums flex items-center justify-between pointer-events-none">
                                        <span>{editTodoDueTime || '--:--'}</span>
                                        <ChevronDown className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                                      </div>
                                      <input
                                        type="time"
                                        value={editTodoDueTime}
                                        onChange={(e) => {
                                          const val = e.target.value;
                                          setEditTodoDueTime(val);
                                          if (!val) setEditTodoAlarmEnabled(false);
                                        }}
                                        style={{ colorScheme: 'dark' }}
                                        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                                      />
                                    </div>
                                  </div>

                                  {editTodoDueMode === 'custom' && (
                                    <input
                                      type="date"
                                      value={editTodoCustomDate}
                                      onChange={(e) => setEditTodoCustomDate(e.target.value)}
                                      className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-2.5 py-1.5 text-[11px] text-zinc-200 tabular-nums"
                                    />
                                  )}

                                  {/* Subtarefas na edição da tarefa */}
                                  <div className="bg-zinc-900/80 border border-zinc-800 rounded-xl p-2.5 space-y-2">
                                    <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 block">
                                      Subtarefas ({editTodoSubtasks.length})
                                    </span>

                                    {editTodoSubtasks.length > 0 && (
                                      <div className="space-y-1.5">
                                        {editTodoSubtasks.map((sub, sIdx) => (
                                          <div key={sub.id || sIdx} className="flex items-center gap-1.5">
                                            <input
                                              type="text"
                                              maxLength={50} value={sub.text}
                                              onChange={(e) => {
                                                const val = e.target.value;
                                                setEditTodoSubtasks((prev) =>
                                                  prev.map((x, idx) => (idx === sIdx ? { ...x, text: val } : x))
                                                );
                                              }}
                                              placeholder="Texto da subtarefa"
                                              className="flex-1 bg-zinc-950 border border-zinc-800 rounded-lg px-2 py-1 text-[11px] text-zinc-100 focus:outline-none focus:border-emerald-500/50"
                                            />
                                            <button
                                              type="button"
                                              onClick={() =>
                                                setEditTodoSubtasks((prev) => prev.filter((_, idx) => idx !== sIdx))
                                              }
                                              title="Remover subtarefa"
                                              className="px-1.5 py-1 rounded-lg text-[10px] text-zinc-400 hover:text-rose-300"
                                            >
                                              ✕
                                            </button>
                                          </div>
                                        ))}
                                      </div>
                                    )}

                                    <div className="flex items-center gap-1.5">
                                      <input
                                        type="text"
                                        maxLength={50} value={editTodoSubtaskDraft}
                                        onChange={(e) => setEditTodoSubtaskDraft(e.target.value)}
                                        onKeyDown={(e) => {
                                          if (e.key === 'Enter') {
                                            e.preventDefault();
                                            const txt = String(editTodoSubtaskDraft || '').trim();
                                            if (!txt) return;
                                            setEditTodoSubtasks((prev) => [
                                              ...prev,
                                              { id: 'sub_' + Date.now() + '_' + Math.random().toString(36).slice(2, 5), text: txt, done: false }
                                            ]);
                                            setEditTodoSubtaskDraft('');
                                          }
                                        }}
                                        placeholder="Adicionar nova subtarefa..."
                                        className="flex-1 bg-zinc-950 border border-zinc-800 rounded-lg px-2.5 py-1.5 text-[11px] text-zinc-100 focus:outline-none focus:border-emerald-500/50"
                                      />
                                      <button
                                        type="button"
                                        onClick={() => {
                                          const txt = String(editTodoSubtaskDraft || '').trim();
                                          if (!txt) return;
                                          setEditTodoSubtasks((prev) => [
                                            ...prev,
                                            { id: 'sub_' + Date.now() + '_' + Math.random().toString(36).slice(2, 5), text: txt, done: false }
                                          ]);
                                          setEditTodoSubtaskDraft('');
                                        }}
                                        className="px-2.5 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-emerald-300 text-xs font-bold"
                                      >
                                        +
                                      </button>
                                    </div>
                                  </div>

                                  <div className="flex items-center justify-between gap-2 pt-0.5">
                                    <button
                                      type="button"
                                      disabled={!editTodoDueTime}
                                      onClick={() => setEditTodoAlarmEnabled((prev) => !prev)}
                                      className={'px-2.5 py-1 rounded-lg text-[10px] font-bold border transition ' + (!editTodoDueTime
                                        ? 'bg-zinc-900 border-zinc-800 text-zinc-600 cursor-not-allowed'
                                        : editTodoAlarmEnabled
                                        ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300'
                                        : 'bg-zinc-900 border-zinc-700 text-rose-300')}
                                    >
                                      {editTodoAlarmEnabled ? 'Alarme ativo' : 'Alarme desativado'}
                                    </button>

                                    <div className="flex items-center gap-1.5">
                                      <button
                                        type="button"
                                        onClick={() => setEditingTodoId(null)}
                                        className="px-2.5 py-1 rounded-lg bg-zinc-800 text-[10px] font-bold text-zinc-300"
                                      >
                                        Cancelar
                                      </button>
                                      <button
                                        type="submit"
                                        className="px-3 py-1 rounded-lg bg-emerald-400 text-zinc-950 text-[10px] font-extrabold"
                                      >
                                        Salvar
                                      </button>
                                    </div>
                                  </div>
                                </form>
                              )}

                              {/* Checklist de subtarefas expandido */}
                              {(isExpanded || subs.length > 0) && (
                                <div className="pl-7 space-y-1.5 pt-1 border-t border-zinc-800/70">
                                  {subs.map((sub) => (
                                    <button
                                      key={sub.id}
                                      type="button"
                                      onClick={() => handleToggleSubtask(item.id, sub.id)}
                                      className="w-full flex items-start gap-2 text-left py-0.5 min-w-0"
                                    >
                                      <span className={'mt-0.5 w-3.5 h-3.5 rounded border flex items-center justify-center shrink-0 ' + (
                                        sub.done
                                          ? 'bg-emerald-400 border-emerald-300 text-zinc-950'
                                          : 'border-zinc-600 text-transparent'
                                      )}>
                                        <Check className="w-2.5 h-2.5" />
                                      </span>
                                      <span className={'text-[11px] min-w-0 flex-1 [overflow-wrap:anywhere] break-words leading-snug ' + (sub.done ? 'line-through text-zinc-500' : 'text-zinc-300')}>
                                        {sub.text}
                                      </span>
                                    </button>
                                  ))}

                                  {isExpanded && (
                                    <div className="flex items-center gap-1.5 pt-1">
                                      <input
                                        type="text"
                                        maxLength={50} value={inlineSubtaskInput}
                                        onChange={(e) => setInlineSubtaskInput(e.target.value)}
                                        onKeyDown={(e) => {
                                          if (e.key === 'Enter') {
                                            e.preventDefault();
                                            handleAddSubtaskToTodo(item.id);
                                          }
                                        }}
                                        placeholder="Adicionar subtarefa"
                                        className="flex-1 bg-zinc-900 border border-zinc-800 rounded-lg px-2.5 py-1 text-[11px] text-zinc-100 focus:outline-none"
                                      />
                                      <button
                                        type="button"
                                        onClick={() => handleAddSubtaskToTodo(item.id)}
                                        className="px-2 py-1 rounded-lg bg-zinc-800 text-[10px] font-bold text-zinc-200"
                                      >
                                        +
                                      </button>
                                    </div>
                                  )}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <p className="text-xs text-zinc-400 text-center py-4">
                        Nenhuma tarefa encontrada com os filtros atuais.
                      </p>
                    )}
                  </section>
                    </>
                  )}
                </div>
              );
            })()}

            {todaySubTab === 'finance' && (() => {
              const finData = state.finances || { totalBalance: 0, entries: [] };
              const allEntries = Array.isArray(finData.entries) ? finData.entries : [];
              const monthEntries = allEntries.filter((it) => (it.monthKey || String(it.date || '').slice(0, 7)) === financeMonthFilter);
              const totalIncomeMonth = monthEntries
                .filter((it) => it.kind === 'income')
                .reduce((acc, it) => acc + (Number(it.amount) || 0), 0);
              const subscriptionsList = Array.isArray(state.subscriptions) ? state.subscriptions : [];
              const activeSubscriptions = subscriptionsList.filter((s) => s.active !== false);
              const totalSubscriptionsMonth = activeSubscriptions.reduce(
                (acc, s) => acc + (Number(s.amount) || 0),
                0
              );
              const includeSubsInMonth = Boolean(state.subscriptionsIncludeInMonth);
              const entriesExpenseMonth = monthEntries
                .filter((it) => it.kind === 'expense')
                .reduce((acc, it) => acc + (Number(it.amount) || 0), 0);
              const totalExpenseMonth = entriesExpenseMonth + (includeSubsInMonth ? totalSubscriptionsMonth : 0);
              const netMonth = totalIncomeMonth - totalExpenseMonth;

              const expenseByType = getFinanceCategoriesList(state.finances).map((t) => ({
                ...t,
                sum: monthEntries
                  .filter((it) => it.kind === 'expense' && it.expenseType === t.id)
                  .reduce((acc, it) => acc + (Number(it.amount) || 0), 0)
              }));

              const expenseByPriority = FINANCE_PRIORITIES.map((p) => ({
                ...p,
                sum: monthEntries
                  .filter((it) => it.kind === 'expense' && it.priority === p.id)
                  .reduce((acc, it) => acc + (Number(it.amount) || 0), 0)
              }));

              const todayKeyNow = getTodayKey();
              const filteredEntries = monthEntries.filter((it) => {
                if (financeTypeFilter !== 'all' && it.kind !== financeTypeFilter) return false;
                if (financePriorityFilter !== 'all' && it.priority !== financePriorityFilter) return false;
                if (financeStatusFilter === 'paid' && !it.paid) return false;
                if (financeStatusFilter === 'pending' && it.paid) return false;
                if (financeStatusFilter === 'overdue') {
                  const dKey = it.dueDate || '';
                  if (it.paid || !dKey || dKey >= todayKeyNow) return false;
                }
                return true;
              });

              return (
                <div className="space-y-4">
                  {/* Resumo geral: Saldo total, seletor de mês limpo e privacidade */}
                  <section className="bg-zinc-900/75 border border-zinc-800 rounded-3xl p-4 space-y-3.5">
                    <div className="flex items-center justify-between gap-2 flex-nowrap">
                      <div className="min-w-0 flex-1">
                        <span className="text-[11px] uppercase tracking-wider text-zinc-400 font-bold block">
                          Saldo total
                        </span>
                        <div className="flex items-center gap-1 mt-0.5 min-w-0">
                          {(() => {
                            const clampedBal = Math.min(MAX_FINANCE_BALANCE, Math.max(-MAX_FINANCE_BALANCE, Number(finData.totalBalance) || 0));
                            const balSizeClass = Math.abs(clampedBal) >= 100000 ? 'text-base' : 'text-lg';
                            return (
                              <strong className={balSizeClass + ' font-extrabold tabular-nums text-zinc-100 whitespace-nowrap'}>
                                {formatBRL(clampedBal)}
                              </strong>
                            );
                          })()}
                          <button
                            type="button"
                            onClick={() => setEditingFinanceBalance((prev) => !prev)}
                            title="Editar saldo total"
                            className="p-1.5 rounded-xl bg-zinc-950/90 border border-zinc-800 text-zinc-400 hover:text-emerald-300 transition shrink-0"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <div className="flex items-center bg-zinc-950 border border-zinc-800 rounded-xl px-0.5 py-1">
                          <button
                            type="button"
                            onClick={() => shiftFinanceMonth(-1)}
                            title="Mês anterior"
                            className="p-1 rounded-lg text-zinc-400 hover:text-zinc-100 transition"
                          >
                            <ChevronLeft className="w-3.5 h-3.5" />
                          </button>
                          <span className="px-1.5 text-[11px] font-bold text-zinc-100 min-w-[68px] text-center whitespace-nowrap">
                            {formatFinanceMonthLabel(financeMonthFilter)}
                          </span>
                          <button
                            type="button"
                            onClick={() => shiftFinanceMonth(1)}
                            title="Próximo mês"
                            className="p-1 rounded-lg text-zinc-400 hover:text-zinc-100 transition"
                          >
                            <ChevronRight className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => setFinancePrivacy((prev) => !prev)}
                          title={financePrivacy ? 'Mostrar valores' : 'Ocultar valores'}
                          className="p-2 rounded-xl bg-zinc-950 border border-zinc-800 text-zinc-300 hover:text-zinc-100 transition"
                        >
                          {financePrivacy ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>

                    {editingFinanceBalance && (
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          const inp = e.currentTarget.querySelector('input');
                          const val = inp ? inp.value : '';
                          if (inp) inp.blur();
                          handleUpdateFinanceTotal(val);
                        }}
                        className="flex items-center gap-2 bg-zinc-950/90 border border-emerald-500/35 rounded-2xl px-3 py-2"
                      >
                        <span className="text-[11px] text-zinc-300 shrink-0">Novo saldo (R$):</span>
                        <input
                          type="text"
                          inputMode="decimal"
                          enterKeyHint="done"
                          maxLength={9}
                          autoFocus
                          defaultValue={finData.totalBalance ? String(Math.min(MAX_FINANCE_BALANCE, finData.totalBalance)) : ''}
                          onInput={(e) => {
                            e.currentTarget.value = sanitizeMoneyInput(e.currentTarget.value, 6);
                          }}
                          onBlur={(e) => handleUpdateFinanceTotal(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              const val = e.currentTarget.value;
                              e.currentTarget.blur();
                              handleUpdateFinanceTotal(val);
                            }
                          }}
                          placeholder="0,00"
                          className="w-full bg-transparent text-xs font-bold text-zinc-100 tabular-nums focus:outline-none text-right"
                        />
                      </form>
                    )}

                    <div className="grid grid-cols-3 gap-2 text-xs tabular-nums">
                      <button
                        type="button"
                        onClick={() => setFinanceQuickListKind('income')}
                        title="Ver lista completa de entradas"
                        className="text-left bg-zinc-950/80 hover:bg-zinc-950 border border-zinc-800/80 hover:border-emerald-500/40 rounded-2xl p-2.5 transition active:scale-[0.98]"
                      >
                        <span className="text-[10px] text-zinc-400 flex items-center justify-between gap-1">
                          <span className="flex items-center gap-1">
                            <ArrowUpRight className="w-3 h-3 text-emerald-400" />
                            Entradas
                          </span>
                          <ChevronRight className="w-3 h-3 text-zinc-600 mr-0.5 shrink-0" />
                        </span>
                        <strong className="text-emerald-300 font-bold block mt-0.5 truncate">
                          {formatBRL(totalIncomeMonth)}
                        </strong>
                      </button>
                      <button
                        type="button"
                        onClick={() => setFinanceQuickListKind('expense')}
                        title="Ver lista completa de despesas"
                        className="text-left bg-zinc-950/80 hover:bg-zinc-950 border border-zinc-800/80 hover:border-rose-500/40 rounded-2xl p-2.5 transition active:scale-[0.98]"
                      >
                        <span className="text-[10px] text-zinc-400 flex items-center justify-between gap-1">
                          <span className="flex items-center gap-1">
                            <ArrowDownRight className="w-3 h-3 text-rose-400" />
                            Despesas
                          </span>
                          <ChevronRight className="w-3 h-3 text-zinc-600 mr-0.5 shrink-0" />
                        </span>
                        <strong className="text-rose-300 font-bold block mt-0.5 truncate">
                          {formatBRL(totalExpenseMonth)}
                        </strong>
                      </button>
                      <div className="bg-zinc-950/80 border border-zinc-800/80 rounded-2xl p-2.5">
                        <span className="text-[10px] text-zinc-400 block">Resultado</span>
                        <strong className={'font-bold block mt-0.5 truncate ' + (netMonth >= 0 ? 'text-zinc-100' : 'text-rose-300')}>
                          {formatBRL(netMonth)}
                        </strong>
                      </div>
                    </div>
                  </section>

                  {renderRedConflictCard(redConflictCard, () => setRedConflictCard(null))}

                  {financeQuickListKind && (() => {
                    const isExpenseView = financeQuickListKind === 'expense';
                    const stackedEntries = monthEntries.filter((it) => it.kind === financeQuickListKind);
                    const subsToShow = isExpenseView && includeSubsInMonth ? activeSubscriptions : [];
                    const totalModalAmount = isExpenseView ? totalExpenseMonth : totalIncomeMonth;

                    return (
                      <div
                        onClick={() => setFinanceQuickListKind(null)}
                        className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-3"
                      >
                        <div
                          onClick={(e) => e.stopPropagation()}
                          className="w-full max-w-md max-h-[82vh] bg-zinc-900 border border-zinc-800 rounded-3xl p-4 flex flex-col gap-3 shadow-2xl"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => setFinanceQuickListKind('expense')}
                                className={'px-3 py-1.5 rounded-xl text-xs font-extrabold border transition ' + (
                                  isExpenseView
                                    ? 'bg-rose-500/15 border-rose-500/40 text-rose-300'
                                    : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-zinc-200'
                                )}
                              >
                                Despesas
                              </button>
                              <button
                                type="button"
                                onClick={() => setFinanceQuickListKind('income')}
                                className={'px-3 py-1.5 rounded-xl text-xs font-extrabold border transition ' + (
                                  !isExpenseView
                                    ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                                    : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-zinc-200'
                                )}
                              >
                                Entradas
                              </button>
                            </div>

                            <button
                              type="button"
                              onClick={() => setFinanceQuickListKind(null)}
                              className="p-1.5 rounded-xl bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 text-zinc-400 hover:text-zinc-100 transition"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </div>

                          <div className="flex items-center justify-between px-3 py-2 rounded-2xl bg-zinc-950/90 border border-zinc-800/80 text-xs">
                            <span className="text-zinc-400 font-medium">
                              Total no mês ({stackedEntries.length + subsToShow.length}{' '}
                              {stackedEntries.length + subsToShow.length === 1 ? 'item' : 'itens'})
                            </span>
                            <strong className={'font-extrabold tabular-nums ' + (isExpenseView ? 'text-rose-300' : 'text-emerald-300')}>
                              {formatBRL(totalModalAmount)}
                            </strong>
                          </div>

                          <div className="overflow-y-auto divide-y divide-zinc-800/70 bg-zinc-950/85 border border-zinc-800/90 rounded-2xl">
                            {subsToShow.map((sub) => (
                              <div key={'modal_sub_' + sub.id} className="flex items-center justify-between gap-2.5 px-3 py-2.5">
                                <div className="flex items-center gap-2 min-w-0 flex-1">
                                  <SubscriptionBrandBadge
                                    presetId={sub.presetId}
                                    name={sub.name}
                                    color={sub.color}
                                    size="sm"
                                  />
                                  <div className="min-w-0 flex-1">
                                    <span className="text-xs font-bold text-zinc-100 block truncate">
                                      {sub.name}
                                    </span>
                                    <span className="text-[10px] text-zinc-400 block tabular-nums">
                                      Assinatura • Dia {String(sub.billingDay || 10).padStart(2, '0')}
                                    </span>
                                  </div>
                                </div>
                                <span className="text-xs font-extrabold tabular-nums text-rose-300 shrink-0">
                                  {formatBRL(sub.amount)}
                                </span>
                              </div>
                            ))}

                            {stackedEntries.map((item) => {
                              const tObj = getFinanceCategoriesList(state.finances).find((t) => t.id === item.expenseType);
                              return (
                                <div key={'modal_entry_' + item.id} className="flex items-center justify-between gap-2.5 px-3 py-2.5">
                                  <div className="min-w-0 flex-1">
                                    <span className="text-xs font-bold text-zinc-100 block truncate">
                                      {item.title || (isExpenseView ? 'Despesa' : 'Entrada')}
                                    </span>
                                    <span className="text-[10px] text-zinc-400 block truncate">
                                      {isExpenseView && tObj ? `${tObj.label} • ` : ''}
                                      {item.dueDate ? `Venc. ${item.dueDate}` : item.date || 'Sem data'}
                                      {item.paid ? ' • Pago' : ' • Pendente'}
                                    </span>
                                  </div>
                                  <span className={'text-xs font-extrabold tabular-nums shrink-0 ' + (isExpenseView ? 'text-rose-300' : 'text-emerald-300')}>
                                    {formatBRL(item.amount)}
                                  </span>
                                </div>
                              );
                            })}

                            {stackedEntries.length === 0 && subsToShow.length === 0 && (
                              <div className="py-8 text-center text-xs text-zinc-500">
                                {isExpenseView
                                  ? 'Nenhuma despesa registrada neste mês.'
                                  : 'Nenhuma entrada registrada neste mês.'}
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })()}

                  {/* Assinaturas recorrentes (card recolhível) */}
                  <section className="bg-zinc-900/75 border border-zinc-800 rounded-3xl p-4 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <Repeat className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                          <h3 className="font-semibold text-sm text-zinc-100 truncate">Assinaturas</h3>
                        </div>
                        <span className="text-[11px] text-zinc-400 tabular-nums block mt-0.5 truncate">
                          {subscriptionsList.length === 0
                            ? 'Nenhuma assinatura cadastrada'
                            : `${activeSubscriptions.length} ${activeSubscriptions.length === 1 ? 'ativa' : 'ativas'} • ${formatBRL(totalSubscriptionsMonth)}/mês`}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          setShowSubscriptionsCard((prev) => {
                            const next = !prev;
                            if (!next) setShowNewSubscriptionForm(false);
                            return next;
                          });
                        }}
                        className="px-3 py-1.5 rounded-xl bg-zinc-950/90 hover:bg-zinc-800 border border-zinc-800 text-xs font-semibold text-emerald-300 transition shrink-0"
                      >
                        {showSubscriptionsCard ? 'Ocultar' : 'Expandir'}
                      </button>
                    </div>

                    {showSubscriptionsCard && (
                      <div className="pt-2.5 border-t border-zinc-800/80 space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={handleToggleIncludeSubsInMonth}
                            className={'px-2.5 py-1.5 rounded-xl border text-[11px] font-semibold transition flex items-center gap-1.5 ' + (
                              includeSubsInMonth
                                ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                                : 'bg-zinc-950/90 border-zinc-800 text-zinc-400 hover:text-zinc-200'
                            )}
                          >
                            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                            <span>{includeSubsInMonth ? 'Somando nas despesas do mês' : 'Somar nas despesas do mês'}</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => setShowNewSubscriptionForm((prev) => !prev)}
                            className={'px-3 py-1.5 rounded-xl text-xs font-extrabold flex items-center gap-1 transition shrink-0 ' + (
                              showNewSubscriptionForm
                                ? 'bg-zinc-950/90 hover:bg-zinc-800 border border-zinc-700 text-zinc-300'
                                : 'bg-emerald-400 hover:bg-emerald-300 text-zinc-950'
                            )}
                          >
                            {showNewSubscriptionForm && <X className="w-3.5 h-3.5" />}
                            <span>{showNewSubscriptionForm ? 'Fechar' : 'Adicionar'}</span>
                          </button>
                        </div>

                        {showNewSubscriptionForm && (
                          <form
                            onSubmit={handleAddSubscription}
                            className="bg-zinc-950/90 border border-zinc-800 rounded-2xl p-3 space-y-3"
                          >
                            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                              {SUBSCRIPTION_CATEGORIES.map((cat) => {
                                const activeCat = subCategoryTab === cat;
                                return (
                                  <button
                                    key={cat}
                                    type="button"
                                    onClick={() => {
                                      setSubCategoryTab(cat);
                                      if (cat === 'Personalizada') {
                                        setSubPresetId('custom');
                                        setSubNameDraft('');
                                        setSubColorDraft('#10B981');
                                      } else {
                                        const firstInCat = SUBSCRIPTION_PRESETS.find((p) => p.category === cat);
                                        if (firstInCat) handleSelectSubPreset(firstInCat);
                                      }
                                    }}
                                    className={'px-2.5 py-1 rounded-xl text-[11px] font-bold border whitespace-nowrap transition shrink-0 ' + (
                                      activeCat
                                        ? 'bg-emerald-400 text-zinc-950 border-emerald-300'
                                        : 'bg-zinc-900 text-zinc-400 border-zinc-800 hover:text-zinc-200'
                                    )}
                                  >
                                    {cat}
                                  </button>
                                );
                              })}
                            </div>

                            {subCategoryTab !== 'Personalizada' ? (
                              <div className="grid grid-cols-2 gap-1.5">
                                {SUBSCRIPTION_PRESETS.filter((p) => p.category === subCategoryTab).map((preset) => {
                                  const selected = subPresetId === preset.id;
                                  return (
                                    <button
                                      key={preset.id}
                                      type="button"
                                      onClick={() => handleSelectSubPreset(preset)}
                                      className={'flex items-center gap-2 p-2 rounded-xl border text-left transition min-w-0 ' + (
                                        selected
                                          ? 'bg-zinc-900 border-emerald-500/60 text-zinc-100'
                                          : 'bg-zinc-900/50 border-zinc-800/80 text-zinc-300 hover:border-zinc-700'
                                      )}
                                    >
                                      <SubscriptionBrandBadge
                                        presetId={preset.id}
                                        name={preset.name}
                                        color={preset.color}
                                        size="sm"
                                      />
                                      <span className="text-[11px] font-semibold truncate">{preset.name}</span>
                                    </button>
                                  );
                                })}
                              </div>
                            ) : (
                              <div className="flex items-center gap-2">
                                <span className="text-[11px] text-zinc-400">Cor:</span>
                                <div className="flex items-center gap-1.5">
                                  {SUBSCRIPTION_CUSTOM_COLORS.map((hex) => (
                                    <button
                                      key={hex}
                                      type="button"
                                      onClick={() => setSubColorDraft(hex)}
                                      className={'w-5 h-5 rounded-full border-2 transition ' + (
                                        subColorDraft === hex ? 'border-white scale-110' : 'border-transparent opacity-75'
                                      )}
                                      style={{ backgroundColor: hex }}
                                    />
                                  ))}
                                </div>
                              </div>
                            )}

                            <div className="grid grid-cols-12 gap-2">
                              {subCategoryTab === 'Personalizada' ? (
                                <input
                                  type="text"
                                  value={subNameDraft}
                                  maxLength={20}
                                  onChange={(e) => setSubNameDraft(e.target.value.slice(0, 20))}
                                  placeholder="Serviço"
                                  className="col-span-5 bg-zinc-900 border border-zinc-800 rounded-xl px-2.5 py-2 text-xs text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-emerald-500/60"
                                  required
                                />
                              ) : (
                                <div
                                  title="Nome fixo do template"
                                  className="col-span-5 bg-zinc-900/70 border border-zinc-800/80 rounded-xl px-2.5 py-2 text-xs font-semibold text-zinc-300 truncate select-none flex items-center"
                                >
                                  {subNameDraft}
                                </div>
                              )}
                              <input
                                type="text"
                                inputMode="decimal"
                                value={subAmountDraft}
                                maxLength={6}
                                onChange={(e) => setSubAmountDraft(sanitizeMoneyInput(e.target.value, 3))}
                                placeholder="R$ 0,00"
                                className="col-span-4 bg-zinc-900 border border-zinc-800 rounded-xl px-2.5 py-2 text-xs text-zinc-100 placeholder:text-zinc-500 tabular-nums focus:outline-none focus:border-emerald-500/60"
                                required
                              />
                              <input
                                type="text"
                                inputMode="numeric"
                                maxLength={2}
                                value={subDayDraft}
                                onChange={(e) => setSubDayDraft(sanitizeDayOfMonth(e.target.value))}
                                placeholder="Dia"
                                title="Dia do vencimento"
                                className="col-span-3 bg-zinc-900 border border-zinc-800 rounded-xl px-2 py-2 text-xs text-center text-zinc-100 placeholder:text-zinc-500 tabular-nums focus:outline-none focus:border-emerald-500/60"
                              />
                            </div>

                            <button
                              type="submit"
                              className="w-full py-2 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-zinc-950 text-xs font-extrabold transition"
                            >
                              Salvar assinatura
                            </button>
                          </form>
                        )}

                        {subscriptionsList.length > 0 && (
                          <div className="divide-y divide-zinc-800/70 bg-zinc-950/85 border border-zinc-800/90 rounded-2xl overflow-hidden">
                            {subscriptionsList.map((sub) => {
                              const isActive = sub.active !== false;
                              const isEditingThis = editingSubId === sub.id;
                              return (
                                <div key={sub.id} className="px-3 py-2 space-y-2">
                                  <div
                                    className={'flex items-center justify-between gap-2.5 py-0.5 transition ' + (
                                      isActive ? '' : 'opacity-55'
                                    )}
                                  >
                                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                                      <SubscriptionBrandBadge
                                        presetId={sub.presetId}
                                        name={sub.name}
                                        color={sub.color}
                                        size="sm"
                                      />
                                      <div className="min-w-0 flex-1">
                                        <p className="text-xs font-bold text-zinc-100 whitespace-nowrap truncate">
                                          {sub.name}
                                        </p>
                                        <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                                          <span className="text-[11px] font-bold tabular-nums text-emerald-300/90">
                                            {formatBRL(Math.min(MAX_SUBSCRIPTION_AMOUNT, Number(sub.amount) || 0))}
                                          </span>
                                          <span className="text-[10.5px] text-zinc-500">•</span>
                                          <span className="text-[10.5px] text-zinc-400 tabular-nums">
                                            Dia {String(sub.billingDay || 10).padStart(2, '0')}
                                          </span>
                                          {!isActive && (
                                            <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-zinc-800 text-zinc-400">
                                              Pausada
                                            </span>
                                          )}
                                        </div>
                                      </div>
                                    </div>

                                    <div className="flex items-center gap-1 shrink-0">
                                      <button
                                        type="button"
                                        onClick={() =>
                                          isEditingThis
                                            ? setEditingSubId(null)
                                            : handleStartEditSubscription(sub)
                                        }
                                        title="Editar valor e dia"
                                        className={'p-1.5 rounded-lg border transition ' + (
                                          isEditingThis
                                            ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                                            : 'bg-zinc-900/70 hover:bg-zinc-800 border-zinc-800/80 text-zinc-400 hover:text-zinc-100'
                                        )}
                                      >
                                        <Pencil className="w-3 h-3" />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => handleToggleSubscriptionActive(sub.id)}
                                        title={isActive ? 'Pausar assinatura' : 'Reativar assinatura'}
                                        className="p-1.5 rounded-lg bg-zinc-900/70 hover:bg-zinc-800 border border-zinc-800/80 text-zinc-400 hover:text-emerald-300 transition"
                                      >
                                        {isActive ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => handleDeleteSubscription(sub.id)}
                                        title="Excluir assinatura"
                                        className="p-1.5 rounded-lg bg-zinc-900/70 hover:bg-zinc-800 border border-zinc-800/80 text-zinc-400 hover:text-rose-400 transition"
                                      >
                                        <Trash2 className="w-3 h-3" />
                                      </button>
                                    </div>
                                  </div>

                                  {isEditingThis && (
                                    <div className="space-y-1.5 pt-1.5 border-t border-zinc-800/70">
                                      {sub.presetId === 'custom' && (
                                        <input
                                          type="text"
                                          value={editSubNameDraft}
                                          maxLength={20}
                                          onChange={(e) => setEditSubNameDraft(e.target.value.slice(0, 20))}
                                          placeholder="Nome da assinatura"
                                          className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-2.5 py-1.5 text-xs text-zinc-100 focus:outline-none focus:border-emerald-500/60"
                                        />
                                      )}
                                      <div className="flex items-center gap-1.5">
                                        <input
                                          type="text"
                                          inputMode="decimal"
                                          value={editSubAmountDraft}
                                          maxLength={6}
                                          onChange={(e) => setEditSubAmountDraft(sanitizeMoneyInput(e.target.value, 3))}
                                          placeholder="Valor (R$)"
                                          className="flex-1 min-w-0 bg-zinc-900 border border-zinc-800 rounded-xl px-2.5 py-1.5 text-xs text-zinc-100 tabular-nums focus:outline-none focus:border-emerald-500/60"
                                        />
                                        <input
                                          type="text"
                                          inputMode="numeric"
                                          maxLength={2}
                                          value={editSubDayDraft}
                                          onChange={(e) => setEditSubDayDraft(sanitizeDayOfMonth(e.target.value))}
                                          placeholder="Dia"
                                          title="Dia do vencimento"
                                          className="w-16 bg-zinc-900 border border-zinc-800 rounded-xl px-2 py-1.5 text-xs text-center text-zinc-100 tabular-nums focus:outline-none focus:border-emerald-500/60"
                                        />
                                        <button
                                          type="button"
                                          onClick={() => handleSaveEditSubscription(sub.id)}
                                          className="px-2.5 py-1.5 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-zinc-950 text-[11px] font-extrabold transition shrink-0"
                                        >
                                          Salvar
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => setEditingSubId(null)}
                                          className="p-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-400 hover:text-zinc-200 transition shrink-0"
                                          title="Cancelar edição"
                                        >
                                          <X className="w-3.5 h-3.5" />
                                        </button>
                                      </div>
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    )}
                  </section>

                  {/* Novo lançamento (recolhível) */}
                  <form onSubmit={handleAddFinanceEntry} className="bg-zinc-900/75 border border-zinc-800 rounded-3xl p-4 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <h3 className="text-sm font-bold text-zinc-100">Novo lançamento</h3>
                        <span className="text-[11px] text-zinc-400 block">
                          Despesas e entradas
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setShowNewEntryCard((prev) => !prev)}
                        className="px-3 py-1.5 rounded-xl bg-zinc-950/90 hover:bg-zinc-800 border border-zinc-800 text-xs font-semibold text-emerald-300 transition shrink-0"
                      >
                        {showNewEntryCard ? 'Ocultar' : 'Expandir'}
                      </button>
                    </div>

                    {showNewEntryCard && (
                      <div className="pt-2.5 border-t border-zinc-800/80 space-y-3">
                        <div className="grid grid-cols-2 gap-1 bg-zinc-950 p-1 rounded-xl border border-zinc-800">
                          <button
                            type="button"
                            onClick={() => setFinanceKind('expense')}
                            className={'px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition ' + (
                              financeKind === 'expense'
                                ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                                : 'text-zinc-400'
                            )}
                          >
                            Despesa
                          </button>
                          <button
                            type="button"
                            onClick={() => setFinanceKind('income')}
                            className={'px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition ' + (
                              financeKind === 'income'
                                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                                : 'text-zinc-400'
                            )}
                          >
                            Entrada
                          </button>
                        </div>

                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        inputMode="decimal"
                        maxLength={10}
                        value={financeAmount}
                        onChange={(e) => setFinanceAmount(sanitizeMoneyInput(e.target.value, 6))}
                        placeholder="Valor (R$)"
                        className="bg-zinc-950 border border-zinc-800 rounded-2xl px-3 py-2.5 text-xs text-zinc-100 tabular-nums focus:outline-none focus:border-emerald-500/50"
                      />
                      <input
                        type="text"
                        maxLength={40}
                        value={financeTitle}
                        onChange={(e) => setFinanceTitle(e.target.value.slice(0, 40))}
                        placeholder="Nome (ex: Mercado)"
                        className="bg-zinc-950 border border-zinc-800 rounded-2xl px-3 py-2.5 text-xs text-zinc-100 focus:outline-none focus:border-emerald-500/50"
                      />
                    </div>

                    {financeKind === 'income' && (
                      <div className="bg-zinc-950/75 border border-zinc-800 rounded-2xl p-3 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                            Data e hora da entrada
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              const dNow = new Date();
                              setFinanceIncomeDate(getTodayKey(dNow));
                              setFinanceIncomeTime(
                                String(dNow.getHours()).padStart(2, '0') + ':' + String(dNow.getMinutes()).padStart(2, '0')
                              );
                            }}
                            className="px-2 py-0.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/35 text-[10px] font-bold text-emerald-300 transition"
                          >
                            Agora
                          </button>
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                          <div className="space-y-1">
                            <span className="text-[10px] text-zinc-400 block">Data</span>
                            <div className="relative flex items-center justify-between bg-zinc-900 border border-zinc-800 rounded-xl px-2.5 py-2 text-xs text-zinc-100">
                              <span className="tabular-nums font-semibold">
                                {financeIncomeDate ? financeIncomeDate.split('-').reverse().join('/') : 'Selecionar'}
                              </span>
                              <ChevronDown className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                              <input
                                type="date"
                                value={financeIncomeDate}
                                onChange={(e) => setFinanceIncomeDate(e.target.value)}
                                aria-label="Data da entrada"
                                style={{ colorScheme: 'dark' }}
                                className="opacity-0 absolute inset-0 w-full h-full cursor-pointer"
                              />
                            </div>
                          </div>

                          <div className="space-y-1">
                            <span className="text-[10px] text-zinc-400 block">Hora</span>
                            <div className="relative flex items-center justify-between bg-zinc-900 border border-zinc-800 rounded-xl px-2.5 py-2 text-xs text-zinc-100">
                              <span className="tabular-nums font-semibold">
                                {financeIncomeTime || '00:00'}
                              </span>
                              <ChevronDown className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                              <input
                                type="time"
                                value={financeIncomeTime}
                                onChange={(e) => setFinanceIncomeTime(e.target.value)}
                                aria-label="Hora da entrada"
                                className="apx-time-input opacity-0 absolute inset-0 w-full h-full cursor-pointer"
                              />
                            </div>
                          </div>
                        </div>
                      </div>
                    )}

                    {financeKind === 'expense' && (
                      <>
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 block">
                              Categoria
                            </span>
                            <button
                              type="button"
                              onClick={() => setNewCategoryOpen((prev) => !prev)}
                              className="px-2.5 py-1 rounded-lg bg-zinc-950 hover:bg-zinc-900 border border-zinc-800 hover:border-emerald-500/40 text-[10px] font-bold text-emerald-300 transition"
                            >
                              {newCategoryOpen ? 'Fechar' : 'Nova categoria'}
                            </button>
                          </div>

                          {newCategoryOpen && (
                            <div className="bg-zinc-950/90 border border-zinc-800 rounded-2xl p-2.5 space-y-2">
                              <div className="flex gap-1.5">
                                <input
                                  type="text"
                                  placeholder="Nome da categoria"
                                  maxLength={22}
                                  value={newCategoryName}
                                  onChange={(e) => setNewCategoryName(e.target.value)}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                      handleCreateCustomFinanceCategory(e);
                                    }
                                  }}
                                  className="flex-1 bg-zinc-900 border border-zinc-800 rounded-xl px-2.5 py-1.5 text-xs text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-emerald-500/50"
                                />
                                <button
                                  type="button"
                                  onClick={handleCreateCustomFinanceCategory}
                                  className="px-3 py-1.5 rounded-xl bg-emerald-500 text-zinc-950 text-[11px] font-extrabold shrink-0"
                                >
                                  Salvar
                                </button>
                              </div>
                              <div className="flex items-center gap-1.5">
                                {CUSTOM_CATEGORY_PALETTE.map((pal) => (
                                  <button
                                    key={pal.id}
                                    type="button"
                                    onClick={() => setNewCategoryColor(pal.id)}
                                    title={pal.label}
                                    aria-label={pal.label}
                                    className={'w-6 h-6 rounded-full flex items-center justify-center border transition ' + (
                                      newCategoryColor === pal.id
                                        ? 'border-white scale-110'
                                        : 'border-zinc-800 opacity-75 hover:opacity-100'
                                    )}
                                    style={{ backgroundColor: pal.dot }}
                                  />
                                ))}
                              </div>

                              {Array.isArray(state.finances?.customCategories) && state.finances.customCategories.length > 0 && (
                                <div className="pt-2 border-t border-zinc-800/80 space-y-1.5">
                                  <span className="text-[10px] font-semibold text-zinc-400 block">
                                    Categorias criadas (toque no X para apagar):
                                  </span>
                                  <div className="flex flex-wrap gap-1.5">
                                    {getFinanceCategoriesList(state.finances)
                                      .filter((c) => c.isCustom)
                                      .map((c) => (
                                        <span
                                          key={'del_cat_' + c.id}
                                          className={'inline-flex items-center gap-1.5 pl-2.5 pr-1.5 py-1 rounded-full border text-[11px] font-semibold ' + c.badge}
                                        >
                                          <span className="truncate max-w-[120px]">{c.label}</span>
                                          <button
                                            type="button"
                                            onClick={() => handleDeleteCustomFinanceCategory(c.id)}
                                            title={`Apagar categoria ${c.label}`}
                                            aria-label={`Apagar categoria ${c.label}`}
                                            className="p-0.5 rounded-full hover:bg-rose-500/25 text-zinc-300 hover:text-rose-300 transition"
                                          >
                                            <X className="w-3 h-3" />
                                          </button>
                                        </span>
                                      ))}
                                  </div>
                                </div>
                              )}
                            </div>
                          )}

                          <div className="grid grid-cols-3 gap-1.5">
                            {getFinanceCategoriesList(state.finances).map((t) => (
                              <button
                                key={t.id}
                                type="button"
                                onClick={() => setFinanceExpenseType(t.id)}
                                className={'py-2 px-2 rounded-xl border text-[11px] font-bold truncate transition ' + (
                                  financeExpenseType === t.id
                                    ? t.badge + ' ring-1 ring-white/15'
                                    : 'bg-zinc-950/70 border-zinc-800 text-zinc-400'
                                )}
                              >
                                {t.label}
                              </button>
                            ))}
                          </div>
                        </div>

                        <div className="space-y-1.5">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 block">
                            Prioridade
                          </span>
                          <div className="grid grid-cols-3 gap-1.5">
                            {FINANCE_PRIORITIES.map((p) => (
                              <button
                                key={p.id}
                                type="button"
                                onClick={() => setFinancePriority(p.id)}
                                className={'py-2 px-2 rounded-xl border text-[11px] font-bold transition ' + (
                                  financePriority === p.id
                                    ? p.badge + ' ring-1 ring-white/15'
                                    : 'bg-zinc-950/70 border-zinc-800 text-zinc-400'
                                )}
                              >
                                {p.label}
                              </button>
                            ))}
                          </div>
                        </div>
                      </>
                    )}

                    {financeKind === 'expense' && (
                      <div className="space-y-2.5 bg-zinc-950/75 border border-zinc-800 rounded-2xl p-3">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 flex items-center gap-1.5">
                            <Calendar className="w-3.5 h-3.5 text-sky-400" />
                            <span>Data de vencimento</span>
                          </span>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setFinanceDueDate(getTodayKey())}
                              className="px-2 py-0.5 rounded-lg bg-zinc-900 border border-zinc-800 text-[10px] font-semibold text-sky-300 hover:border-sky-500/40"
                            >
                              Hoje
                            </button>
                            {financeDueDate && (
                              <button
                                type="button"
                                onClick={() => setFinanceDueDate('')}
                                className="px-2 py-0.5 rounded-lg bg-zinc-900 border border-zinc-800 text-[10px] text-zinc-400 hover:text-zinc-200"
                              >
                                Limpar
                              </button>
                            )}
                          </div>
                        </div>

                        <div className="relative flex items-center justify-between bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2">
                          <span className={'text-xs tabular-nums font-medium ' + (financeDueDate ? 'text-zinc-100' : 'text-zinc-400')}>
                            {financeDueDate ? financeDueDate.split('-').reverse().join('/') : 'Selecionar data (opcional)'}
                          </span>
                          <Calendar className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                          <input
                            type="date"
                            value={financeDueDate}
                            onChange={(e) => setFinanceDueDate(e.target.value)}
                            style={{ colorScheme: 'dark' }}
                            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                          />
                        </div>

                        <div className="pt-1.5 border-t border-zinc-800/70 space-y-2">
                          <button
                            type="button"
                            onClick={() => setFinanceAlarmEnabled((prev) => !prev)}
                            className={'w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl border transition ' + (
                              financeAlarmEnabled
                                ? 'bg-amber-500/15 border-amber-500/45 text-zinc-100'
                                : 'bg-zinc-900/90 border-zinc-800 text-zinc-300 hover:border-zinc-700'
                            )}
                          >
                            <span className="flex items-center gap-2 text-xs font-semibold">
                              <FinanceCategoryIcon
                                categoryId={financeExpenseType}
                                className={'w-3.5 h-3.5 ' + (financeAlarmEnabled ? 'text-amber-300' : 'text-zinc-400')}
                              />
                              <span>Alarme</span>
                            </span>
                            <span className={'w-9 h-5 rounded-full p-0.5 flex items-center transition ' + (
                              financeAlarmEnabled ? 'bg-amber-400 justify-end' : 'bg-zinc-800 justify-start'
                            )}>
                              <span className="w-4 h-4 rounded-full bg-zinc-950 block" />
                            </span>
                          </button>

                          {financeAlarmEnabled && (
                            <div className="grid grid-cols-2 gap-2 pt-0.5">
                              <div>
                                <span className="text-[10px] text-zinc-400 block mb-1">Horário</span>
                                <div className="relative">
                                  <div className="w-full bg-zinc-900 border border-zinc-800 rounded-xl pl-2.5 pr-3 py-1.5 text-xs text-zinc-100 tabular-nums flex items-center justify-between pointer-events-none">
                                    <span>{financeAlarmTime || '09:00'}</span>
                                    <ChevronDown className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                                  </div>
                                  <input
                                    type="time"
                                    value={financeAlarmTime}
                                    onChange={(e) => setFinanceAlarmTime(e.target.value)}
                                    aria-label="Horário do alarme"
                                    style={{ colorScheme: 'dark' }}
                                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                                  />
                                </div>
                              </div>
                              <div>
                                <span className="text-[10px] text-zinc-400 block mb-1">Aviso</span>
                                <div className="relative">
                                  <select
                                    value={financeAlarmAdvance}
                                    onChange={(e) => setFinanceAlarmAdvance(e.target.value)}
                                    className="w-full appearance-none bg-zinc-900 border border-zinc-800 rounded-xl pl-2.5 pr-8 py-1.5 text-xs text-zinc-100 focus:outline-none focus:border-emerald-500/50"
                                  >
                                    <option value="same_day">No dia</option>
                                    <option value="1_day_before">1 dia antes</option>
                                  </select>
                                  <ChevronDown className="w-3.5 h-3.5 text-zinc-400 pointer-events-none absolute right-3 top-1/2 -translate-y-1/2" />
                                </div>
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    )}

                    <div className="flex items-center justify-between gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => setFinanceRecurring((prev) => !prev)}
                        className={'flex items-center gap-2 px-3 py-2 rounded-xl border text-xs font-semibold transition ' + (
                          financeRecurring
                            ? 'bg-emerald-500/15 border-emerald-500/45 text-emerald-300'
                            : 'bg-zinc-950/80 border-zinc-800 text-zinc-300 hover:border-zinc-700'
                        )}
                      >
                        <Repeat className={'w-3.5 h-3.5 ' + (financeRecurring ? 'text-emerald-400' : 'text-zinc-400')} />
                        <span>Repetir todo mês</span>
                        <span className={'w-4 h-4 rounded-md border flex items-center justify-center transition ' + (
                          financeRecurring
                            ? 'bg-emerald-400 border-emerald-300 text-zinc-950'
                            : 'bg-zinc-900 border-zinc-700 text-transparent'
                        )}>
                          <Check className="w-3 h-3" />
                        </span>
                      </button>

                      <button
                        type="submit"
                        className="px-4 py-2 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-zinc-950 font-bold text-xs transition shrink-0"
                      >
                        Salvar
                      </button>
                    </div>
                      </div>
                    )}
                  </form>

                  {/* Previsão Financeira (Próximos 3 meses) */}
                  {(() => {
                    const baseParts = String(financeMonthFilter || '').split('-');
                    const baseYear = Number(baseParts[0]) || new Date().getFullYear();
                    const baseMonthIdx = (Number(baseParts[1]) || (new Date().getMonth() + 1)) - 1;
                    const monthNamesPt = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];

                    const recurringExpenses = allEntries.filter(
                      (it) => it && it.kind === 'expense' && Boolean(it.recurring)
                    );
                    const recurringTotal = recurringExpenses.reduce(
                      (acc, it) => acc + (Number(it.amount) || 0),
                      0
                    );

                    const forecastMonths = [1, 2, 3].map((offset) => {
                      const d = new Date(baseYear, baseMonthIdx + offset, 1);
                      const y = d.getFullYear();
                      const m = String(d.getMonth() + 1).padStart(2, '0');
                      const mKey = `${y}-${m}`;
                      const label = `${monthNamesPt[d.getMonth()]}/${String(y).slice(2)}`;

                      const scheduledOneOff = allEntries
                        .filter(
                          (it) =>
                            it &&
                            it.kind === 'expense' &&
                            !it.recurring &&
                            (it.monthKey === mKey || String(it.dueDate || '').startsWith(mKey))
                        )
                        .reduce((acc, it) => acc + (Number(it.amount) || 0), 0);

                      const totalProjected = recurringTotal + scheduledOneOff;
                      return {
                        mKey,
                        label,
                        recurringTotal,
                        scheduledOneOff,
                        totalProjected
                      };
                    });

                    const maxProjected = Math.max(1, ...forecastMonths.map((fm) => fm.totalProjected));
                    const total3Months = forecastMonths.reduce((acc, fm) => acc + fm.totalProjected, 0);
                    const peakMonth = forecastMonths.reduce(
                      (best, cur) => (cur.totalProjected > best.totalProjected ? cur : best),
                      forecastMonths[0]
                    );
                    const currentBalance = Number(finData.totalBalance) || 0;

                    return (
                      <section className="bg-zinc-900/75 border border-zinc-800 rounded-3xl p-4 space-y-3">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0 flex-1">
                            <h3 className="text-xs font-bold uppercase tracking-wide text-zinc-300 truncate">
                              Previsão: próximos 3 meses
                            </h3>
                            <p className="text-[11px] text-zinc-400 mt-0.5 leading-snug">
                              Soma despesas fixas ({formatBRL(recurringTotal)}/mês) e vencimentos futuros agendados
                            </p>
                          </div>
                          <span className="px-2.5 py-1 rounded-xl bg-amber-500/10 border border-amber-500/25 text-amber-300 text-[11px] font-extrabold tabular-nums shrink-0">
                            {formatBRL(total3Months)}
                          </span>
                        </div>

                        <div className="grid grid-cols-3 gap-2 tabular-nums">
                          {forecastMonths.map((fm) => {
                            const barPct = fm.totalProjected > 0
                              ? Math.min(100, Math.max(8, Math.round((fm.totalProjected / maxProjected) * 100)))
                              : 0;
                            const isPeak = peakMonth && peakMonth.totalProjected > 0 && fm.mKey === peakMonth.mKey;
                            return (
                              <div
                                key={fm.mKey}
                                className={'rounded-2xl p-2.5 border space-y-1.5 ' + (
                                  isPeak
                                    ? 'bg-amber-500/10 border-amber-500/35'
                                    : 'bg-zinc-950/80 border-zinc-800/80'
                                )}
                              >
                                <div className="flex items-center justify-between">
                                  <span className="text-[11px] font-bold text-zinc-200">{fm.label}</span>
                                  {isPeak && (
                                    <span className="text-[9px] font-extrabold uppercase px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300">
                                      Pico
                                    </span>
                                  )}
                                </div>
                                <strong className="block text-xs font-extrabold text-zinc-100 truncate">
                                  {formatBRL(fm.totalProjected)}
                                </strong>
                                <div className="h-1.5 rounded-full bg-zinc-900 overflow-hidden">
                                  <div
                                    className={'h-full rounded-full ' + (isPeak ? 'bg-amber-400' : 'bg-emerald-400')}
                                    style={{ width: barPct + '%' }}
                                  />
                                </div>
                                <span className="block text-[10px] text-zinc-500 truncate">
                                  {fm.totalProjected <= 0
                                    ? 'Sem gastos'
                                    : fm.scheduledOneOff > 0
                                      ? '+ Avulsos'
                                      : 'Fixas'}
                                </span>
                              </div>
                            );
                          })}
                        </div>

                        {peakMonth && peakMonth.totalProjected > 0 && (
                          <div className="flex items-center justify-between gap-2 pt-2 border-t border-zinc-800/80 text-[11px] tabular-nums">
                            <span className="text-zinc-400">
                              Próximo mês ({forecastMonths[0].label}):{' '}
                              <strong className="text-zinc-200">{formatBRL(forecastMonths[0].totalProjected)}</strong>
                            </span>
                            <span className={currentBalance >= forecastMonths[0].totalProjected ? 'text-emerald-300 font-semibold' : 'text-rose-300 font-semibold'}>
                              {currentBalance >= forecastMonths[0].totalProjected
                                ? `Coberto pelo saldo (+${formatBRL(currentBalance - forecastMonths[0].totalProjected)})`
                                : `Faltam ${formatBRL(forecastMonths[0].totalProjected - currentBalance)}`}
                            </span>
                          </div>
                        )}
                      </section>
                    );
                  })()}

                  {/* Resumo por Categoria e Prioridade */}
                  <section className="grid grid-cols-1 gap-3">
                    <div className="bg-zinc-900/75 border border-zinc-800 rounded-3xl p-4 space-y-2.5">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                        Gastos por categoria
                      </h3>
                      <div className="space-y-2">
                        {expenseByType.map((row) => {
                          const pct = totalExpenseMonth > 0 ? Math.min(100, Math.round((row.sum / totalExpenseMonth) * 100)) : 0;
                          return (
                            <div key={row.id} className="space-y-1">
                              <div className="flex items-center justify-between text-xs tabular-nums">
                                <span className="text-zinc-200 font-medium">{row.label}</span>
                                <span className="text-zinc-300 font-bold">{formatBRL(row.sum)} ({pct}%)</span>
                              </div>
                              <div className="h-1.5 rounded-full bg-zinc-950 overflow-hidden">
                                <div className="h-full rounded-full transition-all" style={{ width: pct + '%', backgroundColor: row.dot }} />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    <div className="bg-zinc-900/75 border border-zinc-800 rounded-3xl p-4 space-y-2.5">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                        Gastos por prioridade
                      </h3>
                      <div className="grid grid-cols-3 gap-2 text-xs tabular-nums">
                        {expenseByPriority.map((p) => (
                          <div key={p.id} className="bg-zinc-950/80 border border-zinc-800/80 rounded-2xl p-2.5">
                            <span className={'inline-block px-2 py-0.5 rounded-md border text-[10px] font-bold ' + p.badge}>
                              {p.label}
                            </span>
                            <strong className="block text-zinc-100 font-bold mt-1.5 truncate">
                              {formatBRL(p.sum)}
                            </strong>
                          </div>
                        ))}
                      </div>
                    </div>
                  </section>

                  {/* Filtros e histórico do mês */}
                  <section className="bg-zinc-900/75 border border-zinc-800 rounded-3xl p-4 space-y-3">
                    <div className="space-y-2.5">
                      <h3 className="text-sm font-bold text-zinc-100">Histórico do mês</h3>
                      <div className="grid grid-cols-3 gap-2 w-full text-[11px]">
                        <div className="min-w-0 space-y-1">
                          <span className="block font-bold text-zinc-300 pl-0.5">Tipo</span>
                          <div className="relative min-w-0">
                            <select
                              value={financeTypeFilter}
                              onChange={(e) => setFinanceTypeFilter(e.target.value)}
                              className="w-full appearance-none bg-zinc-950 border border-zinc-800 rounded-xl pl-2.5 pr-7 py-1.5 text-zinc-200 focus:outline-none focus:border-emerald-500/50"
                            >
                              <option value="all">Todos</option>
                              <option value="expense">Despesas</option>
                              <option value="income">Entradas</option>
                            </select>
                            <ChevronDown className="w-3.5 h-3.5 text-zinc-400 pointer-events-none absolute right-3 top-1/2 -translate-y-1/2" />
                          </div>
                        </div>
                        <div className="min-w-0 space-y-1">
                          <span className="block font-bold text-zinc-300 pl-0.5">Prioridade</span>
                          <div className="relative min-w-0">
                            <select
                              value={financePriorityFilter}
                              onChange={(e) => setFinancePriorityFilter(e.target.value)}
                              className="w-full appearance-none bg-zinc-950 border border-zinc-800 rounded-xl pl-2.5 pr-7 py-1.5 text-zinc-200 focus:outline-none focus:border-emerald-500/50"
                            >
                              <option value="all">Todas</option>
                              <option value="high">Alta</option>
                              <option value="medium">Média</option>
                              <option value="low">Baixa</option>
                            </select>
                            <ChevronDown className="w-3.5 h-3.5 text-zinc-400 pointer-events-none absolute right-3 top-1/2 -translate-y-1/2" />
                          </div>
                        </div>
                        <div className="min-w-0 space-y-1">
                          <span className="block font-bold text-zinc-300 pl-0.5">Status</span>
                          <div className="relative min-w-0">
                            <select
                              value={financeStatusFilter}
                              onChange={(e) => setFinanceStatusFilter(e.target.value)}
                              className="w-full appearance-none bg-zinc-950 border border-zinc-800 rounded-xl pl-2.5 pr-7 py-1.5 text-zinc-200 focus:outline-none focus:border-emerald-500/50"
                            >
                              <option value="all">Todos</option>
                              <option value="pending">Pendentes</option>
                              <option value="paid">Pagos</option>
                              <option value="overdue">Vencidos</option>
                            </select>
                            <ChevronDown className="w-3.5 h-3.5 text-zinc-400 pointer-events-none absolute right-3 top-1/2 -translate-y-1/2" />
                          </div>
                        </div>
                      </div>
                    </div>

                    {filteredEntries.length > 0 ? (
                      <div className="space-y-2">
                        {filteredEntries.map((item) => {
                          const tObj = getFinanceCategoriesList(state.finances).find((t) => t.id === item.expenseType);
                          const pObj = FINANCE_PRIORITIES.find((p) => p.id === item.priority);
                          const isInc = item.kind === 'income';
                          return (
                            <div key={item.id} className="space-y-1.5">
                              <div className="bg-zinc-950/75 border border-zinc-800/80 rounded-2xl p-3 space-y-2 overflow-hidden">
                                <div className="flex items-start justify-between gap-2 min-w-0">
                                  <span className={'text-xs font-bold leading-snug min-w-0 max-w-full [overflow-wrap:anywhere] break-words flex-1 ' + (item.paid ? 'text-zinc-100' : 'text-zinc-200')}>
                                    {item.title}
                                  </span>
                                  <div className="flex items-center gap-1.5 shrink-0">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        editingFinanceId === item.id
                                          ? cancelEditingFinanceEntry()
                                          : startEditingFinanceEntry(item)
                                      }
                                      className="p-1.5 rounded-lg bg-zinc-900 border border-zinc-800 text-zinc-300 hover:text-emerald-300 hover:border-emerald-500/40 transition"
                                      title="Editar"
                                    >
                                      <Pencil className="w-3 h-3" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleDeleteFinanceEntry(item.id)}
                                      className="p-1.5 rounded-lg bg-zinc-900/70 border border-zinc-800/80 text-[10px] text-zinc-400 hover:text-rose-300 transition"
                                      title="Excluir"
                                    >
                                      ✕
                                    </button>
                                  </div>
                                </div>

                                <div className="flex items-center gap-1.5 flex-wrap">
                                  {!isInc && tObj && (
                                    <span className={'inline-flex items-center gap-1 px-1.5 py-0.5 rounded border text-[10px] font-bold ' + tObj.badge}>
                                      <FinanceCategoryIcon categoryId={item.expenseType} className="w-3 h-3" />
                                      <span>{tObj.label}</span>
                                    </span>
                                  )}
                                  {!isInc && pObj && (
                                    <span className={'px-1.5 py-0.5 rounded border text-[10px] font-bold ' + pObj.badge}>
                                      {pObj.label}
                                    </span>
                                  )}
                                  {item.recurring && (
                                    <span className="px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-300 text-[10px] font-semibold">
                                      Fixa
                                    </span>
                                  )}
                                  {!isInc && item.alarmEnabled && (
                                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-amber-500/15 border border-amber-500/30 text-amber-300 text-[10px] font-bold tabular-nums">
                                      <BellRing className="w-2.5 h-2.5" />
                                      <span>{item.alarmTime || '09:00'}</span>
                                    </span>
                                  )}
                                  {!isInc && item.dueDate && !item.paid && (
                                    <span className={'px-1.5 py-0.5 rounded border text-[10px] font-bold tabular-nums ' + (
                                      item.dueDate < todayKeyNow
                                        ? 'bg-rose-500/15 border-rose-500/30 text-rose-300'
                                        : item.dueDate === todayKeyNow
                                          ? 'bg-amber-500/15 border-amber-500/30 text-amber-300'
                                          : 'bg-sky-500/15 border-sky-500/30 text-sky-300'
                                    )}>
                                      {item.dueDate < todayKeyNow
                                        ? `Vencida (${item.dueDate})`
                                        : item.dueDate === todayKeyNow
                                          ? 'Vence hoje'
                                          : `Venc. ${item.dueDate}`}
                                    </span>
                                  )}
                                </div>

                                <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-zinc-800/70">
                                  <span className="text-[10px] text-zinc-500 tabular-nums">
                                    {item.dueDate ? `Lançamento: ${item.date} • Venc: ${item.dueDate}` : item.date}
                                  </span>
                                  <div className="flex items-center gap-2 shrink-0">
                                    <strong className={'text-xs font-extrabold tabular-nums ' + (isInc ? 'text-emerald-300' : 'text-rose-300')}>
                                      {isInc ? '+' : '-'} {formatBRL(item.amount)}
                                    </strong>
                                    <button
                                      type="button"
                                      onClick={() => handleToggleFinancePaid(item.id)}
                                      className={'px-2.5 py-1 rounded-lg text-[10px] font-bold border transition ' + (
                                        item.paid
                                          ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300'
                                          : 'bg-amber-500/15 border-amber-500/30 text-amber-300'
                                      )}
                                    >
                                      {item.paid ? 'Pago' : 'Pendente'}
                                    </button>
                                  </div>
                                </div>
                              </div>

                            {editingFinanceId === item.id && (
                              <div className="bg-zinc-900/95 border border-emerald-500/35 rounded-2xl p-3 space-y-2.5">
                                <div className="flex items-center justify-between">
                                  <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                                    Editar lançamento
                                  </span>
                                  <button
                                    type="button"
                                    onClick={cancelEditingFinanceEntry}
                                    className="text-[10px] text-zinc-400 hover:text-zinc-200"
                                  >
                                    Cancelar
                                  </button>
                                </div>

                                <div className="grid grid-cols-2 gap-2">
                                  <input
                                    type="text"
                                    inputMode="decimal"
                                    maxLength={10}
                                    value={editFinanceAmount}
                                    onChange={(e) => setEditFinanceAmount(sanitizeMoneyInput(e.target.value, 6))}
                                    placeholder="Valor (R$)"
                                    className="bg-zinc-950 border border-zinc-800 rounded-xl px-2.5 py-2 text-xs text-zinc-100 tabular-nums"
                                  />
                                  <input
                                    type="text"
                                    maxLength={40}
                                    value={editFinanceTitle}
                                    onChange={(e) => setEditFinanceTitle(e.target.value.slice(0, 40))}
                                    placeholder="Nome"
                                    className="bg-zinc-950 border border-zinc-800 rounded-xl px-2.5 py-2 text-xs text-zinc-100"
                                  />
                                </div>

                                {!isInc && (
                                  <>
                                    <div className="space-y-1">
                                      <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 block">
                                        Categoria
                                      </span>
                                      <div className="grid grid-cols-3 gap-1.5">
                                        {getFinanceCategoriesList(state.finances).map((t) => (
                                          <button
                                            key={t.id}
                                            type="button"
                                            onClick={() => setEditFinanceExpenseType(t.id)}
                                            className={'py-1.5 px-2 rounded-xl border text-[10px] font-bold truncate transition ' + (
                                              editFinanceExpenseType === t.id
                                                ? t.badge + ' ring-1 ring-white/15'
                                                : 'bg-zinc-950 border-zinc-800 text-zinc-400'
                                            )}
                                          >
                                            {t.label}
                                          </button>
                                        ))}
                                      </div>
                                    </div>

                                    <div className="space-y-1">
                                      <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 block">
                                        Prioridade
                                      </span>
                                      <div className="grid grid-cols-3 gap-1.5">
                                        {FINANCE_PRIORITIES.map((p) => (
                                          <button
                                            key={p.id}
                                            type="button"
                                            onClick={() => setEditFinancePriority(p.id)}
                                            className={'py-1.5 px-2 rounded-xl border text-[10px] font-bold transition ' + (
                                              editFinancePriority === p.id
                                                ? p.badge + ' ring-1 ring-white/15'
                                                : 'bg-zinc-950 border-zinc-800 text-zinc-400'
                                            )}
                                          >
                                            {p.label}
                                          </button>
                                        ))}
                                      </div>
                                    </div>

                                    <div className="space-y-2 bg-zinc-950/80 border border-zinc-800 rounded-xl p-2.5">
                                      <div className="flex items-center justify-between gap-2">
                                        <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 flex items-center gap-1">
                                          <Calendar className="w-3 h-3 text-sky-400" />
                                          <span>Vencimento</span>
                                        </span>
                                        <div className="flex items-center gap-1">
                                          <button
                                            type="button"
                                            onClick={() => setEditFinanceDueDate(getTodayKey())}
                                            className="px-1.5 py-0.5 rounded bg-zinc-900 border border-zinc-800 text-[10px] text-sky-300"
                                          >
                                            Hoje
                                          </button>
                                          {editFinanceDueDate && (
                                            <button
                                              type="button"
                                              onClick={() => setEditFinanceDueDate('')}
                                              className="px-1.5 py-0.5 rounded bg-zinc-900 border border-zinc-800 text-[10px] text-zinc-400"
                                            >
                                              Limpar
                                            </button>
                                          )}
                                        </div>
                                      </div>

                                      <div className="relative flex items-center justify-between bg-zinc-900 border border-zinc-800 rounded-xl px-2.5 py-1.5">
                                        <span className={'text-xs tabular-nums ' + (editFinanceDueDate ? 'text-zinc-100' : 'text-zinc-400')}>
                                          {editFinanceDueDate ? editFinanceDueDate.split('-').reverse().join('/') : 'Sem vencimento'}
                                        </span>
                                        <Calendar className="w-3.5 h-3.5 text-sky-400" />
                                        <input
                                          type="date"
                                          value={editFinanceDueDate}
                                          onChange={(e) => setEditFinanceDueDate(e.target.value)}
                                          style={{ colorScheme: 'dark' }}
                                          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                                        />
                                      </div>

                                      <button
                                        type="button"
                                        onClick={() => setEditFinanceAlarmEnabled((prev) => !prev)}
                                        className={'w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl border text-xs font-semibold transition ' + (
                                          editFinanceAlarmEnabled
                                            ? 'bg-amber-500/15 border-amber-500/45 text-zinc-100'
                                            : 'bg-zinc-900 border-zinc-800 text-zinc-300'
                                        )}
                                      >
                                        <span className="flex items-center gap-1.5">
                                          <FinanceCategoryIcon
                                            categoryId={editFinanceExpenseType}
                                            className={'w-3.5 h-3.5 ' + (editFinanceAlarmEnabled ? 'text-amber-300' : 'text-zinc-400')}
                                          />
                                          <span>Alarme</span>
                                        </span>
                                        <span className={'w-8 h-4 rounded-full p-0.5 flex items-center transition ' + (
                                          editFinanceAlarmEnabled ? 'bg-amber-400 justify-end' : 'bg-zinc-800 justify-start'
                                        )}>
                                          <span className="w-3 h-3 rounded-full bg-zinc-950 block" />
                                        </span>
                                      </button>

                                      {editFinanceAlarmEnabled && (
                                        <div className="grid grid-cols-2 gap-2">
                                          <div>
                                            <span className="text-[10px] text-zinc-400 block mb-0.5">Horário</span>
                                            <div className="relative w-full">
                                              <div className="w-full bg-zinc-900 border border-zinc-800 rounded-xl pl-2.5 pr-3 py-1 text-xs text-zinc-100 tabular-nums flex items-center justify-between pointer-events-none">
                                                <span>{editFinanceAlarmTime || '09:00'}</span>
                                                <ChevronDown className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                                              </div>
                                              <input
                                                type="time"
                                                value={editFinanceAlarmTime}
                                                onChange={(e) => setEditFinanceAlarmTime(e.target.value)}
                                                style={{ colorScheme: 'dark' }}
                                                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                                              />
                                            </div>
                                          </div>
                                          <div>
                                            <span className="text-[10px] text-zinc-400 block mb-0.5">Aviso</span>
                                            <select
                                              value={editFinanceAlarmAdvance}
                                              onChange={(e) => setEditFinanceAlarmAdvance(e.target.value)}
                                              className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-2 py-1 text-xs text-zinc-100"
                                            >
                                              <option value="same_day">No dia</option>
                                              <option value="1_day_before">1 dia antes</option>
                                            </select>
                                          </div>
                                        </div>
                                      )}
                                    </div>
                                  </>
                                )}

                                <div className="flex items-center justify-between gap-2 pt-0.5">
                                  <button
                                    type="button"
                                    onClick={() => setEditFinanceRecurring((prev) => !prev)}
                                    className={'flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-[11px] font-semibold transition ' + (
                                      editFinanceRecurring
                                        ? 'bg-emerald-500/15 border-emerald-500/45 text-emerald-300'
                                        : 'bg-zinc-950 border-zinc-800 text-zinc-300'
                                    )}
                                  >
                                    <Repeat className="w-3 h-3" />
                                    <span>Repetir todo mês</span>
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => saveEditedFinanceEntry(item.id)}
                                    className="px-3.5 py-1.5 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-zinc-950 font-bold text-xs transition"
                                  >
                                    Salvar edição
                                  </button>
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })}
                      </div>
                    ) : (
                      <p className="text-xs text-zinc-400 text-center py-4">
                        Nenhuma movimentação neste mês.
                      </p>
                    )}
                  </section>
                </div>
              );
            })()}          </div>
        )}

        {activeTab === 'nutrition' && (
          <div className="space-y-5">
            {/* Seletor rápido no topo para alternar entre Calorias e Água */}
            <section className="bg-zinc-900/80 border border-zinc-800 rounded-3xl p-3.5 space-y-3">
              <div className="grid grid-cols-2 gap-2 bg-zinc-950 p-1.5 rounded-2xl border border-zinc-800/80">
                <button
                  type="button"
                  onClick={() => setNutritionSubTab('calories')}
                  className={'py-2.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition ' + (
                    nutritionSubTab === 'calories'
                      ? 'bg-orange-400 text-zinc-950 shadow-sm'
                      : 'text-zinc-400 hover:text-zinc-200'
                  )}
                >
                  <Utensils className="w-4 h-4" />
                  <span>Calorias</span>
                </button>

                <button
                  type="button"
                  onClick={() => setNutritionSubTab('water')}
                  className={'py-2.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition ' + (
                    nutritionSubTab === 'water'
                      ? 'bg-sky-400 text-zinc-950 shadow-sm'
                      : 'text-zinc-400 hover:text-zinc-200'
                  )}
                >
                  <Droplets className="w-4 h-4" />
                  <span>Água</span>
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2 text-[11px] tabular-nums">
                <button
                  type="button"
                  onClick={() => setNutritionSubTab('calories')}
                  className={'px-3 py-2 rounded-xl border text-left transition ' + (
                    nutritionSubTab === 'calories'
                      ? 'bg-orange-500/10 border-orange-500/35 text-orange-200'
                      : 'bg-zinc-950/70 border-zinc-800/70 text-zinc-400'
                  )}
                >
                  <span className="block text-[10px] text-zinc-400">Calorias hoje</span>
                  <strong className="font-bold text-zinc-100">
                    {totalCaloriesToday.toLocaleString('pt-BR')} / {formatKcalLabel(state.calorieGoal)}
                  </strong>
                </button>

                <button
                  type="button"
                  onClick={() => setNutritionSubTab('water')}
                  className={'px-3 py-2 rounded-xl border text-left transition ' + (
                    nutritionSubTab === 'water'
                      ? 'bg-sky-500/10 border-sky-500/35 text-sky-200'
                      : 'bg-zinc-950/70 border-zinc-800/70 text-zinc-400'
                  )}
                >
                  <span className="block text-[10px] text-zinc-400">Água hoje</span>
                  <strong className="font-bold text-zinc-100">
                    {totalWaterMl} ml / {formatVolumeLabel(state.waterGoal)}
                  </strong>
                </button>
              </div>
            </section>

            {nutritionSubTab === 'calories' ? (
              <div className="space-y-5">
<>
            <section className="bg-zinc-900/70 border border-zinc-800 rounded-3xl p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <span className="text-[10px] uppercase tracking-wider text-zinc-400 font-semibold block">
                    Objetivo Calórico ({state.profile.weight} kg)
                  </span>
                  <div className="flex items-center gap-1.5 mt-0.5">
                    <span className="text-xs font-bold text-zinc-100">
                      IMC {bmi}: média sugere{' '}
                      <span className="text-orange-300">{bmiGuidance.suggestedLabel}</span>
                    </span>
                  </div>
                </div>


              </div>

              {renderPhaseTargetsAndActivityBlock()}
            </section>

            {(() => {
              const macroTargets = getBmiMacroTargets(state.profile.weight, bmi, calorieGoalSafe);
              const macroTotals = todayCalorieLogs.reduce(
                (acc, item) => {
                  const est =
                    Number.isFinite(Number(item.protein)) &&
                    Number.isFinite(Number(item.carbs)) &&
                    Number.isFinite(Number(item.fat))
                      ? {
                          protein: Number(item.protein) || 0,
                          carbs: Number(item.carbs) || 0,
                          fat: Number(item.fat) || 0
                        }
                      : estimateMacrosForEntry(item);
                  return {
                    protein: acc.protein + est.protein,
                    carbs: acc.carbs + est.carbs,
                    fat: acc.fat + est.fat
                  };
                },
                { protein: 0, carbs: 0, fat: 0 }
              );

              const macroRows = [
                {
                  id: 'protein',
                  label: 'Proteínas',
                  current: Math.round(macroTotals.protein),
                  target: macroTargets.proteinG,
                  barColor: '#38BDF8',
                  iconColor: 'text-sky-400',
                  IconComp: Utensils
                },
                {
                  id: 'carbs',
                  label: 'Carboidratos',
                  current: Math.round(macroTotals.carbs),
                  target: macroTargets.carbsG,
                  barColor: '#FB923C',
                  iconColor: 'text-orange-400',
                  IconComp: Sparkles
                },
                {
                  id: 'fat',
                  label: 'Gorduras',
                  current: Math.round(macroTotals.fat),
                  target: macroTargets.fatG,
                  barColor: '#A855F7',
                  iconColor: 'text-purple-400',
                  IconComp: Droplets
                }
              ];

              return (
                <section className="bg-zinc-900/70 border border-zinc-800 rounded-3xl p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setState((prev) => ({
                          ...prev,
                          calorieRingColorMode:
                            prev.calorieRingColorMode === 'segments' ? 'lastMeal' : 'segments'
                        }))
                      }
                      className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-zinc-950 border border-zinc-800 text-zinc-300"
                    >
                      {state.calorieRingColorMode === 'segments'
                        ? 'Anel: Cores das refeições'
                        : 'Anel: Última refeição'}
                    </button>

                    <button
                      type="button"
                      onClick={() => setShowCustomMealForm(!showCustomMealForm)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-orange-500 hover:bg-orange-400 text-zinc-950 font-extrabold text-[11px] transition active:scale-95"
                      title="Criar nova porção"
                    >
                      <span>Nova porção</span>
                    </button>
                  </div>

                  <div className="flex items-center gap-3.5">
                    <div className="relative w-36 h-36 shrink-0 flex items-center justify-center">
                      <svg className="w-full h-full -rotate-90" viewBox="0 0 208 208">
                        <circle
                          cx="104"
                          cy="104"
                          r={ringRadius}
                          fill="none"
                          stroke="#18181B"
                          strokeWidth="14"
                        />

                        {state.calorieRingColorMode === 'segments' ? (
                          calorieRingSegments.map((seg) => (
                            <circle
                              key={seg.id}
                              cx="104"
                              cy="104"
                              r={ringRadius}
                              fill="none"
                              stroke={seg.color}
                              strokeWidth="14"
                              strokeLinecap="round"
                              strokeDasharray={seg.dashArray}
                              strokeDashoffset={seg.dashOffset}
                            />
                          ))
                        ) : (
                          <circle
                            cx="104"
                            cy="104"
                            r={ringRadius}
                            fill="none"
                            stroke={lastMealColor}
                            strokeWidth="14"
                            strokeLinecap="round"
                            strokeDasharray={(caloriePercent / 100) * ringCircumference + ' ' + ringCircumference}
                          />
                        )}
                      </svg>

                      <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-2">
                        <Flame className="w-4 h-4 text-orange-400 mb-0.5" />
                        <span className="text-xl font-extrabold tabular-nums text-zinc-100 leading-none">
                          {totalCaloriesToday.toLocaleString('pt-BR')}
                        </span>
                        <span className="text-[11px] font-semibold text-zinc-300 mt-0.5 leading-none">
                          kcal
                        </span>
                        <span className="text-[10px] text-zinc-400 mt-1 tabular-nums leading-none">
                          de {formatKcalLabel(state.calorieGoal)}
                        </span>
                      </div>
                    </div>

                    <div className="flex-1 min-w-0 pl-3 border-l border-zinc-800/80 space-y-2.5">
                      {macroRows.map((mr) => {
                        const pct = mr.target > 0 ? Math.min(100, Math.round((mr.current / mr.target) * 100)) : 0;
                        const IconEl = mr.IconComp;
                        return (
                          <div key={mr.id} className="space-y-1">
                            <div className="flex items-center justify-between gap-1 text-[11px] tabular-nums">
                              <span className="inline-flex items-center gap-1.5 font-semibold text-zinc-200 truncate">
                                <IconEl className={'w-3.5 h-3.5 shrink-0 ' + mr.iconColor} />
                                <span className="truncate">{mr.label}</span>
                              </span>
                              <span className="font-bold text-zinc-100 shrink-0">
                                {mr.current} / {mr.target} g
                              </span>
                            </div>
                            <div className="h-2 rounded-full bg-zinc-950 overflow-hidden">
                              <div
                                className="h-full rounded-full transition-all"
                                style={{ width: pct + '%', backgroundColor: mr.barColor }}
                              />
                            </div>
                            <div className="text-right text-[10px] font-semibold text-zinc-400 tabular-nums leading-none">
                              {pct}%
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </section>
              );
            })()}

            <section className="bg-zinc-900/70 border border-zinc-800 rounded-3xl p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-xs text-zinc-200 flex items-center gap-1.5">
                  <Flame className="w-3.5 h-3.5 text-orange-400" />
                  <span>Registro rápido</span>
                </h3>
                <button
                  type="button"
                  onClick={() => setFoodSearchOpen(true)}
                  title="Buscar alimentos por 100g"
                  className="p-1.5 rounded-full bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 text-zinc-200 hover:text-orange-300 transition"
                >
                  <Search className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    placeholder="Alimento (ex: Arroz, Frango, Banana)"
                    maxLength={35} value={quickFoodName}
                    onChange={(e) => setQuickFoodName(e.target.value)}
                    className="flex-1 bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-zinc-100"
                  />
                  <div className="inline-flex rounded-xl bg-zinc-950 border border-zinc-800 p-0.5 text-[10px] font-bold shrink-0">
                    <button
                      type="button"
                      onClick={() => setQuickFoodMode('grams')}
                      className={'px-2.5 py-1 rounded-lg transition ' + (
                        quickFoodMode === 'grams'
                          ? 'bg-orange-500 text-zinc-950'
                          : 'text-zinc-400 hover:text-zinc-200'
                      )}
                    >
                      gramas
                    </button>
                    <button
                      type="button"
                      onClick={() => setQuickFoodMode('kcal')}
                      className={'px-2.5 py-1 rounded-lg transition ' + (
                        quickFoodMode === 'kcal'
                          ? 'bg-orange-500 text-zinc-950'
                          : 'text-zinc-400 hover:text-zinc-200'
                      )}
                    >
                      kcal
                    </button>
                  </div>
                </div>

                {quickFoodMode === 'grams' ? (
                  <div className="flex items-center gap-2">
                    <div className="flex items-center bg-zinc-950 border border-zinc-800 focus-within:border-orange-500 rounded-xl px-2.5 flex-1 min-w-0">
                      <input
                        type="text"
                        inputMode="numeric"
                        placeholder="Peso"
                        maxLength={4} value={quickFoodGramsDraft}
                        onChange={(e) => setQuickFoodGramsDraft(sanitizeIntMax(e.target.value, 2000, 4))}
                        className="w-full min-w-0 bg-transparent py-2 text-xs font-bold tabular-nums text-zinc-100 focus:outline-none"
                      />
                      <span className="text-[11px] text-zinc-400 ml-1 shrink-0">g</span>
                    </div>
                    <div className="flex items-center bg-zinc-950 border border-zinc-800 focus-within:border-orange-500 rounded-xl px-2.5 flex-1 min-w-0">
                      <input
                        type="text"
                        inputMode="numeric"
                        placeholder="Ex: 130"
                        maxLength={4} value={quickFoodKcal100Draft}
                        onChange={(e) => setQuickFoodKcal100Draft(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            handleQuickFoodSubmit();
                            e.currentTarget.blur();
                          }
                        }}
                        className="w-full min-w-0 bg-transparent py-2 text-xs font-bold tabular-nums text-zinc-100 focus:outline-none"
                      />
                      <span className="text-[10px] text-zinc-400 ml-1 whitespace-nowrap shrink-0">kcal/100g</span>
                    </div>
                    <button
                      type="button"
                      onClick={handleQuickFoodSubmit}
                      className="px-3.5 py-2 rounded-xl bg-orange-500 hover:bg-orange-400 text-zinc-950 font-bold text-xs transition active:scale-95 shrink-0"
                    >
                      Somar
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <div className="flex items-center bg-zinc-950 border border-zinc-800 focus-within:border-orange-500 rounded-xl px-2.5 flex-1">
                      <input
                        type="text"
                        inputMode="numeric"
                        placeholder="Calorias"
                        maxLength={4} value={quickFoodKcalDraft}
                        onChange={(e) => setQuickFoodKcalDraft(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            handleQuickFoodSubmit();
                            e.currentTarget.blur();
                          }
                        }}
                        className="w-full bg-transparent py-2 text-xs font-bold tabular-nums text-zinc-100 focus:outline-none"
                      />
                      <span className="text-[11px] text-zinc-400 ml-1">kcal</span>
                    </div>
                    <button
                      type="button"
                      onClick={handleQuickFoodSubmit}
                      className="px-3.5 py-2 rounded-xl bg-orange-500 hover:bg-orange-400 text-zinc-950 font-bold text-xs transition active:scale-95 shrink-0"
                    >
                      Somar
                    </button>
                  </div>
                )}

                {quickFoodMode === 'grams' && calcKcalFromGrams(quickFoodGramsDraft, quickFoodKcal100Draft) > 0 && (
                  <p className="text-[11px] text-orange-300 font-semibold tabular-nums">
                    Equivalente no gráfico: {calcKcalFromGrams(quickFoodGramsDraft, quickFoodKcal100Draft)} kcal
                  </p>
                )}
              </div>
            </section>

            {showCustomMealForm && (
              <section className="bg-zinc-900 border border-zinc-800 rounded-3xl p-4 space-y-3.5">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-sm text-zinc-100 flex items-center gap-1.5">
                    <Palette className="w-4 h-4 text-orange-400" />
                    <span>Nova porção</span>
                  </h3>
                  <button
                    type="button"
                    onClick={() => setShowCustomMealForm(false)}
                    className="text-xs text-zinc-400"
                  >
                    Fechar
                  </button>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      placeholder="Nome (ex: Pós-treino, Frango)"
                      maxLength={35} value={customMealName}
                      onChange={(e) => setCustomMealName(e.target.value)}
                      className="flex-1 bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-zinc-100"
                    />
                    <div className="inline-flex rounded-xl bg-zinc-950 border border-zinc-800 p-0.5 text-[10px] font-bold shrink-0">
                      <button
                        type="button"
                        onClick={() => setCustomMealInputMode('grams')}
                        className={'px-2.5 py-1.5 rounded-lg transition ' + (
                          customMealInputMode === 'grams'
                            ? 'bg-orange-500 text-zinc-950'
                            : 'text-zinc-400 hover:text-zinc-200'
                        )}
                      >
                        gramas
                      </button>
                      <button
                        type="button"
                        onClick={() => setCustomMealInputMode('kcal')}
                        className={'px-2.5 py-1.5 rounded-lg transition ' + (
                          customMealInputMode === 'kcal'
                            ? 'bg-orange-500 text-zinc-950'
                            : 'text-zinc-400 hover:text-zinc-200'
                        )}
                      >
                        kcal
                      </button>
                    </div>
                  </div>

                  {customMealInputMode === 'grams' ? (
                    <div className="space-y-1.5">
                      <div className="grid grid-cols-2 gap-2">
                        <div className="flex items-center bg-zinc-950 border border-zinc-800 focus-within:border-orange-500 rounded-xl px-3 py-2">
                          <input
                            type="text"
                            inputMode="numeric"
                            maxLength={4} value={customMealGramsDraft}
                            onChange={(e) => setCustomMealGramsDraft(sanitizeIntMax(e.target.value, 2000, 4))}
                            className="w-full bg-transparent text-xs font-bold tabular-nums text-zinc-100 focus:outline-none"
                          />
                          <span className="text-[11px] text-zinc-400 ml-1">g</span>
                        </div>
                        <div className="flex items-center bg-zinc-950 border border-zinc-800 focus-within:border-orange-500 rounded-xl px-3 py-2">
                          <input
                            type="text"
                            inputMode="numeric"
                            maxLength={4} value={customMealKcal100Draft}
                            onChange={(e) => setCustomMealKcal100Draft(e.target.value)}
                            className="w-full bg-transparent text-xs font-bold tabular-nums text-zinc-100 focus:outline-none"
                          />
                          <span className="text-[10px] text-zinc-400 ml-1 whitespace-nowrap">kcal/100g</span>
                        </div>
                      </div>
                      <p className="text-[11px] text-orange-300 font-semibold tabular-nums">
                        Total calculado para o gráfico: {calcKcalFromGrams(customMealGramsDraft, customMealKcal100Draft) || 0} kcal
                      </p>
                    </div>
                  ) : (
                    <div className="flex items-center bg-zinc-950 border border-zinc-800 focus-within:border-orange-500 rounded-xl px-3 py-2">
                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={4} value={customMealKcalDraft}
                        onChange={(e) => setCustomMealKcalDraft(e.target.value)}
                        onBlur={(e) => {
                          const trimmed = e.target.value.trim();
                          if (!trimmed) {
                            setCustomMealKcalDraft('300');
                            return;
                          }
                          const parsed = Math.round(parseFloat(trimmed.replace(',', '.')));
                          setCustomMealKcalDraft(
                            String(clampRange(parsed, MIN_MEAL_KCAL, MAX_MEAL_KCAL, 300))
                          );
                        }}
                        className="w-full bg-transparent text-xs font-bold tabular-nums text-zinc-100 focus:outline-none"
                      />
                      <span className="text-[11px] text-zinc-400 ml-1">kcal</span>
                    </div>
                  )}
                </div>

                <div>
                  <span className="text-[11px] text-zinc-400 block mb-1.5">Ícone:</span>
                  <div className="grid grid-cols-4 md:grid-cols-8 gap-1.5">
                    {MEAL_ICONS.map((ic) => (
                      <button
                        key={ic.id}
                        type="button"
                        onClick={() => {
                          setCustomMealIcon(ic.id);
                          if (!customMealName.trim()) setCustomMealName(ic.label);
                        }}
                        className={'py-2 rounded-xl border flex flex-col items-center gap-1 text-[10px] font-medium ' + (
                          customMealIcon === ic.id
                            ? 'bg-zinc-800 border-orange-400 text-zinc-100'
                            : 'bg-zinc-950 border-zinc-800 text-zinc-400'
                        )}
                      >
                        <MealIcon iconId={ic.id} className="w-4 h-4" color={customMealColor} />
                        <span>{ic.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <span className="text-[11px] text-zinc-400 block mb-1.5">
                    Cor no gráfico ({MEAL_COLOR_PALETTE.find((c) => c.hex === customMealColor)?.name || customMealColor}):
                  </span>
                  <div className="grid grid-cols-6 gap-1.5">
                    {MEAL_COLOR_PALETTE.map((item) => (
                      <button
                        key={item.hex}
                        type="button"
                        title={item.name}
                        onClick={() => setCustomMealColor(item.hex)}
                        className={'h-7 rounded-lg border-2 transition ' + (
                          customMealColor === item.hex
                            ? 'border-white scale-105'
                            : 'border-transparent opacity-85'
                        )}
                        style={{ backgroundColor: item.hex }}
                      />
                    ))}
                  </div>
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const created = createCustomMealPreset(customMealKcalDraft);
                      consumeCalories(created);
                    }}
                    className="flex-1 py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-100 font-bold text-xs"
                  >
                    Salvar e registrar agora
                  </button>
                  <button
                    type="button"
                    onClick={() => createCustomMealPreset(customMealKcalDraft)}
                    className="px-4 py-2.5 rounded-xl bg-orange-500 hover:bg-orange-400 text-zinc-950 font-bold text-xs"
                  >
                    Salvar atalho
                  </button>
                </div>
              </section>
            )}

            {editingMealPresetId && (
              <section className="bg-zinc-900 border border-orange-500/40 rounded-3xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-sm text-zinc-100">Editar refeição</h3>
                  <button
                    type="button"
                    onClick={() => setEditingMealPresetId(null)}
                    className="text-xs text-zinc-400"
                  >
                    Cancelar
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    maxLength={35} value={editMealName}
                    onChange={(e) => setEditMealName(e.target.value)}
                    placeholder="Nome"
                    className="bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-zinc-100"
                  />
                  <div className="flex items-center bg-zinc-950 border border-zinc-800 focus-within:border-orange-500 rounded-xl px-3">
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={4} value={editMealKcalDraft}
                      onChange={(e) => setEditMealKcalDraft(e.target.value)}
                      onBlur={(e) => {
                        const trimmed = e.target.value.trim();
                        if (!trimmed) return;
                        const parsed = Math.round(parseFloat(trimmed.replace(',', '.')));
                        setEditMealKcalDraft(
                          String(clampRange(parsed, MIN_MEAL_KCAL, MAX_MEAL_KCAL, MIN_MEAL_KCAL))
                        );
                      }}
                      className="w-full bg-transparent text-xs font-bold tabular-nums text-zinc-100 focus:outline-none"
                    />
                    <span className="text-[11px] text-zinc-400 ml-1">kcal</span>
                  </div>
                </div>

                <div className="grid grid-cols-4 gap-1">
                  {[-100, -50, 50, 100].map((stepKcal) => (
                    <button
                      key={stepKcal}
                      type="button"
                      onClick={() =>
                        setEditMealKcalDraft((prev) => {
                          const base = Math.round(parseFloat(String(prev).replace(',', '.')));
                          const safeBase = Number.isFinite(base) ? base : 300;
                          return String(
                            clampRange(
                              safeBase + stepKcal,
                              MIN_MEAL_KCAL,
                              MAX_MEAL_KCAL,
                              MIN_MEAL_KCAL
                            )
                          );
                        })
                      }
                      className="py-1.5 rounded-lg bg-zinc-950 border border-zinc-800 text-[11px] font-bold tabular-nums text-zinc-300"
                    >
                      {stepKcal > 0 ? `+${stepKcal}` : stepKcal} kcal
                    </button>
                  ))}
                </div>

                <div>
                  <span className="text-[11px] text-zinc-400 block mb-1">Ícone:</span>
                  <div className="grid grid-cols-4 md:grid-cols-8 gap-1.5">
                    {MEAL_ICONS.map((ic) => (
                      <button
                        key={ic.id}
                        type="button"
                        onClick={() => setEditMealIcon(ic.id)}
                        className={'py-2 rounded-xl border flex flex-col items-center gap-1 text-[10px] font-medium ' + (
                          editMealIcon === ic.id
                            ? 'bg-zinc-800 border-orange-400 text-zinc-100'
                            : 'bg-zinc-950 border-zinc-800 text-zinc-400'
                        )}
                      >
                        <MealIcon iconId={ic.id} className="w-4 h-4" color={editMealColor} />
                        <span>{ic.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <span className="text-[11px] text-zinc-400 block mb-1">Cor:</span>
                  <div className="grid grid-cols-6 gap-1.5">
                    {MEAL_COLOR_PALETTE.map((item) => (
                      <button
                        key={item.hex}
                        type="button"
                        title={item.name}
                        onClick={() => setEditMealColor(item.hex)}
                        className={'h-7 rounded-lg border-2 transition ' + (
                          editMealColor === item.hex
                            ? 'border-white scale-105'
                            : 'border-transparent opacity-85'
                        )}
                        style={{ backgroundColor: item.hex }}
                      />
                    ))}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => deleteMealPreset(editingMealPresetId)}
                    className="px-3 py-2 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs font-semibold"
                  >
                    Excluir
                  </button>
                  <button
                    type="button"
                    onClick={() => saveEditedMealPreset(editingMealPresetId)}
                    className="flex-1 py-2 rounded-xl bg-orange-500 text-zinc-950 font-bold text-xs"
                  >
                    Salvar alterações
                  </button>
                </div>
              </section>
            )}

            <section className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-sm text-zinc-100">Refeições rápidas</h3>
                <button
                  type="button"
                  onClick={() => setOnlyFavoriteMeals(!onlyFavoriteMeals)}
                  className={'text-[11px] font-semibold px-2.5 py-1 rounded-full border flex items-center gap-1 ' + (
                    onlyFavoriteMeals
                      ? 'bg-rose-500/15 text-rose-300 border-rose-500/30'
                      : 'bg-zinc-900 text-zinc-400 border-zinc-800'
                  )}
                >
                  <Heart className={'w-3 h-3 ' + (onlyFavoriteMeals ? 'fill-rose-400 text-rose-400' : '')} />
                  <span>Favoritos</span>
                </button>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2.5">
                {visibleMealPresets.map((preset) => (
                  <div
                    key={preset.id}
                    className="bg-zinc-900/65 border border-zinc-800/80 rounded-2xl p-3.5 flex flex-col justify-between"
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <button
                        type="button"
                        onClick={() => toggleFavoriteMealPreset(preset.id)}
                        className="text-zinc-500 hover:text-rose-400"
                        title="Favoritar"
                      >
                        <Heart
                          className={'w-4 h-4 ' + (
                            preset.favorite ? 'fill-rose-400 text-rose-400' : ''
                          )}
                        />
                      </button>

                      <span className="text-[10px] text-zinc-400 truncate max-w-[78px]">
                        {preset.name}
                      </span>

                      <button
                        type="button"
                        onClick={() => startEditingMealPreset(preset)}
                        className="text-zinc-500 hover:text-orange-400"
                        title="Editar refeição"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        consumeCalories({
                          ...preset,
                          name:
                            Number(preset.grams) > 0 && Number(preset.kcalPer100g) > 0
                              ? `${preset.name} (${preset.grams}g)`
                              : preset.name
                        })
                      }
                      className="flex flex-col items-center py-1 active:scale-95 transition"
                    >
                      <MealIcon
                        iconId={preset.icon}
                        className="w-7 h-7 mb-1.5"
                        color={preset.color}
                      />
                      {Number(preset.grams) > 0 && Number(preset.kcalPer100g) > 0 ? (
                        <>
                          <span className="text-sm font-bold tabular-nums text-zinc-100">
                            {preset.grams} g
                          </span>
                          <span className="text-[11px] font-semibold tabular-nums text-orange-300">
                            {formatKcalLabel(preset.kcal)}
                          </span>
                        </>
                      ) : (
                        <span className="text-sm font-bold tabular-nums text-zinc-100">
                          {formatKcalLabel(preset.kcal)}
                        </span>
                      )}
                    </button>

                    <div className="flex items-center justify-between gap-1 mt-1.5 pt-1.5 border-t border-zinc-800/60">
                      <button
                        type="button"
                        onClick={() => adjustMealPresetDirect(preset.id, -50)}
                        className="flex-1 py-0.5 rounded bg-zinc-950 hover:bg-zinc-800 text-[10px] font-bold tabular-nums text-zinc-400"
                      >
                        {Number(preset.grams) > 0 && Number(preset.kcalPer100g) > 0 ? '-50 g' : '-50 kcal'}
                      </button>
                      <button
                        type="button"
                        onClick={() => adjustMealPresetDirect(preset.id, 50)}
                        className="flex-1 py-0.5 rounded bg-zinc-950 hover:bg-zinc-800 text-[10px] font-bold tabular-nums text-zinc-300"
                      >
                        {Number(preset.grams) > 0 && Number(preset.kcalPer100g) > 0 ? '+50 g' : '+50 kcal'}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <section className="bg-zinc-900/60 border border-zinc-800/80 rounded-3xl p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-sm text-zinc-100">Refeições de hoje</h3>
                <span className="text-[11px] text-zinc-400 tabular-nums">
                  {todayCalorieLogs.length} {todayCalorieLogs.length === 1 ? 'registro' : 'registros'}
                </span>
              </div>

              {todayCalorieLogs.length > 0 ? (
                <div className="space-y-2 max-h-48 overflow-y-auto">
                  {todayCalorieLogs.map((log) => (
                    <div
                      key={log.id}
                      className="bg-zinc-950/80 border border-zinc-800/70 rounded-2xl px-3.5 py-2.5 flex items-center justify-between"
                    >
                      <div className="flex items-center gap-2.5">
                        <span
                          className="w-3 h-3 rounded-full shrink-0"
                          style={{ backgroundColor: log.color }}
                        />
                        <MealIcon iconId={log.icon} className="w-4 h-4" color={log.color} />
                        <div>
                          <span className="text-xs font-semibold text-zinc-100 block">
                            {log.name} • {formatKcalLabel(log.kcal)}
                          </span>
                          <span className="text-[10px] text-zinc-500 tabular-nums">{log.time}</span>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => removeCalorieLog(log.id)}
                        className="text-zinc-600 hover:text-rose-400 p-1"
                        title="Remover registro"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-zinc-500 py-2">
                  Nenhuma refeição hoje. Registre um alimento acima ou toque em um atalho.
                </p>
              )}
            </section>
          </>
              </div>
            ) : (
              <div className="space-y-5">
<>
            <section className="bg-zinc-900/70 border border-zinc-800 rounded-3xl p-4 space-y-3">
              <div className="flex items-center justify-between gap-1.5">
                <button
                  type="button"
                  onClick={() => setShowReminderConfig(!showReminderConfig)}
                  className="flex items-center gap-1.5 text-xs font-semibold text-zinc-200 bg-zinc-950 border border-zinc-800 px-3 py-1.5 rounded-full"
                >
                  <Bell className="w-3.5 h-3.5 text-sky-400" />
                  <span className="tabular-nums">{reminderSummaryText}</span>
                </button>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={testFloatingHydrationNotification}
                    className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-zinc-950 text-sky-300 border border-sky-500/30 hover:bg-sky-500/10"
                  >
                    Flutuante
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setState((prev) => ({
                        ...prev,
                        hydrationReminder: {
                          ...prev.hydrationReminder,
                          enabled: !prev.hydrationReminder.enabled
                        }
                      }))
                    }
                    className={'px-2.5 py-1 rounded-full text-[11px] font-bold border transition ' + (
                      state.hydrationReminder.enabled
                        ? 'bg-sky-500/15 text-sky-300 border-sky-500/30'
                        : 'bg-zinc-950 text-zinc-500 border-zinc-800'
                    )}
                  >
                    {state.hydrationReminder.enabled ? 'ON' : 'OFF'}
                  </button>
                </div>
              </div>

              {showReminderConfig && (
                <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-3 space-y-3 pt-2">
                  <div className="grid grid-cols-2 gap-1.5 bg-zinc-900 p-1 rounded-xl">
                    <button
                      type="button"
                      onClick={() =>
                        setState((prev) => ({
                          ...prev,
                          hydrationReminder: { ...prev.hydrationReminder, mode: 'interval' }
                        }))
                      }
                      className={'py-1.5 rounded-lg text-[11px] font-bold ' + (
                        state.hydrationReminder.mode !== 'customTimes'
                          ? 'bg-sky-500 text-zinc-950'
                          : 'text-zinc-400'
                      )}
                    >
                      Intervalo
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setState((prev) => ({
                          ...prev,
                          hydrationReminder: { ...prev.hydrationReminder, mode: 'customTimes' }
                        }))
                      }
                      className={'py-1.5 rounded-lg text-[11px] font-bold ' + (
                        state.hydrationReminder.mode === 'customTimes'
                          ? 'bg-sky-500 text-zinc-950'
                          : 'text-zinc-400'
                      )}
                    >
                      Horários fixos
                    </button>
                  </div>

                  {state.hydrationReminder.mode !== 'customTimes' ? (
                    <>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <span className="text-[10px] text-zinc-400 block mb-1">Início</span>
                          <div className="relative w-full">
                            <div className="w-full bg-zinc-900 border border-zinc-800 rounded-xl pl-2.5 pr-3 py-1.5 text-xs font-bold tabular-nums text-zinc-100 flex items-center justify-between pointer-events-none">
                              <span>{state.hydrationReminder.startTime || '07:00'}</span>
                              <ChevronDown className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                            </div>
                            <input
                              type="time"
                              value={state.hydrationReminder.startTime}
                              onChange={(e) =>
                                setState((prev) => ({
                                  ...prev,
                                  hydrationReminder: {
                                    ...prev.hydrationReminder,
                                    startTime: e.target.value
                                  }
                                }))
                              }
                              style={{ colorScheme: 'dark' }}
                              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                            />
                          </div>
                        </div>
                        <div>
                          <span className="text-[10px] text-zinc-400 block mb-1">Fim</span>
                          <div className="relative w-full">
                            <div className="w-full bg-zinc-900 border border-zinc-800 rounded-xl pl-2.5 pr-3 py-1.5 text-xs font-bold tabular-nums text-zinc-100 flex items-center justify-between pointer-events-none">
                              <span>{state.hydrationReminder.endTime || '21:50'}</span>
                              <ChevronDown className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                            </div>
                            <input
                              type="time"
                              value={state.hydrationReminder.endTime}
                              onChange={(e) =>
                                setState((prev) => ({
                                  ...prev,
                                  hydrationReminder: {
                                    ...prev.hydrationReminder,
                                    endTime: e.target.value
                                  }
                                }))
                              }
                              style={{ colorScheme: 'dark' }}
                              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                            />
                          </div>
                        </div>
                      </div>

                      <div>
                        <span className="text-[10px] text-zinc-400 block mb-1">
                          Tempo entre lembretes
                        </span>
                        <div className="grid grid-cols-5 gap-1 mb-2">
                          {REMINDER_FIXED_INTERVALS.map((mins) => (
                            <button
                              key={mins}
                              type="button"
                              onClick={() =>
                                setState((prev) => ({
                                  ...prev,
                                  hydrationReminder: {
                                    ...prev.hydrationReminder,
                                    intervalMinutes: mins
                                  }
                                }))
                              }
                              className={'py-1.5 rounded-lg text-[11px] font-bold border tabular-nums ' + (
                                state.hydrationReminder.intervalMinutes === mins
                                  ? 'bg-sky-500 text-zinc-950 border-sky-400'
                                  : 'bg-zinc-900 text-zinc-400 border-zinc-800'
                              )}
                            >
                              {formatIntervalLabel(mins)}
                            </button>
                          ))}
                        </div>

                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            inputMode="numeric"
                            value={customIntervalDraft}
                            onChange={(e) => setCustomIntervalDraft(e.target.value)}
                            onBlur={(e) => saveCustomIntervalDraft(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                saveCustomIntervalDraft(e.currentTarget.value);
                                e.currentTarget.blur();
                              }
                            }}
                            placeholder="Min"
                            className="w-24 bg-zinc-900 border border-zinc-800 focus:border-sky-500 rounded-xl px-2.5 py-1.5 text-xs font-bold tabular-nums text-zinc-100 focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => saveCustomIntervalDraft(customIntervalDraft)}
                            className="px-3 py-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-sky-300 font-bold text-xs"
                          >
                            Salvar min
                          </button>
                        </div>
                      </div>
                    </>
                  ) : (
                    <div className="space-y-2.5">
                      <div className="flex items-center gap-2">
                        <div className="relative w-24 shrink-0">
                          <div className="w-full bg-zinc-900 border border-zinc-800 rounded-xl pl-2.5 pr-3 py-1.5 text-xs font-bold tabular-nums text-zinc-100 flex items-center justify-between pointer-events-none">
                            <span>{newReminderTime || '--:--'}</span>
                            <ChevronDown className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                          </div>
                          <input
                            type="time"
                            value={newReminderTime}
                            onChange={(e) => setNewReminderTime(e.target.value)}
                            style={{ colorScheme: 'dark' }}
                            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                          />
                        </div>
                        <button
                          type="button"
                          onClick={addCustomReminderTime}
                          className="px-3 py-1.5 rounded-xl bg-sky-500 text-zinc-950 font-bold text-xs"
                        >
                          + Horário
                        </button>
                      </div>

                      <div className="flex flex-wrap gap-1.5">
                        {(state.hydrationReminder.customTimes || []).map((tStr) => (
                          <span
                            key={tStr}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-zinc-900 border border-zinc-800 text-xs font-bold tabular-nums text-zinc-200"
                          >
                            <span>{tStr}</span>
                            <button
                              type="button"
                              onClick={() => removeCustomReminderTime(tStr)}
                              className="text-zinc-500 hover:text-rose-400"
                            >
                              ×
                            </button>
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </section>

            {(() => {
              const drinkTotals = todayLogs.reduce(
                (acc, item) => {
                  const m = estimateDrinkMetrics(item);
                  const lowerName = String(item.name || '').toLowerCase();
                  const isPureWater =
                    item.icon === 'water' ||
                    item.icon === 'bottle' ||
                    ((lowerName.includes('água') || lowerName.includes('agua')) &&
                      !lowerName.includes('coco') &&
                      !lowerName.includes('tônica') &&
                      !lowerName.includes('tonica'));
                  return {
                    pureWaterMl: acc.pureWaterMl + (isPureWater ? (Number(item.amountMl) || 0) : 0),
                    sugarG: acc.sugarG + m.sugarG,
                    caffeineMg: acc.caffeineMg + m.caffeineMg
                  };
                },
                { pureWaterMl: 0, sugarG: 0, caffeineMg: 0 }
              );

              const pureWaterCurrentLabel =
                drinkTotals.pureWaterMl === 0
                  ? `0 / ${formatVolumeLabel(state.waterGoal)}`
                  : `${formatVolumeLabel(drinkTotals.pureWaterMl)} / ${formatVolumeLabel(state.waterGoal)}`;
              const sugarTargetG = Math.max(25, Math.round((calorieGoalSafe * 0.05) / 4));
              const caffeineTargetMg = Math.min(400, Math.max(200, Math.round((parseFloat(state.profile.weight) || 69) * 5.5)));

              const drinkMetricRows = [
                {
                  id: 'pure_water',
                  label: 'Água pura',
                  currentLabel: pureWaterCurrentLabel,
                  pct: Math.min(100, Math.round((drinkTotals.pureWaterMl / Math.max(1, state.waterGoal)) * 100)),
                  barColor: '#38BDF8',
                  iconColor: 'text-sky-400',
                  IconComp: Droplets
                },
                {
                  id: 'sugar',
                  label: 'Açúcares',
                  currentLabel: `${Math.round(drinkTotals.sugarG)} / ${sugarTargetG} g`,
                  pct: Math.min(100, Math.round((drinkTotals.sugarG / Math.max(1, sugarTargetG)) * 100)),
                  barColor: '#F43F5E',
                  iconColor: 'text-rose-400',
                  IconComp: Cookie
                },
                {
                  id: 'caffeine',
                  label: 'Cafeína',
                  currentLabel: `${Math.round(drinkTotals.caffeineMg)} / ${caffeineTargetMg} mg`,
                  pct: Math.min(100, Math.round((drinkTotals.caffeineMg / Math.max(1, caffeineTargetMg)) * 100)),
                  barColor: '#F59E0B',
                  iconColor: 'text-amber-400',
                  IconComp: Coffee
                }
              ];

              return (
                <section className="bg-zinc-900/70 border border-zinc-800 rounded-3xl p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setState((prev) => ({
                          ...prev,
                          ringColorMode:
                            prev.ringColorMode === 'segments' ? 'lastDrink' : 'segments'
                        }))
                      }
                      className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-zinc-950 border border-zinc-800 text-zinc-300"
                    >
                      {state.ringColorMode === 'segments'
                        ? 'Anel: Cores das bebidas'
                        : 'Anel: Última bebida'}
                    </button>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          setState((prev) => ({
                            ...prev,
                            waterGoal: clampWaterGoal(prev.waterGoal - 250)
                          }))
                        }
                        className="w-7 h-7 rounded-lg bg-zinc-950 border border-zinc-800 flex items-center justify-center text-zinc-300"
                        title="Reduzir meta de água"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setState((prev) => ({
                            ...prev,
                            waterGoal: clampWaterGoal(prev.waterGoal + 250)
                          }))
                        }
                        className="w-7 h-7 rounded-lg bg-zinc-950 border border-zinc-800 flex items-center justify-center text-zinc-300"
                        title="Aumentar meta de água"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowCustomDrinkForm(!showCustomDrinkForm)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-sky-500 hover:bg-sky-400 text-zinc-950 font-extrabold text-[11px] transition active:scale-95"
                        title="Criar bebida personalizada"
                      >
                        <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                        <span>Bebida</span>
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center gap-3.5">
                    <div className="relative w-36 h-36 shrink-0 flex items-center justify-center">
                      <svg className="w-full h-full -rotate-90" viewBox="0 0 208 208">
                        <circle
                          cx="104"
                          cy="104"
                          r={ringRadius}
                          fill="none"
                          stroke="#18181B"
                          strokeWidth="14"
                        />

                        {state.ringColorMode === 'segments' ? (
                          ringSegments.map((seg) => (
                            <circle
                              key={seg.id}
                              cx="104"
                              cy="104"
                              r={ringRadius}
                              fill="none"
                              stroke={seg.color}
                              strokeWidth="14"
                              strokeLinecap="round"
                              strokeDasharray={seg.dashArray}
                              strokeDashoffset={seg.dashOffset}
                            />
                          ))
                        ) : (
                          <circle
                            cx="104"
                            cy="104"
                            r={ringRadius}
                            fill="none"
                            stroke={lastDrinkColor}
                            strokeWidth="14"
                            strokeLinecap="round"
                            strokeDasharray={(waterPercent / 100) * ringCircumference + ' ' + ringCircumference}
                          />
                        )}
                      </svg>

                      <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-2">
                        <Droplets className="w-4 h-4 text-sky-400 mb-0.5" />
                        <span className="text-xl font-extrabold tabular-nums text-zinc-100 leading-none">
                          {totalWaterMl}
                        </span>
                        <span className="text-[11px] font-semibold text-sky-300 mt-0.5 leading-none">
                          ml
                        </span>
                        <span className="text-[10px] text-zinc-400 mt-1 tabular-nums leading-none">
                          de {formatVolumeLabel(state.waterGoal)}
                        </span>
                      </div>
                    </div>

                    <div className="flex-1 min-w-0 pl-3 border-l border-zinc-800/80 space-y-2.5">
                      {drinkMetricRows.map((dm) => {
                        const IconEl = dm.IconComp;
                        return (
                          <div key={dm.id} className="space-y-1">
                            <div className="flex items-center justify-between gap-1 text-[11px] tabular-nums">
                              <span className="inline-flex items-center gap-1.5 font-semibold text-zinc-200 truncate">
                                <IconEl className={'w-3.5 h-3.5 shrink-0 ' + dm.iconColor} />
                                <span className="truncate">{dm.label}</span>
                              </span>
                              <span className="font-bold text-zinc-100 shrink-0">
                                {dm.currentLabel}
                              </span>
                            </div>
                            <div className="h-2 rounded-full bg-zinc-950 overflow-hidden">
                              <div
                                className="h-full rounded-full transition-all"
                                style={{ width: dm.pct + '%', backgroundColor: dm.barColor }}
                              />
                            </div>
                            <div className="text-right text-[10px] font-semibold text-zinc-400 tabular-nums leading-none">
                              {dm.pct}%
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </section>
              );
            })()}

            {showCustomDrinkForm && (
              <section className="bg-zinc-900 border border-zinc-800 rounded-3xl p-4 space-y-3.5">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-sm text-zinc-100 flex items-center gap-1.5">
                    <Palette className="w-4 h-4 text-sky-400" />
                    <span>Nova Bebida</span>
                  </h3>
                  <button
                    type="button"
                    onClick={() => setShowCustomDrinkForm(false)}
                    className="text-xs text-zinc-400"
                  >
                    Fechar
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    placeholder="Nome (ex: Café, Refri)"
                    maxLength={35} value={customDrinkName}
                    onChange={(e) => setCustomDrinkName(e.target.value)}
                    className="bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-zinc-100"
                  />
                  <div className="flex items-center bg-zinc-950 border border-zinc-800 focus-within:border-sky-500 rounded-xl px-3">
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={4} value={customDrinkMlDraft}
                      onChange={(e) => setCustomDrinkMlDraft(e.target.value)}
                      onBlur={(e) => {
                        const trimmed = e.target.value.trim();
                        if (!trimmed) {
                          setCustomDrinkMlDraft('200');
                          return;
                        }
                        const parsed = Math.round(parseFloat(trimmed.replace(',', '.')));
                        setCustomDrinkMlDraft(
                          String(clampRange(parsed, MIN_DRINK_ML, MAX_DRINK_ML, 200))
                        );
                      }}
                      className="w-full bg-transparent text-xs font-bold tabular-nums text-zinc-100 focus:outline-none"
                    />
                    <span className="text-[11px] text-zinc-400 ml-1">ml</span>
                  </div>
                </div>

                <div>
                  <span className="text-[11px] text-zinc-400 block mb-1.5">Ícone:</span>
                  <div className="grid grid-cols-4 md:grid-cols-8 gap-1.5">
                    {DRINK_ICONS.map((ic) => (
                      <button
                        key={ic.id}
                        type="button"
                        onClick={() => {
                          setCustomDrinkIcon(ic.id);
                          if (!customDrinkName.trim()) setCustomDrinkName(ic.label);
                        }}
                        className={'py-2 rounded-xl border flex flex-col items-center gap-1 text-[10px] font-medium ' + (
                          customDrinkIcon === ic.id
                            ? 'bg-zinc-800 border-sky-400 text-zinc-100'
                            : 'bg-zinc-950 border-zinc-800 text-zinc-400'
                        )}
                      >
                        <DrinkIcon iconId={ic.id} className="w-4 h-4" color={customDrinkColor} />
                        <span>{ic.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <span className="text-[11px] text-zinc-400 block mb-1.5">
                    Cor da bebida ({DRINK_COLOR_PALETTE.find((c) => c.hex === customDrinkColor)?.name || customDrinkColor}):
                  </span>
                  <div className="grid grid-cols-8 gap-1.5">
                    {DRINK_COLOR_PALETTE.map((item) => (
                      <button
                        key={item.hex}
                        type="button"
                        title={item.name}
                        onClick={() => setCustomDrinkColor(item.hex)}
                        className={'h-7 rounded-lg border-2 transition ' + (
                          customDrinkColor === item.hex
                            ? 'border-white scale-105'
                            : 'border-transparent opacity-85'
                        )}
                        style={{ backgroundColor: item.hex }}
                      />
                    ))}
                  </div>
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const created = createCustomDrinkPreset(customDrinkMlDraft);
                      consumeDrink(created);
                    }}
                    className="flex-1 py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-100 font-bold text-xs"
                  >
                    Salvar e beber agora
                  </button>
                  <button
                    type="button"
                    onClick={() => createCustomDrinkPreset(customDrinkMlDraft)}
                    className="px-4 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-zinc-950 font-bold text-xs"
                  >
                    Salvar atalho
                  </button>
                </div>
              </section>
            )}

            {editingPresetId && (
              <section className="bg-zinc-900 border border-sky-500/40 rounded-3xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-sm text-zinc-100">Editar bebida</h3>
                  <button
                    type="button"
                    onClick={() => setEditingPresetId(null)}
                    className="text-xs text-zinc-400"
                  >
                    Cancelar
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    maxLength={35} value={editPresetName}
                    onChange={(e) => setEditPresetName(e.target.value)}
                    placeholder="Nome"
                    className="bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-zinc-100"
                  />
                  <div className="flex items-center bg-zinc-950 border border-zinc-800 focus-within:border-sky-500 rounded-xl px-3">
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={4} value={editPresetMlDraft}
                      onChange={(e) => setEditPresetMlDraft(e.target.value)}
                      onBlur={(e) => {
                        const trimmed = e.target.value.trim();
                        if (!trimmed) return;
                        const parsed = Math.round(parseFloat(trimmed.replace(',', '.')));
                        setEditPresetMlDraft(
                          String(clampRange(parsed, MIN_DRINK_ML, MAX_DRINK_ML, MIN_DRINK_ML))
                        );
                      }}
                      className="w-full bg-transparent text-xs font-bold tabular-nums text-zinc-100 focus:outline-none"
                    />
                    <span className="text-[11px] text-zinc-400 ml-1">ml</span>
                  </div>
                </div>

                <div className="grid grid-cols-4 gap-1">
                  {[-100, -50, 50, 100].map((stepMl) => (
                    <button
                      key={stepMl}
                      type="button"
                      onClick={() =>
                        setEditPresetMlDraft((prev) => {
                          const base = Math.round(parseFloat(String(prev).replace(',', '.')));
                          const safeBase = Number.isFinite(base) ? base : 200;
                          return String(
                            clampRange(safeBase + stepMl, MIN_DRINK_ML, MAX_DRINK_ML, MIN_DRINK_ML)
                          );
                        })
                      }
                      className="py-1.5 rounded-lg bg-zinc-950 border border-zinc-800 text-[11px] font-bold tabular-nums text-zinc-300"
                    >
                      {stepMl > 0 ? `+${stepMl}` : stepMl} ml
                    </button>
                  ))}
                </div>

                <div>
                  <span className="text-[11px] text-zinc-400 block mb-1">Ícone:</span>
                  <div className="grid grid-cols-4 md:grid-cols-8 gap-1.5">
                    {DRINK_ICONS.map((ic) => (
                      <button
                        key={ic.id}
                        type="button"
                        onClick={() => setEditPresetIcon(ic.id)}
                        className={'py-2 rounded-xl border flex flex-col items-center gap-1 text-[10px] font-medium ' + (
                          editPresetIcon === ic.id
                            ? 'bg-zinc-800 border-sky-400 text-zinc-100'
                            : 'bg-zinc-950 border-zinc-800 text-zinc-400'
                        )}
                      >
                        <DrinkIcon iconId={ic.id} className="w-4 h-4" color={editPresetColor} />
                        <span>{ic.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <span className="text-[11px] text-zinc-400 block mb-1">Cor:</span>
                  <div className="grid grid-cols-8 gap-1.5">
                    {DRINK_COLOR_PALETTE.map((item) => (
                      <button
                        key={item.hex}
                        type="button"
                        title={item.name}
                        onClick={() => setEditPresetColor(item.hex)}
                        className={'h-7 rounded-lg border-2 transition ' + (
                          editPresetColor === item.hex
                            ? 'border-white scale-105'
                            : 'border-transparent opacity-85'
                        )}
                        style={{ backgroundColor: item.hex }}
                      />
                    ))}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => deletePreset(editingPresetId)}
                    className="px-3 py-2 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs font-semibold"
                  >
                    Excluir
                  </button>
                  <button
                    type="button"
                    onClick={() => saveEditedPreset(editingPresetId)}
                    className="flex-1 py-2 rounded-xl bg-sky-500 text-zinc-950 font-bold text-xs"
                  >
                    Salvar alterações
                  </button>
                </div>
              </section>
            )}

            <section className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-sm text-zinc-100">Adicionar bebida</h3>
                <button
                  type="button"
                  onClick={() => setOnlyFavorites(!onlyFavorites)}
                  className={'text-[11px] font-semibold px-2.5 py-1 rounded-full border flex items-center gap-1 ' + (
                    onlyFavorites
                      ? 'bg-rose-500/15 text-rose-300 border-rose-500/30'
                      : 'bg-zinc-900 text-zinc-400 border-zinc-800'
                  )}
                >
                  <Heart className={'w-3 h-3 ' + (onlyFavorites ? 'fill-rose-400 text-rose-400' : '')} />
                  <span>Favoritos</span>
                </button>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2.5">
                {visiblePresets.map((preset) => (
                  <div
                    key={preset.id}
                    className="bg-zinc-900/65 border border-zinc-800/80 rounded-2xl p-3.5 flex flex-col justify-between"
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <button
                        type="button"
                        onClick={() => toggleFavoritePreset(preset.id)}
                        className="text-zinc-500 hover:text-rose-400"
                        title="Favoritar"
                      >
                        <Heart
                          className={'w-4 h-4 ' + (
                            preset.favorite ? 'fill-rose-400 text-rose-400' : ''
                          )}
                        />
                      </button>

                      <span className="text-[10px] text-zinc-400 truncate max-w-[76px]">
                        {preset.name}
                      </span>

                      <button
                        type="button"
                        onClick={() => startEditingPreset(preset)}
                        className="text-zinc-500 hover:text-sky-400"
                        title="Editar bebida"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => consumeDrink(preset)}
                      className="flex flex-col items-center py-1 active:scale-95 transition"
                    >
                      <DrinkIcon
                        iconId={preset.icon}
                        className="w-7 h-7 mb-1.5"
                        color={preset.color}
                      />
                      <span className="text-sm font-bold tabular-nums text-zinc-100">
                        {formatVolumeLabel(preset.amountMl)}
                      </span>
                    </button>

                    <div className="flex items-center justify-between gap-1 mt-1.5 pt-1.5 border-t border-zinc-800/60">
                      <button
                        type="button"
                        onClick={() => adjustPresetAmountDirect(preset.id, -50)}
                        className="flex-1 py-0.5 rounded bg-zinc-950 hover:bg-zinc-800 text-[10px] font-bold tabular-nums text-zinc-400"
                      >
                        -50ml
                      </button>
                      <button
                        type="button"
                        onClick={() => adjustPresetAmountDirect(preset.id, 50)}
                        className="flex-1 py-0.5 rounded bg-zinc-950 hover:bg-zinc-800 text-[10px] font-bold tabular-nums text-zinc-300"
                      >
                        +50ml
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <section className="bg-zinc-900/60 border border-zinc-800/80 rounded-3xl p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-sm text-zinc-100">Ingestões de hoje</h3>
                <span className="text-[11px] text-zinc-400 tabular-nums">
                  {todayLogs.length} {todayLogs.length === 1 ? 'registro' : 'registros'}
                </span>
              </div>

              {todayLogs.length > 0 ? (
                <div className="space-y-2 max-h-48 overflow-y-auto">
                  {todayLogs.map((log) => (
                    <div
                      key={log.id}
                      className="bg-zinc-950/80 border border-zinc-800/70 rounded-2xl px-3.5 py-2.5 flex items-center justify-between"
                    >
                      <div className="flex items-center gap-2.5">
                        <span
                          className="w-3 h-3 rounded-full shrink-0"
                          style={{ backgroundColor: log.color }}
                        />
                        <DrinkIcon iconId={log.icon} className="w-4 h-4" color={log.color} />
                        <div>
                          <span className="text-xs font-semibold text-zinc-100 block">
                            {log.name} • {formatVolumeLabel(log.amountMl)}
                          </span>
                          <span className="text-[10px] text-zinc-500 tabular-nums">{log.time}</span>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => removeWaterLog(log.id)}
                        className="text-zinc-600 hover:text-rose-400 p-1"
                        title="Remover registro"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-zinc-500 py-2">
                  Nenhuma ingestão hoje. Toque em uma bebida acima para registrar.
                </p>
              )}
            </section>
          </>
              </div>
            )}
          </div>
        )}

        {activeTab === 'workout' && (
          <div className="space-y-5">
            {/* Seletor rápido no topo para alternar entre Treino e Histórico */}
            <section className="bg-zinc-900/80 border border-zinc-800 rounded-3xl p-3.5 space-y-3">
              <div className="grid grid-cols-2 gap-2 bg-zinc-950 p-1.5 rounded-2xl border border-zinc-800/80">
                <button
                  type="button"
                  onClick={() => setWorkoutSubTab('workout')}
                  className={'py-2.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition ' + (
                    workoutSubTab === 'workout'
                      ? 'bg-emerald-400 text-zinc-950 shadow-sm'
                      : 'text-zinc-400 hover:text-zinc-200'
                  )}
                >
                  <Dumbbell className="w-4 h-4" />
                  <span>Treino</span>
                </button>

                <button
                  type="button"
                  onClick={() => setWorkoutSubTab('history')}
                  className={'py-2.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition ' + (
                    workoutSubTab === 'history'
                      ? 'bg-violet-400 text-zinc-950 shadow-sm'
                      : 'text-zinc-400 hover:text-zinc-200'
                  )}
                >
                  <History className="w-4 h-4" />
                  <span>Histórico</span>
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2 text-[11px] tabular-nums">
                <button
                  type="button"
                  onClick={() => setWorkoutSubTab('workout')}
                  className={'px-3 py-2 rounded-xl border text-left transition ' + (
                    workoutSubTab === 'workout'
                      ? 'bg-emerald-500/10 border-emerald-500/35 text-emerald-200'
                      : 'bg-zinc-950/70 border-zinc-800/70 text-zinc-400'
                  )}
                >
                  <span className="block text-[10px] text-zinc-400">Ficha selecionada</span>
                  <strong className="font-bold text-zinc-100 truncate block">
                    {activeRoutine ? activeRoutine.name : 'Nenhum treino'}
                  </strong>
                </button>

                <button
                  type="button"
                  onClick={() => setWorkoutSubTab('history')}
                  className={'px-3 py-2 rounded-xl border text-left transition ' + (
                    workoutSubTab === 'history'
                      ? 'bg-violet-500/10 border-violet-500/35 text-violet-200'
                      : 'bg-zinc-950/70 border-zinc-800/70 text-zinc-400'
                  )}
                >
                  <span className="block text-[10px] text-zinc-400">Treinos concluídos</span>
                  <strong className="font-bold text-zinc-100">
                    {(state.workoutLogs || []).length} registrados
                  </strong>
                </button>
              </div>
            </section>

            {workoutSubTab === 'history' ? (
              <div className="space-y-4">
                {(state.workoutLogs || []).length >= 2 && (() => {
                  const logs = state.workoutLogs || [];
                  const targetLog = logs.find((l) => l.id === compareTargetLogId) || logs[0];
                  const fallbackBase =
                    logs.find((l) => l.id !== targetLog?.id && l.routineName === targetLog?.routineName) ||
                    logs.find((l) => l.id !== targetLog?.id) ||
                    logs[1];
                  const baseLog =
                    logs.find((l) => l.id === compareBaseLogId && l.id !== targetLog?.id) || fallbackBase;

                  const volDiff = (Number(targetLog?.totalVolumeKg) || 0) - (Number(baseLog?.totalVolumeKg) || 0);
                  const prDiff = (Number(targetLog?.prsCount) || 0) - (Number(baseLog?.prsCount) || 0);

                  const exerciseNamesSet = new Set();
                  (baseLog?.exerciseSummaries || []).forEach((e) => exerciseNamesSet.add(e.name));
                  (targetLog?.exerciseSummaries || []).forEach((e) => exerciseNamesSet.add(e.name));
                  const comparedExerciseNames = Array.from(exerciseNamesSet);

                  const formatSigned = (num, suffix = '') => {
                    if (num > 0) return `+${num}${suffix}`;
                    if (num < 0) return `${num}${suffix}`;
                    return `0${suffix}`;
                  };

                  return (
                    <div className="bg-zinc-900/75 border border-zinc-800 rounded-3xl p-4 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <SlidersHorizontal className="w-4 h-4 text-sky-400" />
                          <div>
                            <h3 className="text-xs font-bold text-zinc-100">Comparar treinos</h3>
                            <p className="text-[10px] text-zinc-400">
                              Evolução de carga, volume e duração entre sessões
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            if (!showWorkoutCompare && logs.length >= 2) {
                              const defaultTarget = logs[0];
                              const defaultBase =
                                logs.find((l) => l.id !== defaultTarget.id && l.routineName === defaultTarget.routineName) ||
                                logs[1];
                              setCompareTargetLogId(defaultTarget.id);
                              setCompareBaseLogId(defaultBase.id);
                            }
                            setShowWorkoutCompare((prev) => !prev);
                          }}
                          className={
                            'px-3 py-1.5 rounded-xl text-[11px] font-bold border transition ' +
                            (showWorkoutCompare
                              ? 'bg-sky-500/20 border-sky-500/40 text-sky-300'
                              : 'bg-zinc-950 border-zinc-800 text-zinc-300 hover:text-white')
                          }
                        >
                          {showWorkoutCompare ? 'Fechar' : 'Comparar'}
                        </button>
                      </div>

                      {showWorkoutCompare && targetLog && baseLog && (
                        <div className="space-y-3 pt-1 border-t border-zinc-800/80">
                          <div className="grid grid-cols-2 gap-2">
                            <div className="space-y-1">
                              <span className="text-[10px] font-semibold text-zinc-400 block">
                                Treino anterior (base)
                              </span>
                              <div className="relative flex items-center justify-between bg-zinc-950 border border-zinc-800 rounded-xl px-2.5 py-2 text-[11px] text-zinc-200">
                                <span className="truncate pr-1 font-semibold">
                                  #{baseLog.workoutNumber} • {baseLog.routineName}
                                </span>
                                <ChevronDown className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                                <select
                                  aria-label="Selecionar treino base"
                                  value={baseLog.id}
                                  onChange={(e) => setCompareBaseLogId(e.target.value)}
                                  className="opacity-0 absolute inset-0 w-full h-full cursor-pointer"
                                >
                                  {logs
                                    .filter((l) => l.id !== targetLog.id)
                                    .map((l) => (
                                      <option key={'cmp_base_' + l.id} value={l.id}>
                                        #{l.workoutNumber} - {l.routineName} ({l.totalVolumeKg} kg)
                                      </option>
                                    ))}
                                </select>
                              </div>
                            </div>

                            <div className="space-y-1">
                              <span className="text-[10px] font-semibold text-zinc-400 block">
                                Treino comparado
                              </span>
                              <div className="relative flex items-center justify-between bg-zinc-950 border border-zinc-800 rounded-xl px-2.5 py-2 text-[11px] text-zinc-200">
                                <span className="truncate pr-1 font-semibold">
                                  #{targetLog.workoutNumber} • {targetLog.routineName}
                                </span>
                                <ChevronDown className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                                <select
                                  aria-label="Selecionar treino comparado"
                                  value={targetLog.id}
                                  onChange={(e) => setCompareTargetLogId(e.target.value)}
                                  className="opacity-0 absolute inset-0 w-full h-full cursor-pointer"
                                >
                                  {logs
                                    .filter((l) => l.id !== baseLog.id)
                                    .map((l) => (
                                      <option key={'cmp_tgt_' + l.id} value={l.id}>
                                        #{l.workoutNumber} - {l.routineName} ({l.totalVolumeKg} kg)
                                      </option>
                                    ))}
                                </select>
                              </div>
                            </div>
                          </div>

                          <div className="grid grid-cols-3 gap-2 bg-zinc-950/90 border border-zinc-800/80 rounded-2xl p-2.5 text-xs tabular-nums">
                            <div>
                              <span className="text-[10px] text-zinc-400 block">Volume total</span>
                              <strong className="text-zinc-100 font-bold block">
                                {targetLog.totalVolumeKg} kg
                              </strong>
                              <span
                                className={
                                  'text-[10px] font-bold ' +
                                  (volDiff > 0
                                    ? 'text-emerald-400'
                                    : volDiff < 0
                                    ? 'text-rose-400'
                                    : 'text-zinc-500')
                                }
                              >
                                {formatSigned(volDiff, ' kg')}
                              </span>
                            </div>

                            <div>
                              <span className="text-[10px] text-zinc-400 block">Duração</span>
                              <strong className="text-zinc-100 font-bold block">
                                {formatDurationSummary(targetLog.elapsedSeconds)}
                              </strong>
                              <span className="text-[10px] font-semibold text-zinc-400">
                                vs {formatDurationSummary(baseLog.elapsedSeconds)}
                              </span>
                            </div>

                            <div>
                              <span className="text-[10px] text-zinc-400 block">Recordes</span>
                              <strong className="text-amber-300 font-bold block">
                                {targetLog.prsCount || 0} PRs
                              </strong>
                              <span
                                className={
                                  'text-[10px] font-bold ' +
                                  (prDiff > 0 ? 'text-emerald-400' : 'text-zinc-500')
                                }
                              >
                                {formatSigned(prDiff, ' PR')}
                              </span>
                            </div>
                          </div>

                          {comparedExerciseNames.length > 0 && (
                            <div className="space-y-1.5">
                              <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 block">
                                Comparativo por exercício
                              </span>
                              <div className="space-y-1.5">
                                {comparedExerciseNames.map((exName) => {
                                  const bEx = (baseLog.exerciseSummaries || []).find((e) => e.name === exName);
                                  const tEx = (targetLog.exerciseSummaries || []).find((e) => e.name === exName);
                                  return (
                                    <div
                                      key={'cmp_ex_' + exName}
                                      className="bg-zinc-950/75 border border-zinc-800/70 rounded-xl px-3 py-2 text-xs space-y-1"
                                    >
                                      <div className="flex items-center justify-between gap-2">
                                        <span className="font-semibold text-zinc-100 truncate">{exName}</span>
                                        {tEx?.isPR && (
                                          <span className="px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-300 text-[9px] font-extrabold shrink-0">
                                            PR
                                          </span>
                                        )}
                                      </div>
                                      <div className="grid grid-cols-2 gap-2 text-[11px] tabular-nums">
                                        <div className="text-zinc-400 truncate">
                                          <span className="text-zinc-500">#{baseLog.workoutNumber}: </span>
                                          <span>{bEx && bEx.wasDone ? `${bEx.setsCount}× (${bEx.bestSetLabel})` : '—'}</span>
                                        </div>
                                        <div className="text-zinc-200 font-semibold truncate text-right">
                                          <span className="text-zinc-500 font-normal">#{targetLog.workoutNumber}: </span>
                                          <span>{tEx && tEx.wasDone ? `${tEx.setsCount}× (${tEx.bestSetLabel})` : '—'}</span>
                                        </div>
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })()}

                {(state.workoutLogs || []).length > 0 ? (
                  (state.workoutLogs || []).map((log) => (
                    <div
                      key={log.id}
                      className="bg-zinc-900/70 border border-zinc-800 rounded-3xl p-4 space-y-3"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="px-2 py-0.5 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-[10px] font-extrabold tabular-nums">
                              Treino #{log.workoutNumber}
                            </span>
                            <h3 className="font-bold text-sm text-zinc-100">{log.routineName}</h3>
                          </div>
                          <p className="text-[11px] text-zinc-400 capitalize mt-1">{log.dateLabel}</p>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          {Number(log.prsCount) > 0 && (
                            <span className="px-2.5 py-1 rounded-xl bg-amber-500/15 border border-amber-500/35 text-amber-300 text-[11px] font-extrabold flex items-center gap-1">
                              <Trophy className="w-3.5 h-3.5" />
                              <span>{log.prsCount} PR{log.prsCount > 1 ? 's' : ''}</span>
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() => openWorkoutShareModal(log)}
                            title="Visualizar cartão animado e compartilhar treino"
                            className="px-2.5 py-1.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/35 text-emerald-300 text-[11px] font-bold flex items-center gap-1.5 transition active:scale-95"
                          >
                            <Share2 className="w-3.5 h-3.5" />
                            <span>Compartilhar</span>
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-3 gap-2 bg-zinc-950/80 border border-zinc-800/80 rounded-2xl p-2.5 text-xs tabular-nums">
                        <div>
                          <span className="text-[10px] text-zinc-400 block">Duração</span>
                          <strong className="text-zinc-100 font-bold">
                            {formatDurationSummary(log.elapsedSeconds)}
                          </strong>
                        </div>
                        <div>
                          <span className="text-[10px] text-zinc-400 block">Volume total</span>
                          <strong className="text-zinc-100 font-bold">{log.totalVolumeKg} kg</strong>
                        </div>
                        <div>
                          <span className="text-[10px] text-zinc-400 block">Recordes</span>
                          <strong className="text-amber-300 font-bold">{log.prsCount || 0} PRs</strong>
                        </div>
                      </div>

                      {Array.isArray(log.prDetails) && log.prDetails.length > 0 && (
                        <div className="bg-amber-500/10 border border-amber-500/30 rounded-2xl p-3 space-y-1">
                          <span className="text-[11px] font-bold text-amber-300 flex items-center gap-1.5">
                            <Trophy className="w-3.5 h-3.5" />
                            <span>PRs batidos neste treino:</span>
                          </span>
                          {log.prDetails.map((pr, idx) => (
                            <div key={idx} className="text-xs text-zinc-200 flex items-center justify-between">
                              <span>{pr.exerciseName}</span>
                              <strong className="text-amber-300 tabular-nums">{pr.bestSetLabel}</strong>
                            </div>
                          ))}
                        </div>
                      )}

                      {Array.isArray(log.exerciseSummaries) && log.exerciseSummaries.length > 0 && (
                        <div className="space-y-1.5 pt-1">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 block">
                            Resumo dos exercícios
                          </span>
                          {log.exerciseSummaries.map((exSum) => (
                            <div
                              key={exSum.id}
                              className="flex items-center justify-between gap-2 text-xs py-1 border-b border-zinc-800/60 last:border-b-0"
                            >
                              <span className={exSum.wasDone ? 'text-zinc-200 truncate' : 'text-zinc-500 line-through truncate'}>
                                {exSum.wasDone ? `${exSum.setsCount} × ` : '0 × '}
                                {exSum.name}
                              </span>
                              <span className={
                                'font-semibold tabular-nums shrink-0 ' +
                                (exSum.wasDone ? 'text-zinc-300' : 'text-rose-400 text-[11px]')
                              }>
                                {exSum.bestSetLabel}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}

                      {Array.isArray(log.skippedExercises) && log.skippedExercises.length > 0 && (
                        <div className="bg-rose-500/10 border border-rose-500/25 rounded-2xl p-2.5 text-[11px] text-rose-300">
                          <strong>Exercícios não feitos:</strong> {log.skippedExercises.join(', ')}
                        </div>
                      )}
                    </div>
                  ))
                ) : (
                  <div className="bg-zinc-900/60 border border-zinc-800 rounded-3xl p-6 text-center space-y-2">
                    <History className="w-7 h-7 text-zinc-500 mx-auto" />
                    <p className="text-sm font-bold text-zinc-200">Nenhum treino concluído ainda</p>
                    <p className="text-xs text-zinc-400">
                      Inicie um treino e toque em TERMINAR para registrar seu histórico, volume e PRs.
                    </p>
                  </div>
                )}
              </div>
            ) : (
              <>
            <section className="bg-zinc-900/80 border border-zinc-800 rounded-3xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center">
                    <Clock className="w-5 h-5 text-amber-400" />
                  </div>
                  <div>
                    <span className="text-[11px] text-zinc-400 block">Descanso</span>
                    <span className="text-2xl font-bold tabular-nums text-zinc-100">
                      {String(Math.floor(restSeconds / 60)).padStart(2, '0')}:
                      {String(restSeconds % 60).padStart(2, '0')}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setShowRestEditor(!showRestEditor)}
                    className="px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-xs font-semibold text-amber-300 whitespace-nowrap shrink-0 transition hover:border-zinc-700"
                  >
                    {showRestEditor ? 'Fechar' : 'Editar'}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      if (restSeconds === 0) {
                        setRestSeconds(restDuration);
                        setRestActive(true);
                      } else {
                        setRestActive((prev) => !prev);
                      }
                    }}
                    className={'px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition active:scale-95 ' + (
                      restActive
                        ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                        : 'bg-emerald-500 text-zinc-950'
                    )}
                  >
                    {restActive ? (
                      <>
                        <Pause className="w-4 h-4" />
                        <span>Pausar</span>
                      </>
                    ) : (
                      <>
                        <Play className="w-4 h-4" />
                        <span>Iniciar</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setRestActive(false);
                      setRestSeconds(restDuration);
                    }}
                    title="Resetar cronômetro"
                    className="p-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 transition active:scale-95"
                  >
                    <RotateCcw className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {state.restPresets.map((sec) => (
                  <button
                    key={sec}
                    type="button"
                    onClick={() => {
                      setRestDuration(sec);
                      setRestSeconds(sec);
                      setRestActive(true);
                      setState((prev) => ({ ...prev, restDefaultSeconds: sec }));
                    }}
                    className={'px-3 py-1.5 rounded-lg text-xs font-semibold tabular-nums border transition ' + (
                      restDuration === sec
                        ? 'bg-amber-500/15 text-amber-300 border-amber-500/40'
                        : 'bg-zinc-950 text-zinc-400 border-zinc-800 hover:text-zinc-200'
                    )}
                  >
                    {sec}s
                  </button>
                ))}
              </div>

              {showRestEditor && (
                <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-3 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold text-zinc-300">
                      Ajustar tempo atual (s)
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          const next = clampRange(restSeconds - 15, MIN_REST_SEC, MAX_REST_SEC, MIN_REST_SEC);
                          setRestSeconds(next);
                          setRestDuration(next);
                        }}
                        className="px-2.5 py-1 rounded-lg bg-zinc-900 border border-zinc-800 text-xs font-bold tabular-nums text-zinc-200"
                      >
                        -15s
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const next = clampRange(restSeconds + 15, MIN_REST_SEC, MAX_REST_SEC, MIN_REST_SEC);
                          setRestSeconds(next);
                          setRestDuration(next);
                        }}
                        className="px-2.5 py-1 rounded-lg bg-zinc-900 border border-zinc-800 text-xs font-bold tabular-nums text-zinc-200"
                      >
                        +15s
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={3} value={customRestSecDraft}
                      onChange={(e) => setCustomRestSecDraft(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          saveCustomRestDraft(e.currentTarget.value);
                          e.currentTarget.blur();
                        }
                      }}
                      className="w-24 bg-zinc-900 border border-zinc-800 focus:border-amber-500 rounded-xl px-3 py-1.5 text-xs font-bold tabular-nums text-zinc-100 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => saveCustomRestDraft(customRestSecDraft)}
                      className="px-3 py-1.5 rounded-xl bg-amber-500 text-zinc-950 font-bold text-xs"
                    >
                      + Salvar tempo
                    </button>
                  </div>

                  {state.restPresets.length > 1 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {state.restPresets.map((sec) => (
                        <span
                          key={sec}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-zinc-900 border border-zinc-800 text-[11px] tabular-nums text-zinc-300"
                        >
                          <span>{sec}s</span>
                          <button
                            type="button"
                            onClick={() => removeRestPreset(sec)}
                            className="text-zinc-500 hover:text-rose-400"
                          >
                            ×
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </section>

            <section className="bg-zinc-900/60 border border-zinc-800/80 rounded-3xl p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <Layers className="w-4 h-4 text-violet-400 shrink-0" />
                  <h2 className="font-bold text-sm text-zinc-100 whitespace-nowrap">Treinos</h2>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setShowExerciseManagerModal(true)}
                    className="px-2.5 py-1.5 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 text-emerald-300 text-xs font-semibold flex items-center gap-1 whitespace-nowrap shrink-0 transition"
                  >
                    <Dumbbell className="w-3.5 h-3.5 shrink-0" />
                    <span>Exercícios</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowNewRoutineModal(!showNewRoutineModal)}
                    className="px-3 py-1.5 rounded-xl bg-violet-500/15 hover:bg-violet-500/25 border border-violet-500/30 text-violet-300 text-xs font-semibold flex items-center gap-1 whitespace-nowrap shrink-0 transition"
                  >
                    <span>Novo treino</span>
                  </button>
                </div>
              </div>

              {state.routines.length > 0 ? (
                <div className="flex gap-2 overflow-x-auto pb-1">
                  {state.routines.map((routine) => {
                    const selected = routine.id === activeRoutine?.id;
                    return (
                      <button
                        key={routine.id}
                        onClick={() =>
                          setState((prev) => ({ ...prev, selectedRoutineId: routine.id }))
                        }
                        className={'px-3.5 py-2 rounded-2xl text-xs font-bold whitespace-nowrap border transition ' + (
                          selected
                            ? 'bg-emerald-500 text-zinc-950 border-emerald-400'
                            : 'bg-zinc-950 text-zinc-300 border-zinc-800 hover:border-zinc-700'
                        )}
                      >
                        {routine.name}
                      </button>
                    );
                  })}
                </div>
              ) : (
                <p className="text-xs text-zinc-500">
                  Nenhum treino criado ainda. Toque em "Novo treino" para montar o seu.
                </p>
              )}

              {showNewRoutineModal && (
                <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-3.5 space-y-3">
                  <input
                    type="text"
                    placeholder="Nome do treino completo"
                    maxLength={30} value={newRoutineName}
                    onChange={(e) => setNewRoutineName(e.target.value)}
                    className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-zinc-100"
                  />
                  <input
                    type="text"
                    placeholder="Foco / observação (opcional)"
                    maxLength={40} value={newRoutineFocus}
                    onChange={(e) => setNewRoutineFocus(e.target.value)}
                    className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-zinc-100"
                  />

                  <div className="bg-zinc-900/70 border border-zinc-800/80 rounded-xl p-2.5 space-y-2 overflow-hidden">
                    <span className="text-[11px] text-zinc-400 block">Criar exercício:</span>
                    <div className="space-y-1.5">
                      <input
                        type="text"
                        placeholder="Nome do exercício"
                        maxLength={35} value={createExName}
                        onChange={(e) => setCreateExName(e.target.value)}
                        className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-2.5 py-1.5 text-xs text-zinc-100"
                      />
                      <div className="relative w-full flex items-center justify-between bg-zinc-950 border border-zinc-800 focus-within:border-emerald-500/50 rounded-lg px-2.5 py-1.5 text-xs text-zinc-100">
                        <span className={'truncate pr-2 ' + ((createExMuscleCustomMode || createExMuscle) ? 'text-zinc-100 font-medium' : 'text-zinc-400')}>
                          {createExMuscleCustomMode ? 'Personalizar' : (createExMuscle || 'Selecionar grupo muscular')}
                        </span>
                        <ChevronDown className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                        <select
                          aria-label="Selecionar grupamento muscular"
                          value={createExMuscleCustomMode ? '__custom__' : createExMuscle}
                          onChange={(e) => {
                            const val = e.target.value;
                            if (val === '__custom__') {
                              setCreateExMuscleCustomMode(true);
                              setCreateExMuscle('');
                            } else {
                              setCreateExMuscleCustomMode(false);
                              setCreateExMuscle(val);
                            }
                          }}
                          className="opacity-0 absolute inset-0 w-full h-full cursor-pointer"
                        >
                          <option value="" disabled hidden>Selecionar grupo muscular</option>
                          {getAvailableMuscleGroups().map((grp) => (
                            <option key={'nr_grp_' + grp} value={grp}>{grp}</option>
                          ))}
                          <option value="__custom__">Personalizar</option>
                        </select>
                      </div>
                    </div>
                    {createExMuscleCustomMode && (
                      <input
                        type="text"
                        placeholder="Digite o grupo ou região específica"
                        maxLength={25}
                        value={createExMuscle}
                        onChange={(e) => setCreateExMuscle(e.target.value)}
                        className="w-full bg-zinc-950 border border-emerald-500/40 rounded-lg px-2.5 py-1.5 text-xs text-zinc-100 placeholder:text-zinc-500 focus:outline-none"
                      />
                    )}
                    <div className="flex gap-1.5 items-center">
                      <input
                        type="number"
                        min="0" max="999.9" value={createExWeight}
                        onChange={(e) => setCreateExWeight(e.target.value)}
                        className="w-16 bg-zinc-950 border border-zinc-800 rounded-lg px-2 py-1 text-xs text-center text-zinc-100"
                      />
                      <span className="text-[10px] text-zinc-500">kg</span>
                      <input
                        type="number"
                        min="1" max="999" value={createExReps}
                        onChange={(e) => setCreateExReps(e.target.value)}
                        className="w-16 bg-zinc-950 border border-zinc-800 rounded-lg px-2 py-1 text-xs text-center text-zinc-100"
                      />
                      <span className="text-[10px] text-zinc-500">reps</span>
                      <button
                        type="button"
                        onClick={createSavedExercise}
                        className="ml-auto px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-emerald-400 font-bold text-xs"
                      >
                        + Criar
                      </button>
                    </div>
                  </div>

                  <div>
                    <span className="text-[11px] text-zinc-400 block mb-1.5">
                      Selecione os exercícios desse treino:
                    </span>
                    {state.userExercises.length > 0 ? (
                      <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto">
                        {state.userExercises.map((item) => {
                          const checked = selectedUserExerciseIds.includes(item.id);
                          return (
                            <div
                              key={item.id}
                              className={'inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-medium border transition ' + (
                                checked
                                  ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                                  : 'bg-zinc-900 text-zinc-400 border-zinc-800'
                              )}
                            >
                              <button
                                type="button"
                                onClick={() =>
                                  setSelectedUserExerciseIds((prev) =>
                                    prev.includes(item.id)
                                      ? prev.filter((x) => x !== item.id)
                                      : [...prev, item.id]
                                  )
                                }
                              >
                                {item.name}
                              </button>
                              <button
                                type="button"
                                onClick={() => deleteSavedExercise(item.id)}
                                className="text-zinc-500 hover:text-rose-400 ml-0.5"
                              >
                                ×
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <p className="text-[11px] text-zinc-500">
                        Nenhum exercício criado ainda. Crie acima para selecionar.
                      </p>
                    )}
                  </div>

                  <button
                    onClick={createCompleteWorkoutRoutine}
                    className="w-full py-2.5 rounded-xl bg-emerald-500 text-zinc-950 font-bold text-xs"
                  >
                    Salvar treino
                  </button>
                </div>
              )}
            </section>

            {activeRoutine && (
              <>
                <button
                  type="button"
                  onClick={() => startActiveWorkoutSession(activeRoutine)}
                  className="w-full py-3.5 px-4 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-extrabold text-sm flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/15 transition active:scale-[0.99]"
                >
                  <Play className="w-4 h-4 fill-zinc-950" />
                  <span>
                    {activeSession && activeSession.routineId === activeRoutine.id
                      ? 'Voltar ao Treino Ativo (' + formatDurationCompact(activeSession.elapsedSeconds) + ')'
                      : 'Iniciar Treino (' + activeRoutine.name + ')'}
                  </span>
                </button>

                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-bold text-base text-zinc-100">{activeRoutine.name}</h3>
                    {activeRoutine.focus && (
                      <p className="text-xs text-zinc-400">
                        {activeRoutine.focus}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 flex-wrap justify-end">
                    <button
                      type="button"
                      onClick={() => openEditRoutineTemplate(activeRoutine)}
                      title="Editar template da ficha"
                      className="px-2.5 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-200 text-xs font-semibold flex items-center gap-1 transition"
                    >
                      <Pencil className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Editar</span>
                    </button>
                    <button
                      onClick={() => setShowExercisePicker(!showExercisePicker)}
                      className="px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-emerald-400 text-xs font-semibold flex items-center gap-1"
                    >
                      <span>Exercícios</span>
                    </button>
                    <button
                      onClick={() => deleteRoutine(activeRoutine.id)}
                      title="Excluir treino"
                      className="p-2 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-500 hover:text-rose-400"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {showExercisePicker && (
                  <div className="bg-zinc-900 border border-zinc-800 rounded-3xl p-4 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-zinc-200">
                        Seus exercícios criados:
                      </span>
                      <button
                        type="button"
                        onClick={() => setShowExerciseManagerModal(true)}
                        className="text-[11px] font-semibold text-emerald-400 hover:text-emerald-300"
                      >
                        Gerenciar banco ({state.userExercises.length})
                      </button>
                    </div>
                    {state.userExercises.length > 0 ? (
                      <div className="flex flex-wrap gap-1.5 max-h-40 overflow-y-auto">
                        {state.userExercises.map((item) => (
                          <div
                            key={item.id}
                            className="inline-flex items-center rounded-xl bg-zinc-950 border border-zinc-800 overflow-hidden"
                          >
                            <button
                              type="button"
                              onClick={() => addSavedExerciseToActiveRoutine(item)}
                              className="px-2.5 py-1.5 hover:bg-emerald-500/15 text-[11px] text-zinc-200 font-medium transition"
                            >
                              + {item.name}
                            </button>
                            <button
                              type="button"
                              onClick={() => deleteSavedExercise(item.id)}
                              title={`Apagar ${item.name}`}
                              className="px-2 py-1.5 text-zinc-500 hover:text-rose-400 hover:bg-rose-500/10 border-l border-zinc-800/80 transition"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-[11px] text-zinc-500">
                        Nenhum exercício salvo ainda. Adicione um novo abaixo:
                      </p>
                    )}

                    <div className="pt-2 border-t border-zinc-800/80 space-y-2">
                      <span className="text-[11px] text-zinc-400 block">
                        Novo exercício neste treino:
                      </span>
                      <div className="space-y-2">
                        <input
                          type="text"
                          placeholder="Nome do exercício"
                          maxLength={35} value={customExName}
                          onChange={(e) => setCustomExName(e.target.value)}
                          className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-zinc-100"
                        />
                        <div className="relative w-full flex items-center justify-between bg-zinc-950 border border-zinc-800 focus-within:border-emerald-500/50 rounded-xl px-3 py-2 text-xs text-zinc-100">
                          <span className={'truncate pr-2 ' + ((customExMuscleCustomMode || customExMuscle) ? 'text-zinc-100 font-medium' : 'text-zinc-400')}>
                            {customExMuscleCustomMode ? 'Personalizar' : (customExMuscle || 'Selecionar grupo muscular')}
                          </span>
                          <ChevronDown className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                          <select
                            aria-label="Selecionar grupamento muscular"
                            value={customExMuscleCustomMode ? '__custom__' : customExMuscle}
                            onChange={(e) => {
                              const val = e.target.value;
                              if (val === '__custom__') {
                                setCustomExMuscleCustomMode(true);
                                setCustomExMuscle('');
                              } else {
                                setCustomExMuscleCustomMode(false);
                                setCustomExMuscle(val);
                              }
                            }}
                            className="opacity-0 absolute inset-0 w-full h-full cursor-pointer"
                          >
                            <option value="" disabled hidden>Selecionar grupo muscular</option>
                            {getAvailableMuscleGroups().map((grp) => (
                              <option key={'cust_grp_' + grp} value={grp}>{grp}</option>
                            ))}
                            <option value="__custom__">Personalizar</option>
                          </select>
                        </div>
                      </div>
                      {customExMuscleCustomMode && (
                        <input
                          type="text"
                          placeholder="Digite o grupo ou região específica"
                          maxLength={25}
                          value={customExMuscle}
                          onChange={(e) => setCustomExMuscle(e.target.value)}
                          className="w-full bg-zinc-950 border border-emerald-500/40 rounded-xl px-3 py-2 text-xs text-zinc-100 placeholder:text-zinc-500 focus:outline-none"
                        />
                      )}
                      <div className="flex gap-2 items-center">
                        <input
                          type="number"
                          min="0" max="999.9" value={customExWeight}
                          onChange={(e) => setCustomExWeight(e.target.value)}
                          className="w-20 bg-zinc-950 border border-zinc-800 rounded-xl px-2.5 py-1.5 text-xs text-center text-zinc-100"
                        />
                        <span className="text-[11px] text-zinc-400">kg</span>
                        <input
                          type="number"
                          min="1" max="999" value={customExReps}
                          onChange={(e) => setCustomExReps(e.target.value)}
                          className="w-20 bg-zinc-950 border border-zinc-800 rounded-xl px-2.5 py-1.5 text-xs text-center text-zinc-100"
                        />
                        <span className="text-[11px] text-zinc-400">reps</span>
                        <button
                          onClick={addCustomExerciseToActiveRoutine}
                          className="ml-auto px-3.5 py-1.5 rounded-xl bg-emerald-500 text-zinc-950 font-bold text-xs"
                        >
                          Adicionar
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                <div className="bg-zinc-900/60 border border-zinc-800/80 rounded-3xl p-4 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                      Exercícios da ficha ({(activeRoutine.exercises || []).length})
                    </span>
                    {(activeRoutine.exercises || []).length > 0 && (
                      <button
                        type="button"
                        onClick={() => openEditRoutineTemplate(activeRoutine)}
                        className="text-xs font-bold text-emerald-400 hover:text-emerald-300"
                      >
                        Ajustar séries
                      </button>
                    )}
                  </div>

                  {(activeRoutine.exercises || []).length > 0 ? (
                    <div className="divide-y divide-zinc-800/70">
                      {activeRoutine.exercises.map((ex, idx) => {
                        const setsArr = Array.isArray(ex.sets) ? ex.sets : [];
                        const svCount = setsArr.filter((s) => s.type !== 'AQ').length;
                        const aqCount = setsArr.length - svCount;
                        const topSet = setsArr.reduce((best, s) => {
                          const w = Number(s.weight) || 0;
                          return w > (Number(best?.weight) || 0) ? s : best;
                        }, setsArr[0]);
                        return (
                          <div
                            key={ex.id}
                            className="py-2.5 first:pt-1 last:pb-1 flex items-center justify-between gap-2.5"
                          >
                            <div className="min-w-0">
                              <span className="text-[10px] font-semibold uppercase tracking-wider text-violet-400 block">
                                {idx + 1}. {ex.muscle || 'Geral'}
                              </span>
                              <p className="text-xs font-bold text-zinc-100 truncate">
                                {ex.name}
                              </p>
                            </div>

                            <div className="text-right shrink-0 tabular-nums">
                              <span className="text-[11px] font-bold text-zinc-200 block">
                                {svCount > 0 ? `${svCount} SV` : `${setsArr.length} séries`}
                                {aqCount > 0 ? ` • ${aqCount} AQ` : ''}
                              </span>
                              {topSet && (
                                <span className="text-[10px] text-zinc-400 block">
                                  {Number(topSet.weight) || 0} kg × {Number(topSet.reps) || 0}
                                </span>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="text-xs text-zinc-500 py-2">
                      Nenhum exercício nesta ficha. Toque em Exercícios para adicionar.
                    </p>
                  )}
                </div>

              </>
            )}
              </>
            )}
          </div>
        )}

        {activeTab === 'alarms' && (
          <>
            <div className="grid grid-cols-3 gap-1.5 p-1 bg-zinc-900/90 border border-zinc-800 rounded-2xl">
              {[
                { id: 'alarms', label: 'Alarmes' },
                { id: 'stopwatch', label: 'Cronômetro' },
                { id: 'timer', label: 'Temporizador' }
              ].map((tabItem) => (
                <button
                  key={tabItem.id}
                  type="button"
                  onClick={() => setAlarmSubTab(tabItem.id)}
                  className={'py-2 rounded-xl text-xs font-bold transition ' + (
                    alarmSubTab === tabItem.id
                      ? 'bg-emerald-500 text-zinc-950'
                      : 'text-zinc-400 hover:text-zinc-200'
                  )}
                >
                  {tabItem.label}
                </button>
              ))}
            </div>

            {alarmSubTab === 'stopwatch' && (() => {
              const totalMs = Math.max(0, swElapsedMs);
              const mins = Math.floor(totalMs / 60000);
              const secs = Math.floor((totalMs % 60000) / 1000);
              const centis = Math.floor((totalMs % 1000) / 10);
              const fmtSw =
                String(mins).padStart(2, '0') +
                ':' +
                String(secs).padStart(2, '0') +
                '.' +
                String(centis).padStart(2, '0');

              return (
                <section className="bg-zinc-900/70 border border-zinc-800 rounded-3xl p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Clock className="w-4 h-4 text-emerald-400" />
                      <h2 className="font-semibold text-sm text-zinc-100">Cronômetro</h2>
                    </div>
                    <span className="text-[11px] text-zinc-400">
                      {swLaps.length > 0 ? `${swLaps.length} volta(s)` : 'Precisão contínua'}
                    </span>
                  </div>

                  <div className="bg-zinc-950 border border-zinc-800/80 rounded-2xl py-7 px-4 text-center">
                    <span className="text-4xl font-extrabold tabular-nums tracking-tight text-zinc-100">
                      {fmtSw}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        if (swRunning) {
                          const curElapsed = Date.now() - swStartedAt;
                          setSwElapsedMs(curElapsed);
                          setSwRunning(false);
                          setSwStartedAt(null);
                          syncStopwatchSystemNotification(false, curElapsed);
                        } else {
                          setSwStartedAt(Date.now() - swElapsedMs);
                          setSwRunning(true);
                          syncStopwatchSystemNotification(true, swElapsedMs);
                        }
                      }}
                      className={'py-3 rounded-2xl font-extrabold text-xs flex items-center justify-center gap-1.5 transition active:scale-95 ' + (
                        swRunning
                          ? 'bg-amber-500 text-zinc-950'
                          : 'bg-emerald-500 text-zinc-950'
                      )}
                    >
                      {swRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                      <span>{swRunning ? 'Pausar' : swElapsedMs > 0 ? 'Retomar' : 'Iniciar'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        if (swRunning) {
                          const prevTotal = swLaps.length > 0 ? swLaps[0].totalMs : 0;
                          setSwLaps((prev) => [
                            {
                              id: Date.now(),
                              index: prev.length + 1,
                              lapMs: Math.max(0, totalMs - prevTotal),
                              totalMs
                            },
                            ...prev
                          ]);
                        } else {
                          setSwRunning(false);
                          setSwStartedAt(null);
                          setSwElapsedMs(0);
                          setSwLaps([]);
                          syncStopwatchSystemNotification(false, 0);
                        }
                      }}
                      className="py-3 rounded-2xl bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 text-zinc-200 font-bold text-xs flex items-center justify-center gap-1.5 transition active:scale-95"
                    >
                      {swRunning ? <Bookmark className="w-4 h-4 text-emerald-400" /> : <RotateCcw className="w-4 h-4 text-zinc-400" />}
                      <span>{swRunning ? 'Marcar volta' : 'Zerar'}</span>
                    </button>
                  </div>

                  {swLaps.length > 0 && (
                    <div className="space-y-1.5 max-h-56 overflow-y-auto pt-1">
                      {swLaps.map((lap) => {
                        const lMin = Math.floor(lap.lapMs / 60000);
                        const lSec = Math.floor((lap.lapMs % 60000) / 1000);
                        const lCen = Math.floor((lap.lapMs % 1000) / 10);
                        const tMin = Math.floor(lap.totalMs / 60000);
                        const tSec = Math.floor((lap.totalMs % 60000) / 1000);
                        const tCen = Math.floor((lap.totalMs % 1000) / 10);
                        return (
                          <div
                            key={lap.id}
                            className="flex items-center justify-between px-3 py-2 rounded-xl bg-zinc-950/90 border border-zinc-800/80 text-xs tabular-nums"
                          >
                            <span className="font-bold text-zinc-400">Volta {lap.index}</span>
                            <span className="font-semibold text-emerald-300">
                              +{String(lMin).padStart(2, '0')}:{String(lSec).padStart(2, '0')}.{String(lCen).padStart(2, '0')}
                            </span>
                            <span className="font-bold text-zinc-100">
                              {String(tMin).padStart(2, '0')}:{String(tSec).padStart(2, '0')}.{String(tCen).padStart(2, '0')}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </section>
              );
            })()}

            {alarmSubTab === 'timer' && (() => {
              const totalMs = Math.max(0, cdRemainingMs);
              const totalSec = Math.ceil(totalMs / 1000);
              const mins = Math.floor(totalSec / 60);
              const secs = totalSec % 60;
              const fmtCd = String(mins).padStart(2, '0') + ':' + String(secs).padStart(2, '0');
              const pctLeft = cdDurationSec > 0 ? Math.min(100, Math.max(0, Math.round((totalMs / (cdDurationSec * 1000)) * 100))) : 0;

              const applyTimerSeconds = (secVal) => {
                const clamped = Math.max(5, Math.min(7200, Math.round(secVal)));
                try {
                  localStorage.setItem('apexpulse_cd_duration_sec', String(clamped));
                } catch {}
                setCdRunning(false);
                setCdEndsAt(null);
                setCdDurationSec(clamped);
                setCdRemainingMs(clamped * 1000);
                syncCountdownSystemNotifications(false, null, clamped * 1000, clamped);
                setCdCustomMin(String(Math.floor(clamped / 60)));
                setCdCustomSec(String(clamped % 60));
              };

              return (
                <section className="bg-zinc-900/70 border border-zinc-800 rounded-3xl p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <AlarmClock className="w-4 h-4 text-emerald-400" />
                      <h2 className="font-semibold text-sm text-zinc-100">Temporizador</h2>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setCdSoundEnabled((prev) => {
                          const next = !prev;
                          try {
                            localStorage.setItem('apexpulse_cd_sound_enabled', String(next));
                          } catch {}
                          if (next) {
                            getOrUnlockFxAudioCtx();
                          }
                          return next;
                        });
                      }}
                      title={cdSoundEnabled ? 'Som do temporizador ativado (toque para silenciar)' : 'Som do temporizador desativado (toque para ativar)'}
                      aria-label={cdSoundEnabled ? 'Desativar som do temporizador' : 'Ativar som do temporizador'}
                      className={
                        'p-2 rounded-xl border transition ' +
                        (cdSoundEnabled
                          ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300'
                          : 'bg-zinc-950 border-zinc-800 text-zinc-500 hover:text-zinc-300')
                      }
                    >
                      {cdSoundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
                    </button>
                  </div>

                  <div className="bg-zinc-950 border border-zinc-800/80 rounded-2xl py-6 px-4 text-center space-y-3">
                    <span className="block text-4xl font-extrabold tabular-nums tracking-tight text-zinc-100">
                      {fmtCd}
                    </span>
                    <div className="h-2 rounded-full bg-zinc-900 overflow-hidden max-w-xs mx-auto">
                      <div
                        className="h-full rounded-full bg-emerald-500 transition-all"
                        style={{ width: pctLeft + '%' }}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-5 gap-1.5">
                    {[
                      { label: '1 min', sec: 60 },
                      { label: '3 min', sec: 180 },
                      { label: '5 min', sec: 300 },
                      { label: '10 min', sec: 600 },
                      { label: '15 min', sec: 900 }
                    ].map((preset) => (
                      <button
                        key={preset.sec}
                        type="button"
                        onClick={() => applyTimerSeconds(preset.sec)}
                        className={'py-2 rounded-xl text-[11px] font-bold border transition ' + (
                          cdDurationSec === preset.sec && !cdRunning
                            ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                            : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-zinc-200'
                        )}
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center gap-2">
                    <div className="flex items-center bg-zinc-950 border border-zinc-800 rounded-xl px-2.5 py-1.5 flex-1">
                      <input
                        type="text"
                        inputMode="numeric"
                        value={cdCustomMin}
                        onChange={(e) => setCdCustomMin(e.target.value)}
                        className="w-full min-w-0 bg-transparent text-xs font-bold tabular-nums text-zinc-100 focus:outline-none"
                      />
                      <span className="text-[11px] text-zinc-400 ml-1">min</span>
                    </div>
                    <div className="flex items-center bg-zinc-950 border border-zinc-800 rounded-xl px-2.5 py-1.5 flex-1">
                      <input
                        type="text"
                        inputMode="numeric"
                        value={cdCustomSec}
                        onChange={(e) => setCdCustomSec(e.target.value)}
                        className="w-full min-w-0 bg-transparent text-xs font-bold tabular-nums text-zinc-100 focus:outline-none"
                      />
                      <span className="text-[11px] text-zinc-400 ml-1">seg</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const m = Math.max(0, parseInt(cdCustomMin, 10) || 0);
                        const s = Math.max(0, parseInt(cdCustomSec, 10) || 0);
                        applyTimerSeconds(m * 60 + s);
                      }}
                      className="px-3 py-2 rounded-xl bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 text-xs font-bold text-emerald-300 transition shrink-0"
                    >
                      Definir
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => {
                                if (cdRunning) {
                          const pausedRem = Math.max(0, cdEndsAt - Date.now());
                          setCdRemainingMs(pausedRem);
                          setCdRunning(false);
                          setCdEndsAt(null);
                          syncCountdownSystemNotifications(false, null, pausedRem, cdDurationSec);
                        } else {
                          getOrUnlockFxAudioCtx();
                          const startFrom = cdRemainingMs > 0 ? cdRemainingMs : cdDurationSec * 1000;
                          const targetEnd = Date.now() + startFrom;
                          setCdRemainingMs(startFrom);
                          setCdEndsAt(targetEnd);
                          setCdRunning(true);
                          syncCountdownSystemNotifications(true, targetEnd, startFrom, cdDurationSec);
                        }
                      }}
                      className={'py-3 rounded-2xl font-extrabold text-xs flex items-center justify-center gap-1.5 transition active:scale-95 ' + (
                        cdRunning
                          ? 'bg-amber-500 text-zinc-950'
                          : 'bg-emerald-500 text-zinc-950'
                      )}
                    >
                      {cdRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                      <span>{cdRunning ? 'Pausar' : cdRemainingMs < cdDurationSec * 1000 && cdRemainingMs > 0 ? 'Retomar' : 'Iniciar'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setCdRunning(false);
                        setCdEndsAt(null);
                        setCdRemainingMs(cdDurationSec * 1000);
                        syncCountdownSystemNotifications(false, null, cdDurationSec * 1000, cdDurationSec);
                      }}
                      className="py-3 rounded-2xl bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 text-zinc-200 font-bold text-xs flex items-center justify-center gap-1.5 transition active:scale-95"
                    >
                      <RotateCcw className="w-4 h-4 text-zinc-400" />
                      <span>Reiniciar</span>
                    </button>
                  </div>
                </section>
              );
            })()}

            {alarmSubTab === 'alarms' && (
              <>
            <section className="bg-zinc-900/70 border border-zinc-800 rounded-3xl p-5">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-emerald-400" />
                  <h2 className="font-semibold text-sm text-zinc-100">Ciclo Semanal Ativo</h2>
                </div>
                <span className="text-[11px] text-zinc-400">Alterna a cada semana</span>
              </div>

              <div className="grid grid-cols-2 gap-2 p-1 bg-zinc-950 rounded-2xl border border-zinc-800/80">
                {['A', 'B'].map((wk) => (
                  <button
                    key={wk}
                    onClick={() =>
                      setState((prev) => ({ ...prev, currentRotationWeek: wk }))
                    }
                    className={'py-2.5 rounded-xl text-xs font-bold transition ' + (
                      state.currentRotationWeek === wk
                        ? 'bg-emerald-500 text-zinc-950'
                        : 'text-zinc-400 hover:text-zinc-200'
                    )}
                  >
                    Semana {wk}
                  </button>
                ))}
              </div>
            </section>

            {renderRedConflictCard(redConflictCard, () => setRedConflictCard(null))}

            <div className="flex items-center justify-between">
              <h3 className="font-bold text-base text-zinc-100">Alarmes</h3>
              <button
                type="button"
                onClick={() => setShowAddAlarm(!showAddAlarm)}
                className={'px-3 py-2 rounded-xl border text-xs font-semibold flex items-center gap-1 transition ' + (
                  showAddAlarm
                    ? 'bg-zinc-900/80 border-zinc-700 text-zinc-300'
                    : 'bg-zinc-900 border-zinc-800 text-emerald-400'
                )}
              >
                <span>{showAddAlarm ? 'Ocultar' : 'Novo Alarme'}</span>
              </button>
            </div>

            {showAddAlarm && (
              <div className="bg-zinc-900 border border-zinc-800 rounded-3xl p-4 space-y-4">
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Nome (opcional)"
                    maxLength={30} value={newAlarmLabel}
                    onChange={(e) => setNewAlarmLabel(e.target.value)}
                    className="flex-1 bg-zinc-950 border border-zinc-800 rounded-xl px-3.5 py-2.5 text-xs text-zinc-100"
                  />
                  <div className="relative w-28 shrink-0">
                    <div className="w-full bg-zinc-950 border border-zinc-800 rounded-xl pl-3 pr-3 py-2 text-sm font-bold tabular-nums text-zinc-100 flex items-center justify-between pointer-events-none">
                      <span>{newAlarmTime || '07:00'}</span>
                      <ChevronDown className="w-4 h-4 text-zinc-400 shrink-0" />
                    </div>
                    <input
                      type="time"
                      value={newAlarmTime}
                      onChange={(e) => setNewAlarmTime(e.target.value)}
                      style={{ colorScheme: 'dark' }}
                      className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-1.5 bg-zinc-950 p-1 rounded-xl border border-zinc-800">
                  <button
                    type="button"
                    onClick={() => setNewAlarmMode('weekly')}
                    className={'py-1.5 rounded-lg text-xs font-bold ' + (
                      newAlarmMode === 'weekly'
                        ? 'bg-emerald-500 text-zinc-950'
                        : 'text-zinc-400'
                    )}
                  >
                    Semanal
                  </button>
                  <button
                    type="button"
                    onClick={() => setNewAlarmMode('calendar')}
                    className={'py-1.5 rounded-lg text-xs font-bold ' + (
                      newAlarmMode === 'calendar'
                        ? 'bg-emerald-500 text-zinc-950'
                        : 'text-zinc-400'
                    )}
                  >
                    Calendário (Datas)
                  </button>
                </div>

                {newAlarmMode === 'calendar' ? (
                  <AlarmCalendarPicker
                    selectedDates={newAlarmDates}
                    onToggleDate={(dk) => setNewAlarmDates((prev) => toggleDateInList(prev, dk))}
                  />
                ) : (
                  <>
                    <label className="flex items-center justify-between text-xs text-zinc-300">
                      <span>Ativar modo rotativo (Semana A / Semana B)</span>
                      <input
                        type="checkbox"
                        checked={newAlarmRotative}
                        onChange={(e) => setNewAlarmRotative(e.target.checked)}
                        className="accent-emerald-500 w-4 h-4"
                      />
                    </label>

                    <div>
                      <span className="text-[11px] text-zinc-400 block mb-1.5">
                        {newAlarmRotative ? 'Dias na Semana A:' : 'Dias da semana:'}
                      </span>
                      <div className="grid grid-cols-7 gap-1">
                        {DAYS_SHORT.map((d, idx) => {
                          const active = newAlarmWeekA.includes(idx);
                          return (
                            <button
                              key={d}
                              type="button"
                              onClick={() =>
                                setNewAlarmWeekA((prev) =>
                                  prev.includes(idx)
                                    ? prev.filter((x) => x !== idx)
                                    : [...prev, idx]
                                )
                              }
                              className={'py-1.5 rounded-lg text-[11px] font-semibold ' + (
                                active
                                  ? 'bg-emerald-500 text-zinc-950'
                                  : 'bg-zinc-950 text-zinc-400 border border-zinc-800'
                              )}
                            >
                              {d}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {newAlarmRotative && (
                      <div>
                        <span className="text-[11px] text-zinc-400 block mb-1.5">
                          Dias na Semana B:
                        </span>
                        <div className="grid grid-cols-7 gap-1">
                          {DAYS_SHORT.map((d, idx) => {
                            const active = newAlarmWeekB.includes(idx);
                            return (
                              <button
                                key={d}
                                type="button"
                                onClick={() =>
                                  setNewAlarmWeekB((prev) =>
                                    prev.includes(idx)
                                      ? prev.filter((x) => x !== idx)
                                      : [...prev, idx]
                                  )
                                }
                                className={'py-1.5 rounded-lg text-[11px] font-semibold ' + (
                                  active
                                    ? 'bg-sky-500 text-zinc-950'
                                    : 'bg-zinc-950 text-zinc-400 border border-zinc-800'
                                )}
                              >
                                {d}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </>
                )}

                <button
                  onClick={createNewAlarm}
                  className="w-full py-2.5 rounded-xl bg-emerald-500 text-zinc-950 font-bold text-xs"
                >
                  Salvar Alarme
                </button>
              </div>
            )}

            <div className="space-y-3">
              {state.alarms.filter((al) => !al.linkedTodoId).map((al) => {
                const isEditing = editingAlarmId === al.id;
                const isCalendarAlarm = al.scheduleMode === 'calendar';

                return (
                  <div
                    key={al.id}
                    className={'bg-zinc-900/60 border rounded-3xl p-5 space-y-4 transition ' + (
                      al.enabled ? 'border-zinc-800' : 'border-zinc-900 opacity-60'
                    )}
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() =>
                              isEditing ? setEditingAlarmId(null) : startEditingAlarm(al)
                            }
                            title="Toque para editar a hora"
                            className="text-3xl font-bold tabular-nums tracking-tight text-zinc-100 hover:text-emerald-400 transition text-left"
                          >
                            {al.time}
                          </button>
                          {isCalendarAlarm ? (
                            <span className="text-[10px] font-semibold px-2.5 py-1 rounded-full bg-violet-500/15 text-violet-300 border border-violet-500/30 flex items-center gap-1">
                              <Calendar className="w-3 h-3" />
                              <span>Calendário</span>
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => toggleAlarmRotativeDirect(al.id)}
                              title="Ativar ou desativar modo rotativo"
                              className={'text-[10px] font-semibold px-2.5 py-1 rounded-full border flex items-center gap-1 transition ' + (
                                al.rotative
                                  ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                                  : 'bg-zinc-900 text-zinc-400 border-zinc-700 hover:text-zinc-200'
                              )}
                            >
                              <Repeat className="w-3 h-3" />
                              <span>{al.rotative ? 'Rotativo: ON' : 'Rotativo: OFF'}</span>
                            </button>
                          )}
                        </div>
                        {al.label && <p className="text-xs text-zinc-400 mt-0.5">{al.label}</p>}
                      </div>

                      <div className="flex items-center gap-2 mt-1">
                        <button
                          onClick={() => toggleAlarm(al.id)}
                          className={'w-12 h-7 rounded-full p-1 transition ' + (
                            al.enabled ? 'bg-emerald-500' : 'bg-zinc-800'
                          )}
                        >
                          <div
                            className={'w-5 h-5 rounded-full bg-zinc-950 transition-transform ' + (
                              al.enabled ? 'translate-x-5' : 'translate-x-0'
                            )}
                          />
                        </button>
                      </div>
                    </div>

                    {isEditing && (
                      <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-3 space-y-2.5">
                        <div className="flex items-center gap-2">
                          <div className="relative w-28 shrink-0">
                            <div className="w-full bg-zinc-900 border border-zinc-700 rounded-xl pl-3 pr-3 py-2 text-sm font-bold tabular-nums text-zinc-100 flex items-center justify-between pointer-events-none">
                              <span>{editAlarmTime || '07:00'}</span>
                              <ChevronDown className="w-4 h-4 text-zinc-400 shrink-0" />
                            </div>
                            <input
                              type="time"
                              value={editAlarmTime}
                              onChange={(e) => setEditAlarmTime(e.target.value)}
                              style={{ colorScheme: 'dark' }}
                              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                            />
                          </div>
                          <input
                            type="text"
                            maxLength={30}
                            value={editAlarmLabel}
                            onChange={(e) => setEditAlarmLabel(e.target.value)}
                            placeholder="Rótulo (opcional)"
                            className="flex-1 min-w-0 bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-zinc-100 focus:outline-none focus:border-emerald-500/50"
                          />
                        </div>

                        <div className="grid grid-cols-2 gap-1.5 bg-zinc-900 p-1 rounded-xl">
                          <button
                            type="button"
                            onClick={() => setEditAlarmMode('weekly')}
                            className={'py-1.5 rounded-lg text-[11px] font-bold ' + (
                              editAlarmMode === 'weekly'
                                ? 'bg-emerald-500 text-zinc-950'
                                : 'text-zinc-400'
                            )}
                          >
                            Semanal
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditAlarmMode('calendar')}
                            className={'py-1.5 rounded-lg text-[11px] font-bold ' + (
                              editAlarmMode === 'calendar'
                                ? 'bg-emerald-500 text-zinc-950'
                                : 'text-zinc-400'
                            )}
                          >
                            Calendário (Datas)
                          </button>
                        </div>

                        {editAlarmMode === 'calendar' ? (
                          <AlarmCalendarPicker
                            selectedDates={editAlarmDates}
                            onToggleDate={(dk) =>
                              setEditAlarmDates((prev) => toggleDateInList(prev, dk))
                            }
                          />
                        ) : (
                          <div className="flex items-center justify-between gap-3 pt-1">
                            <span className="text-xs text-zinc-300 leading-snug">
                              Modo rotativo (Semana A / Semana B)
                            </span>
                            <button
                              type="button"
                              role="switch"
                              aria-checked={editAlarmRotative}
                              onClick={() => setEditAlarmRotative((prev) => !prev)}
                              className={'w-10 h-6 rounded-full p-0.5 transition shrink-0 ' + (
                                editAlarmRotative ? 'bg-emerald-500' : 'bg-zinc-800'
                              )}
                            >
                              <span
                                className={'block w-5 h-5 rounded-full bg-zinc-950 transition-transform ' + (
                                  editAlarmRotative ? 'translate-x-4' : 'translate-x-0'
                                )}
                              />
                            </button>
                          </div>
                        )}

                        <div className="flex justify-end gap-2">
                          <button
                            onClick={() => setEditingAlarmId(null)}
                            className="px-3 py-1.5 rounded-lg text-xs text-zinc-400 hover:text-zinc-200"
                          >
                            Cancelar
                          </button>
                          <button
                            onClick={() => saveEditedAlarm(al.id)}
                            className="px-3.5 py-1.5 rounded-lg bg-emerald-500 text-zinc-950 font-bold text-xs"
                          >
                            Salvar alterações
                          </button>
                        </div>
                      </div>
                    )}

                    {isCalendarAlarm ? (
                      <div className="space-y-1.5">
                        <span className="text-[10px] uppercase tracking-wider text-zinc-500 font-semibold block">
                          Datas selecionadas no calendário
                        </span>
                        {(al.specificDates || []).length > 0 ? (
                          <div className="flex flex-wrap gap-1.5">
                            {[...al.specificDates].sort().map((dk) => (
                              <span
                                key={dk}
                                className="text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-violet-500/15 text-violet-300 border border-violet-500/30 tabular-nums"
                              >
                                {formatShortDatePt(dk)}
                              </span>
                            ))}
                          </div>
                        ) : (
                          <p className="text-xs text-zinc-500">
                            Nenhuma data escolhida. Toque em Editar para selecionar dias no calendário.
                          </p>
                        )}
                      </div>
                    ) : (
                      <div className="space-y-2">
                        <div>
                          <span className="text-[10px] uppercase tracking-wider text-zinc-500 font-semibold block mb-1">
                            {al.rotative ? 'Semana A' : 'Dias Ativos'}
                          </span>
                          <div className="grid grid-cols-7 gap-1">
                            {DAYS_SHORT.map((d, idx) => {
                              const active = al.weekADays.includes(idx);
                              return (
                                <button
                                  key={d}
                                  onClick={() => toggleAlarmDay(al.id, 'A', idx)}
                                  className={'py-1.5 rounded-lg text-[11px] font-semibold transition ' + (
                                    active
                                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                                      : 'bg-zinc-950/60 text-zinc-500 border border-zinc-800/60'
                                  )}
                                >
                                  {d}
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        {al.rotative && (
                          <div>
                            <span className="text-[10px] uppercase tracking-wider text-zinc-500 font-semibold block mb-1">
                              Semana B
                            </span>
                            <div className="grid grid-cols-7 gap-1">
                              {DAYS_SHORT.map((d, idx) => {
                                const active = al.weekBDays.includes(idx);
                                return (
                                  <button
                                    key={d}
                                    onClick={() => toggleAlarmDay(al.id, 'B', idx)}
                                    className={'py-1.5 rounded-lg text-[11px] font-semibold transition ' + (
                                      active
                                        ? 'bg-sky-500/20 text-sky-300 border border-sky-500/40'
                                        : 'bg-zinc-950/60 text-zinc-500 border border-zinc-800/60'
                                    )}
                                  >
                                    {d}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                    <div className="flex items-center justify-between pt-1 border-t border-zinc-800/60">
                      <span className="text-[11px] text-zinc-500">
                        Bônus ao despertar: +{al.xpReward} XP
                      </span>
                      <div className="flex items-center gap-3">
                        <button
                          onClick={() =>
                            isEditing ? setEditingAlarmId(null) : startEditingAlarm(al)
                          }
                          className="text-xs text-emerald-400 hover:underline font-medium"
                        >
                          {isEditing ? 'Fechar' : 'Editar'}
                        </button>
                        <button
                          onClick={() => deleteAlarm(al.id)}
                          className="text-xs text-zinc-500 hover:text-rose-400"
                        >
                          Remover
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {(() => {
              const taskMirrors = (Array.isArray(state.todos) ? state.todos : [])
                .filter((td) => td && !td.completed && Boolean(td.alarmEnabled) && /^\d{2}:\d{2}$/.test(String(td.dueTime || '').trim()))
                .map((td) => ({
                  id: 'other_tab_todo_' + td.id,
                  source: 'task',
                  originLabel: 'Tarefas',
                  title: td.title || 'Tarefa',
                  time: String(td.dueTime).trim(),
                  dateLabel: td.dueDate ? td.dueDate.split('-').reverse().join('/') : 'Hoje',
                  badgeClass: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
                  onEdit: () => {
                    setActiveTab('today');
                    setTodaySubTab('tasks');
                    setTasksSectionMode('tasks');
                    startEditingTodo(td);
                  }
                }));

              const financeMirrors = (Array.isArray(state.finances?.entries) ? state.finances.entries : [])
                .filter((fe) => fe && fe.kind === 'expense' && Boolean(fe.alarmEnabled) && !fe.paid)
                .map((fe) => {
                  const catObj = getFinanceCategoriesList(state.finances).find((t) => t.id === fe.expenseType);
                  const cleanTime = /^\d{2}:\d{2}$/.test(String(fe.alarmTime || '').trim()) ? String(fe.alarmTime).trim() : '09:00';
                  return {
                    id: 'other_tab_fin_' + fe.id,
                    source: 'finance',
                    originLabel: catObj ? `Finanças • ${catObj.label}` : 'Finanças',
                    expenseType: fe.expenseType || 'essencial',
                    title: fe.title || 'Despesa',
                    subtitle: formatBRL(fe.amount),
                    time: cleanTime,
                    dateLabel: fe.dueDate
                      ? `Venc. ${fe.dueDate.split('-').reverse().join('/')}`
                      : (fe.date ? fe.date.split('-').reverse().join('/') : ''),
                    badgeClass: catObj ? catObj.badge : 'bg-amber-500/15 text-amber-300 border-amber-500/30',
                    onEdit: () => {
                      if (fe.monthKey) setFinanceMonthFilter(fe.monthKey);
                      setActiveTab('today');
                      setTodaySubTab('finance');
                      startEditingFinanceEntry(fe);
                    }
                  };
                });

              const allOtherTabAlarms = [...taskMirrors, ...financeMirrors];
              if (allOtherTabAlarms.length === 0) return null;

              return (
                <div className="pt-4 mt-2 space-y-3 border-t border-zinc-800">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <h4 className="font-bold text-sm text-zinc-200">
                        Alarmes de outras abas
                      </h4>
                      <p className="text-[11px] text-zinc-400">
                        Horários ocupados em Tarefas e Finanças. Toque em Editar para abrir na aba de origem.
                      </p>
                    </div>
                    <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-zinc-900 border border-zinc-800 text-zinc-300 tabular-nums shrink-0">
                      {allOtherTabAlarms.length}
                    </span>
                  </div>

                  <div className="space-y-2.5">
                    {allOtherTabAlarms.map((item) => (
                      <div
                        key={item.id}
                        className="bg-zinc-900/75 border border-zinc-800/90 rounded-2xl p-4 flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0 space-y-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-2xl font-extrabold tabular-nums text-zinc-100">
                              {item.time}
                            </span>
                            <span className={'inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full border ' + item.badgeClass}>
                              {item.source === 'finance' && (
                                <FinanceCategoryIcon categoryId={item.expenseType} className="w-3 h-3" />
                              )}
                              <span>{item.originLabel}</span>
                            </span>
                            {item.dateLabel && (
                              <span className="text-[10px] text-zinc-400 tabular-nums">
                                {item.dateLabel}
                              </span>
                            )}
                          </div>
                          <p className="text-xs font-bold text-zinc-200 break-words">
                            {item.title}
                            {item.subtitle ? ` • ${item.subtitle}` : ''}
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={item.onEdit}
                          className="px-3.5 py-2 rounded-xl bg-zinc-950 hover:bg-zinc-800 border border-emerald-500/40 text-emerald-300 text-xs font-bold flex items-center gap-1.5 shrink-0 transition"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          <span>Editar</span>
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })()}
              </>
            )}
          </>
        )}

        {activeTab === 'profile' && (
          <>
            <section className={
              'border rounded-3xl p-6 flex flex-col items-center text-center relative transition ' +
              (nightMode
                ? 'bg-zinc-900/60 border-zinc-800'
                : 'bg-[#181C26]/85 border-slate-700/70')
            }>
              <button
                type="button"
                onClick={() => setShowAppSettingsPanel(!showAppSettingsPanel)}
                title="Configurações do app"
                className={'absolute top-4 right-4 p-2.5 rounded-2xl border transition ' + (
                  showAppSettingsPanel
                    ? 'bg-sky-500/15 border-sky-500/40 text-sky-300'
                    : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-zinc-200'
                )}
              >
                <Settings className="w-4 h-4" />
              </button>

              <div className="flex flex-col items-center mb-4">
                <div className="relative">
                  <div
                    onClick={() => {
                      if (state.profile.avatarUrl) setShowAvatarViewer(true);
                    }}
                    title={state.profile.avatarUrl ? 'Visualizar foto de perfil' : undefined}
                    className={
                      'w-24 h-24 rounded-full p-1 bg-gradient-to-tr ' +
                      (state.profile.avatarGradient || 'from-emerald-500 to-teal-700') +
                      (state.profile.avatarUrl ? ' cursor-pointer' : '')
                    }
                  >
                    <div className="w-full h-full rounded-full bg-zinc-950 overflow-hidden flex items-center justify-center">
                      {state.profile.avatarUrl ? (
                        <img
                          src={state.profile.avatarUrl}
                          alt="Avatar"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div
                          className={'w-full h-full bg-gradient-to-br ' + state.profile.avatarGradient + ' flex items-center justify-center text-white font-bold text-3xl'}
                        >
                          {(state.profile.name || 'A')[0].toUpperCase()}
                        </div>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    title="Alterar foto de perfil"
                    className="absolute bottom-0 right-0 w-8 h-8 rounded-full bg-emerald-500 text-zinc-950 flex items-center justify-center shadow-lg border-2 border-zinc-950"
                  >
                    <Camera className="w-4 h-4" />
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleAvatarUpload}
                    className="hidden"
                  />
                </div>

                {state.profile.avatarUrl && (
                  <button
                    type="button"
                    onClick={() => setShowAvatarViewer(true)}
                    className="mt-2.5 px-3 py-1 rounded-full bg-zinc-950/90 hover:bg-zinc-800 border border-zinc-800 text-[11px] font-semibold text-zinc-300 hover:text-emerald-300 flex items-center gap-1.5 transition"
                  >
                    <Eye className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Ver foto</span>
                  </button>
                )}
              </div>

              {showAvatarViewer && state.profile.avatarUrl && (
                <div
                  onClick={() => setShowAvatarViewer(false)}
                  className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4"
                >
                  <div
                    onClick={(e) => e.stopPropagation()}
                    className="w-full max-w-sm bg-zinc-900 border border-zinc-800 rounded-3xl p-4 space-y-3.5 shadow-2xl"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-zinc-100">Foto de perfil</span>
                      <button
                        type="button"
                        onClick={() => setShowAvatarViewer(false)}
                        className="p-1.5 rounded-xl bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 text-zinc-400 hover:text-zinc-100 transition"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="w-full aspect-square rounded-2xl bg-zinc-950 border border-zinc-800 overflow-hidden flex items-center justify-center">
                      <img
                        src={state.profile.avatarUrl}
                        alt="Foto de perfil ampliada"
                        className="w-full h-full object-contain"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={handleSaveAvatarPhoto}
                        className="py-2.5 px-3 rounded-2xl bg-emerald-400 hover:bg-emerald-300 text-zinc-950 text-xs font-extrabold transition"
                      >
                        Salvar foto
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowAvatarViewer(false)}
                        className="py-2.5 px-3 rounded-2xl bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 text-zinc-200 text-xs font-semibold transition"
                      >
                        Fechar
                      </button>
                    </div>
                  </div>
                </div>
              )}

              <input
                type="text"
                maxLength={20}
                placeholder="Nome e sobrenome"
                value={state.profile.name}
                onChange={(e) =>
                  setState((prev) => ({
                    ...prev,
                    profile: { ...prev.profile, name: e.target.value.slice(0, 20) }
                  }))
                }
                className="bg-transparent text-center font-bold text-lg text-zinc-100 border-b border-transparent focus:border-emerald-500 focus:outline-none pb-1"
              />
              <span className="text-xs text-zinc-400 mt-1">
                Nível {level} • {state.xp} XP acumulados
              </span>

              <div className="flex items-center gap-2 mt-4">
                {AVATAR_GRADIENTS.map((grad) => (
                  <button
                    key={grad}
                    type="button"
                    onClick={() =>
                      setState((prev) => ({
                        ...prev,
                        profile: { ...prev.profile, avatarGradient: grad }
                      }))
                    }
                    title="Cor do aro do avatar"
                    className={'w-6 h-6 rounded-full bg-gradient-to-br ' + grad + ' border-2 transition ' + (
                      state.profile.avatarGradient === grad
                        ? 'border-white scale-110'
                        : 'border-transparent opacity-75 hover:opacity-100'
                    )}
                  />
                ))}
              </div>
              {state.profile.avatarUrl && (
                <button
                  type="button"
                  onClick={() =>
                    setState((prev) => ({
                      ...prev,
                      profile: { ...prev.profile, avatarUrl: '' }
                    }))
                  }
                  className="mt-2 text-[11px] text-zinc-400 hover:text-rose-300 transition"
                >
                  Remover foto da galeria
                </button>
              )}
            </section>



            {showAppSettingsPanel && (
              <section className={
                'border rounded-3xl p-5 space-y-4 transition ' +
                (nightMode
                  ? 'bg-zinc-900 border-zinc-800'
                  : 'bg-[#181C26] border-slate-700/80')
              }>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Settings className="w-4 h-4 text-sky-400" />
                    <div>
                      <h3 className="font-bold text-sm text-zinc-100">Configurações do App</h3>
                      <span className="text-[11px] text-zinc-400">
                        Preferências gerais e visualização
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setShowAppSettingsPanel(false);
                      setShowScheduleEditor(false);
                      setShowPermissionsDrawer(false);
                    }}
                    className="text-xs text-zinc-400 hover:text-zinc-200"
                  >
                    Fechar
                  </button>
                </div>

                <div className="bg-zinc-950/90 border border-zinc-800 rounded-2xl p-3.5 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <span className="text-xs font-bold text-zinc-100 block">
                        Bloqueio por digital ou senha do sistema
                      </span>
                      <span className="text-[10px] text-zinc-400 block">
                        Usa a biometria ou PIN/senha do aparelho ao voltar para o app
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={handleToggleSecurityLock}
                      className={'px-3 py-1.5 rounded-xl text-[11px] font-extrabold border transition shrink-0 ' + (
                        (state.securityLock && state.securityLock.enabled)
                          ? 'bg-emerald-400 text-zinc-950 border-emerald-300'
                          : 'bg-zinc-900 text-zinc-300 border-zinc-700'
                      )}
                    >
                      {(state.securityLock && state.securityLock.enabled) ? 'Ativado' : 'Desativado'}
                    </button>
                  </div>

                  <div className="space-y-1.5 pt-1 border-t border-zinc-800/70">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 block">
                      Bloquear após ficar fora do app
                    </span>
                    <div className="grid grid-cols-5 gap-1">
                      {[
                        { label: 'Já', sec: 0 },
                        { label: '1m', sec: 60 },
                        { label: '5m', sec: 300 },
                        { label: '15m', sec: 900 },
                        { label: '30m', sec: 1800 }
                      ].map((opt) => {
                        const activeSec = Number((state.securityLock && state.securityLock.timeoutSeconds) ?? 60);
                        const isSelected = activeSec === opt.sec;
                        return (
                          <button
                            key={opt.sec}
                            type="button"
                            onClick={() => handleChangeLockTimeout(opt.sec)}
                            className={'py-1.5 rounded-xl text-[11px] font-bold border transition ' + (
                              isSelected
                                ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300'
                                : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-zinc-200'
                            )}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                <div className="bg-zinc-950/90 border border-zinc-800 rounded-2xl p-3.5 space-y-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-xl bg-indigo-500/15 border border-indigo-500/30 flex items-center justify-center shrink-0">
                      <Moon className="w-4 h-4 text-indigo-300" />
                    </div>
                    <div>
                      <span className="text-xs font-bold text-zinc-100 block">
                        Tema
                      </span>
                      <span className="text-[10px] text-zinc-400 block">
                        {themeMode === 'auto'
                          ? `Auto ativo (${autoResolvedMode === 'soft' ? 'Suave' : 'OLED'} • Suave ${autoSchedule.softStart}–${autoSchedule.softEnd} / OLED ${autoSchedule.oledStart}–${autoSchedule.oledEnd})`
                          : nightMode
                          ? 'OLED: escuro profundo (#09090B)'
                          : 'Suave: grafite confortável (#12151C)'}
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { id: 'oled', label: 'OLED' },
                      { id: 'soft', label: 'Suave' },
                      { id: 'auto', label: 'Auto' }
                    ].map((opt) => {
                      const selected = themeMode === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => applyThemeChoice(opt.id)}
                          className={'py-2 px-2 rounded-xl text-xs font-bold border transition ' + (
                            selected
                              ? 'bg-emerald-400 text-zinc-950 border-emerald-300'
                              : 'bg-zinc-900 text-zinc-300 border-zinc-800 hover:border-zinc-700'
                          )}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>

                  <div className="pt-2 border-t border-zinc-800/80 flex items-center justify-between gap-2">
                    <div className="text-[11px] text-zinc-400 tabular-nums leading-relaxed">
                      <div>Suave: <strong className="text-zinc-200">{autoSchedule.softStart}</strong> às <strong className="text-zinc-200">{autoSchedule.softEnd}</strong></div>
                      <div>OLED: <strong className="text-zinc-200">{autoSchedule.oledStart}</strong> às <strong className="text-zinc-200">{autoSchedule.oledEnd}</strong></div>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setScheduleDraft({ ...autoSchedule });
                        setShowScheduleEditor(!showScheduleEditor);
                      }}
                      className="px-3 py-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-xs font-semibold text-zinc-200 transition shrink-0"
                    >
                      {showScheduleEditor ? 'Cancelar' : 'Editar horários'}
                    </button>
                  </div>

                  {showScheduleEditor && (
                    <form onSubmit={handleSaveSchedule} className="pt-2 space-y-3 border-t border-zinc-800/80">
                      <div className="space-y-2.5">
                        <div className="bg-zinc-900/90 border border-zinc-800 rounded-xl p-3 space-y-2">
                          <span className="text-[11px] font-bold text-teal-300 block">Suave (início / fim)</span>
                          <div className="grid grid-cols-2 gap-2.5">
                            <label className="space-y-1 block">
                              <span className="text-[10px] text-zinc-400 block">Início</span>
                              <div className="relative w-full min-w-0">
                                <div className="w-full bg-zinc-950 border border-zinc-700 rounded-lg pl-2.5 pr-3 py-2 text-xs text-zinc-100 tabular-nums flex items-center justify-between pointer-events-none">
                                  <span>{scheduleDraft.softStart || '--:--'}</span>
                                  <ChevronDown className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                                </div>
                                <input
                                  type="time"
                                  value={scheduleDraft.softStart}
                                  onChange={(e) => setScheduleDraft((prev) => ({ ...prev, softStart: e.target.value }))}
                                  style={{ colorScheme: 'dark' }}
                                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                                  required
                                />
                              </div>
                            </label>
                            <label className="space-y-1 block">
                              <span className="text-[10px] text-zinc-400 block">Fim</span>
                              <div className="relative w-full min-w-0">
                                <div className="w-full bg-zinc-950 border border-zinc-700 rounded-lg pl-2.5 pr-3 py-2 text-xs text-zinc-100 tabular-nums flex items-center justify-between pointer-events-none">
                                  <span>{scheduleDraft.softEnd || '--:--'}</span>
                                  <ChevronDown className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                                </div>
                                <input
                                  type="time"
                                  value={scheduleDraft.softEnd}
                                  onChange={(e) => setScheduleDraft((prev) => ({ ...prev, softEnd: e.target.value }))}
                                  style={{ colorScheme: 'dark' }}
                                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                                  required
                                />
                              </div>
                            </label>
                          </div>
                        </div>

                        <div className="bg-zinc-900/90 border border-zinc-800 rounded-xl p-3 space-y-2">
                          <span className="text-[11px] font-bold text-emerald-300 block">OLED (início / fim)</span>
                          <div className="grid grid-cols-2 gap-2.5">
                            <label className="space-y-1 block">
                              <span className="text-[10px] text-zinc-400 block">Início</span>
                              <div className="relative w-full min-w-0">
                                <div className="w-full bg-zinc-950 border border-zinc-700 rounded-lg pl-2.5 pr-3 py-2 text-xs text-zinc-100 tabular-nums flex items-center justify-between pointer-events-none">
                                  <span>{scheduleDraft.oledStart || '--:--'}</span>
                                  <ChevronDown className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                                </div>
                                <input
                                  type="time"
                                  value={scheduleDraft.oledStart}
                                  onChange={(e) => setScheduleDraft((prev) => ({ ...prev, oledStart: e.target.value }))}
                                  style={{ colorScheme: 'dark' }}
                                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                                  required
                                />
                              </div>
                            </label>
                            <label className="space-y-1 block">
                              <span className="text-[10px] text-zinc-400 block">Fim</span>
                              <div className="relative w-full min-w-0">
                                <div className="w-full bg-zinc-950 border border-zinc-700 rounded-lg pl-2.5 pr-3 py-2 text-xs text-zinc-100 tabular-nums flex items-center justify-between pointer-events-none">
                                  <span>{scheduleDraft.oledEnd || '--:--'}</span>
                                  <ChevronDown className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                                </div>
                                <input
                                  type="time"
                                  value={scheduleDraft.oledEnd}
                                  onChange={(e) => setScheduleDraft((prev) => ({ ...prev, oledEnd: e.target.value }))}
                                  style={{ colorScheme: 'dark' }}
                                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                                  required
                                />
                              </div>
                            </label>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            const reset = { softStart: '06:00', softEnd: '18:00', oledStart: '18:00', oledEnd: '06:00' };
                            setScheduleDraft(reset);
                            setAutoSchedule(reset);
                          }}
                          className="px-3 py-1.5 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-zinc-300 hover:text-zinc-100"
                        >
                          Padrão 06h/18h
                        </button>
                        <button
                          type="submit"
                          className="px-3.5 py-1.5 rounded-xl bg-emerald-400 text-zinc-950 font-bold text-xs"
                        >
                          Salvar horários
                        </button>
                      </div>
                    </form>
                  )}
                </div>

                {/* Atalho de Permissões do App junto com o modo noturno na engrenagem */}
                <div className="bg-zinc-950/90 border border-zinc-800 rounded-2xl p-3.5 space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <div className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center shrink-0">
                        <ShieldCheck className="w-4 h-4 text-emerald-300" />
                      </div>
                      <div>
                        <span className="text-xs font-bold text-zinc-100 block">
                          Permissões e sistema
                        </span>
                        <span className="text-[10px] text-zinc-400 block tabular-nums">
                          {[
                            permStatus.notifications,
                            permStatus.exactAlarm,
                            permStatus.activity,
                            permStatus.overlay,
                            permStatus.battery,
                            permStatus.fullScreen,
                            permStatus.microphone
                          ].filter(Boolean).length}{' '}
                          de 7 permissões ativadas
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        refreshPermissionsStatus(false);
                        setShowPermissionsDrawer((prev) => !prev);
                      }}
                      className="px-3 py-1.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/35 text-xs font-bold text-emerald-300 transition shrink-0"
                    >
                      {showPermissionsDrawer ? 'Ocultar' : 'Gerenciar'}
                    </button>
                  

</div>

                  {showPermissionsDrawer && (
                    <div className="pt-2.5 border-t border-zinc-800/80 space-y-2.5">
                      {[
                        {
                          key: 'notifications',
                          title: 'Notificações e Player de Som',
                          desc: 'Player de ruído/chuva na barra superior e lembretes de água.',
                          granted: permStatus.notifications
                        },
                        {
                          key: 'exactAlarm',
                          title: 'Alarmes e Lembretes Exatos',
                          desc: 'Despertador no horário exato mesmo com a tela bloqueada.',
                          granted: permStatus.exactAlarm
                        },
                        {
                          key: 'activity',
                          title: 'Atividade Física (Passos)',
                          desc: 'Contagem automática de passos pelo sensor offline.',
                          granted: permStatus.activity
                        },
                        {
                          key: 'fullScreen',
                          title: 'Alarme em Tela Cheia (Bloqueio)',
                          desc: 'Abre a tela do despertador automaticamente com o celular bloqueado.',
                          granted: permStatus.fullScreen
                        },
                        {
                          key: 'overlay',
                          title: 'Exibir Sobre Outros Apps',
                          desc: 'Permite abrir a janela do alarme por cima de outros apps (MIUI/Android).',
                          granted: permStatus.overlay
                        },
                        {
                          key: 'battery',
                          title: 'Sem Restrição de Bateria',
                          desc: 'Evita encerrar som ambiente ou alarmes em segundo plano.',
                          granted: permStatus.battery
                        },
                        {
                          key: 'microphone',
                          title: 'Microfone (Gravador de Voz)',
                          desc: 'Permite gravar notas de áudio na aba Tarefas mesmo em segundo plano.',
                          granted: permStatus.microphone
                        }
                      ].map((item) => (
                        <div
                          key={item.key}
                          className={
                            'p-3 rounded-xl border flex items-center justify-between gap-2.5 transition ' +
                            (item.granted
                              ? 'bg-emerald-500/10 border-emerald-500/30'
                              : 'bg-zinc-900/90 border-zinc-800')
                          }
                        >
                          <div className="space-y-0.5 min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="text-[11px] font-bold text-zinc-100">{item.title}</span>
                              <span
                                className={
                                  'px-1.5 py-0.5 rounded-full text-[9px] font-extrabold ' +
                                  (item.granted
                                    ? 'bg-emerald-500/20 text-emerald-300'
                                    : 'bg-amber-500/15 text-amber-300')
                                }
                              >
                                {item.granted ? 'Ativado' : 'Pendente'}
                              </span>
                            </div>
                            <p className="text-[10px] text-zinc-400 leading-snug">{item.desc}</p>
                          </div>

                          {item.granted ? (
                            <span className="w-7 h-7 rounded-lg bg-emerald-500 text-zinc-950 flex items-center justify-center shrink-0">
                              <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleOpenPermissionTarget(item.key)}
                              className="px-2.5 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-bold text-[11px] flex items-center gap-1 shrink-0 transition active:scale-95"
                            >
                              <span>Ativar</span>
                              <ExternalLink className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      ))}

                      <div className="flex items-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => refreshPermissionsStatus(true)}
                          disabled={refreshingPerms}
                          className="flex-1 py-2 px-3 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-[11px] font-bold text-zinc-200 flex items-center justify-center gap-1.5 disabled:opacity-60"
                        >
                          <RotateCcw className={'w-3.5 h-3.5 ' + (refreshingPerms ? 'animate-spin text-emerald-400' : '')} />
                          <span>{refreshingPerms ? 'Atualizando...' : 'Atualizar status'}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleOpenPermissionTarget('activity')}
                          className="py-2 px-3 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-[11px] font-semibold text-sky-300 flex items-center justify-center gap-1"
                        >
                          <Settings className="w-3.5 h-3.5" />
                          <span>Ajustes do app</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                <div className="w-full bg-zinc-950/90 border border-zinc-800 rounded-2xl p-3.5 space-y-3">
                  <div className="flex items-center justify-between gap-2.5">
                    <div className="min-w-0 flex-1">
                      <span className="text-xs font-bold text-zinc-100 block">
                        Dados e armazenamento
                      </span>
                      <span className="text-[10px] text-zinc-400 block">
                        Dados locais e cache interno
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => refreshStorageUsage(true)}
                      className={'min-w-[88px] text-center px-2.5 py-1.5 rounded-xl border text-[11px] font-semibold transition active:scale-95 whitespace-nowrap shrink-0 ' + (
                        storageJustUpdated
                          ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                          : 'bg-zinc-900 hover:bg-zinc-800 border-zinc-700 text-zinc-200'
                      )}
                    >
                      {storageJustUpdated ? 'Atualizado' : 'Atualizar'}
                    </button>
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="min-w-0 bg-zinc-900/90 border border-zinc-800/80 rounded-xl p-2">
                      <span className="text-[10px] text-zinc-400 block truncate">Dados</span>
                      <span className="text-xs font-bold tabular-nums text-zinc-100 block mt-0.5 truncate">
                        {formatBytesReadable(storageInfo.webBytes + storageInfo.appDataBytes)}
                      </span>
                    </div>
                    <div className="min-w-0 bg-zinc-900/90 border border-zinc-800/80 rounded-xl p-2">
                      <span className="text-[10px] text-zinc-400 block truncate">Cache</span>
                      <span className="text-xs font-bold tabular-nums text-zinc-200 block mt-0.5 truncate">
                        {formatBytesReadable(storageInfo.cacheBytes)}
                      </span>
                    </div>
                    <div className="min-w-0 bg-zinc-900/90 border border-zinc-800/80 rounded-xl p-2">
                      <span className="text-[10px] text-emerald-300 block truncate">Total</span>
                      <span className="text-xs font-bold tabular-nums text-emerald-300 block mt-0.5 truncate">
                        {formatBytesReadable(storageInfo.totalBytes)}
                      </span>
                    </div>
                  </div>
                </div>

              </section>
            )}

            <section className="bg-zinc-900/60 border border-zinc-800 rounded-3xl p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <h3 className="font-semibold text-sm text-zinc-100">Dados Biométricos</h3>
                  {!showBiometricsSection && (
                    <p className="text-[11px] text-zinc-400 truncate mt-0.5 tabular-nums">
                      {state.profile.weight} kg • IMC {bmi} • {formatKcalLabel(state.calorieGoal)}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setShowBiometricsSection((prev) => !prev)}
                  className="px-3 py-1 rounded-xl bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 text-[11px] font-bold text-emerald-300 transition shrink-0"
                >
                  {showBiometricsSection ? 'Ocultar' : 'Expandir'}
                </button>
              </div>

              {showBiometricsSection && (
              <>
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-zinc-950/80 border border-zinc-800/80 rounded-2xl p-3.5">
                  <label
                    htmlFor="profile-age-input"
                    className="text-[11px] text-zinc-400 block mb-1"
                  >
                    Idade
                  </label>
                  <input
                    id="profile-age-input"
                    type="text"
                    inputMode="numeric"
                    maxLength={3} value={ageDraft}
                    onChange={(e) => setAgeDraft(e.target.value)}
                    onBlur={(e) => saveAgeDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        saveAgeDraft(e.currentTarget.value);
                        e.currentTarget.blur();
                      }
                    }}
                    className="w-full bg-zinc-900 border border-zinc-800 focus:border-emerald-500 rounded-xl px-2.5 py-1.5 text-lg font-bold tabular-nums text-zinc-100 focus:outline-none"
                  />
                </div>

                <div className="bg-zinc-950/80 border border-zinc-800/80 rounded-2xl p-3.5">
                  <label
                    htmlFor="profile-height-input"
                    className="text-[11px] text-zinc-400 flex items-center gap-1 mb-1"
                  >
                    <Ruler className="w-3 h-3 text-emerald-400" />
                    <span>Altura (cm)</span>
                  </label>
                  <input
                    id="profile-height-input"
                    type="text"
                    inputMode="numeric"
                    maxLength={3} value={heightDraft}
                    onChange={(e) => setHeightDraft(e.target.value)}
                    onBlur={(e) => saveHeightDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        saveHeightDraft(e.currentTarget.value);
                        e.currentTarget.blur();
                      }
                    }}
                    className="w-full bg-zinc-900 border border-zinc-800 focus:border-emerald-500 rounded-xl px-2.5 py-1.5 text-lg font-bold tabular-nums text-zinc-100 focus:outline-none"
                  />
                </div>
              </div>

              <div className="bg-zinc-950/80 border border-zinc-800/80 rounded-2xl p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex-1">
                    <label
                      htmlFor="profile-weight-input"
                      className="text-[11px] text-zinc-400 flex items-center gap-1 mb-1"
                    >
                      <Scale className="w-3 h-3 text-emerald-400" />
                      <span>Peso Corporal (kg)</span>
                    </label>
                    <div className="flex items-center gap-1.5">
                      <input
                        id="profile-weight-input"
                        type="text"
                        inputMode="decimal"
                        maxLength={5} value={weightDraft}
                        onChange={(e) => setWeightDraft(e.target.value)}
                        onBlur={(e) => saveWeightDraft(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            saveWeightDraft(e.currentTarget.value);
                            e.currentTarget.blur();
                          }
                        }}
                        className="w-28 bg-zinc-900 border border-zinc-800 focus:border-emerald-500 rounded-xl px-3 py-1.5 text-xl font-bold tabular-nums text-zinc-100 focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => saveWeightDraft(weightDraft)}
                        className="px-2.5 py-1.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-[11px] font-bold text-emerald-300"
                      >
                        Salvar
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setState((prev) => {
                          const nextW = clampWeightKg(prev.profile.weight - 0.1);
                          const nextTargets = recalcAutomaticPhaseTargets(prev, { weight: nextW });
                          const activePhase = prev.caloriePhase || 'maintenance';
                          return {
                            ...prev,
                            profile: { ...prev.profile, weight: nextW },
                            phaseCalorieTargets: nextTargets,
                            calorieGoal: nextTargets[activePhase]
                          };
                        })
                      }
                      className="w-10 h-10 rounded-xl bg-zinc-900 border border-zinc-800 flex items-center justify-center text-zinc-200 active:scale-95"
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setState((prev) => {
                          const nextW = clampWeightKg(prev.profile.weight + 0.1);
                          const nextTargets = recalcAutomaticPhaseTargets(prev, { weight: nextW });
                          const activePhase = prev.caloriePhase || 'maintenance';
                          return {
                            ...prev,
                            profile: { ...prev.profile, weight: nextW },
                            phaseCalorieTargets: nextTargets,
                            calorieGoal: nextTargets[activePhase]
                          };
                        })
                      }
                      className="w-10 h-10 rounded-xl bg-zinc-900 border border-zinc-800 flex items-center justify-center text-zinc-200 active:scale-95"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>

              <div className="bg-zinc-950/80 border border-zinc-800/80 rounded-2xl p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <label
                      htmlFor="profile-water-goal-input"
                      className="text-xs font-bold text-zinc-100 flex items-center gap-1.5"
                    >
                      <Droplets className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                      <span>Meta Diária de Água</span>
                    </label>
                    <span className="text-[10px] text-zinc-500 block mt-0.5">
                      {formatVolumeLabel(state.waterGoal)} • Meta diária
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setState((prev) => ({ ...prev, waterGoal: recommendedWater }));
                      setWaterGoalDraft(String(recommendedWater));
                    }}
                    className="px-2.5 py-1.5 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/30 text-[11px] font-semibold text-sky-300 whitespace-nowrap shrink-0"
                  >
                    IMC ({recommendedWater.toLocaleString('pt-BR')} ml)
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <input
                    id="profile-water-goal-input"
                    type="text"
                    inputMode="decimal"
                    maxLength={5} value={waterGoalDraft}
                    onChange={(e) => setWaterGoalDraft(e.target.value)}
                    onBlur={(e) => saveWaterGoalDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        saveWaterGoalDraft(e.currentTarget.value);
                        e.currentTarget.blur();
                      }
                    }}
                    className="w-24 bg-zinc-900 border border-zinc-800 focus:border-sky-500 rounded-xl px-2.5 py-1.5 text-base font-bold tabular-nums text-sky-300 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => saveWaterGoalDraft(waterGoalDraft)}
                    className="px-2.5 py-1.5 rounded-xl bg-sky-500/15 border border-sky-500/30 text-[11px] font-bold text-sky-300"
                  >
                    Salvar
                  </button>
                  <div className="ml-auto flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() =>
                        setState((prev) => ({
                          ...prev,
                          waterGoal: clampWaterGoal(prev.waterGoal - 250)
                        }))
                      }
                      className="px-2 py-1.5 rounded-xl bg-zinc-900 border border-zinc-800 text-xs font-bold tabular-nums text-zinc-300"
                    >
                      -250
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setState((prev) => ({
                          ...prev,
                          waterGoal: clampWaterGoal(prev.waterGoal + 250)
                        }))
                      }
                      className="px-2 py-1.5 rounded-xl bg-zinc-900 border border-zinc-800 text-xs font-bold tabular-nums text-zinc-300"
                    >
                      +250
                    </button>
                  </div>
                </div>
              </div>

              <div className="bg-zinc-950/80 border border-zinc-800/80 rounded-2xl p-4 space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <label
                      htmlFor="profile-calorie-goal-input"
                      className="text-xs font-bold text-zinc-100 flex items-center gap-1.5"
                    >
                      <Utensils className="w-3.5 h-3.5 text-orange-400 shrink-0" />
                      <span>Meta Diária de Calorias</span>
                    </label>
                  </div>

                  <span className="text-[10px] font-semibold px-2.5 py-1 rounded-full bg-zinc-900 border border-zinc-800 text-orange-300 whitespace-nowrap shrink-0">
                    IMC: {bmiGuidance.suggestedLabel}
                  </span>
                </div>

                {renderPhaseTargetsAndActivityBlock()}

                <div className="flex items-center gap-2">
                  <input
                    id="profile-calorie-goal-input"
                    type="text"
                    inputMode="numeric"
                    maxLength={4} value={calorieGoalDraft}
                    onChange={(e) => setCalorieGoalDraft(e.target.value)}
                    onBlur={(e) => saveCalorieGoalDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        saveCalorieGoalDraft(e.currentTarget.value);
                        e.currentTarget.blur();
                      }
                    }}
                    className="w-24 bg-zinc-900 border border-zinc-800 focus:border-orange-500 rounded-xl px-2.5 py-1.5 text-base font-bold tabular-nums text-orange-300 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => saveCalorieGoalDraft(calorieGoalDraft)}
                    className="px-2.5 py-1.5 rounded-xl bg-orange-500/15 border border-orange-500/30 text-[11px] font-bold text-orange-300"
                  >
                    Salvar
                  </button>
                  <div className="ml-auto flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() =>
                        setState((prev) => ({
                          ...prev,
                          calorieGoal: clampCalorieGoal(prev.calorieGoal - 100)
                        }))
                      }
                      className="px-2 py-1.5 rounded-xl bg-zinc-900 border border-zinc-800 text-xs font-bold tabular-nums text-zinc-300"
                    >
                      -100
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setState((prev) => ({
                          ...prev,
                          calorieGoal: clampCalorieGoal(prev.calorieGoal + 100)
                        }))
                      }
                      className="px-2 py-1.5 rounded-xl bg-zinc-900 border border-zinc-800 text-xs font-bold tabular-nums text-zinc-300"
                    >
                      +100
                    </button>
                  </div>
                </div>
              </div>

              {(() => {
                const profMacros = getBmiMacroTargets(state.profile.weight, bmi, calorieGoalSafe);
                const protKcal = profMacros.proteinG * 4;
                const carbKcal = profMacros.carbsG * 4;
                const fatKcal = profMacros.fatG * 9;
                const totalMacroKcal = Math.max(1, protKcal + carbKcal + fatKcal);
                const protPct = Math.round((protKcal / totalMacroKcal) * 100);
                const carbPct = Math.round((carbKcal / totalMacroKcal) * 100);
                const fatPct = Math.max(5, 100 - protPct - carbPct);
                const protPerKg = (profMacros.proteinG / Math.max(40, parseFloat(state.profile.weight) || 69)).toFixed(1).replace('.', ',');

                return (
                  <div className="bg-zinc-950/60 border border-zinc-800/60 rounded-2xl p-3.5 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <span className="text-xs font-bold text-zinc-100 flex items-center gap-1.5">
                          <Utensils className="w-3.5 h-3.5 text-orange-400" />
                          <span>Metas Diárias de Macros</span>
                        </span>
                        <span className="text-[10px] text-zinc-500 block">
                          Média por peso ({state.profile.weight} kg) e IMC ({String(bmi).replace('.', ',')})
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setShowMacrosHelp((prev) => !prev)}
                        title="Como a média de macros é calculada"
                        aria-label="Como a média de macros é calculada"
                        className="p-1 rounded-lg text-zinc-400 hover:text-sky-300 hover:bg-zinc-900 transition shrink-0"
                      >
                        <HelpCircle className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {showMacrosHelp && (
                      <div className="p-2.5 rounded-xl bg-zinc-900/90 border border-zinc-800 text-[10px] text-zinc-300 space-y-1.5 leading-snug">
                        <p>
                          <strong className="text-sky-300">Proteínas ({protPerKg} g/kg):</strong> Calculadas pelo peso corporal ajustado à faixa de IMC (1,9 g/kg na faixa normal; 1,85 g/kg abaixo de 18,5; 1,65 g/kg a partir de 25,0 para não inflar com excesso de peso), limitadas a até 28% das calorias totais.
                        </p>
                        <p>
                          <strong className="text-purple-300">Gorduras ({fatPct}%):</strong> Definidas entre 22% e 25% da meta diária de calorias (9 kcal/g) para suporte hormonal e absorção de nutrientes.
                        </p>
                        <p>
                          <strong className="text-orange-300">Carboidratos ({carbPct}%):</strong> Recebem o restante das calorias diárias (4 kcal/g) para sustentar energia e rendimento nos treinos.
                        </p>
                      </div>
                    )}

                    <div className="grid grid-cols-3 gap-2">
                      <div className="bg-zinc-900/80 border border-zinc-800/80 rounded-xl p-2.5 text-center">
                        <span className="text-[10px] font-semibold text-sky-300 block">Proteínas</span>
                        <span className="text-sm font-extrabold tabular-nums text-zinc-100 block mt-0.5">
                          {profMacros.proteinG} g
                        </span>
                        <span className="text-[9px] text-zinc-400 tabular-nums block mt-0.5">
                          {protPct}% • {protPerKg} g/kg
                        </span>
                      </div>

                      <div className="bg-zinc-900/80 border border-zinc-800/80 rounded-xl p-2.5 text-center">
                        <span className="text-[10px] font-semibold text-orange-300 block">Carboidratos</span>
                        <span className="text-sm font-extrabold tabular-nums text-zinc-100 block mt-0.5">
                          {profMacros.carbsG} g
                        </span>
                        <span className="text-[9px] text-zinc-400 tabular-nums block mt-0.5">
                          {carbPct}% • {profMacros.carbsG * 4} kcal
                        </span>
                      </div>

                      <div className="bg-zinc-900/80 border border-zinc-800/80 rounded-xl p-2.5 text-center">
                        <span className="text-[10px] font-semibold text-purple-300 block">Gorduras</span>
                        <span className="text-sm font-extrabold tabular-nums text-zinc-100 block mt-0.5">
                          {profMacros.fatG} g
                        </span>
                        <span className="text-[9px] text-zinc-400 tabular-nums block mt-0.5">
                          {fatPct}% • {profMacros.fatG * 9} kcal
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })()}

              <div className="bg-zinc-950/60 border border-zinc-800/60 rounded-2xl p-3.5 space-y-1.5">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-[11px] text-zinc-400 block">IMC Calculado</span>
                    <span className="text-lg font-bold tabular-nums text-zinc-100">{bmi}</span>
                  </div>
                  <div className="text-right">
                    <span className={'text-xs font-semibold block ' + getBmiLabel(bmi).color}>
                      {getBmiLabel(bmi).text}
                    </span>
                    <span className="text-[11px] text-orange-300 font-medium block mt-0.5">
                      Direção média: {bmiGuidance.suggestedLabel}
                    </span>
                  </div>
                </div>
                <p className="text-[10px] text-zinc-500 leading-relaxed pt-0.5">
                  Meta atual ({formatKcalLabel(state.calorieGoal)}) na faixa de{' '}
                  <strong className="text-zinc-300">{bmiGuidance.currentGoalClassification}</strong> para {state.profile.weight} kg.
                </p>
              </div>
              </>
              )}
            </section>
          </>
        )}
      </main>

      {/* Barra flutuante quando a sessão de treino está minimizada */}
      {activeSession && activeSession.minimized && (
        <div className="fixed bottom-24 left-1/2 -translate-x-1/2 w-[calc(100%-1.5rem)] max-w-md md:max-w-2xl lg:max-w-4xl z-40">
          <button
            type="button"
            onClick={() => setActiveSession((prev) => (prev ? { ...prev, minimized: false } : null))}
            className="w-full bg-zinc-900/95 backdrop-blur-xl border border-emerald-500/40 rounded-2xl px-4 py-3 flex items-center justify-between shadow-xl"
          >
            <div className="flex items-center gap-2.5 text-left">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
              <div>
                <span className="text-xs font-bold text-zinc-100 block">
                  {activeSession.routineName}
                </span>
                <span className="text-[11px] text-emerald-400 font-semibold tabular-nums">
                  Treino em andamento • {formatDurationCompact(activeSession.elapsedSeconds)}
                </span>
              </div>
            </div>
            <span className="px-3 py-1 rounded-xl bg-emerald-500 text-zinc-950 font-bold text-xs">
              Continuar
            </span>
          </button>
        </div>
      )}

      {/* Tela de Sessão Ativa de Treino (estilo Strong) */}
      {activeSession && !activeSession.minimized && (
        <div
          className={
            'fixed inset-0 z-50 overflow-y-auto pb-28 ' +
            (nightMode ? 'bg-[#09090B] text-zinc-100' : 'bg-[#12151C] text-zinc-100')
          }
        >
          <div className="max-w-md md:max-w-2xl lg:max-w-4xl mx-auto min-h-screen flex flex-col">
            {/* Barra superior fixa estilo Strong */}
            <div className="sticky top-0 z-20 bg-zinc-950/95 backdrop-blur-xl border-b border-zinc-800/90 px-4 py-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setActiveSession((prev) => (prev ? { ...prev, minimized: true } : null))
                  }
                  title="Minimizar treino"
                  className="p-2 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-300 hover:text-white"
                >
                  <ChevronDown className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    if (restSeconds === 0) setRestSeconds(restDuration);
                    setRestActive((prev) => !prev);
                  }}
                  className={
                    'px-2.5 py-1.5 rounded-xl border text-xs font-bold tabular-nums flex items-center gap-1.5 ' +
                    (restActive
                      ? 'bg-amber-500/20 border-amber-500/40 text-amber-300'
                      : 'bg-zinc-900 border-zinc-800 text-zinc-300')
                  }
                >
                  <Clock className="w-3.5 h-3.5 text-amber-400" />
                  <span>
                    {String(Math.floor(restSeconds / 60)).padStart(2, '0')}:
                    {String(restSeconds % 60).padStart(2, '0')}
                  </span>
                </button>
              </div>

              <div className="text-center">
                <span className="text-[10px] uppercase tracking-wider text-zinc-400 block">
                  Duração
                </span>
                <span className="text-sm font-extrabold tabular-nums text-zinc-100">
                  {formatDurationCompact(activeSession.elapsedSeconds)}
                </span>
              </div>

              <button
                type="button"
                onClick={completeActiveWorkoutSession}
                className="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-extrabold text-xs tracking-wide transition active:scale-95"
              >
                TERMINAR
              </button>
            </div>

            {/* Corpo da sessão */}
            <div className="p-4 space-y-5 flex-1">
              <div className="space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h2 className="text-xl font-extrabold text-zinc-100 truncate">
                      {activeSession.routineName}
                    </h2>
                    {activeSession.routineFocus && (
                      <p className="text-xs text-zinc-400 mt-0.5">
                        {activeSession.routineFocus}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => setShowSessionSetLegend((prev) => !prev)}
                      title="O que significa AQ, SV e F"
                      aria-label="Explicação de AQ, SV e F"
                      className={
                        'p-1.5 rounded-xl border transition ' +
                        (showSessionSetLegend
                          ? 'bg-sky-500/20 border-sky-500/40 text-sky-300'
                          : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-zinc-200')
                      }
                    >
                      <HelpCircle className="w-4 h-4" />
                    </button>

                    <button
                      type="button"
                      onClick={cancelActiveWorkoutSession}
                      className="px-2.5 py-1.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-[11px] font-semibold"
                    >
                      Cancelar
                    </button>
                  </div>
                </div>

                {showSessionSetLegend && (
                  <div className="bg-zinc-900/95 border border-zinc-800 rounded-2xl p-3 space-y-2 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-300">
                        Tipos de série
                      </span>
                      <button
                        type="button"
                        onClick={() => setShowSessionSetLegend(false)}
                        aria-label="Fechar legenda"
                        className="p-1 rounded-lg text-zinc-400 hover:text-zinc-200"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="space-y-1.5 text-[11px] text-zinc-300">
                      <div className="flex items-start gap-2">
                        <span className="px-1.5 py-0.5 rounded bg-amber-500/15 border border-amber-500/30 text-amber-400 font-extrabold text-[10px] shrink-0">
                          AQ
                        </span>
                        <span>
                          <strong className="text-zinc-100">Aquecimento:</strong> série preparatória para ativar articulação e musculatura.
                        </span>
                      </div>

                      <div className="flex items-start gap-2">
                        <span className="px-1.5 py-0.5 rounded bg-violet-500/15 border border-violet-500/30 text-violet-300 font-extrabold text-[10px] shrink-0">
                          SV
                        </span>
                        <span>
                          <strong className="text-zinc-100">Série válida:</strong> série principal de trabalho considerada no volume.
                        </span>
                      </div>

                      <div className="flex items-start gap-2">
                        <span className="px-1.5 py-0.5 rounded bg-rose-500/15 border border-rose-500/30 text-rose-400 font-extrabold text-[10px] shrink-0">
                          F
                        </span>
                        <span>
                          <strong className="text-zinc-100">Falha:</strong> série levada até a falha muscular (RIR 0).
                        </span>
                      </div>
                    </div>

                    <p className="text-[10px] text-zinc-400 pt-1 border-t border-zinc-800/80">
                      Toque na sigla da série para alternar entre AQ, SV e F.
                    </p>
                  </div>
                )}
              </div>

              {activeSession.exercises.map((ex) => (
                <div
                  key={ex.id}
                  className="bg-zinc-900/70 border border-zinc-800 rounded-3xl p-4 space-y-3"
                >
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-violet-400">
                      {ex.muscle}
                    </span>
                    <h3 className="text-base font-bold text-sky-400">{ex.name}</h3>
                  </div>

                  {/* Cabeçalho estilo Strong com RIR editável (0 a 6) */}
                  <div className="grid grid-cols-12 gap-1 text-[10px] font-bold uppercase tracking-wider text-zinc-400 px-1">
                    <span className="col-span-2">Série</span>
                    <span className="col-span-3">Anterior</span>
                    <span className="col-span-2 text-center">KG</span>
                    <span className="col-span-2 text-center">Reps</span>
                    <span className="col-span-1 text-center">RIR</span>
                    <span className="col-span-2 text-right">Ok</span>
                  </div>

                  <div className="space-y-2.5">
                    {ex.sets.map((s) => {
                      const rirDisplay = Object.prototype.hasOwnProperty.call(rirDrafts, s.id)
                        ? rirDrafts[s.id]
                        : String(s.rir ?? 0);
                      const isSessionRestAnchor = activeSession.activeRestSetId === s.id;
                      const isAQ = s.type === 'AQ';
                      const isFailure = !isAQ && (s.type === 'F' || Number(s.rir) === 0);
                      const setBadgeLabel = isAQ ? 'AQ' : isFailure ? 'F' : 'SV';
                      const isSwiped = swipedSessionSetId === s.id;
                      return (
                        <div key={s.id} className="space-y-1.5">
                          <div
                            className="relative overflow-hidden rounded-xl touch-pan-y"
                            onTouchStart={(e) => {
                              const t = e.touches && e.touches[0];
                              if (!t) return;
                              sessionSetSwipeRef.current = {
                                setId: s.id,
                                startX: t.clientX,
                                startY: t.clientY
                              };
                            }}
                            onTouchMove={(e) => {
                              const t = e.touches && e.touches[0];
                              const st = sessionSetSwipeRef.current;
                              if (!t || st.setId !== s.id) return;
                              const dx = t.clientX - st.startX;
                              const dy = t.clientY - st.startY;
                              if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > 18) {
                                if (dx < -36 && swipedSessionSetId !== s.id) {
                                  setSwipedSessionSetId(s.id);
                                } else if (dx > 28 && swipedSessionSetId === s.id) {
                                  setSwipedSessionSetId(null);
                                }
                              }
                            }}
                            onTouchEnd={() => {
                              sessionSetSwipeRef.current = { setId: null, startX: 0, startY: 0 };
                            }}
                          >
                            <div
                              className={
                                'absolute inset-y-0 right-0 w-14 flex items-center justify-center bg-rose-500/20 border border-rose-500/40 rounded-r-xl transition-opacity duration-200 ' +
                                (isSwiped ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none')
                              }
                            >
                              <button
                                type="button"
                                onClick={() => removeSetFromSessionExercise(ex.id, s.id)}
                                title="Excluir série"
                                aria-label="Excluir série"
                                className="w-9 h-9 rounded-lg bg-rose-500 hover:bg-rose-400 text-white flex items-center justify-center transition active:scale-95"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>

                            <div
                              onClick={() => {
                                if (isSwiped) setSwipedSessionSetId(null);
                              }}
                              style={{
                                transform: isSwiped ? 'translate3d(-3.5rem, 0, 0)' : 'translate3d(0, 0, 0)'
                              }}
                              className={
                                'relative z-10 grid grid-cols-12 gap-1 items-center p-1.5 rounded-xl border transition-transform duration-200 ' +
                                (s.done
                                  ? 'bg-[#0c261d] border-emerald-500/40'
                                  : 'bg-[#0d0d10] border-zinc-800/80')
                              }
                            >
                              <div className="col-span-2">
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    if (isSwiped) {
                                      setSwipedSessionSetId(null);
                                      return;
                                    }
                                    cycleSessionSetType(ex.id, s.id);
                                  }}
                                  title="Toque para alternar entre AQ, SV e F"
                                  className={
                                    'text-[11px] font-extrabold px-2 py-1 rounded-md inline-flex items-center justify-center min-w-[2rem] border transition active:scale-95 ' +
                                    (isAQ
                                      ? 'bg-amber-500/15 text-amber-400 border-amber-500/30'
                                      : isFailure
                                      ? 'bg-rose-500/15 text-rose-400 border-rose-500/30'
                                      : 'bg-violet-500/15 text-violet-300 border-violet-500/30')
                                  }
                                >
                                  {setBadgeLabel}
                                </button>
                              </div>

                              <div className="col-span-3 text-[10px] text-zinc-400 tabular-nums truncate">
                                {s.previousLabel || '—'}
                              </div>

                              <div className="col-span-2">
                                <input
                                  type="number"
                                  min="0" max="999.9" value={s.weight}
                                  onChange={(e) =>
                                    updateSessionSetField(ex.id, s.id, 'weight', e.target.value)
                                  }
                                  className="w-full bg-zinc-900 border border-zinc-700/80 rounded-lg py-1.5 text-center text-xs font-bold tabular-nums text-zinc-100"
                                />
                              </div>

                              <div className="col-span-2">
                                <input
                                  type="number"
                                  min="1" max="999" value={s.reps}
                                  onChange={(e) =>
                                    updateSessionSetField(ex.id, s.id, 'reps', e.target.value)
                                  }
                                  className="w-full bg-zinc-900 border border-zinc-700/80 rounded-lg py-1.5 text-center text-xs font-bold tabular-nums text-zinc-100"
                                />
                              </div>

                              <div className="col-span-1">
                                <input
                                  type="text"
                                  inputMode="numeric"
                                  placeholder="0"
                                  value={rirDisplay}
                                  onChange={(e) => handleRirDraftChange(s.id, e.target.value)}
                                  onBlur={() => commitSessionRirDraft(ex.id, s.id, s.rir)}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                      commitSessionRirDraft(ex.id, s.id, s.rir);
                                      e.currentTarget.blur();
                                    }
                                  }}
                                  className="w-full bg-zinc-900 border border-zinc-700/80 focus:border-sky-400 rounded-lg py-1.5 text-center text-xs font-bold tabular-nums text-zinc-100 focus:outline-none"
                                />
                              </div>

                              <div className="col-span-2 flex justify-end">
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (isSwiped) {
                                      setSwipedSessionSetId(null);
                                      return;
                                    }
                                    toggleSessionSetDone(ex.id, s.id);
                                  }}
                                  className={
                                    'w-8 h-8 rounded-lg flex items-center justify-center transition ' +
                                    (s.done
                                      ? 'bg-emerald-500 text-zinc-950'
                                      : 'bg-zinc-800 text-zinc-400 hover:text-zinc-200')
                                  }
                                >
                                  <Check className="w-4 h-4 stroke-[2.5]" />
                                </button>
                              </div>
                            </div>
                          </div>

                          {/* Barra de descanso logo abaixo da série com Play/Pause, Reiniciar e Editar */}
                          <div className="flex items-center justify-between gap-2 px-2.5 py-1 rounded-xl bg-zinc-950/70 border border-zinc-800/70 text-[11px] tabular-nums">
                            <span className={'font-semibold ' + (isSessionRestAnchor && restActive ? 'text-amber-300' : 'text-sky-400')}>
                              Descanso: {formatDurationCompact(isSessionRestAnchor ? restSeconds : restDuration)}
                            </span>

                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => {
                                  if (isSessionRestAnchor && restActive) {
                                    setRestActive(false);
                                  } else if (isSessionRestAnchor && restSeconds > 0) {
                                    setRestActive(true);
                                  } else {
                                    setActiveSession((prev) => (prev ? { ...prev, activeRestSetId: s.id } : null));
                                    startRestCountdown(s.id, restDuration);
                                  }
                                }}
                                title={isSessionRestAnchor && restActive ? 'Pausar descanso' : 'Iniciar descanso'}
                                className="p-1 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-emerald-400 border border-zinc-800"
                              >
                                {isSessionRestAnchor && restActive ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                              </button>

                              <button
                                type="button"
                                onClick={() => {
                                  setActiveSession((prev) => (prev ? { ...prev, activeRestSetId: s.id } : null));
                                  setRestActive(false);
                                  setRestSeconds(restDuration);
                                }}
                                title="Reiniciar descanso"
                                className="p-1 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-zinc-300 border border-zinc-800"
                              >
                                <RotateCcw className="w-3 h-3" />
                              </button>

                              <button
                                type="button"
                                onClick={() => {
                                  if (inlineRestEditingSetId === s.id) {
                                    setInlineRestEditingSetId(null);
                                  } else {
                                    setInlineRestEditingSetId(s.id);
                                    setInlineRestDraft(String(restDuration));
                                  }
                                }}
                                title="Editar descanso"
                                className="p-1 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-amber-300 border border-zinc-800"
                              >
                                <Pencil className="w-3 h-3" />
                              </button>
                            </div>
                          </div>

                          {inlineRestEditingSetId === s.id && (
                            <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-zinc-950 border border-amber-500/30">
                              <span className="text-[10px] text-zinc-400">Segundos:</span>
                              <input
                                type="text"
                                inputMode="numeric"
                                maxLength={3} value={inlineRestDraft}
                                onChange={(e) => setInlineRestDraft(e.target.value.replace(/[^0-9]/g, ''))}
                                className="w-16 bg-zinc-900 border border-zinc-700 rounded-lg px-2 py-1 text-xs font-bold text-center text-zinc-100"
                              />
                              <button
                                type="button"
                                onClick={() => {
                                  const nextSec = clampRange(Number(inlineRestDraft) || 90, MIN_REST_SEC, MAX_REST_SEC, 90);
                                  setRestDuration(nextSec);
                                  setRestSeconds(nextSec);
                                  setState((prev) => ({ ...prev, restDefaultSeconds: nextSec }));
                                  setInlineRestEditingSetId(null);
                                }}
                                className="ml-auto px-2.5 py-1 rounded-lg bg-amber-400 text-zinc-950 font-bold text-[11px]"
                              >
                                Salvar
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => addSetToSessionExercise(ex.id, 'AQ')}
                      className="py-2 rounded-xl bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 text-xs font-bold text-amber-400"
                    >
                      + Série AQ
                    </button>
                    <button
                      type="button"
                      onClick={() => addSetToSessionExercise(ex.id, 'SV')}
                      className="py-2 rounded-xl bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 text-xs font-bold text-sky-400"
                    >
                      + Adicionar Série
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Tela de Parabéns ao encerrar o treino (estilo Strong adaptado ao ApexPulse) */}
      {workoutCelebration && (
        <div className="fixed inset-0 z-50 bg-[#09090B]/95 backdrop-blur-xl overflow-y-auto p-5 flex flex-col justify-between">
          <div className="max-w-md md:max-w-xl mx-auto w-full space-y-6 my-auto">
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => setWorkoutCelebration(null)}
                className="p-2.5 rounded-2xl bg-zinc-900 border border-zinc-800 text-zinc-300 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
              <span className="px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 text-xs font-bold">
                +{workoutCelebration.xpEarned} XP
              </span>
            </div>

            {/* Animação de estrelas e troféu */}
            <div className="text-center space-y-3 pt-2">
              <div className="relative inline-flex items-center justify-center gap-3 py-2">
                <Sparkles className="w-5 h-5 text-amber-300 animate-ping" />
                <Star className="w-8 h-8 text-amber-400 fill-amber-400 -rotate-12 animate-bounce" />
                <div className="w-16 h-16 rounded-3xl bg-amber-500/15 border border-amber-400/40 flex items-center justify-center shadow-lg shadow-amber-500/20 animate-pulse">
                  <Trophy className="w-9 h-9 text-amber-300" />
                </div>
                <Star className="w-8 h-8 text-amber-400 fill-amber-400 rotate-12 animate-bounce" />
                <Sparkles className="w-5 h-5 text-emerald-300 animate-ping" />
              </div>

              <h2 className="text-3xl font-extrabold tracking-tight text-zinc-100">
                Parabéns!
              </h2>
              <p className="text-sm text-zinc-300">
                Este é o treino número <strong className="text-emerald-400">{workoutCelebration.workoutNumber}</strong>!
              </p>
            </div>

            {/* Cartão de resumo do treino */}
            <div className="bg-zinc-900/90 border border-zinc-800 rounded-3xl p-5 space-y-4 shadow-2xl">
              <div>
                <h3 className="text-lg font-extrabold text-zinc-100">
                  {workoutCelebration.routineName}
                </h3>
                <p className="text-xs text-zinc-400 capitalize mt-0.5">
                  {workoutCelebration.dateLabel}
                </p>
              </div>

              <div className="space-y-2 pt-1">
                <div className="flex items-center justify-between text-xs font-bold text-zinc-300 pb-1 border-b border-zinc-800">
                  <span>Séries</span>
                  <span>Melhor série</span>
                </div>

                {workoutCelebration.exerciseSummaries.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-3 text-xs py-1"
                  >
                    <span className="text-zinc-300 truncate">
                      <strong className="text-zinc-100">{item.setsCount} ×</strong> {item.name}
                    </span>
                    <span className="text-zinc-200 font-semibold tabular-nums shrink-0 flex items-center gap-1.5">
                      <span>{item.bestSetLabel}</span>
                      {item.isPR && (
                        <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 text-[10px] font-extrabold">
                          PR
                        </span>
                      )}
                    </span>
                  </div>
                ))}
              </div>

              <div className="pt-3 border-t border-zinc-800 grid grid-cols-3 gap-2 text-xs tabular-nums">
                <div className="flex items-center gap-1.5 text-zinc-300">
                  <Clock className="w-4 h-4 text-zinc-400" />
                  <span className="font-bold">
                    {formatDurationSummary(workoutCelebration.elapsedSeconds)}
                  </span>
                </div>

                <div className="flex items-center justify-center gap-1.5 text-zinc-300">
                  <Scale className="w-4 h-4 text-zinc-400" />
                  <span className="font-bold">{workoutCelebration.totalVolumeKg} kg</span>
                </div>

                <div className="flex items-center justify-end gap-1.5 text-zinc-300">
                  <Trophy className="w-4 h-4 text-amber-400" />
                  <span className="font-bold">{workoutCelebration.prsCount} PRs</span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setWorkoutCelebration(null)}
              className="w-full py-3.5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-extrabold text-sm transition active:scale-95"
            >
              Concluir e Voltar
            </button>
          </div>
        </div>
      )}

      <nav className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-md md:max-w-2xl lg:max-w-4xl bg-[#09090B]/95 backdrop-blur-xl border-t border-zinc-800/90 px-3 md:px-6 py-3.5 z-40">
        <div className="grid grid-cols-5 gap-1.5">
          {[
            { id: 'today', label: 'Hoje', icon: Flame },
            { id: 'nutrition', label: 'Nutrição', icon: Utensils },
            { id: 'workout', label: 'Treino', icon: Dumbbell },
            { id: 'alarms', label: 'Alarmes', icon: AlarmClock },
            { id: 'profile', label: 'Perfil', icon: User }
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={'flex flex-col items-center justify-center py-2.5 px-1 rounded-2xl transition ' + (
                  active
                    ? 'text-emerald-300 bg-emerald-500/15 border border-emerald-500/35'
                    : 'text-zinc-400 hover:text-zinc-200 border border-transparent'
                )}
              >
                <Icon className="w-5 h-5 mb-1.5" />
                <span className="text-[12px] font-semibold tracking-tight leading-none">
                  {tab.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
