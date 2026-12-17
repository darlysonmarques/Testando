// O botão voltar deve fechar o sheet do topo (o último aberto), um por vez.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { ROOT, bundle, createDom, sleep } from './helpers/dom.mjs';

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'axion-sheet-'));
const entry = path.join(tmp, 'entry.jsx');
fs.writeFileSync(entry, `
import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';
import BottomSheet, { closeTopBottomSheet } from ${JSON.stringify(path.join(ROOT, 'src/components/BottomSheet.jsx'))};
window.__closeTop = closeTopBottomSheet;
function Demo() {
  const [a, setA] = useState(true);
  const [b, setB] = useState(true);
  return (<>
    <BottomSheet open={a} onClose={() => setA(false)} title="Sheet A"><p>conteudo A</p></BottomSheet>
    <BottomSheet open={b} onClose={() => setB(false)} title="Sheet B"><p>conteudo B</p></BottomSheet>
  </>);
}
createRoot(document.getElementById('root')).render(<Demo />);
`);

try {
  const code = await bundle(entry);
  const { window: w, errors } = createDom();
  w.eval(code);
  await sleep(200);
  const has = (t) => (w.document.body.textContent || '').includes(t);
  const act = async (fn) => { fn(); await sleep(100); };

  assert.ok(has('conteudo A') && has('conteudo B'), 'os dois sheets deveriam estar abertos');
  await act(() => assert.equal(w.__closeTop(), true));
  assert.ok(has('conteudo A') && !has('conteudo B'), 'o voltar deveria fechar só o sheet de cima (B)');
  await act(() => assert.equal(w.__closeTop(), true));
  assert.ok(!has('conteudo A') && !has('conteudo B'), 'o segundo voltar deveria fechar o A');
  assert.equal(w.__closeTop(), false, 'sem sheets abertos, o voltar não deve ser consumido');
  assert.deepEqual(errors, []);
  console.log('bottomsheet-back: ok');
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
}
process.exit(0);
