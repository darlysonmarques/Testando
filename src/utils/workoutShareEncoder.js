import { ArrayBufferTarget, Muxer } from 'mp4-muxer';

const FPS = 30;

/**
 * Gera o MP4 quadro a quadro, na velocidade do aparelho (sem gravar em tempo real).
 * Devolve null se o aparelho não tiver codificador H.264; aí vale a gravação antiga.
 */
export const encodeWorkoutVideo = async ({ canvas, drawFrame, animMs, holdMs }) => {
  if (typeof VideoEncoder === 'undefined' || typeof VideoFrame === 'undefined') return null;

  const { width, height } = canvas;
  const base = { width, height, framerate: FPS, bitrate: 8000000 };
  let config = null;
  for (const codec of ['avc1.640028', 'avc1.4d0028', 'avc1.420028']) {
    const test = { ...base, codec, avc: { format: 'avc' } };
    if ((await VideoEncoder.isConfigSupported(test)).supported) {
      config = test;
      break;
    }
  }
  if (!config) return null;

  const muxer = new Muxer({
    target: new ArrayBufferTarget(),
    video: { codec: 'avc', width, height, frameRate: FPS },
    fastStart: 'in-memory'
  });
  let failure = null;
  const encoder = new VideoEncoder({
    output: (chunk, meta) => muxer.addVideoChunk(chunk, meta),
    error: (err) => { failure = err; }
  });
  encoder.configure(config);

  const animFrames = Math.round((animMs / 1000) * FPS);
  const total = animFrames + Math.round((holdMs / 1000) * FPS);
  try {
    for (let i = 0; i < total; i += 1) {
      if (failure) throw failure;
      drawFrame(Math.min(1, i / animFrames));
      const frame = new VideoFrame(canvas, { timestamp: Math.round((i * 1e6) / FPS), duration: Math.round(1e6 / FPS) });
      encoder.encode(frame, { keyFrame: i % (FPS * 2) === 0 });
      frame.close();
      // Não acumula quadros na memória e deixa a tela respirar.
      while (encoder.encodeQueueSize > 4 && !failure) await new Promise((r) => setTimeout(r, 4));
      if (i % 10 === 0) await new Promise((r) => setTimeout(r, 0));
    }
    await encoder.flush();
    if (failure) throw failure;
    muxer.finalize();
    return new Blob([muxer.target.buffer], { type: 'video/mp4' });
  } finally {
    if (encoder.state !== 'closed') encoder.close();
  }
};
