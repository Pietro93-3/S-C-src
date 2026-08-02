import { describe, it, expect } from 'vitest';
import { diagnosiFase, aderenzaKcal, SETT_DEFICIT_LUNGO, SETT_STALLO } from './lib/diagnosiFase.js';
import { giorniPrima } from './lib/dateKeys.js';

const OGGI = '2026-07-30';
const fa = n => giorniPrima(OGGI, n);

// Calcolo di fase minimo, com'è prodotto da calcolaFase()
const inDeficit = { fase: { id: 'definizione', tipo: 'deficit' }, trendKgSett: [-0.75, -0.4], durataSett: [8, 16], kcal: 2100, limite: 1800 };
const inSurplus = { fase: { id: 'massa', tipo: 'surplus' }, trendKgSett: [0.15, 0.3], durataSett: [12, 24], kcal: 2900, limite: 1800 };
const aMantenimento = { fase: { id: 'mantenimento', tipo: 'mantenimento' }, trendKgSett: [-0.1, 0.1], durataSett: [4, 12], kcal: 2500, limite: 1800 };

const prog = (settimane, trendKgSett) => ({ pronto: true, settimane, trendKgSett });

// Diario alimentare: N giorni consecutivi a una media data
const diario = (giorni, kcalPerGiorno) => {
  const out = {};
  for (let i = 0; i < giorni; i++) out[fa(i)] = [{ nome: 'Pasto', kcal: kcalPerGiorno, carb: 0, prot: 0, gras: 0 }];
  return out;
};

describe('Aderenza al bersaglio calorico', () => {
  it('media e scostamento sui giorni davvero registrati', () => {
    const a = aderenzaKcal({ foodLog: diario(20, 2400), obiettivo: 2100, oggiKey: OGGI });
    expect(a.registrati).toBe(20);
    expect(a.media).toBe(2400);
    expect(a.scarto).toBeCloseTo(0.143, 2);
  });

  it('i giorni fuori finestra non entrano nella media', () => {
    const log = { ...diario(5, 2000), [fa(60)]: [{ nome: 'Vecchio', kcal: 5000 }] };
    expect(aderenzaKcal({ foodLog: log, obiettivo: 2000, oggiKey: OGGI }).registrati).toBe(5);
  });

  it('diario vuoto: nessuna media inventata', () => {
    expect(aderenzaKcal({ foodLog: {}, obiettivo: 2100, oggiKey: OGGI }).media).toBeNull();
  });
});

describe('Diagnosi — precedenza a chi non segue il piano', () => {
  it('peso fermo ma media sopra il bersaglio: prima si segnala il piano non seguito', () => {
    const d = diagnosiFase({ calcolo: inDeficit, prog: prog(4, 0), foodLog: diario(20, 2450), obiettivoKcal: 2100, oggiKey: OGGI });
    expect(d.id).toBe('aderenza');
    expect(d.titolo).toMatch(/più del bersaglio/);
    expect(d.testo).toMatch(/2450/);
  });

  it('segnala anche chi mangia troppo poco', () => {
    const d = diagnosiFase({ calcolo: inDeficit, prog: prog(4, 0), foodLog: diario(20, 1700), obiettivoKcal: 2100, oggiKey: OGGI });
    expect(d.id).toBe('aderenza');
    expect(d.titolo).toMatch(/meno del bersaglio/);
  });

  it('con pochi giorni registrati non si giudica l\'aderenza', () => {
    const d = diagnosiFase({ calcolo: inDeficit, prog: prog(4, 0), foodLog: diario(4, 2600), obiettivoKcal: 2100, oggiKey: OGGI });
    expect(d.id).not.toBe('aderenza');
  });

  it('uno scostamento piccolo non viene trattato come un problema', () => {
    const d = diagnosiFase({ calcolo: inDeficit, prog: prog(4, 0), foodLog: diario(20, 2150), obiettivoKcal: 2100, oggiKey: OGGI });
    expect(d.id).not.toBe('aderenza');
  });
});

describe('Diagnosi — diet break', () => {
  it('deficit lungo con peso fermo: pausa consigliata', () => {
    const d = diagnosiFase({ calcolo: inDeficit, prog: prog(11, 0), foodLog: diario(20, 2100), obiettivoKcal: 2100, oggiKey: OGGI });
    expect(d.id).toBe('diet_break');
    expect(d.gravita).toBe('consigliata');
    expect(d.azione.fase).toBe('dietbreak');
    expect(d.titolo).toMatch(/11 settimane/);
  });

  it('deficit lungo ma peso che scende ancora: pausa solo come possibilità', () => {
    const d = diagnosiFase({ calcolo: inDeficit, prog: prog(9, -0.5), foodLog: diario(20, 2100), obiettivoKcal: 2100, oggiKey: OGGI });
    expect(d.id).toBe('diet_break');
    expect(d.gravita).toBe('possibile');
  });

  it('oltre le 12 settimane la pausa è consigliata comunque', () => {
    const d = diagnosiFase({ calcolo: inDeficit, prog: prog(13, -0.5), foodLog: diario(20, 2100), obiettivoKcal: 2100, oggiKey: OGGI });
    expect(d.gravita).toBe('consigliata');
  });

  it('sotto le 8 settimane non si propone una pausa', () => {
    const d = diagnosiFase({ calcolo: inDeficit, prog: prog(SETT_DEFICIT_LUNGO - 1, 0), foodLog: diario(20, 2100), obiettivoKcal: 2100, oggiKey: OGGI });
    expect(d.id).toBe('stallo');
  });
});

describe('Diagnosi — stallo', () => {
  it('deficit giovane con peso fermo: correzione, non pausa', () => {
    const d = diagnosiFase({ calcolo: inDeficit, prog: prog(4, 0.02), foodLog: diario(20, 2100), obiettivoKcal: 2100, oggiKey: OGGI });
    expect(d.id).toBe('stallo');
    expect(d.testo).toMatch(/taglio contenuto|più attività/);
    expect(d.azione.aggiusta).toBe(true);
  });

  it('in massa il peso fermo significa surplus assente', () => {
    const d = diagnosiFase({ calcolo: inSurplus, prog: prog(5, 0), foodLog: diario(20, 2900), obiettivoKcal: 2900, oggiKey: OGGI });
    expect(d.id).toBe('stallo');
    expect(d.testo).toMatch(/surplus non c'è/);
  });

  it('a mantenimento il peso fermo non è un problema', () => {
    const d = diagnosiFase({ calcolo: aMantenimento, prog: prog(5, 0), foodLog: diario(20, 2500), obiettivoKcal: 2500, oggiKey: OGGI });
    expect(d.id).toBe('stallo');
    expect(d.azione).toBeNull();
    expect(d.testo).toMatch(/risultato atteso/);
  });

  it('due settimane sono troppo poche per parlare di stallo', () => {
    const d = diagnosiFase({ calcolo: inDeficit, prog: prog(SETT_STALLO - 1, 0), foodLog: diario(20, 2100), obiettivoKcal: 2100, oggiKey: OGGI });
    expect(d).toBeNull();
  });
});

describe('Diagnosi — durata oltre il consigliato', () => {
  it('massa che dura più del previsto, senza stallo', () => {
    const d = diagnosiFase({ calcolo: inSurplus, prog: prog(26, 0.2), foodLog: diario(20, 2900), obiettivoKcal: 2900, oggiKey: OGGI });
    expect(d.id).toBe('durata');
    expect(d.testo).toMatch(/mantenimento/);
  });
});

describe('Diagnosi — quando non c\'è niente da dire', () => {
  it('fase che procede come previsto: nessun avviso', () => {
    const d = diagnosiFase({ calcolo: inDeficit, prog: prog(5, -0.55), foodLog: diario(20, 2100), obiettivoKcal: 2100, oggiKey: OGGI });
    expect(d).toBeNull();
  });

  it('senza pesate sufficienti non si diagnostica niente', () => {
    expect(diagnosiFase({ calcolo: inDeficit, prog: { pronto: false }, foodLog: {}, obiettivoKcal: 2100, oggiKey: OGGI })).toBeNull();
  });

  it('senza fase impostata non si diagnostica niente', () => {
    expect(diagnosiFase({ calcolo: null, prog: prog(10, 0), foodLog: {}, obiettivoKcal: 2100, oggiKey: OGGI })).toBeNull();
  });
});
