// ============================================================
// MOTOR DO JOGO DA VELHA
//  • 3×3 com 3 em linha — Normal, Médio e Imbatível (Minimax)
//  • 9×9 com 5 em linha — I.A. por padrões (janelas de 5 casas)
// ============================================================

export const TTT_SIZES = [3, 9];
export const TTT_DIFFICULTIES = ['normal', 'medium', 'unbeatable'];

// 3 em linha no 3×3; 5 em linha nos tabuleiros maiores
export function tttWinLength(size) {
  return size === 3 ? 3 : 5;
}

export function tttCreateCells(size = 3) {
  return Array(size * size).fill(null);
}

// Mantido por compatibilidade (linhas vencedoras do 3×3)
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

const DIRS = [
  [0, 1],
  [1, 0],
  [1, 1],
  [1, -1]
];

export function tttEvaluateResult(cells, size = 3, winLen = tttWinLength(size)) {
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const sym = cells[r * size + c];
      if (!sym) continue;
      for (let d = 0; d < 4; d++) {
        const dr = DIRS[d][0];
        const dc = DIRS[d][1];
        const endR = r + dr * (winLen - 1);
        const endC = c + dc * (winLen - 1);
        if (endR < 0 || endR >= size || endC < 0 || endC >= size) continue;
        let k = 1;
        while (k < winLen && cells[(r + dr * k) * size + (c + dc * k)] === sym) k++;
        if (k === winLen) {
          const line = [];
          for (let i = 0; i < winLen; i++) line.push((r + dr * i) * size + (c + dc * i));
          return { winner: sym, line };
        }
      }
    }
  }
  if (cells.every((cell) => cell !== null)) {
    return { winner: 'draw', line: [] };
  }
  return { winner: null, line: [] };
}

// ------------------------------------------------------------
// I.A. para tabuleiro 9×9 (5 em linha) — Normal, Médio e Imbatível
// ------------------------------------------------------------

const WIN_SCORE = 1000000;

function windowScore(cells, size, winLen, r, c, sym) {
  let total = 0;
  for (let d = 0; d < 4; d++) {
    const dr = DIRS[d][0];
    const dc = DIRS[d][1];
    for (let off = 0; off < winLen; off++) {
      const sr = r - dr * off;
      const sc = c - dc * off;
      const er = sr + dr * (winLen - 1);
      const ec = sc + dc * (winLen - 1);
      if (sr < 0 || sr >= size || sc < 0 || sc >= size) continue;
      if (er < 0 || er >= size || ec < 0 || ec >= size) continue;
      let own = 0;
      let blocked = false;
      for (let k = 0; k < winLen; k++) {
        const rr = sr + dr * k;
        const cc = sc + dc * k;
        if (rr === r && cc === c) {
          own++;
          continue;
        }
        const v = cells[rr * size + cc];
        if (v === sym) own++;
        else if (v !== null) {
          blocked = true;
          break;
        }
      }
      if (blocked) continue;
      if (own >= winLen) total += WIN_SCORE;
      else if (own === winLen - 1) total += 5000;
      else if (own === winLen - 2) total += 400;
      else if (own === winLen - 3) total += 30;
      else total += 3;
    }
  }
  return total;
}

function candidateCells(cells, size) {
  const stones = [];
  for (let i = 0; i < cells.length; i++) if (cells[i] !== null) stones.push(i);
  if (stones.length === 0) return [];
  const radius = 2;
  const seen = new Set();
  const out = [];
  for (let s = 0; s < stones.length; s++) {
    const sr = Math.floor(stones[s] / size);
    const sc = stones[s] % size;
    for (let dr = -radius; dr <= radius; dr++) {
      for (let dc = -radius; dc <= radius; dc++) {
        const rr = sr + dr;
        const cc = sc + dc;
        if (rr < 0 || rr >= size || cc < 0 || cc >= size) continue;
        const idx = rr * size + cc;
        if (cells[idx] !== null || seen.has(idx)) continue;
        seen.add(idx);
        out.push(idx);
      }
    }
  }
  return out;
}

function chooseLargeBoardMove(cells, size, winLen, difficulty, aiSymbol) {
  const human = aiSymbol === 'O' ? 'X' : 'O';
  const normDiff = TTT_DIFFICULTIES.includes(difficulty) ? difficulty : 'unbeatable';
  const empties = [];
  for (let i = 0; i < cells.length; i++) if (cells[i] === null) empties.push(i);
  if (empties.length === 0) return -1;

  const center = Math.floor(size / 2) * size + Math.floor(size / 2);
  if (empties.length === cells.length) return center;

  let cands = candidateCells(cells, size);
  if (cands.length === 0) cands = empties;

  const scored = cands.map((idx) => {
    const r = Math.floor(idx / size);
    const c = idx % size;
    const atk = windowScore(cells, size, winLen, r, c, aiSymbol);
    const def = windowScore(cells, size, winLen, r, c, human);
    return { idx, r, c, atk, def };
  });

  const win = scored.find((s) => s.atk >= WIN_SCORE);
  if (win) return win.idx;

  const mustBlock = scored.filter((s) => s.def >= WIN_SCORE);
  if (mustBlock.length > 0) {
    if (normDiff === 'unbeatable') return mustBlock[0].idx;
    if (normDiff === 'medium' && Math.random() < 0.9) return mustBlock[0].idx;
    if (normDiff === 'normal' && Math.random() < 0.65) return mustBlock[0].idx;
  }

  const defWeight = normDiff === 'unbeatable' ? 1.1 : normDiff === 'medium' ? 0.9 : 0.65;
  const mid = (size - 1) / 2;
  scored.forEach((s) => {
    s.h = s.atk + s.def * defWeight + (2 - (Math.abs(s.r - mid) + Math.abs(s.c - mid)) * 0.1);
  });
  scored.sort((a, b) => b.h - a.h);

  if (normDiff === 'normal') {
    if (Math.random() < 0.25) {
      return scored[Math.floor(Math.random() * Math.min(scored.length, 10))].idx;
    }
    const pool = scored.slice(0, 4);
    return pool[Math.floor(Math.random() * pool.length)].idx;
  }

  if (normDiff === 'medium') {
    const pool = scored.slice(0, 2);
    return pool[Math.floor(Math.random() * pool.length)].idx;
  }

  const top = scored.slice(0, 10);
  let bestIdx = top[0].idx;
  let bestVal = -Infinity;
  const work = cells.slice();
  for (let i = 0; i < top.length; i++) {
    const t = top[i];
    work[t.idx] = aiSymbol;
    let oppBest = 0;
    const oppCands = candidateCells(work, size);
    for (let j = 0; j < oppCands.length; j++) {
      const oi = oppCands[j];
      const sc = windowScore(work, size, winLen, Math.floor(oi / size), oi % size, human);
      if (sc > oppBest) oppBest = sc;
    }
    work[t.idx] = null;
    const val = t.h - oppBest * 0.9 + Math.random() * 0.35;
    if (val > bestVal) {
      bestVal = val;
      bestIdx = t.idx;
    }
  }
  return bestIdx;
}

// ------------------------------------------------------------
// Escolha da jogada da I.A. (3×3: Normal, Médio e Imbatível)
// ------------------------------------------------------------
export function tttChooseAIMove(cells, difficulty, aiSymbol = 'O', size = 3, winLen = tttWinLength(size)) {
  const normDiff = TTT_DIFFICULTIES.includes(difficulty) ? difficulty : 'unbeatable';
  if (size !== 3) {
    return chooseLargeBoardMove(cells, size, winLen, normDiff, aiSymbol);
  }

  const humanSymbol = aiSymbol === 'O' ? 'X' : 'O';
  const emptyIndices = [];
  for (let i = 0; i < 9; i++) {
    if (cells[i] === null) emptyIndices.push(i);
  }
  if (emptyIndices.length === 0) return -1;

  function findWinningMove(boardState, sym) {
    for (let i = 0; i < 9; i++) {
      if (boardState[i] !== null) continue;
      const copy = boardState.slice();
      copy[i] = sym;
      if (tttEvaluateResult(copy, 3, 3).winner === sym) return i;
    }
    return -1;
  }

  function minimaxScored(boardState, depth, isMaximizing) {
    const res = tttEvaluateResult(boardState, 3, 3);
    if (res.winner === aiSymbol) return 10 - depth;
    if (res.winner === humanSymbol) return depth - 10;
    if (res.winner === 'draw') return 0;

    if (isMaximizing) {
      let best = -Infinity;
      for (let i = 0; i < 9; i++) {
        if (boardState[i] !== null) continue;
        boardState[i] = aiSymbol;
        const score = minimaxScored(boardState, depth + 1, false);
        boardState[i] = null;
        if (score > best) best = score;
      }
      return best;
    } else {
      let best = Infinity;
      for (let i = 0; i < 9; i++) {
        if (boardState[i] !== null) continue;
        boardState[i] = humanSymbol;
        const score = minimaxScored(boardState, depth + 1, true);
        boardState[i] = null;
        if (score < best) best = score;
      }
      return best;
    }
  }

  function rankMovesByMinimax() {
    const ranked = [];
    const work = cells.slice();
    for (let i = 0; i < emptyIndices.length; i++) {
      const idx = emptyIndices[i];
      work[idx] = aiSymbol;
      const score = minimaxScored(work, 0, false);
      work[idx] = null;
      ranked.push({ idx, score });
    }
    ranked.sort((a, b) => b.score - a.score);
    return ranked;
  }

  const immediateWin = findWinningMove(cells, aiSymbol);
  if (immediateWin >= 0 && normDiff !== 'normal') {
    return immediateWin;
  }

  if (normDiff === 'normal') {
    if (immediateWin >= 0 && Math.random() < 0.8) return immediateWin;
    const immediateBlock = findWinningMove(cells, humanSymbol);
    if (immediateBlock >= 0 && Math.random() < 0.55) return immediateBlock;
    if (emptyIndices.length === 9 && Math.random() < 0.5) {
      return emptyIndices[Math.floor(Math.random() * emptyIndices.length)];
    }
    if (Math.random() < 0.45) {
      return emptyIndices[Math.floor(Math.random() * emptyIndices.length)];
    }
    if (cells[4] === null && Math.random() < 0.5) return 4;
    return emptyIndices[Math.floor(Math.random() * emptyIndices.length)];
  }

  if (normDiff === 'medium') {
    const immediateBlock = findWinningMove(cells, humanSymbol);
    if (immediateBlock >= 0 && Math.random() < 0.85) return immediateBlock;
    if (Math.random() < 0.25) {
      return emptyIndices[Math.floor(Math.random() * emptyIndices.length)];
    }
    const ranked = rankMovesByMinimax();
    const topScore = ranked[0].score;
    const nearBest = ranked.filter((m) => m.score >= topScore - 2);
    const pool = nearBest.length > 0 ? nearBest : ranked.slice(0, Math.min(2, ranked.length));
    return pool[Math.floor(Math.random() * pool.length)].idx;
  }

  if (emptyIndices.length === 9) {
    const openings = [0, 2, 4, 6, 8];
    return openings[Math.floor(Math.random() * openings.length)];
  }

  const ranked = rankMovesByMinimax();
  const bestScore = ranked[0].score;
  const bestMoves = ranked.filter((m) => m.score === bestScore).map((m) => m.idx);
  return bestMoves[Math.floor(Math.random() * bestMoves.length)];
}
