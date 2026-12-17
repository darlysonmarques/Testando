import { useEffect, useState } from 'react';
import { DEFAULT_DRINK_PRESETS } from '../data/constants.js';
import { DEFAULT_MEAL_PRESETS } from '../data/defaultMealPresets.js';
import { loadTheme, THEME_EVENT } from './theme.js';

export const OURO = '#E0A82E';

// Cor do ícone de um atalho. No tema dourado, só quem ainda está na cor padrão vira ouro;
// cor escolhida pela pessoa é mantida.
export function corDoAtalho(preset, padroes, reserva, tema) {
  const cor = preset?.color || reserva;
  if (tema !== 'dourado') return cor;
  const original = padroes.find((p) => p.id === preset?.id)?.color || reserva;
  return cor.toLowerCase() === original.toLowerCase() ? OURO : cor;
}

function useTema() {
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
