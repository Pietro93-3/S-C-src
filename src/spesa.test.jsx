import { it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import App from './App.jsx';
import { vaiA } from './testUtils/naviga.js';
import { listaSpesa, testoSpesa } from './lib/spesa.js';
import { settimanaCibo, settimanaDaChiudere } from './lib/settimanaCibo.js';
import { oggiChiave, giorniPrima } from './lib/dateKeys.js';

const O = oggiChiave(), v = (nome, qta) => ({ id: nome + qta, pasto: 'Cena', nome, qta, kcal: 100, carb: 1, prot: 1, gras: 1 });
const lista = (voci, o) => Object.fromEntries(listaSpesa([{ voci }], o).map(r => [r.nome, r.qta]));
afterEach(() => vi.useRealTimers());
beforeEach(() => { cleanup(); localStorage.clear(); });

it('somma le stesse cose scritte in modi diversi', () => {
  expect(lista([v('Riso', '80 g'), v('riso ', '120g'), v('Riso', '1,2 kg')])).toEqual({ Riso: '1,4 kg' });
  expect(lista([v('Latte', '200 ml'), v('Latte', '0,5 l')])).toEqual({ Latte: '700 ml' });
  expect(lista([v('Pane', '1 fetta'), v('Pane', '2 fette')])).toEqual({ Pane: '3 fette' });
  expect(lista([v('Pane', '1 fetta')])).toEqual({ Pane: '1 fetta' });
  expect(lista([v('Uova', '2'), v('Uova', '3')])).toEqual({ Uova: '5' });
  expect(lista([v('Olio', '1 cucchiaio'), v('Olio', '1 cucchiaio')])).toEqual({ Olio: '2 cucchiai' });
});
it('non inventa: niente numero, misure diverse, cotto e crudo restano distinti', () => {
  expect(lista([v('Sale', 'un pizzico'), v('Banana', '120 g'), v('Banana', '1'), v('Pasta', '100 g cotta'), v('Pasta', '80 g')]))
    .toEqual({ Sale: '', Banana: '120 g + 1', 'Pasta (cotta)': '100 g', Pasta: '80 g' });
});
it('apre le ricette, moltiplica per le persone, arrotonda in su e salta i totali', () => {
  const ricette = [{ nome: 'Pancake', porzioni: 4, ingredienti: [v('Farina', '250 g'), v('Uova', '2')] }];
  expect(lista([v('Pancake', '1 porzione'), v('Uova', '1'), { riepilogo: true, nome: 'Totale', qta: '', kcal: 2000 }], { ricette })).toEqual({ Farina: '70 g', Uova: '2' });
  expect(lista([v('Pancake', '2 porzioni')], { ricette, volte: 2 })).toEqual({ Farina: '250 g', Uova: '2' });
  expect(lista([v('Lasagne', '1 porzione')], { ricette })).toEqual({ Lasagne: '1 porzione' });
  expect(testoSpesa([{ nome: 'Riso', qta: '1 kg' }, { nome: 'Sale', qta: '' }])).toBe('- Riso: 1 kg\n- Sale');
});
it("nell'app: per due, senza quello che c'è in casa", async () => {
  localStorage.setItem('pb_food_log', JSON.stringify({ [O]: [v('Riso', '80 g'), v('Olio', 'un filo')], [giorniPrima(O, 7)]: [v('Riso', '100 g')], [giorniPrima(O, 3)]: [v('Riso', '80 g'), v('Olio', 'un filo')], [giorniPrima(O, 8)]: [v('Pizza', '1')] }));
  let mandato; Object.defineProperty(navigator, 'share', { configurable: true, value: async x => { mandato = x.text; } });
  const { container } = render(<App />);
  vaiA(container, 'Nutrizione');
  fireEvent.click(screen.getByText('Lista della spesa'));
  expect(screen.getByText(/Ne hai segnati 2/)).toBeTruthy();
  expect(screen.getByRole('switch', { name: 'Conta 7 giorni interi' }).getAttribute('aria-checked')).toBe('false');
  fireEvent.click(screen.getByLabelText('Una persona in più'));
  fireEvent.click(screen.getByRole('checkbox', { name: 'Olio' }));
  fireEvent.click(screen.getByText('Manda la lista'));
  await waitFor(() => expect(mandato).toBe('Lista della spesa per 2\n\n- Riso: 360 g'));
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  delete navigator.share;
});

const DIG = [{ id: 'd', riepilogo: true, digiuno: true, kcal: 0, carb: 0, prot: 0, gras: 0 }], TOT = [{ id: 't', riepilogo: true, kcal: 2600, carb: 0, prot: 0, gras: 0 }];
const pasto = (kcal, qta = '100 g') => [{ ...v('Riso', qta), kcal, prot: 140, carb: 200, gras: 60 }];
it('quale settimana chiudere', () => {
  expect(settimanaDaChiudere('2026-12-27')).toEqual({ lunedi: '2026-12-21', fino: '2026-12-26', quanti: 6 });
  expect(settimanaDaChiudere('2026-12-28')).toEqual({ lunedi: '2026-12-21', fino: '2026-12-27', quanti: 7 });
  expect(settimanaDaChiudere('2026-12-29').lunedi).toBe('2026-12-21');
  expect(settimanaDaChiudere('2026-12-30')).toBeNull();
});
it('stima i giorni mancanti; il digiuno conta, il solo totale non abbassa macro e spesa', () => {
  const s = settimanaCibo({ foodLog: { '2026-12-21': pasto(2200), '2026-12-22': pasto(2400), '2026-12-23': TOT, '2026-12-25': DIG }, fino: '2026-12-27', kcalDi: () => 2000 });
  expect(s).toMatchObject({ segnati: 4, kcal: 1800, totale: 12600, scarto: -200, macro: { prot: 93, carb: 133, gras: 40 }, cibi: 2, dettagliati: 3 });
  // 200 g in tre giorni, digiuno compreso: in sette sono 467
  expect(listaSpesa(s.giorni, { volte: s.completa })).toEqual([{ id: 'riso', nome: 'Riso', qta: '470 g' }]);
  expect(settimanaCibo({ foodLog: {}, fino: '2026-12-27' })).toBeNull();
});
it("nell'app: il lunedì la settimana è pronta, e una volta vista sparisce", () => {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 11, 28, 9) });
  localStorage.setItem('pb_food_log', JSON.stringify({ '2026-12-21': pasto(2000), '2026-12-22': pasto(2000), '2026-12-24': pasto(2000), '2026-12-26': pasto(2000) }));
  localStorage.setItem('pb_nutri_goals', JSON.stringify({ kcal: 2300, prot: 150, carb: 250, gras: 70 }));
  const { container } = render(<App />);
  vaiA(container, 'Nutrizione');
  fireEvent.click(screen.getByText('La tua settimana'));
  const f = screen.getByRole('dialog');
  expect(f.textContent).toContain('Dal 21 dicembre al 27 dicembre');
  expect(f.textContent).toMatch(/Circa 14.000 nella settimana, 300 al giorno sotto l'obiettivo/);
  expect(f.textContent).toContain('Riso700 g');
  fireEvent.click(screen.getByRole('switch', { name: 'Conta 7 giorni interi' }));
  expect(f.textContent).toContain('Riso400 g');
  fireEvent.click(screen.getByText('Chiudi'));
  expect(screen.queryByText('La tua settimana')).toBeNull();
});
