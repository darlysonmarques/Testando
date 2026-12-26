// Exercícios unidos: ex.linkNext liga o exercício ao seguinte (2 ou mais em sequência, um descanso só).
import { splitMuscles } from './muscles.js';

/** Posições [início, fim] do grupo do exercício na lista. */
export const linkedRange = (list, index) => {
  let start = index;
  let end = index;
  while (start > 0 && list[start - 1].linkNext) start -= 1;
  while (end < list.length - 1 && list[end].linkNext) end += 1;
  return [start, end];
};

/** '' se está sozinho. Dois do mesmo músculo = Bi-set; músculos diferentes ou mais de dois = Superset. */
export const linkedInfo = (list, index) => {
  const [start, end] = linkedRange(list, index);
  if (start === end) return null;
  const muscles = splitMuscles(list[start].muscle);
  const same = end - start === 1 && splitMuscles(list[end].muscle).some((m) => muscles.includes(m));
  return { name: same ? 'Bi-set' : 'Superset', position: index - start + 1, size: end - start + 1 };
};

/** true quando deve seguir direto para o próximo do grupo, sem descanso. */
export const skipsRest = (list, exId) => {
  const i = list.findIndex((e) => e.id === exId);
  if (i < 0) return false;
  const [, end] = linkedRange(list, i);
  return list.slice(i + 1, end + 1).some((e) => (e.sets || []).some((s) => !s.done));
};
