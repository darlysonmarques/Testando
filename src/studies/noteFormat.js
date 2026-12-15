// Formatação simples (estilo Markdown) para as anotações de Estudos.
// Função pura: recebe o texto e a seleção e devolve o novo texto e a nova seleção.

const WRAP = {
  bold: { mark: '**', placeholder: 'texto em negrito' },
  italic: { mark: '*', placeholder: 'texto em itálico' }
};
const LINE_PREFIX = {
  heading: { prefix: '## ', placeholder: 'Subtítulo' },
  list: { prefix: '- ', placeholder: 'Item da lista' }
};

export function applyNoteFormat(text, selStart, selEnd, kind, maxLen = Infinity) {
  const src = String(text || '');
  let start = Math.max(0, Math.min(src.length, Number.isFinite(selStart) ? selStart : src.length));
  let end = Math.max(start, Math.min(src.length, Number.isFinite(selEnd) ? selEnd : start));
  let out;
  let nextStart;
  let nextEnd;

  if (WRAP[kind]) {
    const { mark, placeholder } = WRAP[kind];
    const m = mark.length;
    // Sem seleção: formata a palavra sob o cursor, se houver.
    if (start === end) {
      let ws = start;
      let we = end;
      while (ws > 0 && !/\s/.test(src[ws - 1])) ws -= 1;
      while (we < src.length && !/\s/.test(src[we])) we += 1;
      if (we > ws) {
        start = ws;
        end = we;
      }
    }
    const selected = src.slice(start, end);
    const hasOuter =
      start >= m && src.slice(start - m, start) === mark && src.slice(end, end + m) === mark &&
      // evita confundir "*" (itálico) com parte de "**" (negrito)
      (m !== 1 || (src[start - 2] !== '*' && src[end + 1] !== '*'));
    const hasInner =
      selected.length > 2 * m && selected.startsWith(mark) && selected.endsWith(mark) &&
      (m !== 1 || (!selected.startsWith('**') || selected.startsWith('***')));
    if (hasOuter) {
      out = src.slice(0, start - m) + selected + src.slice(end + m);
      nextStart = start - m;
      nextEnd = nextStart + selected.length;
    } else if (hasInner) {
      const inner = selected.slice(m, selected.length - m);
      out = src.slice(0, start) + inner + src.slice(end);
      nextStart = start;
      nextEnd = start + inner.length;
    } else {
      const body = selected || placeholder;
      out = src.slice(0, start) + mark + body + mark + src.slice(end);
      nextStart = start + m;
      nextEnd = nextStart + body.length;
    }
  } else if (LINE_PREFIX[kind]) {
    const { prefix, placeholder } = LINE_PREFIX[kind];
    const lineStart = src.lastIndexOf('\n', start - 1) + 1;
    let lineEnd = src.indexOf('\n', end);
    if (lineEnd === -1) lineEnd = src.length;
    const block = src.slice(lineStart, lineEnd);
    const lines = block.split('\n');
    const allHave = lines.every((ln) => ln.startsWith(prefix));
    let newBlock;
    if (block.trim() === '') {
      newBlock = prefix + placeholder;
      nextStart = lineStart + prefix.length;
      nextEnd = lineStart + newBlock.length;
    } else {
      newBlock = lines
        .map((ln) => (allHave ? ln.slice(prefix.length) : ln.startsWith(prefix) ? ln : prefix + ln))
        .join('\n');
      nextStart = lineStart;
      nextEnd = lineStart + newBlock.length;
    }
    out = src.slice(0, lineStart) + newBlock + src.slice(lineEnd);
  } else {
    return { text: src, selStart: start, selEnd: end };
  }

  if (out.length > maxLen) {
    return { text: src, selStart: start, selEnd: end, overflow: true };
  }
  return { text: out, selStart: nextStart, selEnd: nextEnd };
}
