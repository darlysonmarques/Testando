// Motor do Xadrez (negamax alfa-beta). Usa a geração interna do chess.js 1.4.0 (versão fixa),
// porque a API pública monta SAN/FEN a cada lance e é lenta demais para a busca.
export const CHESS_LEVELS = [
  { id: 'starter', label: 'Iniciante', depth: 1, ms: 300, blunder: 0.5 },
  { id: 'easy', label: 'Fácil', depth: 2, ms: 600, blunder: 0.15 },
  { id: 'medium', label: 'Médio', depth: 3, ms: 1500, blunder: 0 },
  { id: 'hard', label: 'Difícil', depth: 6, ms: 3000, blunder: 0 }
];
const VALUE = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 };
const MATE = 100000;

const evaluate = (game) => {
  let score = 0;
  for (let sq = 0; sq < 120; sq++) {
    if (sq & 0x88) continue;
    const piece = game._board[sq];
    if (!piece) continue;
    const file = sq & 7;
    const rank = piece.color === 'w' ? 7 - (sq >> 4) : sq >> 4;
    const center = 6 - Math.abs(2 * file - 7) / 2 - Math.abs(2 * rank - 7) / 2;
    let v = VALUE[piece.type];
    if (piece.type === 'p') v += rank * 8 + (file === 3 || file === 4 ? rank * 4 : 0);
    else if (piece.type === 'n' || piece.type === 'b') v += center * 8;
    else if (piece.type === 'k') v += rank === 0 ? 20 : -rank * 8;
    else v += center * 2;
    score += piece.color === game._turn ? v : -v;
  }
  return score;
};

const ordered = (game, onlyCaptures) => {
  const list = game._moves({ legal: true });
  const weight = (m) => (m.captured ? 10 * VALUE[m.captured] - VALUE[m.piece] / 10 : 0) + (m.promotion ? VALUE[m.promotion] : 0);
  return (onlyCaptures ? list.filter((m) => m.captured || m.promotion) : list).sort((a, b) => weight(b) - weight(a));
};

export function chooseMove(game, levelId) {
  const level = CHESS_LEVELS.find((l) => l.id === levelId) || CHESS_LEVELS[1];
  const root = ordered(game);
  if (!root.length) return null;
  const pack = (m) => {
    const name = (i) => 'abcdefgh'[i & 7] + (8 - (i >> 4));
    return { from: name(m.from), to: name(m.to), promotion: m.promotion };
  };
  if (Math.random() < level.blunder) return pack(root[Math.floor(Math.random() * root.length)]);

  const deadline = Date.now() + level.ms;
  let nodes = 0;
  const search = (depth, alpha, beta, ply) => {
    if ((++nodes & 511) === 0 && Date.now() > deadline) throw new Error('tempo');
    const quiet = depth <= 0 && !game._isKingAttacked(game._turn);
    if (quiet) {
      const stand = evaluate(game);
      if (stand >= beta || ply > 8) return stand;
      alpha = Math.max(alpha, stand);
    }
    const moves = ordered(game, quiet);
    if (!moves.length && !quiet) return game._isKingAttacked(game._turn) ? -MATE + ply : 0;
    for (const m of moves) {
      game._makeMove(m);
      let score;
      try { score = -search(depth - 1, -beta, -alpha, ply + 1); } finally { game._undoMove(); }
      if (score >= beta) return score;
      alpha = Math.max(alpha, score);
    }
    return alpha;
  };

  let best = root[0];
  try {
    for (let depth = 1; depth <= level.depth; depth++) {
      let alpha = -Infinity;
      let found = root[0];
      for (const m of root) {
        game._makeMove(m);
        let score;
        try { score = -search(depth - 1, -Infinity, -alpha, 1); } finally { game._undoMove(); }
        if (score > alpha) { alpha = score; found = m; }
      }
      best = found;
      root.splice(root.indexOf(found), 1);
      root.unshift(found);
    }
  } catch (error) {
    if (error.message !== 'tempo') throw error;
  }
  return pack(best);
}
