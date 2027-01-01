import { describe, it, expect } from 'vitest';
import { disegnoTimer } from './lib/disegnoTimer.js';

describe('Anello del Timer prima di partire', () => {
  it('Tabata: lavoro e pausa si alternano, il totale è quello del cronometro', () => {
    const d = disegnoTimer('tabata', { tabRounds: 8, tabWorkSec: 20, tabRestSec: 10 });
    expect(d.totale).toBe(240);
    expect(d.pezzi.length).toBe(16);
    expect(d.pezzi.slice(0, 3).map(p => p.via)).toEqual([1, 0, 1]);
  });
  it('con tanti set si disegna un set per spicchio, e il totale non cambia', () => {
    const d = disegnoTimer('tabata', { tabRounds: 8, tabWorkSec: 20, tabRestSec: 10, tabSets: 4, tabSetRest: 60 });
    expect(d.totale).toBe(4 * 240 + 3 * 60);
    expect(d.pezzi.map(p => p.sec)).toEqual([240, 60, 240, 60, 240, 60, 240]);
  });
  it('EMOM: uno spicchio per partenza, il minuto senza esercizi è una pausa', () => {
    const d = disegnoTimer('emom', { emomRounds: 4, emomIntSec: 60 }, [[{ nome: 'A' }], []]);
    expect(d.pezzi.map(p => p.via)).toEqual([1, 0, 1, 0]);
  });
  it('AMRAP a blocchi e For Time ripetuto contano le pause', () => {
    expect(disegnoTimer('amrap', { amrapMin: 10, amrapExtra: [{ rest: 120, min: 5 }] }).totale).toBe(1020);
    expect(disegnoTimer('fortime', { capMin: 5, ftSets: 3, ftSetRest: 60 }).totale).toBe(1020);
  });
  it('chi non ha una fine non inventa un totale', () => {
    expect(disegnoTimer('fortime', { capMin: 0, ftSets: 3 }).totale).toBe(null);
    expect(disegnoTimer('deathby', {}).totale).toBe(null);
  });
});
