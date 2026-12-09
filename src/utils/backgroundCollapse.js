// Aviso único de "o app foi para segundo plano" para componentes com estado local.
// Os painéis com estado no App usam collapseAllExpandablePanels; os cards que guardam o
// próprio estado (useState local) se inscrevem aqui para também recolher.
import { useEffect, useRef } from 'react';

const listeners = new Set();
let attached = false;
// Seletor de arquivos, câmera e folha de compartilhar são outras telas do Android: o app vai para
// segundo plano enquanto elas estão abertas. Se os painéis recolhessem nesse momento, o <input type="file">
// sairia da tela antes de o usuário escolher e a escolha se perderia (importar backup, foto do diário...).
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
  // Toque em um seletor de arquivo (ou no <label> que o contém): protege os painéis enquanto ele estiver aberto
  document.addEventListener(
    'click',
    (e) => {
      const el = e.target && e.target.closest ? e.target.closest('label, input[type="file"]') : null;
      if (el && (el.matches('input[type="file"]') || el.querySelector('input[type="file"]'))) suppressBackgroundCollapse();
    },
    true
  );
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
