// Modos malucos das Damas: montagem do tabuleiro.
import assert from 'node:assert/strict';
import { checkersChooseAIMove, checkersCountPieces, checkersCreateBoard, checkersGetAllLegalMoves } from '../src/games/checkers.js';
import { CHK_FUN_DEFAULT, checkersCreateFunBoard, checkersNormalizeFun } from '../src/games/checkersModes.js';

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
      for (const guard of [0, 2, 3])
        for (const extra of [0, 2, 4])
          for (const minus of [0, 4])
            for (const chaos of [false, true]) {
              const patch = { side, allKings, guard, extra, minus, chaos };
              const b = make(size, patch);
              for (const p of [1, -1]) {
                const moves = checkersGetAllLegalMoves(b, p);
                assert.ok(moves.length > 0, 'sem lance: ' + JSON.stringify({ size, ...patch }));
                assert.equal(moves[0].captures, 0, 'captura na saída: ' + JSON.stringify({ size, ...patch }));
              }
              b.forEach((row, r) => row.forEach((v, c) => v && assert.equal((r + c) % 2, 1)));
              total++;
            }

// A I.A. responde em um tabuleiro lotado de damas.
for (const level of ['easy', 'master']) {
  assert.ok(checkersChooseAIMove(make(10, { allKings: true, side: 'both', extra: 4 }), level));
}

console.log(`checkers-modes: ok (${total} combinações)`);
