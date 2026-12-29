import { useEffect, useRef } from 'react';

// Pedido de "abrir isto" feito de fora (ex.: Pendências). O card dono do painel o consome,
// mesmo que só seja montado depois da troca de aba.
const VALID_MS = 2000;
// Tempo para a tela rolar até o card antes de o painel subir.
const OPEN_DELAY_MS = 650;
let pending = null;
const listeners = new Set();

export const requestOpen = (type, refId) => {
  pending = { type, refId, at: Date.now() };
  listeners.forEach((fn) => fn());
};

export function useOpenRequest(type, handler) {
  const ref = useRef(handler);
  ref.current = handler;
  useEffect(() => {
    const consume = () => {
      if (!pending || pending.type !== type || Date.now() - pending.at > VALID_MS) return;
      const { refId } = pending;
      pending = null;
      // O handler prepara a tela já; se devolver uma função, ela abre o painel depois da rolagem.
      const openLater = ref.current(refId);
      if (typeof openLater === 'function') setTimeout(openLater, OPEN_DELAY_MS);
    };
    consume();
    listeners.add(consume);
    return () => listeners.delete(consume);
  }, [type]);
}

/** Rola até um item de dentro de um painel que acabou de abrir. */
export const scrollInSheet = (id) => {
  setTimeout(() => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 420);
};
