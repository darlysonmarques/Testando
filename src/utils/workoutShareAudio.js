import { SHARE_ANIM_MS, SHARE_HOLD_MS } from './workoutShareCanvas.js';

const RATE = 48000;
// Mesmas unidades do roteiro da animação (STORY_LEN = 11).
const U = SHARE_ANIM_MS / 1000 / 11;
// Os elementos surgem em fade: o som entra quando já dá para ver.
const LAG = 0.18;

/** Sintetiza os efeitos do clipe. Devolve um AudioBuffer mono, ou null sem OfflineAudioContext. */
export const renderWorkoutShareAudio = async (log) => {
  const Ctx = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  if (!Ctx) return null;
  const total = (SHARE_ANIM_MS + SHARE_HOLD_MS) / 1000;
  const ctx = new Ctx(1, Math.round(total * RATE), RATE);

  const master = ctx.createGain();
  master.gain.setValueAtTime(0.8, 0);
  master.gain.setValueAtTime(0.8, total - 0.6);
  master.gain.linearRampToValueAtTime(0, total);
  const limiter = ctx.createDynamicsCompressor();
  limiter.threshold.value = -8;
  master.connect(limiter).connect(ctx.destination);

  const envelope = (at, peak, attack, decay) => {
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(peak, at + attack);
    g.gain.setTargetAtTime(0, at + attack, 1 / decay);
    g.connect(master);
    return g;
  };
  const tone = (at, freq, dur, decay, peak, attack = 0.005) => {
    const o = ctx.createOscillator();
    o.frequency.value = freq;
    o.connect(envelope(at, peak, attack, decay));
    o.start(at);
    o.stop(at + dur);
  };
  const boom = (at, peak) => {
    const o = ctx.createOscillator();
    o.frequency.setValueAtTime(120, at);
    o.frequency.setTargetAtTime(45, at, 1 / 14);
    o.connect(envelope(at, peak, 0.004, 4));
    o.start(at);
    o.stop(at + 1.1);
  };

  const noise = ctx.createBuffer(1, RATE, RATE);
  const data = noise.getChannelData(0);
  let seed = 1;
  for (let i = 0; i < data.length; i += 1) {
    seed = (seed * 16807) % 2147483647;
    data[i] = (seed / 2147483647) * 2 - 1;
  }
  const whoosh = (at, dur, peak) => {
    const src = ctx.createBufferSource();
    src.buffer = noise;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(300, at);
    filter.frequency.exponentialRampToValueAtTime(4000, at + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(peak, at + dur / 2);
    g.gain.linearRampToValueAtTime(0, at + dur);
    src.connect(filter).connect(g).connect(master);
    src.start(at);
    src.stop(at + dur);
  };

  // Abertura
  whoosh(0.1, 0.65, 0.35);
  boom(0.45 * U + 0.05 + LAG, 0.6);
  tone(0.8 * U + LAG, 880, 0.5, 8, 0.08);
  tone(1.0 * U + LAG, 1320, 0.4, 10, 0.06);
  // Trocas de cena
  [2.4, 5.6, 8.6].forEach((u) => whoosh(u * U - 0.4, 0.6, 0.28));

  // Contagem: tiques que desaceleram junto com o número.
  if (Number(log.totalVolumeKg) > 0) {
    for (let j = 0; j < 24; j += 1) {
      const p = j / 24;
      tone((2.65 + 1.7 * (1 - Math.cbrt(1 - p))) * U, 1500 + 700 * p, 0.05, 90, 0.14, 0.001);
    }
    [[1318.5, 0.2], [1975.5, 0.12], [2637, 0.06]].forEach(([f, g]) => tone(4.35 * U, f, 1.2, 4, g));
  }
  // Brilho extra quando há recorde.
  if (Number(log.prsCount) > 0) {
    [1567.98, 2093, 2637, 3135.96].forEach((f, i) => tone(4.6 * U + i * 0.07, f, 0.6, 7, 0.09));
  }

  // Exercícios: um toque por linha mostrada (até 8, como no desenho).
  const rows = (log.exerciseSummaries || []).filter((ex) => ex && ex.wasDone).slice(0, 8);
  const scale = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51];
  rows.forEach((_, i) => {
    tone((5.75 + 0.18 * i) * U + LAG, scale[i], 0.3, 16, 0.25, 0.002);
    tone((9.05 + 0.12 * i) * U + LAG, scale[i] * 2, 0.18, 28, 0.1, 0.002);
  });

  // Conclusão
  const end = 8.8 * U + LAG;
  boom(end, 0.4);
  [261.63, 392, 523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
    tone(end + i * 0.06, f, total - end - i * 0.06, 1.1, 0.11, 0.02);
    tone(end + i * 0.06, f * 2, total - end - i * 0.06, 2, 0.028, 0.02);
  });

  return ctx.startRendering();
};
