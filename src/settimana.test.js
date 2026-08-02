import { describe, it, expect } from 'vitest';
import { riepilogoSettimana, statoRiposo } from './lib/settimana.js';
import { giorniPrima } from './lib/dateKeys.js';

const OGGI = '2026-07-29';
const fa = n => giorniPrima(OGGI, n);
const sess = (date, sessione) => ({ date, sessione });
const serie = (n, kg, reps, extra = {}) =>
  Array.from({ length: n }, () => ({ kg: String(kg), reps: String(reps), ...extra }));

describe('Riepilogo della settimana', () => {
  it('conta sedute, serie allenanti e serie dure degli ultimi 7 giorni', () => {
    const sessArr = [
      sess(fa(1), [{ nome: 'Squat', serie: [
        ...serie(2, 60, 5, { sforzo: 'warmup' }),   // riscaldamento: fuori
        ...serie(3, 100, 5, { rir: '1' }),          // dure
        ...serie(2, 90, 8, { rir: '4' }),           // allenanti ma non dure
      ] }]),
      sess(fa(4), [{ nome: 'Panca Piana', serie: serie(4, 80, 6, { sforzo: 'hard' }) }]),
    ];
    const r = riepilogoSettimana({ sessArr, todayKey: OGGI });
    expect(r.questa.sedute).toBe(2);
    expect(r.questa.serie).toBe(9);        // 5 + 4, senza i riscaldamenti
    expect(r.questa.serieDure).toBe(7);    // 3 + 4
  });

  it('somma i minuti aerobici da tutte le fonti', () => {
    const cardioLog = { [fa(2)]: [{ durataMin: 30, durataSec: 0 }] };
    const sessions = { [fa(3)]: { sessione: [{ nome: 'Cardio LSS', runData: { km: 8, sec: 1800 } }] } };
    const r = riepilogoSettimana({ cardioLog, sessions, todayKey: OGGI });
    expect(r.questa.minutiCardio).toBe(60);
  });

  it('i giorni di riposo sono quelli senza nessuna attività', () => {
    const sessArr = [sess(fa(1), [{ nome: 'Squat', serie: serie(3, 100, 5) }])];
    const cardioLog = { [fa(3)]: [{ durataMin: 40 }] };
    const r = riepilogoSettimana({ sessArr, cardioLog, todayKey: OGGI });
    expect(r.questa.giorniAttivi).toBe(2);
    expect(r.questa.giorniRiposo).toBe(5);
  });

  it('pesi e aerobica nello stesso giorno contano come un giorno attivo solo', () => {
    const sessArr = [sess(fa(2), [{ nome: 'Squat', serie: serie(3, 100, 5) }])];
    const cardioLog = { [fa(2)]: [{ durataMin: 30 }] };
    const r = riepilogoSettimana({ sessArr, cardioLog, todayKey: OGGI });
    expect(r.questa.giorniAttivi).toBe(1);
    expect(r.questa.giorniRiposo).toBe(6);
  });

  it('confronta con i 7 giorni precedenti, senza sovrapporli', () => {
    const sessArr = [
      sess(fa(2),  [{ nome: 'Squat', serie: serie(5, 100, 5, { rir: '2' }) }]),   // questa settimana
      sess(fa(9),  [{ nome: 'Squat', serie: serie(2, 100, 5, { rir: '2' }) }]),   // quella prima
      sess(fa(20), [{ nome: 'Squat', serie: serie(9, 100, 5, { rir: '2' }) }]),   // fuori da entrambe
    ];
    const r = riepilogoSettimana({ sessArr, todayKey: OGGI });
    expect(r.questa.serieDure).toBe(5);
    expect(r.scorsa.serieDure).toBe(2);
    expect(r.delta.serieDure).toBe(3);
    expect(r.delta.sedute).toBe(0);
  });

  it('il giorno di confine appartiene a una settimana sola', () => {
    // fa(6) è l'ultimo giorno di questa settimana, fa(7) il primo di quella prima
    const sessArr = [
      sess(fa(6), [{ nome: 'Squat', serie: serie(1, 100, 5) }]),
      sess(fa(7), [{ nome: 'Squat', serie: serie(1, 100, 5) }]),
    ];
    const r = riepilogoSettimana({ sessArr, todayKey: OGGI });
    expect(r.questa.sedute).toBe(1);
    expect(r.scorsa.sedute).toBe(1);
  });

  it('settimana vuota: zero ovunque e sette giorni di riposo', () => {
    const r = riepilogoSettimana({ todayKey: OGGI });
    expect(r.questa).toMatchObject({ sedute: 0, serie: 0, serieDure: 0, minutiCardio: 0, giorniRiposo: 7 });
  });
});

describe('Lettura dei giorni di stacco', () => {
  it('distingue chi non stacca mai da chi si è fermato del tutto', () => {
    expect(statoRiposo(7, 0).id).toBe('fermo');
    expect(statoRiposo(0, 6).id).toBe('nessuno');
    expect(statoRiposo(3, 4).id).toBe('buono');
    expect(statoRiposo(5, 2).id).toBe('molti');
  });
});
