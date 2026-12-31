import { Muxer, StreamTarget } from 'mp4-muxer';

// Guarda o MP4 em pedaços, sem um bloco único que dobra de tamanho ao crescer.
const createSink = () => {
  const parts = [];
  let size = 0;
  const write = (data, position) => {
    if (position >= size) {
      if (position > size) parts.push(new Uint8Array(position - size));
      parts.push(data.slice());
      size = position + data.length;
      return;
    }
    // Reescrita de um trecho já gravado (o muxer volta para ajustar o cabeçalho).
    let offset = 0;
    for (const part of parts) {
      const from = Math.max(position, offset);
      const to = Math.min(position + data.length, offset + part.length);
      if (from < to) part.set(data.subarray(from - position, to - position), from - offset);
      offset += part.length;
    }
    if (position + data.length > size) write(data.subarray(size - position), size);
  };
  return { write, blob: () => new Blob(parts, { type: 'video/mp4' }) };
};

const CODECS = ['avc1.640028', 'avc1.4d0028', 'avc1.42e028'];

/**
 * Monta o MP4 quadro a quadro: cada quadro tem seu tempo exato, então um aparelho lento
 * demora mais para gerar, mas o vídeo não trava. Devolve null se o aparelho não suportar.
 */
export const encodeMp4 = async (canvas, drawAt, { durationMs, fps = 30, bitrate = 12000000, audio = null }) => {
  if (typeof VideoEncoder === 'undefined' || typeof VideoFrame === 'undefined') return null;
  const { width, height } = canvas;
  let config = null;
  // Taxa constante primeiro: na variável, o aparelho gasta bem menos que o pedido e o
  // degradê escuro perde definição. Se não houver suporte, cai na variável.
  for (const bitrateMode of ['constant', 'variable']) {
    for (const codec of CODECS) {
      const candidate = { codec, width, height, bitrate, bitrateMode, framerate: fps };
      if ((await VideoEncoder.isConfigSupported(candidate)).supported) {
        config = candidate;
        break;
      }
    }
    if (config) break;
  }
  if (!config) return null;

  // Sem codificador AAC no aparelho, o vídeo sai mudo.
  let audioConfig = null;
  if (audio && typeof AudioEncoder !== 'undefined' && typeof AudioData !== 'undefined') {
    const candidate = { codec: 'mp4a.40.2', sampleRate: audio.sampleRate, numberOfChannels: 1, bitrate: 128000 };
    const support = await AudioEncoder.isConfigSupported(candidate).catch(() => null);
    if (support?.supported) audioConfig = candidate;
  }

  const sink = createSink();
  const muxer = new Muxer({
    target: new StreamTarget({ onData: sink.write }),
    video: { codec: 'avc', width, height, frameRate: fps },
    ...(audioConfig && { audio: { codec: 'aac', sampleRate: audioConfig.sampleRate, numberOfChannels: 1 } }),
    fastStart: false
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
      // A cada 2 s esvazia o codificador, para ele não reter quadros.
      if ((i + 1) % (fps * 2) === 0) await encoder.flush();
      // Não acumula quadros na memória e deixa a tela respirar.
      do {
        await new Promise((r) => setTimeout(r, 0));
      } while (encoder.encodeQueueSize > 4 && !failure);
    }
    await encoder.flush();
    if (audioConfig) {
      const audioEncoder = new AudioEncoder({
        output: (chunk, meta) => muxer.addAudioChunk(chunk, meta),
        error: (err) => { failure = err; }
      });
      try {
        audioEncoder.configure(audioConfig);
        const samples = audio.getChannelData(0);
        for (let start = 0; start < samples.length; start += 4800) {
          const slice = samples.slice(start, start + 4800);
          const chunk = new AudioData({
            format: 'f32-planar',
            sampleRate: audio.sampleRate,
            numberOfFrames: slice.length,
            numberOfChannels: 1,
            timestamp: Math.round((start * 1e6) / audio.sampleRate),
            data: slice
          });
          audioEncoder.encode(chunk);
          chunk.close();
        }
        await audioEncoder.flush();
      } finally {
        if (audioEncoder.state !== 'closed') audioEncoder.close();
      }
    }
    if (failure) throw failure;
    muxer.finalize();
    return sink.blob();
  } finally {
    if (encoder.state !== 'closed') encoder.close();
  }
};
