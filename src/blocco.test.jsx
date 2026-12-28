import { it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, cleanup, fireEvent, screen } from '@testing-library/react';
import App from './App.jsx';
import { vaiA } from './testUtils/naviga.js';
import { raccontaBlocco, confrontaPrima, corseRipetute, circuitiRipetuti } from './lib/blocco.js';
import { kmPerSettimana } from './lib/statsCardio.js';
import { sessionsToArray } from './lib/progressStats.js';
import { daScrivere, differenzaPasso } from './components/GraficiConfronto.jsx';
import { disegnaBlocco, righeConfronto } from './views/BloccoView.jsx';

const O = '2026-12-30';   // mercoledì
const s = (kg, reps, x = {}) => ({ kg: String(kg), reps: String(reps), ts: 1, ...x });
const ses = (nome, ...serie) => ({ sessione: [{ nome, serie }] });
const corsa = (km, min, sec = 0, tipo = 'corsa') => [{ id: `c${km}${min}${sec}`, tipo, distanzaKm: km, durataMin: min, durataSec: sec, intensita: 'intensa' }];
const wod = (risultato, x = {}) => [{ id: risultato, mode: 'amrap', sub: '20:00', risultato, cond: { id: 'mio-1', nome: 'Il mio', mio: { prova: 'a' } }, ts: 1, ...x }];
const dati = {
  sessions: { '2026-10-01': ses('Squat', s(140, 5)), '2026-11-24': ses('Squat', s(60, 5, { sforzo: 'warmup' }), s(100, 5), s(100, 6)), '2026-12-08': ses('Squat', s(105, 5)), '2026-12-29': ses('Squat', s(110, 3), s(90, 8), s(120, 5, { ts: undefined, daFare: true })) },
  cardioLog: { '2026-11-25': corsa(5, 27), '2026-12-10': corsa(5.1, 26), '2026-12-20': corsa(5, 30), '2026-12-28': corsa(20, 50, 0, 'bici') },
  timerWodLog: { '2026-11-26': wod('5 round'), '2026-12-18': wod('8 round'), '2026-12-19': wod('20 round', { cond: { id: 'mio-1', nome: 'Il mio', mio: { prova: 'b' } } }) },
};
beforeEach(() => { cleanup(); localStorage.clear(); vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 11, 30, 9) }); });
afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); });
const blocco = x => raccontaBlocco({ settimane: 6, ...dati, sessArr: sessionsToArray(dati.sessions), profile: { weight: 80 }, oggi: O, ...x });

it('sei settimane del calendario: carichi veri, prima e migliore dopo', () => {
  const r = blocco();
  expect(r.da).toBe('2026-11-23');
  expect(r.giorni).toBe(7);
  // niente riscaldamento, niente serie da fare, niente sedute di ottobre
  expect(r.carichi[0].punti).toEqual([{ data: '2026-11-24', kg: 100, reps: 6 }, { data: '2026-12-08', kg: 105, reps: 5 }, { data: '2026-12-29', kg: 110, reps: 3 }]);
  expect(r.corse).toHaveLength(1);
  expect(r.corse[0]).toMatchObject({ km: 5, prima: { data: '2026-11-25' }, poi: { data: '2026-12-10', sec: 1560 } });
  expect(differenzaPasso(r.corse[0])).toBe('18 s al km in meno');
  // l'ultimo circuito ha esercizi cambiati: non è la stessa prova
  expect(r.circuiti).toHaveLength(1);
  expect(r.circuiti[0]).toMatchObject({ prima: { v: { valore: 5 }, forza: 0.625 }, poi: { v: { valore: 8 }, forza: 1 } });
  expect(r.km).toMatchObject({ tipo: 'corsa', totale: 15.1 });
  expect(blocco({ sessions: {}, sessArr: [], cardioLog: {}, timerWodLog: {} }).giorni).toBe(0);
});
it('a tempo la barra lunga è la più veloce; distanze diverse non si mescolano', () => {
  const t = risultato => wod(risultato, { mode: 'fortime' });
  const [c] = circuitiRipetuti({ '2026-12-01': t('10:00'), '2026-12-02': t('8:00') });
  expect(c.prove.map(p => p.forza)).toEqual([0.8, 1]);
  const g = corseRipetute({ '2026-12-01': corsa(3, 15), '2026-12-02': corsa(5, 27), '2026-12-03': corsa(3.05, 14), '2026-12-04': corsa(5.4, 28) });
  expect(g.map(x => [x.km, x.corse.length])).toEqual([[3.1, 2]]);
  expect(kmPerSettimana(dati.cardioLog, { settimane: 2, todayKey: O }).map(x => [x.tipo, x.sett.map(w => w.v)])).toEqual([['bici', [0, 20]]]);
});
it('le scritte sul grafico non si accavallano', () => {
  const p = Array.from({ length: 30 }, (_, i) => ({ kg: i === 27 ? 200 : 100 }));
  const v = daScrivere(p).sort((a, b) => a - b);
  expect(v).toContain(29); expect(v.length).toBeLessThanOrEqual(7);
  expect(v.every((n, i) => !i || n - v[i - 1] >= 5)).toBe(true);
});
it("nell'app: la pagina, il ritorno, e i grafici in Forza e Cardio", () => {
  for (const [k, x] of [['pb_sessions', dati.sessions], ['pb_cardio_log', dati.cardioLog], ['pb_timerwod_log', dati.timerWodLog]]) localStorage.setItem(k, JSON.stringify(x));
  const { container } = render(<App />);
  vaiA(container, 'Progressi');
  fireEvent.click(screen.getByText('Le tue settimane'));
  for (const t of ['Carichi di lavoro', 'Corsa, stessa distanza', 'Circuiti, prima e adesso', 'Chilometri a settimana', '110×3']) expect(container.textContent).toContain(t);
  fireEvent.click(screen.getByText('4 settimane'));
  expect(container.textContent).not.toContain('Circuiti, prima e adesso');
  fireEvent.click(screen.getByText('‹ Progressi'));
  fireEvent.click(screen.getByText('Squat')); fireEvent.click(screen.getByText('Carichi'));
  expect(container.textContent).toContain('100×6');
  fireEvent.click(screen.getByText('Cardio')); fireEvent.click(screen.getByText('Chilometri'));
  expect(container.textContent).toContain('Chilometri per settimana');
  fireEvent.click(screen.getByText('Circuiti a confronto'));
  expect(container.textContent).toContain('8 giri');
  fireEvent.click(screen.getByText('‹ Cardio')); fireEvent.click(screen.getByText('Passo e tempi di corsa'));
  expect(container.textContent).toContain('Stessa distanza');
});
it("l'immagine si disegna anche quando manca quasi tutto", () => {
  const x = new Proxy({}, { get: (t, k) => t[k] ?? (() => {}), set: (t, k, v) => { t[k] = v; return true; } });
  const crea = () => ({ getContext: () => x });
  const r = blocco();
  expect(disegnaBlocco(r, r.carichi[0], {}, crea).height).toBeGreaterThan(1500);
  expect(disegnaBlocco({ ...r, forza: [], corse: [], circuiti: [], km: null }, undefined, {}, crea).height).toBeLessThan(700);
});

it('corse: facile con facile, intensa con intensa', () => {
  const c = (min, intensita) => [{ ...corsa(5, min)[0], intensita }];
  const g = corseRipetute({ '2026-12-01': c(33, 'facile'), '2026-12-05': c(25, 'intensa'), '2026-12-09': c(32, 'facile'), '2026-12-12': c(24, undefined) });
  expect(g).toHaveLength(1);
  expect(g[0]).toMatchObject({ km: 5, intensita: 'facile' });
  expect(g[0].corse.map(x => x.sec / 60)).toEqual([33, 32]);
});
it('peso: medie di una settimana, non due pesate secche; calorie senza oggi e senza i giorni vuoti', () => {
  const bwLog = { '2026-11-20': { kg: 90 }, '2026-11-24': { kg: 82 }, '2026-11-26': { kg: 81 }, '2026-12-24': { kg: 80.4 }, '2026-12-29': { kg: 79.6 } };
  const foodLog = { '2026-12-01': [{ kcal: 2000 }], '2026-12-02': [{ kcal: 2400 }], '2026-12-03': [], [O]: [{ kcal: 100 }] };
  const { corpo } = blocco({ bwLog, foodLog });
  expect(corpo.peso).toMatchObject({ prima: 81.5, poi: 80, delta: -1.5 });
  expect(corpo.cibo).toEqual({ kcal: 2200, giorni: 2 });
  expect(blocco({ bwLog: { '2026-12-24': { kg: 80 }, '2026-12-29': { kg: 79 } } }).corpo).toBeNull();
});
it('le settimane prima finiscono nello stesso giorno della settimana', () => {
  const sessions = { ...dati.sessions, '2026-10-13': ses('Squat', s(80, 5)), '2026-11-17': ses('Squat', s(90, 5), s(90, 5)), '2026-11-19': ses('Squat', s(95, 5)) };
  const x = { settimane: 6, sessions, sessArr: sessionsToArray(sessions), cardioLog: dati.cardioLog, profile: { weight: 80 }, oggi: O };
  const c = confrontaPrima(x);
  expect(c.prima).toMatchObject({ da: '2026-10-12', a: '2026-11-18', giorni: 2, serie: 3, km: 0 });   // giovedì 19 resta fuori
  expect(c.ora).toMatchObject({ da: '2026-11-23', giorni: 7, km: 15.1 });
  const righe = righeConfronto(c, blocco({ sessions, sessArr: x.sessArr }).forza);
  expect(righe[0]).toEqual(['Allenamenti', '7', '2', true]);
  expect(righe.some(q => q[0] === 'Squat, kg in più')).toBe(true);
  expect(confrontaPrima({ ...x, sessions: {}, sessArr: [] })).toBeNull();
});
