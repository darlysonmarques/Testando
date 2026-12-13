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

export const truncateCanvasText = (ctx, text, maxWidth) => {
  const raw = String(text || '');
  if (ctx.measureText(raw).width <= maxWidth) return raw;
  let trimmed = raw;
  while (trimmed.length > 1 && ctx.measureText(trimmed + '…').width > maxWidth) {
    trimmed = trimmed.slice(0, -1);
  }
  return trimmed + '…';
};

export const drawWorkoutShareFrame = (ctx, width, canvasHeight, log, progress = 1, cachedBackdrop = null) => {
  const p = Math.max(0, Math.min(1, Number(progress)));
  const easeOut = (t) => 1 - Math.pow(1 - Math.max(0, Math.min(1, t)), 3);

  const doneExercises = Array.isArray(log.exerciseSummaries)
    ? log.exerciseSummaries.filter((ex) => ex && ex.wasDone)
    : [];
  const visibleRows = doneExercises.slice(0, 8);
  const extraCount = Math.max(0, doneExercises.length - visibleRows.length);

  const cardBaseH = 760 + visibleRows.length * 76 + (extraCount > 0 ? 54 : 0);
  const height = Math.max(1080, Math.min(1620, cardBaseH));
  const offsetY = canvasHeight > height ? Math.round((canvasHeight - height) / 2) : 0;

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.clearRect(0, 0, width, canvasHeight);

  if (cachedBackdrop) {
    ctx.drawImage(cachedBackdrop, 0, 0);
  } else {
    const bgGrad = ctx.createLinearGradient(0, 0, width, canvasHeight);
    bgGrad.addColorStop(0, '#07090B');
    bgGrad.addColorStop(0.5, '#0D1318');
    bgGrad.addColorStop(1, '#07090B');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, width, canvasHeight);
  }

  const glowPhase = 0.78 + 0.22 * Math.sin(p * Math.PI * 2);
  const glow = ctx.createRadialGradient(Math.round(width * 0.8), offsetY + 120, 20, Math.round(width * 0.8), offsetY + 120, 560);
  glow.addColorStop(0, `rgba(52, 211, 153, ${(0.20 * glowPhase).toFixed(3)})`);
  glow.addColorStop(1, 'rgba(52, 211, 153, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, canvasHeight);

  if (offsetY > 0) {
    const bottomY = Math.round(canvasHeight - offsetY * 0.55);
    const bottomGlow = ctx.createRadialGradient(Math.round(width * 0.22), bottomY, 20, Math.round(width * 0.22), bottomY, 520);
    bottomGlow.addColorStop(0, `rgba(16, 185, 129, ${(0.12 * glowPhase).toFixed(3)})`);
    bottomGlow.addColorStop(1, 'rgba(16, 185, 129, 0)');
    ctx.fillStyle = bottomGlow;
    ctx.fillRect(0, 0, width, canvasHeight);
  }

  const frameP = easeOut(p / 0.22);
  ctx.save();
  ctx.globalAlpha = frameP;
  ctx.translate(0, Math.round(offsetY + (1 - frameP) * 26));

  drawRoundedRectCanvas(ctx, 44, 44, width - 88, height - 88, 44);
  ctx.fillStyle = 'rgba(24, 24, 27, 0.84)';
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = 'rgba(63, 63, 70, 0.88)';
  ctx.stroke();

  drawRoundedRectCanvas(ctx, 88, 92, 230, 50, 25);
  ctx.fillStyle = 'rgba(16, 185, 129, 0.16)';
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = 'rgba(52, 211, 153, 0.45)';
  ctx.stroke();

  ctx.fillStyle = '#34D399';
  ctx.font = '800 22px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`TREINO #${log.workoutNumber || 1}`, 203, 125);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#A1A1AA';
  ctx.font = '700 22px system-ui, -apple-system, sans-serif';
  ctx.fillText('APEXPULSE', width - 88, 125);

  const titleP = easeOut((p - 0.08) / 0.22);
  ctx.save();
  ctx.globalAlpha = frameP * titleP;
  ctx.translate(0, Math.round((1 - titleP) * 16));
  ctx.textAlign = 'left';
  ctx.fillStyle = '#F4F4F5';
  ctx.font = '800 54px system-ui, -apple-system, sans-serif';
  const titleLine = truncateCanvasText(ctx, log.routineName || 'Treino concluído', width - 176);
  ctx.fillText(titleLine, 88, 215);

  ctx.fillStyle = '#A1A1AA';
  ctx.font = '500 26px system-ui, -apple-system, sans-serif';
  const dateText = truncateCanvasText(ctx, log.dateLabel || '', width - 176);
  ctx.fillText(dateText, 88, 260);
  ctx.restore();

  const cardTop = 305;
  const cardGap = 20;
  const cardW = Math.round((width - 176 - cardGap * 2) / 3);
  const cardH = 148;
  const countP = easeOut((p - 0.18) / 0.38);

  const targetSec = Math.max(0, Number(log.elapsedSeconds) || 0);
  const animSec = Math.round(targetSec * countP);
  const targetVol = Math.max(0, Number(log.totalVolumeKg) || 0);
  const animVol = Math.round(targetVol * countP);
  const targetPrs = Math.max(0, Number(log.prsCount) || 0);
  const animPrs = Math.round(targetPrs * countP);

  const metrics = [
    {
      label: 'DURAÇÃO',
      value: formatDurationSummary(p >= 0.99 ? targetSec : animSec),
      accent: '#F4F4F5'
    },
    {
      label: 'VOLUME TOTAL',
      value: `${p >= 0.99 ? targetVol : animVol} kg`,
      accent: '#34D399'
    },
    {
      label: 'RECORDES',
      value: `${p >= 0.99 ? targetPrs : animPrs} PR${(p >= 0.99 ? targetPrs : animPrs) === 1 ? '' : 's'}`,
      accent: targetPrs > 0 ? '#FBBF24' : '#E4E4E7'
    }
  ];

  metrics.forEach((m, idx) => {
    const cardReveal = easeOut((p - (0.16 + idx * 0.05)) / 0.24);
    ctx.save();
    ctx.globalAlpha = frameP * cardReveal;
    ctx.translate(0, Math.round((1 - cardReveal) * 18));

    const cx = 88 + idx * (cardW + cardGap);
    drawRoundedRectCanvas(ctx, cx, cardTop, cardW, cardH, 28);
    ctx.fillStyle = '#09090B';
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = '#27272A';
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.fillStyle = '#71717A';
    ctx.font = '700 19px system-ui, -apple-system, sans-serif';
    ctx.fillText(m.label, cx + 24, cardTop + 48);

    ctx.fillStyle = m.accent;
    ctx.font = '800 34px system-ui, -apple-system, sans-serif';
    ctx.fillText(truncateCanvasText(ctx, m.value, cardW - 44), cx + 24, cardTop + 105);
    ctx.restore();
  });

  const listHeaderP = easeOut((p - 0.34) / 0.16);
  const listStartY = 515;
  ctx.save();
  ctx.globalAlpha = frameP * listHeaderP;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#71717A';
  ctx.font = '800 20px system-ui, -apple-system, sans-serif';
  ctx.fillText('RESUMO DOS EXERCÍCIOS', 88, listStartY);

  ctx.strokeStyle = '#27272A';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(88, listStartY + 18);
  ctx.lineTo(Math.round(88 + (width - 176) * listHeaderP), listStartY + 18);
  ctx.stroke();
  ctx.restore();

  let rowY = listStartY + 72;
  if (visibleRows.length === 0) {
    ctx.save();
    ctx.globalAlpha = frameP * listHeaderP;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#A1A1AA';
    ctx.font = '500 26px system-ui, -apple-system, sans-serif';
    ctx.fillText(truncateCanvasText(ctx, 'Sessão registrada no histórico.', width - 176), 88, rowY);
    ctx.restore();
  } else {
    visibleRows.forEach((ex, i) => {
      const rowStart = 0.40 + i * 0.055;
      const rowP = easeOut((p - rowStart) / 0.18);
      ctx.save();
      ctx.globalAlpha = frameP * rowP;
      ctx.translate(Math.round((1 - rowP) * -22), 0);

      if (i > 0) {
        ctx.strokeStyle = 'rgba(39, 39, 42, 0.7)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(88, rowY - 44);
        ctx.lineTo(width - 88, rowY - 44);
        ctx.stroke();
      }

      ctx.textAlign = 'left';
      ctx.fillStyle = '#34D399';
      ctx.font = '800 25px system-ui, -apple-system, sans-serif';
      const setsPrefix = `${ex.setsCount || 1}× `;
      ctx.fillText(setsPrefix, 88, rowY);
      const prefixW = ctx.measureText(setsPrefix).width;

      ctx.fillStyle = '#E4E4E7';
      ctx.font = '600 26px system-ui, -apple-system, sans-serif';
      const exName = truncateCanvasText(ctx, ex.name || 'Exercício', 520 - prefixW);
      ctx.fillText(exName, Math.round(88 + prefixW), rowY);

      ctx.textAlign = 'right';
      ctx.fillStyle = '#F4F4F5';
      ctx.font = '700 25px system-ui, -apple-system, sans-serif';
      const bestTxt = truncateCanvasText(ctx, ex.bestSetLabel || '', 340);
      ctx.fillText(bestTxt, width - 88, rowY);

      ctx.restore();
      rowY += 76;
    });

    if (extraCount > 0) {
      const extraP = easeOut((p - 0.78) / 0.16);
      ctx.save();
      ctx.globalAlpha = frameP * extraP;
      ctx.textAlign = 'left';
      ctx.fillStyle = '#A1A1AA';
      ctx.font = '600 22px system-ui, -apple-system, sans-serif';
      ctx.fillText(`+ ${extraCount} exercício(s) concluído(s)`, 88, rowY - 12);
      ctx.restore();
    }
  }

  const footerP = easeOut((p - 0.25) / 0.25);
  ctx.save();
  ctx.globalAlpha = frameP * footerP;
  ctx.strokeStyle = '#27272A';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(88, height - 132);
  ctx.lineTo(width - 88, height - 132);
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.fillStyle = '#34D399';
  ctx.font = '800 24px system-ui, -apple-system, sans-serif';
  ctx.fillText('ApexPulse', 88, height - 84);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#71717A';
  ctx.font = '600 22px system-ui, -apple-system, sans-serif';
  ctx.fillText('Treino concluído • RIR / Heavy Duty', width - 88, height - 84);
  ctx.restore();

  ctx.restore();
};
