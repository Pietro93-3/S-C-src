import { it, expect, beforeEach } from 'vitest';
import { render, cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import App from './App.jsx';
import { vaiA } from './testUtils/naviga.js';
import { listaSpesa, testoSpesa } from './lib/spesa.js';
import { oggiChiave, giorniPrima } from './lib/dateKeys.js';

const O = oggiChiave(), v = (nome, qta) => ({ id: nome + qta, pasto: 'Cena', nome, qta, kcal: 100, carb: 1, prot: 1, gras: 1 });
const lista = (voci, o) => Object.fromEntries(listaSpesa([{ voci }], o).map(r => [r.nome, r.qta]));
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
  expect(lista([v('Pancake', '1 porzione'), v('Uova', '1'), { riepilogo: true, nome: 'Totale', qta: '', kcal: 2000 }], { ricette })).toEqual({ Farina: '70 g', Uova: '1,5' });
  expect(lista([v('Pancake', '2 porzioni')], { ricette, persone: 2 })).toEqual({ Farina: '250 g', Uova: '2' });
  expect(lista([v('Lasagne', '1 porzione')], { ricette })).toEqual({ Lasagne: '1 porzione' });
  expect(testoSpesa([{ nome: 'Riso', qta: '1 kg' }, { nome: 'Sale', qta: '' }])).toBe('- Riso: 1 kg\n- Sale');
});
it("nell'app: per due, senza quello che c'è in casa", async () => {
  localStorage.setItem('pb_food_log', JSON.stringify({ [O]: [v('Riso', '80 g'), v('Olio', 'un filo')], [giorniPrima(O, 6)]: [v('Riso', '100 g')], [giorniPrima(O, 7)]: [v('Pizza', '1')] }));
  let mandato; Object.defineProperty(navigator, 'share', { configurable: true, value: async x => { mandato = x.text; } });
  const { container } = render(<App />);
  vaiA(container, 'Nutrizione');
  fireEvent.click(screen.getByText('Lista della spesa'));
  expect(screen.getByText(/Ne hai segnati 2/)).toBeTruthy();
  fireEvent.click(screen.getByLabelText('Una persona in più'));
  fireEvent.click(screen.getByRole('checkbox', { name: 'Olio' }));
  fireEvent.click(screen.getByText('Manda la lista'));
  await waitFor(() => expect(mandato).toBe('Lista della spesa per 2\n\n- Riso: 360 g'));
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  delete navigator.share;
});
