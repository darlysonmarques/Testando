// Aviso único de "o app foi para segundo plano" para componentes com estado local.
// Os painéis com estado no App usam collapseAllExpandablePanels; os cards que guardam o
// próprio estado (useState local) se inscrevem aqui para também recolher.
import { useEffect, useRef } from 'react';

const listeners = new Set();
let attached = false;

function emit() {
  listeners.forEach((fn) => {
    try {
      fn();
    } catch (_) {
      /* um ouvinte com erro não pode impedir os demais */
    }
  });
}

function attach() {
  if (attached || typeof document === 'undefined') return;
  attached = true;
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') emit();
  });
  window.addEventListener('pagehide', emit);
}

export function subscribeBackground(fn) {
  attach();
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

// Executa `fn` sempre que o app for minimizado/fechado em segundo plano.
export function useCollapseOnBackground(fn) {
  const ref = useRef(fn);
  ref.current = fn;
  useEffect(() => subscribeBackground(() => ref.current()), []);
}
