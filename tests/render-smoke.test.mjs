// Abre o app inteiro no jsdom e garante que ele não cai na tela de recuperação
// (pegaria erros como "Cannot access 'x' before initialization").
import assert from 'node:assert/strict';
import path from 'node:path';
import { ROOT, bundle, createDom, sleep } from './helpers/dom.mjs';

const code = await bundle(path.join(ROOT, 'src/main.jsx'));
const { window: w, errors } = createDom();
w.eval(code);
await sleep(1500);

const text = () => w.document.body.textContent || '';
assert.ok(w.document.getElementById('root').innerHTML.length > 500, 'o app não renderizou nada');
assert.ok(!/Recupera/.test(text()), 'app caiu na tela de recuperação: ' + (errors[0] || text().slice(0, 200)));

// Pula o onboarding e confere a tela principal.
const skip = [...w.document.querySelectorAll('button')].find((b) => /^Pular$/.test(b.textContent.trim()));
if (skip) {
  skip.click();
  await sleep(1500);
  assert.ok(!/Recupera/.test(text()), 'app caiu na tela de recuperação após o onboarding: ' + (errors[0] || ''));
  assert.ok(w.document.querySelector('main'), 'tela principal não apareceu');
}

assert.deepEqual(errors, [], 'erros durante a renderização:\n' + errors.join('\n'));
console.log('render-smoke: ok');
process.exit(0);
