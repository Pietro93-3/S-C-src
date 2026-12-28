import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { renderHook, act, cleanup, render, screen } from '@testing-library/react';
import { useAppState } from './store/useAppState.js';
import { compilaProtocollo } from './lib/metodi.js';
import { buildSessioneProtocollo } from './lib/schedule.js';
import { sessionsToArray } from './lib/progressStats.js';
import { totaliSeduta } from './lib/calc.js';
import { totaliRicetta } from './lib/nutrizione.js';
import { raccontaAnno } from './lib/anno.js';
import { sedutaFatta } from './lib/progressoProtocollo.js';
import { saveLS, isStorageDegraded, buildBackup, resetAppToFreshProfile } from './lib/storage.js';
import { StorageWarningBanner } from './components/StorageWarningBanner.jsx';

const apri = () => renderHook(() => useAppState(''));
const fa = (h, f) => act(() => { f(h.result.current); });
const schermo = stato => act(() => {
  Object.defineProperty(document, 'visibilityState', { value: stato, configurable: true });
  document.dispatchEvent(new Event('visibilitychange'));
});

beforeEach(() => { cleanup(); localStorage.clear(); vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date(2026, 11, 28, 22)); });
afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); schermo('visible'); resetAppToFreshProfile(); });

describe('App lasciata aperta di notte', () => {
  it('ripresa il mattino dopo si apre su oggi', () => {
    const h = apri();
    schermo('hidden'); vi.setSystemTime(new Date(2026, 11, 29, 7)); schermo('visible');
    expect(h.result.current.selectedDay).toBe('2026-12-29');
  });
  it('chi si allena a cavallo della mezzanotte resta sulla sua seduta', () => {
    vi.setSystemTime(new Date(2026, 11, 28, 23, 50));
    const h = apri();
    schermo('hidden'); vi.setSystemTime(new Date(2026, 11, 29, 0, 10)); schermo('visible');
    expect(h.result.current.selectedDay).toBe('2026-12-28');
    schermo('hidden'); vi.setSystemTime(new Date(2026, 11, 29, 8)); schermo('visible');
    expect(h.result.current.selectedDay).toBe('2026-12-29');
  });
  it('un altro giorno scelto apposta non si tocca', () => {
    const h = apri(); fa(h, s => s.setSelectedDay('2026-12-20'));
    schermo('hidden'); vi.setSystemTime(new Date(2027, 0, 1, 7)); schermo('visible');
    expect(h.result.current.selectedDay).toBe('2026-12-20');
  });
});

describe('App aperta in due finestre', () => {
  it('prende quello che ha salvato l\'altra, e non lo cancella', () => {
    const h = apri(); fa(h, s => s.addExerciseToDay('2026-12-28', 'Squat'));
    const altra = JSON.parse(localStorage.getItem('pb_sessions')); altra['2026-12-28'].sessione.push({ nome: 'Dip', serie: [] });
    act(() => { window.dispatchEvent(new StorageEvent('storage', { key: 'pb_sessions', newValue: JSON.stringify(altra) })); });
    fa(h, s => s.addExerciseToDay('2026-12-28', 'Plank'));
    expect(JSON.parse(localStorage.getItem('pb_sessions'))['2026-12-28'].sessione.map(e => e.nome)).toEqual(['Squat', 'Dip', 'Plank']);
  });
  it('una chiave tolta (ripristino a metà) non svuota il diario', () => {
    const h = apri(); fa(h, s => s.logBw('2026-12-28', 80));
    act(() => { window.dispatchEvent(new StorageEvent('storage', { key: 'pb_bw_log', newValue: null })); });
    expect(h.result.current.bwLog['2026-12-28'].kg).toBe(80);
  });
});

describe('Conti della seduta', () => {
  const prot = compilaProtocollo({ id: 'p', nome: 'x', settimane: 6, sedute: [{ nome: 'A', esercizi: [{ nome: 'Squat', metodo: 'pct', serie: 3, reps: '5', pct: 70, passo: 0 }, { nome: 'Panca Piana', metodo: 'apree' }] }] });

  it('spuntare le serie di un protocollo conta i kg, solo di quelle fatte', () => {
    const g = '2026-12-28', sess = { ...buildSessioneProtocollo(prot, 0, 0, { squat: 100, bench: 100 }) };
    sess.sessione = [sess.sessione[0]];
    localStorage.setItem('pb_sessions', JSON.stringify({ [g]: sess }));
    const h = apri();
    expect(totaliSeduta(h.result.current.sessions[g])).toMatchObject({ sets: 3, kg: 1050 }); // in programma
    fa(h, s => s.updateSet(g, 0, 0, { eseguita: true })); fa(h, s => s.updateSet(g, 0, 1, { eseguita: true }));
    const S = h.result.current.sessions;
    expect(totaliSeduta(S[g])).toMatchObject({ exs: 1, sets: 2, kg: 700 });
    expect(raccontaAnno({ anno: 2026, sessArr: sessionsToArray(S), sessions: S, oggi: g }).kg).toBe(700);
  });
  it('ogni serie di un protocollo ha il suo id', () => {
    const s = buildSessioneProtocollo(prot, 0, 0, { squat: 100, bench: 100 });
    expect(s.sessione.flatMap(e => e.serie).every(x => x._id)).toBe(true);
  });
  it('sostituire un esercizio già spuntato non lo lascia verde', () => {
    const h = apri(), g = '2026-12-28';
    fa(h, s => s.addExerciseToDay(g, 'Squat')); fa(h, s => s.updateSet(g, 0, 0, { kg: 100, reps: 5 }));
    expect(sedutaFatta(h.result.current.sessions[g])).toBe(true);
    fa(h, s => s.replaceDayExercise(g, 0, 'Hack squat'));
    expect(sedutaFatta(h.result.current.sessions[g])).toBe(false);
    expect(h.result.current.sessions[g].sessione[0].serie[0]).toMatchObject({ kg: '', reps: 5 });
  });
});

it('un numero assurdo non entra nel diario, e quello di prima resta', () => {
  const h = apri(), g = '2026-12-28';
  fa(h, s => s.addExerciseToDay(g, 'Squat')); fa(h, s => s.updateSet(g, 0, 0, { kg: 100, reps: 5 })); fa(h, s => s.updateSet(g, 0, 0, { kg: 99999 }));
  fa(h, s => s.updateSet(g, 0, 0, { kg: 105, reps: 99999, nota: 'ok' }));
  expect(h.result.current.sessions[g].sessione[0].serie[0]).toMatchObject({ kg: 105, reps: 5, nota: 'ok' });
  fa(h, s => s.addFood(g, { nome: 'Riso', qta: '100 g', kcal: 350 }));
  const id = h.result.current.foodLog[g][0].id;
  fa(h, s => s.updateFoodQta(g, id, '99999 g')); expect(h.result.current.foodLog[g][0]).toMatchObject({ qta: '100 g', kcal: 350 });
  fa(h, s => s.updateFoodQta(g, id, '200 g')); expect(h.result.current.foodLog[g][0].kcal).toBe(700);
});

it('fibre e sale di un cibo restano nella ricetta e nella porzione', () => {
  const h = apri();
  fa(h, s => s.saveRecipe({ nome: 'Porridge', porzioni: 2, ingredienti: [{ nome: 'Avena', qta: '100 g', kcal: 370, fibra: 10 }, { nome: 'Latte', kcal: 100, fibra: 0 }] }));
  const r = h.result.current.recipes[0];
  expect(totaliRicetta(r).perPorzione).toMatchObject({ kcal: 235, fibra: 5 });
  expect(totaliRicetta(r).perPorzione).not.toHaveProperty('sale');
});

describe('Memoria del telefono piena', () => {
  it('avvisa subito, la copia da esportare ha i dati nuovi, e riprova da solo', () => {
    render(<StorageWarningBanner />);
    const piena = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('QuotaExceededError'); });
    act(() => saveLS('pb_bw_log', { '2026-12-28': { kg: 80 } }));
    expect(screen.getByText(/Spazio di salvataggio esaurito/)).toBeTruthy();
    expect(buildBackup().data.pb_bw_log['2026-12-28'].kg).toBe(80);
    piena.mockRestore();
    act(() => saveLS('pb_profile', { weight: 80 }));
    expect(isStorageDegraded()).toBe(false);
    expect(JSON.parse(localStorage.getItem('pb_bw_log'))['2026-12-28'].kg).toBe(80);
    expect(screen.queryByText(/Spazio di salvataggio esaurito/)).toBeNull();
  });
});
