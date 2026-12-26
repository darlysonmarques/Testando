/** Calculadora de anilhas: quanto colocar de CADA lado da barra (kg). */
export const PLATES_KG = [25, 20, 15, 10, 5, 2.5, 1.25];
export const BAR_OPTIONS_KG = [20, 15, 10, 0];

export function calcPlates(totalKg, barKg = 20, plates = PLATES_KG) {
  const total = Number(String(totalKg ?? '').replace(',', '.'));
  if (!Number.isFinite(total) || total <= 0 || total < barKg) return null;
  // Em centésimos, para não acumular erro de ponto flutuante.
  let rest = Math.round(((total - barKg) / 2) * 100);
  const perSide = [];
  plates.forEach((p) => {
    const unit = Math.round(p * 100);
    const count = Math.floor(rest / unit);
    if (count > 0) perSide.push({ kg: p, count });
    rest -= count * unit;
  });
  // missing = quanto falta no total quando as anilhas não fecham o peso exato.
  return { perSide, missing: (rest * 2) / 100 };
}
