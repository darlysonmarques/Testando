import { useEffect, useRef, useState } from 'react';
import { RotateCw } from 'lucide-react';
import BottomSheet from './BottomSheet.jsx';

const FRAME = 280; // lado do quadro de edição (px de tela)
const OUT_MAX = 1024; // lado máximo da foto de exibição
const OUT_QUALITY = 0.92;
const MAX_ZOOM = 4;

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

// Dimensões da imagem depois de girar `rot` quartos de volta.
const rotatedSize = (img, rot) => (rot % 2 === 0 ? [img.width, img.height] : [img.height, img.width]);

/**
 * Limites do deslocamento (em fração do quadro) para a imagem sempre cobrir o quadro.
 * `zoom` 1 = a imagem apenas cobre o quadro (lado menor encaixado).
 */
export function getCropOffsetLimit(rw, rh, zoom) {
  const cover = 1 / Math.min(rw, rh); // quadro = 1 unidade
  const scale = cover * zoom;
  return { x: Math.max(0, (rw * scale - 1) / 2), y: Math.max(0, (rh * scale - 1) / 2) };
}

// Desenha o recorte em `ctx` (lado `size`). `off` em fração do quadro.
export function drawCrop(ctx, size, img, rot, zoom, off) {
  const [rw, rh] = rotatedSize(img, rot);
  const scale = (size / Math.min(rw, rh)) * zoom;
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.translate(size / 2 + off.x * size, size / 2 + off.y * size);
  ctx.rotate((rot * Math.PI) / 2);
  ctx.scale(scale, scale);
  ctx.drawImage(img, -img.width / 2, -img.height / 2);
  ctx.restore();
}

/**
 * Editor da foto de perfil: arrastar, zoom (pinça ou controle), girar e redefinir.
 * `source` é o arquivo original (data URL). Ao confirmar devolve o recorte quadrado em JPEG.
 */
export default function AvatarCropSheet({ open, source, onClose, onConfirm, onLoadError }) {
  const canvasRef = useRef(null);
  const imgRef = useRef(null);
  const pointersRef = useRef(new Map());
  const pinchRef = useRef(null);
  const [ready, setReady] = useState(false);
  const [rot, setRot] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [off, setOff] = useState({ x: 0, y: 0 });
  const [busy, setBusy] = useState(false);

  // Carrega a imagem sempre que o sheet abre com uma nova origem.
  useEffect(() => {
    if (!open || !source) return undefined;
    let cancelled = false;
    setReady(false);
    setRot(0);
    setZoom(1);
    setOff({ x: 0, y: 0 });
    const img = new Image();
    img.onload = () => {
      if (cancelled) return;
      imgRef.current = img;
      setReady(true);
    };
    img.onerror = () => {
      if (!cancelled && onLoadError) onLoadError();
    };
    img.src = source;
    return () => {
      cancelled = true;
    };
  }, [open, source]);

  const limitOff = (o, z, r) => {
    const img = imgRef.current;
    if (!img) return o;
    const [rw, rh] = rotatedSize(img, r);
    const lim = getCropOffsetLimit(rw, rh, z);
    return { x: clamp(o.x, -lim.x, lim.x), y: clamp(o.y, -lim.y, lim.y) };
  };

  // Redesenha o preview: imagem + escurecimento fora do círculo + aro.
  useEffect(() => {
    const canvas = canvasRef.current;
    const img = imgRef.current;
    if (!open || !ready || !canvas || !img) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const px = Math.round(FRAME * dpr);
    if (canvas.width !== px) {
      canvas.width = px;
      canvas.height = px;
    }
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, px, px);
    drawCrop(ctx, px, img, rot, zoom, off);
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.beginPath();
    ctx.rect(0, 0, px, px);
    ctx.arc(px / 2, px / 2, px / 2 - 2 * dpr, 0, Math.PI * 2, true);
    ctx.fill('evenodd');
    ctx.strokeStyle = 'rgba(255,255,255,0.7)';
    ctx.lineWidth = 2 * dpr;
    ctx.beginPath();
    ctx.arc(px / 2, px / 2, px / 2 - 2 * dpr, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }, [open, ready, rot, zoom, off]);

  const setZoomSafe = (z) => {
    const nz = clamp(z, 1, MAX_ZOOM);
    setZoom(nz);
    setOff((o) => limitOff(o, nz, rot));
  };

  const onPointerDown = (e) => {
    e.currentTarget.setPointerCapture?.(e.pointerId);
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointersRef.current.size === 2) {
      const [a, b] = Array.from(pointersRef.current.values());
      pinchRef.current = { dist: Math.hypot(a.x - b.x, a.y - b.y), zoom };
    }
  };

  const onPointerMove = (e) => {
    const prev = pointersRef.current.get(e.pointerId);
    if (!prev) return;
    const cur = { x: e.clientX, y: e.clientY };
    pointersRef.current.set(e.pointerId, cur);
    if (pointersRef.current.size >= 2 && pinchRef.current) {
      const [a, b] = Array.from(pointersRef.current.values());
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      if (pinchRef.current.dist > 0) setZoomSafe(pinchRef.current.zoom * (dist / pinchRef.current.dist));
      return;
    }
    const dx = (cur.x - prev.x) / FRAME;
    const dy = (cur.y - prev.y) / FRAME;
    setOff((o) => limitOff({ x: o.x + dx, y: o.y + dy }, zoom, rot));
  };

  const onPointerUp = (e) => {
    pointersRef.current.delete(e.pointerId);
    if (pointersRef.current.size < 2) pinchRef.current = null;
  };

  const rotate = () => {
    const nr = (rot + 1) % 4;
    setRot(nr);
    setZoom(1);
    setOff({ x: 0, y: 0 });
  };

  const reset = () => {
    setRot(0);
    setZoom(1);
    setOff({ x: 0, y: 0 });
  };

  const confirm = () => {
    const img = imgRef.current;
    if (!img || busy) return;
    setBusy(true);
    try {
      const [rw, rh] = rotatedSize(img, rot);
      // Pixels reais da imagem que cabem no quadro: nunca amplia além do que a foto tem.
      const native = Math.max(1, Math.round(Math.min(rw, rh) / zoom));
      const size = Math.min(OUT_MAX, native);
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#18181b'; // fundo para PNGs com transparência
      ctx.fillRect(0, 0, size, size);
      drawCrop(ctx, size, img, rot, zoom, off);
      onConfirm(canvas.toDataURL('image/jpeg', OUT_QUALITY));
    } catch (_) {
      if (onLoadError) onLoadError();
    } finally {
      setBusy(false);
    }
  };

  return (
    <BottomSheet open={open} onClose={onClose} title="Ajustar foto" maxWidthClass="max-w-sm">
      <div className="space-y-3.5">
        <div className="flex justify-center">
          <div
            className="relative rounded-2xl bg-zinc-950 border border-zinc-800 overflow-hidden"
            style={{ width: FRAME, height: FRAME }}
          >
            <canvas
              ref={canvasRef}
              style={{ width: FRAME, height: FRAME, touchAction: 'none', cursor: 'grab' }}
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerUp}
              onPointerCancel={onPointerUp}
              aria-label="Área de ajuste da foto: arraste para mover, pince para dar zoom"
            />
            {!ready && (
              <div className="absolute inset-0 flex items-center justify-center text-xs text-zinc-400">
                Carregando foto
              </div>
            )}
          </div>
        </div>

        <p className="text-[11px] text-zinc-400 text-center">Arraste para posicionar. Use a pinça ou o controle para dar zoom.</p>

        <div className="flex items-center gap-3">
          <span className="text-[11px] text-zinc-400 w-10">Zoom</span>
          <input
            type="range"
            min={1}
            max={MAX_ZOOM}
            step={0.01}
            value={zoom}
            onChange={(e) => setZoomSafe(Number(e.target.value))}
            disabled={!ready}
            className="flex-1 accent-emerald-400"
            aria-label="Zoom da foto"
          />
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={rotate}
            disabled={!ready}
            className="py-2.5 px-3 rounded-2xl bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 text-zinc-200 text-xs font-semibold transition flex items-center justify-center gap-1.5 disabled:opacity-50"
          >
            <RotateCw className="w-3.5 h-3.5" />
            Girar 90°
          </button>
          <button
            type="button"
            onClick={reset}
            disabled={!ready}
            className="py-2.5 px-3 rounded-2xl bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 text-zinc-200 text-xs font-semibold transition disabled:opacity-50"
          >
            Redefinir
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={confirm}
            disabled={!ready || busy}
            className="py-2.5 px-3 rounded-2xl bg-emerald-400 hover:bg-emerald-300 text-zinc-950 text-xs font-extrabold transition disabled:opacity-50"
          >
            Salvar foto
          </button>
          <button
            type="button"
            onClick={onClose}
            className="py-2.5 px-3 rounded-2xl bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 text-zinc-200 text-xs font-semibold transition"
          >
            Cancelar
          </button>
        </div>
      </div>
    </BottomSheet>
  );
}
