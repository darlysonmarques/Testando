/** Interruptor no lugar de checkbox. A linha inteira é o botão (role="switch"). */
export function SwitchTrack({ on }) {
  return (
    <span aria-hidden="true" className={'block w-10 h-6 rounded-full p-0.5 transition shrink-0 ' + (on ? 'bg-emerald-500' : 'bg-zinc-800')}>
      <span className={'block w-5 h-5 rounded-full bg-zinc-950 transition-transform ' + (on ? 'translate-x-4' : 'translate-x-0')} />
    </span>
  );
}
