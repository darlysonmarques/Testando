// Impede que cores fixas voltem às telas nos pontos já migrados.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) =>
  e.isDirectory() ? walk(path.join(d, e.name)) : /\.jsx?$/.test(e.name) && !e.name.startsWith('setup-') ? [path.join(d, e.name)] : []);
const PROIBIDO = [/-\[#[0-9a-fA-F]{3,8}\]/, /\b(stroke|fill|stopColor)="(#|rgba?\((?!var))/];
const falhas = walk('src').filter((f) => !f.endsWith('icons.jsx')).flatMap((f) =>
  fs.readFileSync(f, 'utf8').split('\n').flatMap((l, i) => PROIBIDO.some((r) => r.test(l)) ? [`${f}:${i + 1}`] : []));
assert.deepEqual(falhas, []);
console.log('sem-cor-fixa: ok');
