// Modos malucos das Damas: mudam apenas a montagem inicial do tabuleiro.
import { checkersCreateBoard, checkersGetAllLegalMoves } from './checkers.js';

export const CHK_FUN_DEFAULT = Object.freeze({
  on: false,
  side: 'p1', // 'p1' | 'p2' | 'both': quem leva a vantagem
  allKings: false,
  guard: 0, // 0 a 4 damas
  extra: 0, // 0 a 4 peças a mais
  minus: 0, // 0 a 4 peças a menos no adversário
  chaos: false,
  shield: false, // uma peça aguenta a primeira captura
  double: false, // jogada dupla a cada 5
  optional: false // captura opcional
});

export function checkersNormalizeFun(raw) {
  const f = raw && typeof raw === 'object' ? raw : {};
  const pick = (v, list) => (list.includes(v) ? v : list[0]);
  const allKings = f.allKings === true;
  const side = pick(f.side, ['p1', 'p2', 'both']);
  const extra = pick(f.extra, [0, 1, 2, 3, 4]);
  return {
    on: f.on === true,
    side,
    allKings,
    guard: allKings ? 0 : pick(f.guard, [0, 1, 2, 3, 4]),
    extra,
    // Para os dois, reforço e desfalque se anulam (e abririam captura na saída).
    minus: side === 'both' && extra ? 0 : pick(f.minus, [0, 1, 2, 3, 4]),
    // Com todas coroadas e sorteadas, quase toda posição já começaria em captura.
    chaos: !allKings && f.chaos === true,
    shield: f.shield === true,
    double: f.double === true,
    optional: f.optional === true
  };
}

export function checkersFunActive(fun) {
  return Boolean(fun && fun.on && (fun.allKings || fun.guard || fun.extra || fun.minus || fun.chaos || fun.shield || fun.double || fun.optional));
}

// No 8×8 só há duas fileiras livres: com os dois reforçados, o limite é 2 para cada.
export function checkersMaxExtra(size, side) {
  return size === 8 && side === 'both' ? 2 : 4;
}

export function checkersFunLabels(fun, size) {
  if (!checkersFunActive(fun)) return [];
  const out = [];
  if (fun.allKings) out.push('Exército de damas');
  if (fun.guard) out.push(`Guarda real ${fun.guard}`);
  if (fun.extra) out.push(`Reforços +${Math.min(fun.extra, checkersMaxExtra(size, fun.side))}`);
  if (fun.minus) out.push(`Desfalque −${fun.minus}`);
  if (fun.chaos) out.push('Caos');
  if (fun.shield) out.push('Escudo');
  if (fun.double) out.push('Turno duplo');
  if (fun.optional) out.push('Captura opcional');
  return out;
}

const winnersOf = (fun) => (fun.side === 'both' ? [1, -1] : [fun.side === 'p2' ? -1 : 1]);

// Regras de partida (as demais vantagens já estão no próprio tabuleiro).
export function checkersRules(fun) {
  const active = checkersFunActive(fun);
  return {
    double: active && fun.double ? winnersOf(fun) : [],
    optional: active && fun.optional ? winnersOf(fun) : []
  };
}

const darkSquares = (size, rows) => {
  const out = [];
  rows.forEach((r) => {
    for (let c = 0; c < size; c++) if ((r + c) % 2 === 1) out.push([r, c]);
  });
  return out;
};

const shuffle = (list, random) => {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

// Casas de um jogador, da fileira de trás para a da frente.
const squaresOf = (board, player) => {
  const out = [];
  const n = board.length;
  for (let i = 0; i < n; i++) {
    const r = player === 1 ? n - 1 - i : i;
    for (let c = 0; c < n; c++) if (board[r][c] * player > 0) out.push([r, c]);
  }
  return out;
};

// Nenhum lado começa podendo capturar nem sem lance.
const isFairStart = (board) =>
  [1, -1].every((p) => {
    const moves = checkersGetAllLegalMoves(board, p);
    return moves.length > 0 && moves[0].captures === 0;
  });

function scatter(board, random) {
  const n = board.length;
  const half = (rows) => darkSquares(n, rows);
  const top = half(Array.from({ length: n / 2 }, (_, i) => i));
  const bottom = half(Array.from({ length: n / 2 }, (_, i) => n / 2 + i));
  const mine = squaresOf(board, 1).map(([r, c]) => board[r][c]);
  const theirs = squaresOf(board, -1).map(([r, c]) => board[r][c]);

  for (let attempt = 0; attempt < 500; attempt++) {
    const next = Array.from({ length: n }, () => Array(n).fill(0));
    shuffle(bottom, random).slice(0, mine.length).forEach(([r, c], i) => (next[r][c] = mine[i]));
    shuffle(top, random).slice(0, theirs.length).forEach(([r, c], i) => (next[r][c] = theirs[i]));
    if (isFairStart(next)) return next;
  }
  return board;
}

export function checkersCreateFunBoard(size, rawFun, random = Math.random) {
  const board = checkersCreateBoard(size);
  const fun = checkersNormalizeFun(rawFun);
  if (!checkersFunActive(fun)) return board;

  const winners = winnersOf(fun);
  const losers = fun.side === 'both' ? [1, -1] : [-winners[0]];

  // Desfalque: saem as peças da frente.
  if (fun.minus) {
    losers.forEach((p) => {
      squaresOf(board, p).slice(-fun.minus).forEach(([r, c]) => (board[r][c] = 0));
    });
  }

  // Reforços: entram na fileira livre do próprio lado.
  const extra = Math.min(fun.extra, checkersMaxExtra(size, fun.side));
  if (extra) {
    winners.forEach((p) => {
      const row = p === 1 ? size / 2 : size / 2 - 1;
      darkSquares(size, [row]).slice(0, extra).forEach(([r, c]) => (board[r][c] = p));
    });
  }

  winners.forEach((p) => {
    const own = squaresOf(board, p);
    const crowned = fun.allKings ? own : own.slice(0, fun.guard);
    crowned.forEach(([r, c]) => (board[r][c] = p * 2));
    if (fun.shield) {
      // Escudo na peça mais avançada e mais central.
      const center = (size - 1) / 2;
      const front = squaresOf(board, p);
      const frontRow = front[front.length - 1][0];
      const [r, c] = front
        .filter(([row]) => row === frontRow)
        .sort((a, b) => Math.abs(a[1] - center) - Math.abs(b[1] - center))[0];
      board[r][c] += p * 2;
    }
  });

  return fun.chaos ? scatter(board, random) : board;
}
