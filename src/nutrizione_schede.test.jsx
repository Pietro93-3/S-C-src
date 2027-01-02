import { describe, it, expect, beforeEach } from 'vitest';
import { render, cleanup, fireEvent } from '@testing-library/react';
import PowerbuildingAppRoot from './App.jsx';
import { vaiA } from './testUtils/naviga.js';
import { oggiChiave, giorniPrima } from './lib/dateKeys.js';
import { direzionePeso, verdettoPeso, kcalPerPastoVuoto, mediaKcal, pastoDellOra } from './lib/verdettoPeso.js';

const OGGI = oggiChiave();
const leggi = k => JSON.parse(localStorage.getItem(k));
const cerca = re => [...document.body.querySelectorAll('button')].filter(b => re.test(b.textContent.trim()));
const premi = re => { const b = cerca(re).at(-1); if (!b) throw new Error(`manca ${re}`); fireEvent.click(b); };
const aria = l => document.body.querySelector(`[aria-label="${l}"]`);
const profilo = { sex: 'M', age: 30, weight: 80, heightCm: 180 };
const goal = { kcal: 2400, prot: 160, carb: 290, gras: 66, bonusAllenamento: 0 };
const cibo = (id, pasto, nome, kcal, qta = '100 g') => ({ id, pasto, nome, qta, kcal, carb: 10, prot: 10, gras: 5 });
const apri = (dati = {}) => {
  for (const [k, v] of Object.entries({ pb_profile: profilo, pb_nutri_goals: goal, ...dati })) localStorage.setItem(k, JSON.stringify(v));
  const r = render(<PowerbuildingAppRoot />);
  vaiA(r.container, 'Nutrizione');
  return r;
};
// Peso che sale di 0,2 kg a settimana e 2500 kcal al giorno, per 60 giorni
const storia = () => {
  const bw = {}, food = {};
  for (let i = 60; i >= 0; i--) { const k = giorniPrima(OGGI, i); bw[k] = { kg: 80 - i * 0.03 }; food[k] = [cibo(`f${i}`, 'Pranzo', 'Riso', 2500)]; }
  return { pb_bw_log: bw, pb_food_log: food };
};
beforeEach(() => { cleanup(); localStorage.clear(); });

describe('Verdetto', () => {
  const s = v => ({ pronto: true, pendenzaKgSett: v });
  const t = (v, direzione, piano) => verdettoPeso({ stima: s(v), direzione, kgSettPiano: piano })?.testo;
  it('confronta dove vai con dove vuoi andare', () => {
    expect(t(0.2, 'perdere', -0.3)).toBe('Il peso sale, ma vuoi scendere');
    expect(t(0.01, 'perdere', -0.3)).toBe('Il peso è fermo, ma vuoi scendere');
    expect(t(-0.3, 'perdere', -0.3)).toBe('Stai scendendo al ritmo giusto');
    expect(t(-0.1, 'perdere', -0.3)).toMatch(/più piano/);
    expect(t(-0.9, 'perdere', -0.3)).toMatch(/più in fretta/);
    expect(t(-0.2, 'aumentare', 0.2)).toBe('Il peso scende, ma vuoi salire');
    expect(t(0.02, 'mantenere', 0)).toMatch(/stabile/);
    expect(verdettoPeso({ stima: { pronto: false }, direzione: 'perdere' })).toBeNull();
  });
  it('la direzione viene dal peso da raggiungere, non da una scelta a parte', () => {
    expect(direzionePeso({ pesoObiettivo: 75, obiettivoPeso: 'mantenere' }, 82)).toBe('perdere');
    expect(direzionePeso({ pesoObiettivo: 82.3 }, 82)).toBe('mantenere');
    expect(direzionePeso({ obiettivoPeso: 'aumentare' }, 82)).toBe('aumentare');
  });
  it('divide il resto fra i pasti vuoti; la media salta oggi', () => {
    expect(kcalPerPastoVuoto(['Cena', 'Spuntino'], 1000)).toEqual({ Cena: 750, Spuntino: 250 });
    expect(kcalPerPastoVuoto(['Cena'], -200)).toEqual({ Cena: 0 });
    expect(mediaKcal(k => (k === OGGI ? 300 : 2000), OGGI, giorniPrima)).toBe(2000);
    expect(pastoDellOra(8)).toBe('Colazione'); expect(pastoDellOra(20)).toBe('Cena');
  });
});

describe('Oggi', () => {
  it('dice quanto resta e apre gli alimenti toccando il pasto', () => {
    apri({ pb_food_log: { [OGGI]: [cibo('a', 'Pranzo', 'Riso', 900)] } });
    expect(document.body.textContent).toContain('1500kcal restano');
    expect(aria('Cambia quantità di Riso')).toBeNull();
    premi(/^PranzoRiso900$/);
    fireEvent.click(aria('Cambia quantità di Riso'));
    fireEvent.click(aria('Aumenta')); premi(/^Salva$/);
    expect(leggi('pb_food_log')[OGGI][0]).toMatchObject({ kcal: 990, qta: '110 g' });
    fireEvent.click(aria('Togli Riso'));
    expect(leggi('pb_food_log')[OGGI]).toBeUndefined();
  });
  it('oltre l\'obiettivo lo dice', () => {
    apri({ pb_food_log: { [OGGI]: [cibo('a', 'Pranzo', 'Riso', 2600)] } });
    expect(document.body.textContent).toContain('200kcal di troppo');
  });
  it('un pasto vuoto apre l\'aggiunta già su quel pasto, che si può cambiare', () => {
    apri({ pb_my_foods: [{ id: 'm', nome: 'Avena', qta: '100 g', kcal: 370, carb: 60, prot: 13, gras: 7 }] });
    fireEvent.click(aria('Aggiungi a Cena'));
    premi(/^Spuntino$/);
    premi(/^Avena/);
    expect(leggi('pb_food_log')[OGGI][0]).toMatchObject({ nome: 'Avena', pasto: 'Spuntino', kcal: 370 });
  });
  it('un cibo nuovo, con la virgola, si aggiunge e si salva', () => {
    apri();
    premi(/^Aggiungi cibo$/);
    const campo = ph => document.body.querySelector(`input[placeholder="${ph}"]`);
    fireEvent.change(campo('es. petto di pollo'), { target: { value: 'Ricotta' } });
    fireEvent.change(document.body.querySelector('[aria-label="Calorie"]'), { target: { value: '150' } });
    fireEvent.change(document.body.querySelector('[aria-label="Grassi (g)"]'), { target: { value: '10,5' } });
    premi(/^Aggiungi 150 kcal$/);
    expect(Object.values(leggi('pb_food_log'))[0][0]).toMatchObject({ nome: 'Ricotta', kcal: 150, gras: 10.5 });
    expect(leggi('pb_my_foods')[0].nome).toBe('Ricotta');
  });
  it('peso e girovita si segnano dalla riga in fondo', () => {
    apri();
    premi(/^Peso di stamattina/);
    fireEvent.change(document.body.querySelector('input[placeholder="80,5"]'), { target: { value: '81,3' } });
    premi(/^Salva misure$/);
    expect(leggi('pb_bw_log')[OGGI].kg).toBe(81.3);
    expect(document.body.textContent).toContain('81,3 kg');
  });
  it('un giorno passato si può chiudere col solo totale', () => {
    apri();
    fireEvent.click(aria('Giorno prima'));
    fireEvent.change(document.body.querySelector('input[placeholder="2100"]'), { target: { value: '2200' } });
    premi(/^Salva$/);
    expect(leggi('pb_food_log')[giorniPrima(OGGI, 1)][0]).toMatchObject({ riepilogo: true, kcal: 2200 });
    premi(/^Torna a oggi$/);
    expect(document.body.textContent).toContain('2400kcal restano');
  });
});

describe('Andamento e Piano', () => {
  it('senza dati spiega cosa serve, con le schede vecchie ancora in memoria', () => {
    localStorage.setItem('pb_nutri_tab', 'comeva');
    apri();
    expect(document.body.textContent).toContain('Servono ancora un po\' di dati');
  });
  it('il consiglio cambia le calorie solo quando lo si accetta', () => {
    apri({ ...storia(), pb_profile: { ...profilo, pesoObiettivo: 75 }, pb_nutri_goals: { ...goal, kcal: 2600 } });
    expect(document.body.textContent).toMatch(/Ti conviene passare a/);
    expect(leggi('pb_nutri_goals').kcal).toBe(2600);
    premi(/^Andamento$/);
    expect(document.body.textContent).toContain('Il peso sale, ma vuoi scendere');
    const n = Number(cerca(/^Porta l'obiettivo a/)[0].textContent.match(/\d+/)[0]);
    premi(/^Porta l'obiettivo a/);
    expect(n).toBeLessThan(2600);
    expect(leggi('pb_nutri_goals').kcal).toBe(n);
  });
  it('il peso da raggiungere si cambia coi tasti o scrivendolo, e decide la direzione', () => {
    apri(); premi(/^Piano$/);
    fireEvent.click(aria('Mezzo chilo in meno'));
    expect(leggi('pb_profile')).toMatchObject({ pesoObiettivo: 79.5, obiettivoPeso: 'perdere' });
    const campo = aria('Peso da raggiungere in chili');
    fireEvent.change(campo, { target: { value: '7' } });
    expect(leggi('pb_profile').pesoObiettivo).toBe(79.5);
    fireEvent.change(campo, { target: { value: '75,5' } }); fireEvent.blur(campo);
    expect(leggi('pb_profile').pesoObiettivo).toBe(75.5);
    premi(/^Veloce$/);
    expect(leggi('pb_nutri_goals').andatura).toBe('aggressivo');
  });
  it('ogni pagina interna si apre, torna indietro e non mostra commenti o valori rotti', () => {
    apri({ ...storia(), pb_profile: { ...profilo, pesoObiettivo: 75 } });
    const giro = { Piano: [/^Massa grassa/, /^Giorni di allenamento/, /^Fase/, /^Cambia$/], Andamento: [/^Peso nel dettaglio/, /^Calorie, macro/, /^Come calcolo/] };
    for (const [scheda, pagine] of Object.entries(giro)) {
      premi(new RegExp(`^${scheda}$`));
      for (const p of pagine) {
        premi(p);
        expect(document.body.textContent).not.toMatch(/\/\*|\*\/|NaN|undefined/);
        premi(new RegExp(`^‹ ${scheda}$`));
      }
    }
  });
});
