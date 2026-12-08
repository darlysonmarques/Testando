// ============================================================
// MOTOR DE JOGO DA VELHA (3x3) — NORMAL & IMBATÍVEL (MINIMAX)
// ============================================================

export const TTT_WIN_LINES = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6]
];

export function tttEvaluateResult(cells) {
  for (let i = 0; i < TTT_WIN_LINES.length; i++) {
    const [a, b, c] = TTT_WIN_LINES[i];
    if (cells[a] && cells[a] === cells[b] && cells[a] === cells[c]) {
      return { winner: cells[a], line: TTT_WIN_LINES[i] };
    }
  }
  if (cells.every((cell) => cell !== null)) {
    return { winner: 'draw', line: [] };
  }
  return { winner: null, line: [] };
}

export function tttChooseAIMove(cells, difficulty, aiSymbol = 'O') {
  const humanSymbol = aiSymbol === 'O' ? 'X' : 'O';
  const emptyIndices = [];
  for (let i = 0; i < 9; i++) {
    if (cells[i] === null) emptyIndices.push(i);
  }
  if (emptyIndices.length === 0) return -1;

  // Vitória imediata em 1 lance
  for (let i = 0; i < emptyIndices.length; i++) {
    const idx = emptyIndices[i];
    const copy = cells.slice();
    copy[idx] = aiSymbol;
    if (tttEvaluateResult(copy).winner === aiSymbol) return idx;
  }

  // Modo Normal: bloqueia na maior parte das vezes, mas abre espaço para garfos/estratégia
  if (difficulty === 'normal') {
    if (Math.random() < 0.72) {
      for (let i = 0; i < emptyIndices.length; i++) {
        const idx = emptyIndices[i];
        const copy = cells.slice();
        copy[idx] = humanSymbol;
        if (tttEvaluateResult(copy).winner === humanSymbol) return idx;
      }
    }
    if (Math.random() < 0.42) {
      return emptyIndices[Math.floor(Math.random() * emptyIndices.length)];
    }
    if (cells[4] === null && Math.random() < 0.65) return 4;
    const corners = [0, 2, 6, 8].filter((c) => cells[c] === null);
    if (corners.length > 0 && Math.random() < 0.6) {
      return corners[Math.floor(Math.random() * corners.length)];
    }
    return emptyIndices[Math.floor(Math.random() * emptyIndices.length)];
  }

  // Modo Imbatível: Minimax perfeito com variação entre lances igualmente ótimos
  if (emptyIndices.length === 9) {
    const openings = [0, 2, 4, 6, 8];
    return openings[Math.floor(Math.random() * openings.length)];
  }

  function minimax(boardState, depth, isMaximizing) {
    const res = tttEvaluateResult(boardState);
    if (res.winner === aiSymbol) return 10 - depth;
    if (res.winner === humanSymbol) return depth - 10;
    if (res.winner === 'draw') return 0;

    if (isMaximizing) {
      let best = -Infinity;
      for (let i = 0; i < 9; i++) {
        if (boardState[i] !== null) continue;
        boardState[i] = aiSymbol;
        const score = minimax(boardState, depth + 1, false);
        boardState[i] = null;
        if (score > best) best = score;
      }
      return best;
    } else {
      let best = Infinity;
      for (let i = 0; i < 9; i++) {
        if (boardState[i] !== null) continue;
        boardState[i] = humanSymbol;
        const score = minimax(boardState, depth + 1, true);
        boardState[i] = null;
        if (score < best) best = score;
      }
      return best;
    }
  }

  let bestScore = -Infinity;
  let bestMoves = [];
  const work = cells.slice();

  for (let i = 0; i < emptyIndices.length; i++) {
    const idx = emptyIndices[i];
    work[idx] = aiSymbol;
    const score = minimax(work, 0, false);
    work[idx] = null;
    if (score > bestScore) {
      bestScore = score;
      bestMoves = [idx];
    } else if (score === bestScore) {
      bestMoves.push(idx);
    }
  }

  return bestMoves[Math.floor(Math.random() * bestMoves.length)];
}
