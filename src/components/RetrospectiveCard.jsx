import { useEffect, useRef, useState } from 'react';
import { BarChart2, Play, Share2 } from 'lucide-react';
import { useBackClose } from './BottomSheet.jsx';
import { NativeAlarm } from '../native.js';
import { encodeMp4 } from '../utils/encodeMp4.js';
import { isNativeAndroid } from '../utils/device.js';
import { EXAMPLE, buildRetrospective, monthKey, monthLabel, createRetrospectivePainter, renderRetrospectiveAudio, retrospectiveBlocks } from '../utils/retrospective.js';

const OPCOES = [['workouts', 'Treinos'], ['prs', 'Recordes'], ['sleep', 'Sono'], ['study', 'Estudos']];

export default function RetrospectiveCard({ state }) {
  const [open, setOpen] = useState(false);
  const [offset, setOffset] = useState(0);
  const [example, setExample] = useState(false);
  const [show, setShow] = useState({ workouts: true, prs: true, sleep: true, study: true });
  const [image, setImage] = useState('');
  const [playing, setPlaying] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const stage = useRef(null);
  useBackClose(open, () => setOpen(false));

  const key = monthKey(offset);
  const blocks = retrospectiveBlocks(example ? EXAMPLE : buildRetrospective(state, key), show);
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
    createRetrospectivePainter(monthLabel(key), blocks, example).then((p) => {
      if (!alive || !stage.current) return;
      p.canvas.className = 'w-full rounded-3xl border border-zinc-700';
      stage.current.replaceChildren(p.canvas);
      const start = performance.now();
      const tick = () => {
        const ms = performance.now() - start;
        p.draw(Math.min(ms, p.duration));
        if (ms < p.duration) frame = requestAnimationFrame(tick);
      };
      tick();
    });
    return () => { alive = false; cancelAnimationFrame(frame); };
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
    const recorder = new MediaRecorder(stream);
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
        const blob = await encodeMp4(p.canvas, p.draw, { durationMs: p.duration, audio }).catch(() => null) || await record(p);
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
      className="w-full flex items-center justify-center gap-2 py-3 rounded-2xl border border-zinc-700 bg-zinc-900 text-sm font-extrabold text-emerald-300 disabled:opacity-40">
      <Icon className="w-4 h-4" />{label}
    </button>
  );

  const chip = (on, label, onClick) => (
    <button key={label} type="button" aria-pressed={on} onClick={onClick}
      className={'w-full px-1 py-2 rounded-full border text-xs font-bold ' + (on ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300' : 'bg-zinc-900 border-zinc-700 text-zinc-400')}>
      {label}
    </button>
  );

  return (
    <>
      <button type="button" onClick={() => setOpen(true)}
        className="w-full flex items-center gap-3 rounded-3xl border border-zinc-800 bg-zinc-900/80 p-4 text-left">
        <span className="w-10 h-10 shrink-0 rounded-2xl border bg-emerald-500/15 border-emerald-500/30 flex items-center justify-center"><BarChart2 className="w-5 h-5 text-emerald-400" /></span>
        <span className="flex-1">
          <span className="block text-sm font-semibold text-zinc-100">Retrospectiva do mês</span>
          <span className="block text-xs text-zinc-400">Veja e compartilhe seu resumo.</span>
        </span>
      </button>
      {open && (
        <div className="fixed inset-0 z-[60] apx-fundo-treino overflow-y-auto p-4">
          <div className="max-w-sm mx-auto space-y-3">
            <div className="grid grid-cols-3 gap-2">
              {chip(offset === 0, 'Este mês', () => setOffset(0))}
              {chip(offset === -1, 'Mês anterior', () => setOffset(-1))}
              {chip(example, 'Ver exemplo', () => setExample(!example))}
            </div>
            <div className="grid grid-cols-4 gap-2">
              {OPCOES.map(([id, label]) => chip(show[id], label, () => setShow({ ...show, [id]: !show[id] })))}
            </div>
            {playing ? <div ref={stage} /> : image ? (
              <img src={image} alt={'Retrospectiva de ' + monthLabel(key)} className="w-full rounded-3xl border border-zinc-700" />
            ) : (
              <p className="rounded-3xl border border-zinc-800 bg-zinc-900 p-6 text-center text-sm text-zinc-400">
                {blocks.length ? 'Gerando a imagem' : 'Sem dados neste período. Toque em "Ver exemplo".'}
              </p>
            )}
            {action(playing ? 'Parar animação' : 'Ver animação', Play, () => setPlaying(!playing))}
            {action(busy ? 'Preparando' : 'Compartilhar vídeo', Share2, () => share(true))}
            {action('Compartilhar imagem', Share2, () => share(false))}
            {message && <p className="text-center text-xs text-amber-300">{message}</p>}
            <button type="button" onClick={() => setOpen(false)} className="w-full py-3 rounded-2xl border border-zinc-800 bg-zinc-900 text-sm font-bold text-zinc-200">Fechar</button>
          </div>
        </div>
      )}
    </>
  );
}
