// Pede o lance ao Web Worker. Se o Worker não existir ou falhar, calcula na própria tela.
import { checkersChooseAIMove } from './checkers.js';

let worker = null;
let pending = null;
let lastId = 0;

/** Interrompe o cálculo em andamento (nova partida, desfazer ou saída do jogo). */
export function checkersCancelAI() {
  if (!pending) return;
  pending = null;
  worker?.terminate();
  worker = null;
}

export function checkersRequestAIMove(args, onMove) {
  checkersCancelAI();
  const id = ++lastId;
  const fallback = () => {
    worker?.terminate();
    worker = null;
    pending = null;
    onMove(checkersChooseAIMove(...args));
  };
  try {
    if (!worker) worker = new Worker(new URL('./checkersWorker.js', import.meta.url), { type: 'module' });
    pending = id;
    worker.onmessage = ({ data }) => {
      if (data.id !== pending) return;
      pending = null;
      onMove(data.move);
    };
    worker.onerror = () => {
      if (pending === id) fallback();
    };
    worker.postMessage({ id, args });
  } catch {
    setTimeout(() => {
      if (lastId === id) fallback();
    }, 0);
  }
}
