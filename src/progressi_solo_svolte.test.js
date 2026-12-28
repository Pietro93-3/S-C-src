import { it, expect } from 'vitest';
import { sessionsToArray } from './lib/progressStats.js';
import { tutteLeAlzate } from './lib/statsAlzate.js';
import { serieSettimanaliPerGruppo } from './lib/statsIpertrofia.js';
import { giorniPrima } from './lib/dateKeys.js';

const massimale = (sessions, chiave, oggi) => tutteLeAlzate(sessions, {}, { todayKey: oggi }).principali.find(a => a.chiave === chiave).valore;
const OGGI = '2026-12-27', D = giorniPrima(OGGI, 3);
const s = (kg, extra) => ({ kg: String(kg), reps: '5', ...extra });
const seduta = (...serie) => ({ [D]: { fromProtocol: true, kg: 9999, sets: 9, sessione: [{ nome: 'Squat', lift: 'squat', fromProtocol: true, serie }] } });

it('una seduta programmata e mai fatta non entra nei Progressi', () => {
  expect(sessionsToArray(seduta(s(200), s(200)))).toEqual([]);
});

it('di una seduta fatta a metà contano solo le serie svolte', () => {
  const x = seduta(s(100, { ts: 1 }), s(200)), arr = sessionsToArray(x);
  expect(massimale(x, 'squat', OGGI)).toBe(116.5);
  expect(serieSettimanaliPerGruppo(arr, { settimane: 4, todayKey: OGGI }).Legs.serie).toBe(1);
  expect(arr[0]).toMatchObject({ kg: 500, sets: 1 });
});

it('le sedute scritte a mano contano come prima', () => {
  expect(massimale({ [D]: { sessione: [{ nome: 'Squat', lift: 'squat', serie: [s(100)] }] } }, 'squat', OGGI)).toBe(116.5);
});
