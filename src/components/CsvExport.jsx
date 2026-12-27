import { getStateRaw } from '../stateStore.js';
import { Capacitor } from '@capacitor/core';
import { Filesystem, Directory, Encoding } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { STATE_KEY, flushSave } from '../storage.js';
import { buildMeasuresCsv, buildWorkoutCsv } from '../utils/csv.js';
import { getTodayKey } from '../utils/dates.js';

async function shareCsv(fileName, text) {
  if (Capacitor.isNativePlatform()) {
    const written = await Filesystem.writeFile({ path: fileName, data: text, directory: Directory.Cache, encoding: Encoding.UTF8 });
    await Share.share({ title: fileName, url: written.uri, dialogTitle: 'Salvar planilha' });
    return;
  }
  const url = URL.createObjectURL(new Blob([text], { type: 'text/csv;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Exporta treinos e medidas em planilha (CSV). Não substitui o backup. */
export default function CsvExport({ triggerToast }) {
  const run = async (name, build) => {
    try {
      flushSave();
      const text = build(JSON.parse(getStateRaw() || '{}'));
      if (!text) { triggerToast('Ainda não há registros para exportar'); return; }
      await shareCsv(`axion-${name}-${getTodayKey()}.csv`, text);
    } catch (e) {
      if (/cancel/i.test(String(e?.message || e))) return;
      console.error('Falha ao exportar CSV:', e);
      triggerToast('Não foi possível exportar a planilha');
    }
  };
  const cls = 'py-3 rounded-full border border-zinc-700 bg-zinc-900/60 text-zinc-100 text-xs font-semibold active:scale-95 transition';
  return (
    <div className="space-y-2">
      <p className="text-[11px] text-zinc-400">Planilhas CSV (não servem para restaurar)</p>
      <div className="grid grid-cols-2 gap-2">
        <button type="button" className={cls} onClick={() => run('treinos', buildWorkoutCsv)}>Treinos</button>
        <button type="button" className={cls} onClick={() => run('medidas', buildMeasuresCsv)}>Peso e medidas</button>
      </div>
    </div>
  );
}
