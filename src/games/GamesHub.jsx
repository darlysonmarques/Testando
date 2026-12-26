import React from 'react';
import { randSuffix } from '../ids.js';
import HelpButton from '../components/HelpButton.jsx';
import { Check, ChevronLeft, ChevronRight, History, RotateCcw, SlidersHorizontal, Trash2, Trophy, Volume2, VolumeX, X, ZoomIn, ZoomOut } from 'lucide-react';
import { CHECKERS_TURN_START, checkersChooseAIMove, checkersCloneBoard, checkersCrown, checkersHasShield, checkersHit, checkersNextTurn, checkersCountPieces, checkersCreateBoard, checkersGetAllLegalMoves, checkersIsKing, checkersOwner } from './checkers.js';
import { CHK_FUN_DEFAULT, checkersCreateFunBoard, checkersFunActive, checkersFunLabels, checkersMaxExtra, checkersNormalizeFun, checkersRules } from './checkersModes.js';
import ChessGame, { ChessLogo } from './ChessGame.jsx';
import { TTT_DIFFICULTIES, TTT_SIZES, tttChooseAIMove, tttCreateCells, tttEvaluateResult, tttWinLength } from './tictactoe.js';
import { CrownIcon, GamepadIcon } from '../components/icons.jsx';
import { useTheme } from '../theme/useTheme.js';

export class GamesErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  componentDidCatch(err) {
    console.error('Erro na central de jogos:', err);
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="fixed inset-0 z-50 bg-fundo-oled flex items-center justify-center p-6">
          <div className={"w-full max-w-xs " + (this.props.nightMode !== false ? "bg-zinc-900" : "bg-fundo-cartao") + " border border-zinc-800 rounded-3xl p-5 text-center space-y-3"}>
            <p className="text-sm font-bold text-zinc-100">Não foi possível abrir o jogo</p>
            <p className="text-xs text-zinc-400">O restante do aplicativo continua intacto.</p>
            <button
              type="button"
              onClick={this.props.onClose}
              className="w-full py-2.5 rounded-xl bg-emerald-500 text-zinc-950 text-xs font-extrabold"
            >
              Voltar ao app
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

// Cores de seleção por jogador (J1 = verde, J2 = âmbar): casa da peça selecionada e casas de destino
const CHK_SELECT_STYLE = {
  emerald: {
    selected: 'bg-emerald-500/60 ring-2 ring-inset ring-emerald-300',
    target: 'bg-emerald-600/45 ring-1 ring-inset ring-emerald-400/80',
    dot: 'bg-emerald-400',
    text: 'text-emerald-300'
  },
  gold: {
    selected: 'bg-amber-400/45 ring-2 ring-inset ring-amber-200',
    target: 'bg-amber-500/30 ring-1 ring-inset ring-amber-300/80',
    dot: 'bg-amber-300',
    text: 'text-amber-300'
  },
  crimson: {
    selected: 'bg-red-600/60 ring-2 ring-inset ring-red-200',
    target: 'bg-red-600/35 ring-1 ring-inset ring-red-400/80',
    dot: 'bg-red-400',
    text: 'text-red-400'
  },
  amber: {
    selected: 'bg-amber-500/60 ring-2 ring-inset ring-amber-300',
    target: 'bg-amber-600/45 ring-1 ring-inset ring-amber-400/80',
    dot: 'bg-amber-400',
    text: 'text-amber-300'
  }
};

const CHK_VARIANT_INFO = {
  brazilian: { size: 8, label: 'Brasileiras', title: 'Damas brasileiras', board: '8×8', pieces: 12 },
  international: { size: 10, label: 'Internacionais', title: 'Damas internacionais', board: '10×10', pieces: 20 }
};

const tttDiffLabel = (difficulty) => {
  if (difficulty === 'unbeatable') return 'Imbatível';
  if (difficulty === 'medium') return 'Médio';
  return 'Normal';
};

export function GamesHubModal({ activeGame, onSelectGame, onClose, nightMode = true }) {
  // Temas: as Damas trocam Verde/Âmbar por Dourado/Preto ou Crimson/Preto (nomes e visual).
  const tema = useTheme();
  const chkTema = tema === 'dourado' ? 'gold' : tema === 'crimson' ? 'crimson' : null;
  const chkP1 = tema === 'dourado' ? 'Dourado' : tema === 'crimson' ? 'Crimson' : 'Verde';
  const chkP2 = chkTema ? 'Preto' : 'Âmbar';
  const [mode, setMode] = React.useState('ai');
  const [difficulty, setDifficulty] = React.useState('medium');
  const [checkersStartMode, setCheckersStartMode] = React.useState(() => {
    try {
      const saved = localStorage.getItem('axion_checkers_start_mode');
      if (saved === 'random' || saved === 'p1' || saved === 'p2') return saved;
    } catch {}
    return 'random';
  });
  const checkersLastStarterRef = React.useRef(null);
  const resolveCheckersStarter = (cfg = checkersStartMode) => {
    if (cfg === 'p1') return 1;
    if (cfg === 'p2') return -1;
    const prev = checkersLastStarterRef.current;
    const picked = prev === 1 && Math.random() < 0.65 ? -1 : prev === -1 && Math.random() < 0.65 ? 1 : Math.random() < 0.5 ? 1 : -1;
    checkersLastStarterRef.current = picked;
    return picked;
  };
  const [checkersActualStarter, setCheckersActualStarter] = React.useState(() => {
    try {
      const saved = localStorage.getItem('axion_checkers_start_mode');
      if (saved === 'p1') return 1;
      if (saved === 'p2') return -1;
    } catch {}
    const first = Math.random() < 0.5 ? 1 : -1;
    checkersLastStarterRef.current = first;
    return first;
  });
  const [checkersVariant, setCheckersVariant] = React.useState(() => {
    try {
      if (localStorage.getItem('axion_checkers_variant') === 'international') return 'international';
    } catch {}
    return 'brazilian';
  });
  const [chkVariantConfirm, setChkVariantConfirm] = React.useState(null); // variante aguardando confirmação
  // Modo maluco da partida atual (também é a preferência para a próxima)
  const [checkersFun, setCheckersFun] = React.useState(() => {
    try {
      return checkersNormalizeFun(JSON.parse(localStorage.getItem('axion_checkers_fun')));
    } catch {}
    return { ...CHK_FUN_DEFAULT };
  });
  const [chkFunConfirm, setChkFunConfirm] = React.useState(null); // modo aguardando confirmação
  const [board, setBoard] = React.useState(() => checkersCreateFunBoard(CHK_VARIANT_INFO[checkersVariant].size, checkersFun));
  const [turn, setTurn] = React.useState(() => checkersActualStarter);
  const [turnInfo, setTurnInfo] = React.useState(() => ({ ...CHECKERS_TURN_START }));
  const [selected, setSelected] = React.useState(null);
  const [chainState, setChainState] = React.useState(null);
  const [lastMove, setLastMove] = React.useState(null);
  const [history, setHistory] = React.useState([]);
  const [quietCounter, setQuietCounter] = React.useState(0);
  const [aiThinking, setAiThinking] = React.useState(false);

  // Histórico persistente de partidas (Damas + Jogo da Velha: I.A e PvP)
  const [gameMatchHistory, setGameMatchHistory] = React.useState(() => {
    try {
      const raw = localStorage.getItem('axion_games_match_history');
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });
  const [checkersSubTab, setCheckersSubTab] = React.useState('play'); // 'play' | 'history'
  const [checkersHistFilter, setCheckersHistFilter] = React.useState('all'); // 'all' | 'ai' | 'pvp'
  const [checkersConfigOpen, setCheckersConfigOpen] = React.useState(false);
  const [checkersRulesOpen, setCheckersRulesOpen] = React.useState(false);
  const [confirmClearChkHist, setConfirmClearChkHist] = React.useState(false);
  const [tttSubTab, setTttSubTab] = React.useState('play'); // 'play' | 'history'
  const [tttHistFilter, setTttHistFilter] = React.useState('all'); // 'all' | 'ai' | 'pvp'
  const [tttConfigOpen, setTttConfigOpen] = React.useState(false);
  const [confirmClearTttHist, setConfirmClearTttHist] = React.useState(false);

  const appendGameMatchRecord = React.useCallback((entry) => {
    setGameMatchHistory((prev) => {
      const next = [entry, ...prev].slice(0, 80);
      try {
        localStorage.setItem('axion_games_match_history', JSON.stringify(next));
      } catch {}
      return next;
    });
  }, []);

  const clearGameHistoryByType = (gameKey) => {
    setGameMatchHistory((prev) => {
      const next = prev.filter((item) => item.game !== gameKey);
      try {
        localStorage.setItem('axion_games_match_history', JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  const formatMatchClock = () => {
    const now = new Date();
    const dd = String(now.getDate()).padStart(2, '0');
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const hh = String(now.getHours()).padStart(2, '0');
    const mi = String(now.getMinutes()).padStart(2, '0');
    return `${dd}/${mm} às ${hh}:${mi}`;
  };

  // Estado de animação (deslize da peça + captura com encolhimento e fade-out)
  const [animStep, setAnimStep] = React.useState(null);

  // Estados do Jogo da Velha (3x3)
  const [tttMode, setTttMode] = React.useState('ai'); // 'ai' | 'pvp'
  const [tttDifficulty, setTttDifficulty] = React.useState('unbeatable'); // 'normal' | 'unbeatable'
  const [tttStarter, setTttStarter] = React.useState('human'); // 'human' | 'ai'
  const [tttSize, setTttSize] = React.useState(() => {
    try {
      const saved = parseInt(localStorage.getItem('axion_ttt_size'), 10);
      if (TTT_SIZES.includes(saved)) return saved;
    } catch {}
    return 3;
  });
  const tttWinLen = tttWinLength(tttSize);
  const [tttCells, setTttCells] = React.useState(() => tttCreateCells(tttSize));
  const [tttLastMove, setTttLastMove] = React.useState(null);
  const [tttSizeConfirm, setTttSizeConfirm] = React.useState(null); // tamanho aguardando confirmação
  const [tttTurn, setTttTurn] = React.useState('X'); // X = Você / J1, O = IA / J2
  const [tttScore, setTttScore] = React.useState(() => {
    try {
      const raw = localStorage.getItem('axion_ttt_session_v1');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.score && typeof parsed.score === 'object') {
          return {
            x: Number(parsed.score.x) || 0,
            draws: Number(parsed.score.draws) || 0,
            o: Number(parsed.score.o) || 0
          };
        }
      }
    } catch {}
    return { x: 0, draws: 0, o: 0 };
  });
  const [tttAiThinking, setTttAiThinking] = React.useState(false);
  const [exitConfirmOpen, setExitConfirmOpen] = React.useState(false);
  const restoredSessionRef = React.useRef(false);
  // Fica true depois que a última partida salva foi restaurada.
  const [sessionRestored, setSessionRestored] = React.useState(false);

  // Restaura última partida e configuração salva ao montar o GamesHubModal
  React.useEffect(() => {
    if (restoredSessionRef.current) return;
    restoredSessionRef.current = true;
    try {
      const raw = localStorage.getItem('axion_games_last_session_v1');
      if (!raw) return;
      const saved = JSON.parse(raw);
      if (!saved || typeof saved !== 'object') return;

      if (saved.ttt && typeof saved.ttt === 'object') {
        const nextSize = TTT_SIZES.includes(Number(saved.ttt.size)) ? Number(saved.ttt.size) : 3;
        const expectedLen = nextSize * nextSize;
        const validCells =
          Array.isArray(saved.ttt.cells) &&
          saved.ttt.cells.length === expectedLen &&
          saved.ttt.cells.every((c) => c === null || c === 'X' || c === 'O');
        setTttSize(nextSize);
        if (saved.ttt.mode === 'ai' || saved.ttt.mode === 'pvp') setTttMode(saved.ttt.mode);
        if (TTT_DIFFICULTIES.includes(saved.ttt.difficulty)) {
          setTttDifficulty(saved.ttt.difficulty);
        }
        if (saved.ttt.starter === 'human' || saved.ttt.starter === 'ai') setTttStarter(saved.ttt.starter);
        if (validCells) {
          // Rodada já encerrada: placar, histórico e som não se repetem ao reabrir.
          tttScoreRecordedRef.current = Boolean(
            tttEvaluateResult(saved.ttt.cells, nextSize, tttWinLength(nextSize)).winner
          );
          setTttCells(saved.ttt.cells);
          setTttTurn(saved.ttt.turn === 'O' ? 'O' : 'X');
          setTttLastMove(typeof saved.ttt.lastMove === 'number' ? saved.ttt.lastMove : null);
        } else {
          setTttCells(tttCreateCells(nextSize));
        }
        if (saved.ttt.score && typeof saved.ttt.score === 'object') {
          setTttScore({
            x: Number(saved.ttt.score.x) || 0,
            draws: Number(saved.ttt.score.draws) || 0,
            o: Number(saved.ttt.score.o) || 0
          });
        }
      }

      if (saved.checkers && typeof saved.checkers === 'object') {
        const nextVariant = saved.checkers.variant === 'international' ? 'international' : 'brazilian';
        const expectedBoardSize = CHK_VARIANT_INFO[nextVariant].size;
        const validBoard =
          Array.isArray(saved.checkers.board) &&
          saved.checkers.board.length === expectedBoardSize &&
          saved.checkers.board.every(
            (row) =>
              Array.isArray(row) &&
              row.length === expectedBoardSize &&
              row.every((v) => Number.isInteger(v) && Math.abs(v) <= 4)
          );
        if (saved.checkers.mode === 'ai' || saved.checkers.mode === 'pvp') setMode(saved.checkers.mode);
        if (
          saved.checkers.difficulty === 'easy' ||
          saved.checkers.difficulty === 'medium' ||
          saved.checkers.difficulty === 'hard' ||
          saved.checkers.difficulty === 'master'
        ) {
          setDifficulty(saved.checkers.difficulty);
        }
        if (
          saved.checkers.startMode === 'random' ||
          saved.checkers.startMode === 'p1' ||
          saved.checkers.startMode === 'p2'
        ) {
          setCheckersStartMode(saved.checkers.startMode);
        }
        if (saved.checkers.actualStarter === 1 || saved.checkers.actualStarter === -1) {
          setCheckersActualStarter(saved.checkers.actualStarter);
        }
        setCheckersVariant(nextVariant);
        const nextFun = checkersNormalizeFun(saved.checkers.fun);
        setCheckersFun(nextFun);
        if (validBoard) {
          setBoard(saved.checkers.board);
          setTurn(saved.checkers.turn === -1 ? -1 : 1);
          const info = saved.checkers.turnInfo;
          setTurnInfo({ n1: Number(info?.n1) || 0, n2: Number(info?.n2) || 0, bonus: info?.bonus === true });
          setLastMove(saved.checkers.lastMove && typeof saved.checkers.lastMove === 'object' ? saved.checkers.lastMove : null);
          setHistory(Array.isArray(saved.checkers.history) ? saved.checkers.history : []);
          setQuietCounter(Number(saved.checkers.quietCounter) || 0);
          setChainState(saved.checkers.chainState && typeof saved.checkers.chainState === 'object' ? saved.checkers.chainState : null);
        } else {
          setBoard(checkersCreateFunBoard(expectedBoardSize, nextFun));
        }
      }
    } catch {}
  }, []);

  // Declarado depois do efeito acima: entra no mesmo lote que o tabuleiro restaurado.
  React.useEffect(() => setSessionRestored(true), []);

  const persistLastGameSession = React.useCallback(() => {
    try {
      const payload = {
        savedAt: Date.now(),
        activeGame: activeGame || null,
        ttt: {
          mode: tttMode,
          difficulty: tttDifficulty,
          starter: tttStarter,
          size: tttSize,
          cells: tttCells,
          turn: tttTurn,
          lastMove: tttLastMove,
          score: tttScore
        },
        checkers: {
          mode,
          difficulty,
          startMode: checkersStartMode,
          actualStarter: checkersActualStarter,
          variant: checkersVariant,
          fun: checkersFun,
          board,
          turn,
          turnInfo,
          lastMove,
          history,
          quietCounter,
          chainState
        }
      };
      localStorage.setItem('axion_games_last_session_v1', JSON.stringify(payload));
      localStorage.setItem('axion_ttt_session_v1', JSON.stringify({ score: tttScore }));
    } catch {}
  }, [
    activeGame,
    tttMode,
    tttDifficulty,
    tttStarter,
    tttSize,
    tttCells,
    tttTurn,
    tttLastMove,
    tttScore,
    mode,
    difficulty,
    checkersStartMode,
    checkersActualStarter,
    checkersVariant,
    checkersFun,
    board,
    turn,
    turnInfo,
    lastMove,
    history,
    quietCounter,
    chainState
  ]);

  React.useEffect(() => {
    persistLastGameSession();
  }, [persistLastGameSession]);

  React.useEffect(() => {
    const onVisibilityOrPageHide = () => {
      if (document.visibilityState === 'hidden') {
        persistLastGameSession();
      }
    };
    const onPageHide = () => {
      persistLastGameSession();
    };
    document.addEventListener('visibilitychange', onVisibilityOrPageHide);
    window.addEventListener('pagehide', onPageHide);
    return () => {
      document.removeEventListener('visibilitychange', onVisibilityOrPageHide);
      window.removeEventListener('pagehide', onPageHide);
    };
  }, [persistLastGameSession]);
  const tttTimerRef = React.useRef(null);
  const tttScoreRecordedRef = React.useRef(false);

  const [soundEnabled, setSoundEnabled] = React.useState(true);
  const soundEnabledRef = React.useRef(true);
  const audioCtxRef = React.useRef(null);
  const prevStatusRef = React.useRef(null); // null = ainda sem base para comparar

  React.useEffect(() => {
    soundEnabledRef.current = soundEnabled;
  }, [soundEnabled]);

  const getAudioCtx = () => {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      if (!audioCtxRef.current || audioCtxRef.current.state === 'closed') {
        audioCtxRef.current = new AudioCtx();
      }
      if (audioCtxRef.current.state === 'suspended') {
        audioCtxRef.current.resume().catch(() => {});
      }
      return audioCtxRef.current;
    } catch {
      return null;
    }
  };

  const playCheckersSound = (type) => {
    if (!soundEnabledRef.current) return;
    const ctx = getAudioCtx();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;

      const playTone = ({
        freqStart,
        freqEnd = freqStart,
        duration = 0.08,
        delay = 0,
        volume = 0.12,
        wave = 'triangle'
      }) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = wave;
        osc.frequency.setValueAtTime(freqStart, now + delay);
        if (freqEnd !== freqStart) {
          osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + delay + duration);
        }
        gain.gain.setValueAtTime(0.0001, now + delay);
        gain.gain.linearRampToValueAtTime(volume, now + delay + 0.008);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + delay + duration);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + delay);
        osc.stop(now + delay + duration + 0.015);
      };

      if (type === 'select') {
        playTone({ freqStart: 540, freqEnd: 460, duration: 0.04, volume: 0.06, wave: 'sine' });
      } else if (type === 'move') {
        // Toque seco e bem audível de peça no tabuleiro
        playTone({ freqStart: 245, freqEnd: 118, duration: 0.075, volume: 0.24, wave: 'triangle' });
        playTone({ freqStart: 490, freqEnd: 200, duration: 0.038, volume: 0.11, wave: 'sine' });
      } else if (type === 'capture') {
        // Estalo mais encorpado e nítido ao capturar
        playTone({ freqStart: 320, freqEnd: 95, duration: 0.095, volume: 0.2, wave: 'triangle' });
        playTone({ freqStart: 680, freqEnd: 240, duration: 0.055, delay: 0.01, volume: 0.09, wave: 'square' });
      } else if (type === 'king') {
        // Acorde curto ascendente para coroação
        playTone({ freqStart: 523.25, duration: 0.12, delay: 0.0, volume: 0.11, wave: 'triangle' });
        playTone({ freqStart: 659.25, duration: 0.13, delay: 0.08, volume: 0.12, wave: 'triangle' });
        playTone({ freqStart: 783.99, duration: 0.18, delay: 0.16, volume: 0.13, wave: 'sine' });
      } else if (type === 'win') {
        // Fanfarra curta e clara de vitória
        playTone({ freqStart: 523.25, duration: 0.13, delay: 0.0, volume: 0.23, wave: 'triangle' });
        playTone({ freqStart: 659.25, duration: 0.13, delay: 0.1, volume: 0.24, wave: 'triangle' });
        playTone({ freqStart: 783.99, duration: 0.15, delay: 0.2, volume: 0.24, wave: 'triangle' });
        playTone({ freqStart: 1046.5, duration: 0.3, delay: 0.3, volume: 0.25, wave: 'triangle' });
        playTone({ freqStart: 523.25, duration: 0.28, delay: 0.3, volume: 0.11, wave: 'sine' });
      } else if (type === 'lose') {
        // Cadência descendente clara de derrota
        playTone({ freqStart: 392.0, freqEnd: 370.0, duration: 0.16, delay: 0.0, volume: 0.23, wave: 'triangle' });
        playTone({ freqStart: 329.63, freqEnd: 311.13, duration: 0.18, delay: 0.15, volume: 0.23, wave: 'triangle' });
        playTone({ freqStart: 246.94, freqEnd: 207.65, duration: 0.3, delay: 0.31, volume: 0.22, wave: 'triangle' });
      } else if (type === 'mark_x') {
        playTone({ freqStart: 560, freqEnd: 390, duration: 0.075, volume: 0.21, wave: 'triangle' });
        playTone({ freqStart: 840, freqEnd: 620, duration: 0.035, volume: 0.08, wave: 'sine' });
      } else if (type === 'mark_o') {
        playTone({ freqStart: 350, freqEnd: 225, duration: 0.08, volume: 0.22, wave: 'triangle' });
        playTone({ freqStart: 510, freqEnd: 340, duration: 0.035, volume: 0.08, wave: 'sine' });
      } else if (type === 'draw') {
        playTone({ freqStart: 440, duration: 0.13, delay: 0.0, volume: 0.2, wave: 'triangle' });
        playTone({ freqStart: 392, duration: 0.18, delay: 0.14, volume: 0.19, wave: 'triangle' });
      }
    } catch {
      // ignora erro de áudio no WebView
    }
  };

  const timersRef = React.useRef([]);
  const boardRef = React.useRef(board);
  const aiRunningRef = React.useRef(false);

  React.useEffect(() => {
    boardRef.current = board;
  }, [board]);

  const clearAllTimers = () => {
    for (let i = 0; i < timersRef.current.length; i++) {
      clearTimeout(timersRef.current[i]);
    }
    timersRef.current = [];
    if (tttTimerRef.current) {
      clearTimeout(tttTimerRef.current);
      tttTimerRef.current = null;
    }
    aiRunningRef.current = false;
  };

  const scheduleTimer = (fn, ms) => {
    const id = setTimeout(() => {
      timersRef.current = timersRef.current.filter((t) => t !== id);
      fn();
    }, ms);
    timersRef.current.push(id);
    return id;
  };

  React.useEffect(() => {
    return () => clearAllTimers();
  }, []);

  const isAnimating = Boolean(animStep);

  const chkRules = React.useMemo(() => checkersRules(checkersFun), [checkersFun]);
  const legalMoves = React.useMemo(() => checkersGetAllLegalMoves(board, turn, chkRules), [board, turn, chkRules]);
  const counts = React.useMemo(() => checkersCountPieces(board), [board]);

  const gameResult = React.useMemo(() => {
    if (counts.p1 === 0) return { status: 'win', winner: -1 };
    if (counts.p2 === 0) return { status: 'win', winner: 1 };
    if (!chainState && !isAnimating && legalMoves.length === 0) {
      return { status: 'win', winner: turn === 1 ? -1 : 1 };
    }
    if (quietCounter >= 40) return { status: 'draw', winner: 0 };
    return { status: 'playing', winner: 0 };
  }, [counts, legalMoves, turn, chainState, quietCounter, isAnimating]);

  React.useEffect(() => {
    // O estado restaurado vira a base: uma partida que já tinha acabado não toca de novo.
    if (!sessionRestored) return;
    if (prevStatusRef.current === 'playing' && gameResult.status !== 'playing') {
      const endType =
        gameResult.status === 'draw'
          ? 'draw'
          : mode === 'ai' && gameResult.winner === -1
            ? 'lose'
            : 'win';
      const outcomeLabel =
        gameResult.status === 'draw'
          ? 'Empate'
          : mode === 'ai'
            ? gameResult.winner === 1
              ? 'Vitória'
              : 'Derrota'
            : gameResult.winner === 1
              ? `Vitória J1 (${chkP1})`
              : `Vitória J2 (${chkP2})`;
      const starterLabel =
        mode === 'ai'
          ? checkersActualStarter === 1
            ? 'Você'
            : 'I.A.'
          : checkersActualStarter === 1
            ? `J1 (${chkP1})`
            : `J2 (${chkP2})`;
      appendGameMatchRecord({
        id: 'gm-chk-' + Date.now() + '-' + randSuffix(6),
        game: 'checkers',
        variant: checkersVariant,
        mode,
        difficulty: mode === 'ai' ? difficulty : null,
        funLabels: checkersFunLabels(checkersFun, board.length),
        funSide: checkersFun.side,
        outcome: endType,
        outcomeLabel,
        starterLabel,
        startMode: checkersStartMode,
        movesCount: history.length + 1,
        remainingPieces: `${counts.p1}×${counts.p2}`,
        playedAt: formatMatchClock()
      });
      scheduleTimer(() => {
        playCheckersSound(endType);
      }, 180);
    }
    prevStatusRef.current = gameResult.status;
  }, [sessionRestored, gameResult.status, gameResult.winner, mode, difficulty, checkersActualStarter, checkersStartMode]);

  const canCapture = !chainState && legalMoves.length > 0 && legalMoves[0].captures > 0;
  const mustCapture = canCapture && !chkRules.optional.includes(turn);

  // Passa a vez (ou repete, no Turno duplo)
  const passCheckersTurn = (player, nextBoard) => {
    const after = checkersNextTurn(turnInfo, player, chkRules, nextBoard);
    setTurnInfo(after.info);
    setTurn(after.turn);
  };

  // Partida de Damas em andamento = já houve ao menos um lance e ainda não terminou
  const checkersInProgress =
    gameResult.status === 'playing' && (history.length > 0 || Boolean(chainState) || lastMove !== null);

  const requestCheckersVariant = (nextVariant) => {
    if (nextVariant === checkersVariant) {
      setChkVariantConfirm(null);
      return;
    }
    if (checkersInProgress) {
      setChkVariantConfirm(nextVariant);
      return;
    }
    resetGame(mode, difficulty, checkersStartMode, nextVariant);
  };

  const requestCheckersFun = (patch) => {
    const nextFun = checkersNormalizeFun({ ...checkersFun, ...patch });
    if (JSON.stringify(nextFun) === JSON.stringify(checkersFun)) {
      setChkFunConfirm(null);
      return;
    }
    // Só o que muda o tabuleiro precisa de confirmação no meio da partida.
    if (checkersInProgress && (checkersFunActive(checkersFun) || checkersFunActive(nextFun))) {
      setChkFunConfirm(nextFun);
      return;
    }
    if (checkersInProgress) {
      setCheckersFun(nextFun);
      try {
        localStorage.setItem('axion_checkers_fun', JSON.stringify(nextFun));
      } catch {}
      return;
    }
    resetGame(mode, difficulty, checkersStartMode, checkersVariant, nextFun);
  };

  const movableOriginSet = React.useMemo(() => {
    const s = new Set();
    if (chainState) {
      s.add(`${chainState.curR},${chainState.curC}`);
      return s;
    }
    for (let i = 0; i < legalMoves.length; i++) {
      s.add(`${legalMoves[i].fromR},${legalMoves[i].fromC}`);
    }
    return s;
  }, [legalMoves, chainState]);

  const activeTargetMap = React.useMemo(() => {
    const map = new Map();
    if (!selected) return map;

    const sourceMoves = chainState
      ? chainState.remainingMoves
      : legalMoves.filter((m) => m.fromR === selected.r && m.fromC === selected.c);

    for (let i = 0; i < sourceMoves.length; i++) {
      const m = sourceMoves[i];
      if (!m.steps || m.steps.length === 0) continue;
      const firstStep = m.steps[0];
      const key = `${firstStep.toR},${firstStep.toC}`;
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(m);
    }
    return map;
  }, [selected, legalMoves, chainState]);

  const resetGame = (nextMode = mode, nextDiff = difficulty, nextStartMode = checkersStartMode, nextVariant = checkersVariant, nextFun = checkersFun) => {
    clearAllTimers();
    const initialTurn = resolveCheckersStarter(nextStartMode);
    try {
      localStorage.setItem('axion_checkers_start_mode', nextStartMode);
      localStorage.setItem('axion_checkers_variant', nextVariant);
      localStorage.setItem('axion_checkers_fun', JSON.stringify(nextFun));
    } catch {}
    prevStatusRef.current = 'playing';
    setMode(nextMode);
    setDifficulty(nextDiff);
    setCheckersStartMode(nextStartMode);
    setCheckersActualStarter(initialTurn);
    setCheckersVariant(nextVariant);
    setChkVariantConfirm(null);
    setCheckersFun(nextFun);
    setChkFunConfirm(null);
    setBoard(checkersCreateFunBoard(CHK_VARIANT_INFO[nextVariant].size, nextFun));
    setTurn(initialTurn);
    setTurnInfo({ ...CHECKERS_TURN_START });
    setSelected(null);
    setChainState(null);
    setLastMove(null);
    setHistory([]);
    setQuietCounter(0);
    setAiThinking(false);
    setAnimStep(null);
  };

  const animIdRef = React.useRef(0);

  // Executa um passo animado (deslize + fade-out da peça capturada) e chama onComplete ao final
  const runAnimatedStep = (curBoard, fromR, fromC, step, onComplete) => {
    const piece = curBoard[fromR][fromC];
    const hasCap = step.capR >= 0 && step.capC >= 0;
    const capPiece = hasCap ? curBoard[step.capR][step.capC] : 0;
    const stepId = ++animIdRef.current;

    setAnimStep({
      id: stepId,
      fromR,
      fromC,
      toR: step.toR,
      toC: step.toC,
      piece,
      capR: hasCap ? step.capR : -1,
      capC: hasCap ? step.capC : -1,
      capPiece,
      capShield: checkersHasShield(capPiece),
      active: false
    });

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        setAnimStep((prev) => (prev && prev.id === stepId ? { ...prev, active: true } : prev));
        playCheckersSound(hasCap ? 'capture' : 'move');
      });
    });

    scheduleTimer(() => {
      setAnimStep((prev) => (prev && prev.id === stepId ? null : prev));
      onComplete();
    }, hasCap ? 210 : 170);
  };

  // Turno da IA com trava rígida (aiRunningRef) para animar capturas múltiplas sem disparos duplicados
  React.useEffect(() => {
    if (activeGame !== 'checkers') return;
    if (mode !== 'ai') return;
    if (turn !== -1) return;
    if (gameResult.status !== 'playing') return;
    if (aiRunningRef.current) return;

    aiRunningRef.current = true;
    setAiThinking(true);
    scheduleTimer(() => {
      const startBoard = boardRef.current;
      const aiMove = checkersChooseAIMove(startBoard, difficulty, chkRules, turnInfo);
      if (!aiMove || !aiMove.steps || aiMove.steps.length === 0) {
        aiRunningRef.current = false;
        setAiThinking(false);
        return;
      }

      const origPiece = startBoard[aiMove.fromR][aiMove.fromC];
      const isResetQuiet = aiMove.captures > 0 || !checkersIsKing(origPiece);
      const totalSteps = aiMove.steps.length;

      const executeStepIndex = (idx, workingBoard, curR, curC) => {
        const st = aiMove.steps[idx];
        const isLastStep = idx === totalSteps - 1;

        runAnimatedStep(workingBoard, curR, curC, st, () => {
          const nextBoard = checkersCloneBoard(workingBoard);
          const p = nextBoard[curR][curC];
          nextBoard[curR][curC] = 0;
          if (st.capR >= 0 && st.capC >= 0) {
            nextBoard[st.capR][st.capC] = checkersHit(nextBoard[st.capR][st.capC]);
          }

          const placedPiece = isLastStep ? checkersCrown(p, st.toR, workingBoard.length) : p;
          if (placedPiece !== p) playCheckersSound('king');
          nextBoard[st.toR][st.toC] = placedPiece;

          boardRef.current = nextBoard;
          setBoard(nextBoard);
          setLastMove({
            fromR: aiMove.fromR,
            fromC: aiMove.fromC,
            toR: st.toR,
            toC: st.toC
          });

          if (!isLastStep) {
            scheduleTimer(() => {
              executeStepIndex(idx + 1, nextBoard, st.toR, st.toC);
            }, 60);
          } else {
            setQuietCounter((prev) => (isResetQuiet ? 0 : prev + 1));
            passCheckersTurn(-1, nextBoard);
            setSelected(null);
            setChainState(null);
            aiRunningRef.current = false;
            setAiThinking(false);
          }
        });
      };

      executeStepIndex(0, startBoard, aiMove.fromR, aiMove.fromC);
    }, difficulty === 'master' ? 180 : difficulty === 'hard' ? 160 : 140);
  }, [activeGame, mode, turn, turnInfo, difficulty, gameResult.status]);

  const handleSquareClick = (r, c) => {
    if (gameResult.status !== 'playing') return;
    if (aiThinking || isAnimating) return;
    if (mode === 'ai' && turn === -1) return;

    const targetKey = `${r},${c}`;

    if (selected && activeTargetMap.has(targetKey)) {
      const matchingMoves = activeTargetMap.get(targetKey);
      const step = matchingMoves[0].steps[0];
      const piece = board[selected.r][selected.c];
      const originSnap = { r: selected.r, c: selected.c };
      const chainSnap = chainState;

      if (!chainSnap) {
        setHistory((prev) => [
          ...prev.slice(-19),
          {
            board: checkersCloneBoard(board),
            turn,
            turnInfo,
            lastMove,
            quietCounter
          }
        ]);
      }

      const continuations = matchingMoves
        .filter((m) => m.steps.length > 1)
        .map((m) => ({ ...m, steps: m.steps.slice(1) }));

      setSelected(null);

      runAnimatedStep(board, originSnap.r, originSnap.c, step, () => {
        const nextBoard = checkersCloneBoard(board);
        nextBoard[originSnap.r][originSnap.c] = 0;
        if (step.capR >= 0 && step.capC >= 0) {
          nextBoard[step.capR][step.capC] = checkersHit(nextBoard[step.capR][step.capC]);
        }

        if (continuations.length > 0) {
          nextBoard[step.toR][step.toC] = piece;
          setBoard(nextBoard);
          setSelected({ r: step.toR, c: step.toC });
          setChainState({
            curR: step.toR,
            curC: step.toC,
            originR: chainSnap ? chainSnap.originR : originSnap.r,
            originC: chainSnap ? chainSnap.originC : originSnap.c,
            remainingMoves: continuations
          });
          setLastMove({
            fromR: originSnap.r,
            fromC: originSnap.c,
            toR: step.toR,
            toC: step.toC
          });
          return;
        }

        const finalPiece = checkersCrown(piece, step.toR, board.length);
        if (finalPiece !== piece) playCheckersSound('king');
        nextBoard[step.toR][step.toC] = finalPiece;

        const hadCapture = step.capR >= 0 || Boolean(chainSnap);
        const isResetQuiet = hadCapture || !checkersIsKing(piece);

        setBoard(nextBoard);
        setLastMove({
          fromR: chainSnap ? chainSnap.originR : originSnap.r,
          fromC: chainSnap ? chainSnap.originC : originSnap.c,
          toR: step.toR,
          toC: step.toC
        });
        setQuietCounter((prev) => (isResetQuiet ? 0 : prev + 1));
        setSelected(null);
        setChainState(null);
        passCheckersTurn(turn, nextBoard);
      });
      return;
    }

    if (chainState) return;

    if (checkersOwner(board[r][c]) === turn && movableOriginSet.has(targetKey)) {
      if (selected && selected.r === r && selected.c === c) {
        setSelected(null);
      } else {
        setSelected({ r, c });
        playCheckersSound('select');
      }
    } else {
      setSelected(null);
    }
  };

  const handleUndo = () => {
    if (aiThinking || isAnimating || history.length === 0) return;
    clearAllTimers();
    const prev = history[history.length - 1];
    setBoard(prev.board);
    setTurn(prev.turn);
    setTurnInfo(prev.turnInfo || { ...CHECKERS_TURN_START });
    setLastMove(prev.lastMove);
    setQuietCounter(prev.quietCounter);
    setHistory((h) => h.slice(0, -1));
    setSelected(null);
    setChainState(null);
    setAiThinking(false);
    setAnimStep(null);
  };

  const diffLabels = {
    easy: 'Fácil',
    medium: 'Médio',
    hard: 'Difícil',
    master: 'Mestre'
  };

  const tttResult = React.useMemo(
    () => tttEvaluateResult(tttCells, tttSize, tttWinLen),
    [tttCells, tttSize, tttWinLen]
  );

  // Partida da Velha em andamento = há jogadas no tabuleiro e ninguém venceu / não deu velha
  const tttInProgress = !tttResult.winner && tttCells.some((cell) => cell !== null);

  const resetTttRound = (
    nextMode = tttMode,
    nextDiff = tttDifficulty,
    nextStarter = tttStarter,
    clearScores = false,
    nextSize = tttSize
  ) => {
    if (tttTimerRef.current) {
      clearTimeout(tttTimerRef.current);
      tttTimerRef.current = null;
    }
    try {
      localStorage.setItem('axion_ttt_size', String(nextSize));
    } catch {}
    setTttMode(nextMode);
    setTttDifficulty(nextDiff);
    setTttStarter(nextStarter);
    setTttSize(nextSize);
    setTttCells(tttCreateCells(nextSize));
    setTttTurn(nextMode === 'ai' && nextStarter === 'ai' ? 'O' : 'X');
    setTttAiThinking(false);
    setTttLastMove(null);
    setTttSizeConfirm(null);
    tttScoreRecordedRef.current = false;
    if (clearScores) {
      setTttScore({ x: 0, draws: 0, o: 0 });
    }
  };

  // Troca de tamanho (3×3 / 9×9): reinicia a rodada e zera o placar; pede confirmação se há partida em andamento
  const requestTttSize = (nextSize) => {
    if (nextSize === tttSize) {
      setTttSizeConfirm(null);
      return;
    }
    if (tttInProgress) {
      setTttSizeConfirm(nextSize);
      return;
    }
    resetTttRound(tttMode, tttDifficulty, tttMode === 'pvp' ? 'human' : tttStarter, true, nextSize);
  };


  // Atualiza placar e som ao fim de uma rodada do Jogo da Velha
  React.useEffect(() => {
    if (!sessionRestored || activeGame !== 'tictactoe') return;
    if (!tttResult.winner) {
      tttScoreRecordedRef.current = false;
      return;
    }
    if (tttScoreRecordedRef.current) return;
    tttScoreRecordedRef.current = true;

    const movesPlayed = tttCells.filter(Boolean).length;
    const starterLabel =
      tttMode === 'ai'
        ? tttStarter === 'ai'
          ? 'I.A. (O)'
          : 'Você (X)'
        : 'J1 (X)';

    if (tttResult.winner === 'draw') {
      setTttScore((prev) => ({ ...prev, draws: prev.draws + 1 }));
      appendGameMatchRecord({
        id: 'gm-ttt-' + Date.now() + '-' + randSuffix(6),
        game: 'tictactoe',
        size: tttSize,
        mode: tttMode,
        difficulty: tttMode === 'ai' ? tttDifficulty : null,
        outcome: 'draw',
        outcomeLabel: 'Empate',
        starterLabel,
        movesCount: movesPlayed,
        playedAt: formatMatchClock()
      });
      scheduleTimer(() => playCheckersSound('draw'), 110);
    } else if (tttResult.winner === 'X') {
      setTttScore((prev) => ({ ...prev, x: prev.x + 1 }));
      appendGameMatchRecord({
        id: 'gm-ttt-' + Date.now() + '-' + randSuffix(6),
        game: 'tictactoe',
        size: tttSize,
        mode: tttMode,
        difficulty: tttMode === 'ai' ? tttDifficulty : null,
        outcome: 'win',
        outcomeLabel: tttMode === 'ai' ? 'Vitória' : 'Vitória J1 (X)',
        starterLabel,
        movesCount: movesPlayed,
        playedAt: formatMatchClock()
      });
      scheduleTimer(() => playCheckersSound('win'), 110);
    } else if (tttResult.winner === 'O') {
      setTttScore((prev) => ({ ...prev, o: prev.o + 1 }));
      appendGameMatchRecord({
        id: 'gm-ttt-' + Date.now() + '-' + randSuffix(6),
        game: 'tictactoe',
        size: tttSize,
        mode: tttMode,
        difficulty: tttMode === 'ai' ? tttDifficulty : null,
        outcome: tttMode === 'ai' ? 'lose' : 'win',
        outcomeLabel: tttMode === 'ai' ? 'Derrota' : 'Vitória J2 (O)',
        starterLabel,
        movesCount: movesPlayed,
        playedAt: formatMatchClock()
      });
      scheduleTimer(() => playCheckersSound(tttMode === 'ai' ? 'lose' : 'win'), 110);
    }
  }, [sessionRestored, activeGame, tttResult.winner, tttMode, tttDifficulty, tttStarter, tttCells]);

  // Turno da IA no Jogo da Velha
  React.useEffect(() => {
    if (activeGame !== 'tictactoe') {
      setTttAiThinking(false);
      return;
    }
    if (tttMode !== 'ai' || tttTurn !== 'O' || tttResult.winner) {
      setTttAiThinking(false);
      return;
    }

    setTttAiThinking(true);
    tttTimerRef.current = setTimeout(() => {
      tttTimerRef.current = null;
      try {
        let moveIdx = tttChooseAIMove(tttCells, tttDifficulty, 'O', tttSize, tttWinLen);
        if (typeof moveIdx !== 'number' || moveIdx < 0 || moveIdx >= tttCells.length || tttCells[moveIdx] !== null) {
          moveIdx = tttCells.findIndex((c) => c === null);
        }
        if (moveIdx >= 0 && tttCells[moveIdx] === null) {
          const nextCells = tttCells.slice();
          nextCells[moveIdx] = 'O';
          setTttCells(nextCells);
          setTttLastMove(moveIdx);
          setTttTurn('X');
          playCheckersSound('mark_o');
        }
      } catch {
        const fallbackIdx = tttCells.findIndex((c) => c === null);
        if (fallbackIdx >= 0) {
          const nextCells = tttCells.slice();
          nextCells[fallbackIdx] = 'O';
          setTttCells(nextCells);
          setTttLastMove(fallbackIdx);
          setTttTurn('X');
        }
      } finally {
        setTttAiThinking(false);
      }
    }, 220);

    return () => {
      if (tttTimerRef.current) {
        clearTimeout(tttTimerRef.current);
        tttTimerRef.current = null;
      }
    };
  }, [activeGame, tttMode, tttTurn, tttCells, tttDifficulty, tttResult.winner, tttSize, tttWinLen]);
  const canTttAct = !tttResult.winner && !tttAiThinking && !(tttMode === 'ai' && tttTurn === 'O');

  const placeTttMark = (idx) => {
    const nextCells = tttCells.slice();
    nextCells[idx] = tttTurn;
    setTttCells(nextCells);
    setTttLastMove(idx);
    playCheckersSound(tttTurn === 'X' ? 'mark_x' : 'mark_o');
    setTttTurn(tttTurn === 'X' ? 'O' : 'X');
  };

  const handleTttCellClick = (idx) => {
    if (!canTttAct) return;
    if (tttCells[idx] !== null) return;
    placeTttMark(idx);
  };

  const statusText = (() => {
    if (gameResult.status === 'draw') return 'Empate (40 lances sem captura)';
    if (gameResult.status === 'win') {
      if (mode === 'ai') {
        return gameResult.winner === 1 ? 'Você venceu a partida!' : 'A IA venceu desta vez';
      }
      return gameResult.winner === 1 ? `Jogador 1 (${chkP1}) venceu!` : `Jogador 2 (${chkP2}) venceu!`;
    }
    if (aiThinking) return 'IA pensando...';
    if (chainState) return 'Continue a captura múltipla';
    if (turnInfo.bonus) return mode === 'ai' ? 'Turno duplo! Jogue de novo' : `Turno duplo! J${turn === 1 ? 1 : 2} joga de novo`;
    if (canCapture && !mustCapture) {
      return turn === 1 ? 'Sua vez • Captura opcional' : 'Vez do jogador 2 • Captura opcional';
    }
    if (mustCapture) {
      return turn === 1 ? 'Sua vez • Captura obrigatória' : 'Vez do jogador 2 • Captura obrigatória';
    }
    if (chkRules.double.includes(turn) && (turnInfo[turn === 1 ? 'n1' : 'n2'] + 1) % 5 === 0) {
      return mode === 'ai' ? 'Sua vez • Jogada dupla agora' : `Jogador ${turn === 1 ? 1 : 2} • Jogada dupla agora`;
    }
    if (mode === 'ai') return turn === 1 ? `Sua vez (${chkP1})` : `Vez da IA (${chkP2})`;
    return turn === 1 ? `Vez do jogador 1 (${chkP1})` : `Vez do jogador 2 (${chkP2})`;
  })();

  const renderPieceDisc = (owner, king, extraClass = '', shield = false) => (
    <div data-cores="originais" data-peca={owner === 1 ? '1' : '2'}
      className={
        'w-[76%] h-[76%] rounded-full flex items-center justify-center ' +
        (owner === 1
          ? 'bg-gradient-to-br from-emerald-400 to-emerald-600 border border-emerald-200/60 '
          : 'bg-gradient-to-br from-amber-400 to-orange-600 border border-amber-200/60 ') +
        (shield ? 'outline outline-2 outline-offset-1 outline-sky-300 ' : '') +
        extraClass
      }
    >
      {king ? (
        <CrownIcon className="w-3.5 h-3.5 text-zinc-950" />
      ) : (
        <span className="w-[56%] h-[56%] rounded-full border border-white/25 block" />
      )}
    </div>
  );

  const hasActiveGameInProgress =
    (activeGame === 'tictactoe' && tttInProgress) ||
    (activeGame === 'checkers' && checkersInProgress);

  const performCloseHub = () => {
    persistLastGameSession();
    clearAllTimers();
    setExitConfirmOpen(false);
    if (typeof onClose === 'function') onClose();
  };

  const handleRequestClose = () => {
    if (hasActiveGameInProgress) {
      setExitConfirmOpen(true);
      return;
    }
    performCloseHub();
  };

  const renderExitConfirmBanner = () => {
    if (!exitConfirmOpen) return null;
    return (
      <div data-chk="aviso" className="mx-4 mt-3 rounded-2xl border border-amber-500/40 bg-amber-500/10 p-3 space-y-2.5 shrink-0">
        <p className="text-xs font-semibold text-amber-200 leading-snug">
          Há uma partida em andamento. Seu progresso será salvo automaticamente. Deseja mesmo sair?
        </p>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setExitConfirmOpen(false)}
            data-chk="btn" className="py-2 px-3 rounded-xl bg-zinc-900 border border-zinc-700 text-xs font-bold text-zinc-200 hover:text-white transition"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={performCloseHub}
            className="py-2 px-3 rounded-xl bg-amber-500 text-zinc-950 text-xs font-extrabold transition active:scale-95"
          >
            Sair mesmo assim
          </button>
        </div>
      </div>
    );
  };

  // ==========================================================
  // TELA 1: MENU DA CENTRAL DE JOGOS OFFLINE
  // ==========================================================
  if (activeGame === 'chess') {
    return <ChessGame nightMode={nightMode} soundEnabled={soundEnabled} onToggleSound={() => setSoundEnabled((prev) => !prev)} matches={gameMatchHistory} onRecord={appendGameMatchRecord} onClearHistory={() => clearGameHistoryByType('chess')} clock={formatMatchClock} onBack={() => onSelectGame(null)} onClose={handleRequestClose} />;
  }

  if (!activeGame) {
    return (
      <div data-chk="tela" className={"fixed inset-0 z-50 flex flex-col transition-colors " + (nightMode ? "bg-fundo-oled" : "bg-fundo-suave")}>
        <div data-chk="fundo" className={"w-full max-w-md mx-auto h-full flex flex-col sm:border-x sm:border-zinc-900 overflow-hidden transition-colors " + (nightMode ? "bg-fundo-oled" : "bg-fundo-suave")}>
          <div data-chk="topo" className="flex items-center justify-between gap-2 px-4 py-3 border-b border-zinc-800/80 bg-zinc-900/60 shrink-0">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 flex items-center justify-center shrink-0">
                <GamepadIcon className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <h3 className="text-sm font-extrabold text-zinc-100 leading-tight">Jogos offline</h3>
                <p className="text-[10px] text-zinc-400 apx-wrap">
                  Escolha um jogo para jogar sem internet
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleRequestClose}
              title="Fechar jogos"
              data-chk="btn" className="p-1.5 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-zinc-100 transition shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3">
            <button
              type="button"
              onClick={() => onSelectGame('checkers')}
              data-chk="card" className="w-full text-left bg-zinc-900/70 hover:bg-zinc-900 border border-zinc-800 hover:border-emerald-500/40 rounded-3xl p-4 space-y-3 transition active:scale-[0.99]"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div data-cores="originais" className="w-12 h-12 rounded-2xl bg-zinc-950 border border-zinc-600 p-1.5 grid grid-cols-2 grid-rows-2 gap-0.5 shrink-0">
                    <span className="rounded-sm bg-zinc-500 block" />
                    <span className="rounded-sm bg-zinc-950 flex items-center justify-center">
                      <span data-peca="2" className="w-3 h-3 rounded-full bg-amber-400" />
                    </span>
                    <span className="rounded-sm bg-zinc-950 flex items-center justify-center">
                      <span data-peca="1" className="w-3 h-3 rounded-full bg-emerald-400" />
                    </span>
                    <span className="rounded-sm bg-zinc-500 block" />
                  </div>
                  <div className="min-w-0">
                    <h4 className="text-sm font-extrabold text-zinc-100 leading-tight">
                      Damas
                    </h4>
                    <p className="text-[11px] text-zinc-400 mt-0.5 leading-snug">
                      I.A ou 2 jogadores
                    </p>
                  </div>
                </div>

                <div className="px-3 py-1.5 rounded-xl bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 text-xs font-bold flex items-center gap-1 shrink-0">
                  <span>Jogar</span>
                  <ChevronRight className="w-3.5 h-3.5 shrink-0" />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <span className="px-2 py-0.5 rounded-full bg-zinc-950 border border-zinc-800 text-[10px] font-semibold text-zinc-400">
                  Captura obrigatória
                </span>
                <span className="px-2 py-0.5 rounded-full bg-zinc-950 border border-zinc-800 text-[10px] font-semibold text-zinc-400">
                  Dama livre
                </span>
                <span className="px-2 py-0.5 rounded-full bg-zinc-950 border border-zinc-800 text-[10px] font-semibold text-zinc-400">
                  Brasileiras 8×8 • Internacionais 10×10
                </span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onSelectGame('chess')}
              data-chk="card" className="w-full text-left bg-zinc-900/70 hover:bg-zinc-900 border border-zinc-800 hover:border-emerald-500/40 rounded-3xl p-4 space-y-3 transition active:scale-[0.99]"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div data-cores="originais" className="w-12 h-12 rounded-2xl bg-zinc-950 border border-zinc-600 p-1.5 grid grid-cols-2 grid-rows-2 gap-0.5 shrink-0">
                    <ChessLogo tema={tema} />
                  </div>
                  <div className="min-w-0">
                    <h4 className="text-sm font-extrabold text-zinc-100 leading-tight">Xadrez</h4>
                    <p className="text-[11px] text-zinc-400 mt-0.5 leading-snug">I.A ou 2 jogadores</p>
                  </div>
                </div>
                <div className="px-3 py-1.5 rounded-xl bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 text-xs font-bold flex items-center gap-1 shrink-0">
                  <span>Jogar</span>
                  <ChevronRight className="w-3.5 h-3.5 shrink-0" />
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="px-2 py-0.5 rounded-full bg-zinc-950 border border-zinc-800 text-[10px] font-semibold text-zinc-400">Regras oficiais</span>
                <span className="px-2 py-0.5 rounded-full bg-zinc-950 border border-zinc-800 text-[10px] font-semibold text-zinc-400">IA em 4 níveis</span>
                <span className="px-2 py-0.5 rounded-full bg-zinc-950 border border-zinc-800 text-[10px] font-semibold text-zinc-400">Tabuleiro 8×8</span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onSelectGame('tictactoe')}
              data-chk="card" className="w-full text-left bg-zinc-900/70 hover:bg-zinc-900 border border-zinc-800 hover:border-emerald-500/40 rounded-3xl p-4 space-y-3 transition active:scale-[0.99]"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div data-cores="originais" className="w-12 h-12 rounded-2xl bg-zinc-950 border border-zinc-600 p-1.5 grid grid-cols-3 grid-rows-3 gap-0.5 shrink-0">
                    <span className="rounded-[2px] bg-zinc-700 flex items-center justify-center text-[9px] font-black text-emerald-400 leading-none" data-marca="x">X</span>
                    <span className="rounded-[2px] bg-zinc-700 block" />
                    <span className="rounded-[2px] bg-zinc-700 flex items-center justify-center text-[9px] font-black text-amber-400 leading-none" data-marca="o">O</span>
                    <span className="rounded-[2px] bg-zinc-700 block" />
                    <span className="rounded-[2px] bg-zinc-700 flex items-center justify-center text-[9px] font-black text-emerald-400 leading-none" data-marca="x">X</span>
                    <span className="rounded-[2px] bg-zinc-700 block" />
                    <span className="rounded-[2px] bg-zinc-700 flex items-center justify-center text-[9px] font-black text-amber-400 leading-none" data-marca="o">O</span>
                    <span className="rounded-[2px] bg-zinc-700 block" />
                    <span className="rounded-[2px] bg-zinc-700 flex items-center justify-center text-[9px] font-black text-emerald-400 leading-none" data-marca="x">X</span>
                  </div>
                  <div className="min-w-0">
                    <h4 className="text-sm font-extrabold text-zinc-100 leading-tight">
                      Jogo da velha
                    </h4>
                    <p className="text-[11px] text-zinc-400 mt-0.5 leading-snug">
                      I.A ou 2 jogadores
                    </p>
                  </div>
                </div>

                <div className="px-3 py-1.5 rounded-xl bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 text-xs font-bold flex items-center gap-1 shrink-0">
                  <span>Jogar</span>
                  <ChevronRight className="w-3.5 h-3.5 shrink-0" />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <span className="px-2 py-0.5 rounded-full bg-zinc-950 border border-zinc-800 text-[10px] font-semibold text-zinc-400">
                  3×3 • 9×9
                </span>
                <span className="px-2 py-0.5 rounded-full bg-zinc-950 border border-zinc-800 text-[10px] font-semibold text-zinc-400">
                  3 ou 5 em linha
                </span>
              </div>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ==========================================================
  // TELA 2A: JOGO DA VELHA (3x3)
  // ==========================================================
  if (activeGame === 'tictactoe') {
    const tttStatusText = (() => {
      if (tttResult.winner === 'draw') return 'Deu velha! Empate';
      if (tttResult.winner === 'X') {
        return tttMode === 'ai' ? 'Você venceu a rodada!' : 'Jogador 1 (X) venceu!';
      }
      if (tttResult.winner === 'O') {
        return tttMode === 'ai' ? 'A IA venceu esta rodada' : 'Jogador 2 (O) venceu!';
      }
      if (tttAiThinking) return 'IA pensando...';
      if (tttMode === 'ai') return tttTurn === 'X' ? 'Sua vez (X)' : 'Vez da IA (O)';
      return tttTurn === 'X' ? 'Vez do jogador 1 (X)' : 'Vez do jogador 2 (O)';
    })();

    const tttHistoryCount = gameMatchHistory.filter((m) => m.game === 'tictactoe').length;
    const tttConfigSummary =
      tttMode === 'ai'
        ? `${tttSize}×${tttSize} • Contra IA • ${tttDiffLabel(tttDifficulty, tttSize)} • Saída: ${tttStarter === 'ai' ? 'IA (O)' : 'Você (X)'}`
        : `${tttSize}×${tttSize} • 2 Jogadores • Saída: J1 (X)`;

    return (
      <div data-chk="tela" className={"fixed inset-0 z-50 flex flex-col transition-colors " + (nightMode ? "bg-fundo-oled" : "bg-fundo-suave")}>
        <div data-chk="fundo" className={"w-full max-w-md mx-auto h-full flex flex-col sm:border-x sm:border-zinc-900 overflow-hidden transition-colors " + (nightMode ? "bg-fundo-oled" : "bg-fundo-suave")}>
          <div data-chk="topo" className="flex items-center justify-between gap-2 px-4 py-3 border-b border-zinc-800/80 bg-zinc-900/60 shrink-0">
            <div className="flex items-center gap-2 min-w-0">
              <button
                type="button"
                onClick={() => {
                  if (tttSubTab === 'history') {
                    setTttSubTab('play');
                    setConfirmClearTttHist(false);
                    return;
                  }
                  clearAllTimers();
                  setTttAiThinking(false);
                  onSelectGame(null);
                }}
                title={tttSubTab === 'history' ? 'Voltar para a partida' : 'Voltar ao menu de jogos'}
                data-chk="btn" className="p-1.5 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-300 hover:text-emerald-400 transition shrink-0"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <div className="min-w-0">
                <h3 className="text-sm font-extrabold text-zinc-100 leading-tight apx-wrap">
                  {tttSubTab === 'history' ? 'Histórico • Jogo da velha' : 'Jogo da velha'}
                </h3>
                <p className="text-[10px] text-zinc-400 apx-wrap">
                  {tttSubTab === 'history'
                    ? `${tttHistoryCount} ${tttHistoryCount === 1 ? 'partida registrada' : 'partidas registradas'}`
                    : `Tabuleiro ${tttSize}×${tttSize} • ${tttSize === 3 ? 'Minimax' : tttWinLen + ' em linha'}`}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setTttSubTab((prev) => (prev === 'history' ? 'play' : 'history'));
                  setConfirmClearTttHist(false);
                }}
                title={tttSubTab === 'history' ? 'Voltar à partida' : 'Ver histórico de partidas'}
                className={'px-2.5 py-1.5 rounded-xl border text-[11px] font-bold flex items-center gap-1 transition shrink-0 ' + (
                  tttSubTab === 'history'
                    ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                    : 'bg-zinc-900 border-zinc-800 text-zinc-300 hover:text-emerald-400'
                )}
              >
                <History className="w-3.5 h-3.5" />
                <span className="tabular-nums">{tttHistoryCount}</span>
              </button>
              <button
                type="button"
                onClick={() => setSoundEnabled((prev) => !prev)}
                title={soundEnabled ? 'Silenciar sons' : 'Ativar sons'}
                aria-label={soundEnabled ? 'Silenciar sons' : 'Ativar sons'}
                className={'p-1.5 rounded-xl bg-zinc-900 border border-zinc-800 transition shrink-0 ' + (
                  soundEnabled ? 'text-emerald-400 hover:text-emerald-300' : 'text-zinc-500 hover:text-zinc-300'
                )}
              >
                {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
              </button>
              <button
                type="button"
                onClick={handleRequestClose}
                title="Fechar jogos"
                className="p-1.5 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-zinc-100 transition shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {renderExitConfirmBanner()}
          <div className="flex-1 overflow-y-auto px-4 py-3.5 space-y-3.5">
            {tttSubTab === 'history' ? (() => {
              const allTtt = gameMatchHistory.filter((m) => m.game === 'tictactoe');
              const filteredTtt =
                tttHistFilter === 'all' ? allTtt : allTtt.filter((m) => m.mode === tttHistFilter);

              const statCells =
                tttHistFilter === 'pvp'
                  ? [
                      { label: 'Partidas', value: filteredTtt.length, cls: 'text-zinc-100' },
                      {
                        label: 'J1 (X)',
                        value: filteredTtt.filter((m) => m.outcomeLabel && m.outcomeLabel.includes('J1')).length,
                        cls: 'text-emerald-300'
                      },
                      {
                        label: 'Empates',
                        value: filteredTtt.filter((m) => m.outcome === 'draw').length,
                        cls: 'text-zinc-200'
                      },
                      {
                        label: 'J2 (O)',
                        value: filteredTtt.filter((m) => m.outcomeLabel && m.outcomeLabel.includes('J2')).length,
                        cls: 'text-amber-300'
                      }
                    ]
                  : [
                      { label: 'Partidas', value: filteredTtt.length, cls: 'text-zinc-100' },
                      {
                        label: 'Vitórias',
                        value: filteredTtt.filter((m) => m.outcome === 'win').length,
                        cls: 'text-emerald-300'
                      },
                      {
                        label: 'Empates',
                        value: filteredTtt.filter((m) => m.outcome === 'draw').length,
                        cls: 'text-zinc-200'
                      },
                      {
                        label: 'Derrotas',
                        value: filteredTtt.filter((m) => m.outcome === 'lose').length,
                        cls: 'text-rose-300'
                      }
                    ];

              return (
                <div className="space-y-3">
                  <div className="grid grid-cols-4 gap-1.5 bg-zinc-900/60 border border-zinc-800/80 rounded-2xl p-2.5 text-center tabular-nums">
                    {statCells.map((st) => (
                      <div key={'ttt_st_' + st.label}>
                        <span className="text-[10px] text-zinc-400 block">{st.label}</span>
                        <strong className={'text-sm font-extrabold ' + st.cls}>{st.value}</strong>
                      </div>
                    ))}
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <div className="grid grid-cols-3 gap-1 bg-zinc-950 p-1 rounded-xl border border-zinc-800/80 flex-1">
                      {[
                        { id: 'all', label: 'Todos' },
                        { id: 'ai', label: 'Contra IA' },
                        { id: 'pvp', label: '2 Jogadores' }
                      ].map((f) => (
                        <button
                          key={'ttt_hf_' + f.id}
                          type="button"
                          data-sel
                          aria-pressed={tttHistFilter === f.id}
                          onClick={() => {
                            setTttHistFilter(f.id);
                            setConfirmClearTttHist(false);
                          }}
                          className={'py-1 px-2 rounded-lg text-[11px] font-bold transition ' + (
                            tttHistFilter === f.id
                              ? 'bg-zinc-800 text-zinc-100'
                              : 'text-zinc-400 hover:text-zinc-200'
                          )}
                        >
                          {f.label}
                        </button>
                      ))}
                    </div>
                    {allTtt.length > 0 && (
                      confirmClearTttHist ? (
                        <button
                          type="button"
                          onClick={() => {
                            clearGameHistoryByType('tictactoe');
                            setConfirmClearTttHist(false);
                          }}
                          className="px-2.5 py-1.5 rounded-xl bg-rose-500/20 border border-rose-500/40 text-rose-300 text-[11px] font-bold shrink-0"
                        >
                          Confirmar?
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmClearTttHist(true)}
                          title="Limpar histórico do Jogo da velha"
                          className="p-2 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-rose-400 transition shrink-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )
                    )}
                  </div>

                  {filteredTtt.length > 0 ? (
                    <div className="space-y-2">
                      {filteredTtt.map((item) => (
                        <div
                          key={item.id}
                          className="bg-zinc-900/70 border border-zinc-800/80 rounded-2xl px-3.5 py-2.5 flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0 space-y-0.5">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span
                                className={
                                  'px-2 py-0.5 rounded-lg text-[10px] font-extrabold border ' +
                                  (item.outcome === 'win'
                                    ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300'
                                    : item.outcome === 'lose'
                                      ? 'bg-rose-500/15 border-rose-500/35 text-rose-300'
                                      : 'bg-zinc-800 border-zinc-700 text-zinc-300')
                                }
                              >
                                {item.outcomeLabel}
                              </span>
                              <span className="px-1.5 py-0.5 rounded-md bg-zinc-950 border border-zinc-800 text-[10px] font-semibold text-zinc-400">
                                {item.mode === 'ai'
                                  ? `I.A. (${tttDiffLabel(item.difficulty, item.size || 3)})`
                                  : '2 Jogadores'}
                              </span>
                              {item.size > 3 && (
                                <span className="px-1.5 py-0.5 rounded-md bg-zinc-950 border border-zinc-800 text-[10px] font-semibold text-sky-300">
                                  {item.size}×{item.size}
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] text-zinc-400 apx-wrap">
                              Saída: <strong className="text-zinc-300 font-semibold">{item.starterLabel}</strong> • {item.movesCount || 0} jogadas
                            </p>
                          </div>
                          <span className="text-[10px] text-zinc-500 tabular-nums shrink-0">{item.playedAt}</span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="bg-zinc-900/50 border border-zinc-800/80 rounded-2xl p-6 text-center space-y-1">
                      <p className="text-xs font-bold text-zinc-300">Nenhuma partida registrada</p>
                      <p className="text-[11px] text-zinc-500">
                        Finalize uma rodada contra a I.A. ou em 2 Jogadores para aparecer aqui.
                      </p>
                    </div>
                  )}
                </div>
              );
            })() : (
              <>
            <div data-chk="card" className="bg-zinc-900/50 border border-zinc-800/70 rounded-2xl px-3 py-2 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-zinc-300 apx-wrap">
                  {tttConfigSummary}
                </span>
                <button
                  type="button"
                  onClick={() => setTttConfigOpen((prev) => !prev)}
                  data-chk="btn" className="px-2.5 py-1 rounded-lg bg-zinc-950 border border-zinc-800 text-[11px] font-bold text-emerald-300 flex items-center gap-1 shrink-0"
                >
                  <SlidersHorizontal className="w-3 h-3" />
                  <span>{tttConfigOpen ? 'Ocultar' : 'Ajustar'}</span>
                </button>
              </div>

              {tttConfigOpen && (
                <div className="space-y-1.5 pt-1.5 border-t border-zinc-800/70">
                  <div className="grid grid-cols-2 gap-1 bg-zinc-950 p-1 rounded-xl border border-zinc-800/70">
                    {TTT_SIZES.map((sz) => (
                      <button
                        key={'ttt_size_' + sz}
                        type="button"
                        onClick={() => requestTttSize(sz)}
                        className={'py-1 px-1 rounded-lg whitespace-nowrap transition-colors ' + (
                          tttSize === sz
                            ? 'bg-emerald-500 text-zinc-950'
                            : 'text-zinc-400 hover:text-zinc-200'
                        )}
                      >
                        <span className="block text-xs font-extrabold leading-tight">{sz}×{sz}</span>
                        <span className="block text-[9px] font-semibold leading-tight opacity-75">
                          {tttWinLength(sz)} em linha
                        </span>
                      </button>
                    ))}
                  </div>

                  {tttSizeConfirm && (
                    <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-2.5 py-2 space-y-1.5">
                      <p className="text-[11px] text-rose-200 leading-snug">
                        Trocar para {tttSizeConfirm}×{tttSizeConfirm} reinicia a partida em andamento e zera o placar. Continuar?
                      </p>
                      <div className="grid grid-cols-2 gap-1.5">
                        <button
                          type="button"
                          onClick={() => setTttSizeConfirm(null)}
                          className="py-1.5 rounded-lg bg-zinc-900 border border-zinc-700 text-[11px] font-bold text-zinc-200"
                        >
                          Cancelar
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            resetTttRound(tttMode, tttDifficulty, tttMode === 'pvp' ? 'human' : tttStarter, true, tttSizeConfirm)
                          }
                          className="py-1.5 rounded-lg bg-rose-500 text-zinc-950 text-[11px] font-extrabold"
                        >
                          Trocar e reiniciar
                        </button>
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-1 bg-zinc-950 p-1 rounded-xl border border-zinc-800/70">
                    <button
                      type="button"
                      onClick={() => resetTttRound('ai', tttDifficulty, tttStarter, true)}
                      className={'py-1.5 px-2 rounded-lg text-xs font-bold apx-wrap transition-colors ' + (
                        tttMode === 'ai'
                          ? 'bg-emerald-500 text-zinc-950'
                          : 'text-zinc-400 hover:text-zinc-200'
                      )}
                    >
                      Contra IA
                    </button>
                    <button
                      type="button"
                      onClick={() => resetTttRound('pvp', tttDifficulty, 'human', true)}
                      className={'py-1.5 px-2 rounded-lg text-xs font-bold apx-wrap transition-colors ' + (
                        tttMode === 'pvp'
                          ? 'bg-emerald-500 text-zinc-950'
                          : 'text-zinc-400 hover:text-zinc-200'
                      )}
                    >
                      2 Jogadores
                    </button>
                  </div>

                  {tttMode === 'ai' && (
                    <div className="space-y-2">
                      <div className="grid grid-cols-3 gap-1">
                        <button
                          type="button"
                          onClick={() => resetTttRound('ai', 'normal', tttStarter, false)}
                          className={'py-1 px-1.5 rounded-lg text-[11px] font-bold border apx-wrap transition-colors ' + (
                            tttDifficulty === 'normal'
                              ? 'bg-amber-500/15 border-amber-500/40 text-amber-300'
                              : 'bg-zinc-950/60 border-zinc-800/70 text-zinc-400 hover:text-zinc-200'
                          )}
                        >
                          Normal
                        </button>
                        <button
                          type="button"
                          onClick={() => resetTttRound('ai', 'medium', tttStarter, false)}
                          className={'py-1 px-1.5 rounded-lg text-[11px] font-bold border apx-wrap transition-colors ' + (
                            tttDifficulty === 'medium'
                              ? 'bg-sky-500/15 border-sky-500/40 text-sky-300'
                              : 'bg-zinc-950/60 border-zinc-800/70 text-zinc-400 hover:text-zinc-200'
                          )}
                        >
                          Médio
                        </button>
                        <button
                          type="button"
                          onClick={() => resetTttRound('ai', 'unbeatable', tttStarter, false)}
                          className={'py-1 px-1.5 rounded-lg text-[11px] font-bold border apx-wrap transition-colors ' + (
                            tttDifficulty === 'unbeatable'
                              ? 'bg-violet-500/15 border-violet-500/40 text-violet-300'
                              : 'bg-zinc-950/60 border-zinc-800/70 text-zinc-400 hover:text-zinc-200'
                          )}
                        >
                          Imbatível
                        </button>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => resetTttRound('ai', tttDifficulty, 'human', false)}
                          className={'px-2 py-1 rounded-lg text-[10px] font-bold border whitespace-nowrap transition-colors ' + (
                            tttStarter === 'human'
                              ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                              : 'bg-zinc-950/60 border-zinc-800/70 text-zinc-400'
                          )}
                        >
                          Você (X)
                        </button>
                        <button
                          type="button"
                          onClick={() => resetTttRound('ai', tttDifficulty, 'ai', false)}
                          className={'px-2 py-1 rounded-lg text-[10px] font-bold border whitespace-nowrap transition-colors ' + (
                            tttStarter === 'ai'
                              ? 'bg-amber-500/15 border-amber-500/40 text-amber-300'
                              : 'bg-zinc-950/60 border-zinc-800/70 text-zinc-400'
                          )}
                        >
                          IA (O)
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Placar da sessão */}
            <div data-cores="originais" className="grid grid-cols-3 gap-2">
              <div data-chk="card" className="bg-zinc-900/60 border border-zinc-800/80 rounded-2xl p-2 text-center">
                <span data-marca="x" className="text-[10px] text-emerald-400 font-semibold block">
                  {tttMode === 'ai' ? 'Você (X)' : 'Jogador 1 (X)'}
                </span>
                <span className="text-base font-extrabold text-zinc-100 tabular-nums">
                  {tttScore.x}
                </span>
              </div>
              <div data-chk="card" className="bg-zinc-900/60 border border-zinc-800/80 rounded-2xl p-2 text-center">
                <span className="text-[10px] text-zinc-400 font-semibold block">Empates</span>
                <span className="text-base font-extrabold text-zinc-200 tabular-nums">
                  {tttScore.draws}
                </span>
              </div>
              <div data-chk="card" className="bg-zinc-900/60 border border-zinc-800/80 rounded-2xl p-2 text-center">
                <span data-marca="o" className="text-[10px] text-amber-400 font-semibold block">
                  {tttMode === 'ai' ? `IA (${tttDifficulty === 'unbeatable' ? (tttSize === 3 ? 'Máx' : 'Forte') : 'Norm'})` : 'Jogador 2 (O)'}
                </span>
                <span className="text-base font-extrabold text-zinc-100 tabular-nums">
                  {tttScore.o}
                </span>
              </div>
            </div>

            {/* Status da rodada */}
            <div data-cores="originais" data-chk="status" className={'rounded-2xl px-3.5 py-2 border text-center ' + (
              tttResult.winner === 'X'
                ? 'bg-emerald-500/10 border-emerald-500/35 text-emerald-300'
                : tttResult.winner === 'O'
                  ? 'bg-amber-500/10 border-amber-500/35 text-amber-300'
                  : 'bg-zinc-900/60 border-zinc-800/80 text-zinc-200'
            )}>
              <span className="text-xs font-bold">{tttStatusText}</span>
            </div>

            {/* Tabuleiro (3×3 ou 9×9) */}
            {(() => {
              const isBig = tttSize > 3;
              const markCls = isBig ? 'w-[72%] h-[72%]' : 'w-11 h-11';
              const grid = (
                <div data-cores="originais" data-ttt="grade"
                  className={'grid aspect-square w-full ' + (
                    tttSize === 3 ? 'gap-2.5' : 'gap-[3px]'
                  )}
                  style={{
                    gridTemplateColumns: `repeat(${tttSize}, minmax(0, 1fr))`,
                    gridTemplateRows: `repeat(${tttSize}, minmax(0, 1fr))`
                  }}
                >
                  {tttCells.map((cell, idx) => {
                    const isWinCell = tttResult.line.includes(idx);
                    const isLast = isBig && tttLastMove === idx && !isWinCell;
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => handleTttCellClick(idx)}
                        data-ttt={isWinCell ? 'vitoria' : isLast ? 'ultima' : 'celula'}
                        className={(tttSize === 3 ? 'rounded-2xl border ' : 'rounded-md border ') +
                          'flex items-center justify-center transition-colors duration-100 min-w-0 min-h-0 p-0 ' + (
                          isWinCell
                            ? cell === 'X'
                              ? 'bg-emerald-500/45 border-2 border-emerald-300 text-emerald-200'
                              : 'bg-amber-500/45 border-2 border-amber-300 text-amber-200'
                            : isLast
                              ? 'bg-zinc-700 border-sky-400 ring-1 ring-inset ring-sky-400/80'
                              : 'bg-zinc-700 border-zinc-500 hover:border-zinc-400'
                        )}
                      >
                        {cell === 'X' && (
                          <svg data-marca="x" viewBox="0 0 40 40" className={markCls + ' text-emerald-400 apx-mark-pop'} aria-hidden="true">
                            <line x1="9" y1="9" x2="31" y2="31" stroke="currentColor" strokeWidth="4.5" strokeLinecap="round" />
                            <line x1="31" y1="9" x2="9" y2="31" stroke="currentColor" strokeWidth="4.5" strokeLinecap="round" />
                          </svg>
                        )}
                        {cell === 'O' && (
                          <svg data-marca="o" viewBox="0 0 40 40" className={markCls + ' text-amber-400 apx-mark-pop'} aria-hidden="true">
                            <circle cx="20" cy="20" r="11.5" fill="none" stroke="currentColor" strokeWidth="4.5" />
                          </svg>
                        )}
                      </button>
                    );
                  })}
                </div>
              );

              if (tttSize === 3) {
                return (
                  <div data-chk="moldura-ttt" className="w-full max-w-[310px] mx-auto bg-zinc-800 border border-zinc-600 rounded-3xl p-3">
                    {grid}
                  </div>
                );
              }

              return (
                <div data-chk="moldura-ttt" className="w-full max-w-[340px] mx-auto bg-zinc-800 border border-zinc-600 rounded-2xl p-2">
                  {grid}
                </div>
              );
            })()}

            <div className={'flex items-center justify-between gap-2 mx-auto ' + (tttSize === 3 ? 'max-w-[310px]' : 'max-w-[340px]')}>
              <button
                type="button"
                onClick={() => resetTttRound(tttMode, tttDifficulty, tttStarter, false)}
                className="flex-1 py-2.5 px-3 rounded-xl bg-emerald-500 text-zinc-950 text-xs font-extrabold flex items-center justify-center gap-1.5 transition active:scale-95"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Nova rodada</span>
              </button>
              <button
                type="button"
                onClick={() => resetTttRound(tttMode, tttDifficulty, tttStarter, true)}
                data-chk="btn" className="py-2.5 px-3.5 rounded-xl bg-zinc-900 border border-zinc-800 text-xs font-bold text-zinc-300 hover:text-zinc-100 transition"
              >
                Zerar placar
              </button>
            </div>
              </>
            )}
          </div>
        </div>
      </div>
    );
  }

  // ==========================================================
  // TELA 2: DAMAS BRASILEIRAS (8x8) COM ANIMAÇÕES
  // ==========================================================
  const chkHistoryCount = gameMatchHistory.filter((m) => m.game === 'checkers').length;
  const chkStartLabel =
    checkersStartMode === 'random'
      ? 'Aleatório'
      : checkersStartMode === 'p1'
        ? mode === 'ai'
          ? 'Você'
          : `J1 ${chkP1}`
        : mode === 'ai'
          ? 'I.A.'
          : `J2 ${chkP2}`;
  const chkVariantInfo = CHK_VARIANT_INFO[checkersVariant];
  const chkBoardN = board.length;
  const chkVariantPrefix = checkersVariant === 'international' ? 'Int. 10×10 • ' : '';
  const chkFunPrefix = checkersFunActive(checkersFun) ? 'Maluco • ' : '';
  const chkConfigSummary =
    mode === 'ai'
      ? `${chkFunPrefix}${chkVariantPrefix}Contra IA • ${diffLabels[difficulty]} • Saída: ${chkStartLabel}`
      : `${chkFunPrefix}${chkVariantPrefix}2 Jogadores • Saída: ${chkStartLabel}`;
  const chkFunMaxExtra = checkersMaxExtra(chkVariantInfo.size, checkersFun.side);
  const chkSideOptions = [
    { id: 'p1', label: mode === 'ai' ? 'Você' : `J1 ${chkP1}` },
    { id: 'p2', label: mode === 'ai' ? 'I.A.' : `J2 ${chkP2}` },
    { id: 'both', label: 'Os dois' }
  ];
  const chkOnOff = [
    { id: false, label: 'Não' },
    { id: true, label: 'Sim' }
  ];
  const chkCounts = (values) => values.map((v) => ({ id: v, label: v === 0 ? 'Não' : String(v) }));
  const chkFunRows = [
    { key: 'side', label: 'Vantagem', value: checkersFun.side, options: chkSideOptions },
    { key: 'allKings', label: 'Exército de damas', value: checkersFun.allKings, options: chkOnOff },
    { key: 'guard', label: 'Guarda real', value: checkersFun.guard, options: chkCounts([0, 2, 3]) },
    { key: 'extra', label: 'Reforços', value: Math.min(checkersFun.extra, chkFunMaxExtra), options: chkCounts([0, 1, 2, 3, 4].filter((v) => v <= chkFunMaxExtra)) },
    { key: 'minus', label: checkersFun.side === 'both' ? 'Desfalque' : 'Desfalque rival', value: checkersFun.minus, options: chkCounts([0, 1, 2, 3, 4]) },
    { key: 'chaos', label: 'Caos', value: checkersFun.chaos, options: chkOnOff },
    { key: 'shield', label: 'Escudo', value: checkersFun.shield, options: chkOnOff },
    { key: 'double', label: 'Turno duplo', value: checkersFun.double, options: chkOnOff },
    { key: 'optional', label: 'Captura opcional', value: checkersFun.optional, options: chkOnOff }
  ];
  // Escolher um modificador incompatível desliga o outro.
  const chkFunPatch = (key, value) => {
    const patch = { [key]: value };
    if (value && (key === 'guard' || key === 'chaos')) patch.allKings = false;
    if (value && key === 'minus' && checkersFun.side === 'both') patch.extra = 0;
    return patch;
  };
  // Cor da seleção acompanha o dono da peça selecionada (J1 verde / J2 âmbar)
  const selOwner = selected && board[selected.r] ? checkersOwner(board[selected.r][selected.c]) : turn;
  const selStyle = chkTema ? CHK_SELECT_STYLE[chkTema] : CHK_SELECT_STYLE[selOwner === -1 ? 'amber' : 'emerald'];

  return (
    <div data-chk="tela" className={"fixed inset-0 z-50 flex flex-col transition-colors " + (nightMode ? "bg-fundo-oled" : "bg-fundo-suave")}>
      <div data-chk="fundo" className={"w-full max-w-md mx-auto h-full flex flex-col sm:border-x sm:border-zinc-900 overflow-hidden transition-colors " + (nightMode ? "bg-fundo-oled" : "bg-fundo-suave")}>
        <div data-chk="topo" className="flex items-center justify-between gap-2 px-4 py-3 border-b border-zinc-800/80 bg-zinc-900/60 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => {
                if (checkersSubTab === 'history') {
                  setCheckersSubTab('play');
                  setConfirmClearChkHist(false);
                  return;
                }
                clearAllTimers();
                setAnimStep(null);
                setAiThinking(false);
                onSelectGame(null);
              }}
              title={checkersSubTab === 'history' ? 'Voltar para a partida' : 'Voltar ao menu de jogos'}
              data-chk="btn" className="p-1.5 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-300 hover:text-emerald-400 transition shrink-0"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 min-w-0">
                <h3 className="text-sm font-extrabold text-zinc-100 leading-tight apx-wrap">
                  {checkersSubTab === 'history' ? 'Histórico • Damas' : chkVariantInfo.title}
                </h3>
                {checkersSubTab === 'play' && (
                  <HelpButton
                    onClick={() => setCheckersRulesOpen((prev) => !prev)}
                    label={checkersVariant === 'international' ? 'Regras internacionais' : 'Regras brasileiras'}
                    active={!!checkersRulesOpen}
                  />
                )}
              </div>
              <p className="text-[10px] text-zinc-400 apx-wrap">
                {checkersSubTab === 'history'
                  ? `${chkHistoryCount} ${chkHistoryCount === 1 ? 'partida registrada' : 'partidas registradas'}`
                  : `Tabuleiro ${chkVariantInfo.board} • Regras ${checkersVariant === 'international' ? 'internacionais' : 'brasileiras'}`}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                setCheckersSubTab((prev) => (prev === 'history' ? 'play' : 'history'));
                setConfirmClearChkHist(false);
              }}
              title={checkersSubTab === 'history' ? 'Voltar à partida' : 'Ver histórico de partidas'}
              className={'px-2.5 py-1.5 rounded-xl border text-[11px] font-bold flex items-center gap-1 transition shrink-0 ' + (
                checkersSubTab === 'history'
                  ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                  : 'bg-zinc-900 border-zinc-800 text-zinc-300 hover:text-emerald-400'
              )}
            >
              <History className="w-3.5 h-3.5" />
              <span className="tabular-nums">{chkHistoryCount}</span>
            </button>
            <button
              type="button"
              onClick={() => setSoundEnabled((prev) => !prev)}
              title={soundEnabled ? 'Silenciar sons' : 'Ativar sons'}
              aria-label={soundEnabled ? 'Silenciar sons' : 'Ativar sons'}
              className={'p-1.5 rounded-xl bg-zinc-900 border border-zinc-800 transition shrink-0 ' + (
                soundEnabled ? 'text-emerald-400 hover:text-emerald-300' : 'text-zinc-500 hover:text-zinc-300'
              )}
            >
              {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={handleRequestClose}
              title="Fechar jogos"
              className="p-1.5 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-zinc-100 transition shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {renderExitConfirmBanner()}
        <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3">
          {checkersSubTab === 'history' ? (() => {
            const allChk = gameMatchHistory.filter((m) => m.game === 'checkers');
            const filteredChk =
              checkersHistFilter === 'all' ? allChk : allChk.filter((m) => m.mode === checkersHistFilter);
            const countedChk = filteredChk.filter((m) => !(m.funLabels && m.funLabels.length));

            const chkStatCells =
              checkersHistFilter === 'pvp'
                ? [
                    { label: 'Partidas', value: countedChk.length, cls: 'text-zinc-100' },
                    {
                      label: `J1 (${chkP1})`,
                      value: countedChk.filter((m) => m.outcomeLabel && m.outcomeLabel.includes('J1')).length,
                      cls: 'text-emerald-300'
                    },
                    {
                      label: 'Empates',
                      value: countedChk.filter((m) => m.outcome === 'draw').length,
                      cls: 'text-zinc-200'
                    },
                    {
                      label: `J2 (${chkP2})`,
                      value: countedChk.filter((m) => m.outcomeLabel && m.outcomeLabel.includes('J2')).length,
                      cls: 'text-amber-300'
                    }
                  ]
                : [
                    { label: 'Partidas', value: countedChk.length, cls: 'text-zinc-100' },
                    {
                      label: 'Vitórias',
                      value: countedChk.filter((m) => m.outcome === 'win').length,
                      cls: 'text-emerald-300'
                    },
                    {
                      label: 'Empates',
                      value: countedChk.filter((m) => m.outcome === 'draw').length,
                      cls: 'text-zinc-200'
                    },
                    {
                      label: 'Derrotas',
                      value: countedChk.filter((m) => m.outcome === 'lose').length,
                      cls: 'text-rose-300'
                    }
                  ];

            return (
              <div className="space-y-3">
                <div className="grid grid-cols-4 gap-1.5 bg-zinc-900/60 border border-zinc-800/80 rounded-2xl p-2.5 text-center tabular-nums">
                  {chkStatCells.map((st) => (
                    <div key={'chk_st_' + st.label}>
                      <span className="text-[10px] text-zinc-400 block">{st.label}</span>
                      <strong className={'text-sm font-extrabold ' + st.cls}>{st.value}</strong>
                    </div>
                  ))}
                </div>

                <div className="flex items-center justify-between gap-2">
                  <div className="grid grid-cols-3 gap-1 bg-zinc-950 p-1 rounded-xl border border-zinc-800/80 flex-1">
                    {[
                      { id: 'all', label: 'Todos' },
                      { id: 'ai', label: 'Contra IA' },
                      { id: 'pvp', label: '2 Jogadores' }
                    ].map((f) => (
                      <button
                        key={'chk_hf_' + f.id}
                        type="button"
                        data-sel
                        aria-pressed={checkersHistFilter === f.id}
                        onClick={() => {
                          setCheckersHistFilter(f.id);
                          setConfirmClearChkHist(false);
                        }}
                        className={'py-1 px-2 rounded-lg text-[11px] font-bold transition ' + (
                          checkersHistFilter === f.id
                            ? 'bg-zinc-800 text-zinc-100'
                            : 'text-zinc-400 hover:text-zinc-200'
                        )}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                  {allChk.length > 0 && (
                    confirmClearChkHist ? (
                      <button
                        type="button"
                        onClick={() => {
                          clearGameHistoryByType('checkers');
                          setConfirmClearChkHist(false);
                        }}
                        className="px-2.5 py-1.5 rounded-xl bg-rose-500/20 border border-rose-500/40 text-rose-300 text-[11px] font-bold shrink-0"
                      >
                        Confirmar?
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmClearChkHist(true)}
                        title="Limpar histórico de Damas"
                        className="p-2 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-rose-400 transition shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )
                  )}
                </div>

                {filteredChk.length > 0 ? (
                  <div className="space-y-2">
                    {filteredChk.map((item) => (
                      <div
                        key={item.id}
                        className="bg-zinc-900/70 border border-zinc-800/80 rounded-2xl px-3.5 py-2.5 flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0 space-y-0.5">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span
                              className={
                                'px-2 py-0.5 rounded-lg text-[10px] font-extrabold border ' +
                                (item.outcome === 'win'
                                  ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300'
                                  : item.outcome === 'lose'
                                    ? 'bg-rose-500/15 border-rose-500/35 text-rose-300'
                                    : 'bg-zinc-800 border-zinc-700 text-zinc-300')
                              }
                            >
                              {item.outcomeLabel}
                            </span>
                            <span className="px-1.5 py-0.5 rounded-md bg-zinc-950 border border-zinc-800 text-[10px] font-semibold text-zinc-400">
                              {item.mode === 'ai'
                                ? `I.A. (${diffLabels[item.difficulty] || item.difficulty})`
                                : '2 Jogadores'}
                            </span>
                            {item.funLabels && item.funLabels.length > 0 && (
                              <span className="px-1.5 py-0.5 rounded-md bg-zinc-950 border border-zinc-800 text-[10px] font-semibold text-sky-300">
                                Maluco
                              </span>
                            )}
                            {item.variant === 'international' && (
                              <span className="px-1.5 py-0.5 rounded-md bg-zinc-950 border border-zinc-800 text-[10px] font-semibold text-sky-300">
                                10×10
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-zinc-400 apx-wrap">
                            Saída: <strong className="text-zinc-300 font-semibold">{item.starterLabel}</strong>
                            {item.startMode === 'random' ? ' (Sorteio)' : ''}
                            {item.remainingPieces ? ` • Placar ${item.remainingPieces}` : ''}
                          </p>
                          {item.funLabels && item.funLabels.length > 0 && (
                            <p className="text-[10px] text-zinc-500 apx-wrap">
                              {item.funLabels.join(' • ')} (vantagem:{' '}
                              {item.funSide === 'both'
                                ? 'os dois'
                                : item.funSide === 'p2'
                                  ? item.mode === 'ai' ? 'I.A.' : `J2 ${chkP2}`
                                  : item.mode === 'ai' ? 'você' : `J1 ${chkP1}`})
                            </p>
                          )}
                        </div>
                        <span className="text-[10px] text-zinc-500 tabular-nums shrink-0">{item.playedAt}</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="bg-zinc-900/50 border border-zinc-800/80 rounded-2xl p-6 text-center space-y-1">
                    <p className="text-xs font-bold text-zinc-300">Nenhuma partida registrada</p>
                    <p className="text-[11px] text-zinc-500">
                      Finalize uma partida contra a I.A. ou em 2 Jogadores para aparecer aqui.
                    </p>
                  </div>
                )}
              </div>
            );
          })() : (
            <>
          {checkersRulesOpen && (
            <div className="bg-zinc-900/90 border border-zinc-800 rounded-2xl px-3.5 py-2.5 text-[11px] text-zinc-300 leading-relaxed">
              {checkersVariant === 'international' ? (
                <>
                  <strong className="text-emerald-300">Regras internacionais:</strong> tabuleiro 10×10 com 20 peças por jogador, captura obrigatória pelo maior número de peças, peões capturam para trás e a Dama voa livre pela diagonal.
                </>
              ) : (
                <>
                  <strong className="text-emerald-300">Regras brasileiras:</strong> captura obrigatória pelo maior número de peças, captura para trás permitida e Dama com movimento livre na diagonal.
                </>
              )}
            </div>
          )}

          <div data-chk="card" className="bg-zinc-900/50 border border-zinc-800/70 rounded-2xl px-3 py-2 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold text-zinc-300 apx-wrap">
                {chkConfigSummary}
              </span>
              <button
                type="button"
                onClick={() => setCheckersConfigOpen((prev) => !prev)}
                data-chk="btn" className="px-2.5 py-1 rounded-lg bg-zinc-950 border border-zinc-800 text-[11px] font-bold text-emerald-300 flex items-center gap-1 shrink-0"
              >
                <SlidersHorizontal className="w-3 h-3" />
                <span>{checkersConfigOpen ? 'Ocultar' : 'Ajustar'}</span>
              </button>
            </div>

            {checkersConfigOpen && (
              <div className="space-y-1.5 pt-1.5 border-t border-zinc-800/70">
                <div className="grid grid-cols-2 gap-1 bg-zinc-950 p-1 rounded-xl border border-zinc-800/70">
                  {Object.keys(CHK_VARIANT_INFO).map((vk) => (
                    <button
                      key={'chk_variant_' + vk}
                      type="button"
                      onClick={() => requestCheckersVariant(vk)}
                      className={'py-1 px-1 rounded-lg whitespace-nowrap transition-colors ' + (
                        checkersVariant === vk
                          ? 'bg-emerald-500 text-zinc-950'
                          : 'text-zinc-400 hover:text-zinc-200'
                      )}
                    >
                      <span className="block text-xs font-extrabold leading-tight">{CHK_VARIANT_INFO[vk].label}</span>
                      <span className="block text-[9px] font-semibold leading-tight opacity-75">
                        {CHK_VARIANT_INFO[vk].board} • {CHK_VARIANT_INFO[vk].pieces} peças
                      </span>
                    </button>
                  ))}
                </div>

                {chkVariantConfirm && (
                  <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-2.5 py-2 space-y-1.5">
                    <p className="text-[11px] text-rose-200 leading-snug">
                      Trocar para Damas {CHK_VARIANT_INFO[chkVariantConfirm].label} ({CHK_VARIANT_INFO[chkVariantConfirm].board}) reinicia a partida em andamento. Continuar?
                    </p>
                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        onClick={() => setChkVariantConfirm(null)}
                        className="py-1.5 rounded-lg bg-zinc-900 border border-zinc-700 text-[11px] font-bold text-zinc-200"
                      >
                        Cancelar
                      </button>
                      <button
                        type="button"
                        onClick={() => resetGame(mode, difficulty, checkersStartMode, chkVariantConfirm)}
                        className="py-1.5 rounded-lg bg-rose-500 text-zinc-950 text-[11px] font-extrabold"
                      >
                        Trocar e reiniciar
                      </button>
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-1 bg-zinc-950 p-1 rounded-xl border border-zinc-800/70">
                  {[
                    { id: false, label: 'Clássico' },
                    { id: true, label: 'Maluco' }
                  ].map((opt) => (
                    <button
                      key={'chk_fun_' + opt.label}
                      type="button"
                      aria-pressed={checkersFun.on === opt.id}
                      onClick={() => requestCheckersFun({ on: opt.id })}
                      className={'py-1.5 px-2 rounded-lg text-xs font-bold apx-wrap transition-colors ' + (
                        checkersFun.on === opt.id
                          ? 'bg-emerald-500 text-zinc-950'
                          : 'text-zinc-400 hover:text-zinc-200'
                      )}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                {checkersFun.on && (
                  <div className="space-y-1">
                    {chkFunRows.map((row) => (
                      <div key={'chk_fun_row_' + row.key} role="group" aria-label={row.label} className="flex items-center gap-1.5">
                        <span className="text-[10px] font-semibold text-zinc-400 pl-1 w-24 shrink-0 leading-tight">
                          {row.label}
                        </span>
                        <div className="grid grid-flow-col auto-cols-fr gap-1 flex-1">
                          {row.options.map((opt) => (
                            <button
                              key={String(opt.id)}
                              type="button"
                              aria-pressed={row.value === opt.id}
                              onClick={() => requestCheckersFun(chkFunPatch(row.key, opt.id))}
                              className={'py-1 px-1 rounded-lg text-[10px] font-bold border apx-wrap transition-colors ' + (
                                row.value === opt.id
                                  ? 'bg-sky-500/15 border-sky-500/40 text-sky-300'
                                  : 'bg-zinc-950/60 border-zinc-800/70 text-zinc-400 hover:text-zinc-200'
                              )}
                            >
                              {opt.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    ))}
                    <p className="text-[10px] text-zinc-500 px-1 leading-snug">
                      Escudo: a peça com contorno azul aguenta a primeira captura. Turno duplo: a cada 5ª jogada, joga duas vezes.
                    </p>
                    <p className="text-[10px] text-zinc-500 px-1 leading-snug">
                      {checkersFunActive(checkersFun)
                        ? 'Partidas malucas ficam no histórico, mas não contam no placar.'
                        : 'Escolha ao menos um modificador. Sem nenhum, a partida é clássica.'}
                    </p>
                  </div>
                )}

                {chkFunConfirm && (
                  <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-2.5 py-2 space-y-1.5">
                    <p className="text-[11px] text-rose-200 leading-snug">
                      Mudar o modo reinicia a partida em andamento. Continuar?
                    </p>
                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        onClick={() => setChkFunConfirm(null)}
                        className="py-1.5 rounded-lg bg-zinc-900 border border-zinc-700 text-[11px] font-bold text-zinc-200"
                      >
                        Cancelar
                      </button>
                      <button
                        type="button"
                        onClick={() => resetGame(mode, difficulty, checkersStartMode, checkersVariant, chkFunConfirm)}
                        className="py-1.5 rounded-lg bg-rose-500 text-zinc-950 text-[11px] font-extrabold"
                      >
                        Mudar e reiniciar
                      </button>
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-1 bg-zinc-950 p-1 rounded-xl border border-zinc-800/70">
                  <button
                    type="button"
                    onClick={() => resetGame('ai', difficulty)}
                    className={'py-1.5 px-2 rounded-lg text-xs font-bold apx-wrap transition-colors ' + (
                      mode === 'ai'
                        ? 'bg-emerald-500 text-zinc-950'
                        : 'text-zinc-400 hover:text-zinc-200'
                    )}
                  >
                    Contra IA
                  </button>
                  <button
                    type="button"
                    onClick={() => resetGame('pvp', difficulty)}
                    className={'py-1.5 px-2 rounded-lg text-xs font-bold apx-wrap transition-colors ' + (
                      mode === 'pvp'
                        ? 'bg-emerald-500 text-zinc-950'
                        : 'text-zinc-400 hover:text-zinc-200'
                    )}
                  >
                    2 Jogadores
                  </button>
                </div>

                {mode === 'ai' && (
                  <div className="grid grid-cols-4 gap-1">
                    {['easy', 'medium', 'hard', 'master'].map((lvl) => (
                      <button
                        key={lvl}
                        type="button"
                        onClick={() => resetGame('ai', lvl)}
                        className={'py-1 px-1 rounded-lg text-[11px] font-bold border apx-wrap transition-colors ' + (
                          difficulty === lvl
                            ? lvl === 'master'
                              ? 'bg-violet-500/15 border-violet-500/40 text-violet-300'
                              : lvl === 'hard'
                                ? 'bg-rose-500/15 border-rose-500/40 text-rose-300'
                                : lvl === 'medium'
                                  ? 'bg-amber-500/15 border-amber-500/40 text-amber-300'
                                  : 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                            : 'bg-zinc-950/60 border-zinc-800/70 text-zinc-400 hover:text-zinc-200'
                        )}
                      >
                        {diffLabels[lvl]}
                      </button>
                    ))}
                  </div>
                )}

                <div className="flex items-center justify-between gap-1.5 pt-0.5">
                  <span className="text-[10px] font-semibold text-zinc-400 pl-1 shrink-0">
                    Saída:
                  </span>
                  <div className="grid grid-cols-3 gap-1 flex-1">
                    {[
                      { id: 'random', label: 'Aleatório' },
                      { id: 'p1', label: mode === 'ai' ? 'Você' : `J1 ${chkP1}` },
                      { id: 'p2', label: mode === 'ai' ? 'I.A.' : `J2 ${chkP2}` }
                    ].map((opt) => (
                      <button
                        key={'chk_start_' + opt.id}
                        type="button"
                        onClick={() => resetGame(mode, difficulty, opt.id)}
                        className={'py-1 px-1.5 rounded-lg text-[10px] font-bold border apx-wrap transition-colors ' + (
                          checkersStartMode === opt.id
                            ? 'bg-sky-500/15 border-sky-500/40 text-sky-300'
                            : 'bg-zinc-950/60 border-zinc-800/70 text-zinc-400 hover:text-zinc-200'
                        )}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>

          <div data-chk="card" className="bg-zinc-900/60 border border-zinc-800/80 rounded-2xl px-3.5 py-2 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span data-cores="originais" data-peca="1" className="w-3 h-3 rounded-full bg-emerald-400 ring-2 ring-emerald-400/30 shrink-0" />
              <div className="min-w-0">
                <span className="text-[10px] text-zinc-400 block leading-none">
                  {mode === 'ai' ? 'Você' : 'Jogador 1'}
                </span>
                <span className="text-xs font-extrabold text-zinc-100 tabular-nums">
                  {counts.p1} {counts.p1 === 1 ? 'peça' : 'peças'}
                </span>
              </div>
            </div>

            <div className="text-center px-2 min-w-0 flex-1">
              <span className={'text-[11px] font-bold block apx-wrap ' + (
                gameResult.status === 'win'
                  ? 'text-emerald-300'
                  : mustCapture || chainState
                    ? (chkTema ? CHK_SELECT_STYLE[chkTema].text : turn === 1 ? CHK_SELECT_STYLE.emerald.text : CHK_SELECT_STYLE.amber.text)
                    : 'text-zinc-200'
              )}>
                {statusText}
              </span>
            </div>

            <div className="flex items-center gap-2 min-w-0">
              <div className="text-right min-w-0">
                <span className="text-[10px] text-zinc-400 block leading-none">
                  {mode === 'ai' ? `IA (${diffLabels[difficulty]})` : 'Jogador 2'}
                </span>
                <span className="text-xs font-extrabold text-zinc-100 tabular-nums">
                  {counts.p2} {counts.p2 === 1 ? 'peça' : 'peças'}
                </span>
              </div>
              <span data-cores="originais" data-peca="2" className="w-3 h-3 rounded-full bg-amber-400 ring-2 ring-amber-400/30 shrink-0" />
            </div>
          </div>

          {gameResult.status !== 'playing' && (
            <div className="bg-emerald-500/10 border border-emerald-500/35 rounded-2xl p-3 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-xl bg-emerald-500/20 text-emerald-300 flex items-center justify-center shrink-0">
                  <Trophy className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-extrabold text-zinc-100 apx-wrap">{statusText}</p>
                  <p className="text-[10px] text-zinc-400">Toque em Jogar de novo para outra partida.</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => resetGame(mode, difficulty)}
                className="px-3 py-1.5 rounded-xl bg-emerald-500 text-zinc-950 text-[11px] font-extrabold whitespace-nowrap shrink-0"
              >
                Jogar de novo
              </button>
            </div>
          )}

          {/* Tabuleiro 8x8 com animação leve via translate3d */}
          <div data-chk="moldura" className="w-full max-w-[360px] mx-auto bg-zinc-800 border border-zinc-600 rounded-2xl p-1.5">
            <div className="relative aspect-square w-full rounded-xl overflow-hidden border border-zinc-600">
              <div data-cores="originais"
                className="grid w-full h-full"
                style={{
                  gridTemplateColumns: `repeat(${chkBoardN}, minmax(0, 1fr))`,
                  gridTemplateRows: `repeat(${chkBoardN}, minmax(0, 1fr))`
                }}
              >
                {board.map((row, r) =>
                  row.map((cell, c) => {
                    const isDark = (r + c) % 2 === 1;
                    const key = `${r},${c}`;
                    const isSel = selected && selected.r === r && selected.c === c;
                    const isTarget = !isAnimating && activeTargetMap.has(key);
                    const isLastFrom = lastMove && lastMove.fromR === r && lastMove.fromC === c;
                    const isLastTo = lastMove && lastMove.toR === r && lastMove.toC === c;
                    const isMovingOrigin = animStep && animStep.fromR === r && animStep.fromC === c;
                    const isBeingCaptured = animStep && animStep.capR === r && animStep.capC === c;

                    const isForcedHighlight =
                      gameResult.status === 'playing' &&
                      !aiThinking &&
                      !isAnimating &&
                      (mode === 'pvp' || turn === 1) &&
                      (mustCapture || Boolean(chainState)) &&
                      movableOriginSet.has(key);

                    const owner = checkersOwner(cell);
                    const king = checkersIsKing(cell);

                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => handleSquareClick(r, c)}
                        data-casa={isDark && !isBeingCaptured && !isSel && !isTarget && (isLastFrom || isLastTo) ? 'ultima' : undefined}
                        className={'relative flex items-center justify-center select-none transition-colors duration-100 ' + (
                          !isDark
                            ? 'bg-zinc-500'
                            : isBeingCaptured
                              ? 'bg-rose-600/70 ring-2 ring-inset ring-rose-400'
                              : isSel
                                ? selStyle.selected
                                : isTarget
                                  ? selStyle.target
                                  : isLastFrom || isLastTo
                                    ? 'bg-sky-500/35 ring-1 ring-inset ring-sky-400/80'
                                    : 'bg-zinc-950'
                        )}
                      >
                        {isTarget && cell === 0 && (
                          <span className={(chkBoardN > 8 ? 'w-3 h-3 ' : 'w-3.5 h-3.5 ') + 'rounded-full ring-2 ' + selStyle.dot + ' ' + (
                            mustCapture || chainState
                              ? 'ring-white/90'
                              : 'ring-zinc-950/80'
                          )} />
                        )}

                        {owner !== 0 && !isMovingOrigin && (
                          renderPieceDisc(
                            owner,
                            king,
                            isBeingCaptured && !animStep.capShield
                              ? (animStep.active
                                  ? 'transition-transform duration-150 scale-0'
                                  : 'transition-transform duration-150 scale-105 ring-1 ring-rose-400')
                              : isSel
                                ? 'scale-105 ring-2 ring-white/80'
                                : isForcedHighlight
                                  ? 'ring-2 ring-white/70'
                                  : '',
                            checkersHasShield(cell)
                          )
                        )}
                      </button>
                    );
                  })
                )}
              </div>

              {/* Peça flutuante deslizando via GPU (translate3d) */}
              {animStep && (
                <div
                  key={animStep.id}
                  className="pointer-events-none absolute top-0 left-0 z-20 flex items-center justify-center"
                  style={{
                    width: (100 / chkBoardN) + '%',
                    height: (100 / chkBoardN) + '%',
                    transform: 'translate3d(' +
                      ((animStep.active ? animStep.toC : animStep.fromC) * 100) + '%, ' +
                      ((animStep.active ? animStep.toR : animStep.fromR) * 100) + '%, 0)',
                    transition: animStep.active
                      ? 'transform 140ms cubic-bezier(0.2, 0.8, 0.2, 1)'
                      : 'none',
                    willChange: 'transform'
                  }}
                >
                  {renderPieceDisc(
                    checkersOwner(animStep.piece),
                    checkersIsKing(animStep.piece),
                    'scale-105 ring-1 ring-white/60',
                    checkersHasShield(animStep.piece)
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 max-w-[360px] mx-auto">
            <button
              type="button"
              onClick={handleUndo}
              disabled={history.length === 0 || aiThinking || isAnimating}
              data-chk="btn" className="flex-1 py-2.5 px-3 rounded-xl bg-zinc-900 border border-zinc-800 text-xs font-bold text-zinc-200 disabled:opacity-40 flex items-center justify-center gap-1.5 transition"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Desfazer</span>
            </button>
            <button
              type="button"
              onClick={() => resetGame(mode, difficulty)}
              data-chk="btn" data-destaque className="flex-1 py-2.5 px-3 rounded-xl bg-zinc-900 border border-zinc-800 hover:border-emerald-500/40 text-xs font-bold text-emerald-300 flex items-center justify-center gap-1.5 transition"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Nova partida</span>
            </button>
          </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
