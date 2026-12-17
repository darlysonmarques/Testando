import { useState } from 'react';

// Gráficos SVG leves (sem biblioteca). Dois modos:
//  - type="bar":  uma barra por dia (valores nulos aparecem como um traço fraco)
//  - type="line": linha com pontos posicionados pela data real (útil para peso)
// data: [{ key, label, value, x? }]  (x = posição numérica no eixo, só no modo line)

const W = 320;
const H = 130;
const PAD = { l: 8, r: 8, t: 14, b: 20 };

function niceMax(v) {
  if (v <= 0) return 1;
  const pow = 10 ** Math.floor(Math.log10(v));
  const n = v / pow;
  const step = n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10;
  return step * pow;
}

export default function TrendChart({
  data = [],
  type = 'bar',
  goal = null,
  color = 'rgb(var(--c-emerald-400, 52 211 153))',
  formatValue = (v) => String(Math.round(v)),
  minValue = null,
  ariaLabel = 'Gráfico de tendência'
}) {
  const [sel, setSel] = useState(null);
  const filled = data.filter((d) => d.value !== null && d.value !== undefined);
  const innerW = W - PAD.l - PAD.r;
  const innerH = H - PAD.t - PAD.b;

  if (filled.length === 0) {
    return (
      <div className="h-[130px] flex items-center justify-center text-[11px] text-zinc-500 text-center px-6">
        Sem registros neste período ainda.
      </div>
    );
  }

  const vals = filled.map((d) => d.value);
  let yMax;
  let yMin;
  if (type === 'line') {
    const lo = Math.min(...vals);
    const hi = Math.max(...vals);
    const pad = Math.max(0.5, (hi - lo) * 0.25);
    yMin = minValue !== null ? minValue : lo - pad;
    yMax = hi + pad;
  } else {
    yMin = 0;
    yMax = niceMax(Math.max(...vals, goal || 0) * 1.05);
  }
  const yPos = (v) => PAD.t + innerH - ((v - yMin) / (yMax - yMin || 1)) * innerH;
  const n = data.length;

  let marks = null;
  if (type === 'bar') {
    const slot = innerW / n;
    const barW = Math.max(2, Math.min(18, slot * 0.7));
    marks = data.map((d, i) => {
      const cx = PAD.l + slot * i + slot / 2;
      const has = d.value !== null && d.value !== undefined;
      const y = has ? yPos(d.value) : PAD.t + innerH - 1;
      const h = has ? Math.max(1.5, PAD.t + innerH - y) : 1;
      return (
        <g key={d.key} onClick={() => has && setSel(sel === i ? null : i)}>
          <rect x={cx - slot / 2} y={PAD.t} width={slot} height={innerH} fill="transparent" />
          <rect
            x={cx - barW / 2}
            y={y}
            width={barW}
            height={h}
            rx={Math.min(3, barW / 2)}
            fill={color}
            opacity={has ? (sel === null || sel === i ? 1 : 0.45) : 0.18}
          />
        </g>
      );
    });
  } else {
    const xs = data.map((d, i) => (typeof d.x === 'number' ? d.x : i));
    const x0 = Math.min(...xs);
    const x1 = Math.max(...xs);
    const xPos = (x) => (x1 === x0 ? PAD.l + innerW / 2 : PAD.l + ((x - x0) / (x1 - x0)) * innerW);
    const pts = data
      .map((d, i) => ({ d, i, x: xPos(xs[i]), y: d.value === null ? null : yPos(d.value) }))
      .filter((p) => p.y !== null);
    const path = pts.map((p, k) => `${k === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
    marks = (
      <>
        {pts.length > 1 && <path d={path} fill="none" stroke={color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />}
        {pts.map((p) => (
          <g key={p.d.key} onClick={() => setSel(sel === p.i ? null : p.i)}>
            <circle cx={p.x} cy={p.y} r="11" fill="transparent" />
            <circle cx={p.x} cy={p.y} r={sel === p.i ? 4.5 : 3} fill={color} />
          </g>
        ))}
      </>
    );
  }

  const goalY = goal && goal > yMin && goal < yMax ? yPos(goal) : null;
  const first = data[0];
  const mid = data[Math.floor((n - 1) / 2)];
  const last = data[n - 1];
  const selected = sel !== null ? data[sel] : null;

  return (
    <div>
      <div className="h-5 text-[11px] font-bold tabular-nums text-zinc-200 text-center">
        {selected && selected.value !== null ? `${selected.label} • ${formatValue(selected.value)}` : ''}
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto" role="img" aria-label={ariaLabel}>
        <line x1={PAD.l} x2={W - PAD.r} y1={PAD.t + innerH} y2={PAD.t + innerH} stroke="rgb(var(--c-zinc-700, 63 63 70))" strokeWidth="1" />
        {goalY !== null && (
          <>
            <line x1={PAD.l} x2={W - PAD.r} y1={goalY} y2={goalY} stroke="rgb(var(--c-zinc-400, 161 161 170))" strokeWidth="1" strokeDasharray="4 3" opacity="0.7" />
            <text x={W - PAD.r} y={goalY - 3} textAnchor="end" fontSize="8" fill="rgb(var(--c-zinc-400, 161 161 170))">
              meta
            </text>
          </>
        )}
        {marks}
        {(n === 1 ? [null, first, null] : [first, mid, last]).map((d, i) => (
          <text
            key={'xl' + i}
            x={i === 0 ? PAD.l : i === 1 ? W / 2 : W - PAD.r}
            y={H - 5}
            textAnchor={i === 0 ? 'start' : i === 1 ? 'middle' : 'end'}
            fontSize="9"
            fill="rgb(var(--c-zinc-500, 113 113 122))"
          >
            {d ? d.label : ''}
          </text>
        ))}
      </svg>
    </div>
  );
}
