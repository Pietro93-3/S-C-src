import { describe, it, expect, beforeEach } from 'vitest';
import { render, cleanup, fireEvent, screen } from '@testing-library/react';
import App from './App.jsx';
import { vaiA } from './testUtils/naviga.js';
import { stimaAdattiva } from './lib/tdeeAdattivo.js';
import { mediaKcal, pastoDellOra } from './lib/verdettoPeso.js';
import { obiettivoGiorno } from './lib/digiuno.js';
import { analisiPeriodo, kcalGiorno, pastiSoliti } from './lib/nutrizione.js';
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
  fireEvent.click(screen.getByText('Pasti e digiuni'));
  fireEvent.click(screen.getByRole('switch', { name: 'Colazione' }));
  expect(ls('pb_profile').pastiSaltati).toEqual(['Colazione']);
  fireEvent.click(screen.getByRole('tab', { name: 'Oggi' }));
  expect(screen.queryByLabelText('Aggiungi a Colazione')).toBeNull();
  const n = t => Number(t.match(/\d+/)[0]);
  expect(n(screen.getByLabelText('Aggiungi a Pranzo').textContent)).toBeGreaterThan(n(prima));
});

describe('Le calorie di un digiuno vanno nei giorni dopo', () => {
  const g = { kcal: 2100, bonusAllenamento: 200 };
  const conDigiuni = (...fa) => Object.fromEntries(fa.map(i => [giorniPrima(O, i), DIGIUNO]));
  const somma = (foodLog, da, a) => { let s = 0; for (let i = da; i >= a; i--) s += obiettivoGiorno({ g, foodLog, dkey: giorniPrima(O, i) }); return s; };
  it('uno solo si recupera in sei giorni, e poi basta', () => {
    const f = conDigiuni(10);
    expect(obiettivoGiorno({ g, foodLog: f, dkey: giorniPrima(O, 9) })).toBe(2450);
    expect(obiettivoGiorno({ g, foodLog: f, dkey: giorniPrima(O, 11) })).toBe(2100);
    expect(obiettivoGiorno({ g, foodLog: f, dkey: giorniPrima(O, 3) })).toBe(2100);
    expect(somma(f, 10, 4)).toBe(2100 * 7);
  });
  it('ogni settimana, una o due volte, la media resta quella', () => {
    const uno = conDigiuni(2, 9, 16, 23, 30, 37), due = conDigiuni(2, 5, 9, 12, 16, 19, 23, 26, 30, 33, 37, 40);
    expect(somma(uno, 27, 0) / 28).toBe(2100);
    expect(somma(due, 27, 0) / 28).toBe(2100);
  });
  it("il bonus dell'allenamento non si moltiplica; spento, non cambia niente", () => {
    const f = conDigiuni(1), sessions = { [O]: { sessione: [{}] } };
    expect(obiettivoGiorno({ g, foodLog: f, sessions, dkey: O })).toBe(2650);
    expect(obiettivoGiorno({ g, foodLog: f, sessions, dkey: O, dividi: false })).toBe(2300);
  });
  it('chi mangia il giusto dopo un digiuno risulta in linea', () => {
    const foodLog = {};
    for (let i = 13; i >= 0; i--) foodLog[giorniPrima(O, i)] = i % 7 === 6 ? DIGIUNO : [{ kcal: 2450 }];
    const obiettivoDi = dkey => obiettivoGiorno({ g, foodLog, dkey });
    const a = analisiPeriodo({ foodLog, oggiKey: O, giorni: 14, obiettivo: 2100, obiettivoDi }).aderenza;
    expect(a).toMatchObject({ pct: 100, scartoMedio: 0 });
  });
  it("nell'app: Oggi lo dice, e si spegne", () => {
    localStorage.setItem('pb_profile', JSON.stringify(profile));
    localStorage.setItem('pb_nutri_goals', JSON.stringify({ kcal: 2100, prot: 160, carb: 200, gras: 70 }));
    localStorage.setItem('pb_food_log', JSON.stringify(conDigiuni(1)));
    const { container } = render(<App />);
    vaiA(container, 'Nutrizione');
    expect(container.textContent).toContain('2450kcal restano');
    expect(container.textContent).toContain('350 kcal in più per il digiuno di');
    fireEvent.click(screen.getByText('Piano')); fireEvent.click(screen.getByText('Pasti e digiuni'));
    fireEvent.click(screen.getByRole('switch', { name: /Dividi un digiuno/ }));
    fireEvent.click(screen.getByText('Oggi'));
    expect(container.textContent).toContain('2100kcal restano');
  });
});

describe('Fase', () => {
  const apri = (extra = {}) => {
    for (const [k, v] of Object.entries({ pb_profile: profile, pb_nutri_tab: 'x', ...extra })) localStorage.setItem(k, JSON.stringify(v));
    const { container } = render(<App />);
    vaiA(container, 'Nutrizione'); fireEvent.click(screen.getByText('Piano')); fireEvent.click(screen.getByText('Fase'));
    return container;
  };
  it('si sceglie, si parte con le sue calorie, si toglie', () => {
    const c = apri({ pb_profile: { ...profile, pesoObiettivo: 90 } });
    fireEvent.click(screen.getByText('Definizione'));
    const b = screen.getByText(/^Inizia con/), kcal = Number(b.textContent.match(/\d+/)[0]);
    fireEvent.click(b);
    // Voleva salire a 90 kg: il peso vecchio non deve spegnere la fase appena scelta
    expect(ls('pb_nutri_goals')).toMatchObject({ fase: 'definizione', kcal, faseDal: O });
    expect(ls('pb_profile').pesoObiettivo).toBe(0);
    expect(c.textContent).toContain('È presto per dirlo');
    fireEvent.click(screen.getByText('Cambia fase')); fireEvent.click(screen.getByText('Nessuna fase'));
    expect(ls('pb_nutri_goals').fase).toBeNull();
  });
  it('la reverse diet sale da sola, settimana per settimana', () => {
    const c = apri({ pb_nutri_goals: { kcal: 2000, prot: 160, carb: 200, gras: 60, fase: 'reverse', faseDal: giorniPrima(O, 15) } });
    expect(c.textContent).toContain('Settimana 3');
    expect(c.textContent).toContain('Questa settimana si sale');
  });
});
