import { describe, it, expect } from 'vitest';
import { giriDaIstanti, statisticheGiri, letturaDeriva, fmtGiro } from './lib/giri.js';
import { risultatiDiCircuito, valoreRisultato, miglioreDiSempre, confrontoUltimo } from './lib/storicoCondizionamento.js';

describe('Tempi per giro', () => {
  it('trasforma gli istanti dei tap in durate', () => {
    // tap a 100", 210", 340" → giri da 100", 110", 130"
    const giri = giriDaIstanti([100, 210, 340]);
    expect(giri.map(g => g.durata)).toEqual([100, 110, 130]);
    expect(giri.every(g => g.completo)).toBe(true);
  });

  it("il tempo dopo l'ultimo tap è un giro incompleto", () => {
    const giri = giriDaIstanti([100, 210], 300);
    expect(giri).toHaveLength(3);
    expect(giri[2]).toMatchObject({ durata: 90, completo: false });
  });

  it('una coda di pochi secondi non diventa un giro', () => {
    expect(giriDaIstanti([100, 210], 210.5)).toHaveLength(2);
  });

  it('istanti in disordine o non validi non rompono il calcolo', () => {
    const giri = giriDaIstanti([210, 100, null, NaN, -5]);
    expect(giri.map(g => g.durata)).toEqual([100, 110]);
  });

  it('nessun tap: nessun giro', () => {
    expect(giriDaIstanti([])).toEqual([]);
  });
});

describe('Statistiche dei giri', () => {
  const giri = giriDaIstanti([100, 210, 340, 500]);   // 100, 110, 130, 160

  it('media, migliore e peggiore', () => {
    const s = statisticheGiri(giri);
    expect(s.giriCompleti).toBe(4);
    expect(s.media).toBe(125);
    expect(s.migliore).toEqual({ n: 1, durata: 100 });
    expect(s.peggiore).toEqual({ n: 4, durata: 160 });
  });

  it('la deriva confronta prima e seconda metà', () => {
    // (130+160)/2 = 145 contro (100+110)/2 = 105 → +38%
    expect(statisticheGiri(giri).derivaPct).toBe(38);
  });

  it('con pochi giri la deriva non si calcola', () => {
    expect(statisticheGiri(giriDaIstanti([100, 210])).derivaPct).toBeNull();
  });

  it('il giro incompleto non entra nelle statistiche', () => {
    const s = statisticheGiri(giriDaIstanti([100, 210], 400));
    expect(s.giriCompleti).toBe(2);
    expect(s.peggiore.durata).toBe(110);
  });

  it('lettura della deriva', () => {
    expect(letturaDeriva(-10).testo).toMatch(/crescendo/);
    expect(letturaDeriva(3).testo).toMatch(/costante/);
    expect(letturaDeriva(12).testo).toMatch(/leggero calo/);
    expect(letturaDeriva(40).testo).toMatch(/calo marcato/);
    expect(letturaDeriva(null)).toBeNull();
  });

  it('formattazione mm:ss', () => {
    expect(fmtGiro(100)).toBe('1:40');
    expect(fmtGiro(59.6)).toBe('1:00');
  });
});

describe('Storico di un circuito', () => {
  const log = {
    '2026-07-30': [{ cond: { id: 'wc-22' }, mode: 'amrap', risultato: { round: 7 }, ts: 3 }],
    '2026-07-10': [{ cond: { id: 'wc-22' }, mode: 'amrap', risultato: { round: 6 }, ts: 2 },
                   { cond: { id: 'fin-3' }, mode: 'fortime', risultato: { sec: 300 }, ts: 1 }],
    '2026-06-01': [{ mode: 'amrap', risultato: { round: 9 } }],           // senza circuito: non conta
  };

  it('raccoglie solo i risultati di quel circuito, dal più recente', () => {
    const r = risultatiDiCircuito(log, 'wc-22');
    expect(r).toHaveLength(2);
    expect(r[0].data).toBe('2026-07-30');
    expect(r[1].data).toBe('2026-07-10');
  });

  it('un risultato senza circuito collegato resta fuori', () => {
    expect(risultatiDiCircuito(log, 'wc-99')).toHaveLength(0);
  });

  it('negli AMRAP vince chi fa più giri, nei lavori a tempo chi ci mette meno', () => {
    expect(valoreRisultato({ mode: 'amrap', risultato: { round: 7 } })).toMatchObject({ valore: 7, piuAltoMeglio: true });
    expect(valoreRisultato({ mode: 'fortime', risultato: { sec: 300 } })).toMatchObject({ valore: 300, piuAltoMeglio: false });
  });

  it('il migliore di sempre rispetta il verso del formato', () => {
    const amrap = [{ mode: 'amrap', risultato: { round: 5 }, data: 'a' }, { mode: 'amrap', risultato: { round: 8 }, data: 'b' }];
    expect(miglioreDiSempre(amrap).risultato.round).toBe(8);
    const tempo = [{ mode: 'fortime', risultato: { sec: 300 }, data: 'a' }, { mode: 'fortime', risultato: { sec: 260 }, data: 'b' }];
    expect(miglioreDiSempre(tempo).risultato.sec).toBe(260);
  });

  it('confronto con la volta precedente, con i giorni trascorsi', () => {
    const c = confrontoUltimo(risultatiDiCircuito(log, 'wc-22'));
    expect(c.delta).toBe(1);
    expect(c.migliorato).toBe(true);
    expect(c.giorniDaAllora).toBe(20);
  });

  it('un lavoro a tempo più veloce conta come miglioramento', () => {
    const r = [{ mode: 'fortime', risultato: { sec: 260 }, data: '2026-07-30' },
               { mode: 'fortime', risultato: { sec: 300 }, data: '2026-07-01' }];
    const c = confrontoUltimo(r);
    expect(c.delta).toBe(-40);
    expect(c.migliorato).toBe(true);
  });

  it('primo tentativo: nessun confronto inventato', () => {
    expect(confrontoUltimo([{ mode: 'amrap', risultato: { round: 5 }, data: 'a' }])).toBeNull();
  });
});
