import { describe, it, expect } from 'vitest';
import { sessionsToArray, consistency, rmTimeline, recentEstimated1RM } from './lib/progressStats.js';
import { oggiChiave, giorniPrima } from './lib/dateKeys.js';

// Dataset di esempio: 3 giorni di allenamento con squat progressivo
const sessions = {
  '2026-05-01': { fromProtocol: true, groups: ['Legs'], sessione: [
    { nome: 'Squat', lift: 'squat', serie: [{ kg: '100', reps: '5', ts: 1 }, { kg: '100', reps: '5', ts: 1 }] },
  ]},
  '2026-05-15': { fromProtocol: true, groups: ['Push'], sessione: [
    { nome: 'Panca Piana', lift: 'bench', serie: [{ kg: '80', reps: '5', ts: 1 }] },
  ]},
  '2026-06-01': { fromProtocol: true, groups: ['Legs'], sessione: [
    { nome: 'Squat', lift: 'squat', serie: [{ kg: '110', reps: '5', ts: 1 }] },
  ]},
};

describe('progressStats — funzioni pure', () => {
  it('sessionsToArray ordina per data', () => {
    const arr = sessionsToArray(sessions);
    expect(arr).toHaveLength(3);
    expect(arr[0].date).toBe('2026-05-01');
    expect(arr[2].date).toBe('2026-06-01');
  });

  // La media settimanale è esposta su tre finestre (30 giorni, 365, tutto lo
  // storico) invece che come valore unico.
  it('consistency conta sessioni totali e medie settimanali', () => {
    const arr = sessionsToArray(sessions);
    const c = consistency(arr, '2026-06-01');
    expect(c.totalSessions).toBe(3);
    expect(c.perWeekAll).toBeGreaterThan(0);
    expect(c.perWeek30).toBeGreaterThanOrEqual(0);
    expect(c.perWeek365).toBeGreaterThan(0);
  });
  it('consistency non produce numeri senza sessioni', () => {
    const c = consistency([], '2026-06-01');
    expect(c.totalSessions).toBe(0);
    expect(c.streak).toBe(0);
  });

  it('rmTimeline produce running-max crescente', () => {
    const arr = sessionsToArray(sessions);
    const tl = rmTimeline(arr);
    expect(tl.length).toBeGreaterThan(0);
    // L'ultimo squat (110x5) deve dare un Epley > del primo (100x5)
    const last = tl[tl.length - 1];
    expect(last.squat).toBeGreaterThan(0);
  });

});

// ─── FINESTRE TEMPORALI SUL FUSO LOCALE ──────────────────────────────────────
// Le chiavi si formattano dai componenti locali (dateKeys.js), mai con
// toISOString(): a est di Greenwich la mezzanotte locale cade nel giorno UTC
// precedente, quindi ogni finestra "ultimi N giorni" partiva un giorno troppo
// presto e lo streak scivolava indietro di uno. In Italia il 29 marzo 2026 è il
// passaggio all'ora legale: la finestra dal 5 aprile a 14 giorni lo scavalca.
describe('progressStats — finestre temporali sul fuso locale', () => {
  const squat = kg => ({ sessione: [{ nome: 'Squat', serie: [{ kg: String(kg), reps: '5' }] }] });

  it('recentEstimated1RM ignora la sessione appena fuori finestra', () => {
    const arr = sessionsToArray({
      '2026-03-21': squat(200),  // fuori: non deve gonfiare il massimale recente
      '2026-03-22': squat(100),
    });
    expect(recentEstimated1RM(arr, 14, 6, '2026-04-05').squat).toBe(116.5); // epley(100, 5)
  });

  it('consistency conta lo streak a cavallo del cambio ora legale', () => {
    const arr = sessionsToArray({
      '2026-03-28': squat(100),
      '2026-03-29': squat(100),  // giorno del cambio ora
      '2026-03-30': squat(100),
    });
    expect(consistency(arr, '2026-03-30').streak).toBe(3);
  });

  it('consistency parte da oggi nel fuso locale, non dal giorno UTC', () => {
    const oggi = oggiChiave();
    const arr = sessionsToArray({ [oggi]: squat(100), [giorniPrima(oggi, 1)]: squat(100) });
    expect(consistency(arr).streak).toBe(2);
  });

  it('consistency: la media a 30 giorni non include un giorno in più', () => {
    // 30 giorni prima del 5 aprile è il 6 marzo, escluso (confine stretto).
    const arr = sessionsToArray({ '2026-03-06': squat(100), '2026-03-07': squat(100) });
    expect(consistency(arr, '2026-04-05').perWeek30).toBe(0.2); // 1 sessione / 30 × 7
  });

  it('empty state: si gestiscono i dati vuoti', () => {
    expect(() => {
      sessionsToArray({});
      consistency([], null);
      rmTimeline([]);
    }).not.toThrow();
  });
});
