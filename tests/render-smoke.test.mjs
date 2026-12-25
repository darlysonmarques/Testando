// Abre o app inteiro no jsdom e garante que ele não cai na tela de recuperação
// (pegaria erros como "Cannot access 'x' before initialization").
// Além da abertura, navega pelas telas e sheets mais sujeitos a esse tipo de erro:
// Metabolismo e atividade, Configurações do app, Permissões, Backup, Dados biométricos e Editar médias.
import assert from 'node:assert/strict';
import path from 'node:path';
import { ROOT, bundle, createDom, sleep } from './helpers/dom.mjs';

const code = await bundle(path.join(ROOT, 'src/main.jsx'));
const { window: w, errors } = createDom();
w.eval(code);
await sleep(1500);

const text = () => w.document.body.textContent || '';
const $ = (sel) => w.document.querySelector(sel);
const allButtons = () => [...w.document.querySelectorAll('button')];
const matches = (b, re) =>
  re.test((b.textContent || '').trim()) || re.test(b.getAttribute('title') || '') || re.test(b.getAttribute('aria-label') || '');
const noRecovery = (what) =>
  assert.ok(!/Recupera/.test(text()), `app caiu na tela de recuperação em "${what}": ` + (errors[0] || text().slice(0, 200)));

async function click(el, what) {
  assert.ok(el, `elemento não encontrado: ${what}`);
  el.click();
  await sleep(400);
  noRecovery(what);
}
async function clickButton(re, what) {
  await click(allButtons().find((b) => matches(b, re)), what);
}
async function goToTab(label) {
  const nav = $('nav');
  assert.ok(nav, 'barra de navegação não encontrada');
  await click([...nav.querySelectorAll('button')].find((b) => (b.textContent || '').trim() === label), `aba ${label}`);
}
// Fecha o overlay/sheet do topo, como o botão voltar do Android.
async function back() {
  assert.equal(typeof w.__axionHandleBack, 'function', 'o app deveria expor __axionHandleBack');
  w.__axionHandleBack();
  await sleep(400);
}
// Cards recolhíveis do Perfil: o botão "Abrir" fica na mesma <section> do título (h3).
async function openCard(title) {
  const h = [...w.document.querySelectorAll('h3')].find((x) => (x.textContent || '').trim() === title);
  assert.ok(h, `card não encontrado: ${title}`);
  const section = h.closest('section');
  assert.ok(section, `card sem <section>: ${title}`);
  await click([...section.querySelectorAll('button')].find((b) => (b.textContent || '').trim() === 'Abrir'), `abrir ${title}`);
}

assert.ok(w.document.getElementById('root').innerHTML.length > 500, 'o app não renderizou nada');
noRecovery('abertura');

// Pula o onboarding e confere a tela principal.
const skip = allButtons().find((b) => /^Pular$/.test(b.textContent.trim()));
if (skip) {
  skip.click();
  await sleep(1500);
  noRecovery('após o onboarding');
  assert.ok(w.document.querySelector('main'), 'tela principal não apareceu');
}

// ---- Nutrição: Meta de calorias -> Metabolismo e atividade (tela cheia) ----
await goToTab('Nutrição');
const goalSection = [...w.document.querySelectorAll('section')].find((s) => /Objetivo Calórico/.test(s.textContent || ''));
assert.ok(goalSection, 'card "Objetivo Calórico" não encontrado na aba Nutrição');
await click([...goalSection.querySelectorAll('button')].find((b) => (b.textContent || '').trim() === 'Abrir'), 'abrir Meta de calorias');
await clickButton(/Metabolismo e atividade/, 'Metabolismo e atividade');
assert.ok($('#overlay-activity'), 'tela Metabolismo e atividade não abriu');
assert.ok(/Como você considera seu metabolismo/.test(text()), 'conteúdo da tela Metabolismo e atividade não apareceu');
await back();
assert.ok(!$('#overlay-activity'), 'o voltar deveria fechar Metabolismo e atividade');
await clickButton(/Editar médias/, 'Editar médias');
assert.ok(/Metas de calorias por fase/.test(text()), 'sheet Editar médias não abriu');
await back();
await back(); // fecha Meta de calorias

// ---- Perfil: Configurações do app, privacidade, Permissões ----
await goToTab('Perfil');
await clickButton(/^Configurações do app$/, 'engrenagem de Configurações do app');
const blurToggle = $('[data-testid="privacy-blur-toggle"]');
assert.ok(blurToggle, 'interruptor "Borrar app nos recentes" não apareceu nas configurações');
assert.equal(blurToggle.textContent.trim(), 'Ativado', 'o borrão deve vir ativado por padrão');
await click(blurToggle, 'desativar borrão');
assert.equal($('[data-testid="privacy-blur-toggle"]').textContent.trim(), 'Desativado');
assert.equal(w.localStorage.getItem('axion_privacy_blur_v1'), '0');
await click($('[data-testid="privacy-blur-toggle"]'), 'reativar borrão');
assert.equal($('[data-testid="privacy-blur-toggle"]').textContent.trim(), 'Ativado');
assert.equal(w.localStorage.getItem('axion_privacy_blur_v1'), '1');

// A camada web do borrão acompanha a visibilidade do app.
const root = w.document.documentElement;
Object.defineProperty(w.document, 'visibilityState', { value: 'hidden', configurable: true });
w.document.dispatchEvent(new w.Event('visibilitychange'));
assert.ok(root.classList.contains('axion-bg-blur'), 'app em segundo plano deveria ganhar a classe axion-bg-blur');
Object.defineProperty(w.document, 'visibilityState', { value: 'visible', configurable: true });
w.document.dispatchEvent(new w.Event('visibilitychange'));
assert.ok(!root.classList.contains('axion-bg-blur'), 'ao voltar para o app a classe axion-bg-blur deveria sair');

await clickButton(/^Gerenciar$/, 'Gerenciar permissões');
assert.ok($('#overlay-permissions'), 'tela de Permissões não abriu');
await back();
assert.ok(!$('#overlay-permissions'), 'o voltar deveria fechar a tela de Permissões');
await back(); // fecha Configurações do app

// ---- Perfil: Backup e Dados biométricos ----
await openCard('Backup e armazenamento');
assert.ok($('[data-testid="auto-backup-toggle"]'), 'controle do backup automático não apareceu');
assert.ok(/Backup automático/.test(text()), 'seção de backup automático não apareceu');
await clickButton(/^Agora não$/, 'fechar convite do backup');
await back();
await openCard('Dados biométricos');
assert.ok(/Gênero/.test(text()), 'sheet Dados biométricos não abriu');
await back();

// ---- Estudos: telas próprias e voltar em dois passos ----
await goToTab('Hoje');
await clickButton(/^Estudos$/, 'abrir Estudos');
await clickButton(/^Cronômetro$/, 'Estudos > Cronômetro');
assert.ok($('[aria-label="Voltar para o painel de Estudos"]'), 'Cronômetro deveria abrir em tela própria');
assert.ok(!allButtons().some((b) => b.textContent.trim() === 'Matérias'), 'a grade do painel não deveria aparecer no Cronômetro');
await back();
assert.ok(allButtons().some((b) => b.textContent.trim() === 'Matérias'), 'o primeiro voltar deveria ir ao painel');
assert.ok($('[aria-label="Voltar para Hoje"]'), 'painel de Estudos deveria ter o voltar para Hoje');
await back();
assert.ok(!$('[aria-label="Voltar para Hoje"]'), 'o segundo voltar deveria ir para Hoje');

// ---- Cárdio: o sheet de configuração não abre sozinho ----
await goToTab('Treino');
await clickButton(/^Cárdio$/, 'subaba Cárdio');
assert.ok(!$('[role="dialog"]'), 'o sheet de cárdio não deveria abrir sozinho');
await clickButton(/^Configurar cárdio$/, 'Configurar cárdio');
assert.ok($('[role="dialog"]'), 'o sheet de cárdio deveria abrir pelo botão');
await back();

assert.deepEqual(errors, [], 'erros durante a renderização:\n' + errors.join('\n'));
console.log('render-smoke: ok');
process.exit(0);
