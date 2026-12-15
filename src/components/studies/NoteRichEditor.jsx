import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Bold, Italic, List } from 'lucide-react';
import { EMPTY_EDITOR_HTML, editorToMarkdown, markdownToEditorHtml } from '../../studies/noteEditorCodec.js';

const INITIAL_ACTIVE = { bold: false, italic: false, heading: false, list: false };

/**
 * Editor de anotações "o que você vê é o que você salva".
 * Negrito / Itálico / Título / Lista funcionam como modos: ao ligar, tudo o que for digitado
 * já sai formatado, sem símbolos visíveis, até desligar o botão.
 * O valor continua sendo guardado como Markdown simples (compatível com as notas antigas).
 *
 * - value: Markdown inicial (relido sempre que resetKey mudar)
 * - onChange(markdown): chamado a cada alteração
 */
export default function NoteRichEditor({
  value,
  resetKey,
  onChange,
  maxLength = 5000,
  placeholder = 'Escreva seu resumo...',
  minHeightClass = 'min-h-[140px]'
}) {
  const editorRef = useRef(null);
  const valueRef = useRef(value);
  const lastHtmlRef = useRef(EMPTY_EDITOR_HTML);
  const [active, setActive] = useState(INITIAL_ACTIVE);
  const [isEmpty, setIsEmpty] = useState(!String(value || '').trim());
  valueRef.current = value;

  const placeCaretAtEnd = useCallback(() => {
    const el = editorRef.current;
    if (!el) return;
    const range = document.createRange();
    range.selectNodeContents(el);
    range.collapse(false);
    const sel = window.getSelection();
    sel.removeAllRanges();
    sel.addRange(range);
  }, []);

  // Carrega o conteúdo inicial (e recarrega quando a nota trocar / o editor for reiniciado).
  useLayoutEffect(() => {
    const el = editorRef.current;
    if (!el) return;
    el.innerHTML = markdownToEditorHtml(valueRef.current);
    lastHtmlRef.current = el.innerHTML;
    setIsEmpty(!String(valueRef.current || '').trim());
    setActive(INITIAL_ACTIVE);
  }, [resetKey]);

  useEffect(() => {
    try {
      document.execCommand('defaultParagraphSeparator', false, 'div');
    } catch (_) {
      /* ignora */
    }
  }, []);

  // Linha (DIV) ou lista (UL/OL) onde está o cursor.
  const getCurrentBlock = useCallback(() => {
    const el = editorRef.current;
    const sel = window.getSelection();
    if (!el || !sel || !sel.anchorNode || !el.contains(sel.anchorNode)) return null;
    let n = sel.anchorNode;
    if (n.nodeType === 3) n = n.parentNode;
    let found = null;
    while (n && n !== el) {
      if (n.tagName === 'UL' || n.tagName === 'OL') found = n; // lista mais externa
      else if (!found && n.tagName === 'DIV') return n;
      n = n.parentNode;
    }
    return found;
  }, []);

  const refreshActive = useCallback(() => {
    const el = editorRef.current;
    const sel = window.getSelection();
    if (!el || !sel || !sel.anchorNode || !el.contains(sel.anchorNode)) return;
    let bold = false;
    let italic = false;
    let list = false;
    try {
      bold = document.queryCommandState('bold');
      italic = document.queryCommandState('italic');
      list = document.queryCommandState('insertUnorderedList');
    } catch (_) {
      /* ignora */
    }
    const block = getCurrentBlock();
    const heading = Boolean(block && block.hasAttribute && block.hasAttribute('data-h'));
    setActive((prev) =>
      prev.bold === bold && prev.italic === italic && prev.list === list && prev.heading === heading
        ? prev
        : { bold, italic, list, heading }
    );
  }, [getCurrentBlock]);

  useEffect(() => {
    document.addEventListener('selectionchange', refreshActive);
    return () => document.removeEventListener('selectionchange', refreshActive);
  }, [refreshActive]);

  const handleInput = useCallback(() => {
    const el = editorRef.current;
    if (!el) return;

    // Editor totalmente apagado: volta para uma linha vazia.
    if (el.innerHTML === '' || el.innerHTML === '<br>') {
      el.innerHTML = EMPTY_EDITOR_HTML;
      placeCaretAtEnd();
    } else if (!el.querySelector('div,ul,ol,p,h1,h2,h3')) {
      // Só texto solto (acontece após apagar tudo): embrulha numa linha.
      const wrap = document.createElement('div');
      while (el.firstChild) wrap.appendChild(el.firstChild);
      el.appendChild(wrap);
      placeCaretAtEnd();
    }

    const md = editorToMarkdown(el);
    if (md.length > maxLength) {
      el.innerHTML = lastHtmlRef.current;
      placeCaretAtEnd();
      return;
    }
    lastHtmlRef.current = el.innerHTML;
    setIsEmpty(md.trim() === '');
    if (typeof onChange === 'function') onChange(md);
    refreshActive();
  }, [maxLength, onChange, placeCaretAtEnd, refreshActive]);

  const run = (kind) => {
    const el = editorRef.current;
    if (!el) return;
    el.focus();
    const sel = window.getSelection();
    if (!sel.rangeCount || !el.contains(sel.anchorNode)) placeCaretAtEnd();

    try {
      document.execCommand('styleWithCSS', false, false);
    } catch (_) {
      /* ignora */
    }

    if (kind === 'bold') {
      document.execCommand('bold');
    } else if (kind === 'italic') {
      document.execCommand('italic');
    } else if (kind === 'heading') {
      let block = getCurrentBlock();
      if (block && block.nodeType === 1 && (block.tagName === 'UL' || block.tagName === 'OL')) {
        // Dentro de lista: sai da lista antes de virar título.
        document.execCommand('insertUnorderedList');
        block = getCurrentBlock();
      }
      if (block && block.nodeType === 1 && block.tagName === 'DIV') {
        if (block.hasAttribute('data-h')) block.removeAttribute('data-h');
        else block.setAttribute('data-h', '1');
      }
    } else if (kind === 'list') {
      const block = getCurrentBlock();
      if (block && block.hasAttribute && block.hasAttribute('data-h')) block.removeAttribute('data-h');
      document.execCommand('insertUnorderedList');
    }
    handleInput();
  };

  const handleKeyDown = (e) => {
    // Enter ao final de um título: a próxima linha volta a ser texto normal.
    if (e.key !== 'Enter' || e.shiftKey) return;
    const block = getCurrentBlock();
    const sel = window.getSelection();
    if (!block || !block.hasAttribute('data-h') || !sel.rangeCount) return;
    const range = sel.getRangeAt(0);
    if (!range.collapsed) return;
    const tail = document.createRange();
    tail.selectNodeContents(block);
    tail.setStart(range.endContainer, range.endOffset);
    if (tail.toString() !== '') return;
    e.preventDefault();
    const next = document.createElement('div');
    next.innerHTML = '<br>';
    block.after(next);
    const r = document.createRange();
    r.setStart(next, 0);
    r.collapse(true);
    sel.removeAllRanges();
    sel.addRange(r);
    handleInput();
  };

  const handlePaste = (e) => {
    e.preventDefault();
    const text = (e.clipboardData || window.clipboardData)?.getData('text/plain') || '';
    if (text) document.execCommand('insertText', false, text);
  };

  const keepFocus = (e) => e.preventDefault();

  const btnClass = (on) =>
    'px-3 py-1.5 rounded-full border text-xs font-bold inline-flex items-center gap-1 transition ' +
    (on
      ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-200'
      : 'bg-zinc-950 hover:bg-zinc-800 border-zinc-800 text-zinc-200');

  return (
    <div className="space-y-2.5 min-w-0">
      <div className="flex items-center gap-1.5 flex-wrap">
        <button
          type="button"
          tabIndex={-1}
          aria-pressed={active.bold}
          onPointerDown={keepFocus}
          onMouseDown={keepFocus}
          onClick={() => run('bold')}
          className={btnClass(active.bold)}
        >
          <Bold className="w-3 h-3 text-emerald-400" />
          <span>Negrito</span>
        </button>
        <button
          type="button"
          tabIndex={-1}
          aria-pressed={active.italic}
          onPointerDown={keepFocus}
          onMouseDown={keepFocus}
          onClick={() => run('italic')}
          className={btnClass(active.italic)}
        >
          <Italic className="w-3 h-3 text-sky-300" />
          <span>Itálico</span>
        </button>
        <button
          type="button"
          tabIndex={-1}
          aria-pressed={active.heading}
          onPointerDown={keepFocus}
          onMouseDown={keepFocus}
          onClick={() => run('heading')}
          className={btnClass(active.heading)}
        >
          <span>Título</span>
        </button>
        <button
          type="button"
          tabIndex={-1}
          aria-pressed={active.list}
          onPointerDown={keepFocus}
          onMouseDown={keepFocus}
          onClick={() => run('list')}
          className={btnClass(active.list)}
        >
          <List className="w-3 h-3 text-amber-300" />
          <span>Lista</span>
        </button>
      </div>

      <div className="relative">
        {isEmpty && (
          <span className="absolute left-3 top-3 right-3 text-xs text-zinc-500 leading-relaxed pointer-events-none">
            {placeholder}
          </span>
        )}
        <div
          ref={editorRef}
          contentEditable
          suppressContentEditableWarning
          role="textbox"
          aria-multiline="true"
          spellCheck
          onInput={handleInput}
          onKeyDown={handleKeyDown}
          onPaste={handlePaste}
          className={
            'apx-note-editor w-full ' +
            minHeightClass +
            ' max-h-[55vh] overflow-y-auto bg-zinc-950 border border-zinc-800 rounded-2xl p-3 text-xs text-zinc-100 leading-relaxed focus:outline-none'
          }
        />
      </div>
    </div>
  );
}
