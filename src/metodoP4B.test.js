import { describe, it, expect } from 'vitest';
import { carichiRussianBear, serieRussianBear, RUSSIAN_BEAR_TABLE } from './lib/metodoRussianBear.js';
import { serieTSBO, inclineOneRepMax, TSBO_TABLE } from './lib/metodoTSBO.js';

describe('Russian Bear — carichi dalla tabella (1RM reale)', () => {
  it('1RM=100, all.1: money 80, back-off 72.5 e 65', () => {
    const c = carichiRussianBear(100, 0);
    expect(c.moneySet).toBe(80);
    expect(c.backoff90).toBe(72.5);
    expect(c.backoff80).toBe(65);
  });
  it('1RM=100, all.6: money 92.5, back-off 82.5 e 75', () => {
    const c = carichiRussianBear(100, 5);
    expect(c.moneySet).toBe(92.5);
    expect(c.backoff90).toBe(82.5);
    expect(c.backoff80).toBe(75);
  });
  it('money set sale di +2.5% per allenamento (tabella)', () => {
    const pcts = RUSSIAN_BEAR_TABLE.map(r => r.moneySet);
    expect(pcts).toEqual([80, 82.5, 85, 87.5, 90, 92.5]);
  });
  it('struttura seduta: money + back-off 90 + back-off 80 (1+1+1 iniziali)', () => {
    const s = serieRussianBear(100, 0);
    expect(s.length).toBe(3);
    expect(s[0].ruolo).toBe('money');
    expect(s[1].ruolo).toBe('backoff90');
    expect(s[2].ruolo).toBe('backoff80');
    expect(s.every(x => x.reps === 5)).toBe(true);
  });
  it('il back-off 80% ha il commento sulle serie dinamiche', () => {
    const s = serieRussianBear(100, 0);
    expect(s[2].note).toContain('finché');
  });
  it('senza 1RM → nessuna serie', () => {
    expect(serieRussianBear(0, 0)).toEqual([]);
  });
});

// Il TS-BO lavora sul 1RM della panca piana: le percentuali della tabella si
// applicano direttamente a quello, senza passare da una inclinata derivata.
describe('TS-BO — percentuali sul 1RM di panca piana', () => {
  it('1RM panca 100, all.1: top 80% = 80, back-off 68% = 68', () => {
    const s = serieTSBO(100, 0);
    expect(s[0].ruolo).toBe('top');
    expect(s[0].kg).toBe(80);
    expect(s[0].reps).toBe(5);
    const bo = s.filter(x => x.ruolo === 'backoff');
    expect(bo.length).toBe(4);
    expect(bo[0].kg).toBe(68);
    expect(bo.every(x => x.reps === 5)).toBe(true);
  });
  it('all.6: top 92.5% = 92.5, struttura 1 top + 4 back-off', () => {
    const s = serieTSBO(100, 5);
    expect(s[0].kg).toBe(92.5);
    expect(s.length).toBe(5);       // 1 + 4
  });
  it('il carico del top set cresce a ogni allenamento', () => {
    const top = [0,1,2,3,4,5].map(a => serieTSBO(100, a)[0].kg);
    for (let i = 1; i < top.length; i++) expect(top[i]).toBeGreaterThan(top[i - 1]);
  });
  it('senza 1RM non produce serie', () => {
    expect(serieTSBO(0, 0)).toEqual([]);
  });
  it('top set sale +2.5% per allenamento', () => {
    expect(TSBO_TABLE.map(r => r.topSet)).toEqual([80, 82.5, 85, 87.5, 90, 92.5]);
  });
  it('senza 1RM → nessuna serie', () => {
    expect(serieTSBO(0, 0)).toEqual([]);
  });
});
