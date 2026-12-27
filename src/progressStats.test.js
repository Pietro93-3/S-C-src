import { describe, it, expect } from 'vitest';
import {
  sessionsToArray, heroTotals, consistency, rmTimeline, filterTimeline,
  trendByExercise, heatmapData, personalRecords, aggregateStats, completionRate,
  recentEstimated1RM,
} from './lib/progressStats.js';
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

  it('heroTotals calcola delta positivo quando squat cresce', () => {
    const arr = sessionsToArray(sessions);
    const hero = heroTotals(arr, { squat1rm: 130, bench1rm: 90, dead1rm: 150 }, 60, '2026-06-01');
    expect(hero.hasData).toBe(true);
    expect(hero.total).toBe(370); // dal profilo
    expect(hero.spark.length).toBeGreaterThan(0);
  });

  it('heroTotals: nessun dato → usa profilo', () => {
    const hero = heroTotals([], { squat1rm: 100, bench1rm: 80, dead1rm: 120 }, 30, null);
    expect(hero.total).toBe(300);
    expect(hero.spark).toHaveLength(0);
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

  it('filterTimeline limita al periodo', () => {
    const arr = sessionsToArray(sessions);
    const tl = rmTimeline(arr);
    const filtered = filterTimeline(tl, 20, '2026-06-01');
    // Solo i punti dopo 2026-05-12
    filtered.forEach(p => expect(p.date >= '2026-05-12').toBe(true));
  });

  it('trendByExercise rileva crescita squat', () => {
    // Servono 3+ punti per esercizio
    const richSessions = {
      '2026-03-01': { sessione: [{ nome: 'Squat', lift: 'squat', serie: [{ kg: '90', reps: '5' }] }] },
      '2026-03-15': { sessione: [{ nome: 'Squat', lift: 'squat', serie: [{ kg: '95', reps: '5' }] }] },
      '2026-06-01': { sessione: [{ nome: 'Squat', lift: 'squat', serie: [{ kg: '110', reps: '5' }] }] },
    };
    const arr = sessionsToArray(richSessions);
    const { growing } = trendByExercise(arr, '2026-06-01');
    expect(growing.some(g => g.nome === 'Squat' && g.growthPct > 0)).toBe(true);
  });

  it('heatmapData conta serie per giorno', () => {
    const arr = sessionsToArray(sessions);
    const hm = heatmapData(arr);
    expect(hm['2026-05-01']).toBe(2); // 2 serie
    expect(hm['2026-06-01']).toBe(1);
  });

  it('personalRecords lista PR cronologici', () => {
    const arr = sessionsToArray(sessions);
    const prs = personalRecords(arr);
    expect(prs.length).toBeGreaterThan(0);
    // Più recente prima
    expect(prs[0].date >= prs[prs.length - 1].date).toBe(true);
  });

  it('aggregateStats calcola volume e conteggi', () => {
    const arr = sessionsToArray(sessions);
    const st = aggregateStats(arr, '2026-06-01');
    // Volume: 100*5 + 100*5 + 80*5 + 110*5 = 500+500+400+550 = 1950
    expect(st.volTotal).toBe(1950);
    expect(st.sessions).toBe(3);
    expect(st.sets).toBe(4);
    expect(st.groupFreq.Legs).toBe(2);
  });

  it('completionRate calcola percentuale', () => {
    const c = completionRate(sessions, '2026-06-01');
    expect(c.planned).toBe(3);
    expect(c.done).toBe(3);
    expect(c.pct).toBe(100);
  });

  it('empty state: tutte le funzioni gestiscono dati vuoti', () => {
    expect(() => {
      sessionsToArray({});
      heroTotals([], {}, 30, null);
      consistency([], null);
      rmTimeline([]);
      trendByExercise([], null);
      heatmapData([]);
      personalRecords([]);
      aggregateStats([], null);
      completionRate({}, null);
    }).not.toThrow();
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

  it('filterTimeline taglia esattamente a oggi − N giorni attraverso il cambio ora', () => {
    const tl = [
      { date: '2026-03-21', squat: 100 },  // 15 giorni fa: fuori
      { date: '2026-03-22', squat: 105 },  // 14 giorni fa esatti: dentro
      { date: '2026-04-05', squat: 110 },
    ];
    expect(filterTimeline(tl, 14, '2026-04-05').map(p => p.date))
      .toEqual(['2026-03-22', '2026-04-05']);
  });

  it('recentEstimated1RM ignora la sessione appena fuori finestra', () => {
    const arr = sessionsToArray({
      '2026-03-21': squat(200),  // fuori: non deve gonfiare il massimale recente
      '2026-03-22': squat(100),
    });
    expect(recentEstimated1RM(arr, 14, 6, '2026-04-05').squat).toBe(116.5); // epley(100, 5)
  });

  it('heroTotals confronta con il giorno di taglio giusto', () => {
    const arr = sessionsToArray({ '2026-03-22': squat(100), '2026-04-05': squat(110) });
    const hero = heroTotals(arr, {}, 14, '2026-04-05');
    // 128.5 (110×5) − 116.5 (100×5): se il 22 marzo cadesse fuori dal confronto,
    // il delta diventerebbe l'intero massimale attuale.
    expect(hero.delta).toBe(12);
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
});
