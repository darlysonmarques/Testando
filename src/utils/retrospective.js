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
  // Mês em andamento é comparado com o mesmo período do anterior.
  const now = new Date();
  const partial = key === monthKey(0, now) && now.getDate() < new Date(y, m, 0).getDate();
  const before = inMonth(state?.workoutLogs, monthKey(-1, new Date(y, m - 1, 1)))
    .filter((l) => !partial || Number(String(l.dateKey).slice(8, 10)) <= now.getDate());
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
  const tally = (list) => list.reduce((map, [name, sets]) => {
    const t = map.get(name) || { name, times: 0, sets: 0 };
    t.times += 1;
    t.sets += sets;
    return map.set(name, t);
  }, new Map());
  const rank = (map) => [...map.values()].sort((a, b) => b.times - a.times || b.sets - a.sets);
  const exercises = rank(tally(logs.flatMap((l) => (l.exerciseSummaries || []).filter((e) => e?.wasDone && e.name).map((e) => [e.name, Number(e.setsCount) || 1]))));
  const routines = rank(tally(logs.filter((l) => l.routineName).map((l) => [l.routineName, 0])));
  return {
    exercises: exercises.slice(0, 3),
    routine: routines[0] || null,
    previous: before.length ? { workouts: before.length, volumeKg: Math.round(sum(before, 'totalVolumeKg')) } : null,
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
  exercises: [{ name: 'Supino reto', times: 8, sets: 24 }, { name: 'Agachamento livre', times: 7, sets: 21 }, { name: 'Puxada alta', times: 6, sets: 18 }],
  routine: { name: 'Peito e tríceps', times: 6 },
  previous: { workouts: 13, volumeKg: 59200 },
  cal: calendarOf(key, Object.fromEntries([1, 2, 4, 6, 8, 9, 11, 13, 15, 16, 18, 20, 22, 23, 25, 27].map((d) => [d, { n: 1, vol: d === 18 ? 6200 : 4000 }])))
});

const hm = (min) => Math.floor(min / 60) + 'h ' + String(min % 60).padStart(2, '0') + 'min';
const num = (n) => n.toLocaleString('pt-BR');

const WEEKDAYS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
const plural = (n, one, many) => n + ' ' + (n === 1 ? one : many);
// Cena extra: não entra na grade do resumo final.
const extra = (label, text, data) => ({ label, extra: true, n: 0, fmt: () => text, ms: 3500, ...data });

const rhythm = (cal) => {
  const days = Object.keys(cal.trained).map(Number).sort((a, b) => a - b);
  if (!days.length) return null;
  const week = [0, 0, 0, 0, 0, 0, 0];
  let best = 0;
  let run = 0;
  days.forEach((d, i) => {
    week[(cal.first + d - 1) % 7] += cal.trained[d].n;
    run = i && days[i - 1] === d - 1 ? run + 1 : 1;
    best = Math.max(best, run);
  });
  const top = WEEKDAYS.filter((_, i) => week[i] === Math.max(...week));
  const day = top.length > 2 ? 'Sem dia fixo' : top.join(' e ');
  const sub = top.length > 2 ? 'seus treinos se espalharam pela semana' : top.length === 2 ? 'foram os dias em que você mais treinou' : 'foi o dia em que você mais treinou';
  return extra('SEU RITMO', day, { big: day, sub, note: 'Maior sequência: ' + plural(best, 'dia', 'dias seguidos') });
};

const weight = (kg) => {
  if (kg < 1000) return null;
  const [unit, one, many] = kg >= 6000 ? [6000, 'elefante', 'elefantes'] : [1000, 'carro popular', 'carros populares'];
  const text = plural(Math.round(kg / unit), one, many);
  return extra('PESO EM PERSPECTIVA', text, { big: text, sub: 'é quanto você levantou, somando ' + num(kg) + ' kg', note: 'Considerando ' + num(unit) + ' kg cada' });
};

// Blocos sem dados ficam de fora.
export const retrospectiveBlocks = (d, show) => [
  show.workouts && d.workouts > 0 && {
    label: 'TREINOS', cal: d.cal, n: d.workouts, fmt: String,
    hint: hm(d.trainMinutes) + ' de treino' + (d.diff === null ? '' : ' • ' + (d.diff > 0 ? '+' : '') + d.diff + ' que no mês anterior')
  },
  show.workouts && d.volumeKg > 0 && { label: 'VOLUME TOTAL', n: d.volumeKg, fmt: (v) => num(v) + ' kg', hint: 'Soma de todos os treinos' },
  show.weight && weight(d.volumeKg),
  show.compare && d.previous && d.workouts > 0 && extra('MÊS A MÊS', 'Comparado ao mês anterior', {
    bars: [['Treinos', d.previous.workouts, d.workouts, ''], ['Volume', d.previous.volumeKg, d.volumeKg, ' kg']], ms: 4000
  }),
  show.rhythm && rhythm(d.cal),
  show.top && !(show.podium && d.exercises.length === 3) && d.exercises.length > 0 && extra('EXERCÍCIO DO MÊS', d.exercises[0].name, {
    big: d.exercises[0].name, sub: 'presente em ' + plural(d.exercises[0].times, 'treino', 'treinos'), note: plural(d.exercises[0].sets, 'série', 'séries') + ' no mês'
  }),
  show.podium && d.exercises.length === 3 && extra('SEU PÓDIO', d.exercises.map((e) => e.name).join(', '), { podium: d.exercises, ms: 4000 }),
  show.routine && d.routine && extra('TREINO FAVORITO', d.routine.name, { big: d.routine.name, sub: 'repetido ' + plural(d.routine.times, 'vez', 'vezes') }),
  show.prs && d.prs > 0 && { label: 'RECORDES', n: d.prs, fmt: (v) => v + (v === 1 ? ' PR' : ' PRs'), hint: 'Marcas superadas no mês' },
  show.sleep && d.sleepNights > 0 && { label: 'SONO MÉDIO', n: d.sleepMinutes, fmt: hm, hint: d.sleepNights + (d.sleepNights === 1 ? ' noite registrada' : ' noites registradas') },
  show.study && d.studyMinutes > 0 && { label: 'ESTUDOS', n: d.studyMinutes, fmt: hm, hint: 'Tempo de foco no mês' },
  show.closing && d.workouts > 0 && extra('ATÉ O PRÓXIMO MÊS', 'Frase de encerramento', {
    big: d.previous && d.workouts > d.previous.workouts && d.volumeKg >= d.previous.volumeKg ? 'Você evoluiu.' : 'Mais um mês na conta.', sub: 'O próximo já começou.', ms: 3000
  })
].filter(Boolean);

const INTRO_MS = 2800;
// Tempos em segundos dentro da cena. Calendário: só os dias treinados, um a cada 0,4 s.
const DAY_FIRST = 0.8;
const DAY_STEP = 0.4;
const DAY_HOLD = 2.2;
const dayAt = (i) => DAY_FIRST + i * DAY_STEP;
const trainedDays = (cal) => Object.keys(cal.trained).map(Number).sort((a, b) => a - b);
// Contagem: números pequenos sobem em passos iguais; grandes, em desaceleração.
const COUNT_FIRST = 0.25;
const isSmall = (n) => n <= 30;
const countDur = (n) => (isSmall(n) ? 1.2 : 1.4);
const stepDur = (n) => countDur(n) / Math.max(1, n - 1);
const SCENE_MS = 3500;
const FINAL_MS = 3500;
// Mesmo relógio da animação de treino (11 unidades em 14 s).
const UNIT_MS = 14000 / 11;
const sceneMs = (b) => (b.cal ? (dayAt(trainedDays(b.cal).length - 1) + DAY_HOLD) * 1000 : b.ms || SCENE_MS);
export const retrospectiveDuration = (blocks) => blocks.reduce((a, b) => a + sceneMs(b), INTRO_MS + FINAL_MS);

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

  const write = (value, x, y, size, weight, color, maxW = 920, align = 'center', lines = 1) => {
    ctx.textAlign = align;
    ctx.fillStyle = color;
    fitText(ctx, value, x, y, maxW, size, weight, lines);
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
  const calendar = (cal, top, rowH, litOf) => {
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
      const p = cal.trained[d] ? litOf(d) : 0;
      const best = d === cal.best && p > 0;
      drawRoundedRectCanvas(ctx, x - 52, y, 104, size, 22);
      ctx.fillStyle = c.line();
      ctx.fill();
      if (p > 0) {
        ctx.save();
        ctx.globalAlpha *= p;
        ctx.fillStyle = c.accent(best ? 1 : 0.7);
        ctx.fill();
        ctx.restore();
      }
      write(String(d), x, y + size / 2 + 11, 30, 800, p > 0.5 ? c.bg() : c.muted());
      if (best) {
        ctx.save();
        ctx.globalAlpha *= p;
        drawRoundedRectCanvas(ctx, x - 57, y - 5, 114, size + 10, 26);
        ctx.lineWidth = 3;
        ctx.strokeStyle = c.text();
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(x + 52, y, 19, 0, Math.PI * 2);
        ctx.fillStyle = c.text();
        ctx.fill();
        write('★', x + 52, y + 9, 26, 900, c.bg());
        ctx.restore();
      }
    }
    return top + rows * rowH + 90;
  };

  const calendarScene = (b, l) => {
    const sec = (l * UNIT_MS) / 1000;
    const days = trainedDays(b.cal);
    const litOf = (d) => ease((sec - dayAt(days.indexOf(d))) / 0.3);
    const count = days.reduce((a, d, i) => a + (sec >= dayAt(i) ? b.cal.trained[d].n : 0), 0);
    enter(l, 0, () => write('Seu mês acendendo', 540, 330, 64, 900, c.text()));
    enter(l, 0.05, () => write(String(count), 540, 590, 210, 900, c.accent()));
    enter(l, 0.1, () => write(b.n === 1 ? 'treino' : 'treinos', 540, 670, 44, 700, c.muted()));
    enter(l, 0.1, () => {
      const bottom = calendar(b.cal, 740, 112, litOf);
      write(b.hint, 540, bottom + 75, 36, 600, c.text());
      if (b.cal.best && litOf(b.cal.best) > 0) write('✦ Melhor dia: ' + b.cal.best + ' • ' + num(Math.round(b.cal.trained[b.cal.best].vol)) + ' kg', 540, bottom + 145, 38, 800, c.accent());
    });
  };

  const numberScene = (b, l) => {
    const sec = (l * UNIT_MS) / 1000 - COUNT_FIRST;
    let shown;
    let pulse = 1;
    if (isSmall(b.n)) {
      const step = Math.max(0, Math.min(b.n - 1, Math.floor(sec / stepDur(b.n))));
      shown = Math.min(b.n, 1 + step);
      const since = sec - step * stepDur(b.n);
      if (sec >= 0 && since < 0.16) pulse = 1 + 0.07 * Math.sin((Math.PI * since) / 0.16);
    } else {
      const from = 10 ** (String(Math.floor(b.n)).length - 1);
      shown = Math.round(from + (b.n - from) * ease(sec / countDur(b.n)));
    }
    enter(l, 0, () => write(b.label, 540, 700, 44, 600, c.muted()));
    enter(l, 0.1, () => {
      // Ancorado pela largura do valor final, para o texto não dançar enquanto conta.
      let size = 190;
      ctx.font = `900 ${size}px ${FONT}`;
      let w = ctx.measureText(b.fmt(b.n)).width;
      if (w > 860) {
        size = Math.floor((size * 860) / w);
        ctx.font = `900 ${size}px ${FONT}`;
        w = ctx.measureText(b.fmt(b.n)).width;
      }
      ctx.translate(540, 950);
      ctx.scale(pulse, pulse);
      ctx.textAlign = 'left';
      ctx.fillStyle = c.accent();
      ctx.fillText(b.fmt(shown), -w / 2, 0);
    });
    enter(l, 0.3, (p) => rule(1040, p));
    enter(l, 0.6, () => {
      box(80, 1130, 920, 180);
      write(b.hint, 540, 1233, 40, 700, c.text(), 840);
    });
  };

  const textScene = (b, l) => {
    enter(l, 0, () => write(b.label, 540, 650, 44, 700, c.muted()));
    enter(l, 0.2, () => write(b.big, 540, 860, 120, 900, c.accent(), 920, 'center', 2));
    enter(l, 0.5, (p) => rule(1100, p));
    enter(l, 0.8, () => write(b.sub, 540, 1200, 46, 700, c.text(), 880, 'center', 2));
    if (b.note) enter(l, 1.2, () => {
      box(120, 1350, 840, 150);
      write(b.note, 540, 1440, 38, 700, c.text(), 780);
    });
  };

  const podiumScene = (b, l) => {
    enter(l, 0, () => write('Seu pódio', 540, 420, 80, 900, c.text()));
    // [exercício, centro x, altura, atraso]: 3º sobe primeiro, o 1º por último.
    [[1, 230, 420, 0.7], [0, 540, 560, 1.1], [2, 850, 300, 0.3]].forEach(([i, x, h, delay]) => {
      const p = ease((l - delay) / 0.7);
      if (p <= 0) return;
      const top = 1500 - h * p;
      box(x - 145, top, 290, h * p);
      ctx.save();
      ctx.globalAlpha *= p;
      write((i + 1) + 'º', x, top + 110, 80, 900, c.accent());
      write(b.podium[i].name, x, top - 110, 38, 800, c.text(), 280, 'center', 2);
      write(b.podium[i].times + '×', x, top + 180, 40, 700, c.muted());
      ctx.restore();
    });
  };

  const barsScene = (b, l) => {
    enter(l, 0, () => write('Mês a mês', 540, 430, 80, 900, c.text()));
    b.bars.forEach(([label, before, now, unit], i) => {
      const y = 600 + i * 470;
      const max = Math.max(before, now, 1);
      enter(l, 0.2 + i * 0.4, () => write(label, 100, y, 46, 800, c.text(), 880, 'left'));
      [['Anterior', before, c.muted(0.7)], ['Este mês', now, c.accent()]].forEach(([name, value, color], j) => {
        const by = y + 60 + j * 150;
        enter(l, 0.4 + i * 0.4 + j * 0.3, (p) => {
          write(name + ': ' + num(value) + unit, 100, by + 20, 34, 700, c.muted(), 880, 'left');
          drawRoundedRectCanvas(ctx, 100, by + 45, Math.max(24, 880 * (value / max) * p), 56, 18);
          ctx.fillStyle = color;
          ctx.fill();
        });
      });
    });
  };

  const sceneFor = (b, l) => {
    if (b.cal) calendarScene(b, l);
    else if (b.podium) podiumScene(b, l);
    else if (b.bars) barsScene(b, l);
    else if (b.big) textScene(b, l);
    else numberScene(b, l);
  };
  const main = blocks.filter((b) => !b.extra);

  const summary = (l) => {
    const cal = calBlock?.cal;
    const rows = Math.ceil(main.length / 2);
    const calH = cal ? Math.ceil((cal.first + cal.days) / 7) * 76 + 90 : 0;
    const height = 200 + (cal ? calH + 30 : 0) + rows * 224;
    let y = (1920 - height) / 2;
    enter(l, 0, () => {
      write(header, 540, y + 40, 34, 800, c.accent());
      write(title, 540, y + 130, 72, 900, c.text());
    });
    y += 200;
    if (cal) {
      enter(l, 0.15, () => calendar(cal, y, 76, () => 1));
      y += calH + 30;
    }
    main.forEach((b, i) => {
      const alone = i === main.length - 1 && i % 2 === 0;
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
        scene(start, sceneMs(b), (l) => sceneFor(b, l));
        return;
      }
      start += sceneMs(b);
    }
    scene(start, 0, summary);
  };

  return { canvas, draw, duration: retrospectiveDuration(blocks) };
}

// Só efeitos, sem música: cada som usa o mesmo relógio do desenho.
export async function renderRetrospectiveAudio(blocks) {
  const Ctx = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  if (!Ctx) return null;
  const rate = 48000;
  const U = UNIT_MS / 1000;
  // Os elementos surgem em fade: o som entra quando já dá para ver.
  const LAG = 0.18;
  const total = retrospectiveDuration(blocks) / 1000;
  const ctx = new Ctx(1, Math.round(total * rate), rate);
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
  const noise = ctx.createBuffer(1, rate, rate);
  const data = noise.getChannelData(0);
  for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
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
  const plim = (at) => [[1318.5, 0.2], [1975.5, 0.12], [2637, 0.06]].forEach(([f, g]) => tone(at, f, 1.2, 4, g));

  // Abertura
  whoosh(0.1, 0.65, 0.35);
  boom(0.45 * U + LAG, 0.6);
  tone(0.8 * U + LAG, 880, 0.5, 8, 0.08);
  tone(1.0 * U + LAG, 1320, 0.4, 10, 0.06);

  const scale = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51];
  let start = INTRO_MS / 1000;
  blocks.forEach((b) => {
    const length = sceneMs(b) / 1000;
    whoosh(start - 0.3, 0.6, 0.28);
    if (b.cal) {
      const days = trainedDays(b.cal);
      days.forEach((d, i) => {
        const f = scale[i % scale.length] * (i % 16 < 8 ? 1 : 2);
        tone(start + dayAt(i), f, 0.25, 18, 0.22, 0.002);
        if (d === b.cal.best) [1567.98, 2093, 2637].forEach((h, j) => tone(start + dayAt(i) + 0.05 + j * 0.06, h, 0.7, 6, 0.1));
      });
      plim(start + dayAt(days.length - 1) + 0.3);
    } else if (b.podium) {
      [0.3, 0.7, 1.1].forEach((u, i) => tone(start + u * U + LAG, scale[i * 2], 0.4, 12, 0.25, 0.002));
      plim(start + 1.8 * U);
    } else if (b.bars) {
      [0.4, 0.7, 0.8, 1.1].forEach((u, i) => tone(start + u * U + LAG, scale[i], 0.3, 14, 0.2, 0.002));
    } else if (b.big) {
      tone(start + 0.2 * U + LAG, 880, 0.5, 8, 0.14);
      tone(start + 0.8 * U + LAG, 1318.51, 0.4, 10, 0.1);
      if (b.note) tone(start + 1.2 * U + LAG, 659.25, 0.3, 16, 0.18, 0.002);
    } else {
      const first = start + COUNT_FIRST;
      if (isSmall(b.n)) {
        // Um toque por número mostrado.
        for (let j = 0; j < b.n; j += 1) tone(first + j * stepDur(b.n), 1200 + j * 30, 0.08, 60, 0.16, 0.001);
      } else {
        for (let j = 0; j < 24; j += 1) {
          const p = j / 24;
          tone(first + countDur(b.n) * (1 - Math.cbrt(1 - p)), 1500 + 700 * p, 0.05, 90, 0.14, 0.001);
        }
      }
      plim(first + countDur(b.n) + 0.05);
      tone(start + 0.6 * U + LAG, 659.25, 0.3, 16, 0.18, 0.002);
    }
    start += length;
  });

  // Resumo: um toque por caixa e o acorde final.
  whoosh(start - 0.3, 0.6, 0.28);
  blocks.filter((b) => !b.extra).forEach((_, i) => tone(start + (0.3 + i * 0.1) * U + LAG, scale[i], 0.3, 16, 0.22, 0.002));
  const end = start + 0.9 * U + LAG;
  boom(end, 0.4);
  [261.63, 392, 523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
    tone(end + i * 0.06, f, total - end - i * 0.06, 1.1, 0.11, 0.02);
  });

  return ctx.startRendering();
}
