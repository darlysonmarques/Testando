import { Chess } from 'chess.js';
import { chooseMove } from './chessAI.js';

self.onmessage = ({ data }) => {
  self.postMessage(chooseMove(new Chess(data.fen), data.level));
};
