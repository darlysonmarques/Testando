// Auditoria de cores fixas. Só lê o projeto e grava docs/auditoria-cores.{md,csv}.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SKIP = new Set(['node_modules', '.git', 'dist', 'android', 'docs', 'scripts', 'tests']);
const EXT = /\.(jsx?|cjs|mjs|css|html|json|java|xml)$/;
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) =>
  SKIP.has(e.name) || e.name === 'package-lock.json' ? []
    : e.isDirectory() ? walk(path.join(d, e.name))
    : EXT.test(e.name) ? [path.join(d, e.name)] : []);

const PALETTE = 'slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose';
const UTIL = 'bg|text|border(?:-[trblxy])?|ring(?:-offset)?|from|via|to|shadow|fill|stroke|accent|caret|outline|divide|placeholder|decoration';
const RULES = [
  ['classe-tailwind', new RegExp(`\\b(?:${UTIL})-(?:${PALETTE})-\\d{2,3}(?:\\/\\d+)?`, 'g')],
  ['classe-branco-preto', new RegExp(`\\b(?:${UTIL})-(?:white|black)(?![\\w-])(?:\\/\\d+)?`, 'g')],
  ['hex', /(?<!&)#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3,4})\b/g],
  ['rgb-hsl', /\b(?:rgba?|hsla?)\([^)]*\)/g],
  ['nome-de-cor', /(?:fill|stroke|color|background(?:Color)?|fillStyle|strokeStyle)\s*[=:]\s*\{?\s*['"](?:white|black|red|green|blue|yellow|orange|gray)['"]/g],
  ['classe-dinamica', new RegExp(`\\b(?:${UTIL})-\\$\\{[^}]+\\}(?:-\\d+)?`, 'g')],
];

const hits = [];
for (const file of walk(root)) {
  const rel = path.relative(root, file).replaceAll('\\', '/');
  fs.readFileSync(file, 'utf8').split('\n').forEach((line, i) => {
    for (const [tipo, re] of RULES)
      for (const m of line.matchAll(re)) hits.push({ rel, linha: i + 1, tipo, valor: m[0] });
  });
}

const count = (list, key) => [...list.reduce((m, h) => m.set(key(h), (m.get(key(h)) || 0) + 1), new Map())]
  .sort((a, b) => b[1] - a[1]);
const table = (titulo, rows) => `\n## ${titulo}\n\n| Item | Ocorrências |\n|---|---|\n${rows.map(([k, v]) => `| ${k} | ${v} |`).join('\n')}\n`;
const tw = hits.filter((h) => h.tipo === 'classe-tailwind');

const md = `# Auditoria de cores fixas\n\nTotal: ${hits.length} ocorrências em ${new Set(hits.map((h) => h.rel)).size} arquivos. Lista linha a linha em \`auditoria-cores.csv\`.\n`
  + table('Por tipo', count(hits, (h) => h.tipo))
  + table('Paletas do Tailwind', count(tw, (h) => h.valor.match(new RegExp(`-(${PALETTE})-`))[1]))
  + table('Hex mais usados', count(hits.filter((h) => h.tipo === 'hex'), (h) => h.valor.toUpperCase()).slice(0, 30))
  + table('Arquivos: cores fora de classes (edição na etapa 3)', count(hits.filter((h) => !h.tipo.startsWith('classe-t') && h.tipo !== 'classe-branco-preto'), (h) => h.rel))
  + table('Arquivos: todas as ocorrências', count(hits, (h) => h.rel));

fs.mkdirSync(path.join(root, 'docs'), { recursive: true });
fs.writeFileSync(path.join(root, 'docs/auditoria-cores.md'), md);
fs.writeFileSync(path.join(root, 'docs/auditoria-cores.csv'),
  'arquivo,linha,tipo,valor\n' + hits.map((h) => `${h.rel},${h.linha},${h.tipo},"${h.valor.replaceAll('"', '""')}"`).join('\n') + '\n');
console.log(`${hits.length} ocorrências. Relatório em docs/auditoria-cores.md`);
