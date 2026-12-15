// Cárdio (8 modalidades)
// 'Esteira' foi substituída por 'Sparring' (lutas); registros/fichas antigos de esteira passam a valer como Corrida.
export const resolveCardioModalityId = (id) => (id === 'Esteira' ? 'Corrida' : id);

export const CARDIO_MODALITIES = [
  { id: 'Corrida', label: 'Corrida', hasDistance: true, met: { Leve: 7.0, Moderado: 9.8, Intenso: 11.8 } },
  { id: 'Ciclismo', label: 'Ciclismo', hasDistance: true, met: { Leve: 5.8, Moderado: 8.0, Intenso: 10.5 } },
  { id: 'Bicicleta ergométrica', label: 'Bicicleta ergométrica', hasDistance: true, met: { Leve: 5.0, Moderado: 7.2, Intenso: 9.5 } },
  { id: 'Sparring', label: 'Sparring', hasDistance: false, met: { Leve: 6.5, Moderado: 8.5, Intenso: 11.0 } },
  { id: 'Pular corda', label: 'Pular corda', hasDistance: false, met: { Leve: 8.0, Moderado: 10.5, Intenso: 12.5 } },
  { id: 'HIIT', label: 'HIIT', hasDistance: false, met: { Leve: 7.5, Moderado: 10.0, Intenso: 12.8 } },
  { id: 'Natação', label: 'Natação', hasDistance: true, met: { Leve: 6.0, Moderado: 8.3, Intenso: 10.2 } },
  { id: 'Futebol', label: 'Futebol', hasDistance: false, met: { Leve: 6.5, Moderado: 8.8, Intenso: 10.8 } }
];

export const estimateCardioCalories = ({ modalityId, intensity, durationMin, distanceKm = 0, weightKg }) => {
  modalityId = resolveCardioModalityId(modalityId);
  const mod = CARDIO_MODALITIES.find((m) => m.id === modalityId) || CARDIO_MODALITIES[0];
  let metVal = (mod.met && mod.met[intensity]) || 8.0;
  const w = Math.max(35, Math.min(220, parseFloat(weightKg) || 70));
  const mins = Math.max(0, Number(durationMin) || 0);
  const km = Math.max(0, Number(distanceKm) || 0);
  if (mins > 0 && km > 0 && mod.hasDistance) {
    const speedKmh = km / (mins / 60);
    if (modalityId === 'Corrida') {
      metVal = Math.max(6.5, Math.min(15.5, speedKmh * 1.05));
    } else if (modalityId === 'Ciclismo' || modalityId === 'Bicicleta ergométrica') {
      metVal = Math.max(4.5, Math.min(13.5, speedKmh * 0.42));
    } else if (modalityId === 'Natação') {
      metVal = Math.max(5.5, Math.min(12.5, 5.5 + speedKmh * 2.2));
    }
  }
  return Math.round(metVal * w * (mins / 60));
};

export const BASELINE_DAILY_STEPS = 5000;

export const DEFAULT_MUSCLE_GROUPS = [
  'Peito',
  'Costas',
  'Pernas',
  'Ombros',
  'Bíceps',
  'Tríceps',
  'Abdômen',
  'Glúteos',
  'Panturrilha',
  'Antebraço'
];
