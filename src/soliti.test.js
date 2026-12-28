import { describe, it, expect } from 'vitest';
import { soliti, SOLITI_MAX } from './lib/soliti.js';
import { giorniPrima } from './lib/dateKeys.js';

const OGGI = '2026-12-28';
const fa = n => giorniPrima(OGGI, n);
const ex = (nome, s = {}) => ({ nome, serie: [{ kg: '50', reps: '8', ts: 1, ...s }] });
const diario = (...righe) => Object.fromEntries(righe.map(([n, ...e]) => [fa(n), { sessione: e }]));

describe('I tuoi soliti', () => {
  it('dal più frequente, divisi per gruppo, e una volta sola non basta', () => {
    const d = diario([1, ex('Squat'), ex('Hack squat')], [4, ex('Squat'), ex('Panca Piana')], [8, ex('Squat'), ex('Hack squat'), ex('Panca Piana')], [9, ex('Leg extension')]);
    expect(soliti(d, [], OGGI)).toEqual({ Legs: ['Squat', 'Hack squat'], Chest: ['Panca Piana'] });
  });

  it('i nomi dei protocolli e le varianti di metodo sono lo stesso esercizio', () => {
    const d = diario([1, ex('Stacco da terra')], [5, ex('Deadlift')], [6, ex('panca piana (Rest pause)')], [7, ex('Panca Piana')]);
    expect(soliti(d, [], OGGI)).toEqual({ Legs: ['Deadlift'], Chest: ['Panca Piana'] });
  });

  it('non contano le serie da fare, i circuiti, il futuro e i mesi passati', () => {
    const f = ex('Squat', { ts: undefined, daFare: true });
    const d = diario([1, f], [2, f], [3, { ...ex('Squat'), condData: {} }], [4, { ...ex('Squat'), condData: {} }], [-1, ex('Squat')], [-2, ex('Squat')], [95, ex('Squat')], [99, ex('Squat')]);
    expect(soliti(d, [], OGGI)).toEqual({});
  });

  it('gli esercizi suoi stanno nel gruppo che ha scelto lui, e non più di sei', () => {
    const nomi = ['Curl con bilanciere', 'Curl manubri', 'Curl ai cavi', 'Pushdown ai cavi', 'Pushdown con fune', 'JM press', 'Spider curl'].map(n => ex(n));
    const d = diario([1, ex('Macchina di Gigi'), ...nomi], [3, ex('Macchina di Gigi'), ...nomi]);
    const s = soliti(d, [{ name: 'Macchina di Gigi', group: 'Back' }], OGGI);
    expect(s.Back).toEqual(['Macchina di Gigi']);
    expect(s.Arms).toHaveLength(SOLITI_MAX);
  });
});
