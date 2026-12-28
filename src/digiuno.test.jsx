import { it, expect, beforeEach } from 'vitest';
import { render, cleanup, fireEvent, screen } from '@testing-library/react';
import App from './App.jsx';
import { vaiA } from './testUtils/naviga.js';
import { stimaAdattiva } from './lib/tdeeAdattivo.js';
import { mediaKcal, pastoDellOra } from './lib/verdettoPeso.js';
import { kcalGiorno, pastiSoliti } from './lib/nutrizione.js';
import { giorniPrima, oggiChiave } from './lib/dateKeys.js';

const O = oggiChiave(), ls = k => JSON.parse(localStorage.getItem(k));
const DIGIUNO = [{ id: 'r', riepilogo: true, digiuno: true, kcal: 0, carb: 0, prot: 0, gras: 0 }];
const profile = { sex: 'M', age: 30, weight: 80, heightCm: 180, attivita: 'moderato' };
beforeEach(() => { cleanup(); localStorage.clear(); });

it('un digiuno a settimana: segnato, il consumo torna giusto', () => {
  const foodLog = {}, bwLog = {}; let kg = 80;
  for (let i = 0; i < 120; i++) {
    const k = giorniPrima(O, 119 - i), d = i % 7 === 2;
    bwLog[k] = { kg: Math.round(kg * 10) / 10 };
    foodLog[k] = d ? DIGIUNO : [{ kcal: 2700, carb: 300, prot: 160, gras: 80 }];
    if (d) kg -= 2700 / 7000;
  }
  expect(Math.abs(stimaAdattiva({ foodLog, bwLog, profile, oggiKey: O }).tdee - 2700)).toBeLessThan(120);
  expect(mediaKcal(k => kcalGiorno(foodLog[k]), O, giorniPrima)).toBe(Math.round(2700 * 6 / 7 / 10) * 10);
  expect(kcalGiorno([])).toBeNull();
});

it('i pasti che non si fanno', () => {
  const s = pastiSoliti({ pastiSaltati: ['Colazione', 'Spuntino'] });
  expect(s).toEqual(['Pranzo', 'Cena']);
  expect([8, 16, 22].map(h => pastoDellOra(h, s))).toEqual(['Pranzo', 'Cena', 'Cena']);
  expect(pastoDellOra(22, ['Pranzo'])).toBe('Pranzo');
});

it("nell'app: segno il digiuno, lo tolgo, e spengo la colazione", () => {
  localStorage.setItem('pb_profile', JSON.stringify(profile));
  const { container } = render(<App />);
  vaiA(container, 'Nutrizione');
  fireEvent.click(screen.getByText('Oggi digiuno'));
  expect(kcalGiorno(ls('pb_food_log')[O])).toBe(0);
  expect(screen.queryByLabelText('Aggiungi a Pranzo')).toBeNull();
  fireEvent.click(screen.getByText('Togli'));
  expect(ls('pb_food_log')[O]).toBeUndefined();
  const prima = screen.getByLabelText('Aggiungi a Pranzo').textContent;
  fireEvent.click(screen.getByRole('tab', { name: 'Piano' }));
  fireEvent.click(screen.getByText('Pasti che fai'));
  fireEvent.click(screen.getByRole('switch', { name: 'Colazione' }));
  expect(ls('pb_profile').pastiSaltati).toEqual(['Colazione']);
  fireEvent.click(screen.getByRole('tab', { name: 'Oggi' }));
  expect(screen.queryByLabelText('Aggiungi a Colazione')).toBeNull();
  const n = t => Number(t.match(/\d+/)[0]);
  expect(n(screen.getByLabelText('Aggiungi a Pranzo').textContent)).toBeGreaterThan(n(prima));
});
