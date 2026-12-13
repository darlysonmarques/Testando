import React from 'react';

export const renderRedConflictCard = (conflictObj, onClose, extraAction = null) => {
  if (!conflictObj) return null;
  const rawOrigin = conflictObj.originLabel || (
    conflictObj.source === 'finance'
      ? 'Finanças'
      : conflictObj.source === 'task'
        ? 'Tarefas'
        : 'aba Alarmes'
  );
  const whereText = rawOrigin === 'aba Alarmes'
    ? 'na aba Alarmes'
    : `em ${rawOrigin}`;
  return (
    <section className="bg-rose-950/50 border border-rose-500/45 rounded-3xl p-4 space-y-3">
      <div className="space-y-1">
        <span className="text-[10px] font-extrabold uppercase tracking-wider text-rose-300 block">
          Horário bloqueado por conflito
        </span>
        <p className="text-xs text-zinc-100 leading-relaxed">
          Já existe um alarme às <strong className="tabular-nums text-rose-200">{conflictObj.timeHHMM}</strong>
          {conflictObj.dateKey ? (
            <>
              {' '}no dia <strong className="tabular-nums text-rose-200">{conflictObj.dateKey.split('-').reverse().join('/')}</strong>
            </>
          ) : null}{' '}
          <strong>{whereText}</strong> ({conflictObj.name}). Para evitar conflitos e toques simultâneos, o alarme neste horário está bloqueado.
        </p>
      </div>
      <div className={extraAction ? 'grid grid-cols-2 gap-2 text-xs font-bold' : 'flex justify-end text-xs font-bold'}>
        {extraAction}
        <button
          type="button"
          onClick={onClose}
          className="py-2 px-3.5 rounded-xl bg-zinc-900 border border-zinc-700 text-zinc-200 hover:bg-zinc-800 transition"
        >
          Ajustar horário
        </button>
      </div>
    </section>
  );
};
