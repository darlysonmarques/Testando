import { useEffect, useRef, useState } from 'react';

const PREP_MS = 5000;

/** Cronômetro de isometria: 5 s de preparo, avisa na meta e segue contando até parar. */
export default function HoldTimer({ holdAt, target, onStart, onStop, onCancel, beep, side }) {
  const [now, setNow] = useState(Date.now());
  const last = useRef(null);
  useEffect(() => {
    if (!holdAt) return undefined;
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 200);
    return () => clearInterval(id);
  }, [holdAt]);

  const prep = holdAt ? Math.ceil((holdAt - now) / 1000) : 0;
  const held = holdAt ? Math.max(0, Math.floor((now - holdAt) / 1000)) : 0;
  const phase = !holdAt ? null : prep > 0 ? 'prep' : target > 0 && held >= target ? 'done' : 'hold';

  useEffect(() => {
    const prev = last.current;
    last.current = phase;
    if (prev === 'prep' && phase === 'hold') beep('start');
    if (prev === 'hold' && phase === 'done') beep('rest_end');
  }, [phase]);

  if (!holdAt) {
    return (
      <button type="button" onClick={() => onStart(Date.now() + PREP_MS)} className="w-full py-1.5 rounded-xl bg-sky-500/15 border border-sky-500/30 text-sky-300 text-xs font-bold">
        ▶ Segurar {target || 0} s{side ? ` • lado ${side}` : ''}
      </button>
    );
  }
  return (
    <div className="flex gap-2">
      <button type="button" onClick={() => (prep > 0 ? onCancel() : onStop(Math.max(1, held)))} className="flex-1 py-2 rounded-xl bg-sky-500 text-zinc-950 text-sm font-extrabold tabular-nums">
        {prep > 0 ? `Prepare-se… ${prep} (cancelar)` : `■ Parar • ${held} / ${target || 0} s`}
      </button>
      {prep <= 0 && (
        <button type="button" onClick={onCancel} className="px-3 rounded-xl border border-zinc-700 text-zinc-400 text-xs">Descartar</button>
      )}
    </div>
  );
}
