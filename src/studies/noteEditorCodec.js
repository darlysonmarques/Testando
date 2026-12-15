// Conversão entre o Markdown simples guardado nas anotações de Estudos
// e o HTML usado pelo editor visual (o usuário nunca vê os símbolos * ou #).
//
// Formato salvo (compatível com as notas antigas):
//   **negrito**, *itálico*, ***ambos***, "## Título", "- item"

const escapeHtml = (s) =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const TOKEN_REGEX = /(\*\*\*[^*]+\*\*\*|\*\*[^*]+\*\*|\*[^*\n]+\*|_[^_\n]+_)/g;

function inlineToHtml(text) {
  return String(text)
    .split(TOKEN_REGEX)
    .map((part) => {
      if (!part) return '';
      if (part.length > 6 && part.startsWith('***') && part.endsWith('***')) {
        return `<b><i>${escapeHtml(part.slice(3, -3))}</i></b>`;
      }
      if (part.length > 4 && part.startsWith('**') && part.endsWith('**')) {
        return `<b>${escapeHtml(part.slice(2, -2))}</b>`;
      }
      if (
        part.length > 2 &&
        ((part.startsWith('*') && part.endsWith('*')) || (part.startsWith('_') && part.endsWith('_')))
      ) {
        return `<i>${escapeHtml(part.slice(1, -1))}</i>`;
      }
      return escapeHtml(part);
    })
    .join('');
}

export const EMPTY_EDITOR_HTML = '<div><br></div>';

export function markdownToEditorHtml(markdown) {
  const src = String(markdown || '');
  if (!src) return EMPTY_EDITOR_HTML;
  let html = '';
  let inList = false;
  const closeList = () => {
    if (inList) {
      html += '</ul>';
      inList = false;
    }
  };

  src.split('\n').forEach((raw) => {
    const trimmed = raw.trim();
    const heading = /^#{1,3} (.*)$/.exec(trimmed);
    const item = /^(?:- |\* )(.*)$/.exec(trimmed);
    if (item) {
      if (!inList) {
        html += '<ul>';
        inList = true;
      }
      html += `<li>${inlineToHtml(item[1])}</li>`;
      return;
    }
    closeList();
    if (heading) {
      html += `<div data-h="1">${inlineToHtml(heading[1])}</div>`;
    } else if (trimmed === '') {
      html += EMPTY_EDITOR_HTML;
    } else {
      html += `<div>${inlineToHtml(raw)}</div>`;
    }
  });
  closeList();
  return html || EMPTY_EDITOR_HTML;
}

const BLOCK_TAGS = new Set(['DIV', 'P', 'UL', 'OL', 'LI', 'H1', 'H2', 'H3']);

const isBoldEl = (el) => {
  if (el.tagName === 'B' || el.tagName === 'STRONG') return true;
  const w = el.style && el.style.fontWeight;
  return w === 'bold' || w === 'bolder' || Number(w) >= 600;
};
const isItalicEl = (el) => {
  if (el.tagName === 'I' || el.tagName === 'EM') return true;
  return Boolean(el.style && el.style.fontStyle === 'italic');
};

// Coloca os símbolos rente ao texto (espaços ficam fora), para o Markdown continuar válido.
const wrapMark = (text, mark) => {
  const m = /^(\s*)([\s\S]*?)(\s*)$/.exec(text);
  if (!m || !m[2]) return text;
  return `${m[1]}${mark}${m[2]}${mark}${m[3]}`;
};

function inlineOf(node) {
  if (node.nodeType === 3) return String(node.nodeValue || '').replace(/ /g, ' ').replace(/\n/g, ' ');
  if (node.nodeType !== 1) return '';
  if (node.tagName === 'BR') return '\n';
  let inner = '';
  node.childNodes.forEach((ch) => {
    inner += inlineOf(ch);
  });
  if (!inner || inner === '\n') return inner;
  let out = inner;
  if (isBoldEl(node)) out = wrapMark(out, '**');
  if (isItalicEl(node)) out = wrapMark(out, '*');
  return out;
}

const stripTrailingBreak = (s) => s.replace(/\n$/, '');

export function editorToMarkdown(root) {
  if (!root) return '';
  const lines = [];
  let pending = null;

  const flush = () => {
    if (pending === null) return;
    stripTrailingBreak(pending)
      .split('\n')
      .forEach((l) => lines.push(l));
    pending = null;
  };

  const walk = (parent) => {
    parent.childNodes.forEach((node) => {
      const isBlock = node.nodeType === 1 && BLOCK_TAGS.has(node.tagName);
      if (!isBlock) {
        pending = (pending === null ? '' : pending) + inlineOf(node);
        return;
      }
      flush();
      const tag = node.tagName;
      if (tag === 'UL' || tag === 'OL') {
        node.childNodes.forEach((li) => {
          if (li.nodeType !== 1) return;
          const text = stripTrailingBreak(inlineOf(li)).replace(/\n/g, ' ').trim();
          if (text) lines.push(`- ${text}`);
        });
        return;
      }
      const hasBlockChild = Array.from(node.childNodes).some(
        (c) => c.nodeType === 1 && BLOCK_TAGS.has(c.tagName)
      );
      if (hasBlockChild) {
        walk(node);
        return;
      }
      const isHeading = tag === 'H1' || tag === 'H2' || tag === 'H3' || node.hasAttribute('data-h');
      let text = '';
      node.childNodes.forEach((ch) => {
        text += inlineOf(ch);
      });
      text = stripTrailingBreak(text);
      if (isHeading) {
        const clean = text.replace(/\n/g, ' ').trim();
        lines.push(clean ? `## ${clean}` : '');
      } else {
        text.split('\n').forEach((l) => lines.push(l));
      }
    });
    flush();
  };

  walk(root);
  return lines.join('\n').replace(/\n+$/, '');
}
