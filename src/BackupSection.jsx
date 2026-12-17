import { useEffect, useRef, useState } from 'react';
import { Download, Upload, Copy, HardDrive } from 'lucide-react';
import { Capacitor } from '@capacitor/core';
import { Filesystem, Directory, Encoding } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import {
  STORAGE_SOFT_LIMIT_BYTES,
  getStorageUsageBytes,
  buildBackupWithReport,
  inspectNativeAudio,
  applyBackupPayload,
  isValidBackupApp
} from './storage.js';
import { getSoftLogText } from './log.js';
import {
  AUTO_BACKUP_KEEP,
  AUDIO_KEY,
  PUBLIC_KEY,
  TIME_KEY,
  getPref,
  setPref,
  keepEnabledForExistingUsers,
  formatBackupDay,
  getLatestAutoBackup,
  isAutoBackupEnabled,
  listAutoBackups,
  runAutoBackupIfDue,
  setAutoBackupEnabled
} from './autoBackup.js';
import CollapsibleHeader from './components/CollapsibleHeader.jsx';
import { suppressBackgroundCollapse, useCollapseOnBackground } from './utils/backgroundCollapse.js';
import BottomSheet from './components/BottomSheet.jsx';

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
  const [audioInfo, setAudioInfo] = useState(null); // { count, totalBytes, missing } dos áudios nativos do Android
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState(false);
  const [autoOn, setAutoOn] = useState(() => isAutoBackupEnabled());
  const [autoList, setAutoList] = useState([]); // backups automáticos guardados no aparelho
  const [time, setTime] = useState(() => getPref(TIME_KEY, '00:00'));
  const [withAudio, setWithAudio] = useState(() => getPref(AUDIO_KEY) === '1');
  const [publicCopy, setPublicCopy] = useState(() => getPref(PUBLIC_KEY) === '1');
  const busyRef = useRef(false);
  busyRef.current = busy;
  // Decisões em andamento (restaurar? incluir áudios? texto colado) não podem ser recolhidas pelo app em segundo plano
  const pendingRef = useRef(false);
  pendingRef.current = !!pendingImport || !!audioInfo || !!pasteText.trim();
  // Como os demais cards: recolhe ao minimizar o app (exceto durante exportação, que abre a folha de compartilhar)
  useCollapseOnBackground(() => {
    if (busyRef.current || pendingRef.current) return;
    setOpen(false);
    setPasteOpen(false);
  });

  const pct = Math.min(100, Math.round((usage / STORAGE_SOFT_LIMIT_BYTES) * 100));
  const barColor = pct >= 90 ? 'bg-red-500' : pct >= 70 ? 'bg-amber-400' : 'bg-emerald-500';

  const cardCls =
    'border rounded-3xl p-5 space-y-4 mt-4 ' +
    (nightMode ? 'bg-zinc-900/60 border-zinc-800' : 'bg-[#181C26]/85 border-slate-700/70');
  const btnCls =
    'flex-1 flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl border border-zinc-700 bg-zinc-950/70 text-zinc-200 text-xs font-bold active:scale-95 transition';

  const refreshUsage = () => setUsage(getStorageUsageBytes());

  useEffect(() => {
    if (!open) return undefined;
    let alive = true;
    keepEnabledForExistingUsers()
      .then(listAutoBackups)
      .then((list) => {
        if (alive) {
          setAutoList(list);
          setAutoOn(isAutoBackupEnabled());
        }
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [open]);

  const toggleAutoBackup = async () => {
    const next = !autoOn;
    setAutoOn(next);
    setAutoBackupEnabled(next);
    if (next) {
      await runAutoBackupIfDue();
      try {
        setAutoList(await listAutoBackups());
      } catch (_) {
        /* lista some até a próxima abertura */
      }
    }
  };

  const saveNow = async () => {
    const res = await runAutoBackupIfDue({ force: true });
    if (res.publicError) triggerToast('Não foi possível salvar em Documentos/Axion');
    setAutoList(await listAutoBackups().catch(() => []));
  };

  const toggleAudio = async () => {
    setWithAudio(!withAudio);
    setPref(AUDIO_KEY, withAudio ? '0' : '1');
    await saveNow();
  };

  const togglePublic = async () => {
    if (!publicCopy) {
      try {
        const p = await Filesystem.requestPermissions();
        if (p.publicStorage !== 'granted') return triggerToast('Permissão de armazenamento negada');
      } catch (_) {
        /* Android recente não exige permissão */
      }
    }
    setPublicCopy(!publicCopy);
    setPref(PUBLIC_KEY, publicCopy ? '0' : '1');
    await saveNow();
  };

  const check = (on, onClick, label) => (
    <button type="button" role="checkbox" aria-checked={on} onClick={onClick} className="w-full flex items-center gap-2 text-left text-xs text-zinc-200">
      <span className={'w-4 h-4 shrink-0 rounded-md border flex items-center justify-center text-[10px] font-black ' + (on ? 'bg-emerald-400 border-emerald-300 text-zinc-950' : 'border-zinc-600')}>
        {on ? '✓' : ''}
      </span>
      {label}
    </button>
  );

  const stageLatestAutoBackup = async () => {
    try {
      const info = await getLatestAutoBackup();
      if (!info) {
        triggerToast('Nenhum backup automático válido encontrado');
        return;
      }
      setPendingImport(info.payload);
    } catch (_) {
      triggerToast('Não foi possível ler o backup automático');
    }
  };

  const exportBackup = async (includeAudio = false) => {
    setAudioInfo(null);
    setBusy(true);
    try {
      const { payload, report } = await buildBackupWithReport({ includeNativeAudio: includeAudio });
      const text = JSON.stringify(payload);
      const notes = [];
      if (report.nativeEmbedded) notes.push(report.nativeEmbedded + ' áudio(s) do Android incluído(s)');
      if (report.nativeMissing) notes.push(report.nativeMissing + ' áudio(s) não encontrado(s) no aparelho');
      if (report.nativeSkipped) notes.push('sem os áudios do Android');
      if (report.unresolvedAudio) notes.push(report.unresolvedAudio + ' áudio(s) não puderam ser lidos');
      const doneMsg = 'Backup exportado' + (notes.length ? ' — ' + notes.join(', ') : '');
      const stamp = new Date().toISOString().slice(0, 10);
      const fileName = `axion-backup-${stamp}.json`;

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
            title: 'Backup Axion',
            text: 'Backup do Axion (' + stamp + ')',
            url: written.uri,
            dialogTitle: 'Salvar backup'
          });
          triggerToast(doneMsg);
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
          await navigator.share({ files: [file], title: 'Backup Axion' });
          triggerToast(doneMsg);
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
    } finally {
      setBusy(false);
    }
  };

  // No Android, primeiro vê se há gravações de voz (arquivos) e deixa o usuário escolher incluir ou não,
  // porque elas deixam o arquivo de backup bem maior.
  const onExportClick = async () => {
    if (busy) return;
    if (Capacitor.isNativePlatform()) {
      setBusy(true);
      let info = null;
      try {
        info = await inspectNativeAudio();
      } catch (_) {
        info = null;
      }
      setBusy(false);
      if (info && info.count > 0) {
        setAudioInfo(info);
        return;
      }
      await exportBackup(true); // sem arquivos de áudio legíveis: só registra eventuais ausentes
    } else {
      await exportBackup(false);
    }
    refreshUsage();
  };

  const stageImport = (text) => {
    try {
      const payload = JSON.parse(String(text || '').trim());
      if (!payload || !isValidBackupApp(payload.app) || !payload.state) {
        throw new Error('Arquivo não é um backup válido do Axion.');
      }
      setPendingImport(payload);
      setOpen(true);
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

      <CollapsibleHeader
        icon={HardDrive}
        title="Backup e armazenamento"
        summary={`${formatBytes(usage)} de ~${formatBytes(STORAGE_SOFT_LIMIT_BYTES)} (${pct}%)${pct >= 70 ? ' • quase cheio' : ''}`}
        open={open}
        onToggle={() => {
          setOpen((v) => !v);
          refreshUsage();
        }}
      />

      <BottomSheet open={open} onClose={() => setOpen(false)} title="Backup e armazenamento">
<div className="space-y-3">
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
        <button type="button" onClick={onExportClick} disabled={busy} className={btnCls + ' disabled:opacity-50'}>
          <Download className="w-3.5 h-3.5" /> {busy ? 'Aguarde…' : 'Exportar'}
        </button>
        <button
          type="button"
          onClick={() => {
            suppressBackgroundCollapse();
            if (fileRef.current) fileRef.current.click();
          }}
          className={btnCls}
        >
          <Upload className="w-3.5 h-3.5" /> Importar
        </button>
        <button type="button" onClick={() => setPasteOpen((v) => !v)} className={btnCls}>
          <Copy className="w-3.5 h-3.5" /> Colar
        </button>
      </div>

      {audioInfo && (
        <div className="rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-3 space-y-2">
          <p className="text-[11px] text-emerald-100 leading-relaxed">
            Há <strong>{audioInfo.count}</strong> gravação(ões) de voz do Android ({formatBytes(audioInfo.totalBytes)}).
            Incluí-las deixa o backup com cerca de <strong>{formatBytes(Math.round(audioInfo.totalBytes * 1.37))}</strong> a mais.
            {audioInfo.missing > 0 ? ' ' + audioInfo.missing + ' arquivo(s) não foi(ram) encontrado(s) e ficará(ão) de fora.' : ''}
          </p>
          {audioInfo.totalBytes > 40 * 1024 * 1024 && (
            <p className="text-[11px] text-amber-300 leading-relaxed">
              Arquivo grande: pode demorar e falhar em aparelhos com pouca memória. Se falhar, exporte sem áudios.
            </p>
          )}
          <div className="flex gap-2">
            <button type="button" onClick={() => setAudioInfo(null)} className={btnCls}>
              Cancelar
            </button>
            <button type="button" onClick={() => exportBackup(false)} className={btnCls}>
              Sem áudios
            </button>
            <button
              type="button"
              onClick={async () => { await exportBackup(true); refreshUsage(); }}
              className="flex-1 py-2.5 px-3 rounded-xl bg-emerald-400 text-zinc-950 text-xs font-extrabold active:scale-95 transition"
            >
              Incluir áudios
            </button>
          </div>
        </div>
      )}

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

      <div className="rounded-2xl border border-zinc-800 bg-zinc-950/70 p-3 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <span className="text-xs font-bold text-zinc-100 block">Backup automático diário</span>
            <span className="text-[10px] text-zinc-400 block">
              Guarda os {AUTO_BACKUP_KEEP} últimos no aparelho
            </span>
          </div>
          <button
            type="button"
            data-testid="auto-backup-toggle"
            onClick={toggleAutoBackup}
            className={'px-3 py-1.5 rounded-xl text-[11px] font-extrabold border transition shrink-0 ' + (
              autoOn ? 'bg-emerald-400 text-zinc-950 border-emerald-300' : 'bg-zinc-900 text-zinc-300 border-zinc-700'
            )}
          >
            {autoOn ? 'Ativado' : 'Desativado'}
          </button>
        </div>
        {autoOn && (
          <div className="space-y-2">
            <label className="flex items-center justify-between text-xs text-zinc-200">
              Fazer a partir das
              <input
                type="time"
                value={time}
                onChange={(e) => {
                  const v = e.target.value || '00:00';
                  setTime(v);
                  setPref(TIME_KEY, v);
                }}
                className="rounded-lg bg-zinc-900 border border-zinc-700 px-2 py-1 text-zinc-100 [color-scheme:dark]"
              />
            </label>
            <p className="text-[10px] text-zinc-500">É feito quando o app estiver aberto depois desse horário.</p>
            {check(withAudio, toggleAudio, 'Incluir áudios (arquivos maiores)')}
            {Capacitor.isNativePlatform() && check(publicCopy, togglePublic, 'Salvar cópia em Documentos/Axion')}
          </div>
        )}
        <p className="text-[10px] text-zinc-400 leading-relaxed">
          Salvo na área privada do app (files/auto-backups), que é apagada ao desinstalar.
          {publicCopy ? ' A cópia em Documentos/Axion não é criptografada e pode ser lida por outros apps com acesso aos arquivos. Após reinstalar, restaure-a por Importar.' : ''}
        </p>
        <p className="text-[11px] text-zinc-400 tabular-nums">
          {autoList.length
            ? 'Guardados: ' + autoList.map((b) => formatBackupDay(b.day)).join(' • ')
            : 'Nenhum backup automático guardado ainda.'}
        </p>
        <button
          type="button"
          data-testid="restore-auto-backup"
          disabled={autoList.length === 0}
          onClick={stageLatestAutoBackup}
          className={btnCls + ' w-full disabled:opacity-40'}
        >
          Restaurar o último backup
        </button>
      </div>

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
        O backup inclui perfil, treinos, cardio, nutrição, finanças, notas, diário e configurações. Os áudios gravados
        entram junto, mas no Android você escolhe incluir ou não, pois deixam o arquivo bem maior. Permissões do
        Android (notificações, alarme exato, microfone, passos) não fazem parte do backup e precisam ser concedidas de novo.
      </p>
      </div>
</BottomSheet>

      {/* Fica por último e sempre montado (display:none não ocupa espaço no layout). Sempre montado: se o painel recolher enquanto o seletor está aberto, o onChange ainda é entregue */}
      <input ref={fileRef} type="file" accept="*/*" className="hidden" onChange={onFileChosen} />
    </section>
  );
}
