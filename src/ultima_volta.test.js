import { it, expect } from 'vitest';
import { lastTimeForExercise } from './lib/calc.js';

const s = (kg, extra) => ({ kg: String(kg), reps: '5', ...extra });
const giorno = (serie, extra = {}) => ({ ...extra, sessione: [{ nome: 'Squat', serie }] });

it('"Ultima volta" salta la seduta programmata e mai fatta', () => {
  const ses = {
    '2026-12-10': giorno([s(100, { ts: 1 })], { fromProtocol: true }),
    '2026-12-17': giorno([s(140), s(140)], { fromProtocol: true }),
    '2026-12-20': giorno([s(150, { daFare: true })]),
  };
  expect(lastTimeForExercise(ses, 'Squat', '2026-12-27')).toMatchObject({ date: '2026-12-10', serie: [{ kg: '100' }] });
});

it('di una seduta a metà mostra solo le serie svolte', () => {
  const ses = { '2026-12-10': giorno([s(100, { eseguita: true }), s(140)], { fromProtocol: true }) };
  expect(lastTimeForExercise(ses, 'Squat').serie).toHaveLength(1);
});

it('gli allenamenti liberi già registrati valgono, e senza niente di svolto non inventa', () => {
  expect(lastTimeForExercise({ '2026-12-10': giorno([s(100)]) }, 'Squat').date).toBe('2026-12-10');
  expect(lastTimeForExercise({ '2026-12-10': giorno([s(140)], { fromProtocol: true }) }, 'Squat')).toBeNull();
});
