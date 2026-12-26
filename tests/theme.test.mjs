import assert from 'node:assert/strict';
import fs from 'node:fs';
import { PALETAS, canais, coresComVariaveis } from '../src/theme/paletas.js';
import { DEFAULT_THEME, acentoDoTema, loadTheme, resolveTheme } from '../src/theme/theme.js';

assert.equal(canais('#09090B'), '9 9 11');
assert.equal(canais('#fff'), '255 255 255');
assert.throws(() => canais('oklch(0 0 0)'));

const fake = { white: '#fff', black: '#000', ...Object.fromEntries(PALETAS.map((p) => [p, { 500: '#10b981' }])) };
assert.equal(coresComVariaveis(fake).emerald[500], 'rgb(var(--c-emerald-500, 16 185 129) / <alpha-value>)');

assert.equal(resolveTheme('inexistente'), DEFAULT_THEME);
assert.equal(resolveTheme(null), DEFAULT_THEME);
assert.equal(loadTheme(), DEFAULT_THEME); // sem localStorage
console.log('theme: ok');

// Contraste dos pares de texto mais usados no tema dourado (WCAG).
const css = fs.readFileSync('src/theme/dourado.css', 'utf8').split('[data-cores')[0];
// Cinzas não são trocados pelo tema: valem os originais do Tailwind.
assert.ok(!/--c-(zinc|slate|fundo|anel)-/.test(css), 'o tema dourado não pode tingir fundos e cinzas');
const NEUTROS = { 'zinc-100': [244, 244, 245], 'zinc-400': [161, 161, 170], 'zinc-500': [113, 113, 122], 'zinc-900': [24, 24, 27], 'zinc-950': [9, 9, 11] };
const cor = (n) => NEUTROS[n] ?? css.match(new RegExp(`--c-${n}: (\\d+) (\\d+) (\\d+);`)).slice(1).map(Number);
const lum = (c) => c.map((v) => v / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
  .reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
const contraste = (a, b) => { const [x, y] = [lum(cor(a)), lum(cor(b))].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
for (const [texto, fundo, minimo] of [
  ['zinc-100', 'zinc-950', 4.5], ['zinc-400', 'zinc-900', 4.5], ['zinc-500', 'zinc-900', 3],
  ['zinc-950', 'emerald-500', 4.5], ['emerald-300', 'zinc-900', 4.5]
]) assert.ok(contraste(texto, fundo) >= minimo, `contraste baixo: ${texto} sobre ${fundo} = ${contraste(texto, fundo).toFixed(2)}`);
assert.equal(resolveTheme('dourado'), 'dourado');
console.log('contraste: ok');

const atalho = fs.readFileSync('src/theme/corAtalho.js', 'utf8');
const corDoAtalho = new Function('acentoDoTema', `return ${atalho.match(/function corDoAtalho[\s\S]*?\n}/)[0]}`)(acentoDoTema);
const padroes = [{ id: 'a', color: '#FACC15' }];
assert.equal(corDoAtalho({ id: 'a', color: '#FACC15' }, padroes, '#FB923C', 'dourado'), '#E2A646');
assert.equal(corDoAtalho({ id: 'a', color: '#22C55E' }, padroes, '#FB923C', 'dourado'), '#22C55E');
assert.equal(corDoAtalho({ id: 'novo', color: '#FB923C' }, padroes, '#FB923C', 'dourado'), '#E2A646');
assert.equal(corDoAtalho({ id: 'a', color: '#FACC15' }, padroes, '#FB923C', 'padrao'), '#FACC15');
console.log('cor-atalho: ok');

// Botão marcado em dourado (Matriz) e tela nativa do alarme acompanhando o tema.
{
  const cssFonte = fs.readFileSync('src/theme/dourado.css', 'utf8');
  assert.ok(cssFonte.includes('button[data-sel][aria-pressed="true"]'), 'dourado.css sem a regra do botão marcado');
  const nativoFonte = fs.readFileSync('setup-android.cjs', 'utf8');
  assert.ok(nativoFonte.includes('public void setTheme(PluginCall call)'), 'plugin sem setTheme');
  assert.ok(nativoFonte.includes('gold = "dourado".equals('), 'AlarmActivity não lê o tema');
  console.log('theme-alarme-matriz: ok');
}

// Notificações agendadas: ícone dourado só no tema dourado.
{
  const fonte = fs.readFileSync('src/theme/notifColor.js', 'utf8');
  const comCor = new Function('acentoDoTema', `${fonte.match(/function comCorDoTema[\s\S]*?\n}/)[0].replace('tema = loadTheme()', 'tema')}; return comCorDoTema;`)(acentoDoTema);
  const base = { notifications: [{ id: 1 }, { id: 2, iconColor: '#FF0000' }] };
  assert.deepEqual(comCor(base, 'padrao'), base);
  assert.deepEqual(comCor(base, 'dourado').notifications.map((n) => n.iconColor), ['#E2A646', '#FF0000']);
  assert.equal(comCor(undefined, 'dourado'), undefined);
  assert.ok(fs.readFileSync('setup-android.cjs', 'utf8').includes('.setColor(notifGold ?'), 'serviço do alarme sem cor do tema');
  for (const f of ['hooks/useBillReminders.js', 'hooks/useHydrationReminders.js', 'hooks/useFreeMealReminders.js', 'hooks/useClockTimers.js', 'hooks/useSelfCare.js', 'utils/notificationHelpers.js']) {
    assert.ok(!fs.readFileSync('src/' + f, 'utf8').includes('LocalNotifications.schedule('), f + ' agenda sem a cor do tema');
  }
  console.log('theme-notificacoes: ok');
}

// Crimson: registrado, legível e cobrindo tudo que o dourado cobre no app (jogos entram na etapa 2).
{
  assert.equal(resolveTheme('crimson'), 'crimson');
  assert.equal(corDoAtalho({ id: 'a', color: '#FACC15' }, padroes, '#FB923C', 'crimson'), '#F5101F');
  assert.equal(corDoAtalho({ id: 'a', color: '#22C55E' }, padroes, '#FB923C', 'crimson'), '#22C55E');
  const ler = (n) => fs.readFileSync(`src/theme/${n}.css`, 'utf8').replace(/url\("[^"]*"\)/g, 'url()').replace(/\/\*[\s\S]*?\*\//g, '');
  const ouro = ler('dourado').split('[data-theme="dourado"] [data-chk')[0];
  const crimson = ler('crimson');
  assert.ok(!/--c-(zinc|slate|fundo|anel)-/.test(crimson), 'o crimson não troca as variáveis de cinza');
  const variaveis = (s) => new Set(s.match(/--c-[a-z]+-\d+/g));
  assert.deepEqual([...variaveis(ouro)].filter((v) => !variaveis(crimson).has(v)), []);
  const marcas = (s) => new Set(s.match(/\[data-(orn|nav|ativo|abrir|sel|ouro|cores)\b[^\]]*\]/g));
  assert.deepEqual([...marcas(ouro)].filter((m) => !marcas(crimson).has(m)), []);
  const tom = (n) => crimson.match(new RegExp(`--c-${n}: (\\d+) (\\d+) (\\d+);`)).slice(1).map(Number);
  const razao = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
  assert.ok(razao(NEUTROS['zinc-950'], tom('emerald-500')) >= 4.5);
  assert.ok(razao(tom('emerald-300'), NEUTROS['zinc-900']) >= 4.5);
  assert.ok(razao(tom('emerald-400'), NEUTROS['zinc-900']) >= 4.5);
  for (const parada of [[227, 0, 15], [180, 0, 12], [110, 0, 8]]) assert.ok(razao([255, 255, 255], parada) >= 4.5);
  console.log('theme-crimson: ok');
}

// Crimson nos jogos e no Android: mesmas marcações do dourado, sem sobra de cor dourada.
{
  const css = fs.readFileSync('src/theme/crimson.css', 'utf8');
  const ouro = fs.readFileSync('src/theme/dourado.css', 'utf8');
  const marcas = (s) => new Set(s.match(/\[data-(chk|peca|ttt|marca|casa)(="[^"]*")?\]/g));
  assert.deepEqual([...marcas(ouro)].filter((m) => !marcas(css).has(m)), []);
  assert.ok(!/E2A646|226 166 70/i.test(css), 'sobrou dourado no crimson');
  const android = fs.readFileSync('setup-android.cjs', 'utf8');
  assert.ok(android.includes('crimson = "crimson".equals('));
  assert.ok(android.includes('"crimson".equals(theme) ? theme : "padrao"'));
  assert.ok(fs.readFileSync('setup-widgets.cjs', 'utf8').includes('"crimson".equals(tema) ? carmim'));
  console.log('theme-crimson-jogos-android: ok');
}

// Fundo liso e botões com degradê próprio (regressões vistas no aparelho).
{
  const css = fs.readFileSync('src/theme/crimson.css', 'utf8');
  assert.ok(!css.includes('body::before'), 'o fundo da página deve ser liso, como no dourado');
  assert.ok(css.includes('button[class*="bg-gradient-to-b from-"]'), 'botão com degradê próprio sem o vermelho profundo');
  console.log('theme-crimson-fundo-botoes: ok');
}

// Dragão do perfil: arquivo presente e sem bloquear toques.
{
  const css = fs.readFileSync('src/theme/crimson.css', 'utf8');
  assert.ok(fs.existsSync('src/theme/dragao.webp') && css.includes('url("./dragao.webp")'));
  assert.ok(/retrato"\]::before \{[^}]*pointer-events: none/.test(css));
  console.log('theme-crimson-dragao: ok');
}

// Ícone por tema: imagens em todas as densidades e um atalho por tema.
{
  for (const d of ['mdpi', 'hdpi', 'xhdpi', 'xxhdpi', 'xxxhdpi']) {
    for (const t of ['dourado', 'crimson', 'claro']) {
      for (const f of [`ic_${t}.png`, `ic_${t}_round.png`, `ic_${t}_foreground.png`]) {
        assert.ok(fs.existsSync(`assets/android-icons/mipmap-${d}/${f}`), `${d}/${f}`);
      }
    }
  }
  const android = fs.readFileSync('setup-android.cjs', 'utf8');
  for (const nome of ['IconePadrao', 'IconeDourado', 'IconeCrimson', 'IconeClaro']) assert.ok(android.includes(`alias("${nome}"`), nome);
  assert.ok(android.includes('IconeDoTema.aplicar('));
  console.log('icone-por-tema: ok');
}

// Claro: registrado e com contraste mínimo nos pares de texto mais usados.
{
  assert.equal(resolveTheme('claro'), 'claro');
  const css = fs.readFileSync('src/theme/claro.css', 'utf8');
  const tom = (n) => css.match(new RegExp(`--c-${n}: (\\d+) (\\d+) (\\d+);`)).slice(1).map(Number);
  const razao = (a, b) => { const [x, y] = [lum(tom(a)), lum(tom(b))].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
  for (const [texto, fundo] of [
    ['zinc-100', 'zinc-950'], ['zinc-400', 'zinc-900'], ['zinc-500', 'zinc-900'], ['zinc-950', 'emerald-500'],
    ...['emerald', 'amber', 'sky', 'violet', 'rose', 'orange', 'yellow'].map((p) => [`${p}-300`, 'zinc-900'])
  ]) assert.ok(razao(texto, fundo) >= 4.5, `claro: ${texto} sobre ${fundo} = ${razao(texto, fundo).toFixed(2)}`);
  console.log('theme-claro: ok');
}

// Claro no Android: tela do alarme, widgets e barras do sistema.
{
  const android = fs.readFileSync('setup-android.cjs', 'utf8');
  assert.ok(android.includes('claro = "claro".equals('));
  assert.ok(android.includes('screen.setLayerType(View.LAYER_TYPE_HARDWARE, inverter)'));
  assert.ok(android.includes('aplicarBarras("claro".equals(theme))'));
  assert.ok(fs.readFileSync('setup-widgets.cjs', 'utf8').includes('static Bitmap clarear('));
  console.log('theme-claro-android: ok');
}

// Automático por horário: vira no início de cada período e o último atravessa a meia-noite.
{
  const { temaNoHorario } = await import('../src/theme/theme.js');
  const p = [{ inicio: '18:00', tema: 'padrao' }, { inicio: '06:00', tema: 'claro' }, { inicio: '22:00', tema: 'crimson' }];
  for (const [min, tema] of [[0, 'crimson'], [359, 'crimson'], [360, 'claro'], [1079, 'claro'], [1080, 'padrao'], [1320, 'crimson']]) {
    assert.equal(temaNoHorario(p, min), tema, `minuto ${min}`);
  }
  console.log('theme-automatico: ok');
}
