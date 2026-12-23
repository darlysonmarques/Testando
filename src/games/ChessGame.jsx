import { useEffect, useRef, useState } from 'react';
import { Chess } from 'chess.js';
import { ChevronLeft, X, Undo2, Flag, RotateCcw } from 'lucide-react';
import { CHESS_LEVELS } from './chessAI.js';
import { triggerHaptic } from '../utils/device.js';

const KEY = 'axion_chess_v1';
const NAMES = { p: 'peão', n: 'cavalo', b: 'bispo', r: 'torre', q: 'dama', k: 'rei' };
const SHAPES = {
  p: 'M22.5 9a6 6 0 0 1 3 11l4 3h-4l3 12h-12l3-12h-4l4-3a6 6 0 0 1 3-11z',
  r: 'M11 9h5v4h4V9h5v4h4V9h5v9l-4 3 1 14H14l1-14-4-3z',
  n: 'M14 35c0-9 8-11 8-16l-7 5-5-3 8-10 3-5 3 4c8 2 12 11 10 25z',
  b: 'M22.5 5a3 3 0 0 1 2 5c5 4 8 10 3 16l2 9h-14l2-9c-5-6-2-12 3-16a3 3 0 0 1 2-5z',
  q: 'M8 12l8 9 2-13 4.500 12 4.5-12 2 13 8-9-5 23H13z',
  k: 'M20.500 4h4v4h4v4h-4v4c6-6 16 1 9 9l-2 10h-18l-2-10c-7-8 3-15 9-9v-4h-4V8h4z'
};

const Piece = ({ type, color }) => (
  <svg viewBox="0 0 45 45" className="w-full h-full drop-shadow" aria-hidden="true">
    <g fill={color === 'w' ? '#fafafa' : '#18181b'} stroke={color === 'w' ? '#18181b' : '#e4e4e7'} strokeWidth="1.5" strokeLinejoin="round">
      <path d={SHAPES[type]} />
      <rect x="11" y="35" width="23" height="5" rx="1.500" />
    </g>
  </svg>
);

const load = () => {
  const config = { mode: 'ai', level: 'easy', side: 'w', autoFlip: false, resigned: null };
  const game = new Chess();
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    Object.assign(config, saved?.config);
    if (saved?.pgn) game.loadPgn(saved.pgn);
  } catch { /* partida salva inválida: começa do zero */ }
  return { game, config };
};

let audio;
const beep = (freq) => {
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.08, audio.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + 0.12);
    osc.connect(gain).connect(audio.destination);
    osc.start();
    osc.stop(audio.currentTime + 0.12);
  } catch { /* sem áudio */ }
};

export default function ChessGame({ nightMode, soundEnabled, onBack, onClose }) {
  const [initial] = useState(load);
  const gameRef = useRef(initial.game);
  const game = gameRef.current;
  const [config, setConfig] = useState(initial.config);
  const [, setVersion] = useState(0);
  const [selected, setSelected] = useState(null);
  const [promotion, setPromotion] = useState(null);
  const [confirm, setConfirm] = useState(null); // 'new' | 'resign'
  const movedRef = useRef(null);

  const history = game.history({ verbose: true });
  const last = history[history.length - 1];
  const turn = game.turn();
  const over = Boolean(config.resigned) || game.isGameOver();
  const vsAI = config.mode === 'ai';
  const thinking = vsAI && !over && turn !== config.side;
  const flipped = vsAI ? config.side === 'b' : config.autoFlip && turn === 'b';

  const save = (nextConfig = config) => {
    try { localStorage.setItem(KEY, JSON.stringify({ config: nextConfig, pgn: game.pgn() })); } catch { /* cheio */ }
    setVersion((v) => v + 1);
  };

  const play = (move) => {
    const done = game.move(move);
    setSelected(null);
    setPromotion(null);
    if (soundEnabled) beep(game.inCheck() ? 880 : done.captured ? 220 : 440);
    triggerHaptic(game.isGameOver() ? [120, 80, 160] : 15);
    save();
  };

  useEffect(() => {
    if (!thinking) return undefined;
    const worker = new Worker(new URL('./chessWorker.js', import.meta.url), { type: 'module' });
    const started = Date.now();
    let timer;
    worker.onmessage = ({ data }) => {
      timer = setTimeout(() => data && play(data), Math.max(0, 450 - (Date.now() - started)));
    };
    worker.postMessage({ fen: game.fen(), level: config.level });
    return () => { clearTimeout(timer); worker.terminate(); };
  }, [thinking, game.fen(), config.level]);

  // Desliza a peça do último lance.
  useEffect(() => {
    const el = movedRef.current;
    if (!el?.animate || !last) return;
    const dir = flipped ? -1 : 1;
    const dx = (last.from.charCodeAt(0) - last.to.charCodeAt(0)) * dir;
    const dy = (Number(last.to[1]) - Number(last.from[1])) * dir;
    el.animate([{ transform: `translate(${dx * 100}%, ${dy * 100}%)` }, { transform: 'none' }], { duration: 180, easing: 'ease-out' });
  }, [history.length]);

  const targets = selected ? game.moves({ square: selected, verbose: true }) : [];

  const tap = (square) => {
    if (over || thinking) return;
    const options = targets.filter((m) => m.to === square);
    if (options.length > 1) setPromotion({ from: selected, to: square });
    else if (options.length) play({ from: selected, to: square });
    else setSelected(game.get(square)?.color === turn && square !== selected ? square : null);
  };

  const restart = (patch = {}) => {
    const next = { ...config, ...patch, resigned: null };
    game.reset();
    setConfig(next);
    setSelected(null);
    setPromotion(null);
    setConfirm(null);
    save(next);
  };
  // Trocar modo ou cor no meio de uma partida reinicia, então pede confirmação.
  const change = (patch) => (history.length && !over ? setConfirm({ type: 'new', patch }) : restart(patch));
  const setOption = (patch) => { const next = { ...config, ...patch }; setConfig(next); save(next); };

  const undo = () => {
    game.undo();
    if (vsAI && game.turn() !== config.side) game.undo();
    setSelected(null);
    setOption({ resigned: null });
  };

  const colorName = (c) => (c === 'w' ? 'Brancas' : 'Pretas');
  let status = thinking ? 'A I.A está pensando…' : `Vez das ${colorName(turn).toLowerCase()}${game.inCheck() ? ' • Xeque!' : ''}`;
  if (config.resigned) status = `${colorName(config.resigned === 'w' ? 'b' : 'w')} vencem por desistência`;
  else if (game.isCheckmate()) status = `Xeque-mate! ${colorName(turn === 'w' ? 'b' : 'w')} vencem`;
  else if (game.isStalemate()) status = 'Empate por afogamento';
  else if (game.isThreefoldRepetition()) status = 'Empate por repetição';
  else if (game.isInsufficientMaterial()) status = 'Empate por falta de material';
  else if (game.isDraw()) status = 'Empate pela regra dos 50 lances';

  const ranks = [8, 7, 6, 5, 4, 3, 2, 1];
  const files = 'abcdefgh'.split('');
  if (flipped) { ranks.reverse(); files.reverse(); }
  const captured = (color) => history.filter((m) => m.captured && m.color === color);
  const button = 'py-2 rounded-xl border text-[11px] font-bold inline-flex items-center justify-center gap-1 disabled:opacity-40 ';
  const idle = 'bg-zinc-900 border-zinc-800 text-zinc-300';
  const active = 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300';

  const segment = (options, value, onPick) => (
    <div className="grid grid-flow-col auto-cols-fr gap-1.5">
      {options.map(([id, label]) => (
        <button key={String(id)} type="button" aria-pressed={value === id} onClick={() => value !== id && onPick(id)} className={button + (value === id ? active : idle)}>
          {label}
        </button>
      ))}
    </div>
  );

  const tray = (color) => (
    <div className="flex flex-wrap h-5 items-center">
      {captured(color).map((m, i) => (
        <span key={i} className="w-5 h-5"><Piece type={m.captured} color={color === 'w' ? 'b' : 'w'} /></span>
      ))}
    </div>
  );

  return (
    <div className={'fixed inset-0 z-50 overflow-y-auto ' + (nightMode ? 'bg-fundo-oled' : 'bg-fundo-suave')}>
      <div className="w-full max-w-md mx-auto px-3 pb-8 space-y-3">
        <div className="flex items-center justify-between py-3">
          <button type="button" onClick={onBack} aria-label="Voltar ao menu de jogos" className="p-1.5 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-300">
            <ChevronLeft className="w-4 h-4" />
          </button>
          <h3 className="text-sm font-extrabold text-zinc-100">Xadrez</h3>
          <button type="button" onClick={onClose} aria-label="Fechar jogos" className="p-1.5 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-400">
            <X className="w-4 h-4" />
          </button>
        </div>

        {segment([['ai', 'Contra I.A'], ['pvp', '1 vs 1']], config.mode, (mode) => change({ mode }))}
        {vsAI && segment(CHESS_LEVELS.map((l) => [l.id, l.label]), config.level, (level) => setOption({ level }))}
        {vsAI
          ? segment([['w', 'Jogar de brancas'], ['b', 'Jogar de pretas']], config.side, (side) => change({ side }))
          : segment([[false, 'Tabuleiro fixo'], [true, 'Girar a cada lance']], config.autoFlip, (autoFlip) => setOption({ autoFlip }))}

        <p role="status" className="text-center text-xs font-bold text-zinc-100">{status}</p>
        {tray(flipped ? 'w' : 'b')}

        <div className="grid grid-cols-8 rounded-xl overflow-hidden border-2 border-emerald-800 select-none">
          {ranks.flatMap((rank, r) => files.map((file, f) => {
            const square = file + rank;
            const piece = game.get(square);
            const dark = (rank + file.charCodeAt(0)) % 2 === 1;
            const target = targets.some((m) => m.to === square);
            const inCheck = game.inCheck() && piece?.type === 'k' && piece.color === turn;
            return (
              <button
                key={square}
                type="button"
                onClick={() => tap(square)}
                aria-label={square + (piece ? ` ${NAMES[piece.type]} ${piece.color === 'w' ? 'branco' : 'preto'}` : '')}
                className={'relative aspect-square ' + (dark ? 'bg-emerald-700' : 'bg-emerald-100')}
              >
                {(selected === square || last?.from === square || last?.to === square) && (
                  <span className={'absolute inset-0 ' + (selected === square ? 'bg-amber-400/70' : 'bg-amber-300/45')} />
                )}
                {inCheck && <span className="absolute inset-0 bg-rose-500/70" />}
                {f === 0 && <span className={'absolute left-0.5 top-0 text-[8px] font-bold ' + (dark ? 'text-emerald-100' : 'text-emerald-800')}>{rank}</span>}
                {r === 7 && <span className={'absolute right-0.5 bottom-0 text-[8px] font-bold ' + (dark ? 'text-emerald-100' : 'text-emerald-800')}>{file}</span>}
                {piece && (
                  <span ref={last?.to === square ? movedRef : null} className="absolute inset-0.5 z-10">
                    <Piece type={piece.type} color={piece.color} />
                  </span>
                )}
                {target && (
                  <span className={'absolute z-20 rounded-full ' + (piece ? 'inset-0.5 border-[3px] border-zinc-900/50' : 'inset-[36%] bg-zinc-900/45')} />
                )}
              </button>
            );
          }))}
        </div>
        {tray(flipped ? 'b' : 'w')}

        {promotion && (
          <div className="p-2 rounded-2xl bg-zinc-900 border border-emerald-500/40">
            <p className="text-center text-[11px] text-zinc-400">Promover para:</p>
            <div className="grid grid-cols-4 gap-2">
              {['q', 'r', 'b', 'n'].map((type) => (
                <button key={type} type="button" aria-label={NAMES[type]} onClick={() => play({ ...promotion, promotion: type })} className="aspect-square rounded-xl bg-emerald-700 p-1">
                  <Piece type={type} color={turn} />
                </button>
              ))}
            </div>
          </div>
        )}

        {confirm ? (
          <div className="p-3 rounded-2xl bg-zinc-900 border border-zinc-800 space-y-2">
            <p className="text-xs text-center text-zinc-200">
              {confirm.type === 'resign' ? 'Desistir desta partida?' : 'Descartar a partida atual e começar outra?'}
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button type="button" onClick={() => setConfirm(null)} className={button + idle}>Cancelar</button>
              <button
                type="button"
                className={button + 'bg-rose-500/15 border-rose-500/40 text-rose-300'}
                onClick={() => {
                  if (confirm.type === 'new') restart(confirm.patch);
                  else { setOption({ resigned: vsAI ? config.side : turn }); setSelected(null); setConfirm(null); }
                }}
              >
                Confirmar
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-2">
            <button type="button" className={button + idle} onClick={undo} disabled={!history.length || thinking || (vsAI && history.length < (config.side === 'b' ? 2 : 1))}>
              <Undo2 className="w-3.5 h-3.5" /> Desfazer
            </button>
            <button type="button" className={button + idle} onClick={() => setConfirm({ type: 'resign' })} disabled={over || !history.length}>
              <Flag className="w-3.5 h-3.5" /> Desistir
            </button>
            <button type="button" className={button + active} onClick={() => change({})}>
              <RotateCcw className="w-3.5 h-3.5" /> Nova
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
