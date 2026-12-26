// Calcula o lance da IA das Damas fora da thread da tela.
import { checkersChooseAIMove } from './checkers.js';

self.onmessage = ({ data }) => {
  const { id, args } = data;
  self.postMessage({ id, move: checkersChooseAIMove(...args) });
};
