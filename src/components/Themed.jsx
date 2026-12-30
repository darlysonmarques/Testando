import React, { useCallback, useLayoutEffect, useRef, useState } from 'react';
import { ChevronDown, ChevronLeft, ChevronRight, Calendar, Clock } from 'lucide-react';
import BottomSheet from './BottomSheet.jsx';

const pad = (n) => String(n).padStart(2, '0');
const opt = (on) =>
  'rounded-xl border text-xs font-bold ' +
  (on ? 'bg-emerald-500 text-zinc-950 border-emerald-400' : 'bg-zinc-900 text-zinc-200 border-zinc-800');

// O painel só é montado quando abre (fica por cima dos outros) e não repassa toques ao que está atrás.
const Sheet = ({ title, onClose, children }) => (
  <span onClick={(e) => e.stopPropagation()}>
    <BottomSheet open onClose={onClose} title={title}>{children}</BottomSheet>
  </span>
);

function Trigger({ className = '', text, Icon, onOpen, ...rest }) {
  return (
    <button
      {...rest}
      type="button"
      className={className + ' flex items-center justify-between gap-1 text-left disabled:opacity-50'}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        onOpen();
      }}
    >
      <span className="apx-wrap">{text}</span>
      <Icon className="w-3.5 h-3.5 shrink-0 opacity-70" />
    </button>
  );
}

const flatten = (children, out = []) => {
  React.Children.forEach(children, (c) => {
    if (!c) return;
    if (c.type === 'option') {
      const label = React.Children.toArray(c.props.children).join('');
      out.push({ value: String(c.props.value ?? label), label, disabled: c.props.disabled });
    } else flatten(c.props?.children, out);
  });
  return out;
};

/** Substitui o <select> nativo, que ignora o tema do app. Mesmas props. */
export function ThemedSelect({ value, defaultValue, onChange, children, className, title, ...rest }) {
  const [open, setOpen] = useState(false);
  const options = flatten(children);
  const current = String(value ?? defaultValue ?? '');
  const selected = options.find((o) => o.value === current) || options[0];
  return (
    <>
      <Trigger {...rest} className={className} text={selected?.label || ''} Icon={ChevronDown} onOpen={() => setOpen(true)} />
      {open && (
        <Sheet title={title || rest['aria-label'] || 'Escolher'} onClose={() => setOpen(false)}>
          <div className="space-y-1.5">
            {options.map((o) => (
              <button
                key={o.value}
                type="button"
                disabled={o.disabled}
                className={opt(o.value === selected?.value) + ' w-full p-3 text-left disabled:opacity-40'}
                onClick={() => {
                  setOpen(false);
                  onChange?.({ target: { value: o.value } });
                }}
              >
                {o.label}
              </button>
            ))}
          </div>
        </Sheet>
      )}
    </>
  );
}

const MONTHS = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
export const MIN_YEAR = 1950;
export const MAX_YEAR = 2100;

const Item = React.memo(({ text, onTap, index }) => (
  <div
    onClick={() => onTap(index)}
    className={wheelItem}
    style={{ height: ROW }}
  >
    {text}
  </div>
));

/** Roda controlada, sem voltas: acompanha `index` quando ele muda por fora. */
function ListWheel({ label, total, index, text, onPick }) {
  const box = useRef(null);
  const at = useRef(null); // posição que a roda já mostra
  const drag = useWheelDrag(box);
  useLayoutEffect(() => {
    if (at.current === index) return;
    at.current = index;
    drag.stop();
    box.current.scrollTop = index * ROW;
  }, [index]);
  const onScroll = () => {
    const i = Math.max(0, Math.min(total - 1, Math.round(box.current.scrollTop / ROW)));
    if (i === at.current) return;
    at.current = i;
    onPick(i);
  };
  const tap = useCallback((i) => box.current.scrollTo({ top: i * ROW, behavior: 'smooth' }), []);
  return (
    <div>
      <span className="text-[10px] text-zinc-500 block mb-1 text-center">{label}</span>
      <div className="relative">
        <span className="pointer-events-none absolute inset-x-0 rounded-xl bg-emerald-500/15 border border-emerald-500/40" style={{ top: ROW * 2, height: ROW }} />
        <div
          ref={box}
          data-wheel={label}
          onScroll={onScroll}
          {...drag.handlers}
          onTouchStart={(e) => e.stopPropagation()}
          onTouchMove={(e) => e.stopPropagation()}
          className="relative overflow-y-auto"
          style={wheelBox}
        >
          <div style={{ padding: `${ROW * 2}px 0` }}>
            {Array.from({ length: total }, (_, i) => (
              <Item key={i} index={i} text={text(i)} onTap={tap} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

const monthText = (i) => MONTHS[i];
const yearText = (i) => String(MIN_YEAR + i);

/** Rodas de mês e ano, independentes: a de mês vai de Janeiro a Dezembro e não mexe no ano. */
export function MonthYearWheels({ year, month, onChange }) {
  const y = Math.max(MIN_YEAR, Math.min(MAX_YEAR, year)) - MIN_YEAR;
  return (
    <div className="grid grid-cols-2 gap-2">
      <ListWheel label="Mês" total={12} index={month} text={monthText} onPick={(i) => onChange({ year: MIN_YEAR + y, month: i })} />
      <ListWheel label="Ano" total={MAX_YEAR - MIN_YEAR + 1} index={y} text={yearText} onPick={(i) => onChange({ year: MIN_YEAR + i, month })} />
    </div>
  );
}

function DateBody({ value, min, max, pick }) {
  const base = value ? new Date(value + 'T12:00:00') : new Date();
  const [month, setMonth] = useState(new Date(base.getFullYear(), base.getMonth(), 1));
  const [draft, setDraft] = useState(null); // { year, month } enquanto as rodas estão abertas
  const y = month.getFullYear();
  const m = month.getMonth();
  const key = (d) => `${y}-${pad(m + 1)}-${pad(d)}`;
  const nav = (delta, label, content) => (
    <button type="button" aria-label={label} className={opt(false) + ' p-2 min-w-9 flex justify-center'} onClick={() => { setDraft(null); setMonth(new Date(y, m + delta, 1)); }}>{content}</button>
  );
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-1">
        {nav(-1, 'Mês anterior', <ChevronLeft className="w-4 h-4" />)}
        <button type="button" aria-label="Escolher mês e ano" aria-expanded={!!draft} className={opt(false) + ' flex-1 p-2 flex items-center justify-center gap-1'} onClick={() => setDraft(draft ? null : { year: y, month: m })}>
          {MONTHS[draft ? draft.month : m]} {draft ? draft.year : y}
          <ChevronDown className={'w-3.5 h-3.5 opacity-70' + (draft ? ' rotate-180' : '')} />
        </button>
        {nav(1, 'Próximo mês', <ChevronRight className="w-4 h-4" />)}
      </div>
      {draft ? (
        <>
          <MonthYearWheels year={draft.year} month={draft.month} onChange={setDraft} />
          <div className="grid grid-cols-2 gap-2">
            <button type="button" className={opt(false) + ' p-3'} onClick={() => setDraft(null)}>Cancelar</button>
            <button type="button" className={opt(true) + ' p-3'} onClick={() => { setMonth(new Date(draft.year, draft.month, 1)); setDraft(null); }}>Confirmar</button>
          </div>
        </>
      ) : (
      <div className="grid grid-cols-7 gap-1 text-center">
        {['D', 'S', 'T', 'Q', 'Q', 'S', 'S'].map((d, i) => <span key={i} className="text-[10px] text-zinc-500">{d}</span>)}
        {Array.from({ length: month.getDay() }, (_, i) => <span key={'v' + i} />)}
        {Array.from({ length: new Date(y, m + 1, 0).getDate() }, (_, i) => {
          const k = key(i + 1);
          return (
            <button key={k} type="button" disabled={(min && k < min) || (max && k > max)} className={opt(k === value) + ' h-9 disabled:opacity-30'} onClick={() => pick(k)}>{i + 1}</button>
          );
        })}
      </div>
      )}
    </div>
  );
}

const ROW = 44;
// Todos os itens têm o mesmo tamanho; o destaque vem deste esmaecimento, que acompanha a rolagem pixel a pixel.
const FADE = 'linear-gradient(to bottom, rgba(0,0,0,.15), rgba(0,0,0,.5) 38%, #000 42%, #000 58%, rgba(0,0,0,.5) 62%, rgba(0,0,0,.15))';
const wheelBox = { height: ROW * 5, touchAction: 'none', overscrollBehavior: 'contain', maskImage: FADE, WebkitMaskImage: FADE };
const wheelItem = 'flex items-center justify-center font-bold text-lg text-zinc-100 select-none';

// Embalo próprio: o da WebView joga longe demais. O teto segue o NumberPicker do Android (8000 dp/s ÷ 8).
const MAX_FLING = 1000; // px/s
const MIN_FLING = 50; // abaixo disso é só ajuste, sem embalo
const GLIDE = 0.25; // segundos: quanto maior, mais longe o deslize leva

/** Arrasto que acompanha o dedo, deslize freado e parada sempre em cima de um item. */
function useWheelDrag(box) {
  const g = useRef({ frame: 0, id: null, moved: false }).current;
  const stop = useCallback(() => {
    cancelAnimationFrame(g.frame);
    g.frame = 0;
  }, []);
  useLayoutEffect(() => stop, []);
  const glide = (velocity) => {
    const el = box.current;
    const from = el.scrollTop;
    const v = Math.abs(velocity) < MIN_FLING ? 0 : Math.max(-MAX_FLING, Math.min(MAX_FLING, velocity));
    const last = el.scrollHeight - el.clientHeight;
    const to = Math.max(0, Math.min(last, Math.round((from + v * GLIDE) / ROW) * ROW));
    const time = Math.max(150, v ? Math.min(900, ((3 * Math.abs(to - from)) / Math.abs(v)) * 1000) : 200);
    let start;
    const step = (now) => {
      start ??= now;
      const t = Math.min(1, (now - start) / time);
      el.scrollTop = from + (to - from) * (1 - (1 - t) ** 3);
      g.frame = t < 1 ? requestAnimationFrame(step) : 0;
    };
    g.frame = requestAnimationFrame(step);
  };
  const release = (e, velocity) => {
    if (e.pointerId !== g.id) return;
    g.id = null;
    // toque simples numa roda parada: quem move é o clique no item
    if (!g.moved && box.current.scrollTop % ROW === 0) return;
    glide(velocity);
  };
  return {
    stop,
    handlers: {
      onPointerDown: (e) => {
        // tocar numa roda em movimento só a segura, sem escolher o item
        g.moved = !!g.frame;
        stop();
        Object.assign(g, { id: e.pointerId, y: e.clientY, from: e.clientY, trail: [[e.timeStamp, e.clientY]] });
      },
      onPointerMove: (e) => {
        if (e.pointerId !== g.id) return;
        if (!g.moved && Math.abs(e.clientY - g.from) < 5) return;
        if (!e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.setPointerCapture(e.pointerId);
        g.moved = true;
        box.current.scrollTop -= e.clientY - g.y;
        g.y = e.clientY;
        g.trail = [...g.trail.filter(([t]) => e.timeStamp - t < 100), [e.timeStamp, e.clientY]];
      },
      onPointerUp: (e) => {
        if (e.pointerId !== g.id) return;
        // velocidade dos últimos 100 ms; dedo parado antes de soltar não dá embalo
        const [t, y] = g.trail.find(([at]) => e.timeStamp - at < 100) || [e.timeStamp, e.clientY];
        release(e, e.timeStamp > t ? ((y - e.clientY) / (e.timeStamp - t)) * 1000 : 0);
      },
      onPointerCancel: (e) => release(e, 0),
      onClickCapture: (e) => {
        if (g.moved) e.stopPropagation();
        g.moved = false;
      }
    }
  };
}

/** Roda que gira sob uma faixa central fixa. Três cópias da lista dão a volta (59 → 00). */
function Wheel({ label, total, initial, onPick }) {
  const sel = useRef(initial);
  const box = useRef(null);
  const idle = useRef(null);
  const drag = useWheelDrag(box);
  useLayoutEffect(() => {
    box.current.scrollTop = (total + initial) * ROW;
    return () => clearTimeout(idle.current);
  }, []);
  const onScroll = () => {
    const i = Math.round(box.current.scrollTop / ROW);
    const v = ((i % total) + total) % total;
    if (v !== sel.current) {
      sel.current = v;
      onPick(v);
    }
    clearTimeout(idle.current);
    idle.current = setTimeout(() => {
      const el = box.current;
      if (el && (i < total || i >= total * 2)) el.scrollTop = (total + v) * ROW;
    }, 140);
  };
  return (
    <div>
      <span className="text-[10px] text-zinc-500 block mb-1 text-center">{label}</span>
      <div className="relative">
        <span className="pointer-events-none absolute inset-x-0 rounded-xl bg-emerald-500/15 border border-emerald-500/40" style={{ top: ROW * 2, height: ROW }} />
        <div
          ref={box}
          onScroll={onScroll}
          {...drag.handlers}
          onTouchStart={(e) => e.stopPropagation()}
          onTouchMove={(e) => e.stopPropagation()}
          className="relative overflow-y-auto"
          style={wheelBox}
        >
          <div style={{ padding: `${ROW * 2}px 0` }}>
            {Array.from({ length: total * 3 }, (_, i) => (
              <div
                key={i}
                onClick={() => box.current.scrollTo({ top: i * ROW, behavior: 'smooth' })}
                className={wheelItem}
                style={{ height: ROW }}
              >
                {pad(i % total)}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function TimeBody({ value, pick }) {
  const [first] = useState(() => String(value || '00:00').split(':').map((n) => Number(n) || 0));
  const [h, setH] = useState(first[0]);
  const [min, setMin] = useState(first[1] || 0);
  return (
    <div className="space-y-2">
      <div className="grid grid-cols-2 gap-2">
        <Wheel label="Hora" total={24} initial={first[0]} onPick={setH} />
        <Wheel label="Minuto" total={60} initial={first[1] || 0} onPick={setMin} />
      </div>
      <button type="button" className={opt(true) + ' w-full p-3'} onClick={() => pick(`${pad(h)}:${pad(min)}`)}>Definir {pad(h)}:{pad(min)}</button>
    </div>
  );
}

/** Substitui <input type="date" | "time">. Mantém o formato do valor (AAAA-MM-DD / HH:MM). */
export function PickerInput({ type, value, defaultValue, onChange, className, min, max, required, ...rest }) {
  const [open, setOpen] = useState(false);
  const [own, setOwn] = useState(defaultValue || '');
  const current = value ?? own;
  const isDate = type === 'date';
  const text = current ? (isDate ? current.split('-').reverse().join('/') : current) : isDate ? 'dd/mm/aaaa' : '--:--';
  const pick = (v) => {
    setOpen(false);
    setOwn(v);
    onChange?.({ target: { value: v } });
  };
  return (
    <>
      <Trigger {...rest} className={className} text={text} Icon={isDate ? Calendar : Clock} onOpen={() => setOpen(true)} />
      {open && (
        <Sheet title={isDate ? 'Escolher data' : 'Escolher horário'} onClose={() => setOpen(false)}>
          {isDate ? <DateBody value={current} min={min} max={max} pick={pick} /> : <TimeBody value={current} pick={pick} />}
          {!required && current && (
            <button type="button" className={opt(false) + ' w-full p-2.5 mt-2'} onClick={() => pick('')}>Limpar</button>
          )}
        </Sheet>
      )}
    </>
  );
}
