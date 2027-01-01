import { it, expect, beforeEach } from 'vitest';
import { render, cleanup, fireEvent, screen } from '@testing-library/react';
import App from './App.jsx';
import { vaiA } from './testUtils/naviga.js';
import { giorniDieta, pacchettoDieta, testoDieta, scalaDieta, apriDieta } from './lib/dieta.js';
import { creaLink, leggiLink } from './lib/condividi.js';
import { totaliVoci } from './lib/nutrizione.js';
import { oggiChiave, giorniPrima } from './lib/dateKeys.js';

const O = oggiChiave(), ls = k => JSON.parse(localStorage.getItem(k));
const V = (pasto, nome, qta, kcal) => ({ id: nome, pasto, nome, qta, kcal, carb: 50, prot: 20, gras: 5, ferro: 3 });
const LOG = { [O]: [V('Cena', 'Pollo', '200 g', 330), V('Colazione', 'Avena', '80 g', 300), V('Cena', 'Olio', 'un filo', 90)], [giorniPrima(O, 2)]: [{ riepilogo: true, digiuno: true, kcal: 0, carb: 0, prot: 0, gras: 0 }], [giorniPrima(O, 9)]: [V('Cena', 'Pizza', '1', 900)] };
beforeEach(() => { cleanup(); localStorage.clear(); history.replaceState(null, '', '/'); });

it('testo leggibile, in ordine di pasto', () => {
  expect(giorniDieta(LOG, O, 7)).toHaveLength(2);
  const t = testoDieta(giorniDieta(LOG, O, 7));
  expect(t).toMatch(/Digiuno\n\n/);
  expect(t).toMatch(/Colazione: Avena 80 g\nCena: Pollo 200 g, Olio un filo\n720 kcal · proteine 60 g, carboidrati 150 g, grassi 15 g$/);
});
it('va e torna, e la roba strana si scarta', async () => {
  const p = await leggiLink(await creaLink(pacchettoDieta(giorniDieta(LOG, O, 7)), 'https://x/'));
  expect(p.giorni[0]).toEqual({ data: giorniPrima(O, 2), digiuno: true, voci: [] });
  expect(p.giorni[1].voci[0]).toEqual({ pasto: 'Cena', nome: 'Pollo', qta: '200 g', kcal: 330, carb: 50, prot: 20, gras: 5 });
  for (const g of [null, 'x', [], [[O, 'a']], [['ieri', []]], [['2026-99-99', 0]], [[O, [[1, {}, 2, 3]]]]]) expect(apriDieta({ g })).toBeNull();
  expect(apriDieta({ g: [[O, [['__proto__', 'Riso', '100 g', 1e9, -5, 'x', 3]]]] }).giorni[0].voci[0]).toMatchObject({ pasto: 'Spuntino', kcal: 0, carb: 0, prot: 0, gras: 3 });
});
it('sulle calorie di chi riceve cambiano le quantità', () => {
  const s = scalaDieta(LOG[O], 0.7);
  expect(s.map(v => v.qta)).toEqual(['140 g', '55 g', 'un filo']);
  expect(totaliVoci(s).kcal).toBeCloseTo(231 + 206 + 90, -1);
});
it("nell'app: arriva, si adatta e finisce fra i pasti di oggi", async () => {
  localStorage.setItem('pb_nutri_goals', JSON.stringify({ kcal: 1440, carb: 150, prot: 100, gras: 45 }));
  history.replaceState(null, '', await creaLink(pacchettoDieta(giorniDieta(LOG, O, 1)), '/'));
  render(<App />);
  await screen.findByText('Ti hanno mandato una dieta');
  fireEvent.click(screen.getByRole('switch', { name: 'Adatta alle mie calorie' }));
  fireEvent.click(screen.getByText('Metti in Nutrizione'));
  expect(ls('pb_food_log')[O].map(v => [v.pasto, v.qta, v.kcal])).toEqual([['Cena', '400 g', 660], ['Colazione', '160 g', 600], ['Cena', 'un filo', 90]]);
  expect(ls('pb_food_log')[O].every(v => v.id && !v.ferro)).toBe(true);
  fireEvent.click(screen.getByLabelText('Condividi la dieta'));
  expect(screen.getByText(/Colazione: Avena 160 g/)).toBeTruthy();
});
it('un digiuno ricevuto non cancella i pasti già segnati', async () => {
  localStorage.setItem('pb_food_log', JSON.stringify({ [O]: LOG[O] }));
  history.replaceState(null, '', await creaLink(pacchettoDieta(giorniDieta(LOG, giorniPrima(O, 2), 1)), '/'));
  const { container } = render(<App />);
  await screen.findByText('Ti hanno mandato una dieta');
  expect(screen.getByText('Metti in Nutrizione').disabled).toBe(true);
  fireEvent.click(screen.getByText('No, grazie'));
  vaiA(container, 'Nutrizione');
  expect(ls('pb_food_log')[O]).toHaveLength(3);
});
