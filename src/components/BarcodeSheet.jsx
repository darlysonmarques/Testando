import { useState } from 'react';
import { Camera } from 'lucide-react';
import BottomSheet from './BottomSheet.jsx';
import { fetchProduct, isValidBarcode, readBarcodeFromFile } from '../utils/barcode.js';
import { randSuffix } from '../ids.js';

const MESSAGES = {
  missing: 'Produto não encontrado na base. Cadastre pela busca (lupa).',
  nodata: 'O produto existe na base, mas sem calorias. Cadastre pela busca (lupa).',
  offline: 'Não foi possível consultar. Confira a internet e tente de novo.'
};

export default function BarcodeSheet({ open, onClose, state, setState, onUse }) {
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [food, setFood] = useState(null);

  const close = () => {
    setCode('');
    setMessage('');
    setFood(null);
    onClose();
  };

  const lookup = async (value) => {
    setFood(null);
    if (!isValidBarcode(value)) {
      setMessage('Código inválido. Confira os números.');
      return;
    }
    // Produto já lido antes: funciona sem internet.
    const saved = (state.customFoods100g || []).find((f) => f.barcode === value);
    if (saved) {
      setMessage('');
      setFood(saved);
      return;
    }
    setBusy(true);
    setMessage('Consultando…');
    const result = await fetchProduct(value);
    setBusy(false);
    setMessage(MESSAGES[result.status] || '');
    if (result.food) setFood(result.food);
  };

  const onPhoto = async (file) => {
    setBusy(true);
    setFood(null);
    setMessage('Lendo a foto…');
    let found = null;
    try {
      found = await readBarcodeFromFile(file);
    } catch (_) {
      found = null;
    }
    setBusy(false);
    if (!found) {
      setMessage('Não consegui ler. Fotografe de perto, sem reflexo, ou digite os números.');
      return;
    }
    setCode(found);
    lookup(found);
  };

  const use = () => {
    const saved = (state.customFoods100g || []).find((f) => f.barcode === food.barcode);
    if (!saved) {
      const item = { ...food, id: 'cfood-' + Date.now() + '-' + randSuffix(6), group: 'Meus alimentos' };
      setState((prev) => ({ ...prev, customFoods100g: [item, ...(prev.customFoods100g || [])] }));
    }
    onUse(saved || food);
    close();
  };

  return (
    <BottomSheet open={open} onClose={close} title="Código de barras">
      <div className="space-y-3">
        <label className="w-full px-3 py-3 rounded-2xl bg-orange-500 text-zinc-950 text-xs font-extrabold flex items-center justify-center gap-2 cursor-pointer">
          <Camera className="w-4 h-4 shrink-0" />
          <span>Fotografar código</span>
          <input
            type="file"
            accept="image/*"
            capture="environment"
            className="hidden"
            disabled={busy}
            onChange={(e) => {
              const file = e.target.files && e.target.files[0];
              if (file) onPhoto(file);
              e.target.value = '';
            }}
          />
        </label>

        <div className="flex items-center gap-2">
          <input
            type="text"
            inputMode="numeric"
            maxLength={13}
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
            placeholder="Ou digite os números"
            className="flex-1 min-w-0 bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-xs font-bold tabular-nums text-zinc-100 outline-none focus:border-orange-500/60"
          />
          <button
            type="button"
            onClick={() => lookup(code)}
            disabled={busy || code.length < 8}
            className="px-4 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-xs font-bold text-zinc-200 disabled:opacity-40"
          >
            Buscar
          </button>
        </div>

        {message && <p role="status" className="text-xs text-amber-300 leading-relaxed">{message}</p>}

        {food && (
          <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-3 space-y-2">
            <p className="text-sm font-bold text-zinc-100 apx-wrap">{food.name}</p>
            <p className="text-xs text-zinc-400 tabular-nums">
              Por 100 g: {food.kcalPer100g} kcal
              {food.protein100 !== undefined && ` • P ${food.protein100} g • C ${food.carbs100 ?? 0} g • G ${food.fat100 ?? 0} g`}
            </p>
            <button type="button" onClick={use} className="w-full py-2 rounded-xl bg-emerald-500 text-zinc-950 text-xs font-extrabold">
              Usar este alimento
            </button>
            <p className="text-[10px] text-zinc-500 leading-relaxed">
              Dados do Open Food Facts, preenchidos por voluntários. Confira com o rótulo.
            </p>
          </div>
        )}
      </div>
    </BottomSheet>
  );
}
