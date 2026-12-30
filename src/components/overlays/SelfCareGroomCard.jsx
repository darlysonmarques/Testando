import { PickerInput } from '../Themed.jsx';
import { useOpenRequest, scrollInSheet } from '../../utils/openRequest.js';
import React, { useMemo, useState } from 'react';
import { Scissors, Smile, Eye, Hand, Sparkles, Star, Check, Clock, Bell, ChevronDown, Plus } from 'lucide-react';
import BottomSheet from '../BottomSheet.jsx';
import { ABRIR_BTN_CLASS } from '../abrirButton.js';
import { SELFCARE_GROOM_PRESETS } from '../../data/constants.js';
import {
  applyGenericDateMask,
  formatIsoGenericDateToBr,
  formatShortDatePt,
  getTodayKey,
  parseBrGenericDateToIso
} from '../../utils/dates.js';
import {
  addDaysToDateKey,
  sortSelfCareGroomItems,
  summarizeSelfCareGroom
} from '../../utils/selfcare.js';
import { requestNotificationPermissionOnDemand } from '../../utils/permissionDemand.js';
import { sanitizeIntMax } from '../../utils/sanitizers.js';
import { logSoft } from '../../log.js';

const GROOM_ICONS = {
  hair: Scissors,
  beard: Smile,
  eyebrow: Eye,
  nails: Hand,
  waxing: Sparkles,
  other: Star
};

const renderGroomIcon = (iconId, cls = 'w-4 h-4') => {
  const Icon = GROOM_ICONS[iconId] || Star;
  return <Icon className={cls} />;
};

const STATUS_CHIP = {
  overdue: 'bg-rose-500/15 border-rose-500/35 text-rose-300',
  today: 'bg-amber-500/15 border-amber-500/35 text-amber-300',
  soon: 'bg-sky-500/15 border-sky-500/35 text-sky-300',
  ok: 'bg-zinc-800/80 border-zinc-700 text-zinc-300',
  done: 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300',
  inactive: 'bg-zinc-900 border-zinc-800 text-zinc-500'
};

const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

// Já abre com o primeiro tipo selecionado e o nome/intervalo dele preenchidos.
const emptyForm = () => ({
  icon: SELFCARE_GROOM_PRESETS[0].id,
  title: SELFCARE_GROOM_PRESETS[0].label,
  interval: String(SELFCARE_GROOM_PRESETS[0].intervalDays),
  intervalTouched: false,
  lastDoneBr: '',
  time: '',
  reminder: false,
  remindDayBefore: false,
  paused: false
});

/**
 * Card "Cuidados pessoais" (aba Rotinas do Autocuidado) + Sheet com a lista (checkbox) e o formulário.
 * Cores só com classes que o tema dourado já remapeia (emerald/sky/amber/rose/zinc).
 */
export default function SelfCareGroomCard({ state, triggerToast, onSave, onDelete, onToggleDone }) {
  const [sheetOpen, setSheetOpen] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [deleteArmed, setDeleteArmed] = useState(false);
  useOpenRequest('groom', (id) => {
    setTimeout(() => document.getElementById('section-groom')?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 120);
    return () => {
      setSheetOpen(true);
      scrollInSheet('groom-' + id);
    };
  });

  const todayKey = getTodayKey();
  const items = Array.isArray(state?.selfCareGroomItems) ? state.selfCareGroomItems : [];
  const logs = state?.selfCareGroomLogs && typeof state.selfCareGroomLogs === 'object' ? state.selfCareGroomLogs : {};

  const sorted = useMemo(() => sortSelfCareGroomItems(items, logs, todayKey), [items, logs, todayKey]);
  const summary = useMemo(() => summarizeSelfCareGroom(items, logs, todayKey), [items, logs, todayKey]);

  const setField = (patch) => setForm((prev) => ({ ...prev, ...patch }));
  const validTime = TIME_RE.test(form.time);

  const closeForm = () => {
    setFormOpen(false);
    setEditingId(null);
    setForm(emptyForm());
    setDeleteArmed(false);
  };

  const openNew = () => {
    setEditingId(null);
    setForm(emptyForm());
    setDeleteArmed(false);
    setFormOpen(true);
  };

  const openEdit = (item) => {
    setEditingId(item.id);
    setForm({
      icon: item.icon || 'other',
      title: item.title,
      interval: String(item.intervalDays),
      intervalTouched: true,
      lastDoneBr: formatIsoGenericDateToBr(item.lastDoneDate),
      time: item.time || '',
      reminder: Boolean(item.reminderEnabled),
      remindDayBefore: Boolean(item.remindDayBefore),
      paused: item.active === false
    });
    setDeleteArmed(false);
    setFormOpen(true);
  };

  const pickPreset = (preset) => {
    const presetLabels = SELFCARE_GROOM_PRESETS.map((p) => p.label);
    setForm((prev) => ({
      ...prev,
      icon: preset.id,
      title: !prev.title.trim() || presetLabels.includes(prev.title) ? (preset.id === 'other' ? '' : preset.label) : prev.title,
      interval: prev.intervalTouched ? prev.interval : String(preset.intervalDays)
    }));
  };

  const handleSubmit = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    const intervalDays = parseInt(form.interval, 10);
    if (!Number.isFinite(intervalDays) || intervalDays < 1) {
      triggerToast('Informe de quantos em quantos dias');
      return;
    }
    let lastDoneDate = '';
    if (form.lastDoneBr.trim()) {
      lastDoneDate = parseBrGenericDateToIso(form.lastDoneBr);
      if (!lastDoneDate) {
        triggerToast('Data da última vez inválida');
        return;
      }
    }
    const reminderEnabled = form.reminder && validTime;
    const ok = onSave(
      {
        title: form.title,
        icon: form.icon,
        intervalDays,
        lastDoneDate,
        reminderEnabled,
        time: validTime ? form.time : '',
        remindDayBefore: reminderEnabled && form.remindDayBefore,
        active: !form.paused
      },
      editingId
    );
    if (ok) closeForm();
  };

  const handleDelete = () => {
    if (!deleteArmed) {
      setDeleteArmed(true);
      return;
    }
    onDelete(editingId);
    closeForm();
  };

  const toggleRowClass = (on) =>
    'w-5 h-5 rounded-lg border flex items-center justify-center shrink-0 transition ' +
    (on ? 'bg-emerald-500 border-emerald-400 text-zinc-950' : 'bg-zinc-950 border-zinc-700 text-transparent');

  const sectionLabel = 'text-[10px] font-bold uppercase tracking-wider text-zinc-400 block mb-1.5';
  const inputClass =
    'w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-xs font-medium text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-emerald-500/60';

  const nextItem = sorted.find(({ status }) => status.state !== 'inactive' && !status.doneToday);

  return (
    <>
      {/* Card (aba Rotinas, abaixo de "Produtos associados") */}
      <section className="bg-zinc-900/60 border border-zinc-800/80 rounded-3xl p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Scissors className="w-4 h-4 text-emerald-400 shrink-0" />
            <div className="min-w-0">
              <h4 className="text-sm font-extrabold text-zinc-100">Cuidados pessoais</h4>
              <p className="text-[10px] text-zinc-400 apx-wrap">
                {items.length === 0
                  ? 'Cabelo, barba, sobrancelha e mais, com lembrete'
                  : nextItem
                  ? `${nextItem.item.title}: ${nextItem.status.label.toLowerCase()}`
                  : 'Tudo em dia'}
              </p>
            </div>
          </div>
          <button data-abrir type="button" onClick={() => setSheetOpen(true)} className={ABRIR_BTN_CLASS}>
            Abrir
          </button>
        </div>

        {summary.total > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {summary.overdue > 0 && (
              <span className={'px-2 py-0.5 rounded-full border text-[10px] font-bold ' + STATUS_CHIP.overdue}>
                {summary.overdue} {summary.overdue === 1 ? 'atrasado' : 'atrasados'}
              </span>
            )}
            {summary.dueToday > 0 && (
              <span className={'px-2 py-0.5 rounded-full border text-[10px] font-bold ' + STATUS_CHIP.today}>
                {summary.dueToday} para hoje
              </span>
            )}
            {summary.ok > 0 && (
              <span className={'px-2 py-0.5 rounded-full border text-[10px] font-bold ' + STATUS_CHIP.done}>
                {summary.ok} em dia
              </span>
            )}
          </div>
        )}
      </section>

      {/* Sheet: lista com checkbox */}
      <BottomSheet
        open={sheetOpen}
        onClose={() => {
          closeForm();
          setSheetOpen(false);
        }}
        title="Cuidados pessoais"
        subtitle="Marque quando fizer: a contagem do próximo recomeça"
        zIndexClass="z-[70]"
      >
        <div className="space-y-3">
          {sorted.length === 0 ? (
            <button
              type="button"
              onClick={openNew}
              className="w-full p-3.5 rounded-2xl bg-zinc-950/70 border border-dashed border-zinc-800 text-xs text-zinc-400 hover:text-zinc-200 hover:border-zinc-700 transition"
            >
              Adicione cortar cabelo, fazer a barba, sobrancelha e outros cuidados para receber lembretes.
            </button>
          ) : (
            <div className="space-y-2">
              {sorted.map(({ item, status }) => {
                const chipKey = status.doneToday ? 'done' : status.state;
                const paused = status.state === 'inactive';
                return (
                  <div
                    key={'groom_' + item.id}
                    id={'groom-' + item.id}
                    className="flex items-center gap-2.5 p-3 rounded-2xl bg-zinc-950/85 border border-zinc-800/80"
                  >
                    <button
                      type="button"
                      onClick={() => openEdit(item)}
                      className="flex-1 min-w-0 flex items-center gap-2.5 text-left"
                    >
                      <div className="w-8 h-8 rounded-xl border bg-emerald-500/15 text-emerald-300 border-emerald-500/30 flex items-center justify-center shrink-0">
                        {renderGroomIcon(item.icon, 'w-4 h-4')}
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-zinc-100 apx-wrap">{item.title}</p>
                        <p className="text-[10px] text-zinc-400 apx-wrap tabular-nums">
                          A cada {item.intervalDays} {item.intervalDays === 1 ? 'dia' : 'dias'}
                          {status.lastKey ? ` · última: ${formatShortDatePt(status.lastKey)}` : ' · sem registro'}
                        </p>
                      </div>
                    </button>
                    <span
                      className={
                        'px-2 py-0.5 rounded-full border text-[10px] font-bold whitespace-nowrap shrink-0 ' +
                        STATUS_CHIP[chipKey]
                      }
                    >
                      {status.label}
                    </span>
                    <button
                      type="button"
                      role="checkbox"
                      aria-checked={status.doneToday}
                      aria-label={'Marcar ' + item.title + ' como feito hoje'}
                      disabled={paused}
                      onClick={() => onToggleDone(item.id)}
                      className={'p-1 shrink-0 ' + (paused ? 'opacity-40' : '')}
                    >
                      <span className={toggleRowClass(status.doneToday)}>
                        <Check className="w-3.5 h-3.5" />
                      </span>
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          <button
            type="button"
            onClick={openNew}
            className="w-full py-2.5 rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 text-xs font-bold flex items-center justify-center gap-1.5 transition"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Novo cuidado</span>
          </button>
        </div>
      </BottomSheet>

      {/* Sheet: formulário (criar/editar) */}
      <BottomSheet
        open={formOpen}
        onClose={closeForm}
        title={editingId ? 'Editar cuidado' : 'Novo cuidado'}
        subtitle="Repete a cada X dias, contados desde a última vez"
        zIndexClass="z-[80]"
      >
        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <span className={sectionLabel}>Tipo</span>
            <div className="grid grid-cols-3 gap-1.5">
              {SELFCARE_GROOM_PRESETS.map((preset) => {
                const active = form.icon === preset.id;
                return (
                  <button
                    key={'groom_preset_' + preset.id}
                    type="button"
                    onClick={() => pickPreset(preset)}
                    className={
                      'py-2 px-1.5 rounded-xl border text-[11px] font-bold flex flex-col items-center gap-1 transition ' +
                      (active
                        ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                        : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-zinc-200')
                    }
                  >
                    {renderGroomIcon(preset.id, 'w-4 h-4')}
                    <span className="apx-wrap leading-tight text-center">{preset.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <input
            type="text"
            maxLength={40}
            value={form.title}
            onChange={(e) => setField({ title: e.target.value })}
            placeholder="Nome (ex.: Cortar cabelo)"
            className={inputClass}
          />

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-[10px] text-zinc-400 block mb-1">Repetir a cada (dias)</label>
              <input
                type="text"
                inputMode="numeric"
                maxLength={3}
                value={form.interval}
                onChange={(e) => setField({ interval: sanitizeIntMax(e.target.value, 365, 3), intervalTouched: true })}
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-2.5 py-2 text-xs font-bold text-zinc-100 tabular-nums"
              />
            </div>
            <div>
              <label className="text-[10px] text-zinc-400 block mb-1">Última vez (opcional)</label>
              <input
                type="text"
                inputMode="numeric"
                maxLength={10}
                value={form.lastDoneBr}
                onChange={(e) => setField({ lastDoneBr: applyGenericDateMask(e.target.value) })}
                placeholder="dd/mm/aaaa"
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-2.5 py-2 text-xs font-bold text-zinc-100 tabular-nums placeholder:text-zinc-600"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {[
              { label: 'Hoje', days: 0 },
              { label: 'Há 1 semana', days: -7 },
              { label: 'Há 2 semanas', days: -14 },
              { label: 'Há 1 mês', days: -30 }
            ].map((chip) => (
              <button
                key={'groom_last_' + chip.days}
                type="button"
                onClick={() => setField({ lastDoneBr: formatIsoGenericDateToBr(addDaysToDateKey(todayKey, chip.days)) })}
                className="px-2.5 py-1 rounded-full bg-zinc-900 border border-zinc-800 text-[10px] font-bold text-zinc-400 hover:text-zinc-200 transition"
              >
                {chip.label}
              </button>
            ))}
          </div>

          <div className="space-y-2 p-3 rounded-2xl bg-zinc-900/70 border border-zinc-800/80">
            <span className={sectionLabel}>Lembrete</span>
            <div className="relative w-full">
              <div className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2.5 text-xs font-bold text-zinc-100 tabular-nums flex items-center justify-between pointer-events-none">
                <div className="flex items-center gap-2">
                  <Clock className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                  <span className={validTime ? 'text-zinc-100' : 'text-zinc-400'}>{form.time || '00:00'}</span>
                </div>
                <ChevronDown className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
              </div>
              <PickerInput
                type="time"
                value={form.time}
                onChange={(e) => setField({ time: e.target.value, reminder: Boolean(e.target.value) })}
                style={{ colorScheme: 'dark' }}
                className="apx-time-input absolute inset-0 w-full h-full opacity-0 cursor-pointer"
              />
            </div>

            <button
              type="button"
              onClick={async () => {
                if (!validTime) {
                  triggerToast('Defina um horário para ativar o lembrete');
                  return;
                }
                const next = !form.reminder;
                setField({ reminder: next, remindDayBefore: next ? form.remindDayBefore : false });
                if (next) {
                  try {
                    await requestNotificationPermissionOnDemand('selfcare_reminder');
                  } catch (err) {
                    logSoft('notif-permission', err);
                  }
                }
              }}
              className="w-full py-2 px-3 rounded-xl bg-zinc-950 border border-zinc-800 flex items-center justify-between gap-2 text-left transition"
            >
              <div className="flex items-center gap-2 min-w-0">
                <Bell
                  className={'w-3.5 h-3.5 shrink-0 ' + (form.reminder && validTime ? 'text-emerald-400' : 'text-zinc-500')}
                />
                <span className="text-xs font-medium text-zinc-200 apx-wrap">Avisar no dia do vencimento</span>
              </div>
              <span className={toggleRowClass(form.reminder && validTime)}>
                <Check className="w-3.5 h-3.5" />
              </span>
            </button>

            <button
              type="button"
              disabled={!(form.reminder && validTime)}
              onClick={() => setField({ remindDayBefore: !form.remindDayBefore })}
              className={
                'w-full py-2 px-3 rounded-xl bg-zinc-950 border border-zinc-800 flex items-center justify-between gap-2 text-left transition ' +
                (form.reminder && validTime ? '' : 'opacity-50')
              }
            >
              <span className="text-xs font-medium text-zinc-200 apx-wrap">Avisar também 1 dia antes</span>
              <span className={toggleRowClass(form.reminder && validTime && form.remindDayBefore)}>
                <Check className="w-3.5 h-3.5" />
              </span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => setField({ paused: !form.paused })}
            className="w-full py-2 px-3 rounded-xl bg-zinc-900 border border-zinc-800 flex items-center justify-between gap-2 text-left transition"
          >
            <span className="text-xs font-medium text-zinc-200">Pausar temporariamente</span>
            <span className={toggleRowClass(form.paused)}>
              <Check className="w-3.5 h-3.5" />
            </span>
          </button>

          <button
            type="submit"
            className="w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-extrabold text-xs transition"
          >
            {editingId ? 'Salvar alterações' : 'Salvar cuidado'}
          </button>

          {editingId && (
            <button
              type="button"
              onClick={handleDelete}
              className={
                'w-full py-2.5 rounded-xl border text-xs font-bold transition ' +
                (deleteArmed
                  ? 'bg-rose-500/20 border-rose-500/50 text-rose-200'
                  : 'bg-zinc-900 border-zinc-800 text-rose-300 hover:border-rose-500/40')
              }
            >
              {deleteArmed ? 'Toque de novo para excluir' : 'Excluir cuidado'}
            </button>
          )}
        </form>
      </BottomSheet>
    </>
  );
}
