import { Muxer, ArrayBufferTarget } from 'mp4-muxer';

const CODECS = ['avc1.640028', 'avc1.4d0028', 'avc1.42e028'];

/**
 * Monta o MP4 quadro a quadro: cada quadro tem seu tempo exato, então um aparelho lento
 * demora mais para gerar, mas o vídeo não trava. Devolve null se o aparelho não suportar.
 */
export const encodeMp4 = async (canvas, drawAt, { durationMs, fps = 30, bitrate = 12000000 }) => {
  if (typeof VideoEncoder === 'undefined' || typeof VideoFrame === 'undefined') return null;
  const { width, height } = canvas;
  let config = null;
  for (const codec of CODECS) {
    const candidate = { codec, width, height, bitrate, framerate: fps };
    if ((await VideoEncoder.isConfigSupported(candidate)).supported) {
      config = candidate;
      break;
    }
  }
  if (!config) return null;

  const muxer = new Muxer({
    target: new ArrayBufferTarget(),
    video: { codec: 'avc', width, height, frameRate: fps },
    fastStart: 'in-memory'
  });
  let failure = null;
  const encoder = new VideoEncoder({
    output: (chunk, meta) => muxer.addVideoChunk(chunk, meta),
    error: (err) => { failure = err; }
  });
  try {
    encoder.configure(config);
    const total = Math.round((durationMs / 1000) * fps);
    for (let i = 0; i < total; i += 1) {
      if (failure) throw failure;
      drawAt((i * 1000) / fps);
      const frame = new VideoFrame(canvas, { timestamp: Math.round((i * 1e6) / fps), duration: Math.round(1e6 / fps) });
      encoder.encode(frame, { keyFrame: i % (fps * 2) === 0 });
      frame.close();
      // Não acumula quadros na memória e deixa a tela respirar.
      do {
        await new Promise((r) => setTimeout(r, 0));
      } while (encoder.encodeQueueSize > 4 && !failure);
    }
    await encoder.flush();
    if (failure) throw failure;
    muxer.finalize();
    return new Blob([muxer.target.buffer], { type: 'video/mp4' });
  } finally {
    if (encoder.state !== 'closed') encoder.close();
  }
};
