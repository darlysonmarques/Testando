import { formatDurationSummary } from './formatters.js';

export const drawRoundedRectCanvas = (ctx, x, y, w, h, r) => {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
};

// Duração total do clipe: a animação termina antes, e o último trecho fica parado para leitura.
export const SHARE_ANIM_MS = 14000;
export const SHARE_HOLD_MS = 1000;

// Roteiro em 11 unidades, esticado para caber em SHARE_ANIM_MS.
const STORY_LEN = 11;
const FONT = 'system-ui, -apple-system, sans-serif';
const clamp = (t) => Math.max(0, Math.min(1, t));
const ease = (t) => 1 - Math.pow(1 - clamp(t), 3);

// Cores do tema selecionado no app (variáveis --c-* em "R G B"); sem tema, as originais.
const readPalette = () => {
  const css = typeof document !== 'undefined' ? getComputedStyle(document.documentElement) : null;
  // O Crimson pinta fundos por seletor no CSS, não por variável: repete aqui as cores dele.
  const crimson = typeof document !== 'undefined' && document.documentElement.getAttribute('data-theme') === 'crimson';
  const pick = (name, fallback) => {
    const rgb = css?.getPropertyValue('--c-' + name).trim() || fallback;
    return (a = 1) => `rgba(${rgb.split(/\s+/).join(',')},${a})`;
  };
  return {
    accent: pick('emerald-400', '52 211 153'),
    bg: pick('zinc-950', crimson ? '7 2 3' : '9 9 11'),
    card: pick('zinc-900', crimson ? '18 5 7' : '24 24 27'),
    line: pick('zinc-800', '39 39 42'),
    muted: pick('zinc-400', '161 161 170'),
    text: pick('zinc-100', '244 244 245')
  };
};

// Escreve sem cortar o texto: quebra em até maxLines e reduz a fonte até caber.
const fitText = (ctx, text, x, y, maxW, size, weight, maxLines = 1) => {
  let lines;
  let px = size;
  for (;;) {
    ctx.font = `${weight} ${px}px ${FONT}`;
    lines = [''];
    String(text || '').split(/\s+/).forEach((word) => {
      const last = lines[lines.length - 1];
      const next = last ? last + ' ' + word : word;
      if (ctx.measureText(next).width <= maxW || !last) lines[lines.length - 1] = next;
      else lines.push(word);
    });
    if (px <= 16 || (lines.length <= maxLines && lines.every((l) => ctx.measureText(l).width <= maxW))) break;
    px -= 2;
  }
  lines.forEach((l, i) => ctx.fillText(l, x, y + i * px * 1.12, maxW));
  return (lines.length - 1) * px * 1.12;
};

// Os clarões são suaves: desenhados pequenos e ampliados, ficam iguais e custam bem menos.
let glowLayer = null;
const drawBackground = (ctx, width, height, t, c) => {
  glowLayer = glowLayer || document.createElement('canvas');
  glowLayer.width = width / 4;
  glowLayer.height = height / 4;
  const g2 = glowLayer.getContext('2d');
  g2.scale(0.25, 0.25);
  g2.fillStyle = c.bg(1);
  g2.fillRect(0, 0, width, height);
  [[0.85 - t * 0.012, 0.16, 0.24], [0.1 + t * 0.014, 0.86, 0.16]].forEach(([gx, gy, a]) => {
    const g = g2.createRadialGradient(width * gx, height * gy, 0, width * gx, height * gy, 760);
    g.addColorStop(0, c.accent(a));
    g.addColorStop(1, c.accent(0));
    g2.fillStyle = g;
    g2.fillRect(0, 0, width, height);
  });
  ctx.drawImage(glowLayer, 0, 0, width, height);
};

/**
 * Desenha um quadro do resumo. progress vai de 0 a 1 em quatro cenas:
 * abertura, números, exercícios e fechamento. Em 1 fica o resumo completo (usado na imagem).
 */
export const drawWorkoutShareFrame = (ctx, width, height, log, progress = 1) => {
  const t = clamp(Number(progress)) * STORY_LEN;
  const c = readPalette();
  const done = (log.exerciseSummaries || []).filter((ex) => ex && ex.wasDone);
  const rows = done.slice(0, 8);
  const extra = done.length - rows.length;
  const seconds = Math.max(0, Number(log.elapsedSeconds) || 0);
  const volume = Math.max(0, Number(log.totalVolumeKg) || 0);
  const prs = Math.max(0, Number(log.prsCount) || 0);
  const name = log.routineName || 'Treino';
  const mid = width / 2;

  ctx.save();
  ctx.textBaseline = 'alphabetic';
  // Fundo vivo: dois clarões que se movem devagar e partículas subindo.
  drawBackground(ctx, width, height, t, c);
  for (let i = 0; i < 70; i += 1) {
    const x = (i * 397) % width;
    const y = height - ((i * 571 + t * (18 + (i % 5) * 14)) % height);
    ctx.fillStyle = c.accent(0.12 + (i % 4) * 0.08);
    ctx.beginPath();
    ctx.arc(x + Math.sin(t + i) * 14, y, 1.5 + (i % 3), 0, Math.PI * 2);
    ctx.fill();
  }

  // Cada cena entra subindo e sai sumindo.
  const scene = (start, end, draw) => {
    if (t < start || t >= end) return;
    ctx.save();
    ctx.globalAlpha = end > 100 ? 1 : 1 - ease((t - (end - 0.45)) / 0.45);
    draw(t - start);
    ctx.restore();
  };
  const enter = (local, delay, draw, dx = 0, dy = 40) => {
    const p = ease((local - delay) / 0.7);
    ctx.save();
    ctx.globalAlpha *= p;
    ctx.translate((1 - p) * dx, (1 - p) * dy);
    draw(p);
    ctx.restore();
  };
  const write = (text, x, y, size, weight, color, align = 'center', maxW = width - 160, lines = 1) => {
    ctx.textAlign = align;
    ctx.fillStyle = color;
    return fitText(ctx, text, x, y, maxW, size, weight, lines);
  };
  const rule = (y, p) => {
    ctx.fillStyle = c.accent(0.9);
    ctx.fillRect(mid - 220 * p, y, 440 * p, 4);
  };
  const box = (x, y, w, h) => {
    drawRoundedRectCanvas(ctx, x, y, w, h, 36);
    ctx.fillStyle = c.card(0.82);
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = c.accent(0.35);
    ctx.stroke();
  };

  // Número em colunas fixas: os algarismos mudam sem o texto tremer nem mudar de tamanho.
  const writeNumber = (value, y, size, color) => {
    ctx.font = `900 ${size}px ${FONT}`;
    ctx.fillStyle = color;
    ctx.textAlign = 'center';
    const digit = Math.max(...'0123456789'.split('').map((d) => ctx.measureText(d).width));
    const chars = value.split('');
    const widths = chars.map((ch) => (/\d/.test(ch) ? digit : ctx.measureText(ch).width));
    const full = widths.reduce((a, b) => a + b, 0);
    const scale = Math.min(1, (width - 160) / full);
    ctx.save();
    ctx.translate(mid, y);
    ctx.scale(scale, scale);
    let x = -full / 2;
    chars.forEach((ch, i) => {
      ctx.fillText(ch, x + widths[i] / 2, 0);
      x += widths[i];
    });
    ctx.restore();
  };

  // 1. Abertura
  scene(0, 2.4, (l) => {
    enter(l, 0.1, (p) => {
      ctx.translate(mid, 640);
      ctx.scale(0.8 + 0.2 * p, 0.8 + 0.2 * p);
      write('AXION', 0, 0, 64, 900, c.accent(1));
    }, 0, 0);
    enter(l, 0.45, () => write(name.toUpperCase(), mid, 940, 170, 900, c.text(1), 'center', width - 140, 3));
    enter(l, 0.8, (p) => rule(1240, p), 0, 0);
    enter(l, 1.0, () => write(`TREINO #${log.workoutNumber || 1}`, mid, 1320, 40, 700, c.muted(1)));
  });

  // 2. Números contando
  scene(2.4, 5.6, (l) => {
    const count = ease((l - 0.25) / 1.7);
    // Começa já com a mesma quantidade de algarismos do valor final.
    const from = volume >= 1 ? 10 ** (String(Math.floor(volume)).length - 1) : 0;
    const shown = count >= 1 ? volume : Math.floor(from + (volume - from) * count);
    enter(l, 0, () => write('Volume total', mid, 600, 44, 600, c.muted(1)));
    enter(l, 0.15, () => writeNumber(shown.toLocaleString('pt-BR'), 850, 250, c.accent(1)));
    enter(l, 0.3, (p) => {
      write('kg', mid, 940, 52, 700, c.text(1));
      rule(1010, p);
    });
    [['Duração', formatDurationSummary(seconds)], ['Recordes', String(prs)]].forEach(([label, value], i) => {
      enter(l, 0.6 + i * 0.2, () => {
        const x = 80 + i * 470;
        box(x, 1110, 450, 240);
        write(label, x + 225, 1190, 36, 600, c.muted(1));
        write(value, x + 225, 1285, 66, 800, c.text(1), 'center', 400);
      });
    });
  });

  // 3. Exercícios entrando pela lateral
  const list = (local, top, step, delay, gap) => {
    rows.forEach((ex, i) => {
      enter(local, delay + i * gap, () => {
        const y = top + i * step;
        const h = step - 16;
        box(80, y, width - 160, h);
        const base = y + h / 2 + 12;
        write(`${ex.setsCount || 1}×`, 112, base, 36, 900, c.accent(1), 'left', 70);
        const more = String(ex.name || '').length > 22;
        write(ex.name || 'Exercício', 196, more ? base - 17 : base, 36, 700, c.text(1), 'left', 440, 2);
        write(ex.bestSetLabel || '', width - 112, base, 34, 700, c.muted(1), 'right', 300);
      }, 160, 0);
    });
    if (extra > 0) enter(local, delay + rows.length * gap, () => write(`+ ${extra} exercício(s)`, mid, top + rows.length * step + 36, 32, 600, c.muted(1)));
  };

  scene(5.6, 8.6, (l) => {
    const step = 128;
    const top = 960 - (rows.length * step) / 2;
    enter(l, 0, () => write('Exercícios', 80, top - 56, 64, 900, c.text(1), 'left'));
    list(l, top, step, 0.15, 0.18);
  });

  // 4. Fechamento com o resumo completo
  scene(8.6, 999, (l) => {
    const step = 108;
    const top = 960 - (620 + rows.length * step) / 2;
    enter(l, 0, () => write('AXION', mid, top, 40, 900, c.accent(1)));
    enter(l, 0.1, () => write(name, mid, top + 130, 110, 900, c.text(1), 'center', width - 160, 1));
    enter(l, 0.2, (p) => {
      write('Treino concluído', mid, top + 200, 44, 700, c.accent(1));
      rule(top + 232, p);
    });
    [['Volume', `${volume.toLocaleString('pt-BR')} kg`], ['Duração', formatDurationSummary(seconds)], ['Recordes', String(prs)]].forEach(([label, value], i) => {
      enter(l, 0.3 + i * 0.1, () => {
        const x = 80 + i * 314;
        box(x, top + 290, 292, 170);
        write(label, x + 146, top + 350, 30, 600, c.muted(1));
        write(value, x + 146, top + 420, 46, 800, i === 0 ? c.accent(1) : c.text(1), 'center', 256);
      });
    });
    list(l, top + 500, step, 0.45, 0.12);
    enter(l, 0.9, () => write(`Treino #${log.workoutNumber || 1}  •  ${log.dateLabel || ''}`, mid, top + 590 + rows.length * step, 28, 500, c.muted(1)));
  });

  ctx.restore();
};
