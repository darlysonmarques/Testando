// Aviso único de encerramento do app para componentes com estado local.
// Os painéis com estado no App usam collapseAllExpandablePanels; os cards que guardam o
// próprio estado (useState local) se inscrevem aqui para recolher apenas ao encerrar o app.
import { useEffect, useRef } from 'react';

const listeners = new Set();
let attached = false;
let suppressUntil = 0;

export function suppressBackgroundCollapse(ms = 120000) {
  suppressUntil = Math.max(suppressUntil, Date.now() + ms);
}

function emit() {
  if (Date.now() < suppressUntil) return;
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
  document.addEventListener(
    'click',
    (e) => {
      const el = e.target && e.target.closest ? e.target.closest('label, input[type="file"]') : null;
      if (el && (el.matches('input[type="file"]') || el.querySelector('input[type="file"]'))) suppressBackgroundCollapse();
    },
    true
  );
  // Não recolhe ao deixar o app em segundo plano (visibilitychange); recolhe apenas ao encerrar o app.
  window.addEventListener('pagehide', (e) => {
    if (e && e.persisted) return;
    emit();
  });
  window.addEventListener('beforeunload', emit);
}

export function subscribeBackground(fn) {
  attach();
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

// Executa `fn` apenas quando o app for encerrado.
export function useCollapseOnBackground(fn) {
  const ref = useRef(fn);
  ref.current = fn;
  useEffect(() => subscribeBackground(() => ref.current()), []);
}
