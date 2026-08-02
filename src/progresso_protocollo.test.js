import { describe, it, expect } from 'vitest';
import { progressoProtocollo, sedutaFatta, quandoUltima, statoProtocollo } from './lib/progressoProtocollo.js';
import { giorniPrima } from './lib/dateKeys.js';

const OGGI = '2026-07-30';
const fa = n => giorniPrima(OGGI, n);
const fra = n => giorniPrima(OGGI, -n);

const mio = (s) => s?.tipoHybrid === 'zulu';
const pianificata = () => ({ tipoHybrid: 'zulu', sessione: [{ nome: 'Squat', serie: [{ kg: '100', reps: '' }] }] });
// Una seduta svolta porta il timbro `ts`, che lo store scrive quando l'utente
// registra un valore a mano: è l'unica cosa che distingue il fatto dal previsto.
const svolta = () => ({ tipoHybrid: 'zulu', sessione: [{ nome: 'Squat', serie: [{ kg: '100', reps: '5', ts: 1 }] }] });

describe('Avanzamento di un protocollo', () => {
  it('la prima settimana finita non vale più zero', () => {
    // Quattro sedute chiuse su ventiquattro: il bug era che qui usciva 0%.
    const sessions = {};
    [6, 5, 3, 1].forEach(g => { sessions[fa(g)] = svolta(); });
    for (let i = 1; i <= 20; i++) sessions[fra(i * 2)] = pianificata();
    const p = progressoProtocollo(sessions, { appartiene: mio, todayKey: OGGI });
    expect(p.fatte).toBe(4);
    expect(p.pianificate).toBe(24);
    expect(p.pct).toBe(17);
    expect(p.fonte).toBe('sedute');
  });

  it('le sedute programmate ma non ancora svolte non contano come fatte', () => {
    const sessions = { [fa(2)]: pianificata(), [fa(1)]: svolta() };
    const p = progressoProtocollo(sessions, { appartiene: mio, todayKey: OGGI });
    expect(p).toMatchObject({ fatte: 1, pianificate: 2, pct: 50 });
  });

  it('una seduta compilata in anticipo su un giorno futuro resta futura', () => {
    const sessions = { [fa(1)]: svolta(), [fra(3)]: svolta() };
    const p = progressoProtocollo(sessions, { appartiene: mio, todayKey: OGGI });
    expect(p.fatte).toBe(1);
    expect(p.pianificate).toBe(2);
  });

  it('le sedute di un altro protocollo non gonfiano il conto', () => {
    const sessions = {
      [fa(1)]: svolta(),
      [fa(2)]: { tipoHybrid: 'kratos_cond', sessione: [{ nome: 'Squat', serie: [{ kg: '100', reps: '5', ts: 1 }] }] },
    };
    const p = progressoProtocollo(sessions, { appartiene: mio, todayKey: OGGI });
    expect(p.pianificate).toBe(1);
  });

  it('ricorda quando è stata l’ultima seduta', () => {
    const sessions = { [fa(9)]: svolta(), [fa(2)]: svolta(), [fra(4)]: pianificata() };
    const p = progressoProtocollo(sessions, { appartiene: mio, todayKey: OGGI });
    expect(p.ultima).toBe(fa(2));
  });

  it('senza sessioni in calendario ripiega sui giorni trascorsi', () => {
    const p = progressoProtocollo({}, { appartiene: mio, startDate: fa(21), tot: 6, todayKey: OGGI });
    expect(p.fonte).toBe('giorni');
    expect(p.pct).toBe(50);          // 21 giorni su 42
  });

  it('senza niente da cui partire non inventa una percentuale', () => {
    expect(progressoProtocollo({}, { appartiene: mio, todayKey: OGGI }))
      .toMatchObject({ pct: 0, fonte: 'nessuna' });
  });
});

describe('Quando una giornata conta come allenata', () => {
  it('in una seduta libera bastano le ripetizioni, senza bilanciere', () => {
    expect(sedutaFatta({ sessione: [{ nome: 'Piegamenti', serie: [{ kg: '', reps: '20' }] }] })).toBe(true);
  });

  it('vale anche il condizionamento senza carichi', () => {
    expect(sedutaFatta({ tipoHybrid: 'e', logE: { km: 8, minuti: 45 } })).toBe(true);
    expect(sedutaFatta({ seLogged: true })).toBe(true);
    expect(sedutaFatta({ condLog: [{ giri: 5 }] })).toBe(true);
  });

  it('i carichi precompilati dal protocollo non bastano', () => {
    // Il cuore del bug: il protocollo scrive kg E ripetizioni in anticipo.
    const programmata = {
      fromProtocol: true,
      sessione: [{ nome: 'Squat', serie: [{ kg: '100', reps: '5', note: '5 @ 80%' }] }],
    };
    expect(sedutaFatta(programmata)).toBe(false);
  });

  it('la spunta di una seduta ibrida vale come svolta', () => {
    expect(sedutaFatta({ fromHybrid: true, sessione: [{ serie: [{ kg: '100', reps: '3', eseguita: true }] }] })).toBe(true);
  });

  it('anche il solo sforzo segnato dice che l’hai fatta', () => {
    expect(sedutaFatta({ fromProtocol: true, sessione: [{ serie: [{ kg: '100', reps: '5', sforzo: 'hard' }] }] })).toBe(true);
  });

  it('una giornata vuota non è una scheda fatta', () => {
    expect(sedutaFatta({})).toBe(false);
    expect(sedutaFatta(null)).toBe(false);
    expect(sedutaFatta({ sessione: [{ nome: 'Squat', serie: [{ kg: '', reps: '' }] }] })).toBe(false);
  });
});

describe('Come si racconta lo stato', () => {
  it('dice da quanto non ti alleni in parole, non in date', () => {
    expect(quandoUltima(OGGI, OGGI)).toBe('oggi');
    expect(quandoUltima(fa(1), OGGI)).toBe('ieri');
    expect(quandoUltima(fa(3), OGGI)).toBe('3 giorni fa');
    expect(quandoUltima(fa(9), OGGI)).toBe('una settimana fa');
    expect(quandoUltima(null, OGGI)).toBeNull();
  });

  it('un protocollo lasciato indietro si chiama fermo', () => {
    expect(statoProtocollo({ ultima: fa(20), pct: 30, todayKey: OGGI }).id).toBe('fermo');
    expect(statoProtocollo({ ultima: fa(3), pct: 30, todayKey: OGGI }).id).toBe('attivo');
    expect(statoProtocollo({ sospeso: true, ultima: fa(1), pct: 30, todayKey: OGGI }).id).toBe('sospeso');
    expect(statoProtocollo({ ultima: fa(1), pct: 100, todayKey: OGGI }).id).toBe('completo');
  });
});
