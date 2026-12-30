import { SwitchTrack } from './components/Switch.jsx';
import { PickerInput } from './components/Themed.jsx';
import { flashAndScroll } from './utils/flash.js';
import { useEffect, useRef, useState } from 'react';
import { Download, Upload, Copy, HardDrive, Database, History, CalendarDays, Info, ShieldAlert, Clock, BarChart2, ChevronRight, Mic, FolderDown, Lock } from 'lucide-react';
import { Capacitor } from '@capacitor/core';
import { Filesystem, Directory, Encoding } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import {
  STORAGE_SOFT_LIMIT_BYTES,
  getStorageUsageBytes,
  buildBackupWithReport,
  inspectNativeAudio,
  applyBackupPayload,
  isValidBackupApp,
  getPreImportBackup,
  getMediaUsage
} from './storage.js';
import { BACKUP_PASSWORD_MIN, decryptBackup, encryptBackup, isEncryptedBackup } from './utils/backupCrypto.js';
import { markExternalBackup, takeOpenBackupRequest } from './utils/backupStatus.js';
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
  getAutoBackup,
  getAutoBackupsBytes,
  isAutoBackupEnabled,
  listAutoBackups,
  runAutoBackupIfDue,
  setAutoBackupEnabled
} from './autoBackup.js';
import AutoBackupInvite from './AutoBackupInvite.jsx';
import CollapsibleHeader from './components/CollapsibleHeader.jsx';
import { suppressBackgroundCollapse, useCollapseOnBackground } from './utils/backgroundCollapse.js';
import { getTodayKey } from './utils/dates.js';
import CsvExport from './components/CsvExport.jsx';
import BottomSheet from './components/BottomSheet.jsx';
import { INCOMING_EVENT, takeIncomingBackup } from './incomingBackup.js';

function formatBytes(n) {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(0)} KB`;
  return `${(n / (1024 * 1024)).toFixed(2)} MB`;
}

export default function BackupSection({ triggerToast = () => {} }) {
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
  const [details, setDetails] = useState(false);
  const [protect, setProtect] = useState(false);
  const [password, setPassword] = useState('');
  const [password2, setPassword2] = useState('');
  const [lockedBackup, setLockedBackup] = useState(null); // arquivo protegido aguardando a senha
  const [unlockPassword, setUnlockPassword] = useState('');
  const [undoCopy, setUndoCopy] = useState(null);
  const [extra, setExtra] = useState(null); // espaço fora dos dados: mídia, vídeo, gravações, backups
  const busyRef = useRef(false);
  busyRef.current = busy;
  // Decisões em andamento (restaurar? incluir áudios? texto colado) não podem ser recolhidas pelo app em segundo plano
  const pendingRef = useRef(false);
  pendingRef.current = !!pendingImport || !!lockedBackup || !!password || !!audioInfo || !!pasteText.trim();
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
    'bg-zinc-900/60 border-zinc-800';
  const btnCls =
    'flex-1 flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl border border-zinc-700 bg-zinc-950/70 text-zinc-200 text-xs font-bold active:scale-95 transition';

  const box = 'rounded-3xl border border-zinc-800 bg-zinc-900/60 p-4';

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

  useEffect(() => {
    if (!open) return undefined;
    let alive = true;
    getPreImportBackup().then((c) => alive && setUndoCopy(c));
    Promise.all([getMediaUsage(), inspectNativeAudio().catch(() => ({ count: 0, totalBytes: 0 })), getAutoBackupsBytes().catch(() => 0)])
      .then(([m, a, backups]) => alive && setExtra({ ...m, audio: a.totalBytes, audioCount: a.count, backups }));
    return () => {
      alive = false;
    };
  }, [open, autoList]);

  const stageAutoBackup = async (name) => {
    const payload = await getAutoBackup(name);
    if (!payload) return triggerToast('Este backup não pôde ser lido');
    setPendingImport(payload);
  };

  const toggleAutoBackup = async (next = !autoOn) => {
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

  const check = (on, onClick, label, Icon, hint) => (
    <button type="button" role="switch" aria-checked={on} onClick={onClick} className="w-full flex items-center gap-3 text-left text-sm font-semibold text-zinc-100">
      <span className="w-10 h-10 shrink-0 rounded-2xl border bg-zinc-500/15 border-zinc-500/35 flex items-center justify-center"><Icon className="w-5 h-5 text-zinc-300" /></span>
      <span className="min-w-0 flex-1">
        <span className="block">{label}</span>
        {hint && <span className="block text-xs font-normal text-zinc-400">{hint}</span>}
      </span>
      <span className="w-[86px] shrink-0 flex justify-center"><SwitchTrack on={on} /></span>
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

  // Com a proteção marcada, a senha precisa estar correta antes de gerar qualquer arquivo.
  const passwordProblem = () => {
    if (!protect) return '';
    if (password.length < BACKUP_PASSWORD_MIN) return `A senha precisa ter pelo menos ${BACKUP_PASSWORD_MIN} caracteres`;
    if (password !== password2) return 'As senhas não são iguais';
    return '';
  };

  const finishExport = () => {
    markExternalBackup();
    setPassword('');
    setPassword2('');
  };

  const exportBackup = async (includeAudio = false) => {
    const problem = passwordProblem();
    if (problem) return triggerToast(problem);
    setAudioInfo(null);
    setBusy(true);
    try {
      const { payload, report } = await buildBackupWithReport({ includeNativeAudio: includeAudio });
      const text = JSON.stringify(protect ? await encryptBackup(payload, password) : payload);
      const notes = [];
      if (report.nativeEmbedded) notes.push(report.nativeEmbedded + ' áudio(s) do Android incluído(s)');
      if (report.nativeMissing) notes.push(report.nativeMissing + ' áudio(s) não encontrado(s) no aparelho');
      if (report.nativeSkipped) notes.push('sem os áudios do Android');
      if (report.video === 'big') notes.push('sem o vídeo do avatar (maior que 30 MB)');
      if (report.video === 'missing') notes.push('vídeo do avatar não encontrado');
      if (report.unresolvedAudio) notes.push(report.unresolvedAudio + ' áudio(s) não puderam ser lidos');
      const doneMsg = 'Backup exportado' + (protect ? ' com senha' : '') + (notes.length ? ' — ' + notes.join(', ') : '');
      const stamp = getTodayKey();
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
          finishExport();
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
          finishExport();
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
      finishExport();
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
    const problem = passwordProblem();
    if (problem) return triggerToast(problem);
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
      setPendingImport(null);
      setLockedBackup(null);
      setUnlockPassword('');
      if (isEncryptedBackup(payload)) {
        setLockedBackup(payload);
        setOpen(true);
        return;
      }
      if (!payload || !isValidBackupApp(payload.app) || !payload.state) {
        throw new Error('Arquivo não é um backup válido do Axion.');
      }
      setPendingImport(payload);
      setOpen(true);
    } catch (e) {
      triggerToast(e && e.message ? e.message : 'Backup inválido');
    }
  };

  const unlockBackup = async () => {
    setBusy(true);
    try {
      const payload = await decryptBackup(lockedBackup, unlockPassword);
      if (!payload || !isValidBackupApp(payload.app) || !payload.state) throw new Error('Arquivo não é um backup válido do Axion.');
      setPendingImport(payload);
      setLockedBackup(null);
      setUnlockPassword('');
    } catch (e) {
      triggerToast(e && e.message ? e.message : 'Backup inválido');
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    if (!takeOpenBackupRequest()) return;
    flashAndScroll('section-backup', { flash: false });
    setTimeout(() => setOpen(true), 650);
  }, []);

  const inputCls = 'w-full rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-100 p-2.5 outline-none focus:border-emerald-500/60';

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

  // Arquivo aberto por fora do app: passa pela mesma validação e só restaura após confirmação.
  useEffect(() => {
    const receive = () => {
      const incoming = takeIncomingBackup();
      if (!incoming) return;
      if (incoming.error) triggerToast(incoming.error);
      else stageImport(incoming.text);
    };
    receive();
    window.addEventListener(INCOMING_EVENT, receive);
    return () => window.removeEventListener(INCOMING_EVENT, receive);
  }, []);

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
    <section id="section-backup" className={cardCls}>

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

      <BottomSheet
        open={open}
        onClose={() => setOpen(false)}
        title={
          <span className="flex items-center gap-4">
            <span className="w-10 h-10 shrink-0 rounded-2xl border bg-emerald-500/15 border-emerald-500/35 flex items-center justify-center"><Database className="w-5 h-5 text-emerald-400" /></span>
            Backup e armazenamento
          </span>
        }
      >
<div className="space-y-3">
      <div className="space-y-1.5">
        <p className="text-base font-bold text-zinc-100">Dados do app</p>
        <div className="flex justify-between items-baseline tabular-nums">
          <span className="text-xl font-bold text-zinc-100">{formatBytes(usage)}</span>
          <span className="text-sm text-zinc-400">de {formatBytes(STORAGE_SOFT_LIMIT_BYTES).replace('.00', '')} ({pct}%)</span>
        </div>
        <div className="h-2.5 rounded-full bg-zinc-800 overflow-hidden">
          <div className={'h-full rounded-full transition-all ' + barColor} style={{ width: Math.max(2, pct) + '%' }} />
        </div>
        {extra && (
          <div data-testid="usage-extra" className="text-xs text-zinc-400 tabular-nums">
            {[['Gravações de voz', extra.audio], ['Fotos e mídia', extra.media], ['Vídeo do avatar', extra.video], ['Backups automáticos', extra.backups]]
              .filter(([, v]) => v > 0)
              .map(([label, v]) => (
                <p key={label} className="flex justify-between"><span>{label}</span><span>{formatBytes(v)}</span></p>
              ))}
          </div>
        )}
        {pct >= 70 && (
          <p className="text-[11px] text-amber-300">O armazenamento está ficando cheio. Exporte um backup e remova itens antigos.</p>
        )}
      </div>

      <div className="grid grid-cols-3 gap-2">
        <button type="button" onClick={onExportClick} disabled={busy} className="flex items-center justify-center gap-2 py-3.5 rounded-full border border-zinc-700 bg-zinc-900/60 text-zinc-100 text-xs font-semibold active:scale-95 transition disabled:opacity-50">
          <Download className="w-4 h-4" /> {busy ? 'Aguarde…' : 'Exportar'}
        </button>
        <button type="button" onClick={() => { suppressBackgroundCollapse(); if (fileRef.current) fileRef.current.click(); }} className="flex items-center justify-center gap-2 py-3.5 rounded-full border border-zinc-700 bg-zinc-900/60 text-zinc-100 text-xs font-semibold active:scale-95 transition disabled:opacity-50">
          <Upload className="w-4 h-4" /> Importar
        </button>
        <button type="button" onClick={() => setPasteOpen((v) => !v)} className="flex items-center justify-center gap-2 py-3.5 rounded-full border border-zinc-700 bg-zinc-900/60 text-zinc-100 text-xs font-semibold active:scale-95 transition disabled:opacity-50">
          <Copy className="w-4 h-4" /> Colar
        </button>
      </div>

      <CsvExport triggerToast={triggerToast} />

      {lockedBackup && (
        <div className="rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-3 space-y-2">
          <p className="text-xs text-zinc-100">Este backup é protegido. Digite a senha.</p>
          <input type="password" autoComplete="off" aria-label="Senha para abrir o backup" value={unlockPassword} onChange={(e) => setUnlockPassword(e.target.value)} className={inputCls} />
          <div className="flex gap-2">
            <button type="button" onClick={() => { setLockedBackup(null); setUnlockPassword(''); }} className={btnCls}>Cancelar</button>
            <button type="button" disabled={busy || !unlockPassword} onClick={unlockBackup} className="flex-1 py-2.5 px-3 rounded-xl bg-emerald-400 text-zinc-950 text-xs font-extrabold disabled:opacity-40">
              {busy ? 'Aguarde…' : 'Abrir'}
            </button>
          </div>
        </div>
      )}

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
        <div ref={(el) => el?.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' })} className="rounded-2xl border border-amber-500/40 bg-amber-500/10 p-3 space-y-2">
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

      <div className={box}>
        <div className="flex items-center gap-3">
          <span className="w-10 h-10 shrink-0 rounded-2xl border bg-emerald-500/15 border-emerald-500/35 flex items-center justify-center"><History className="w-5 h-5 text-emerald-400" /></span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold text-zinc-100">Backup automático</p>
            <p className="text-xs text-zinc-400">Salva os {AUTO_BACKUP_KEEP} backups mais recentes.</p>
          </div>
          <button
            type="button"
            data-testid="auto-backup-toggle"
            onClick={() => toggleAutoBackup()}
            className={'w-[86px] py-2 rounded-full text-xs font-extrabold border shrink-0 ' + (autoOn ? 'bg-emerald-400 text-zinc-950 border-emerald-300' : 'bg-zinc-900 text-zinc-300 border-zinc-700')}
          >
            {autoOn ? 'Ativado' : 'Desativado'}
          </button>
        </div>
        <fieldset disabled={!autoOn} className={autoOn ? '' : 'opacity-50'}>
            <div className="flex items-center gap-3 border-y border-zinc-800 my-3 py-3">
              <span className="w-10 h-10 shrink-0 rounded-2xl border bg-zinc-500/15 border-zinc-500/35 flex items-center justify-center"><CalendarDays className="w-5 h-5 text-zinc-300" /></span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-zinc-100">Executar após</p>
                <p className="text-xs text-zinc-400">O backup será realizado quando você abrir o app após esse horário.</p>
              </div>
              <PickerInput
                type="time"
                disabled={!autoOn}
                aria-label="Executar após"
                value={time}
                onChange={(e) => {
                  const v = e.target.value || '00:00';
                  setTime(v);
                  setPref(TIME_KEY, v);
                }}
                className="w-[86px] shrink-0 text-center rounded-2xl bg-zinc-900 border border-zinc-700 px-2 py-2 text-sm font-bold text-zinc-100 [color-scheme:dark] [&::-webkit-calendar-picker-indicator]:hidden"
              />
            </div>
            <div className="space-y-3">
              {check(withAudio, toggleAudio, 'Incluir áudios', Mic)}
              {!withAudio && extra?.audioCount > 0 && (
                <p className="pl-[52px] text-[11px] text-amber-300">{extra.audioCount} gravação(ões) de voz ficam fora do backup automático.</p>
              )}
              {check(publicCopy, togglePublic, 'Cópia em Documentos', FolderDown, 'Salva na pasta Axion.')}
              <p className="flex gap-3 text-[11px] text-zinc-400">
                <span className="w-10 h-10 shrink-0 rounded-2xl border bg-zinc-500/15 border-zinc-500/35 flex items-center justify-center"><Info className="w-5 h-5 text-zinc-300" /></span>
                Os arquivos de áudio podem aumentar consideravelmente o tamanho do backup.
              </p>
            </div>
        </fieldset>
        <div className="border-t border-zinc-800 mt-3 pt-3 space-y-3">
          {check(protect, () => { setProtect(!protect); setPassword(''); setPassword2(''); }, 'Senha na exportação', Lock, 'Protege o arquivo exportado.')}
          {protect && (
            <div className="space-y-2">
              <input type="password" autoComplete="new-password" aria-label="Senha do backup" placeholder={`Senha (mínimo ${BACKUP_PASSWORD_MIN} caracteres)`} value={password} onChange={(e) => setPassword(e.target.value)} className={inputCls} />
              <input type="password" autoComplete="new-password" aria-label="Repetir senha" placeholder="Repetir senha" value={password2} onChange={(e) => setPassword2(e.target.value)} className={inputCls} />
              <p className="text-[11px] text-amber-300 leading-relaxed">Guarde a senha. Sem ela não é possível restaurar este arquivo.</p>
            </div>
          )}
        </div>
      </div>

      <div className={box + ' flex gap-3'}>
        <span className="w-10 h-10 shrink-0 rounded-2xl border bg-zinc-500/15 border-zinc-500/35 flex items-center justify-center"><Info className="w-5 h-5 text-zinc-300" /></span>
        <div>
          <p className="text-sm font-semibold text-zinc-100">Onde os backups ficam</p>
          <p className="text-xs text-zinc-400 leading-relaxed">Na pasta interna do app (files/auto-backups), apagada ao desinstalar. A cópia opcional fica em Documentos/Axion.</p>
        </div>
      </div>
      <div className={box + ' flex gap-3'}>
        <span className="w-10 h-10 shrink-0 rounded-2xl border bg-amber-500/15 border-amber-500/35 flex items-center justify-center"><ShieldAlert className="w-5 h-5 text-amber-400" /></span>
        <div>
          <p className="text-sm font-semibold text-zinc-100">Atenção à segurança</p>
          <p className="text-xs text-zinc-400 leading-relaxed">A cópia em Documentos/Axion não é criptografada e pode ser acessada por outros aplicativos.</p>
        </div>
      </div>

      <p className="flex items-center gap-3 px-2 text-sm text-zinc-300">
        <Clock className="w-5 h-5 text-zinc-400" />
        {autoList.length ? 'Último backup: ' + formatBackupDay(autoList[0].day) : 'Nenhum backup automático ainda.'}
      </p>
      <button
        type="button"
        data-testid="restore-auto-backup"
        disabled={autoList.length === 0}
        onClick={stageLatestAutoBackup}
        className="w-full flex items-center justify-center gap-3 py-3.5 rounded-full border border-emerald-500/70 text-zinc-100 text-sm font-bold active:scale-95 transition disabled:opacity-40"
      >
        <History className="w-5 h-5" /> Restaurar o último backup
      </button>
      {autoList.length > 1 && (
        <div className="space-y-2">
          <p className="px-2 text-xs text-zinc-400">Backups anteriores</p>
          {autoList.slice(1).map((b) => (
            <button key={b.name} type="button" data-testid="restore-older-backup" onClick={() => stageAutoBackup(b.name)} className="w-full py-3 rounded-full border border-zinc-700 text-zinc-200 text-xs font-semibold active:scale-95 transition">
              Restaurar o de {formatBackupDay(b.day)}
            </button>
          ))}
        </div>
      )}
      {undoCopy && (
        <button type="button" data-testid="undo-restore" onClick={() => setPendingImport(undoCopy)} className="w-full py-3 rounded-full border border-amber-500/70 text-zinc-100 text-xs font-bold active:scale-95 transition">
          Desfazer a última restauração
        </button>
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
        className="w-full flex items-center justify-center gap-3 py-3 rounded-full border border-zinc-700 text-zinc-300 text-xs font-semibold active:scale-95 transition"
      >
        <BarChart2 className="w-4 h-4" /> Copiar log de falhas (diagnóstico)
      </button>

      <button type="button" aria-expanded={details} onClick={() => setDetails((v) => !v)} className={box + ' w-full flex items-center gap-4 text-left'}>
        <span className="w-10 h-10 shrink-0 rounded-2xl border bg-zinc-500/15 border-zinc-500/35 flex items-center justify-center"><Database className="w-5 h-5 text-zinc-300" /></span>
        <span className="flex-1">
          <span className="block text-sm font-semibold text-zinc-100">O que está incluído no backup</span>
          <span className="block text-xs text-zinc-400">Perfil, treinos, cardio, nutrição, finanças, notas, diário e configurações.</span>
          {details && (
            <span className="block text-xs text-zinc-400 mt-2">
              Na exportação manual no Android, você escolhe se inclui os áudios. Permissões (notificações, alarme exato, microfone, passos) não entram e precisam ser concedidas de novo.
            </span>
          )}
        </span>
        <ChevronRight className={'w-5 h-5 shrink-0 text-zinc-400 transition-transform ' + (details ? 'rotate-90' : '')} />
      </button>
      </div>
</BottomSheet>
      <AutoBackupInvite show={open} onChoose={toggleAutoBackup} />

      {/* Fica por último e sempre montado (display:none não ocupa espaço no layout). Sempre montado: se o painel recolher enquanto o seletor está aberto, o onChange ainda é entregue */}
      <input ref={fileRef} type="file" accept="*/*" className="hidden" onChange={onFileChosen} />
    </section>
  );
}
