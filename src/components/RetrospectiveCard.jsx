import { useEffect, useRef, useState } from 'react';
import { BarChart2, Play, Share2 } from 'lucide-react';
import BottomSheet, { useBackClose } from './BottomSheet.jsx';
import { NativeAlarm } from '../native.js';
import { encodeMp4 } from '../utils/encodeMp4.js';
import { SwitchTrack } from './Switch.jsx';
import { isNativeAndroid } from '../utils/device.js';
import { exampleData, buildRetrospective, monthKey, monthLabel, createRetrospectivePainter, renderRetrospectiveAudio, retrospectiveBlocks } from '../utils/retrospective.js';

export default function RetrospectiveCard({ state }) {
  const [open, setOpen] = useState(false);
  const [offset, setOffset] = useState(0);
  const [example, setExample] = useState(false);
  const [show, setShow] = useState({ workouts: true, prs: true, sleep: true, study: true, weight: true, compare: true, rhythm: true, top: true, podium: true, routine: true, closing: true });
  const [image, setImage] = useState('');
  const [playing, setPlaying] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [picking, setPicking] = useState(false);
  const stage = useRef(null);
  useBackClose(open && !picking, () => setOpen(false));

  const key = monthKey(offset);
  const data = example ? exampleData(key) : buildRetrospective(state, key);
  const blocks = retrospectiveBlocks(data, show);
  // Todos os dados do período, mesmo os desligados, para listar no sheet.
  const available = retrospectiveBlocks(data, { workouts: true, prs: true, sleep: true, study: true, weight: true, compare: true, rhythm: true, top: true, podium: true, routine: true, closing: true });
  const signature = JSON.stringify([key, example, blocks]);

  useEffect(() => {
    if (!open) return undefined;
    let alive = true;
    setImage('');
    setPlaying(false);
    setMessage('');
    if (blocks.length) {
      createRetrospectivePainter(monthLabel(key), blocks, example).then((p) => {
        p.draw(p.duration);
        if (alive) setImage(p.canvas.toDataURL('image/png'));
      });
    }
    return () => { alive = false; };
  }, [open, signature]);

  // Prévia da animação na própria tela.
  useEffect(() => {
    if (!playing) return undefined;
    let frame = 0;
    let alive = true;
    // Criado já no toque, para o aparelho liberar o som.
    const Ctx = window.AudioContext || window.webkitAudioContext;
    const sound = Ctx ? new Ctx() : null;
    sound?.resume().catch(() => {});
    Promise.all([
      createRetrospectivePainter(monthLabel(key), blocks, example),
      renderRetrospectiveAudio(blocks).catch(() => null)
    ]).then(([p, audio]) => {
      if (!alive || !stage.current) return;
      let soundStart = null;
      if (sound && audio) {
        const source = sound.createBufferSource();
        source.buffer = audio;
        source.connect(sound.destination);
        // A animação segue o relógio do som, descontando o atraso da saída.
        const at = sound.currentTime + 0.05;
        source.start(at);
        if (sound.state === 'running') soundStart = at + (sound.outputLatency || sound.baseLatency || 0);
      }
      p.canvas.className = 'mx-auto max-h-[60vh] max-w-full rounded-3xl border border-zinc-700';
      stage.current.replaceChildren(p.canvas);
      const start = performance.now();
      const tick = () => {
        const ms = soundStart === null ? performance.now() - start : Math.max(0, (sound.currentTime - soundStart) * 1000);
        p.draw(Math.min(ms, p.duration));
        if (ms < p.duration) frame = requestAnimationFrame(tick);
      };
      tick();
    });
    return () => { alive = false; cancelAnimationFrame(frame); sound?.close(); };
  }, [playing, signature]);

  const send = async (blob, ext) => {
    const filename = 'axion-retrospectiva-' + key + '.' + ext;
    if (isNativeAndroid()) {
      const base64 = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(String(reader.result || ''));
        reader.onerror = reject;
        reader.readAsDataURL(blob);
      });
      await NativeAlarm.shareWorkoutImage({ base64, filename, mimeType: blob.type, text: 'Minha retrospectiva • ' + monthLabel(key) });
      return;
    }
    const file = new File([blob], filename, { type: blob.type });
    if (navigator.canShare?.({ files: [file] })) {
      await navigator.share({ files: [file] });
      return;
    }
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  };

  // Para aparelhos sem o codificador quadro a quadro: grava em tempo real.
  const record = (p) => new Promise((resolve, reject) => {
    const stream = p.canvas.captureStream(30);
    const recorder = new MediaRecorder(stream, { videoBitsPerSecond: 3500000 });
    const chunks = [];
    recorder.ondataavailable = (e) => chunks.push(e.data);
    recorder.onerror = reject;
    recorder.onstop = () => {
      stream.getTracks().forEach((t) => t.stop());
      resolve(new Blob(chunks, { type: recorder.mimeType.includes('mp4') ? 'video/mp4' : 'video/webm' }));
    };
    const start = performance.now();
    const tick = () => {
      const ms = performance.now() - start;
      p.draw(Math.min(ms, p.duration));
      if (ms < p.duration) setTimeout(tick, 33);
      else recorder.stop();
    };
    recorder.start();
    tick();
  });

  const share = async (video) => {
    setBusy(true);
    setPlaying(false);
    setMessage('');
    try {
      if (!video) {
        await send(await (await fetch(image)).blob(), 'png');
      } else {
        const p = await createRetrospectivePainter(monthLabel(key), blocks, example);
        const audio = await renderRetrospectiveAudio(blocks).catch(() => null);
        const blob = await encodeMp4(p.canvas, p.draw, { durationMs: p.duration, audio, bitrate: 3500000 }).catch(() => null) || await record(p);
        if (!blob.size) throw new Error('Vídeo vazio');
        await send(blob, blob.type === 'video/mp4' ? 'mp4' : 'webm');
      }
    } catch (error) {
      console.warn('[Axion:retrospectiva]', error);
      if (error?.name !== 'AbortError') setMessage('Não foi possível compartilhar agora.');
    } finally {
      setBusy(false);
    }
  };

  const action = (label, Icon, onClick) => (
    <button type="button" disabled={!image || busy} onClick={onClick}
      className="w-full flex items-center justify-center gap-2 py-3 px-2 rounded-2xl border border-zinc-700 bg-zinc-900 text-xs font-extrabold text-emerald-300 disabled:opacity-40">
      <Icon className="w-4 h-4" />{label}
    </button>
  );

  const LINHAS = [['workouts', 'Treinos e volume', ['TREINOS', 'VOLUME TOTAL']], ['prs', 'Recordes', ['RECORDES']], ['sleep', 'Sono', ['SONO MÉDIO']], ['study', 'Estudos', ['ESTUDOS']], ['weight', 'Peso em perspectiva', ['PESO EM PERSPECTIVA']], ['compare', 'Comparação com o mês anterior', ['MÊS A MÊS']], ['rhythm', 'Seu ritmo', ['SEU RITMO']], ['top', 'Exercício do mês', ['EXERCÍCIO DO MÊS']], ['podium', 'Pódio', ['SEU PÓDIO']], ['routine', 'Treino favorito', ['TREINO FAVORITO']], ['closing', 'Encerramento', ['ATÉ O PRÓXIMO MÊS']]];
  const resumo = (labels) => available.filter((b) => labels.includes(b.label)).map((b) => b.fmt(b.n)).join(' • ') || 'Sem dados neste período';
  const row = (label, hint, on, onClick) => (
    <button key={label} type="button" role="switch" aria-checked={on} onClick={onClick} className="w-full flex items-center gap-3 py-2 text-left">
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-semibold text-zinc-100">{label}</span>
        <span className="block text-xs text-zinc-400">{hint}</span>
      </span>
      <SwitchTrack on={on} />
    </button>
  );
  const month = (value, label) => (
    <button type="button" aria-pressed={offset === value} onClick={() => setOffset(value)}
      className={'py-2.5 rounded-xl border text-xs font-bold ' + (offset === value ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300' : 'bg-zinc-900 border-zinc-700 text-zinc-400')}>
      {label}
    </button>
  );

  return (
    <>
      <button type="button" onClick={() => { setOpen(true); }}
        className="w-full flex items-center gap-3 rounded-3xl border border-zinc-800 bg-zinc-900/80 p-4 text-left">
        <span className="w-10 h-10 shrink-0 rounded-2xl border bg-emerald-500/15 border-emerald-500/30 flex items-center justify-center"><BarChart2 className="w-5 h-5 text-emerald-400" /></span>
        <span className="flex-1">
          <span className="block text-sm font-semibold text-zinc-100">Retrospectiva do mês</span>
          <span className="block text-xs text-zinc-400">Veja e compartilhe seu resumo.</span>
        </span>
      </button>
      {open && (
        <div className="fixed inset-0 z-[60] bg-zinc-950 overflow-y-auto p-4">
          <div className="min-h-full max-w-sm mx-auto flex flex-col justify-center gap-3">
            {playing ? <div ref={stage} /> : image ? (
              <img src={image} alt={'Retrospectiva de ' + monthLabel(key)} className="mx-auto max-h-[60vh] max-w-full rounded-3xl border border-zinc-700" />
            ) : (
              <p className="rounded-3xl border border-zinc-800 bg-zinc-900 p-6 text-center text-sm text-zinc-400">
                {blocks.length ? 'Gerando a imagem' : 'Nada para mostrar. Abra "Escolher dados" ou ligue o exemplo.'}
              </p>
            )}
            <div className="grid grid-cols-2 gap-2">
              {action(busy ? 'Preparando' : 'Compartilhar vídeo', Play, () => share(true))}
              {action('Compartilhar imagem', Share2, () => share(false))}
            </div>
            <div className="grid grid-cols-2 gap-2">
              {action(playing ? 'Parar animação' : 'Ver animação', Play, () => setPlaying(!playing))}
              <button type="button" onClick={() => { setPlaying(false); setPicking(true); }} className="py-3 rounded-2xl border border-zinc-700 bg-zinc-900 text-xs font-extrabold text-emerald-300">Escolher dados</button>
            </div>
            {message && <p className="text-center text-xs text-amber-300">{message}</p>}
            <button type="button" onClick={() => setOpen(false)} className="w-full py-3 rounded-2xl border border-zinc-800 bg-zinc-900 text-sm font-bold text-zinc-200">Fechar</button>
          </div>
          <BottomSheet open={picking} onClose={() => setPicking(false)} zIndexClass="z-[70]" title="O que vai na animação" subtitle={monthLabel(key)}>
            <div className="grid grid-cols-2 gap-2 pb-2">
              {month(0, 'Este mês')}
              {month(-1, 'Mês anterior')}
            </div>
            {LINHAS.map(([id, label, labels]) => row(label, resumo(labels), show[id], () => setShow({ ...show, [id]: !show[id] })))}
            <div className="border-t border-zinc-800 my-2" />
            {row('Usar dados de exemplo', 'Números fictícios para testar', example, () => setExample(!example))}
            <button type="button" onClick={() => setPicking(false)} className="w-full mt-3 py-3 rounded-2xl border border-emerald-500/40 bg-emerald-500/15 text-sm font-extrabold text-emerald-300">Pronto</button>
          </BottomSheet>
        </div>
      )}
    </>
  );
}
