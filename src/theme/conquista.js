// Clarão carmim ao bater meta ou subir de nível. Só no tema Crimson, uma vez por dia para cada conquista.
import { loadTheme } from './theme.js';
import { getTodayKey } from '../utils/dates.js';

const CHAVE = 'axion_conquistas';

export function celebrar(id) {
  try {
    const hoje = getTodayKey();
    const salvo = JSON.parse(localStorage.getItem(CHAVE) || 'null');
    const ids = salvo && salvo.dia === hoje ? salvo.ids : [];
    if (ids.includes(id)) return;
    // Marca mesmo fora do Crimson: trocar de tema depois não dispara um clarão atrasado.
    localStorage.setItem(CHAVE, JSON.stringify({ dia: hoje, ids: [...ids, id] }));
    if (loadTheme() !== 'crimson') return;
    const el = document.createElement('div');
    el.className = 'apx-conquista';
    el.setAttribute('aria-hidden', 'true');
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 1500);
  } catch (_) { /* efeito visual: nunca pode atrapalhar o registro */ }
}
