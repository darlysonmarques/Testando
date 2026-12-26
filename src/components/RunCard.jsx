import { useEffect, useState } from 'react';
import { Capacitor, registerPlugin } from '@capacitor/core';

const Run = registerPlugin('AxionRun');
const CHAVE = 'axion_runs_v1';
const ATIVA = 'axion_run_active';
const ler = (k, padrao) => { try { return JSON.parse(localStorage.getItem(k)) ?? padrao; } catch (_) { return padrao; } };
const gravar = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) { /* sem espaço */ } };

const tempo = (s) => [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60].map((n) => String(n).padStart(2, '0')).join(':');
const km = (m) => (m / 1000).toFixed(2).replace('.', ',') + ' km';
const ritmo = (s, m) => {
  if (m < 50) return '--:-- /km';
  const v = Math.round(s / (m / 1000));
  return Math.floor(v / 60) + ':' + String(v % 60).padStart(2, '0') + ' /km';
};
const BOTAO = 'w-full py-2.5 rounded-xl text-xs font-extrabold border transition ';
const PRINCIPAL = BOTAO + 'bg-emerald-400 text-zinc-950 border-emerald-300';
const SECUNDARIO = BOTAO + 'bg-zinc-900 text-zinc-300 border-zinc-800';

export default function RunCard() {
  const [ativa, setAtiva] = useState(() => ler(ATIVA, null));
  const [corridas, setCorridas] = useState(() => ler(CHAVE, []));
  const [gpsDados, setGpsDados] = useState({ metros: 0, estimado: false });
  const [agora, setAgora] = useState(Date.now);
  const [digitado, setDigitado] = useState('');

  const mudar = (v) => { gravar(ATIVA, v); setAtiva(v); };

  useEffect(() => {
    if (!ativa || ativa.fim) return undefined;
    const t = setInterval(() => {
      setAgora(Date.now());
      if (ativa.gps) Run.status().then(setGpsDados).catch(() => {});
    }, 1000);
    return () => clearInterval(t);
  }, [ativa]);

  const iniciar = async () => {
    let gps = false;
    if (Capacitor.isNativePlatform()) {
      try { gps = Boolean((await Run.start()).gps); } catch (_) { /* segue só com o cronômetro */ }
    }
    setGpsDados({ metros: 0, estimado: false });
    setDigitado('');
    setAgora(Date.now());
    mudar({ inicio: Date.now(), gps });
  };

  const encerrar = async () => {
    let dados = gpsDados;
    if (ativa.gps) {
      try { dados = await Run.stop(); } catch (_) { /* usa a última leitura */ }
    }
    if (dados.metros > 0) setDigitado((dados.metros / 1000).toFixed(2));
    mudar({ ...ativa, fim: Date.now(), metros: dados.metros, estimado: dados.estimado });
  };

  const salvar = () => {
    const metros = Math.max(0, Number(digitado.replace(',', '.')) || 0) * 1000;
    const nova = { inicio: ativa.inicio, segundos: Math.round((ativa.fim - ativa.inicio) / 1000), metros, gps: ativa.gps, estimado: Boolean(ativa.estimado) };
    const lista = [nova, ...corridas];
    gravar(CHAVE, lista);
    setCorridas(lista);
    mudar(null);
  };

  const segundos = ativa ? Math.max(0, Math.round(((ativa.fim || agora) - ativa.inicio) / 1000)) : 0;

  return (
    <section className="bg-zinc-900/80 border border-zinc-800 rounded-3xl p-3.5 space-y-3">
      <span className="text-xs font-bold text-zinc-100 block">Corrida</span>
      {!ativa && <button type="button" onClick={iniciar} className={PRINCIPAL}>Iniciar corrida</button>}

      {ativa && (
        <>
          <div className="text-center tabular-nums">
            <div className="text-3xl font-extrabold text-zinc-100">{tempo(segundos)}</div>
            {ativa.gps && !ativa.fim && <div className="text-sm text-zinc-300">{km(gpsDados.metros)} em {ritmo(segundos, gpsDados.metros)}</div>}
            {!ativa.gps && <div className="text-[11px] text-zinc-400">Sem GPS: digite a distância ao encerrar</div>}
          </div>
          {!ativa.fim && <button type="button" onClick={encerrar} className={PRINCIPAL}>Encerrar</button>}
          {ativa.fim && (
            <>
              <label className="block text-[11px] text-zinc-400">
                Distância em km
                <input inputMode="decimal" value={digitado} onChange={(e) => setDigitado(e.target.value)} className="mt-1 w-full bg-zinc-950 border border-zinc-700 rounded-lg px-3 py-2 text-sm text-zinc-100" />
              </label>
              <button type="button" onClick={salvar} className={PRINCIPAL}>Salvar corrida</button>
              <button type="button" onClick={() => mudar(null)} className={SECUNDARIO}>Descartar</button>
            </>
          )}
        </>
      )}

      {corridas.slice(0, 5).map((c) => (
        <div key={c.inicio} className="flex items-center justify-between gap-2 text-[11px] text-zinc-300 tabular-nums border-t border-zinc-800 pt-2">
          <span>{new Date(c.inicio).toLocaleDateString('pt-BR')}: {km(c.metros)} em {tempo(c.segundos)}, {ritmo(c.segundos, c.metros)}{c.estimado ? ' (estimado)' : ''}</span>
          <button
            type="button"
            aria-label="Apagar corrida"
            onClick={() => { const lista = corridas.filter((x) => x.inicio !== c.inicio); gravar(CHAVE, lista); setCorridas(lista); }}
            className="px-2 py-1 text-zinc-500"
          >✕</button>
        </div>
      ))}
    </section>
  );
}
