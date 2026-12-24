import { useRef, useState } from 'react';
import { NativeAlarm } from '../native.js';
import { formatDurationSummary } from '../utils/formatters.js';
import { drawWorkoutShareFrame, SHARE_ANIM_MS, SHARE_HOLD_MS } from '../utils/workoutShareCanvas.js';
import { encodeWorkoutVideo } from '../utils/workoutShareEncoder.js';
import { isNativeAndroid } from '../utils/device.js';

/**
 * Compartilhar treino concluído em imagem (PNG) e em vídeo animado, com a pré-visualização do cartão.
 */
export function useWorkoutShare({ triggerToast }) {
  const [sharingWorkoutId, setSharingWorkoutId] = useState(null);

  const [workoutSharePreviewLog, setWorkoutSharePreviewLog] = useState(null);

  const [workoutShareAnimTick, setWorkoutShareAnimTick] = useState(0);

  const [sharingAnimatedVideo, setSharingAnimatedVideo] = useState(false);

  const preparedVideo = useRef({ key: '', promise: null });

  // Gera o vídeo (1080x1920) uma vez por treino e tema. Resolve com null se não for possível.
  const prepareWorkoutVideo = (log) => {
    const key = `${log.id}|${document.documentElement.getAttribute('data-theme')}`;
    if (preparedVideo.current.key === key) return preparedVideo.current.promise;
    const canvas = document.createElement('canvas');
    canvas.width = 1080;
    canvas.height = 1920;
    const ctx = canvas.getContext('2d', { alpha: false });
    const promise = encodeWorkoutVideo({
      canvas,
      drawFrame: (p) => drawWorkoutShareFrame(ctx, 1080, 1920, log, p),
      animMs: SHARE_ANIM_MS,
      holdMs: SHARE_HOLD_MS
    }).catch(() => null).then((blob) => {
      if (!blob && preparedVideo.current.key === key) preparedVideo.current = { key: '', promise: null };
      return blob;
    });
    preparedVideo.current = { key, promise };
    return promise;
  };

  const openWorkoutShareModal = (log) => {
    if (!log) return;
    // Começa já, para o vídeo estar pronto quando o botão for tocado.
    if (typeof VideoEncoder !== 'undefined') prepareWorkoutVideo(log);
    setWorkoutSharePreviewLog(log);
    setWorkoutShareAnimTick((prev) => prev + 1);
  };

  const handleShareWorkoutLog = async (log) => {
    if (!log || sharingWorkoutId === log.id) return;
    setSharingWorkoutId(log.id);
    try {
      const width = 1080;
      const height = 1920;

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d', { alpha: false });
      if (ctx) {
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
      }
      drawWorkoutShareFrame(ctx, width, height, log, 1);

      const dataUrl = canvas.toDataURL('image/png');
      const filename = `axion-treino-${log.workoutNumber || 'resumo'}.png`;
      const shareText = `Treino #${log.workoutNumber || ''} • ${log.routineName || 'Treino'} (${formatDurationSummary(log.elapsedSeconds)} • ${log.totalVolumeKg || 0} kg)`;

      if (isNativeAndroid()) {
        await NativeAlarm.shareWorkoutImage({
          base64: dataUrl,
          filename,
          mimeType: 'image/png',
          text: shareText
        });
      } else {
        const res = await fetch(dataUrl);
        const blob = await res.blob();
        const file = new File([blob], filename, { type: 'image/png' });
        if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
          await navigator.share({
            title: log.routineName || 'Treino Axion',
            text: shareText,
            files: [file]
          });
        } else {
          const link = document.createElement('a');
          link.href = dataUrl;
          link.download = filename;
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
          triggerToast('Imagem do treino salva');
        }
      }
    } catch (err) {
      triggerToast('Não foi possível compartilhar a imagem agora');
    } finally {
      setSharingWorkoutId(null);
    }
  };

  // Reserva para aparelhos sem VideoEncoder: grava o canvas enquanto a animação roda.
  const recordInRealTime = async (canvas, drawFrame) => {
    if (typeof canvas.captureStream !== 'function') {
      throw new Error('captureStream indisponível');
    }

    const preferredTypes = [
      'video/mp4;codecs=avc1.640028',
      'video/mp4;codecs=avc1.4D401F',
      'video/mp4;codecs=avc1.42E01E',
      'video/mp4;codecs=avc1',
      'video/mp4',
      'video/webm;codecs=vp9',
      'video/webm;codecs=vp8',
      'video/webm'
    ];
    const chosenMime = preferredTypes.find((t) => {
      try {
        return MediaRecorder.isTypeSupported(t);
      } catch (e) {
        return false;
      }
    }) || '';

    const stream = canvas.captureStream(0);
    const videoTrack = stream.getVideoTracks && stream.getVideoTracks()[0];
    const recorderOptions = { videoBitsPerSecond: 12000000 };
    if (chosenMime) recorderOptions.mimeType = chosenMime;

    let recorder;
    try {
      recorder = new MediaRecorder(stream, recorderOptions);
    } catch (e) {
      recorder = chosenMime
        ? new MediaRecorder(stream, { mimeType: chosenMime })
        : new MediaRecorder(stream);
    }

    const chunks = [];
    recorder.ondataavailable = (ev) => {
      if (ev.data && ev.data.size > 0) chunks.push(ev.data);
    };

    const stoppedPromise = new Promise((resolve) => {
      recorder.onstop = () => resolve();
    });

    const pushFrame = (progressVal) => {
      drawFrame(progressVal);
      if (videoTrack && typeof videoTrack.requestFrame === 'function') {
        try {
          videoTrack.requestFrame();
        } catch (e) {
          // ignore if manual requestFrame is unsupported
        }
      }
    };

    pushFrame(0);
    recorder.start();

    // Animação em tempo real a 30fps, seguida de uma pausa para leitura.
    const animDurationMs = SHARE_ANIM_MS;
    const totalDurationMs = SHARE_ANIM_MS + SHARE_HOLD_MS;
    const targetIntervalMs = 1000 / 30;
    const startTime = performance.now();

    while (true) {
      const now = performance.now();
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / animDurationMs);
      pushFrame(progress);
      if (elapsed >= totalDurationMs) break;
      const nextFrameTarget = startTime + Math.ceil((elapsed + 1) / targetIntervalMs) * targetIntervalMs;
      const waitMs = Math.max(4, Math.min(targetIntervalMs, nextFrameTarget - performance.now()));
      await new Promise((r) => setTimeout(r, waitMs));
    }

    pushFrame(1);
    await new Promise((r) => setTimeout(r, 120));

    recorder.stop();
    await stoppedPromise;
    stream.getTracks().forEach((tr) => tr.stop());

    const mime = recorder.mimeType || chosenMime || 'video/webm';
    const result = new Blob(chunks, { type: mime.includes('mp4') ? 'video/mp4' : 'video/webm' });
    if (result.size === 0) throw new Error('Clipe vazio');
    return result;
  };

  const handleShareAnimatedWorkoutVideo = async (log) => {
    if (!log || sharingAnimatedVideo) return;
    if (typeof VideoEncoder === 'undefined' && typeof MediaRecorder === 'undefined') {
      triggerToast('Vídeo não suportado neste aparelho; enviando imagem');
      await handleShareWorkoutLog(log);
      return;
    }
    setSharingAnimatedVideo(true);
    try {
      const width = 1080;
      const height = 1920;

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d', { alpha: false });

      // Normalmente já está pronto. Sem codificador, grava em tempo real como antes.
      let blob = await prepareWorkoutVideo(log);
      if (!blob) blob = await recordInRealTime(canvas, (p) => drawWorkoutShareFrame(ctx, width, height, log, p));

      const isMp4 = blob.type.includes('mp4');
      const ext = isMp4 ? 'mp4' : 'webm';
      const cleanMime = blob.type;

      const filename = `axion-treino-${log.workoutNumber || 'resumo'}.${ext}`;
      const shareText = `Treino #${log.workoutNumber || ''} • ${log.routineName || 'Treino'} (${formatDurationSummary(log.elapsedSeconds)} • ${log.totalVolumeKg || 0} kg)`;

      if (isNativeAndroid()) {
        const base64DataUrl = await new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onloadend = () => resolve(String(reader.result || ''));
          reader.onerror = reject;
          reader.readAsDataURL(blob);
        });
        await NativeAlarm.shareWorkoutImage({
          base64: base64DataUrl,
          filename,
          mimeType: cleanMime,
          text: shareText
        });
      } else {
        const file = new File([blob], filename, { type: cleanMime });
        if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
          await navigator.share({
            title: log.routineName || 'Treino Axion',
            text: shareText,
            files: [file]
          });
        } else {
          const url = URL.createObjectURL(blob);
          const link = document.createElement('a');
          link.href = url;
          link.download = filename;
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
          setTimeout(() => URL.revokeObjectURL(url), 4000);
          triggerToast('Clipe animado do treino salvo');
        }
      }
    } catch (err) {
      triggerToast('Não foi possível gerar o clipe animado; enviando imagem');
      await handleShareWorkoutLog(log);
    } finally {
      setSharingAnimatedVideo(false);
    }
  };

  return { sharingWorkoutId, workoutSharePreviewLog, setWorkoutSharePreviewLog, workoutShareAnimTick, sharingAnimatedVideo, openWorkoutShareModal, handleShareWorkoutLog, handleShareAnimatedWorkoutVideo };
}
