// Transforma as paletas do Tailwind em variáveis CSS, com a cor original como reserva.
// Um tema novo só precisa redefinir variáveis como --c-zinc-950: "R G B".
export const PALETAS = ['slate', 'zinc', 'red', 'orange', 'amber', 'yellow', 'green', 'emerald', 'teal', 'cyan', 'sky', 'blue', 'indigo', 'violet', 'purple', 'fuchsia', 'pink', 'rose'];

export function canais(hex) {
  let h = hex.replace('#', '');
  if (h.length === 3) h = [...h].map((c) => c + c).join('');
  if (!/^[0-9a-fA-F]{6}$/.test(h)) throw new Error('Cor não suportada: ' + hex);
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)).join(' ');
}

const variavel = (nome, hex) => `rgb(var(--c-${nome}, ${canais(hex)}) / <alpha-value>)`;

export function coresComVariaveis(colors) {
  const out = { white: variavel('white', colors.white), black: variavel('black', colors.black) };
  for (const p of PALETAS) {
    out[p] = Object.fromEntries(Object.entries(colors[p]).map(([tom, hex]) => [tom, variavel(`${p}-${tom}`, hex)]));
  }
  return out;
}
