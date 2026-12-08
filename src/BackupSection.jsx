import React, { useRef, useState } from 'react';
import { Download, Upload, Copy, HardDrive } from 'lucide-react';
import { Capacitor } from '@capacitor/core';
import { Filesystem, Directory, Encoding } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import {
  STORAGE_SOFT_LIMIT_BYTES,
  getStorageUsageBytes,
  buildBackupPayload,
  applyBackupPayload
} from './storage.js';
import { getSoftLogText } from './log.js';

function formatBytes(n) {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(0)} KB`;
  return `${(n / (1024 * 1024)).toFixed(2)} MB`;
}

export default function BackupSection({ nightMode = true, triggerToast = () => {} }) {
  const fileRef = useRef(null);
  const [usage, setUsage] = useState(() => getStorageUsageBytes());
  const [pasteOpen, setPasteOpen] = useState(false);
  const [pasteText, setPasteText] = useState('');
  const [pendingImport, setPendingImport] = useState(null); // payload validado aguardando confirmação

  const pct = Math.min(100, Math.round((usage / STORAGE_SOFT_LIMIT_BYTES) * 100));
  const barColor = pct >= 90 ? 'bg-red-500' : pct >= 70 ? 'bg-amber-400' : 'bg-emerald-500';

  const cardCls =
    'border rounded-3xl p-5 space-y-3 mt-4 ' +
    (nightMode ? 'bg-zinc-900/60 border-zinc-800' : 'bg-[#181C26]/85 border-slate-700/70');
  const btnCls =
    'flex-1 flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl border border-zinc-700 bg-zinc-950/70 text-zinc-200 text-xs font-bold active:scale-95 transition';

  const refreshUsage = () => setUsage(getStorageUsageBytes());

  const exportBackup = async () => {
    try {
      const payload = await buildBackupPayload();
      const text = JSON.stringify(payload);
      const stamp = new Date().toISOString().slice(0, 10);
      const fileName = `apexpulse-backup-${stamp}.json`;

      // 0) App Android: grava um arquivo .json real e abre a folha de compartilhar
      //    (Salvar no Drive, Arquivos, WhatsApp, e-mail...). O WebView não baixa blobs nem compartilha File.
      if (Capacitor.isNativePlatform()) {
        try {
          const written = await Filesystem.writeFile({
            path: fileName,
            data: text,
            directory: Directory.Cache,
            encoding: Encoding.UTF8
          });
          await Share.share({
            title: 'Backup ApexPulse',
            text: 'Backup do ApexPulse (' + stamp + ')',
            url: written.uri,
            dialogTitle: 'Salvar backup'
          });
          triggerToast('Backup exportado');
          return;
        } catch (e) {
          const msg = String((e && e.message) || e || '');
          if (/cancel/i.test(msg)) return; // usuário fechou a folha de compartilhar
          console.error('Falha no export nativo, tentando alternativas:', e);
        }
      }

      // 1) Compartilhar como arquivo (se o WebView suportar)
      try {
        const file = new File([text], fileName, { type: 'application/json' });
        if (navigator.canShare && navigator.canShare({ files: [file] }) && navigator.share) {
          await navigator.share({ files: [file], title: 'Backup ApexPulse' });
          triggerToast('Backup exportado');
          return;
        }
      } catch (e) {
        if (e && e.name === 'AbortError') return; // usuário cancelou
      }

      // 2) Copiar para a área de transferência
      try {
        await navigator.clipboard.writeText(text);
        triggerToast('Backup copiado — cole em um local seguro');
        return;
      } catch (_) {
        /* segue para o download */
      }

      // 3) Download direto (navegadores comuns)
      const blob = new Blob([text], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
      triggerToast('Backup gerado');
    } catch (e) {
      console.error('Erro ao exportar backup:', e);
      triggerToast('Não foi possível exportar o backup');
    }
  };

  const stageImport = (text) => {
    try {
      const payload = JSON.parse(String(text || '').trim());
      if (!payload || payload.app !== 'apexpulse' || !payload.state) {
        throw new Error('Arquivo não é um backup válido do ApexPulse.');
      }
      setPendingImport(payload);
    } catch (e) {
      triggerToast(e && e.message ? e.message : 'Backup inválido');
    }
  };

  const onFileChosen = async (e) => {
    const file = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!file) return;
    try {
      stageImport(await file.text());
    } catch (_) {
      triggerToast('Não foi possível ler o arquivo');
    }
  };

  const confirmImport = async () => {
    try {
      await applyBackupPayload(pendingImport);
      triggerToast('Backup restaurado — reiniciando…');
      setTimeout(() => window.location.reload(), 600);
    } catch (e) {
      console.error('Erro ao importar backup:', e);
      triggerToast(e && e.message ? e.message : 'Falha ao restaurar o backup');
      setPendingImport(null);
    }
  };

  return (
    <section className={cardCls}>
      <div className="flex items-center gap-2">
        <HardDrive className="w-4 h-4 text-emerald-400" />
        <h3 className="text-sm font-extrabold text-zinc-100">Backup e armazenamento</h3>
      </div>

      <div className="space-y-1.5">
        <div className="flex justify-between text-[11px] text-zinc-400 tabular-nums">
          <span>Dados do app</span>
          <span>
            {formatBytes(usage)} de ~{formatBytes(STORAGE_SOFT_LIMIT_BYTES)} ({pct}%)
          </span>
        </div>
        <div className="h-2 rounded-full bg-zinc-800 overflow-hidden">
          <div className={'h-full rounded-full transition-all ' + barColor} style={{ width: pct + '%' }} />
        </div>
        {pct >= 70 && (
          <p className="text-[11px] text-amber-300 leading-relaxed">
            O armazenamento está ficando cheio. Exporte um backup e remova itens antigos para evitar perda de dados.
          </p>
        )}
      </div>

      <div className="flex gap-2">
        <button type="button" onClick={() => { exportBackup(); refreshUsage(); }} className={btnCls}>
          <Download className="w-3.5 h-3.5" /> Exportar
        </button>
        <button type="button" onClick={() => fileRef.current && fileRef.current.click()} className={btnCls}>
          <Upload className="w-3.5 h-3.5" /> Importar
        </button>
        <button type="button" onClick={() => setPasteOpen((v) => !v)} className={btnCls}>
          <Copy className="w-3.5 h-3.5" /> Colar
        </button>
      </div>

      <input ref={fileRef} type="file" accept=".json,application/json" className="hidden" onChange={onFileChosen} />

      {pasteOpen && (
        <div className="space-y-2">
          <textarea
            value={pasteText}
            onChange={(e) => setPasteText(e.target.value)}
            placeholder="Cole aqui o conteúdo do backup"
            rows={4}
            className="w-full rounded-xl bg-zinc-950 border border-zinc-800 text-[11px] text-zinc-200 p-2.5 outline-none focus:border-emerald-500/60"
          />
          <button
            type="button"
            disabled={!pasteText.trim()}
            onClick={() => { stageImport(pasteText); setPasteText(''); setPasteOpen(false); }}
            className="w-full py-2 rounded-xl bg-emerald-500 text-zinc-950 text-xs font-extrabold disabled:opacity-40"
          >
            Validar backup colado
          </button>
        </div>
      )}

      {pendingImport && (
        <div className="rounded-2xl border border-amber-500/40 bg-amber-500/10 p-3 space-y-2">
          <p className="text-[11px] text-amber-200 leading-relaxed">
            Restaurar o backup de{' '}
            <strong>{pendingImport.exportedAt ? new Date(pendingImport.exportedAt).toLocaleString('pt-BR') : 'data desconhecida'}</strong>
            ? Os dados atuais serão substituídos (uma cópia automática do estado atual é guardada antes).
          </p>
          <div className="flex gap-2">
            <button type="button" onClick={() => setPendingImport(null)} className={btnCls}>
              Cancelar
            </button>
            <button
              type="button"
              onClick={confirmImport}
              className="flex-1 py-2.5 px-3 rounded-xl bg-amber-400 text-zinc-950 text-xs font-extrabold active:scale-95 transition"
            >
              Restaurar
            </button>
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(getSoftLogText());
            triggerToast('Log de falhas copiado');
          } catch (_) {
            triggerToast('Não foi possível copiar o log');
          }
        }}
        className="w-full py-2 rounded-xl border border-zinc-800 text-zinc-400 text-[11px] font-semibold active:scale-95 transition"
      >
        Copiar log de falhas (diagnóstico)
      </button>

      <p className="text-[10px] text-zinc-500 leading-relaxed">
        O backup inclui perfil, treinos, cardio, nutrição, finanças, notas e configurações. Arquivos de áudio das gravações
        ficam no aparelho e não entram no backup.
      </p>
    </section>
  );
}
