import { it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, cleanup, fireEvent, screen } from '@testing-library/react';
import App from './App.jsx';
import { vaiA } from './testUtils/naviga.js';
import { tutteLeAlzate } from './lib/statsAlzate.js';
import { settimaneMuscoli } from './lib/statsIpertrofia.js';
import { sessionsToArray } from './lib/progressStats.js';
import { testoSeduta } from './components/ProgForza.jsx';
import { giorniPrima } from './lib/dateKeys.js';

const O = '2026-12-30', fa = n => giorniPrima(O, n);   // mercoledì
const s = (kg, reps, x = {}) => ({ kg: String(kg), reps: String(reps), ts: 1, ...x });
const ses = (nome, ...serie) => ({ sessione: [{ nome, serie }] });
const alzata = (x, k) => { const r = tutteLeAlzate(x, { weight: 80 }, { todayKey: O }); return [...r.principali, ...r.altri].find(a => a.chiave === k); };
beforeEach(() => { cleanup(); localStorage.clear(); vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 11, 30, 9) }); });
afterEach(() => vi.useRealTimers());

it('le ultime cinque volte, senza riscaldamento né serie da fare', () => {
  const x = Object.fromEntries([1, 4, 8, 12, 16, 20].map(n => [fa(n), ses('Squat', s(60, 5, { sforzo: 'warmup' }), s(100, 5), s(100, 4), s(90, 8, { ts: undefined, daFare: true }))]));
  const a = alzata(x, 'squat');
  expect(a.ultime.map(u => u.data)).toEqual([1, 4, 8, 12, 16].map(fa));
  expect(a.ultime[0].serie).toEqual([{ kg: 100, reps: 5, sec: 0 }, { kg: 100, reps: 4, sec: 0 }]);
});
it('il lavoro: 4 settimane contro le 4 prima; chi ha appena iniziato non è in aumento', () => {
  const x = { [fa(27)]: ses('Squat', s(100, 5), s(100, 5)), [fa(28)]: ses('Squat', s(100, 5)), [fa(55)]: ses('Squat', s(100, 5)), [fa(56)]: ses('Squat', s(100, 5)) };
  expect(alzata(x, 'squat').lavoro).toEqual({ ora: 2, prima: 2 });
  expect(alzata({ [fa(3)]: ses('Squat', s(100, 5)) }, 'squat').lavoro).toEqual({ ora: 1, prima: null });
});
it('una seduta in una riga', () => {
  const q = (kg, reps, sec = 0) => ({ kg, reps, sec });
  expect(testoSeduta([q(110, 5), q(110, 5), q(102.5, 8)])).toBe('110 kg × 5, 5 · 102,5 kg × 8');
  expect(testoSeduta([q(20, 5), q(0, 8)], true)).toBe('+20 kg × 5 · 8 rip');
  expect(testoSeduta([q(0, 0, 40), q(0, 0, 35)])).toBe('40, 35 s');
});
it('le settimane vanno da lunedì a domenica', () => {
  const x = sessionsToArray({ '2026-12-27': ses('Panca Piana', s(80, 5), s(80, 5), s(80, 5)), '2026-12-28': ses('Panca Piana', s(80, 5)) });
  const w = settimaneMuscoli(x, { todayKey: O });
  expect(w).toHaveLength(8);
  expect(w.at(-1)).toMatchObject({ inizio: '2026-12-28', gruppi: { Chest: { serie: 1 }, Arms: { serie: 0.5 } } });
  expect(w.at(-2).gruppi.Chest.serie).toBe(3);
});
it("nell'app: dallo squat al giorno nel diario, e cosa manca questa settimana", () => {
  localStorage.setItem('pb_sessions', JSON.stringify({ '2026-12-21': ses('Squat', s(105, 5)), '2026-12-29': ses('Squat', ...Array(7).fill(s(110, 5))) }));
  const { container } = render(<App />);
  vaiA(container, 'Progressi');
  fireEvent.click(screen.getByText('Muscoli'));
  fireEvent.click(screen.getByText('Questa settimana'));
  expect(container.textContent).toContain('Gambe7 serie, ne mancano 3');
  expect(container.textContent).toContain('Restano 4 giorni dopo oggi');
  fireEvent.click(screen.getByText('Gambe'));
  expect(container.textContent).toContain('Serie, settimana per settimana');
  fireEvent.click(screen.getByText('Forza'));
  fireEvent.click(screen.getByText('Squat'));
  expect(container.textContent).toContain('110 kg × 5, 5, 5, 5, 5, 5, 5');
  fireEvent.click(screen.getByLabelText('21 dic, apri nel diario'));
  expect(container.textContent).toContain('21 dicembre');
});
