// Vários grupos ficam no mesmo campo de texto ("Peito + Tríceps"), sem mudar o formato dos dados salvos.
export const splitMuscles = (value) => String(value || '').split('+').map((m) => m.trim()).filter(Boolean);

export const joinMuscles = (list) => list.join(' + ');

export const toggleMuscle = (value, name) => {
  const list = splitMuscles(value);
  const rest = list.filter((m) => m.toLowerCase() !== name.toLowerCase());
  return joinMuscles(rest.length === list.length ? [...list, name] : rest);
};
