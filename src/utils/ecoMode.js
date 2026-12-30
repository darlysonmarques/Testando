// Economia de energia. Sem dependências nativas: o tema e o brilho reagem ao ECO_EVENT.
export const ECO_KEY = 'axion_eco_v1';
export const ECO_EVENT = 'axion-eco';
export const ECO_LIMIT = 0.2; // bateria que liga o modo sozinho

let low = false; // bateria baixa e fora da tomada
let dismissed = false; // desligado à mão durante esta bateria baixa

function prefs() {
  try {
    const p = JSON.parse(localStorage.getItem(ECO_KEY));
    return { manual: Boolean(p?.manual), auto: Boolean(p?.auto) };
  } catch (_) {
    return { manual: false, auto: false };
  }
}

export function getEcoState() {
  const { manual, auto } = prefs();
  const byBattery = auto && low && !dismissed;
  return { active: manual || byBattery, auto, byBattery: !manual && byBattery };
}

export const isEcoActive = () => getEcoState().active;

function apply() {
  if (typeof document === 'undefined') return;
  document.documentElement.toggleAttribute?.('data-eco', isEcoActive());
  window.dispatchEvent(new Event(ECO_EVENT));
}

function save(next) {
  try {
    localStorage.setItem(ECO_KEY, JSON.stringify(next));
  } catch (_) { /* sem armazenamento */ }
  apply();
}

export function setEcoEnabled(on) {
  dismissed = !on && low;
  save({ ...prefs(), manual: Boolean(on) });
}

export function setEcoAuto(on) {
  dismissed = false;
  save({ ...prefs(), auto: Boolean(on) });
}

export function setBattery({ level, charging }) {
  const next = !charging && level <= ECO_LIMIT;
  if (next === low) return;
  low = next;
  if (!low) dismissed = false;
  apply();
}

/** Para temporizadores: devolve true quando, no modo economia, ainda não passou `ms` desde a última vez. */
export function ecoThrottle(ms) {
  let last = 0;
  return () => {
    const now = Date.now();
    if (isEcoActive() && now - last < ms) return true;
    last = now;
    return false;
  };
}

export function initEcoMode() {
  apply();
  if (typeof navigator === 'undefined' || !navigator.getBattery) return;
  navigator.getBattery().then((battery) => {
    const read = () => setBattery(battery);
    battery.addEventListener('levelchange', read);
    battery.addEventListener('chargingchange', read);
    read();
  }).catch(() => {});
}
