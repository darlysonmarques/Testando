export const CHECKERS_DIRS = [
  [-1, -1],
  [-1, 1],
  [1, -1],
  [1, 1]
];

// size = 8 (brasileiras/clássicas: 12 peças por jogador) ou 10 (internacionais: 20 peças por jogador)
export function checkersCreateBoard(size = 8) {
  const rows = size / 2 - 1;
  const b = Array.from({ length: size }, () => Array(size).fill(0));
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if ((r + c) % 2 === 1) {
        if (r < rows) b[r][c] = -1;
        else if (r >= size - rows) b[r][c] = 1;
      }
    }
  }
  return b;
}

export function checkersCloneBoard(b) {
  return b.map((row) => row.slice());
}

export function checkersInBounds(r, c, n = 8) {
  return r >= 0 && r < n && c >= 0 && c < n;
}

export function checkersOwner(val) {
  if (val > 0) return 1;
  if (val < 0) return -1;
  return 0;
}

// Valores: ±1 peça, ±2 dama; ±3 e ±4 são as mesmas com escudo (modo maluco).
export function checkersIsKing(val) {
  return Math.abs(val) === 2 || Math.abs(val) === 4;
}

export function checkersHasShield(val) {
  return Math.abs(val) > 2;
}

// O que sobra na casa depois de uma captura: o escudo absorve a primeira.
export function checkersHit(val) {
  return checkersHasShield(val) ? val - Math.sign(val) * 2 : 0;
}

export function checkersCrown(val, row, size) {
  const reached = (val > 0 && row === 0) || (val < 0 && row === size - 1);
  return reached && !checkersIsKing(val) ? val * 2 - (checkersHasShield(val) ? Math.sign(val) * 2 : 0) : val;
}

export function checkersCapturesForPiece(board, r, c) {
  const val = board[r][c];
  const owner = checkersOwner(val);
  if (owner === 0) return [];
  const king = checkersIsKing(val);
  const n = board.length;
  const results = [];

  function dfs(curR, curC, capturedList, steps) {
    let foundNext = false;

    if (!king) {
      for (let d = 0; d < 4; d++) {
        const dr = CHECKERS_DIRS[d][0];
        const dc = CHECKERS_DIRS[d][1];
        const midR = curR + dr;
        const midC = curC + dc;
        const landR = curR + dr * 2;
        const landC = curC + dc * 2;
        if (!checkersInBounds(landR, landC, n)) continue;
        const midVal = board[midR][midC];
        if (checkersOwner(midVal) !== -owner) continue;
        if (capturedList.some((p) => p.r === midR && p.c === midC)) continue;
        const landVal = board[landR][landC];
        const isOrigin = landR === r && landC === c;
        if (landVal === 0 || isOrigin) {
          foundNext = true;
          dfs(
            landR,
            landC,
            capturedList.concat({ r: midR, c: midC }),
            steps.concat({ toR: landR, toC: landC, capR: midR, capC: midC })
          );
        }
      }
    } else {
      for (let d = 0; d < 4; d++) {
        const dr = CHECKERS_DIRS[d][0];
        const dc = CHECKERS_DIRS[d][1];
        let sr = curR + dr;
        let sc = curC + dc;
        let enemy = null;

        while (checkersInBounds(sr, sc, n)) {
          const cellVal = board[sr][sc];
          const isOrigin = sr === r && sc === c;
          const isAlreadyCap = capturedList.some((p) => p.r === sr && p.c === sc);

          if (cellVal === 0 || isOrigin) {
            if (enemy) {
              foundNext = true;
              dfs(
                sr,
                sc,
                capturedList.concat(enemy),
                steps.concat({ toR: sr, toC: sc, capR: enemy.r, capC: enemy.c })
              );
            }
          } else if (isAlreadyCap) {
            break;
          } else if (checkersOwner(cellVal) === -owner) {
            if (enemy) break;
            enemy = { r: sr, c: sc };
          } else {
            break;
          }
          sr += dr;
          sc += dc;
        }
      }
    }

    if (!foundNext && steps.length > 0) {
      results.push({
        fromR: r,
        fromC: c,
        steps,
        captures: capturedList.length
      });
    }
  }

  dfs(r, c, [], []);
  return results;
}

export function checkersQuietMovesForPiece(board, r, c) {
  const val = board[r][c];
  const owner = checkersOwner(val);
  if (owner === 0) return [];
  const king = checkersIsKing(val);
  const n = board.length;
  const moves = [];

  if (!king) {
    const forwardDr = owner === 1 ? -1 : 1;
    const cols = [c - 1, c + 1];
    for (let i = 0; i < cols.length; i++) {
      const nr = r + forwardDr;
      const nc = cols[i];
      if (checkersInBounds(nr, nc, n) && board[nr][nc] === 0) {
        moves.push({
          fromR: r,
          fromC: c,
          steps: [{ toR: nr, toC: nc, capR: -1, capC: -1 }],
          captures: 0
        });
      }
    }
  } else {
    for (let d = 0; d < 4; d++) {
      const dr = CHECKERS_DIRS[d][0];
      const dc = CHECKERS_DIRS[d][1];
      let nr = r + dr;
      let nc = c + dc;
      while (checkersInBounds(nr, nc, n) && board[nr][nc] === 0) {
        moves.push({
          fromR: r,
          fromC: c,
          steps: [{ toR: nr, toC: nc, capR: -1, capC: -1 }],
          captures: 0
        });
        nr += dr;
        nc += dc;
      }
    }
  }

  return moves;
}

// rules.optional / rules.double: lista de jogadores (1, -1) que têm a vantagem.
export function checkersGetAllLegalMoves(board, player, rules) {
  let maxCap = 0;
  const allCaptures = [];
  const n = board.length;

  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (checkersOwner(board[r][c]) !== player) continue;
      const caps = checkersCapturesForPiece(board, r, c);
      for (let i = 0; i < caps.length; i++) {
        if (caps[i].captures > maxCap) maxCap = caps[i].captures;
        allCaptures.push(caps[i]);
      }
    }
  }

  const optional = Boolean(rules?.optional?.includes(player));
  if (maxCap > 0 && !optional) {
    return allCaptures.filter((m) => m.captures === maxCap);
  }

  const quiet = [];
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (checkersOwner(board[r][c]) !== player) continue;
      const qm = checkersQuietMovesForPiece(board, r, c);
      for (let i = 0; i < qm.length; i++) quiet.push(qm[i]);
    }
  }
  return allCaptures.concat(quiet);
}

export const CHECKERS_TURN_START = Object.freeze({ n1: 0, n2: 0, bonus: false });

// Quem joga depois de um lance. Com Turno duplo, a cada 5ª jogada o mesmo lado repete.
export function checkersNextTurn(info, player, rules, board) {
  const key = player === 1 ? 'n1' : 'n2';
  if (info.bonus) return { turn: -player, info: { ...info, bonus: false } };
  const count = info[key] + 1;
  const bonus =
    Boolean(rules?.double?.includes(player)) &&
    count % 5 === 0 &&
    checkersGetAllLegalMoves(board, player, rules).length > 0;
  return { turn: bonus ? player : -player, info: { ...info, [key]: count, bonus } };
}

export function checkersApplyFullMove(board, move) {
  const next = checkersCloneBoard(board);
  const piece = next[move.fromR][move.fromC];
  next[move.fromR][move.fromC] = 0;

  let endR = move.fromR;
  let endC = move.fromC;
  for (let i = 0; i < move.steps.length; i++) {
    const st = move.steps[i];
    if (st.capR >= 0 && st.capC >= 0) {
      next[st.capR][st.capC] = checkersHit(next[st.capR][st.capC]);
    }
    endR = st.toR;
    endC = st.toC;
  }

  next[endR][endC] = checkersCrown(piece, endR, next.length);
  return next;
}

export function checkersCountPieces(board) {
  let p1 = 0;
  let p2 = 0;
  const n = board.length;
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      const v = board[r][c];
      if (v > 0) p1++;
      else if (v < 0) p2++;
    }
  }
  return { p1, p2, total: p1 + p2 };
}

export function checkersEvaluateBoard(board, evalLevel) {
  const n = board.length;
  const last = n - 1;
  const cLo = 2;
  const cHi = n - 3;
  const midLo = n / 2 - 1;
  const midHi = n / 2;
  const startTotal = (n / 2 - 1) * n; // 24 no 8x8, 40 no 10x10
  let score = 0;
  let p1Count = 0;
  let p2Count = 0;
  const detailed = evalLevel >= 1;
  const master = evalLevel >= 2;

  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      let v = board[r][c];
      if (v === 0) continue;
      if (checkersHasShield(v)) {
        score += v < 0 ? 60 : -60;
        v = checkersHit(v);
      }
      const inCenter = r >= cLo && r <= cHi && c >= cLo && c <= cHi;

      if (v === -1) {
        p2Count++;
        score += 100;
        if (detailed) {
          score += r * 7;
          if (r === 0) score += 18;
          if (inCenter) score += 14;
          if (c === 0 || c === last) score += 4;
          if (r === last - 1) score += 14;
        }
        if (master) {
          // Estrutura diagonal apoiada (peças protegidas atrás)
          if (r > 0 && c > 0 && board[r - 1][c - 1] < 0) score += 6;
          if (r > 0 && c < last && board[r - 1][c + 1] < 0) score += 6;
          // Controle central forte
          if (r >= midLo && r <= midHi && c >= cLo && c <= cHi) score += 8;
        }
      } else if (v === -2) {
        p2Count++;
        score += master ? 345 : 330;
        if (detailed) {
          if (inCenter) score += 20;
          if (r === c || r + c === last) score += 10;
        }
        if (master) {
          // Mobilidade aproximada da Dama
          for (let d = 0; d < 4; d++) {
            const nr = r + CHECKERS_DIRS[d][0];
            const nc = c + CHECKERS_DIRS[d][1];
            if (checkersInBounds(nr, nc, n) && board[nr][nc] === 0) score += 5;
          }
        }
      } else if (v === 1) {
        p1Count++;
        score -= 100;
        if (detailed) {
          score -= (last - r) * 7;
          if (r === last) score -= 18;
          if (inCenter) score -= 14;
          if (c === 0 || c === last) score -= 4;
          if (r === 1) score -= 14;
        }
        if (master) {
          if (r < last && c > 0 && board[r + 1][c - 1] > 0) score -= 6;
          if (r < last && c < last && board[r + 1][c + 1] > 0) score -= 6;
          if (r >= midLo && r <= midHi && c >= cLo && c <= cHi) score -= 8;
        }
      } else if (v === 2) {
        p1Count++;
        score -= master ? 345 : 330;
        if (detailed) {
          if (inCenter) score -= 20;
          if (r === c || r + c === last) score -= 10;
        }
        if (master) {
          for (let d = 0; d < 4; d++) {
            const nr = r + CHECKERS_DIRS[d][0];
            const nc = c + CHECKERS_DIRS[d][1];
            if (checkersInBounds(nr, nc, n) && board[nr][nc] === 0) score -= 5;
          }
        }
      }
    }
  }

  if (p1Count === 0) return 50000;
  if (p2Count === 0) return -50000;
  if (detailed && p2Count > p1Count) {
    score += (startTotal - (p1Count + p2Count)) * (master ? 6 : 4);
  } else if (master && p1Count > p2Count) {
    // Quando em desvantagem, evita simplificações excessivas
    score -= (startTotal - (p1Count + p2Count)) * 3;
  }
  return score;
}

export function checkersOrderMoves(moves, board, player) {
  const n = board.length;
  const lo = 2;
  const hi = n - 3;
  const inCenter = (st) => st.toR >= lo && st.toR <= hi && st.toC >= lo && st.toC <= hi;
  return moves.slice().sort((a, b) => {
    let sa = a.captures * 100;
    let sb = b.captures * 100;
    const endA = a.steps[a.steps.length - 1];
    const endB = b.steps[b.steps.length - 1];
    const pieceA = board[a.fromR][a.fromC];
    const pieceB = board[b.fromR][b.fromC];

    if (!checkersIsKing(pieceA) && ((player === -1 && endA.toR === n - 1) || (player === 1 && endA.toR === 0))) sa += 80;
    if (!checkersIsKing(pieceB) && ((player === -1 && endB.toR === n - 1) || (player === 1 && endB.toR === 0))) sb += 80;
    if (inCenter(endA)) sa += 10;
    if (inCenter(endB)) sb += 10;
    return sb - sa;
  });
}

export function checkersChooseAIMove(board, difficulty, rules, turnInfo = CHECKERS_TURN_START) {
  const moves = checkersGetAllLegalMoves(board, -1, rules);
  if (moves.length === 0) return null;
  if (moves.length === 1) return moves[0];

  if (difficulty === 'easy') {
    if (Math.random() < 0.4) {
      return moves[Math.floor(Math.random() * moves.length)];
    }
    let best = moves[0];
    let bestVal = -Infinity;
    for (let i = 0; i < moves.length; i++) {
      const nb = checkersApplyFullMove(board, moves[i]);
      const val = checkersEvaluateBoard(nb, 0) + (Math.random() * 26 - 13);
      if (val > bestVal) {
        bestVal = val;
        best = moves[i];
      }
    }
    return best;
  }

  const counts = checkersCountPieces(board);
  const bigBoard = board.length > 8;
  const isMaster = difficulty === 'master';
  const isHard = difficulty === 'hard';
  const maxDepth = isMaster
    ? (counts.total <= 10 ? 7 : bigBoard ? 5 : 6)
    : isHard
      ? (bigBoard ? 4 : 5)
      : 3;
  const evalLevel = isMaster ? 2 : isHard ? 1 : 0;
  const timeBudgetMs = isMaster ? 550 : isHard ? 380 : 170;
  const maxNodes = isMaster ? 45000 : isHard ? 28000 : 7500;
  const startTime = Date.now();
  let nodes = 0;
  let aborted = false;

  function alphabeta(curBoard, depth, alpha, beta, maximizing, info) {
    nodes++;
    if ((nodes & 255) === 0) {
      if (nodes > maxNodes || Date.now() - startTime > timeBudgetMs) {
        aborted = true;
        return checkersEvaluateBoard(curBoard, evalLevel);
      }
    }

    const player = maximizing ? -1 : 1;
    const legal = checkersGetAllLegalMoves(curBoard, player, rules);
    if (legal.length === 0) {
      return maximizing ? -40000 - depth * 10 : 40000 + depth * 10;
    }

    if (depth <= 0) {
      if (!(evalLevel >= 1 && legal[0].captures > 0 && depth > -2)) {
        return checkersEvaluateBoard(curBoard, evalLevel);
      }
    }

    const ordered = depth >= 2 ? checkersOrderMoves(legal, curBoard, player) : legal;

    if (maximizing) {
      let value = -Infinity;
      for (let i = 0; i < ordered.length; i++) {
        const nextB = checkersApplyFullMove(curBoard, ordered[i]);
        const after = checkersNextTurn(info, player, rules, nextB);
        const childVal = alphabeta(nextB, depth - 1, alpha, beta, after.turn === -1, after.info);
        if (aborted) return value === -Infinity ? checkersEvaluateBoard(curBoard, evalLevel) : value;
        if (childVal > value) value = childVal;
        if (value > alpha) alpha = value;
        if (alpha >= beta) break;
      }
      return value;
    } else {
      let value = Infinity;
      for (let i = 0; i < ordered.length; i++) {
        const nextB = checkersApplyFullMove(curBoard, ordered[i]);
        const after = checkersNextTurn(info, player, rules, nextB);
        const childVal = alphabeta(nextB, depth - 1, alpha, beta, after.turn === -1, after.info);
        if (aborted) return value === Infinity ? checkersEvaluateBoard(curBoard, evalLevel) : value;
        if (childVal < value) value = childVal;
        if (value < beta) beta = value;
        if (alpha >= beta) break;
      }
      return value;
    }
  }

  let orderedRoot = checkersOrderMoves(moves, board, -1);
  let bestMove = orderedRoot[0];

  for (let d = 1; d <= maxDepth; d++) {
    aborted = false;
    let curBest = orderedRoot[0];
    let curBestVal = -Infinity;
    let alpha = -Infinity;

    for (let i = 0; i < orderedRoot.length; i++) {
      const m = orderedRoot[i];
      const nb = checkersApplyFullMove(board, m);
      const after = checkersNextTurn(turnInfo, -1, rules, nb);
      let val = alphabeta(nb, d - 1, alpha, Infinity, after.turn === -1, after.info);
      if (aborted) break;
      if (difficulty === 'medium') val += Math.random() * 6 - 3;
      else if (isHard) val += Math.random() * 1.5 - 0.75;
      else val += Math.random() * 0.4 - 0.2;

      if (val > curBestVal) {
        curBestVal = val;
        curBest = m;
      }
      if (val > alpha) alpha = val;
    }

    if (!aborted) {
      bestMove = curBest;
      const bestIdx = orderedRoot.indexOf(curBest);
      if (bestIdx > 0) {
        orderedRoot = [curBest, ...orderedRoot.slice(0, bestIdx), ...orderedRoot.slice(bestIdx + 1)];
      }
      if (curBestVal > 35000) break;
    } else {
      break;
    }
  }

  return bestMove;
}
