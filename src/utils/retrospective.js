// Retrospectiva mensal: cálculos e desenho do cartão em imagem.
import { drawRoundedRectCanvas, fitText, readPalette } from './workoutShareCanvas.js';

const FONT = 'Inter, system-ui, sans-serif';

export const monthKey = (offset = 0, now = new Date()) => {
  const d = new Date(now.getFullYear(), now.getMonth() + offset, 1);
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
};

export const monthLabel = (key) => {
  const [y, m] = key.split('-').map(Number);
  const nome = new Date(y, m - 1, 1).toLocaleDateString('pt-BR', { month: 'long' });
  return nome.charAt(0).toUpperCase() + nome.slice(1) + ' de ' + y;
};

const sum = (list, field) => list.reduce((a, x) => a + (Number(x?.[field]) || 0), 0);
const inMonth = (list, key) => (Array.isArray(list) ? list : []).filter((x) => String(x?.dateKey || '').startsWith(key));

export function buildRetrospective(state, key) {
  const [y, m] = key.split('-').map(Number);
  const logs = inMonth(state?.workoutLogs, key);
  const before = inMonth(state?.workoutLogs, monthKey(-1, new Date(y, m - 1, 1)));
  const sleep = inMonth(state?.sleepTracker?.logs, key);
  const studyMinutes = sum(inMonth(state?.studies?.sessions, key), 'minutes') +
    Object.entries(state?.studies?.dailyRollups || {})
      .filter(([day]) => day.startsWith(key))
      .reduce((a, [, r]) => a + (Number(r?.minutes) || 0), 0);
  return {
    workouts: logs.length,
    diff: before.length ? logs.length - before.length : null,
    volumeKg: Math.round(sum(logs, 'totalVolumeKg')),
    trainMinutes: Math.round(sum(logs, 'elapsedSeconds') / 60),
    prs: sum(logs, 'prsCount'),
    sleepMinutes: sleep.length ? Math.round(sum(sleep, 'durationMinutes') / sleep.length) : 0,
    sleepNights: sleep.length,
    studyMinutes
  };
}

export const EXAMPLE = {
  workouts: 16, diff: 3, volumeKg: 68450, trainMinutes: 790, prs: 7,
  sleepMinutes: 438, sleepNights: 26, studyMinutes: 1470
};

const hm = (min) => Math.floor(min / 60) + 'h ' + String(min % 60).padStart(2, '0') + 'min';
const num = (n) => n.toLocaleString('pt-BR');

// Blocos sem dados ficam de fora.
export const retrospectiveBlocks = (d, show) => [
  show.workouts && d.workouts > 0 && {
    label: 'TREINOS', cheer: 'Mandou bem!', n: d.workouts, fmt: String,
    hint: hm(d.trainMinutes) + (d.diff === null ? '' : ' • ' + (d.diff > 0 ? '+' : '') + d.diff + ' que no mês anterior')
  },
  show.workouts && d.volumeKg > 0 && { label: 'VOLUME TOTAL', cheer: 'Que força!', n: d.volumeKg, fmt: (v) => num(v) + ' kg', hint: 'Soma de todos os treinos' },
  show.prs && d.prs > 0 && { label: 'RECORDES', cheer: 'Você se superou!', n: d.prs, fmt: (v) => v + (v === 1 ? ' PR' : ' PRs'), hint: 'Marcas superadas no mês' },
  show.sleep && d.sleepNights > 0 && { label: 'SONO MÉDIO', cheer: 'Descanso em dia', n: d.sleepMinutes, fmt: hm, hint: d.sleepNights + (d.sleepNights === 1 ? ' noite registrada' : ' noites registradas') },
  show.study && d.studyMinutes > 0 && { label: 'ESTUDOS', cheer: 'Foco total!', n: d.studyMinutes, fmt: hm, hint: 'Tempo de foco no mês' }
].filter(Boolean);

// Usa o mesmo fundo por tema definido no CSS (.apx-fundo-treino).
const themeBackground = () => {
  const el = document.createElement('div');
  el.className = 'apx-fundo-treino';
  document.body.appendChild(el);
  const url = getComputedStyle(el).backgroundImage.match(/url\(["']?(.*?)["']?\)/)?.[1];
  el.remove();
  return url;
};

const loadImage = (src) => new Promise((resolve) => {
  const img = new Image();
  img.onload = () => resolve(img);
  img.onerror = () => resolve(null);
  if (src) img.src = src;
  else resolve(null);
});

const INTRO_MS = 2200;
const SCENE_MS = 2200;
const FINAL_MS = 3600;
export const retrospectiveDuration = (blocks) => INTRO_MS + blocks.length * SCENE_MS + FINAL_MS;

const ease = (t) => 1 - Math.pow(1 - Math.max(0, Math.min(1, t)), 3);

// Devolve a função que desenha o quadro no instante `ms`; o último quadro é o resumo completo.
export async function createRetrospectivePainter(title, blocks, example) {
  await Promise.all([600, 800, 900].map((w) => document.fonts?.load(`${w} 40px Inter`))).catch(() => {});
  const bg = await loadImage(themeBackground());
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1920;
  const ctx = canvas.getContext('2d', { alpha: false });
  const c = readPalette();
  const header = example ? 'RETROSPECTIVA • EXEMPLO' : 'RETROSPECTIVA';

  // Mesmo ajuste de texto da animação de treino: reduz a fonte em vez de achatar.
  const text = (value, x, y, size, weight, color, maxW = 920) => {
    ctx.fillStyle = color;
    fitText(ctx, value, x, y, maxW, size, weight);
  };
  // Clarões e partículas como no treino, para o fundo ter vida.
  const sparkles = (s) => {
    for (let i = 0; i < 60; i += 1) {
      const x = (i * 397) % 1080;
      const y = 1920 - ((i * 571 + s * (60 + (i % 5) * 40)) % 1920);
      ctx.fillStyle = c.accent(0.15 + (i % 4) * 0.1);
      ctx.beginPath();
      ctx.arc(x + Math.sin(s + i) * 18, y, 2 + (i % 3), 0, Math.PI * 2);
      ctx.fill();
    }
  };
  // Confete estourando do ponto (x, y) e caindo: a marca própria da retrospectiva.
  const confetti = (s, x, y, amount) => {
    if (s < 0 || s > 2.2) return;
    const colors = [c.accent(1), c.text(1), c.accent(0.6), c.muted(1)];
    ctx.save();
    ctx.globalAlpha = Math.min(1, (2.2 - s) * 1.6);
    for (let i = 0; i < amount; i += 1) {
      const angle = ((i * i * 73 + i * 41) % 628) / 100;
      const speed = 250 + ((i * i * 31 + i * 137) % 650);
      const px = x + Math.cos(angle) * speed * s;
      const py = y + Math.sin(angle) * speed * s - 260 * s + 620 * s * s;
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(angle + s * (3 + (i % 5)));
      ctx.fillStyle = colors[i % colors.length];
      ctx.fillRect(-9, -5, 18, 10 * Math.abs(Math.cos(s * 6 + i)) + 2);
      ctx.restore();
    }
    ctx.restore();
  };
  const panel = (x, y, w, h) => {
    ctx.fillStyle = c.card(0.92);
    drawRoundedRectCanvas(ctx, x, y, w, h, 40);
    ctx.fill();
    ctx.strokeStyle = c.line();
    ctx.lineWidth = 2;
    ctx.stroke();
  };
  // Entrada em fade subindo; na saída apenas some.
  const scene = (local, length, draw) => {
    const enter = ease(local / 500);
    ctx.save();
    ctx.globalAlpha = enter * (length ? Math.min(1, (length - local) / 250) : 1);
    ctx.translate(0, (1 - enter) * 60);
    draw();
    ctx.restore();
  };

  const summary = () => {
    const h = 230;
    const gap = 28;
    let y = Math.max(400, (1920 - blocks.length * (h + gap)) / 2 + 100);
    text(header, 80, y - 170, 34, 800, c.accent());
    text(title, 80, y - 80, 72, 900, c.text());
    blocks.forEach((b) => {
      panel(80, y, 920, h);
      text(b.label, 128, y + 62, 28, 800, c.muted(), 820);
      text(b.fmt(b.n), 128, y + 144, 76, 900, c.accent(), 820);
      text(b.hint, 128, y + 195, 30, 600, c.muted(), 820);
      y += h + gap;
    });
    text('Axion', 80, Math.min(1850, y + 60), 40, 900, c.accent());
  };

  const draw = (ms) => {
    ctx.globalAlpha = 1;
    ctx.textAlign = 'left';
    ctx.fillStyle = c.bg();
    ctx.fillRect(0, 0, 1080, 1920);
    if (bg) {
      // Zoom lento no fundo.
      const zoom = 1 + 0.08 * Math.min(1, ms / retrospectiveDuration(blocks));
      const k = Math.max(1080 / bg.width, 1920 / bg.height) * (ms >= retrospectiveDuration(blocks) ? 1 : zoom);
      ctx.drawImage(bg, (1080 - bg.width * k) / 2, (1920 - bg.height * k) / 2, bg.width * k, bg.height * k);
    }
    sparkles(ms / 1000);
    // Cada linha entra em sequência, como no treino, com um leve salto.
    const pop = (local, delay, y, render) => {
      const p = ease((local - delay) / 450);
      const bounce = 1 + Math.sin(Math.PI * Math.min(1, Math.max(0, (local - delay) / 450))) * 0.12;
      ctx.save();
      ctx.globalAlpha *= p;
      ctx.translate(540, y);
      ctx.scale((0.7 + 0.3 * p) * bounce, (0.7 + 0.3 * p) * bounce);
      ctx.textAlign = 'center';
      render();
      ctx.restore();
    };
    const rule = (y, p) => {
      ctx.fillStyle = c.accent(0.9);
      ctx.fillRect(540 - 220 * p, y, 440 * p, 6);
    };
    if (ms < INTRO_MS) {
      scene(ms, INTRO_MS, () => {
        pop(ms, 100, 760, () => text(header, 0, 0, 40, 800, c.accent(1)));
        pop(ms, 350, 920, () => text(title, 0, 0, 92, 900, c.text(1)));
        rule(970, ease((ms - 600) / 600));
        pop(ms, 800, 1080, () => text('Bora comemorar!', 0, 0, 56, 800, c.text(1)));
      });
      confetti((ms - 800) / 1000, 540, 900, 90);
      return;
    }
    const i = Math.floor((ms - INTRO_MS) / SCENE_MS);
    if (i < blocks.length) {
      const b = blocks[i];
      const local = ms - INTRO_MS - i * SCENE_MS;
      scene(local, SCENE_MS, () => {
        ctx.textAlign = 'center';
        panel(80, 700, 920, 520);
        pop(local, 0, 820, () => text(b.label, 0, 0, 40, 800, c.muted(1), 840));
        pop(local, 150, 1010, () => text(b.fmt(Math.round(b.n * ease(local / 1200))), 0, 0, 150, 900, c.accent(1), 840));
        rule(1050, ease((local - 500) / 500));
        pop(local, 500, 1140, () => text(b.hint, 0, 0, 38, 600, c.text(1), 840));
        pop(local, 1200, 580, () => text(b.cheer, 0, 0, 76, 900, c.text(1)));
      });
      confetti((local - 1200) / 1000, 540, 640, b.label === 'RECORDES' ? 130 : 60);
      return;
    }
    const local = ms - INTRO_MS - blocks.length * SCENE_MS;
    scene(local, 0, summary);
    confetti(local / 1000 - 0.2, 540, 500, 150);
  };

  return { canvas, draw, duration: retrospectiveDuration(blocks) };
}

// Trilha alegre: batida leve, arpejos maiores, palmas nas comemorações e fanfarra no final.
export async function renderRetrospectiveAudio(blocks) {
  const Ctx = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  if (!Ctx) return null;
  const rate = 48000;
  const total = retrospectiveDuration(blocks) / 1000;
  const ctx = new Ctx(1, Math.round(total * rate), rate);
  const master = ctx.createDynamicsCompressor();
  master.connect(ctx.destination);

  const tone = (at, freq, dur, peak, type = 'triangle', slideTo = 0) => {
    if (at >= total) return;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, at);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, at + dur);
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(peak, at + 0.008);
    g.gain.exponentialRampToValueAtTime(0.001, at + dur);
    o.connect(g).connect(master);
    o.start(at);
    o.stop(at + dur);
  };
  const noise = ctx.createBuffer(1, rate / 10, rate);
  const data = noise.getChannelData(0);
  for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
  const hit = (at, peak, freq) => {
    if (at >= total) return;
    const src = ctx.createBufferSource();
    const filter = ctx.createBiquadFilter();
    const g = ctx.createGain();
    src.buffer = noise;
    filter.type = 'highpass';
    filter.frequency.value = freq;
    g.gain.setValueAtTime(peak, at);
    g.gain.exponentialRampToValueAtTime(0.001, at + 0.09);
    src.connect(filter).connect(g).connect(master);
    src.start(at);
  };
  const clap = (at) => [0, 0.018, 0.036].forEach((d) => hit(at + d, 0.28, 1200));

  const beat = 0.44;
  const chords = [[523.25, 659.25, 783.99], [392, 493.88, 587.33], [440, 523.25, 659.25], [349.23, 440, 523.25]];
  const end = (INTRO_MS + blocks.length * SCENE_MS) / 1000;
  for (let n = 0; n * beat < end; n += 1) {
    const at = n * beat;
    const chord = chords[Math.floor(n / 4) % chords.length];
    tone(at, 140, 0.18, 0.4, 'sine', 50);
    hit(at + beat / 2, 0.08, 6000);
    tone(at, chord[0] / 4, 0.3, 0.2);
    [0, 1, 2, 1].forEach((k, j) => tone(at + (j * beat) / 4, chord[k] * (j === 3 ? 2 : 1), 0.16, 0.09));
  }
  // "Plim" de conquista junto com o confete de cada cena.
  blocks.forEach((_, i) => {
    const at = (INTRO_MS + i * SCENE_MS) / 1000 + 1.2;
    clap(at);
    [783.99, 1046.5, 1318.51].forEach((f, j) => tone(at + j * 0.07, f, 0.35, 0.18));
  });
  clap(0.8);
  [523.25, 523.25, 523.25, 783.99].forEach((f, i) => tone(end + 0.2 + [0, 0.14, 0.28, 0.46][i], f, i === 3 ? 1.4 : 0.13, 0.28, 'square'));
  [523.25, 659.25, 783.99, 1046.5].forEach((f) => tone(end + 0.66, f, 2.6, 0.12));
  [0.66, 1.1, 1.54, 1.76].forEach((d) => clap(end + d));
  return ctx.startRendering();
}
