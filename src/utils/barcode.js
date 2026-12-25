// Leitura de código de barras de alimentos (EAN-13, EAN-8 e UPC-A) e consulta ao Open Food Facts.

// Larguras (em módulos) dos dígitos no conjunto "L": espaço, barra, espaço, barra.
const L_WIDTHS = [
  [3, 2, 1, 1], [2, 2, 2, 1], [2, 1, 2, 2], [1, 4, 1, 1], [1, 1, 3, 2],
  [1, 2, 3, 1], [1, 1, 1, 4], [1, 3, 1, 2], [1, 2, 1, 3], [3, 1, 1, 2]
];
// Paridade dos 6 dígitos da esquerda define o primeiro dígito do EAN-13 (0 = L, 1 = G).
const FIRST_DIGIT = ['000000', '001011', '001101', '001110', '010011', '011001', '011100', '010101', '010110', '011010'];

export const isValidBarcode = (code) => {
  const s = String(code || '');
  if (!/^(\d{8}|\d{12}|\d{13})$/.test(s)) return false;
  const digits = s.split('').map(Number);
  const check = digits.pop();
  const sum = digits.reverse().reduce((acc, d, i) => acc + d * (i % 2 === 0 ? 3 : 1), 0);
  return (10 - (sum % 10)) % 10 === check;
};

// Converte uma linha em tons de cinza em larguras alternadas de claro/escuro.
function toRuns(line) {
  let min = 255;
  let max = 0;
  for (const v of line) {
    if (v < min) min = v;
    if (v > max) max = v;
  }
  if (max - min < 40) return [];
  const half = Math.max(8, Math.round(line.length / 40));
  const sums = [0];
  for (const v of line) sums.push(sums[sums.length - 1] + v);
  const runs = [];
  let dark = null;
  let start = 0;
  for (let i = 0; i < line.length; i += 1) {
    const a = Math.max(0, i - half);
    const b = Math.min(line.length, i + half + 1);
    // Limiar local (tolera sombra), sem deixar a margem branca virar ruído.
    const local = (sums[b] - sums[a]) / (b - a);
    const threshold = Math.min(local, max - (max - min) * 0.25);
    const isDark = line[i] < threshold;
    if (dark === null) dark = isDark;
    else if (isDark !== dark) {
      runs.push({ dark, len: i - start });
      dark = isDark;
      start = i;
    }
  }
  runs.push({ dark, len: line.length - start });
  return runs;
}

function matchDigit(widths, allowG) {
  const total = widths.reduce((a, b) => a + b, 0);
  let best = null;
  for (let d = 0; d < 10; d += 1) {
    for (let g = 0; g <= (allowG ? 1 : 0); g += 1) {
      const pattern = g ? [...L_WIDTHS[d]].reverse() : L_WIDTHS[d];
      const error = pattern.reduce((acc, p, i) => acc + Math.abs((widths[i] * 7) / total - p), 0);
      if (!best || error < best.error) best = { digit: d, g, error };
    }
  }
  return best && best.error < 1.6 ? best : null;
}

function decodeRuns(runs, start, perSide) {
  const needed = 3 + perSide * 4 + 5 + perSide * 4 + 3;
  if (start + needed > runs.length) return null;
  const lens = runs.slice(start, start + needed).map((r) => r.len);
  const module = (lens[0] + lens[1] + lens[2]) / 3;
  if (lens.slice(0, 3).some((l) => l > module * 1.8 || l < module * 0.4)) return null;
  // Exige uma margem clara antes das barras.
  if (start > 0 && runs[start - 1].len < module * 3) return null;
  const left = [];
  const right = [];
  let at = 3;
  for (let i = 0; i < perSide; i += 1, at += 4) {
    const m = matchDigit(lens.slice(at, at + 4), perSide === 6);
    if (!m) return null;
    left.push(m);
  }
  at += 5;
  for (let i = 0; i < perSide; i += 1, at += 4) {
    const m = matchDigit(lens.slice(at, at + 4), false);
    if (!m) return null;
    right.push(m);
  }
  let code = left.concat(right).map((m) => m.digit).join('');
  if (perSide === 6) {
    const first = FIRST_DIGIT.indexOf(left.map((m) => m.g).join(''));
    if (first < 0) return null;
    code = first + code;
  }
  return isValidBarcode(code) ? code : null;
}

/** Decodifica uma linha de pixels em tons de cinza (0 a 255), em qualquer sentido. */
export function decodeScanline(line) {
  for (const pixels of [line, Array.from(line).reverse()]) {
    const runs = toRuns(pixels);
    for (const perSide of [6, 4]) {
      for (let i = 0; i < runs.length; i += 1) {
        if (!runs[i].dark) continue;
        const code = decodeRuns(runs, i, perSide);
        if (code) return code;
      }
    }
  }
  return null;
}

/** Varre várias linhas de uma imagem RGBA; exige que duas linhas concordem. */
export function decodeImageData({ data, width, height }) {
  const votes = new Map();
  const line = new Array(width);
  for (let step = 1; step < 40; step += 1) {
    const y = Math.floor((height * step) / 40);
    for (let x = 0; x < width; x += 1) {
      const p = (y * width + x) * 4;
      line[x] = (data[p] * 3 + data[p + 1] * 6 + data[p + 2]) / 10;
    }
    const code = decodeScanline(line);
    if (code) {
      const n = (votes.get(code) || 0) + 1;
      if (n >= 2) return code;
      votes.set(code, n);
    }
  }
  return null;
}

/** Lê o código numa foto. Tenta o leitor do sistema e, se não houver, o leitor próprio. */
export async function readBarcodeFromFile(file) {
  const bitmap = await createImageBitmap(file);
  try {
    if (typeof window !== 'undefined' && 'BarcodeDetector' in window) {
      try {
        const found = await new window.BarcodeDetector({ formats: ['ean_13', 'ean_8', 'upc_a'] }).detect(bitmap);
        const hit = found.find((f) => isValidBarcode(f.rawValue));
        if (hit) return hit.rawValue;
      } catch (_) {
        /* segue para o leitor próprio */
      }
    }
    // Foto em pé ou deitada, em dois tamanhos.
    for (const size of [1400, 900]) {
      for (const rotate of [false, true]) {
        const scale = Math.min(1, size / Math.max(bitmap.width, bitmap.height));
        const w = Math.max(1, Math.round(bitmap.width * scale));
        const h = Math.max(1, Math.round(bitmap.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = rotate ? h : w;
        canvas.height = rotate ? w : h;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (rotate) {
          ctx.translate(h, 0);
          ctx.rotate(Math.PI / 2);
        }
        ctx.drawImage(bitmap, 0, 0, w, h);
        const code = decodeImageData(ctx.getImageData(0, 0, canvas.width, canvas.height));
        if (code) return code;
      }
    }
    return null;
  } finally {
    bitmap.close?.();
  }
}

const num = (v) => (v !== '' && v !== null && v !== undefined && Number.isFinite(Number(v)) && Number(v) >= 0 ? Number(v) : undefined);

/** Converte a resposta do Open Food Facts em alimento por 100 g. Devolve null sem calorias. */
export function parseOffProduct(json, code) {
  const p = json && json.product;
  if (!p) return null;
  const n = p.nutriments || {};
  let kcal = num(n['energy-kcal_100g']);
  if (kcal === undefined && num(n['energy_100g']) !== undefined) kcal = num(n['energy_100g']) / 4.184;
  if (kcal === undefined || kcal <= 0 || kcal > 950) return null;
  const brand = String(p.brands || '').split(',')[0].trim();
  const base = String(p.product_name_pt || p.product_name || '').trim() || 'Produto ' + code;
  const full = brand && !base.toLowerCase().includes(brand.toLowerCase()) ? `${base} ${brand}` : base;
  const serving = num(p.serving_quantity);
  return {
    barcode: code,
    name: full.slice(0, 35).trim(), // mesmo limite do campo "Alimento"
    kcalPer100g: Math.round(kcal),
    protein100: num(n.proteins_100g),
    carbs100: num(n.carbohydrates_100g),
    fat100: num(n.fat_100g),
    defaultGrams: serving >= 10 && serving <= 2000 ? Math.round(serving) : 100
  };
}

export async function fetchProduct(code, fetcher = fetch) {
  const fields = 'product_name,product_name_pt,brands,nutriments,serving_quantity';
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);
  try {
    const res = await fetcher(`https://world.openfoodfacts.org/api/v2/product/${code}.json?fields=${fields}`, { signal: controller.signal });
    if (res.status === 404) return { status: 'missing' };
    if (!res.ok) return { status: 'offline' };
    const json = await res.json();
    if (!json || json.status === 0 || !json.product) return { status: 'missing' };
    const food = parseOffProduct(json, code);
    return food ? { status: 'ok', food } : { status: 'nodata' };
  } catch (_) {
    return { status: 'offline' };
  } finally {
    clearTimeout(timer);
  }
}
