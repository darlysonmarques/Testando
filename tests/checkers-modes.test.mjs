// Modos malucos das Damas: montagem do tabuleiro.
import assert from 'node:assert/strict';
import { CHECKERS_TURN_START, checkersApplyFullMove, checkersChooseAIMove, checkersCountPieces, checkersCreateBoard, checkersGetAllLegalMoves, checkersNextTurn } from '../src/games/checkers.js';
import { CHK_FUN_DEFAULT, checkersCreateFunBoard, checkersNormalizeFun, checkersRules } from '../src/games/checkersModes.js';

const make = (size, patch) => checkersCreateFunBoard(size, { ...CHK_FUN_DEFAULT, on: true, ...patch });
const kings = (b, p) => b.flat().filter((v) => v === p * 2).length;

// Sem modo, ou sem modificador, o tabuleiro é o clássico.
for (const size of [8, 10]) {
  assert.deepEqual(checkersCreateFunBoard(size, null), checkersCreateBoard(size));
  assert.deepEqual(make(size, {}), checkersCreateBoard(size));
}

assert.equal(kings(make(8, { allKings: true }), 1), 12);
assert.equal(kings(make(8, { allKings: true }), -1), 0);
assert.equal(kings(make(8, { allKings: true, side: 'p2' }), -1), 12);
assert.equal(kings(make(8, { guard: 3 }), 1), 3);
for (const guard of [1, 2, 4]) assert.equal(kings(make(8, { guard }), 1), guard);
assert.equal(checkersCountPieces(make(8, { extra: 4 })).p1, 16);
assert.equal(checkersCountPieces(make(8, { extra: 4, side: 'both' })).p2, 14);
assert.equal(checkersCountPieces(make(10, { extra: 4, side: 'both' })).p2, 24);
assert.equal(checkersCountPieces(make(8, { minus: 4 })).p2, 8);
assert.equal(checkersCountPieces(make(8, { minus: 4 })).p1, 12);
assert.equal(checkersNormalizeFun({ allKings: true, guard: 3, chaos: true }).chaos, false);
assert.equal(checkersNormalizeFun({ guard: 99, extra: -1 }).guard, 0);

// Toda combinação: começa sem captura, com lance para os dois, só em casas escuras.
let total = 0;
for (const size of [8, 10])
  for (const side of ['p1', 'p2', 'both'])
    for (const allKings of [false, true])
      for (const guard of [0, 1, 2, 3, 4])
        for (const extra of [0, 2, 4])
          for (const minus of [0, 4])
            for (const chaos of [false, true])
              for (const shield of [false, true]) {
              const patch = { side, allKings, guard, extra, minus, chaos, shield };
              const b = make(size, patch);
              for (const p of [1, -1]) {
                const moves = checkersGetAllLegalMoves(b, p);
                assert.ok(moves.length > 0, 'sem lance: ' + JSON.stringify({ size, ...patch }));
                assert.equal(moves[0].captures, 0, 'captura na saída: ' + JSON.stringify({ size, ...patch }));
              }
              b.forEach((row, r) => row.forEach((v, c) => v && assert.equal((r + c) % 2, 1)));
              total++;
            }

// Escudo: absorve a primeira captura, depois a peça sai normalmente.
assert.equal(make(8, { shield: true }).flat().filter((v) => v === 3).length, 1);
assert.equal(make(8, { shield: true, side: 'both', allKings: true }).flat().filter((v) => v === -4).length, 1);
const empty = () => Array.from({ length: 8 }, () => Array(8).fill(0));
let b = empty();
b[5][2] = 1;
b[4][3] = -3;
b = checkersApplyFullMove(b, checkersGetAllLegalMoves(b, 1)[0]);
assert.equal(b[4][3], -1);
assert.equal(b[3][4], 1);
// Coroação mantém o escudo.
b = empty();
b[1][2] = 3;
assert.equal(checkersApplyFullMove(b, checkersGetAllLegalMoves(b, 1)[0])[0][1], 4);

// Captura opcional: só para quem tem a vantagem.
b = empty();
b[5][2] = 1;
b[4][3] = -1;
const opt = checkersRules({ on: true, optional: true });
assert.ok(checkersGetAllLegalMoves(b, 1, opt).some((m) => m.captures === 0));
assert.equal(checkersGetAllLegalMoves(b, 1, opt)[0].captures, 1);
assert.ok(checkersGetAllLegalMoves(b, -1, opt).every((m) => m.captures === 1));
assert.ok(checkersGetAllLegalMoves(b, 1, checkersRules({ on: false, optional: true })).every((m) => m.captures === 1));

// Turno duplo: a 5ª e a 10ª jogadas repetem, e a jogada extra não conta.
const rules = checkersRules({ on: true, double: true });
let info = CHECKERS_TURN_START;
const repeats = [];
for (let mine = 1; mine <= 10; mine++) {
  let after = checkersNextTurn(info, 1, rules, checkersCreateBoard(8));
  if (after.turn === 1) {
    repeats.push(mine);
    after = checkersNextTurn(after.info, 1, rules, checkersCreateBoard(8));
  }
  assert.equal(after.turn, -1);
  info = after.info;
}
assert.deepEqual(repeats, [5, 10]);
assert.equal(checkersNextTurn({ n1: 4, n2: 0, bonus: false }, 1, {}, checkersCreateBoard(8)).turn, -1);

// Partidas completas com todas as regras terminam sem lance inválido.
for (const difficulty of ['easy', 'medium']) {
  const fun = { on: true, side: 'both', shield: true, double: true, optional: true };
  const r = checkersRules(fun);
  let board = make(8, fun);
  let turn = -1;
  let state = CHECKERS_TURN_START;
  for (let ply = 0; ply < 60; ply++) {
    const move =
      turn === -1
        ? checkersChooseAIMove(board, difficulty, r, state)
        : checkersGetAllLegalMoves(board, 1, r)[0];
    if (!move) break;
    board = checkersApplyFullMove(board, move);
    ({ turn, info: state } = checkersNextTurn(state, turn, r, board));
  }
}

// A I.A. responde em um tabuleiro lotado de damas.
for (const level of ['easy', 'master']) {
  assert.ok(checkersChooseAIMove(make(10, { allKings: true, side: 'both', extra: 4 }), level));
}

console.log(`checkers-modes: ok (${total} combinações)`);
