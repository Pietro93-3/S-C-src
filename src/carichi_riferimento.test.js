import { describe, it, expect } from 'vitest';
import { carichiRiferimento, riferimentiDaiLog } from './lib/carichiRiferimento.js';
import { giorniPrima } from './lib/dateKeys.js';

const OGGI = '2026-07-30';
const fa = n => giorniPrima(OGGI, n);
const giorno = (esercizi) => ({ sessione: esercizi });
const ex = (nome, serie) => ({ nome, serie });

const PROFILO = { weight: 80, squat1rm: 100, bench1rm: 80, dead1rm: 120, military1rm: 50 };

describe('Carichi di riferimento — da dove nascono i carichi dei metodi', () => {
  it('la forma recente batte il massimale del profilo, anche quando è più bassa', () => {
    // Il profilo dice 100 kg, ma nell'ultimo mese lo squat migliore vale 90:
    // proporre percentuali sul 100 significherebbe dare serie che non si chiudono.
    const sessions = { [fa(3)]: giorno([ex('Squat', [{ kg: '80', reps: '4' }])]) };
    const r = carichiRiferimento(sessions, PROFILO, { todayKey: OGGI });
    expect(r.squat).toBe(90.5);      // Epley: 80 × (1 + 4/30)
  });

  it('senza log recenti si ripiega sul massimale del profilo', () => {
    const r = carichiRiferimento({}, PROFILO, { todayKey: OGGI });
    expect(r.squat).toBe(100);
    expect(r.bench).toBe(80);
    expect(r.dead).toBe(120);
  });

  it('quello che hai fatto due mesi fa non è la tua forma di oggi', () => {
    const sessions = { [fa(45)]: giorno([ex('Squat', [{ kg: '140', reps: '3' }])]) };
    const r = carichiRiferimento(sessions, PROFILO, { todayKey: OGGI });
    expect(r.squat).toBe(100);       // fuori finestra: vale il profilo
  });

  it('le serie lunghe non fanno testo: la stima Epley si allontana', () => {
    const sessions = { [fa(2)]: giorno([ex('Panca Piana', [{ kg: '60', reps: '15' }])]) };
    expect(riferimentiDaiLog(sessions, { todayKey: OGGI }).bench).toBeUndefined();
  });

  it('tiene la serie migliore fra tutte quelle del mese', () => {
    const sessions = {
      [fa(20)]: giorno([ex('Panca Piana', [{ kg: '90', reps: '2' }])]),   // 96
      [fa(2)]:  giorno([ex('Panca Piana', [{ kg: '85', reps: '3' }])]),   // 93.5
    };
    const r = riferimentiDaiLog(sessions, { todayKey: OGGI });
    expect(r.bench.valore).toBe(96);
    expect(r.bench.data).toBe(fa(20));
  });

  it('sugli zavorrati il riferimento è il totale, non la zavorra', () => {
    // 20 kg di zavorra a 80 kg di peso corporeo = 100 kg mossi.
    const sessions = { [fa(1)]: giorno([ex('Trazioni Zavorrate', [{ kg: '20', reps: '3' }])]) };
    const r = carichiRiferimento(sessions, PROFILO, { todayKey: OGGI });
    expect(r.pullupZav).toBe(110);   // Epley su 100 kg × (1 + 3/30)
  });

  it('le varianti non rubano il posto al fondamentale', () => {
    // Lo stacco deficit si fa più leggero: prenderlo come riferimento
    // abbasserebbe tutte le percentuali del metodo.
    const sessions = { [fa(1)]: giorno([ex('Stacco deficit', [{ kg: '100', reps: '3' }])]) };
    const r = carichiRiferimento(sessions, PROFILO, { todayKey: OGGI });
    expect(r.dead).toBe(120);        // resta il valore del profilo
  });

  it('dice da dove viene il numero, non solo quanto vale', () => {
    const sessions = { [fa(1)]: giorno([ex('Squat', [{ kg: '100', reps: '1' }])]) };
    const r = carichiRiferimento(sessions, PROFILO, { todayKey: OGGI, dettaglio: true });
    expect(r.squat).toEqual({ valore: 100, fonte: 'recente', data: fa(1) });
    expect(r.bench.fonte).toBe('profilo');
    expect(r.bench.data).toBeNull();
  });

  it('senza profilo e senza log non inventa numeri', () => {
    expect(carichiRiferimento({}, {}, { todayKey: OGGI })).toEqual({});
  });

  it('le serie future già programmate ma non ancora eseguite non contano', () => {
    // Le sessioni pianificate hanno i kg, non le ripetizioni registrate.
    const sessions = { [fa(1)]: giorno([ex('Squat', [{ kg: '200', reps: '' }])]) };
    const r = carichiRiferimento(sessions, PROFILO, { todayKey: OGGI });
    expect(r.squat).toBe(100);
  });

  it('il futuro non conta nemmeno se è già compilato', () => {
    const sessions = { '2026-08-15': giorno([ex('Squat', [{ kg: '200', reps: '1' }])]) };
    const r = carichiRiferimento(sessions, PROFILO, { todayKey: OGGI });
    expect(r.squat).toBe(100);
  });

  it('una seduta del protocollo saltata non fa testo, anche se è precompilata', () => {
    const s = { kg: '130', reps: '3', eseguita: false };
    for (const [flagEx, flagSess] of [[{ fromProtocol: true }, {}], [{ fromHybrid: true }, {}], [{}, { fromProtocol: true }], [{}, { tipoHybrid: 'F' }]]) {
      const sessions = { [fa(3)]: { ...flagSess, sessione: [{ ...ex('Squat', [s]), ...flagEx }] } };
      expect(carichiRiferimento(sessions, PROFILO, { todayKey: OGGI }).squat).toBe(100);
    }
  });

  it('ogni segno lasciato dall\'utente la rende svolta, e solo quella serie', () => {
    for (const segno of [{ ts: 1 }, { eseguita: true }, { sforzo: 'hard' }, { rir: 0 }]) {
      const sessions = { [fa(3)]: { fromProtocol: true, sessione: [ex('Squat', [{ kg: '110', reps: '1', ...segno }, { kg: '200', reps: '1' }])] } };
      expect(carichiRiferimento(sessions, PROFILO, { todayKey: OGGI }).squat).toBe(110);
    }
  });
});
