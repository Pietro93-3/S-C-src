import { describe, it, expect } from 'vitest';
import { carichi605, variante605, VARIANTI_605, RECUPERO_605, stima6RM } from './lib/metodo605.js';

// Decremento e incremento non sono fissi: dipendono dalla fascia del 6RM.
//   605 → 50-90 kg   · −5  / +2,5
//   610 → 90-140 kg  · −10 / +5
//   615 → 140-180 kg · −15 / +7,5
//   620 → oltre 180  · −20 / +10

describe('Metodo 605 — varianti per fascia di 6RM', () => {
  it('sceglie la variante dalla fascia', () => {
    expect(variante605(70).nome).toBe('605');
    expect(variante605(100).nome).toBe('610');
    expect(variante605(150).nome).toBe('615');
    expect(variante605(200).nome).toBe('620');
  });
  it('i confini includono l\'estremo inferiore', () => {
    expect(variante605(89.5).nome).toBe('605');
    expect(variante605(90).nome).toBe('610');
    expect(variante605(140).nome).toBe('615');
    expect(variante605(180).nome).toBe('620');
  });
  it('ogni variante ha decremento doppio dell\'incremento', () => {
    VARIANTI_605.forEach(v => expect(v.decPerSerie).toBe(v.incPerSessione * 2));
  });
  it('il recupero è 2\'-4\' per tutte le varianti', () => {
    VARIANTI_605.forEach(v => expect(v.recupero).toBe(RECUPERO_605));
  });
});

describe('Metodo 605 — carichi con 6RM 100 kg (variante 610: −10 / +5)', () => {
  it('allenamento 1: 100/90/80/70', () => {
    expect(carichi605(100, 0, 4)).toEqual([100, 90, 80, 70]);
  });
  it('allenamento 2: 105/95/85/75', () => {
    expect(carichi605(100, 1, 4)).toEqual([105, 95, 85, 75]);
  });
  it('allenamento 3: 110/100/90/80', () => {
    expect(carichi605(100, 2, 4)).toEqual([110, 100, 90, 80]);
  });
});

describe('Metodo 605 — carichi con 6RM 80 kg (variante 605: −5 / +2,5)', () => {
  it('allenamento 1: 80/75/70/65', () => {
    expect(carichi605(80, 0, 4)).toEqual([80, 75, 70, 65]);
  });
  it('decremento di 5 kg tra le serie nella stessa seduta', () => {
    const c = carichi605(80, 0, 4);
    expect(c[0] - c[1]).toBe(5);
    expect(c[1] - c[2]).toBe(5);
    expect(c[2] - c[3]).toBe(5);
  });
  it('incremento di 2,5 kg su tutte le serie alla seduta successiva', () => {
    const a1 = carichi605(80, 0, 4);
    const a2 = carichi605(80, 1, 4);
    a1.forEach((v, i) => expect(a2[i] - v).toBe(2.5));
  });
});

describe('Metodo 605 — regole comuni', () => {
  it('la prima serie del primo allenamento è esattamente il 6RM', () => {
    expect(carichi605(100, 0, 4)[0]).toBe(100);
    expect(carichi605(72.5, 0, 4)[0]).toBe(72.5);
  });
  it('non produce mai carichi negativi (clamp a 0)', () => {
    expect(Math.min(...carichi605(10, 0, 6))).toBe(0);
  });
  it('i carichi salgono di seduta in seduta a ogni fascia', () => {
    [70, 100, 150, 200].forEach(six => {
      const a1 = carichi605(six, 0, 4), a2 = carichi605(six, 1, 4);
      a1.forEach((v, i) => expect(a2[i]).toBeGreaterThan(v));
    });
  });
});

// Il 6RM non è il massimale: confonderli proponeva carichi molto più alti del
// dovuto (per una panca da 88 kg di 1RM, 88 kg per 6 ripetizioni a cedimento).
describe('Metodo 605 — stima del 6RM dal massimale', () => {
  it('usa la stessa formula dei carichi di riferimento (1RM / 1,2)', () => {
    expect(stima6RM(88)).toBe(73.5);    // 88 / 1.2 = 73.33 → 73.5
    expect(stima6RM(120)).toBe(100);
  });
  it('la stima è sempre ben sotto il massimale', () => {
    [60, 88, 100, 150, 200].forEach(rm => {
      expect(stima6RM(rm)).toBeLessThan(rm);
      expect(stima6RM(rm)).toBeGreaterThan(rm * 0.75);
    });
  });
  it('senza massimale non stima nulla', () => {
    expect(stima6RM(0)).toBe(0);
    expect(stima6RM(null)).toBe(0);
  });
  it('il 6RM misurato porta a carichi diversi dal massimale usato per errore', () => {
    const daMisura = carichi605(72.5, 1, 4);   // 6RM reale
    const daMassimale = carichi605(88, 1, 4);  // errore: 1RM al posto del 6RM
    expect(daMisura[0]).toBe(75);
    expect(daMassimale[0]).toBe(90.5);         // 15.5 kg di troppo
    expect(daMassimale[0] - daMisura[0]).toBeGreaterThan(15);
  });
});
