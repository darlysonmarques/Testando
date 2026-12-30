import React, { useEffect, useState } from 'react';
import { Filesystem, Directory, Encoding } from '@capacitor/filesystem';
import BottomSheet from './BottomSheet.jsx';

const FILE = { path: 'texto-compartilhado.txt', directory: Directory.Cache };

/** Texto ou link recebido pelo "Compartilhar" do Android. */
export default function SharedTextSheet({ onPick }) {
  const [text, setText] = useState('');
  useEffect(() => {
    const check = async () => {
      try {
        const { data } = await Filesystem.readFile({ ...FILE, encoding: Encoding.UTF8 });
        await Filesystem.deleteFile(FILE);
        if (String(data).trim()) setText(String(data).trim());
      } catch {}
    };
    check();
    window.addEventListener('axionSharedText', check);
    return () => window.removeEventListener('axionSharedText', check);
  }, []);
  return (
    <BottomSheet open={Boolean(text)} onClose={() => setText('')} title="Salvar no AXION">
      <p className="text-xs text-zinc-300 break-words max-h-32 overflow-y-auto mb-3">{text}</p>
      <div className="grid grid-cols-2 gap-2">
        {[['task', 'Tarefa'], ['note', 'Nota']].map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => {
              onPick(id, text);
              setText('');
            }}
            className="py-3 rounded-2xl bg-zinc-900 border border-zinc-800 text-xs font-bold text-zinc-100"
          >
            {label}
          </button>
        ))}
      </div>
    </BottomSheet>
  );
}
