import { useEffect, useState } from 'react';
import { DEFAULT_DRINK_PRESETS } from '../data/constants.js';
import { DEFAULT_MEAL_PRESETS } from '../data/defaultMealPresets.js';
import { loadTheme, THEME_EVENT } from './theme.js';

export const OURO = '#E2A646';

// Cor do ícone de um atalho. No tema dourado, só quem ainda está na cor padrão vira ouro;
// cor escolhida pela pessoa é mantida.
export function corDoAtalho(preset, padroes, reserva, tema) {
  const cor = preset?.color || reserva;
  if (tema !== 'dourado') return cor;
  const original = padroes.find((p) => p.id === preset?.id)?.color || reserva;
  return cor.toLowerCase() === original.toLowerCase() ? OURO : cor;
}

export function useTema() {
  const [tema, setTema] = useState(loadTheme);
  useEffect(() => {
    const atualizar = () => setTema(loadTheme());
    window.addEventListener(THEME_EVENT, atualizar);
    return () => window.removeEventListener(THEME_EVENT, atualizar);
  }, []);
  return tema;
}

export function useCorBebida() {
  const tema = useTema();
  return (preset) => corDoAtalho(preset, DEFAULT_DRINK_PRESETS, '#38BDF8', tema);
}

export function useCorRefeicao() {
  const tema = useTema();
  return (preset) => corDoAtalho(preset, DEFAULT_MEAL_PRESETS, '#FB923C', tema);
}

const CORES_DE_FABRICA = new Set(
  [...DEFAULT_DRINK_PRESETS, ...DEFAULT_MEAL_PRESETS].map((p) => p.color).concat('#38BDF8', '#FB923C').map((c) => c.toLowerCase())
);

// Registros e anéis só guardam a cor: no tema dourado, as cores de fábrica viram ouro.
export function corDeRegistro(cor, tema) {
  return tema === 'dourado' && (!cor || CORES_DE_FABRICA.has(cor.toLowerCase())) ? OURO : cor;
}
