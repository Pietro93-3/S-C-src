import { describe, it, expect } from 'vitest';
import { gruppiSecondari, QUOTA_INDIRETTA } from './lib/gruppiSecondari.js';
import { serieSettimanaliPerGruppo } from './lib/statsIpertrofia.js';
import { giorniPrima } from './lib/dateKeys.js';

const OGGI = '2026-07-30';
const fa = n => giorniPrima(OGGI, n);
const sess = (date, sessione) => ({ date, sessione });
const serie = (n, kg, reps) => Array.from({ length: n }, () => ({ kg: String(kg), reps: String(reps) }));

describe('Quali gruppi ricevono mezza serie', () => {
  it('le spinte orizzontali danno lavoro a tricipiti e deltoide anteriore', () => {
    expect(gruppiSecondari('Panca Piana', 'Chest').sort()).toEqual(['Arms', 'Shoulders']);
    expect(gruppiSecondari('Piegamenti', 'Chest').sort()).toEqual(['Arms', 'Shoulders']);
  });

  it('le spinte verticali danno lavoro ai tricipiti', () => {
    expect(gruppiSecondari('Military Press', 'Shoulders')).toEqual(['Arms']);
    expect(gruppiSecondari('Arnold press con manubri', 'Shoulders')).toEqual(['Arms']);
  });

  it('le trazioni danno lavoro ai bicipiti', () => {
    expect(gruppiSecondari('Trazioni', 'Back')).toEqual(['Arms']);
    expect(gruppiSecondari('Lat machine', 'Back')).toEqual(['Arms']);
  });

  it('il rematore aggiunge anche il deltoide posteriore', () => {
    expect(gruppiSecondari('Rematore con bilanciere', 'Back').sort()).toEqual(['Arms', 'Shoulders']);
  });

  it('lo stacco dà lavoro alla schiena, che non è il suo gruppo', () => {
    expect(gruppiSecondari('Stacco da terra', 'Legs')).toEqual(['Back']);
    expect(gruppiSecondari('Stacco Rumeno', 'Legs')).toEqual(['Back']);
  });

  it('gli isolamenti non regalano lavoro a nessuno', () => {
    expect(gruppiSecondari('Croci con manubri su panca piana', 'Chest')).toEqual([]);
    expect(gruppiSecondari('Alzate Laterali', 'Shoulders')).toEqual([]);
    expect(gruppiSecondari('Curl con bilanciere', 'Arms')).toEqual([]);
    expect(gruppiSecondari('Leg extension', 'Legs')).toEqual([]);
  });

  it('lo squat non conta come lavoro di addome', () => {
    expect(gruppiSecondari('Squat', 'Legs')).toEqual([]);
  });

  it('il gruppo bersaglio non compare fra i secondari', () => {
    // "Dip" ha il petto come bersaglio: le braccia sì, il petto no
    expect(gruppiSecondari('Dip', 'Chest')).toEqual(['Arms']);
    // se il bersaglio fosse già Arms, non si conta due volte
    expect(gruppiSecondari('Dip', 'Arms')).toEqual([]);
  });

  it('"Dip su panca" è lavoro di tricipiti, non una spinta di petto', () => {
    expect(gruppiSecondari('Dip su panca', 'Arms')).toEqual([]);
  });
});

describe('Conteggio frazionario nelle statistiche', () => {
  it('una seduta di panca dà serie piene al petto e mezze a braccia e spalle', () => {
    const arr = [sess(fa(1), [{ nome: 'Panca Piana', serie: serie(4, 80, 8) }])];
    const g = serieSettimanaliPerGruppo(arr, { settimane: 1, todayKey: OGGI });
    expect(g.Chest.serie).toBe(4);
    expect(g.Arms.serie).toBe(4 * QUOTA_INDIRETTA);
    expect(g.Shoulders.serie).toBe(2);
  });

  it('le braccia sommano il lavoro diretto e quello indiretto', () => {
    const arr = [sess(fa(1), [
      { nome: 'Panca Piana', serie: serie(4, 80, 8) },      // +2 braccia
      { nome: 'Trazioni', serie: serie(4, 0, 8) },          // +2 braccia
      { nome: 'Curl con bilanciere', serie: serie(3, 30, 10) }, // +3 dirette
    ])];
    const g = serieSettimanaliPerGruppo(arr, { settimane: 1, todayKey: OGGI });
    expect(g.Arms.serie).toBe(7);
    expect(g.Arms.dirette).toBe(3);
    expect(g.Arms.indirette).toBe(4);   // 8 serie contate a metà
    expect(g.Arms.dirette + g.Arms.indirette).toBe(g.Arms.serie);
  });

  it('il volume e il carico medio restano misure del solo lavoro diretto', () => {
    const arr = [sess(fa(1), [{ nome: 'Panca Piana', serie: serie(4, 80, 8) }])];
    const g = serieSettimanaliPerGruppo(arr, { settimane: 1, todayKey: OGGI });
    expect(g.Chest.volume).toBe(4 * 80 * 8);
    expect(g.Arms.volume).toBe(0);
    expect(g.Arms.caricoMedio).toBe(0);
  });

  it('il lavoro indiretto conta anche per la frequenza del gruppo', () => {
    const arr = [
      sess(fa(1), [{ nome: 'Panca Piana', serie: serie(3, 80, 8) }]),
      sess(fa(4), [{ nome: 'Trazioni', serie: serie(3, 0, 8) }]),
    ];
    const g = serieSettimanaliPerGruppo(arr, { settimane: 1, todayKey: OGGI });
    expect(g.Arms.frequenza).toBe(2);   // due giornate distinte
  });

  it('anche le serie dure si dividono a metà quando sono indirette', () => {
    const arr = [sess(fa(1), [{ nome: 'Panca Piana', serie: serie(4, 80, 5).map(s => ({ ...s, rir: '1' })) }])];
    const g = serieSettimanaliPerGruppo(arr, { settimane: 1, todayKey: OGGI });
    expect(g.Chest.serieDure).toBe(4);
    expect(g.Arms.serieDure).toBe(2);
  });

  it('lo stacco porta mezze serie alla schiena senza toglierne alle gambe', () => {
    const arr = [sess(fa(1), [{ nome: 'Stacco da terra', serie: serie(4, 140, 5) }])];
    const g = serieSettimanaliPerGruppo(arr, { settimane: 1, todayKey: OGGI });
    expect(g.Legs.serie).toBe(4);
    expect(g.Back.serie).toBe(2);
  });

  it('un esercizio sconosciuto alla libreria non fa sparire il lavoro indiretto', () => {
    // nome non mappato a nessun gruppo, ma riconoscibile come trazione
    const arr = [sess(fa(1), [{ nome: 'Trazioni con elastico pesante', serie: serie(4, 0, 8) }])];
    const g = serieSettimanaliPerGruppo(arr, { settimane: 1, todayKey: OGGI });
    expect(g.Arms.serie).toBe(2);
  });
});
