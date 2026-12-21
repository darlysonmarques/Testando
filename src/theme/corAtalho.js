import { useEffect, useState } from 'react';
import { DEFAULT_DRINK_PRESETS } from '../data/constants.js';
import { DEFAULT_MEAL_PRESETS } from '../data/defaultMealPresets.js';
import { acentoDoTema, loadTheme, THEME_EVENT } from './theme.js';

export const OURO = '#E2A646';

// Cor do ícone de um atalho. Nos temas dourado e crimson, só quem ainda está na cor padrão vira a cor do tema;
// cor escolhida pela pessoa é mantida.
export function corDoAtalho(preset, padroes, reserva, tema) {
  const cor = preset?.color || reserva;
  const acento = acentoDoTema(tema);
  if (!acento) return cor;
  const original = padroes.find((p) => p.id === preset?.id)?.color || reserva;
  return cor.toLowerCase() === original.toLowerCase() ? acento : cor;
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

// Registros e anéis só guardam a cor: nos temas, as cores de fábrica viram a cor do tema.
export function corDeRegistro(cor, tema) {
  const acento = acentoDoTema(tema);
  return acento && (!cor || CORES_DE_FABRICA.has(cor.toLowerCase())) ? acento : cor;
}
