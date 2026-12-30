import React, { useState } from 'react';
import BottomSheet from './BottomSheet.jsx';

/** Botão de excluir que pergunta antes. Para o que dá trabalho refazer e não tem "Desfazer". */
export default function ConfirmButton({ question, detail, onConfirm, children, ...rest }) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  return (
    <>
      <button {...rest} type="button" onClick={(e) => { e.stopPropagation(); setOpen(true); }}>{children}</button>
      {open && (
        <span onClick={(e) => e.stopPropagation()}>
          <BottomSheet open onClose={close} title={question}>
            <p className="text-xs text-zinc-400 leading-snug mb-3">{detail}</p>
            <div className="grid grid-cols-2 gap-2">
              <button type="button" onClick={close} className="p-3 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-300 text-xs font-bold">Manter</button>
              <button type="button" onClick={() => { close(); onConfirm(); }} className="p-3 rounded-xl bg-rose-500/20 border border-rose-500/40 text-rose-300 text-xs font-bold">Excluir</button>
            </div>
          </BottomSheet>
        </span>
      )}
    </>
  );
}
