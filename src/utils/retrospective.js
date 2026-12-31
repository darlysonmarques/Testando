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

const calendarOf = (key, trained) => {
  const [y, m] = key.split('-').map(Number);
  const best = Object.keys(trained).reduce((a, d) => (trained[d].vol > (trained[a]?.vol || 0) ? d : a), 0);
  return { first: new Date(y, m - 1, 1).getDay(), days: new Date(y, m, 0).getDate(), trained, best: Number(best) };
};

export function buildRetrospective(state, key) {
  const [y, m] = key.split('-').map(Number);
  const logs = inMonth(state?.workoutLogs, key);
  const before = inMonth(state?.workoutLogs, monthKey(-1, new Date(y, m - 1, 1)));
  const sleep = inMonth(state?.sleepTracker?.logs, key);
  const studyMinutes = sum(inMonth(state?.studies?.sessions, key), 'minutes') +
    Object.entries(state?.studies?.dailyRollups || {})
      .filter(([day]) => day.startsWith(key))
      .reduce((a, [, r]) => a + (Number(r?.minutes) || 0), 0);
  const trained = {};
  logs.forEach((l) => {
    const day = Number(String(l.dateKey).slice(8, 10));
    const t = trained[day] || (trained[day] = { n: 0, vol: 0 });
    t.n += 1;
    t.vol += Number(l.totalVolumeKg) || 0;
  });
  return {
    cal: calendarOf(key, trained),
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

export const exampleData = (key) => ({
  ...EXAMPLE,
  cal: calendarOf(key, Object.fromEntries([1, 2, 4, 6, 8, 9, 11, 13, 15, 16, 18, 20, 22, 23, 25, 27].map((d) => [d, { n: 1, vol: d === 18 ? 6200 : 4000 }])))
});

const hm = (min) => Math.floor(min / 60) + 'h ' + String(min % 60).padStart(2, '0') + 'min';
const num = (n) => n.toLocaleString('pt-BR');

// Blocos sem dados ficam de fora.
export const retrospectiveBlocks = (d, show) => [
  show.workouts && d.workouts > 0 && {
    label: 'TREINOS', cal: d.cal, n: d.workouts, fmt: String,
    hint: hm(d.trainMinutes) + (d.diff === null ? '' : ' • ' + (d.diff > 0 ? '+' : '') + d.diff + ' que no mês anterior')
  },
  show.workouts && d.volumeKg > 0 && { label: 'VOLUME TOTAL', n: d.volumeKg, fmt: (v) => num(v) + ' kg', hint: 'Soma de todos os treinos' },
  show.prs && d.prs > 0 && { label: 'RECORDES', n: d.prs, fmt: (v) => v + (v === 1 ? ' PR' : ' PRs'), hint: 'Marcas superadas no mês' },
  show.sleep && d.sleepNights > 0 && { label: 'SONO MÉDIO', n: d.sleepMinutes, fmt: hm, hint: d.sleepNights + (d.sleepNights === 1 ? ' noite registrada' : ' noites registradas') },
  show.study && d.studyMinutes > 0 && { label: 'ESTUDOS', n: d.studyMinutes, fmt: hm, hint: 'Tempo de foco no mês' }
].filter(Boolean);

const INTRO_MS = 2800;
const CAL_MS = 5000;
const SCENE_MS = 3500;
const FINAL_MS = 3500;
// Mesmo relógio da animação de treino (11 unidades em 14 s).
const UNIT_MS = 14000 / 11;
const sceneMs = (b) => (b.cal ? CAL_MS : SCENE_MS);
const scenesEnd = (blocks) => blocks.reduce((a, b) => a + sceneMs(b), INTRO_MS);
export const retrospectiveDuration = (blocks) => scenesEnd(blocks) + FINAL_MS;

const clamp = (t) => Math.max(0, Math.min(1, t));
const ease = (t) => 1 - Math.pow(1 - clamp(t), 3);

// Devolve a função que desenha o quadro no instante `ms`; o último quadro é o resumo completo.
export async function createRetrospectivePainter(title, blocks, example) {
  await Promise.all([600, 700, 800, 900].map((w) => document.fonts?.load(`${w} 40px Inter`))).catch(() => {});
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1920;
  const ctx = canvas.getContext('2d', { alpha: false });
  const c = readPalette();
  const header = example ? 'RETROSPECTIVA • EXEMPLO' : 'RETROSPECTIVA';
  const calBlock = blocks.find((b) => b.cal);

  const write = (value, x, y, size, weight, color, maxW = 920, align = 'center') => {
    ctx.textAlign = align;
    ctx.fillStyle = color;
    fitText(ctx, value, x, y, maxW, size, weight);
  };
  // Algarismos em colunas fixas, para o número contar sem tremer.
  const writeNumber = (value, y, size, color) => {
    ctx.font = `900 ${size}px ${FONT}`;
    ctx.fillStyle = color;
    ctx.textAlign = 'center';
    const digit = Math.max(...'0123456789'.split('').map((d) => ctx.measureText(d).width));
    const chars = value.split('');
    const widths = chars.map((ch) => (/\d/.test(ch) ? digit : ctx.measureText(ch).width));
    const full = widths.reduce((a, b) => a + b, 0);
    const k = Math.min(1, 840 / full);
    ctx.save();
    ctx.translate(540, y);
    ctx.scale(k, k);
    let x = -full / 2;
    chars.forEach((ch, i) => {
      ctx.fillText(ch, x + widths[i] / 2, 0);
      x += widths[i];
    });
    ctx.restore();
  };
  const box = (x, y, w, h) => {
    drawRoundedRectCanvas(ctx, x, y, w, h, 36);
    ctx.fillStyle = c.card(0.82);
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = c.accent(0.35);
    ctx.stroke();
  };
  const rule = (y, p) => {
    ctx.fillStyle = c.accent(0.9);
    ctx.fillRect(540 - 220 * p, y, 440 * p, 4);
  };
  const enter = (local, delay, render) => {
    const p = ease((local - delay) / 0.7);
    ctx.save();
    ctx.globalAlpha *= p;
    ctx.translate(0, (1 - p) * 40);
    render(p);
    ctx.restore();
  };

  // Calendário do mês: `lit` é até que dia já acendeu (fracionário para o acender suave).
  const calendar = (cal, top, rowH, lit) => {
    const colW = 128;
    const left = 540 - colW * 3.5;
    const size = rowH - 12;
    const rows = Math.ceil((cal.first + cal.days) / 7);
    box(60, top, 960, rows * rowH + 90);
    'DSTQQSS'.split('').forEach((l, i) => write(l, left + colW * (i + 0.5), top + 55, 30, 800, c.muted()));
    for (let d = 1; d <= cal.days; d += 1) {
      const pos = cal.first + d - 1;
      const x = left + colW * ((pos % 7) + 0.5);
      const y = top + 80 + Math.floor(pos / 7) * rowH;
      const p = cal.trained[d] ? ease(lit - d + 1) : 0;
      const best = d === cal.best && p > 0;
      drawRoundedRectCanvas(ctx, x - 52, y, 104, size, 22);
      ctx.fillStyle = c.line();
      ctx.fill();
      if (p > 0) {
        ctx.save();
        ctx.globalAlpha *= p;
        if (best) {
          ctx.shadowColor = c.accent(1);
          ctx.shadowBlur = 45;
        }
        ctx.fillStyle = c.accent(best ? 1 : 0.75);
        ctx.fill();
        ctx.restore();
      }
      if (best) {
        ctx.lineWidth = 5;
        ctx.strokeStyle = c.text(p);
        ctx.stroke();
      }
      write(String(d), x, y + size / 2 + 11, 30, 800, p > 0.5 ? c.bg() : c.muted());
    }
    return top + rows * rowH + 90;
  };

  const calendarScene = (b, l, length) => {
    const lit = clamp((l - 0.5) / (length - 1.8)) * b.cal.days;
    const count = Object.entries(b.cal.trained).reduce((a, [d, t]) => a + (Number(d) <= lit ? t.n : 0), 0);
    enter(l, 0, () => write('Seu mês acendendo', 540, 330, 64, 900, c.text()));
    enter(l, 0.1, () => writeNumber(String(count), 590, 210, c.accent()));
    enter(l, 0.2, () => write(b.n === 1 ? 'treino' : 'treinos', 540, 670, 44, 700, c.muted()));
    enter(l, 0.3, () => {
      const bottom = calendar(b.cal, 740, 112, lit);
      write(b.hint, 540, bottom + 75, 36, 600, c.text());
      if (b.cal.best && lit >= b.cal.best) write('✦ Melhor dia: ' + b.cal.best + ' • ' + num(Math.round(b.cal.trained[b.cal.best].vol)) + ' kg', 540, bottom + 145, 38, 800, c.accent());
    });
  };

  const numberScene = (b, l) => {
    const count = ease((l - 0.25) / 1.6);
    const from = b.n >= 1 ? 10 ** (String(Math.floor(b.n)).length - 1) : 0;
    const shown = count >= 1 ? b.n : Math.floor(from + (b.n - from) * count);
    enter(l, 0, () => write(b.label, 540, 700, 44, 600, c.muted()));
    enter(l, 0.15, () => writeNumber(b.fmt(shown), 950, 210, c.accent()));
    enter(l, 0.3, (p) => rule(1040, p));
    enter(l, 0.6, () => {
      box(80, 1130, 920, 180);
      write(b.hint, 540, 1233, 40, 700, c.text(), 840);
    });
  };

  const summary = (l) => {
    const cal = calBlock?.cal;
    const rows = Math.ceil(blocks.length / 2);
    const calH = cal ? Math.ceil((cal.first + cal.days) / 7) * 76 + 90 : 0;
    const height = 200 + (cal ? calH + 30 : 0) + rows * 224;
    let y = (1920 - height) / 2;
    enter(l, 0, () => {
      write(header, 540, y + 40, 34, 800, c.accent());
      write(title, 540, y + 130, 72, 900, c.text());
    });
    y += 200;
    if (cal) {
      enter(l, 0.15, () => calendar(cal, y, 76, cal.days));
      y += calH + 30;
    }
    blocks.forEach((b, i) => {
      const alone = i === blocks.length - 1 && i % 2 === 0;
      const x = alone ? 60 : 60 + (i % 2) * 492;
      const w = alone ? 960 : 468;
      const by = y + Math.floor(i / 2) * 224;
      enter(l, 0.3 + i * 0.1, () => {
        box(x, by, w, 200);
        write(b.label, x + w / 2, by + 68, 30, 600, c.muted(), w - 40);
        write(b.fmt(b.n), x + w / 2, by + 150, 60, 800, c.accent(), w - 40);
      });
    });
    enter(l, 0.9, () => write('Axion', 540, y + rows * 224 + 60, 40, 900, c.accent()));
  };

  const draw = (ms) => {
    const t = ms / UNIT_MS;
    ctx.globalAlpha = 1;
    ctx.fillStyle = c.bg();
    ctx.fillRect(0, 0, 1080, 1920);
    // Mesmo fundo da animação de treino: dois clarões lentos e partículas subindo.
    [[0.85 - t * 0.006, 0.16, 0.24], [0.1 + t * 0.007, 0.86, 0.16]].forEach(([gx, gy, a]) => {
      const g = ctx.createRadialGradient(1080 * gx, 1920 * gy, 0, 1080 * gx, 1920 * gy, 760);
      g.addColorStop(0, c.accent(a));
      g.addColorStop(1, c.accent(0));
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 1080, 1920);
    });
    for (let i = 0; i < 70; i += 1) {
      const x = (i * 397) % 1080;
      const y = 1920 - ((i * 571 + t * (18 + (i % 5) * 14)) % 1920);
      ctx.fillStyle = c.accent(0.12 + (i % 4) * 0.08);
      ctx.beginPath();
      ctx.arc(x + Math.sin(t + i) * 14, y, 1.5 + (i % 3), 0, Math.PI * 2);
      ctx.fill();
    }
    // Cada cena entra subindo e sai sumindo.
    const scene = (start, length, render) => {
      ctx.save();
      ctx.globalAlpha = length ? 1 - ease(((ms - start) / UNIT_MS - (length / UNIT_MS - 0.45)) / 0.45) : 1;
      render((ms - start) / UNIT_MS, length / UNIT_MS);
      ctx.restore();
    };
    if (ms < INTRO_MS) {
      scene(0, INTRO_MS, (l) => {
        enter(l, 0.1, () => write('AXION', 540, 640, 64, 900, c.accent()));
        enter(l, 0.45, () => write(title, 540, 940, 100, 900, c.text()));
        enter(l, 0.8, (p) => rule(1010, p));
        enter(l, 1.0, () => write(header, 540, 1100, 40, 700, c.muted()));
      });
      return;
    }
    let start = INTRO_MS;
    for (const b of blocks) {
      if (ms < start + sceneMs(b)) {
        scene(start, sceneMs(b), (l, length) => (b.cal ? calendarScene(b, l, length) : numberScene(b, l)));
        return;
      }
      start += sceneMs(b);
    }
    scene(start, 0, summary);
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
  const end = scenesEnd(blocks) / 1000;
  for (let n = 0; n * beat < end; n += 1) {
    const at = n * beat;
    const chord = chords[Math.floor(n / 4) % chords.length];
    tone(at, 140, 0.18, 0.4, 'sine', 50);
    hit(at + beat / 2, 0.08, 6000);
    tone(at, chord[0] / 4, 0.3, 0.2);
    [0, 1, 2, 1].forEach((k, j) => tone(at + (j * beat) / 4, chord[k] * (j === 3 ? 2 : 1), 0.16, 0.09));
  }
  // "Plim" de conquista quando o número de cada cena se completa.
  let sceneStart = INTRO_MS / 1000;
  blocks.forEach((b) => {
    const at = sceneStart + (b.cal ? 3.7 : 2);
    sceneStart += sceneMs(b) / 1000;
    clap(at);
    [783.99, 1046.5, 1318.51].forEach((f, j) => tone(at + j * 0.07, f, 0.35, 0.18));
  });
  clap(0.8);
  [523.25, 523.25, 523.25, 783.99].forEach((f, i) => tone(end + 0.2 + [0, 0.14, 0.28, 0.46][i], f, i === 3 ? 1.4 : 0.13, 0.28, 'square'));
  [523.25, 659.25, 783.99, 1046.5].forEach((f) => tone(end + 0.66, f, 2.6, 0.12));
  [0.66, 1.1, 1.54, 1.76].forEach((d) => clap(end + d));
  return ctx.startRendering();
}
