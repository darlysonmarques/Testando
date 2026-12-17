// Transforma as paletas do Tailwind em variáveis CSS, com a cor original como reserva.
// Um tema novo só precisa redefinir variáveis como --c-zinc-950: "R G B".
export const PALETAS = ['slate', 'zinc', 'red', 'orange', 'amber', 'yellow', 'green', 'emerald', 'teal', 'cyan', 'sky', 'blue', 'indigo', 'violet', 'purple', 'fuchsia', 'pink', 'rose'];

// Superfícies que antes eram hex soltos nas telas.
export const SUPERFICIES = {
  'fundo-cartao': '#171B24',
  'fundo-compartilhar': '#0D1117',
  'fundo-oled': '#09090B',
  'fundo-painel': '#181C26',
  'fundo-serie': '#0D0D10',
  'fundo-serie-feita': '#0C261D',
  'fundo-suave': '#12151C',
};

export function canais(hex) {
  let h = hex.replace('#', '');
  if (h.length === 3) h = [...h].map((c) => c + c).join('');
  if (!/^[0-9a-fA-F]{6}$/.test(h)) throw new Error('Cor não suportada: ' + hex);
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)).join(' ');
}

const variavel = (nome, hex) => `rgb(var(--c-${nome}, ${canais(hex)}) / <alpha-value>)`;

export function coresComVariaveis(colors) {
  const out = { white: variavel('white', colors.white), black: variavel('black', colors.black) };
  for (const [nome, hex] of Object.entries(SUPERFICIES)) out[nome] = variavel(nome, hex);
  for (const p of PALETAS) {
    out[p] = Object.fromEntries(Object.entries(colors[p]).map(([tom, hex]) => [tom, variavel(`${p}-${tom}`, hex)]));
  }
  return out;
}
