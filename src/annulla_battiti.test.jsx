import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, cleanup, fireEvent, renderHook, act, screen } from '@testing-library/react';
import App from './App.jsx';
import { useAppState } from './store/useAppState.js';
import { setTimerSession } from './lib/timerStore.js';
import { provePerBattiti, confrontoBattiti } from './lib/battiti.js';
import { vaiA } from './testUtils/naviga.js';
import { oggiChiave, giorniPrima } from './lib/dateKeys.js';

const OGGI = oggiChiave();
const S = (id, kg) => ({ _id: id, kg, reps: '5', ts: 1, eseguita: true });
const giorno = (...sessione) => ({ sessione, groups: [], exs: 1, sets: 0, kg: 0 });
const aft = runData => ({ nome: 'AFTERBURNER (AFT)', serie: [], condData: { condId: 'cbi-4', categoria: 'cbi', schema: ['x'], versione: 'classica' }, ...(runData ? { runData } : {}) });
const Z2 = { tipo: 'cyclette', sec: 2400, km: null, intensita: 'facile', nota: null };
const metti = (k, v) => localStorage.setItem(k, JSON.stringify(v));
const leggi = k => JSON.parse(localStorage.getItem(k) || '{}');
const tocca = t => fireEvent.click([...document.body.querySelectorAll('button,div,span')].filter(e => e.textContent.trim() === t).at(-1));
beforeEach(() => { cleanup(); localStorage.clear(); setTimerSession(null); });
afterEach(() => vi.useRealTimers());

describe('Annulla nel diario', () => {
  const sess = () => giorno({ nome: 'Panca piana', superset: true, serie: [S('a', '80'), S('b', '85')] }, { nome: 'Squat', serie: [S('c', '100')] });

  it('un esercizio tolto torna dov\'era, con le serie e il superset', () => {
    metti('pb_sessions', { [OGGI]: sess() });
    render(<App />);
    fireEvent.click(screen.getAllByLabelText('Opzioni esercizio')[0]);
    tocca('Rimuovi');
    expect(leggi('pb_sessions')[OGGI].sessione).toHaveLength(1);
    expect(screen.getByRole('status').textContent).toContain('Tolto: Bench press');
    tocca('Annulla');
    expect(leggi('pb_sessions')[OGGI].sessione.map(e => [e.nome, e.serie.length, !!e.superset])).toEqual([['Panca piana', 2, true], ['Squat', 1, false]]);
    expect(screen.queryByRole('status')).toBeNull();
  });

  it('serie, cardio, risultato e giorno intero: tutto si rimette; un giorno svuotato ricompare', () => {
    metti('pb_sessions', { [OGGI]: giorno({ nome: 'Squat', serie: [S('c', '100')] }) });
    metti('pb_cardio_log', { [OGGI]: [{ id: 'k', tipo: 'bici', durataMin: 30, durataSec: 0, intensita: 'facile' }] });
    metti('pb_timerwod_log', { [OGGI]: [{ id: 't', mode: 'amrap', risultato: '5' }] });
    const { result: r } = renderHook(() => useAppState());
    const prima = [r.current.sessions, r.current.cardioLog, r.current.timerWodLog].map(x => x[OGGI]);
    for (const fai of [s => s.removeSet(OGGI, 0, 0), s => s.removeDayExercise(OGGI, 0), s => s.removeCardio(OGGI, 'k'), s => s.removeTimerWod(OGGI, 't'), s => s.removeSession(OGGI)]) {
      act(() => r.current.conAnnulla('x', OGGI, () => fai(r.current)));
      expect([r.current.sessions, r.current.cardioLog, r.current.timerWodLog].map(x => x[OGGI])).not.toEqual(prima);
      act(() => { r.current.tolto.rimetti(); r.current.setTolto(null); });
      expect([r.current.sessions, r.current.cardioLog, r.current.timerWodLog].map(x => x[OGGI])).toEqual(prima);
    }
  });

  it('se quel giorno cambia ancora l\'offerta sparisce, e dopo 6 secondi anche', () => {
    metti('pb_sessions', { [OGGI]: sess() });
    const { result: r } = renderHook(() => useAppState());
    act(() => r.current.conAnnulla('x', OGGI, () => r.current.removeSet(OGGI, 0, 0)));
    expect(r.current.tolto).toBeTruthy();
    act(() => r.current.logCardio({ tipo: 'bici', durataMin: '20' }, giorniPrima(OGGI, 1)));
    expect(r.current.tolto).toBeTruthy();                      // un altro giorno non c'entra
    act(() => r.current.updateSet(OGGI, 1, 0, { kg: '105' }));
    expect(r.current.tolto).toBeNull();
    expect(r.current.sessions[OGGI].sessione[1].serie[0].kg).toBe('105');
  });
});

describe('Battiti', () => {
  it('facoltativi, entro i limiti, si correggono e si tolgono', () => {
    const { result: r } = renderHook(() => useAppState());
    const fai = x => { let ok; act(() => { ok = r.current.logCardio({ tipo: 'cyclette', durataMin: '40', ...x }, OGGI); }); return ok; };
    expect([fai({}), fai({ bpm: '138' }), fai({ bpm: '13' }), fai({ bpm: '400' })]).toEqual([true, true, false, false]);
    const [senza, con] = r.current.cardioLog[OGGI];
    expect('bpm' in senza).toBe(false); expect(con.bpm).toBe(138);
    act(() => { r.current.updateCardio(OGGI, con.id, { bpm: '' }); });
    expect(leggi('pb_cardio_log')[OGGI][1].bpm).toBeUndefined();
  });

  it('confronta solo prove uguali e di durata simile, e non parla per 2 battiti', () => {
    const g = i => giorniPrima(OGGI, i), p = (sec, bpm, tipo = 'cyclette') => giorno(aft({ ...Z2, sec, bpm, tipo }));
    const sessions = { [g(30)]: p(2400, 146), [g(20)]: p(2500, 142), [g(15)]: p(900, 120), [g(10)]: p(2400, 150, 'corsa'), [g(5)]: p(2400, 139), [g(2)]: p(2400, 135), [g(1)]: giorno(aft(Z2)) };
    const [aftBici, aftCorsa] = provePerBattiti({}, sessions, OGGI);
    expect(aftBici.nome).toBe('Afterburner, cyclette');
    expect(aftBici.prove.map(x => x.bpm)).toEqual([146, 142, 139, 135]);
    expect(confrontoBattiti(aftBici.prove)).toEqual({ prima: 144, ora: 137, delta: -7, esito: 'meno' });
    expect(confrontoBattiti(aftCorsa.prove)).toBeNull();
    expect(confrontoBattiti([{ bpm: 140 }, { bpm: 138 }]).esito).toBe('uguale');
  });

  it('a fine Afterburner si scrivono sotto il risultato, restano nella scheda e arrivano nei Progressi', () => {
    metti('pb_sessions', { [giorniPrima(OGGI, 3)]: giorno(aft({ ...Z2, bpm: 146 })), [OGGI]: giorno(aft()) });
    const { container } = render(<App />);
    act(() => setTimerSession({ mode: 'tappe', cfg: { prepSec: 10 }, tappe: [{ tipo: 'zona2', sec: 2400 }], piano: { tipo: 'cyclette', min: 40, n: 0, sec: 30, riposo: 120 }, dkey: OGGI, ei: 0, startTs: Date.now() - 2500000, pausedAt: null, marks: [], fermato: null }));
    vaiA(container, 'Timer');
    const campo = screen.getByPlaceholderText('facoltativi');
    fireEvent.change(campo, { target: { value: '13' } });
    expect(leggi('pb_sessions')[OGGI].sessione[0].runData.bpm).toBeUndefined();
    fireEvent.change(campo, { target: { value: '138' } });
    expect(leggi('pb_sessions')[OGGI].sessione[0].runData).toMatchObject({ sec: 2400, bpm: 138 });
    tocca('Vai al diario');
    expect(document.body.textContent).toContain('138 battiti in media');
    vaiA(container, 'Progressi'); tocca('Cardio');
    fireEvent.click([...document.body.querySelectorAll('button')].find(b => b.textContent.startsWith('Battiti a confronto')));
    expect(document.body.textContent).toContain('Da 146 a 138: il cuore batte meno.');
  });
});
