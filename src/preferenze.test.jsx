import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { renderHook, act, cleanup } from '@testing-library/react';
import { useAppState } from './store/useAppState.js';
import { scegliSerieNuove, serieNuove } from './lib/preferenze.js';
import { spazioPerTipo } from './lib/storage.js';
import { EXERCISE_LIBRARY } from './data/exercises.jsx';

beforeEach(() => localStorage.clear());
afterEach(() => { cleanup(); vi.resetModules(); });

describe('Serie di un esercizio nuovo', () => {
  const aggiungi = (nome) => { const h = renderHook(() => useAppState('')); act(() => h.result.current.addExerciseToDay('2026-12-29', nome)); return h.result.current.sessions['2026-12-29'].sessione[0].serie; };
  const prima = serie => localStorage.setItem('pb_sessions', JSON.stringify({ '2026-12-22': { sessione: [{ nome: 'Squat', serie }] } }));
  const S = (kg, reps, x = {}) => ({ _id: 'v' + kg + reps, kg, reps, ts: 1, sforzo: 'hard', nota: 'dura', rir: 1, ...x });

  it('come l\'ultima volta: stesse serie e carichi, senza riscaldamento né quelle saltate, tutte da fare', () => {
    prima([S(40, 8, { sforzo: 'warmup' }), S(100, 5), S(90, 8), S(80, 10, { ts: undefined, daFare: true })]);
    const s = aggiungi('Squat');
    expect(s.map(x => [x.kg, x.reps, x.daFare, x.sforzo, x.nota])).toEqual([[100, 5, true, null, undefined], [90, 8, true, null, undefined]]);
    expect(new Set(s.map(x => x._id)).size).toBe(2); expect(s.some(x => x.ts)).toBe(false);
  });
  it('mai fatto: una serie vuota', () => { expect(aggiungi('Squat')).toMatchObject([{ kg: '', reps: 8, daFare: true }]); });
  it('un numero fisso, col carico migliore dell\'ultima volta', () => {
    prima([S(100, 5), S(90, 8)]); scegliSerieNuove(4);
    expect(aggiungi('Squat').map(x => [x.kg, x.reps])).toEqual(Array(4).fill([100, 5]));
    localStorage.setItem('pb_serie_nuove', '"boh"'); expect(serieNuove()).toBe('ultima');
  });
});

describe('Nomi in italiano', () => {
  const carica = async () => { localStorage.setItem('pb_nomi', '"it"'); vi.resetModules(); return import('./lib/nomiEsercizi.js'); };
  it('si mostrano in italiano, ma si cerca e si riconosce in tutte e due le lingue', async () => {
    const m = await carica();
    expect([m.nomeEn('Panca Piana'), m.nomeEn('Deadlift'), m.nomeEn('Face pull'), m.testoEn('10 Piegamenti')]).toEqual(['Panca Piana', 'Stacco da terra', 'Face pull', '10 Piegamenti']);
    expect(m.corrisponde('Panca Piana', 'bench')).toBe(true); expect(m.corrisponde('Deadlift', 'stacco')).toBe(true);
    expect(m.chiaveNome('bench press', EXERCISE_LIBRARY)).toBe('Panca Piana'); expect(m.chiaveNome('stacco da terra', EXERCISE_LIBRARY)).toBe('Deadlift');
  });
  it('due esercizi diversi non hanno lo stesso nome', async () => {
    const m = await carica(), visti = [...new Set(EXERCISE_LIBRARY)].map(n => m.nomeEn(n).toLowerCase());
    expect(visti.filter((n, i) => visti.indexOf(n) !== i)).toEqual([]);
  });
});

it('lo spazio si divide per tipo', () => {
  localStorage.setItem('pb_sessions', 'x'.repeat(524288)); localStorage.setItem('pb_internal_backups', 'x'.repeat(262144));
  expect(spazioPerTipo()).toEqual([{ nome: 'Allenamenti', pct: 10 }, { nome: 'Copie automatiche', pct: 5 }]);
});
