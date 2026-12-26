import { useEffect, useRef, useState } from 'react';
import { Chess } from 'chess.js';
import { ChevronLeft, Flag, History, Settings, RotateCcw, SlidersHorizontal, Trash2, Trophy, Volume2, VolumeX, X } from 'lucide-react';
import GameSettingsSheet, { ChoiceRow, MainChoice, SheetCard, SheetConfirm } from './GameSettingsSheet.jsx';
import HelpButton from '../components/HelpButton.jsx';
import { useTheme } from '../theme/useTheme.js';
import { randSuffix } from '../ids.js';
import { CHESS_LEVELS } from './chessAI.js';
import { chessSound } from './chessSounds.js';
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

const Piece = ({ type, paint }) => (
  <svg viewBox="0 0 45 45" className="w-full h-full drop-shadow" aria-hidden="true">
    <g className={paint} strokeWidth="1.8" strokeLinejoin="round">
      <path d={SHAPES[type]} />
      <rect x="11" y="35" width="23" height="5" rx="1.5" />
    </g>
  </svg>
);
const PAINT = {
  padrao: ['fill-emerald-400 stroke-emerald-950', 'fill-amber-400 stroke-amber-950'],
  dourado: ['fill-amber-300 stroke-amber-950', 'fill-zinc-950 stroke-amber-400'],
  crimson: ['fill-red-500 stroke-red-950', 'fill-zinc-950 stroke-red-400']
};

// Ícone do menu: mesmas peças e cores do tabuleiro, acompanhando o tema.
export const ChessLogo = ({ tema }) => {
  const [mine, rival] = PAINT[tema] || PAINT.padrao;
  return [['r', rival, 'bg-zinc-500'], ['k', rival, 'bg-zinc-950'], ['n', mine, 'bg-zinc-950'], ['q', mine, 'bg-zinc-500']].map(([type, paint, bg]) => (
    <span key={type} className={'rounded-sm min-w-0 min-h-0 flex items-center justify-center ' + bg}>
      <Piece type={type} paint={paint} />
    </span>
  ));
};

const load = () => {
  const config = { mode: 'ai', level: 'easy', side: 'w', autoFlip: false, resigned: null, start: null, recorded: false };
  const game = new Chess();
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    Object.assign(config, saved?.config);
    if (saved?.pgn) game.loadPgn(saved.pgn);
  } catch { /* partida salva inválida: começa do zero */ }
  return { game, config };
};

let audio;
const sfx = (type, delay = 0) => {
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    if (audio.state === 'suspended') audio.resume().catch(() => {});
    chessSound(audio, type, audio.currentTime + delay);
  } catch { /* sem áudio */ }
};

export default function ChessGame({ nightMode, soundEnabled, onToggleSound, onBack, onClose, matches, onRecord, onClearHistory, clock }) {
  const tema = useTheme();
  const paint = PAINT[tema] || PAINT.padrao;
  const p2Name = PAINT[tema] ? 'Preto' : 'Âmbar';
  const p1Name = tema === 'dourado' ? 'Dourado' : tema === 'crimson' ? 'Crimson' : 'Verde';
  const [view, setView] = useState('play');
  const [filter, setFilter] = useState('all');
  const [configOpen, setConfigOpen] = useState(false);
  const [rulesOpen, setRulesOpen] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const [initial] = useState(load);
  const gameRef = useRef(initial.game);
  const game = gameRef.current;
  const [config, setConfig] = useState(initial.config);
  const [, setVersion] = useState(0);
  const [selected, setSelected] = useState(null);
  const [promotion, setPromotion] = useState(null);
  const [confirm, setConfirm] = useState(null); // 'new' | 'resign'
  const movedRef = useRef(null);
  // Ref: o lance da IA chega depois e precisa respeitar o botão de som atual.
  const soundRef = useRef(soundEnabled);
  soundRef.current = soundEnabled;
  const sound = (type, delay) => { if (soundRef.current) sfx(type, delay); };

  const history = game.history({ verbose: true });
  const last = history[history.length - 1];
  const turn = game.turn();
  const over = Boolean(config.resigned) || game.isGameOver();
  const vsAI = config.mode === 'ai';
  const thinking = vsAI && !over && turn !== config.side;
  const flipped = !vsAI && config.autoFlip ? turn === 'b' : config.side === 'b';
  // Jogador 1 (ou "Você") joga com config.side; as brancas sempre começam.
  const owner = (color) => (color === config.side ? 1 : 2);
  const paintOf = (color) => paint[owner(color) - 1];
  const start = config.start || (config.side === 'w' ? 'p1' : 'p2');

  const save = (nextConfig = config) => {
    try { localStorage.setItem(KEY, JSON.stringify({ config: nextConfig, pgn: game.pgn() })); } catch { /* cheio */ }
    setVersion((v) => v + 1);
  };

  const play = (move) => {
    const done = game.move(move);
    setSelected(null);
    setPromotion(null);
    // Um som principal por lance, no fim do deslize da peça.
    let type = done.captured ? 'capture' : 'move';
    if (game.isCheckmate()) type = vsAI && done.color !== config.side ? 'lose' : 'win';
    else if (game.isGameOver()) type = 'draw';
    else if (game.inCheck()) type = 'check';
    else if (done.promotion) type = 'promotion';
    else if (/[kq]/.test(done.flags)) type = 'castle';
    sound(type, 0.16);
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
    else {
      const own = game.get(square)?.color === turn && square !== selected;
      if (own) sound('select');
      else if (selected && square !== selected) sound('illegal');
      setSelected(own ? square : null);
    }
  };

  const restart = (patch = {}) => {
    const next = { ...config, start, ...patch, resigned: null, recorded: false };
    next.side = next.start === 'random' ? (Math.random() < 0.5 ? 'w' : 'b') : next.start === 'p1' ? 'w' : 'b';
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

  const nameOf = (c) => (vsAI ? (owner(c) === 1 ? 'Você' : 'IA') : `Jogador ${owner(c)}`);
  const winner = config.resigned ? (config.resigned === 'w' ? 'b' : 'w') : game.isCheckmate() ? (turn === 'w' ? 'b' : 'w') : null;
  const wins = (c) => (nameOf(c) === 'Você' ? 'Você venceu' : `${nameOf(c)} venceu`);
  let status = thinking ? 'IA pensando…' : vsAI ? 'Sua vez' : `Vez do ${nameOf(turn)}`;
  if (!over && game.inCheck()) status = `Xeque! ${status}`;
  if (winner) status = `${wins(winner)}${config.resigned ? ' por desistência' : ' por xeque-mate'}`;
  else if (game.isStalemate()) status = 'Empate por afogamento';
  else if (game.isThreefoldRepetition()) status = 'Empate por repetição';
  else if (game.isInsufficientMaterial()) status = 'Empate por falta de material';
  else if (game.isDraw()) status = 'Empate pela regra dos 50 lances';

  const levelLabel = (id) => CHESS_LEVELS.find((l) => l.id === id)?.label || id;

  useEffect(() => {
    if (!over || config.recorded) return;
    onRecord({
      id: `chs_${Date.now()}_${randSuffix()}`,
      game: 'chess',
      mode: config.mode,
      difficulty: config.level,
      outcome: !winner ? 'draw' : !vsAI || owner(winner) === 1 ? 'win' : 'lose',
      winner: winner ? owner(winner) : 0,
      outcomeLabel: !winner ? 'Empate' : vsAI ? (owner(winner) === 1 ? 'Vitória' : 'Derrota') : `Vitória J${owner(winner)}`,
      starterLabel: nameOf('w'),
      moves: history.length,
      playedAt: clock()
    });
    setOption({ recorded: true });
  }, [over, config.recorded]);

  const ranks = [8, 7, 6, 5, 4, 3, 2, 1];
  const files = 'abcdefgh'.split('');
  if (flipped) { ranks.reverse(); files.reverse(); }

  const all = matches.filter((m) => m.game === 'chess');
  const list = filter === 'all' ? all : all.filter((m) => m.mode === filter);
  const count = (test) => list.filter(test).length;
  const stats = [
    ['Partidas', list.length, 'text-zinc-100'],
    filter === 'pvp' ? [`J1 (${p1Name})`, count((m) => m.winner === 1), 'text-emerald-300'] : ['Vitórias', count((m) => m.outcome === 'win'), 'text-emerald-300'],
    ['Empates', count((m) => m.outcome === 'draw'), 'text-zinc-200'],
    filter === 'pvp' ? [`J2 (${p2Name})`, count((m) => m.winner === 2), 'text-amber-300'] : ['Derrotas', count((m) => m.outcome === 'lose'), 'text-rose-300']
  ];

  const iconBtn = 'p-1.5 rounded-xl bg-zinc-900 border border-zinc-800 transition shrink-0 ';
  const footBtn = 'flex-1 py-2.5 px-3 rounded-xl bg-zinc-900 border border-zinc-800 text-xs font-bold flex items-center justify-center gap-1.5 transition disabled:opacity-40 ';
  const badge = 'px-1.5 py-0.5 rounded-md bg-zinc-950 border border-zinc-800 text-[10px] font-semibold text-zinc-400';
  const card = 'bg-zinc-900/60 border border-zinc-800/80 rounded-2xl ';
  const background = nightMode ? 'bg-fundo-oled' : 'bg-fundo-suave';

  const confirmText = confirm?.type === 'resign' ? 'Desistir desta partida?' : 'Descartar a partida em andamento e começar outra?';
  const accept = () => {
    if (confirm.type === 'new') restart(confirm.patch);
    else {
      sound(vsAI ? 'lose' : 'win');
      setOption({ resigned: vsAI ? config.side : turn });
      setSelected(null);
      setConfirm(null);
      setConfigOpen(false); // mostra o resultado no tabuleiro
    }
  };

  const segment = (options, value, onPick, on = 'bg-emerald-500 text-zinc-950') => (
    <div className="grid grid-flow-col auto-cols-fr gap-1 bg-zinc-950 p-1 rounded-xl border border-zinc-800/70">
      {options.map(([id, label]) => (
        <button key={String(id)} type="button" aria-pressed={value === id} onClick={() => value !== id && onPick(id)} className={'py-1.5 px-1 rounded-lg text-[11px] font-bold apx-wrap transition-colors ' + (value === id ? on : 'text-zinc-400 hover:text-zinc-200')}>
          {label}
        </button>
      ))}
    </div>
  );

  const player = (n) => {
    const color = n === 1 ? config.side : config.side === 'w' ? 'b' : 'w';
    const taken = history.filter((m) => m.captured && m.color === color);
    return (
      <div className={'flex items-center gap-2 min-w-0 w-[34%] ' + (n === 2 ? 'flex-row-reverse text-right' : '')}>
        <span className="w-5 h-5 shrink-0" data-cores="originais"><Piece type="k" paint={paint[n - 1]} /></span>
        <div className="min-w-0">
          <span className="text-[10px] text-zinc-400 block leading-tight">{vsAI && n === 2 ? `IA (${levelLabel(config.level)})` : nameOf(color)}</span>
          <span className="text-xs font-extrabold text-zinc-100 tabular-nums block">{game.board().flat().filter((x) => x?.color === color).length} peças</span>
          <div data-cores="originais" className={'flex flex-wrap ' + (n === 2 ? 'justify-end' : '')}>
            {taken.map((m, i) => <span key={i} className="w-3.5 h-3.5 -mr-0.5"><Piece type={m.captured} paint={paint[2 - n]} /></span>)}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div data-chk="tela" className={'fixed inset-0 z-50 flex flex-col transition-colors ' + background}>
      <div data-chk="fundo" className={'w-full max-w-md mx-auto h-full flex flex-col sm:border-x sm:border-zinc-900 overflow-hidden transition-colors ' + background}>
        <div data-chk="topo" className="flex items-center justify-between gap-2 px-4 py-3 border-b border-zinc-800/80 bg-zinc-900/60 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <button type="button" data-chk="btn" title={view === 'history' ? 'Voltar para a partida' : 'Voltar ao menu de jogos'} onClick={() => (view === 'history' ? setView('play') : onBack())} className={iconBtn + 'text-zinc-300 hover:text-emerald-400'}>
              <ChevronLeft className="w-4 h-4" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 min-w-0">
                <h3 className="text-sm font-extrabold text-zinc-100 leading-tight apx-wrap">{view === 'history' ? 'Histórico • Xadrez' : 'Xadrez'}</h3>
                {view === 'play' && <HelpButton onClick={() => setRulesOpen((v) => !v)} label="Regras do xadrez" active={rulesOpen} />}
              </div>
              <p className="text-[10px] text-zinc-400 apx-wrap">
                {view === 'history' ? `${all.length} ${all.length === 1 ? 'partida registrada' : 'partidas registradas'}` : 'Tabuleiro 8×8 • Regras oficiais'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button type="button" title={view === 'history' ? 'Voltar à partida' : 'Ver histórico de partidas'} onClick={() => { setView(view === 'history' ? 'play' : 'history'); setConfirmClear(false); }} className={'px-2.5 py-1.5 rounded-xl border text-[11px] font-bold flex items-center gap-1 ' + (view === 'history' ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300' : 'bg-zinc-900 border-zinc-800 text-zinc-300')}>
              <History className="w-3.5 h-3.5" />
              <span className="tabular-nums">{all.length}</span>
            </button>
            <button type="button" aria-label={soundEnabled ? 'Silenciar sons' : 'Ativar sons'} onClick={onToggleSound} className={iconBtn + (soundEnabled ? 'text-emerald-400' : 'text-zinc-500')}>
              {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            </button>
            <button type="button" aria-label="Fechar jogos" onClick={onClose} className={iconBtn + 'text-zinc-400 hover:text-zinc-100'}>
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3">
          {view === 'history' ? (
            <>
              <div className={card + 'grid grid-cols-4 gap-1.5 p-2.5 text-center tabular-nums'}>
                {stats.map(([label, value, cls]) => (
                  <div key={label}><span className="text-[10px] text-zinc-400 block">{label}</span><strong className={'text-sm font-extrabold ' + cls}>{value}</strong></div>
                ))}
              </div>
              <div className="flex items-center gap-2">
                <div className="flex-1">{segment([['all', 'Todos'], ['ai', 'Contra IA'], ['pvp', '2 Jogadores']], filter, setFilter, 'bg-zinc-800 text-zinc-100')}</div>
                {all.length > 0 && (confirmClear ? (
                  <button type="button" onClick={() => { onClearHistory(); setConfirmClear(false); }} className="px-2.5 py-1.5 rounded-xl bg-rose-500/20 border border-rose-500/40 text-rose-300 text-[11px] font-bold">Confirmar?</button>
                ) : (
                  <button type="button" title="Limpar histórico de Xadrez" onClick={() => setConfirmClear(true)} className="p-2 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-400"><Trash2 className="w-3.5 h-3.5" /></button>
                ))}
              </div>
              {list.length ? list.map((item) => (
                <div key={item.id} className="bg-zinc-900/70 border border-zinc-800/80 rounded-2xl px-3.5 py-2.5 flex items-center justify-between gap-2">
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className={'px-2 py-0.5 rounded-lg text-[10px] font-extrabold border ' + (item.outcome === 'win' ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300' : item.outcome === 'lose' ? 'bg-rose-500/15 border-rose-500/35 text-rose-300' : 'bg-zinc-800 border-zinc-700 text-zinc-300')}>{item.outcomeLabel}</span>
                      <span className={badge}>{item.mode === 'ai' ? `I.A. (${levelLabel(item.difficulty)})` : '2 Jogadores'}</span>
                    </div>
                    <p className="text-[11px] text-zinc-400">Saída: <strong className="text-zinc-300 font-semibold">{item.starterLabel}</strong> • {item.moves} {item.moves === 1 ? 'lance' : 'lances'}</p>
                  </div>
                  <span className="text-[10px] text-zinc-500 tabular-nums shrink-0">{item.playedAt}</span>
                </div>
              )) : (
                <div className={card + 'p-6 text-center space-y-1'}>
                  <p className="text-xs font-bold text-zinc-300">Nenhuma partida registrada</p>
                  <p className="text-[11px] text-zinc-500">Finalize uma partida para aparecer aqui.</p>
                </div>
              )}
            </>
          ) : (
            <>
              {rulesOpen && (
                <div className={card + 'px-3.5 py-2.5 text-[11px] text-zinc-300 leading-relaxed'}>
                  <strong className="text-emerald-300">Regras do xadrez:</strong> vence quem der xeque-mate. Valem roque, en passant e promoção do peão. Há empate por afogamento, repetição, falta de material ou 50 lances sem captura nem avanço de peão.
                </div>
              )}

              <div data-chk="card" className="bg-zinc-900/50 border border-zinc-800/70 rounded-2xl px-3 py-2 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold text-zinc-300 apx-wrap">
                    {vsAI ? `Contra IA • ${levelLabel(config.level)}` : '2 Jogadores'} • Saída: {start === 'random' ? 'Aleatório' : nameOf('w')}
                  </span>
                  <button type="button" data-chk="btn" onClick={() => setConfigOpen(true)} className="px-2.5 py-1 rounded-lg bg-zinc-950 border border-zinc-800 text-[11px] font-bold text-emerald-300 flex items-center gap-1 shrink-0">
                    <SlidersHorizontal className="w-3 h-3" />
                    <span>Ajustar</span>
                  </button>
                </div>
                <GameSettingsSheet open={configOpen} onClose={() => { setConfigOpen(false); setConfirm(null); }}>
                  <SheetCard>
                    <MainChoice
                      value={config.mode}
                      onPick={(mode) => mode !== config.mode && change({ mode })}
                      options={[{ id: 'ai', label: 'Contra IA' }, { id: 'pvp', label: '2 Jogadores' }]}
                    />
                    {vsAI && (
                      <ChoiceRow
                        ariaLabel="Dificuldade"
                        value={config.level}
                        onPick={(level) => setOption({ level })}
                        options={CHESS_LEVELS.map((l) => ({ id: l.id, label: l.label, tone: { starter: 'sky', easy: 'emerald', medium: 'amber', hard: 'rose' }[l.id] }))}
                      />
                    )}
                    <ChoiceRow
                      label="Saída:"
                      ariaLabel="Saída"
                      value={start}
                      onPick={(id) => id !== start && change({ start: id })}
                      options={[{ id: 'random', label: 'Aleatória' }, { id: 'p1', label: vsAI ? 'Você' : `J1 ${p1Name}` }, { id: 'p2', label: vsAI ? 'IA' : `J2 ${p2Name}` }]}
                    />
                  </SheetCard>
                  {!vsAI && (
                    <SheetCard icon={Settings} title="Tabuleiro" subtitle="Posição durante a partida.">
                      <MainChoice
                        value={Boolean(config.autoFlip)}
                        onPick={(autoFlip) => setOption({ autoFlip })}
                        options={[{ id: false, label: 'Tabuleiro fixo' }, { id: true, label: 'Girar a cada lance' }]}
                      />
                    </SheetCard>
                  )}
                  <button type="button" disabled={over || !history.length} onClick={() => setConfirm({ type: 'resign' })} className={footBtn + 'w-full text-rose-300'}>
                    <Flag className="w-3.5 h-3.5" /> Desistir
                  </button>
                  {confirm && (
                    <SheetConfirm
                      text={confirmText}
                      confirmLabel="Confirmar"
                      onCancel={() => setConfirm(null)}
                      onConfirm={accept}
                    />
                  )}
                </GameSettingsSheet>
              </div>

              {confirm && !configOpen && (
                <div className="rounded-2xl border border-rose-500/40 bg-rose-500/10 p-3 space-y-2">
                  <p className="text-[11px] text-rose-200">{confirmText}</p>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button type="button" onClick={() => setConfirm(null)} className="py-1.5 rounded-lg bg-zinc-900 border border-zinc-700 text-[11px] font-bold text-zinc-200">Cancelar</button>
                    <button type="button" className="py-1.5 rounded-lg bg-rose-500 text-zinc-950 text-[11px] font-extrabold" onClick={accept}>Confirmar</button>
                  </div>
                </div>
              )}

              <div data-chk="card" className={card + 'px-3.5 py-2 flex items-center justify-between gap-2'}>
                {player(1)}
                <span role="status" className="flex-1 text-center text-[11px] font-bold text-zinc-200 apx-wrap">{status}</span>
                {player(2)}
              </div>

              {over && (
                <div className="bg-emerald-500/10 border border-emerald-500/35 rounded-2xl p-3 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Trophy className="w-4 h-4 text-emerald-300 shrink-0" />
                    <p className="text-xs font-extrabold text-zinc-100 apx-wrap">{status}</p>
                  </div>
                  <button type="button" onClick={() => restart()} className="px-3 py-1.5 rounded-xl bg-emerald-500 text-zinc-950 text-[11px] font-extrabold whitespace-nowrap">Jogar de novo</button>
                </div>
              )}

              <div data-chk="moldura" className="w-full max-w-[360px] mx-auto bg-zinc-800 border border-zinc-600 rounded-2xl p-1.5">
                <div className="relative aspect-square w-full rounded-xl overflow-hidden border border-zinc-600">
                  <div data-cores="originais" className="grid grid-cols-8 grid-rows-8 w-full h-full select-none">
                    {ranks.flatMap((rank, r) => files.map((file, f) => {
                      const square = file + rank;
                      const piece = game.get(square);
                      const dark = (rank + file.charCodeAt(0)) % 2 === 1;
                      const target = targets.some((m) => m.to === square);
                      const inCheck = game.inCheck() && piece?.type === 'k' && piece.color === turn;
                      const isLast = last?.from === square || last?.to === square;
                      const style = inCheck ? 'bg-rose-600/70 ring-2 ring-inset ring-rose-400'
                        : selected === square ? 'bg-sky-500/60 ring-2 ring-inset ring-sky-200'
                          : isLast ? 'bg-sky-500/35 ring-1 ring-inset ring-sky-400/80'
                            : dark ? 'bg-zinc-950' : 'bg-zinc-500';
                      return (
                        <button key={square} type="button" onClick={() => tap(square)} className={'relative min-w-0 min-h-0 ' + style}
                          aria-label={square + (piece ? ` ${NAMES[piece.type]} de ${nameOf(piece.color)}` : '')}>
                          {f === 0 && <span className={'absolute left-0.5 top-0 text-[8px] font-bold ' + (dark ? 'text-zinc-500' : 'text-zinc-950')}>{rank}</span>}
                          {r === 7 && <span className={'absolute right-0.5 bottom-0 text-[8px] font-bold ' + (dark ? 'text-zinc-500' : 'text-zinc-950')}>{file}</span>}
                          {piece && (
                            <span ref={last?.to === square ? movedRef : null} className="absolute inset-0.5 z-10">
                              <Piece type={piece.type} paint={paintOf(piece.color)} />
                            </span>
                          )}
                          {target && <span className={'absolute z-20 rounded-full ' + (piece ? 'inset-0.5 border-[3px] border-sky-300' : 'inset-[36%] bg-sky-400 ring-2 ring-zinc-950/80')} />}
                        </button>
                      );
                    }))}
                  </div>
                </div>
              </div>

              {promotion && (
                <div className={card + 'p-2'}>
                  <p className="text-center text-[11px] text-zinc-400">Promover para:</p>
                  <div data-cores="originais" className="grid grid-cols-4 gap-2">
                    {['q', 'r', 'b', 'n'].map((type) => (
                      <button key={type} type="button" aria-label={NAMES[type]} onClick={() => play({ ...promotion, promotion: type })} className="aspect-square rounded-xl bg-zinc-500 p-1">
                        <Piece type={type} paint={paintOf(turn)} />
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex items-center justify-between gap-2 max-w-[360px] mx-auto">
                <button type="button" data-chk="btn" onClick={undo} disabled={!history.length || thinking || (vsAI && history.length < (config.side === 'b' ? 2 : 1))} className={footBtn + 'text-zinc-200'}>
                  <RotateCcw className="w-3.5 h-3.5" /><span>Desfazer</span>
                </button>
                <button type="button" data-chk="btn" data-destaque onClick={() => change({})} className={footBtn + 'text-emerald-300 hover:border-emerald-500/40'}>
                  <RotateCcw className="w-3.5 h-3.5" /><span>Nova partida</span>
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
