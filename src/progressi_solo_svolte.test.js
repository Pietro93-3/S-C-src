import { it, expect } from 'vitest';
import { sessionsToArray, recentEstimated1RM, rmTimeline } from './lib/progressStats.js';
import { serieSettimanaliPerGruppo } from './lib/statsIpertrofia.js';
import { giorniPrima } from './lib/dateKeys.js';

const OGGI = '2026-12-27', D = giorniPrima(OGGI, 3);
const s = (kg, extra) => ({ kg: String(kg), reps: '5', ...extra });
const seduta = (...serie) => ({ [D]: { fromProtocol: true, kg: 9999, sets: 9, sessione: [{ nome: 'Squat', lift: 'squat', fromProtocol: true, serie }] } });

it('una seduta programmata e mai fatta non entra nei Progressi', () => {
  expect(sessionsToArray(seduta(s(200), s(200)))).toEqual([]);
});

it('di una seduta fatta a metà contano solo le serie svolte', () => {
  const arr = sessionsToArray(seduta(s(100, { ts: 1 }), s(200)));
  expect(recentEstimated1RM(arr, 30, 6, OGGI).squat).toBe(116.5);
  expect(rmTimeline(arr).at(-1).squat).toBe(116.5);
  expect(serieSettimanaliPerGruppo(arr, { settimane: 4, todayKey: OGGI }).Legs.serie).toBe(1);
  expect(arr[0]).toMatchObject({ kg: 500, sets: 1 });
});

it('le sedute scritte a mano contano come prima', () => {
  const arr = sessionsToArray({ [D]: { sessione: [{ nome: 'Squat', lift: 'squat', serie: [s(100)] }] } });
  expect(recentEstimated1RM(arr, 30, 6, OGGI).squat).toBe(116.5);
});
