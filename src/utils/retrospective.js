// Retrospectiva mensal: cálculos e desenho do cartão em imagem.
import { drawRoundedRectCanvas, readPalette } from './workoutShareCanvas.js';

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
    label: 'TREINOS', n: d.workouts, fmt: String,
    hint: hm(d.trainMinutes) + (d.diff === null ? '' : ' • ' + (d.diff > 0 ? '+' : '') + d.diff + ' que no mês anterior')
  },
  show.workouts && d.volumeKg > 0 && { label: 'VOLUME TOTAL', n: d.volumeKg, fmt: (v) => num(v) + ' kg', hint: 'Soma de todos os treinos' },
  show.prs && d.prs > 0 && { label: 'RECORDES', n: d.prs, fmt: (v) => v + (v === 1 ? ' PR' : ' PRs'), hint: 'Marcas superadas no mês' },
  show.sleep && d.sleepNights > 0 && { label: 'SONO MÉDIO', n: d.sleepMinutes, fmt: hm, hint: d.sleepNights + (d.sleepNights === 1 ? ' noite registrada' : ' noites registradas') },
  show.study && d.studyMinutes > 0 && { label: 'ESTUDOS', n: d.studyMinutes, fmt: hm, hint: 'Tempo de foco no mês' }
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

  const text = (value, x, y, size, weight, color, maxW = 920) => {
    ctx.font = `${weight} ${size}px ${FONT}`;
    ctx.fillStyle = color;
    ctx.fillText(value, x, y, maxW);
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
    if (ms < INTRO_MS) {
      scene(ms, INTRO_MS, () => {
        ctx.textAlign = 'center';
        text(header, 540, 830, 40, 800, c.accent());
        text(title, 540, 950, 92, 900, c.text());
        text('Seu mês em números', 540, 1040, 42, 600, c.muted());
      });
      return;
    }
    const i = Math.floor((ms - INTRO_MS) / SCENE_MS);
    if (i < blocks.length) {
      const b = blocks[i];
      const local = ms - INTRO_MS - i * SCENE_MS;
      scene(local, SCENE_MS, () => {
        ctx.textAlign = 'center';
        panel(80, 700, 920, 520);
        text(b.label, 540, 820, 40, 800, c.muted(), 840);
        text(b.fmt(Math.round(b.n * ease(local / 1300))), 540, 1010, 150, 900, c.accent(), 840);
        text(b.hint, 540, 1120, 38, 600, c.text(), 840);
      });
      return;
    }
    scene(ms - INTRO_MS - blocks.length * SCENE_MS, 0, summary);
  };

  return { canvas, draw, duration: retrospectiveDuration(blocks) };
}

// Um sopro de notas a cada troca de cena e um acorde no resumo.
export async function renderRetrospectiveAudio(blocks) {
  const Ctx = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  if (!Ctx) return null;
  const rate = 48000;
  const ctx = new Ctx(1, Math.round((retrospectiveDuration(blocks) / 1000) * rate), rate);
  const tone = (at, freq, dur, peak) => {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.frequency.value = freq;
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(peak, at + 0.02);
    g.gain.exponentialRampToValueAtTime(0.001, at + dur);
    o.connect(g).connect(ctx.destination);
    o.start(at);
    o.stop(at + dur);
  };
  const scale = [523.25, 587.33, 659.25, 783.99, 880, 1046.5];
  tone(0.15, 392, 1.2, 0.25);
  blocks.forEach((_, i) => {
    const at = (INTRO_MS + i * SCENE_MS) / 1000 + 0.1;
    tone(at, scale[i], 0.7, 0.25);
    tone(at + 0.12, scale[i] * 2, 0.5, 0.1);
  });
  const end = (INTRO_MS + blocks.length * SCENE_MS) / 1000 + 0.1;
  [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(end + i * 0.08, f, 2.6, 0.14));
  return ctx.startRendering();
}
