// Sons do Xadrez sintetizados (Web Audio), sem arquivos.
function tone(ctx, t, f, end, dur, vol, wave = 'triangle') {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = wave;
  o.frequency.setValueAtTime(f, t);
  if (end !== f) o.frequency.exponentialRampToValueAtTime(end, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(vol, t + 0.004);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(ctx.destination);
  o.start(t); o.stop(t + dur + 0.02);
}
// Batida de madeira: estalo de ruído filtrado + duas ressonâncias curtas.
function wood(ctx, t, vol = 1, pitch = 1) {
  const n = Math.floor(ctx.sampleRate * 0.03);
  const buf = ctx.createBuffer(1, n, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 4);
  const src = ctx.createBufferSource(), bp = ctx.createBiquadFilter(), g = ctx.createGain();
  src.buffer = buf; bp.type = 'bandpass'; bp.frequency.value = 1800 * pitch; bp.Q.value = 1.1; g.gain.value = 0.7 * vol;
  src.connect(bp).connect(g).connect(ctx.destination); src.start(t);
  tone(ctx, t, 210 * pitch, 150 * pitch, 0.09, 0.3 * vol, 'sine');
  tone(ctx, t, 520 * pitch, 430 * pitch, 0.045, 0.14 * vol);
}
export function chessSound(ctx, type, t) {
  const p = 0.96 + Math.random() * 0.08;
  if (type === 'select') tone(ctx, t, 540, 460, 0.04, 0.06, 'sine');
  else if (type === 'move') wood(ctx, t, 1, p);
  else if (type === 'capture') { wood(ctx, t, 0.9, 1.35 * p); wood(ctx, t + 0.075, 1.15, 0.85 * p); }
  else if (type === 'castle') { wood(ctx, t, 0.9, p); wood(ctx, t + 0.16, 1, 0.92 * p); }
  else if (type === 'check') { wood(ctx, t, 1, p); tone(ctx, t + 0.07, 880, 880, 0.09, 0.14); tone(ctx, t + 0.17, 1175, 1175, 0.14, 0.14); }
  else if (type === 'illegal') { tone(ctx, t, 140, 100, 0.11, 0.22, 'sine'); }
  else if (type === 'promotion') [[523.25, 0, 0.12, 0.11], [659.25, 0.08, 0.13, 0.12], [783.99, 0.16, 0.18, 0.13]].forEach(([f, d, l, v]) => tone(ctx, t + d, f, f, l, v));
  else if (type === 'win') [[523.25, 0, 0.13], [659.25, 0.1, 0.13], [783.99, 0.2, 0.15], [1046.5, 0.3, 0.3]].forEach(([f, d, l]) => tone(ctx, t + d, f, f, l, 0.24));
  else if (type === 'lose') [[392, 370, 0, 0.16], [329.63, 311.13, 0.15, 0.18], [246.94, 207.65, 0.31, 0.3]].forEach(([f, e, d, l]) => tone(ctx, t + d, f, e, l, 0.22));
  else if (type === 'draw') { tone(ctx, t, 440, 440, 0.13, 0.2); tone(ctx, t + 0.14, 392, 392, 0.18, 0.19); }
}
