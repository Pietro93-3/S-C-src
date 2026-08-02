import { describe, it, expect } from 'vitest';
import { conditioningTimeline, conditioningStats } from './lib/progressStats.js';

// Unico controllo salvato da hybrid_setup.test.jsx: le sessioni di
// condizionamento con logE strutturato devono confluire nelle statistiche.
// Riscritto sulla funzione di aggregazione invece che sull'interfaccia, così
// non si rompe a ogni ritocco di etichette o di navigazione.

const sessioni = {
  '2026-07-02': { fromHybrid: true, tipoHybrid: 'e', logE: { km: 8, minuti: 45 } },
  '2026-07-09': { fromHybrid: true, tipoHybrid: 'e', logE: { km: 10, minuti: 55 } },
  '2026-07-16': { fromHybrid: true, tipoHybrid: 'hic' },
  '2026-07-20': { fromHybrid: true, tipoHybrid: 'se' },
  '2026-06-11': { fromHybrid: true, tipoHybrid: 'e', logE: { km: 5, minuti: 30 } },
};
const OGGI = '2026-07-24';

describe('conditioningTimeline', () => {
  it('somma km e minuti delle sessioni E mese per mese', () => {
    const t = conditioningTimeline(sessioni, OGGI);
    const luglio = t.find(m => m.month === '2026-07');
    expect(luglio.e).toBe(2);
    expect(luglio.km).toBe(18);       // 8 + 10
    expect(luglio.minuti).toBe(100);  // 45 + 55
  });

  it('conta separatamente le sessioni HIC e SE', () => {
    const luglio = conditioningTimeline(sessioni, OGGI).find(m => m.month === '2026-07');
    expect(luglio.hic).toBe(1);
    expect(luglio.se).toBe(1);
  });

  it('tiene i mesi distinti e in ordine cronologico', () => {
    const t = conditioningTimeline(sessioni, OGGI);
    expect(t.map(m => m.month)).toEqual(['2026-06', '2026-07']);
    expect(t[0].km).toBe(5);
  });

  it('ignora le sessioni future', () => {
    const conFuturo = { ...sessioni, '2026-12-01': { fromHybrid: true, tipoHybrid: 'e', logE: { km: 99 } } };
    const t = conditioningTimeline(conFuturo, OGGI);
    expect(t.some(m => m.month === '2026-12')).toBe(false);
  });

  it('regge sessioni senza logE senza produrre NaN', () => {
    const t = conditioningTimeline({ '2026-07-01': { fromHybrid: true, tipoHybrid: 'e' } }, OGGI);
    expect(t[0].km).toBe(0);
    expect(t[0].minuti).toBe(0);
  });

  it('non conta nulla senza sessioni', () => {
    expect(conditioningTimeline({}, OGGI)).toEqual([]);
    expect(conditioningTimeline(null, OGGI)).toEqual([]);
  });
});

describe('conditioningStats', () => {
  it('produce un riepilogo senza andare in errore sui dati reali', () => {
    const s = conditioningStats(sessioni, OGGI);
    expect(s).toBeTruthy();
  });
});
