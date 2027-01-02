import { it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, cleanup, fireEvent, screen } from '@testing-library/react';
import App from './App.jsx';
import { vaiA } from './testUtils/naviga.js';
import { programma, pulisciPiano, stacca } from './lib/programmaPasti.js';

const ls = k => JSON.parse(localStorage.getItem(k));
const v = (pasto, nome, qta, kcal, extra = {}) => ({ id: pasto + nome, pasto, nome, qta, kcal, carb: 10, prot: 10, gras: 5, ...extra });
const LUN = '2026-12-28', GIORNO = [v('Pranzo', 'Riso', '100 g', 350, { ferro: 2 }), v('Cena', 'Pollo', '200 g', 330)];
const apri = (dati = {}) => {
  for (const [k, x] of Object.entries({ pb_nutri_goals: { kcal: 2000, prot: 150, carb: 200, gras: 60 }, sc_settimana_vista: '2026-12-21', ...dati })) localStorage.setItem(k, typeof x === 'string' ? x : JSON.stringify(x));
  const { container } = render(<App />); vaiA(container, 'Nutrizione'); return container;
};
beforeEach(() => { cleanup(); localStorage.clear(); vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 11, 28, 9) }); });
afterEach(() => vi.useRealTimers());

it('sette giorni dopo, mai nel passato, senza digiuni né pasti già segnati', () => {
  const giorni = [{ data: '2026-12-20', voci: GIORNO }, { data: '2026-12-21', voci: GIORNO }, { data: '2026-12-22', voci: [{ riepilogo: true, digiuno: true, kcal: 0 }] }, { data: '2026-12-27', voci: GIORNO }];
  const p = programma(giorni, { [LUN]: [v('Pranzo', 'Pizza', '1', 900)] }, LUN);
  expect(Object.keys(p)).toEqual([LUN, '2027-01-03']);
  expect(p[LUN].map(x => x.nome)).toEqual(['Pollo']);
  const ids = Object.values(p).flat().map(x => x.id); expect(new Set(ids).size).toBe(ids.length);
  expect(stacca(p, '2027-01-03', 'Cena').piano['2027-01-03']).toHaveLength(1);
  expect(stacca(p, LUN).piano).not.toHaveProperty(LUN);
  expect(pulisciPiano({ '2026-12-20': GIORNO, '2026-12-21': GIORNO, [LUN]: [] }, LUN)).toEqual({ '2026-12-21': GIORNO });
});

it("nell'app: si ripete, non conta, si conferma o si cambia", () => {
  const c = apri({ pb_food_log: { '2026-12-21': GIORNO, '2026-12-22': GIORNO, '2026-12-24': GIORNO } });
  fireEvent.click(screen.getByText('Lista della spesa'));
  fireEvent.click(screen.getByText('Metti i pasti nei prossimi giorni'));
  expect(screen.getByRole('dialog').textContent).toContain('li trovi da oggi a giovedì 31');
  fireEvent.click(screen.getByText('Chiudi'));
  expect(Object.keys(ls('pb_piano_pasti'))).toEqual([LUN, '2026-12-29', '2026-12-31']);
  expect(ls('pb_food_log')).not.toHaveProperty(LUN);
  expect(c.textContent).toContain('2000kcal restano');
  expect(c.textContent).toContain('Col resto del programma arrivi a 680 kcal');
  fireEvent.click(screen.getByLabelText('Pranzo: mangiato'));
  expect(ls('pb_food_log')[LUN][0]).toMatchObject({ nome: 'Riso', kcal: 350, ferro: 2 });
  expect(c.textContent).toContain('1650kcal restano');
  fireEvent.click(screen.getByLabelText('Cena: ho mangiato altro'));
  expect(ls('pb_piano_pasti')).not.toHaveProperty(LUN);
  fireEvent.click(screen.getByLabelText('Chiudi'));
  fireEvent.click(screen.getByLabelText('Giorno dopo'));
  expect(c.textContent).toContain('Previste 680 kcal');
  expect(screen.queryByLabelText('Cena: mangiato')).toBeNull();
  fireEvent.click(screen.getByText('Togli tutto'));
  expect(ls('pb_piano_pasti')).not.toHaveProperty('2026-12-29');
  fireEvent.click(screen.getByText('Annulla'));
  expect(ls('pb_piano_pasti')['2026-12-29']).toHaveLength(2);
});

it('ieri da confermare, e tutto in un tocco', () => {
  apri({ pb_piano_pasti: { '2026-12-27': GIORNO } });
  fireEvent.click(screen.getByText('Ieri hai dei pasti da confermare'));
  fireEvent.click(screen.getByText('Mangiato tutto'));
  expect(ls('pb_food_log')['2026-12-27'].map(x => x.nome)).toEqual(['Riso', 'Pollo']);
  expect(ls('pb_piano_pasti')).toEqual({});
});

it('Annulla rimette il cibo dov\'era', () => {
  apri({ pb_food_log: { [LUN]: [v('Pranzo', 'Riso', '100 g', 350), v('Pranzo', 'Tonno', '80 g', 90), v('Pranzo', 'Mela', '1', 80)] } });
  fireEvent.click(screen.getByText('Riso, Tonno, Mela'));
  fireEvent.click(screen.getByLabelText('Togli Tonno'));
  expect(ls('pb_food_log')[LUN]).toHaveLength(2);
  fireEvent.click(screen.getByText('Annulla'));
  expect(ls('pb_food_log')[LUN].map(x => x.nome)).toEqual(['Riso', 'Tonno', 'Mela']);
  expect(screen.queryByText('Annulla')).toBeNull();
});

it('un cibo si corregge: calorie da adesso, nome anche nel diario', () => {
  apri({ pb_my_foods: [{ id: 'm', nome: 'Pollo', qta: '100 g', kcal: 1650, carb: 0, prot: 31, gras: 3.6 }], pb_food_log: { '2026-12-26': [v('Cena', 'pollo', '200 g', 3300)] } });
  fireEvent.click(screen.getByText('Aggiungi cibo'));
  fireEvent.click(screen.getByLabelText('Modifica Pollo'));
  fireEvent.change(screen.getByLabelText('Calorie'), { target: { value: '165' } });
  fireEvent.change(screen.getByLabelText('Nome'), { target: { value: 'Petto di pollo' } });
  expect(screen.getByRole('switch', { name: /Cambia il nome/ }).textContent).toContain('Compare una volta');
  fireEvent.click(screen.getByText('Salva'));
  expect(ls('pb_my_foods')).toEqual([{ id: 'm', nome: 'Petto di pollo', qta: '100 g', kcal: 165, carb: 0, prot: 31, gras: 3.6 }]);
  expect(ls('pb_food_log')['2026-12-26'][0]).toMatchObject({ nome: 'Petto di pollo', kcal: 3300 });
  fireEvent.click(screen.getByLabelText('Modifica Petto di pollo'));
  fireEvent.click(screen.getByLabelText('Elimina dai tuoi cibi'));
  fireEvent.click(screen.getByText('Togli'));
  expect(ls('pb_my_foods')).toEqual([]);
});
